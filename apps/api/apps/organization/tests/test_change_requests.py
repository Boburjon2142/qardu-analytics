"""Change-request service (milestone 2.4): rules, history effect, DB guards, concurrency."""

import threading
from datetime import date, timedelta

import pytest
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import DatabaseError, IntegrityError, connection, transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.audit.models import AuditEvent
from apps.organization import change_requests as cr_svc
from apps.organization import services
from apps.organization.change_requests import ChangeConflict
from apps.organization.models import (
    ChangeKind,
    ChangeStatus,
    OrganizationChangeRequest,
    OrganizationUnit,
    OrganizationUnitVersion,
    UnitType,
)

START = date(2024, 9, 1)


def future(days=10):
    return timezone.localdate() + timedelta(days=days)


def mkuser(name):
    return User.objects.create_user(
        email=f"{name}@example.org", password=None, full_name=name, is_active=True
    )


@pytest.fixture
def admin(db):
    return mkuser("admin")


@pytest.fixture
def approver(db):
    return mkuser("approver")


@pytest.fixture
def tree(db):
    """root -> fac_a, fac_b ; dept under fac_a (synthetic)."""
    u = {k: OrganizationUnit.objects.create(code=k) for k in ("root", "fac_a", "fac_b", "dept")}
    services.create_version(
        unit=u["root"], name="Root", unit_type=UnitType.UNIVERSITY, valid_from=START
    )
    for key in ("fac_a", "fac_b"):
        services.create_version(
            unit=u[key], name=key, unit_type=UnitType.FACULTY, parent_unit=u["root"],
            valid_from=START,
        )  # fmt: skip
    services.create_version(
        unit=u["dept"], name="Dept", unit_type=UnitType.DEPARTMENT, parent_unit=u["fac_a"],
        valid_from=START,
    )  # fmt: skip
    return u


def propose(admin, kind, target=None, payload=None, eff=None):
    return cr_svc.propose(
        kind=kind,
        target_unit=target,
        payload=payload or {},
        effective_from=eff or future(),
        actor=admin,
    )


def version_on(unit, on):
    return OrganizationUnitVersion.objects.get(services.as_of_q(on), unit=unit)


# ---- propose: validation ------------------------------------------------------------------


def test_propose_records_request_and_audit_without_touching_structure(tree, admin):
    before = OrganizationUnitVersion.objects.count()
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "New name"})
    assert cr.status == ChangeStatus.PROPOSED and cr.decided_by is None
    assert OrganizationUnitVersion.objects.count() == before
    assert AuditEvent.objects.filter(action="org.change.propose", outcome="success").exists()


@pytest.mark.parametrize(
    ("kind", "payload"),
    [
        (ChangeKind.RENAME, {}),
        (ChangeKind.RENAME, {"name": "x", "extra": 1}),
        (ChangeKind.RENAME, {"name": "   "}),
        (ChangeKind.RENAME, {"name": 5}),
        (ChangeKind.CLOSE, {"name": "x"}),
        (ChangeKind.REPARENT, {"parent_code": "nope"}),
        ("explode", {}),
    ],
)
def test_payload_is_validated_against_the_kind_schema(tree, admin, kind, payload):
    with pytest.raises(ValidationError):
        propose(admin, kind, tree["dept"], payload)
    assert OrganizationChangeRequest.objects.count() == 0


def test_effective_from_cannot_be_in_the_past(tree, admin):
    with pytest.raises(ValidationError):
        propose(
            admin, ChangeKind.RENAME, tree["dept"], {"name": "x"},
            eff=timezone.localdate() - timedelta(days=1),
        )  # fmt: skip
    propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"}, eff=timezone.localdate())


