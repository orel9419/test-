/** Petits outils communs du serveur. */

export class ErreurHTTP extends Error {
  constructor(statut, message, plus = {}) { super(message); this.name = 'ErreurHTTP'; this.statut = statut; this.plus = plus; }
}

/** Réponse JSON : jamais mise en cache, jamais interprétée comme autre chose. */
export function json(corps, statut = 200, enTetes = {}) {
  return new Response(JSON.stringify(corps), { status: statut, headers: { 'Content-Type': 'application/json; charset=utf-8', ...EN_TETES_API, ...enTetes } });
}
export const EN_TETES_API = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex',
};

/** Lit un corps de requête en s'arrêtant dès qu'il dépasse `max` octets, quoi que dise l'en-tête Content-Length. */
export async function lireTexte(requete, max) {
  if (Number(requete.headers.get('Content-Length') ?? 0) > max) throw new ErreurHTTP(413, 'Contenu trop volumineux.');
  if (!requete.body) return '';
  const lecteur = requete.body.getReader();
  const decodeur = new TextDecoder();
  let texte = '';
  let total = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) return texte + decodeur.decode();
    total += value.byteLength;
    if (total > max) { await lecteur.cancel().catch(() => {}); throw new ErreurHTTP(413, 'Contenu trop volumineux.'); }
    texte += decodeur.decode(value, { stream: true });
  }
}
export async function lireJSON(requete, max) {
  const texte = await lireTexte(requete, max);
  try { return JSON.parse(texte); } catch { throw new ErreurHTTP(400, 'Contenu illisible.'); }
}

const encodeur = new TextEncoder();
export const enHexa = (octets) => [...new Uint8Array(octets)].map((o) => o.toString(16).padStart(2, '0')).join('');
export const sha256 = async (texte) => enHexa(await crypto.subtle.digest('SHA-256', encodeur.encode(texte)));

export async function hmac(cle, texte) {
  const k = await crypto.subtle.importKey('raw', encodeur.encode(cle), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, encodeur.encode(texte)));
}

/** Comparaison en temps constant : la durée ne dit pas à un attaquant combien de caractères sont justes. */
export function memeTexte(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let ecart = 0;
  for (let i = 0; i < a.length; i++) ecart |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return ecart === 0;
}

const FORMAT_JOUR = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Jour civil à Paris, « AAAA-MM-JJ » : un joueur de minuit une est compté le bon jour. */
export const jourParis = (instant = Date.now()) => FORMAT_JOUR.format(instant);
export const JOUR = 86_400_000;
/** Décale un jour « AAAA-MM-JJ » (calcul à midi, insensible au changement d'heure). */
export const decalerJour = (jour, n) => new Date(Date.parse(`${jour}T12:00:00Z`) + n * JOUR).toISOString().slice(0, 10);

/** Famille de navigateur : assez pour savoir quoi tester, trop peu pour reconnaître quelqu'un. */
export function familleNavigateur(ua = '') {
  if (/bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python|monitor/i.test(ua)) return 'robot';
  if (/Edg(e|A|iOS)?\//.test(ua)) return 'edge';
  if (/OPR\/|Opera/.test(ua)) return 'opera';
  if (/SamsungBrowser\//.test(ua)) return 'samsung';
  if (/Firefox\/|FxiOS\//.test(ua)) return 'firefox';
  if (/Chrome\/|CriOS\//.test(ua)) return 'chrome';
  if (/Safari\//.test(ua)) return 'safari';
  return 'autre';
}
