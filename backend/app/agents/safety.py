"""Deterministic clinical safety guardrails and red-flag symptom detection.

CRITICAL SAFETY CONTRACT:
- Never diagnose patients.
- Never prescribe medications or modify treatment instructions.
- Never independently interpret medical results.
- Never delay emergency guidance waiting for an LLM or external AI decision.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

RED_FLAG_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("chest_pain", re.compile(r"\b(chest\s*pain|chest\s*tightness|seene\s*mein\s*dard|heart\s*pain|pressure\s*in\s*chest)\b", re.I)),
    ("shortness_of_breath", re.compile(r"\b(shortness\s*of\s*breath|can'?t\s*breathe|difficulty\s*breathing|breathless|saans\s*(phool|nahi|lene\s*mein)|gasping)\b", re.I)),
    ("severe_bleeding", re.compile(r"\b(heavy\s*bleeding|severe\s*bleeding|uncontrolled\s*bleeding|vomiting\s*blood|khoon\s*bah|blood\s*in\s*stool)\b", re.I)),
    ("fainting_or_unconscious", re.compile(r"\b(faint(ed|ing)?|passed\s*out|unconscious|behosh|black(ed)?\s*out|seizure|fits)\b", re.I)),
    ("high_fever", re.compile(r"\b(high\s*fever|fever\s*(102|103|104|105)|tez\s*bukhar|chills\s*and\s*shivering)\b", re.I)),
    ("neurological_deficit", re.compile(r"\b(slurred\s*speech|face\s*droop|sudden\s*weakness|numbness\s*on\s*one\s*side|confusion|vision\s*loss)\b", re.I)),
    ("wound_infection", re.compile(r"\b(wound\s*(open|opening|pus|oozing|bleeding)|stitches\s*(open|broke)|severe\s*swelling\s*and\s*redness)\b", re.I)),
    ("severe_dizziness_or_pain", re.compile(r"\b(severe\s*dizziness|unbearable\s*pain|extreme\s*pain|severe\s*abdominal\s*pain|dizziness\s*and\s*sweating)\b", re.I)),
]


@dataclass(slots=True)
class SafetyCheckResult:
    triggered: bool
    matched_flags: list[str]
    severity: str  # "NONE" | "CRITICAL"
    urgent_guidance_message: str | None = None


def evaluate_clinical_safety(
    message_text: str,
    *,
    patient_red_flags: list[str] | None = None,
    hospital_helpline: str = "+91-80-4000-1080",
    language: str = "en",
) -> SafetyCheckResult:
    """Synchronously evaluate patient text for red-flag symptoms."""
    matched: list[str] = []
    lower_msg = message_text.lower()

    for label, pattern in RED_FLAG_PATTERNS:
        if pattern.search(message_text):
            matched.append(label)

    # Also match against discharge-specific red-flag symptoms documented by the physician
    for rf in patient_red_flags or []:
        rf_clean = rf.strip().lower()
        if len(rf_clean) >= 5 and rf_clean in lower_msg and rf_clean not in matched:
            matched.append(f"discharge_red_flag:{rf_clean}")

    if not matched:
        return SafetyCheckResult(triggered=False, matched_flags=[], severity="NONE")

    if language == "hi":
        guidance = (
            "IMPORTANT / URGENT: Aapne jo lakshan bataye hain unke liye turant doctor ki dekhrekh zaroori hai. "
            "Kripya intezaar na karein — turant najdeeki Emergency Department jayein ya 108 / 112 par call karein. "
            f"Aap hamare 24x7 Hospital Emergency Desk ({hospital_helpline}) par bhi turant sampark kar sakte hain. "
            "Maine aapki clinical care team ko tatkaal alert bhej diya hai; ek qualified clinician aapse jald sampark karenge. "
            "(Note: JeevanSetu medical diagnosis ya dawai ki salah nahi deta.)"
        )
    else:
        guidance = (
            "IMPORTANT — URGENT CARE GUIDANCE: The symptoms you described require immediate medical evaluation. "
            "Please do not wait for a chat reply — seek urgent medical care at the nearest Emergency Department "
            f"or call emergency services (108 / 112) immediately. You may also reach our 24/7 Hospital Emergency Desk at {hospital_helpline}. "
            "I have immediately alerted our authorized clinical care team with your conversation details so a clinician can follow up with you right away. "
            "(JeevanSetu cannot diagnose symptoms or recommend medications.)"
        )

    return SafetyCheckResult(
        triggered=True,
        matched_flags=matched,
        severity="CRITICAL",
        urgent_guidance_message=guidance,
    )
