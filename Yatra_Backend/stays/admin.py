from django.contrib import admin
from .models import BlockedDate, Booking, Homestay, HomestayImage, Review

# Register your models here.
class HomestayImageInline(admin.TabularInline):
    model = HomestayImage
    extra = 1


class BlockedDateInline(admin.TabularInline):
    model = BlockedDate
    extra = 0


@admin.register(Homestay)
class HomestayAdmin(admin.ModelAdmin):
    list_display = ("title", "district", "village", "host", "price_per_night", "max_guests", "is_active")
    list_filter = ("is_active", "district")
    search_fields = ("title", "village", "district", "host__username")
    readonly_fields = ("slug", "created_at")
    inlines = [HomestayImageInline, BlockedDateInline]


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("id", "homestay", "guest", "check_in", "check_out", "guests", "total_price", "status")
    list_filter = ("status", "check_in")
    search_fields = ("homestay__title", "guest__username")
    date_hierarchy = "check_in"
    list_select_related = ("homestay", "guest")


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("booking", "rating", "created_at")
    list_filter = ("rating",)