// The country and city fields, in the browser. First the country, then the city: every tool that asks for a place uses this.
// The start comes from the time zone the device is set to. Nothing is sent or stored.
import { pageLang } from './i18n';
/** The countries in which a German or a Spanish page may start, if the time zone points there. */
export const starts = { en: undefined, de: ['DE', 'AT', 'CH'], es: ['ES', 'MX', 'GT', 'SV', 'HN', 'NI', 'CR', 'PA', 'CU', 'DO', 'PR', 'CO', 'VE', 'EC', 'PE', 'BO', 'PY', 'UY', 'AR', 'CL', 'US'] };
type Row = [id: string, name: string, country: string, region?: string];
const other: Record<string, string> = {
  tirane: 'tirana', guatemala: 'guatemala-city', 'el-salvador': 'san-salvador', canary: 'las-palmas', ceuta: 'malaga', 'costa-rica': 'san-jose-cr', nicosia: 'limassol', famagusta: 'limassol', jerusalem: 'tel-aviv', malta: 'valletta', panama: 'panama-city', 'puerto-rico': 'san-juan',
  'ho-chi-minh': 'ho-chi-minh-city', saigon: 'ho-chi-minh-city', kiev: 'kyiv', kolkata: 'delhi', calcutta: 'delhi', busingen: 'zurich', 'broken-hill': 'adelaide',
};
const main: Record<string, string> = { // zones without a city of ours: the main city of the country
  cordoba: 'cordoba-ar', jujuy: 'salta', catamarca: 'tucuman', 'la-rioja': 'cordoba-ar', 'san-luis': 'mendoza', 'rio-gallegos': 'neuquen', ushuaia: 'neuquen', coyhaique: 'puerto-montt', easter: 'santiago', galapagos: 'guayaquil', recife: 'sao-paulo', fortaleza: 'sao-paulo', bahia: 'sao-paulo', belem: 'sao-paulo', manaus: 'sao-paulo', cuiaba: 'sao-paulo', 'campo-grande': 'sao-paulo',
  mazatlan: 'guadalajara', 'bahia-banderas': 'guadalajara', 'ciudad-juarez': 'chihuahua', ojinaga: 'chihuahua', matamoros: 'monterrey', regina: 'winnipeg', moncton: 'halifax', urumqi: 'beijing', chongqing: 'beijing', harbin: 'beijing',
  kaliningrad: 'moscow', samara: 'moscow', volgograd: 'moscow', saratov: 'moscow', omsk: 'novosibirsk', krasnoyarsk: 'novosibirsk', irkutsk: 'novosibirsk', tomsk: 'novosibirsk', makassar: 'jakarta', kuching: 'kuala-lumpur', samarkand: 'tashkent', juneau: 'anchorage',
};
function here(rows: Row[]): Row | undefined {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === 'America/Argentina/San_Juan') return rows.find((r) => r[0] === 'mendoza'); // not the San Juan of Puerto Rico
    const z = zone.split('/').pop()!.toLowerCase().replace(/_/g, '-');
    return rows.find((r) => r[0] === (other[z] ?? z)) ?? rows.find((r) => r[0] === main[z]);
  } catch { return undefined; }
}
/** Wires the two fields up. The start city is guessed only within the countries the language is written for. */
export function cityPick(id: string) {
  const city = document.getElementById(id) as HTMLSelectElement, land = document.getElementById(`${id}-land`) as HTMLSelectElement;
  const rows: Row[] = JSON.parse(document.getElementById('places')!.textContent!);
  const l = pageLang(), only = starts[l];
  const fill = (cc: string, pick: string) => {
    const list = rows.filter((r) => r[2] === cc).sort((a, b) => a[1].localeCompare(b[1], l));
    city.replaceChildren(...list.map((r) => { const o = new Option(r[3] ? `${r[1]}, ${r[3]}` : r[1], r[0], r[0] === pick, r[0] === pick); o.dataset.name = r[1]; return o; }));
  };
  // "input" comes before "change" and before the tool around the fields hears of it, so the tool never sees a city of the old country.
  const sync = () => {
    if (rows.find((r) => r[0] === city.value)?.[2] === land.value) return;
    fill(land.value, rows.find((r) => r[2] === land.value)![0]); city.dispatchEvent(new Event('change', { bubbles: true }));
  };
  land.addEventListener('input', sync); land.addEventListener('change', sync);
  const h = here(rows);
  if (h && h[0] !== city.value && (!only || only.includes(h[2]))) { land.value = h[2]; fill(h[2], h[0]); }
}
/** Name and country of the chosen city. */
export function chosen(id: string) {
  const o = (document.getElementById(id) as HTMLSelectElement).selectedOptions[0];
  return { id: o.value, name: o.dataset.name!, land: (document.getElementById(`${id}-land`) as HTMLSelectElement).value };
}
