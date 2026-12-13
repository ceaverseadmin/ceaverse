"""Ebook views.

Public visitors can browse the active catalog; only staff roles can manage
books. The queryset automatically hides inactive books from the public, while
the admin endpoint exposes the full catalog.
"""
from accounts.permissions import IsAdminOrHigher, IsAdminOrReadOnly
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Book
from .serializers import BookSerializer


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
