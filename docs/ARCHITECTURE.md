# JeevanSetu Architecture

## System Overview

```mermaid
flowchart LR
    P["Patient (WhatsApp)"] <--> K["Kipps.AI WhatsApp Agent\n(Live API / Local Simulator)"]
    K -->|"HMAC-SHA256 Webhook\nPOST /api/v1/integrations/kipps/webhook"| API["FastAPI Backend"]
    K -->|"Tool Callbacks\nPOST /api/v1/integrations/kipps/functions/{tool}"| API
    API -->|"API / Webhook Trigger Node\nBearer KIPPS_API_KEY"| K
    UI["Next.js App Router\nHospital Operations Console"] <-->|"JWT Bearer REST API"| API
    API --> ENG["Stateful Care Resolution Engine"]
    ENG --> SAFE["Deterministic Clinical Safety Filter\n(Zero AI Delay)"]
    ENG --> TOOLS["Typed, Authorized Tool Registry\n(10 Pydantic Tools)"]
    ENG --> DB[("PostgreSQL 16\n18 Relational Tables")]
    TOOLS --> DB
    API --> AUDIT["Immutable Audit Trail\n& PII-Redacted JSON Logs"]
    AUDIT --> DB
```

## Workflow State Machine

```mermaid
stateDiagram-v2
    [*] --> DETECTED
    DETECTED --> PATIENT_CONTACTED
    PATIENT_CONTACTED --> BARRIER_IDENTIFIED
    BARRIER_IDENTIFIED --> ACTION_PLANNED
    BARRIER_IDENTIFIED --> ESCALATED : Red-flag symptom / human handoff
    ACTION_PLANNED --> PATIENT_CONTACTED : Offered reschedule slots
    ACTION_PLANNED --> ACTION_PENDING_APPROVAL : Policy requires human approval
    ACTION_PLANNED --> ACTION_EXECUTED : Auto-approved by policy
    ACTION_PENDING_APPROVAL --> ACTION_EXECUTED : Coordinator approves
    ACTION_PENDING_APPROVAL --> CANCELLED : Coordinator rejects
    ACTION_EXECUTED --> VERIFICATION_PENDING
    VERIFICATION_PENDING --> RESOLVED
    ESCALATED --> RESOLVED : Clinician / Coordinator closes
```

## Database Schema (18 Tenant-Isolated Tables)

Every clinical and operational record carries `hospital_id` (UUID foreign key to `hospitals.id`), `created_at`, and `updated_at`:

- **Identity & Multi-Tenancy:** `hospitals`, `roles`, `users`
- **Clinical Roster:** `patients` (`is_synthetic` flag), `discharge_records`, `care_plans`, `care_tasks`, `appointments`, `diagnostic_orders`, `support_requests`
- **Agentic Orchestration:** `patient_conversations`, `conversation_messages`, `agent_workflows`, `workflow_executions`, `tool_invocations`
- **Governance & Reliability:** `escalations`, `audit_logs`, `notifications`, `idempotency_records`

## Security Architecture

- **Password Hashing:** `bcrypt` (12 salt rounds).
- **Session Auth:** Signed JWT access + refresh tokens (`HS256`, configurable TTL).
- **RBAC:** Granular permission enforcement (`hospital_admin`, `care_coordinator`, `clinical_reviewer`).
- **Tenant Isolation:** Every query scopes by `user.hospital_id`; cross-tenant IDs return `404` or `403`.
- **Webhook Integrity:** Constant-time HMAC-SHA256 signature verification (`X-Kipps-Signature`) + PostgreSQL-backed idempotency deduplication (`idempotency_records`).
- **PII Log Redaction:** Structured JSON log formatter automatically masks phone numbers and email addresses before writing to stdout.
- **Rate Limiting:** Sliding-window per-client middleware protecting API and webhook routes.
