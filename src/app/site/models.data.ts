import { Cfg, fresh, repair } from '../configurator/model';

/** One best-selling ready model: fixed size, no configurator. Card photo public/modely/<id>-600|960.webp,
    gallery public/modely/<id>-<r|1|2…>-600|1200.webp ("r" is the studio render, the rest are real photos of our units). */
export type Use = 'office' | 'stay' | 'garden' | 'site' | 'store';
export const USES: Use[] = ['office', 'stay', 'garden', 'site', 'store'];

export interface Model {
  id: string;
  slug: string;
  dim: string;
  /** length and depth in metres, for the plan sketch */
  len: number;
  wid: number;
  area: string;
  price: number | null;
  /** gallery file keys in display order */
  photos: string[];
  /** the façade, in a few words */
  facade: string;
  /** what the container has: door, windows… */
  layout: string;
  text: string;
  /** three highlights shown as cards */
  points: { h: string; p: string }[];
  /** what it suits, as stated in the model text (comparison table) */
  use: Use[];
  /** a glazed wall with French doors */
  glass?: boolean;
  /** showers, WC and washbasins inside */
  sanitary?: boolean;
  /** the configuration this model corresponds to (for the enquiry sent to the cabinet) */
  cfg: () => Cfg;
}

const make = (c: Cfg, edit: (c: Cfg) => void) => { edit(c); repair(c); return c; };

/** The best sellers. Names and one-liners live in i18n under md_<id>_n and md_<id>_t. Prices excl. VAT; null = on request. */
const LIST: Model[] = [
  {
    id: 'y6fr', use: ['office', 'garden'], glass: true, slug: 'ekonom-y300-6m', dim: '6 × 3 m', len: 6, wid: 3, area: '18 m²', price: 130000, photos: ['r', '1', '2', '3', '4', '5'],
    facade: 'Dřevodekor, antracitový rám', layout: 'Dvoukřídlé prosklené dveře',
    text: 'Dřevodekor na stěnách a velká prosklená stěna s dvoukřídlými dveřmi. Uvnitř je spousta světla, proto se hodí jako zahradní chata, malá kancelář, showroom nebo zázemí s příjemnějším vzhledem než klasická buňka.',
    points: [{ h: 'Hodně světla', p: 'Prosklená stěna s francouzskými dveřmi.' }, { h: 'Vzhled dřeva', p: 'Dřevodekor, který nevyžaduje údržbu.' }, { h: 'Hotový modul', p: 'Stojí na místě bez dalších stavebních prací.' }],
    cfg: () => make(fresh('Y', 6, 3), c => { c.color = 'wood'; c.w.f = { door: 0, win: 0, win3: 0, fr: 1, pano: 0 }; }),
  },
  {
    id: 'y7', use: ['office', 'stay'], slug: 'ekonom-y300-7m', dim: '7 × 3 m', len: 7, wid: 3, area: '21 m²', price: 140000, photos: ['r', '1', '2', '3'],
    facade: 'Antracit', layout: 'Dveře a dvě okna',
    text: 'Antracitový modul s dveřmi a dvěma okny. O metr delší než šestimetrový model, takže se do něj vejde víc stolů nebo lůžek. Praktická volba pro kancelář, ubytování pracovníků nebo klidnou denní místnost.',
    points: [{ h: 'Víc místa', p: '21 m² za rozumnou cenu.' }, { h: 'Dvě okna', p: 'Denní světlo po celé délce místnosti.' }, { h: 'Antracit', p: 'Tmavá fasáda, která dobře vypadá i po letech.' }],
    cfg: () => make(fresh('Y', 7, 3), c => { c.color = 'ant'; }),
  },
  {
    id: 'p6', use: ['office', 'stay', 'site'], slug: 'obytny-kontejner-6m-bily', dim: '6 × 3 m', len: 6, wid: 3, area: '18 m²', price: null, photos: ['r', '1', '2', '3'],
    facade: 'Světlý panel, antracitový rám', layout: 'Dveře a velké okno',
    text: 'Světlá fasáda, dveře a velké okno. Klasická volba pro kancelář, ubytování nebo zázemí stavby. Cena závisí na dispozici a vybavení, proto ji připravíme na míru.',
    points: [{ h: 'Světlá fasáda', p: 'Působí čistě a prostorně.' }, { h: 'Velké okno', p: 'Dost světla pro práci i bydlení.' }, { h: 'Cena na míru', p: 'Podle dispozice a vybavení.' }],
    cfg: () => fresh('P', 6, 3),
  },
  {
    id: 'k6b', use: ['office', 'site', 'store'], slug: 'kontejner-k-6m', dim: '6 × 2,4 m', len: 6, wid: 2.4, area: '14,4 m²', price: 99000, photos: ['r', '1', '2', '3'],
    facade: 'Světlý panel, antracitový rám', layout: 'Dveře a dvě okna',
    text: 'Základní stavební buňka s dveřmi a dvěma okny. Praktická jako kancelář na stavbě, šatna pro pracovníky nebo sklad se světlem. Nejvýhodnější cena za šest metrů.',
    points: [{ h: 'Nejnižší cena', p: 'Šest metrů za 99 000 Kč bez DPH.' }, { h: 'Dvě okna', p: 'Světlo i větrání.' }, { h: 'Univerzální', p: 'Kancelář, šatna, sklad, zázemí.' }],
    cfg: () => fresh('K', 6, 2.4),
  },
  {
    id: 'k4', use: ['garden', 'store'], slug: 'maly-kontejner-k-4m', dim: '4 × 2,4 m', len: 4, wid: 2.4, area: '9,6 m²', price: 80000, photos: ['r', '1', '2', '3'],
    facade: 'Antracit', layout: 'Dveře a okno',
    text: 'Kompaktní modul na čtyři metry. Vejde se na zahradu, k vjezdu jako vrátnice nebo vedle domu jako sklad či dílna. Uvnitř podlaha a světlo, takže ho lze hned používat.',
    points: [{ h: 'Malá stopa', p: 'Vejde se i na menší pozemek.' }, { h: 'Hned k použití', p: 'Podlaha, osvětlení a rozvaděč.' }, { h: 'Nejlevnější vstup', p: '80 000 Kč bez DPH.' }],
    cfg: () => make(fresh('K', 4, 2.4), c => { c.w.f = { door: 1, win: 1, win3: 0, fr: 0, pano: 0 }; }),
  },
  {
    id: 'san', use: ['site'], sanitary: true, slug: 'sanitarni-kontejner', dim: '6 × 2,4 m', len: 6, wid: 2.4, area: '14,4 m²', price: 175300, photos: ['r', '1', '2', '3'],
    facade: 'Antracit', layout: 'Sprchy, WC a umyvadla',
    text: 'Hotové sanitární zázemí pro stavbu, akci nebo provoz: sprchy, WC a umyvadla na chodbě se skleněnými dveřmi. Bojler a rozvaděč jsou v ceně, stačí přivést vodu a elektřinu.',
    points: [{ h: 'Sprchy a WC', p: 'Samostatné kabinky na společné chodbě.' }, { h: 'Bojler v ceně', p: 'Včetně rozvaděče.' }, { h: 'Jen připojit', p: 'Voda, odpad a elektřina.' }],
    cfg: () => make(fresh('K', 6, 2.4), c => { c.wc = 2; c.shower = 2; }),
  },
];

/** Shown from the smallest to the largest (floor area), as the sales team asked. */
export const MODELS: Model[] = [...LIST].sort((a, b) => a.len * a.wid - b.len * b.wid);

export const modelBySlug = (slug: string | null) => MODELS.find(m => m.slug === slug) ?? null;
