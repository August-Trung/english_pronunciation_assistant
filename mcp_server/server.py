"""FLUENT Educator MCP Server (stdio) using official MCP Python SDK v2."""
from __future__ import annotations

import base64
import json
from pathlib import Path
from typing import Any

from mcp.server.mcpserver import MCPServer

from mcp_server.client import FluentApiClient
from mcp_server.document_extractor import extract_document_text
from mcp_server.worksheet_tools import (
    get_worksheet_schema_payload,
    validate_and_normalize_worksheet,
)

mcp = MCPServer("fluent-mcp")
_client = FluentApiClient()


@mcp.tool()
async def fluent_whoami() -> str:
    """Check current FLUENT backend URL and authenticated educator session."""
    result = await _client.whoami()
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
async def fluent_login(email: str, password: str) -> str:
    """Sign in to FLUENT backend as an educator or admin and cache the session token."""
    result = await _client.login(email=email, password=password)
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
async def fluent_list_classes(teacher_id: int | None = None) -> str:
    """List classrooms owned by the authenticated educator (returns class_id, name, join_code)."""
    result = await _client.list_classes(teacher_id=teacher_id)
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
async def fluent_get_class_gradebook(class_id: int) -> str:
    """Fetch student scores and completion status for a classroom."""
    result = await _client.get_class_gradebook(class_id=class_id)
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
def fluent_extract_document(file_path: str) -> str:
    """Extract readable text from a teacher's local .pdf, .docx, .txt, or .md file."""
    result = extract_document_text(file_path)
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
def fluent_get_worksheet_schema(exercise_types: list[str] | None = None) -> str:
    """Return FLUENT's exact worksheet JSON schema (defaults to the 5 listening exercise types)."""
    result = get_worksheet_schema_payload(exercise_types)
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
def fluent_validate_worksheet(worksheet_json: dict[str, Any]) -> str:
    """Validate and normalize a draft worksheet JSON before publishing to FLUENT."""
    result = validate_and_normalize_worksheet(worksheet_json)
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
async def fluent_create_assignment(
    class_id: int,
    title: str,
    topic_sentence: str,
    assignment_type: str = "worksheet",
    due_date: str = "",
    target_ipa: str = "",
    guiding_questions: list[str] | None = None,
    target_keywords: list[str] | None = None,
    content_json: dict[str, Any] | str = "",
) -> str:
    """Publish a validated assignment (worksheet/listening, sentence, speaking, or shadowing) to a classroom."""
    if assignment_type == "worksheet" and isinstance(content_json, dict):
        check = validate_and_normalize_worksheet(content_json)
        if not check["valid"]:
            return json.dumps(
                {"status": "validation_failed", "errors": check["errors"]},
                ensure_ascii=False,
                indent=2,
            )
        content_json = check["normalized"]

    result = await _client.create_assignment(
        class_id=class_id,
        title=title,
        topic_sentence=topic_sentence,
        assignment_type=assignment_type,
        due_date=due_date,
        target_ipa=target_ipa,
        guiding_questions=guiding_questions,
        target_keywords=target_keywords,
        content_json=content_json,
    )
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
async def fluent_create_flashcard_deck(
    title: str,
    topic: str,
    cards: list[dict[str, Any]],
    difficulty: str = "beginner",
) -> str:
    """Create a vocabulary flashcard deck (each card: word, ipa, meaning, example, pronunciation_tip)."""
    result = await _client.create_flashcard_deck(
        title=title,
        topic=topic,
        cards=cards,
        difficulty=difficulty,
    )
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
async def fluent_upload_image(
    file_path: str = "",
    image_base64: str = "",
    filename: str = "image.png",
) -> str:
    """Upload a local or agent-generated image (by file_path or image_base64) to FLUENT storage and return its public image_url."""
    encoded = image_base64.strip()
    target_name = filename
    if file_path.strip():
        p = Path(file_path).expanduser().resolve()
        if not p.exists() or not p.is_file():
            raise FileNotFoundError(f"Image file not found: {file_path}")
        encoded = base64.b64encode(p.read_bytes()).decode("ascii")
        target_name = p.name
    if not encoded:
        raise ValueError("Provide either 'file_path' or 'image_base64'.")
    result = await _client.upload_image(image_base64=encoded, filename=target_name)
    return json.dumps(result, ensure_ascii=False, indent=2)


@mcp.tool()
async def fluent_post_announcement(
    class_id: int,
    title: str,
    content: str,
    announcement_type: str = "homework",
) -> str:
    """Post an announcement to a FLUENT classroom."""
    result = await _client.post_announcement(
        class_id=class_id,
        title=title,
        content=content,
        announcement_type=announcement_type,
    )
    return json.dumps(result, ensure_ascii=False, indent=2)


def main() -> None:
    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
