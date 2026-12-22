# Kipps.AI Dashboard — Verified Configuration Record & Setup Pack

> **Security Notice:** Never commit real API keys, webhook secrets, or tool callback keys into Git. Replace `<YOUR_...>` / `REPLACE_WITH_LOCAL_KEY` placeholders privately inside the **Kipps.AI Dashboard** and your local `backend/.env` / Render environment variables.

## 0. Verified Live Dashboard State (Workspace: `Personal-1722`)

| Item | Verified Status |
| :--- | :--- |
| Agent Name | **`JeevanSetu Care Companion`** (renamed from `WhatsApp Agent 1`, zero duplicates) |
| Agent ID | `d75fab5a-196d-4d07-ab9e-4735af14d3ec` |
| Model Config (preserved) | Provider `gemini` · `Gemini 3.7 Flash` · Temp `0.2` · Key label `JeevanSetu` |
| Active Prompt Version | `Dec 22, 2026, 08:24:28 AM (Active)` (safety-first, Sahyadri Care Institute, EN/HI, opt-out, no diagnosis) |
| `Automatic Agent Handover on Inactivity` | **OFF** (prevents AI resuming after manual/human handoff) |
| Registered Functions | **12 / 12 saved & reload-verified** (`9` API Functions + `2` `Tag Contact` + `1` `Assign to Human Agent`, `0` duplicates) |
| `X-JeevanSetu-Tool-Key` (on `get_patient_context`) | **Real value configured** (not shown) |
| `Send WhatsApp Notification` | Not created (awaiting explicitly authorized test recipient number) |
| `Developers` (`/developers`) | Developer API Key `JeevanSetu` created & **verified `HTTP 200` against `backend.kipps.ai` using `Authorization: Api-Key <KIPPS_API_KEY>`** *(Note: `Bearer` returns `401 token_not_valid` — backend fixed to default to `Api-Key`!)* |
| Official Kipps API Docs | `https://backend.kipps.ai/api/docs/` (schema: `/api/schema/`) |
| `WhatsApp Business` (`/integration` & `/profile`) | **CONNECTED & `LIVE`** · Number `+91 ••••• ••615` · Assigned to `JeevanSetu Care Companion` · Verification: `APPROVED` · `Test WhatsApp Agent` button: **`ENABLED`** |
| `End Conversation After Inactivity` | Currently `10` min *(recommend raising to `1440` min = 24h for post-discharge patients)* |
| `Template` (`/templates`) & `Campaigns` (`/campaign`) | `0` approved Meta templates · `0` campaigns (no `KIPPS_WEBHOOK_TRIGGER_URL` yet → backend stays honestly in `local_simulator`) |
| `WhatsApp Inbox` (`/whatsapp-logs`) | Only 1 manual self-thread on `+91 ••••• ••615`; **0** live patient conversations executed yet |
| **Platform Limitations Discovered** | (1) `Add API Function` header values are **plain text** (no masked secret vault). (2) **No system-variable picker** exists to bind trusted WhatsApp sender context (`wa_id`) outside LLM-generated arguments — for real PHI, backend must enforce signed session correlation. (3) Kipps `/developers` UI & OpenAPI schema expose **no configurable inbound event webhook URL + HMAC signing secret** panel; Kipps invokes JeevanSetu directly via the 9 registered API Functions during WhatsApp chats. |

---

## 1. Current Active Public HTTPS Base URL

- **Active Dev/Demo Tunnel (ngrok):** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev`
  - Verified live via `GET /api/v1/health/ready` (`200 OK`, `sqlite_local_fallback`, `local_simulator` until `KIPPS_*` keys are added).
  - **Note:** This ngrok URL stays live only while the local tunnel process is running. Replace with your permanent Render HTTPS URL (e.g. `https://jeevansetu-api.onrender.com`) after cloud deployment.
  - **For ngrok free tier:** Add header `ngrok-skip-browser-warning: 1` on server-to-server HTTP requests if Kipps.AI encounters an HTML interstitial.

---

## 2. Inbound Webhook (Kipps.AI → JeevanSetu)

Configure under **Kipps.AI → Integrations / Webhooks → Real-time Event Webhook**:

- **URL:**
  ```
  https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/webhook
  ```
- **Method:** `POST`
- **Headers:**
  ```text
  Content-Type: application/json
  X-Kipps-Signature: sha256=<HMAC_SHA256_HEX_OF_RAW_BODY_WITH_KIPPS_WEBHOOK_SECRET>
  ngrok-skip-browser-warning: 1
  ```
- **Supported Events:** `message.received`, `message.sent`, `message.delivered`, `message.read`, `message.failed`

### Copy-Paste Payload — Patient Reply (`message.received`)
```json
{
  "event_id": "{{event_id}}",
  "event_type": "message.received",
  "phone": "{{phone}}",
  "message_text": "{{message_text}}"
}
```

### Copy-Paste Payload — Delivery Status (`message.delivered` / `message.failed`)
```json
{
  "event_id": "{{event_id}}",
  "event_type": "message.delivered",
  "external_message_id": "{{external_message_id}}"
}
```

---

## 3. Outbound API Functions (Kipps.AI Agent → JeevanSetu Backend)

Register these inside **Kipps.AI → WhatsApp Agent → API Functions**. Every endpoint accepts **either** `workflow_id` (UUID) **or** `phone` (E.164 WhatsApp number, e.g. `+919845010101`) — `patient_id` and `care_task_id` auto-resolve securely from the tenant-isolated workflow when omitted.

