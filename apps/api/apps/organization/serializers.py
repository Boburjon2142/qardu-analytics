from rest_framework import serializers

from .models import (
    ChangeKind,
    OrganizationChangeRequest,
    OrganizationUnit,
    OrganizationUnitVersion,
)


class UnitVersionSerializer(serializers.ModelSerializer):
    """Public shape of a unit state. Exposes identity and structure only."""

    id = serializers.IntegerField(source="unit_id", read_only=True)
    code = serializers.CharField(source="unit.code", read_only=True)
    parent_id = serializers.IntegerField(source="parent_unit_id", read_only=True, allow_null=True)

    class Meta:
        model = OrganizationUnitVersion
        fields = ["id", "code", "name", "unit_type", "parent_id", "valid_from", "valid_to"]
        read_only_fields = fields


class ChangeRequestSerializer(serializers.ModelSerializer):
    """Structure-change request as shown to its (policy-checked) readers. No user PII beyond ids."""

    target_unit = serializers.IntegerField(source="target_unit_id", read_only=True, allow_null=True)
    target_code = serializers.CharField(source="target_unit.code", read_only=True, default=None)
    proposed_by = serializers.IntegerField(source="proposed_by_id", read_only=True)
    decided_by = serializers.IntegerField(source="decided_by_id", read_only=True, allow_null=True)

    class Meta:
        model = OrganizationChangeRequest
        fields = [
            "id",
            "kind",
            "target_unit",
            "target_code",
            "payload",
            "status",
            "proposed_by",
            "decided_by",
            "decided_at",
            "effective_from",
            "decision_note",
            "created_at",
        ]
        read_only_fields = fields


class ChangeRequestInput(serializers.Serializer):
    kind = serializers.ChoiceField(choices=ChangeKind.choices)
    target_unit = serializers.PrimaryKeyRelatedField(
        queryset=OrganizationUnit.objects.all(), required=False, allow_null=True, default=None
    )
    payload = serializers.DictField(required=False, default=dict)
    effective_from = serializers.DateField()


class DecisionInput(serializers.Serializer):
    decision_note = serializers.CharField(
        max_length=500, required=False, allow_blank=True, default=""
    )
