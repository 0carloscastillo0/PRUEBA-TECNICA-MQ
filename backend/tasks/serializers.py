from decimal import Decimal

from rest_framework import serializers

from tasks.models import BankMovement, Collection, Conciliation


class CollectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = ["collection_id", "contract_id", "mes_cobro", "monto_cobro", "moneda", "created_at"]
        read_only_fields = ["collection_id", "created_at"]

    def validate_contract_id(self, value):
        qs = Collection.objects.filter(contract_id=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Ya existe un cobro con este ID de contrato.")
        return value


class BankMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankMovement
        fields = ["bank_movement_id", "fecha", "glosa", "monto", "monto_disponible", "created_at"]
        read_only_fields = ["bank_movement_id", "created_at", "monto_disponible"]


class ConciliationItemSerializer(serializers.Serializer):
    collection_id = serializers.UUIDField()
    monto_abonado = serializers.DecimalField(max_digits=15, decimal_places=2, min_value=0.01)


class ConciliateRequestSerializer(serializers.Serializer):
    bank_movement_id = serializers.UUIDField()
    conciliations = ConciliationItemSerializer(many=True)


class BankMovementBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankMovement
        fields = ["bank_movement_id", "fecha", "glosa", "monto", "monto_disponible"]


class ConciliationSerializer(serializers.ModelSerializer):
    collection = CollectionSerializer(read_only=True)
    bank_movement = BankMovementBriefSerializer(read_only=True)

    class Meta:
        model = Conciliation
        fields = ["id", "bank_movement", "collection", "monto_abonado", "created_at"]
        read_only_fields = ["id", "created_at"]


class CollectionHistorySerializer(serializers.ModelSerializer):
    conciliations = ConciliationSerializer(many=True, read_only=True)
    total_abonado = serializers.SerializerMethodField()
    saldo_pendiente = serializers.SerializerMethodField()
    estado = serializers.SerializerMethodField()

    class Meta:
        model = Collection
        fields = [
            "collection_id",
            "contract_id",
            "mes_cobro",
            "monto_cobro",
            "moneda",
            "created_at",
            "conciliations",
            "total_abonado",
            "saldo_pendiente",
            "estado",
        ]

    def get_total_abonado(self, obj):
        total_clp = sum(c.monto_abonado for c in obj.conciliations.all())
        if obj.moneda == "UF":
            return (total_clp / Decimal("40000")).quantize(Decimal("0.01"))
        return total_clp

    def get_saldo_pendiente(self, obj):
        total_abonado = self.get_total_abonado(obj)
        return max(obj.monto_cobro - total_abonado, Decimal("0"))

    def get_estado(self, obj):
        total_abonado = self.get_total_abonado(obj)
        if total_abonado >= self.get_monto_para_comparar(obj):
            return "PAGADO"
        return "PENDIENTE"

    def get_monto_para_comparar(self, obj):
        return obj.monto_cobro
