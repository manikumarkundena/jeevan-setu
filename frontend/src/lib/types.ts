/** Shared TypeScript interfaces mirroring backend Pydantic schemas. */

export interface UserSummary {
  id: string;
  hospital_id: string;
  hospital_name: string;
  email: string;
  full_name: string;
  phone: string | null;
  department: string;
  role_name: string;
  role_display_name: string;
  permissions: string[];
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: UserSummary;
}

export interface DashboardSummary {
  metrics: {
    active_patients: number;
    pending_care_tasks: number;
    resolved_care_gaps: number;
    escalated_cases: number;
    follow_up_completion_rate: number;
  };
  recent_agent_activity: Array<{
    id: string;
    workflow_id: string;
    patient_id: string;
    patient_name: string;
    from_state: string | null;
    to_state: string;
    trigger_event: string;
    status: string;
    summary: string;
    created_at: string;
  }>;
  upcoming_appointments: Array<{
    id: string;
    patient_id: string;
    patient_name: string;
    department: string;
    clinician_name: string;
    location: string;
    scheduled_at: string;
    status: string;
  }>;
  priority_cases: Array<{
    id: string;
    patient_id: string;
    patient_name: string;
    patient_mrn: string;
    title: string;
    task_type: string;
    priority: string;
    status: string;
    barrier_category: string | null;
    due_date: string;
  }>;
}

export interface PatientListItem {
  id: string;
  mrn: string;
  full_name: string;
  date_of_birth: string | null;
  gender: string;
  phone: string;
  whatsapp_opted_in: boolean;
  preferred_language: string;
  status: string;
  risk_level: string;
  is_synthetic: boolean;
  assigned_coordinator_id: string | null;
  assigned_coordinator_name: string | null;
  pending_tasks_count: number;
  open_escalations_count: number;
  latest_discharge_date: string | null;
  latest_department: string | null;
  created_at: string;
}

export interface CareTaskItem {
  id: string;
  patient_id: string;
  patient_name: string | null;
  patient_mrn: string | null;
  care_plan_id: string | null;
  assigned_coordinator_id: string | null;
  assigned_coordinator_name: string | null;
  task_type: string;
  title: string;
  description: string;
  due_date: string;
  priority: string;
  status: string;
  barrier_category: string | null;
  barrier_summary: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  active_workflow_id: string | null;
  active_workflow_state: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowExecutionItem {
  id: string;
  workflow_id: string;
  from_state: string | null;
  to_state: string;
  trigger_event: string;
  actor_type: string;
  actor_id: string | null;
  status: string;
  summary: string;
  details: Record<string, unknown>;
  duration_ms: number;
  created_at: string;
}

export interface ToolInvocationItem {
  id: string;
  workflow_id: string;
  tool_name: string;
  idempotency_key: string | null;
  input_payload: Record<string, unknown>;
  output_payload: Record<string, unknown>;
  status: string;
  authorization_checked: boolean;
  error_message: string | null;
  duration_ms: number;
  created_at: string;
}

export interface WorkflowItem {
  id: string;
  patient_id: string;
  patient_name: string | null;
  patient_mrn: string | null;
  care_task_id: string;
  care_task_title: string | null;
  conversation_id: string | null;
  scenario_type: string;
  current_state: string;
  barrier_category: string | null;
  recommended_action: string | null;
  pending_action_payload: Record<string, unknown> | null;
  attempt_count: number;
  next_follow_up_at: string | null;
  completed_at: string | null;
  last_error: string | null;
  integration_mode: string;
  created_at: string;
  updated_at: string;
  executions: WorkflowExecutionItem[];
  tool_invocations: ToolInvocationItem[];
}

export interface ConversationMessage {
  id: string;
  sender_type: string;
  body: string;
  external_message_id: string | null;
  delivery_status: string;
  metadata_json: Record<string, unknown>;
  created_at: string;
}

export interface ConversationItem {
  id: string;
  patient_id: string;
  channel: string;
  provider: string;
  is_simulated: boolean;
  external_thread_id: string | null;
  language: string;
  status: string;
  last_message_at: string | null;
  messages: ConversationMessage[];
}

export interface EscalationItem {
  id: string;
  patient_id: string;
  patient_name: string | null;
  patient_mrn: string | null;
  patient_phone: string | null;
  care_task_id: string | null;
  care_task_title: string | null;
  workflow_id: string | null;
  workflow_state: string | null;
  assigned_to_user_id: string | null;
  assigned_to_name: string | null;
  decided_by_user_id: string | null;
  decided_by_name: string | null;
  category: string;
  severity: string;
  status: string;
  reason: string;
  conversation_summary: string;
  agent_actions_taken: string[];
  recommended_next_action: string;
  proposed_action_payload: Record<string, unknown> | null;
  decision_notes: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface KippsStatus {
  provider: string;
  mode: "kipps_live" | "local_simulator";
  is_live: boolean;
  is_simulated: boolean;
  credentials_configured: {
    kipps_api_key: boolean;
    kipps_webhook_trigger_url: boolean;
    kipps_webhook_secret: boolean;
  };
  webhook_endpoints: {
    inbound_webhook: string;
    tool_function_callback: string;
    local_simulator_dispatch: string;
  };
  honest_status_banner: string;
}

export interface AnalyticsOverview {
  kpis: {
    total_care_tasks: number;
    resolved_care_tasks: number;
    overall_completion_rate: number;
    average_resolution_hours: number;
    total_workflows: number;
    patient_response_rate: number;
    contacted_conversations: number;
    replied_conversations: number;
  };
  resolution_trends: Array<{
    date: string;
    detected: number;
    resolved: number;
    escalated: number;
  }>;
  follow_up_by_type: Array<{
    task_type: string;
    total: number;
    resolved: number;
    completion_rate: number;
  }>;
  escalation_categories: Array<{
    category: string;
    count: number;
  }>;
  workflow_outcomes: Array<{
    status: string;
    count: number;
  }>;
}
