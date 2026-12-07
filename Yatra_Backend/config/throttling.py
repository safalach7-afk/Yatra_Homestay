class ActionScopedThrottleMixin:
    """
    Put this first in a viewset's bases and set, for example,
        throttle_scopes = {"create": "booking_create"}
    Actions not listed get no extra limit (only the global anon/user ones).
    Must be listed before the DRF mixins so this get_throttles() wins.
    """

    throttle_scopes = {}

    def get_throttles(self):
        self.throttle_scope = self.throttle_scopes.get(self.action)
        return super().get_throttles()