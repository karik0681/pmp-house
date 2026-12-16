// Turns a backup file (pmphouse-zaloha-YYYY-MM-DD.json, from the weekly e-mail or /admin) into SQL
// that puts the enquiries and chat conversations back into the D1 database.
//
//   node scripts/restore-backup.mjs pmphouse-zaloha-2026-12-21.json > restore.sql
//   npx wrangler d1 execute pmp-house-leads --remote --file restore.sql
//
// Existing rows with the same number / id are replaced; nothing else is deleted.
// Staff accounts are not restored (the file has no passwords): the owner adds people again in /admin.
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: node scripts/restore-backup.mjs <backup.json>'); process.exit(1); }
const b = JSON.parse(readFileSync(file, 'utf8'));
if (b.format !== 'pmphouse-backup-1') { console.error('not a PMP House backup file'); process.exit(1); }

const q = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const out = [
  'CREATE TABLE IF NOT EXISTS leads (n INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, data TEXT NOT NULL);',
  'CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, page TEXT, lead TEXT, msgs TEXT NOT NULL);',
];
for (const l of b.leads) out.push(`INSERT OR REPLACE INTO leads (n, created_at, data) VALUES (${q(l.n)}, ${q(l.created_at)}, ${q(l.data)});`);
for (const c of b.chats) out.push(`INSERT OR REPLACE INTO chats (id, created_at, updated_at, page, lead, msgs) VALUES (${q(c.id)}, ${q(c.created_at)}, ${q(c.updated_at)}, ${q(c.page)}, ${q(c.lead)}, ${q(c.msgs)});`);
process.stdout.write(out.join('\n') + '\n');
console.error(`backup ${b.at}: ${b.leads.length} enquiries, ${b.chats.length} conversations (staff: add again in /admin)`);
