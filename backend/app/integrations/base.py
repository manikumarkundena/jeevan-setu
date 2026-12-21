"""Abstract WhatsApp provider contract for Kipps.AI and local development simulator."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


@dataclass(slots=True)
class OutboundMessageRequest:
    phone: str
    patient_name: str
    message_body: str
    language: str
    workflow_id: str
    care_task_id: str
    hospital_id: str
    scenario_type: str
    idempotency_key: str
    custom_fields: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class OutboundMessageResult:
    success: bool
    provider: str  # "kipps_live" | "local_simulator"
    is_simulated: bool
    delivery_status: str  # "SENT" | "SIMULATED" | "FAILED"
    external_message_id: str | None = None
    external_thread_id: str | None = None
    error_message: str | None = None
    attempts: int = 1
    raw_response: dict[str, Any] = field(default_factory=dict)


class WhatsAppProvider(ABC):
    @property
    @abstractmethod
    def mode(self) -> str:
        """Returns 'kipps_live' or 'local_simulator'."""

    @property
    @abstractmethod
    def is_simulated(self) -> bool:
        """True only when running in local development simulator mode."""

    @abstractmethod
    def send_patient_message(self, request: OutboundMessageRequest) -> OutboundMessageResult:
        """Dispatch an outbound WhatsApp message with retry & timeout protections."""
