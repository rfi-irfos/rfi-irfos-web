// Writes src/content/integrationCatalog.json from the portal's connector catalog (rfi-soc lib/connector-catalog.ts),
// so the "Integrates with" band follows what the portal really connects (Simeon 29.11.). Only status "live" and
// "export" count; "request" is not built. The website builds without rfi-soc, so this runs by hand and in scripts/ship.sh,
// and the JSON is committed.
// Usage: node scripts/sync-integrations.mjs [path-to-rfi-soc-checkout]   (default: ../../rfi-soc, next to this repo)
// Reads origin/main of that checkout (git show), falls back to the working file when there is no origin/main.
// Date and commit change only when the entries change, so an unrelated rfi-soc commit does not dirty the repo.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url))
export const OUT = resolve(HERE, '../src/content/integrationCatalog.json')
const CATALOG = 'lib/connector-catalog.ts'

export function findRepo(arg) {
  const repo = resolve(arg ?? resolve(HERE, '../../../rfi-soc'))
  return existsSync(resolve(repo, CATALOG)) || existsSync(resolve(repo, '.git')) ? repo : null
}

// Returns { entries, commit } or null when no rfi-soc checkout is reachable.
export function readCatalog(repo) {
  if (!repo) return null
  let text, commit
  try {
    text = execFileSync('git', ['-C', repo, 'show', `origin/main:${CATALOG}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    commit = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'origin/main'], { encoding: 'utf8' }).trim()
  } catch {
    const file = resolve(repo, CATALOG)
    if (!existsSync(file)) return null
    text = readFileSync(file, 'utf8')
    commit = 'working-tree'
  }
  // e("id", "Name", "category", "status", ...) is the catalog's row helper.
  const rows = [...text.matchAll(/^\s*e\("([a-z0-9_]+)",\s*"([^"]+)",\s*"([a-z]+)",\s*"(live|request|export)"/gm)]
  if (rows.length < 20) throw new Error(`only ${rows.length} catalog rows parsed from ${CATALOG}: format changed, fix the parser`)
  const entries = rows.filter(r => r[4] !== 'request').map(r => ({ id: r[1], name: r[2], category: r[3], status: r[4] }))
    .sort((a, b) => a.id.localeCompare(b.id))
  return { entries, commit }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repo = findRepo(process.argv[2])
  const cat = readCatalog(repo)
  if (!cat) { console.error(`sync-integrations: no rfi-soc checkout at ${repo ?? '(default)'}; pass the path as argument`); process.exit(1) }
  const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null
  if (old && JSON.stringify(old.entries) === JSON.stringify(cat.entries)) {
    console.log(`integrationCatalog.json is current (${cat.entries.length} entries, rfi-soc ${old.source.commit})`)
  } else {
    const out = { source: { repo: 'rfi-soc', file: CATALOG, commit: cat.commit }, generated: new Date().toISOString().slice(0, 10), entries: cat.entries }
    writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n')
    console.log(`integrationCatalog.json updated (${cat.entries.length} entries, rfi-soc ${cat.commit})`)
  }
}
