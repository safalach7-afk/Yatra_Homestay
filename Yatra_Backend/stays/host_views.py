from django.db.models import Max
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from users.permissions import IsHost

from .host_serializers import (
    BlockedDateInputSerializer,
    BlockedDateSerializer,
    HostBookingSerializer,
    HostHomestaySerializer,
    HostImageSerializer,
    HostImageUpdateSerializer,
)
from .models import Booking, Homestay
from .permissions import IsHostOwner
from .services import block_dates, transition_booking

MAX_IMAGES = 10


class HostHomestayViewSet(ModelViewSet):
    permission_classes = [IsHost, IsHostOwner]
    lookup_field = "slug"
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    search_fields = ["title", "village", "district"]
    ordering_fields = ["created_at", "price_per_night", "title"]
    ordering = ["-created_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Homestay.objects.none()
        return Homestay.objects.filter(host=self.request.user).prefetch_related("images")

    def get_serializer_class(self):
        return {
            "add_image": HostImageSerializer,
            "update_image": HostImageUpdateSerializer,
            "blocked_dates": BlockedDateSerializer,
            "add_blocked_dates": BlockedDateInputSerializer,
        }.get(self.action, HostHomestaySerializer)

    def perform_create(self, serializer):
        serializer.save(host=self.request.user)

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active"])

    @extend_schema(
        summary="Upload a photo",
        request=HostImageSerializer,
        responses={201: HostImageSerializer},
    )
    @action(detail=True, methods=["post"], url_path="images")
    def add_image(self, request, slug=None):
        homestay = self.get_object()
        if homestay.images.count() >= MAX_IMAGES:
            raise ValidationError(f"A homestay can have at most {MAX_IMAGES} photos.")
        serializer = HostImageSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        extra = {}
        if "order" not in serializer.validated_data:
            top = homestay.images.aggregate(top=Max("order"))["top"]
            extra["order"] = 0 if top is None else top + 1
        serializer.save(homestay=homestay, **extra)
        return Response(serializer.data, status=201)

    def _image_or_404(self, homestay, image_id):
        image = homestay.images.filter(pk=image_id).first()
        if image is None:
            raise NotFound("Image not found.")
        return image

    @extend_schema(
        summary="Change a photo's caption or order",
        request=HostImageUpdateSerializer,
        responses=HostImageUpdateSerializer,
    )
    @action(detail=True, methods=["patch"], url_path=r"images/(?P<image_id>[0-9]+)")
    def update_image(self, request, slug=None, image_id=None):
        image = self._image_or_404(self.get_object(), image_id)
        serializer = HostImageUpdateSerializer(
            image, data=request.data, partial=True, context=self.get_serializer_context()
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @extend_schema(summary="Delete a photo", responses={204: None})
    @update_image.mapping.delete
    def delete_image(self, request, slug=None, image_id=None):
        image = self._image_or_404(self.get_object(), image_id)
        image.image.delete(save=False)
        image.delete()
        return Response(status=204)

    @extend_schema(summary="Upcoming blocked dates", responses=BlockedDateSerializer(many=True))
    @action(detail=True, methods=["get"], url_path="blocked-dates")
    def blocked_dates(self, request, slug=None):
        homestay = self.get_object()
        upcoming = homestay.blocked_dates.filter(date__gte=timezone.localdate())
        page = self.paginate_queryset(upcoming)
        return self.get_paginated_response(BlockedDateSerializer(page, many=True).data)

    @extend_schema(
        summary="Block one or more dates",
        request=BlockedDateInputSerializer,
        responses={201: BlockedDateSerializer(many=True)},
    )
    @blocked_dates.mapping.post
    def add_blocked_dates(self, request, slug=None):
        homestay = self.get_object()
        serializer = BlockedDateInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        blocked = block_dates(
            homestay=homestay,
            dates=serializer.validated_data["all_dates"],
            reason=serializer.validated_data["reason"],
        )
        return Response(BlockedDateSerializer(blocked, many=True).data, status=201)

    @extend_schema(
        summary="Unblock a date",
        parameters=[
            OpenApiParameter(
                "date",
                OpenApiTypes.DATE,
                OpenApiParameter.QUERY,
                required=True,
                description="YYYY-MM-DD",
            )
        ],
        responses={204: None},
    )
    @blocked_dates.mapping.delete
    def remove_blocked_date(self, request, slug=None):
        homestay = self.get_object()
        raw = request.query_params.get("date") or request.data.get("date")
        if not raw:
            raise ValidationError("Provide the date to unblock, e.g. ?date=2026-12-25.")
        day = serializers.DateField().run_validation(raw)
        deleted, _ = homestay.blocked_dates.filter(date=day).delete()
        if not deleted:
            raise NotFound("That date is not blocked.")
        return Response(status=204)


class HostBookingViewSet(ReadOnlyModelViewSet):
    permission_classes = [IsHost, IsHostOwner]
    serializer_class = HostBookingSerializer
    filterset_fields = ["status"]
    ordering_fields = ["created_at", "check_in"]
    ordering = ["-created_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Booking.objects.none()
        return Booking.objects.filter(homestay__host=self.request.user).select_related(
            "homestay", "guest"
        )

    def _transition(self, request, name):
        booking = self.get_object()
        updated = transition_booking(booking_id=booking.pk, action=name, actor=request.user)
        return Response(self.get_serializer(updated).data)

    @extend_schema(summary="Confirm a pending request", request=None, responses=HostBookingSerializer)
    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        return self._transition(request, "confirm")

    @extend_schema(summary="Reject a pending request", request=None, responses=HostBookingSerializer)
    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self._transition(request, "reject")
