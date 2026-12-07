from rest_framework.permissions import BasePermission


class IsHostOwner(BasePermission):
    message = "You do not own this listing."

    def has_object_permission(self, request, view, obj):
        homestay = getattr(obj, "homestay", obj)
        return homestay.host_id == request.user.id


class IsOwnerGuest(BasePermission):
    message = "This is not your booking."

    def has_object_permission(self, request, view, obj):
        return obj.guest_id == request.user.id