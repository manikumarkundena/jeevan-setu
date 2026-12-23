<div align="center">
  <img src="docs/assets/hero-banner.svg" alt="JeevanSetu — beyond reminders, towards resolution. Kipps.AI Hackathon 2026, Track 02." width="100%" />

  <h3>Post-discharge care coordination, right inside WhatsApp.</h3>
  <p>AI-assisted follow-up. Persistent hospital workflows. Human oversight.</p>

  <a href="https://jeevansetu-11.vercel.app"><img src="https://img.shields.io/badge/Explore_Live_Product-087F5B?style=for-the-badge&amp;logo=vercel&amp;logoColor=white" alt="Explore live product" /></a>
  <a href="https://youtu.be/Bg6opz8z_gs"><img src="https://img.shields.io/badge/Watch_Demo_%E2%80%A2_4%3A31-CB3837?style=for-the-badge&amp;logo=youtube&amp;logoColor=white" alt="Watch 4-minute 31-second demo" /></a>
  <a href="https://jeevansetu-api-doda.onrender.com/api/v1/health/ready"><img src="https://img.shields.io/badge/API_Readiness-0E7490?style=for-the-badge&amp;logo=fastapi&amp;logoColor=white" alt="API readiness" /></a>

  <p><strong>Build for New Age India · Kipps.AI Season 2 · Track 02 — Support</strong></p>

  <img src="https://img.shields.io/badge/Kipps.AI-GPT--4.1-0C5142?style=flat-square" alt="Kipps GPT-4.1" /> <img src="https://img.shields.io/badge/Next.js-15-111827?style=flat-square&amp;logo=nextdotjs" alt="Next.js 15" /> <img src="https://img.shields.io/badge/FastAPI-Python-00897B?style=flat-square&amp;logo=fastapi&amp;logoColor=white" alt="FastAPI" /> <img src="https://img.shields.io/badge/Neon-PostgreSQL_16-336791?style=flat-square&amp;logo=postgresql&amp;logoColor=white" alt="Neon PostgreSQL" />

  <p><a href="#live-whatsapp-proof">Live proof</a> · <a href="#product-experience">Product</a> · <a href="#how-kippsai-powers-jeevansetu">Kipps integration</a> · <a href="#multilingual-roadmap">Languages</a> · <a href="#architecture">Architecture</a> · <a href="#run-locally">Quick start</a></p>
</div>

<table>
  <tr>
    <td align="center" width="25%"><h2>4 / 4</h2>Live API steps</td>
    <td align="center" width="25%"><h2>12</h2>Registered agent functions</td>
    <td align="center" width="25%"><h2>24 + 6</h2>Backend / frontend tests</td>
    <td align="center" width="25%"><h2>1</h2>Live human handoff</td>
  </tr>
</table>

> [!IMPORTANT]
> JeevanSetu is a **synthetic-data hackathon prototype**, not a medical device or a clinically validated service. The live proof below means a real WhatsApp conversation with synthetic records, not real-patient clinical care.

## The problem and the approach

<table>
  <tr>
    <td width="24%" align="center" valign="middle">
      <img src="docs/assets/mascot-companion.png" alt="JeevanSetu doctor teddy care companion" width="150" />
    </td>
    <td valign="middle">
      <h3>Discharge is not the end of care.</h3>
      Patients may miss follow-ups because of work schedules, costs, travel or unclear instructions. A reminder cannot resolve those barriers by itself.
      <br/><br/>
      <strong>JeevanSetu</strong> connects a WhatsApp care companion to a hospital operations console. It retrieves pending care tasks, assists with appointment requests and routes concerns to people when automation should stop.
    </td>
  </tr>
</table>

| Detect | Decide | Act | Escalate |
| :--- | :--- | :--- | :--- |
| Retrieve pending care tasks | Identify the patient's coordination needs | Check slots and request a booking | Pause automation and hand off to hospital staff |

**Patients stay on WhatsApp. Hospital teams get persistent records, approval controls and an audit trail.**

<img src="docs/assets/section-divider.svg" alt="" width="100%" />


## Watch the demo

<div align="center">
  <a href="https://youtu.be/Bg6opz8z_gs"><img src="docs/assets/demo-thumbnail.png" width="780" alt="Play JeevanSetu hackathon walkthrough" /></a>
  <p><strong><a href="https://youtu.be/Bg6opz8z_gs">Watch the full walkthrough on YouTube</a></strong> · 4 min 31 sec</p>
</div>
<details>
<summary><strong>Video chapters — jump directly to the evidence</strong></summary>

