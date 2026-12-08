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

export function createFluentMcpServer() {
  const server = new McpServer({ name: 'fluent-mcp', version: '1.0.0' })

  server.tool('fluent_whoami', 'Check FLUENT backend URL and educator session.', {}, async () => ok(await client.whoami()))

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
