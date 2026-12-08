---
name: fluent-worksheet
description: Create a Dynamic Vocab Worksheet (listening, reading, writing, and picture-option exercises) from a PDF, Word (.docx), or lesson prompt, including uploading illustrations for question_image and option_images.
---

# FLUENT Dynamic Vocab Worksheet Builder

**Teacher-Friendly UX Rule:** Never show raw `class_id` (e.g., `ID: 69`) or snake_case type names (`listen_and_circle`, `read_and_fill_in_the_blank`, `question_image`, `option_images`) to the teacher. Use friendly class names and natural Vietnamese exercise labels.

## Supported Exercise Groups & Sub-Formats (`assignment_type="worksheet"`)
1. **Listening Tasks (British English `en-GB` Voice):**
   - **Listen & Circle** (`listen_and_circle`)
   - **Listen & Tick** (`listen_and_tick`)
   - **Listen & Tick / Cross** (`listen_and_tick_or_cross`)
   - **Listen & Match** (`listen_and_match`)
   - **Listen & Number** (`listen_and_number`)
2. **Reading Tasks:**
   - **Read & Fill in Blank** (`read_and_fill_in_the_blank`)
   - **Read & Circle** (`read_and_circle` — True/False reading comprehension with `passage_text`, `example`, `questions`)
   - **Read & Match** (`read_and_match`)
3. **Writing & Production Tasks:**
   - **Write Missing Word** (`write_the_missing_word`)
   - **Unscramble Sentence** (`unscramble_words`)
   - **Answer Question** (`answer_the_question`)

*(When asking the teacher which formats to include, always use the friendly labels above — e.g. **Listen & Circle**, **Read & Fill in Blank**, **Write Missing Word** — never raw snake_case names.)*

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
3. **Ask the teacher for missing details (if not already specified):**
   - Which **classroom** (friendly name + student count only, no raw IDs)
   - Which **grade level from Grade 1 to Grade 12** (e.g., Grade 1–2, Grade 3–5, Grade 6–9, Grade 10–12, or exact grade) so difficulty, vocabulary, grammar, and passage length match the students' level
   - Which **exercise groups / sub-formats** (friendly labels only, no snake_case)
   - **How many questions** in total (e.g., 5, 10, 15, or let the teacher enter a custom number)
   - **Topic / source file** (if not provided yet)
   - **Illustrations:** whether they want **Không cần ảnh (dạng chữ nhanh)**, **Tự vẽ ảnh hoạt hình minh họa bằng AI**, or **Dùng ảnh có sẵn trên máy của giảng viên** (ask them to drop/specify the image paths).

## Grade-Level Difficulty Calibration (Grades 1–12)
- **Grades 1–2:** Very short words/phrases, basic phonics, simple present (`I like...`, `It is...`).
- **Grades 3–5:** Primary sentences, daily routines, `can/can't`, `like + V-ing`, short 3–5 sentence passages.
- **Grades 6–9:** Past/future/perfect tenses, comparatives, longer reading passages, nuanced distractors.
- **Grades 10–12:** Complex clauses, academic/idiomatic vocabulary, inference and paraphrasing questions.
4. Call `fluent_get_worksheet_schema(exercise_types)`.
5. If images were chosen, generate or read them, upload each via `fluent_upload_image`, and attach `question_image` / `option_images`.
6. Call `fluent_validate_worksheet(worksheet_json)` until `valid: true`.
7. Summarize cleanly in Vietnamese (no raw IDs/snake_case) and publish via `fluent_create_assignment(..., assignment_type="worksheet", content_json=...)`.
