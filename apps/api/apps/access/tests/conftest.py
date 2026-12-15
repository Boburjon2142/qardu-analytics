"""Shared fixtures: the synthetic demo hierarchy plus helpers for grants and API clients.

Demo structure (seed_org_demo, all fictional):
    demo-root (university)
    ├── demo-faculty-a ── demo-dept-1           (demo-dept-2 here until 2025-09-01)
    ├── demo-faculty-b ── demo-dept-2           (from 2025-09-01)
    └── demo-center
"""

from datetime import date

import pytest
from django.core.cache import cache
from django.core.management import call_command
from django.db import connection, transaction
from rest_framework.test import APIClient

from apps.access.services import assign_role, assign_supervision
from apps.accounts.models import User
from apps.organization.models import OrganizationUnit

PAST = date(2025, 1, 1)


@pytest.fixture(autouse=True)
def _clear_cache(request):
    # The cache is database-backed; thread tests (committed_db) unblock the DB themselves.
    if "committed_db" in request.fixturenames:
        yield
        return
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def org(db):
    call_command("seed_org_demo")
    return {u.code.removeprefix("demo-"): u for u in OrganizationUnit.objects.all()}


@pytest.fixture
def make_user(db):
    counter = iter(range(1, 1000))

    def _make(name="user", active=True):
        n = next(counter)
        return User.objects.create_user(
            email=f"{name}{n}@example.org", password=None, full_name=name, is_active=active
        )

    return _make


@pytest.fixture
def grant():
    """Grant a role directly through the service (bootstrap path, may backdate)."""

    def _grant(user, role, unit=None, valid_from=PAST, valid_to=None):
        return assign_role(
            user=user,
            role=role,
            unit=unit,
            valid_from=valid_from,
            valid_to=valid_to,
            backdate_allowed=True,
        )

    return _grant


@pytest.fixture
def supervise():
    def _supervise(user, unit, valid_from=PAST, valid_to=None):
        return assign_supervision(
            user=user, unit=unit, valid_from=valid_from, valid_to=valid_to, backdate_allowed=True
        )

    return _supervise


@pytest.fixture
def client_for():
    def _client(user):
        client = APIClient()
        client.force_authenticate(user)
        return client

    return _client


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
    """Real commits for thread-based concurrency tests (same approach as organization tests).

    The append-only guards also block Django's flush, so teardown lifts them on the *test*
    database only, truncates, and puts them back."""
    with django_db_blocker.unblock():
        yield
        with transaction.atomic(), connection.cursor() as cur:
            for table in GUARDED_TABLES:
                cur.execute(f"ALTER TABLE {table} DISABLE TRIGGER USER")  # noqa: S608
            cur.execute("TRUNCATE accounts_user, organization_organizationunit CASCADE")
            cur.execute("TRUNCATE audit_auditevent")
            for table in GUARDED_TABLES:
                cur.execute(f"ALTER TABLE {table} ENABLE TRIGGER USER")  # noqa: S608
