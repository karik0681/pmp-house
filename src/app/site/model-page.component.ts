import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { SeoService } from '../core/seo.service';
import { I18nService } from '../core/i18n.service';
import { SETTINGS } from '../core/settings';
import { money } from '../core/format';
import { SourceService } from '../core/source.service';
import { TrackingService } from '../core/tracking.service';
import { LeadsService } from '../leads/leads.service';
import { MODELS, Model, modelBySlug } from './models.data';
import { NavService } from './nav.service';

/** /modely/<slug>: the page of one ready-made best seller. Same look as the capsule page (kp-), fixed size, no configurator. */
@Component({
  selector: 'app-model-page',
  imports: [RouterLink],
  template: `
    @if (m(); as m) {
    <main class="kp kp-model" [class.kp-sand]="sand()">
      <section class="kp-hero">
        <div class="kp-hero-t">
          <p class="crumbs"><a routerLink="/">Domů</a> <span aria-hidden="true">/</span> <a routerLink="/modely">Modely</a> <span aria-hidden="true">/</span> {{ name(m) }}</p>
          <div class="kp-th-sw" role="group" aria-label="Vzhled stránky">
            <button type="button" [attr.aria-pressed]="sand()" (click)="theme(true)">Světlý</button>
            <button type="button" [attr.aria-pressed]="!sand()" (click)="theme(false)">Tmavý</button>
          </div>
          <p class="kp-badge"><i></i>Hotový model · {{ m.dim }}</p>
          <h1>{{ name(m) }}</h1>
          <p class="kp-lead">{{ t('md_' + m.id + '_t') }}</p>
          <ul class="kp-chips"><li>{{ m.dim }}</li><li>{{ m.area }}</li><li>{{ m.layout }}</li></ul>
          <p class="kp-price kp-hero-price">{{ m.price ? money(m.price) : 'Cena na dotaz' }}@if (m.price) { <small>bez DPH</small> }</p>
          <div class="cta">
            <a class="btn kp-btn" href="#poptavka" (click)="go('poptavka', $event)">Poptat tento model <span aria-hidden="true">→</span></a>
            <a class="btn kp-btn-o" href="#parametry" (click)="go('parametry', $event)">Parametry</a>
          </div>
        </div>
        <div class="kp-media kp-gal-hero">
          <div class="kp-stage" (touchstart)="tx = $any($event).touches[0].clientX" (touchend)="swipe($event, m)">
            <button type="button" class="kp-main" [attr.aria-label]="'Zvětšit fotku ' + name(m)" (click)="box.set(shown())">
              @for (p of m.photos; track p; let i = $index) {
                <img [class.on]="shown() === i" [src]="'/modely/' + m.id + '-' + p + '-1200.webp'" [attr.srcset]="'/modely/' + m.id + '-' + p + '-600.webp 600w, /modely/' + m.id + '-' + p + '-1200.webp 1200w'"
                  sizes="(max-width: 900px) 100vw, 50vw" width="1200" height="900" [attr.loading]="i ? 'lazy' : null" [alt]="alt(m, p)">
              }
            </button>
            <button type="button" class="kp-gp kp-gprev" aria-label="Předchozí fotka" (click)="shift(-1, m)">‹</button>
            <button type="button" class="kp-gp kp-gnext" aria-label="Další fotka" (click)="shift(1, m)">›</button>
            <span class="kp-cnt" aria-hidden="true">{{ shown() + 1 }} / {{ m.photos.length }}</span>
          </div>
          <div class="kp-thumbs">
            @for (p of m.photos; track p; let i = $index) {
              <button type="button" [attr.aria-pressed]="shown() === i" [attr.aria-label]="'Fotka ' + (i + 1)" (click)="shown.set(i)">
                <img [src]="'/modely/' + m.id + '-' + p + '-600.webp'" width="600" height="450" loading="lazy" alt=""></button>
            }
          </div>
        </div>
      </section>

      <section class="kp-sec" id="parametry"><div class="wrap kp-cut-g kp-spec">
        <div class="rv">
          <h2>Parametry modelu</h2>
          <p class="kp-lead">{{ m.text }}</p>
          <svg class="kp-dim rv" [attr.viewBox]="'0 0 ' + plan(m).vw + ' ' + plan(m).vh" role="img" [attr.aria-label]="'Půdorys: ' + m.dim">
            <rect class="ln-r" [attr.x]="plan(m).x" [attr.y]="plan(m).y" [attr.width]="plan(m).w" [attr.height]="plan(m).h" rx="2"/>
            <path class="ln" pathLength="1" [attr.d]="plan(m).top"/><path class="ln" pathLength="1" [attr.d]="plan(m).side"/>
            <text [attr.x]="plan(m).x + plan(m).w / 2" [attr.y]="plan(m).y - 24" text-anchor="middle">{{ plan(m).lenT }} m</text>
            <text [attr.x]="plan(m).x + plan(m).w + 26" [attr.y]="plan(m).y + plan(m).h / 2 + 5">{{ plan(m).widT }} m</text>
          </svg>
        </div>
        <dl class="kp-facts kp-facts-2 rv">
          <div><dt>Rozměr</dt><dd>{{ m.dim }}</dd></div>
          <div><dt>Zastavěná plocha</dt><dd>{{ m.area }}</dd></div>
          <div><dt>Fasáda</dt><dd>{{ m.facade }}</dd></div>
          <div><dt>Dispozice</dt><dd>{{ m.layout }}</dd></div>
          <div><dt>Cena</dt><dd>{{ m.price ? money(m.price) : 'na dotaz' }}</dd></div>
          <div><dt>DPH</dt><dd>{{ m.price ? 'cena bez DPH' : 'dle nabídky' }}</dd></div>
        </dl>
      </div></section>

      <section class="kp-sec kp-cmp"><div class="wrap">
        <h2 class="rv">Proč tento model</h2>
        <div class="kp-feat">
          @for (f of m.points; track f.h; let i = $index) {
            <div class="rv" [style.transition-delay]="i * 90 + 'ms'"><h3>{{ f.h }}</h3><p>{{ f.p }}</p></div>
          }
        </div>
      </div></section>

      <section class="kp-sec"><div class="wrap">
        <h2 class="rv">Co je v ceně a jak to probíhá</h2>
        <div class="kp-feat">
          @for (f of common; track f.h; let i = $index) {
            <div class="rv" [style.transition-delay]="(i % 3) * 90 + 'ms'"><h3>{{ f.h }}</h3><p>{{ f.p }}</p></div>
          }
        </div>
        <div class="std-more kp-more rv"><p>Chcete jiný rozměr, jiné dveře nebo okna?</p>
          <a class="btn kp-btn-o" href="/#konfigurator" (click)="nav.section('konfigurator', $event)">Upravit ve 3D konfigurátoru →</a></div>
      </div></section>

      <section class="kp-sec kp-faq kp-cmp"><div class="wrap duo">
        <h2 class="rv">Časté otázky</h2>
        <div class="rv">@for (f of faq; track f.q) { <details><summary>{{ f.q }}</summary><p>{{ f.a }}</p></details> }</div>
      </div></section>

      <section class="kp-sec kp-form" id="poptavka"><div class="wrap duo">
        <div class="rv">
          <h2>Poptejte {{ name(m) }}</h2>
          <p class="kp-lead">Napište nám a pošleme cenovou nabídku včetně dopravy na vaše místo.</p>
          <p class="kp-tel"><a [href]="'tel:+' + s.whatsapp">{{ s.phone }}</a></p>
          <p><a class="btn btn-wa" [href]="'https://wa.me/' + s.whatsapp + '?text=' + waText(m)" target="_blank" rel="noopener">WhatsApp</a></p>
        </div>
        @if (sent()) {
          <p class="kp-ok rv in" role="status">Děkujeme. Ozveme se vám do 1 pracovního dne s cenovou nabídkou.</p>
        } @else {
          <form class="kp-f rv" novalidate (submit)="send($event, m)">
            <label class="fld"><span>Jméno</span><input autocomplete="name" [value]="fname()" (input)="fname.set($any($event.target).value)"></label>
            <div class="ct-two">
              <label class="fld"><span>Telefon</span><input type="tel" autocomplete="tel" [value]="phone()" (input)="phone.set($any($event.target).value)"></label>
              <label class="fld"><span>E-mail</span><input type="email" autocomplete="email" [value]="email()" (input)="email.set($any($event.target).value)"></label>
            </div>
            <label class="fld"><span>Kam byste kontejner postavili? (nepovinné)</span><input [value]="place()" (input)="place.set($any($event.target).value)"></label>
            <label class="ct-chk"><input type="checkbox" [checked]="gdpr()" (change)="gdpr.set($any($event.target).checked)"><span>{{ t('gdpr') }}</span></label>
            @if (err()) { <p class="note warn" role="alert">{{ err() }}</p> }
            <button type="submit" class="btn kp-btn" [disabled]="saving()">{{ saving() ? 'Odesíláme…' : 'Odeslat poptávku' }}</button>
          </form>
        }
      </div></section>

      <section class="kp-sec kp-others"><div class="wrap">
        <h2 class="rv">Další modely</h2>
        <div class="kp-oth">
          @for (o of others(); track o.id) {
            <a class="kp-o rv" [routerLink]="['/modely', o.slug]">
              <img [src]="'/modely/' + o.id + '-600.webp'" width="600" height="413" loading="lazy" [alt]="name(o)">
              <b>{{ name(o) }}</b><span>{{ o.dim }} · {{ o.price ? money(o.price) : 'cena na dotaz' }}</span>
            </a>
          }
        </div>
      </div></section>

      @if (box() !== null) {
        <div class="kp-box" role="dialog" aria-modal="true" [attr.aria-label]="name(m)" (click)="box.set(null)">
          <img [src]="'/modely/' + m.id + '-' + m.photos[box()!] + '-1200.webp'" [alt]="alt(m, m.photos[box()!])" (click)="$event.stopPropagation(); step(1, m)">
          <button type="button" class="bb kp-x" aria-label="Zavřít" (click)="box.set(null)">×</button>
          <button type="button" class="bb kp-prev" aria-label="Předchozí" (click)="$event.stopPropagation(); step(-1, m)">‹</button>
          <button type="button" class="bb kp-next" aria-label="Další" (click)="$event.stopPropagation(); step(1, m)">›</button>
        </div>
      }
    </main>
    }`,
})
export class ModelPageComponent {
  private i18n = inject(I18nService);
  private leads = inject(LeadsService);
  private source = inject(SourceService);
  private tr = inject(TrackingService);
  private seo = inject(SeoService);
  private router = inject(Router);
  private host = inject(ElementRef<HTMLElement>);
  private destroy = inject(DestroyRef);
  readonly nav = inject(NavService);
  readonly s = SETTINGS;
  readonly money = money;

