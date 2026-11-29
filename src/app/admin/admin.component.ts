import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { I18nService } from '../core/i18n.service';
import { money } from '../core/format';
import { AuthService } from './auth.service';
import { StaffComponent } from './staff.component';
import { LeadsService } from '../leads/leads.service';
import { Lead, STATUSES } from '../leads/lead';
import { linkTo, summaryLines, title } from '../configurator/model';
import { PriceListComponent } from './price-list.component';
import { QuoteComponent } from './quote.component';
import { AssistantDemoComponent } from './assistant-demo.component';
import { ChatsComponent } from './chats.component';

@Component({
  selector: 'app-admin',
  imports: [RouterLink, PriceListComponent, QuoteComponent, AssistantDemoComponent, StaffComponent, ChatsComponent],
  templateUrl: './admin.component.html',
})
export class AdminComponent {
  readonly i18n = inject(I18nService);
  readonly leads = inject(LeadsService);
  readonly auth = inject(AuthService);
  private router = inject(Router);

  readonly statuses = STATUSES;
  /** ready answers to "where did you hear about us"; the staff picks one, the client types nothing */
  readonly sources = ['Google', 'Seznam', 'Firmy.cz', 'Bazoš', 'Bazar.cz', 'Facebook', 'Instagram', 'Doporučení', 'Starý web', 'Jiné'];
  readonly adding = signal(false);
  readonly days30 = signal(false);
  /** enquiries per source (the part before " · ", so "Google Ads · campaign" counts as "Google Ads") */
  readonly stats = computed(() => {
    const since = this.days30() ? Date.now() - 30 * 864e5 : 0;
    const list = this.leads.leads().filter(l => Date.parse(l.createdAt) >= since);
    const m = new Map<string, { n: number; sold: number }>();
    for (const l of list) {
      const k = (l.source || 'Web').split(' · ')[0];
      const r = m.get(k) ?? { n: 0, sold: 0 };
      r.n++; if (l.status === 4) r.sold++; m.set(k, r);
    }
    const rows = [...m].map(([src, r]) => ({ src, ...r, pct: list.length ? Math.round(100 * r.n / list.length) : 0 })).sort((a, b) => b.n - a.n);
    return { rows, total: list.length, sold: list.filter(l => l.status === 4).length };
  });
  readonly daysSince = computed(() => {
    const t = Math.min(...this.leads.leads().map(l => Date.parse(l.createdAt)).filter(Number.isFinite));
    return Number.isFinite(t) ? Math.floor((Date.now() - t) / 864e5) : 0;
  });
  readonly newFail = signal(false);
  readonly query = signal('');
  readonly picked = signal<string | null>(null);
  readonly draft = signal('');
  /** the board of enquiries, the price list or the demo of the e-mail assistant */
  readonly view = signal<'board' | 'prices' | 'assistant' | 'staff' | 'chats' | 'stats'>('board');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? this.leads.leads().filter(l => `${l.id} ${l.name} ${l.phone} ${l.place}`.toLowerCase().includes(q)) : this.leads.leads();
  });
  readonly columns = computed(() => STATUSES.map(s => ({ s, items: this.filtered().filter(l => l.status === s) })));
  readonly lead = computed(() => this.leads.leads().find(l => l.id === this.picked()) ?? null);
  readonly lines = computed(() => { const l = this.lead(); return l?.cfg ? summaryLines(l.cfg, k => this.t(k)) : []; });
  readonly hasDemo = computed(() => this.leads.leads().some(l => l.demo));

  constructor() {
    /* the shared list: loaded now and refreshed every minute, so new enquiries appear without reloading */
    this.refresh();
    const timer = setInterval(() => { if (!this.draft()) this.refresh(); }, 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
  private async refresh() {
    if (!(await this.leads.load())) { this.auth.expired(); this.router.navigateByUrl('/admin/login'); }
  }

  t = (k: string) => this.i18n.t(k);
  money = money;
  title(l: Lead) { return title(l.cfg!, k => this.t(k)); }
  late(l: Lead) { return l.status < 4 && !!l.due && l.due < this.leads.today; }
  when(iso: string) {
    return new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  }
  digits(p: string) { return p.replace(/[^\d+]/g, ''); }
  wa(p: string) { return 'https://wa.me/' + p.replace(/\D/g, ''); }

  /** the list for one card: the ready answers, plus the detected source when it is not among them */
  optionsFor(l: Lead) { return this.sources.includes(l.source) ? this.sources : [l.source, ...this.sources]; }
  setSource(l: Lead, v: string) { if (v && v !== l.source) this.leads.update(l.id, { source: v }); }
  /** a phone call or an e-mail that did not come through the website */
  async addContact(name: string, contact: string, source: string, note: string, via: string) {
    const c = contact.trim(), isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
    if (!name.trim() || (!isMail && c.replace(/\D/g, '').length < 6)) { this.newFail.set(true); return; }
    const src = `${source} · ${via}`;
    const id = await this.leads.add({ name: name.trim(), phone: isMail ? '' : c, email: isMail ? c : '', place: '', clientNote: note.trim(), cfg: null, price: null, source: src },
      this.t('src_noteFirst').replace('{s}', src), this.t('adm_firstStep'));
    if (!id) { this.leads.failed.set(true); return; }
    this.newFail.set(false); this.adding.set(false);
    await this.leads.load(); this.picked.set(id);
  }
  setStatus(l: Lead, s: number) {
    if (l.status === s) return;
    this.leads.update(l.id, { status: s }, this.t('adm_statusNote').replace('{s}', this.t('st' + s)));
  }
  addNote(l: Lead) { const text = this.draft().trim(); if (!text) return; this.leads.addNote(l.id, text); this.draft.set(''); }
  /** Deletes the enquiry after a confirmation; it cannot be undone. */
  async remove(l: Lead) {
    if (!confirm(this.t('adm_deleteAsk').replace('{id}', `${l.id} (${l.name})`))) return;
    if (await this.leads.remove(l.id)) this.picked.set(null); else this.leads.failed.set(true);
  }
  /** from a chat conversation back to the enquiry the visitor left in it */
  showLead(id: string) { this.view.set('board'); this.picked.set(id); }
  /** the client's configuration, opened in a new tab so the cabinet stays open */
  link3d(l: Lead) { return linkTo(l.cfg!); }
  async logout() { await this.auth.logout(); this.router.navigateByUrl('/admin/login'); }
}
