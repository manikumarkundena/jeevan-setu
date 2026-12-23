# JeevanSetu

**Beyond reminders. Towards resolution.**

**Live Production Frontend (Vercel):** https://jeevansetu-11.vercel.app  
**Live Production Backend (Render + Neon PostgreSQL 16):** https://jeevansetu-api-doda.onrender.com (`/api/v1/health/ready`, `/docs`)  
**Verified Live WhatsApp E2E (Dec 23, 2026, 17:12 IST / 11:42 UTC):** **`4 / 4` real Kipps.AI → Render → Neon PostgreSQL 16 API functions succeeded** in a single live WhatsApp conversation (`get_patient_context` 17ms → `get_pending_tasks` 15ms → `get_available_appointments` 10ms → `request_appointment_booking` 22ms → `PENDING_APPROVAL` persisted in Postgres, zero duplicates) + native **`assign_to_human_agent`** handoff (`MANUAL` mode pause verified at 13:26 IST).  
**Hackathon:** Build for New Age India 2026 (Kipps.AI Season 2) — **Track 02: Support** (*Revised Deadline: December 23, 2026, 11:59 PM IST*)

JeevanSetu is an autonomous post-discharge patient care-gap resolution platform built for hospitals. It pairs proactive, multilingual WhatsApp coordination (via **Kipps.AI**) with a persistent, policy-governed agentic workflow engine and human-in-the-loop clinical oversight.

