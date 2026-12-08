---
name: fluent-speaking
description: Create a Speaking or Shadowing pronunciation assignment from a lesson file or topic and assign it to a FLUENT class.
---

# FLUENT Speaking & Shadowing Assignment Builder

Follow this workflow (use native `fluent_*` MCP tools, or `npx -y @augusttrung1278/fluent-mcp@latest call <tool> '<json>'` if MCP hasn't reloaded yet):

1. If a lesson file is provided, call `fluent_extract_document(file_path)`.
2. Call `fluent_list_classes` to select the target `class_id`.
3. Choose a clear, natural target sentence or speaking prompt (`topic_sentence`) + optional `target_ipa` and `guiding_questions`.
4. Publish via `fluent_create_assignment(class_id, title, topic_sentence, assignment_type="sentence", target_ipa=..., due_date=...)`.
