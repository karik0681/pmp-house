import { Component, DOCUMENT, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { SeoService } from '../core/seo.service';
import { I18nService } from '../core/i18n.service';
import { SETTINGS } from '../core/settings';
import { SourceService } from '../core/source.service';
import { TrackingService } from '../core/tracking.service';
import { LeadsService } from '../leads/leads.service';
import { ConfiguratorService } from '../configurator/configurator.service';
import { ModelsComponent } from './models.component';
import { NavService } from './nav.service';
import { CITIES, City, cityBySlug } from './cities.data';

type Office = (typeof SETTINGS.offices)[number];

/** /obytne-kontejnery/<city>: landing page for one branch city — the showroom with its real photos, the ready models and an enquiry form. */
@Component({
  selector: 'app-city-page',
  imports: [RouterLink, ModelsComponent],
  template: `
    @if (c(); as c) { @if (o(); as o) {
    <main class="pg md city">
      <header class="pg-head"><div class="wrap">
        <p class="crumbs"><a routerLink="/">Domů</a> <span aria-hidden="true">/</span> <a routerLink="/kontakt">Pobočky</a> <span aria-hidden="true">/</span> {{ c.name }}</p>
        <div class="rd-head">
          <div>
            <p class="rd-use">{{ t('ofK_' + o.id) }} · {{ o.locality }}</p>
            <h1>Obytné kontejnery {{ c.name }}</h1>
            <p class="sub">{{ c.lead }}</p>
            <div class="ft-btns md-btns">
              <a class="btn btn-g" href="#poptavka" (click)="go('poptavka', $event)">Nezávazná poptávka <span aria-hidden="true">→</span></a>
              <a class="btn btn-o" href="#modely" (click)="go('modely', $event)">Modely a ceny</a>
            </div>
          </div>
          <div class="city-facts"><dl>
            <div><dt>Adresa</dt><dd>{{ o.street }}<br>{{ o.postal }} {{ o.locality }}</dd></div>
            <div><dt>Telefon</dt><dd><a [href]="'tel:' + o.phone.replace(/\\s/g, '')">{{ o.phone }}</a></dd></div>
            <div><dt>Otevřeno</dt><dd>{{ o.hours || s.hours.cs }}</dd></div>
            <div><dt>Návštěva</dt><dd>prosím domluvte předem</dd></div>
          </dl>
            <p class="city-nav">
              <a class="btn btn-g" [href]="o.google || gmaps(o)" target="_blank" rel="noopener">Navigovat</a>
              <a class="btn btn-o" [href]="mapy(o)" target="_blank" rel="noopener">Mapy.cz</a>
            </p>
          </div>
        </div>
      </div></header>

      <section class="wrap pg-body">
        <div class="mosaic">
          @for (i of [1, 2, 3, 4]; track i) {
            <button type="button" class="ph" [class.big]="i === 1" [attr.aria-label]="'Zvětšit fotku ' + i" (click)="box.set(i)">
              <img [src]="'/pobocky/' + o.id + '-' + i + (i === 1 ? '-1200.webp' : '-600.webp')" [alt]="c.alts[i - 1]" [attr.loading]="i > 1 ? 'lazy' : null">
            </button>
          }
        </div>

        <h2 class="more-h md-h">Proč si vybrat PMP House {{ c.inCity }}</h2>
        <div class="story">
          @for (f of why; track f.h; let i = $index) {
            <section><span class="story-n">{{ i + 1 }}</span><h2>{{ f.h }}</h2><p>{{ f.p }}</p></section>
          }
        </div>
      </section>

      <div id="modely"><app-models /></div>

      <section class="wrap pg-body">
        <aside class="rd-cta">
          <div><h2>Potřebujete jiný rozměr nebo dispozici?</h2><p>Kontejner na míru si poskládáte ve 3D konfigurátoru a cenu uvidíte hned.</p></div>
          <div class="ft-btns">
            <a class="btn btn-y" href="/#konfigurator" (click)="nav.section('konfigurator', $event)">Otevřít konfigurátor</a>
            <a class="btn btn-wa" [href]="'https://wa.me/' + s.whatsapp + '?text=' + waText(c)" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </aside>

        <div class="duo md-faq">
          <h2>Časté otázky</h2>
          <div>@for (f of faq; track f.q) { <details><summary>{{ f.q }}</summary><p>{{ f.a }}</p></details> }</div>
        </div>

        <div class="duo md-form" id="poptavka">
          <div>
            <h2>Poptávka {{ c.inCity }}</h2>
            <p class="sub">Napište, co potřebujete, a pošleme cenovou nabídku včetně dopravy na vaše místo.</p>
            <p class="md-tel"><a [href]="'tel:' + o.phone.replace(/\\s/g, '')">{{ o.phone }}</a></p>
            <p><a class="btn btn-wa" [href]="'https://wa.me/' + s.whatsapp + '?text=' + waText(c)" target="_blank" rel="noopener">WhatsApp</a></p>
          </div>
          @if (sent()) {
            <p class="md-ok" role="status">Děkujeme. Ozveme se vám do 1 pracovního dne s cenovou nabídkou.</p>
          } @else {
            <form class="md-f" novalidate (submit)="send($event, c)">
              <label class="fld"><span>Jméno</span><input autocomplete="name" [value]="fname()" (input)="fname.set($any($event.target).value)"></label>
              <div class="ct-two">
                <label class="fld"><span>Telefon</span><input type="tel" autocomplete="tel" [value]="phone()" (input)="phone.set($any($event.target).value)"></label>
                <label class="fld"><span>E-mail</span><input type="email" autocomplete="email" [value]="email()" (input)="email.set($any($event.target).value)"></label>
              </div>
              <label class="fld"><span>Kam byste kontejner postavili? (nepovinné)</span><input [value]="place()" (input)="place.set($any($event.target).value)"></label>
              <label class="fld"><span>Co potřebujete (nepovinné)</span><textarea rows="3" maxlength="3000" [value]="msg()" (input)="msg.set($any($event.target).value)"></textarea></label>
              <label class="ct-chk"><input type="checkbox" [checked]="gdpr()" (change)="gdpr.set($any($event.target).checked)"><span>{{ t('gdpr') }}</span></label>
              @if (err()) { <p class="note warn" role="alert">{{ err() }}</p> }
              <button type="submit" class="btn btn-g" [disabled]="saving()">{{ saving() ? 'Odesíláme…' : 'Odeslat poptávku' }}</button>
            </form>
          }
        </div>

        <h2 class="more-h">Další pobočky</h2>
        <ul class="city-other">
          @for (x of others(); track x.slug) {
            <li><a [routerLink]="['/obytne-kontejnery', x.slug]">Obytné kontejnery {{ x.name }} <span aria-hidden="true">→</span></a></li>
          }
          <li><a routerLink="/kontakt">Všechny pobočky a kontakty <span aria-hidden="true">→</span></a></li>
        </ul>
      </section>

      @if (box() !== null) {
        <div class="kp-box" role="dialog" aria-modal="true" [attr.aria-label]="c.name" (click)="box.set(null)">
          <img [src]="'/pobocky/' + o.id + '-' + box() + '-1200.webp'" [alt]="c.alts[box()! - 1]" (click)="$event.stopPropagation(); step(1)">
          <button type="button" class="bb kp-x" aria-label="Zavřít" (click)="box.set(null)">×</button>
          <button type="button" class="bb kp-prev" aria-label="Předchozí" (click)="$event.stopPropagation(); step(-1)">‹</button>
          <button type="button" class="bb kp-next" aria-label="Další" (click)="$event.stopPropagation(); step(1)">›</button>
        </div>
      }
    </main>
    } }`,
  styles: [`
    .city-facts{align-self:start;background:#fff;border-radius:8px;padding:18px 20px}.city-facts dl{margin:0}
    .city-facts div{display:grid;grid-template-columns:40% 1fr;gap:10px;padding:9px 0;border-top:1px solid var(--line)}
    .city-facts div:first-child{border-top:0}
    .city-facts dt{color:var(--mute)}.city-facts dd{margin:0;font-weight:600}
    .city-nav{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0}
    .city-other{list-style:none;padding:0;margin:16px 0 0;display:flex;flex-wrap:wrap;gap:12px}
    .city-other a{display:inline-block;padding:12px 18px;border:2px solid var(--g);border-radius:6px;font-weight:600;text-decoration:none}
    .city-other a:hover{background:var(--g);color:#fff}
  `],
})
export class CityPageComponent {
  private i18n = inject(I18nService);
  private leads = inject(LeadsService);
  private source = inject(SourceService);
  private tr = inject(TrackingService);
  private seo = inject(SeoService);
  private cfg = inject(ConfiguratorService);
  private router = inject(Router);
  private doc = inject(DOCUMENT);
  readonly nav = inject(NavService);
  readonly s = SETTINGS;

  private slug = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => p.get('city'))), { initialValue: inject(ActivatedRoute).snapshot.paramMap.get('city') });
  readonly c = computed(() => cityBySlug(this.slug()));
  readonly o = computed(() => SETTINGS.offices.find(x => x.id === this.c()?.office) ?? null);
  readonly others = computed(() => CITIES.filter(x => x.slug !== this.c()?.slug));

  readonly box = signal<number | null>(null);
  readonly fname = signal(''); readonly phone = signal(''); readonly email = signal(''); readonly place = signal(''); readonly msg = signal('');
  readonly gdpr = signal(false); readonly saving = signal(false); readonly sent = signal(false); readonly err = signal('');

  readonly why = [
    { h: 'Hotové modely s cenou', p: 'Šest ověřených modelů od 80 000 Kč bez DPH. Jiný rozměr nebo dispozici navrhnete ve 3D konfigurátoru.' },
    { h: 'Doprava a usazení', p: 'Dopravu a usazení jeřábem zajistíme po celé České republice i po celém Slovensku. Předem prověříme příjezd a pozemek.' },
    { h: 'Nabídka do 1 pracovního dne', p: 'Na poptávku odpovídáme do 1 pracovního dne. Cenu dopravy spočítáme podle vašeho místa.' },
  ];
  readonly faq = [
    { q: 'Mohu se na kontejnery přijet podívat?', a: 'Ano. Návštěvu pobočky si prosím domluvte předem telefonem nebo přes WhatsApp, ať vás má kdo provést.' },
    { q: 'Dovezete kontejner i mimo tento region?', a: 'Ano, dovážíme po celé České republice i po celém Slovensku. Cenu dopravy a jeřábu spočítáme podle místa, kam kontejner postavit.' },
    { q: 'Jsou ceny včetně DPH?', a: 'Uvedené ceny jsou bez DPH. Přesnou cenu s dopravou uvedeme v nabídce.' },
    { q: 'Potřebuji stavební povolení?', a: 'Záleží na místě a způsobu využití. Někdy stačí ohlášení, jindy je potřeba povolení. Ověřte to na stavebním úřadě, rádi poradíme, na co se zeptat.' },
  ];

  t = (k: string) => this.i18n.t(k);
  private addr = (o: Office) => `${o.street}, ${o.postal} ${o.locality}`;
  gmaps = (o: Office) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(this.addr(o));
  mapy = (o: Office) => 'https://mapy.cz/zakladni?q=' + encodeURIComponent(this.addr(o));
  waText = (c: City) => encodeURIComponent(`Dobrý den, mám zájem o kontejner (pobočka ${c.name}).`);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.doc.head.querySelector('script#ld-page')?.remove());
    effect(() => {
      const c = this.c(), o = this.o();
      if (!c || !o) { untracked(() => this.router.navigate(['/kontakt'], { replaceUrl: true })); return; }
      untracked(() => {
        this.box.set(null); this.sent.set(false);
        this.seo.page(c.title, c.meta, { path: '/obytne-kontejnery/' + c.slug });
        this.ld(c, o);
      });
    });
  }

  /** structured data for this branch: the local business and the breadcrumb */
  private ld(c: City, o: Office) {
    const url = `${SETTINGS.siteUrl}/obytne-kontejnery/${c.slug}/`;
    const data = [{
      '@context': 'https://schema.org', '@type': 'HomeAndConstructionBusiness',
      name: `${SETTINGS.company} ${c.name}`, url, image: `${SETTINGS.siteUrl}/pobocky/${o.id}-1-1200.webp`,
      telephone: o.phone.replace(/\s/g, ''), email: SETTINGS.mail,
      address: { '@type': 'PostalAddress', streetAddress: o.street, addressLocality: o.locality, postalCode: o.postal, addressCountry: 'CZ' },
      parentOrganization: { '@type': 'Organization', name: SETTINGS.company, url: SETTINGS.siteUrl + '/' },
      sameAs: [o.google, o.firmy].filter(Boolean),
      areaServed: [{ '@type': 'Country', name: 'Česká republika' }, { '@type': 'Country', name: 'Slovensko' }],
    }, {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Domů', item: SETTINGS.siteUrl + '/' },
        { '@type': 'ListItem', position: 2, name: 'Pobočky', item: SETTINGS.siteUrl + '/kontakt/' },
        { '@type': 'ListItem', position: 3, name: `Obytné kontejnery ${c.name}`, item: url },
      ],
    }];
    let s = this.doc.head.querySelector<HTMLScriptElement>('script#ld-page');
    if (!s) { s = this.doc.createElement('script'); s.id = 'ld-page'; s.type = 'application/ld+json'; this.doc.head.appendChild(s); }
    s.textContent = JSON.stringify(data);
  }

  step(d: number) { const b = this.box(); if (b !== null) this.box.set(((b - 1 + d + 4) % 4) + 1); }
  go(id: string, e: Event) { e.preventDefault(); this.doc.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }

  async send(e: Event, c: City) {
    e.preventDefault();
    if (this.saving()) return;
    const name = this.fname().trim(), phone = this.phone().trim(), email = this.email().trim();
    if (!name || (!/.+@.+\..+/.test(email) && phone.replace(/\D/g, '').length < 6) || !this.gdpr()) {
      this.err.set('Vyplňte jméno, telefon nebo e-mail a potvrďte souhlas.'); return;
    }
    this.err.set(''); this.saving.set(true);
    const note = this.msg().trim();
    const id = await this.leads.add(
      { name, phone, email, place: this.place().trim(), clientNote: note || `Poptávka ze stránky pobočky ${c.name}.`, cfg: this.cfg.cfg(), price: null, source: this.source.label },
      `Poptávka ze stránky „Obytné kontejnery ${c.name}“ (pobočka ${c.name}). Konfigurace níže není vybraná zákazníkem.`, 'Zavolat klientovi');
    this.saving.set(false);
    if (!id) { this.err.set(this.t('chat_saveFail')); return; }
    this.tr.goal('lead');
    this.sent.set(true);
  }
}
