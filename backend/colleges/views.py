
from rest_framework.generics import (
    ListAPIView,
    RetrieveAPIView,
)

from rest_framework.permissions import AllowAny

from .models import College
from .serializers import PublicCollegeSerializer


class PublicCollegeListView(ListAPIView):

    serializer_class = PublicCollegeSerializer
    permission_classes = [AllowAny]

    queryset = College.objects.filter(
        is_active=True
    )


class PublicCollegeDetailView(RetrieveAPIView):

    serializer_class = PublicCollegeSerializer
    permission_classes = [AllowAny]

    lookup_field = "slug"

    queryset = College.objects.filter(
        is_active=True
    )
