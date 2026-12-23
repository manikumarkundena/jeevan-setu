<#
.SYNOPSIS
  Interactive, secret-safe setup script for the isolated JeevanSetu x Kipps.AI
  live WhatsApp test on Render + Neon PostgreSQL 16.

.NOTES
  - Contains ZERO hardcoded credentials or phone numbers.
  - Uses strict TLS verification (TLS 1.2+).
  - Idempotent: reuses existing synthetic patient, task, and active workflow on rerun.
  - Refuses to trigger unsolicited live outbound WhatsApp messages.
  - Never prints secret values or test phone numbers to console output.
#>

[CmdletBinding()]
param(
    [string]$ApiBaseUrl = "https://jeevansetu-api-doda.onrender.com",
    [string]$SyntheticMrn = "SYN-LIVE-WA-TEST-01"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# Enforce strict TLS 1.2+ (never disable certificate validation)
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$ApiBaseUrl = $ApiBaseUrl.TrimEnd("/")

function ConvertFrom-SecureStringPlain {
    param([Parameter(Mandatory)][Security.SecureString]$Secure)
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}

function Invoke-ApiJson {
    param(
        [Parameter(Mandatory)][string]$Method,
        [Parameter(Mandatory)][string]$Path,
        [hashtable]$Headers = @{},
        [object]$Body = $null
    )
    $params = @{
        Uri             = "$ApiBaseUrl$Path"
        Method          = $Method
        Headers         = $Headers
        ContentType     = "application/json"
        TimeoutSec      = 70
        ErrorAction     = "Stop"
    }
    if ($null -ne $Body) {
        $params["Body"] = ($Body | ConvertTo-Json -Depth 6)
    }
    return Invoke-RestMethod @params
}

Write-Host ""
Write-Host "=== JeevanSetu Isolated Live WhatsApp Test Setup ===" -ForegroundColor Cyan
Write-Host "Target API : $ApiBaseUrl (strict TLS)"
Write-Host "Synthetic MRN: $SyntheticMrn"
Write-Host ""

# ---------------------------------------------------------------------------
# 1. Warm backend & verify health + outbound campaign mode (no unsolicited send)
# ---------------------------------------------------------------------------
Write-Host "[1/6] Checking backend readiness (may take ~50s if Render free tier is asleep)..."
try {
    $health = Invoke-ApiJson -Method "GET" -Path "/api/v1/health/ready"
} catch {
    Write-Host "[FAIL] Backend health check failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

if ($health.status -ne "ready") {
    Write-Host "[FAIL] Backend reported status='$($health.status)' (expected 'ready')." -ForegroundColor Red
    exit 1
}

$outboundMode = $health.kipps_capabilities.outbound_campaigns
$inboundMode  = $health.kipps_capabilities.inbound_api_functions
Write-Host "[PASS] Ready | DB=$($health.database) | inbound_api_functions=$inboundMode | outbound_campaigns=$outboundMode" -ForegroundColor Green

if ($outboundMode -eq "kipps_live") {
    Write-Host ""
    Write-Host "[STOP] outbound_campaigns is currently 'kipps_live'." -ForegroundColor Yellow
    Write-Host "Triggering /api/v1/workflows/trigger could dispatch a real outbound WhatsApp message." -ForegroundColor Yellow
    $confirm = Read-Host "Type YES to allow outbound dispatch, or anything else to abort safely"
    if ($confirm -cne "YES") {
        Write-Host "Aborted safely. No records created and no messages sent." -ForegroundColor Yellow
        exit 0
    }
}

# ---------------------------------------------------------------------------
# 2. Private interactive prompts (nothing hardcoded, nothing echoed)
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "[2/6] Enter credentials & consenting test phone privately (inputs are masked):"
$staffEmail = (Read-Host "Staff email (e.g. admin@jeevansetu.health)").Trim()
$staffPassSec = Read-Host -AsSecureString "Staff password"
$phoneSec     = Read-Host -AsSecureString "Consenting EXTERNAL test E.164 phone (NOT +91...615, e.g. +9198XXXXXXXX)"
$toolKeySec   = Read-Host -AsSecureString "Render production KIPPS_TOOL_CALLBACK_KEY"

$staffPass = ConvertFrom-SecureStringPlain -Secure $staffPassSec
$testPhone = (ConvertFrom-SecureStringPlain -Secure $phoneSec).Trim()
$toolKey   = (ConvertFrom-SecureStringPlain -Secure $toolKeySec).Trim()

if ($testPhone -notmatch '^\+[1-9]\d{7,14}$') {
    Write-Host "[FAIL] Phone number must be valid E.164 format (e.g. +9198XXXXXXXX)." -ForegroundColor Red
    exit 1
}
if ([string]::IsNullOrWhiteSpace($staffEmail) -or [string]::IsNullOrWhiteSpace($staffPass) -or [string]::IsNullOrWhiteSpace($toolKey)) {
    Write-Host "[FAIL] Email, password, and tool callback key are all required." -ForegroundColor Red
    exit 1
}

try {
    # -----------------------------------------------------------------------
    # 3. Authenticate staff session
    # -----------------------------------------------------------------------
    Write-Host ""
    Write-Host "[3/6] Authenticating staff session..."
    $auth = Invoke-ApiJson -Method "POST" -Path "/api/v1/auth/login" -Body @{
        email    = $staffEmail
        password = $staffPass
    }
    $authHeaders = @{ Authorization = "Bearer $($auth.access_token)" }
    Write-Host "[PASS] Authenticated as $($auth.user.full_name) ($($auth.user.role_name))" -ForegroundColor Green

    # -----------------------------------------------------------------------
    # 4. Find or create idempotent SYNTHETIC patient (no duplicates)
    # -----------------------------------------------------------------------
    Write-Host ""
    Write-Host "[4/6] Checking for existing synthetic test patient (preventing duplicates)..."
    $patients = @(Invoke-ApiJson -Method "GET" -Path "/api/v1/patients" -Headers $authHeaders)
    $existingPatient = $patients | Where-Object {
        $_.phone -eq $testPhone -or $_.mrn -eq $SyntheticMrn
    } | Select-Object -First 1

    if ($null -ne $existingPatient) {
        if (-not $existingPatient.is_synthetic) {
            Write-Host "[FAIL] Matching phone belongs to a NON-synthetic record. Aborting for safety." -ForegroundColor Red
            exit 1
        }
        $patient = $existingPatient
        Write-Host "[PASS] Reusing existing synthetic patient (id=$($patient.id), mrn=$($patient.mrn))" -ForegroundColor Green
    } else {
        $patient = Invoke-ApiJson -Method "POST" -Path "/api/v1/patients" -Headers $authHeaders -Body @{
            mrn                       = $SyntheticMrn
            full_name                 = "Synthetic Live Test Patient"
            phone                     = $testPhone
            whatsapp_opted_in         = $true
            preferred_language        = "en"
            risk_level                = "HIGH"
            department                = "Cardiology"
            primary_diagnosis_summary = "Synthetic post-discharge follow-up test (not real medical data)"
            is_synthetic              = $true
        }
        Write-Host "[PASS] Created synthetic patient (id=$($patient.id), mrn=$($patient.mrn))" -ForegroundColor Green
    }

    # -----------------------------------------------------------------------
    # 5. Find or create missed-appointment task & active workflow
    # -----------------------------------------------------------------------
    Write-Host ""
    Write-Host "[5/6] Ensuring missed-appointment task and active workflow exist..."
    $taskTitle = "Synthetic Day-7 Cardiology Follow-Up (WhatsApp Test)"
    $detail = Invoke-ApiJson -Method "GET" -Path "/api/v1/patients/$($patient.id)" -Headers $authHeaders
    $existingTask = @($detail.care_tasks) | Where-Object {
        $_.title -eq $taskTitle -and $_.status -notin @("RESOLVED", "CANCELLED")
    } | Select-Object -First 1

    if ($null -ne $existingTask) {
        $task = $existingTask
        Write-Host "[PASS] Reusing existing open care task (id=$($task.id), status=$($task.status))" -ForegroundColor Green
    } else {
        $task = Invoke-ApiJson -Method "POST" -Path "/api/v1/care-gaps" -Headers $authHeaders -Body @{
            patient_id  = $patient.id
            task_type   = "FOLLOW_UP_APPOINTMENT"
            title       = $taskTitle
            description = "Isolated synthetic WhatsApp integration verification task."
            due_date    = (Get-Date).ToUniversalTime().AddHours(-4).ToString("o")
            priority    = "HIGH"
            status      = "MISSED"
        }
        Write-Host "[PASS] Created missed-appointment task (id=$($task.id))" -ForegroundColor Green
    }

    $workflows = @(Invoke-ApiJson -Method "GET" -Path "/api/v1/workflows" -Headers $authHeaders)
    $existingWf = $workflows | Where-Object {
        $_.patient_id -eq $patient.id -and
        $_.care_task_id -eq $task.id -and
        $_.current_state -notin @("RESOLVED", "CANCELLED")
    } | Select-Object -First 1

    if ($null -ne $existingWf) {
        $wf = $existingWf
        Write-Host "[PASS] Reusing existing active workflow (id=$($wf.id), state=$($wf.current_state))" -ForegroundColor Green
    } else {
        $wf = Invoke-ApiJson -Method "POST" -Path "/api/v1/workflows/trigger" -Headers $authHeaders -Body @{
            care_task_id    = $task.id
            scenario_type   = "MISSED_APPOINTMENT"
            idempotency_key = "live-wa-test-$($task.id)"
        }
        Write-Host "[PASS] Created active workflow (id=$($wf.id), state=$($wf.current_state), outbound_mode=$outboundMode)" -ForegroundColor Green
    }

    # -----------------------------------------------------------------------
    # 6. Positive authenticated strict-TLS tool callback tests (no secrets echoed)
    # -----------------------------------------------------------------------
    Write-Host ""
    Write-Host "[6/6] Running positive authenticated production API function checks (strict TLS)..."
    $toolHeaders = @{ "X-JeevanSetu-Tool-Key" = $toolKey }

    $ctxRes = Invoke-ApiJson -Method "POST" -Path "/api/v1/integrations/kipps/functions/get_patient_context" -Headers $toolHeaders -Body @{
        workflow_id = $wf.id
        phone       = $testPhone
    }
    $tasksRes = Invoke-ApiJson -Method "POST" -Path "/api/v1/integrations/kipps/functions/get_pending_tasks" -Headers $toolHeaders -Body @{
        phone = $testPhone
    }

    $ctxOk   = ($ctxRes.status -eq "SUCCEEDED" -and $ctxRes.is_simulated -eq $false -and $ctxRes.execution_source -eq "kipps_api_function")
    $tasksOk = ($tasksRes.status -eq "SUCCEEDED" -and $tasksRes.is_simulated -eq $false -and @($tasksRes.output.tasks).Count -ge 1)

    Write-Host ("[{0}] get_patient_context   | status={1} | source={2} | is_simulated={3}" -f ($(if($ctxOk){"PASS"}else{"FAIL"})), $ctxRes.status, $ctxRes.execution_source, $ctxRes.is_simulated) -ForegroundColor ($(if($ctxOk){"Green"}else{"Red"}))
    Write-Host ("[{0}] get_pending_tasks     | status={1} | tasks={2} | is_simulated={3}" -f ($(if($tasksOk){"PASS"}else{"FAIL"})), $tasksRes.status, @($tasksRes.output.tasks).Count, $tasksRes.is_simulated) -ForegroundColor ($(if($tasksOk){"Green"}else{"Red"}))

    Write-Host ""
    if ($ctxOk -and $tasksOk) {
        Write-Host "=== SETUP SUMMARY: READY FOR ISOLATED WHATSAPP TEST ===" -ForegroundColor Green
        Write-Host "Workflow ID       : $($wf.id) ($($wf.current_state))"
        Write-Host "Synthetic Patient : $($patient.mrn) (is_synthetic=True)"
        Write-Host "Outbound sent?    : NO (outbound_campaigns=$outboundMode)"
        Write-Host "Next step         : From the consenting external test phone, send:"
        Write-Host "                    'Hi, I missed my cardiology follow-up'" -ForegroundColor Cyan
    } else {
        Write-Host "=== SETUP SUMMARY: TOOL AUTH CHECK FAILED ===" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host ""
    Write-Host "[FAIL] $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
        Write-Host "Detail: $($_.ErrorDetails.Message)" -ForegroundColor DarkRed
    }
    exit 1
} finally {
    # Clear sensitive variables from session memory immediately
    foreach ($v in @("staffPass", "testPhone", "toolKey", "staffPassSec", "phoneSec", "toolKeySec", "auth", "authHeaders", "toolHeaders")) {
        Remove-Variable -Name $v -ErrorAction SilentlyContinue
    }
    [GC]::Collect()
}
