import { getCollection, type CollectionEntry } from 'astro:content';
import { sectionById, type Sky } from './site';

export type Entry = CollectionEntry<'pages'>;
export interface PageRef { id: string; href: string; name: string; line: string; section: string; order: number; listed: boolean; art?: string }

const ref = (e: Entry): PageRef => ({ id: e.id, href: `/${e.id}/`, name: e.data.short ?? e.data.title, line: e.data.line, section: e.id.split('/')[0], order: e.data.order, listed: e.data.listed, art: e.data.art });
let cache: PageRef[] | null = null;
export async function allRefs(): Promise<PageRef[]> {
  if (!cache || import.meta.env.DEV) cache = [...(await getCollection('pages')).map(ref), ...toolRefs].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  return cache;
}
export const pagesOf = async (section: string) => (await allRefs()).filter((p) => p.section === section && p.listed);
export async function refById(id: string): Promise<PageRef | null> {
  const r = (await allRefs()).find((p) => p.id === id);
  if (!r && process.env.DRAFT) return null; // while a batch of pages is being written
  if (!r) throw new Error(`No page with id "${id}"`);
  return r;
}
export const skyOf = (e: Entry): Sky => e.data.sky ?? sectionById(e.id.split('/')[0])?.sky ?? 'day';

// Pages that are programs, not articles: they live in src/pages and are listed here by hand.
const tool = (id: string, name: string, line: string, order: number, art?: string): PageRef => ({ id, href: `/${id}/`, name, line, section: id.split('/')[0], order, listed: true, art });
export const toolRefs: PageRef[] = [
  tool('tools/runtime', 'How long will it run?', 'Pick a battery, tick what you want to keep on, and watch the windows go dark.', 1, 'smallstation'),
  tool('tools/battery-size', 'What size battery do I need?', 'Start from the hours you want to cover and get the size to look for.', 2, 'station'),
  tool('tools/plug-in-solar', 'What would a panel earn in my city?', 'Pick a country and a city: output and savings for 348 cities, with the formula in the open.', 3, 'panel'),
  tool('tools/running-cost', 'What does it cost to run?', 'A device, the hours, your country or state: the cost of a month and a year.', 3.5, 'coin'),
  tool('tools/converter', 'The weird energy converter', 'Watt-hours into croissants, kettles, phone charges and chatbot questions.', 4, 'croissant'),
  tool('sunroom/make-your-sun', 'Make your sun', '348 cities in 88 countries, any year since 1984. Download the drawing as SVG or PNG, free.', 1),
  tool('sunroom/this-day', 'This day in sunlight', 'How sunny was this date in your city, every year since 1984?', 4),
];
