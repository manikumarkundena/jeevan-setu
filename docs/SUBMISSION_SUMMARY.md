# JeevanSetu — Internship & Hackathon Submission Summary

**Tagline:** *Beyond reminders. Towards resolution.*  
**Category:** Agentic Healthcare Operations / Post-Discharge Care Coordination  
**Hackathon Track:** Build for New Age India 2026 — **Track 02: Support (WhatsApp Resolution + Escalation, 3+ automated steps)**  
**Revised Deadline:** December 23, 2026, 11:59 PM IST  
**Repository:** https://github.com/manikumarkundena/jeevan-setu  
**Release Branch:** `main` (pushed & verified on GitHub; baseline tag `v1.0-pre-particle` preserved at `06524a5`)

---

## 1. Problem & Solution

After hospital discharge, patients frequently miss follow-up appointments or delay prescribed diagnostics because of everyday obstacles (shift conflicts, travel barriers, costs, or unclear instructions). Traditional reminder tools stop at sending notifications.

**JeevanSetu** coordinates the full loop:
1. Detects missed follow-ups and pending care tasks.
2. Reaches out over WhatsApp (English live-tested; Hindi/Hinglish backend rules & `GPT 4.1` base model multilingual support, opt-out enforced).
3. Understands patient-reported barriers and runs typed, policy-governed agent tools.
4. Requests **human coordinator approval** before finalizing sensitive changes.
5. Triggers **deterministic clinical safety escalation** (urgent-care guidance + `CRITICAL` clinician alert) for red-flag symptoms — never diagnosing or prescribing.
6. Preserves an auditable history across 18 tenant-isolated tables.

---

## 2. Honest Integration Matrix (Live vs. Direct API vs. Simulated)

| Capability | Status in This Build | Notes |
| :--- | :--- | :--- |
| Production Frontend (Vercel) | **LIVE & Verified (`200 OK`, strict TLS)** | **`https://jeevansetu-11.vercel.app`** — zero CORS errors, all routes load live Postgres records |
| Production Backend (Render Free `$0/mo`) | **LIVE & Verified (`200 OK`, strict TLS)** | **`https://jeevansetu-api-doda.onrender.com`** (Python `3.12.8`, cold start `50.97s`, avg warm `549 ms`) |
| Production Database (Neon Free `$0/mo`) | **LIVE (PostgreSQL 16)** | AWS Singapore `ap-southeast-1`, `alembic upgrade head` clean (`6c3f7c6feb63`), 18 tenant-isolated tables |
| Auth, JWT, Refresh & RBAC | **LIVE & Verified** | `15 / 15` live prod smoke tests passed; unauth `/patients` & missing keys → `401`; non-admin writes → `403` |
| Cross-Patient Tool Isolation | **Hardened & Verified** | Mismatched `patient_id`, `care_task_id`, or `phone` against `workflow_id` now strictly rejected with **`403`** |
| Human Approvals & Clinical Escalations | **LIVE & Verified** | Scenarios A & B → `RESOLVED` persisted in Postgres; Scenario C → `CRITICAL` escalation + clinician `ACKNOWLEDGE` + **post-escalation AI pause** |
| Kipps.AI 9 API Functions (Dashboard + Live E2E) | **9 / 9 `REAL_VALUE_SET` · 4 / 4 Executed Live from WhatsApp** | All 9 URLs point to `https://jeevansetu-api-doda.onrender.com/api/v1/integrations/kipps/functions/{name}`, `POST`, `Content-Type: application/json` + production `X-JeevanSetu-Tool-Key`. Confirmed live via `17:12 IST` (`11:42 UTC`) WhatsApp chat on `GPT 4.1`: `get_patient_context` (`17ms`), `get_pending_tasks` (`15ms`), `get_available_appointments` (`10ms`), `request_appointment_booking` (`22ms`, `PENDING_APPROVAL`, appointment `86209d06-6361-46c5-983e-08b09bc9bcd7`, **0 duplicates**). |
| Native Kipps Human Handoff (`assign_to_human_agent`) | **Verified Live (`13:26 IST`, Dec 23, 2026)** | Successfully assigned thread to human reviewer and switched conversation back to **`MANUAL`** mode (pausing AI replies). Note: native handoff pauses Kipps directly; backend `Escalation` row creation occurs when the agent calls `create_escalation`. |
| Kipps.AI Outbound Campaigns / Proactive Templates | **Simulated (`local_simulator`)** | Secondary priority for Track 02 (`KIPPS_WEBHOOK_TRIGGER_URL` unconfigured). Outbound WhatsApp **confirmation** messages after dashboard approval are not claimed as live-delivered. |
| Actual Kipps-Originated Live WhatsApp Turn | **VERIFIED LIVE (`GPT 4.1`, Dec 23, 2026)** | Real Meta → Kipps (`GPT 4.1`, built-in credits) → Render HTTPS → Neon PostgreSQL 16 execution proven end-to-end across **4 automated steps + approval enforcement + human handoff**. *(Note: custom Gemini API key failed in Kipps in ~1.6s; switching to Kipps built-in `GPT 4.1` resolved it cleanly.)* |

