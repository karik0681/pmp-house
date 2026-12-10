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
    `<a class="b g" href="${b.google}">★ Hodnotit na Googlu</a>` +
    `<a class="b f" href="${b.firmy}">★ Hodnotit na Firmy.cz</a>` +
    `<p class="n">Na Firmy.cz klikněte na tlačítko „Ohodnotit“ u naší pobočky.</p>`);
}

function page(city: string, addr: string, _photo: string, body: string): Response {
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#eef3f1"><title>Hodnocení – PMP House${city ? ' ' + city : ''}</title><style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 16px;
font-family:Outfit,Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2a24;
background:radial-gradient(120% 80% at 10% 0%,#ffffff 0%,#eef4f1 45%,#e4ece8 100%)}
main{width:100%;max-width:420px;text-align:center;padding:34px 24px 26px;border-radius:32px;
background:linear-gradient(160deg,#ffffffd9,#ffffff99);border:1px solid #ffffffcc;
box-shadow:0 1px 0 #fff inset,0 20px 50px #2e4a3a1f;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)}
.lg{height:46px;margin-bottom:6px}.line{width:150px;height:3px;border-radius:3px;background:#e3ae2c;margin:0 auto 22px}
.k{font-size:12px;letter-spacing:.12em;color:#6b7470;font-weight:700}
h1{font-size:30px;line-height:1.1;color:#163d22;margin:8px 0 10px;font-weight:800}
.st{color:#e8ac24;font-size:22px;letter-spacing:5px}.s{color:#59625d;margin:8px 0 20px;font-size:15px}
.b{display:flex;align-items:center;justify-content:center;gap:10px;padding:16px;margin:12px 0;border-radius:18px;font-weight:700;font-size:17px;
text-decoration:none;background:#ffffffcc;border:1.5px solid;box-shadow:0 6px 18px #2e4a3a14}
.g{color:#1a73e8;border-color:#1a73e855}.f{color:#cc0000;border-color:#cc000055}
.n{font-size:12.5px;color:#7a837e;margin:14px 0 0}
.br{margin-top:22px;padding-top:16px;border-top:1px solid #dfe6e2;font-size:14px;color:#59625d}.br b{display:block;color:#163d22;font-size:16px;margin-bottom:2px}
.list a{display:block;padding:15px;margin:10px 0;border-radius:18px;background:#ffffffcc;border:1.5px solid #163d2233;color:#163d22;font-weight:700;text-decoration:none}
</style></head><body><main>
<img class="lg" src="/gbp/pmphouse-logo-v2.png" alt="PMP House"><div class="line"></div>
<div class="k">VAŠE ZPĚTNÁ VAZBA</div><h1>${city ? 'Byli jste s námi spokojeni?' : 'Vyberte pobočku'}</h1>
${city ? '<div class="st">★★★★★</div><p class="s">Ohodnoťte nás na Googlu nebo Firmy.cz.<br>Zabere to jen chvilku a moc nám tím pomůžete.</p>' : ''}
<div class="${city ? '' : 'list'}">${body}</div>
${city ? `<div class="br"><b>PMP House · ${city}</b>${addr}</div>` : ''}
</main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
