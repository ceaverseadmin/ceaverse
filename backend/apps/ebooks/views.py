"""Ebook views.

Public visitors can browse the active catalog; only staff roles can manage
books. The queryset automatically hides inactive books from the public, while
the admin endpoint exposes the full catalog.
"""
import logging

import requests
from accounts.permissions import IsAdminOrHigher, IsAdminOrReadOnly
from django.conf import settings
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Book
from .serializers import BookSerializer

logger = logging.getLogger(__name__)

YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"
GOOGLE_BOOKS_URL = "https://www.googleapis.com/books/v1/volumes"
EXTERNAL_API_TIMEOUT = 10


class CategoryListMixin:
    """Expose distinct non-empty category values for the viewset's queryset."""

    @action(detail=False, methods=["get"])
    def categories(self, request):
        values = (
            self.get_queryset()
            .exclude(category="")
            .values_list("category", flat=True)
            .distinct()
            .order_by("category")
        )
        return Response(
            {
                "success": True,
                "message": None,
                "data": list(values),
                "errors": None,
            }
        )


class BookViewSet(CategoryListMixin, viewsets.ModelViewSet):
    queryset = Book.objects.all()
    serializer_class = BookSerializer
    permission_classes = (IsAdminOrReadOnly,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["category", "year_level", "course", "is_active"]
    search_fields = ["title", "author", "description"]
    ordering_fields = ["order", "created_at", "title"]
    ordering = ["order", "-created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if not (user and user.is_authenticated and user.is_administrator):
            queryset = queryset.filter(is_active=True)
        return queryset


class BookAdminViewSet(CategoryListMixin, viewsets.ModelViewSet):
    """Full catalog for administrators, including hidden books."""

    queryset = Book.objects.all()
    serializer_class = BookSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["category", "year_level", "course", "is_active"]
    search_fields = ["title", "author", "description"]
    ordering_fields = ["order", "created_at", "title"]
    ordering = ["order", "-created_at"]


def _external_error(message):
    return Response(
        {"success": False, "message": message, "data": None, "errors": None},
        status=status.HTTP_502_BAD_GATEWAY,
    )


class _ExternalSearchView(APIView):
    """Shared plumbing for admin-only external resource search."""

    permission_classes = (IsAdminOrHigher,)

    def _query(self, request):
        query = request.query_params.get("q", "").strip()
        if not query:
            return None, Response(
                {
                    "success": False,
                    "message": "A search query (q) is required.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return query, None

    def _fetch(self, url, params):
        try:
            response = requests.get(url, params=params, timeout=EXTERNAL_API_TIMEOUT)
        except requests.RequestException as exc:
            logger.warning("External resource API unreachable: %s", exc)
            return None, _external_error("The resource service is unreachable.")
        if response.status_code != 200:
            logger.warning(
                "External resource API error %s: %s", response.status_code, response.text[:300]
            )
            return None, _external_error("The resource service returned an error.")
        try:
            return response.json(), None
        except ValueError:
            return None, _external_error("The resource service returned invalid data.")


class YoutubeSearchView(_ExternalSearchView):
    """Search YouTube for embeddable videos (admin only)."""

    def get(self, request):
        query, error = self._query(request)
        if error:
            return error
        api_key = settings.YOUTUBE_API_KEY
        if not api_key:
            return Response(
                {
                    "success": False,
                    "message": "YouTube search is not configured on the server.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        data, error = self._fetch(
            YOUTUBE_SEARCH_URL,
            {
                "part": "snippet",
                "type": "video",
                "videoEmbeddable": "true",
                "maxResults": 10,
                "q": query,
                "key": api_key,
            },
        )
        if error:
            return error

        results = []
        for item in data.get("items", []):
            video_id = (item.get("id") or {}).get("videoId")
            snippet = item.get("snippet") or {}
            if not video_id:
                continue
            thumbnails = snippet.get("thumbnails") or {}
            thumb = (
                thumbnails.get("medium")
                or thumbnails.get("high")
                or thumbnails.get("default")
                or {}
            )
            results.append(
                {
                    "id": video_id,
                    "title": snippet.get("title", ""),
                    "author": snippet.get("channelTitle", ""),
                    "thumbnail": thumb.get("url", ""),
                    "url": f"https://www.youtube.com/watch?v={video_id}",
                }
            )
        return Response({"results": results})


class GoogleBooksSearchView(_ExternalSearchView):
    """Search Google Books for previewable books (admin only)."""

    def get(self, request):
        query, error = self._query(request)
        if error:
            return error

        params = {
            "q": query,
            "maxResults": 10,
            "filter": "partial",
        }
        if settings.GOOGLE_BOOKS_API_KEY:
            params["key"] = settings.GOOGLE_BOOKS_API_KEY

        data, error = self._fetch(GOOGLE_BOOKS_URL, params)
        if error:
            return error

        results = []
        for item in data.get("items", []):
            info = item.get("volumeInfo") or {}
            links = info.get("imageLinks") or {}
            url = info.get("previewLink") or info.get("infoLink") or ""
            results.append(
                {
                    "id": item.get("id", ""),
                    "title": info.get("title", ""),
                    "author": ", ".join(info.get("authors") or []),
                    "description": info.get("description", ""),
                    "thumbnail": links.get("thumbnail", ""),
                    "url": url,
                }
            )
        return Response({"results": results})
