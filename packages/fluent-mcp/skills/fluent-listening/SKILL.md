---
name: fluent-listening
description: Create primary-school listening exercises (listen_and_circle, listen_and_tick, listen_and_tick_or_cross, listen_and_match, listen_and_number) from a PDF, Word (.docx), or lesson text and publish to a FLUENT class.
---

# FLUENT Listening Exercise Builder

**Teacher-Friendly UX Rule:** Never show raw `class_id` (e.g., `ID: 69`) or snake_case type names (`listen_and_circle`, `listen_and_tick_or_cross`) to the teacher. Show friendly class names (`Lớp 4A (1 học sinh)`) and natural Vietnamese exercise labels (**Nghe và khoanh tròn đáp án**, **Nghe và đánh dấu tích**, **Nghe và chọn Đúng/Sai**, **Nghe và nối cặp**, **Nghe và đánh số thứ tự**).

Follow this workflow (use native `fluent_*` MCP tools, or `npx -y @augusttrung1278/fluent-mcp@latest call <tool> '<json>'` if MCP hasn't reloaded yet):

1. If a `.pdf`, `.docx`, `.txt`, or `.md` file is attached or referenced, call `fluent_extract_document(file_path)`.
2. Call `fluent_list_classes` to identify the target `class_id` (ask the teacher if multiple classes exist and none was specified).
3. **Ask for missing details (if not already specified):** Ask the teacher for **grade level (Grade 1–12)**, **number of questions** (e.g., 5, 8, 10, or custom), and whether they want text-only listening questions, AI-generated cartoon illustrations, or local images from their computer. Tailor vocabulary, sentence length, and distractor difficulty to the chosen grade (1–12).
4. Call `fluent_get_worksheet_schema` (defaults to the 5 listening types).
4. Draft age-appropriate Grade 1–5 listening questions with clear English `instruction` and natural `audio_text` for TTS playback.
   - If illustrations are requested or helpful, upload each image via `fluent_upload_image` and attach `"question_image": { "url": "<image_url>" }` or `"option_images": { "<option_text>": { "url": "<image_url>" } }` (optionally `"image_only_options": true`).
5. Call `fluent_validate_worksheet(worksheet_json)` and fix any validation errors until `valid: true`.
6. Show a concise summary and publish via `fluent_create_assignment(class_id, title, topic_sentence, assignment_type="worksheet", content_json=...)`.
