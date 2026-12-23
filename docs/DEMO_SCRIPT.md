# JeevanSetu — 5-Minute Demo Walkthrough (Track 02: Support)

**Hackathon:** Build for New Age India 2026 (Kipps.AI Season 2)  
**Selected Track:** Track 02 — Support (*WhatsApp Resolution + Escalation*, 3+ automated steps)  
**Revised Deadline:** December 23, 2026, 11:59 PM IST  
**Tagline:** *Beyond reminders. Towards resolution.*

> **Demo Integrity Note:** Use **synthetic patient records only** (`is_synthetic=true`). On **Dec 23, 2026 at 17:12 IST (`11:42 UTC`)**, **4 live Kipps.AI WhatsApp → Render → Neon PostgreSQL 16 API functions succeeded in a single conversation** (`get_patient_context` 17ms, `get_pending_tasks` 15ms, `get_available_appointments` 10ms, `request_appointment_booking` 22ms → `PENDING_APPROVAL`, **0 duplicates**), plus live native **`assign_to_human_agent`** handoff (`13:26 IST`, switched to `MANUAL`). Outbound proactive campaigns remain honestly labeled **`local_simulator`** (`KIPPS_WEBHOOK_TRIGGER_URL` unconfigured).

---

## Pre-Demo Checklist
- Backend healthy: `GET /api/v1/health/ready` → `"status": "ready"`, `"kipps_capabilities"` visible.
- Frontend running on `http://localhost:3000` (or deployed Vercel URL).
- Kipps.AI agent `JeevanSetu Care Companion` (`d75fab5a-196d-4d07-ab9e-4735af14d3ec`) open in a tab showing the **12 configured functions** (`9` API + `2` `Tag Contact` + `1` `Assign to Human Agent`) and `Automatic Agent Handover on Inactivity = OFF`.

---

## 0:00 – 0:45 | Problem & Product Story (`/`)
- Show `/` — **JeevanSetu Care Companion** and the tagline *"Beyond reminders. Towards resolution."*
- Walk briefly through the 3 sample WhatsApp scenarios (`Missed follow-up`, `Financial barrier`, `Urgent symptoms`) to show why post-discharge reminders fail and why governed resolution + human escalation matter.
- Click **Launch Console** → `/login`.

## 0:45 – 1:30 | Hospital Console & Synthetic Patient Record (`/login` → `/dashboard` → `/patients`)
- Sign in using **Hospital Admin** (`admin@jeevansetu.health`) under the clearly labeled `Synthetic demo access` selector.
- Highlight DB-backed KPIs, Priority Cases, and **Arjun Deshmukh**'s discharge plan, red-flag symptom list, and WhatsApp conversation log.

## 1:30 – 3:00 | Track 02 Multi-Step Workflows — Scenario A & B (`/agent`)
- Show the **Agent Operations Centre** status banner (explicitly distinguishing `INBOUND API FUNCTIONS READY` vs. `OUTBOUND CAMPAIGNS: LOCAL SIMULATOR` when `KIPPS_WEBHOOK_TRIGGER_URL` is absent).
- **Scenario A — Missed Appointment (8 automated state steps):**
  1. `DETECTED` → `PATIENT_CONTACTED` → fetches patient context & care plan (`get_patient_context`, `get_care_plan`, `get_pending_tasks`).
  2. Patient reports morning work conflict → `BARRIER_IDENTIFIED` → queries OPD slots (`get_available_appointments`).
  3. Patient selects afternoon slot → `request_appointment_booking` enforces mandatory coordinator approval (`ACTION_PENDING_APPROVAL` — AI cannot bypass policy).
- **Scenario B — Financial Barrier:**
  - Demonstrates JeevanSetu **never invents discounts or aid**; validates against hospital-approved assistance programs (`create_support_request`), flags diagnostic order (`request_diagnostic_coordination`), schedules 24h follow-up (`schedule_follow_up`), and escalates to staff.

## 3:00 – 4:15 | Scenario C Clinical Safety & Human Handoff (`/agent` → `/escalations`)
- Run **Scenario C — Urgent Symptoms**:
  - Deterministic red-flag guardrail triggers **with zero AI delay**, sends emergency guidance (`108` / `112` + Hospital Emergency Desk), refuses to diagnose/prescribe, creates a `CRITICAL` escalation, and transitions to `ESCALATED`.
  - Subsequent inbound patient messages while `ESCALATED` keep **routine AI automation strictly paused** (`automation_paused: true`, `agent_reply: null`).
- Open `/escalations`:
  - **Acknowledge** the `CRITICAL` alert with clinician notes (status stays `ACKNOWLEDGED` — never falsely claimed clinically resolved).
  - **Approve & Execute** Scenario A's reschedule → transitions `ACTION_EXECUTED → VERIFICATION_PENDING → RESOLVED` and dispatches confirmation.

## 4:15 – 5:00 | Kipps.AI Architecture, Governance & Submission Wrap (`/settings` + Kipps Tab)
- Show `/settings` immutable audit log capturing every workflow transition, tool call, approval, and safety escalation.
- Briefly show the **Kipps.AI** tab (`JeevanSetu Care Companion` with 12 registered functions + `Automatic Agent Handover on Inactivity = OFF`), and note any open platform discrepancy documented in [KIPPS_SUPPORT_REPORT.md](KIPPS_SUPPORT_REPORT.md) honestly.
