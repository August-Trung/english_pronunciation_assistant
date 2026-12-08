"""Schema & validation helpers bridging backend/app/worksheet_schema.py."""
from __future__ import annotations

import copy
import sys
from pathlib import Path
from typing import Any

_REPO_ROOT = Path(__file__).resolve().parent.parent
_BACKEND_APP = _REPO_ROOT / "backend" / "app"
if str(_BACKEND_APP) not in sys.path:
    sys.path.insert(0, str(_BACKEND_APP))

from worksheet_schema import normalise_provider_output, stage_schema  # noqa: E402

ALL_EXERCISE_TYPES = [
    "listen_and_circle",
    "listen_and_tick",
    "listen_and_tick_or_cross",
    "listen_and_match",
    "listen_and_number",
    "read_and_fill_in_the_blank",
    "read_and_circle",
    "read_and_match",
    "write_the_missing_word",
    "unscramble_words",
    "answer_the_question",
]

LISTENING_EXERCISE_TYPES = [t for t in ALL_EXERCISE_TYPES if t.startswith("listen_")]


def get_worksheet_schema_payload(exercise_types: list[str] | None = None) -> dict[str, Any]:
    """Return the strict FLUENT worksheet JSON schema for requested exercise types."""
    selected = exercise_types or LISTENING_EXERCISE_TYPES
    invalid = [t for t in selected if t not in ALL_EXERCISE_TYPES]
    if invalid:
        raise ValueError(
            f"Unknown exercise types: {invalid}. Valid types: {ALL_EXERCISE_TYPES}"
        )
    return {
        "selected_types": selected,
        "all_supported_types": ALL_EXERCISE_TYPES,
        "listening_types": LISTENING_EXERCISE_TYPES,
        "schema": stage_schema("generate", selected_types=selected),
    }


def validate_and_normalize_worksheet(draft: dict[str, Any]) -> dict[str, Any]:
    """Validate a draft worksheet dict and return normalized content + errors."""
    if not isinstance(draft, dict):
        return {"valid": False, "errors": ["Worksheet payload must be a JSON object."], "normalized": None}

    normalized = copy.deepcopy(draft)
    normalise_provider_output(normalized)

    errors: list[str] = []
    title = normalized.get("title")
    if not isinstance(title, str) or not title.strip():
        errors.append("Missing or empty 'title'.")

    exercises = normalized.get("exercises")
    if not isinstance(exercises, list) or not exercises:
        errors.append("Missing or empty 'exercises' array.")
        return {"valid": False, "errors": errors, "normalized": normalized}

    seen_ids: set[str] = set()
    for idx, ex in enumerate(exercises, start=1):
        prefix = f"exercises[{idx}]"
        if not isinstance(ex, dict):
            errors.append(f"{prefix}: must be an object.")
            continue

        ex_id = str(ex.get("id") or "").strip()
        if not ex_id:
            errors.append(f"{prefix}: missing 'id'.")
        elif ex_id in seen_ids:
            errors.append(f"{prefix}: duplicate id '{ex_id}'.")
        else:
            seen_ids.add(ex_id)

        kind = ex.get("type")
        if kind not in ALL_EXERCISE_TYPES:
            errors.append(f"{prefix}: unsupported type '{kind}'.")
            continue

        if not str(ex.get("instruction") or "").strip():
            errors.append(f"{prefix}: missing 'instruction'.")

        if kind.startswith("listen_") and kind != "listen_and_match":
            if not str(ex.get("audio_text") or "").strip():
                errors.append(f"{prefix} ({kind}): missing 'audio_text' for TTS playback.")

        if kind in {"listen_and_circle", "listen_and_tick", "read_and_fill_in_the_blank", "answer_the_question"}:
            options = ex.get("options")
            ans = ex.get("correct_answer")
            if not str(ex.get("question_text") or "").strip():
                errors.append(f"{prefix} ({kind}): missing 'question_text'.")
            if not isinstance(options, list) or len(options) < 2:
                errors.append(f"{prefix} ({kind}): 'options' must have at least 2 choices.")
            elif ans not in options:
                errors.append(f"{prefix} ({kind}): 'correct_answer' ({ans!r}) must match one of 'options'.")

        if kind == "listen_and_tick_or_cross":
            if not str(ex.get("question_text") or "").strip():
                errors.append(f"{prefix}: missing 'question_text'.")
            if ex.get("correct_answer") not in {"tick", "cross"}:
                errors.append(f"{prefix}: 'correct_answer' must be 'tick' or 'cross'.")

        if kind in {"listen_and_match", "read_and_match"}:
            matches = ex.get("matches")
            if not isinstance(matches, list) or len(matches) < 2:
                errors.append(f"{prefix} ({kind}): 'matches' must contain at least 2 pairs.")
            else:
                for m_idx, pair in enumerate(matches, start=1):
                    if not isinstance(pair, dict) or not str(pair.get("left") or "").strip() or not str(pair.get("right") or "").strip():
                        errors.append(f"{prefix}.matches[{m_idx}]: requires non-empty 'left' and 'right'.")
                    if kind == "listen_and_match" and not str(pair.get("audio_text") or "").strip():
                        errors.append(f"{prefix}.matches[{m_idx}]: 'listen_and_match' requires 'audio_text'.")

        if kind == "listen_and_number":
            ans = ex.get("correct_answer")
            if not isinstance(ans, list) or len(ans) < 2:
                errors.append(f"{prefix}: 'listen_and_number' requires 'correct_answer' as an ordered list of >=2 strings.")

        if kind == "write_the_missing_word":
            if not str(ex.get("question_text") or "").strip() or not str(ex.get("correct_answer") or "").strip():
                errors.append(f"{prefix}: requires 'question_text' and 'correct_answer'.")

        if kind == "unscramble_words":
            if not str(ex.get("correct_answer") or "").strip():
                errors.append(f"{prefix}: requires 'correct_answer' sentence.")

        if kind == "read_and_circle":
            if not str(ex.get("passage_text") or "").strip():
                errors.append(f"{prefix}: requires 'passage_text'.")
            questions = ex.get("questions")
            if not isinstance(questions, list) or not questions:
                errors.append(f"{prefix}: requires non-empty 'questions' array.")

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "exercise_count": len(exercises),
        "normalized": normalized,
    }
