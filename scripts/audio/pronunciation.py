"""How a few written terms are SPOKEN, applied only to the text handed to Kokoro (never to the lesson text, its hash or its sentences).

Kokoro reads these capitals as words: FAQ as "fack", ROI as "roy", "9 AM" as the word "am", VA as "vah". Dotted letters ("F.A.Q") are
read as letter names, and each rule keeps one whitespace word as one word, so the word timings the app follows still line up.
"""
import re

RULES = [
    (re.compile(r"\bFAQ(s|'s)?(?=\b|$)"), lambda m: "F.A.Q" + ("'s" if m.group(1) else "")),
    (re.compile(r"\bROI\b"), "R.O.I"),
    # Only a clock time ("9 AM", "7:30 AM", "9AM"): a bare AM is left alone (ids such as AM-12 are read as they are).
    (re.compile(r"(?<=\d)(\s*)AM\b(?!-)"), r"\1A.M"),
    (re.compile(r"\bVA(s)?\b"), lambda m: "V.A" + ("'s" if m.group(1) else "")),
    # Data Analytics and Business Intelligence with AI (2026-11-19): Kokoro reads BI as "by", MAE as "mee", IQR as "icker", CAC as "cack", SUMIF as "soomif".
    (re.compile(r"\bBI\b"), "B.I"),
    (re.compile(r"\bMAE\b"), "M.A.E"),
    (re.compile(r"\bMAPE\b"), "M.A.P.E"),
    (re.compile(r"\bIQR(s)?\b"), lambda m: "I.Q.R" + ("'s" if m.group(1) else "")),
    (re.compile(r"\bCAC\b"), "C.A.C"),
    (re.compile(r"\bAOV\b"), "A.O.V"),
    (re.compile(r"\bAA\b"), "A.A"),
    (re.compile(r"\bSUMIF(S?)\b"), r"SUM-IF\1"),
    (re.compile(r"\bAVERAGEIF(S?)\b"), r"AVERAGE-IF\1"),
    (re.compile(r"\bCORREL\b"), "COR-REL"),
]


def for_speech(text: str) -> str:
    for pattern, replacement in RULES:
        text = pattern.sub(replacement, text)
    return text
