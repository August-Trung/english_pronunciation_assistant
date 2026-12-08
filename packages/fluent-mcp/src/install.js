import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_BACKEND_URL } from './client.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SKILLS_ROOT = path.resolve(__dirname, '..', 'skills')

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
      skillsDir: path.join(home, '.gemini', 'config', 'skills'),
    },
    claude: {
      mcp: path.join(home, '.claude.json'),
      skillsDir: path.join(home, '.claude', 'skills'),
    },
    cursor: {
      mcp: path.join(home, '.cursor', 'mcp.json'),
      skillsDir: path.join(home, '.cursor', 'skills'),
    },
    codex: {
      mcp: path.join(home, '.codex', 'config.toml'),
      skillsDir: path.join(home, '.agents', 'skills'),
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
      const entries = await readdir(SKILLS_ROOT, { withFileTypes: true })
      const skillFolders = entries.filter((e) => e.isDirectory()).map((e) => e.name)
      const destRoot = paths[target].skillsDir
      if (!dryRun) {
        await mkdir(destRoot, { recursive: true })
        for (const name of skillFolders) {
          await cp(path.join(SKILLS_ROOT, name), path.join(destRoot, name), { recursive: true })
        }
      }
      summary.push(`[${target}] Skills (${skillFolders.length}) -> ${destRoot}`)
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
