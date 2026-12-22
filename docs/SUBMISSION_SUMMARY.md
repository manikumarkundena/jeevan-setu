# JeevanSetu — Internship & Hackathon Submission Summary

**Tagline:** *Beyond reminders. Towards resolution.*  
**Category:** Agentic Healthcare Operations / Post-Discharge Care Coordination  
**Hackathon Track:** Build for New Age India 2026 — **Track 02: Support (WhatsApp Resolution + Escalation, 3+ automated steps)**  
**Revised Deadline:** December 23, 2026, 11:59 PM IST  
**Repository:** https://github.com/manikumarkundena/jeevan-setu  
**Release Branch:** `feature/living-particle-experience` (pushed & verified on GitHub; baseline `main` preserved at `06524a5`, tag `v1.0-pre-particle`)

---

## 1. Problem & Solution

After hospital discharge, patients frequently miss follow-up appointments or delay prescribed diagnostics because of everyday obstacles (shift conflicts, travel barriers, costs, or unclear instructions). Traditional reminder tools stop at sending notifications.

**JeevanSetu** coordinates the full loop:
1. Detects missed follow-ups and pending care tasks.
2. Reaches out over WhatsApp (multilingual EN/HI support, opt-out enforced).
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
| Kipps.AI 9 API Functions (Dashboard + Direct Tests) | **9 / 9 `REAL_VALUE_SET` on Render URL (`POST`)** | All 9 URLs point to `https://jeevansetu-api-doda.onrender.com/api/v1/integrations/kipps/functions/{name}`, `ngrok` header removed, `Content-Type: application/json` + identical non-placeholder `X-JeevanSetu-Tool-Key` verified across all 9. Strict-TLS tests reject missing/placeholder keys (`401`). Local positive schema tests return `200`, `is_simulated: false`. |
| Kipps.AI Outbound Campaigns / Proactive Templates | **Simulated (`local_simulator`)** | Secondary priority for Track 02 (`KIPPS_WEBHOOK_TRIGGER_URL` unconfigured). `KIPPS_API_KEY` verified `200` via `Authorization: Api-Key`. |
| Actual Kipps-Originated Live WhatsApp Turn | **Blocked Upstream (Open Ticket)** | Meta → Kipps delivery is live (`LIVE`, `APPROVED`, Coexistence). All `4 / 4` Inbox threads (`1` self-test + `3` personal) remain **`MANUAL`** with no per-thread AI switch rendered (`/inbox` `404`). Do **not** enable automation on personal chats. See [KIPPS_SUPPORT_REPORT.md](KIPPS_SUPPORT_REPORT.md). |

---

## 3. Verified Quality, Security & Test Evidence

- **Backend Automated Tests (`pytest -q`):** **23 / 23 passed** (`106.29s`, 1 Starlette deprecation warning) — includes cross-patient / mismatched-phone / mismatched-task isolation (`403`), post-escalation AI pause, and capability decoupling.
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

## 4. Synthetic Demo Credentials (`Sahyadri Care Institute`)

All accounts use **synthetic patient records** (`is_synthetic=true`). Hidden when `NEXT_PUBLIC_DEMO_MODE=false`.

- **Hospital Admin:** `admin@jeevansetu.health` / `Admin@123`
- **Care Coordinator:** `coordinator@jeevansetu.health` / `Coord@123`
- **Clinical Reviewer:** `clinician@jeevansetu.health` / `Clinic@123`

Walkthrough guide: [DEMO_SCRIPT.md](DEMO_SCRIPT.md)

---

## 5. Remaining External Blockers (Honest Status)

1. **Kipps.AI `MANUAL`-Mode & Dedicated Test Number:** All `4 / 4` threads in `/whatsapp-logs/` stay in `MANUAL` mode with no per-thread `AI ↔ MANUAL` switch rendered (`/inbox` returns `404`), and `+91 ••••• ••615` receives real personal chats. Send [KIPPS_SUPPORT_REPORT.md](KIPPS_SUPPORT_REPORT.md) to Kipps technical support to obtain a dedicated test number / AI routing guidance.
2. **Render Free-Tier Cold Start (`50.97s`):** Warm `https://jeevansetu-api-doda.onrender.com/api/v1/health/ready` ~60s before any live demo or Kipps test so requests hit warm latency (`~549 ms`).
3. **Outbound Campaigns (`local_simulator`, secondary):** Optional for Track 02; requires an approved Meta template and Campaign Webhook Trigger URL (`KIPPS_WEBHOOK_TRIGGER_URL`) in Render.
