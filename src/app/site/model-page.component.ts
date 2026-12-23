import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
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

/** /modely/<slug>: the page of one ready-made best seller. Same look as the project pages (pg-head, facts, mosaic, story, rd-cta), fixed size, no configurator. */
@Component({
  selector: 'app-model-page',
  imports: [RouterLink],
  template: `
    @if (m(); as m) {
    <main class="pg md">
      <header class="pg-head"><div class="wrap">
        <p class="crumbs"><a routerLink="/">Domů</a> <span aria-hidden="true">/</span> <a routerLink="/modely">Modely</a> <span aria-hidden="true">/</span> {{ name(m) }}</p>
        <div class="rd-head">
          <div>
            <p class="rd-use">Hotový model · {{ m.dim }}</p>
            <h1>{{ name(m) }}</h1>
            <p class="sub">{{ t('md_' + m.id + '_t') }}</p>
            <p class="md-price">{{ m.price ? money(m.price) : 'Cena na dotaz' }}@if (m.price) { <small>bez DPH</small> }</p>
            <div class="ft-btns md-btns">
              <a class="btn btn-g" href="#poptavka" (click)="go('poptavka', $event)">Poptat tento model <span aria-hidden="true">→</span></a>
              <a class="btn btn-o" href="#parametry" (click)="go('parametry', $event)">Parametry</a>
            </div>
          </div>
          <div class="md-side">
            <svg class="md-dim" [attr.viewBox]="'0 0 ' + plan(m).vw + ' ' + plan(m).vh" role="img" [attr.aria-label]="'Půdorys: ' + m.dim">
              <rect [attr.x]="plan(m).x" [attr.y]="plan(m).y" [attr.width]="plan(m).w" [attr.height]="plan(m).h" rx="2"/>
              <path [attr.d]="plan(m).top"/><path [attr.d]="plan(m).side"/>
              <text [attr.x]="plan(m).x + plan(m).w / 2" [attr.y]="plan(m).y - 24" text-anchor="middle">{{ plan(m).lenT }} m</text>
              <text [attr.x]="plan(m).x + plan(m).w + 26" [attr.y]="plan(m).y + plan(m).h / 2 + 5">{{ plan(m).widT }} m</text>
            </svg>
            <dl class="facts" id="parametry">
              <div><dt>Rozměr</dt><dd>{{ m.dim }}</dd></div>
              <div><dt>Zastavěná plocha</dt><dd>{{ m.area }}</dd></div>
              <div><dt>Fasáda</dt><dd>{{ m.facade }}</dd></div>
              <div><dt>Dispozice</dt><dd>{{ m.layout }}</dd></div>
              <div><dt>Cena</dt><dd>{{ m.price ? money(m.price) : 'na dotaz' }}</dd></div>
              <div><dt>DPH</dt><dd>{{ m.price ? 'cena bez DPH' : 'dle nabídky' }}</dd></div>
            </dl>
          </div>
        </div>
      </div></header>

      <section class="wrap pg-body">
        <div class="mosaic">
          @for (p of m.photos.slice(0, 4); track p; let i = $index) {
            <button type="button" class="ph" [class.big]="i === 0" [attr.aria-label]="'Zvětšit fotku ' + (i + 1)" (click)="box.set(i)">
              <img [src]="'/modely/' + m.id + '-' + p + (i === 0 ? '-1200.webp' : '-600.webp')" [alt]="alt(m, p)" [attr.loading]="i ? 'lazy' : null">
              @if (i === 3 && m.photos.length > 4) { <span class="md-more">+{{ m.photos.length - 4 }}</span> }
            </button>
          }
        </div>

        <p class="md-text">{{ m.text }}</p>

        <h2 class="more-h md-h">Proč tento model</h2>
        <div class="story">
          @for (f of m.points; track f.h; let i = $index) {
            <section><span class="story-n">{{ i + 1 }}</span><h2>{{ f.h }}</h2><p>{{ f.p }}</p></section>
          }
        </div>

        <h2 class="more-h md-h">Co je v ceně a jak to probíhá</h2>
        <div class="story">
          @for (f of common; track f.h; let i = $index) {
            <section><span class="story-n">{{ i + 1 }}</span><h2>{{ f.h }}</h2><p>{{ f.p }}</p></section>
          }
        </div>

        <aside class="rd-cta">
          <div><h2>Chcete jiný rozměr, jiné dveře nebo okna?</h2><p>Otevřeme 3D konfigurátor a zbytek upravíte podle sebe.</p></div>
          <div class="ft-btns">
            <a class="btn btn-y" href="/#konfigurator" (click)="nav.section('konfigurator', $event)">Upravit ve 3D konfigurátoru</a>
            <a class="btn btn-wa" [href]="'https://wa.me/' + s.whatsapp + '?text=' + waText(m)" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </aside>

        <div class="duo md-faq">
          <h2>Časté otázky</h2>
          <div>@for (f of faq; track f.q) { <details><summary>{{ f.q }}</summary><p>{{ f.a }}</p></details> }</div>
        </div>

        <div class="duo md-form" id="poptavka">
          <div>
            <h2>Poptejte {{ name(m) }}</h2>
            <p class="sub">Napište nám a pošleme cenovou nabídku včetně dopravy na vaše místo.</p>
            <p class="md-tel"><a [href]="'tel:+' + s.whatsapp">{{ s.phone }}</a></p>
            <p class="md-sk">{{ t('skCall') }} <a [href]="'tel:' + s.phoneSk.replace(whiteSpace, '')">{{ s.phoneSk }}</a></p>
            <p><a class="btn btn-wa" [href]="'https://wa.me/' + s.whatsapp + '?text=' + waText(m)" target="_blank" rel="noopener">WhatsApp</a></p>
          </div>
          @if (sent()) {
            <p class="md-ok" role="status">Děkujeme. Ozveme se vám do 1 pracovního dne s cenovou nabídkou.</p>
          } @else {
            <form class="md-f" novalidate (submit)="send($event, m)">
              <label class="fld"><span>Jméno</span><input autocomplete="name" [value]="fname()" (input)="fname.set($any($event.target).value)"></label>
              <div class="ct-two">
                <label class="fld"><span>Telefon</span><input type="tel" autocomplete="tel" [value]="phone()" (input)="phone.set($any($event.target).value)"></label>
                <label class="fld"><span>E-mail</span><input type="email" autocomplete="email" [value]="email()" (input)="email.set($any($event.target).value)"></label>
              </div>
              <label class="fld"><span>Kam byste kontejner postavili? (nepovinné)</span><input [value]="place()" (input)="place.set($any($event.target).value)"></label>
              <label class="ct-chk"><input type="checkbox" [checked]="gdpr()" (change)="gdpr.set($any($event.target).checked)"><span>{{ t('gdpr') }}</span></label>
              @if (err()) { <p class="note warn" role="alert">{{ err() }}</p> }
              <button type="submit" class="btn btn-g" [disabled]="saving()">{{ saving() ? 'Odesíláme…' : 'Odeslat poptávku' }}</button>
            </form>
          }
        </div>

        <h2 class="more-h">Další modely</h2>
        <div class="rgrid">
          @for (o of others(); track o.id) {
            <a class="rc" [routerLink]="['/modely', o.slug]">
              <div class="ph"><img [src]="'/modely/' + o.id + '-600.webp'" width="600" height="413" loading="lazy" [alt]="name(o)"></div>
              <div class="rc-body">
                <h3>{{ name(o) }}</h3>
                <p class="rc-spec">{{ o.dim }} · {{ o.price ? money(o.price) : 'cena na dotaz' }}</p>
                <span class="rc-more">Zobrazit model <span aria-hidden="true">→</span></span>
              </div>
            </a>
          }
        </div>
      </section>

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
  readonly nav = inject(NavService);
  readonly s = SETTINGS;
  readonly whiteSpace = /\s/g;
  readonly money = money;

  private slug = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => p.get('slug'))), { initialValue: inject(ActivatedRoute).snapshot.paramMap.get('slug') });
  readonly m = computed(() => modelBySlug(this.slug()));
  readonly others = computed(() => MODELS.filter(o => o.id !== this.m()?.id).slice(0, 3));

  readonly box = signal<number | null>(null);
  readonly fname = signal(''); readonly phone = signal(''); readonly email = signal(''); readonly place = signal('');
  readonly gdpr = signal(false); readonly saving = signal(false); readonly sent = signal(false); readonly err = signal('');

  readonly common = [
    { h: 'Hotový a vybavený', p: 'Elektroinstalace s rozvaděčem, osvětlení, podlaha a izolované stěny jsou součástí modulu.' },
    { h: 'Doprava a usazení', p: 'Dovezeme po celé České republice i po celém Slovensku. Cenu dopravy a jeřábu spočítáme podle vašeho místa.' },
    { h: 'Rychlé dodání', p: 'Standardní rozměry držíme v nabídce, proto dodací lhůta bývá kratší než u zakázkové výroby.' },
  ];
  readonly faq = [
    { q: 'Je cena včetně DPH?', a: 'Uvedené ceny jsou bez DPH. Přesnou cenu s dopravou uvedeme v nabídce.' },
    { q: 'Dovezete kontejner na místo?', a: 'Ano, po celé České republice i po celém Slovensku. Cenu dopravy a jeřábu spočítáme podle místa, kam kontejner postavit.' },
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
        this.box.set(null); this.sent.set(false);
        this.seo.page(`${this.name(m)}, ${m.dim}`,
          `${this.name(m)}: kontejner ${m.dim} (${m.area}), ${m.layout.toLowerCase()}. ${m.price ? 'Cena od ' + money(m.price) + ' bez DPH.' : 'Cena na dotaz.'} Doprava po celé ČR a SR.`,
          { path: '/modely/' + m.slug });
      });
    });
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
