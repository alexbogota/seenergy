import type { Lang } from './i18n';
export const site = {
  name: 'See Energy',
  url: 'https://seenergy.com',
  email: 'contact@seenergy.com',
  // The one switch for search engines. false: every page carries "noindex". Opened on December 24, 2026, when the owner said so.
  open: true,
  // Who runs the site, for the German imprint (/de/impressum/) and the Spanish one (/es/aviso-legal/). Both laws ask for a real name and address on a commercial site.
  // As long as this is null, the German and the Spanish pages are a preview: search engines are kept out even if "open" is true.
  impressum: null as null | { name: string; street: string; city: string; country: string },
  legalUpdated: 'December 24, 2026',
  legalUpdatedDe: '24. Dezember 2026',
  legalUpdatedEs: '24 de diciembre de 2026',
  checked: '2026-12-24',
};

export type Sky = 'day' | 'golden' | 'night';
export interface Section { id: string; name: string; sky: Sky; title: string; seo: string; description: string; intro: string; menu?: boolean }

// The sections of the site. "sky" is the colour theme: panels work the day shift, batteries work the night shift.
export const sections: Section[] = [
  {
    id: 'plug-in-solar', name: 'Plug-in solar', sky: 'day', menu: true,
    title: 'Plug-in solar for people who rent',
    seo: 'Plug-in solar for renters: laws, savings and safety',
    description: 'Plug-in solar in plain words: where it is legal, what the safety label means, what a kit earns in your city, and how to ask your landlord.',
    intro: 'A panel, a small inverter and a cord that goes into a wall outlet. No roof, no crew. The rules changed quickly in 2025 and 2026, so every page here says what the law text says, what we could not check, and when we looked.',
  },
  {
    id: 'backup-power', name: 'Backup power', sky: 'night', menu: true,
    title: 'Backup power for apartments and small homes',
    seo: 'Backup power for apartments and small homes',
    description: 'What size battery you need for an outage, how long it lasts, and what it can never run. Every number drawn to the same scale.',
    intro: 'A battery in a box will not replace the grid. It can keep a fridge cold, a router online and a lamp lit until the grid comes back. These pages work out how long, with the arithmetic showing.',
  },
  {
    id: 'lights-out', name: 'Lights out', sky: 'night',
    title: 'The power is out. Now what about…',
    seo: 'Power outage plans for fish tanks, incubators, 3D prints and more',
    description: 'What to do in a power outage when you keep fish, hatch eggs, run a server, print in 3D or sleep with a CPAP: the first hour, then the numbers.',
    intro: 'Most outage advice is about flashlights and canned food. This section is for the other things people keep alive with electricity. Each page starts with what to do first, which often costs nothing, and only then gets to batteries.',
  },
  {
    id: 'no-outlet', name: 'No outlet', sky: 'day',
    title: 'Power where there is no outlet',
    seo: 'Off-grid power for sheds, coops, booths and campsites',
    description: 'How to light a shed, a chicken coop, a craft booth or a backyard cinema with a battery and a panel, sized with real numbers.',
    intro: 'The shed at the end of the yard, a craft fair booth, a campsite. An extension cord is not always possible. These pages size the small battery and panel that would do the job, and say when a simpler thing works better.',
  },
  {
    id: 'small-solar', name: 'Small solar', sky: 'day',
    title: 'Small solar things, honestly',
    seo: 'Small solar gadgets: fountains, garden lights, chargers',
    description: 'Solar fountains, garden lights and phone chargers: why they stop working, how to fix them, and which promises the sun cannot keep.',
    intro: 'A palm-sized panel makes a palm-sized amount of energy. Once you know how much, you can tell which gadgets will make you happy and which will sit in a drawer.',
  },
  {
    id: 'sunroom', name: 'Sunroom', sky: 'golden',
    title: 'The sunroom',
    seo: 'Sun patterns, sun crafts and sun stories made from real data',
    description: 'Draw the sun of your own city and year from satellite records, then stitch it, print it, crochet it or frame it. Free patterns and stories.',
    intro: 'Everything here starts with the same thing the panels use: how much sunlight reached the ground, day by day. Turn it into a pattern, a gift or a year-long project.',
  },
  {
    id: 'tools', name: 'Tools', sky: 'day', menu: true,
    title: 'Tools that show their working',
    seo: 'Free solar and battery calculators that show their working',
    description: 'Free calculators for battery runtime, battery size, running cost and plug-in solar earnings, plus a converter from watt-hours to croissants.',
    intro: 'No sign-up and no email box. Each tool prints the formula it used, so you can check it or argue with it.',
  },
];
// The German part under /de/. Its pages are written for Germany, Austria and Switzerland, they are not translations.
export const sectionsDe: Section[] = [
  {
    id: 'balkonkraftwerk', name: 'Balkonkraftwerk', sky: 'day', menu: true,
    title: 'Balkonkraftwerk für Mieter und kleine Häuser',
    seo: 'Balkonkraftwerk: Regeln, Ertrag, Speicher und Vermieter',
    description: 'Balkonkraftwerk in klaren Worten: was seit 2024 gilt, was ein Set in deiner Stadt bringt, wann sich ein Speicher rechnet und wie du den Vermieter fragst.',
    intro: 'Ein bis vier Module, ein kleiner Wechselrichter, ein Stecker. Die Regeln haben sich seit 2024 mehrmals geändert. Deshalb steht auf jeder Seite, was wir an der Quelle gelesen haben, was wir nicht prüfen konnten und wann wir nachgesehen haben.',
  },
  {
    id: 'notstrom', name: 'Notstrom', sky: 'night', menu: true,
    title: 'Notstrom für Wohnung und kleines Haus',
    seo: 'Notstrom für die Wohnung: Powerstation, Laufzeit, Vorsorge',
    description: 'Welche Powerstation bei Stromausfall reicht, wie lange Kühlschrank und WLAN laufen und was ein Akku nie schafft. Jede Zahl im selben Maßstab gezeichnet.',
    intro: 'Ein Akku in der Kiste ersetzt das Stromnetz nicht. Er hält den Kühlschrank kalt, das WLAN wach und eine Lampe an, bis der Strom zurück ist. Hier steht, wie lange, mit offenem Rechenweg.',
  },
  {
    id: 'rechner', name: 'Rechner', sky: 'day', menu: true,
    title: 'Rechner, die ihren Rechenweg zeigen',
    seo: 'Rechner für Balkonkraftwerk, Stromkosten und Powerstation',
    description: 'Kostenlose Rechner: Ertrag eines Balkonkraftwerks in 406 Städten, Stromkosten jedes Geräts und Laufzeit einer Powerstation. Mit offener Formel.',
    intro: 'Ohne Anmeldung und ohne E-Mail-Feld. Jeder Rechner zeigt die Formel, mit der er gerechnet hat. Du kannst sie prüfen oder ihr widersprechen.',
  },
];
// The Spanish part under /es/. The solar pages are written for Spain, the outage pages for Spain and Latin America. Not translations either.
export const sectionsEs: Section[] = [
  {
    id: 'solar-de-balcon', name: 'Solar de balcón', sky: 'day', menu: true,
    title: 'Solar de balcón para quien no tiene tejado',
    seo: 'Kit solar de balcón: normas, ahorro, batería y comunidad',
    description: 'Kit solar de balcón sin letra pequeña: qué dice la norma en España, cuánto ahorra en tu ciudad, cuándo compensa una batería y cómo pedir permiso.',
    intro: 'Uno o dos paneles, un microinversor y un enchufe. La norma española lo permite desde 2019, con condiciones que casi nadie lee enteras. En cada página decimos qué hemos leído en la fuente, qué no hemos podido comprobar y cuándo lo miramos.',
  },
  {
    id: 'apagones', name: 'Apagones', sky: 'night', menu: true,
    title: 'Cuando se va la luz',
    seo: 'Apagones: qué hacer, qué batería y cuántas horas aguanta',
    description: 'Qué hacer cuando se va la luz, qué batería mantiene la nevera y el wifi, cuántas horas, y qué no moverá nunca. Todo dibujado a la misma escala.',
    intro: 'Una batería en una caja no sustituye a la red. Mantiene fría la nevera, despierto el router y encendida una lámpara hasta que vuelve la luz. Aquí está la cuenta de cuántas horas, para España y para América Latina.',
  },
  {
    id: 'calculadoras', name: 'Calculadoras', sky: 'day', menu: true,
    title: 'Calculadoras que enseñan la cuenta',
    seo: 'Calculadoras de ahorro solar, gasto de luz y batería',
    description: 'Calculadoras gratis: cuánto ahorra un panel en 406 ciudades, cuánto gasta cada aparato y cuántas horas aguanta una batería. Con la fórmula a la vista.',
    intro: 'Sin registro y sin pedirte el correo. Cada calculadora escribe la fórmula que ha usado, con tus números. Puedes comprobarla o discutirla.',
  },
];
export const sectionsOf = (lang: Lang) => ({ en: sections, de: sectionsDe, es: sectionsEs })[lang];
export const sectionById = (id: string, lang: Lang = 'en') => sectionsOf(lang).find((s) => s.id === id);

export const niceDate = (iso: string, lang: Lang = 'en') =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString({ en: 'en-US', de: 'de-DE', es: 'es-ES' }[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
