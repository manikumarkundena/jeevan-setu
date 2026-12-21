# 5-Minute Live Hackathon Demonstration Script

## Setup Before Presenting
1. Backend running at `http://localhost:8000` (`GET /api/v1/health/ready` returns `"status": "ready"`).
2. Frontend running at `http://localhost:3000`.
3. Browser open to `http://localhost:3000`.

---

## Minute 0:00 – 0:45 | Problem & Public Overview (`/`)
- Open `/` — highlight the headline **"Care shouldn't stop at discharge."** and tagline **"Beyond reminders. Towards resolution."**
- Toggle the 3 interactive scenarios in the live **Product Preview** (Missed Follow-Up, Financial Barrier, Red-Flag Symptom) to establish that JeevanSetu is a governed workflow engine, not a Q&A chatbot.
- Click **Open Console** → `/login`.

## Minute 0:45 – 1:30 | Hospital Operations Dashboard & Roster (`/login` → `/dashboard` → `/patients`)
- Click **Hospital Admin** quick-fill (`admin@jeevansetu.health`) and sign in.
- On `/dashboard`, point out that all 5 KPIs, Priority Cases, Recent Agent Activity, and Upcoming Appointments are queried directly from the database (zero fabricated numbers).
- Open `/patients` and click into **Arjun Deshmukh** (`/patients/[id]`) to show discharge instructions, monitored red-flag symptoms, active care plans, appointments, and WhatsApp conversation transcript.

## Minute 1:30 – 3:00 | Agent Operations Centre & Scenario A + B (`/agent`)
- Navigate to `/agent` (**Agent Operations Centre**).
- Point out the honest Kipps.AI integration banner (clearly showing `LOCAL DEVELOPMENT SIMULATOR` unless live Kipps credentials are supplied).
- Click **Run Live Scenario** on **Scenario A: Missed Appointment** — watch the workflow create a care task, fetch patient context, offer verified Cardiology OPD slots, process the patient's Option 1 selection, reserve the slot in `PENDING_APPROVAL`, and transition to `ACTION_PENDING_APPROVAL`.
- Inspect the **8-stage Workflow Lifecycle Tracker**, **Workflow Activity Timeline**, and **Tool Invocation History** (each showing `Authz verified` and latency).
- Run **Scenario B: Financial Barrier** — highlight that the agent NEVER invents financial aid; it validates against hospital-configured assistance programs, logs a `SupportRequest`, flags the diagnostic order, schedules a 24-hour follow-up, and escalates to the coordinator.

## Minute 3:00 – 4:15 | Scenario C Safety Guardrail & Human-in-the-Loop (`/agent` → `/escalations`)
- Click **Run Live Scenario** on **Scenario C: Concerning Symptoms**.
- Show that the deterministic safety filter triggers immediately with zero AI delay, dispatches emergency guidance (108/112 + Hospital Emergency Desk), explicitly refuses to diagnose or prescribe, and creates a `CRITICAL` escalation.
- Navigate to `/escalations`:
  - **Acknowledge** the `CRITICAL` clinical alert with clinician notes.
  - **Approve & Execute** the Scenario A afternoon Cardiology reschedule — observe the workflow advance through `ACTION_EXECUTED → VERIFICATION_PENDING → RESOLVED` and dispatch confirmation to the patient.

## Minute 4:15 – 5:00 | Operational Analytics & Governance (`/analytics` → `/settings`)
- Open `/analytics` to show updated DB-derived completion trends, follow-up rates by care type, and escalation distribution.
- Open `/settings` to show configurable hospital approval policies, Kipps.AI webhook/tool endpoints, RBAC staff roles, and the **Immutable Audit Trail** containing every action just performed during the demo.
