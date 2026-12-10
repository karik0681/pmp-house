/* Photos with the company logo burnt into the pixels, so a saved or copied photo still carries the brand.
   Our own photos (/domky, /modely, /montaz, /hero) are read from the static files.
   The older galleries on the company's other sites refuse requests from Cloudflare, so for now they keep the CSS logo (styles.css, .wm);
   /foto/pp/... and /foto/wp/... start working as soon as those photos are allowed or copied here.
   The logo (public/watermark-light.png) goes to the bottom right corner, 22 % of the photo width, like the old CSS overlay.
   Each result is kept in the Cloudflare cache, so a photo is processed once. If processing fails, the original photo is served. */

interface Images {
  info(s: ReadableStream): Promise<{ width?: number; height?: number }>;
  input(s: ReadableStream): any;
}
export interface PhotoEnv {
  ASSETS: { fetch(r: Request | string): Promise<Response> };
  IMAGES?: Images;
}

const OWN = /^\/(domky|modely|montaz|hero)\/[\w.-]+\.(webp|jpe?g|png)$/i;
const REMOTE: Record<string, string> = {
  pp: 'https://pmp-house.cz/images/projekty/',
  wp: 'https://pmp-mobilnidomy.cz/wp-content/uploads/',
};
/* drawings and pictures without a photo: no logo */
const SKIP = /pudorys|cutaway|sestavy/i;

export const isPhoto = (path: string) => OWN.test(path) || /^\/foto\/(pp|wp)\//.test(path);

const stream = (b: ArrayBuffer) => new Response(b).body!;

export async function photo(request: Request, env: PhotoEnv, wait: (p: Promise<unknown>) => void): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  const hit = cache && (await cache.match(request));
  if (hit) return hit;

  let src: Response;
  const m = path.match(/^\/foto\/(pp|wp)\/(.+)$/);
  if (m) {
    const rest = m[2];
    if (rest.includes('..') || !/\.(webp|jpe?g|png)$/i.test(rest)) return new Response('not found', { status: 404 });
    src = await fetch(REMOTE[m[1]] + rest, { cf: { cacheEverything: true, cacheTtl: 86400 } } as RequestInit);
  } else {
    src = await env.ASSETS.fetch(new Request(url.origin + path));
  }
  if (!src.ok) return new Response('not found', { status: 404 });

  const type = src.headers.get('content-type') || 'image/jpeg';
  const bytes = await src.arrayBuffer();
  const headers = { 'Content-Type': type, 'Cache-Control': 'public, max-age=2592000' };
  let out = new Response(bytes, { headers: { ...headers, 'Cache-Control': 'public, max-age=600' } });
  let marked = false;

  if (env.IMAGES && !SKIP.test(path)) {
    try {
      const { width } = await env.IMAGES.info(stream(bytes));
      if (width && width >= 200) {
        const mark = await (await env.ASSETS.fetch(new Request(url.origin + '/watermark-light.png'))).arrayBuffer();
        const w = Math.round(width * 0.22), gap = Math.round(width * 0.03);
        const format = /png/i.test(type) ? 'image/webp' : /webp/i.test(type) ? 'image/webp' : 'image/jpeg';
        const res = (await env.IMAGES.input(stream(bytes))
          .draw(env.IMAGES.input(stream(mark)).transform({ width: w }), { right: gap, bottom: gap, opacity: 0.85 })
          .output({ format, quality: 85 })).response();
        const done = await res.arrayBuffer();
        out = new Response(done, { headers: { ...headers, 'Content-Type': format } });
        marked = true;
      }
    } catch (e) {
      console.log('photo: logo not drawn', path, String(e));
    }
  }
  if (cache && marked) wait(cache.put(request, out.clone()));
  return out;
}
