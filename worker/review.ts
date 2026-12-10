/* Short review links for printed QR codes: pmphouse.cz/r/<branch>.
   The page offers both places to leave a review (Google and Firmy.cz) for that branch.
   /r/<branch>/google and /r/<branch>/firmy go straight to one of them.
   If Google or Firmy.cz change their addresses, only this list changes; printed codes keep working. */

const BRANCHES: Record<string, { name: string; google: string; firmy: string }> = {
  usti: {
    name: 'Ústí nad Labem – Povrly',
    google: 'https://search.google.com/local/writereview?placeid=ChIJCeo-TqqECUcRrChJ2d4MuWo',
    firmy: 'https://www.firmy.cz/detail/13420079',
  },
  praha: {
    name: 'Praha – Horní Počernice',
    google: 'https://search.google.com/local/writereview?placeid=ChIJw5gZhnbzC0cR2GHeSBFyB1s',
    firmy: 'https://www.firmy.cz/detail/14112322',
  },
  brno: {
    name: 'Brno – Hodějice',
    google: 'https://search.google.com/local/writereview?placeid=ChIJ08OGMYTnEkcRATHo4PzIorc',
    firmy: 'https://www.firmy.cz/detail/13419644',
  },
};
/* other names people may type or that older prints used */
const ALIAS: Record<string, string> = { roztoky: 'usti', povrly: 'usti', hodejice: 'brno' };

export const isReview = (path: string) => /^\/r(\/|$)/.test(path);

export function review(path: string): Response {
  const [, , raw = '', target = ''] = path.toLowerCase().split('/');
  const id = ALIAS[raw] ?? raw;
  const b = BRANCHES[id];
  if (!b) {
    const list = Object.entries(BRANCHES).map(([k, v]) => `<a class="b" href="/r/${k}">${v.name}</a>`).join('');
    return page('Vyberte pobočku', list);
  }
  if (target === 'google' || target === 'firmy') return Response.redirect(b[target], 302);
  return page(b.name,
    `<a class="b g" href="${b.google}">★ Hodnotit na Googlu</a>` +
    `<a class="b f" href="${b.firmy}">★ Hodnotit na Firmy.cz</a>` +
    `<p class="n">Na Firmy.cz klikněte na „Ohodnotit“ u naší firmy.</p>`);
}

function page(title: string, body: string): Response {
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Hodnocení – PMP House</title><style>
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f4f5f7;color:#1d2433;display:flex;min-height:100vh;align-items:center;justify-content:center}
main{background:#fff;max-width:420px;width:calc(100% - 32px);padding:28px 22px;border-radius:18px;box-shadow:0 8px 30px #0001;text-align:center}
img{height:44px;margin-bottom:10px}h1{font-size:20px;margin:6px 0 4px}p{margin:0 0 18px;color:#5b6475}
.b{display:block;padding:16px;margin:12px 0;border-radius:12px;font-weight:700;font-size:17px;text-decoration:none;color:#fff;background:#1d2433}
.g{background:#1a73e8}.f{background:#cc0000}.n{font-size:13px;margin-top:14px}</style></head><body><main>
<img src="/gbp/pmphouse-logo-v2.png" alt="PMP House"><h1>Děkujeme za vaše hodnocení</h1><p>${title}</p>${body}</main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
