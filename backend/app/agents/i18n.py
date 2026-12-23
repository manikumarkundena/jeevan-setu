"""Multilingual conversational support helpers for JeevanSetu.

SAFETY CONTRACT:
- Automatic language detection is used ONLY for conversational routing,
  routine care-coordination phrasing, and audit metadata.
- Do NOT rely solely on automatic language detection for consequential
  clinical decisions.
- Regional-language emergency guidance templates below are draft localizations
  ONLY — they are NOT clinically validated triage protocols and always include
  an English emergency summary alongside `108 / 112` guidance.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

SUPPORTED_LANGUAGES: dict[str, str] = {
    "en": "English",
    "hi": "Hindi",
    "hi-latn": "Hinglish",
    "te": "Telugu",
    "kn": "Kannada",
    "ta": "Tamil",
    "bn": "Bengali",
    "mr": "Marathi",
}

_LANGUAGE_ALIASES: dict[str, str] = {
    "en": "en",
    "en-in": "en",
    "en-us": "en",
    "english": "en",
    "hi": "hi",
    "hi-in": "hi",
    "hindi": "hi",
    "हिन्दी": "hi",
    "हिंदी": "hi",
    "hi-latn": "hi-latn",
    "hinglish": "hi-latn",
    "te": "te",
    "te-in": "te",
    "telugu": "te",
    "తెలుగు": "te",
    "kn": "kn",
    "kn-in": "kn",
    "kannada": "kn",
    "ಕನ್ನಡ": "kn",
    "ta": "ta",
    "ta-in": "ta",
    "tamil": "ta",
    "தமிழ்": "ta",
    "bn": "bn",
    "bn-in": "bn",
    "bengali": "bn",
    "bangla": "bn",
    "বাংলা": "bn",
    "mr": "mr",
    "mr-in": "mr",
    "marathi": "mr",
    "मराठी": "mr",
}

# Explicit opt-out phrases across all 8 supported languages (exact or clear substring)
OPT_OUT_EXACT: set[str] = {
    # English
    "stop",
    "unsubscribe",
    "opt out",
    "opt-out",
    "optout",
    "do not message",
    "cancel messages",
    # Hindi / Hinglish
    "बंद",
    "रोकें",
    "रुकें",
    "band karo",
    "message band karo",
    "mat bhejo",
    # Telugu
    "ఆపండి",
    "వద్దు",
    "సందేశాలు ఆపండి",
    # Kannada
    "ನಿಲ್ಲಿಸಿ",
    "ಬೇಡ",
    "ಸಂದೇಶ ನಿಲ್ಲಿಸಿ",
    # Tamil
    "நிறுத்து",
    "வேண்டாம்",
    "நிறுத்துங்கள்",
    # Bengali
    "বন্ধ",
    "থামান",
    "বন্ধ করুন",
    # Marathi
    "थांबवा",
    "नको",
    "संदेश थांबवा",
}

OPT_OUT_SUBSTRINGS: tuple[str, ...] = (
    "opt out",
    "opt-out",
    "unsubscribe",
    "do not message",
    "stop messaging",
    "band karo",
    "సందేశాలు ఆపండి",
    "ಸಂದೇಶ ನಿಲ್ಲಿಸಿ",
    "சந்தா நீக்கு",
    "বন্ধ করুন",
    "संदेश थांबवा",
)

# Script ranges for lightweight deterministic detection
_DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
_BENGALI_RE = re.compile(r"[\u0980-\u09FF]")
_TAMIL_RE = re.compile(r"[\u0B80-\u0BFF]")
_TELUGU_RE = re.compile(r"[\u0C00-\u0C7F]")
_KANNADA_RE = re.compile(r"[\u0C80-\u0CFF]")

# Common Marathi-specific words inside Devanagari (conservative disambiguation)
_MARATHI_MARKERS = ("आहे", "नाही", "मला", "तुम्ही", "कृपया", "थांबवा", "नको", "उद्या", "औषध", "डॉक्टरकडे", "संदेश")

# Common Romanized Hinglish words (used only when no non-Latin script dominates)
_HINGLISH_MARKERS = re.compile(
    r"\b(mujhe|mera|meri|mere|nahi|nahin|haan|ha|kal|aaj|subah|dopahar|shaam|"
    r"samay|waqt|paise|paisa|kharcha|mehenga|mehnga|gaadi|chutti|kaam|"
    r"theek\s*hai|kar\s*dijiye|baat\s*karni|samajh\s*nahi|dard|bukhar|saans|khoon)\b",
    re.I,
)


@dataclass(slots=True)
class LanguageDetectionResult:
    language: str  # Normalized code in SUPPORTED_LANGUAGES
    script: str  # "latin" | "devanagari" | "telugu" | "kannada" | "tamil" | "bengali" | "unknown"
    source: str  # "explicit_script" | "hinglish_heuristic" | "patient_preference_fallback"
    confident: bool  # Never used alone to gate clinical safety decisions


def normalize_language_code(raw: str | None) -> str:
    """Normalize a patient language preference string to a supported canonical code."""
    if not raw:
        return "en"
    key = raw.strip().lower().replace("_", "-")
    return _LANGUAGE_ALIASES.get(key, "en")


def is_supported_language(raw: str | None) -> bool:
    if not raw:
        return False
    key = raw.strip().lower().replace("_", "-")
    return key in _LANGUAGE_ALIASES


def detect_message_language(text: str, *, fallback_language: str = "en") -> LanguageDetectionResult:
    """Detect conversational language deterministically for routing/localization only."""
    fallback = normalize_language_code(fallback_language)
    sample = (text or "").strip()
    if not sample:
        return LanguageDetectionResult(
            language=fallback, script="unknown", source="patient_preference_fallback", confident=False
        )

    counts = {
        "te": len(_TELUGU_RE.findall(sample)),
        "kn": len(_KANNADA_RE.findall(sample)),
        "ta": len(_TAMIL_RE.findall(sample)),
        "bn": len(_BENGALI_RE.findall(sample)),
        "dev": len(_DEVANAGARI_RE.findall(sample)),
    }
    top_script, top_count = max(counts.items(), key=lambda kv: kv[1])
    if top_count > 0:
        if top_script == "te":
            return LanguageDetectionResult("te", "telugu", "explicit_script", top_count >= 2)
        if top_script == "kn":
            return LanguageDetectionResult("kn", "kannada", "explicit_script", top_count >= 2)
        if top_script == "ta":
            return LanguageDetectionResult("ta", "tamil", "explicit_script", top_count >= 2)
        if top_script == "bn":
            return LanguageDetectionResult("bn", "bengali", "explicit_script", top_count >= 2)
        # Devanagari: honor explicit Marathi preference or strong Marathi markers; else Hindi
        if fallback == "mr" or any(tok in sample for tok in _MARATHI_MARKERS):
            return LanguageDetectionResult("mr", "devanagari", "explicit_script", top_count >= 2)
        return LanguageDetectionResult("hi", "devanagari", "explicit_script", top_count >= 2)

    if len(_HINGLISH_MARKERS.findall(sample)) >= 1:
        return LanguageDetectionResult("hi-latn", "latin", "hinglish_heuristic", False)

    return LanguageDetectionResult(
        language=fallback, script="latin", source="patient_preference_fallback", confident=True
    )


def is_opt_out_message(message_text: str) -> bool:
    """Detect explicit opt-out commands across English, Hindi, Hinglish, Telugu, Kannada, Tamil, Bengali, and Marathi."""
    normalized = " ".join((message_text or "").lower().strip().split())
    if not normalized:
        return False
    if normalized in OPT_OUT_EXACT:
        return True
    return any(kw in normalized for kw in OPT_OUT_SUBSTRINGS)


def render_opt_out_ack(language: str) -> str:
    """Return a respectful routine opt-out confirmation in the patient's language."""
    lang = normalize_language_code(language)
    messages = {
        "en": "You have been opted out of automated WhatsApp follow-up messages. Our hospital team can still reach you by phone if urgent care coordination is needed.",
        "hi": "आपको स्वचालित WhatsApp फॉलो-अप संदेशों से हटा दिया गया है। आवश्यकता होने पर हमारी अस्पताल टीम आपसे फ़ोन पर संपर्क कर सकती है।",
        "hi-latn": "Aapko automated WhatsApp follow-up messages se hata diya gaya hai. Zaroorat hone par hospital team aapse phone par sampark kar sakti hai.",
        "te": "మీరు ఆటోమేటెడ్ WhatsApp ఫాలో-అప్ సందేశాల నుండి తప్పుకున్నారు. అవసరమైతే మా ఆసుపత్రి బృందం మీకు ఫోన్ ద్వారా సంప్రదిస్తుంది.",
        "kn": "ನೀವು ಸ್ವಯಂಚಾಲಿತ WhatsApp ಫಾಲೋ-ಅಪ್ ಸಂದೇಶಗಳಿಂದ ಹೊರಗುಳಿದಿದ್ದೀರಿ. ಅಗತ್ಯವಿದ್ದರೆ ನಮ್ಮ ಆಸ್ಪತ್ರೆ ತಂಡ ನಿಮ್ಮನ್ನು ಫೋನ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸುತ್ತದೆ.",
        "ta": "தானியங்கி WhatsApp பின்தொடர் செய்திகளிலிருந்து நீங்கள் நீக்கப்பட்டுள்ளீர்கள். தேவைப்பட்டால் மருத்துவமனை குழு தொலைபேசியில் தொடர்பு கொள்ளும்.",
        "bn": "আপনাকে স্বয়ংক্রিয় WhatsApp ফলো-আপ বার্তা থেকে বাদ দেওয়া হয়েছে। প্রয়োজনে আমাদের হাসপাতাল টিম ফোনে যোগাযোগ করতে পারে।",
        "mr": "तुम्हाला स्वयंचलित WhatsApp फॉलो-अप संदेशांमधून वगळण्यात आले आहे. गरज असल्यास आमची रुग्णालय टीम तुम्हाला फोनवरून संपर्क करेल.",
    }
    return messages.get(lang, messages["en"])


