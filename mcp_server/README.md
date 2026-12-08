# FLUENT MCP & Educator Agent Setup

`fluent-mcp` connects **Antigravity**, **Codex**, **Claude Code**, and **Cursor** directly to your FLUENT backend so teachers can drop a `.pdf` or `.docx` lesson file into chat and publish validated listening, speaking, or flashcard assignments in seconds.

## 1. Install Python Dependencies
```bash
pip install -r mcp_server/requirements.txt
```

## 2. One-Command Setup
Install for Antigravity (or `--target all` for Antigravity, Codex, Claude, and Cursor):
```bash
python -m mcp_server.install --target antigravity --email "teacher@fluent.edu.vn"
```
Preview without modifying files using `--dry-run`:
```bash
python -m mcp_server.install --target all --dry-run
```
> You can also set `FLUENT_EMAIL` and `FLUENT_PASSWORD` (or `FLUENT_TOKEN`) in the generated MCP `env` block, or sign in interactively during chat via `fluent_login`.

## 3. Included MCP Tools
- `fluent_whoami` / `fluent_login`: Verify or start an educator session.
- `fluent_list_classes`: List your classrooms and `class_id`s.
- `fluent_get_class_gradebook`: Inspect student scores and pending submissions.
- `fluent_extract_document`: Extract clean text from `.pdf`, `.docx`, `.txt`, or `.md`.
- `fluent_get_worksheet_schema`: Retrieve FLUENT's exact schema for all 11 exercise types (defaults to the 5 listening types).
- `fluent_validate_worksheet`: Validate and normalize draft JSON against FLUENT rules before publishing.
- `fluent_create_assignment`: Publish validated worksheets, speaking, or shadowing tasks to a class.
- `fluent_create_flashcard_deck`: Create a vocabulary deck from lesson material.
- `fluent_post_announcement`: Post a class announcement.

## 4. Educator Skill & Prompts
See [.agents/skills/fluent-teacher/SKILL.md](file:///d:/Study/Projects/Python%20project/english_pronunciation_assistant/.agents/skills/fluent-teacher/SKILL.md) and [prompts.md](file:///d:/Study/Projects/Python%20project/english_pronunciation_assistant/.agents/skills/fluent-teacher/prompts.md) for ready-to-use teacher prompts.
