"""Normalização usada para unicidade e deduplicação."""


def normalize_email(email: str) -> str:
    return email.strip().casefold()


def normalize_domain(domain: str | None) -> str | None:
    if not domain:
        return None
    value = domain.strip().casefold().rstrip(".")
    for prefix in ("https://", "http://"):
        if value.startswith(prefix):
            value = value[len(prefix) :]
    if value.startswith("www."):
        value = value[4:]
    return value.split("/")[0] or None
