"""Policy for the structure-change workflow (milestone 2.4): role x action matrix + negatives."""

from datetime import date, timedelta

import pytest
from django.contrib.auth.models import AnonymousUser
from django.utils import timezone

from apps import policy
from apps.access.models import Role
from apps.organization import change_requests as cr_svc
from apps.organization.models import ChangeKind, OrganizationChangeRequest

pytestmark = pytest.mark.django_db

PROPOSE, READ, DECIDE, WITHDRAW = (
    "org.change.propose",
    "org.change.read",
    "org.change.decide",
    "org.change.withdraw",
)

# role -> (unit code or None). Every Phase 2 role, bound to a suitable synthetic unit.
ROLE_UNITS = {
    Role.TECH_ADMIN: None,
    Role.RECTOR: None,
    Role.VICE_RECTOR: None,
    Role.DEAN: "faculty-a",
    Role.UNIT_HEAD: "dept-1",
    Role.APPROVER: "dept-1",
    Role.PUBLISHER: None,
    Role.ORG_STRUCTURE_APPROVER: None,
}
# Permission matrix (non-object actions); decide/withdraw are object actions, tested below.
EXPECTED = {
    PROPOSE: {Role.TECH_ADMIN},
    READ: {Role.TECH_ADMIN, Role.RECTOR, Role.ORG_STRUCTURE_APPROVER},
}


@pytest.fixture
def author(make_user, grant):
    user = make_user("author")
    grant(user, Role.TECH_ADMIN)
    return user


@pytest.fixture
def request_obj(org, author):
    return cr_svc.propose(
        kind=ChangeKind.RENAME,
        target_unit=org["dept-1"],
        payload={"name": "X"},
        effective_from=timezone.localdate() + timedelta(days=5),
        actor=author,
    )


def user_with(role, make_user, grant, org, **kwargs):
    user = make_user(role.value)
    unit = org[ROLE_UNITS[role].removeprefix("demo-")] if ROLE_UNITS[role] else None
    grant(user, role, unit, **kwargs)
    return user


@pytest.mark.parametrize("action", [PROPOSE, READ])
@pytest.mark.parametrize("role", list(ROLE_UNITS))
def test_role_matrix(action, role, make_user, grant, org):
    user = user_with(role, make_user, grant, org)
    assert policy.can(user, action) is (role in EXPECTED[action])


def test_only_the_org_approver_may_decide_and_never_the_author(
    make_user, grant, org, author, request_obj
):
    for role in ROLE_UNITS:
        user = user_with(role, make_user, grant, org)
        assert policy.can(user, DECIDE, request_obj) is (role == Role.ORG_STRUCTURE_APPROVER)
    # tech_admin cannot decide, even their own; an approver who is also author cannot either
    assert policy.can(author, DECIDE, request_obj) is False
    both = make_user("both")
    grant(both, Role.TECH_ADMIN)
    grant(both, Role.ORG_STRUCTURE_APPROVER)
    own = cr_svc.propose(
        kind=ChangeKind.CLOSE,
        target_unit=org["dept-1"],
        payload={},
        effective_from=timezone.localdate() + timedelta(days=5),
        actor=both,
    )
    assert policy.can(both, DECIDE, own) is False  # P2-21
    assert policy.can(both, DECIDE, request_obj) is True


def test_withdraw_is_author_only(make_user, grant, org, author, request_obj):
    other_admin = user_with(Role.TECH_ADMIN, make_user, grant, org)
    approver = user_with(Role.ORG_STRUCTURE_APPROVER, make_user, grant, org)
    assert policy.can(author, WITHDRAW, request_obj) is True
    assert policy.can(other_admin, WITHDRAW, request_obj) is False
    assert policy.can(approver, WITHDRAW, request_obj) is False


@pytest.mark.parametrize("action", [DECIDE, WITHDRAW])
def test_object_actions_are_denied_without_a_request_object(action, make_user, grant, org):
    for role in (Role.TECH_ADMIN, Role.ORG_STRUCTURE_APPROVER):
        assert policy.can(user_with(role, make_user, grant, org), action) is False
        assert policy.can(user_with(role, make_user, grant, org), action, obj=object()) is False


def test_expired_or_future_roles_grant_nothing(make_user, grant, org, request_obj):
    today = timezone.localdate()
    expired = make_user("expired")
    grant(expired, Role.ORG_STRUCTURE_APPROVER, valid_from=date(2024, 1, 1), valid_to=today)
    future = make_user("future")
    grant(future, Role.ORG_STRUCTURE_APPROVER, valid_from=today + timedelta(days=1))
    for user in (expired, future):
        assert policy.can(user, READ) is False
        assert policy.can(user, DECIDE, request_obj) is False
    assert policy.can(expired, READ, at=today - timedelta(days=1)) is True


def test_inactive_and_anonymous_users_are_denied(make_user, grant, org, request_obj):
    user = user_with(Role.ORG_STRUCTURE_APPROVER, make_user, grant, org)
    user.is_active = False
    admin = user_with(Role.TECH_ADMIN, make_user, grant, org)
    admin.is_active = False
    for actor in (user, admin, AnonymousUser(), None):
        for action in (PROPOSE, READ, DECIDE, WITHDRAW):
            assert policy.can(actor, action, request_obj) is False


def test_scope_queryset_for_change_requests(make_user, grant, org, request_obj):
    qs = OrganizationChangeRequest.objects.all()
    for role in ROLE_UNITS:
        user = user_with(role, make_user, grant, org)
        visible = policy.scope_queryset(user, qs).count()
        assert visible == (1 if role in EXPECTED[READ] else 0), role
    assert policy.scope_queryset(AnonymousUser(), qs).count() == 0


def test_a_scoped_dean_does_not_gain_change_access_through_the_unit_tree(
    make_user, grant, org, request_obj
):
    dean = user_with(Role.DEAN, make_user, grant, org)  # dean of the faculty owning dept-1
    assert policy.can(dean, READ) is False
    assert policy.can(dean, DECIDE, request_obj) is False
