from rest_framework import serializers

from .models import BlockedDate, Booking, Homestay, HomestayImage, validate_amenities

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


class HostImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomestayImage
        fields = ("id", "image", "caption", "order")
        read_only_fields = ("id",)
        extra_kwargs = {"order": {"required": False}}

    def validate_image(self, file):
        if file.size > MAX_IMAGE_BYTES:
            raise serializers.ValidationError("Image must be 5 MB or smaller.")
        return file


class HostImageUpdateSerializer(HostImageSerializer):
    class Meta(HostImageSerializer.Meta):
        read_only_fields = ("id", "image")


class HostHomestaySerializer(serializers.ModelSerializer):
    images = HostImageSerializer(many=True, read_only=True)

    class Meta:
        model = Homestay
        fields = (
            "id", "title", "slug", "district", "village", "description",
            "price_per_night", "max_guests", "amenities", "is_active",
            "created_at", "images",
        )
        read_only_fields = ("id", "slug", "created_at", "images")

    def validate_amenities(self, value):
        validate_amenities(value)
        return value


class BlockedDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = BlockedDate
        fields = ("id", "date", "reason")
        read_only_fields = fields


class BlockedDateInputSerializer(serializers.Serializer):
    date = serializers.DateField(required=False)
    dates = serializers.ListField(
        child=serializers.DateField(), required=False, allow_empty=False, max_length=62
    )
    reason = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")

    def validate(self, attrs):
        found = list(attrs.get("dates", []))
        if "date" in attrs:
            found.append(attrs["date"])
        if not found:
            raise serializers.ValidationError("Provide a date or a list of dates.")
        attrs["all_dates"] = sorted(set(found))
        return attrs


class HostBookingSerializer(serializers.ModelSerializer):
    homestay = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    homestay_title = serializers.CharField(source="homestay.title", read_only=True)
    guest_name = serializers.SerializerMethodField()
    guest_phone = serializers.CharField(source="guest.phone", read_only=True)
    nights = serializers.IntegerField(read_only=True)

    class Meta:
        model = Booking
        fields = (
            "id", "homestay", "homestay_title", "guest_name", "guest_phone",
            "check_in", "check_out", "nights", "guests", "total_price",
            "status", "note", "created_at",
        )
        read_only_fields = fields

    def get_guest_name(self, obj) -> str:
        return obj.guest.get_full_name() or obj.guest.username