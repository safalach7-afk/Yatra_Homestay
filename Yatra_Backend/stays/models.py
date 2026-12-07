from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils.text import slugify

# Create your models here.
def validate_amenities(value):
    if not isinstance(value, list) or not all(isinstance(i, str) for i in value):
        raise ValidationError("Amenities must be a list of strings.")


class Homestay(models.Model):
    host = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="homestays",
        limit_choices_to={"role": "host"},
    )
    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True, editable=False)
    district = models.CharField(max_length=100, db_index=True)
    village = models.CharField(max_length=100)
    description = models.TextField()
    price_per_night = models.PositiveIntegerField(
        validators=[MinValueValidator(1)], help_text="Price per night in NPR (whole rupees)"
    )
    max_guests = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    amenities = models.JSONField(default=list, blank=True, validators=[validate_amenities])
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        # Generated once; stays stable if the title is edited later (stable URLs for SEO)
        if not self.slug:
            self.slug = self._generate_unique_slug()
        super().save(*args, **kwargs)

    def _generate_unique_slug(self):
        base = slugify(self.title)[:200] or "homestay"
        slug, n = base, 2
        while Homestay.objects.filter(slug=slug).exists():
            slug = f"{base}-{n}"
            n += 1
        return slug

    @property
    def cover_image(self):
        """First image by `order` acts as the cover."""
        return self.images.first()


class HomestayImage(models.Model):
    homestay = models.ForeignKey(Homestay, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="homestays/")
    caption = models.CharField(max_length=200, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.homestay.title} - image {self.order}"


class BlockedDate(models.Model):
    homestay = models.ForeignKey(Homestay, on_delete=models.CASCADE, related_name="blocked_dates")
    date = models.DateField()
    reason = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ["date"]
        constraints = [
            models.UniqueConstraint(fields=["homestay", "date"], name="unique_blocked_date_per_homestay"),
        ]

    def __str__(self):
        return f"{self.homestay.title} blocked {self.date}"


class Booking(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        REJECTED = "rejected", "Rejected"
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"

    # Statuses that occupy the calendar (used by the overlap check in Step 5)
    ACTIVE_STATUSES = (Status.PENDING, Status.CONFIRMED)

    homestay = models.ForeignKey(Homestay, on_delete=models.PROTECT, related_name="bookings")
    guest = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="bookings"
    )
    check_in = models.DateField()
    check_out = models.DateField()
    guests = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    total_price = models.PositiveIntegerField(help_text="NPR, calculated on the server")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(check_out__gt=models.F("check_in")),
                name="booking_check_out_after_check_in",
            ),
        ]
        indexes = [
            models.Index(fields=["homestay", "status", "check_in", "check_out"]),
        ]

    def __str__(self):
        return f"Booking #{self.pk}: {self.homestay.title} {self.check_in} to {self.check_out}"

    @property
    def nights(self):
        return (self.check_out - self.check_in).days


class Review(models.Model):
    booking = models.OneToOneField(Booking, on_delete=models.CASCADE, related_name="review")
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(rating__gte=1, rating__lte=5),
                name="review_rating_between_1_and_5",
            ),
        ]

    def __str__(self):
        return f"{self.rating}/5 for booking #{self.booking_id}"