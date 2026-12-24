// Affiliate links: live only when the partner is approved (data/partners.json). Pages call liveLink() and show a plain link when it is null.
import data from '../../data/partners.json';
import { site } from './site';
import type { Lang } from './i18n';
type Link = { partner: string; url: string };
const partners = data.partners as Record<string, { name: string; enabled: boolean }>;
const links = data.links as Record<string, Link>;
// German and Spanish links need the imprint first: both laws ask for a real name and address on a page that earns money.
const langOfLink = (id: string): Lang => (id.startsWith('de-') ? 'de' : id.startsWith('es-') ? 'es' : 'en');
const may = (id: string) => langOfLink(id) === 'en' || site.impressum !== null;
export const liveLinks = () => Object.entries(links).filter(([id, l]) => l.url && partners[l.partner]?.enabled && may(id));
export const liveLink = (id: string) => {
  const l = links[id];
  if (!l || !l.url || !partners[l.partner]?.enabled || !may(id)) return null;
  return { href: `/go/${id}/`, partner: partners[l.partner].name, url: l.url };
};
export const anyLive = (lang: Lang = 'en') => liveLinks().some(([id]) => langOfLink(id) === lang);
