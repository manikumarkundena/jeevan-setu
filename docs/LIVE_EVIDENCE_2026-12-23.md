# JeevanSetu — Verified Live Execution Evidence (December 23, 2026)

**Status:** Live 4-step WhatsApp → Kipps.AI → Render HTTPS → Neon PostgreSQL 16 resolution + native human handoff verified with **100% synthetic patient data** (`is_synthetic=true`).  
**Sanitization:** Zero secrets, API keys, passwords, emails, or full phone numbers appear in this document.

---

## 1. Verified Infrastructure & Links

| Surface | URL | HTTP Status (Dec 23, 2026, ~17:37 IST) |
| :--- | :--- | :--- |
| Production Frontend (Vercel) | https://jeevansetu-11.vercel.app | `200 OK` |
| Staff Login (Vercel) | https://jeevansetu-11.vercel.app/login | `200 OK` |
| Production Backend Readiness (Render + Neon PG 16) | https://jeevansetu-api-doda.onrender.com/api/v1/health/ready | `200 OK` |
| Backend OpenAPI Docs (Render) | https://jeevansetu-api-doda.onrender.com/docs | `200 OK` |
| GitHub Repository (`main`) | https://github.com/manikumarkundena/jeevan-setu | `200 OK` |

---

## 2. Live Kipps.AI Agent Configuration

- **Agent Name:** `JeevanSetu Care Companion` (`d75fab5a-196d-4d07-ab9e-4735af14d3ec`, workspace `Personal-1722`)
- **Connected Number:** `+91 ••••• ••615` (`LIVE`, `APPROVED`, Coexistence — personal chats kept separate)
- **Active LLM:** Provider `openai`, Model **`GPT 4.1`** (`gpt-4.1`), built-in Kipps credits (`llm_api_key: null`), Temperature `0.2`
- **Functions (`12` total, `0` duplicates):**
  - `9` HTTPS `POST` API functions → `https://jeevansetu-api-doda.onrender.com/api/v1/integrations/kipps/functions/{name}` (`Content-Type: application/json` + `X-JeevanSetu-Tool-Key`)
  - `2` `Tag Contact` functions (`tag_clinical_escalation`, `tag_financial_barrier`)
  - `1` `Assign to Human Agent` (`assign_to_human_agent`, Round Robin)
- **Automatic Agent Handover on Inactivity:** `OFF`

---

## 3. Live 4-Step WhatsApp Execution (`17:12 IST` / `11:42 UTC`, Dec 23, 2026)

- **Synthetic Sender:** `+91••••••27` (consenting external test number)
- **Synthetic Patient:** `SYN-LIVE-WA-TEST-01` (`id=679d5307-dc44-464f-9a2e-fcdc929dc50c`, `is_synthetic=true`)
- **CareTask:** `d29e9134-89e7-41fb-b767-7ebb90f8b5a8` (*Synthetic Day-7 Cardiology Follow-Up (WhatsApp Test)*)
- **Workflow:** `ed4df8fd-731b-4da2-a052-320405b1ced9` (`MISSED_APPOINTMENT`, `PATIENT_CONTACTED`)

### A. Render Production Access Logs
Service `srv-dcl92req1p3s73eijcb0` · Deploy `dep-dclplhijnfac73em4gsg` · Instance `srv-dcl92req1p3s73eijcb0-lt4kn`:

- `2026-12-23T11:22:27.687311216Z` — `157.50.132.78` — `POST /api/v1/integrations/kipps/functions/get_available_appointments` → **`401 Unauthorized`** *(auth enforcement verified)*
- `2026-12-23T11:37:48.453256869Z` — `13.232.97.237` (Kipps cloud) — `POST /api/v1/integrations/kipps/functions/get_available_appointments` → **`200 OK`**
- `2026-12-23T11:40:29.429062778Z` — `13.232.97.237` — `POST /api/v1/integrations/kipps/functions/get_patient_context` → **`404 Not Found`** *(before patient supplied registered `+91` phone)*
- `2026-12-23T11:41:56.825120247Z` — `13.232.97.237` — `POST /api/v1/integrations/kipps/functions/get_patient_context` → **`200 OK`** (`body_keys: ["phone", "workflow_id"]`, `17ms`)
- `2026-12-23T11:41:58.137564369Z` — `13.232.97.237` — `POST /api/v1/integrations/kipps/functions/get_pending_tasks` → **`200 OK`** (`body_keys: ["phone", "workflow_id"]`, `15ms`)
- `2026-12-23T11:42:00.71683006Z` — `13.232.97.237` — `POST /api/v1/integrations/kipps/functions/get_available_appointments` → **`200 OK`** (`body_keys: ["days_ahead", "department", "phone", "preferred_time_of_day", "workflow_id"]`, `10ms`)
- `2026-12-23T11:42:02.689524533Z` — `13.232.97.237` — `POST /api/v1/integrations/kipps/functions/request_appointment_booking` → **`200 OK`** (`body_keys: ["clinician_name", "department", "location", "notes", "phone", "scheduled_at", "workflow_id"]`, `22ms`)

*(All structured logs contain header names and body key names only — zero values/secrets/phone digits.)*

