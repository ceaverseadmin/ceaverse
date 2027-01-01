"""Activity logging helpers."""
from .models import ActivityLog


class AuditLogMixin:
    """Log CREATE/UPDATE/DELETE for admin ModelViewSet mutations.

    Mix into viewsets that should audit every write. Viewsets with custom
    ``perform_update``/``perform_destroy`` logic (e.g. status transitions)
    should keep their own implementations instead.
    """

    def _audit_model_name(self):
        queryset = getattr(self, "queryset", None)
        if queryset is not None:
            return queryset.model.__name__
        return ""

    def perform_create(self, serializer):
        instance = serializer.save()
        log_action(
            self.request.user,
            ActivityLog.Action.CREATE,
            model_name=self._audit_model_name(),
            object_id=instance.pk,
            request=self.request,
        )

    def perform_update(self, serializer):
        instance = serializer.save()
        log_action(
            self.request.user,
            ActivityLog.Action.UPDATE,
            model_name=self._audit_model_name(),
            object_id=instance.pk,
            request=self.request,
        )

    def perform_destroy(self, instance):
        log_action(
            self.request.user,
            ActivityLog.Action.DELETE,
            model_name=self._audit_model_name(),
            object_id=instance.pk,
            request=self.request,
        )
        instance.delete()


def log_action(user, action, model_name="", object_id=None, details=None, request=None):
    """Persist an audit record. `user` may be an AnonymousUser."""
    return ActivityLog.objects.create(
        user=user if getattr(user, "is_authenticated", False) else None,
        action=action,
        model_name=model_name,
        object_id=str(object_id) if object_id is not None else "",
        details=details or {},
        ip_address=_client_ip(request) if request is not None else None,
    )


def _client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")
