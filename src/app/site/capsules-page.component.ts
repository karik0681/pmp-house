import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SeoService } from '../core/seo.service';
import { I18nService } from '../core/i18n.service';
import { SETTINGS } from '../core/settings';
import { money } from '../core/format';
import { SourceService } from '../core/source.service';
import { TrackingService } from '../core/tracking.service';
import { LeadsService } from '../leads/leads.service';
import { CAPSULES, CAPSULES_LIVE, COMPARE, Capsule, FAQ, FEATURES } from './capsules.data';

/** Line icons for the equipment grid: our own constant SVG paths. */
const ICONS: Record<string, string> = {
  view: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/>',
  frame: '<path d="M4 20V8l8-4 8 4v12"/><path d="M4 8h16M8 20v-8h8v8"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  blind: '<path d="M4 4h16M5 4v10M19 4v10M5 8h14M5 12h14M12 14v5"/>',
  film: '<rect x="3" y="6" width="14" height="12" rx="2"/><path d="M17 10l4-2v8l-4-2"/>',
};

/** /mobilni-domky: the two last space-style mobile homes, Venus and Jupiter. A temporary sales page (see CAPSULES_LIVE). */
@Component({
  selector: 'app-capsules-page',
  imports: [RouterLink],
  template: `
    <main class="kp">
      <section class="kp-hero">
        <div class="kp-hero-t">
          <p class="crumbs"><a routerLink="/">Domů</a> <span aria-hidden="true">/</span> Mobilní domky Venus a Jupiter</p>
          <p class="kp-badge"><i></i>{{ left() }} skladem · k vidění v Praze</p>
          <h1>Bydlení, které vypadá jako <span class="kp-grad">z budoucnosti</span></h1>
          <p class="kp-lead">Mobilní domky Venus a Jupiter: panoramatická okna 270°, terasa, chytrá domácnost. Prodáváme poslední dva kusy.</p>
          <ul class="kp-chips"><li>Okna 270°</li><li>28 a 38 m²</li><li>Prohlídka v Praze</li></ul>
          <div class="cta">
            <a class="btn kp-btn" href="#domky" (click)="go('domky', $event)">Vybrat domek <span aria-hidden="true">→</span></a>
            <a class="btn kp-btn-o" href="#prohlidka" (click)="go('prohlidka', $event)">Domluvit prohlídku</a>
          </div>
        </div>
        <div class="kp-media" [class.is-on]="playing()">
          <video #vid src="/domky/video.mp4" poster="/domky/video-poster.webp" [muted]="true" [loop]="!playing()" playsinline preload="metadata"
            [attr.autoplay]="motion ? '' : null" [controls]="playing()" aria-label="Video: prohlídka domku Jupiter zvenku i zevnitř"></video>
          @if (!playing()) {
            <button type="button" class="kp-play" (click)="play(vid)"><i aria-hidden="true"></i>Přehrát video se zvukem · 0:48</button>
          }
        </div>
      </section>

      <section class="kp-sec" id="domky"><div class="wrap">
        <h2 class="rv">Dva modely. Dva poslední kusy.</h2>
        <div class="kp-duo">
          @for (c of capsules; track c.id) {
            <article class="kp-card rv" [class.is-sold]="c.status === 'sold'">
              <div class="kp-gal">
                <button type="button" class="kp-main" [attr.aria-label]="'Zvětšit fotku ' + c.name" (click)="open(c, shown()[c.id])">
                  @for (p of c.photos; track p; let i = $index) {
                    <img [class.on]="shown()[c.id] === i" [src]="'/domky/' + p + '-1200.webp'" [attr.srcset]="'/domky/' + p + '-600.webp 600w, /domky/' + p + '-1200.webp 1200w'"
                      sizes="(max-width: 900px) 100vw, 620px" width="1200" height="1600" [attr.loading]="i ? 'lazy' : null" [alt]="alt(c, p)">
                  }
                </button>
                <div class="kp-thumbs">
                  @for (p of c.photos; track p; let i = $index) {
                    <button type="button" [attr.aria-pressed]="shown()[c.id] === i" [attr.aria-label]="'Fotka ' + (i + 1)" (click)="pick(c, i)">
                      <img [src]="'/domky/' + p + '-600.webp'" width="600" height="800" loading="lazy" alt=""></button>
                  }
                </div>
              </div>
              <div class="kp-b">
                <p class="kp-st" [attr.data-st]="c.status">{{ statusText(c) }}</p>
                <h3>{{ c.name }} <small>{{ c.code }}</small></h3>
                <p class="kp-line">{{ c.line }}</p>
                <dl class="kp-facts">@for (f of c.facts; track f.k) { <div><dt>{{ f.k }}</dt><dd>{{ f.v }}</dd></div> }</dl>
                <p>{{ c.text }}</p>
                <p class="kp-price">{{ c.price ? money(c.price) : 'Cena na dotaz' }}@if (c.price) { <small>bez DPH</small> }</p>
                @if (c.status !== 'sold') {
                  <a class="btn kp-btn" href="#prohlidka" (click)="want(c.id, $event)">Mám zájem o {{ c.name }}</a>
                }
              </div>
            </article>
          }
        </div>
      </div></section>

      <section class="kp-sec kp-cmp"><div class="wrap">
        <h2 class="rv">Venus, nebo Jupiter?</h2>
        <div class="kp-tbl rv" role="table" aria-label="Srovnání domků">
          <div class="kp-tr kp-th" role="row"><span role="columnheader"></span>@for (c of capsules; track c.id) { <span role="columnheader">{{ c.name }}</span> }</div>
          @for (r of compare; track r[0]) {
            <div class="kp-tr" role="row"><span role="rowheader">{{ r[0] }}</span><span role="cell">{{ r[1] }}</span><span role="cell">{{ r[2] }}</span></div>
          }
        </div>
        <div class="kp-plans">
          @for (c of capsules; track c.id) {
            @if (c.plan; as pl) {
              <figure class="rv"><img [src]="pl.src" [attr.width]="pl.w" [attr.height]="pl.h" loading="lazy" [alt]="'Půdorys ' + c.name + ' s popisem materiálů'">
                <figcaption>Půdorys {{ c.name }}: z čeho je domek postavený</figcaption></figure>
            }
          }
        </div>
      </div></section>

      <section class="kp-sec"><div class="wrap">
        <h2 class="rv">Co mají oba domky</h2>
        <div class="kp-feat">
          @for (f of features; track f.h; let i = $index) {
            <div class="rv" [style.transition-delay]="(i % 3) * 90 + 'ms'">
              <span class="kp-ic" aria-hidden="true" [innerHTML]="icon(f.icon)"></span>
              <h3>{{ f.h }}</h3><p>{{ f.p }}</p>
            </div>
          }
        </div>
      </div></section>

      <section class="kp-sec kp-cut"><div class="wrap kp-cut-g">
        <div class="rv">
          <h2>Postavené jako letadlo, izolované jako dům</h2>
          <ul>
            <li>Seizmicky odolná ocelová konstrukce</li>
            <li>Plášť z hliníkových panelů s fluorokarbonovou barvou</li>
            <li>Prosklená stěna z trojskla LOW-E (6+12A+6+12A+6)</li>
            <li>Okna a dveře z izolačního dvojskla LOW-E</li>
            <li>Izolace 60 mm PUR pěna + 60 mm XPS</li>
            <li>Elektroinstalace Schneider, Chint, Panasonic, Midea</li>
          </ul>
        </div>
        <img class="rv" src="/domky/cutaway-1280.webp" width="1280" height="400" loading="lazy" alt="Řez domkem: vrstvy konstrukce, izolace a skel">
      </div></section>

      <section class="kp-sec kp-faq"><div class="wrap duo">
        <h2 class="rv">Časté otázky</h2>
        <div class="rv">@for (f of faq; track f.q) { <details><summary>{{ f.q }}</summary><p>{{ f.a }}</p></details> }</div>
      </div></section>

      <section class="kp-sec kp-form" id="prohlidka"><div class="wrap duo">
        <div class="rv">
          <h2>Přijeďte se podívat</h2>
          <p class="kp-lead">Oba domky stojí v Praze. Napište nám a domluvíme prohlídku, cenu i dopravu na vaše místo.</p>
          <p class="kp-tel"><a [href]="'tel:+' + s.whatsapp">{{ s.phone }}</a></p>
          <p><a class="btn btn-wa" [href]="'https://wa.me/' + s.whatsapp + '?text=' + waText" target="_blank" rel="noopener">WhatsApp</a></p>
        </div>
        @if (sent()) {
          <p class="kp-ok rv in" role="status">Děkujeme. Ozveme se vám do 1 pracovního dne a domluvíme prohlídku.</p>
        } @else {
          <form class="kp-f rv" novalidate (submit)="send($event)">
            <div class="kp-pick" role="radiogroup" aria-label="Který domek vás zajímá">
              @for (o of options; track o.id) {
                <button type="button" role="radio" [attr.aria-checked]="model() === o.id" (click)="model.set(o.id)">{{ o.label }}</button>
              }
            </div>
            <label class="fld"><span>Jméno</span><input autocomplete="name" [value]="name()" (input)="name.set($any($event.target).value)"></label>
            <div class="ct-two">
              <label class="fld"><span>Telefon</span><input type="tel" autocomplete="tel" [value]="phone()" (input)="phone.set($any($event.target).value)"></label>
              <label class="fld"><span>E-mail</span><input type="email" autocomplete="email" [value]="email()" (input)="email.set($any($event.target).value)"></label>
            </div>
            <label class="fld"><span>Kam byste domek postavili? (nepovinné)</span><input [value]="place()" (input)="place.set($any($event.target).value)"></label>
            <label class="ct-chk"><input type="checkbox" [checked]="gdpr()" (change)="gdpr.set($any($event.target).checked)"><span>{{ t('gdpr') }}</span></label>
            @if (err()) { <p class="note warn" role="alert">{{ err() }}</p> }
            <button type="submit" class="btn kp-btn" [disabled]="saving()">{{ saving() ? 'Odesíláme…' : 'Domluvit prohlídku' }}</button>
          </form>
        }
      </div></section>

      @if (box(); as b) {
        <div class="kp-box" role="dialog" aria-modal="true" [attr.aria-label]="b.c.name" (click)="box.set(null)">
          <img [src]="'/domky/' + b.c.photos[b.i] + '-1200.webp'" [alt]="alt(b.c, b.c.photos[b.i])" (click)="$event.stopPropagation(); step(1)">
          <button type="button" class="bb kp-x" aria-label="Zavřít" (click)="box.set(null)">×</button>
          <button type="button" class="bb kp-prev" aria-label="Předchozí" (click)="$event.stopPropagation(); step(-1)">‹</button>
          <button type="button" class="bb kp-next" aria-label="Další" (click)="$event.stopPropagation(); step(1)">›</button>
        </div>
      }
    </main>`,
})
export class CapsulesPageComponent {
  private i18n = inject(I18nService);
  private leads = inject(LeadsService);
  private source = inject(SourceService);
  private tr = inject(TrackingService);
  private host = inject(ElementRef<HTMLElement>);
  private svg = inject(DomSanitizer);
  private destroy = inject(DestroyRef);
  readonly s = SETTINGS;
  readonly capsules = CAPSULES;
  readonly compare = COMPARE;
  readonly features = FEATURES;
  readonly faq = FAQ;
  readonly money = money;
  readonly waText = encodeURIComponent('Dobrý den, mám zájem o mobilní domek Venus nebo Jupiter.');
  readonly options = [
    ...CAPSULES.filter(c => c.status !== 'sold').map(c => ({ id: c.id as string, label: c.name })),
    { id: 'both', label: 'Ještě nevím' },
  ];

