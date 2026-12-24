import { existsSync, readFileSync } from 'node:fs';
import cities from '../../data/cities.json';
import countries from '../../data/countries.json';
import prices from '../../data/prices.json';
import europe from '../../data/prices-europe.json';
import extra from '../../data/prices-extra.json';
import clip from '../../data/clip.json';
import type { Lang } from './i18n';

export interface City { id: string; name: string; de?: string; es?: string; region?: string; country: string; lat: number; lon: number; core?: boolean }
export interface Country { id: string; en: string; de: string; es: string; cur: string; small: string }
export interface PV { upright: number; uprightEast: number; uprightWest: number; uprightMonths: number[]; tilted: number; tiltedEast: number; tiltedWest: number; tiltedMonths: number[]; years: string; clipUpright?: number[]; clipTilted?: number[] }
export const pv: Record<string, PV> = existsSync('data/pv.json') ? JSON.parse(readFileSync('data/pv.json', 'utf8')).cities : {};
export const allCities = cities.cities as City[];
export const allCountries = countries.countries as Country[];
export const country = (id: string) => allCountries.find((c) => c.id === id)!;
export const pvCities = allCities.filter((c) => pv[c.id]);
/** The first 56 cities: enough for the tables in articles. */
export const coreCities = allCities.filter((c) => c.core);
export const cityById = (id: string) => allCities.find((c) => c.id === id)!;
export const cityName = (c: City, lang: Lang = 'en') => (lang !== 'en' && c[lang]) || c.name;
export const label = (c: City, lang: Lang = 'en') => `${cityName(c, lang)}, ${c.country === 'US' ? c.region : c.country === 'GB' && lang === 'en' ? 'UK' : country(c.country)[lang]}`;
/** American state average in cents, for the tables. */
export const price = (c: City): number | null => (c.country === 'US' ? (prices.states as Record<string, number>)[c.region!] ?? prices.US : null);

export interface Tariff { v: number; en: string; de: string; es: string } // v: price of one kWh in the main unit
/** Official household price of a country, if there is one. American states are separate: see price(). */
export function tariff(id: string): Tariff | null {
  if (id === 'US') return { v: prices.US / 100, en: `U.S. average, ${prices.month} (EIA)`, de: 'Durchschnitt der USA, Oktober 2026 (EIA)', es: 'media de Estados Unidos, octubre de 2026 (EIA)' };
  const x = (extra as any)[id];
  if (x) return { v: x.v, en: x.en, de: x.de, es: x.es };
  const e = (europe.prices as Record<string, { v: number; t: string }>)[id];
  if (!e) return null;
  const [y, h] = e.t.split('-S');
  return { v: e.v, en: `average for homes, ${h === '1' ? 'first' : 'second'} half of ${y} (Eurostat)`, de: `Durchschnitt für Haushalte, ${h}. Halbjahr ${y} (Eurostat)`, es: `media de los hogares, ${h === '1' ? 'primer' : 'segundo'} semestre de ${y} (Eurostat)` };
}
/** Share of the output that passes the inverter limit of the country, for bigger sets of panels. */
export const clips = clip as unknown as { limits: Record<string, number>; sizes: number[]; cities: Record<string, Record<'upright' | 'uprightEast' | 'tilted' | 'tiltedEast', number[]>> };
export function through(id: string, plane: 'upright' | 'uprightEast' | 'tilted' | 'tiltedEast', watts: number): number {
  const c = clips.cities[id]?.[plane], s = clips.sizes;
  if (!c || watts <= s[0]) return 1;
  const i = Math.min(s.length - 2, Math.max(0, s.findIndex((x) => x >= watts) - 1));
  return c[i] + ((c[i + 1] - c[i]) * (Math.min(watts, s[s.length - 1]) - s[i])) / (s[i + 1] - s[i]);
}
export { prices };
