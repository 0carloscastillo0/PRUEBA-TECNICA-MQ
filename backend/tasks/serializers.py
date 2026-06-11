from decimal import Decimal

from rest_framework import serializers

from tasks.models import BankMovement, Collection, Conciliation


# ============================================================
# Serializers del dominio de conciliación
# ============================================================

class CollectionSerializer(serializers.ModelSerializer):
    """Serializer para CRUD de cobros (FLUJO b.1).

    Valida que contract_id sea único para evitar duplicados.
    """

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
    """Serializer para CRUD de transferencias (FLUJO b.2).

    monto_disponible es solo lectura: se calcula automáticamente
    al crear la transferencia (monto_disponible = monto).
    """

    class Meta:
        model = BankMovement
        fields = ["bank_movement_id", "fecha", "glosa", "monto", "monto_disponible", "created_at"]
        read_only_fields = ["bank_movement_id", "created_at", "monto_disponible"]


class ConciliationItemSerializer(serializers.Serializer):
    """Serializer para un ítem de conciliación.

    Representa el abono de un cobro específico:
    - collection_id: UUID del cobro a conciliar
    - monto_abonado: monto en CLP (frontend convierte UF→CLP)
    """

    collection_id = serializers.UUIDField()
    monto_abonado = serializers.DecimalField(max_digits=15, decimal_places=2, min_value=0.01)


class ConciliateRequestSerializer(serializers.Serializer):
    """Serializer para la petición de conciliación (FLUJO b.3).

    Estructura:
    - bank_movement_id: UUID de la transferencia bancaria
    - conciliations: array de {collection_id, monto_abonado}
    """

    bank_movement_id = serializers.UUIDField()
    conciliations = ConciliationItemSerializer(many=True)


class BankMovementBriefSerializer(serializers.ModelSerializer):
    """Serializer de BankMovement para incluir en ConciliationSerializer.

    Versión reducida sin created_at para el nested serialization.
    """

    class Meta:
        model = BankMovement
        fields = ["bank_movement_id", "fecha", "glosa", "monto", "monto_disponible"]


class ConciliationSerializer(serializers.ModelSerializer):
    """Serializer de Conciliation con datos anidados.

    Incluye la collection y el bank_movement completos para
    el detalle de pagos en el histórico.
    """

    collection = CollectionSerializer(read_only=True)
    bank_movement = BankMovementBriefSerializer(read_only=True)

    class Meta:
        model = Conciliation
        fields = ["id", "bank_movement", "collection", "monto_abonado", "created_at"]
        read_only_fields = ["id", "created_at"]


class CollectionHistorySerializer(serializers.ModelSerializer):
    """Serializer para el histórico de cobros (FLUJO b.4).

    Calcula automáticamente:
    - total_abonado: suma de conciliaciones (convertida a UF si aplica)
    - saldo_pendiente: monto_cobro - total_abonado
    - estado: PAGADO o PENDIENTE

    Para cobros en UF:
    - total_abonado se convierte de CLP a UF (CLP / 40000)
    - saldo_pendiente se calcula en UF (ambos valores en la misma moneda)
    """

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
        """Suma el monto abonado de todas las conciliaciones.

        Para cobros CLP: retorna el total en CLP.
        Para cobros UF: convierte CLP → UF (total / 40000).
        """
        total_clp = sum(c.monto_abonado for c in obj.conciliations.all())
        if obj.moneda == "UF":
            return (total_clp / Decimal("40000")).quantize(Decimal("0.01"))
        return total_clp

    def get_saldo_pendiente(self, obj):
        """Calcula cuánto falta por pagar del cobro.

        Retorna: monto_cobro - total_abonado (en la moneda del cobro).
        Mínimo 0 (no se permiten valores negativos).
        """
        total_abonado = self.get_total_abonado(obj)
        return max(obj.monto_cobro - total_abonado, Decimal("0"))

    def get_estado(self, obj):
        """Determina el estado del cobro.

        PAGADO: total_abonado >= monto_cobro
        PENDIENTE: total_abonado < monto_cobro
        """
        total_abonado = self.get_total_abonado(obj)
        if total_abonado >= self.get_monto_para_comparar(obj):
            return "PAGADO"
        return "PENDIENTE"

    def get_monto_para_comparar(self, obj):
        """Retorna el monto del cobro en su moneda original.

        Se usa para comparar con total_abonado (ambos en la misma moneda).
        """
        return obj.monto_cobro
