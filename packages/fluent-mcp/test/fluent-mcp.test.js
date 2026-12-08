import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { FluentClient } from '../src/client.js'
import { extractDocumentText } from '../src/documents.js'
import { installFluentMcp, loadSavedEnv } from '../src/install.js'
import { createFluentMcpServer, executeTool } from '../src/server.js'
import { getWorksheetSchemaPayload, validateWorksheet } from '../src/worksheet.js'

test('extractDocumentText reads txt and md files', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'fluent-mcp-'))
  try {
    const file = path.join(dir, 'lesson.txt')
    await writeFile(file, 'Unit 1: Pets\nI have a dog.', 'utf8')
    const res = await extractDocumentText(file)
    assert.equal(res.file_type, 'txt')
    assert.match(res.text, /I have a dog\./)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('validateWorksheet accepts valid listening worksheet and rejects missing audio_text', () => {
  const schema = getWorksheetSchemaPayload()
  assert.deepEqual(schema.selected_types, [
    'listen_and_circle',
    'listen_and_tick',
    'listen_and_tick_or_cross',
    'listen_and_match',
    'listen_and_number',
  ])

  const valid = validateWorksheet({
    title: 'Unit 1 Listening',
    exercises: [
      {
        id: 'ex1',
        type: 'listen_and_circle',
        instruction: 'Listen and circle.',
        audio_text: 'I like apples.',
        question_text: 'What fruit does he like?',
        options: ['apples', 'bananas'],
        correct_answer: 'apples',
        question_image: { url: 'https://cdn.test/fruit.webp' },
        option_images: { apples: { url: 'https://cdn.test/apple.webp' } },
      },
    ],
  })
  assert.equal(valid.valid, true)

  const invalid = validateWorksheet({
    title: 'Bad',
    exercises: [
      {
        id: 'ex1',
        type: 'listen_and_circle',
        instruction: 'Listen and circle.',
        audio_text: '',
        question_text: 'Pick',
        options: ['a', 'b'],
        correct_answer: 'c',
      },
    ],
  })
  assert.equal(invalid.valid, false)
  assert.ok(invalid.errors.some((e) => e.includes('audio_text')))
  assert.ok(invalid.errors.some((e) => e.includes('correct_answer')))
})

test('FluentClient authenticates, uploads image, and creates assignment', async () => {
  const calls = []
  const mockFetch = async (url, init = {}) => {
    calls.push({ url, method: init.method || 'GET', headers: init.headers || {} })
    if (url.endsWith('/api/auth/login')) {
      return new Response(
        JSON.stringify({ token: 'jwt-123', user: { id: 5, name: 'Ms. Lan', email: 'lan@fluent.edu.vn', role: 'teacher' } }),
        { status: 200 }
      )
    }
    if (url.endsWith('/api/educator/upload-image')) {
      return new Response(JSON.stringify({ status: 'success', image_url: 'https://cdn.test/pic.webp' }), { status: 200 })
    }
    if (url.endsWith('/api/assignments/create')) {
      return new Response(JSON.stringify({ status: 'success', assignment_id: 42 }), { status: 200 })
    }
    return new Response(JSON.stringify({ detail: 'Not found' }), { status: 404 })
  }

  const client = new FluentClient({
    backendUrl: 'https://example.test',
    email: 'lan@fluent.edu.vn',
    password: 'pass',
    fetchImpl: mockFetch,
  })
  const uploaded = await client.uploadImage({ imageBase64: 'ZmFrZQ==', filename: 'dog.png' })
  assert.equal(uploaded.image_url, 'https://cdn.test/pic.webp')

  const created = await client.createAssignment({
    classId: 3,
    title: 'Listening',
    topicSentence: 'Listen carefully',
    imageUrl: uploaded.image_url,
  })
  assert.equal(created.assignment_id, 42)
  assert.equal(calls[0].method, 'POST')
})

test('installFluentMcp writes npx config and copies skill', async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'fluent-home-'))
  try {
    const out = await installFluentMcp({
      targets: ['antigravity', 'codex'],
      email: 'teacher@fluent.edu.vn',
      homeDir: home,
    })
    assert.equal(out.length, 4)
    const ag = JSON.parse(await readFile(path.join(home, '.gemini', 'antigravity', 'mcp_config.json'), 'utf8'))
    assert.equal(ag.mcpServers['fluent-mcp'].command, 'npx')
    assert.deepEqual(ag.mcpServers['fluent-mcp'].args, ['-y', '@augusttrung1278/fluent-mcp'])
    const codex = await readFile(path.join(home, '.codex', 'config.toml'), 'utf8')
    assert.match(codex, /\[mcp_servers\.fluent-mcp\]/)
    const listeningSkill = await readFile(path.join(home, '.gemini', 'config', 'skills', 'fluent-listening', 'SKILL.md'), 'utf8')
    assert.match(listeningSkill, /fluent-listening/)
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('createFluentMcpServer instantiates cleanly', () => {
  const srv = createFluentMcpServer()
  assert.ok(srv)
})

test('executeTool supports fluent_help, fluent_prompt, and loadSavedEnv', async () => {
  const help = await executeTool('fluent_help')
  assert.equal(help.total_tools, 13)
  const prompts = await executeTool('fluent_prompt', { category: 'listening' })
  assert.ok(prompts.listening.prompt)

  const home = await mkdtemp(path.join(os.tmpdir(), 'fluent-env-'))
  try {
    await installFluentMcp({ targets: ['antigravity'], email: 'a@b.com', homeDir: home })
    const saved = await loadSavedEnv(home)
    assert.equal(saved.FLUENT_EMAIL, 'a@b.com')
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})