### B. Kipps `/whatsapp-logs/` Badges & Replies
- `get_patient_context Success · 23 Dec 17:12`
- `get_pending_tasks Success · 23 Dec 17:12`
- `get_available_appointments Success · 23 Dec 17:12`
- `request_appointment_booking Success · 23 Dec 17:12`
- AI reply: *"Your pending follow-up is for a cardiology appointment."*
- AI reply: *"The earliest available afternoon slot is: \*Thu, 24 Dec at 02:00 PM\* with Dr. Meera Krishnan (Cardiology OPD, Wing B - Room 204)."*
- AI reply: *"I've requested this appointment for you. It is now pending coordinator approval. You will receive a confirmation once it is approved."*

### C. Earlier Native Human Handoff (`13:26 IST`, Dec 23, 2026)
- `assign_to_human_agent Success · 23 Dec 13:26` — switched thread cleanly to `MANUAL` mode, pausing AI replies.

### D. Neon PostgreSQL 16 Persistence
- **Appointment (`1` row, `0` duplicates):** `id=86209d06-6361-46c5-983e-08b09bc9bcd7`
  - `status=PENDING_APPROVAL`
  - `department=Cardiology`
  - `clinician_name=Dr. Meera Krishnan`
  - `location=Cardiology OPD, Wing B - Room 204`
  - `scheduled_at=2026-12-24T14:00:00Z` *(see Timezone Audit below — confirmed & fixed in code post-test for all new slots/bookings)*
- **Audit Log:** `2026-12-23T11:42:02.667010Z | AGENT | APPOINTMENT_BOOKING_REQUESTED | Appointment | SUCCESS`
- **Escalations for `SYN-LIVE-WA-TEST-01`:** `0` *(Kipps called `request_appointment_booking` directly without calling `create_escalation`; native `assign_to_human_agent` handles Kipps thread pause directly.)*

### E. Saved Browser Recordings (Local Artifacts)
- `C:/Users/ragav/.gemini/antigravity/brain/c4d0a6ad-eeec-49bd-ab2d-12d881146bae/recording_3.mp4`
- `C:/Users/ragav/.gemini/antigravity/brain/c4d0a6ad-eeec-49bd-ab2d-12d881146bae/recording_4.mp4`
- `C:/Users/ragav/.gemini/antigravity/brain/c4d0a6ad-eeec-49bd-ab2d-12d881146bae/recording_5.mp4`
- `C:/Users/ragav/.gemini/antigravity/brain/c4d0a6ad-eeec-49bd-ab2d-12d881146bae/recording_6.mp4`

---

## 4. Confirmed Bug Fixed: Timezone Mismatch (`UTC` → `Asia/Kolkata`)

- **Root Cause:** Both `backend/app/agents/tools.py` (`_get_available_appointments`) and `backend/app/api/v1/integrations.py` (non-PHI slot lookup) generated OPD slots using `datetime.now(timezone.utc)` with bare `hour = 14`, producing `2026-12-24T14:00:00Z` (`7:30 PM IST`) labeled `"02:00 PM UTC"`. GPT-4.1 dropped `"UTC"` on WhatsApp (`"02:00 PM"`), while `frontend/src/lib/format.ts` converts UTC to local browser timezone (`07:30 pm` in IST).
- **Fix Applied:**
  - `backend/app/agents/tools.py`: Added `resolve_hospital_tz`, `normalize_appointment_dt`, and shared `build_available_slots` using `Asia/Kolkata` (`+05:30`, safe `IST` fallback if OS lacks `tzdata`), displaying `"%a, %d %b at %I:%M %p IST"`, treating naive LLM `scheduled_at` inputs as `Asia/Kolkata`, storing proper UTC in `TIMESTAMPTZ`, and echoing `+05:30`.
  - `backend/app/api/v1/integrations.py`: Reused `build_available_slots` in the non-PHI branch so both paths stay identical.
  - `frontend/src/lib/format.ts`: Explicitly set `timeZone: "Asia/Kolkata"` in `formatDateTime` and `formatDate`.
- **Note on Existing Row:** The historical `17:12 IST` row (`86209d06-6361-46c5-983e-08b09bc9bcd7`) remains stored as `2026-12-24T14:00:00Z` (`24 Dec, 07:30 pm IST` on dashboard) as originally recorded — we deliberately did not mutate historical live-test audit data. All **new** slots and bookings use consistent `Asia/Kolkata` ↔ UTC conversion.

---

## 5. Honest Limitations & Non-Claims

1. **Outbound post-approval WhatsApp confirmations** are **NOT** live-delivered (`outbound_campaigns: local_simulator`, `KIPPS_WEBHOOK_TRIGGER_URL` unconfigured).
2. **Existing live appointment approval gap:** `request_appointment_booking` writes `Appointment.status = PENDING_APPROVAL` without auto-creating an `Escalation` row (unlike `engine.py` Scenario A). As a result, `/patients/679d5307-dc44-464f-9a2e-fcdc929dc50c` displays the `PENDING_APPROVAL` Cardiology appointment read-only, while full **Approve → `CONFIRMED` → `RESOLVED`** UI execution is demonstrated via Scenario A in `/agent` → `/escalations`.
3. **Sender identity binding:** Matching caller-supplied `phone`/`workflow_id` blocks cross-patient pivoting (`403`), but Kipps `Add API Function` lacks a server-injected trusted `wa_id` variable. Never connect real PHI until Kipps provides trusted sender binding.
4. **Personal WhatsApp privacy & demo credentials:** Re-enable `manual_reply_enabled` on Kipps after recording; set `SYNTHETIC_DEMO_MODE=false` + `NEXT_PUBLIC_DEMO_MODE=false` and replace seeded demo accounts before any non-demo deployment.
