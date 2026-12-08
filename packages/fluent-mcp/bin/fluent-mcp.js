#!/usr/bin/env node
import { installFluentMcp, loadSavedEnv } from '../src/install.js'
import { executeTool, startStdioServer } from '../src/server.js'

const args = process.argv.slice(2)

if (args[0] === 'install') {
  const getArg = (flag, fallback = '') => {
    const idx = args.indexOf(flag)
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback
  }
  const targetArg = getArg('--target', 'antigravity')
  const targets = targetArg === 'all' ? ['antigravity', 'codex', 'claude', 'cursor'] : [targetArg]
  const dryRun = args.includes('--dry-run')
  const installSkill = !args.includes('--no-skill')

  const lines = await installFluentMcp({
    targets,
    backendUrl: getArg('--backend-url') || undefined,
    email: getArg('--email'),
    password: getArg('--password'),
    installSkill,
    dryRun,
  })
  for (const line of lines) {
    console.log(`${dryRun ? '[DRY RUN] ' : ''}${line}`)
  }
} else if (args[0] === 'tools' || args[0] === 'list' || args[0] === '--help' || args[0] === '-h') {
  const help = await executeTool('fluent_help')
  console.log(JSON.stringify(help, null, 2))
} else if (args[0] === 'call') {
  const toolName = args[1]
  if (!toolName) {
    console.error('Usage: fluent-mcp call <tool_name> [json_args]')
    process.exit(1)
  }
  const savedEnv = await loadSavedEnv()
  for (const [k, v] of Object.entries(savedEnv)) {
    if (!process.env[k] && v) process.env[k] = String(v)
  }
  const parsedArgs = args[2] ? JSON.parse(args[2]) : {}
  const result = await executeTool(toolName, parsedArgs)
  console.log(JSON.stringify(result, null, 2))
} else {
  await startStdioServer()
}
