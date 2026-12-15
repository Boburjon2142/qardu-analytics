"""Structure-change API (milestone 2.4): flow, 404/403/409 mapping, CSRF, audit."""

import time
from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.access.models import Role
from apps.accounts.middleware import SESSION_STARTED_KEY
from apps.audit.models import AuditEvent
from apps.organization.models import OrganizationChangeRequest, OrganizationUnitVersion

pytestmark = pytest.mark.django_db
URL = "/api/v1/org/change-requests/"


def eff(days=10):
    return (timezone.localdate() + timedelta(days=days)).isoformat()


@pytest.fixture
def actors(make_user, grant):
    out = {}
    for name, role in (
        ("admin", Role.TECH_ADMIN),
        ("approver", Role.ORG_STRUCTURE_APPROVER),
        ("rector", Role.RECTOR),
    ):
        out[name] = make_user(name)
        grant(out[name], role)
    return out


def body(org, **over):
    data = {
        "kind": "rename",
        "target_unit": org["dept-1"].pk,
        "payload": {"name": "Renamed"},
        "effective_from": eff(),
    }
    data.update(over)
    return data


def create(client_for, actors, org, **over):
    r = client_for(actors["admin"]).post(URL, body(org, **over), format="json")
    assert r.status_code == 201, r.content
    return r.json()


def test_full_flow_propose_approve_applies_the_change(client_for, actors, org):
    cr = create(client_for, actors, org)
    assert cr["status"] == "proposed" and cr["proposed_by"] == actors["admin"].pk
    approver = client_for(actors["approver"])
    r = approver.post(f"{URL}{cr['id']}/approve/", {"decision_note": "ok"}, format="json")
    assert r.status_code == 200 and r.json()["status"] == "approved"
    assert r.json()["decided_by"] == actors["approver"].pk
    assert OrganizationUnitVersion.objects.filter(
        change_request_id=cr["id"], name="Renamed"
    ).exists()


def test_reject_and_withdraw_flows(client_for, actors, org):
    a = create(client_for, actors, org)
    r = client_for(actors["approver"]).post(f"{URL}{a['id']}/reject/", {}, format="json")
    assert r.status_code == 200 and r.json()["status"] == "rejected"
    b = create(client_for, actors, org)
    r = client_for(actors["admin"]).post(f"{URL}{b['id']}/withdraw/")
    assert r.status_code == 200 and r.json()["status"] == "withdrawn"


def test_list_detail_filters_and_pagination(client_for, actors, org):
    a, b = create(client_for, actors, org), create(client_for, actors, org)
    client_for(actors["approver"]).post(f"{URL}{a['id']}/reject/", {}, format="json")
    for who in ("admin", "rector", "approver"):
        c = client_for(actors[who])
        assert c.get(f"{URL}{b['id']}/").json()["id"] == b["id"]
        listing = c.get(URL).json()
        assert listing["count"] == 2 and len(listing["results"]) == 2
        assert [x["id"] for x in c.get(URL + "?status=proposed").json()["results"]] == [b["id"]]
        assert c.get(URL + "?kind=close").json()["count"] == 0
    assert client_for(actors["rector"]).get(URL + "?status=nope").status_code == 400


def test_users_without_read_access_get_404_not_403(client_for, actors, org, make_user, grant):
    cr = create(client_for, actors, org)
    users = {}
    for role in (Role.VICE_RECTOR, Role.DEAN, Role.UNIT_HEAD, Role.APPROVER, Role.PUBLISHER):
        u = make_user(role.value)
        unit = {"dean": org["faculty-a"], "unit_head": org["dept-1"], "approver": org["dept-1"]}
        grant(u, role, unit.get(role.value))
        users[role] = u
    nobody = make_user("nobody")
    for u in [*users.values(), nobody]:
        c = client_for(u)
        assert c.get(URL).status_code == 404
        assert c.get(f"{URL}{cr['id']}/").status_code == 404
        assert c.post(URL, body(org), format="json").status_code == 404
        for action in ("approve", "reject", "withdraw"):
            assert c.post(f"{URL}{cr['id']}/{action}/", {}, format="json").status_code == 404
    assert OrganizationUnitVersion.objects.filter(change_request_id=cr["id"]).count() == 0


def test_readers_without_the_action_get_403_and_it_is_audited(client_for, actors, org):
    cr = create(client_for, actors, org)
    rector, admin, approver = (client_for(actors[k]) for k in ("rector", "admin", "approver"))
    assert rector.post(URL, body(org), format="json").status_code == 403  # may read, not propose
    assert approver.post(URL, body(org), format="json").status_code == 403
    for c in (rector, admin):  # only the approver decides; tex. admin never does
        assert c.post(f"{URL}{cr['id']}/approve/", {}, format="json").status_code == 403
        assert c.post(f"{URL}{cr['id']}/reject/", {}, format="json").status_code == 403
    assert approver.post(f"{URL}{cr['id']}/withdraw/").status_code == 403  # not the author
    assert rector.post(f"{URL}{cr['id']}/withdraw/").status_code == 403
    assert client_for(actors["admin"]).get(f"{URL}{cr['id']}/").json()["status"] == "proposed"
    denied = AuditEvent.objects.filter(outcome="denied")
    for action in ("org.change.propose", "org.change.approve", "org.change.reject",
                   "org.change.withdraw"):  # fmt: skip
        assert denied.filter(action=action).exists(), action