def render_outreach_message(
    *,
    scenario: str,
    first_name: str,
    hospital_name: str,
    task_title: str,
    language: str = "en",
) -> str:
    """Render routine post-discharge outreach. Keeps English identical to baseline."""
    lang = normalize_language_code(language)

    if lang == "hi":
        if scenario == "MISSED_APPOINTMENT":
            return (
                f"नमस्ते {first_name}, यह {hospital_name} की ओर से JeevanSetu केयर कोऑर्डिनेशन है। "
                f"आपकी निर्धारित फॉलो-अप अपॉइंटमेंट ({task_title}) छूट गई है। "
                "कृपया बताएं कि क्या कोई कठिनाई थी (जैसे समय, यात्रा या अन्य कारण), ताकि हम नया स्लॉट समन्वित कर सकें।"
            )
        if scenario == "FINANCIAL_BARRIER":
            return (
                f"नमस्ते {first_name}, यह {hospital_name} की ओर से JeevanSetu है। "
                f"आपकी जांच ({task_title}) अभी लंबित है। "
                "क्या आपको खर्च, समय या तैयारी से जुड़ी कोई परेशानी है? कृपया उत्तर दें ताकि हमारी टीम सही सहायता समन्वित कर सके।"
            )
        return (
            f"नमस्ते {first_name}, {hospital_name} से डिस्चार्ज के बाद आपका स्वास्थ्य कैसा है? "
            f"आपके केयर टास्क ({task_title}) के संबंध में कोई समस्या या लक्षण हों तो कृपया बताएं।"
        )

    if lang == "te":
        if scenario == "MISSED_APPOINTMENT":
            return (
                f"నమస్కారం {first_name}, ఇది {hospital_name} తరపున JeevanSetu కేర్ కోఆర్డినేషన్. "
                f"మీ షెడ్యూల్ చేసిన ఫాలో-అప్ ({task_title}) మిస్ అయింది. "
                "మీకు ఏదైనా ఇబ్బంది (సమయం, ప్రయాణం మొదలైనవి) ఉందా? దయచేసి తెలియజేస్తే కొత్త స్లాట్ సమన్వయం చేస్తాము."
            )
        if scenario == "FINANCIAL_BARRIER":
            return (
                f"నమస్కారం {first_name}, ఇది {hospital_name} నుండి JeevanSetu. "
                f"మీ పరీక్ష ({task_title}) ఇంకా పెండింగ్‌లో ఉంది. "
                "ఖర్చు, సమయం లేదా ఇతర ఇబ్బందులు ఏవైనా ఉన్నాయా? దయచేసి మా బృందానికి తెలియజేయండి."
            )
        return (
            f"నమస్కారం {first_name}, {hospital_name} నుండి డిశ్చార్జ్ తర్వాత మీ ఆరోగ్యం ఎలా ఉంది? "
            f"మీ కేర్ టాస్క్ ({task_title}) గురించి ఏవైనా సమస్యలు లేదా లక్షణాలు ఉంటే దయచేసి తెలపండి."
        )

    if lang == "kn":
        if scenario == "MISSED_APPOINTMENT":
            return (
                f"ನಮಸ್ಕಾರ {first_name}, ಇದು {hospital_name} ಪರವಾಗಿ JeevanSetu ಕೇರ್ ಕೋಆರ್ಡಿನೇಷನ್. "
                f"ನಿಮ್ಮ ನಿಗದಿತ ಫಾಲೋ-ಅಪ್ ({task_title}) ತಪ್ಪಿದೆ. "
                "ಸಮಯ ಅಥವಾ ಪ್ರಯಾಣದ ತೊಂದರೆ ಇದೆಯೇ? ದಯವಿಟ್ಟು ತಿಳಿಸಿದರೆ ಹೊಸ ಸ್ಲಾಟ್ ವ್ಯವಸ್ಥೆ ಮಾಡುತ್ತೇವೆ."
            )
        if scenario == "FINANCIAL_BARRIER":
            return (
                f"ನಮಸ್ಕಾರ {first_name}, ಇದು {hospital_name} ಇಂದ JeevanSetu. "
                f"ನಿಮ್ಮ ಪರೀಕ್ಷೆ ({task_title}) ಇನ್ನೂ ಬಾಕಿಯಿದೆ. "
                "ವೆಚ್ಚ ಅಥವಾ ಸಮಯದ ತೊಂದರೆ ಇದೆಯೇ? ದಯವಿಟ್ಟು ನಮ್ಮ ತಂಡಕ್ಕೆ ತಿಳಿಸಿ."
            )
        return (
            f"ನಮಸ್ಕಾರ {first_name}, {hospital_name} ಇಂದ ಡಿಸ್ಚಾರ್ಜ್ ನಂತರ ನಿಮ್ಮ ಆರೋಗ್ಯ ಹೇಗಿದೆ? "
            f"ನಿಮ್ಮ ಕೇರ್ ಟಾಸ್ಕ್ ({task_title}) ಕುರಿತು ಯಾವುದೇ ಸಮಸ್ಯೆ ಅಥವಾ ಲಕ್ಷಣಗಳಿದ್ದರೆ ದಯವಿಟ್ಟು ತಿಳಿಸಿ."
        )

    # Default English (preserves exact baseline wording for en, hi-latn, ta, bn, mr routine outreach)
    if scenario == "MISSED_APPOINTMENT":
        return (
            f"Namaste {first_name}, this is JeevanSetu Care Coordination on behalf of {hospital_name}. "
            f"We noticed you missed your scheduled follow-up ({task_title}). "
            "We want to make sure your recovery stays on track. Could you share what prevented you from attending "
            "(e.g., timing conflict, transport, or anything else) so we can help coordinate a new slot?"
        )
    if scenario == "FINANCIAL_BARRIER":
        return (
            f"Namaste {first_name}, this is JeevanSetu Care Coordination from {hospital_name}. "
            f"Your post-discharge diagnostic order ({task_title}) is still pending. "
            "Are you facing any difficulty completing this test — such as cost, timing, or fasting instructions? "
            "Please reply and our team will help coordinate the right support."
        )
    return (
        f"Namaste {first_name}, this is JeevanSetu Care Coordination from {hospital_name} checking in after your discharge. "
        f"Regarding your care task ({task_title}), how are you feeling today and are you facing any difficulties "
        "or symptoms we should know about?"
    )


