"""
Booking business logic. Views and serializers call these functions
and never re-implement the rules.

Errors use DRF exceptions, so `config.exceptions.api_exception_handler`
turns them into {"detail": "..."} automatically:
  ValidationError -> 400, PermissionDenied -> 403, NotFound -> 404
"""
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from datetime import date, timedelta

from .models import BlockedDate, Booking, Homestay, Review

MAX_NIGHTS = 14
CANCEL_MIN_DAYS_BEFORE_CHECK_IN = 2
DATES_UNAVAILABLE = "These dates are not available."


# --- Pure validation helpers ---

def validate_dates(check_in, check_out):
    """Rule 1. Returns the number of nights."""
    if check_out <= check_in:
        raise ValidationError("Check-out must be after check-in.")
    if check_in < timezone.localdate():
        raise ValidationError("Check-in cannot be in the past.")
    nights = (check_out - check_in).days
    if nights > MAX_NIGHTS:
        raise ValidationError(f"A stay can be at most {MAX_NIGHTS} nights.")
    return nights


def validate_guests(homestay, guests):
    """Rule 2."""
    if guests < 1:
        raise ValidationError("At least one guest is required.")
    if guests > homestay.max_guests:
        raise ValidationError(f"This homestay allows at most {homestay.max_guests} guests.")


def dates_conflict(homestay, check_in, check_out):
    """
    True if any pending/confirmed booking or blocked date touches the nights
    [check_in, check_out). The range is half-open, so a stay may start on the
    day another one ends.
    """
    overlapping_booking = Booking.objects.filter(
        homestay=homestay,
        status__in=Booking.ACTIVE_STATUSES,
        check_in__lt=check_out,
        check_out__gt=check_in,
    ).exists()
    if overlapping_booking:
        return True
    return BlockedDate.objects.filter(
        homestay=homestay, date__gte=check_in, date__lt=check_out
    ).exists()


# --- Quote (read-only, no locking) ---

def quote_booking(homestay, check_in, check_out, guests=None):
    """
    Price preview. Invalid dates raise ValidationError, but unavailable
    dates are a normal answer: available=False.
    """
    nights = validate_dates(check_in, check_out)
    if guests is not None:
        validate_guests(homestay, guests)
    available = homestay.is_active and not dates_conflict(homestay, check_in, check_out)
    return {
        "nights": nights,
        "price_per_night": homestay.price_per_night,
        "total_price": nights * homestay.price_per_night,  # Rule 4: server-side only
        "available": available,
    }


# --- Create (locked) --------

@transaction.atomic
def create_booking(*, homestay, guest, check_in, check_out, guests, note=""):
    """
    Rule 3. We lock the Homestay row, not the Booking rows: locking bookings
    cannot protect against a booking that does not exist yet. Concurrent
    requests for the same homestay queue up on this lock. When the second one
    gets the lock, its overlap query runs after the first has committed, so it
    sees the new booking and is refused.
    (select_for_update() is a silent no-op on SQLite; see the notes below.)
    """
    locked = Homestay.objects.select_for_update().get(pk=homestay.pk)

    if not locked.is_active:
        raise ValidationError("This homestay is not accepting bookings.")
    if locked.host_id == guest.id:  # Rule 6
        raise ValidationError("You cannot book your own homestay.")

    nights = validate_dates(check_in, check_out)
    validate_guests(locked, guests)

    if dates_conflict(locked, check_in, check_out):
        raise ValidationError(DATES_UNAVAILABLE)

    return Booking.objects.create(
        homestay=locked,
        guest=guest,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
        total_price=nights * locked.price_per_night,  # Rule 4
        note=note,
    )


# --- Status workflow (locked) ------

HOST_ACTIONS = {
    "confirm": (Booking.Status.CONFIRMED, "confirmed"),
    "reject": (Booking.Status.REJECTED, "rejected"),
}


