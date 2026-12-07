from rest_framework.permissions import SAFE_METHODS, BasePermission


def _has_role(request, role):
    user = request.user
    return bool(user and user.is_authenticated and getattr(user, "role", None) == role)


class IsGuest(BasePermission):
    message = "Only guests can do this."

    def has_permission(self, request, view):
        return _has_role(request, "guest")


class IsHost(BasePermission):
    message = "Only hosts can do this."

    def has_permission(self, request, view):
        return _has_role(request, "host")


class IsStaffRole(BasePermission):
    message = "Only staff can do this."

    def has_permission(self, request, view):
        return _has_role(request, "staff")


class IsStaffOrReadOnly(BasePermission):
    """Anyone can read; only staff can write."""

    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or _has_role(request, "staff")