"""Proposal and decision workflow for structural changes (milestone 2.4, P2-16..P2-21).

The service enforces the business rules and writes the effective-dated versions; the database
(CHECKs + guard trigger, migrations 0003/0004) is the last line of defence. Role checks
(who may propose / decide) belong to `apps.policy` and the API layer, but the rule that an author
never decides their own proposal is enforced here too.
"""

from datetime import date

from django.core.exceptions import PermissionDenied, ValidationError
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone

from apps.audit.services import record

from .models import (
    ChangeKind,
    ChangeStatus,
    OrganizationChangeRequest,
    OrganizationUnit,
    OrganizationUnitVersion,
    UnitType,
)
from .services import ancestor_ids, as_of_q, close_version, create_version

OBJECT_TYPE = "organization_change_request"

# Allowed payload keys per kind (P2-19). Parents are referenced by permanent unit code.
PAYLOAD_SCHEMA = {
    ChangeKind.CREATE: {
        "required": {"code", "name", "unit_type", "parent_code"},
        "optional": set(),
    },
    ChangeKind.RENAME: {"required": {"name"}, "optional": set()},
    ChangeKind.REPARENT: {"required": {"parent_code"}, "optional": set()},
    ChangeKind.CLOSE: {"required": set(), "optional": set()},
}
_NOTE_MAX = 500


class ChangeConflict(Exception):
    """The request can no longer be applied as proposed (API: 409). Nothing is written."""


def _audit(request, action, outcome, actor, cr):
    record(
        request,
        action=action,
        outcome=outcome,
        actor=actor,
        object_type=OBJECT_TYPE,
        object_id=str(cr.pk) if cr is not None else "",
    )


def _str_field(payload, key, max_len):
    value = payload.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValidationError({"payload": f"'{key}' must be a non-empty string."})
    if len(value) > max_len:
        raise ValidationError({"payload": f"'{key}' is too long (max {max_len})."})
    return value.strip()


def _clean_payload(kind, payload) -> dict:
    """Validate against the per-kind allowlist; return only known, normalized keys."""
    if kind not in PAYLOAD_SCHEMA:
        raise ValidationError({"kind": "Unknown change kind."})
    if not isinstance(payload, dict):
        raise ValidationError({"payload": "Must be an object."})
    schema = PAYLOAD_SCHEMA[kind]
    keys = set(payload)
    if keys - schema["required"] - schema["optional"]:
        raise ValidationError({"payload": "Unexpected keys in payload."})
    if schema["required"] - keys:
        raise ValidationError({"payload": "Missing keys in payload."})
    clean = {}
    if "code" in keys:
        clean["code"] = _str_field(payload, "code", 64)
        if not clean["code"].replace("-", "").replace("_", "").isalnum():
            raise ValidationError({"payload": "'code' may contain letters, digits, - and _ only."})
    if "name" in keys:
        clean["name"] = _str_field(payload, "name", 200)
    if "unit_type" in keys:
        clean["unit_type"] = _str_field(payload, "unit_type", 20)
        if clean["unit_type"] not in UnitType.values:
            raise ValidationError({"payload": "Unknown unit_type."})
    if "parent_code" in keys:
        clean["parent_code"] = _str_field(payload, "parent_code", 64)
    return clean


def _unit_by_code(code):
    return OrganizationUnit.objects.filter(code=code).first()


def _current_version(unit, on: date):
    return (
        OrganizationUnitVersion.objects.select_for_update()
        .filter(as_of_q(on), unit=unit)
        .select_related("unit")
        .first()
    )


@transaction.atomic
def propose(*, kind, target_unit, payload, effective_from, actor, request=None):
    """Record a proposal (status `proposed`). Nothing in the structure changes yet."""
    clean = _clean_payload(kind, payload)
    if not isinstance(effective_from, date):
        raise ValidationError({"effective_from": "A date is required."})
    if effective_from < timezone.localdate():
        raise ValidationError({"effective_from": "Cannot be in the past (P2-17)."})
    if kind == ChangeKind.CREATE:
        if target_unit is not None:
            raise ValidationError({"target_unit": "Must be empty when creating a unit."})
        if OrganizationUnit.objects.filter(code=clean["code"]).exists():
            raise ValidationError({"payload": "A unit with this code already exists."})
    elif target_unit is None:
        raise ValidationError({"target_unit": "Required for this kind of change."})
    elif _current_version(target_unit, effective_from) is None:
        raise ValidationError({"target_unit": "The unit does not exist on effective_from."})
    if "parent_code" in clean:
        parent = _unit_by_code(clean["parent_code"])
        if parent is None:
            raise ValidationError({"payload": "Unknown parent_code."})
        if target_unit is not None and parent.pk == target_unit.pk:
            raise ValidationError({"payload": "A unit cannot be its own parent."})
    cr = OrganizationChangeRequest.objects.create(
        kind=kind,
        target_unit=target_unit,
        payload=clean,
        proposed_by=actor,
        effective_from=effective_from,
    )
    _audit(request, "org.change.propose", "success", actor, cr)
    return cr


def _lock(pk) -> OrganizationChangeRequest:
    return OrganizationChangeRequest.objects.select_for_update().get(pk=pk)