  readonly playing = signal(false);
  /** false when the visitor asked the system for less motion: the video then waits for a click */
  readonly motion = typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly shown = signal<Record<string, number>>({ venus: 0, jupiter: 0 });
  readonly box = signal<{ c: Capsule; i: number } | null>(null);
  readonly model = signal('both');
  readonly name = signal(''); readonly phone = signal(''); readonly email = signal(''); readonly place = signal('');
  readonly gdpr = signal(false); readonly saving = signal(false); readonly sent = signal(false); readonly err = signal('');

  t = (k: string) => this.i18n.t(k);

  constructor() {
    inject(SeoService).page('Mobilní domky Venus a Jupiter',
      'Poslední dva kusy mobilních domků Venus (28 m²) a Jupiter (38 m²): okna 270°, terasa, chytrá domácnost. K vidění v Praze.',
      { path: '/mobilni-domky', noindex: !CAPSULES_LIVE });
    /* photos and blocks slide in as they scroll into view; without a browser (prebuilt page) everything stays visible */
    afterNextRender(() => {
      const root = this.host.nativeElement as HTMLElement;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
      root.classList.add('kp-anim');
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      root.querySelectorAll('.rv').forEach(el => io.observe(el));
      const auto = setInterval(() => { if (!this.box()) this.shown.update(s => Object.fromEntries(CAPSULES.map(c => [c.id, (s[c.id] + 1) % c.photos.length]))); }, 5000);
      this.destroy.onDestroy(() => { io.disconnect(); clearInterval(auto); });
    });
  }
  left() {
    const n = CAPSULES.filter(c => c.status === 'available').length;
    return n === 1 ? 'Poslední kus' : `${n} poslední kusy`;
  }
  statusText(c: Capsule) { return { available: 'Skladem 1 ks', reserved: 'Rezervováno', sold: 'Prodáno' }[c.status]; }
  icon(k: string): SafeHtml { return this.svg.bypassSecurityTrustHtml(`<svg viewBox="0 0 24 24">${ICONS[k] ?? ''}</svg>`); }

