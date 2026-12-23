/** One landing page per branch city (/obytne-kontejnery/<slug>): the showroom, its photos and the ready models.
 *  office = id in SETTINGS.offices; photos = public/pobocky/<office>-<n>-600|1200.webp (real photos of that branch). */
export interface City {
  slug: string;
  office: string;
  /** the city in the h1 and the menu, e.g. "Praha" */
  name: string;
  /** "in the city" for running text, e.g. "v Praze" */
  inCity: string;
  title: string;
  meta: string;
  lead: string;
  /** what the photos show, in order */
  alts: string[];
}

export const CITIES: City[] = [
  {
    slug: 'praha', office: 'praha', name: 'Praha', inCity: 'v Praze',
    title: 'Obytné kontejnery Praha – showroom v Horních Počernicích',
    meta: 'Obytné a stavební kontejnery v Praze. Showroom PMP House v Horních Počernicích, hotové modely od 80 000 Kč bez DPH, doprava a usazení po celé ČR a SR.',
    lead: 'Showroom PMP House najdete v Praze 9 – Horních Počernicích. Na výstavní ploše si prohlédnete kontejnery i mobilní domky naživo a s kolegou probereme rozměr, vybavení a dopravu na váš pozemek.',
    alts: ['Výstavní plocha PMP House v Praze s mobilními domky', 'Kontejnery na výstavní ploše v Praze', 'Kancelář PMP House v Praze 9 – Horních Počernicích', 'Příjezd k výstavní ploše PMP House v Praze'],
  },
  {
    slug: 'brno', office: 'brno', name: 'Brno', inCity: 'v Brně a okolí',
    title: 'Obytné kontejnery Brno – výroba a showroom v Hodějicích',
    meta: 'Obytné a stavební kontejnery pro Brno a jižní Moravu. Výroba a showroom PMP House v Hodějicích u Slavkova, hotové modely od 80 000 Kč bez DPH.',
    lead: 'Pobočka pro Brno a jižní Moravu stojí v Hodějicích u Slavkova. Kontejnery tu vyrábíme a hotové kusy si můžete prohlédnout přímo na místě.',
    alts: ['Sestava antracitových kontejnerů na pobočce v Hodějicích', 'Kontejner v dřevodekoru na pobočce v Hodějicích', 'Kontejner s prosklenými dveřmi na pobočce v Hodějicích', 'Kontejner v dřevodekoru před halou v Hodějicích'],
  },
  {
    slug: 'usti-nad-labem', office: 'usti', name: 'Ústí nad Labem', inCity: 'v Ústí nad Labem a okolí',
    title: 'Obytné kontejnery Ústí nad Labem – hlavní pobočka a výroba',
    meta: 'Obytné a stavební kontejnery z Ústí nad Labem. Hlavní pobočka a výroba PMP House v Roztokách u Povrel, hotové modely od 80 000 Kč bez DPH, doprava po celé ČR a SR.',
    lead: 'Hlavní pobočka a výroba PMP House je v Roztokách u Povrel, kousek od Ústí nad Labem. Ve výrobní hale uvidíte, jak kontejnery vznikají, a hotové modely si prohlédnete na místě.',
    alts: ['Hotové kontejnery na pobočce PMP House v Roztokách', 'Kontejner ve výrobní hale PMP House', 'Výroba kontejnerů PMP House u Ústí nad Labem', 'Kontejner s prosklenou stěnou na pobočce v Roztokách'],
  },
];

export const cityBySlug = (slug: string | null) => CITIES.find(c => c.slug === slug) ?? null;
export const cityOfOffice = (office: string) => CITIES.find(c => c.office === office) ?? null;
