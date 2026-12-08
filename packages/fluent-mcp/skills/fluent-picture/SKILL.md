---
name: fluent-picture
description: Create a Describe Picture assignment in FLUENT using a local image or an AI-generated illustration uploaded via fluent_upload_image.
---

# FLUENT Picture Assignment Builder

Follow this workflow (use native `fluent_*` MCP tools, or `npx -y @augusttrung1278/fluent-mcp@latest call <tool> '<json>'` if MCP hasn't reloaded yet):

1. **Ask about image source (if not already provided):** Ask the teacher whether they want to send/specify a **local image from their computer** or have you **generate a child-friendly 2D illustration** matching the lesson topic.
2. Obtain the image and call `fluent_upload_image(file_path=...)` (or `image_base64=...`) to store it permanently and get `image_url`.
3. Call `fluent_list_classes` to pick the target `class_id`.
4. Draft 2–3 simple `guiding_questions` and `target_keywords` for primary students.
5. Publish via `fluent_create_assignment(class_id, title, topic_sentence, assignment_type="picture", image_url=..., guiding_questions=..., target_keywords=...)`.
