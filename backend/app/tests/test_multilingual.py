"""Focused tests for multilingual support, opt-out handling, and safe clinical fallback."""

from __future__ import annotations

from app.agents.classifier import classify_patient_message
from app.agents.i18n import (
    detect_message_language,
    is_opt_out_message,
    normalize_language_code,
    render_emergency_guidance,
    render_opt_out_ack,
    render_outreach_message,
)
from app.agents.safety import evaluate_clinical_safety


def test_language_normalization_and_safe_fallback() -> None:
    assert normalize_language_code("en-IN") == "en"
    assert normalize_language_code("Hindi") == "hi"
    assert normalize_language_code("हिन्दी") == "hi"
    assert normalize_language_code("hinglish") == "hi-latn"
    assert normalize_language_code("Telugu") == "te"
    assert normalize_language_code("ಕನ್ನಡ") == "kn"
    assert normalize_language_code("Tamil") == "ta"
    assert normalize_language_code("Bengali") == "bn"
    assert normalize_language_code("Marathi") == "mr"
    assert normalize_language_code("unsupported-xx") == "en"
    assert normalize_language_code(None) == "en"


def test_script_detection_across_supported_languages() -> None:
    assert detect_message_language("कल दोपहर अपॉइंटमेंट चाहिए").language == "hi"
    assert detect_message_language("రేపు మధ్యాహ్నం అపాయింట్‌మెంట్ కావాలి").language == "te"
    assert detect_message_language("ನಾಳೆ ಮಧ್ಯಾಹ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬೇಕು").language == "kn"
    assert detect_message_language("நாளை மதியம் சந்திப்பு வேண்டும்").language == "ta"
    assert detect_message_language("আগামীকাল বিকেলে অ্যাপয়েন্টমেন্ট চাই").language == "bn"
    assert detect_message_language("मला उद्या संदेश थांबवा").language == "mr"
    assert detect_message_language("Kal dopahar slot chahiye mujhe").language == "hi-latn"
    # Latin text with no Hinglish markers honors explicit patient preference fallback
    res = detect_message_language("Option 1", fallback_language="te")
    assert res.language == "te"
    assert res.source == "patient_preference_fallback"


def test_opt_out_across_all_eight_languages() -> None:
    for phrase in [
        "STOP",
        "opt out",
        "बंद",
        "रोकें",
        "band karo",
        "ఆపండి",
        "వద్దు",
        "ನಿಲ್ಲಿಸಿ",
        "ಬೇಡ",
        "நிறுத்து",
        "বন্ধ",
        "थांबवा",
        "नको",
    ]:
        assert is_opt_out_message(phrase), f"Failed opt-out detection for: {phrase}"

    assert not is_opt_out_message("I prefer tomorrow afternoon")
    for lang in ("en", "hi", "hi-latn", "te", "kn", "ta", "bn", "mr"):
        assert len(render_opt_out_ack(lang)) > 20


def test_localized_routine_outreach_preserves_english_baseline() -> None:
    en_msg = render_outreach_message(
        scenario="MISSED_APPOINTMENT",
        first_name="Arjun",
        hospital_name="Sahyadri Care Institute",
        task_title="Day-7 Cardiology Follow-Up",
        language="en",
    )
    assert "Namaste Arjun, this is JeevanSetu Care Coordination on behalf of Sahyadri Care Institute." in en_msg

    hi_msg = render_outreach_message(
        scenario="MISSED_APPOINTMENT",
        first_name="Arjun",
        hospital_name="Sahyadri Care Institute",
        task_title="Day-7 Cardiology Follow-Up",
        language="hi",
    )
    assert "नमस्ते Arjun" in hi_msg

    te_msg = render_outreach_message(
        scenario="MISSED_APPOINTMENT",
        first_name="Arjun",
        hospital_name="Sahyadri Care Institute",
        task_title="Day-7 Cardiology Follow-Up",
        language="te",
    )
    assert "నమస్కారం Arjun" in te_msg

    kn_msg = render_outreach_message(
        scenario="MISSED_APPOINTMENT",
        first_name="Arjun",
        hospital_name="Sahyadri Care Institute",
        task_title="Day-7 Cardiology Follow-Up",
        language="kn",
    )
    assert "ನಮಸ್ಕಾರ Arjun" in kn_msg


def test_hindi_and_telugu_routine_barrier_classification() -> None:
    hi_avail = classify_patient_message("कल दोपहर मेरा काम है, स्लॉट बदलना है")
    assert hi_avail.barrier_category == "AVAILABILITY"
    assert hi_avail.preferred_time_of_day == "afternoon"

    hi_fin = classify_patient_message("जांच का खर्च बहुत ज्यादा है")
    assert hi_fin.barrier_category == "FINANCIAL"

    te_avail = classify_patient_message("రేపు మధ్యాహ్నం అపాయింట్‌మెంట్ మార్చగలరా?")
    assert te_avail.barrier_category == "AVAILABILITY"
    assert te_avail.preferred_time_of_day == "afternoon"

    te_fin = classify_patient_message("ఈ పరీక్ష ఖర్చు కట్టలేను")
    assert te_fin.barrier_category == "FINANCIAL"

    te_human = classify_patient_message("డాక్టర్ తో మాట్లాడాలి")
    assert te_human.barrier_category == "HUMAN_REQUEST"


def test_emergency_guidance_always_includes_108_112_and_english_disclaimer() -> None:
    for lang in ("en", "hi", "te", "kn", "ta", "bn", "mr"):
        msg = render_emergency_guidance(language=lang, hospital_helpline="+91-80-4000-1080")
        assert "108 / 112" in msg
        assert "+91-80-4000-1080" in msg
        assert "diagnos" in msg.lower()

    # English safety result carries explicit non-validation notice
    safe = evaluate_clinical_safety("I have chest pain", language="te")
    assert safe.triggered is True
    assert safe.severity == "CRITICAL"
    assert "not_clinically_validated" in safe.validation_notice
    assert "IMPORTANT — URGENT CARE GUIDANCE" in (safe.urgent_guidance_message or "")
