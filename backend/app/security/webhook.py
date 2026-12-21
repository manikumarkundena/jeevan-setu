"""HMAC-SHA256 webhook signature generation and constant-time verification."""

from __future__ import annotations

import hashlib
import hmac


def compute_webhook_signature(payload_bytes: bytes, secret: str) -> str:
    digest = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_webhook_signature(payload_bytes: bytes, provided_signature: str | None, secret: str) -> bool:
    if not provided_signature or not secret:
        return False
    expected = compute_webhook_signature(payload_bytes, secret)
    normalized = provided_signature.strip()
    if not normalized.startswith("sha256="):
        normalized = f"sha256={normalized}"
    return hmac.compare_digest(expected, normalized)
