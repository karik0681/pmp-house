import { Kind } from '../configurator/model';

/*
 * REFERENCES
 * Photos and titles are real. Texts are general descriptions of the construction type;
 * place, year, size and assembly time are intentionally not shown.
 */

export type Use = 'business' | 'education' | 'leisure' | 'agri' | 'storage';
type Text = { cs: string };
export interface Photo { thumb: string; full: string }
export interface Reference {
  slug: string; title: Text; place: string; year: number; use: Use;
  type: Kind; L: number; W: number; count: number; days: number;
  lead: Text; task: Text; solution: Text; result: Text;
  cover: Photo; photos: Photo[]; demo: boolean;
}

/* our own photos in public/reference/<n>.webp and <n>-th.webp; the company logo is already in each picture */
const ph = (n: number): Photo => { const id = String(n).padStart(3, '0'); return { thumb: `/reference/${id}-th.webp`, full: `/reference/${id}.webp` }; };
const cover = ph;
const extra = (...n: number[]): Photo[] => n.map(ph);

export const USES: Use[] = ['business', 'education', 'leisure', 'agri', 'storage'];

export const REFERENCES: Reference[] = [
  {
    slug: 'chmel-zatec', title: { cs: 'Chmel Žatec' }, place: 'Žatec',
    year: 2026, use: 'agri', type: 'K', L: 6, W: 2.4, count: 30, days: 1, cover: cover(625), photos: extra(626, 627, 628, 629, 630, 631), demo: false,
    lead: { cs: 'Ubytování pro sezónní pracovníky u chmelnice, složené z kontejnerů ve dvou řadách.' },
    task: { cs: 'Pěstitel chmele potřeboval na sezónu ubytovat větší skupinu pracovníků přímo u chmelnice, včetně sprch a umýváren.' },
    solution: { cs: 'Dvě dlouhé řady kontejnerů na zpevněné ploše: pokoje s palandami, umývárny, sprchy a technická místnost s úpravou vody. Mezi řadami je osvětlený chodník.' },
    result: { cs: 'Hotový ubytovací areál, kde má každý pokoj vlastní vchod a pracovníci mají sociální zázemí na místě.' },
  },
  {
    slug: 'kancelar-hodejice', title: { cs: 'Kancelář Hodějice' }, place: 'Hodějice',
    year: 2026, use: 'business', type: 'P', L: 6, W: 3, count: 3, days: 1, cover: cover(619), photos: extra(620, 621, 622, 623, 624), demo: false,
    lead: { cs: 'Kancelářská budova z modulů s velkými okny, kuchyňkou a WC.' },
    task: { cs: 'Kancelář pro několik pracovních míst, která má být světlá, teplá a připravená k používání bez dlouhé stavby.' },
    solution: { cs: 'Moduly spojené do jednoho otevřeného prostoru s plochou střechou. Velká okna po celé délce, kuchyňská linka, umývadlo, WC a ohřívač vody.' },
    result: { cs: 'Prostorná kancelář s denním světlem, kde se po usazení a připojení energií hned pracuje.' },
  },
  {
    slug: 'hradec-kralove', title: { cs: 'Hradec Králové' }, place: 'Hradec Králové',
    year: 2026, use: 'business', type: 'P', L: 6, W: 3, count: 4, days: 1, cover: cover(613), photos: extra(614, 615, 616, 617, 618), demo: false,
    lead: { cs: 'Přízemní modulová budova se sedlovou střechou, několika místnostmi, kuchyňkou a koupelnou.' },
    task: { cs: 'Zázemí s více samostatnými místnostmi, které má vypadat jako běžná budova a mít vlastní sociální zařízení.' },
    solution: { cs: 'Několik modulů spojených do jedné stavby se sedlovou střechou. Uvnitř místnosti s okny a topením, kuchyňská linka a koupelna s WC a ohřívačem vody.' },
    result: { cs: 'Hotová budova se světlými místnostmi, kterou lze používat ihned po připojení vody a elektřiny.' },
  },
  {
    slug: 'expobau-brno', title: { cs: 'Expobau Brno' }, place: 'Brno',
    year: 2026, use: 'business', type: 'P', L: 6, W: 3, count: 4, days: 1, cover: cover(607), photos: extra(608, 609, 610, 611, 612), demo: false,
    lead: { cs: 'Modulová stavba s krytým vstupem, prosklenými dveřmi a koupelnou.' },
    task: { cs: 'Světlý a teplý prostor s vlastní koupelnou, použitelný i v zimě.' },
    solution: { cs: 'Moduly spojené pod jednou sedlovou střechou s krytým zádveřím u vstupu. Velký otevřený prostor, prosklené dveře na terasu a koupelna se sprchou a WC.' },
    result: { cs: 'Stavba dodaná a připravená k používání i v zimních podmínkách.' },
  },
  {
    slug: 'decin', title: { cs: 'Děčín' }, place: 'Děčín',
    year: 2026, use: 'business', type: 'P', L: 6, W: 3, count: 6, days: 1, cover: cover(601), photos: extra(602, 603, 604, 605, 606), demo: false,
    lead: { cs: 'Větší přízemní budova ve tvaru písmene L, složená z modulů.' },
    task: { cs: 'Prostorná budova s více místnostmi na volném pozemku, bez zdlouhavé zděné stavby.' },
    solution: { cs: 'Moduly usazené na betonových patkách a spojené do tvaru písmene L pod sedlovou střechou. Uvnitř chodba, ze které vedou dveře do jednotlivých místností.' },
    result: { cs: 'Budova, která působí jako klasická stavba, ale vznikla z hotových modulů za zlomek času.' },
  },
  {
    slug: 'kvetinove-studio', title: { cs: 'Květinové studio' }, place: 'Jihočeský kraj',
    year: 2025, use: 'business', type: 'P', L: 6, W: 3, count: 1, days: 1, cover: cover(3), photos: extra(1, 4, 5), demo: false,
    lead: { cs: 'Květinové studio v kontejneru Premium: prodejna, která přijede hotová.' },
    task: { cs: 'Prodejna květin potřebuje světlý prostor a rychlý start bez stavebních prací na místě.' },
    solution: { cs: 'Zvolen kontejner Premium. Přiváží se celý hotový a stačí ho usadit na připravený podklad.' },
    result: { cs: 'Po usazení a připojení energií je prodejna připravená k vybavení a otevření.' },
  },
  {
    slug: 'kontejner-pro-pastyre', title: { cs: 'Kontejner pro pastýře' }, place: 'Praha',
    year: 2025, use: 'agri', type: 'Y', L: 6, W: 3, count: 1, days: 1, cover: cover(438), photos: extra(445, 439, 440), demo: false,
    lead: { cs: 'Jednoduché zázemí v kontejneru Ekonom, určené pro práci v terénu.' },
    task: { cs: 'V terénu je potřeba suché, uzamykatelné místo na odpočinek a uložení vybavení.' },
    solution: { cs: 'Kontejner Ekonom je pevná ocelová konstrukce s izolovanými stěnami. Stačí ho položit na rovný podklad.' },
    result: { cs: 'Zázemí je připravené k použití hned po dodání a v případě potřeby ho lze přesunout jinam.' },
  },
  {
    slug: 'pujcovna-aut', title: { cs: 'Půjčovna aut' }, place: 'Brno',
    year: 2025, use: 'business', type: 'K', L: 6, W: 3, count: 1, days: 1, cover: cover(506), photos: extra(507, 508), demo: false,
    lead: { cs: 'Kancelář půjčovny aut v kontejneru Standard.' },
    task: { cs: 'Půjčovna potřebuje malou kancelář přímo na parkovišti, kterou lze případně přemístit.' },
    solution: { cs: 'Kontejner Standard s dveřmi a okny, připravený na elektroinstalaci a vybavení kanceláře.' },
    result: { cs: 'Kontejner jde kdykoli odpojit a převézt celý, i s vybavením.' },
  },
  {
    slug: 'zazemi-golfoveho-klubu', title: { cs: 'Zázemí golfového klubu' }, place: 'Praha',
    year: 2025, use: 'leisure', type: 'K', L: 6, W: 3, count: 2, days: 2, cover: cover(513), photos: extra(518, 516, 522), demo: false,
    lead: { cs: 'Zázemí golfového klubu z kontejnerů Standard.' },
    task: { cs: 'Klub potřebuje zázemí na sezónu bez dlouhé stavby a s rozpočtem známým předem.' },
    solution: { cs: 'Kontejnery Standard se dají řadit vedle sebe a spojit do větších prostor.' },
    result: { cs: 'Zázemí vzniká z hotových modulů, takže se místo nemusí dlouho stavět.' },
  },
  {
    slug: 'prodejna-pardubice', title: { cs: 'Prodejna u hlavní silnice' }, place: 'Pardubice',
    year: 2024, use: 'business', type: 'K', L: 6, W: 3, count: 1, days: 1, cover: cover(92), photos: extra(90, 94, 96), demo: false,
    lead: { cs: 'Prodejna v kontejneru Standard, kterou lze zřídit rychle a bez nájmu.' },
    task: { cs: 'Malý obchod, který se rychle otevře a nepotřebuje klasickou stavbu.' },
    solution: { cs: 'Kontejner Standard s výlohou v přední stěně a prostorem pro pult i sklad.' },
    result: { cs: 'Prodejna přijede hotová, takže vzniká rychleji než klasická stavba.' },
  },
  {
    slug: 'lesni-skolka', title: { cs: 'Lesní školka' }, place: 'Brno',
    year: 2026, use: 'education', type: 'P', L: 9, W: 3, count: 1, days: 1, cover: cover(503), photos: extra(499, 501, 505), demo: false,
    lead: { cs: 'Lesní školka v kontejneru Premium: teplé a suché zázemí.' },
    task: { cs: 'Školka potřebuje teplé a suché místo pro děti, které tráví většinu dne venku.' },
    solution: { cs: 'Kontejner Premium s velkými okny a dřevěným obkladem se dá usadit na zemní vruty, takže pozemek zůstane bez betonu.' },
    result: { cs: 'Zázemí lze později odstranit nebo přesunout, aniž by po něm na pozemku zůstala stavba.' },
  },
  {
    slug: 'sklad-chvojno', title: { cs: 'Sklad u dílny' }, place: 'Chvojno',
    year: 2024, use: 'storage', type: 'Y', L: 6, W: 3, count: 1, days: 1, cover: cover(490), photos: extra(488, 493, 486), demo: false,
    lead: { cs: 'Uzamykatelný sklad v kontejneru Ekonom vedle dílny.' },
    task: { cs: 'Dílna potřebuje suchý a uzamykatelný prostor na nářadí a materiál.' },
    solution: { cs: 'Kontejner Ekonom s dveřmi v čele, usazený na zhutněný štěrk nebo betonové patky.' },
    result: { cs: 'Sklad je hotový po dodání a usazení, bez zdění.' },
  },
  {
    slug: 'prodejna-mineralu', title: { cs: 'Prodejna minerálů a drahých kamenů' }, place: 'Praha',
    year: 2026, use: 'business', type: 'P', L: 6, W: 3, count: 1, days: 1, cover: cover(70), photos: extra(69, 110, 113), demo: false,
    lead: { cs: 'Butik s minerály a drahými kameny v kontejneru Premium.' },
    task: { cs: 'Prodejna s vitrínami potřebuje dost světla a výlohu, která zaujme z ulice.' },
    solution: { cs: 'Kontejner Premium s panoramatickým oknem v přední stěně a tmavým rámem.' },
    result: { cs: 'Tvar kontejneru zaujme už z ulice a uvnitř je místo na pult i vitríny.' },
  },
  {
    slug: 'patrove-zazemi-zelezarstvi', title: { cs: 'Patrové zázemí železářství' }, place: '',
    year: 2026, use: 'business', type: 'P', L: 6, W: 3, count: 1, days: 1, cover: cover(523), photos: extra(525, 524, 528), demo: false,
    lead: { cs: 'Dvoupodlažní zázemí pro firmu, postavené z kontejnerů Premium.' },
    task: { cs: 'Firma potřebuje více místa pro zaměstnance a provoz, ale na pozemku je málo prostoru.' },
    solution: { cs: 'Kontejnery Premium lze stohovat do dvou pater, takže stavba roste do výšky a nezabírá další plochu.' },
    result: { cs: 'Vzniklo patrové zázemí ze sériových modulů se sedlovou střechou, které působí jako běžná budova.' },
  },
];
