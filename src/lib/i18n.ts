// Two languages: English (the main site) and German (/de/). The German part has its own pages, it is not a translation of everything.
export type Lang = 'en' | 'de';
/** The language of a page by its address: everything under /de/ is German. */
export const langOf = (path: string): Lang => (path.startsWith('/de/') ? 'de' : 'en');
export const locale = { en: 'en-US', de: 'de-DE' } as const;
/** In the browser: the language of the page. */
export const pageLang = (): Lang => (document.documentElement.lang === 'de' ? 'de' : 'en');
/** A number with up to d decimals, or exactly d with fix. */
export const nf = (n: number, d = 0, lang: Lang = 'en', fix = false) => n.toLocaleString(locale[lang], { maximumFractionDigits: d, minimumFractionDigits: fix ? d : 0 });
/** Money: sign before the number in English, after it in German. */
export function money(n: number, cur: string, lang: Lang = 'en', d = 0) {
  const x = nf(n, d, lang, d > 0);
  if (lang === 'de') return `${x} ${cur}`;
  return /..$/u.test(cur) && /\p{L}\.?$/u.test(cur) ? `${cur} ${x}` : `${cur}${x}`; // $5, but CHF 5
}

/** Name of the small coin next to a number: 35 cents, 35 Ct. */
export const coinName = (small: string, lang: Lang = 'en') => (small === 'cent' ? (lang === 'de' ? 'Ct' : 'cents') : small);

/** Pages that exist in both languages with the same purpose: [English, German]. Used for the language switch and hreflang. */
export const twins: [string, string][] = [
  ['/', '/de/'],
  ['/tools/plug-in-solar/', '/de/rechner/ertrag/'],
  ['/tools/running-cost/', '/de/rechner/stromkosten/'],
  ['/tools/runtime/', '/de/rechner/laufzeit/'],
  ['/tools/', '/de/rechner/'],
  ['/sunroom/make-your-sun/', '/de/deine-sonne/'],
  ['/plug-in-solar/', '/de/balkonkraftwerk/'],
  ['/backup-power/', '/de/notstrom/'],
  ['/about/', '/de/ueber-uns/'],
  ['/how-we-calculate/', '/de/so-rechnen-wir/'],
  ['/disclosure/', '/de/werbung/'],
  ['/privacy/', '/de/datenschutz/'],
];
export const twinOf = (path: string, lang: Lang) => twins.find((t) => t[lang === 'en' ? 0 : 1] === path)?.[lang === 'en' ? 1 : 0] ?? null;
