/**
 * Sauvegarde en ligne : continuer sa partie sur un autre appareil, sans compte.
 *
 * Le joueur reçoit un code de seize caractères. Tout part de lui, dans le navigateur :
 *   code ── HKDF-SHA-256 ──┬─ identifiant : retrouve la sauvegarde sur le serveur
 *                          └─ clé AES-GCM : chiffre la partie (compressée) avant l'envoi
 * Le serveur reçoit un identifiant et un contenu illisible ; ni le code, ni la clé. Même
 * en possession de la base, il ne pourrait pas lire une partie : le code porte 80 bits
 * d'aléa. Revers assumé : un code perdu ne se retrouve pas.
 *
 * Le contenu voyage en base64 : la base de données le range tel quel, sans calcul.
 *
 * `version` évite qu'un appareil resté ouvert n'écrase une partie plus avancée : le serveur
 * refuse une mise à jour qui ne part pas de la dernière version connue (erreur « conflit »).
 */
import { plateforme } from './configuration.js';
import { TAILLE_MAX_SAUVEGARDE } from '../ui/securite.js';

/** Alphabet sans caractères ambigus : ni 0 ni O, ni 1 ni I. 32 signes, soit 5 bits chacun. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const LONGUEUR = 16;
const FORMAT = 1;
/** Au-delà, le serveur refuserait : mieux vaut le dire avant d'envoyer. */
export const TAILLE_MAX_ENVOI = 600_000;

const MESSAGES = {
  absente: 'Aucune sauvegarde ne correspond à ce code. Elle a peut-être été supprimée, ou n\'a pas servi depuis un an.',
  code: 'Ce code n\'est pas complet : il compte seize lettres et chiffres, sans 0, O, 1 ni I.',
  conflit: 'Une version plus récente existe en ligne : vous avez avancé sur un autre appareil.',
  taille: 'Cette partie est trop volumineuse pour la sauvegarde en ligne. Exportez-la dans un fichier.',
  complet: 'Le service de sauvegarde est complet pour le moment. Exportez votre partie dans un fichier, et réessayez plus tard.',
  frequence: 'Trop de demandes en peu de temps. Réessayez dans une minute.',
  reseau: 'Le serveur ne répond pas. Votre partie reste enregistrée sur cet appareil.',
  illisible: 'Cette sauvegarde est illisible : elle a été abîmée ou créée par une version plus récente du jeu.',
  navigateur: 'Votre navigateur ne permet pas la sauvegarde en ligne (il faut une page sécurisée et un navigateur récent).',
};

export class ErreurEnLigne extends Error {
  constructor(genre) { super(MESSAGES[genre] ?? MESSAGES.reseau); this.name = 'ErreurEnLigne'; this.genre = genre; }
}

export const sauvegardeEnLigneDisponible = () => plateforme().sauvegarde && Boolean(globalThis.crypto?.subtle);

const octets = (t) => new TextEncoder().encode(t);
export function enBase64(donnees) {
  let s = '';
  for (let i = 0; i < donnees.length; i += 32_768) s += String.fromCharCode(...donnees.subarray(i, i + 32_768));
  return btoa(s);
}
export function depuisBase64(texte) {
  let s;
  try { s = atob(texte); } catch { throw new ErreurEnLigne('illisible'); }
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export function creerCode(aleatoire = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const signes = [...aleatoire(LONGUEUR)].map((o) => ALPHABET[o & 31]).join('');
  return signes.match(/.{4}/g).join('-');
}

/** Accepte minuscules, espaces et tirets ; rend « ABCD-EFGH-… » ou null. */
export function normaliserCode(saisie) {
  const s = String(saisie ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === LONGUEUR && [...s].every((c) => ALPHABET.includes(c)) ? s.match(/.{4}/g).join('-') : null;
}

async function deriver(code) {
  const secret = await crypto.subtle.importKey('raw', octets(code.replace(/-/g, '')), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const parametres = (usage) => ({ name: 'HKDF', hash: 'SHA-256', salt: octets('chef-de-gouvernement/sauvegarde/1'), info: octets(usage) });
  const [brut, cle] = await Promise.all([
    crypto.subtle.deriveBits(parametres('identifiant'), secret, 256),
    crypto.subtle.deriveKey(parametres('chiffrement'), secret, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  ]);
  return { id: [...new Uint8Array(brut)].map((o) => o.toString(16).padStart(2, '0')).join(''), cle };
}

/** Lit un flux en refusant de dépasser `max` octets : un contenu piégé ne remplit pas la mémoire. */
async function lireFlux(flux, max) {
  const lecteur = flux.getReader();
  const morceaux = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    total += value.length;
    if (total > max) { await lecteur.cancel(); throw new ErreurEnLigne('taille'); }
    morceaux.push(value);
  }
  const sortie = new Uint8Array(total);
  let i = 0;
  for (const m of morceaux) { sortie.set(m, i); i += m.length; }
  return sortie;
}
const passer = (donnees, transformation, max) => lireFlux(new Blob([donnees]).stream().pipeThrough(transformation), max);

/** [format, compressé ?, 12 octets d'aléa, contenu chiffré] */
export async function chiffrer(texte, cle) {
  const clair = octets(texte);
  if (clair.length > TAILLE_MAX_SAUVEGARDE) throw new ErreurEnLigne('taille');
  const compresse = typeof CompressionStream === 'function';
  const contenu = compresse ? await passer(clair, new CompressionStream('gzip'), TAILLE_MAX_SAUVEGARDE) : clair;
  const entete = new Uint8Array([FORMAT, compresse ? 1 : 0]);
  const alea = crypto.getRandomValues(new Uint8Array(12));
  const secret = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: alea, additionalData: entete }, cle, contenu));
  const envoi = new Uint8Array(14 + secret.length);
  envoi.set(entete); envoi.set(alea, 2); envoi.set(secret, 14);
  if (envoi.length > TAILLE_MAX_ENVOI) throw new ErreurEnLigne('taille');
  return envoi;
}