def test_author_who_is_also_approver_cannot_decide_own_proposal(client_for, actors, grant, org):
    grant(actors["admin"], Role.ORG_STRUCTURE_APPROVER)
    cr = create(client_for, actors, org)
    r = client_for(actors["admin"]).post(f"{URL}{cr['id']}/approve/", {}, format="json")
    assert r.status_code == 403
    assert (
        client_for(actors["approver"])
        .post(f"{URL}{cr['id']}/approve/", {}, format="json")
        .status_code
        == 200
    )


def test_decided_request_returns_409(client_for, actors, org):
    cr = create(client_for, actors, org)
    approver = client_for(actors["approver"])
    assert approver.post(f"{URL}{cr['id']}/reject/", {}, format="json").status_code == 200
    for action in ("approve", "reject"):
        r = approver.post(f"{URL}{cr['id']}/{action}/", {}, format="json")
        assert r.status_code == 409 and r.json()["code"] == "conflict"
    assert client_for(actors["admin"]).post(f"{URL}{cr['id']}/withdraw/").status_code == 409


def test_structural_conflict_on_approval_is_409_and_nothing_changes(client_for, actors, org):
    create(client_for, actors, org, kind="close", target_unit=org["faculty-a"].pk, payload={})
    cr = client_for(actors["admin"]).get(URL).json()["results"][0]
    before = OrganizationUnitVersion.objects.count()
    r = client_for(actors["approver"]).post(f"{URL}{cr['id']}/approve/", {}, format="json")
    assert r.status_code == 409  # faculty-a still has child units
    assert OrganizationUnitVersion.objects.count() == before
    assert client_for(actors["admin"]).get(f"{URL}{cr['id']}/").json()["status"] == "proposed"


@pytest.mark.parametrize(
    "over",
    [
        {"kind": "explode"},
        {"payload": {}},
        {"payload": {"name": "x", "evil": "<script>"}},
        {"payload": "not-an-object"},
        {"effective_from": "2020-01-01"},
        {"effective_from": "not-a-date"},
        {"target_unit": 999999},
        {"target_unit": None},
    ],
)
def test_invalid_proposals_are_400(client_for, actors, org, over):
    r = client_for(actors["admin"]).post(URL, body(org, **over), format="json")
    assert r.status_code == 400, r.content
    assert client_for(actors["admin"]).get(URL).json()["count"] == 0


def test_over_long_decision_note_is_400(client_for, actors, org):
    cr = create(client_for, actors, org)
    r = client_for(actors["approver"]).post(
        f"{URL}{cr['id']}/reject/", {"decision_note": "x" * 501}, format="json"
    )
    assert r.status_code == 400


def test_anonymous_is_denied_everywhere(client_for, actors, org):
    cr = create(client_for, actors, org)
    anon = APIClient()
    assert anon.get(URL).status_code in (401, 403)
    assert anon.post(URL, body(org), format="json").status_code in (401, 403)
    for suffix in ("", "approve/", "reject/", "withdraw/"):
        method = anon.get if suffix == "" else anon.post
        assert method(f"{URL}{cr['id']}/{suffix}").status_code in (401, 403)


def test_writes_require_csrf_for_session_users(actors, org):
    client = APIClient(enforce_csrf_checks=True)
    client.force_login(actors["admin"])
    session = client.session  # the absolute-timeout middleware needs a start time
    session[SESSION_STARTED_KEY] = time.time()
    session.save()
    assert client.get(URL).status_code == 200  # authenticated; reads need no token
    r = client.post(URL, body(org), format="json")
    assert r.status_code == 403 and "CSRF" in r.json()["detail"]
    assert not OrganizationChangeRequest.objects.exists()
    client.get("/api/v1/auth/csrf/")
    token = client.cookies["csrftoken"].value
    ok = client.post(URL, body(org), format="json", HTTP_X_CSRFTOKEN=token)
    assert ok.status_code == 201


def test_responses_and_audit_do_not_leak_decision_note_or_payload(client_for, actors, org):
    cr = create(client_for, actors, org, payload={"name": "SecretName"})
    client_for(actors["approver"]).post(
        f"{URL}{cr['id']}/reject/", {"decision_note": "private-reason"}, format="json"
    )
    dump = " ".join(
        f"{e.action}|{e.object_type}|{e.object_id}|{e.request_id}" for e in AuditEvent.objects.all()
    )
    assert "SecretName" not in dump and "private-reason" not in dump
