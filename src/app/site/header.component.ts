import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { I18nService } from '../core/i18n.service';
import { SETTINGS } from '../core/settings';
import { NavService } from './nav.service';
import { DomSanitizer } from '@angular/platform-browser';
import { LOGO_COMPACT } from './logo';
import { CAPSULES, CAPSULES_LIVE } from './capsules.data';
import { CITIES } from './cities.data';

interface Item { label: string; id?: string; route?: string; hot?: boolean; sub?: boolean }

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="top">
      <a class="brand" href="/" aria-label="PMP house" [innerHTML]="logo" (click)="nav.section('top', $event)"></a>
      <nav aria-label="Menu">
        @for (n of items; track n.label) {
          @if (n.hot) { <a class="hot" [routerLink]="n.route" routerLinkActive="on" (click)="nav.menuOpen.set(false)"><i aria-hidden="true"></i>{{ t(n.label) }}<b>{{ hotNote }}</b></a> }
          @else if (n.sub) {
            <div class="dd">
              <a [routerLink]="n.route" routerLinkActive="on" aria-haspopup="true" (click)="nav.menuOpen.set(false)">{{ t(n.label) }}<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></a>
              <div class="dd-p">
                <a [routerLink]="n.route" (click)="nav.menuOpen.set(false)">{{ t('ofAllC') }}</a>
                @for (c of cities; track c.slug) { <a [routerLink]="'/obytne-kontejnery/' + c.slug" routerLinkActive="on">{{ c.name }}</a> }
              </div>
            </div>
          }
          @else if (n.route) { <a [routerLink]="n.route" routerLinkActive="on" (click)="nav.menuOpen.set(false)">{{ t(n.label) }}</a> }
          @else { <a [href]="'#' + n.id" (click)="nav.section(n.id!, $event)">{{ t(n.label) }}</a> }
        }
      </nav>
      <div class="top-end">
        <a class="tel" [href]="'tel:+' + s.whatsapp">{{ s.phone }}</a>
        <button type="button" class="burger" [class.has-hot]="hot" [attr.aria-expanded]="nav.menuOpen()" aria-controls="mmenu"
                [attr.aria-label]="t('menu')" (click)="nav.menuOpen.set(!nav.menuOpen())">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            @if (nav.menuOpen()) { <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/> }
            @else { <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/> }
          </svg>
        </button>
      </div>
    </header>
    @if (nav.menuOpen()) {
      <div class="mmenu" id="mmenu">
        @for (n of items; track n.label) {
          @if (n.hot) { <a class="hot" [routerLink]="n.route" (click)="nav.menuOpen.set(false)"><i aria-hidden="true"></i>{{ t(n.label) }}<b>{{ hotNote }}</b></a> }
          @else if (n.route) {
            <a [routerLink]="n.route" (click)="nav.menuOpen.set(false)">{{ t(n.label) }}</a>
            @if (n.sub) {
              <div class="mm-sub">
                @for (c of cities; track c.slug) { <a [routerLink]="'/obytne-kontejnery/' + c.slug" (click)="nav.menuOpen.set(false)">{{ c.name }}</a> }
              </div>
            }
          }
          @else { <a [href]="'#' + n.id" (click)="nav.section(n.id!, $event)">{{ t(n.label) }}</a> }
        }
        <div class="mm-end">
          <a class="btn btn-o" [href]="'tel:+' + s.whatsapp">{{ s.phone }}</a>
          <a class="btn btn-wa" [href]="'https://wa.me/' + s.whatsapp" target="_blank" rel="noopener">WhatsApp</a>
        </div>
      </div>
    }`,
})
export class HeaderComponent {
  readonly i18n = inject(I18nService);
  readonly nav = inject(NavService);
  readonly s = SETTINGS;
  /* our own constant SVG, safe to insert */
  readonly logo = inject(DomSanitizer).bypassSecurityTrustHtml(LOGO_COMPACT);
  /** the capsules sale is on: the menu item is highlighted like a promotion */
  readonly hot = CAPSULES_LIVE && CAPSULES.some(c => c.status !== 'sold');
  readonly hotNote = (n => n === 1 ? 'poslední kus' : `poslední ${n} ks`)(CAPSULES.filter(c => c.status !== 'sold').length);
  readonly items: Item[] = [
    { route: '/modely', label: 'navModels' },
    /* temporary: the two space capsules, shown while the page is switched on and at least one is not sold */
    ...(this.hot ? [{ route: '/mobilni-domky', label: 'navCaps', hot: true }] : []),
    { id: 'konfigurator', label: 'navCfg' }, { id: 'konstrukce', label: 'navTypes' },
    { route: '/reference', label: 'navRefs' }, { route: '/montaz', label: 'navMontage' },
    { id: 'otazky', label: 'navFaq' }, { route: '/kontakt', label: 'navContact', sub: true },
  ];
  readonly cities = CITIES;
  t = (k: string) => this.i18n.t(k);
}
