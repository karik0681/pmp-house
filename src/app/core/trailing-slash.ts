import { DefaultUrlSerializer, UrlTree } from '@angular/router';

/* Every page is built as a folder (modely/index.html), so the server answers /modely with a redirect to /modely/.
   Links written by the router end with "/" too, so neither visitors nor Google go through that redirect. */
export class TrailingSlashSerializer extends DefaultUrlSerializer {
  override serialize(tree: UrlTree): string {
    const url = super.serialize(tree);
    const cut = url.search(/[?#]/);
    const path = cut < 0 ? url : url.slice(0, cut);
    const rest = cut < 0 ? '' : url.slice(cut);
    if (path === '/' || path.endsWith('/') || /\.[a-z0-9]{2,5}$/i.test(path)) return url;
    return path + '/' + rest;
  }
}
