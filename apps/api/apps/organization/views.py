from datetime import date

from django.core.exceptions import PermissionDenied
from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import Http404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps import policy
from apps.audit.services import record

from . import change_requests
from .change_requests import ChangeConflict
from .models import ChangeKind, ChangeStatus, OrganizationChangeRequest, OrganizationUnitVersion
from .serializers import (
    ChangeRequestInput,
    ChangeRequestSerializer,
    DecisionInput,
    UnitVersionSerializer,
)
from .services import versions_as_of


def _as_of(request) -> date:
    raw = request.query_params.get("as_of")
    if not raw:
        return timezone.localdate()
    try:
        return date.fromisoformat(raw)
    except ValueError as exc:
        raise ValidationError({"as_of": "Use the format YYYY-MM-DD."}) from exc


def _visible_versions(request, on: date):
    # Every read goes through the central policy; no role checks live in views.
    return policy.scope_queryset(request.user, versions_as_of(on), on=on)


class UnitListView(generics.ListAPIView):
    """Units visible to the caller, as of a date (default today)."""

    serializer_class = UnitVersionSerializer

    def get_queryset(self):
        return _visible_versions(self.request, _as_of(self.request)).order_by("name", "unit_id")


class UnitDetailView(generics.RetrieveAPIView):
    serializer_class = UnitVersionSerializer

    def get_object(self):
        # Outside the caller's scope the unit is indistinguishable from a missing one (404).
        qs = _visible_versions(self.request, _as_of(self.request))
        obj = qs.filter(unit_id=self.kwargs["pk"]).first()
        if obj is None:
            raise Http404
        return obj


class UnitHistoryView(generics.ListAPIView):
    """All versions of a unit in the caller's scope today, oldest first.

    Breadcrumb ancestors are readable in the tree but their history is not (policy "org.history").
    """

    serializer_class = UnitVersionSerializer

    def get_queryset(self):
        pk = self.kwargs["pk"]
        today = timezone.localdate()
        if not versions_as_of(today).filter(unit_id=pk).exists() or not policy.can(
            self.request.user, "org.history", pk, on=today
        ):
            raise Http404
        return (
            OrganizationUnitVersion.objects.filter(unit_id=pk)
            .select_related("unit")
            .order_by("valid_from")
        )


# ---- structure-change requests (milestone 2.4) ---------------------------------------------
# Not allowed to read -> 404 (existence is not revealed); may read but not act -> 403 (audited).


def _readable_requests(request):
    return policy.scope_queryset(request.user, OrganizationChangeRequest.objects.all())


def _require_read(request):
    if not policy.can(request.user, "org.change.read"):
        raise Http404


def _deny(request, action, cr=None):
    record(
        request,
        action=action,
        outcome="denied",
        actor=request.user,
        object_type=change_requests.OBJECT_TYPE,
        object_id=str(cr.pk) if cr is not None else "",
    )
    raise PermissionDenied


def _run(fn, **kwargs):
    """Map service errors to HTTP: bad input 400, not applicable any more 409, forbidden 403."""
    try:
        return fn(**kwargs)
    except DjangoValidationError as exc:
        detail = exc.message_dict if hasattr(exc, "error_dict") else {"detail": exc.messages}
        raise ValidationError(detail) from exc
    except ChangeConflict as exc:
        return Response({"detail": str(exc), "code": "conflict"}, status=status.HTTP_409_CONFLICT)


class ChangeRequestListCreateView(generics.ListAPIView):
    serializer_class = ChangeRequestSerializer

    def get_queryset(self):
        _require_read(self.request)
        qs = _readable_requests(self.request).select_related("target_unit")
        params = self.request.query_params
        for field, allowed in (("status", ChangeStatus.values), ("kind", ChangeKind.values)):
            if field in params:
                if params[field] not in allowed:
                    raise ValidationError({field: f"Must be one of: {', '.join(allowed)}."})
                qs = qs.filter(**{field: params[field]})
        return qs

    def post(self, request):
        if not policy.can(request.user, "org.change.propose"):
            if not policy.can(request.user, "org.change.read"):
                raise Http404
            _deny(request, "org.change.propose")
        data = ChangeRequestInput(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        cr = _run(
            change_requests.propose,
            kind=v["kind"],
            target_unit=v["target_unit"],
            payload=v["payload"],
            effective_from=v["effective_from"],
            actor=request.user,
            request=request,
        )
        return Response(ChangeRequestSerializer(cr).data, status=status.HTTP_201_CREATED)


class ChangeRequestDetailView(generics.RetrieveAPIView):
    serializer_class = ChangeRequestSerializer

    def get_object(self):
        _require_read(self.request)
        obj = _readable_requests(self.request).filter(pk=self.kwargs["pk"]).first()
        if obj is None:
            raise Http404
        return obj


class _ChangeRequestActionView(APIView):
    """POST an action on one request: 404 if unreadable, 403 if the policy forbids the action."""

    policy_action = ""
    audit_name = ""
    takes_note = False

    def perform(self, cr, request, note):
        raise NotImplementedError

    def post(self, request, pk):
        _require_read(request)
        cr = _readable_requests(request).filter(pk=pk).first()
        if cr is None:
            raise Http404
        if not policy.can(request.user, self.policy_action, cr):
            _deny(request, self.audit_name, cr)
        note = ""
        if self.takes_note:
            data = DecisionInput(data=request.data)
            data.is_valid(raise_exception=True)
            note = data.validated_data["decision_note"]
        result = self.perform(cr, request, note)
        if isinstance(result, Response):
            return result
        return Response(ChangeRequestSerializer(result).data)


class ChangeRequestApproveView(_ChangeRequestActionView):
    policy_action = "org.change.decide"
    audit_name = "org.change.approve"
    takes_note = True

    def perform(self, cr, request, note):
        return _run(
            change_requests.approve, cr=cr, decider=request.user, note=note, request=request
        )


class ChangeRequestRejectView(_ChangeRequestActionView):
    policy_action = "org.change.decide"
    audit_name = "org.change.reject"
    takes_note = True

    def perform(self, cr, request, note):
        return _run(change_requests.reject, cr=cr, decider=request.user, note=note, request=request)


class ChangeRequestWithdrawView(_ChangeRequestActionView):
    policy_action = "org.change.withdraw"
    audit_name = "org.change.withdraw"

    def perform(self, cr, request, note):
        return _run(change_requests.withdraw, cr=cr, actor=request.user, request=request)
