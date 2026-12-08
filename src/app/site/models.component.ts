import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../core/i18n.service';
import { money } from '../core/format';
import { MODELS } from './models.data';
import { NavService } from './nav.service';

/** The best-selling ready models: each card opens its own page (/modely/<slug>); the 3D configurator is only for custom builds. */
@Component({
  selector: 'app-models',
  imports: [RouterLink],
  template: `
    <section class="std" [class.std-page]="page()"><div class="wrap">
      @if (!page()) { <div class="sec-head"><div><h2>{{ t('mdH') }}</h2><p class="sub">{{ t('mdSub') }}</p></div></div> }
      <div class="std-grid">
        @for (m of models; track m.id) {
          <article class="std-c">
            <a class="std-open" [routerLink]="['/modely', m.slug]" [attr.aria-label]="t('md_' + m.id + '_n')"></a>
            <img [src]="'/modely/' + m.id + '-600.webp'" [attr.srcset]="'/modely/' + m.id + '-600.webp 600w, /modely/' + m.id + '-960.webp 960w'"
              sizes="(max-width: 560px) 80vw, (max-width: 1100px) 50vw, 400px" width="600" height="413" loading="lazy" decoding="async"
              [alt]="t('md_' + m.id + '_n') + ', ' + m.dim">
            <div class="std-b">
              <h3>{{ t('md_' + m.id + '_n') }}</h3>
              <p class="std-dim">{{ m.dim }} · {{ m.area }}</p>
              <p>{{ t('md_' + m.id + '_t') }}</p>
              <p class="std-p">
                @if (m.price) { {{ t('mdFrom') }} {{ money(m.price) }}<small>{{ t('mdVat') }}</small> }
                @else { {{ t('mdOnReq') }}<small>&nbsp;</small> }
              </p>
              <div class="std-a">
                <a class="btn btn-g" [routerLink]="['/modely', m.slug]">{{ t('mdDetail') }}</a>
              </div>
            </div>
          </article>
        }
      </div>
      @if (page()) {
        <div class="std-more"><p>{{ t('mdMore') }}</p><a class="btn btn-o" href="/#konfigurator" (click)="nav.section('konfigurator', $event)">{{ t('mdMoreBtn') }} →</a></div>
      }
    </div></section>`,
})
export class ModelsComponent {
  /** true on its own page (/modely): the page header carries the title */
  readonly page = input(false);
  private i18n = inject(I18nService);
  readonly nav = inject(NavService);
  readonly models = MODELS;
  readonly money = money;
  t = (k: string) => this.i18n.t(k);
}
