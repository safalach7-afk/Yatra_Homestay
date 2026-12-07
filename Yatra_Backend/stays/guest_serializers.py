from django.utils import timezone
from rest_framework import serializers

from .models import Booking, Homestay
from .services import CANCEL_MIN_DAYS_BEFORE_CHECK_IN


class QuoteRequestSerializer(serializers.Serializer):
    homestay = serializers.SlugRelatedField(
        slug_field="slug", queryset=Homestay.objects.filter(is_active=True)
    )
    check_in = serializers.DateField()
    check_out = serializers.DateField()
    guests = serializers.IntegerField(min_value=1, required=False)


class QuoteResponseSerializer(serializers.Serializer):
    nights = serializers.IntegerField()
    price_per_night = serializers.IntegerField()
    total_price = serializers.IntegerField()
    available = serializers.BooleanField()


class BookingCreateSerializer(QuoteRequestSerializer):
    guests = serializers.IntegerField(min_value=1)
    note = serializers.CharField(required=False, allow_blank=True, max_length=1000, default="")


class GuestBookingSerializer(serializers.ModelSerializer):
    homestay = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    homestay_title = serializers.CharField(source="homestay.title", read_only=True)
    nights = serializers.IntegerField(read_only=True)
    can_cancel = serializers.SerializerMethodField()
    can_review = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = (
            "id", "homestay", "homestay_title", "check_in", "check_out", "nights",
            "guests", "total_price", "status", "note", "created_at",
            "can_cancel", "can_review",
        )
        read_only_fields = fields

    def get_can_cancel(self, obj) -> bool:
        if obj.status not in Booking.ACTIVE_STATUSES:
            return False
        days_left = (obj.check_in - timezone.localdate()).days
        return days_left >= CANCEL_MIN_DAYS_BEFORE_CHECK_IN

    def get_can_review(self, obj) -> bool:
        return obj.status == Booking.Status.COMPLETED and not hasattr(obj, "review")


class ReviewCreateSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(required=False, allow_blank=True, max_length=2000, default="")