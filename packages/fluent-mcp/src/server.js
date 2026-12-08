import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { FluentClient } from './client.js'
import { extractDocumentText } from './documents.js'
import { getWorksheetSchemaPayload, validateWorksheet } from './worksheet.js'

const client = new FluentClient()

function ok(data) {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
}

const PROMPT_TEMPLATES = {
  listening: {
    title: 'Tạo bài tập Nghe từ file PDF/Word',
    tools_used: ['fluent_extract_document', 'fluent_list_classes', 'fluent_get_worksheet_schema', 'fluent_validate_worksheet', 'fluent_create_assignment', 'fluent_post_announcement'],
    prompt: 'Đọc file giáo án tôi vừa gửi, lấy ra các từ vựng và mẫu câu chính để tạo 1 bài tập nghe gồm 6 câu (listen_and_circle và listen_and_tick_or_cross) cho lớp Grade 4A, kiểm tra hợp lệ rồi đăng lên hệ thống và đăng kèm thông báo nhắc các bạn làm trước thứ Sáu.',
  },
  picture: {
    title: 'Tạo bài Tả tranh + Agent tự vẽ ảnh minh họa',
    tools_used: ['fluent_upload_image', 'fluent_list_classes', 'fluent_create_assignment'],
    prompt: 'Hãy vẽ giúp tôi 1 bức tranh hoạt hình về một gia đình đang dã ngoại trong công viên (chủ đề Picnic), upload ảnh đó lên FLUENT và tạo thành bài tập Describe Picture kèm 3 câu hỏi gợi ý cho lớp Grade 3B.',
  },
  flashcards: {
    title: 'Tạo bộ Flashcards + Bài luyện phát âm từ 1 giáo án',
    tools_used: ['fluent_extract_document', 'fluent_create_flashcard_deck', 'fluent_create_assignment'],
    prompt: 'Dựa vào file Word này, hãy tạo 1 bộ Flashcards gồm 8 từ mới (có IPA và nghĩa tiếng Việt) và tạo thêm 1 bài tập luyện phát âm câu mẫu giao tiếp cho lớp Grade 5A.',
  },
  gradebook: {
    title: 'Rà soát học sinh yếu / chưa nộp bài & nhắc lớp',
    tools_used: ['fluent_list_classes', 'fluent_get_class_gradebook', 'fluent_post_announcement'],
    prompt: 'Kiểm tra bảng điểm lớp Grade 4A, liệt kê những bạn chưa làm bài tập gần nhất hoặc điểm dưới 6, sau đó đăng một thông báo động viên nhẹ nhàng lên lớp.',
  },
}

const HELP_GUIDE = {
  total_tools: 13,
  workflows: {
    listening_from_pdf_or_word: [
      '1. fluent_whoami (or fluent_login)',
      '2. fluent_extract_document(file_path)',
      '3. fluent_list_classes()',
      '4. fluent_get_worksheet_schema(exercise_types)',
      '5. fluent_validate_worksheet(worksheet_json)',
      '6. fluent_create_assignment(...)',
    ],
    picture_or_illustrated_task: [
      '1. Generate/read image -> fluent_upload_image(file_path | image_base64)',
      '2. fluent_create_assignment(assignment_type="picture" | "worksheet", image_url=...)',
    ],
    vocab_flashcards: [
      '1. fluent_extract_document(file_path)',
      '2. fluent_create_flashcard_deck(title, topic, cards, difficulty)',
    ],
    progress_and_reminder: [
      '1. fluent_list_classes()',
      '2. fluent_get_class_gradebook(class_id)',
      '3. fluent_post_announcement(class_id, title, content)',
    ],
  },
  sample_prompts: Object.values(PROMPT_TEMPLATES).map((item) => item.prompt),
}

export async function executeTool(name, args = {}, client = new FluentClient()) {
  switch (name) {
    case 'fluent_prompt': {
      const category = args.category || 'all'
      return category === 'all' ? PROMPT_TEMPLATES : { [category]: PROMPT_TEMPLATES[category] }
    }
    case 'fluent_help':
      return HELP_GUIDE
    case 'fluent_whoami':
      return client.whoami()
    case 'fluent_login':
      return client.login(args.email, args.password)
    case 'fluent_list_classes':
      return client.listClasses(args.teacher_id)
    case 'fluent_get_class_gradebook':
      return client.getGradebook(args.class_id)
    case 'fluent_extract_document':
      return extractDocumentText(args.file_path)
    case 'fluent_get_worksheet_schema':
      return getWorksheetSchemaPayload(args.exercise_types ?? null)
    case 'fluent_validate_worksheet':
      return validateWorksheet(args.worksheet_json)
    case 'fluent_upload_image':
      return client.uploadImage({
        filePath: args.file_path,
        imageBase64: args.image_base64,
        filename: args.filename,
      })
    case 'fluent_create_assignment': {
      let content = args.content_json ?? ''
      if ((args.assignment_type || 'worksheet') === 'worksheet' && typeof content === 'object' && content !== null) {
        const check = validateWorksheet(content)
        if (!check.valid) return { status: 'validation_failed', errors: check.errors }
        content = check.normalized
      }
      return client.createAssignment({
        classId: args.class_id,
        title: args.title,
        topicSentence: args.topic_sentence,
        assignmentType: args.assignment_type,
        dueDate: args.due_date,
        targetIpa: args.target_ipa,
        imageUrl: args.image_url,
        guidingQuestions: args.guiding_questions,
        targetKeywords: args.target_keywords,
        contentJson: content,
      })
    }
    case 'fluent_create_flashcard_deck':
      return client.createFlashcardDeck({
        title: args.title,
        topic: args.topic,
        cards: args.cards,
        difficulty: args.difficulty,
      })
    case 'fluent_post_announcement':
      return client.postAnnouncement({
        classId: args.class_id,
        title: args.title,
        content: args.content,
        announcementType: args.announcement_type,
      })
    default:
      throw new Error(`Unknown tool: ${name}`)
  }
}

