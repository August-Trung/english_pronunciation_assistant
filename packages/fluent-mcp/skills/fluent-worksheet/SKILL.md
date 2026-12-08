---
name: fluent-worksheet
description: Create a Dynamic Vocab Worksheet (listening, reading, writing, and picture-option exercises) from a PDF, Word (.docx), or lesson prompt, including uploading illustrations for question_image and option_images.
---

# FLUENT Dynamic Vocab Worksheet Builder

**Teacher-Friendly UX Rule:** Never show raw `class_id` (e.g., `ID: 69`) or snake_case type names (`listen_and_circle`, `read_and_fill_in_the_blank`, `question_image`, `option_images`) to the teacher. Use friendly class names and natural Vietnamese exercise labels.

## Supported Exercise Types inside Dynamic Worksheet (`assignment_type="worksheet"`)
- **Listening:** `listen_and_circle`, `listen_and_tick`, `listen_and_tick_or_cross`, `listen_and_match`, `listen_and_number`
- **Reading:** `read_and_fill_in_the_blank`, `read_and_circle`, `read_and_match`
- **Writing & Production:** `write_the_missing_word`, `unscramble_words`, `answer_the_question`

## Attaching Images Inside a Dynamic Worksheet
Whenever a question or its answer choices need illustrations (from the teacher's computer or AI-generated):
1. Upload each image first via `fluent_upload_image(file_path=...)` or `fluent_upload_image(image_base64=...)` to get a permanent `image_url`.
2. Attach to the exercise object inside `content_json.exercises`:
   - Question illustration: `"question_image": { "url": "<image_url>" }`
   - Answer choice illustrations (great for *Nghe và khoanh tròn*, *Nghe và đánh dấu tích*, *Nghe và nối*, *Nghe và đánh số*):
     `"option_images": { "<option_text>": { "url": "<image_url>" } }`
   - For *Nghe và chọn Đúng/Sai* (`listen_and_tick_or_cross`), use `"question_image": { "url": "<image_url>" }` (or `"option_images": { "tick": {...}, "cross": {...} }`).
   - Set `"image_only_options": true` if you want primary students to see only the pictures on answer buttons without text labels.

## Workflow
1. Extract source file via `fluent_extract_document(file_path)` if provided.
2. Call `fluent_list_classes` to pick the target classroom.
3. **Ask about illustrations (if not already specified by the teacher):** Ask the teacher whether they want:
   - **Không cần ảnh (làm bài dạng chữ nhanh)**,
   - **Tự vẽ ảnh hoạt hình minh họa bằng AI**, or
   - **Dùng ảnh có sẵn trên máy của giảng viên** (ask them to drop/specify the image paths).
4. Call `fluent_get_worksheet_schema(exercise_types)`.
5. If images were chosen, generate or read them, upload each via `fluent_upload_image`, and attach `question_image` / `option_images`.
6. Call `fluent_validate_worksheet(worksheet_json)` until `valid: true`.
7. Summarize cleanly in Vietnamese (no raw IDs/snake_case) and publish via `fluent_create_assignment(..., assignment_type="worksheet", content_json=...)`.
