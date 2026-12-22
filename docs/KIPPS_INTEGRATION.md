# Kipps.AI WhatsApp Integration Guide

JeevanSetu integrates with **Kipps.AI** through an abstracted `WhatsAppProvider` interface (`backend/app/integrations/`) supporting two explicit modes:

1. **`kipps_live` (Real Kipps.AI WhatsApp Agent):** Activated automatically when both `KIPPS_API_KEY` and `KIPPS_WEBHOOK_TRIGGER_URL` are configured.
2. **`local_simulator` (Local Development Simulator):** Used when Kipps.AI credentials are not present. Every API response, conversation record, and UI banner explicitly marks `is_simulated: true` so simulated runs are never misrepresented as live WhatsApp delivery.

---

## Copy-Paste Dashboard Configuration

See [KIPPS_DASHBOARD_CONFIG.md](KIPPS_DASHBOARD_CONFIG.md) for the live HTTPS URL, exact copy-paste webhook payload, all 9 Outbound API Function specs, system prompt, and `.env` activation snippet.

---

## Documented Kipps.AI Integration Architecture

### 1. Outbound Patient Outreach (JeevanSetu → Kipps.AI)
- In your Kipps.AI Workflow Builder canvas, drag the **API / Webhook** node from **Triggers** onto the canvas and activate the workflow.
- Copy the generated **Webhook URL** and set `KIPPS_WEBHOOK_TRIGGER_URL` in `.env`.
- In Kipps.AI **Developer → Access Developer Tools**, generate a **Developer API Key** and set `KIPPS_API_KEY` in `.env`.
- JeevanSetu sends an authenticated `POST` request with exponential-backoff retry handling and `X-Idempotency-Key`:
  ```json
  {
    "phone": "+919845010101",
    "first_name": "Arjun",
    "last_name": "Deshmukh",
    "custom_fields": {
      "workflow_id": "...",
      "care_task_id": "...",
      "hospital_id": "...",
      "scenario_type": "MISSED_APPOINTMENT",
      "language": "en",
      "message_body": "Namaste Arjun, ...",
      "idempotency_key": "..."
    }
  }
  ```

### 2. Inbound Patient Replies & Events (Kipps.AI → JeevanSetu)
- Expose JeevanSetu's backend publicly (e.g., via HTTPS ingress or reverse proxy) and configure Kipps.AI real-time event webhooks to `POST` to:
  ```
  POST https://<your-domain>/api/v1/integrations/kipps/webhook
  ```
- Configure HMAC-SHA256 signing using `KIPPS_WEBHOOK_SECRET` in the `X-Kipps-Signature` header (`sha256=<hex>`).
- JeevanSetu verifies the signature in constant time, deduplicates by `event_id` in `idempotency_records`, correlates the patient/workflow, runs the deterministic clinical safety filter, and advances the workflow state machine.
- Supported event types:
  - `message.received` — inbound patient WhatsApp reply (requires `message_text`).
  - `message.sent`, `message.delivered`, `message.read`, `message.failed` — idempotent delivery status callbacks (requires `external_message_id`; `message.failed` records `error_reason` on both the message and workflow execution log).
- Consent & Opt-Out:
  - Outbound outreach is blocked when `patient.whatsapp_opted_in` is `false`.
  - Incoming opt-out phrases (`STOP`, `OPT OUT`, `UNSUBSCRIBE`, `बंद`, `रोकें`) immediately revoke consent, cancel the workflow, close the conversation as `OPTED_OUT`, and notify coordinators.
- Production Guard:
  - Setting `APP_ENV=production` refuses to boot with default placeholder values for `JWT_SECRET_KEY`, `KIPPS_WEBHOOK_SECRET`, or `KIPPS_TOOL_CALLBACK_KEY`.

### 3. Mid-Conversation Tool Callbacks (Kipps.AI Outbound API Functions → JeevanSetu)
- Inside your Kipps.AI WhatsApp Agent **API Functions**, register JeevanSetu's typed tool endpoints:
  ```
  POST https://<your-domain>/api/v1/integrations/kipps/functions/{tool_name}
  Header: X-JeevanSetu-Tool-Key: <KIPPS_TOOL_CALLBACK_KEY>
  ```
- Supported tools: `get_patient_context`, `get_care_plan`, `get_pending_tasks`, `get_available_appointments`, `request_appointment_booking`, `request_diagnostic_coordination`, `create_support_request`, `schedule_follow_up`, `create_escalation`.

### 4. Meta WhatsApp Business API Prerequisite
- Ensure your verified Meta Business Account is linked under Kipps.AI **Integrations → WhatsApp**, billing/credits are active, and Meta-approved template messages are configured for outbound messages outside the 24-hour session window.
