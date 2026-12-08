"""Zero-dependency Remote MCP (Streamable HTTP JSON-RPC 2.0) server for FLUENT educators."""
from __future__ import annotations

import base64
import copy
import io
import json
import zipfile
from pathlib import Path
from typing import Any, Callable
from xml.etree import ElementTree

from fastapi import HTTPException

try:
    from .picture_storage import PictureStorageError, store_picture_bytes
    from .worksheet_schema import normalise_provider_output, stage_schema
except ImportError:
    from picture_storage import PictureStorageError, store_picture_bytes
    from worksheet_schema import normalise_provider_output, stage_schema

PROTOCOL_VERSION = "2024-11-05"
MAX_DOC_BYTES = 10 * 1024 * 1024
MAX_DOC_CHARS = 48000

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

TOOL_DEFINITIONS: list[dict[str, Any]] = [
    {
        "name": "fluent_whoami",
        "description": "Check authenticated FLUENT educator identity from the Bearer token.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "fluent_get_worksheet_schema",
        "description": "Return FLUENT's strict worksheet JSON schema (defaults to the 5 listening exercise types).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "exercise_types": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Optional subset of exercise types.",
                }
            },
        },
    },
    {
        "name": "fluent_validate_worksheet",
        "description": "Validate and normalize a draft worksheet JSON before publishing.",
        "inputSchema": {
            "type": "object",
            "properties": {"worksheet_json": {"type": "object"}},
            "required": ["worksheet_json"],
        },
    },
    {
        "name": "fluent_extract_document_base64",
        "description": "Extract readable text from a base64-encoded .pdf, .docx, .txt, or .md file.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "filename": {"type": "string"},
                "data_base64": {"type": "string"},
            },
            "required": ["filename", "data_base64"],
        },
    },
    {
        "name": "fluent_upload_image",
        "description": "Upload a teacher's local or agent-generated image (base64 or data URL) to permanent FLUENT storage and return its public image_url.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "image_base64": {"type": "string"},
                "filename": {"type": "string"},
            },
            "required": ["image_base64"],
        },
    },
    {
        "name": "fluent_list_classes",
        "description": "List classrooms owned by the authenticated educator.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "fluent_create_assignment",
        "description": "Publish a validated assignment (worksheet/listening, picture, sentence, or speaking) to a classroom.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "class_id": {"type": "integer"},
                "title": {"type": "string"},
                "topic_sentence": {"type": "string"},
                "assignment_type": {"type": "string", "default": "worksheet"},
                "due_date": {"type": "string", "default": ""},
                "image_url": {"type": "string", "default": ""},
                "content_json": {"type": ["object", "string"]},
            },
            "required": ["class_id", "title", "topic_sentence"],
        },
    },
    {
        "name": "fluent_create_flashcard_deck",
        "description": "Create a vocabulary flashcard deck.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "topic": {"type": "string"},
                "difficulty": {"type": "string", "default": "beginner"},
                "cards": {"type": "array", "items": {"type": "object"}},
            },
            "required": ["title", "topic", "cards"],
        },
    },
]


def decode_base64_image(image_base64: str) -> bytes:
    raw_str = (image_base64 or "").strip()
    if "," in raw_str and raw_str.startswith("data:"):
        raw_str = raw_str.split(",", 1)[1]
    try:
        return base64.b64decode(raw_str, validate=True)
    except Exception as exc:
        raise ValueError("Invalid base64 image payload.") from exc


def extract_document_from_base64(filename: str, data_base64: str) -> dict[str, Any]:
    raw_str = (data_base64 or "").strip()
    if "," in raw_str and raw_str.startswith("data:"):
        raw_str = raw_str.split(",", 1)[1]
    raw = base64.b64decode(raw_str, validate=True)
    if not raw or len(raw) > MAX_DOC_BYTES:
        raise ValueError("Document must be non-empty and under 10 MB.")

    suffix = Path(filename).suffix.lower()
    page_count = 1
    if suffix in {".txt", ".md", ".csv", ".json"}:
        text = raw.decode("utf-8-sig", errors="replace")
    elif suffix == ".docx":
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            entry = archive.getinfo("word/document.xml")
            if entry.file_size > MAX_DOC_BYTES:
                raise ValueError("DOCX XML exceeds 10 MB.")
            root = ElementTree.fromstring(archive.read(entry))
            ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
            text = "\n".join("".join(p.itertext()) for p in root.iter(ns + "p"))
    elif suffix == ".pdf":
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(raw))
        if reader.is_encrypted:
            raise ValueError("PDF is encrypted.")
        chunks = [(p.extract_text() or "").strip() for p in reader.pages]
        chunks = [c for c in chunks if c]
        if not chunks:
            raise ValueError("PDF has no extractable text (likely scanned images).")
        text = "\n\n".join(chunks)
        page_count = len(reader.pages)
    else:
        raise ValueError(f"Unsupported file type '{suffix}'.")

    cleaned = text.strip()[:MAX_DOC_CHARS]
    return {
        "file_name": filename,
        "file_type": suffix.lstrip("."),
        "page_count": page_count,
        "char_count": len(cleaned),
        "text": cleaned,
    }


