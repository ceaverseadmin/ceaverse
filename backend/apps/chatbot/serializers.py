from rest_framework import serializers


class TurnSerializer(serializers.Serializer):
    question = serializers.CharField(max_length=500)
    sql = serializers.CharField(max_length=4000, allow_blank=True, required=False)


class AskSerializer(serializers.Serializer):
    question = serializers.CharField(max_length=500)
    history = TurnSerializer(many=True, required=False, max_length=6)
