/** Everything the friends may need to change lives here. */
export const SETTINGS = {
  company: 'PMP House',
  /** The site's address, used for canonical links, the sitemap and sharing previews. */
  siteUrl: 'https://pmphouse.cz',
  /** Main switch for search engines. true: the site is open to Google (sample pages stay hidden on their own). */
  indexable: true,
  /** The showroom address in parts, for Google (schema.org). */
  postal: { streetAddress: 'Roztoky 9', addressLocality: 'Povrly', postalCode: '403 32' },
  mail: 'info@pmp-house.cz',
  whatsapp: '420771112113',
  phone: '+420 771 112 113',
  address: 'Roztoky 9, 403 32 Povrly',
  /** a separate line for customers from Slovakia */
  phoneSk: '+421 951 754 286',
  ico: '05185530',
  dic: 'CZ05185530',
  /** Branches, shown in the contact section, on the map and to Google. x/y = place on the map of Czechia (cz-map.ts).
   *  street '' = the exact address is not public yet: the card asks to arrange a visit by phone. Card label: i18n ofK_<id>.
   *  google / firmy = the branch's profile on Google Maps and firmy.cz ('' = no profile yet, no button). */
  offices: [
    { id: 'usti', city: 'Ústí nad Labem', main: true, street: 'Roztoky 9', postal: '403 32', locality: 'Povrly', phone: '+420 777 600 199', hours: 'Po–Pá 7:30–16:00',
      google: 'https://g.page/r/CawoSdneDLlqECE', firmy: 'https://www.firmy.cz/detail/13420079', x: 308, y: 82 },
    { id: 'praha', city: 'Praha', main: false, street: 'Náchodská 116/208', postal: '193 00', locality: 'Praha 9 – Horní Počernice', phone: '+420 702 945 947',
      google: 'https://g.page/r/Cdhh3kgRcgdbECE', firmy: 'https://www.firmy.cz/detail/14112322', x: 375, y: 211 },
    { id: 'brno', city: 'Brno', main: false, street: 'Hodějice 397', postal: '684 01', locality: 'Hodějice', phone: '+420 734 677 848',
      google: 'https://maps.app.goo.gl/mhnTEz7M9jxyez2XA', firmy: 'https://www.firmy.cz/detail/13419644', x: 714, y: 434 },
  ],
  /** Opening hours, confirmed by the company. */
  hours: { cs: 'Po–Pá 8:00–16:00' },
  /** the same hours for the live "Otevřeno / Zavřeno" sign (days 1 = Monday … 7 = Sunday, Czech time, public holidays closed) */
  open: { days: [1, 2, 3, 4, 5], from: '8:00', to: '16:00', text: 'Po–Pá 8:00–16:00' },
  /** Profile links. An empty link shows a grey icon so the place is visible in the demo. */
  social: { facebook: 'https://www.facebook.com/pmphouse1', instagram: 'https://www.instagram.com/pmphouse/', tiktok: '', youtube: '' } as Record<string, string>,
  /** Access key from web3forms.com, tied to the e-mail that should receive enquiries.
   *  Empty: the enquiry is not e-mailed (in demo mode it is only stored in the demo CRM). */
  formKey: '',
  formEndpoint: 'https://api.web3forms.com/submit',
  /** Google tag. ads = Google Ads ID (AW-…), ga4 = Google Analytics ID (G-…), both from the company's Google account.
   *  Empty = no Google code on the site and no cookie banner. labels = conversion labels from Google Ads (the part after the "/"). */
  /** Sklik conversion id ("poptávka - PMP House"); 0 = no Seznam code */
  seznam: { conversion: 100121764 },
  google: { ads: 'AW-737729893', ga4: 'G-52KF00HCXN', labels: { lead: '33uECNaZh74dEOW6498C', chat: 'suojCNmZh74dEOW6498C', whatsapp: 'liaMCNyZh74dEOW6498C', phone: 'iY7XCN-Zh74dEOW6498C' } as Record<string, string> },
  /** Demo CRM: enquiries are stored only in this browser. Off: they go to the shared list on the server (/api/leads). */
  demoCrm: false,
};
