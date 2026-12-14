"""Landing page views.

The public content endpoint is open to everyone; content administration is
restricted to staff roles via the section and list viewsets.
"""
import logging
from urllib.parse import urlparse

from accounts.permissions import IsAdminOrHigher
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.generics import ListAPIView, RetrieveUpdateAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import (
    AboutSection,
    ContactSection,
    DownloadableLink,
    Hero,
    MissionSection,
    ServiceCard,
    SubOrganization,
    VisionSection,
)
from .serializers import (
    AboutSectionSerializer,
    ContactSectionSerializer,
    DownloadableLinkSerializer,
    HeroSerializer,
    LandingContentSerializer,
    MissionSectionSerializer,
    ServiceCardSerializer,
    SubOrganizationAdminSerializer,
    SubOrganizationPublicSerializer,
    VisionSectionSerializer,
)

logger = logging.getLogger(__name__)


class LandingContentView(APIView):
    """Public aggregate of every landing page section."""

    permission_classes = (AllowAny,)

    def get(self, request):
        content = {
            "hero": Hero.load(),
            "about": AboutSection.load(),
            "mission": MissionSection.load(),
            "vision": VisionSection.load(),
            "contact": ContactSection.load(),
            "service_cards": ServiceCard.objects.filter(is_active=True),
            "downloadable_links": DownloadableLink.objects.filter(is_active=True),
        }
        serializer = LandingContentSerializer(
            content, context={"request": request}
        )
        return Response(
            {
                "success": True,
                "message": None,
                "data": serializer.data,
                "errors": None,
            }
        )


class SingletonSectionView(RetrieveUpdateAPIView):
    """Admin view that reads/updates a single-instance landing section."""

    permission_classes = (IsAdminOrHigher,)
    model_class = None
    serializer_class = None

    def get_object(self):
        return self.model_class.load()


class HeroView(SingletonSectionView):
    model_class = Hero
    serializer_class = HeroSerializer


class AboutView(SingletonSectionView):
    model_class = AboutSection
    serializer_class = AboutSectionSerializer


class MissionView(SingletonSectionView):
    model_class = MissionSection
    serializer_class = MissionSectionSerializer


class VisionView(SingletonSectionView):
    model_class = VisionSection
    serializer_class = VisionSectionSerializer


class ContactView(SingletonSectionView):
    model_class = ContactSection
    serializer_class = ContactSectionSerializer


class SubOrganizationListView(ListAPIView):
    """Public list of active sub-organizations and partners."""

    permission_classes = (AllowAny,)
    serializer_class = SubOrganizationPublicSerializer
    queryset = SubOrganization.objects.filter(is_active=True)


class SubOrganizationAdminViewSet(viewsets.ModelViewSet):
    queryset = SubOrganization.objects.all()
    serializer_class = SubOrganizationAdminSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["is_active"]
    ordering_fields = ["order", "name", "created_at"]
    ordering = ["order", "created_at"]


class OrganizationFeedbackSerializer(serializers.Serializer):
    org = serializers.IntegerField()
    message = serializers.CharField(max_length=2000)
    name = serializers.CharField(
        required=False, allow_blank=True, max_length=120, default=""
    )


class FeedbackView(APIView):
    """Send anonymous feedback to a sub-organization by email.

    No sender identity is collected or stored; the message is delivered to
    the organization's configured email address.
    """

    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "submit"

    def post(self, request):
        serializer = OrganizationFeedbackSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        org = SubOrganization.objects.filter(
            pk=serializer.validated_data["org"], is_active=True
        ).first()
        if org is None or not org.email:
            return Response(
                {
                    "success": False,
                    "message": "This organization can't receive feedback right now.",
                    "data": None,
                    "errors": None,
                },
                status=400,
            )

        sender_name = serializer.validated_data.get("name", "").strip()
        sender_label = f"— {sender_name}" if sender_name else "Anonymous"

        frontend_url = getattr(settings, "FRONTEND_URL", "") or ""
        sent_via = urlparse(frontend_url).netloc or "CEAVERSE portal"
        sent_at = timezone.localtime().strftime("%B %d, %Y at %H:%M")
        body = (
            "+------------------------------------------------------+\n"
            "|  CEAVERSE PORTAL — NEW FEEDBACK                      |\n"
            "|  Engineering & Architecture Student Council          |\n"
            "+------------------------------------------------------+\n"
            "\n"
            f"Organization : {org.name}\n"
            f"Sent via     : {sent_via}\n"
            f"Date         : {sent_at}\n"
            "\n"
            "--------------------------------------------------------\n"
            "\n"
            f"{serializer.validated_data['message']}\n"
            "\n"
            "--------------------------------------------------------\n"
            "\n"
            f"{sender_label}\n"
            "\n"
            "This message was sent anonymously through the CEAVERSE\n"
            "portal feedback system. Replies to this email will not\n"
            "reach the sender.\n"
            "\n"
            "--------------------------------------------------------\n"
            "CEAVERSE • Engineering & Architecture Student Council\n"
        )
        try:
            send_mail(
                f"[{org.name}] New feedback via CEAVERSE",
                body,
                settings.DEFAULT_FROM_EMAIL,
                [org.email],
                fail_silently=False,
            )
        except Exception:
            logger.exception("Failed to send feedback email to %s", org.email)

        return Response(
            {
                "success": True,
                "message": "Thank you! Your feedback was sent.",
                "data": None,
                "errors": None,
            }
        )


class ServiceCardViewSet(viewsets.ModelViewSet):
    queryset = ServiceCard.objects.all()
    serializer_class = ServiceCardSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["is_active"]
    ordering_fields = ["order", "created_at"]
    ordering = ["order", "created_at"]


class DownloadableLinkViewSet(viewsets.ModelViewSet):
    queryset = DownloadableLink.objects.all()
    serializer_class = DownloadableLinkSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["is_active"]
    ordering_fields = ["order", "created_at"]
    ordering = ["order", "created_at"]
