---
name: fluent-announce
description: Post a homework reminder or class announcement directly to a FLUENT classroom.
---

# FLUENT Class Announcement Publisher

Follow this workflow (use native `fluent_*` MCP tools, or `npx -y @augusttrung1278/fluent-mcp@latest call <tool> '<json>'` if MCP hasn't reloaded yet):

1. Call `fluent_list_classes` if `class_id` is not yet known.
2. Draft a friendly, encouraging announcement (`title`, `content`, `announcement_type="homework"` or `"general"`).
3. Publish via `fluent_post_announcement(class_id, title, content, announcement_type)` and confirm the `announcement_id`.
