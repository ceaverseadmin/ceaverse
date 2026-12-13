"""Custom email backends.

``BrevoEmailBackend`` sends mail through the Brevo transactional email
HTTP API. Render blocks outbound SMTP ports, so SMTP-based delivery is
unavailable there; the HTTPS API works from any environment.
"""
import logging
import smtplib

import requests
from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"


class BrevoEmailBackend(BaseEmailBackend):
    """Deliver mail via the Brevo transactional email API."""

    def __init__(self, api_key=None, **kwargs):
        super().__init__(**kwargs)
        self.api_key = api_key or getattr(settings, "BREVO_API_KEY", "")

    def send_messages(self, email_messages):
        if not email_messages:
            return 0
        if not self.api_key:
            raise smtplib.SMTPException(
                "BREVO_API_KEY is not configured for the Brevo email backend."
            )

        sent = 0
        for message in email_messages:
            payload = self._build_payload(message)
            try:
                response = requests.post(
                    BREVO_API_URL,
                    headers={
                        "api-key": self.api_key,
                        "accept": "application/json",
                        "content-type": "application/json",
                    },
                    json=payload,
                    timeout=15,
                )
            except requests.RequestException as exc:
                if not self.fail_silently:
                    raise smtplib.SMTPException(
                        f"Brevo API request failed: {exc}"
                    ) from exc
                logger.exception("Brevo API request failed")
                continue

            if response.status_code not in (200, 201, 202):
                error = smtplib.SMTPException(
                    f"Brevo API error {response.status_code}: {response.text[:500]}"
                )
                if not self.fail_silently:
                    raise error
                logger.error("Brevo API error: %s", error)
                continue
            sent += 1

        return sent

    @staticmethod
    def _build_payload(message):
        """Convert a Django EmailMessage into a Brevo API payload."""
        to = [{"email": addr} for addr in message.to]
        if message.cc:
            to.extend({"email": addr} for addr in message.cc)

        payload = {
            "sender": {
                "email": settings.DEFAULT_FROM_EMAIL,
                "name": "CEAVERSE",
            },
            "to": to,
            "subject": message.subject or "",
            "textContent": message.body or "",
        }

        html_content = None
        if hasattr(message, "alternatives"):
            for content, mimetype in message.alternatives:
                if mimetype == "text/html":
                    html_content = content
                    break
        if html_content is None and message.content_subtype == "html":
            html_content = message.body
        if html_content:
            payload["htmlContent"] = html_content

        if message.reply_to:
            payload["replyTo"] = {"email": message.reply_to[0]}

        return payload
