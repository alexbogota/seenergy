import { getCollection, type CollectionEntry } from 'astro:content';
import { sectionById, type Sky } from './site';
import { baseOf, type Lang } from './i18n';

export type Entry = CollectionEntry<'pages'> | CollectionEntry<'de'> | CollectionEntry<'es'>;
export interface PageRef { id: string; href: string; name: string; line: string; section: string; order: number; listed: boolean; art?: string }

const ref = (e: Entry, lang: Lang): PageRef => ({ id: e.id, href: `${baseOf(lang)}/${e.id}/`, name: e.data.short ?? e.data.title, line: e.data.line, section: e.id.split('/')[0], order: e.data.order, listed: e.data.listed, art: e.data.art });
const cache: Partial<Record<Lang, PageRef[]>> = {};
export async function allRefs(lang: Lang = 'en'): Promise<PageRef[]> {
  if (!cache[lang] || import.meta.env.DEV) {
    const entries: Entry[] = await getCollection(({ en: 'pages', de: 'de', es: 'es' } as const)[lang]);
    cache[lang] = [...entries.map((e) => ref(e, lang)), ...{ en: toolRefs, de: toolRefsDe, es: toolRefsEs }[lang]].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  }
  return cache[lang]!;
}
export const pagesOf = async (section: string, lang: Lang = 'en') => (await allRefs(lang)).filter((p) => p.section === section && p.listed);
export async function refById(id: string, lang: Lang = 'en'): Promise<PageRef | null> {
  const r = (await allRefs(lang)).find((p) => p.id === id);
  if (!r && process.env.DRAFT) return null; // while a batch of pages is being written
  if (!r) throw new Error(`No page with id "${id}" (${lang})`);
  return r;
}
export const skyOf = (e: Entry, lang: Lang = 'en'): Sky => e.data.sky ?? sectionById(e.id.split('/')[0], lang)?.sky ?? 'day';

// Pages that are programs, not articles: they live in src/pages and are listed here by hand.
const tool = (id: string, name: string, line: string, order: number, art?: string): PageRef => ({ id, href: `/${id}/`, name, line, section: id.split('/')[0], order, listed: true, art });
export const toolRefs: PageRef[] = [
  tool('tools/runtime', 'How long will it run?', 'Pick a battery, tick what you want to keep on, and watch the windows go dark.', 1, 'smallstation'),
  tool('tools/battery-size', 'What size battery do I need?', 'Start from the hours you want to cover and get the size to look for.', 2, 'station'),
  tool('tools/plug-in-solar', 'What would a panel earn in my city?', 'Pick a country and a city: output and savings for 406 cities, with the formula in the open.', 3, 'panel'),
  tool('tools/running-cost', 'What does it cost to run?', 'A device, the hours, your country or state: the cost of a month and a year.', 3.5, 'coin'),
  tool('tools/converter', 'The weird energy converter', 'Watt-hours into croissants, kettles, phone charges and chatbot questions.', 4, 'croissant'),
  tool('sunroom/make-your-sun', 'Make your sun', '406 cities in 95 countries, any year since 1984. Download the drawing as SVG or PNG, free.', 1),
  tool('sunroom/this-day', 'This day in sunlight', 'How sunny was this date in your city, every year since 1984?', 4),
];
const toolDe = (id: string, name: string, line: string, order: number, art?: string): PageRef => ({ id, href: `/de/${id}/`, name, line, section: 'rechner', order, listed: true, art });
export const toolRefsDe: PageRef[] = [
  toolDe('rechner/ertrag', 'Was bringt ein Balkonkraftwerk in meiner Stadt?', 'Land, Stadt, Module, Richtung: Ertrag und Ersparnis mit offener Formel.', 1, 'panel'),
  toolDe('rechner/stromkosten', 'Was kostet das im Betrieb?', 'Ein Gerät, die Stunden, dein Strompreis: Kosten im Monat und im Jahr.', 2, 'coin'),
  toolDe('rechner/laufzeit', 'Wie lange hält die Powerstation?', 'Akku wählen, Geräte ankreuzen und zusehen, wie die Fenster dunkel werden.', 3, 'smallstation'),
  toolDe('deine-sonne', 'Zeichne deine Sonne', 'Ein Strahl für jeden Tag, für jede Stadt und jedes Jahr seit 1984. Kostenlos als SVG oder PNG.', 4, 'sun'),
];
const toolEs = (id: string, name: string, line: string, order: number, art?: string): PageRef => ({ id, href: `/es/${id}/`, name, line, section: 'calculadoras', order, listed: true, art });
export const toolRefsEs: PageRef[] = [
  toolEs('calculadoras/ahorro', '¿Cuánto ahorra un panel en mi ciudad?', 'País, ciudad, paneles y orientación: la energía y el ahorro, con la fórmula a la vista.', 1, 'panel'),
  toolEs('calculadoras/gasto', '¿Cuánto gasta este aparato?', 'Un aparato, las horas y tu precio: lo que cuesta al mes y al año.', 2, 'coin'),
  toolEs('calculadoras/autonomia', '¿Cuántas horas aguanta la batería?', 'Elige una batería, marca lo que se queda encendido y mira cómo se apagan las ventanas.', 3, 'smallstation'),
  toolEs('tu-sol', 'Dibuja tu sol', 'Un rayo por cada día, para cualquier ciudad y año desde 1984. Gratis en SVG o PNG.', 4, 'sun'),
];
