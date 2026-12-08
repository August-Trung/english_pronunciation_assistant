"""Unit tests for zero-dependency Remote MCP (/mcp) and image upload helpers."""
from __future__ import annotations

import base64
import io
import json
from unittest.mock import patch

from PIL import Image

from backend.app.remote_mcp import handle_mcp_rpc


def _make_png_base64() -> str:
    img = Image.new("RGB", (128, 128), color=(64, 156, 255))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def test_remote_mcp_initialize_and_list_tools() -> None:
    init_resp = handle_mcp_rpc({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}}, None, {})
    assert init_resp["result"]["serverInfo"]["name"] == "fluent-remote-mcp"

    list_resp = handle_mcp_rpc({"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}}, None, {})
    names = {t["name"] for t in list_resp["result"]["tools"]}
    assert {"fluent_whoami", "fluent_get_worksheet_schema", "fluent_validate_worksheet", "fluent_upload_image"}.issubset(names)


def test_remote_mcp_upload_image_requires_educator_and_stores_picture() -> None:
    b64 = _make_png_base64()
    unauth = handle_mcp_rpc(
        {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "fluent_upload_image", "arguments": {"image_base64": b64}}},
        None,
        {},
    )
    assert unauth["result"]["isError"] is True

    teacher = {"id": 7, "name": "Ms. Hoa", "email": "hoa@fluent.edu.vn", "role": "teacher"}
    with patch("backend.app.remote_mcp.store_picture_bytes", return_value="https://cdn.test/img.webp") as mock_store:
        ok = handle_mcp_rpc(
            {"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "fluent_upload_image", "arguments": {"image_base64": b64}}},
            teacher,
            {},
        )
    assert ok["result"]["isError"] is False
    payload = json.loads(ok["result"]["content"][0]["text"])
    assert payload["image_url"] == "https://cdn.test/img.webp"
    assert mock_store.called


def test_remote_mcp_validate_worksheet_and_create_assignment() -> None:
    teacher = {"id": 7, "name": "Ms. Hoa", "email": "hoa@fluent.edu.vn", "role": "teacher"}
    created_calls = []

    def fake_create(args: dict, user: dict) -> dict:
        created_calls.append((args, user["id"]))
        return {"status": "success", "assignment_id": 55}

    resp = handle_mcp_rpc(
        {
            "jsonrpc": "2.0",
            "id": 5,
            "method": "tools/call",
            "params": {
                "name": "fluent_create_assignment",
                "arguments": {"class_id": 10, "title": "Listening", "topic_sentence": "Listen"},
            },
        },
        teacher,
        {"fluent_create_assignment": fake_create},
    )
    assert resp["result"]["isError"] is False
    assert json.loads(resp["result"]["content"][0]["text"])["assignment_id"] == 55
    assert created_calls[0][1] == 7
