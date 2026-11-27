
from rest_framework import serializers
from .models import College


class PublicCollegeSerializer(serializers.ModelSerializer):

    logo = serializers.SerializerMethodField()
    public_url = serializers.SerializerMethodField()

    class Meta:
        model = College

        fields = [
            "id",
            "name",
            "slug",
            "logo",
            "location",
            "public_url",
        ]

    def get_logo(self, obj):

        request = self.context.get("request")

        if not obj.logo:
            return None

        url = obj.logo.url

        return (
            request.build_absolute_uri(url)
            if request
            else url
        )

    def get_public_url(self, obj):
        return obj.public_url_path
