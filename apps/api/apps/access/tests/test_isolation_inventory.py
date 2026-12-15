"""Milestone 2.5: every /api/v1/ route is checked automatically (negative tests #7, #9, #11).

The routes are discovered from the URL configuration, so a new endpoint added later is covered
without touching this file: it must deny anonymous callers and enforce CSRF, or be added to the
short, explicit PUBLIC_ROUTES list below (a conscious, reviewable decision).
"""

import time

import pytest
from django.urls import URLPattern, URLResolver, get_resolver
from rest_framework.test import APIClient

from apps.access.models import Role
from apps.accounts.middleware import SESSION_STARTED_KEY

pytestmark = pytest.mark.django_db

# Routes that are open on purpose (health probes, CSRF bootstrap, login itself).
PUBLIC_ROUTES = {
    "api/v1/health/",
    "api/v1/health/ready/",
    "api/v1/version/",
    "api/v1/auth/csrf/",
    "api/v1/auth/login/",
}
UNSAFE = ("post", "put", "patch", "delete")


def _walk(patterns, prefix=""):
    for p in patterns:
        route = prefix + str(p.pattern)
        if isinstance(p, URLResolver):
            yield from _walk(p.url_patterns, route)
        elif isinstance(p, URLPattern):
            yield route


def _api_routes():
    return sorted(r for r in _walk(get_resolver().url_patterns) if r.startswith("api/v1/"))


def _concrete(route):
    for token in ("<int:pk>", "<int:id>"):
        route = route.replace(token, "1")
    assert "<" not in route, f"unhandled path converter in {route}"
    return "/" + route


PROTECTED = [r for r in _api_routes() if r not in PUBLIC_ROUTES]


def test_public_allowlist_has_no_stale_entries():
    assert PUBLIC_ROUTES <= set(_api_routes())


def test_inventory_is_not_empty():
    assert len(PROTECTED) >= 10


@pytest.mark.parametrize("route", PROTECTED)
@pytest.mark.parametrize("method", ("get", *UNSAFE))
def test_anonymous_is_denied_on_every_protected_route(route, method, org):
    response = getattr(APIClient(), method)(_concrete(route), {}, format="json")
    assert response.status_code in (401, 403), (method, route, response.status_code)


@pytest.mark.parametrize("route", PROTECTED)
@pytest.mark.parametrize("method", UNSAFE)
def test_session_user_without_csrf_token_is_rejected(route, method, org, make_user, grant):
    admin = make_user("admin")
    grant(admin, Role.TECH_ADMIN)
    client = APIClient(enforce_csrf_checks=True)
    client.force_login(admin)
    session = client.session
    session[SESSION_STARTED_KEY] = time.time()  # as LoginView does; else the session is void
    session.save()
    # Precondition: the session really authenticates, so the 403 below can only be CSRF.
    assert client.get("/api/v1/access/me/").status_code == 200
    response = getattr(client, method)(_concrete(route), {}, format="json")
    assert response.status_code == 403, (method, route, response.status_code)
    assert "CSRF" in response.content.decode(), (method, route)


def test_no_route_exposes_the_audit_log():
    """AuditEvent is append-only and has no API at all in Phase 2 (negative test #9, API side)."""
    assert not [r for r in _api_routes() if "audit" in r.lower()]


@pytest.mark.parametrize("route", ["api/v1/audit/", "api/v1/audit/events/", "api/v1/audit/1/"])
def test_audit_paths_do_not_exist_even_for_admins(route, org, make_user, grant, client_for):
    admin = make_user("admin")
    grant(admin, Role.TECH_ADMIN)
    client = client_for(admin)
    for method in ("get", *UNSAFE):
        assert getattr(client, method)("/" + route, {}, format="json").status_code == 404
