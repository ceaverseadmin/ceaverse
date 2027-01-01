"""Landing page views.

The public content endpoint is open to everyone; content administration is
restricted to staff roles via the section and list viewsets.
"""
import logging
from urllib.parse import urlparse

from accounts.audit import AuditLogMixin, log_action
from accounts.models import ActivityLog
from accounts.permissions import IsAdminOrHigher
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils import timezone
from django.utils.html import escape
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

    def perform_update(self, serializer):
        instance = serializer.save()
        log_action(
            self.request.user,
            ActivityLog.Action.UPDATE,
            model_name=self.model_class.__name__,
            object_id=instance.pk,
            request=self.request,
        )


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


class SubOrganizationAdminViewSet(AuditLogMixin, viewsets.ModelViewSet):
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


def _feedback_html_body(org_name, message, sender_label, sent_via, sent_at):
    """Render the HTML version of the org feedback email."""
    org_name = escape(org_name)
    message_html = escape(message).replace("\n", "<br>")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>New feedback for {org_name}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;">

<tr>
<td style="background-color:#450a0a;padding:28px 32px;">
  <div style="color:#fbbf24;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">CEAVERSE Portal</div>
  <div style="color:#ffffff;font-size:22px;font-weight:bold;margin-top:6px;">New feedback received</div>
  <div style="color:#d6cfcf;font-size:13px;margin-top:4px;">Engineering &amp; Architecture Student Council</div>
</td>
</tr>

<tr>
<td style="padding:28px 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
    <tr>
      <td style="padding:6px 0;color:#6b7280;font-size:12px;width:110px;vertical-align:top;">Organization</td>
      <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:bold;">{org_name}</td>
    </tr>
    <tr>
      <td style="padding:6px 0;color:#6b7280;font-size:12px;vertical-align:top;">Sent via</td>
      <td style="padding:6px 0;color:#111827;font-size:14px;">{escape(sent_via)}</td>
    </tr>
    <tr>
      <td style="padding:6px 0;color:#6b7280;font-size:12px;vertical-align:top;">Date</td>
      <td style="padding:6px 0;color:#111827;font-size:14px;">{escape(sent_at)}</td>
    </tr>
  </table>

  <div style="background-color:#fafafa;border:1px solid #e5e7eb;border-left:4px solid #b45309;border-radius:8px;padding:18px 20px;color:#111827;font-size:15px;line-height:1.6;">
    {message_html}
  </div>

  <div style="margin-top:16px;color:#374151;font-size:14px;font-weight:bold;">{sender_label}</div>
  <div style="margin-top:4px;color:#9ca3af;font-size:12px;">Sent anonymously through the CEAVERSE portal feedback system.</div>
</td>
</tr>

<tr>
<td style="background-color:#f9fafb;border-top:1px solid #e5e7eb;padding:18px 32px;">
  <div style="color:#6b7280;font-size:12px;line-height:1.5;">
    This message was sent anonymously via the CEAVERSE portal.<br>
    Replies to this email will not reach the sender.
  </div>
  <div style="color:#450a0a;font-size:12px;font-weight:bold;margin-top:8px;">CEAVERSE &bull; Engineering &amp; Architecture Student Council</div>
</td>
</tr>

</table>
</td></tr>
</table>
</body>
</html>"""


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
        sender_label_html = escape(sender_label)

        frontend_url = getattr(settings, "FRONTEND_URL", "") or ""
        sent_via = urlparse(frontend_url).netloc or "CEAVERSE portal"
        sent_at = timezone.localtime().strftime("%B %d, %Y at %H:%M")
        message = serializer.validated_data["message"]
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
            f"{message}\n"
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
        html_body = _feedback_html_body(
            org_name=org.name,
            message=message,
            sender_label=sender_label_html,
            sent_via=sent_via,
            sent_at=sent_at,
        )
        try:
            email = EmailMultiAlternatives(
                f"[{org.name}] New feedback via CEAVERSE",
                body,
                settings.DEFAULT_FROM_EMAIL,
                [org.email],
            )
            email.attach_alternative(html_body, "text/html")
            email.send(fail_silently=False)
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


class ServiceCardViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = ServiceCard.objects.all()
    serializer_class = ServiceCardSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["is_active"]
    ordering_fields = ["order", "created_at"]
    ordering = ["order", "created_at"]


class DownloadableLinkViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = DownloadableLink.objects.all()
    serializer_class = DownloadableLinkSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["is_active"]
    ordering_fields = ["order", "created_at"]
    ordering = ["order", "created_at"]
