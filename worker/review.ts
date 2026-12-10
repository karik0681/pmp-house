/* Short review links for printed QR codes: pmphouse.cz/r/<branch>.
   The page offers both places to leave a review (Google and Firmy.cz) for that branch.
   /r/<branch>/google and /r/<branch>/firmy go straight to one of them.
   If Google or Firmy.cz change their addresses, only this list changes; printed codes keep working. */

const BRANCHES: Record<string, { name: string; city: string; addr: string; photo: string; google: string; firmy: string }> = {
  usti: {
    name: 'Ústí nad Labem – Povrly', city: 'Ústí nad Labem', addr: 'Roztoky 9, 403 32 Povrly', photo: '/hodnoceni/mapa-usti.webp',
    google: 'https://search.google.com/local/writereview?placeid=ChIJCeo-TqqECUcRrChJ2d4MuWo',
    firmy: 'https://www.firmy.cz/detail/13420079',
  },
  praha: {
    name: 'Praha – Horní Počernice', city: 'Praha', addr: 'Náchodská 116/208, Horní Počernice', photo: '/hodnoceni/mapa-praha.webp',
    google: 'https://search.google.com/local/writereview?placeid=ChIJw5gZhnbzC0cR2GHeSBFyB1s',
    firmy: 'https://www.firmy.cz/detail/14112322',
  },
  brno: {
    name: 'Brno – Hodějice', city: 'Brno', addr: 'Hodějice 397, 684 01 Hodějice', photo: '/hodnoceni/mapa-brno.webp',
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
    const list = Object.entries(BRANCHES).map(([k, v]) => `<a href="/r/${k}">${v.name}</a>`).join('');
    return page('', '', '', list);
  }
  if (target === 'google' || target === 'firmy') return Response.redirect(b[target], 302);
  return page(b.city, b.addr, b.photo,
    `<a class="b" href="${b.google}"><i>★</i>Hodnotit na Googlu<em>→</em></a>` +
    `<a class="b" href="${b.firmy}"><i>★</i>Hodnotit na Firmy.cz<em>→</em></a>` +
    `<p class="n">Na Firmy.cz klikněte na tlačítko „Ohodnotit“ u naší pobočky.</p>`);
}

function page(city: string, addr: string, map: string, body: string): Response {
  const hero = city
    ? `<div class="hero" style="background-image:url('${map}')"><span class="pin"></span><img class="ct" src="/hodnoceni/kontejner.webp" alt="">
<div class="cap"><small>Pobočka ${city}</small><b>${addr}</b></div><span class="osm">Mapa © OpenStreetMap</span></div>`
    : '';
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#1b1a19"><title>Hodnocení – PMP House${city ? ' ' + city : ''}</title><style>
@font-face{font-family:Barlow;font-weight:900;src:url(/hodnoceni/barlow-condensed-latin-900-normal.woff2) format('woff2');unicode-range:U+0000-00FF}
@font-face{font-family:Barlow;font-weight:900;src:url(/hodnoceni/barlow-condensed-latin-ext-900-normal.woff2) format('woff2');unicode-range:U+0100-024F,U+1E00-1EFF}
@font-face{font-family:Cabin;font-weight:500;src:url(/hodnoceni/cabin-latin-500-normal.woff2) format('woff2');unicode-range:U+0000-00FF}
@font-face{font-family:Cabin;font-weight:500;src:url(/hodnoceni/cabin-latin-ext-500-normal.woff2) format('woff2');unicode-range:U+0100-024F,U+1E00-1EFF}
@font-face{font-family:Cabin;font-weight:700;src:url(/hodnoceni/cabin-latin-700-normal.woff2) format('woff2');unicode-range:U+0000-00FF}
@font-face{font-family:Cabin;font-weight:700;src:url(/hodnoceni/cabin-latin-ext-700-normal.woff2) format('woff2');unicode-range:U+0100-024F,U+1E00-1EFF}
*{box-sizing:border-box}body{margin:0;background:#1b1a19;color:#fff;font:500 16px/1.4 Cabin,system-ui,sans-serif}
main{max-width:480px;margin:0 auto;padding:20px 18px 34px}
.top{display:flex;justify-content:space-between;align-items:center}.top img{height:30px}
.pill{background:#fff;color:#1b1a19;font-weight:700;font-size:13px;padding:7px 14px;border-radius:20px}
h1{font:900 clamp(58px,17vw,84px)/.92 Barlow,Impact,sans-serif;text-transform:uppercase;margin:26px 0 20px;
background:linear-gradient(90deg,#a8e6be,#f6d678 35%,#f6bea0 65%,#c8aaf0);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero{position:relative;aspect-ratio:11/8;border-radius:24px;overflow:hidden;background:#333 center/cover}
.hero:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#1b1a1900 45%,#1b1a19f0 100%)}
.pin{position:absolute;left:30%;top:44%;width:22px;height:22px;margin:-11px;border-radius:50%;background:#f6cc40;border:5px solid #1b1a19;box-shadow:0 0 0 14px #f6cc4066,0 0 0 30px #f6cc4033;z-index:1}
.ct{position:absolute;right:4%;top:22%;width:58%;filter:drop-shadow(0 14px 14px #0008);z-index:1}
.cap{position:absolute;left:18px;bottom:16px;right:18px;z-index:2}.cap small{display:block;color:#dcdad6;font-size:14px}.cap b{font-size:20px}
.osm{position:absolute;right:12px;bottom:4px;font-size:9px;color:#999;z-index:2}
h2{font:900 40px/1 Barlow,Impact,sans-serif;text-transform:uppercase;margin:28px 0 6px}.s{color:#c8c6c2;margin:0 0 16px}
.b{display:flex;align-items:center;gap:12px;background:#fff;color:#1b1a19;text-decoration:none;font-weight:700;font-size:18px;padding:17px 22px;border-radius:40px;margin:12px 0}
.b i{font-style:normal;color:#e6aa14;font-size:20px}.b em{margin-left:auto;font-style:normal}
.n{font-size:13px;color:#a09e9a;margin:14px 0 0}
.list a{display:block;background:#fff;color:#1b1a19;text-decoration:none;font-weight:700;padding:17px 22px;border-radius:40px;margin:12px 0}
footer{border-top:1px solid #3a3836;margin-top:30px;padding-top:16px;display:flex;justify-content:space-between;font-size:14px;color:#c8c6c2}
footer a{color:#fff;font-weight:700;text-decoration:none}
</style></head><body><main><div class="top"><img src="/watermark-light.png" alt="PMP House"><span class="pill">POBOČKA</span></div>
<h1>Ohodnoťte nás</h1>${hero}<h2>${city ? 'Děkujeme!' : 'Vyberte pobočku'}</h2><p class="s">${city ? 'Hodnocení zabere jen minutu a moc nám pomůže.' : ''}</p>
<div class="${city ? '' : 'list'}">${body}</div><footer><a href="/">pmphouse.cz</a><span>Praha · Brno · Ústí</span></footer></main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
