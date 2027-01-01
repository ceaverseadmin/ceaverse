"""Minimal client for OpenAI-compatible chat APIs (OpenAI, Ollama, and others)."""
import json
import urllib.request

from django.conf import settings


class LLMError(RuntimeError):
    pass


def complete(messages):
    if not settings.CHATBOT_LLM_MODEL:
        raise LLMError("CHATBOT_LLM_MODEL is not set.")
    headers = {"Content-Type": "application/json"}
    if settings.CHATBOT_LLM_API_KEY:
        headers["Authorization"] = f"Bearer {settings.CHATBOT_LLM_API_KEY}"
    request = urllib.request.Request(
        f"{settings.CHATBOT_LLM_BASE_URL.rstrip('/')}/chat/completions",
        data=json.dumps(
            {"model": settings.CHATBOT_LLM_MODEL, "messages": messages}
        ).encode(),
        headers=headers,
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            return json.load(response)["choices"][0]["message"]["content"]
    except (OSError, KeyError, IndexError, TypeError, ValueError) as error:
        raise LLMError(f"LLM request failed: {error}") from error
