"""Multilingual patient barrier classifier and structured preference extractor."""

from __future__ import annotations

import re
from dataclasses import dataclass

FINANCIAL_RE = re.compile(
    r"\b(afford|cost|expensive|money|fee|fees|bill|billing|price|budget|financial|paise|paisa|kharcha|mehenga|mehnga|charity|subsidy|insurance|ayushman|installment|cannot\s*pay|can'?t\s*pay|no\s*funds|out\s*of\s*pocket)\b",
    re.I,
)
AVAILABILITY_RE = re.compile(
    r"\b(reschedule|another\s*day|different\s*time|busy|work|office|shift|timing|schedule|slot|missed|couldn'?t\s*come|could\s*not\s*come|travel(ling)?|out\s*of\s*town|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|morning|afternoon|evening|samay|waqt|kaam|chutti)\b",
    re.I,
)
TRANSPORT_RE = re.compile(
    r"\b(transport|cab|auto|bus|ride|commute|distance|far\s*away|nobody\s*to\s*bring|no\s*one\s*to\s*bring|mobility|wheelchair|gaadi|aane\s*jaane)\b",
    re.I,
)
UNDERSTANDING_RE = re.compile(
    r"\b(confus(ed|ing)|don'?t\s*understand|do\s*not\s*understand|instructions|fasting|how\s*to\s*prepare|samajh\s*nahi|unclear|which\s*test)\b",
    re.I,
)
HUMAN_RE = re.compile(
    r"\b(human|nurse|doctor|coordinator|call\s*me|speak\s*to\s*someone|real\s*person|staff|baat\s*karni)\b",
    re.I,
)
CONFIRM_RE = re.compile(
    r"\b(yes|yeah|yep|confirm|confirmed|book\s*it|proceed|ok|okay|sounds\s*good|works\s*for\s*me|option\s*[123]|slot\s*[123]|haan|ha|theek\s*hai|kar\s*dijiye)\b",
    re.I,
)
SLOT_INDEX_RE = re.compile(r"\b(?:option|slot|#)?\s*([123])\b", re.I)


# Focused Devanagari (Hindi) and Telugu routine barrier hints (non-clinical only)
_HI_TE_FINANCIAL = (
    "खर्च", "पैसे", "पैसा", "महंगा", "फीस", "बिल", "बीमा", "आर्थिक",
    "ఖర్చు", "డబ్బు", "డబ్బులు", "ధర", "బిల్", "ఆర్థిక", "ఇన్సూరెన్స్",
)
_HI_TE_AVAILABILITY = (
    "समय", "कल", "काम", "ऑफिस", "स्लॉट", "दोपहर", "सुबह", "शाम", "तारीख", "बदल", "अपॉइंटमेंट",
    "సమయం", "రేపు", "పని", "ఆఫీస్", "స్లాట్", "మధ్యాహ్నం", "ఉదయం", "సాయంత్రం", "అపాయింట్‌మెంట్", "అపాయింట్మెంట్", "మార్చ",
)
_HI_TE_TRANSPORT = (
    "गाड़ी", "बस", "ऑटो", "यात्रा", "आने जाने", "दूरी",
    "వాహనం", "బస్సు", "ఆటో", "ప్రయాణం", "దూరం",
)
_HI_TE_HUMAN = (
    "डॉक्टर से बात", "नर्स", "स्टाफ", "इंसान", "कॉल करें", "कोऑर्डिनेटर",
    "డాక్టర్", "నర్స్", "సిబ్బంది", "కాల్ చేయండి", "మాట్లాడాలి",
)
_HI_TE_CONFIRM = (
    "हाँ", "हां", "ठीक है", "पक्का", "बुक कर",
    "అవును", "సరే", "బుక్ చేయండి", "ఓకే",
)


