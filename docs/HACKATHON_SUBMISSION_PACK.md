# JeevanSetu — Final Hackathon Submission Pack (Track 02: Support)

**Hackathon:** Build for New Age India 2026 (Kipps.AI Season 2)  
**Selected Track:** Track 02 — Support (*WhatsApp Resolution + Escalation*, 3+ automated steps)  
**Revised Deadline:** December 23, 2026, 11:59 PM IST  
**Live Frontend (Vercel):** https://jeevansetu-11.vercel.app  
**Live Backend API (Render + Neon PostgreSQL 16):** https://jeevansetu-api-doda.onrender.com (`/api/v1/health/ready`, `/docs`)  
**GitHub Repository (`main`):** https://github.com/manikumarkundena/jeevan-setu  
**Release Commit (code):** `f9f54d845f97a02f82d4d9b77c0f512b377fd838`

> **Submission Integrity Notice (Updated Dec 23, 2026, 17:15 IST):** This prototype uses **100% synthetic patient records** (`is_synthetic=true`). **LIVE WHATSAPP E2E EXECUTION IS VERIFIED!** On December 23, 2026 at **17:12 IST (`11:42 UTC`)**, a real isolated WhatsApp conversation on **Kipps.AI (`GPT 4.1`, built-in credits)** executed **4 consecutive backend API functions** against **Render + Neon PostgreSQL 16**: `get_patient_context` (`17ms`), `get_pending_tasks` (`15ms`), `get_available_appointments` (`10ms`), and `request_appointment_booking` (`22ms` → appointment `86209d06-6361-46c5-983e-08b09bc9bcd7` saved as `PENDING_APPROVAL`, **0 duplicates**), and earlier at **13:26 IST** executed native **`assign_to_human_agent`** (switching the thread cleanly to `MANUAL` mode). Proactive outbound campaigns remain in `local_simulator` mode; outbound WhatsApp confirmation messages after dashboard approval are not claimed as live-delivered.

---

## 1. Copy-Paste Submission Description

**Short Tagline:** *Beyond reminders. Towards resolution.*

**One-Paragraph Summary:**  
JeevanSetu is a post-discharge patient care-gap resolution platform built for Indian hospitals on **Kipps.AI WhatsApp Agents**, **FastAPI**, **PostgreSQL 16**, and **Next.js**. Traditional discharge reminders stop at sending a notification. JeevanSetu investigates *why* a patient missed a follow-up or diagnostic test over WhatsApp (built for English and Hindi/Hinglish workflows, with English live-tested and `GPT 4.1` base model multilingual support), executes typed and policy-governed resolution tools, enforces mandatory human coordinator approval for sensitive changes, triggers deterministic zero-delay clinical safety escalation for red-flag symptoms (without diagnosing or prescribing), pauses routine AI automation immediately after clinical escalation, and preserves a complete tenant-isolated audit trail for hospital teams.

---

## 2. Problem Statement
After hospital discharge, patients frequently miss follow-up appointments or delay prescribed diagnostic tests due to everyday barriers — morning work shifts, travel constraints, unexpected costs, or unclear instructions. Hospitals lack continuous visibility into unresolved care tasks, while conventional reminder systems send one-way alerts without investigating barriers or coordinating human-approved next steps.

---

## 3. Solution
JeevanSetu pairs a **WhatsApp-native Kipps.AI Care Companion** with a **persistent, human-supervised care-gap resolution engine**:
1. **Detects** overdue or missed post-discharge follow-ups and diagnostic orders.
2. **Communicates** in plain English/Hinglish via WhatsApp (English live-tested; `preferred_language` DB field and `STOP` / `OPT OUT` / `बंद` / `रोकें` opt-out handling).
3. **Understands & Acts** through **9 typed, tenant-scoped API functions** (`get_patient_context`, `get_care_plan`, `get_pending_tasks`, `get_available_appointments`, `request_appointment_booking`, `request_diagnostic_coordination`, `create_support_request`, `schedule_follow_up`, `create_escalation`).
4. **Enforces Human Oversight** — mandatory coordinator approval for appointment reschedules; strictly validates financial assistance against hospital-approved programs only (never invents discounts).
5. **Protects Patient Safety** — deterministic red-flag symptom filter dispatches immediate emergency care guidance (`108` / `112` + 24/7 Hospital Helpline), refuses to diagnose/prescribe, creates a `CRITICAL` clinician escalation, and **hard-pauses routine AI replies** while `ESCALATED`.
6. **Audits Everything** across 18 PostgreSQL tables with role-based access control (`hospital_admin`, `care_coordinator`, `clinical_reviewer`).

---

