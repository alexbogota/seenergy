// Three languages: English (the main site), German (/de/) and Spanish (/es/). The German and the Spanish part have their own pages, they are not translations of everything.
export type Lang = 'en' | 'de' | 'es';
/** The language of a page by its address. */
export const langOf = (path: string): Lang => (path.startsWith('/de/') ? 'de' : path.startsWith('/es/') ? 'es' : 'en');
/** What the addresses of a language start with: '', '/de' or '/es'. */
export const baseOf = (lang: Lang) => (lang === 'en' ? '' : `/${lang}`);
export const locale = { en: 'en-US', de: 'de-DE', es: 'es-ES' } as const;
/** Texts of a component: const t = tr(lang); t('Day', 'Tag', 'Día'). All three have to be there. */
export const tr = (lang: Lang) => <T>(en: T, de: T, es: T): T => (lang === 'de' ? de : lang === 'es' ? es : en);
/** In the browser: the language of the page. */
export const pageLang = (): Lang => { const l = document.documentElement.lang; return l === 'de' || l === 'es' ? l : 'en'; };
/** A number with up to d decimals, or exactly d with fix. In Spanish a space parts the thousands: a dot means something else in half of the countries. */
export function nf(n: number, d = 0, lang: Lang = 'en', fix = false) {
  const x = n.toLocaleString(locale[lang], { maximumFractionDigits: d, minimumFractionDigits: fix ? d : 0 });
  return lang === 'es' ? x.replaceAll('.', '\u00a0') : x;
}
/** Money: sign before the number in English, after it in German. In Spanish $, S/ and the like stand before it, € and codes after it. */
export function money(n: number, cur: string, lang: Lang = 'en', d = 0) {
  const x = nf(n, d, lang, d > 0);
  if (lang === 'de') return `${x} ${cur}`;
  if (lang === 'es') return /[$£₡₲]/.test(cur) || cur === 'Q' ? `${cur}${x}` : ['S/', 'Bs', 'L'].includes(cur) ? `${cur}\u00a0${x}` : `${x}\u00a0${cur}`;
  return /..$/u.test(cur) && /\p{L}\.?$/u.test(cur) ? `${cur} ${x}` : `${cur}${x}`; // $5, but CHF 5
}

/** Name of the small coin next to a number: 35 cents, 35 Ct. */
export const coinName = (small: string, lang: Lang = 'en') => (small === 'cent' ? tr(lang)('cents', 'Ct', 'céntimos') : small);
/** The coin in which a price per kWh is typed in. Spanish bills show euros, not céntimos. */
export const smallOf = (small: string, lang: Lang) => (lang === 'es' && small === 'cent' ? '' : small);

/** Pages that exist in several languages with the same purpose. Used for the language switch and hreflang. */
export const twins: Record<Lang, string>[] = [
  ['/', '/de/', '/es/'],
  ['/tools/plug-in-solar/', '/de/rechner/ertrag/', '/es/calculadoras/ahorro/'],
  ['/tools/running-cost/', '/de/rechner/stromkosten/', '/es/calculadoras/gasto/'],
  ['/tools/runtime/', '/de/rechner/laufzeit/', '/es/calculadoras/autonomia/'],
  ['/tools/', '/de/rechner/', '/es/calculadoras/'],
  ['/sunroom/make-your-sun/', '/de/deine-sonne/', '/es/tu-sol/'],
  ['/plug-in-solar/', '/de/balkonkraftwerk/', '/es/solar-de-balcon/'],
  ['/backup-power/', '/de/notstrom/', '/es/apagones/'],
  ['/about/', '/de/ueber-uns/', '/es/quienes-somos/'],
  ['/how-we-calculate/', '/de/so-rechnen-wir/', '/es/como-calculamos/'],
  ['/disclosure/', '/de/werbung/', '/es/publicidad/'],
  ['/privacy/', '/de/datenschutz/', '/es/privacidad/'],
].map(([en, de, es]) => ({ en, de, es }));
export const twinsOf = (path: string) => twins.find((t) => Object.values(t).includes(path)) ?? null;
/** The languages of the switch: the same page if there is one, otherwise the front page of the language. */
export const languages: { id: Lang; name: string }[] = [{ id: 'en', name: 'English' }, { id: 'de', name: 'Deutsch' }, { id: 'es', name: 'Español' }];
export const switchOf = (path: string) => languages.filter((l) => l.id !== langOf(path)).map((l) => ({ ...l, href: twinsOf(path)?.[l.id] ?? `${baseOf(l.id)}/` }));
