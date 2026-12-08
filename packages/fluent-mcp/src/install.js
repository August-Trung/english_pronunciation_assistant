import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_BACKEND_URL } from './client.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SKILL_SOURCE = path.resolve(__dirname, '..', 'skills', 'fluent-teacher')

export function buildNpxMcpEntry({ backendUrl = DEFAULT_BACKEND_URL, email = '', password = '' } = {}) {
  const env = { FLUENT_BACKEND_URL: backendUrl.replace(/\/+$/, '') }
  if (email) env.FLUENT_EMAIL = email
  if (password) env.FLUENT_PASSWORD = password
  return {
    command: 'npx',
    args: ['-y', '@augusttrung1278/fluent-mcp'],
    env,
  }
}

function targetPaths(home) {
  return {
    antigravity: {
      mcp: path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
      skill: path.join(home, '.gemini', 'config', 'skills', 'fluent-teacher'),
    },
    claude: {
      mcp: path.join(home, '.claude.json'),
      skill: path.join(home, '.claude', 'skills', 'fluent-teacher'),
    },
    cursor: {
      mcp: path.join(home, '.cursor', 'mcp.json'),
      skill: path.join(home, '.cursor', 'skills', 'fluent-teacher'),
    },
    codex: {
      mcp: path.join(home, '.codex', 'config.toml'),
      skill: path.join(home, '.agents', 'skills', 'fluent-teacher'),
    },
  }
}

async function upsertJsonMcp(configPath, entry, dryRun) {
  let data = {}
  try {
    const raw = await readFile(configPath, 'utf8')
    if (raw.trim()) data = JSON.parse(raw)
  } catch {
    data = {}
  }
  data.mcpServers = data.mcpServers ?? {}
  data.mcpServers['fluent-mcp'] = entry
  if (!dryRun) {
    await mkdir(path.dirname(configPath), { recursive: true })
    await writeFile(configPath, JSON.stringify(data, null, 2) + '\n', 'utf8')
  }
}

async function upsertCodexToml(configPath, entry, dryRun) {
  let existing = ''
  try {
    existing = await readFile(configPath, 'utf8')
  } catch {
    existing = ''
  }
  if (existing.includes('[mcp_servers.fluent-mcp]')) return
  const envPairs = Object.entries(entry.env)
    .map(([k, v]) => `${k} = "${String(v).replace(/\\/g, '\\\\')}"`)
    .join(', ')
  const block = `\n[mcp_servers.fluent-mcp]\ncommand = "npx"\nargs = ["-y", "@augusttrung1278/fluent-mcp"]\nenv = { ${envPairs} }\n`
  const updated = existing.trim() ? existing.trimEnd() + '\n' + block : block.trimStart()
  if (!dryRun) {
    await mkdir(path.dirname(configPath), { recursive: true })
    await writeFile(configPath, updated, 'utf8')
  }
}

export async function installFluentMcp({
  targets = ['antigravity'],
  backendUrl = DEFAULT_BACKEND_URL,
  email = '',
  password = '',
  installSkill = true,
  dryRun = false,
  homeDir = os.homedir(),
} = {}) {
  const paths = targetPaths(homeDir)
  const entry = buildNpxMcpEntry({ backendUrl, email, password })
  const summary = []

  for (const target of targets) {
    if (!paths[target]) throw new Error(`Unknown target '${target}'`)
    const mcpPath = paths[target].mcp
    if (target === 'codex') await upsertCodexToml(mcpPath, entry, dryRun)
    else await upsertJsonMcp(mcpPath, entry, dryRun)
    summary.push(`[${target}] MCP config -> ${mcpPath}`)

    if (installSkill) {
      const skillDest = paths[target].skill
      if (!dryRun) {
        await mkdir(skillDest, { recursive: true })
        await cp(SKILL_SOURCE, skillDest, { recursive: true })
      }
      summary.push(`[${target}] Skill -> ${skillDest}`)
    }
  }
  return summary
}

export async function loadSavedEnv(homeDir = os.homedir()) {
  const paths = targetPaths(homeDir)
  for (const target of ['antigravity', 'claude', 'cursor']) {
    try {
      const raw = await readFile(paths[target].mcp, 'utf8')
      const data = JSON.parse(raw)
      const env = data?.mcpServers?.['fluent-mcp']?.env
      if (env && typeof env === 'object') return env
    } catch {
      // Ignore missing or unreadable config files
    }
  }
  return {}
}