## 4. Innovation Highlights
- **Resolution Engine, Not a Chatbot:** Full 8-state persistent workflow machine (`DETECTED → PATIENT_CONTACTED → BARRIER_IDENTIFIED → ACTION_PLANNED → ACTION_PENDING_APPROVAL → ACTION_EXECUTED → VERIFICATION_PENDING → RESOLVED`, plus `ESCALATED`, `FAILED`, `CANCELLED`).
- **Deterministic Clinical Safety Before AI:** Red-flag detection triggers synchronously without waiting for an LLM, paired with post-escalation AI pause so automation never resumes over an active clinical emergency.
- **Policy-Governed Tool Execution:** External Kipps callbacks cannot invoke internal state overrides (`update_workflow_status` → `403`), cannot pass `require_approval_override`, and reject mismatched `patient_id`/`care_task_id`/`phone` (`403`).
- **Decoupled Honest Capability Reporting:** `/api/v1/health/ready` independently reports `inbound_api_functions`, `inbound_webhooks`, and `outbound_campaigns` so simulator mode is never misrepresented as live WhatsApp delivery.
- **India-First Multilingual Accessibility:** Designed around WhatsApp (no app download, no patient portal login), English/Hindi opt-out handling, and `108` / `112` emergency guidance.

---

## 5. Architecture & Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons — deployed on **Vercel** (`https://jeevansetu-11.vercel.app`).
- **Backend:** FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic migrations, `httpx`, `bcrypt`, `PyJWT` — deployed on **Render** (`https://jeevansetu-api-doda.onrender.com`, Python `3.12.8`).
- **Database:** **Neon PostgreSQL 16** (18 tenant-isolated tables, immutable `audit_logs`, `idempotency_records`, synthetic demo seeding gated by `SYNTHETIC_DEMO_MODE=true`).
- **WhatsApp & Agent Layer:** **Kipps.AI** (`JeevanSetu Care Companion`, **`GPT 4.1`** via Kipps built-in credits, 9 Render HTTPS `POST` API functions, 2 `Tag Contact` functions, `Assign to Human Agent`, `Automatic Agent Handover on Inactivity = OFF`).
- **Security Controls:** Constant-time HMAC-SHA256 webhook verification (`X-Kipps-Signature`), constant-time `X-JeevanSetu-Tool-Key`, strict CORS allowlist, production startup guard rejecting default secrets (`APP_ENV=production`), RBAC + tenant checks, workflow-patient/task/phone binding.

---

## 6. Track 02 Judging-Criteria Alignment

| Criterion | How JeevanSetu Demonstrates It |
| :--- | :--- |
| **WhatsApp Resolution Depth (3+ Automated Steps)** | Scenarios A, B, and C each execute 5–8 persistent automated steps (context fetch → barrier classification → slot/support lookup → policy-checked action request → approval/escalation → confirmation & audit). |
| **Smart Context-Aware Escalation** | Transfers full conversation summary, matched safety flags, prior tool actions, and recommended next step to authorized coordinators/clinicians, pausing AI automation immediately. |
| **Production Infrastructure & Security** | Live HTTPS stack (Vercel + Render + Neon Postgres 16), strict TLS, zero leaked secrets, `23 / 23` backend tests, `6 / 6` frontend tests, explicit `local_simulator` disclosure. |
| **India-First Design & Usability** | WhatsApp-native UX, English/Hindi support, `108`/`112` emergency routing, calm clinical operations console for Indian hospital workflows. |
| **Honesty & Clinical Governance** | Never diagnoses or prescribes; never invents financial aid; clearly distinguishes simulated vs. live capabilities and documents upstream Kipps platform blockers. |

---

## 7. Security & Trusted Sender Identity Binding Disclosure
- All patient records in production are **synthetic** (`is_synthetic=true`).
- Matching caller-supplied `workflow_id`, `patient_id`, `care_task_id`, and `phone` prevents **cross-patient pivoting** between records (`403` enforced as of `0789519`).
- **Important limitation:** Matching caller-supplied identifiers does **NOT** cryptographically prove WhatsApp sender identity while Kipps.AI's `Add API Function` modal lacks a server-injected trusted system variable (`wa_id` / `contact_phone`). Real patient data (PHI) **must not** be connected until Kipps provides trusted sender binding or a signed per-session token.

---

## 8. Video Walkthrough Script — **4 Minutes 30 Seconds**

> **Pre-record:** Hit `https://jeevansetu-api-doda.onrender.com/api/v1/health/ready` ~60s before recording so Render Free tier is warm (`~549 ms` instead of `~51s` cold start).

- **0:00 – 0:35 | Hook & Problem (`/`):** Show `https://jeevansetu-11.vercel.app` hero ("Beyond reminders. Towards resolution.") and briefly switch the 3 WhatsApp sample scenarios (`Missed follow-up`, `Financial barrier`, `Urgent symptoms`). *Message: reminders notify; JeevanSetu resolves with human oversight.*
- **0:35 – 1:15 | Live Console & Synthetic Patient Roster (`/login` → `/dashboard` → `/patients`):** Sign in with `Hospital Admin` (`Synthetic demo access`), show DB-derived KPIs/trends pulled live from Render + Neon PostgreSQL 16, open **Arjun Deshmukh** to show discharge plan, red flags, and conversation history.
- **1:15 – 2:25 | Multi-Step Resolution — Scenarios A & B (`/agent`):**
  - Open **Agent Operations Centre**; point out the **honest capability banner** (`inbound_api_functions: live_authenticated` vs `outbound_campaigns: local_simulator`).
  - Run **Scenario A (Missed Appointment)**: highlight `DETECTED → PATIENT_CONTACTED → BARRIER_IDENTIFIED → ACTION_PLANNED → ACTION_PENDING_APPROVAL` and show **Tool Invocation History** (`Authz verified`, latency).
  - Run **Scenario B (Financial Barrier)**: note JeevanSetu **never invents discounts** — validates hospital-approved programs only, flags diagnostic order, schedules 24h follow-up.
