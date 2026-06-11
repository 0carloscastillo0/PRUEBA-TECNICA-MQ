import uuid

from django.db import models


# ============================================================
# Modelos de dominio - Sistema de conciliación de cobros
# ============================================================

class Collection(models.Model):
    """Representa un cobro mensual de arriendo.

    Cada cobro está asociado a un contrato (contract_id) y tiene un monto
    expresado en CLP o UF. Para cobros en UF, la conversión a CLP se realiza
    con una UF fija de $40.000.

    Campos:
        collection_id: UUID como PK para seguridad
        contract_id: integer único que identifica el contrato
        mes_cobro: mes en que se cobra
        monto_cobro: monto a cobrar en la moneda indicada
        moneda: CLP (Peso Chileno) o UF (Unidad de Fomento)
    """

    MONEDA_CHOICES = [
        ("CLP", "Peso Chileno"),
        ("UF", "Unidad de Fomento"),
    ]

    collection_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    contract_id = models.IntegerField(unique=True)
    mes_cobro = models.DateField()
    monto_cobro = models.DecimalField(max_digits=15, decimal_places=2)
    moneda = models.CharField(max_length=3, choices=MONEDA_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-mes_cobro"]

    def __str__(self):
        return f"Collection {self.collection_id} - {self.moneda} {self.monto_cobro}"


class BankMovement(models.Model):
    """Representa una transferencia bancaria recibida. Siempre en CLP.

    Cada transferencia tiene un monto y un monto_disponible que se decrementa
    al conciliar. Cuando monto_disponible = 0, la transferencia ya no está
    disponible para conciliación.

    Campos:
        bank_movement_id: UUID como PK
        fecha: fecha de la transferencia
        glosa: descripción de la transferencia
        monto: monto total de la transferencia (CLP)
        monto_disponible: saldo restante tras conciliaciones
    """

    bank_movement_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    fecha = models.DateField()
    glosa = models.TextField()
    monto = models.DecimalField(max_digits=15, decimal_places=2)
    monto_disponible = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-fecha"]

    def __str__(self):
        return f"BankMovement {self.bank_movement_id} - {self.monto}"


class Conciliation(models.Model):
    """Tabla intermedia many-to-many entre BankMovement y Collection.

    Registra cuánto se abonó de una transferencia a un cobro específico.
    El monto_abonado siempre está en CLP, incluso para cobros en UF
    (el frontend convierte UF→CLP antes de enviar).

    Campos:
        id: UUID como PK
        bank_movement: transferencia bancaria asociada
        collection: cobro asociado
        monto_abonado: monto abonado en CLP
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    bank_movement = models.ForeignKey(BankMovement, on_delete=models.CASCADE, related_name="conciliations")
    collection = models.ForeignKey(Collection, on_delete=models.CASCADE, related_name="conciliations")
    monto_abonado = models.DecimalField(max_digits=15, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Conciliation {self.id} - {self.monto_abonado}"
