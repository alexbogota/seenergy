import { existsSync, readFileSync } from 'node:fs';
import cities from '../../data/cities.json';
import prices from '../../data/prices.json';
export interface City { id: string; name: string; region: string; country: string; lat: number; lon: number }
export interface PV { upright: number; uprightMonths: number[]; tilted: number; tiltedMonths: number[]; db: string; years: string }
export const pv: Record<string, PV> = existsSync('data/pv.json') ? JSON.parse(readFileSync('data/pv.json', 'utf8')).cities : {};
export const allCities = cities.cities as City[];
export const pvCities = allCities.filter((c) => pv[c.id]);
export const label = (c: City) => (c.name === c.region ? c.name : `${c.name}, ${c.region}`);
export const price = (c: City): number | null => (c.country === 'US' ? (prices.states as Record<string, number>)[c.region] ?? prices.US : null);
export { prices };
