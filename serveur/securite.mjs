/**
 * Protection contre les abus.
 *
 * Trois niveaux : le réseau de l'hébergeur absorbe les attaques massives ; un limiteur
 * par adresse freine un client trop pressé ; des plafonds globaux (serveur/sauvegardes.mjs
 * et serveur/mesure.mjs) garantissent que la base ne déborde pas, même si les deux
 * premiers sont contournés.
 */
import { ErreurHTTP } from './outils.mjs';

/** Demandes par minute et par adresse. Larges : une classe entière partage souvent la même adresse. */
export const LIMITES = {
  lecture: { nombre: 120, liaison: 'LIMITE_LECTURE' },
  ecriture: { nombre: 90, liaison: 'LIMITE_ECRITURE' },
  creation: { nombre: 40, liaison: 'LIMITE_CREATION' },
  mesure: { nombre: 240, liaison: 'LIMITE_MESURE' },
  connexion: { nombre: 6, liaison: 'LIMITE_CONNEXION' },
};
const MINUTE = 60_000;

/** Adresse de l'appelant, ramenée au réseau en IPv6 : un abonné y dispose de milliards d'adresses. */
export function adresseReduite(ip) {
  if (!ip) return 'inconnue';
  if (!ip.includes(':')) return ip;
  const [tete, queue = ''] = ip.split('::');
  const debut = tete.split(':').filter(Boolean);
  const fin = queue.split(':').filter(Boolean);
  const blocs = ip.includes('::') ? [...debut, ...Array(Math.max(0, 8 - debut.length - fin.length)).fill('0'), ...fin] : debut;
  return blocs.slice(0, 4).map((b) => b.toLowerCase().replace(/^0+(?=.)/, '')).join(':');
}

/** Compteurs en mémoire, propres à chaque instance et jamais enregistrés. */
const seaux = new Map();
export function limiterEnMemoire(cle, nombre, maintenant = Date.now()) {
  if (seaux.size > 5000) for (const [k, s] of seaux) if (s.fin < maintenant) seaux.delete(k);
  if (seaux.size > 20_000) seaux.clear();
  const s = seaux.get(cle);
  if (!s || s.fin < maintenant) { seaux.set(cle, { fin: maintenant + MINUTE, n: 1 }); return true; }
  s.n += 1;
  return s.n <= nombre;
}
/** Pour les tests. */
export const oublierLimites = () => seaux.clear();

export async function limiter(requete, env, genre) {
  const { nombre, liaison } = LIMITES[genre];
  const cle = `${genre}:${adresseReduite(requete.headers.get('CF-Connecting-IP'))}`;
  let permis = limiterEnMemoire(cle, nombre);
  // Limiteur de l'hébergeur, commun à toutes les instances d'un même centre de données
  if (permis && env[liaison]?.limit) permis = (await env[liaison].limit({ key: cle }).catch(() => ({ success: true }))).success;
  if (!permis) throw new ErreurHTTP(429, 'Trop de demandes en peu de temps. Réessayez dans une minute.', { 'Retry-After': '60' });
}

/**
 * Une page d'un autre site ne peut pas déclencher d'action ici. Les navigateurs joignent
 * « Origin » ou « Sec-Fetch-Site » à toute écriture ; leur absence désigne un programme,
 * qui n'a de toute façon ni cookie ni droit particulier.
 */
export function exigerMemeOrigine(requete, url) {
  const origine = requete.headers.get('Origin');
  const provenance = requete.headers.get('Sec-Fetch-Site');
  if ((origine && origine !== url.origin) || (provenance && !['same-origin', 'none'].includes(provenance))) {
    throw new ErreurHTTP(403, 'Demande refusée : elle vient d\'un autre site.');
  }
}
