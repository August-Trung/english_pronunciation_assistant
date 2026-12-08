"""Async HTTP client for FLUENT FastAPI backend."""
from __future__ import annotations

import json
import os
from typing import Any

import httpx

DEFAULT_BACKEND_URL = "https://aorse-fluent-english-backend.hf.space"


class FluentApiError(RuntimeError):
    """Raised when FLUENT backend returns an error or auth is missing."""


class FluentApiClient:
    """Thin async wrapper around FLUENT educator/admin API endpoints."""

    def __init__(
        self,
        backend_url: str | None = None,
        email: str | None = None,
        password: str | None = None,
        token: str | None = None,
        user_id: int | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        raw_url = backend_url or os.environ.get("FLUENT_BACKEND_URL") or DEFAULT_BACKEND_URL
        self.backend_url = raw_url.rstrip("/")
        self.email = email or os.environ.get("FLUENT_EMAIL") or ""
        self.password = password or os.environ.get("FLUENT_PASSWORD") or ""
        self.token = token or os.environ.get("FLUENT_TOKEN") or ""
        env_uid = os.environ.get("FLUENT_USER_ID")
        self.user_id = user_id if user_id is not None else (int(env_uid) if env_uid else None)
        self.user_name: str = ""
        self.user_role: str = ""
        self._transport = transport

    def _http(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            base_url=self.backend_url,
            timeout=30.0,
            transport=self._transport,
        )

    async def login(self, email: str | None = None, password: str | None = None) -> dict[str, Any]:
        target_email = (email or self.email).strip()
        target_password = password or self.password
        if not target_email or not target_password:
            raise FluentApiError(
                "Missing credentials. Set FLUENT_EMAIL and FLUENT_PASSWORD in your MCP env, "
                "or call fluent_login(email, password)."
            )
        async with self._http() as client:
            resp = await client.post(
                "/api/auth/login",
                json={"email": target_email, "password": target_password},
            )
        data = self._parse_response(resp)
        user = data.get("user") or {}
        self.token = data.get("token") or ""
        self.user_id = user.get("id")
        self.user_name = user.get("name") or ""
        self.user_role = user.get("role") or ""
        self.email = user.get("email") or target_email
        return {
            "authenticated": bool(self.token),
            "user_id": self.user_id,
            "name": self.user_name,
            "email": self.email,
            "role": self.user_role,
        }

    async def _ensure_auth(self) -> dict[str, str]:
        if not self.token:
            await self.login()
        return {"Authorization": f"Bearer {self.token}"}

    async def whoami(self) -> dict[str, Any]:
        if not self.token and self.email and self.password:
            return await self.login()
        return {
            "authenticated": bool(self.token),
            "backend_url": self.backend_url,
            "user_id": self.user_id,
            "name": self.user_name,
            "email": self.email,
            "role": self.user_role,
        }

    async def list_classes(self, teacher_id: int | None = None) -> dict[str, Any]:
        headers = await self._ensure_auth()
        uid = teacher_id or self.user_id
        if not uid:
            raise FluentApiError("Cannot determine teacher_id. Call fluent_login first.")
        async with self._http() as client:
            resp = await client.get(f"/api/classes/teacher/{uid}", headers=headers)
        return self._parse_response(resp)

    async def get_class_gradebook(self, class_id: int) -> dict[str, Any]:
        headers = await self._ensure_auth()
        async with self._http() as client:
            resp = await client.get(f"/api/classes/{class_id}/gradebook", headers=headers)
        return self._parse_response(resp)

    async def create_assignment(
        self,
        class_id: int,
        title: str,
        topic_sentence: str,
        assignment_type: str = "worksheet",
        due_date: str = "",
        target_ipa: str = "",
        guiding_questions: list[str] | None = None,
        target_keywords: list[str] | None = None,
        content_json: dict[str, Any] | str = "",
    ) -> dict[str, Any]:
        headers = await self._ensure_auth()
        serialized_content = (
            json.dumps(content_json, ensure_ascii=False)
            if isinstance(content_json, dict)
            else str(content_json or "")
        )
        payload = {
            "class_id": class_id,
            "teacher_id": self.user_id,
            "title": title.strip(),
            "topic_sentence": topic_sentence.strip(),
            "target_ipa": target_ipa.strip(),
            "due_date": due_date.strip(),
            "assignment_type": assignment_type,
            "guiding_questions": guiding_questions or [],
            "target_keywords": target_keywords or [],
            "content_json": serialized_content,
        }
        async with self._http() as client:
            resp = await client.post("/api/assignments/create", json=payload, headers=headers)
        return self._parse_response(resp)

    async def create_flashcard_deck(
        self,
        title: str,
        topic: str,
        cards: list[dict[str, Any]],
        difficulty: str = "beginner",
    ) -> dict[str, Any]:
        headers = await self._ensure_auth()
        payload = {
            "user_id": self.user_id or 1,
            "title": title.strip(),
            "topic": topic.strip(),
            "difficulty": difficulty,
            "cards": cards,
        }
        async with self._http() as client:
            resp = await client.post("/api/flashcards/decks", json=payload, headers=headers)
        return self._parse_response(resp)

    async def post_announcement(
        self,
        class_id: int,
        title: str,
        content: str,
        announcement_type: str = "homework",
    ) -> dict[str, Any]:
        headers = await self._ensure_auth()
        payload = {
            "title": title.strip(),
            "content": content.strip(),
            "announcement_type": announcement_type,
        }
        async with self._http() as client:
            resp = await client.post(
                f"/api/classes/{class_id}/announcements",
                json=payload,
                headers=headers,
            )
        return self._parse_response(resp)

    async def upload_image(
        self,
        image_base64: str,
        filename: str = "image.png",
    ) -> dict[str, Any]:
        headers = await self._ensure_auth()
        payload = {"image_base64": image_base64, "filename": filename}
        async with self._http() as client:
            resp = await client.post("/api/educator/upload-image", json=payload, headers=headers)
        return self._parse_response(resp)

    @staticmethod
    def _parse_response(resp: httpx.Response) -> dict[str, Any]:
        try:
            body = resp.json()
        except Exception:
            body = {"detail": resp.text}
        if resp.status_code >= 400:
            detail = body.get("detail") if isinstance(body, dict) else str(body)
            raise FluentApiError(f"HTTP {resp.status_code}: {detail}")
        return body if isinstance(body, dict) else {"data": body}