def test_target_rules_per_kind(tree, admin):
    with pytest.raises(ValidationError):  # rename needs a target
        propose(admin, ChangeKind.RENAME, None, {"name": "x"})
    with pytest.raises(ValidationError):  # create must not have one
        propose(
            admin, ChangeKind.CREATE, tree["dept"],
            {"code": "n", "name": "N", "unit_type": "center", "parent_code": "root"},
        )  # fmt: skip
    with pytest.raises(ValidationError):  # existing code
        propose(
            admin, ChangeKind.CREATE, None,
            {"code": "dept", "name": "N", "unit_type": "center", "parent_code": "root"},
        )  # fmt: skip


def test_unit_must_exist_on_effective_from(tree, admin):
    services.close_version(version_on(tree["dept"], START), date(2025, 1, 1))
    with pytest.raises(ValidationError):
        propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})


# ---- approve: history effect ---------------------------------------------------------------


def test_rename_writes_a_dated_version_and_keeps_the_past(tree, admin, approver):
    eff = future()
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "Renamed"}, eff)
    cr_svc.approve(cr, decider=approver, note="ok")
    cr.refresh_from_db()
    assert cr.status == ChangeStatus.APPROVED and cr.decided_by == approver
    old, new = version_on(tree["dept"], eff - timedelta(days=1)), version_on(tree["dept"], eff)
    assert old.name == "Dept" and old.valid_to == eff and old.change_request is None
    assert new.name == "Renamed" and new.change_request == cr and new.valid_to is None
    assert new.parent_unit == tree["fac_a"] and new.unit_type == UnitType.DEPARTMENT
    assert AuditEvent.objects.filter(action="org.change.approve", outcome="success").exists()


def test_future_effective_date_needs_no_scheduler(tree, admin, approver):
    eff = future(30)
    cr_svc.approve(propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "Later"}, eff),
                   decider=approver)  # fmt: skip
    today = timezone.localdate()
    assert version_on(tree["dept"], today).name == "Dept"
    assert version_on(tree["dept"], eff).name == "Later"


def test_reparent_moves_the_unit_from_the_effective_date(tree, admin, approver):
    eff = future()
    cr = propose(admin, ChangeKind.REPARENT, tree["dept"], {"parent_code": "fac_b"}, eff)
    cr_svc.approve(cr, decider=approver)
    day_before = eff - timedelta(days=1)
    assert tree["dept"].pk in services.descendant_ids(tree["fac_a"].pk, day_before)
    assert tree["dept"].pk in services.descendant_ids(tree["fac_b"].pk, eff)
    assert tree["dept"].pk not in services.descendant_ids(tree["fac_a"].pk, eff)


def test_reparent_cycle_is_a_conflict_and_writes_nothing(tree, admin, approver):
    cr = propose(admin, ChangeKind.REPARENT, tree["fac_a"], {"parent_code": "dept"})
    before = OrganizationUnitVersion.objects.count()
    with pytest.raises(ChangeConflict):
        cr_svc.approve(cr, decider=approver)
    cr.refresh_from_db()
    assert cr.status == ChangeStatus.PROPOSED
    assert OrganizationUnitVersion.objects.count() == before
    assert not OrganizationUnitVersion.objects.filter(valid_to=cr.effective_from).exists()
    assert AuditEvent.objects.filter(action="org.change.approve", outcome="failure").exists()


def test_create_adds_unit_and_first_version(tree, admin, approver):
    eff = future()
    payload = {"code": "lab", "name": "Lab", "unit_type": "center", "parent_code": "fac_b"}
    cr = propose(admin, ChangeKind.CREATE, None, payload, eff)
    cr_svc.approve(cr, decider=approver)
    unit = OrganizationUnit.objects.get(code="lab")
    v = version_on(unit, eff)
    assert v.parent_unit == tree["fac_b"] and v.change_request == cr
    assert not OrganizationUnitVersion.objects.filter(unit=unit, valid_from__lt=eff).exists()


