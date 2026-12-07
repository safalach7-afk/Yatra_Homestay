from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.mixins import ListModelMixin, RetrieveModelMixin
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet
from config.throttling import ActionScopedThrottleMixin

from users.permissions import IsGuest

from .guest_serializers import (
    BookingCreateSerializer,
    GuestBookingSerializer,
    QuoteRequestSerializer,
    QuoteResponseSerializer,
    ReviewCreateSerializer,
)
from .models import Booking
from .permissions import IsOwnerGuest
from .serializers import ReviewSerializer
from .services import create_booking, create_review, quote_booking, transition_booking


class GuestBookingViewSet(ListModelMixin, RetrieveModelMixin, GenericViewSet):
    throttle_scopes = {"create": "booking_create", "quote": "quote"}
    permission_classes = [IsGuest, IsOwnerGuest]
    filterset_fields = ["status"]
    ordering_fields = ["created_at", "check_in"]
    ordering = ["-created_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Booking.objects.none()
        return Booking.objects.filter(guest=self.request.user).select_related(
            "homestay", "review"
        )

    def get_serializer_class(self):
        return {
            "create": BookingCreateSerializer,
            "quote": QuoteRequestSerializer,
            "review": ReviewCreateSerializer,
        }.get(self.action, GuestBookingSerializer)

    @extend_schema(request=BookingCreateSerializer, responses={201: GuestBookingSerializer})
    def create(self, request):
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        booking = create_booking(
            homestay=data["homestay"],
            guest=request.user,
            check_in=data["check_in"],
            check_out=data["check_out"],
            guests=data["guests"],
            note=data["note"],
        )
        return Response(GuestBookingSerializer(booking).data, status=201)

    @extend_schema(request=QuoteRequestSerializer, responses=QuoteResponseSerializer)
    @action(detail=False, methods=["post"], permission_classes=[AllowAny])
    def quote(self, request):
        serializer = QuoteRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        result = quote_booking(
            data["homestay"], data["check_in"], data["check_out"], data.get("guests")
        )
        return Response(result)

    @extend_schema(request=None, responses=GuestBookingSerializer)
    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        booking = self.get_object()
        updated = transition_booking(booking_id=booking.pk, action="cancel", actor=request.user)
        return Response(GuestBookingSerializer(updated).data)

    @extend_schema(request=ReviewCreateSerializer, responses={201: ReviewSerializer})
    @action(detail=True, methods=["post"])
    def review(self, request, pk=None):
        booking = self.get_object()
        serializer = ReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        created = create_review(
            booking_id=booking.pk, actor=request.user, **serializer.validated_data
        )
        return Response(ReviewSerializer(created).data, status=201)