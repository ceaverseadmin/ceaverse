from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    ClaimItemView,
    FoundItemView,
    LostFoundItemViewSet,
    PublicItemListView,
    RequestTurnoverView,
)

router = DefaultRouter()
router.register("admin/items", LostFoundItemViewSet, basename="lost-found-items")

urlpatterns = [
    path("items/", PublicItemListView.as_view(), name="lost-found-items-public"),
    path(
        "items/<uuid:pk>/claim/",
        ClaimItemView.as_view(),
        name="lost-found-claim",
    ),
    path(
        "items/<uuid:pk>/found/",
        FoundItemView.as_view(),
        name="lost-found-found",
    ),
    path(
        "items/<uuid:pk>/turnover/",
        RequestTurnoverView.as_view(),
        name="lost-found-turnover",
    ),
]
urlpatterns += router.urls
