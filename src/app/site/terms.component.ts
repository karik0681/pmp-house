import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../core/seo.service';
import { TERMS, TERMS_VALID } from './terms.data';

/** /obchodni-podminky: the company's terms of sale, on this site (they used to live on the older website). */
@Component({
  selector: 'app-terms',
  imports: [RouterLink],
  template: `
    <main class="pg">
      <header class="pg-head"><div class="wrap">
        <p class="crumbs"><a routerLink="/">Úvod</a> <span aria-hidden="true">/</span> Obchodní podmínky</p>
        <h1>Všeobecné obchodní podmínky</h1>
        <p class="mute">POWER MACHINERY PARTS s.r.o. · platné od {{ valid }}</p>
      </div></header>
      <section class="wrap pg-body legal">
        <nav class="toc" aria-label="Obsah">
          @for (s of terms; track s.h; let i = $index) { <a [href]="'#vop-' + (i + 1)" (click)="go($event, i + 1)">{{ s.h }}</a> }
        </nav>
        @for (s of terms; track s.h; let i = $index) {
          <h2 [id]="'vop-' + (i + 1)">{{ s.h }}</h2>
          @for (p of s.p; track $index) { <p>{{ p }}</p> }
        }
        <p><a routerLink="/ochrana-udaju">Ochrana osobních údajů →</a></p>
      </section>
    </main>`,
})
export class TermsComponent {
  readonly terms = TERMS;
  readonly valid = TERMS_VALID;
  constructor() {
    inject(SeoService).page('Obchodní podmínky', 'Všeobecné obchodní podmínky PMP House (POWER MACHINERY PARTS s.r.o.): objednávka, záloha, dodání, reklamace a odstoupení od smlouvy.', { path: '/obchodni-podminky' });
  }
  go(e: Event, n: number) {
    e.preventDefault();
    document.getElementById('vop-' + n)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}
