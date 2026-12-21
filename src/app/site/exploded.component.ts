import { Component, inject } from '@angular/core';
import { I18nService } from '../core/i18n.service';

/**
 * "What a container is made of": the interactive 3D cut-away, full width.
 * The model is a self-contained build in public/model3d/ and loads only when the visitor gets near it.
 */
@Component({
  selector: 'app-exploded',
  template: `
    <section class="xpl" id="skladba">
      <div class="wrap">
        <h2>{{ t('xpH') }}</h2>
        <p class="sub">{{ t('xpSub') }}</p>
        <iframe class="xpl-model" src="/model3d/" loading="lazy" title="3D model kontejneru v řezu"></iframe>
        <p class="xpl-comp">{{ t('xpComp') }}</p>
        <p class="xpl-note">{{ t('xpNote') }}</p>
      </div>
    </section>`,
})
export class ExplodedComponent {
  private i18n = inject(I18nService);
  t = (k: string) => this.i18n.t(k);
}
