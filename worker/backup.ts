/* Backup of the shared data in the D1 database (enquiries, chat conversations, the staff list).
   - Every Monday night the whole set goes by e-mail as a JSON attachment to BACKUP_EMAIL
     (or NOTIFY_EMAIL when BACKUP_EMAIL is not set), so a copy lives outside Cloudflare.
   - The owner can download the same file at any time: /admin → Zaměstnanci → Stáhnout zálohu (GET /api/backup).
   Passwords, two-step keys and login codes are never in the file: after a restore each person sets them again.
   Cloudflare itself also keeps D1 history ("Time Travel": 7 days on the free plan, 30 on the paid one) for a restore to an exact minute. */

import { who } from './staff';
import { Mailer, sendMailWithFile } from './mail';

interface D1 { prepare(sql: string): { all<T>(): Promise<{ results: T[] }> } }
export interface BackupEnv { DB?: D1; ADMIN_PASSWORD?: string; NOTIFY_EMAIL?: string; BACKUP_EMAIL?: string; MAILER?: Mailer }

async function rows(env: BackupEnv, sql: string) {
  try { return (await env.DB!.prepare(sql).all<Record<string, unknown>>()).results; } catch { return []; }
}

/** everything worth keeping, as one JSON text */
export async function snapshot(env: BackupEnv) {
  const leads = await rows(env, 'SELECT n, created_at, data FROM leads ORDER BY n');
  const chats = await rows(env, 'SELECT id, created_at, updated_at, page, lead, msgs FROM chats ORDER BY created_at');
  const staff = await rows(env, 'SELECT email, name, role, active, created_at FROM staff ORDER BY created_at');
  const at = new Date().toISOString();
  return { at, text: JSON.stringify({ format: 'pmphouse-backup-1', at, leads, chats, staff }), counts: { leads: leads.length, chats: chats.length, staff: staff.length } };
}

const fileName = (at: string) => `pmphouse-zaloha-${at.slice(0, 10)}.json`;

/** the weekly e-mail copy; the daily cron calls it, it only sends on Mondays */
export async function weeklyBackup(env: BackupEnv, now = new Date()) {
  if (!env.DB || !env.MAILER || now.getUTCDay() !== 1) return;
  const to = (env.BACKUP_EMAIL || env.NOTIFY_EMAIL || '').split(',').map(a => a.trim()).filter(a => /^[^\s@]+@[^\s@]+$/.test(a));
  if (!to.length) return;
  const s = await snapshot(env);
  const text = [
    'Týdenní záloha dat z webu pmphouse.cz (poptávky, konverzace, seznam zaměstnanců).',
    `Poptávky: ${s.counts.leads}, konverzace: ${s.counts.chats}, zaměstnanci: ${s.counts.staff}.`,
    '', 'Soubor uschovejte. Obsahuje osobní údaje zákazníků, proto ho neposílejte dál.',
  ].join('\n');
  for (const a of to) {
    await sendMailWithFile(env.MAILER, a, `Záloha webu ${s.at.slice(0, 10)}`, text, fileName(s.at), s.text).catch(e => console.log('backup mail', String(e)));
  }
}

/** GET /api/backup: the owner downloads the file */
export async function backupRoute(request: Request, env: BackupEnv, pathname: string): Promise<Response | null> {
  if (pathname !== '/api/backup') return null;
  if (request.method !== 'GET') return new Response('method', { status: 405 });
  const w = await who(request, env as any);
  if (!w || w.s !== 'full' || w.role !== 'owner') return new Response(JSON.stringify({ error: 'owner' }), { status: 403, headers: { 'content-type': 'application/json' } });
  const s = await snapshot(env);
  return new Response(s.text, { headers: {
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
    'content-disposition': `attachment; filename="${fileName(s.at)}"`,
  } });
}
