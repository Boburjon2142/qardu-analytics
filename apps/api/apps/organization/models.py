from django.conf import settings
from django.contrib.postgres.constraints import ExclusionConstraint
from django.contrib.postgres.fields import DateRangeField, RangeOperators
from django.db import models
from django.db.models import F, Func, Q, Value


class UnitType(models.TextChoices):
    # Proposed list; the real registry (B1) is Unresolved and may add/rename types.
    UNIVERSITY = "university", "university"
    FACULTY = "faculty", "faculty"
    DEPARTMENT = "department", "department"
    OFFICE = "office", "office"
    CENTER = "center", "center"


class OrganizationUnit(models.Model):
    """Permanent identity of a unit. Name, type and parent live in versions (effective-dated)."""

    code = models.SlugField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.code


class OrganizationUnitVersion(models.Model):
    """One effective-dated state of a unit: valid for [valid_from, valid_to).

    `valid_to` NULL means open-ended. A structural change adds a new version and closes the
    previous one; no other column of an existing version may change (DB trigger, migration 0002),
    so results keep their historical affiliation.
    """

    unit = models.ForeignKey(OrganizationUnit, on_delete=models.PROTECT, related_name="versions")
    name = models.CharField(max_length=200)
    unit_type = models.CharField(max_length=20, choices=UnitType.choices)
    parent_unit = models.ForeignKey(
        OrganizationUnit,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="child_versions",
    )
    valid_from = models.DateField()
    valid_to = models.DateField(null=True, blank=True)
    # The approved proposal that produced this version (NULL for seed/bootstrap data).
    change_request = models.ForeignKey(
        "organization.OrganizationChangeRequest",
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="versions",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["unit", "valid_from"], name="org_version_unit_from_idx"),
            models.Index(fields=["parent_unit", "valid_from"], name="org_version_parent_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(valid_to__isnull=True) | Q(valid_to__gt=F("valid_from")),
                name="org_version_valid_range",
            ),
            models.CheckConstraint(
                condition=Q(parent_unit__isnull=True) | ~Q(parent_unit=F("unit")),
                name="org_version_not_own_parent",
            ),
            # A unit cannot have two versions valid at the same time (half-open daterange).
            ExclusionConstraint(
                name="org_version_no_overlap",
                expressions=[
                    (F("unit"), RangeOperators.EQUAL),
                    (
                        Func(
                            F("valid_from"),
                            F("valid_to"),
                            Value("[)"),
                            function="daterange",
                            output_field=DateRangeField(),
                        ),
                        RangeOperators.OVERLAPS,
                    ),
                ],
            ),
        ]

    def __str__(self):
        return f"{self.unit_id}:{self.name} [{self.valid_from}, {self.valid_to})"


class ChangeKind(models.TextChoices):
    CREATE = "create", "create"
    RENAME = "rename", "rename"
    REPARENT = "reparent", "reparent"
    CLOSE = "close", "close"


class ChangeStatus(models.TextChoices):
    PROPOSED = "proposed", "proposed"
    APPROVED = "approved", "approved"
    REJECTED = "rejected", "rejected"
    WITHDRAWN = "withdrawn", "withdrawn"


class OrganizationChangeRequest(models.Model):
    """A proposed structural change (P2-16..P2-21). Approval writes the effective-dated version.

    Content (`kind`, `target_unit`, `payload`, `proposed_by`, `effective_from`) is fixed at
    proposal time; only the decision columns may change, once, while `status` is `proposed`
    (DB trigger, migration 0004). `payload` is validated against a per-kind schema by the
    service layer, never free-form. A rejected proposal is not reopened (P2-18).
    """

    kind = models.CharField(max_length=20, choices=ChangeKind.choices)
    target_unit = models.ForeignKey(
        OrganizationUnit,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="change_requests",
    )
    payload = models.JSONField(default=dict)
    status = models.CharField(
        max_length=20, choices=ChangeStatus.choices, default=ChangeStatus.PROPOSED
    )
    proposed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+"
    )
    decided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )
    decided_at = models.DateTimeField(null=True, blank=True)
    effective_from = models.DateField()
    decision_note = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["status", "created_at"], name="org_cr_status_created_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(kind__in=ChangeKind.values), name="org_cr_kind_valid"
            ),
            models.CheckConstraint(
                condition=Q(status__in=ChangeStatus.values), name="org_cr_status_valid"
            ),
            # A proposal may not be decided by its author (test #3, also enforced in the service).
            models.CheckConstraint(
                condition=Q(decided_by__isnull=True) | ~Q(decided_by=F("proposed_by")),
                name="org_cr_decider_not_proposer",
            ),
            # approved/rejected need decider + time; proposed has neither; withdrawn: time only.
            models.CheckConstraint(
                condition=(
                    Q(status="proposed", decided_by__isnull=True, decided_at__isnull=True)
                    | Q(
                        status__in=["approved", "rejected"],
                        decided_by__isnull=False,
                        decided_at__isnull=False,
                    )
                    | Q(status="withdrawn", decided_by__isnull=True, decided_at__isnull=False)
                ),
                name="org_cr_decision_consistent",
            ),
            # `create` introduces a new unit (no target); every other kind needs one.
            models.CheckConstraint(
                condition=(
                    Q(kind="create", target_unit__isnull=True)
                    | (~Q(kind="create") & Q(target_unit__isnull=False))
                ),
                name="org_cr_target_matches_kind",
            ),
        ]

    def __str__(self):
        return f"{self.kind}#{self.pk} [{self.status}] from {self.effective_from}"