def _apply(cr, decider, request):
    """Write the effective-dated versions for an approved request. Raises ChangeConflict."""
    on = cr.effective_from
    payload = cr.payload
    try:
        if cr.kind == ChangeKind.CREATE:
            if OrganizationUnit.objects.filter(code=payload["code"]).exists():
                raise ChangeConflict("A unit with this code now exists.")
            parent = _unit_by_code(payload["parent_code"])
            try:
                # Savepoint: a parallel approval of the same code loses at the UNIQUE index.
                with transaction.atomic():
                    unit = OrganizationUnit.objects.create(code=payload["code"])
            except IntegrityError as exc:
                raise ChangeConflict("A unit with this code now exists.") from exc
            create_version(
                unit=unit,
                name=payload["name"],
                unit_type=payload["unit_type"],
                parent_unit=parent,
                valid_from=on,
                change_request=cr,
                actor=decider,
                request=request,
            )
            return
        current = _current_version(cr.target_unit, on)
        if current is None:
            raise ChangeConflict("The unit does not exist on effective_from any more.")
        # The version being replaced must be open-ended and start before the change; closing
        # a version that already has a successor (or splitting at its first day) is a conflict.
        if current.valid_to is not None or current.valid_from >= on:
            raise ChangeConflict("The structure on effective_from changed after the proposal.")
        if cr.kind == ChangeKind.CLOSE:
            if OrganizationUnitVersion.objects.filter(
                Q(valid_to__isnull=True) | Q(valid_to__gt=on), parent_unit=cr.target_unit
            ).exists():
                raise ChangeConflict("The unit still has child units on or after effective_from.")
        if cr.kind == ChangeKind.REPARENT:
            # Check the cycle on the structure as it is *before* the old version is closed.
            new_parent = _unit_by_code(payload["parent_code"])
            if cr.target_unit.pk in ancestor_ids(new_parent.pk, on):
                raise ChangeConflict("This parent would create a cycle in the hierarchy.")
        close_version(current, on, actor=decider, request=request)
        if cr.kind == ChangeKind.CLOSE:
            return
        name = payload.get("name", current.name)
        parent = current.parent_unit
        if cr.kind == ChangeKind.REPARENT:
            parent = _unit_by_code(payload["parent_code"])
        create_version(
            unit=cr.target_unit,
            name=name,
            unit_type=current.unit_type,
            parent_unit=parent,
            valid_from=on,
            change_request=cr,
            actor=decider,
            request=request,
        )
    except ValidationError as exc:
        # Structure rules (cycle, missing parent, overlap) failed at approval time.
        raise ChangeConflict("; ".join(exc.messages)) from exc


def _decide(cr_pk, decider, *, approve, note, request):
    action = "org.change.approve" if approve else "org.change.reject"
    try:
        with transaction.atomic():
            cr = _lock(cr_pk)
            if cr.status != ChangeStatus.PROPOSED:
                raise ChangeConflict("This request has already been decided.")
            if cr.proposed_by_id == decider.pk:
                raise PermissionDenied("You cannot decide your own proposal.")
            if len(note) > _NOTE_MAX:
                raise ValidationError({"decision_note": f"Too long (max {_NOTE_MAX})."})
            if approve:
                if cr.effective_from < timezone.localdate():
                    raise ChangeConflict("effective_from has passed; propose again.")
                _apply(cr, decider, request)
            cr.status = ChangeStatus.APPROVED if approve else ChangeStatus.REJECTED
            cr.decided_by = decider
            cr.decided_at = timezone.now()
            cr.decision_note = note
            cr.save(update_fields=["status", "decided_by", "decided_at", "decision_note"])
    except PermissionDenied:
        _audit(request, action, "denied", decider, OrganizationChangeRequest(pk=cr_pk))
        raise
    except ChangeConflict, ValidationError:
        _audit(request, action, "failure", decider, OrganizationChangeRequest(pk=cr_pk))
        raise
    _audit(request, action, "success", decider, cr)
    return cr


def approve(cr, *, decider, note="", request=None):
    """Approve and apply. On conflict nothing is written and the request stays `proposed`."""
    return _decide(cr.pk, decider, approve=True, note=note, request=request)


def reject(cr, *, decider, note="", request=None):
    return _decide(cr.pk, decider, approve=False, note=note, request=request)


def withdraw(cr, *, actor, request=None):
    """The author takes back a still-undecided proposal."""
    try:
        with transaction.atomic():
            cr = _lock(cr.pk)
            if cr.proposed_by_id != actor.pk:
                raise PermissionDenied("Only the author may withdraw a proposal.")
            if cr.status != ChangeStatus.PROPOSED:
                raise ChangeConflict("This request has already been decided.")
            cr.status = ChangeStatus.WITHDRAWN
            cr.decided_at = timezone.now()
            cr.save(update_fields=["status", "decided_at"])
    except PermissionDenied:
        _audit(request, "org.change.withdraw", "denied", actor, cr)
        raise
    except ChangeConflict:
        _audit(request, "org.change.withdraw", "failure", actor, cr)
        raise
    _audit(request, "org.change.withdraw", "success", actor, cr)
    return cr
