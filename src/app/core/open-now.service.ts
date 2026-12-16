import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SETTINGS } from './settings';

export interface OpenState { open: boolean; label: string; note: string }

/** Czech public holidays of a year as 'MM-DD' (fixed dates + Good Friday and Easter Monday). */
function holidays(y: number): Set<string> {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  const easter = Date.UTC(y, month - 1, day), md = (t: number) => new Date(t).toISOString().slice(5, 10);
  return new Set(['01-01', '05-01', '05-08', '07-05', '07-06', '09-28', '10-28', '11-17', '12-24', '12-25', '12-26',
    md(easter - 2 * 864e5), md(easter + 864e5)]);
}

/**
 * Is the company open right now? Uses the office hours in SETTINGS.open, in Czech time, closed on public holidays.
 * Only works in the browser: the ready-made HTML pages show nothing, so a page built yesterday never shows a stale state.
 */
@Injectable({ providedIn: 'root' })
export class OpenNowService {
  readonly state = signal<OpenState | null>(null);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    this.tick();
    setInterval(() => this.tick(), 60_000);
  }

  private tick() {
    const o = SETTINGS.open;
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map(p => [p.type, p.value]));
    const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts['weekday']) + 1;
    const mins = +parts['hour'] * 60 + +parts['minute'];
    const [fh, fm] = o.from.split(':').map(Number), [th, tm] = o.to.split(':').map(Number);
    const holiday = holidays(+parts['year']).has(`${parts['month']}-${parts['day']}`);
    const workday = o.days.includes(dow) && !holiday;
    const open = workday && mins >= fh * 60 + fm && mins < th * 60 + tm;
    let note: string;
    if (open) note = `do ${o.to}`;
    else if (workday && mins < fh * 60 + fm) note = `otevíráme v ${o.from}`;
    else if (holiday) note = 'dnes je svátek';
    else note = `${o.text}`;
    this.state.set({ open, label: open ? 'Otevřeno' : 'Zavřeno', note });
  }
}