export function createFluentMcpServer() {
  const server = new McpServer({ name: 'fluent-mcp', version: '1.0.4' })
  const client = new FluentClient()

  server.tool(
    'fluent_prompt',
    'Get ready-to-use Vietnamese prompt templates for teachers (filter by category: all, listening, picture, flashcards, gradebook).',
    { category: z.enum(['all', 'listening', 'picture', 'flashcards', 'gradebook']).default('all') },
    async (args) => ok(await executeTool('fluent_prompt', args, client))
  )

  server.tool(
    'fluent_help',
    'Show the complete guide for all FLUENT MCP tools, when to use each, how to combine them, and sample teacher prompts.',
    {},
    async () => ok(await executeTool('fluent_help', {}, client))
  )

  server.tool('fluent_whoami', 'Check FLUENT backend URL and educator session.', {}, async () =>
    ok(await executeTool('fluent_whoami', {}, client))
  )

  server.tool(
    'fluent_login',
    'Sign in to FLUENT backend as an educator or admin.',
    { email: z.string(), password: z.string() },
    async ({ email, password }) => ok(await client.login(email, password))
  )

  server.tool(
    'fluent_list_classes',
    'List classrooms owned by the authenticated educator.',
    { teacher_id: z.number().optional() },
    async ({ teacher_id }) => ok(await client.listClasses(teacher_id))
  )

  server.tool(
    'fluent_get_class_gradebook',
    'Fetch student scores and completion status for a classroom.',
    { class_id: z.number() },
    async ({ class_id }) => ok(await client.getGradebook(class_id))
  )

  server.tool(
    'fluent_extract_document',
    'Extract readable text from a local .pdf, .docx, .txt, or .md file.',
    { file_path: z.string() },
    async ({ file_path }) => ok(await extractDocumentText(file_path))
  )

  server.tool(
    'fluent_get_worksheet_schema',
    'Return FLUENT worksheet schema (defaults to the 5 listening exercise types).',
    { exercise_types: z.array(z.string()).optional() },
    async ({ exercise_types }) => ok(getWorksheetSchemaPayload(exercise_types ?? null))
  )

  server.tool(
    'fluent_validate_worksheet',
    'Validate and normalize a draft worksheet JSON before publishing.',
    { worksheet_json: z.record(z.any()) },
    async ({ worksheet_json }) => ok(validateWorksheet(worksheet_json))
  )

  server.tool(
    'fluent_upload_image',
    'Upload a local or agent-generated image to FLUENT permanent storage and return its public image_url.',
    {
      file_path: z.string().optional(),
      image_base64: z.string().optional(),
      filename: z.string().optional(),
    },
    async ({ file_path, image_base64, filename }) =>
      ok(await client.uploadImage({ filePath: file_path, imageBase64: image_base64, filename }))
  )

  server.tool(
    'fluent_create_assignment',
    'Publish a validated assignment (worksheet/listening, picture, sentence, or speaking) to a classroom.',
    {
      class_id: z.number(),
      title: z.string(),
      topic_sentence: z.string(),
      assignment_type: z.string().default('worksheet'),
      due_date: z.string().default(''),
      target_ipa: z.string().default(''),
      image_url: z.string().default(''),
      guiding_questions: z.array(z.string()).optional(),
      target_keywords: z.array(z.string()).optional(),
      content_json: z.union([z.record(z.any()), z.string()]).default(''),
    },
    async (args) => {
      let content = args.content_json
      if (args.assignment_type === 'worksheet' && typeof content === 'object' && content !== null) {
        const check = validateWorksheet(content)
        if (!check.valid) return ok({ status: 'validation_failed', errors: check.errors })
        content = check.normalized
      }
      return ok(
        await client.createAssignment({
          classId: args.class_id,
          title: args.title,
          topicSentence: args.topic_sentence,
          assignmentType: args.assignment_type,
          dueDate: args.due_date,
          targetIpa: args.target_ipa,
          imageUrl: args.image_url,
          guidingQuestions: args.guiding_questions,
          targetKeywords: args.target_keywords,
          contentJson: content,
        })
      )
    }
  )

  server.tool(
    'fluent_create_flashcard_deck',
    'Create a vocabulary flashcard deck.',
    {
      title: z.string(),
      topic: z.string(),
      cards: z.array(z.record(z.any())),
      difficulty: z.string().default('beginner'),
    },
    async ({ title, topic, cards, difficulty }) =>
      ok(await client.createFlashcardDeck({ title, topic, cards, difficulty }))
  )

  server.tool(
    'fluent_post_announcement',
    'Post an announcement to a FLUENT classroom.',
    {
      class_id: z.number(),
      title: z.string(),
      content: z.string(),
      announcement_type: z.string().default('homework'),
    },
    async ({ class_id, title, content, announcement_type }) =>
      ok(await client.postAnnouncement({ classId: class_id, title, content, announcementType: announcement_type }))
  )

  return server
}

export async function startStdioServer() {
  const server = createFluentMcpServer()
  const transport = new StdioServerTransport()
  await server.connect(transport)
}
