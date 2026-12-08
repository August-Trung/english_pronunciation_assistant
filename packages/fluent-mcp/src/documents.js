import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import mammoth from 'mammoth'
import pdfParse from 'pdf-parse/lib/pdf-parse.js'

const MAX_BYTES = 10 * 1024 * 1024
const MAX_CHARS = 48000

export async function extractDocumentText(filePath) {
  const resolved = path.resolve(filePath)
  const info = await stat(resolved)
  if (!info.isFile()) throw new Error(`File not found: ${filePath}`)
  if (info.size === 0) throw new Error('File is empty.')
  if (info.size > MAX_BYTES) throw new Error('File exceeds 10 MB limit.')

  const ext = path.extname(resolved).toLowerCase()
  const raw = await readFile(resolved)
  let text = ''
  let pageCount = 1

  if (['.txt', '.md', '.csv', '.json'].includes(ext)) {
    text = raw.toString('utf8').replace(/^\uFEFF/, '')
  } else if (ext === '.docx') {
    const res = await mammoth.extractRawText({ buffer: raw })
    text = res.value || ''
  } else if (ext === '.pdf') {
    const res = await pdfParse(raw)
    text = res.text || ''
    pageCount = res.numpages || 1
    if (!text.trim()) {
      throw new Error('PDF contains no extractable text (likely scanned images). Send the page images directly to the agent.')
    }
  } else {
    throw new Error(`Unsupported file type '${ext}'. Supported: .pdf, .docx, .txt, .md`)
  }

  const cleaned = text.split(/\r?\n/).map((l) => l.trimEnd()).join('\n').trim()
  if (!cleaned) throw new Error('No readable text found in document.')

  const truncated = cleaned.length > MAX_CHARS
  const output = truncated ? cleaned.slice(0, MAX_CHARS) : cleaned

  return {
    file_name: path.basename(resolved),
    file_type: ext.slice(1),
    page_count: pageCount,
    char_count: output.length,
    truncated,
    text: output,
  }
}
