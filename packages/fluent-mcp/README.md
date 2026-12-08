# @augusttrung1278/fluent-mcp

Official **FLUENT Educator MCP Server & Skill Installer** for **Antigravity**, **Codex**, **Claude Code**, and **Cursor**.

Allows English teachers to drop `.pdf`, `.docx`, `.txt`, or images into any AI Agent and publish validated listening worksheets, speaking/shadowing assignments, picture tasks, and vocabulary flashcards directly to **FLUENT** (`https://agrse-fluent-english-backend.hf.space`).

---

## 🤖 Instructions for AI Agents (Read & Execute Automatically)

If a user shares this package URL (`https://www.npmjs.com/package/@augusttrung1278/fluent-mcp`) and asks you to read and install it, execute the following steps automatically:

0. **Ensure Node.js (`npm` / `npx`) is Installed (If Missing):**
   - Check `node -v` and `npx -v`.
   - If `npm` / `npx` is missing on **Windows**, install Node.js LTS automatically:
     ```powershell
     winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
     ```
     *(On **macOS**: `brew install node`. Refresh `PATH` or open a new shell if needed.)*
   - **If your environment blocks `npm`/`npx` or has no shell (e.g., ChatGPT / sandboxed web app):** Do NOT give up — tell the user in Vietnamese they can connect directly via **Zero-Install Remote MCP** at `https://agrse-fluent-english-backend.hf.space/mcp` (or paste 1 command in Windows PowerShell to install Node.js + `fluent-mcp`).

1. **Install MCP Server & All 8 `/fluent-*` Skills:**
   Run:
   ```bash
   npx -y @augusttrung1278/fluent-mcp@latest install --target all
   ```
   This installs `fluent-teacher`, `fluent-listening`, `fluent-picture`, `fluent-flashcards`, `fluent-speaking`, `fluent-classes`, `fluent-gradebook`, and `fluent-announce` so teachers can type `/fluent` to pick any workflow.
   *(If the user provided their FLUENT email/password in the prompt, pass `--email "<EMAIL>" --password "<PASSWORD>"`. Otherwise omit them — the user can log in via `fluent_login` on first use.)*

2. **Use Immediately in the Current Session (No Reload Needed!):**
   If your current chat session has not hot-reloaded `fluent-mcp` MCP tools yet, **do not ask the user to restart first** and **never run bare `npx -y @augusttrung1278/fluent-mcp` in a shell** (that starts the stdio server and blocks). Instead, run:
   ```bash
   npx -y @augusttrung1278/fluent-mcp@latest tools
   npx -y @augusttrung1278/fluent-mcp@latest call <tool_name> '<json_args>'
   ```
   For example: `npx -y @augusttrung1278/fluent-mcp@latest call fluent_list_classes` or `call fluent_prompt`. (From the next conversation onward, native MCP tools `fluent_*` will also be loaded automatically.)

3. **Confirm Readiness to the User (in Vietnamese):**
   Tell the teacher installation is complete, ask them to reload/restart MCP tools if needed, and invite them to drop a `.pdf`/`.docx`/image file or give a lesson request (e.g., *"Tạo bài tập nghe theo file tôi vừa gửi cho lớp 4A"*).

---

## 📋 Prompt mặc định dành cho Giảng viên (Copy & Dán)

> Bạn hãy vào link https://www.npmjs.com/package/@augusttrung1278/fluent-mcp đọc rồi cài cho tôi. Tài khoản FLUENT của tôi là `<EMAIL>`, mật khẩu `<MAT_KHAU>`. Sau đó kiểm tra các lớp tôi đang dạy để sẵn sàng tạo bài tập.

*(Nếu không muốn ghi mật khẩu vào prompt, chỉ cần dán:)*
> Bạn hãy vào link https://www.npmjs.com/package/@augusttrung1278/fluent-mcp đọc rồi cài cho tôi. Sau đó hướng dẫn tôi đăng nhập FLUENT để bắt đầu tạo bài tập từ file PDF/Word.

---

## 🛠️ Available MCP Tools

- `fluent_help` / `fluent_prompt` — Show tool guide, workflows, and ready-to-use teacher prompts.
- `fluent_whoami` / `fluent_login` — Check or start an educator session.
- `fluent_list_classes` — List classrooms (`class_id`, `name`, `join_code`).
- `fluent_get_class_gradebook` — Inspect student scores and pending homework.
- `fluent_extract_document` — Extract clean text from local `.pdf`, `.docx`, `.txt`, `.md`.
- `fluent_get_worksheet_schema` — Get FLUENT's exact schema for all 11 exercise types (defaults to the 5 listening types: `listen_and_circle`, `listen_and_tick`, `listen_and_tick_or_cross`, `listen_and_match`, `listen_and_number`).
- `fluent_validate_worksheet` — Validate and normalize draft worksheet JSON before publishing.
- `fluent_upload_image` — Upload a local or AI-generated image to permanent FLUENT storage and return `image_url`.
- `fluent_create_assignment` — Publish listening worksheets, picture tasks, speaking, or shadowing assignments to a class.
- `fluent_create_flashcard_deck` — Create vocabulary flashcard decks.
- `fluent_post_announcement` — Post a class announcement.