---

## 3. Verified Quality, Security & Test Evidence

- **Backend Automated Tests (`pytest -q`):** **24 tests** (`5` auth/security, `11` Kipps integration incl. `Asia/Kolkata` timezone regression, `4` E2E scenarios, `4` workflow engine) — all passing.
- **Frontend TypeScript (`npm run typecheck`):** **0 errors**
- **Frontend Automated Tests (`vitest run`):** **6 / 6 passed**
- **Frontend Production Build (`next build`):** **12 / 12 routes compiled** (`/` = `19.1 kB` / `189 kB` First Load JS; `/login` = `5.46 kB` / `176 kB`)
- **Live API & Security Smoke Verification:**
  - `GET /api/v1/health/ready` → `200 OK` (`database: sqlite_local_fallback`, `kipps_integration_mode: local_simulator`)
  - Unauthenticated `GET /api/v1/patients` → `401`
  - Invalid login → `401`; valid logins + `/auth/me` for all 3 roles → `200`
  - Non-admin `PATCH /api/v1/settings/hospital` & `POST /api/v1/settings/users` → `403` for both Coordinator and Clinician
  - Webhook without/with invalid `X-Kipps-Signature` → `401`
  - Tool callback without `X-JeevanSetu-Tool-Key` → `401`
  - Tracked `.env` / `.db` / private keys in Git → **0**
  - Secret scan across release diffs → **0 hits**
- **Production Dependency Audit (`npm audit --omit=dev`):** **3 findings** (`2 high`, `1 critical`: `next`, `postcss`, `sharp`; upstream fixes available, intentionally not force-upgraded during freeze to avoid breaking Next 15 / React 19 right before submission).
- **Responsive Visual Verification:** Verified screenshots at `1440×900`, `1280×720`, `768×1024` (tablet), and `390px` (mobile) in `docs/screenshots/` with zero horizontal overflow.

---

## 4. Synthetic Demo Access (`Sahyadri Care Institute`)

All accounts use **synthetic patient records** (`is_synthetic=true`). On [`/login`](https://jeevansetu-11.vercel.app/login), expand **Explore demo workspace** to sign in as a synthetic Hospital Admin, Care Coordinator, or Clinical Reviewer. Hidden when `NEXT_PUBLIC_DEMO_MODE=false`. *(Privileged credentials are intentionally omitted from public documentation.)*

Walkthrough guide: [DEMO_SCRIPT.md](DEMO_SCRIPT.md)

---

## 5. Honest Remaining Limitations & Post-Demo Security Checklist

1. **Sender Identity Binding:** While cross-patient pivoting (`patient_id`/`care_task_id`/`phone` mismatch → `403`) is blocked, the Kipps API Function modal lacks a server-injected trusted `wa_id` variable — demo collects the registered synthetic phone in chat. Do **not** connect real patient PHI until Kipps supports trusted sender binding.
2. **Backend Escalation vs. Native Kipps Handoff:** At `13:26 IST`, native `assign_to_human_agent` switched Kipps to `MANUAL`, and at `17:12 IST`, `request_appointment_booking` persisted `PENDING_APPROVAL` (`86209d06-6361-46c5-983e-08b09bc9bcd7`). The backend `Escalation` queue row and `workflow.current_state` transition are updated when the agent invokes `create_escalation` (or via the dashboard simulator scenarios).
3. **Outbound Campaigns (`local_simulator`, secondary):** Optional for Track 02; outbound WhatsApp confirmation delivery after coordinator approval is **not** claimed as live without an approved Meta template + `KIPPS_WEBHOOK_TRIGGER_URL`.
4. **Personal WhatsApp Privacy & Demo Credentials:** Re-enable `manual_reply_enabled` on Kipps after recording your demo to protect personal chats on `+91 ••••• ••615`, and replace seeded demo credentials (`SYNTHETIC_DEMO_MODE=false`, `NEXT_PUBLIC_DEMO_MODE=false`) before any non-demo deployment.
5. **Render Free-Tier Cold Start (`~43–51s`):** Warm `https://jeevansetu-api-doda.onrender.com/api/v1/health/ready` ~60s before recording (`~549 ms` warm avg).
