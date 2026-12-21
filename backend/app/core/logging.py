"""Structured JSON logging with automatic PII redaction for patient safety."""

from __future__ import annotations

import json
import logging
import re
from datetime import datetime, timezone
from typing import Any

PHONE_RE = re.compile(r"(\+?\d{1,3}[\s-]?)?\b\d{10}\b")
EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")


def redact_pii(text: str) -> str:
    """Mask phone numbers and email addresses before emitting log lines."""
    masked = PHONE_RE.sub("[REDACTED_PHONE]", text)
    masked = EMAIL_RE.sub("[REDACTED_EMAIL]", masked)
    return masked


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": redact_pii(record.getMessage()),
        }
        if hasattr(record, "extra_fields") and isinstance(record.extra_fields, dict):
            sanitized = {
                k: redact_pii(str(v)) if isinstance(v, str) else v
                for k, v in record.extra_fields.items()
            }
            payload.update(sanitized)
        if record.exc_info:
            payload["exception"] = redact_pii(self.formatException(record.exc_info))
        return json.dumps(payload, default=str)


def configure_logging(level: str = "INFO") -> None:
    root = logging.getLogger()
    root.setLevel(getattr(logging, level.upper(), logging.INFO))
    handler = logging.StreamHandler()
    handler.setFormatter(JsonFormatter())
    root.handlers = [handler]


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
