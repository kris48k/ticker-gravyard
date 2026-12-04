// Gives about 40% of the stones 1 to 10 starting candles in the database.
// Run:  node --env-file=.env.local scripts/seed-candles.mjs
// Safe to re-run: stones that already have a count are left alone.
import { createRequire } from 'node:module'
import pg from 'pg'

const deaths = createRequire(import.meta.url)('../src/data/deaths.json')
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 })

let added = 0
for (const d of deaths) {
  if (Math.random() >= 0.4) continue
  const count = 1 + Math.floor(Math.random() * 10)
  const r = await pool.query(
    `insert into candles (stone_id, count) values ($1, $2)
     on conflict (stone_id) do nothing`,
    [d.id, count],
  )
  added += r.rowCount ?? 0
}
console.log(`seeded ${added} stones`)
await pool.end()
