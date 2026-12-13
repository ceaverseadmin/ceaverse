"""Tests for the Brevo transactional email backend."""
import smtplib
from unittest.mock import MagicMock, patch

import pytest
from common.backends import BrevoEmailBackend
from django.core.mail import EmailMessage, EmailMultiAlternatives, get_connection, send_mail


class TestBrevoEmailBackend:
    @pytest.fixture(autouse=True)
    def _api_key(self, settings):
        settings.BREVO_API_KEY = "xkeysib-test"

    def test_requires_api_key(self, settings):
        settings.BREVO_API_KEY = ""
        backend = BrevoEmailBackend()
        with pytest.raises(smtplib.SMTPException, match="BREVO_API_KEY"):
            backend.send_messages([EmailMessage("Hi", "body", "a@b.c", ["d@e.f"])])

    def test_sends_plain_message(self, settings):
        settings.BREVO_API_KEY = "xkeysib-test"
        settings.DEFAULT_FROM_EMAIL = "noreply@ceaverse.com"
        backend = BrevoEmailBackend()
        message = EmailMessage(
            "Feedback for ICpEP",
            "Hello there",
            "noreply@ceaverse.com",
            ["icep@example.com"],
        )
        with patch("common.backends.requests.post") as mock_post:
            mock_post.return_value = MagicMock(status_code=201, text="{}")
            assert backend.send_messages([message]) == 1

        call = mock_post.call_args
        assert call.args[0] == "https://api.brevo.com/v3/smtp/email"
        assert call.kwargs["headers"]["api-key"] == "xkeysib-test"
        payload = call.kwargs["json"]
        assert payload["sender"]["email"] == "noreply@ceaverse.com"
        assert payload["to"] == [{"email": "icep@example.com"}]
        assert payload["subject"] == "Feedback for ICpEP"
        assert payload["textContent"] == "Hello there"
        assert "htmlContent" not in payload

    def test_sends_html_alternative(self, settings):
        settings.BREVO_API_KEY = "xkeysib-test"
        message = EmailMultiAlternatives(
            "Reset",
            "plain body",
            "noreply@ceaverse.com",
            ["user@example.com"],
        )
        message.attach_alternative("<p>html body</p>", "text/html")
        backend = BrevoEmailBackend()
        with patch("common.backends.requests.post") as mock_post:
            mock_post.return_value = MagicMock(status_code=201, text="{}")
            assert backend.send_messages([message]) == 1
        payload = mock_post.call_args.kwargs["json"]
        assert payload["textContent"] == "plain body"
        assert payload["htmlContent"] == "<p>html body</p>"

    def test_raises_on_api_error(self, settings):
        settings.BREVO_API_KEY = "xkeysib-test"
        backend = BrevoEmailBackend()
        message = EmailMessage("Hi", "body", "a@b.c", ["d@e.f"])
        with patch("common.backends.requests.post") as mock_post:
            mock_post.return_value = MagicMock(
                status_code=401, text='{"message":"Key not found"}'
            )
            with pytest.raises(smtplib.SMTPException, match="401"):
                backend.send_messages([message])

    def test_send_mail_uses_configured_backend(self, settings):
        settings.BREVO_API_KEY = "xkeysib-test"
        settings.EMAIL_BACKEND = "common.backends.BrevoEmailBackend"
        with patch("common.backends.requests.post") as mock_post:
            mock_post.return_value = MagicMock(status_code=201, text="{}")
            assert send_mail("Subject", "Body", "a@b.c", ["d@e.f"]) == 1
        assert mock_post.call_args.kwargs["json"]["subject"] == "Subject"

    def test_get_connection_returns_backend(self, settings):
        settings.BREVO_API_KEY = "xkeysib-test"
        settings.EMAIL_BACKEND = "common.backends.BrevoEmailBackend"
        conn = get_connection()
        assert isinstance(conn, BrevoEmailBackend)
        conn.close()
