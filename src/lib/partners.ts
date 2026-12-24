// Affiliate links: live only when the partner is approved (data/partners.json). Pages call liveLink() and show a plain link when it is null.
import data from '../../data/partners.json';
import { site } from './site';
type Link = { partner: string; url: string };
const partners = data.partners as Record<string, { name: string; enabled: boolean }>;
const links = data.links as Record<string, Link>;
// German links need the imprint first: German law asks for a real name and address on a page that earns money.
const may = (id: string) => !id.startsWith('de-') || site.impressum !== null;
export const liveLinks = () => Object.entries(links).filter(([id, l]) => l.url && partners[l.partner]?.enabled && may(id));
export const liveLink = (id: string) => {
  const l = links[id];
  if (!l || !l.url || !partners[l.partner]?.enabled || !may(id)) return null;
  return { href: `/go/${id}/`, partner: partners[l.partner].name, url: l.url };
};
export const anyLive = (lang: 'en' | 'de' = 'en') => liveLinks().some(([id]) => id.startsWith('de-') === (lang === 'de'));