  /** "venus-loznice-2" → "Mobilní domek Venus: ložnice" */
  alt(c: Capsule, p: string) {
    const room: Record<string, string> = { exterier: 'pohled zvenku', loznice: 'ložnice', koupelna: 'koupelna', obyvak: 'obývací pokoj', interier: 'interiér' };
    return `Mobilní domek ${c.name}: ${room[p.split('-')[1]] ?? 'fotka'}`;
  }
  pick(c: Capsule, i: number) { this.shown.update(s => ({ ...s, [c.id]: i })); }
  open(c: Capsule, i: number) { this.box.set({ c, i }); }
  step(d: number) { const b = this.box(); if (b) this.box.set({ c: b.c, i: (b.i + d + b.c.photos.length) % b.c.photos.length }); }

  /** from the silent preview to the full video: from the start, with sound and controls */
  play(v: HTMLVideoElement) {
    this.playing.set(true);
    v.loop = false; v.muted = false; v.currentTime = 0;
    v.play().catch(() => undefined);
  }
  go(id: string, e: Event) { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }
  want(id: string, e: Event) { this.model.set(id); this.go('prohlidka', e); }

  async send(e: Event) {
    e.preventDefault();
    if (this.saving()) return;
    const name = this.name().trim(), phone = this.phone().trim(), email = this.email().trim();
    if (!name || (!/.+@.+\..+/.test(email) && phone.replace(/\D/g, '').length < 6) || !this.gdpr()) {
      this.err.set('Vyplňte jméno, telefon nebo e-mail a potvrďte souhlas.'); return;
    }
    this.err.set(''); this.saving.set(true);
    const which = this.options.find(o => o.id === this.model())?.label ?? '';
    const want = this.model() === 'both' ? 'Venus nebo Jupiter (ještě neví)' : which;
    const id = await this.leads.add(
      { name, phone, email, place: this.place().trim(), clientNote: `Zájem o mobilní domek: ${want}. Prohlídka v Praze.`, cfg: null, price: null, source: this.source.label },
      `Poptávka ze stránky Mobilní domky Venus a Jupiter (${want}).`, 'Domluvit prohlídku v Praze');
    this.saving.set(false);
    if (!id) { this.err.set(this.t('chat_saveFail')); return; }
    this.tr.goal('lead');
    this.sent.set(true);
  }
}
