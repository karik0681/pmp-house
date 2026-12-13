import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../core/i18n.service';
import { money } from '../core/format';
import { Kind } from '../configurator/model';
import { MODELS, Model, USES } from './models.data';

const HEIGHT: Record<Kind, string> = { Y: '257 / 235 cm', K: '264 / 240 cm', P: '280 / 250 cm' };

/** Side-by-side comparison of the ready models: pick up to three (two on phones), rows grouped like a product spec sheet. */
@Component({
  selector: 'app-compare',
  imports: [RouterLink],
  template: `
    <section class="cmp" id="porovnani" [attr.aria-label]="t('cmpH')"><div class="wrap">
      <h2>{{ t('cmpH') }}</h2>
      <p class="sub">{{ t('cmpSub') }}</p>

      <div class="cmp-t">
        <div class="cmp-row cmp-top">
          @for (m of cols(); track $index; let i = $index) {
            <div class="cmp-c">
              <label class="cmp-pick">
                <span class="vh">{{ t('cmpPick') }} {{ i + 1 }}</span>
                <select [value]="m.id" (change)="pick(i, $any($event.target).value)">
                  @for (o of all; track o.id) { <option [value]="o.id">{{ t('md_' + o.id + '_n') }}</option> }
                </select>
              </label>
              <a class="cmp-img" [routerLink]="['/modely', m.slug]">
                <img [src]="'/modely/' + m.id + '-600.webp'" width="600" height="413" loading="lazy" decoding="async" [alt]="t('md_' + m.id + '_n')">
              </a>
              <h3>{{ t('md_' + m.id + '_n') }}</h3>
              <p class="cmp-price">
                @if (m.price) { {{ t('mdFrom') }} {{ money(m.price) }} <small>{{ t('mdVat') }}</small> } @else { {{ t('mdOnReq') }} }
              </p>
              <a class="btn btn-o" [routerLink]="['/modely', m.slug]">{{ t('mdDetail') }}</a>
            </div>
          }
        </div>

        @for (g of groups; track g.h) {
          <h3 class="cmp-g">{{ t(g.h) }}</h3>
          @for (r of g.rows; track r.k) {
            <div class="cmp-line">
              <p class="cmp-k">{{ t(r.k) }}</p>
              <div class="cmp-row">
                @for (m of cols(); track $index) {
                  <div class="cmp-c">
                    @if (r.yes) {
                      @if (r.yes(m)) { <span class="cmp-y" aria-hidden="true">✓</span><span class="vh">{{ t('cmpYes') }}</span> }
                      @else { <span class="cmp-n" aria-hidden="true">–</span><span class="vh">{{ t('cmpNo') }}</span> }
                    } @else { {{ r.v!(m) }} }
                  </div>
                }
              </div>
            </div>
          }
        }
      </div>
      <p class="cmp-note">{{ t('cmpNote') }}</p>
    </div></section>`,
  styles: [`
    .cmp{padding:clamp(56px,7vw,96px) 0;background:var(--paper)}
    .cmp h2{text-align:center}.cmp .sub{text-align:center;margin:8px auto 0;max-width:46ch}
    .cmp-t{margin-top:clamp(28px,4vw,48px)}
    .cmp-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,2.4vw,32px)}
    .cmp-c{text-align:center;min-width:0}
    .cmp-top .cmp-c{display:flex;flex-direction:column;align-items:center;gap:10px}
    .cmp-pick{width:100%}.cmp-pick select{width:100%;min-height:46px;padding:0 36px 0 14px;border:1px solid var(--line);border-radius:999px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%2317392c' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 14px center;appearance:none;font:600 15px var(--body);color:var(--g);text-overflow:ellipsis;cursor:pointer}
    .cmp-img{display:block;width:100%;margin-top:6px}.cmp-img img{width:100%;height:auto;border-radius:10px;display:block}
    .cmp-top h3{font:600 clamp(18px,1.7vw,24px)/1.15 var(--disp);margin:4px 0 0}
    .cmp-price{margin:0;font-weight:600}.cmp-price small{font-weight:400;color:var(--mute)}
    .cmp-top .btn{min-height:44px;font-size:15px}
    .cmp-g{font:600 clamp(20px,2vw,26px) var(--disp);margin:clamp(36px,4vw,52px) 0 6px;padding-bottom:10px;border-bottom:1px solid var(--g)}
    .cmp-line{padding:14px 0;border-bottom:1px solid var(--line)}
    .cmp-k{margin:0 0 6px;text-align:center;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:var(--mute)}
    .cmp-line .cmp-c{font-size:16px;line-height:1.35}
    .cmp-y{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--g);color:#fff;font-size:14px;font-weight:700}
    .cmp-n{color:#9aaba2;font-size:20px}
    .cmp-note{margin:24px auto 0;text-align:center;font-size:14px;color:var(--mute);max-width:60ch}
    .vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
    @media (max-width:700px){
      .cmp-row{grid-template-columns:repeat(2,minmax(0,1fr))}
      .cmp-row>.cmp-c:nth-child(3){display:none}
    }
  `],
})
export class CompareComponent {
  private i18n = inject(I18nService);
  t = (k: string) => this.i18n.t(k);
  money = money;
  readonly all = MODELS;
  private readonly ids = signal(['y6fr', 'k6b', 'san']);
  readonly cols = computed(() => this.ids().map(id => MODELS.find(m => m.id === id)!));
  pick(i: number, id: string) { this.ids.update(a => a.map((x, j) => (j === i ? id : x))); }

  private kind = (m: Model) => m.cfg().type;
  readonly groups: { h: string; rows: { k: string; v?: (m: Model) => string; yes?: (m: Model) => boolean }[] }[] = [
    { h: 'cmpG1', rows: [
      { k: 'cmpDim', v: m => m.dim },
      { k: 'cmpArea', v: m => m.area },
      { k: 'cmpKind', v: m => this.t(this.kind(m)) },
      { k: 'tHeight', v: m => HEIGHT[this.kind(m)] },
    ] },
    { h: 'cmpG2', rows: [
      { k: 'cmpFacade', v: m => m.facade },
      { k: 'cmpOpen', v: m => m.layout },
      { k: 'cmpGlass', yes: m => !!m.glass },
      { k: 'cmpSan', yes: m => !!m.sanitary },
    ] },
    { h: 'cmpG3', rows: [
      { k: 'tWalls', v: m => this.t(this.kind(m) + 'wV') },
      { k: 'tRoof', v: m => this.t(this.kind(m) + 'rV') },
      { k: 'tFloor', v: m => this.t(this.kind(m) + 'fV') },
    ] },
    { h: 'cmpG4', rows: USES.map(u => ({ k: 'cmpU_' + u, yes: (m: Model) => m.use.includes(u) })) },
  ];
}