| Timestamp | Chapter | What Is Shown |
| :---: | :--- | :--- |
| [0:00 – 0:29](https://youtu.be/Bg6opz8z_gs?t=0) | **Problem & Introduction** | Post-discharge care gaps, why reminders fall short, JeevanSetu overview |
| [0:29 – 0:54](https://youtu.be/Bg6opz8z_gs?t=29) | **Landing Page & Architecture** | Live Vercel deployment, system architecture, independent capability status |
| [0:54 – 1:17](https://youtu.be/Bg6opz8z_gs?t=54) | **Kipps.AI Agent Configuration** | `JeevanSetu Care Companion` (`GPT 4.1`, 12 functions, inactivity handover OFF) |
| [1:17 – 1:59](https://youtu.be/Bg6opz8z_gs?t=77) | **Verified Live 4-Step WhatsApp Flow** | Redacted `17:12 IST` live thread: `get_patient_context` → `get_pending_tasks` → `get_available_appointments` → `request_appointment_booking` |
| [1:59 – 2:34](https://youtu.be/Bg6opz8z_gs?t=119) | **Render Production Logs** | `401` auth check, `404` pre-phone check, 4× `200 OK` from Kipps cloud, sanitized JSON keys |
| [2:34 – 3:18](https://youtu.be/Bg6opz8z_gs?t=154) | **Dashboard, Persistence & Approval** | Neon PG 16 KPIs, `SYN-LIVE-WA-TEST-01` `PENDING_APPROVAL` booking, capability banner, Scenario A approval → `RESOLVED` |
| [3:18 – 3:59](https://youtu.be/Bg6opz8z_gs?t=198) | **Escalation, Safety & Audit Trail** | Scenario C `108`/`112` guidance, clinician `ACKNOWLEDGED`, live `13:26 IST` native `assign_to_human_agent` callout, audit logs |
| [3:59 – 4:31](https://youtu.be/Bg6opz8z_gs?t=239) | **Stack, Security & Limitations** | Tech stack, `24` backend + `6` frontend tests, honest disclosures, live links |

</details>


## Live WhatsApp proof

On **23 December 2026, 17:12 IST**, a consenting test handset completed four consecutive API calls through Kipps.AI's WhatsApp agent into the hosted FastAPI backend and Neon PostgreSQL database.

| Step | Agent action | Recorded outcome |
| :---: | :--- | :--- |
| **01** | `get_patient_context` | Synthetic patient context retrieved · HTTP 200 |
| **02** | `get_pending_tasks` | Missed cardiology follow-up identified · HTTP 200 |
| **03** | `get_available_appointments` | Afternoon slots retrieved · HTTP 200 |
| **04** | `request_appointment_booking` | One `PENDING_APPROVAL` record, no duplicates · HTTP 200 |

<table>
  <tr><th width="50%">WhatsApp agent execution</th><th width="50%">Backend request logs</th></tr>
  <tr>
    <td valign="top"><img src="docs/assets/kipps-whatsapp-4steps-redacted.png" alt="Four successful redacted WhatsApp tool calls" width="100%" /></td>
    <td valign="top"><img src="docs/assets/render-http-access-logs.png" alt="Four successful HTTP 200 requests in backend logs" width="100%" /></td>
  </tr>
  <tr><td align="center">Four live tool invocations</td><td align="center">Independent server-side evidence</td></tr>
  <tr><th colspan="2">Persisted appointment request</th></tr>
  <tr><td colspan="2" align="center"><img src="docs/assets/patient-pending-approval-redacted.png" width="85%" alt="Synthetic appointment pending coordinator approval in the hospital dashboard" /></td></tr>
</table>

**A separate live test at 13:26 IST verified Kipps native human handoff**, switching the conversation to manual mode.

[Full sanitized execution log](docs/LIVE_EVIDENCE_2026-12-23.md) · [Recorded demo chapters](#watch-the-demo)

> [!NOTE]
> The live WhatsApp booking request persisted successfully. Final coordinator approval, urgent escalation and outbound confirmations were demonstrated through synthetic scenarios; proactive WhatsApp campaigns remain simulated. The historical live booking has an approval UI gap, documented in [limitations](#safety-security-and-limitations).

<img src="docs/assets/section-divider.svg" alt="" width="100%" />


## Product experience

<div align="center">
  <a href="https://jeevansetu-11.vercel.app"><img src="docs/assets/landing-hero.png" alt="JeevanSetu landing page with doctor teddy companion" width="100%" /></a>
  <sub>Patient-friendly product experience · <a href="https://jeevansetu-11.vercel.app">Explore the live application</a></sub>
</div>

### Hospital operations console

<div align="center">
  <img src="docs/assets/dashboard-kpis.png" alt="Hospital operations dashboard with care-gap KPIs and escalations" width="100%" />
</div>

<table>
  <tr><th width="50%">Agent observability</th><th width="50%">Human approval workflow</th></tr>
  <tr>
    <td><img src="docs/assets/agent-tool-invocations.png" alt="Agent tool invocation history" width="100%" /></td>
    <td><img src="docs/assets/escalation-approved-resolved.png" alt="Synthetic coordinator-approved workflow" width="100%" /></td>
  </tr>
  <tr><td>Typed actions, execution status and audit history</td><td>Coordinator review of appointment requests (simulation)</td></tr>
</table>
<details>
<summary><strong>Additional evidence — configuration, structured logs and safety scenario</strong></summary>

| Agent configuration | Structured backend logs |
| :---: | :---: |
| ![Kipps GPT-4.1 configuration](docs/assets/kipps-agent-gpt41.png) | ![Sanitized Render logs](docs/assets/render-structured-logs.png) |

| Safety scenario (simulated) | Clinician acknowledgement (simulated) |
| :---: | :---: |
| ![Synthetic red-flag scenario](docs/assets/scenario-c-red-flag-108.png) | ![Acknowledged escalation](docs/assets/escalation-acknowledged.png) |

</details>



## How Kipps.AI powers JeevanSetu

Kipps.AI is the WhatsApp conversation and tool orchestration layer — not just a message gateway. The agent runs **GPT-4.1** with 9 authenticated HTTPS API callbacks and 3 native actions. FastAPI owns the business rules, persistence and approval policy; the Next.js console exposes actions to hospital staff.

| Layer | Responsibility |
| :--- | :--- |
| **Kipps WhatsApp agent** | Conversations, tool selection, native contact tagging and human handoff |
| **FastAPI** | Typed inputs, authentication, workflow transitions and approval gates |
| **Neon PostgreSQL** | Patient/task records, appointments, tool invocations and audit history |
| **Next.js console** | Care-gap monitoring, coordinator review and clinician acknowledgement |

<details>
<summary><strong>All 12 configured functions and individual verification status</strong></summary>

| # | Function Name | Type | Purpose | Verification Status |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `get_patient_context` | External API (`POST`) | Fetch synthetic patient profile, discharge summary, `preferred_language`, and physician red flags | **Verified Live** |
| 2 | `get_pending_tasks` | External API (`POST`) | Retrieve open/missed follow-up and diagnostic care tasks | **Verified Live** |
| 3 | `get_available_appointments` | External API (`POST`) | Query upcoming OPD slots (non-PHI; also works without `phone`) | **Verified Live** |
| 4 | `request_appointment_booking` | External API (`POST`) | Create a `PENDING_APPROVAL` appointment request (never skips policy approval) | **Verified Live** |
| 5 | `get_care_plan` | External API (`POST`) | Fetch active post-discharge care plan milestones | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 6 | `request_diagnostic_coordination` | External API (`POST`) | Flag diagnostic order for coordinator scheduling/financial review | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 7 | `create_support_request` | External API (`POST`) | Log financial/transport/instruction barrier against approved programs only | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 8 | `schedule_follow_up` | External API (`POST`) | Record a 24h / custom follow-up timestamp on the active workflow | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 9 | `create_escalation` | External API (`POST`) | Create a `PENDING` coordinator/clinician escalation row in `/escalations` | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 10 | `tag_clinical_escalation` | Native Kipps (`Tag Contact`) | Apply contact tag `clinical_escalation_pending` | Configured in Dashboard *(not live-triggered yet)* |
| 11 | `tag_financial_barrier` | Native Kipps (`Tag Contact`) | Apply contact tag `financial_assistance_requested` | Configured in Dashboard *(not live-triggered yet)* |
| 12 | `assign_to_human_agent` | Native Kipps (Handoff) | Assign conversation to human reviewer and switch thread to `MANUAL` mode | **Verified Live** |

</details>


[Dashboard setup guide](docs/KIPPS_DASHBOARD_CONFIG.md) · [Integration specification](docs/KIPPS_INTEGRATION.md) · [Sanitized configuration export](docs/kipps_workflow_export_sanitized.json) (architectural export, not a native Kipps workflow export).

## Multilingual roadmap

<div align="center">
  <h3>English · हिंदी · తెలుగు · ಕನ್ನಡ</h3>
  <p>Hinglish · தமிழ் · বাংলা · मराठी</p>
</div>

The submitted backend has English and partial Hindi/Hinglish support. The original submission snapshot is preserved at [c9eff06](https://github.com/manikumarkundena/jeevan-setu/tree/c9eff06d75c269ddd2887c0eb4f1de053ff3ade2). A separate [multilingual development branch](https://github.com/manikumarkundena/jeevan-setu/tree/feature/multilingual-whatsapp) adds language/script metadata, opt-out handling across eight language variants, localized routine outreach and expanded routine barrier classification.

| Capability | Submission backend (`main`) | Multilingual development branch |
| :--- | :--- | :--- |
| Patient language preference | English / Hindi field | Normalized language codes and detected script metadata |
| Opt-out | English + partial Hindi | Eight language variants |
| Routine outreach | Baseline templates | English, Hindi, Telugu, Kannada (fallbacks for others) |
| Routine barrier classification | English / Hinglish | Adds core Hindi and Telugu patterns; human review fallback |
| Live WhatsApp testing | English verified | Regional live tests pending |
| Backend deployment | Deployed submission baseline | Not merged or deployed |

The updated Kipps agent prompt is reported saved with eight language variants. The development branch reports 30 backend and 6 frontend tests passing; this does not establish regional clinical safety or live language verification. Deterministic clinical keyword screening is limited to English and Romanized Hinglish and is **not clinically validated**.

[Multilingual branch documentation and prompt evidence](https://github.com/manikumarkundena/jeevan-setu/blob/feature/multilingual-whatsapp/README.md) · [Feature commit](https://github.com/manikumarkundena/jeevan-setu/commit/d18a14a58bcb37a2ad3bf04fab5542331ede0365)

<img src="docs/assets/section-divider.svg" alt="" width="100%" />


## Architecture

```mermaid
flowchart LR
    P["Patient<br/>(Ordinary WhatsApp)"] <-->|"Live Meta Cloud<br/>(Consenting Test Sender)"| K["Kipps.AI Agent<br/>GPT 4.1 • Built-in Credits<br/>9 API + 3 Native Tools"]
    K -->|"POST + X-JeevanSetu-Tool-Key<br/>(LIVE AUTHENTICATED)"| API["FastAPI Backend<br/>Render • Python 3.12.8<br/>8-State Engine & Safety Filter"]
    API <-->|"SQLAlchemy 2.0 + Alembic"| DB[("Neon PostgreSQL 16<br/>18 Tenant-Scoped Tables<br/>Audit + Idempotency")]
    UI["Next.js 15 Console<br/>Vercel<br/>Dashboard • Agent • Escalations"] <-->|"JWT + RBAC (HTTPS)"| API
    API -.->|"SIMULATED ONLY<br/>(local_simulator)"| SIM["Proactive Outbound<br/>Campaign Trigger<br/>(Not Live-Configured)"]

    classDef live fill:#E8F4ED,stroke:#087F5B,stroke-width:2px,color:#103F33
    classDef data fill:#EAF1F7,stroke:#1D4E75,stroke-width:2px,color:#172820
    classDef sim fill:#FDF3E0,stroke:#C48016,stroke-width:2px,stroke-dasharray:5 4,color:#7A4D09
    class P,K,API,UI live
    class DB data
    class SIM sim
```

<details>
<summary><strong>Sequence diagram — real WhatsApp callback chain and simulated approval</strong></summary>

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient (Synthetic Test)
    participant Kipps as Kipps.AI (GPT 4.1)
    participant API as FastAPI (Render)
    participant DB as Neon PostgreSQL 16
    actor Staff as Hospital Coordinator

    Patient->>Kipps: Shares registered phone + asks for afternoon Cardiology slot
    Kipps->>API: POST /functions/get_patient_context (X-JeevanSetu-Tool-Key)
    API->>DB: Verify workflow/phone binding & fetch profile (17ms)
    DB-->>API: SYN-LIVE-WA-TEST-01 context
    API-->>Kipps: 200 OK (is_simulated: false)

    Kipps->>API: POST /functions/get_pending_tasks
    API->>DB: Fetch open CareTasks (15ms)
    DB-->>API: Missed Day-7 Cardiology Follow-Up
    API-->>Kipps: 200 OK

    Kipps->>API: POST /functions/get_available_appointments
    API->>DB: Compute OPD slots in Asia/Kolkata (10ms)
    DB-->>API: Dr. Meera Krishnan afternoon slot
    API-->>Kipps: 200 OK

    Kipps->>API: POST /functions/request_appointment_booking
    API->>DB: Insert 1 PENDING_APPROVAL row + AuditLog (22ms)
    DB-->>API: One pending appointment (0 duplicates)
    API-->>Kipps: 200 OK (requires_human_approval: true)
    Kipps-->>Patient: Confirms slot requested — pending coordinator approval

    Note over Staff,DB: Full Approve -> CONFIRMED -> RESOLVED flow verified in Scenario A (/escalations)
    Staff->>API: POST /escalations/{id}/decision (APPROVE)
    API->>DB: Appointment=CONFIRMED, Task=RESOLVED, AuditLog
    API-->>Staff: 200 OK (outbound confirmation simulated)
```

</details>

<details>
<summary><strong>Workflow decision and audit diagrams (backend design; safety and approval scenarios simulated)</strong></summary>

```mermaid
flowchart TD
    IN["Incoming Patient Message"] --> OPT{"Opt-out keyword?<br/>(STOP / UNSUBSCRIBE / बंद / रोकें)"}
    OPT -->|"Yes"| REVOKE["Revoke WhatsApp consent<br/>Stop routine outreach + AuditLog"]
    OPT -->|"No"| RED{"Deterministic red-flag filter<br/>(chest pain, breathlessness, bleeding...)"}
    RED -->|"Keyword match"| EMERG["Emergency guidance (simulated scenario)<br/>Refuse diagnosis & prescription"]
    EMERG --> CRIT["create_escalation (CRITICAL)<br/>Workflow = ESCALATED<br/>Routine AI hard-paused"]
    CRIT --> HAND["Clinician reviews & clicks Acknowledge<br/>(Remains ACKNOWLEDGED)"]
    RED -->|"No keyword match"| BAR{"Classify patient barrier"}
    BAR -->|"Missed / Timing"| APPT["get_available_appointments<br/>→ request_appointment_booking<br/>(PENDING_APPROVAL)"]
    BAR -->|"Financial / Cost"| SUP["Check hospital-approved aid only<br/>→ create_support_request<br/>+ 24h follow-up"]
    BAR -->|"Human Requested"| HUM["Native assign_to_human_agent<br/>Thread switched to MANUAL"]
    APPT --> GATE{"Coordinator approves<br/>(simulated scenario)?"}
    GATE -->|"Approve"| RES["CONFIRMED → ACTION_EXECUTED<br/>→ VERIFICATION_PENDING → RESOLVED"]
    GATE -->|"Reject"| REJ["Remains unbooked + staff follow-up"]

    classDef safe fill:#E8F4ED,stroke:#087F5B,stroke-width:1.5px,color:#103F33
    classDef danger fill:#FDF0ED,stroke:#C64434,stroke-width:2px,color:#7A2318
    classDef warn fill:#FDF3E0,stroke:#C48016,stroke-width:1.5px,color:#7A4D09
    class REVOKE,APPT,RES,SUP safe
    class RED,EMERG,CRIT,HAND danger
    class GATE,HUM,REJ warn
```

### Backend Data Persistence & Audit Flow

```mermaid
flowchart LR
    T["AgentToolRunner<br/>(Pydantic v2 Validation)"] --> IDEM["IdempotencyRecord<br/>(Prevents Duplicate Bookings)"]
    T --> ENT["Domain Tables<br/>Appointment • CareTask<br/>SupportRequest • Escalation"]
    T --> WF["AgentWorkflow<br/>+ WorkflowExecution Timeline"]
    T --> INV["ToolInvocation<br/>(Latency, Status, Sanitized I/O)"]
    T --> AUD["AuditLog<br/>(Actor, Action, Entity, Timestamp)"]
    IDEM & ENT & WF & INV & AUD --> PG[("Neon PostgreSQL 16<br/>Tenant-Scoped by hospital_id")]
```

</details>


## Technology stack

| Layer | Technologies | Hosting |
| :--- | :--- | :--- |
| **Frontend** | Next.js `15.5.12` (App Router), React `19.1`, TypeScript `5.8`, Tailwind CSS `4.1`, Framer Motion, Recharts, Lucide Icons | **Vercel** |
| **Backend** | FastAPI `0.115.12`, Uvicorn, SQLAlchemy `2.0.40`, Pydantic `2.11.4`, Alembic `1.15.2`, `httpx`, `bcrypt`, `PyJWT` (Python `3.12.8`) | **Render** |
| **Database** | PostgreSQL 16 (18 tenant-scoped tables; SQLite file fallback for local dev) | **Neon** (`ap-southeast-1`) |
| **Agent / WhatsApp** | **Kipps.AI** WhatsApp Business Agent — OpenAI **`GPT 4.1`** (built-in credits), 9 external API functions, 2 Tag Contact, 1 Human Handoff | **Kipps.AI Cloud** |
| **Testing & QA** | `pytest 8.3.5` + `pytest-asyncio` (24 tests), `vitest 3.1.3` + React Testing Library (6 tests), `tsc --noEmit` | Local & CI |

## Run locally

### Prerequisites
- **Python `3.12.x`** (`3.12.8` pinned in `backend/.python-version`)
- **Node.js `20+`** and `npm`
- **PostgreSQL `16`** (or Docker Compose; SQLite file fallback works without Postgres)

### A. Backend Setup (`http://localhost:8000`)

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Copy .env.example to .env at repo root (or backend/.env) and fill local values
alembic upgrade head
python -m app.database.seed      # Seeds synthetic hospital & demo patients (is_synthetic=true)
uvicorn app.main:app --reload --port 8000
```

Verify readiness: `GET http://localhost:8000/api/v1/health/ready` · Swagger UI: `http://localhost:8000/docs`.

### B. Frontend Setup (`http://localhost:3000`)

```bash
cd frontend
npm install
# Create frontend/.env.local with:
# NEXT_PUBLIC_API_URL=http://localhost:8000
# NEXT_PUBLIC_DEMO_MODE=true
npm run dev
```

### C. Docker Compose (Optional One-Command Stack)

```bash
cp .env.example .env
docker compose up --build
```

## Engineering documentation

| Documentation | Purpose |
| :--- | :--- |
| [Architecture](docs/ARCHITECTURE.md) | System design and workflow state machine |
| [Kipps Dashboard Configuration](docs/KIPPS_DASHBOARD_CONFIG.md) | Exact tool registration and agent setup |
| [Kipps Integration](docs/KIPPS_INTEGRATION.md) | API and webhook specifications |
| [Live Evidence](docs/LIVE_EVIDENCE_2026-12-23.md) | Sanitized live verification log |
| [Deployment](docs/DEPLOYMENT.md) | Vercel, Render and PostgreSQL setup |
| [Limitations](docs/LIMITATIONS.md) | Prototype boundaries and future work |
| [OpenAPI / Swagger](https://jeevansetu-api-doda.onrender.com/docs) | Interactive backend reference |

<details>
<summary><strong>Repository structure</strong></summary>

```text
JeevanSetu/
├── backend/
│   ├── alembic/                 # PostgreSQL / SQLite database migrations
│   ├── app/
│   │   ├── agents/              # engine.py, tools.py (timezone + 9 external tools), safety.py, classifier.py
│   │   ├── api/v1/              # auth, patients, care_gaps, workflows, escalations, analytics, settings, integrations, health
│   │   ├── core/                # Settings, capability decoupling, logging, exceptions
│   │   ├── database/            # Session management & idempotent synthetic seed data
│   │   ├── integrations/        # Kipps.AI provider client & base interface
│   │   ├── models/              # 18 SQLAlchemy 2.0 ORM models
│   │   ├── schemas/             # Pydantic v2 request/response schemas
│   │   ├── security/            # JWT, bcrypt, RBAC, HMAC webhook verification
│   │   └── tests/               # 24 pytest tests (auth, Kipps, E2E scenarios, engine)
│   ├── .python-version          # Pinned Python 3.12.8 for Render prebuilt wheels
│   └── requirements.txt
├── frontend/
│   ├── public/images/           # Approved mascot & brand media
│   └── src/
│       ├── app/                 # Next.js 15 App Router (landing, /login, portal routes)
│       ├── components/          # UI primitives, JeevanSetu logo, motion & landing components
│       ├── lib/                 # api.ts, auth.tsx, format.ts (Asia/Kolkata), types.ts
│       └── __tests__/           # 6 Vitest component/flow tests
├── docs/
│   ├── assets/                  # Custom SVG hero banner, divider, YouTube thumbnail, 11 sanitized screenshots
│   ├── ARCHITECTURE.md          # Detailed system design
│   ├── DEPLOYMENT.md            # Production deployment checklist
│   ├── KIPPS_DASHBOARD_CONFIG.md# Exact 9-API-function setup guide
│   ├── KIPPS_INTEGRATION.md     # Outbound/inbound webhook specs
│   ├── LIVE_EVIDENCE_2026-12-23.md # Verbatim sanitized live execution proof
│   ├── LIMITATIONS.md           # Prototype & clinical disclosures
│   └── kipps_workflow_export_sanitized.json # Architectural config export (non-native)
├── .env.example                 # Sanitized environment variable template
├── docker-compose.yml           # Local PostgreSQL 16 + backend + frontend stack
├── render.yaml                  # Render Blueprint (Python 3.12.8)
└── setup_live_whatsapp_test.ps1 # Interactive secret-safe synthetic test setup script
```

</details>

<details>
<summary><strong>Complete environment variable reference</strong></summary>

Copy [`.env.example`](.env.example) and generate unique cryptographic secrets for production (`python -c "import secrets; print(secrets.token_urlsafe(48))"`):

| Variable | Side | Purpose / Placeholder |
| :--- | :--- | :--- |
| `APP_ENV` | Backend | `development` or `production` *(enforces non-default secrets in prod)* |
| `SYNTHETIC_DEMO_MODE` | Backend | `true` for hackathon demo seeding; **set `false` before any non-demo use** |
| `DATABASE_URL` | Backend | `postgresql+psycopg://<user>:<password>@<host>:5432/<db>` (or `sqlite:///./jeevansetu.db`) |
| `JWT_SECRET_KEY` | Backend | `<random-48-byte-secret>` |
| `CORS_ORIGINS` | Backend | Comma-separated allowed origins (e.g., `https://jeevansetu-11.vercel.app`) |
| `KIPPS_INTEGRATION_MODE` | Backend | `auto` (independently reports `inbound_api_functions` vs `outbound_campaigns`) |
| `KIPPS_TOOL_CALLBACK_KEY` | Backend | `<random-tool-key>` — sent in `X-JeevanSetu-Tool-Key` header by Kipps |
| `KIPPS_WEBHOOK_SECRET` | Backend | `<random-hmac-secret>` — verifies `X-Kipps-Signature` (HMAC-SHA256) |
| `KIPPS_API_KEY` | Backend | `<optional-kipps-api-key>` (uses `Authorization: Api-Key <key>`) |
| `KIPPS_WEBHOOK_TRIGGER_URL` | Backend | `<optional-campaign-webhook-url>` *(blank keeps outbound campaigns in `local_simulator`)* |
| `NEXT_PUBLIC_API_URL` | Frontend | `http://localhost:8000` (local) or `https://jeevansetu-api-doda.onrender.com` (prod) |
| `NEXT_PUBLIC_DEMO_MODE` | Frontend | `true` for synthetic demo sign-in drawer; **`false` for non-demo deployments** |

</details>

<details>
<summary><strong>API endpoint reference</strong></summary>

Full interactive OpenAPI schema: **[jeevansetu-api-doda.onrender.com/docs](https://jeevansetu-api-doda.onrender.com/docs)**

| Group | Method & Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/v1/health`, `GET /api/v1/health/ready` | Public | Liveness & DB + decoupled Kipps capability readiness |
| **Auth** | `POST /api/v1/auth/login`, `/refresh`, `GET /me` | Public / JWT | Login, token refresh, current staff profile & role |
| **Dashboard** | `GET /api/v1/dashboard/summary`, `GET /api/v1/analytics/overview` | JWT + RBAC | Live KPIs, care-gap queues, charts from PostgreSQL |
| **Patients** | `GET/POST /api/v1/patients`, `GET /api/v1/patients/{id}` | JWT + RBAC | Tenant-scoped synthetic patient roster & longitudinal journey |
| **Care Gaps** | `GET/POST /api/v1/care-gaps`, `PATCH /api/v1/care-gaps/{id}` | JWT + RBAC | Follow-up task tracking & updates |
| **Workflows** | `GET /api/v1/workflows`, `POST /trigger`, `POST /{id}/reply`, `POST /run-scenario` | JWT + RBAC | Persistent workflow engine & synthetic Scenarios A/B/C |
| **Escalations** | `GET /api/v1/escalations`, `POST /{id}/decision`, `PATCH /{id}/assign` | JWT + RBAC | Coordinator approval (`APPROVE`/`REJECT`) & clinician `ACKNOWLEDGE` |
| **Settings** | `GET/PATCH /api/v1/settings/hospital`, `GET/POST /users`, `GET /audit-logs` | JWT + RBAC | Policies, staff creation, immutable audit trail |
| **Kipps Callbacks** | `POST /api/v1/integrations/kipps/functions/{tool_name}` | `X-JeevanSetu-Tool-Key` | Authenticated external agent tool callbacks (9 allowlisted tools) |
| **Kipps Webhook** | `POST /api/v1/integrations/kipps/webhook` | `X-Kipps-Signature` | Inbound HMAC-SHA256 webhook event ingestion |

</details>

<details>
<summary><strong>Kipps agent setup and troubleshooting</strong></summary>

Step-by-step setup details live in [`docs/KIPPS_DASHBOARD_CONFIG.md`](docs/KIPPS_DASHBOARD_CONFIG.md) and [`docs/KIPPS_INTEGRATION.md`](docs/KIPPS_INTEGRATION.md). Summary:

1. **Model:** Select Provider `openai` → Model **`GPT 4.1`** (Kipps built-in credits, Temperature `0.2`).
2. **External API Functions (×9):** Method **`POST`**, URL `https://jeevansetu-api-doda.onrender.com/api/v1/integrations/kipps/functions/{function_name}`, headers `Content-Type: application/json` + `X-JeevanSetu-Tool-Key: <your-production-key>`.
3. **Native Actions (×3):** Add `tag_clinical_escalation`, `tag_financial_barrier`, and `assign_to_human_agent` (Round Robin). Set **Automatic Agent Handover on Inactivity = `OFF`**.
4. **Synthetic Test Helper:** Run [`setup_live_whatsapp_test.ps1`](setup_live_whatsapp_test.ps1) locally to privately create a deduplicated synthetic patient + active workflow without hardcoding credentials.

### Troubleshooting Notes
- **Render Free-Tier Cold Start (`~43–51s`):** Always hit `/api/v1/health/ready` ~60s before a demo or live WhatsApp test so Kipps callbacks hit warm latency (`~549 ms` avg).
- **`422` on Patient-Scoped Tools:** `GPT 4.1` needs the registered synthetic E.164 phone (with `+91`) before calling `get_patient_context` / `get_pending_tasks`; `get_available_appointments` works without a phone.
- **Custom Gemini API Key Failures:** During testing, attaching a custom Gemini key failed inside Kipps in ~1.6s; switching to Kipps' built-in `GPT 4.1` resolved inference cleanly.
- **Kipps Developer API Auth Header:** Official Kipps backend API uses `Authorization: Api-Key <KEY>` (`Bearer` returns `401`).

</details>

<details>
<summary><strong>Database and workflow persistence</strong></summary>

- **18 Tenant-Scoped Tables** managed via Alembic (`alembic upgrade head`): hospitals, users, roles, patients, discharge records, care plans, care tasks, appointments, diagnostic orders, support requests, conversations, messages, agent workflows, workflow executions, tool invocations, escalations, notifications, idempotency records, and audit logs.
- **Strict Tenant Isolation:** Every query scopes by `hospital_id`; external callbacks additionally verify `workflow.patient_id` and `workflow.care_task_id` (`403` on mismatch).
- **Idempotency:** `idempotency_records` prevents duplicate bookings and duplicate webhook side effects.
- **Timezone Storage:** All `scheduled_at` timestamps use `TIMESTAMPTZ` (UTC in Postgres), computed and displayed consistently in `Asia/Kolkata` (fixed in commit `6114a36`).

</details>


## Verification and tests

```bash
# Backend (24 tests)
cd backend && pytest -q

# Frontend (TypeScript + 6 Vitest tests)
cd frontend && npm run typecheck && npm test
```

| Verification Area | Status | Actual Result |
| :--- | :---: | :--- |
| **Backend `pytest` Suite** | Passing | **24 tests** (`5` auth/security, `11` Kipps integration incl. `Asia/Kolkata` TZ, `4` E2E scenarios, `4` workflow engine) |
| **Frontend `tsc` + Vitest** | Passing | `0` TypeScript errors · **`6 / 6` Vitest passed** · `12 / 12` Next.js routes built |
| **Live Inbound WhatsApp → Render → PG 16** | **Verified Live** | **4 / 4 chained API functions** (`10–22ms`, `0` duplicates, Dec 23 `17:12 IST`) |
| **Live Native Human Handoff** | **Verified Live** | `assign_to_human_agent` → `MANUAL` mode pause (Dec 23 `13:26 IST`) |
| **Clinical Escalation Scenario C** | **Simulated** | Verified in hospital console (`108`/`112`, `CRITICAL`, `ACKNOWLEDGED`, post-escalation AI pause) |
| **Coordinator Approval Scenario A** | **Simulated** | Verified in hospital console (`APPROVE` → `CONFIRMED` → `RESOLVED`) |
| **Proactive Outbound Campaigns** | **Simulated** | Honestly reported as `local_simulator` (`KIPPS_WEBHOOK_TRIGGER_URL` unconfigured) |

## Safety, security and limitations

- **Authentication & RBAC:** bcrypt password hashing, JWT access/refresh tokens, strict role permissions (`hospital_admin`, `care_coordinator`, `clinical_reviewer`), production startup guard rejecting default secrets.
- **Webhook & Callback Protection:** Constant-time `hmac.compare_digest` verification for both `X-Kipps-Signature` (HMAC-SHA256) and `X-JeevanSetu-Tool-Key`, plus allowlist blocking internal tools (`update_workflow_status` → `403`).
- **Cross-Patient Isolation:** Mismatched `patient_id`, `care_task_id`, or `phone` against `workflow_id` strictly returns `403`; `require_approval_override` is stripped on external callbacks.
- **Log Sanitization:** Render structured logs emit header names and JSON body key names only — never secret values or phone numbers.
- **Synthetic Demo Access:** On [`/login`](https://jeevansetu-11.vercel.app/login), expand *Explore demo workspace* to sign in with synthetic demo roles. The demo uses synthetic records; no privileged credentials are published in this README. Publicly seeded demo accounts must never protect real patient data; disable demo access, provision unique staff credentials and validate sender identity before any non-demo use.

### Known limitations

1. **Sender Identity Binding (Important):** Matching caller-supplied `phone`/`workflow_id` blocks cross-patient pivoting (`403`), **but** Kipps' `Add API Function` modal lacks a server-injected trusted `wa_id` variable. Do **not** connect real patient PHI until Kipps supports trusted sender binding or signed session tokens.
2. **Outbound Post-Approval Confirmations:** Proactive outbound campaigns remain in `local_simulator` mode (`KIPPS_WEBHOOK_TRIGGER_URL` unconfigured). This project does **not** claim live outbound WhatsApp confirmation delivery after coordinator approval.
3. **Existing Live Booking Approval UI Gap:** Calling `request_appointment_booking` directly from Kipps saves `Appointment.status = PENDING_APPROVAL` without auto-creating an `Escalation` row (unlike `engine.py` Scenario A), so the historical `17:12 IST` row renders read-only on `/patients/...` while full `Approve → RESOLVED` is demonstrated via Scenario A in `/agent` → `/escalations`.
4. **Historical Record Timezone:** The `17:12 IST` live test row remains stored as originally captured (`2026-12-24T14:00:00Z`) to preserve audit integrity; commit `6114a36` ensures all new slots/bookings use `Asia/Kolkata` consistently.
5. **Multilingual & Clinical Validation:** Only **English** is live-tested on WhatsApp. Regional live testing and clinically validated safety screening remain future work; multilingual backend enhancements exist on a separate, undeployed branch. Clinical certification, privacy compliance review and EHR interoperability are not established. See [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md).
6. **Post-Demo Operational Hardening:** Re-enable `manual_reply_enabled` on Kipps after demos to protect WhatsApp coexistence threads, and set `SYNTHETIC_DEMO_MODE=false` + `NEXT_PUBLIC_DEMO_MODE=false` while replacing seeded accounts before any non-demo deployment.

<img src="docs/assets/section-divider.svg" alt="" width="100%" />


<div align="center">
  <strong>JeevanSetu</strong> · Beyond reminders. Towards resolution.
  <p>Built for Kipps.AI Season 2 — Track 02: Support</p>
  <sub>Acknowledgements: Kipps.AI, Vercel, Render and Neon.</sub>
</div>
