from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response

    data = response.data

    if isinstance(data, list):
        response.data = {"detail": data[0] if len(data) == 1 else data}

    elif isinstance(data, dict) and list(data.keys()) == ["non_field_errors"]:
        errors = data["non_field_errors"]
        response.data = {"detail": errors[0] if len(errors) == 1 else errors}

    return response