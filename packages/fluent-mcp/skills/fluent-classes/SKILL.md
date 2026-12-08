---
name: fluent-classes
description: List the educator's FLUENT classrooms, student counts, and class join codes.
---

# FLUENT Classroom Directory

Follow this workflow (use native `fluent_*` MCP tools, or `npx -y @augusttrung1278/fluent-mcp@latest call <tool> '<json>'` if MCP hasn't reloaded yet):

1. Call `fluent_whoami`. If unauthenticated, ask for educator credentials or call `fluent_login`.
2. Call `fluent_list_classes` and present each classroom's `id`, `name`, `grade_level`, `student_count`, and `join_code` in a clean table.
