from decimal import Decimal

from django.db import transaction
from django.db.models import Q, Sum
from django.utils.dateparse import parse_date
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from tasks.models import BankMovement, Collection, Conciliation
from tasks.serializers import (
    BankMovementSerializer,
    CollectionHistorySerializer,
    CollectionSerializer,
    ConciliateRequestSerializer,
)


class CollectionListCreateView(APIView):
    def get(self, request, *args, **kwargs):
        collections = Collection.objects.all()
        mes = request.query_params.get("mes")
        if mes:
            collections = collections.filter(mes_cobro__startswith=mes)
        serializer = CollectionSerializer(collections, many=True)
        return Response(serializer.data)

    def post(self, request, *args, **kwargs):
        serializer = CollectionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BankMovementListCreateView(APIView):
    def get(self, request, *args, **kwargs):
        movements = BankMovement.objects.all()
        serializer = BankMovementSerializer(movements, many=True)
        return Response(serializer.data)

    def post(self, request, *args, **kwargs):
        serializer = BankMovementSerializer(data=request.data)
        if serializer.is_valid():
            instance = serializer.save()
            instance.monto_disponible = instance.monto
            instance.save(update_fields=["monto_disponible"])
            return Response(BankMovementSerializer(instance).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ConciliateView(APIView):
    def post(self, request, *args, **kwargs):
        serializer = ConciliateRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        bank_movement_id = data["bank_movement_id"]
        conciliations_data = data["conciliations"]

        try:
            bank_movement = BankMovement.objects.get(bank_movement_id=bank_movement_id)
        except BankMovement.DoesNotExist:
            return Response(
                {"error": "BankMovement no encontrado"},
                status=status.HTTP_404_NOT_FOUND,
            )

        total_a_conciliar = sum(item["monto_abonado"] for item in conciliations_data)
        if total_a_conciliar > bank_movement.monto:
            return Response(
                {"error": "El total a conciliar excede el monto del movimiento"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            for item in conciliations_data:
                collection_id = item["collection_id"]
                monto_abonado = item["monto_abonado"]

                try:
                    collection = Collection.objects.get(collection_id=collection_id)
                except Collection.DoesNotExist:
                    return Response(
                        {"error": f"Collection {collection_id} no encontrado"},
                        status=status.HTTP_404_NOT_FOUND,
                    )

                total_abonado_actual = Conciliation.objects.filter(
                    collection=collection
                ).aggregate(total=Sum("monto_abonado"))["total"] or Decimal("0")

                monto_comparar = collection.monto_cobro
                if collection.moneda == "UF":
                    monto_comparar = collection.monto_cobro * 40000

                saldo_pendiente = monto_comparar - total_abonado_actual
                if monto_abonado > saldo_pendiente:
                    return Response(
                        {
                            "error": f"El monto abonado excede el saldo pendiente de la collection {collection_id}. Saldo pendiente: {saldo_pendiente}"
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                Conciliation.objects.create(
                    bank_movement=bank_movement,
                    collection=collection,
                    monto_abonado=monto_abonado,
                )

            bank_movement.monto_disponible -= Decimal(str(total_a_conciliar))
            bank_movement.save(update_fields=["monto_disponible"])

        return Response(
            {"message": "Conciliación realizada exitosamente"},
            status=status.HTTP_201_CREATED,
        )


class CollectionHistoryView(APIView):
    def get(self, request, *args, **kwargs):
        collections = Collection.objects.all()
        estado = request.query_params.get("estado")
        mes = request.query_params.get("mes")

        if mes:
            collections = collections.filter(mes_cobro__startswith=mes)

        result = []
        for collection in collections:
            serializer = CollectionHistorySerializer(collection)
            data = serializer.data
            if estado:
                if estado.upper() == data["estado"]:
                    result.append(data)
            else:
                result.append(data)

        return Response(result)



