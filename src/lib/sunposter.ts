import { raysPath, linesPath } from './sun';
export type Style = 'gold' | 'night' | 'sky' | 'line' | 'print';
export const styles: Record<Style, { bg: string; ray: string; first: string; text: string; name: string; de: string }> = {
  night: { bg: '#0f2a33', ray: '#f6b73c', first: '#ffffff', text: '#ecf4f5', name: 'Poster, night', de: 'Poster, Nacht' },
  gold: { bg: '#ffc940', ray: '#0f2a33', first: '#b4390b', text: '#0f2a33', name: 'Poster, gold', de: 'Poster, Gold' },
  sky: { bg: '#dceff6', ray: '#e07b12', first: '#0f2a33', text: '#0f2a33', name: 'Poster, sky', de: 'Poster, Himmel' },
  line: { bg: '#ffffff', ray: '#000000', first: '#000000', text: '#000000', name: 'Line, for stitching, glass and engraving', de: 'Linie, zum Sticken, für Glas und Gravur' },
  print: { bg: '#ffffff', ray: '#000000', first: '#000000', text: '#000000', name: 'Sun print, black for clear film', de: 'Sonnendruck, schwarz für klare Folie' },
};
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** An 8 by 10 sun. All suns use the same scale: 28 units for 1 kWh/m2, so two of them can be compared. */
export function poster(values: (number | null)[], style: Style, title: string, sub: string, withText = true) {
  const s = styles[style];
  const o = { cx: 400, cy: 420, r0: 112, k: 28, fill: values.length > 100 ? 0.97 : 0.8, tip: values.length > 100 ? 1 : 0.8 };
  const body = style === 'line'
    ? `<path d="${linesPath(values, o)}" fill="none" stroke="${s.ray}" stroke-width="${values.length > 100 ? 0.8 : 2}" stroke-linecap="round"/>`
    : `<path d="${raysPath(values, o)}" fill="${s.ray}"/>${s.first !== s.ray && values[0] !== null ? `<path d="${raysPath(values.map((v, i) => (i === 0 ? v : null)), { ...o, fill: Math.max(o.fill, values.length > 100 ? 2.4 : 0.8) })}" fill="${s.first}"/>` : ''}`;
  const font = `font-family="'Archivo Variable', Archivo, 'Helvetica Neue', Helvetica, Arial, sans-serif"`;
  const size = title.length > 24 ? 36 : title.length > 16 ? 44 : 54;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000"><rect width="800" height="1000" fill="${s.bg}"/>${body}${withText ? `<text x="60" y="888" ${font} font-size="${size}" font-weight="750" style="font-stretch:120%" fill="${s.text}">${esc(title)}</text><text x="60" y="928" ${font} font-size="22" fill="${s.text}">${esc(sub)}</text>` : ''}</svg>`;
}
