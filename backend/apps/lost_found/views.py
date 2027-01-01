"""Lost & Found views.

Public visitors submit reports and browse the public list (rate limited);
administrators manage items and their status.
"""
from accounts.audit import log_action
from accounts.models import ActivityLog
from accounts.permissions import IsAdminOrHigher
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import LostFoundItem
from .serializers import (
    AdminItemSerializer,
    FoundReportSerializer,
    PublicCreateSerializer,
    PublicItemSerializer,
)


class PublicItemListView(APIView):
    """Public list of reports and submission of new ones."""

    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "submit"

    def get(self, request):
        queryset = LostFoundItem.objects.filter(
            is_public=True,
            status__in=[
                LostFoundItem.Status.OPEN,
                LostFoundItem.Status.MATCHED,
                LostFoundItem.Status.RESOLVED,
            ],
        ).prefetch_related("gallery_images")
        item_type = request.query_params.get("item_type")
        category = request.query_params.get("category")
        status_filter = request.query_params.get("status")
        if item_type == LostFoundItem.ItemType.FOUND:
            queryset = queryset.filter(
                Q(item_type=LostFoundItem.ItemType.FOUND)
                | Q(
                    item_type=LostFoundItem.ItemType.LOST,
                    status__in=[
                        LostFoundItem.Status.MATCHED,
                        LostFoundItem.Status.RESOLVED,
                    ],
                )
            )
        elif item_type == LostFoundItem.ItemType.LOST and not status_filter:
            queryset = queryset.filter(item_type=item_type).exclude(
                status=LostFoundItem.Status.RESOLVED
            )
        elif item_type:
            queryset = queryset.filter(item_type=item_type)
        if category:
            queryset = queryset.filter(category=category)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if request.query_params.get("turned_over") == "true":
            queryset = queryset.filter(turned_over_at__isnull=False)
        serializer = PublicItemSerializer(queryset[:50], many=True)
        return Response(
            {
                "success": True,
                "message": None,
                "data": serializer.data,
                "errors": None,
            }
        )

    def post(self, request):
        serializer = PublicCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = serializer.save()
        return Response(
            {
                "success": True,
                "message": (
                    "Report received. It is now visible in the Lost & Found "
                    "list."
                ),
                "data": PublicCreateSerializer(item).data,
                "errors": None,
            },
            status=status.HTTP_201_CREATED,
        )


class ClaimItemView(APIView):
    """Public action to mark an open report as claimed (resolved)."""

    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "submit"

    def patch(self, request, pk):
        item = LostFoundItem.objects.filter(pk=pk, is_public=True).first()
        if item is None:
            return Response(
                {
                    "success": False,
                    "message": "Report not found.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        if item.status not in (
            LostFoundItem.Status.OPEN,
            LostFoundItem.Status.MATCHED,
        ):
            return Response(
                {
                    "success": False,
                    "message": "This report is already claimed or closed.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.status = LostFoundItem.Status.RESOLVED
        item.claimed_at = timezone.now()
        item.save(update_fields=["status", "claimed_at", "updated_at"])
        return Response(
            {
                "success": True,
                "message": "Marked as claimed.",
                "data": PublicItemSerializer(item).data,
                "errors": None,
            }
        )


class FoundItemView(APIView):
    """Public action to submit founder details for an open lost item."""

    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "submit"

    def patch(self, request, pk):
        item = LostFoundItem.objects.filter(pk=pk, is_public=True).first()
        if item is None:
            return Response(
                {
                    "success": False,
                    "message": "Report not found.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        if item.item_type != LostFoundItem.ItemType.LOST:
            return Response(
                {
                    "success": False,
                    "message": "Only lost items can be reported as found.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        if item.status != LostFoundItem.Status.OPEN:
            return Response(
                {
                    "success": False,
                    "message": "This lost item is already reported found or claimed.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = FoundReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item.founder_name = serializer.validated_data["founder_name"]
        item.founder_contact = serializer.validated_data["founder_contact"]
        item.founder_location = serializer.validated_data.get("founder_location", "")
        item.founder_course = serializer.validated_data.get("founder_course", "")
        item.founder_year_level = serializer.validated_data.get(
            "founder_year_level", ""
        )
        item.found_at = timezone.now()
        item.status = LostFoundItem.Status.MATCHED
        item.save(
            update_fields=[
                "founder_name",
                "founder_contact",
                "founder_location",
                "founder_course",
                "founder_year_level",
                "found_at",
                "status",
                "updated_at",
            ]
        )
        return Response(
            {
                "success": True,
                "message": "Founder details saved.",
                "data": PublicItemSerializer(item).data,
                "errors": None,
            }
        )


class RequestTurnoverView(APIView):
    """Public action to request turning a found item over to the EA-CSC office."""

    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "submit"

    def patch(self, request, pk):
        item = LostFoundItem.objects.filter(pk=pk, is_public=True).first()
        if item is None:
            return Response(
                {
                    "success": False,
                    "message": "Report not found.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        if item.item_type != LostFoundItem.ItemType.FOUND:
            return Response(
                {
                    "success": False,
                    "message": "Only found items can be turned over.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        if item.turned_over_at is None and item.turnover_requested_at is None:
            item.turnover_requested_at = timezone.now()
            item.save(update_fields=["turnover_requested_at", "updated_at"])
        return Response(
            {
                "success": True,
                "message": "Turnover request received.",
                "data": PublicItemSerializer(item).data,
                "errors": None,
            }
        )


class LostFoundItemViewSet(viewsets.ModelViewSet):
    """Admin management of lost & found reports."""

    queryset = LostFoundItem.objects.prefetch_related("gallery_images")
    serializer_class = AdminItemSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["item_type", "category", "status", "is_public"]
    search_fields = ["title", "description", "contact_email", "contact_name"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        item = serializer.save()
        log_action(
            self.request.user,
            ActivityLog.Action.CREATE,
            model_name="LostFoundItem",
            object_id=item.id,
            request=self.request,
        )

    def perform_update(self, serializer):
        old_status = serializer.instance.status
        old_turned_over_at = serializer.instance.turned_over_at
        item = serializer.save()
        if item.status != old_status:
            log_action(
                self.request.user,
                ActivityLog.Action.STATUS_CHANGE,
                model_name="LostFoundItem",
                object_id=item.id,
                details={"from": old_status, "to": item.status},
                request=self.request,
            )
        if item.turned_over_at != old_turned_over_at:
            log_action(
                self.request.user,
                ActivityLog.Action.STATUS_CHANGE,
                model_name="LostFoundItem",
                object_id=item.id,
                details={
                    "action": "turnover",
                    "from": old_turned_over_at.isoformat()
                    if old_turned_over_at
                    else None,
                    "to": item.turned_over_at.isoformat()
                    if item.turned_over_at
                    else None,
                },
                request=self.request,
            )

    def perform_destroy(self, instance):
        log_action(
            self.request.user,
            ActivityLog.Action.DELETE,
            model_name="LostFoundItem",
            object_id=instance.id,
            request=self.request,
        )
        instance.delete()