def validate_worksheet_payload(draft: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(draft, dict):
        return {"valid": False, "errors": ["Worksheet must be a JSON object."], "normalized": None}
    normalized = copy.deepcopy(draft)
    normalise_provider_output(normalized)
    errors: list[str] = []
    if not str(normalized.get("title") or "").strip():
        errors.append("Missing or empty 'title'.")
    exercises = normalized.get("exercises")
    if not isinstance(exercises, list) or not exercises:
        errors.append("Missing or empty 'exercises' array.")
        return {"valid": False, "errors": errors, "normalized": normalized}
    for idx, ex in enumerate(exercises, start=1):
        if not isinstance(ex, dict):
            errors.append(f"exercises[{idx}]: must be an object.")
            continue
        kind = ex.get("type")
        if kind not in ALL_EXERCISE_TYPES:
            errors.append(f"exercises[{idx}]: unsupported type '{kind}'.")
            continue
        if not str(ex.get("instruction") or "").strip():
            errors.append(f"exercises[{idx}]: missing 'instruction'.")
        if kind.startswith("listen_") and kind != "listen_and_match" and not str(ex.get("audio_text") or "").strip():
            errors.append(f"exercises[{idx}] ({kind}): missing 'audio_text'.")
    return {"valid": len(errors) == 0, "errors": errors, "exercise_count": len(exercises), "normalized": normalized}


def handle_mcp_rpc(
    body: dict[str, Any],
    current_user: dict[str, Any] | None,
    handlers: dict[str, Callable[[dict[str, Any], dict[str, Any]], Any]],
) -> dict[str, Any] | None:
    """Process a single JSON-RPC 2.0 MCP request."""
    req_id = body.get("id")
    method = body.get("method", "")
    params = body.get("params") or {}

    if method == "notifications/initialized":
        return None
    if method == "ping":
        return {"jsonrpc": "2.0", "id": req_id, "result": {}}
    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": PROTOCOL_VERSION,
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "fluent-remote-mcp", "version": "1.0.0"},
            },
        }
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOL_DEFINITIONS}}
    if method == "tools/call":
        tool_name = params.get("name", "")
        args = params.get("arguments") or {}
        try:
            result = _dispatch_tool(tool_name, args, current_user, handlers)
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False, indent=2)}],
                    "isError": False,
                },
            }
        except Exception as exc:
            detail = exc.detail if isinstance(exc, HTTPException) else str(exc)
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": json.dumps({"error": detail}, ensure_ascii=False)}],
                    "isError": True,
                },
            }
    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def _require_educator(current_user: dict[str, Any] | None) -> dict[str, Any]:
    if not current_user:
        raise PermissionError("Authentication required. Pass 'Authorization: Bearer <educator_jwt>' header in MCP config.")
    if current_user.get("role") not in {"teacher", "admin", "super_admin"}:
        raise PermissionError("Educator or admin role required.")
    return current_user


def _dispatch_tool(
    name: str,
    args: dict[str, Any],
    current_user: dict[str, Any] | None,
    handlers: dict[str, Callable[[dict[str, Any], dict[str, Any]], Any]],
) -> Any:
    if name == "fluent_whoami":
        user = _require_educator(current_user)
        return {"authenticated": True, "user_id": user.get("id"), "name": user.get("name"), "email": user.get("email"), "role": user.get("role")}
    if name == "fluent_get_worksheet_schema":
        selected = args.get("exercise_types") or LISTENING_EXERCISE_TYPES
        return {"selected_types": selected, "all_supported_types": ALL_EXERCISE_TYPES, "schema": stage_schema("generate", selected_types=selected)}
    if name == "fluent_validate_worksheet":
        return validate_worksheet_payload(args.get("worksheet_json") or {})
    if name == "fluent_extract_document_base64":
        return extract_document_from_base64(args["filename"], args["data_base64"])
    if name == "fluent_upload_image":
        _require_educator(current_user)
        raw = decode_base64_image(args["image_base64"])
        try:
            url = store_picture_bytes(raw)
        except PictureStorageError as exc:
            raise RuntimeError(str(exc)) from exc
        return {"status": "success", "image_url": url}
    if name in handlers:
        user = _require_educator(current_user)
        return handlers[name](args, user)
    raise ValueError(f"Unknown tool: {name}")