@dataclass(slots=True)
class BarrierAnalysis:
    barrier_category: str  # FINANCIAL | AVAILABILITY | TRANSPORT | UNDERSTANDING | HUMAN_REQUEST | CONFIRMATION | OTHER
    confidence: float
    selected_slot_index: int | None
    preferred_time_of_day: str | None
    summary: str


def classify_patient_message(message_text: str, *, awaiting_slot_selection: bool = False) -> BarrierAnalysis:
    text = message_text.strip()
    slot_match = SLOT_INDEX_RE.search(text)
    selected_slot = int(slot_match.group(1)) if slot_match else None

    preferred_tod: str | None = None
    lower = text.lower()
    if any(w in lower for w in ("morning", "subah", "सुबह", "ఉదయం", "10", "9", "11")):
        preferred_tod = "morning"
    elif any(w in lower for w in ("afternoon", "dopahar", "दोपहर", "మధ్యాహ్నం", "2", "3", "4")):
        preferred_tod = "afternoon"
    elif any(w in lower for w in ("evening", "shaam", "शाम", "సాయంత్రం", "5", "6")):
        preferred_tod = "evening"

    if awaiting_slot_selection and (
        selected_slot is not None or CONFIRM_RE.search(text) or any(tok in text for tok in _HI_TE_CONFIRM)
    ):
        return BarrierAnalysis(
            barrier_category="CONFIRMATION",
            confidence=0.95,
            selected_slot_index=selected_slot or 1,
            preferred_time_of_day=preferred_tod,
            summary=f"Patient selected reschedule slot option {selected_slot or 1}.",
        )

    if FINANCIAL_RE.search(text) or any(tok in text for tok in _HI_TE_FINANCIAL):
        return BarrierAnalysis(
            barrier_category="FINANCIAL",
            confidence=0.92,
            selected_slot_index=None,
            preferred_time_of_day=None,
            summary="Patient reported financial/affordability barrier for completing prescribed care.",
        )

    if AVAILABILITY_RE.search(text) or any(tok in text for tok in _HI_TE_AVAILABILITY):
        return BarrierAnalysis(
            barrier_category="AVAILABILITY",
            confidence=0.90,
            selected_slot_index=selected_slot,
            preferred_time_of_day=preferred_tod,
            summary="Patient reported scheduling/availability conflict and needs alternative appointment slots.",
        )

    if TRANSPORT_RE.search(text) or any(tok in text for tok in _HI_TE_TRANSPORT):
        return BarrierAnalysis(
            barrier_category="TRANSPORT",
            confidence=0.88,
            selected_slot_index=None,
            preferred_time_of_day=preferred_tod,
            summary="Patient reported transportation or mobility difficulty reaching the hospital.",
        )

    if UNDERSTANDING_RE.search(text):
        return BarrierAnalysis(
            barrier_category="UNDERSTANDING",
            confidence=0.85,
            selected_slot_index=None,
            preferred_time_of_day=None,
            summary="Patient needs clarification on discharge or diagnostic preparation instructions.",
        )

    if HUMAN_RE.search(text) or any(tok in text for tok in _HI_TE_HUMAN):
        return BarrierAnalysis(
            barrier_category="HUMAN_REQUEST",
            confidence=0.90,
            selected_slot_index=None,
            preferred_time_of_day=None,
            summary="Patient explicitly requested direct communication with hospital staff.",
        )

    if CONFIRM_RE.search(text) or any(tok in text for tok in _HI_TE_CONFIRM):
        return BarrierAnalysis(
            barrier_category="CONFIRMATION",
            confidence=0.80,
            selected_slot_index=selected_slot,
            preferred_time_of_day=preferred_tod,
            summary="Patient confirmed willingness to proceed with coordinated care.",
        )

    return BarrierAnalysis(
        barrier_category="OTHER",
        confidence=0.60,
        selected_slot_index=selected_slot,
        preferred_time_of_day=preferred_tod,
        summary="Patient shared additional context requiring care coordinator review.",
    )
