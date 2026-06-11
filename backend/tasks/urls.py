from django.urls import path

from tasks.views import (
    BankMovementListCreateView,
    CollectionHistoryView,
    CollectionListCreateView,
    ConciliateView,
)

urlpatterns = [
    path("collections/", CollectionListCreateView.as_view(), name="collection-list-create"),
    path("collections/history/", CollectionHistoryView.as_view(), name="collection-history"),
    path("bank-movements/", BankMovementListCreateView.as_view(), name="bank-movement-list-create"),
    path("conciliate/", ConciliateView.as_view(), name="conciliate"),
]
