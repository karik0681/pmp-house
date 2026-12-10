/* Short review links for printed QR codes: pmphouse.cz/r/<branch>.
   The page offers both places to leave a review (Google and Firmy.cz) for that branch.
   /r/<branch>/google and /r/<branch>/firmy go straight to one of them.
   If Google or Firmy.cz change their addresses, only this list changes; printed codes keep working. */

const BRANCHES: Record<string, { name: string; city: string; addr: string; photo: string; google: string; firmy: string }> = {
  usti: {
    name: 'Ústí nad Labem – Povrly', city: 'Ústí nad Labem', addr: 'Roztoky 9, 403 32 Povrly', photo: '/gbp/pmphouse-roztoky-1.jpg',
    google: 'https://search.google.com/local/writereview?placeid=ChIJCeo-TqqECUcRrChJ2d4MuWo',
    firmy: 'https://www.firmy.cz/detail/13420079',
  },
  praha: {
    name: 'Praha – Horní Počernice', city: 'Praha', addr: 'Náchodská 116/208, Praha 9 – Horní Počernice', photo: '/gbp/pmphouse-praha-kancelar-budova.jpg',
    google: 'https://search.google.com/local/writereview?placeid=ChIJw5gZhnbzC0cR2GHeSBFyB1s',
    firmy: 'https://www.firmy.cz/detail/14112322',
  },
  brno: {
    name: 'Brno – Hodějice', city: 'Brno', addr: 'Hodějice 397, 684 01 Hodějice', photo: '/gbp/pmphouse-hodejice-1.jpg',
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
    const list = Object.entries(BRANCHES).map(([k, v]) => `<a class="b d" href="/r/${k}">${v.name}</a>`).join('');
    return page('', '', '', list);
  }
  if (target === 'google' || target === 'firmy') return Response.redirect(b[target], 302);
  return page(b.city, b.addr, b.photo,
    `<a class="b g" href="${b.google}"><span>★★★★★</span>Hodnotit na Googlu</a>` +
    `<a class="b f" href="${b.firmy}"><span>★★★★★</span>Hodnotit na Firmy.cz</a>` +
    `<p class="n">Na Firmy.cz klikněte na tlačítko „Ohodnotit“ u naší pobočky.</p>`);
}

function page(city: string, addr: string, photo: string, body: string): Response {
  const head = city
    ? `<header style="background-image:linear-gradient(180deg,#141a2299 0%,#141a22cc 60%,#141a22 100%),url('${photo}')">
<img class="lg" src="/watermark-light.png" alt="PMP House"><span class="pill">POBOČKA</span><h1>${city}</h1><p class="ad">${addr}</p></header>`
    : `<header class="plain"><img class="lg" src="/watermark-light.png" alt="PMP House"><h1>Vyberte pobočku</h1></header>`;
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#141a22"><title>Hodnocení – PMP House${city ? ' ' + city : ''}</title><style>
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f2f3f5;color:#141a22}
header{background:#141a22 center/cover;color:#fff;padding:26px max(24px,calc(50% - 214px)) 90px}header.plain{padding-bottom:80px}
.lg{height:30px;display:block;margin-bottom:56px}.pill{display:inline-block;background:#f6cc40;color:#141a22;font-weight:800;font-size:12px;letter-spacing:.08em;padding:6px 12px;border-radius:20px}
h1{font-size:40px;line-height:1.05;margin:12px 0 6px;font-weight:800}.ad{margin:0;color:#f6cc40;font-weight:600;font-size:15px}
main{max-width:460px;margin:-60px auto 30px;padding:0 16px}.card{background:#fff;border-radius:22px;padding:26px 20px 18px;box-shadow:0 12px 34px #141a2222;text-align:center}
.card h2{margin:0 0 4px;font-size:22px}.card .s{margin:0 0 18px;color:#5f6876;font-size:15px}
.b{display:flex;flex-direction:column;align-items:center;padding:16px;margin:12px 0;border-radius:14px;font-weight:700;font-size:18px;text-decoration:none;color:#fff;background:#141a22}
.b span{font-size:14px;letter-spacing:3px;color:#f6cc40;margin-bottom:2px}.g{background:#1a73e8}.f{background:#cc0000}.d{background:#141a22}
.n{font-size:13px;color:#5f6876;margin:14px 0 4px}footer{text-align:center;font-size:13px;color:#5f6876;margin:18px 0 30px}footer a{color:#141a22;font-weight:700;text-decoration:none}
</style></head><body>${head}<main><div class="card"><h2>Děkujeme, že nás hodnotíte</h2><p class="s">Zabere to jen minutu a moc nám pomůže.</p>${body}</div>
<footer><a href="/">pmphouse.cz</a> · obytné kontejnery a mobilní domy</footer></main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
