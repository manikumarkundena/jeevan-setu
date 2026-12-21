"""Honest, clearly labelled local development simulator for Kipps.AI WhatsApp."""

from __future__ import annotations

import uuid

from app.core.config import Settings, get_settings
from app.integrations.base import OutboundMessageRequest, OutboundMessageResult, WhatsAppProvider
from app.integrations.kipps import KippsAIProvider


class LocalSimulatorProvider(WhatsAppProvider):
    """
    Local development simulator used ONLY when Kipps.AI credentials are absent
    or explicitly overridden. Always marks results `is_simulated=True` and
    `delivery_status='SIMULATED'` so simulated runs are never misrepresented as live WhatsApp.
    """

    @property
    def mode(self) -> str:
        return "local_simulator"

    @property
    def is_simulated(self) -> bool:
        return True

    def send_patient_message(self, request: OutboundMessageRequest) -> OutboundMessageResult:
        return OutboundMessageResult(
            success=True,
            provider=self.mode,
            is_simulated=True,
            delivery_status="SIMULATED",
            external_message_id=f"sim-msg-{uuid.uuid4().hex[:12]}",
            external_thread_id=f"sim-thread-{request.workflow_id[:8]}",
            attempts=1,
            raw_response={
                "notice": "LOCAL_DEVELOPMENT_SIMULATOR — No external WhatsApp message was sent via Kipps.AI.",
                "idempotency_key": request.idempotency_key,
            },
        )


def get_whatsapp_provider(settings: Settings | None = None) -> WhatsAppProvider:
    cfg = settings or get_settings()
    if cfg.resolved_kipps_mode == "kipps_live":
        return KippsAIProvider(cfg)
    return LocalSimulatorProvider()