def test_close_ends_the_unit_but_not_while_it_has_children(tree, admin, approver):
    eff = future()
    blocked = propose(admin, ChangeKind.CLOSE, tree["fac_a"], eff=eff)
    with pytest.raises(ChangeConflict):
        cr_svc.approve(blocked, decider=approver)
    cr_svc.approve(propose(admin, ChangeKind.CLOSE, tree["dept"], eff=eff), decider=approver)
    assert version_on(tree["dept"], eff - timedelta(days=1)).valid_to == eff
    assert not OrganizationUnitVersion.objects.filter(
        services.as_of_q(eff), unit=tree["dept"]
    ).exists()  # noqa: E501


def test_stale_request_conflicts_when_structure_changed_after_proposal(tree, admin, approver):
    eff = future()
    first = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "A"}, eff)
    second = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "B"}, eff)
    cr_svc.approve(first, decider=approver)
    with pytest.raises(ChangeConflict):
        cr_svc.approve(second, decider=approver)
    second.refresh_from_db()
    assert second.status == ChangeStatus.PROPOSED
    assert version_on(tree["dept"], eff).name == "A"


def test_effective_date_that_has_passed_cannot_be_approved(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"}, timezone.localdate())
    OrganizationChangeRequest.objects.filter(pk=cr.pk)  # content stays immutable; use the clock
    from unittest import mock

    with (
        mock.patch.object(
            cr_svc.timezone, "localdate", return_value=timezone.localdate() + timedelta(days=1)
        ),
        pytest.raises(ChangeConflict),
    ):
        cr_svc.approve(cr, decider=approver)


# ---- who decides ---------------------------------------------------------------------------


def test_author_cannot_decide_their_own_proposal(tree, admin):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    for fn in (cr_svc.approve, cr_svc.reject):
        with pytest.raises(PermissionDenied):
            fn(cr, decider=admin)
    cr.refresh_from_db()
    assert cr.status == ChangeStatus.PROPOSED
    assert AuditEvent.objects.filter(action="org.change.approve", outcome="denied").exists()


def test_database_rejects_self_decision_even_when_bypassing_the_service(tree, admin):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    with pytest.raises(IntegrityError), transaction.atomic():
        OrganizationChangeRequest.objects.filter(pk=cr.pk).update(
            status="approved", decided_by=admin, decided_at=timezone.now()
        )


def test_reject_writes_no_structure_and_is_final(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    before = OrganizationUnitVersion.objects.count()
    cr_svc.reject(cr, decider=approver, note="no")
    cr.refresh_from_db()
    assert cr.status == ChangeStatus.REJECTED and cr.decision_note == "no"
    assert OrganizationUnitVersion.objects.count() == before
    with pytest.raises(ChangeConflict):  # P2-18: not reopened
        cr_svc.approve(cr, decider=approver)


def test_decision_note_is_length_limited(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    with pytest.raises(ValidationError):
        cr_svc.reject(cr, decider=approver, note="x" * 501)


def test_only_the_author_can_withdraw_and_only_while_undecided(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    with pytest.raises(PermissionDenied):
        cr_svc.withdraw(cr, actor=approver)
    assert AuditEvent.objects.filter(action="org.change.withdraw", outcome="denied").exists()
    cr_svc.withdraw(cr, actor=admin)
    cr.refresh_from_db()
    assert cr.status == ChangeStatus.WITHDRAWN and cr.decided_by is None
    with pytest.raises(ChangeConflict):
        cr_svc.approve(cr, decider=approver)
    with pytest.raises(ChangeConflict):
        cr_svc.withdraw(cr, actor=admin)


def test_audit_never_contains_the_note_or_payload(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "SecretName"})
    cr_svc.reject(cr, decider=approver, note="private-reason")
    dump = " ".join(f"{e.action}{e.object_type}{e.object_id}" for e in AuditEvent.objects.all())
    assert "SecretName" not in dump and "private-reason" not in dump


# ---- database guards -----------------------------------------------------------------------


def test_decided_request_is_immutable_and_undeletable(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    cr_svc.reject(cr, decider=approver)
    for stmt in (
        lambda: OrganizationChangeRequest.objects.filter(pk=cr.pk).update(decision_note="edit"),
        lambda: OrganizationChangeRequest.objects.filter(pk=cr.pk).update(status="proposed"),
        lambda: OrganizationChangeRequest.objects.filter(pk=cr.pk).delete(),
    ):
        with pytest.raises(DatabaseError), transaction.atomic():
            stmt()


def test_proposal_content_is_immutable_even_while_proposed(tree, admin):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    for change in (
        {"effective_from": future(99)},
        {"payload": {"name": "other"}},
        {"kind": ChangeKind.CLOSE},
    ):
        with pytest.raises(DatabaseError), transaction.atomic():
            OrganizationChangeRequest.objects.filter(pk=cr.pk).update(**change)


def test_inconsistent_status_rows_are_rejected(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    with pytest.raises(IntegrityError), transaction.atomic():  # approved without decider
        OrganizationChangeRequest.objects.filter(pk=cr.pk).update(status="approved")


def test_version_link_to_the_request_cannot_be_rewritten(tree, admin, approver):
    cr = propose(admin, ChangeKind.RENAME, tree["dept"], {"name": "x"})
    cr_svc.approve(cr, decider=approver)
    new = version_on(tree["dept"], cr.effective_from)
    with pytest.raises(DatabaseError), transaction.atomic():
        OrganizationUnitVersion.objects.filter(pk=new.pk).update(change_request=None)


# ---- concurrency (test #10) ----------------------------------------------------------------


GUARDED_TABLES = (
    "audit_auditevent",
    "organization_organizationunit",
    "organization_organizationunitversion",
    "organization_organizationchangerequest",
    "access_roleassignment",
    "access_supervisionscope",
)


@pytest.fixture
def committed_db(django_db_setup, django_db_blocker):
    """Real commits (threads need them). The append-only guards also block Django's flush, so
    teardown lifts them on the *test* database only, truncates, and puts them back."""
    with django_db_blocker.unblock():
        yield
        with transaction.atomic(), connection.cursor() as cur:
            for table in GUARDED_TABLES:
                cur.execute(f"ALTER TABLE {table} DISABLE TRIGGER USER")  # noqa: S608
            cur.execute("TRUNCATE accounts_user, organization_organizationunit CASCADE")
            cur.execute("TRUNCATE audit_auditevent")
            for table in GUARDED_TABLES:
                cur.execute(f"ALTER TABLE {table} ENABLE TRIGGER USER")  # noqa: S608


def test_parallel_decisions_only_one_wins(committed_db):
    admin, approver = mkuser("admin"), mkuser("approver")
    root = OrganizationUnit.objects.create(code="root")
    dept = OrganizationUnit.objects.create(code="dept")
    services.create_version(unit=root, name="Root", unit_type=UnitType.UNIVERSITY, valid_from=START)
    services.create_version(
        unit=dept, name="Dept", unit_type=UnitType.DEPARTMENT, parent_unit=root, valid_from=START
    )
    other = mkuser("approver2")
    cr = propose(admin, ChangeKind.RENAME, dept, {"name": "Winner"})
    barrier = threading.Barrier(4)
    results = []

    def run(action, who):
        try:
            barrier.wait(timeout=10)
            action(cr, decider=who)
            results.append("ok")
        except ChangeConflict:
            results.append("conflict")
        except Exception as exc:  # noqa: BLE001 - surfaced by the assertion below
            results.append(repr(exc))
        finally:
            connection.close()

    jobs = [
        (cr_svc.approve, approver), (cr_svc.approve, other),
        (cr_svc.reject, approver), (cr_svc.reject, other),
    ]  # fmt: skip
    threads = [threading.Thread(target=run, args=job) for job in jobs]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=30)
    assert sorted(results) == ["conflict", "conflict", "conflict", "ok"], results
    cr.refresh_from_db()
    assert cr.status in (ChangeStatus.APPROVED, ChangeStatus.REJECTED)
    versions = OrganizationUnitVersion.objects.filter(unit=dept, change_request=cr).count()
    assert versions == (1 if cr.status == ChangeStatus.APPROVED else 0)
