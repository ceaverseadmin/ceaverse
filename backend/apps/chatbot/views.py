import logging

from accounts.permissions import IsAdminOrHigher
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from . import llm, service
from .serializers import AskSerializer

logger = logging.getLogger(__name__)


class AskView(APIView):
    permission_classes = (IsAdminOrHigher,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = "chatbot"
    public = False

    def post(self, request):
        serializer = AskSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        if self.public and not _within_daily_limit():
            message = "The assistant has reached today's limit. Try again tomorrow."
            return _error(message, 429)
        try:
            return Response(
                service.answer(
                    data["question"], data.get("history", []), self.public
                )
            )
        except llm.LLMError:
            message = "The AI service is unavailable. Please try again."
        except Exception:
            message = "The assistant could not reach the database."
        logger.exception("Chatbot request failed")
        return _error(message, 503)


class PublicAskView(AskView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    throttle_scope = "chatbot_public"
    public = True


def _within_daily_limit():
    # Per server process with the default cache, so treat it as approximate.
    key = f"chatbot-public:{timezone.localdate()}"
    cache.add(key, 0, 60 * 60 * 24)
    return cache.incr(key) <= settings.CHATBOT_PUBLIC_DAILY_LIMIT


def _error(message, status):
    return Response(
        {"success": False, "message": message, "data": None, "errors": None},
        status=status,
    )
