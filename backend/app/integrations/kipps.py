"""Real Kipps.AI WhatsApp integration via documented API / Webhook Trigger Node."""

from __future__ import annotations

import time
import uuid
from typing import Any

import httpx

from app.core.config import Settings
from app.core.logging import get_logger
from app.integrations.base import OutboundMessageRequest, OutboundMessageResult, WhatsAppProvider

logger = get_logger("jeevansetu.integrations.kipps")


class KippsAIProvider(WhatsAppProvider):
    """
    Integrates with Kipps.AI using the documented API / Webhook Trigger Node pattern:
    - Method: POST to user-configured KIPPS_WEBHOOK_TRIGGER_URL
    - Auth: Authorization: Bearer <KIPPS_API_KEY>
    - Payload: phone, first_name, last_name, custom_fields (workflow/task/message context)

    Retries transient HTTP/network failures with exponential backoff and never reports
    false success if the Kipps.AI endpoint rejects or fails to respond.
    """

    def __init__(self, settings: Settings, client: httpx.Client | None = None) -> None:
        self._settings = settings
        self._client = client

    @property
    def mode(self) -> str:
        return "kipps_live"

    @property
    def is_simulated(self) -> bool:
        return False

    def send_patient_message(self, request: OutboundMessageRequest) -> OutboundMessageResult:
        url = self._settings.kipps_webhook_trigger_url.strip()
        api_key = self._settings.kipps_api_key.strip()
        if not url or not api_key:
            return OutboundMessageResult(
                success=False,
                provider=self.mode,
                is_simulated=False,
                delivery_status="FAILED",
                error_message="Kipps.AI live mode requires KIPPS_WEBHOOK_TRIGGER_URL and KIPPS_API_KEY.",
            )

        name_parts = request.patient_name.strip().split(" ", 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ""

        payload: dict[str, Any] = {
            "phone": request.phone,
            "first_name": first_name,
            "last_name": last_name,
            "custom_fields": {
                "workflow_id": request.workflow_id,
                "care_task_id": request.care_task_id,
                "hospital_id": request.hospital_id,
                "scenario_type": request.scenario_type,
                "language": request.language,
                "message_body": request.message_body,
                "idempotency_key": request.idempotency_key,
                **request.custom_fields,
            },
        }
        scheme = (self._settings.kipps_auth_scheme or "Api-Key").strip()
        auth_header = f"{scheme} {api_key}" if scheme else api_key
        headers = {
            "Authorization": auth_header,
            "Content-Type": "application/json",
            "X-Idempotency-Key": request.idempotency_key,
        }

        max_retries = max(1, self._settings.kipps_max_retries)
        timeout = float(self._settings.kipps_timeout_seconds)
        last_error = "Unknown delivery failure"

        for attempt in range(1, max_retries + 1):
            try:
                if self._client is not None:
                    response = self._client.post(url, json=payload, headers=headers, timeout=timeout)
                else:
                    with httpx.Client(timeout=timeout) as client:
                        response = client.post(url, json=payload, headers=headers)

                if 200 <= response.status_code < 300:
                    body: dict[str, Any] = {}
                    try:
                        body = response.json() if response.content else {}
                    except ValueError:
                        body = {"raw_text": response.text[:500]}

                    ext_msg_id = str(
                        body.get("message_id")
                        or body.get("id")
                        or body.get("execution_id")
                        or f"kipps-{uuid.uuid4().hex[:12]}"
                    )
                    ext_thread_id = str(
                        body.get("thread_id")
                        or body.get("contact_id")
                        or f"kipps-thread-{request.workflow_id[:8]}"
                    )
                    logger.info(
                        "Dispatched Kipps.AI webhook trigger successfully",
                        extra={"extra_fields": {"workflow_id": request.workflow_id, "attempt": attempt}},
                    )
                    return OutboundMessageResult(
                        success=True,
                        provider=self.mode,
                        is_simulated=False,
                        delivery_status="SENT",
                        external_message_id=ext_msg_id,
                        external_thread_id=ext_thread_id,
                        attempts=attempt,
                        raw_response=body,
                    )

                last_error = f"Kipps.AI returned HTTP {response.status_code}: {response.text[:200]}"
                if 400 <= response.status_code < 500 and response.status_code != 429:
                    # Client configuration/auth error — do not retry blindly
                    break
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                last_error = f"Network/timeout error communicating with Kipps.AI: {exc}"

            if attempt < max_retries:
                time.sleep(min(2 ** (attempt - 1) * 0.25, 2.0))

        logger.error(
            "Failed to dispatch message via Kipps.AI after %d attempts: %s",
            max_retries,
            last_error,
        )
        return OutboundMessageResult(
            success=False,
            provider=self.mode,
            is_simulated=False,
            delivery_status="FAILED",
            error_message=last_error,
            attempts=max_retries,
        )
