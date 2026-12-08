import { readFile } from 'node:fs/promises'
import path from 'node:path'

export const DEFAULT_BACKEND_URL = 'https://aorse-fluent-english-backend.hf.space'

export class FluentClient {
  constructor({
    backendUrl = process.env.FLUENT_BACKEND_URL || DEFAULT_BACKEND_URL,
    email = process.env.FLUENT_EMAIL || '',
    password = process.env.FLUENT_PASSWORD || '',
    token = process.env.FLUENT_TOKEN || '',
    userId = process.env.FLUENT_USER_ID ? Number(process.env.FLUENT_USER_ID) : null,
    fetchImpl = fetch,
  } = {}) {
    this.backendUrl = backendUrl.replace(/\/+$/, '')
    this.email = email
    this.password = password
    this.token = token
    this.userId = userId
    this.userName = ''
    this.userRole = ''
    this.fetchImpl = fetchImpl
  }

  async login(email, password) {
    const targetEmail = (email || this.email || '').trim()
    const targetPassword = password || this.password || ''
    if (!targetEmail || !targetPassword) {
      throw new Error(
        'Missing credentials. Set FLUENT_EMAIL and FLUENT_PASSWORD, or call fluent_login(email, password).'
      )
    }
    const res = await this.fetchImpl(`${this.backendUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, password: targetPassword }),
    })
    const data = await this.#parseResponse(res)
    const user = data.user ?? {}
    this.token = data.token || ''
    this.userId = user.id ?? null
    this.userName = user.name || ''
    this.userRole = user.role || ''
    this.email = user.email || targetEmail
    return {
      authenticated: Boolean(this.token),
      user_id: this.userId,
      name: this.userName,
      email: this.email,
      role: this.userRole,
    }
  }

  async whoami() {
    if (!this.token && this.email && this.password) {
      return this.login()
    }
    return {
      authenticated: Boolean(this.token),
      backend_url: this.backendUrl,
      user_id: this.userId,
      name: this.userName,
      email: this.email,
      role: this.userRole,
    }
  }

  async #authHeaders() {
    if (!this.token) {
      await this.login()
    }
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.token}`,
    }
  }

  async listClasses(teacherId = null) {
    const headers = await this.#authHeaders()
    const uid = teacherId ?? this.userId
    if (!uid) throw new Error('Cannot determine teacher_id. Call fluent_login first.')
    const res = await this.fetchImpl(`${this.backendUrl}/api/classes/teacher/${uid}`, { headers })
    return this.#parseResponse(res)
  }

  async getGradebook(classId) {
    const headers = await this.#authHeaders()
    const res = await this.fetchImpl(`${this.backendUrl}/api/classes/${classId}/gradebook`, { headers })
    return this.#parseResponse(res)
  }

  async uploadImage({ filePath = '', imageBase64 = '', filename = 'image.png' }) {
    const headers = await this.#authHeaders()
    let encoded = (imageBase64 || '').trim()
    let targetName = filename
    if (filePath.trim()) {
      const resolved = path.resolve(filePath.trim())
      const buf = await readFile(resolved)
      encoded = buf.toString('base64')
      targetName = path.basename(resolved)
    }
    if (!encoded) throw new Error('Provide either file_path or image_base64.')
    const res = await this.fetchImpl(`${this.backendUrl}/api/educator/upload-image`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ image_base64: encoded, filename: targetName }),
    })
    return this.#parseResponse(res)
  }

  async createAssignment({
    classId,
    title,
    topicSentence,
    assignmentType = 'worksheet',
    dueDate = '',
    targetIpa = '',
    imageUrl = '',
    guidingQuestions = [],
    targetKeywords = [],
    contentJson = '',
  }) {
    const headers = await this.#authHeaders()
    const serialized = typeof contentJson === 'object' && contentJson !== null
      ? JSON.stringify(contentJson)
      : String(contentJson || '')
    const res = await this.fetchImpl(`${this.backendUrl}/api/assignments/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        class_id: classId,
        teacher_id: this.userId,
        title: title.trim(),
        topic_sentence: topicSentence.trim(),
        target_ipa: targetIpa.trim(),
        due_date: dueDate.trim(),
        assignment_type: assignmentType,
        image_url: imageUrl.trim(),
        guiding_questions: guidingQuestions,
        target_keywords: targetKeywords,
        content_json: serialized,
      }),
    })
    return this.#parseResponse(res)
  }

  async createFlashcardDeck({ title, topic, cards, difficulty = 'beginner' }) {
    const headers = await this.#authHeaders()
    const res = await this.fetchImpl(`${this.backendUrl}/api/flashcards/decks`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        user_id: this.userId ?? 1,
        title: title.trim(),
        topic: topic.trim(),
        difficulty,
        cards,
      }),
    })
    return this.#parseResponse(res)
  }

  async postAnnouncement({ classId, title, content, announcementType = 'homework' }) {
    const headers = await this.#authHeaders()
    const res = await this.fetchImpl(`${this.backendUrl}/api/classes/${classId}/announcements`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: title.trim(),
        content: content.trim(),
        announcement_type: announcementType,
      }),
    })
    return this.#parseResponse(res)
  }

  async #parseResponse(res) {
    let body
    try {
      body = await res.json()
    } catch {
      body = { detail: await res.text() }
    }
    if (!res.ok) {
      const detail = body?.detail ?? JSON.stringify(body)
      throw new Error(`HTTP ${res.status}: ${detail}`)
    }
    return body
  }
}
