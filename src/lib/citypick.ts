// The country and city fields, in the browser. First the country, then the city: every tool that asks for a place uses this.
// The start comes from the time zone the device is set to. Nothing is sent or stored.
import { pageLang } from './i18n';
type Row = [id: string, name: string, country: string, region?: string];
const other: Record<string, string> = {
  tirane: 'tirana', 'costa-rica': 'san-jose-cr', nicosia: 'limassol', famagusta: 'limassol', jerusalem: 'tel-aviv', malta: 'valletta', panama: 'panama-city', 'puerto-rico': 'san-juan',
  'ho-chi-minh': 'ho-chi-minh-city', saigon: 'ho-chi-minh-city', kiev: 'kyiv', kolkata: 'delhi', calcutta: 'delhi', busingen: 'zurich', 'broken-hill': 'adelaide',
};
const main: Record<string, string> = { // zones without a city of ours: the main city of the country
  cordoba: 'buenos-aires', salta: 'buenos-aires', tucuman: 'buenos-aires', recife: 'sao-paulo', fortaleza: 'sao-paulo', bahia: 'sao-paulo', belem: 'sao-paulo', manaus: 'sao-paulo', cuiaba: 'sao-paulo', 'campo-grande': 'sao-paulo',
  tijuana: 'mexico-city', hermosillo: 'mexico-city', chihuahua: 'mexico-city', mazatlan: 'mexico-city', merida: 'mexico-city', regina: 'winnipeg', moncton: 'halifax', urumqi: 'beijing', chongqing: 'beijing', harbin: 'beijing',
  kaliningrad: 'moscow', samara: 'moscow', volgograd: 'moscow', saratov: 'moscow', omsk: 'novosibirsk', krasnoyarsk: 'novosibirsk', irkutsk: 'novosibirsk', tomsk: 'novosibirsk', makassar: 'jakarta', kuching: 'kuala-lumpur', samarkand: 'tashkent', juneau: 'anchorage',
};
function here(rows: Row[]): Row | undefined {
  try {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()!.toLowerCase().replace(/_/g, '-');
    return rows.find((r) => r[0] === (other[z] ?? z)) ?? rows.find((r) => r[0] === main[z]);
  } catch { return undefined; }
}
/** Wires the two fields up. only: guess the start city only within these countries. */
export function cityPick(id: string, only?: string[]) {
  const city = document.getElementById(id) as HTMLSelectElement, land = document.getElementById(`${id}-land`) as HTMLSelectElement;
  const rows: Row[] = JSON.parse(document.getElementById('places')!.textContent!);
  const l = pageLang();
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
