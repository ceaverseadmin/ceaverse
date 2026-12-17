from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    BookAdminViewSet,
    BookViewSet,
    CuratedListsSearchView,
    GoogleBooksSearchView,
    YoutubeSearchView,
)

router = DefaultRouter()
router.register("admin/books", BookAdminViewSet, basename="admin-ebooks")
router.register("", BookViewSet, basename="ebooks")

urlpatterns = [
    path("admin/fetch/youtube/", YoutubeSearchView.as_view(), name="fetch-youtube"),
    path("admin/fetch/books/", GoogleBooksSearchView.as_view(), name="fetch-books"),
    path("admin/fetch/lists/", CuratedListsSearchView.as_view(), name="fetch-lists"),
    *router.urls,
]
