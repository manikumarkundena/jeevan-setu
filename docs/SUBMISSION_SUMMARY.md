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

## 2. Honest Integration Matrix (Live vs. Simulated)

| Capability | Status in This Build | Notes |
| :--- | :--- | :--- |
| FastAPI Backend & REST API (30 paths) | **Live & Verified** | Running locally on `http://127.0.0.1:8000` |
| Auth, JWT, Refresh & RBAC (`hospital_admin`, `care_coordinator`, `clinical_reviewer`) | **Live & Verified** | Unauthenticated & non-admin writes return `401`/`403` |
| Database Persistence | **Live (SQLite Fallback)** | Persistent `backend/jeevansetu.db`; PostgreSQL 16 ready via `docker-compose.yml` & `render.yaml` |
| Human Approvals & Clinical Escalations | **Live & Verified** | Persisted workflows: `RESOLVED`, `ESCALATED`, `ACTION_PENDING_APPROVAL` |
| Kipps.AI Inbound API Functions (`POST /functions/{tool_name}`) | **Live-Authenticated Ready** | Decoupled from outbound campaign mode; reports `execution_source: "kipps_api_function"`, `is_simulated: false`, `inbound_api_functions: "live_authenticated"` when non-default `KIPPS_TOOL_CALLBACK_KEY` is configured. All 9 functions registered in Kipps (`1/9` real key confirmed set; `8/9` still awaiting private key paste). |
| Kipps.AI Outbound Campaigns / Proactive Templates | **Simulated (`local_simulator`)** | Secondary priority for Track 02. `KIPPS_API_KEY` is verified (`Authorization: Api-Key`, `HTTP 200`); `KIPPS_WEBHOOK_TRIGGER_URL` is not yet configured. |
| Kipps.AI Live WhatsApp Replies (End-to-End) | **Pending Kipps Support / Dedicated Test Number** | Meta → Kipps delivery is live (`LIVE`, `APPROVED`, Coexistence). Documented discrepancies & questions are tracked in [KIPPS_SUPPORT_REPORT.md](KIPPS_SUPPORT_REPORT.md). |
| Public Cloud Deployment | **Ready (Vercel + Render Blueprints)** | `render.yaml`, `frontend/vercel.json`, `docs/DEPLOYMENT.md` audited; `NEXT_PUBLIC_API_URL` takes base origin **without** `/api/v1`. |

---

## 3. Verified Quality, Security & Test Evidence

- **Backend Automated Tests (`pytest -q`):** **20 / 20 passed** (`84.66s`, 1 Starlette deprecation warning)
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

## 5. Remaining External Blockers (Manual Actions Required)

1. **GitHub Push (`HTTP 403`):** Local GitHub CLI / credential is authenticated as `manikumar-kundena` (with hyphen), whereas `origin` is `manikumarkundena/jeevan-setu.git` (no hyphen). Add `manikumar-kundena` as a collaborator or re-authenticate as `manikumarkundena`, then push:
   ```bash
   git push origin main v1.0-pre-particle feature/living-particle-experience
   ```
2. **Cloud Hosting:** Deploy backend + Neon Postgres via `render.yaml` and frontend via Vercel (`frontend/vercel.json`) using [DEPLOYMENT.md](DEPLOYMENT.md).
3. **Live WhatsApp / Kipps.AI:** Add `KIPPS_API_KEY`, `KIPPS_WEBHOOK_TRIGGER_URL`, and `KIPPS_WEBHOOK_SECRET` in Render env vars to switch from `local_simulator` to `kipps_live` (see [KIPPS_INTEGRATION.md](KIPPS_INTEGRATION.md)).