  private slug = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => p.get('slug'))), { initialValue: inject(ActivatedRoute).snapshot.paramMap.get('slug') });
  readonly m = computed(() => modelBySlug(this.slug()));
  readonly others = computed(() => MODELS.filter(o => o.id !== this.m()?.id).slice(0, 3));

  /** sand (light) look by default; the visitor can switch to the dark one, the choice is remembered in the browser */
  readonly sand = signal(true);
  readonly shown = signal(0);
  readonly box = signal<number | null>(null);
  readonly fname = signal(''); readonly phone = signal(''); readonly email = signal(''); readonly place = signal('');
  readonly gdpr = signal(false); readonly saving = signal(false); readonly sent = signal(false); readonly err = signal('');

  readonly common = [
    { h: 'Hotový a vybavený', p: 'Elektroinstalace s rozvaděčem, osvětlení, podlaha a izolované stěny jsou součástí modulu.' },
    { h: 'Doprava a usazení', p: 'Dovezeme po celé České republice. Cenu dopravy a jeřábu spočítáme podle vašeho místa.' },
    { h: 'Rychlé dodání', p: 'Standardní rozměry držíme v nabídce, proto dodací lhůta bývá kratší než u zakázkové výroby.' },
  ];
  readonly faq = [
    { q: 'Je cena včetně DPH?', a: 'Uvedené ceny jsou bez DPH. Přesnou cenu s dopravou uvedeme v nabídce.' },
    { q: 'Dovezete kontejner na místo?', a: 'Ano, po celé České republice. Cenu dopravy a jeřábu spočítáme podle místa, kam kontejner postavit.' },
    { q: 'Co je potřeba pro připojení?', a: 'Rovný a únosný podklad a přípojka elektřiny. U sanitárního kontejneru také voda a odpad.' },
    { q: 'Potřebuji stavební povolení?', a: 'Záleží na místě a způsobu využití. Před objednávkou vám poradíme, co ověřit na stavebním úřadě.' },
    { q: 'Mohu změnit rozměr nebo okna?', a: 'Tento model je standardní, proto má pevné rozměry. Vlastní řešení navrhnete v 3D konfigurátoru.' },
  ];

  t = (k: string) => this.i18n.t(k);
  name = (m: Model) => this.t('md_' + m.id + '_n');
  alt = (m: Model, p: string) => `${this.name(m)}, ${m.dim}: ${p === 'r' ? 'vizualizace' : 'fotka ' + p}`;
  waText = (m: Model) => encodeURIComponent(`Dobrý den, mám zájem o model ${this.name(m)} (${m.dim}).`);

  constructor() {
    effect(() => {
      const m = this.m();
      if (!m) { untracked(() => this.router.navigate(['/modely'], { replaceUrl: true })); return; }
      untracked(() => {
        this.shown.set(0); this.box.set(null); this.sent.set(false);
        this.seo.page(`${this.name(m)}, ${m.dim}`,
          `${this.name(m)}: kontejner ${m.dim} (${m.area}), ${m.layout.toLowerCase()}. ${m.price ? 'Cena od ' + money(m.price) + ' bez DPH.' : 'Cena na dotaz.'} Doprava po celé ČR.`,
          { path: '/modely/' + m.slug });
      });
    });
    afterNextRender(() => {
      try { if (localStorage.getItem('pmp-theme') === 'dark') this.sand.set(false); } catch { /* no storage */ }
      const root = this.host.nativeElement as HTMLElement;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
      root.classList.add('kp-anim');
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      root.querySelectorAll('.rv').forEach(el => io.observe(el));
      this.destroy.onDestroy(() => io.disconnect());
    });
  }

  theme(sand: boolean) {
    this.sand.set(sand);
    try { localStorage.setItem('pmp-theme', sand ? 'sand' : 'dark'); } catch { /* private mode: the choice just isn't kept */ }
  }
  /** the plan sketch: a rectangle in scale with its two dimension lines */
  plan(m: Model) {
    const k = 42, x = 20, y = 44, w = m.len * k, h = m.wid * k, f = (n: number) => String(n).replace('.', ',');
    return {
      vw: x + w + 80, vh: y + h + 16, x, y, w, h, lenT: f(m.len), widT: f(m.wid),
      top: `M${x} ${y - 14}H${x + w}M${x} ${y - 20}V${y - 8}M${x + w} ${y - 20}V${y - 8}`,
      side: `M${x + w + 14} ${y}V${y + h}M${x + w + 8} ${y}H${x + w + 20}M${x + w + 8} ${y + h}H${x + w + 20}`,
    };
  }
  tx = 0;
  shift(d: number, m: Model) { this.shown.set((this.shown() + d + m.photos.length) % m.photos.length); }
  swipe(e: Event, m: Model) {
    const dx = (e as TouchEvent).changedTouches[0].clientX - this.tx;
    if (Math.abs(dx) > 40) this.shift(dx < 0 ? 1 : -1, m);
  }
  step(d: number, m: Model) { const b = this.box(); if (b !== null) this.box.set((b + d + m.photos.length) % m.photos.length); }
  go(id: string, e: Event) { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }

  async send(e: Event, m: Model) {
    e.preventDefault();
    if (this.saving()) return;
    const name = this.fname().trim(), phone = this.phone().trim(), email = this.email().trim();
    if (!name || (!/.+@.+\..+/.test(email) && phone.replace(/\D/g, '').length < 6) || !this.gdpr()) {
      this.err.set('Vyplňte jméno, telefon nebo e-mail a potvrďte souhlas.'); return;
    }
    this.err.set(''); this.saving.set(true);
    const id = await this.leads.add(
      { name, phone, email, place: this.place().trim(), clientNote: `Zájem o hotový model: ${this.name(m)} (${m.dim}).`, cfg: m.cfg(), price: m.price, source: this.source.label },
      `Poptávka ze stránky modelu ${this.name(m)}.`, 'Poslat cenovou nabídku');
    this.saving.set(false);
    if (!id) { this.err.set(this.t('chat_saveFail')); return; }
    this.tr.goal('lead');
    this.sent.set(true);
  }
}
