#!/usr/bin/env node
import { installFluentMcp } from '../src/install.js'
import { startStdioServer } from '../src/server.js'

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
} else {
  await startStdioServer()
}
