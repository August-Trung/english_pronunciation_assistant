---
name: fluent-gradebook
description: Inspect a FLUENT classroom gradebook to summarize student scores, missing homework, and learners needing support.
---

# FLUENT Gradebook & Progress Insights

Follow this workflow (use native `fluent_*` MCP tools, or `npx -y @augusttrung1278/fluent-mcp@latest call <tool> '<json>'` if MCP hasn't reloaded yet):

1. Call `fluent_list_classes` if `class_id` is not yet known.
2. Call `fluent_get_class_gradebook(class_id)`.
3. Summarize in Vietnamese for the teacher: top scorers, students with missing submissions, and students scoring below 6.0 who need encouragement.
4. Optionally offer to post a reminder using `fluent_post_announcement`.
