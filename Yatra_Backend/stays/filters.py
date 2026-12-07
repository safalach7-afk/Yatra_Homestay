import django_filters
from django.db.models import Exists, OuterRef
from rest_framework.exceptions import ValidationError

from .models import BlockedDate, Booking, Homestay
from .services import validate_dates


class HomestayFilter(django_filters.FilterSet):
    district = django_filters.CharFilter(lookup_expr="iexact")
    min_price = django_filters.NumberFilter(field_name="price_per_night", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price_per_night", lookup_expr="lte")
    guests = django_filters.NumberFilter(field_name="max_guests", lookup_expr="gte")
    # check_in and check_out only make sense together, so both are handled in filter_queryset
    check_in = django_filters.DateFilter(method="noop")
    check_out = django_filters.DateFilter(method="noop")

    class Meta:
        model = Homestay
        fields = []

    def noop(self, queryset, name, value):
        return queryset

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)
        check_in = self.form.cleaned_data.get("check_in")
        check_out = self.form.cleaned_data.get("check_out")
        if not (check_in or check_out):
            return queryset
        if not (check_in and check_out):
            raise ValidationError("Provide both check_in and check_out.")

        validate_dates(check_in, check_out)  # same rules as quotes and bookings

        # Same overlap rule as services.dates_conflict(), expressed as subqueries
        taken_by_booking = Booking.objects.filter(
            homestay=OuterRef("pk"),
            status__in=Booking.ACTIVE_STATUSES,
            check_in__lt=check_out,
            check_out__gt=check_in,
        )
        taken_by_block = BlockedDate.objects.filter(
            homestay=OuterRef("pk"), date__gte=check_in, date__lt=check_out
        )
        return queryset.exclude(Exists(taken_by_booking)).exclude(Exists(taken_by_block))