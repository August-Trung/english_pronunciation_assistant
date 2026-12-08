"""Unit tests for fluent-mcp server tools, extractors, and API client."""
from __future__ import annotations

import json
from pathlib import Path

import docx
import httpx
import pytest

from mcp_server.client import FluentApiClient, FluentApiError
from mcp_server.document_extractor import extract_document_text
from mcp_server.worksheet_tools import (
    get_worksheet_schema_payload,
    validate_and_normalize_worksheet,
)


def test_extract_txt_and_docx(tmp_path: Path) -> None:
    txt_file = tmp_path / "lesson.txt"
    txt_file.write_text("Unit 1: Animals\n1. Cat\n2. Dog", encoding="utf-8")
    txt_res = extract_document_text(str(txt_file))
    assert txt_res["file_type"] == "txt"
    assert "Unit 1: Animals" in txt_res["text"]

    docx_file = tmp_path / "listening.docx"
    doc = docx.Document()
    doc.add_heading("Grade 3 - Daily Routines", level=1)
    doc.add_paragraph("Sam wakes up at seven o'clock.")
    doc.save(str(docx_file))

    docx_res = extract_document_text(str(docx_file))
    assert docx_res["file_type"] == "docx"
    assert "Sam wakes up at seven o'clock." in docx_res["text"]


def test_get_worksheet_schema_defaults_to_listening() -> None:
    payload = get_worksheet_schema_payload()
    assert payload["selected_types"] == [
        "listen_and_circle",
        "listen_and_tick",
        "listen_and_tick_or_cross",
        "listen_and_match",
        "listen_and_number",
    ]
    assert "schema" in payload


def test_validate_listening_worksheet_success_and_failure() -> None:
    valid_draft = {
        "title": "Unit 1 Listening Practice",
        "exercises": [
            {
                "id": "ex1",
                "type": "listen_and_circle",
                "instruction": "Listen and circle the correct animal.",
                "audio_text": "I have a cute brown dog.",
                "question_text": "What pet does the speaker have?",
                "options": ["cat", "dog", "bird"],
                "correct_answer": "dog",
                "source_vocabulary": ["dog"],
                "pattern_ids": ["p1"],
                "points": 2,
            },
            {
                "id": "ex2",
                "type": "listen_and_tick_or_cross",
                "instruction": "Listen and choose tick or cross.",
                "audio_text": "The boy is riding a blue bike.",
                "question_text": "The boy is riding a blue bike.",
                "correct_answer": "tick",
                "source_vocabulary": ["bike"],
                "pattern_ids": ["p2"],
                "points": 2,
            },
        ],
    }
    ok = validate_and_normalize_worksheet(valid_draft)
    assert ok["valid"] is True
    assert ok["errors"] == []
    assert ok["exercise_count"] == 2

    bad_draft = {
        "title": "Broken",
        "exercises": [
            {
                "id": "ex1",
                "type": "listen_and_circle",
                "instruction": "Listen and circle.",
                "audio_text": "",
                "question_text": "Pick one",
                "options": ["apple", "banana"],
                "correct_answer": "orange",
            }
        ],
    }
    bad = validate_and_normalize_worksheet(bad_draft)
    assert bad["valid"] is False
    assert any("audio_text" in e for e in bad["errors"])
    assert any("correct_answer" in e for e in bad["errors"])


@pytest.mark.anyio
async def test_fluent_api_client_login_list_and_create() -> None:
    seen_requests: list[tuple[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_requests.append((request.method, request.url.path))
        if request.url.path == "/api/auth/login":
            return httpx.Response(
                200,
                json={
                    "token": "jwt-test-token",
                    "user": {"id": 7, "name": "Ms. Hoa", "email": "hoa@fluent.edu.vn", "role": "teacher"},
                },
            )
        if request.url.path == "/api/classes/teacher/7":
            assert request.headers.get("Authorization") == "Bearer jwt-test-token"
            return httpx.Response(200, json={"classes": [{"id": 12, "name": "Grade 4A"}]})
        if request.url.path == "/api/assignments/create":
            body = json.loads(request.content.decode("utf-8"))
            assert body["class_id"] == 12
            assert body["assignment_type"] == "worksheet"
            return httpx.Response(200, json={"status": "success", "assignment_id": 99})
        return httpx.Response(404, json={"detail": "Not found"})

    transport = httpx.MockTransport(handler)
    client = FluentApiClient(
        backend_url="https://example.test",
        email="hoa@fluent.edu.vn",
        password="secret",
        transport=transport,
    )

    classes = await client.list_classes()
    assert classes["classes"][0]["name"] == "Grade 4A"

    created = await client.create_assignment(
        class_id=12,
        title="Listening Unit 1",
        topic_sentence="Listen and answer",
        assignment_type="worksheet",
        content_json={"title": "Listening Unit 1", "exercises": []},
    )
    assert created["assignment_id"] == 99
    assert ("POST", "/api/auth/login") in seen_requests
    assert ("POST", "/api/assignments/create") in seen_requests


@pytest.mark.anyio
async def test_fluent_api_client_missing_creds_raises() -> None:
    client = FluentApiClient(backend_url="https://example.test", email="", password="", token="")
    with pytest.raises(FluentApiError):
        await client.list_classes()
