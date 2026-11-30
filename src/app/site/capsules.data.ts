/** The two space capsules on sale (a temporary offer: once both are sold, the page is switched off).
    status: 'available' | 'reserved' | 'sold'. Photos: public/kapsle/<file>-640|1280.webp (wide 3.2 : 1). */
export type CapsuleStatus = 'available' | 'reserved' | 'sold';

export interface Capsule {
  id: 'venus' | 'jupiter';
  name: string;
  code: string;
  line: string;
  status: CapsuleStatus;
  price: number | null;          // excl. VAT; null = on request
  photos: string[];
  plan: string;
  facts: { k: string; v: string }[];
  text: string;
}

/** Main switch: false keeps the page off the menu and away from search engines (the address still works for a preview). */
export const CAPSULES_LIVE = false;

export const CAPSULES: Capsule[] = [
  {
    id: 'venus', name: 'Venus', code: 'PMT30', line: 'Kompaktní kapsle pro dva s panoramatickým výhledem',
    status: 'available', price: null,
    photos: ['venus-1', 'venus-2', 'venus-3', 'venus-4', 'venus-5'], plan: 'venus-plan',
    facts: [{ k: 'Plocha', v: '28 m²' }, { k: 'Rozměr', v: '8,5 × 3,3 m' }, { k: 'Osob', v: '2' }],
    text: 'Ložnice s oknem 270°, koupelna s WC a sprchou, kuchyňský kout a balkon se skleněným zábradlím. Ideální jako apartmán k pronájmu, glamping nebo bydlení pro hosty.',
  },
  {
    id: 'jupiter', name: 'Jupiter', code: 'PMT40', line: 'Vlajková loď: dvě místnosti a velká terasa',
    status: 'available', price: null,
    photos: ['jupiter-1', 'jupiter-2', 'jupiter-3', 'jupiter-4', 'jupiter-5', 'jupiter-6'], plan: 'jupiter-plan',
    facts: [{ k: 'Plocha', v: '38 m²' }, { k: 'Rozměr', v: '11,5 × 3,3 m' }, { k: 'Osob', v: '2–4' }],
    text: 'Přední a zadní místnost, obě s okny 270°, koupelna uprostřed a velká vyhlídková terasa. Zadní místnost poslouží jako druhá ložnice nebo obývák.',
  },
];

/** "Venus or Jupiter?": one row per property, values in the order of CAPSULES. */
export const COMPARE: [string, string, string][] = [
  ['Délka × šířka × výška', '8,5 × 3,3 × 3,2 m', '11,5 × 3,3 × 3,2 m'],
  ['Užitná plocha', '28 m²', '38 m²'],
  ['Počet osob', '2', '2–4'],
  ['Místnosti', 'ložnice + koupelna', '2 místnosti + koupelna'],
  ['Venkovní prostor', 'balkon', 'velká terasa'],
  ['Klimatizace', '2P', '1,5P + 2P'],
  ['Potřebný příkon', '7,8 kW', '11 kW'],
];

/** Equipment both capsules share. icon: a key of ICONS in the page component. */
export const FEATURES: { icon: string; h: string; p: string }[] = [
  { icon: 'view', h: 'Výhled 270°', p: 'Panoramatická okna na třech stranách, trojsklo LOW-E.' },
  { icon: 'frame', h: 'Ocelová konstrukce', p: 'Seizmicky odolný rám, plášť z hliníkových panelů s fluorokarbonovou barvou.' },
  { icon: 'snow', h: 'Izolace a klima', p: 'Izolace 60 mm PUR pěny a 60 mm XPS, klimatizace, ohřívač vody A·O·Smith 60 l.' },
  { icon: 'lock', h: 'Chytrý zámek', p: 'Vodotěsný zámek bez klíče, ovládací panel pro světla a stínění.' },
  { icon: 'blind', h: 'Elektrické stínění', p: 'Motorové závěsy, přední rolety a horní stínicí systém.' },
  { icon: 'film', h: 'Projektor XGIMI', p: 'Kino přímo v ložnici. LED pásky s teplým a neutrálním světlem.' },
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Kde si kapsle můžu prohlédnout?', a: 'Obě kapsle stojí v Praze. Prohlídku si prosím domluvte předem telefonem nebo přes formulář níže.' },
  { q: 'Kolik kusů je k dispozici?', a: 'Skladem jsou poslední dva kusy: jedna Venus a jeden Jupiter. Kdo dřív přijde, ten dřív bydlí.' },
  { q: 'Co je potřeba pro připojení?', a: 'Rovný a únosný podklad, přípojka elektřiny, vody a odpadu. Potřebný příkon je 7,8 kW (Venus) nebo 11 kW (Jupiter).' },
  { q: 'Dovezete kapsli na místo?', a: 'Ano, po celé České republice. Cenu dopravy a jeřábu spočítáme podle místa, kam kapsli chcete postavit.' },
  { q: 'Potřebuji stavební povolení?', a: 'Záleží na místě a na tom, jak kapsli budete používat. Před koupí vám poradíme, co si ověřit na stavebním úřadě.' },
];
