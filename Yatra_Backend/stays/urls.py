from rest_framework.routers import SimpleRouter

from .guest_views import GuestBookingViewSet
from .host_views import HostBookingViewSet, HostHomestayViewSet
from .views import HomestayViewSet

router = SimpleRouter()
router.register("homestays", HomestayViewSet, basename="homestay")
router.register("host/homestays", HostHomestayViewSet, basename="host-homestay")
router.register("host/bookings", HostBookingViewSet, basename="host-booking")
router.register("bookings", GuestBookingViewSet, basename="booking")

urlpatterns = router.urls