**Common Headers (for all functions):**
```text
Content-Type: application/json
X-JeevanSetu-Tool-Key: <YOUR_KIPPS_TOOL_CALLBACK_KEY>
ngrok-skip-browser-warning: 1
```

> Internal state-machine override (`update_workflow_status`) is **blocked (`403`)** on external callbacks by design.

### Function 1: `get_patient_context`
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/get_patient_context`
- **Body:**
  ```json
  { "phone": "{{phone}}" }
  ```

### Function 2: `get_care_plan`
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/get_care_plan`
- **Body:**
  ```json
  { "phone": "{{phone}}" }
  ```

### Function 3: `get_pending_tasks`
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/get_pending_tasks`
- **Body:**
  ```json
  { "phone": "{{phone}}" }
  ```

### Function 4: `get_available_appointments`
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/get_available_appointments`
- **Body:**
  ```json
  {
    "phone": "{{phone}}",
    "department": "{{department}}",
    "preferred_time_of_day": "afternoon",
    "days_ahead": 5
  }
  ```

### Function 5: `request_appointment_booking` *(enforces coordinator approval policy)*
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/request_appointment_booking`
- **Body:**
  ```json
  {
    "phone": "{{phone}}",
    "department": "{{department}}",
    "clinician_name": "{{clinician_name}}",
    "location": "Cardiology OPD, Wing B - Room 204",
    "scheduled_at": "{{scheduled_at_iso8601}}",
    "notes": "Patient requested reschedule via WhatsApp"
  }
  ```

### Function 6: `request_diagnostic_coordination`
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/request_diagnostic_coordination`
- **Body:**
  ```json
  {
    "phone": "{{phone}}",
    "coordination_notes": "{{notes}}"
  }
  ```

### Function 7: `create_support_request` *(only hospital-approved assistance programs)*
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/create_support_request`
- **Body:**
  ```json
  {
    "phone": "{{phone}}",
    "category": "FINANCIAL_ASSISTANCE",
    "summary": "{{summary}}"
  }
  ```

### Function 8: `schedule_follow_up`
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/schedule_follow_up`
- **Body:**
  ```json
  {
    "phone": "{{phone}}",
    "follow_up_in_hours": 24,
    "reason": "{{reason}}"
  }
  ```

### Function 9: `create_escalation` *(urgent symptoms / policy exceptions)*
- **URL:** `https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/integrations/kipps/functions/create_escalation`
- **Body:**
  ```json
  {
    "phone": "{{phone}}",
    "category": "CLINICAL_SYMPTOM_URGENT",
    "severity": "CRITICAL",
    "reason": "{{reason}}",
    "conversation_summary": "{{summary}}",
    "recommended_next_action": "Immediate on-call clinician review and patient callback."
  }
  ```

---

## 4. Flip JeevanSetu From `local_simulator` → `kipps_live`

Create `c:\Users\ragav\JeevanSetu\backend\.env` (gitignored) with your real Kipps.AI credentials and restart Uvicorn:

```env
APP_ENV=development
KIPPS_INTEGRATION_MODE=auto
KIPPS_API_KEY=<YOUR_KIPPS_DEVELOPER_API_KEY>
KIPPS_WEBHOOK_TRIGGER_URL=<YOUR_KIPPS_WORKFLOW_TRIGGER_WEBHOOK_URL>
KIPPS_WEBHOOK_SECRET=<MATCH_SECRET_CONFIGURED_IN_KIPPS_WEBHOOK>
KIPPS_TOOL_CALLBACK_KEY=<STRONG_RANDOM_KEY_SHARED_WITH_KIPPS_FUNCTIONS>
```

Verify activation immediately:
```bash
curl -H "ngrok-skip-browser-warning: 1" https://unexpelled-inconsequently-jeremy.ngrok-free.dev/api/v1/health/ready
```
Confirm response contains: `"kipps_integration_mode": "kipps_live"` and `"kipps_is_simulated": false`.

---

## 5. Recommended Kipps.AI Agent System Prompt (Copy-Paste)

> You are the **JeevanSetu Care Companion** for Sahyadri Care Institute, assisting patients after hospital discharge over WhatsApp in plain English or Hindi.
> - Always call `get_patient_context` and `get_pending_tasks` first when replying to a patient.
> - If a patient mentions chest pain, breathlessness, fainting, heavy bleeding, or severe worsening symptoms: **immediately advise emergency care (108 / 112) and the 24/7 hospital helpline**, then call `create_escalation` with `category=CLINICAL_SYMPTOM_URGENT`, `severity=CRITICAL`. Never diagnose, prescribe, or interpret medical reports.
> - For missed follow-ups, call `get_available_appointments`, confirm the preferred slot with the patient, then call `request_appointment_booking` (tell the patient coordinator approval will confirm the booking).
> - For financial barriers, never invent discounts or aid programs — call `create_support_request` and tell the patient a care coordinator will follow up personally.
> - Respect opt-out requests (`STOP`, `UNSUBSCRIBE`, `बंद`, `रोकें`) immediately.

---

## 6. Meta WhatsApp Business API Checklist (In Kipps.AI)
- [ ] Link verified Meta Business Account under **Integrations → WhatsApp**.
- [ ] Register test recipient phone number(s) — **never** use real patient data in demo environments.
- [ ] Approve outbound template messages for outreach outside the 24-hour session window.
- [ ] Paste the Webhook URL + 9 API Function URLs above and send one synthetic test message.
