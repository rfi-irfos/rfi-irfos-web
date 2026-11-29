// Build gate for the "Integrates with" band: src/content/integrationCatalog.json must match the portal's connector
// catalog. The build host has no rfi-soc checkout, so without one this only warns; with one (local, ship.sh) a
// difference fails. Fix: node scripts/sync-integrations.mjs, then commit the JSON.
// Optional argument: path to the rfi-soc checkout.
import { readFileSync } from 'node:fs'
import { OUT, findRepo, readCatalog } from './sync-integrations.mjs'

const have = JSON.parse(readFileSync(OUT, 'utf8'))
if (!Array.isArray(have.entries) || have.entries.length === 0) { console.error('check-integrations: integrationCatalog.json has no entries'); process.exit(1) }
const cat = readCatalog(findRepo(process.argv[2]))
if (!cat) {
  console.warn(`check-integrations: no rfi-soc checkout reachable, skipped (JSON from rfi-soc ${have.source.commit}, ${have.generated})`)
  process.exit(0)
}
const a = new Map(have.entries.map(e => [e.id, e.name])), b = new Map(cat.entries.map(e => [e.id, e.name]))
const missing = [...b.keys()].filter(id => !a.has(id)), extra = [...a.keys()].filter(id => !b.has(id))
const renamed = [...b.keys()].filter(id => a.has(id) && a.get(id) !== b.get(id))
if (missing.length || extra.length || renamed.length) {
  console.error(`check-integrations: band is stale against rfi-soc ${cat.commit}: missing [${missing}] removed [${extra}] renamed [${renamed}]. Run node scripts/sync-integrations.mjs and commit.`)
  process.exit(1)
}
console.log(`check-integrations: ${have.entries.length} entries match rfi-soc ${cat.commit}`)