> **Important Prototype Notice:** This hackathon build uses **synthetic patient records** (`is_synthetic=true`) and is **not clinically certified or production-ready for real patient deployment** without regulatory (HIPAA / DISHA / DPDP), security, clinical validation, and operational governance reviews. See [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

---

## Core Capabilities

- **Autonomous Care-Gap Resolution Engine:** Persistent state machine (`DETECTED → PATIENT_CONTACTED → BARRIER_IDENTIFIED → ACTION_PLANNED → ACTION_PENDING_APPROVAL → ACTION_EXECUTED → VERIFICATION_PENDING → RESOLVED`, plus `ESCALATED`, `FAILED`, `CANCELLED`). Every transition is stored in PostgreSQL and mirrored to an immutable audit log.
- **Typed, Authorized Agent Tools:** 10 Pydantic-validated, tenant-scoped tools (`get_patient_context`, `get_care_plan`, `get_pending_tasks`, `get_available_appointments`, `request_appointment_booking`, `request_diagnostic_coordination`, `create_support_request`, `schedule_follow_up`, `create_escalation`, `update_workflow_status`) with idempotency keys and policy enforcement so AI arguments can never bypass hospital approval rules or invent financial aid programs.
- **Deterministic Clinical Safety Guardrail:** Red-flag symptoms (English & Hindi/Hinglish) trigger immediate emergency care guidance (108 / 112 + 24/7 Hospital Emergency Desk) and a `CRITICAL` clinician escalation without waiting for an AI decision. JeevanSetu never diagnoses, prescribes, or interprets medical results.
- **Kipps.AI WhatsApp Integration (Honest Live + Local Simulator):**
  - **Live Mode (`kipps_live`):** Dispatches outbound triggers to a configured Kipps.AI API/Webhook Trigger Node (`Authorization: Bearer <KIPPS_API_KEY>`), receives HMAC-SHA256 verified inbound webhooks (`POST /api/v1/integrations/kipps/webhook`) supporting `message.received`, `message.sent`, `message.delivered`, `message.read`, and `message.failed`, enforces patient opt-out (`STOP`/`OPT OUT`/`UNSUBSCRIBE`/`बंद`/`रोकें`), and exposes secured Outbound API Function callbacks (`POST /api/v1/integrations/kipps/functions/{tool_name}`).
  - **Local Simulator Mode (`local_simulator`):** Clearly labelled in API responses and UI banners when Kipps.AI credentials are absent; exercises the exact same HMAC-SHA256 signature verification, idempotency deduplication, and workflow engine locally.
- **Security & Demo Isolation:** Production startup guard rejects default placeholder secrets when `APP_ENV=production`; demo quick-fill personas on `/login` are gated by `NEXT_PUBLIC_DEMO_MODE` (`false` hides demo access).
- **Cloud Deployment Blueprints:** Ready for Vercel (`frontend/vercel.json`), Render (`render.yaml`), and Neon PostgreSQL 16. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **Three Complete End-to-End Scenarios:**
  1. **Scenario A — Missed Appointment:** Availability conflict detection → OPD slot lookup → patient slot confirmation → coordinator approval → booking + WhatsApp confirmation → resolved.
  2. **Scenario B — Financial Barrier:** Affordability hurdle detection → hospital-approved assistance options only → support request + diagnostic coordination + 24h follow-up → coordinator approval → resolved.
  3. **Scenario C — Concerning Symptoms:** Deterministic red-flag trigger → immediate urgent-care guidance → `CRITICAL` escalation → clinician acknowledgement + audit trail.

---

## Quick Start (Docker Compose — PostgreSQL + FastAPI + Next.js)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API & Swagger Docs: `http://localhost:8000/docs`
- Health / Readiness: `http://localhost:8000/api/v1/health/ready`

---

## Local Development (Without Docker)

### 1. Backend (FastAPI + SQLAlchemy + Alembic)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

> By default, when `DATABASE_URL` is not overridden to PostgreSQL, the backend uses a persistent local SQLite database file (`backend/jeevansetu.db`) so local testing works immediately without Docker. In Docker Compose and production, `DATABASE_URL` points to PostgreSQL 16 (`postgresql+psycopg://...`).

### 2. Frontend (Next.js App Router + TypeScript + Tailwind CSS)

```bash
cd frontend
npm install
npm run dev
```

---

## Seeded Synthetic Demo Accounts

All seeded accounts belong to **Sahyadri Care Institute (Bengaluru)** (`SAHYADRI-BLR`):

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Hospital Administrator | Dr. Ananya Rao | `admin@jeevansetu.health` | `Admin@123` |
| Care Coordinator | Priya Deshpande | `coordinator@jeevansetu.health` | `Coord@123` |
| Clinical Reviewer | Dr. Vikram Menon | `clinician@jeevansetu.health` | `Clinic@123` |

---

## Automated Testing & Verification

### Backend Tests (`pytest`)
```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend Typecheck, Tests & Production Build
```bash
cd frontend
npm run typecheck
npm test
npm run build
```

---

## Screenshots (Synthetic Demo Data)

| Desktop Hero (`1440×900`) | Login Workspace |
| :---: | :---: |
| ![JeevanSetu Desktop Hero](docs/screenshots/hero-desktop.png) | ![JeevanSetu Login](docs/screenshots/login-desktop.png) |

| Tablet (`768×1024`) | Mobile (`390px`) |
| :---: | :---: |
| ![JeevanSetu Tablet Hero](docs/screenshots/hero-tablet.png) | ![JeevanSetu Mobile Hero](docs/screenshots/hero-mobile.png) |

Full landing page capture: [docs/screenshots/landing-full.png](docs/screenshots/landing-full.png).

---

## Documentation

- [Internship & Hackathon Submission Summary](docs/SUBMISSION_SUMMARY.md)
- [Kipps.AI Technical Support Report (Track 02 Discrepancies)](docs/KIPPS_SUPPORT_REPORT.md)
- [Architecture & Database Design](docs/ARCHITECTURE.md)
- [Kipps.AI WhatsApp Setup & Integration Guide](docs/KIPPS_INTEGRATION.md)
- [Cloud Deployment Guide (Vercel + Render + Neon)](docs/DEPLOYMENT.md)
- [5-Minute Hackathon Demo Script](docs/DEMO_SCRIPT.md)
- [Known Limitations & Clinical Governance](docs/LIMITATIONS.md)
