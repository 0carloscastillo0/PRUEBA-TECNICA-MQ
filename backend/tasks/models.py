import uuid

from django.db import models


class Collection(models.Model):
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
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    bank_movement = models.ForeignKey(BankMovement, on_delete=models.CASCADE, related_name="conciliations")
    collection = models.ForeignKey(Collection, on_delete=models.CASCADE, related_name="conciliations")
    monto_abonado = models.DecimalField(max_digits=15, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Conciliation {self.id} - {self.monto_abonado}"
