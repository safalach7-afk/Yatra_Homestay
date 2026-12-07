from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import Homestay, HomestayImage, Review


class HomestayImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomestayImage
        fields = ("id", "image", "caption", "order")
        read_only_fields = fields


class HomestayListSerializer(serializers.ModelSerializer):
    cover_image = serializers.SerializerMethodField()
    avg_rating = serializers.SerializerMethodField()
    review_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Homestay
        fields = (
            "id", "title", "slug", "district", "village", "price_per_night",
            "max_guests", "cover_image", "avg_rating", "review_count",
        )
        read_only_fields = fields

    @extend_schema_field(OpenApiTypes.URI)
    def get_cover_image(self, obj):
        images = list(obj.images.all())
        if not images:
            return None
        url = images[0].image.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url

    @extend_schema_field(OpenApiTypes.FLOAT)
    def get_avg_rating(self, obj):
        value = getattr(obj, "avg_rating", None)
        return round(value, 1) if value is not None else None


class HomestayDetailSerializer(HomestayListSerializer):
    host_name = serializers.SerializerMethodField()
    images = HomestayImageSerializer(many=True, read_only=True)

    class Meta(HomestayListSerializer.Meta):
        fields = HomestayListSerializer.Meta.fields + (
            "description", "amenities", "host_name", "images", "created_at",
        )
        read_only_fields = fields

    def get_host_name(self, obj) -> str:
        return obj.host.get_full_name() or obj.host.username


class ReviewSerializer(serializers.ModelSerializer):
    guest_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ("id", "rating", "comment", "guest_name", "created_at")
        read_only_fields = fields

    def get_guest_name(self, obj) -> str:
        guest = obj.booking.guest
        return guest.first_name or guest.username


class AvailabilitySerializer(serializers.Serializer):
    """Shape of GET /homestays/{slug}/availability/ (used for the API docs)."""

    month = serializers.CharField(help_text="YYYY-MM")
    booked_dates = serializers.ListField(child=serializers.DateField())
    blocked_dates = serializers.ListField(child=serializers.DateField())
    unavailable_dates = serializers.ListField(
        child=serializers.DateField(), help_text="booked + blocked, ready for the calendar UI"
    )