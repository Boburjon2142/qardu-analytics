"""Milestone 2.5: role x unit isolation matrix against an independent oracle (tests #1, #5).

Expectations are written out by hand from the permission matrix (phase-2-plan §2, P2-3, P2-9,
P2-12) rather than computed by the policy module, so a regression in `apps.policy` cannot
silently change both sides of the comparison.

Demo structure today: root > faculty-a > dept-1 ; root > faculty-b > dept-2 ; root > center.
"""

import pytest

from apps.access.models import Role

pytestmark = pytest.mark.django_db

ALL = {"root", "faculty-a", "faculty-b", "dept-1", "dept-2", "center"}

# actor -> (role, unit code or None) ; vice rector scope is added separately
ACTORS = {
    "rector": (Role.RECTOR, None),
    "tech_admin": (Role.TECH_ADMIN, None),
    "org_structure_approver": (Role.ORG_STRUCTURE_APPROVER, None),
    "dean_a": (Role.DEAN, "faculty-a"),
    "dean_b": (Role.DEAN, "faculty-b"),
    "head_dept1": (Role.UNIT_HEAD, "dept-1"),
    "approver_center": (Role.APPROVER, "center"),
    "vice_dept2": (Role.VICE_RECTOR, None),  # supervises dept-2 only
    "publisher": (Role.PUBLISHER, None),
    "no_role": (None, None),
}

# Units whose detail the actor may read: own scope plus ancestors (breadcrumb, P2-3).
DETAIL = {
    "rector": ALL,
    "tech_admin": ALL,
    "org_structure_approver": ALL,
    "dean_a": {"root", "faculty-a", "dept-1"},
    "dean_b": {"root", "faculty-b", "dept-2"},
    "head_dept1": {"root", "faculty-a", "dept-1"},
    "approver_center": {"root", "center"},
    "vice_dept2": {"root", "faculty-b", "dept-2"},
    "publisher": set(),
    "no_role": set(),
}
# History is readable only inside the real scope, never for breadcrumb ancestors (P2-12).
HISTORY = {
    "rector": ALL,
    "tech_admin": ALL,
    "org_structure_approver": ALL,
    "dean_a": {"faculty-a", "dept-1"},
    "dean_b": {"faculty-b", "dept-2"},
    "head_dept1": {"dept-1"},
    "approver_center": {"center"},
    "vice_dept2": {"dept-2"},
    "publisher": set(),
    "no_role": set(),
}


@pytest.fixture
def actors(org, make_user, grant, supervise, client_for):
    clients = {}
    for name, (role, unit) in ACTORS.items():
        user = make_user(name)
        if role is not None:
            grant(user, role, org[unit] if unit else None)
        if name == "vice_dept2":
            supervise(user, org["dept-2"])
        clients[name] = client_for(user)
    return clients


def _strip(response):
    """Body without per-request noise, to compare 'hidden' with 'does not exist'."""
    body = response.json() if response.content else None
    return response.status_code, body


@pytest.mark.parametrize("actor", ACTORS)
def test_list_returns_exactly_the_expected_units(actor, actors):
    response = actors[actor].get("/api/v1/org/units/")
    assert response.status_code == 200
    seen = {row["code"].removeprefix("demo-") for row in response.json()["results"]}
    assert seen == DETAIL[actor]


@pytest.mark.parametrize("unit", sorted(ALL))
@pytest.mark.parametrize("actor", ACTORS)
def test_detail_matrix(actor, unit, actors, org):
    response = actors[actor].get(f"/api/v1/org/units/{org[unit].pk}/")
    assert response.status_code == (200 if unit in DETAIL[actor] else 404), (actor, unit)


@pytest.mark.parametrize("unit", sorted(ALL))
@pytest.mark.parametrize("actor", ACTORS)
def test_history_matrix(actor, unit, actors, org):
    response = actors[actor].get(f"/api/v1/org/units/{org[unit].pk}/history/")
    assert response.status_code == (200 if unit in HISTORY[actor] else 404), (actor, unit)


@pytest.mark.parametrize("path", ["", "history/"])
@pytest.mark.parametrize("actor", [a for a in ACTORS if a not in ("rector", "tech_admin")])
def test_hidden_unit_is_indistinguishable_from_a_missing_one(actor, path, actors, org):
    """No existence oracle: a unit outside scope answers exactly like an id that was never used."""
    client = actors[actor]
    hidden = [u for u in ALL if u not in (HISTORY[actor] if path else DETAIL[actor])]
    if not hidden:
        pytest.skip("actor sees everything on this endpoint")
    missing = _strip(client.get(f"/api/v1/org/units/987654/{path}"))
    for unit in hidden:
        assert _strip(client.get(f"/api/v1/org/units/{org[unit].pk}/{path}")) == missing


@pytest.mark.parametrize("actor", ACTORS)
def test_as_of_cannot_widen_scope(actor, actors, org):
    """Asking for another date never reveals units that the actor's scope excludes."""
    for as_of in ("2024-01-01", "2025-01-01", "2025-09-01", "2099-01-01"):
        response = actors[actor].get(f"/api/v1/org/units/?as_of={as_of}")
        assert response.status_code == 200
        seen = {row["code"].removeprefix("demo-") for row in response.json()["results"]}
        if actor in ("rector", "tech_admin", "org_structure_approver"):
            assert seen <= ALL
        else:
            # dean/head/vice rector keep to their own units (+ ancestors) on any date
            allowed = DETAIL[actor] | {
                "dean_a": {"dept-2"},  # dept-2 sat under faculty A before 2025-09-01
                "vice_dept2": {"faculty-a"},  # breadcrumb of dept-2 on earlier dates
            }.get(actor, set())
            assert seen <= allowed, (actor, as_of, seen - allowed)


@pytest.mark.parametrize(
    "actor",
    ["dean_a", "dean_b", "head_dept1", "approver_center", "vice_dept2", "publisher", "no_role"],
)
def test_unauthorised_roles_cannot_use_change_requests_or_admin_api(actor, actors):
    client = actors[actor]
    for url in ("/api/v1/access/role-assignments/", "/api/v1/access/supervision-scopes/"):
        assert client.get(url).status_code == 403
    # reads of change requests: no right to read at all -> 404/403, never 200 with data
    response = client.get("/api/v1/org/change-requests/")
    assert response.status_code in (403, 404) or response.json().get("results") == []
