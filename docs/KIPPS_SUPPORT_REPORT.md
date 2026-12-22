# Kipps.AI Technical Support Report — JeevanSetu (Track 02)

**Workspace:** `Personal-1722`  
**Agent:** `JeevanSetu Care Companion` (`d75fab5a-196d-4d07-ab9e-4735af14d3ec`)  
**Connected Number:** `+91 ••••• ••615` (`LIVE`, `APPROVED`, WhatsApp Business Coexistence)  
**Hackathon:** Build for New Age India 2026 — **Track 02: Support (WhatsApp Resolution + Escalation)**  
**Revised Deadline:** December 23, 2026, 11:59 PM IST  
**Date Observed:** December 22, 2026

> Zero secrets, API keys, tokens, or personal contact details are included in this report.

---

## 1. Verified Working Components
- **Meta → Kipps Webhook Delivery:** Working live (`WhatsApp Inbox` receives real-time messages; `Profile` shows `Account Mode: LIVE`, `Business Verification: APPROVED`, zero errors after `Refresh Status`).
- **Agent Configuration:** Renamed to `JeevanSetu Care Companion`, safety-first instructions saved (`Dec 22, 2026, 08:24:28 AM (Active)`), model `Gemini 3.7 Flash` preserved, `Automatic Agent Handover on Inactivity` **OFF**.
- **Functions Registered:** `12 / 12` saved cleanly (`9` API Functions, `2` `Tag Contact`, `1` `Assign to Human Agent`).
- **Developer API Key Auth:** Verified `HTTP 200 OK` against `https://backend.kipps.ai/integrations/external/whatsapp/agents/` using `Authorization: Api-Key <KEY>`. *(Note: `Authorization: Bearer <KEY>` returns `401 token_not_valid`.)*

---

## 2. Verified Documentation vs. Live Dashboard Discrepancies

| # | Official Documentation States | Actual Live Dashboard Behavior (`app.kipps.ai`) |
| :---: | :--- | :--- |
| 1 | Unified Inbox at `app.kipps.ai/inbox` with an **AI ↔ Manual Reply Mode** toggle switch inside each conversation thread. | `https://app.kipps.ai/inbox/` returns **`404 Page Not Found`**. Only `https://app.kipps.ai/whatsapp-logs/` exists, and **no `"Enable AI"` / `"Resume AI"` / `"Hand back to AI"` toggle** is rendered inside a conversation thread (only `Mark Resolved`, `View Details`, reply input, `Send`, `Send WhatsApp Template`, and an unlabeled `Disable` button). |
| 2 | WhatsApp Coexistence supports automated AI replies on the same number as the WhatsApp Business app. | All `3 / 3` live conversations in `/whatsapp-logs/` arrived or stayed in **`MANUAL`** mode (`Assigned to: Unassigned`). Messages sent via `Test WhatsApp Agent` from `+91 ••••• ••615` to itself are recorded as **`WA BUSINESS`** self-echoes, and zero AI replies or outbound API function calls fired. |
| 3 | Developers / Webhook docs describe real-time webhook notifications and Developer API access. | `/developers` UI and `https://backend.kipps.ai/api/schema/` expose **no configurable inbound event webhook URL or HMAC-SHA256 signing secret** panel. Only API/Webhook Trigger nodes inside Workflow Campaigns exist. |
| 4 | API Functions accept dynamic parameters from chat context. | `Add API Function` modal provides **no system-variable binding picker** (e.g., trusted WhatsApp sender `wa_id` / `contact_phone`) outside LLM-generated arguments. Header values are also **plain text** (no masked secret-vault field). |
| 5 | Model / API key diagnostics. | `Analytics` shows *"Analytics not ready yet"* until 11:00 PM IST refresh; `/provider-api-key` and agent views expose **no Gemini key-validity, quota, or inference error log** to distinguish silent `MANUAL` skips from Gemini/Meta errors. |
| 6 | Sandbox / isolated test experience. | No built-in sandbox test number exists (`Add Another Number` launches Meta Embedded Signup OAuth). Self-messaging via `Test WhatsApp Agent` logs as `WA BUSINESS` rather than triggering an external inbound user turn. |

---

## 3. Specific Questions for Kipps.AI Technical Support
1. **Where is the per-thread `AI ↔ MANUAL` mode switch** on the current workspace UI (since `/inbox` is `404` and `/whatsapp-logs/` has no `"Enable AI"` / `"Resume AI"` button)? What does the unlabeled `Disable` button at the bottom of a `/whatsapp-logs/` thread do?
2. **Under WhatsApp Business Coexistence**, why do brand-new inbound messages start in **`MANUAL`** mode, and is there a setting to enable AI **only on specific allowlisted test numbers** without replying to personal WhatsApp Business contacts?
3. **Can we bind trusted sender identity (`wa_id` / authenticated WhatsApp number)** into an API Function request body/header automatically (outside LLM-generated arguments) for healthcare authorization?
4. **Is `Gemini 3.7 Flash` experiencing inference errors or rate limits** with our `JeevanSetu` provider key, and is there an execution log view where we can inspect failed API Function calls or Gemini responses?
5. **Is there a supported free sandbox / test phone number option** for hackathon Track 02 testing without risking automated messages to personal WhatsApp Business contacts?
6. **Confirm Developer API authentication scheme:** We verified `Authorization: Api-Key <KEY>` succeeds (`200 OK`) while `Bearer` returns `401`. Should all official integrations use `Api-Key`?
7. **Were recent Meta outages / Cloud API webhook delays** affecting coexistence message routing into AI Mode on December 22, 2026?

---

## 4. Current Honest Status
- **JeevanSetu backend, safety guardrails, 9 API Function endpoints, 22 automated tests, and frontend console:** **Verified and ready.**
- **Live inbound WhatsApp → Gemini → JeevanSetu API Function reply:** **Blocked on Kipps thread `MANUAL`-mode / isolated test number + updating remaining `8/9` `X-JeevanSetu-Tool-Key` headers privately in Kipps.**
