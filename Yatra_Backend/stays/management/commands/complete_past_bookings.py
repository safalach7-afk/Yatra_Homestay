from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from stays.models import Booking


class Command(BaseCommand):
    help = (
        "Mark confirmed bookings whose check-out date has passed as completed. "
        "Safe to run repeatedly (e.g. daily from cron)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="List the bookings that would be completed, without changing anything.",
        )

    def handle(self, *args, **options):
        today = timezone.localdate()
        due = Booking.objects.filter(
            status=Booking.Status.CONFIRMED,
            check_out__lt=today,
        )

        if options["dry_run"]:
            rows = due.select_related("homestay", "guest").order_by("check_out", "id")
            for b in rows:
                self.stdout.write(
                    f"  #{b.pk} {b.homestay.title} | {b.guest.username} | "
                    f"{b.check_in} to {b.check_out}"
                )
            self.stdout.write(
                self.style.WARNING(f"Dry run: {len(rows)} booking(s) would be completed.")
            )
            return

        with transaction.atomic():
            count = due.update(status=Booking.Status.COMPLETED)
        self.stdout.write(self.style.SUCCESS(f"Completed {count} booking(s)."))