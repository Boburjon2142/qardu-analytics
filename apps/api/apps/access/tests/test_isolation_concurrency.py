"""Milestone 2.5: races that must end in exactly one consistent outcome (negative test #10).

Real threads on real connections (`committed_db`). Each test fires several writers through a
barrier at the same moment and then checks both the outcomes and the resulting rows.
"""

import threading
from datetime import date, timedelta

import pytest
from django.core.exceptions import ValidationError
from django.db import connection
from django.utils import timezone

from apps.access import services as access
from apps.access.models import Role, RoleAssignment
from apps.accounts.models import User
from apps.audit.models import AuditEvent
from apps.organization import change_requests as cr_svc
from apps.organization import services as org
from apps.organization.change_requests import ChangeConflict
from apps.organization.models import (
    ChangeKind,
    OrganizationUnit,
    OrganizationUnitVersion,
    UnitType,
)

START = date(2024, 9, 1)


def mkuser(name):
    return User.objects.create_user(
        email=f"{name}@example.org", password=None, full_name=name, is_active=True
    )


def race(jobs, timeout=30):
    """Run each callable in its own thread, released together; return outcomes by name."""
    barrier = threading.Barrier(len(jobs))
    results = [None] * len(jobs)

    def run(i, job):
        try:
            barrier.wait(timeout=10)
            job()
            results[i] = "ok"
        except (ChangeConflict, ValidationError) as exc:
            results[i] = type(exc).__name__
        except Exception as exc:  # noqa: BLE001 - an unexpected type is a finding, not a pass
            results[i] = "UNEXPECTED " + repr(exc)
        finally:
            connection.close()

    threads = [threading.Thread(target=run, args=(i, j)) for i, j in enumerate(jobs)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=timeout)
    return results


@pytest.fixture
def tree(committed_db):
    root = OrganizationUnit.objects.create(code="root")
    fac = OrganizationUnit.objects.create(code="fac")
    org.create_version(unit=root, name="Root", unit_type=UnitType.UNIVERSITY, valid_from=START)
    org.create_version(
        unit=fac, name="Fac", unit_type=UnitType.FACULTY, parent_unit=root, valid_from=START
    )
    return {"root": root, "fac": fac}


def test_parallel_identical_grants_create_exactly_one(tree):
    user = mkuser("grantee")
    jobs = [
        lambda: access.assign_role(
            user=user, role=Role.RECTOR, valid_from=START, backdate_allowed=True
        )
        for _ in range(6)
    ]
    results = race(jobs)
    assert results.count("ok") == 1, results
    assert results.count("ValidationError") == 5, results
    assert RoleAssignment.objects.filter(user=user, role=Role.RECTOR).count() == 1


def test_parallel_grants_to_overlapping_periods_never_overlap(tree):
    user = mkuser("grantee")
    spans = [(START + timedelta(days=i), START + timedelta(days=i + 40)) for i in range(5)]
    jobs = [
        lambda a=a, b=b: access.assign_role(
            user=user, role=Role.PUBLISHER, valid_from=a, valid_to=b, backdate_allowed=True
        )
        for a, b in spans
    ]
    results = race(jobs)
    assert not [r for r in results if r.startswith("UNEXPECTED")], results
    assert results.count("ok") == 1, results  # every span overlaps every other


def test_parallel_revocations_of_one_grant_stay_consistent(tree):
    user = mkuser("grantee")
    grant = access.assign_role(user=user, role=Role.RECTOR, valid_from=START, backdate_allowed=True)
    actor = mkuser("admin")
    results = race([lambda: access.revoke_role(grant, actor=actor) for _ in range(4)])
    assert not [r for r in results if r.startswith("UNEXPECTED")], results
    grant.refresh_from_db()
    assert grant.valid_to == timezone.localdate()


def test_two_proposals_creating_the_same_unit_cannot_both_win(tree):
    admin, approver_a, approver_b = mkuser("admin"), mkuser("appr-a"), mkuser("appr-b")
    eff = timezone.localdate() + timedelta(days=10)
    payload = {"code": "newdept", "name": "New", "unit_type": "department", "parent_code": "fac"}
    # Different codes are not racing; two proposals for the SAME code are only possible while
    # the unit does not exist yet, which is exactly the window this test uses.
    one = cr_svc.propose(
        kind=ChangeKind.CREATE, target_unit=None, payload=payload, effective_from=eff, actor=admin
    )
    two = cr_svc.propose(
        kind=ChangeKind.CREATE, target_unit=None, payload=payload, effective_from=eff, actor=admin
    )
    results = race(
        [
            lambda: cr_svc.approve(one, decider=approver_a),
            lambda: cr_svc.approve(two, decider=approver_b),
        ]
    )
    assert results.count("ok") == 1, results
    assert not [r for r in results if r.startswith("UNEXPECTED")], results
    assert OrganizationUnit.objects.filter(code="newdept").count() == 1
    assert OrganizationUnitVersion.objects.filter(unit__code="newdept").count() == 1


def test_parallel_conflicting_structure_changes_leave_a_valid_history(tree):
    """Two different approved changes to one unit on one date: no overlap, no lost version."""
    admin, approver_a, approver_b = mkuser("admin"), mkuser("appr-a"), mkuser("appr-b")
    eff = timezone.localdate() + timedelta(days=10)
    a = cr_svc.propose(
        kind=ChangeKind.RENAME, target_unit=tree["fac"], payload={"name": "Alpha"},
        effective_from=eff, actor=admin,
    )  # fmt: skip
    b = cr_svc.propose(
        kind=ChangeKind.RENAME, target_unit=tree["fac"], payload={"name": "Beta"},
        effective_from=eff, actor=admin,
    )  # fmt: skip
    results = race(
        [
            lambda: cr_svc.approve(a, decider=approver_a),
            lambda: cr_svc.approve(b, decider=approver_b),
        ]
    )
    assert not [r for r in results if r.startswith("UNEXPECTED")], results
    assert results.count("ok") == 1, results
    versions = list(OrganizationUnitVersion.objects.filter(unit=tree["fac"]).order_by("valid_from"))
    assert len(versions) == 2  # the original (closed on the date) + exactly one new version
    open_versions = [v for v in versions if v.valid_to is None]
    assert len(open_versions) == 1


def test_parallel_audit_writes_are_all_kept(tree):
    from apps.audit.services import record

    before = AuditEvent.objects.count()

    def write():
        record(None, action="isolation.race", outcome="success", actor=None)

    results = race([write for _ in range(10)])
    assert results == ["ok"] * 10, results
    assert AuditEvent.objects.count() - before == 10