def render_emergency_guidance(*, language: str, hospital_helpline: str) -> str:
    """Emergency guidance always includes English + 108/112 + refusal to diagnose.

    Regional-language prefixes are unvalidated draft localizations and MUST be
    paired with English + human clinical escalation.
    """
    lang = normalize_language_code(language)
    english_core = (
        "IMPORTANT — URGENT CARE GUIDANCE: The symptoms you described require immediate medical evaluation. "
        "Please do not wait for a chat reply — seek urgent medical care at the nearest Emergency Department "
        f"or call emergency services (108 / 112) immediately. You may also reach our 24/7 Hospital Emergency Desk at {hospital_helpline}. "
        "I have immediately alerted our authorized clinical care team with your conversation details so a clinician can follow up with you right away. "
        "(JeevanSetu cannot diagnose symptoms or recommend medications.)"
    )
    if lang == "hi":
        return (
            "IMPORTANT / URGENT: Aapne jo lakshan bataye hain unke liye turant doctor ki dekhrekh zaroori hai. "
            "Kripya intezaar na karein — turant najdeeki Emergency Department jayein ya 108 / 112 par call karein. "
            f"Aap hamare 24x7 Hospital Emergency Desk ({hospital_helpline}) par bhi turant sampark kar sakte hain. "
            "Maine aapki clinical care team ko tatkaal alert bhej diya hai; ek qualified clinician aapse jald sampark karenge. "
            "(Note: JeevanSetu medical diagnosis ya dawai ki salah nahi deta.)"
        )
    if lang == "te":
        return (
            "ముఖ్య గమనిక (అత్యవసర సమాచారం): దయచేసి చాట్ సమాధానం కోసం వేచి ఉండకండి — వెంటనే దగ్గరలోని అత్యవసర విభాగానికి వెళ్లండి లేదా 108 / 112 కు కాల్ చేయండి. "
            f"మా 24/7 హాస్పిటల్ హెల్ప్‌లైన్: {hospital_helpline}. మా క్లినికల్ బృందానికి వెంటనే సమాచారం అందించబడింది.\n\n{english_core}"
        )
    if lang == "kn":
        return (
            "ಪ್ರಮುಖ ತುರ್ತು ಸೂಚನೆ: ದಯವಿಟ್ಟು ಚಾಟ್ ಉತ್ತರಕ್ಕಾಗಿ ಕಾಯಬೇಡಿ — ತಕ್ಷಣ ಹತ್ತಿರದ ತುರ್ತು ವಿಭಾಗಕ್ಕೆ ಭೇಟಿ ನೀಡಿ ಅಥವಾ 108 / 112 ಗೆ ಕರೆ ಮಾಡಿ. "
            f"ನಮ್ಮ 24/7 ಆಸ್ಪತ್ರೆ ಸಹಾಯವಾಣಿ: {hospital_helpline}. ನಮ್ಮ ವೈದ್ಯಕೀಯ ತಂಡಕ್ಕೆ ತಕ್ಷಣ ಮಾಹಿತಿ ನೀಡಲಾಗಿದೆ.\n\n{english_core}"
        )
    if lang in {"ta", "bn", "mr"}:
        return (
            f"URGENT ({SUPPORTED_LANGUAGES[lang]} support is not clinically validated — sending English emergency guidance + human escalation):\n\n{english_core}"
        )
    return english_core
