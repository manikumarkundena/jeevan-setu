<div align="center">

  <img src="docs/assets/hero-banner.svg" alt="JeevanSetu — Bridging the gaps in post-discharge care. Kipps.AI Hackathon 2026, Track 02 — WhatsApp Resolution + Escalation." width="100%" />

  <br/><br/>

  <!-- Prominent Action Badges -->
  <a href="https://jeevansetu-11.vercel.app">
    <img src="https://img.shields.io/badge/Live_App-jeevansetu--11.vercel.app-087F5B?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Application on Vercel" />
  </a>
  <a href="https://youtu.be/Bg6opz8z_gs">
    <img src="https://img.shields.io/badge/YouTube_Demo-4m_31s_Walkthrough-DC2626?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch 4m 31s YouTube Demo" />
  </a>
  <a href="https://github.com/manikumarkundena/jeevan-setu">
    <img src="https://img.shields.io/badge/GitHub-manikumarkundena%2Fjeevan--setu-0F172A?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository" />
  </a>
  <a href="https://jeevansetu-api-doda.onrender.com/api/v1/health/ready">
    <img src="https://img.shields.io/badge/Backend_Health-Render_%2B_Neon_PG_16-0EA5A4?style=for-the-badge&logo=fastapi&logoColor=white" alt="Backend Readiness Endpoint" />
  </a>

  <br/>

  <!-- Tech & Verification Badges -->
  <img src="https://img.shields.io/badge/Kipps.AI-GPT_4.1_%E2%80%A2_12_Functions-103F33?style=flat-square" alt="Kipps.AI GPT 4.1" />
  <img src="https://img.shields.io/badge/Next.js-15.5-111827?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/FastAPI-0.115_%E2%80%A2_Python_3.12.8-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PostgreSQL-16_(Neon)-336791?style=flat-square&logo=postgresql&logoColor=white" alt="Neon PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Tests-24_Backend_%7C_6_Frontend-16A34A?style=flat-square" alt="24 Backend and 6 Frontend Tests" />
  <img src="https://img.shields.io/badge/Data-100%25_Synthetic_Only-D97706?style=flat-square" alt="Synthetic Demo Data Only" />

  <br/><br/>

  **Quick Docs:**
  [Architecture](docs/ARCHITECTURE.md) ·
  [Kipps.AI Dashboard Config](docs/KIPPS_DASHBOARD_CONFIG.md) ·
  [Live Evidence Log](docs/LIVE_EVIDENCE_2026-12-23.md) ·
  [Deployment Guide](docs/DEPLOYMENT.md) ·
  [API Docs (Swagger)](https://jeevansetu-api-doda.onrender.com/docs) ·
  [Limitations](docs/LIMITATIONS.md)

</div>

<img src="docs/assets/section-divider.svg" alt="" width="100%" />

## Table of Contents

1. [Track & Project Overview](#1-hackathon-track-and-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Our Solution](#3-our-solution)
4. [Watch the Demo (4m 31s)](#4-watch-the-demo)
5. [Key Features](#5-key-features)
6. [How JeevanSetu Uses Kipps.AI](#6-how-jeevansetu-uses-kippsai)
7. [Verified Live WhatsApp Workflow](#7-verified-live-whatsapp-workflow-dec-23-2026)
8. [System Architecture](#8-system-architecture)
9. [Agent Decision-Making & Escalation Workflow](#9-agent-decision-making-and-escalation-workflow)
10. [Application Screenshots & Evidence](#10-application-screenshots-and-evidence)
11. [Multilingual Support Matrix](#11-multilingual-support-matrix-honest-status)
12. [Technology Stack](#12-technology-stack)
13. [Repository Structure](#13-repository-structure)
14. [Local Installation & Setup](#14-local-installation-and-setup)
15. [Environment Variable Configuration](#15-environment-variable-configuration)
16. [API Endpoint Reference](#16-api-endpoint-reference)
17. [Kipps.AI Agent Configuration Guide](#17-kippsai-agent-configuration-guide)
18. [Database & Workflow Persistence](#18-database-and-workflow-persistence)
19. [Testing & Verified Results](#19-testing-and-verified-results)
20. [Privacy, Security & Human Oversight](#20-privacy-security-and-human-oversight)
21. [Current Limitations & Future Scope](#21-current-limitations-and-future-scope)
22. [Developer Information & Acknowledgements](#22-developer-information-and-acknowledgements)

---

## 1. Hackathon Track and Project Overview

| Field | Details |
| :--- | :--- |
| **Hackathon** | Build for New Age India 2026 — **Kipps.AI Season 2** |
| **Selected Track** | **Track 02 — Support** (*WhatsApp Resolution + Escalation*, 3+ automated steps) |
| **Project Name** | **JeevanSetu** (*Beyond reminders. Towards resolution.*) |
| **Tagline** | *Bridging the gaps in post-discharge care.* |
| **Repository** | [github.com/manikumarkundena/jeevan-setu](https://github.com/manikumarkundena/jeevan-setu) (Public, `main`) |
| **Live Deployment** | Frontend: [jeevansetu-11.vercel.app](https://jeevansetu-11.vercel.app) · Backend: [jeevansetu-api-doda.onrender.com](https://jeevansetu-api-doda.onrender.com/api/v1/health/ready) |
| **Data Policy** | **100% synthetic patient records** (`is_synthetic=true`). Zero real PHI. |

<table>
  <tr>
    <td width="150" align="center" valign="middle">
      <img src="docs/assets/mascot-companion.png" alt="JeevanSetu Care Companion Mascot" width="120" />
    </td>
    <td valign="middle">
      <strong>JeevanSetu</strong> is a post-discharge patient care-gap resolution platform built for Indian hospitals. Instead of sending passive one-way reminders, JeevanSetu pairs a <strong>WhatsApp-native Kipps.AI Care Companion (<code>GPT 4.1</code>)</strong> with a persistent, policy-governed <strong>FastAPI + PostgreSQL 16</strong> workflow engine and a <strong>Next.js 15</strong> hospital operations console.
      <br/><br/>
      Every patient-facing interaction stays simple on WhatsApp, while sensitive actions — appointment reschedules, financial support requests, and urgent red-flag symptoms — are strictly routed through deterministic safety rules and human-in-the-loop review.
    </td>
  </tr>
</table>

---

## 2. Problem Statement

After hospital discharge, recovery does not end at the exit door. Patients routinely fall through post-discharge care gaps because of everyday barriers:

- **Missed follow-up appointments** due to morning work shifts, caregiving duties, or travel delays.
- **Delayed diagnostic tests** caused by unexpected out-of-pocket costs or unclear fasting/prep instructions.
- **Unrecognized warning symptoms** where patients wait for a chat reply instead of seeking urgent medical care.
- **Zero hospital visibility** into *why* a prescribed follow-up task stayed incomplete.

Traditional reminder systems stop after sending a notification. They do not investigate barriers, coordinate authorized next steps, pause automation during clinical emergencies, or give hospital staff an auditable resolution trail.

---

## 3. Our Solution

JeevanSetu closes the loop between discharge and confirmed follow-through:

1. **Detects** overdue or missed post-discharge follow-ups and diagnostic orders inside the hospital's tenant-scoped database.
2. **Engages on WhatsApp** via **Kipps.AI** (no app download, no patient portal login, immediate opt-out support).
3. **Executes Typed Backend Functions** through 9 authenticated HTTPS `POST` endpoints covering context lookup, pending tasks, OPD slot availability, booking requests, diagnostic coordination, support requests, follow-up scheduling, and escalation creation.
4. **Enforces Human Oversight** — mandatory coordinator approval for appointment reschedules; strictly checks hospital-approved assistance programs only (never invents discounts).
5. **Protects Clinical Safety** — synchronous red-flag screening dispatches immediate `108` / `112` emergency guidance, refuses to diagnose or prescribe, raises a `CRITICAL` escalation, and pauses routine AI replies.
6. **Persists an Immutable Audit Trail** across 18 PostgreSQL tables with role-based access control (`hospital_admin`, `care_coordinator`, `clinical_reviewer`).

---

## 4. Watch the Demo

<div align="center">
  <a href="https://youtu.be/Bg6opz8z_gs">
    <img src="docs/assets/demo-thumbnail.png" alt="Watch JeevanSetu 4m 31s Live Hackathon Demo on YouTube" width="820" />
  </a>
  <br/>
  <strong><a href="https://youtu.be/Bg6opz8z_gs">Watch on YouTube (Unlisted) — https://youtu.be/Bg6opz8z_gs</a></strong> · Verified Duration: <strong>4 minutes 31 seconds</strong>
</div>

### Video Chapters (Exact Exported Timestamps)

| Timestamp | Chapter | What Is Shown |
| :---: | :--- | :--- |
| `0:00 – 0:29` | **Problem & Introduction** | Post-discharge care gaps, why reminders fall short, JeevanSetu overview |
| `0:29 – 0:54` | **Landing Page & Architecture** | Live Vercel deployment, system architecture, independent capability status |
| `0:54 – 1:17` | **Kipps.AI Agent Configuration** | `JeevanSetu Care Companion` (`GPT 4.1`, 12 functions, inactivity handover OFF) |
| `1:17 – 1:59` | **Verified Live 4-Step WhatsApp Flow** | Redacted `17:12 IST` live thread: `get_patient_context` → `get_pending_tasks` → `get_available_appointments` → `request_appointment_booking` |
| `1:59 – 2:34` | **Render Production Logs** | `401` auth check, `404` pre-phone check, 4× `200 OK` from Kipps cloud (`13.232.97.237`), sanitized JSON keys |
| `2:34 – 3:18` | **Dashboard, Persistence & Approval** | Neon PG 16 KPIs, `SYN-LIVE-WA-TEST-01` `PENDING_APPROVAL` booking, capability banner, Scenario A approval → `RESOLVED` |
| `3:18 – 3:59` | **Escalation, Safety & Audit Trail** | Scenario C `108`/`112` guidance, clinician `ACKNOWLEDGED`, live `13:26 IST` native `assign_to_human_agent` callout, audit logs |
| `3:59 – 4:31` | **Stack, Security & Limitations** | Tech stack, `24` backend + `6` frontend tests, honest disclosures, live links |

> *Note:* The MP4 binary is hosted on YouTube and intentionally excluded from Git to keep the repository lightweight.

---

## 5. Key Features

- **Persistent 8-State Workflow Engine:** Deterministic transitions from `DETECTED` to `RESOLVED` (with `ESCALATED`, `FAILED`, and `CANCELLED` exception branches) backed by PostgreSQL.
- **Kipps.AI Tool-Calling Integration:** 9 external HTTPS `POST` API functions secured by constant-time `X-JeevanSetu-Tool-Key` verification and strict workflow-`patient_id`/`care_task_id`/`phone` binding (`403` on mismatch).
- **Zero-Delay Clinical Safety Guardrail:** Deterministic red-flag symptom detection triggers `108` / `112` emergency guidance without waiting for an LLM, refuses to diagnose or prescribe, and hard-pauses routine AI replies while `ESCALATED`.
- **Policy-Governed Human Approvals:** Coordinators approve/reject reschedules and financial aid requests; clinicians acknowledge urgent escalations without falsely marking them clinically resolved.
- **Honest Capability Reporting:** `/api/v1/health/ready` reports `inbound_api_functions`, `inbound_webhooks`, and `outbound_campaigns` independently so simulator features are never misrepresented as live WhatsApp delivery.
- **`Asia/Kolkata` Timezone Consistency:** Confirmed and fixed a UTC-vs-IST mismatch in commit `6114a36` so OPD slots, naive LLM booking timestamps, UTC database storage, and dashboard formatting align consistently in `IST`.

---

## 6. How JeevanSetu Uses Kipps.AI

### Why Kipps.AI Was Selected
Building reliable Meta WhatsApp Business webhook handling, conversation session state, LLM tool orchestration, contact tagging, and human-agent inbox routing from scratch would consume the entire hackathon window. **Kipps.AI** let us connect a real `LIVE` / `APPROVED` WhatsApp Business number (Coexistence mode) directly to our governed FastAPI backend while keeping all clinical rules, tenant isolation, approval gates, and audit logging inside our own PostgreSQL database.

### End-to-End Execution Flow
1. **Patient Communication:** A consenting external test user sends a normal WhatsApp message to the connected Kipps.AI WhatsApp Business agent (**`JeevanSetu Care Companion`**, ID `d75fab5a-196d-4d07-ab9e-4735af14d3ec`, workspace `Personal-1722`).
2. **LLM Configuration:** Kipps runs **OpenAI `GPT 4.1`** (`gpt-4.1`, Temperature `0.2`) using **Kipps built-in credits** (`llm_api_key: null`). *(During testing, attaching a custom Gemini API key failed inside Kipps in ~1.6s; switching to Kipps' built-in `GPT 4.1` resolved inference cleanly.)*
3. **Authenticated Tool Calls:** Based on the conversation and prompt rules, `GPT 4.1` invokes our external HTTPS `POST` endpoints on Render with `Content-Type: application/json` and `X-JeevanSetu-Tool-Key`.
4. **Structured Tool Responses:** FastAPI validates every request with Pydantic v2, enforces strict cross-patient/task/phone binding (`403` on mismatch), executes the action inside `AgentToolRunner`, writes to Neon PostgreSQL 16, and returns structured JSON (`execution_source: "kipps_api_function"`, `is_simulated: false`) back to `GPT 4.1`.
5. **Hospital Persistence & Review:** Appointments, workflow states, tool invocation records, and audit events persist in PostgreSQL and immediately surface in the Next.js hospital console (`jeevansetu-11.vercel.app`).
6. **Native Human Handoff:** When a patient asks for staff or triggers an urgent scenario, Kipps invokes native **`assign_to_human_agent`** (Round Robin), switching the thread to **`MANUAL`** mode and pausing automated AI replies. `Automatic Agent Handover on Inactivity` is set to **`OFF`** so escalated cases never silently bounce back to AI.

### All 12 Configured Functions (9 External API + 3 Native Kipps Actions)

| # | Function Name | Type | Purpose | Verification Status |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `get_patient_context` | External API (`POST`) | Fetch synthetic patient profile, discharge summary, `preferred_language`, and physician red flags | **Verified Live** (`200 OK`, `17ms`, Dec 23 `17:12 IST`) |
| 2 | `get_pending_tasks` | External API (`POST`) | Retrieve open/missed follow-up and diagnostic care tasks | **Verified Live** (`200 OK`, `15ms`, Dec 23 `17:12 IST`) |
| 3 | `get_available_appointments` | External API (`POST`) | Query upcoming OPD slots (non-PHI; also works without `phone`) | **Verified Live** (`200 OK`, `10ms`, Dec 23 `17:12 IST`) |
| 4 | `request_appointment_booking` | External API (`POST`) | Create a `PENDING_APPROVAL` appointment request (never skips policy approval) | **Verified Live** (`200 OK`, `22ms`, Dec 23 `17:12 IST`) |
| 5 | `get_care_plan` | External API (`POST`) | Fetch active post-discharge care plan milestones | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 6 | `request_diagnostic_coordination` | External API (`POST`) | Flag diagnostic order for coordinator scheduling/financial review | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 7 | `create_support_request` | External API (`POST`) | Log financial/transport/instruction barrier against approved programs only | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 8 | `schedule_follow_up` | External API (`POST`) | Record a 24h / custom follow-up timestamp on the active workflow | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 9 | `create_escalation` | External API (`POST`) | Create a `PENDING` coordinator/clinician escalation row in `/escalations` | Configured + Direct/Unit Tested *(not invoked in live WA chat)* |
| 10 | `tag_clinical_escalation` | Native Kipps (`Tag Contact`) | Apply contact tag `clinical_escalation_pending` | Configured in Dashboard *(not live-triggered yet)* |
| 11 | `tag_financial_barrier` | Native Kipps (`Tag Contact`) | Apply contact tag `financial_assistance_requested` | Configured in Dashboard *(not live-triggered yet)* |
| 12 | `assign_to_human_agent` | Native Kipps (Handoff) | Assign conversation to human reviewer and switch thread to `MANUAL` mode | **Verified Live** (`Success`, Dec 23 `13:26 IST`) |

> Architectural configuration export (sanitized, zero secrets — **not** an official native Kipps export button): [`docs/kipps_workflow_export_sanitized.json`](docs/kipps_workflow_export_sanitized.json)

---

## 7. Verified Live WhatsApp Workflow (Dec 23, 2026)

On **December 23, 2026 at 17:12 IST (`11:42 UTC`)**, a real WhatsApp conversation from a consenting external test handset (`+91••••••27`) linked to synthetic patient **`SYN-LIVE-WA-TEST-01`** (`id=679d5307-dc44-464f-9a2e-fcdc929dc50c`) executed **four consecutive authenticated API functions** against Render + Neon PostgreSQL 16:

| Step | UTC Timestamp (Render) | Source IP | Tool Called | HTTP | DB Latency | Persisted Outcome |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 0a | `11:22:27.687Z` | `157.50.132.78` | `get_available_appointments` | `401` | — | Unauthorized probe rejected (auth verified) |
| 0b | `11:40:29.429Z` | `13.232.97.237` (Kipps) | `get_patient_context` | `404` | — | Rejected prior to registered `+91` phone |
| **1** | `11:41:56.825Z` | `13.232.97.237` (Kipps) | `get_patient_context` | **`200`** | **`17ms`** | Loaded `SYN-LIVE-WA-TEST-01` synthetic record |
| **2** | `11:41:58.138Z` | `13.232.97.237` (Kipps) | `get_pending_tasks` | **`200`** | **`15ms`** | Found missed Day-7 Cardiology follow-up |
| **3** | `11:42:00.717Z` | `13.232.97.237` (Kipps) | `get_available_appointments` | **`200`** | **`10ms`** | Returned afternoon slot (Dr. Meera Krishnan) |
| **4** | `11:42:02.690Z` | `13.232.97.237` (Kipps) | `request_appointment_booking` | **`200`** | **`22ms`** | Created **1** `PENDING_APPROVAL` row (`0` duplicates) |

- **Persisted Appointment Row:** `id=86209d06-6361-46c5-983e-08b09bc9bcd7` · `Cardiology` · `Dr. Meera Krishnan` · `Cardiology OPD, Wing B - Room 204` · `status=PENDING_APPROVAL` · **0 duplicate rows**.
- **Persisted Audit Log:** `2026-12-23T11:42:02.667010Z | AGENT | APPOINTMENT_BOOKING_REQUESTED | Appointment | SUCCESS`.
- **Native Human Handoff (Earlier Test, `13:26 IST`):** `assign_to_human_agent` succeeded and switched the thread to **`MANUAL`** mode, pausing AI replies.
- **Full sanitized log record:** [`docs/LIVE_EVIDENCE_2026-12-23.md`](docs/LIVE_EVIDENCE_2026-12-23.md).

---

## 8. System Architecture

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

### Live Verified 4-Step Sequence Diagram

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
    DB-->>API: Appointment 86209d06-... (0 duplicates)
    API-->>Kipps: 200 OK (requires_human_approval: true)
    Kipps-->>Patient: Confirms slot requested — pending coordinator approval

    Note over Staff,DB: Full Approve -> CONFIRMED -> RESOLVED flow verified in Scenario A (/escalations)
    Staff->>API: POST /escalations/{id}/decision (APPROVE)
    API->>DB: Appointment=CONFIRMED, Task=RESOLVED, AuditLog
    API-->>Staff: 200 OK (outbound confirmation simulated)
```

---

## 9. Agent Decision-Making and Escalation Workflow

```mermaid
flowchart TD
    IN["Incoming Patient Message"] --> OPT{"Opt-out keyword?<br/>(STOP / UNSUBSCRIBE / बंद / रोकें)"}
    OPT -->|"Yes"| REVOKE["Revoke WhatsApp consent<br/>Stop routine outreach + AuditLog"]
    OPT -->|"No"| RED{"Deterministic red-flag filter<br/>(chest pain, breathlessness, bleeding...)"}
    RED -->|"Match (Zero LLM Delay)"| EMERG["Send immediate 108 / 112 guidance<br/>Refuse diagnosis & prescription"]
    EMERG --> CRIT["create_escalation (CRITICAL)<br/>Workflow = ESCALATED<br/>Routine AI hard-paused"]
    CRIT --> HAND["Clinician reviews & clicks Acknowledge<br/>(Remains ACKNOWLEDGED, not falsely resolved)"]
    RED -->|"Safe"| BAR{"Classify patient barrier"}
    BAR -->|"Missed / Timing"| APPT["get_available_appointments<br/>→ request_appointment_booking<br/>(PENDING_APPROVAL)"]
    BAR -->|"Financial / Cost"| SUP["Check hospital-approved aid only<br/>→ create_support_request<br/>+ 24h follow-up"]
    BAR -->|"Human Requested"| HUM["Native assign_to_human_agent<br/>Thread switched to MANUAL"]
    APPT --> GATE{"Coordinator approves<br/>in /escalations?"}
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
    T --> AUD["Immutable AuditLog<br/>(Actor, Action, Entity, Timestamp)"]
    IDEM & ENT & WF & INV & AUD --> PG[("Neon PostgreSQL 16<br/>Tenant-Scoped by hospital_id")]
```

---

## 10. Application Screenshots and Evidence

All screenshots below are genuine captures from our deployed Vercel, Kipps.AI, and Render environments. Personal phone numbers and sidebar previews are **redacted**.

### Public Experience & Hospital Console

| Deployed Landing Page (`jeevansetu-11.vercel.app`) | Hospital Operations Dashboard (Neon PG 16) |
| :---: | :---: |
| ![JeevanSetu Landing Hero](docs/assets/landing-hero.png) | ![Hospital Operations Dashboard](docs/assets/dashboard-kpis.png) |
| *Approved light-first healthcare UI with solid doctor teddy companion.* | *Real-time KPIs, care-gap queue, and escalation summary from PostgreSQL.* |

### Live Kipps.AI × WhatsApp Evidence *(Redacted)*

| Kipps.AI Agent (`GPT 4.1`, 12 Functions) | Live 4-Step WhatsApp Execution (`17:12 IST`) |
| :---: | :---: |
| ![Kipps.AI GPT 4.1 Agent Config](docs/assets/kipps-agent-gpt41.png) | ![Redacted Live WhatsApp 4-Step Thread](docs/assets/kipps-whatsapp-4steps-redacted.png) |
| *`JeevanSetu Care Companion` running OpenAI `GPT 4.1` via built-in credits.* | *4/4 `Success` badges: context → tasks → slots → booking (`PENDING_APPROVAL`).* |

### Render Production Logs *(Zero Secrets / Zero Phone Digits)*

| Render HTTP Access Logs (`13.232.97.237`) | Render Structured JSON Invocation Logs |
| :---: | :---: |
| ![Render HTTP Access Logs](docs/assets/render-http-access-logs.png) | ![Render Structured Logs](docs/assets/render-structured-logs.png) |
| *`401` auth check, `404` pre-phone lookup, and 4× consecutive `200 OK`.* | *Logs capture `body_keys` & `header_names` only — zero secret values.* |

### Persistence, Approval, Safety Escalation & Handoff

| Live Test Patient (`SYN-LIVE-WA-TEST-01`, Redacted) | Agent Tool Invocations (`Authz Verified`) |
| :---: | :---: |
| ![Persisted Pending Approval Appointment](docs/assets/patient-pending-approval-redacted.png) | ![Agent Tool Invocation History](docs/assets/agent-tool-invocations.png) |
| *Single `PENDING_APPROVAL` Cardiology booking persisted from live WhatsApp.* | *Typed inputs/outputs with tenant authz checks & per-tool latency.* |

| Clinical Safety Scenario C (`108 / 112` Alert) | Clinician Acknowledged (`Not Falsely Resolved`) |
| :---: | :---: |
| ![Scenario C Red-Flag Guidance](docs/assets/scenario-c-red-flag-108.png) | ![Escalation Acknowledged](docs/assets/escalation-acknowledged.png) |
| *Simulated red-flag check dispatches immediate `108`/`112` guidance.* | *Urgent escalation stays `ACKNOWLEDGED` until clinician callback.* |

<div align="center">
  <img src="docs/assets/escalation-approved-resolved.png" alt="Scenario A Approved and Resolved by Coordinator" width="76%" />
  <br/>
  <em>Coordinator approval in <code>/escalations</code> (Scenario A, synthetic) — confirms appointment and resolves workflow (outbound confirmation simulated).</em>
</div>

---

## 11. Multilingual Support Matrix *(Post-Submission Branch: `feature/multilingual-whatsapp`)*

> **Branch note:** Submission baseline **`c9eff06`** remains untouched on `main`. The backend i18n module below lives on **`feature/multilingual-whatsapp`** (not yet merged or deployed). The Kipps.AI `<multilingual_support>` prompt is saved on the live agent (`Dec 23, 2026, 03:35:35 PM Active`).

| Language | Kipps `GPT 4.1` Prompt | Backend Opt-Out | Backend Routine Outreach | Backend Barrier Classifier | Emergency Guidance | Live WhatsApp Tested |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **English (`en`)** | Yes | Yes | Yes | Yes | English (`108 / 112`) | **Yes (`17:12 IST`)** |
| **Hindi (`hi`)** | Yes | Yes (`बंद`, `रोकें`) | Yes (Devanagari) | Yes (Devanagari + Hinglish) | Draft Romanized HI *(not clinically validated)* | **Pending live test** |
| **Hinglish (`hi-latn`)** | Yes | Yes (`band karo`) | English fallback | Yes (Romanized markers) | English + `108 / 112` | **Pending live test** |
| **Telugu (`te`)** | Yes | Yes (`ఆపండి`, `వద్దు`) | Yes (Telugu) | Yes (core Telugu routine hints) | Draft TE + English *(not clinically validated)* | **Pending live test** |
| **Kannada (`kn`)** | Yes | Yes (`ನಿಲ್ಲಿಸಿ`, `ಬೇಡ`) | Yes (Kannada) | Fallback → `OTHER` (human review) | Draft KN + English *(not clinically validated)* | **Pending live test** |
| **Tamil (`ta`)** | Yes | Yes (`நிறுத்து`, `வேண்டாம்`) | English fallback | Fallback → `OTHER` (human review) | English + notice *(not clinically validated)* | Not yet tested |
| **Bengali (`bn`)** | Yes | Yes (`বন্ধ`, `থামান`) | English fallback | Fallback → `OTHER` (human review) | English + notice *(not clinically validated)* | Not yet tested |
| **Marathi (`mr`)** | Yes | Yes (`थांबवा`, `नको`) | English fallback | Fallback → `OTHER` (human review) | English + notice *(not clinically validated)* | Not yet tested |

**Safety & localization distinctions:**
- **`backend/app/agents/i18n.py`** provides `normalize_language_code`, deterministic Unicode script detection (routing/metadata only — **never** used alone for consequential clinical decisions), opt-out handling across all 8 languages, localized routine outreach (`en`/`hi`/`te`/`kn`), and draft emergency guidance paired with English + `108 / 112`.
- **Conversational support ≠ clinically validated regional triage:** Red-flag regex rules remain English + Romanized Hinglish only, and `SafetyCheckResult.validation_notice` explicitly records `"english_hinglish_keyword_screening_only_not_clinically_validated"`.
- **Only English** has been live-tested end-to-end on WhatsApp so far. Hindi, Telugu, Kannada, and language-switching live tests require messages from the consenting external test handset (`+91••••••27`).

<div align="center">
  <img src="docs/assets/kipps-multilingual-prompt.png" alt="Kipps.AI GPT 4.1 Multilingual Prompt Configuration" width="80%" />
  <br/>
  <em>Updated <code>JeevanSetu Care Companion</code> Default Instructions on Kipps.AI (<code>Dec 23, 2026, 03:35:35 PM Active</code>).</em>
</div>

---

## 12. Technology Stack

| Layer | Technologies | Hosting |
| :--- | :--- | :--- |
| **Frontend** | Next.js `15.5.12` (App Router), React `19.1`, TypeScript `5.8`, Tailwind CSS `4.1`, Framer Motion, Recharts, Lucide Icons | **Vercel** |
| **Backend** | FastAPI `0.115.12`, Uvicorn, SQLAlchemy `2.0.40`, Pydantic `2.11.4`, Alembic `1.15.2`, `httpx`, `bcrypt`, `PyJWT` (Python `3.12.8`) | **Render** |
| **Database** | PostgreSQL 16 (18 tenant-scoped tables; SQLite file fallback for local dev) | **Neon** (`ap-southeast-1`) |
| **Agent / WhatsApp** | **Kipps.AI** WhatsApp Business Agent — OpenAI **`GPT 4.1`** (built-in credits), 9 external API functions, 2 Tag Contact, 1 Human Handoff | **Kipps.AI Cloud** |
| **Testing & QA** | `pytest 8.3.5` + `pytest-asyncio` (24 tests), `vitest 3.1.3` + React Testing Library (6 tests), `tsc --noEmit` | Local & CI |

---

## 13. Repository Structure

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

---

## 14. Local Installation and Setup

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

---

## 15. Environment Variable Configuration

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

---

## 16. API Endpoint Reference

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

---

## 17. Kipps.AI Agent Configuration Guide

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

---

## 18. Database and Workflow Persistence

- **18 Tenant-Scoped Tables** managed via Alembic (`alembic upgrade head`): hospitals, users, roles, patients, discharge records, care plans, care tasks, appointments, diagnostic orders, support requests, conversations, messages, agent workflows, workflow executions, tool invocations, escalations, notifications, idempotency records, and immutable audit logs.
- **Strict Tenant Isolation:** Every query scopes by `hospital_id`; external callbacks additionally verify `workflow.patient_id` and `workflow.care_task_id` (`403` on mismatch).
- **Idempotency:** `idempotency_records` prevents duplicate bookings and duplicate webhook side effects.
- **Timezone Storage:** All `scheduled_at` timestamps use `TIMESTAMPTZ` (UTC in Postgres), computed and displayed consistently in `Asia/Kolkata` (fixed in commit `6114a36`).

---

## 19. Testing and Verified Results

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

---

## 20. Privacy, Security and Human Oversight

- **Authentication & RBAC:** bcrypt password hashing, JWT access/refresh tokens, strict role permissions (`hospital_admin`, `care_coordinator`, `clinical_reviewer`), production startup guard rejecting default secrets.
- **Webhook & Callback Protection:** Constant-time `hmac.compare_digest` verification for both `X-Kipps-Signature` (HMAC-SHA256) and `X-JeevanSetu-Tool-Key`, plus allowlist blocking internal tools (`update_workflow_status` → `403`).
- **Cross-Patient Isolation:** Mismatched `patient_id`, `care_task_id`, or `phone` against `workflow_id` strictly returns `403`; `require_approval_override` is stripped on external callbacks.
- **Log Sanitization:** Render structured logs emit header names and JSON body key names only — never secret values or phone numbers.
- **Safe Synthetic Demo Access:** On [`/login`](https://jeevansetu-11.vercel.app/login), expand *Explore demo workspace* to sign in with synthetic demo roles. **Zero real patient data** exists in production; no privileged credentials are published in this README.

---

## 21. Current Limitations and Future Scope

1. **Sender Identity Binding (Important):** Matching caller-supplied `phone`/`workflow_id` blocks cross-patient pivoting (`403`), **but** Kipps' `Add API Function` modal lacks a server-injected trusted `wa_id` variable. Do **not** connect real patient PHI until Kipps supports trusted sender binding or signed session tokens.
2. **Outbound Post-Approval Confirmations:** Proactive outbound campaigns remain in `local_simulator` mode (`KIPPS_WEBHOOK_TRIGGER_URL` unconfigured). This project does **not** claim live outbound WhatsApp confirmation delivery after coordinator approval.
3. **Existing Live Booking Approval UI Gap:** Calling `request_appointment_booking` directly from Kipps saves `Appointment.status = PENDING_APPROVAL` without auto-creating an `Escalation` row (unlike `engine.py` Scenario A), so the historical `17:12 IST` row renders read-only on `/patients/...` while full `Approve → RESOLVED` is demonstrated via Scenario A in `/agent` → `/escalations`.
4. **Historical Record Timezone:** The `17:12 IST` live test row remains stored as originally captured (`2026-12-24T14:00:00Z`) to preserve audit integrity; commit `6114a36` ensures all new slots/bookings use `Asia/Kolkata` consistently.
5. **Multilingual & Clinical Validation:** Only **English** is live-tested on WhatsApp. Telugu, Kannada, Devanagari Hindi scripts, regional red-flag QA, clinical safety certification, DISHA/DPDP compliance, and HL7 FHIR/EHR sync are planned future work. See [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md).
6. **Post-Demo Operational Hardening:** Re-enable `manual_reply_enabled` on Kipps after demos to protect WhatsApp coexistence threads, and set `SYNTHETIC_DEMO_MODE=false` + `NEXT_PUBLIC_DEMO_MODE=false` while replacing seeded accounts before any non-demo deployment.

---

## 22. Developer Information and Acknowledgements

- **Repository:** [github.com/manikumarkundena/jeevan-setu](https://github.com/manikumarkundena/jeevan-setu)
- **Built For:** Build for New Age India 2026 — **Kipps.AI Season 2** (Track 02: Support)
- **Acknowledgements:** **Kipps.AI** for WhatsApp Agent orchestration and built-in `GPT 4.1` hackathon credits, plus **Vercel**, **Render**, and **Neon** for cloud hosting.

<div align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
  <br/>
  <sub><strong>JeevanSetu</strong> — <em>Beyond reminders. Towards resolution.</em> · Synthetic prototype only; not a medical device.</sub>
</div>
