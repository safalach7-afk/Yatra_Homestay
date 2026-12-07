import re

from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import Avg, Count
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

from .filters import HomestayFilter
from .models import Homestay, Review
from .serializers import (
    AvailabilitySerializer,
    HomestayDetailSerializer,
    HomestayListSerializer,
    ReviewSerializer,
)
from .services import get_month_availability

MONTH_RE = re.compile(r"^(\d{4})-(0[1-9]|1[0-2])$")


@extend_schema_view(
    list=extend_schema(
        summary="Search homestays",
        description=(
            "Active homestays only, 12 per page. Send `check_in` and `check_out` together to get "
            "only stays that are free for those nights (same rules as a booking: 1-14 nights, "
            "not in the past)."
        ),
    ),
    retrieve=extend_schema(summary="Homestay detail"),
)
class HomestayViewSet(ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    lookup_field = "slug"
    filterset_class = HomestayFilter
    search_fields = ["title", "village", "district", "description"]
    ordering_fields = ["price_per_night", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        stays = Homestay.objects.filter(is_active=True)
        if self.action not in ("list", "retrieve"):
            return stays
        stays = stays.annotate(
            avg_rating=Avg("bookings__review__rating"),
            review_count=Count("bookings__review"),
        ).prefetch_related("images")
        return stays.select_related("host") if self.action == "retrieve" else stays

    def get_serializer_class(self):
        if self.action == "retrieve":
            return HomestayDetailSerializer
        if self.action == "reviews":
            return ReviewSerializer
        return HomestayListSerializer

    def get_object(self):
        return get_object_or_404(self.get_queryset(), slug=self.kwargs["slug"])

    @extend_schema(
        summary="Booked and blocked dates for a month",
        parameters=[OpenApiParameter("month", str, description="YYYY-MM (default: current month)")],
        responses=AvailabilitySerializer,
    )
    @action(detail=True, methods=["get"])
    def availability(self, request, slug=None):
        homestay = self.get_object()
        value = request.query_params.get("month")
        if value is None:
            today = timezone.localdate()
            year, month = today.year, today.month
        else:
            match = MONTH_RE.match(value)
            if not match:
                raise ValidationError("month must be in YYYY-MM format, e.g. 2026-12.")
            year, month = int(match.group(1)), int(match.group(2))
        return Response(get_month_availability(homestay, year, month))

    @extend_schema(summary="Reviews for a homestay", responses=ReviewSerializer(many=True))
    @action(detail=True, methods=["get"])
    def reviews(self, request, slug=None):
        homestay = self.get_object()
        reviews = Review.objects.filter(booking__homestay=homestay).select_related("booking__guest")
        page = self.paginate_queryset(reviews)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)