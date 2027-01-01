from django.urls import path

from .views import AskView, PublicAskView

urlpatterns = [
    path("ask/", AskView.as_view(), name="chatbot-ask"),
    path("public/", PublicAskView.as_view(), name="chatbot-public"),
]