@transaction.atomic
def transition_booking(*, booking_id, action, actor):
    """
    Rule 5.
      confirm / reject: owning host, pending only
      cancel:           booking's guest, pending or confirmed,
                        at least 2 days before check-in
    ("completed" is set by the management command in Step 10.)
    """
    try:
        booking = (
            Booking.objects.select_for_update(of=("self",))
            .select_related("homestay")
            .get(pk=booking_id)
        )
    except Booking.DoesNotExist:
        raise NotFound("Booking not found.")

    if action in HOST_ACTIONS:
        new_status, verb = HOST_ACTIONS[action]
        if actor.role != "host" or booking.homestay.host_id != actor.id:
            raise PermissionDenied("You do not own this listing.")
        if booking.status != Booking.Status.PENDING:
            raise ValidationError(f"Only pending bookings can be {verb}.")

    elif action == "cancel":
        new_status = Booking.Status.CANCELLED
        if booking.guest_id != actor.id:
            raise PermissionDenied("This is not your booking.")
        if booking.status not in Booking.ACTIVE_STATUSES:
            raise ValidationError("Only pending or confirmed bookings can be cancelled.")
        days_left = (booking.check_in - timezone.localdate()).days
        if days_left < CANCEL_MIN_DAYS_BEFORE_CHECK_IN:
            raise ValidationError(
                f"Bookings can only be cancelled at least "
                f"{CANCEL_MIN_DAYS_BEFORE_CHECK_IN} days before check-in."
            )

    else:
        raise ValueError(f"Unknown action: {action}")

    booking.status = new_status
    booking.save(update_fields=["status"])
    return booking


# --- Availability calendar (read-only) ------

def get_month_availability(homestay, year, month):
    """
    Nights that are taken in the given month. A booking from the 20th to the
    23rd occupies the nights of the 20th, 21st and 22nd, which matches the
    half-open range used by dates_conflict().
    """
    first = date(year, month, 1)
    next_first = date(year + 1, 1, 1) if month == 12 else date(year, month + 1, 1)

    booked = set()
    stays = Booking.objects.filter(
        homestay=homestay,
        status__in=Booking.ACTIVE_STATUSES,
        check_in__lt=next_first,
        check_out__gt=first,
    ).values_list("check_in", "check_out")
    for check_in, check_out in stays:
        day, end = max(check_in, first), min(check_out, next_first)
        while day < end:
            booked.add(day)
            day += timedelta(days=1)

    blocked = set(
        BlockedDate.objects.filter(
            homestay=homestay, date__gte=first, date__lt=next_first
        ).values_list("date", flat=True)
    )
    return {
        "month": f"{year:04d}-{month:02d}",
        "booked_dates": sorted(booked),
        "blocked_dates": sorted(blocked),
        "unavailable_dates": sorted(booked | blocked),  # handy for the calendar UI
    }

# --- Blocked dates (host) ----

@transaction.atomic
def block_dates(*, homestay, dates, reason=""):
    """
    Block nights for a homestay. Refuses dates that fall inside a pending or
    confirmed booking, so `confirm` never has to re-check blocked dates.
    Blocking an already-blocked date is a no-op (idempotent).

    Takes the same Homestay row lock as create_booking(), so a guest booking and
    a host blocking cannot both succeed for the same night.
    """
    Homestay.objects.select_for_update().get(pk=homestay.pk)

    today = timezone.localdate()
    if any(d < today for d in dates):
        raise ValidationError("You cannot block dates in the past.")

    bookings = list(
        Booking.objects.filter(
            homestay=homestay,
            status__in=Booking.ACTIVE_STATUSES,
            check_in__lte=max(dates),
            check_out__gt=min(dates),
        ).values_list("check_in", "check_out")
    )
    taken = sorted(d for d in dates if any(ci <= d < co for ci, co in bookings))
    if taken:
        listed = ", ".join(d.isoformat() for d in taken)
        raise ValidationError(f"These dates already have a booking: {listed}.")

    already = set(
        BlockedDate.objects.filter(homestay=homestay, date__in=dates).values_list("date", flat=True)
    )
    BlockedDate.objects.bulk_create(
        [BlockedDate(homestay=homestay, date=d, reason=reason) for d in dates if d not in already]
    )
    return list(BlockedDate.objects.filter(homestay=homestay, date__in=dates).order_by("date"))



# --- Reviews (guest) --------------

@transaction.atomic
def create_review(*, booking_id, actor, rating, comment=""):
    """
    Rule 7: a booking can be reviewed only by its guest, only when it is
    completed, and only once. The booking row is locked so two simultaneous
    requests cannot both pass the "already reviewed" check.
    """
    try:
        booking = Booking.objects.select_for_update(of=("self",)).get(pk=booking_id)
    except Booking.DoesNotExist:
        raise NotFound("Booking not found.")

    if booking.guest_id != actor.id:
        raise PermissionDenied("This is not your booking.")
    if booking.status != Booking.Status.COMPLETED:
        raise ValidationError("Only completed stays can be reviewed.")
    if Review.objects.filter(booking=booking).exists():
        raise ValidationError("You have already reviewed this stay.")
    if not 1 <= rating <= 5:
        raise ValidationError("Rating must be between 1 and 5.")

    return Review.objects.create(booking=booking, rating=rating, comment=comment)