export async function dechiffrer(donnees, cle) {
  const d = new Uint8Array(donnees);
  if (d.length < 31 || d[0] !== FORMAT || d[1] > 1) throw new ErreurEnLigne('illisible');
  try {
    const contenu = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(2, 14), additionalData: d.slice(0, 2) }, cle, d.slice(14)));
    if (d[1] === 1 && typeof DecompressionStream !== 'function') throw new ErreurEnLigne('navigateur');
    const clair = d[1] === 1 ? await passer(contenu, new DecompressionStream('gzip'), TAILLE_MAX_SAUVEGARDE) : contenu;
    return new TextDecoder('utf-8', { fatal: true }).decode(clair);
  } catch (e) { throw e instanceof ErreurEnLigne ? e : new ErreurEnLigne('illisible'); }
}

const GENRES = { 404: 'absente', 409: 'conflit', 412: 'conflit', 413: 'taille', 429: 'frequence', 507: 'complet' };

async function requete(id, options = {}, suite = '') {
  if (!sauvegardeEnLigneDisponible()) throw new ErreurEnLigne('navigateur');
  const arret = new AbortController();
  const minuterie = setTimeout(() => arret.abort(), 20_000);
  const demander = (keepalive) => fetch(`${plateforme().api}sauvegardes/${id}${suite}`, { ...options, keepalive, signal: arret.signal, cache: 'no-store', credentials: 'omit' });
  try {
    // keepalive : un envoi commencé survit à la fermeture de la page. Les navigateurs limitent à 64 Ko
    // l'ensemble de ces envois, mesure d'audience comprise ; au-delà, un envoi ordinaire prend le relais.
    const reponse = options.keepalive && options.body.length < 60_000 ? await demander(true).catch(() => demander(false)) : await demander(false);
    // Lue même en cas de refus : sans cela, le navigateur compterait cet envoi comme toujours en cours
    const corps = await reponse.text();
    if (!reponse.ok) throw new ErreurEnLigne(GENRES[reponse.status] ?? 'reseau');
    return { reponse, corps };
  } catch (e) { throw e instanceof ErreurEnLigne ? e : new ErreurEnLigne('reseau'); } finally { clearTimeout(minuterie); }
}

const exigerCode = (saisie) => { const c = normaliserCode(saisie); if (!c) throw new ErreurEnLigne('code'); return c; };
/** `connue` : 'nouvelle' pour créer, le numéro de version à remplacer, ou 'toutes' pour remplacer sans condition. */
const envoyer = async (id, cle, texte, connue) => {
  // Pas de second essai pour une création : si le premier était arrivé, elle serait refusée comme existante
  const { corps } = await requete(id, { method: 'PUT', keepalive: connue !== 'nouvelle', headers: { 'Content-Type': 'text/plain', 'X-Version': String(connue) }, body: enBase64(await chiffrer(texte, cle)) });
  const { version, misAJour } = JSON.parse(corps);
  return { version, misAJour };
};

/** Crée une sauvegarde. Rend { code, version, misAJour }. */
export async function creerSauvegarde(texte) {
  if (!sauvegardeEnLigneDisponible()) throw new ErreurEnLigne('navigateur');
  const code = creerCode();
  const { id, cle } = await deriver(code);
  return { code, ...await envoyer(id, cle, texte, 'nouvelle') };
}

/** Remplace la sauvegarde, à partir de la version connue. `forcer` : après avoir demandé au joueur. */
export async function mettreAJour(saisie, version, texte, { forcer = false } = {}) {
  const code = exigerCode(saisie);
  const { id, cle } = await deriver(code);
  return { code, ...await envoyer(id, cle, texte, forcer ? 'toutes' : version) };
}

/** Rend { code, texte, version, misAJour }. */
export async function recuperer(saisie) {
  const code = exigerCode(saisie);
  if (!sauvegardeEnLigneDisponible()) throw new ErreurEnLigne('navigateur');
  const { id, cle } = await deriver(code);
  const { reponse, corps } = await requete(id, { method: 'GET' });
  const version = Number(reponse.headers.get('X-Version'));
  return { code, texte: await dechiffrer(depuisBase64(corps), cle), version, misAJour: reponse.headers.get('X-Mis-A-Jour') };
}

/** Version en ligne, sans télécharger la partie. */
export async function etatEnLigne(saisie) {
  const { id } = await deriver(exigerCode(saisie));
  const { corps } = await requete(id, { method: 'GET' }, '/etat');
  return JSON.parse(corps);
}

export async function supprimerEnLigne(saisie) {
  const { id } = await deriver(exigerCode(saisie));
  await requete(id, { method: 'DELETE' });
}
