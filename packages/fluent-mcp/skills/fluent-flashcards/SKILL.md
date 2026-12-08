---
name: fluent-flashcards
description: Extract vocabulary from a PDF/Word/lesson prompt and create a FLUENT Flashcard deck with IPA, Vietnamese meaning, example sentence, and pronunciation tips.
---

# FLUENT Vocabulary Flashcards Builder

Follow this workflow (use native `fluent_*` MCP tools, or `npx -y @augusttrung1278/fluent-mcp@latest call <tool> '<json>'` if MCP hasn't reloaded yet):

1. If a `.pdf`, `.docx`, `.txt`, or `.md` file is provided, call `fluent_extract_document(file_path)`.
2. Select key primary-school vocabulary words from the lesson.
3. For each word, prepare: `word`, `ipa`, `meaning` (accurate accented Vietnamese), `example`, and `pronunciation_tip`.
4. Call `fluent_create_flashcard_deck(title, topic, cards, difficulty="beginner")` and confirm the created `deck_id`.
