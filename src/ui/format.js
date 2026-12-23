/** Mise en forme des nombres en français. */
const nf = (n) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: n, maximumFractionDigits: n });
const cache = {};
export function nombre(x, decimales = 1) {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  cache[decimales] ??= nf(decimales);
  const s = cache[decimales].format(x);
  // Vrai signe moins (« −0,2 »), et jamais de « −0,0 »
  return s[0] === '-' ? `${/[1-9]/.test(s) ? '−' : ''}${s.slice(1)}` : s;
}
export const pct = (x, d = 1) => `${nombre(x, d)} %`;

/** Monnaie de la partie en cours (€ ou $), fixée au chargement d'une partie. */
let deviseCourante = '€';
export function definirDevise(d) { deviseCourante = d ?? '€'; }
export const devise = () => deviseCourante;
export const md = (x, d = 1) => `${nombre(x, d)} Md${deviseCourante}`;
export const euros = (x) => `${nombre(x, 0)} ${deviseCourante}`;
/** Variation signée (+1,2 / −0,4). */
export function signe(x, d = 1, suffixe = '') {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  const s = nombre(Math.abs(x), d);
  const zero = Number(s.replace(',', '.').replace(/\s/g, '')) === 0;
  return `${zero ? '' : x > 0 ? '+' : '−'}${s}${suffixe}`;
}
/** Classe CSS selon qu'une variation est favorable ou non ; `d` : décimales affichées (une variation qui s'affiche « 0,0 » reste neutre). */
export function classeVariation(x, favorableSiPositif = true, d = null) {
  if (!x || Math.abs(x) < (d === null ? 1e-9 : 0.5 * 10 ** -d)) return '';
  return (x > 0) === favorableSiPositif ? 'positif' : 'negatif';
}
/** Date et heure lisibles : « 19 décembre 2026 à 14:05 » (null si la date est inconnue). */
export function dateHeure(iso) {
  const t = typeof iso === 'string' ? Date.parse(iso) : Number.NaN;
  if (Number.isNaN(t)) return null;
  try { return new Date(t).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }); } catch { return new Date(t).toLocaleDateString('fr-FR'); }
}
/** Taille d'un enregistrement : « 312 Ko », « 1,2 Mo ». */
export const taille = (caracteres) => (caracteres >= 1e6 ? `${nombre(caracteres / 1e6, 1)} Mo` : `${nombre(Math.max(1, caracteres / 1e3), 0)} Ko`);