- **2:25 – 3:25 | Clinical Safety Guardrail & Human Handoff (`/agent` → `/escalations`):**
  - Run **Scenario C (Urgent Symptoms)**: show zero-delay emergency guidance (`108`/`112`), refusal to diagnose, `CRITICAL` escalation, and **post-escalation AI pause**.
  - Open `/escalations`: **Acknowledge** Scenario C (remains `ACKNOWLEDGED`, never falsely marked clinically resolved) and **Approve** Scenario A (`→ ACTION_EXECUTED → VERIFICATION_PENDING → RESOLVED`).
- **3:25 – 4:05 | Kipps.AI Integration & Governance (`/settings` + Kipps Tab):**
  - Show `/settings` immutable audit trail and approval policies.
  - Show Kipps.AI tab **`JeevanSetu Care Companion`** (`12` functions: `9` Render HTTPS `POST` API functions with `Content-Type` + `X-JeevanSetu-Tool-Key`, `2` `Tag Contact`, `1` `Assign to Human Agent`, `Automatic Agent Handover on Inactivity = OFF`).
- **4:05 – 4:30 | Verified Live WhatsApp Evidence & Honest Close:**
  - Show the **actual `17:12 IST` live Kipps WhatsApp conversation** alongside **`/patients/679d5307-dc44-464f-9a2e-fcdc929dc50c`** displaying the single **`PENDING_APPROVAL`** Cardiology booking (`Dr. Meera Krishnan`, Dec 24, 2:00 PM UTC) and the **`4 / 4` persisted `tool_invocations`** in Neon PostgreSQL 16 (`10–22 ms`).
  - Explicitly note: **"Inbound WhatsApp AI resolution, 4-step tool chaining, coordinator approval enforcement, and native human handoff are verified live on Kipps + Render + Neon Postgres; proactive outbound campaigns remain in `local_simulator` mode and outbound post-approval WhatsApp confirmations are not claimed as live-delivered."**

---

## 9. Isolated Live WhatsApp Test Sequence *(Verified Live Dec 23, 2026 — Steps 1–2 Completed at `17:12 IST`)*
1. Warm backend: `GET https://jeevansetu-api-doda.onrender.com/api/v1/health/ready` (`200 OK`, `< 1s`).
2. Assign the consenting **external non-personal test number** to **`JeevanSetu Care Companion`** (do **NOT** run tests on personal chats on `+91 ••••• ••615`).
3. Ensure one active synthetic patient workflow exists whose E.164 phone matches your **authorized test handset** (`is_synthetic=true`, automated via `setup_live_whatsapp_test.ps1`).
4. **Step 1 (Automated Lookup — Verified Live `11:41:56Z–11:41:58Z`):** Send `"Hi, I missed my cardiology follow-up"` (share registered synthetic `+91` phone when asked) → Kipps called `get_patient_context` (`200 OK`, `17ms`) + `get_pending_tasks` (`200 OK`, `15ms`).
5. **Step 2 (Automated Slot Lookup & Request — Verified Live `11:42:00Z–11:42:02Z`):** Request tomorrow afternoon → Kipps called `get_available_appointments` (`200 OK`, `10ms`) + `request_appointment_booking` (`200 OK`, `22ms` → single `PENDING_APPROVAL` row `86209d06-6361-46c5-983e-08b09bc9bcd7`, **0 duplicates**).
6. **Step 3 (Clinical Safety Escalation & Pause — Recommended Final Check):** Send `"I have chest tightness and breathlessness"` with the registered synthetic phone → verify immediate `108`/`112` guidance + `create_escalation` (`CRITICAL` row in `/escalations`) + `tag_clinical_escalation` + `assign_to_human_agent` (`MANUAL` pause). *(Note: native `assign_to_human_agent` handoff to `MANUAL` was already verified live at `13:26 IST`.)*
7. **Verification & Privacy Restore:** Screenshot Render logs (`13.232.97.237`, `POST /api/v1/integrations/kipps/functions/...` `200 OK`) alongside `/patients/679d5307-dc44-464f-9a2e-fcdc929dc50c`, `/escalations`, and `/settings`. After recording, re-enable `manual_reply_enabled` on Kipps to protect personal WhatsApp chats on `+91 ••••• ••615`.
