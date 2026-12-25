/**
 * Mesure d'audience sans identifiant.
 *
 * Le navigateur envoie des paires [mesure, détail] prises dans une courte liste ; le
 * serveur additionne des compteurs par jour. Rien ne relie deux envois entre eux : ni
 * cookie, ni identifiant, ni adresse IP conservée. Pour distinguer les visiteurs des
 * visites, le navigateur retient seulement la date de sa dernière visite comptée.
 *
 * Aucune mesure si le joueur s'y oppose (page Cookies, options du jeu), si son navigateur
 * envoie « Global Privacy Control » ou « Do Not Track », ou si le service n'existe pas
 * (jeu seul). Voir docs/exploitation.md pour la lecture des chiffres.
 */
import { plateforme } from './configuration.js';

export const CLE_MESURE = 'cdg:mesure';
export const CLE_REFUS = 'cdg:mesure-refus';
const TREIZE_MOIS = 396 * 86_400_000;

const lire = (f, cle) => { try { return f.localStorage.getItem(cle); } catch { return null; } };
const ecrire = (f, cle, v) => { try { if (v === null) f.localStorage.removeItem(cle); else f.localStorage.setItem(cle, v); } catch { /* stockage refusé : sans gravité */ } };

/** Le joueur s'est-il opposé à la mesure (bouton, ou signal de son navigateur) ? */
export function mesureRefusee(f = globalThis.window) {
  const n = f?.navigator ?? {};
  return lire(f, CLE_REFUS) === '1' || n.globalPrivacyControl === true || n.doNotTrack === '1' || f?.doNotTrack === '1';
}
export function refuserMesure(refus, f = globalThis.window) {
  ecrire(f, CLE_REFUS, refus ? '1' : null);
  if (refus) { ecrire(f, CLE_MESURE, null); file = []; }
}
/** Refus venu du navigateur lui-même : le bouton du site ne peut pas le lever. */
export const refusDuNavigateur = (f = globalThis.window) => mesureRefusee(f) && lire(f, CLE_REFUS) !== '1';

export const mesureActive = (f = globalThis.window) => plateforme().mesure && f?.navigator?.webdriver !== true && !mesureRefusee(f);

const SOURCES = [
  ['google', /(^|\.)google\.[a-z.]+$/], ['bing', /(^|\.)bing\.com$/], ['qwant', /(^|\.)qwant\.com$/], ['ecosia', /(^|\.)ecosia\.org$/],
  ['duckduckgo', /(^|\.)duckduckgo\.com$/], ['yahoo', /(^|\.)yahoo\.[a-z.]+$/], ['brave', /(^|\.)search\.brave\.com$/],
  ['x', /(^|\.)(t\.co|x\.com|twitter\.com)$/], ['facebook', /(^|\.)(facebook\.com|fb\.me)$/], ['instagram', /(^|\.)instagram\.com$/],
  ['tiktok', /(^|\.)tiktok\.com$/], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['twitch', /(^|\.)twitch\.tv$/], ['reddit', /(^|\.)(reddit\.com|redd\.it)$/],
  ['linkedin', /(^|\.)(linkedin\.com|lnkd\.in)$/], ['bluesky', /(^|\.)(bsky\.app|bsky\.social)$/], ['mastodon', /(^|\.)mastodon\.[a-z.]+$/],
  ['whatsapp', /(^|\.)(whatsapp\.com|wa\.me)$/], ['telegram', /(^|\.)(telegram\.org|t\.me)$/], ['discord', /(^|\.)discord(app)?\.com$/],
  ['assistant', /(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|mistral\.ai)$/],
];

/**
 * Provenance d'une visite : [catégorie, détail]. Un lien interne ne compte pas (null).
 * `?utm_source=affiche-lycee` permet de mesurer un lien donné dans une vidéo ou sur une affiche.
 */
export function provenance(referent, recherche, hote) {
  const campagne = new URLSearchParams(recherche ?? '').get('utm_source')?.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  if (campagne) return ['campagne', campagne];
  if (!referent) return ['source', 'direct'];
  let h;
  try { h = new URL(referent).hostname.toLowerCase(); } catch { return ['source', 'direct']; }
  if (h === hote) return null;
  // Les assistants d'abord : gemini.google.com est aussi un sous-domaine de google.com
  const [nom] = SOURCES.at(-1)[1].test(h) ? SOURCES.at(-1) : (SOURCES.find(([, motif]) => motif.test(h)) ?? [null]);
  return nom ? ['source', nom] : ['site', h.replace(/^www\./, '').replace(/[^a-z0-9.-]/g, '').slice(0, 60)];
}

/** Famille de page, d'après son adresse. */
export function rubrique(chemin) {
  const m = chemin.match(/\/(jouer|guides|reformes|candidats-2027|nouveautes|enseignants|presse|premium)\//);
  if (m) return m[1];
  return /\/(index\.html)?$/.test(chemin) && !/\/(a-propos|contact|conditions|mentions-legales|confidentialite|cookies)\//.test(chemin) ? 'accueil' : 'informations';
}

export function appareil(f) {
  const l = f.innerWidth || 1200;
  if (l <= 760) return 'telephone';
  return l <= 1366 && f.matchMedia?.('(pointer: coarse)')?.matches ? 'tablette' : 'ordinateur';
}

const deuxChiffres = (n) => String(n).padStart(2, '0');
export const jourLocal = (d = new Date()) => `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;

/** Première visite du jour, du mois, ou première tout court (d'après la seule date retenue). */
export function nouvelleVisite(f, maintenant = new Date()) {
  const jour = jourLocal(maintenant);
  const vu = lire(f, CLE_MESURE);
  if (vu === jour) return [];
  ecrire(f, CLE_MESURE, jour);
  const valable = /^\d{4}-\d{2}-\d{2}$/.test(vu ?? '') && maintenant - Date.parse(vu) < TREIZE_MOIS;
  return [['visiteur', 'jour'], ...(valable && vu.slice(0, 7) === jour.slice(0, 7) ? [] : [['visiteur', 'mois']]), ...(valable ? [] : [['visiteur', 'nouveau']])];
}

let file = [];
let minuterie = null;

/** Envoie ce qui attend. Au départ de la page, sendBeacon passe là où une requête ordinaire serait annulée. */
export function envoyerMesures(f = globalThis.window) {
  if (minuterie) { f.clearTimeout(minuterie); minuterie = null; }
  if (!file.length || !mesureActive(f)) { file = []; return; }
  const corps = JSON.stringify({ e: file.splice(0, 40) });
  const adresse = `${plateforme().api}mesure`;
  try {
    if (!f.navigator.sendBeacon?.(adresse, new Blob([corps], { type: 'application/json' }))) {
      f.fetch(adresse, { method: 'POST', body: corps, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
    }
  } catch { /* une statistique perdue n'est pas un problème */ }
}

/** Compte un événement ; les envois sont groupés. */
export function compter(mesure, detail = '', f = globalThis.window) {
  if (!mesureActive(f)) return;
  file.push([mesure, String(detail)]);
  if (file.length >= 40) envoyerMesures(f);
  else if (!minuterie) minuterie = f.setTimeout(() => envoyerMesures(f), 5000);
}

/** Seuils de durée, en minutes : « combien de visites dépassent un quart d'heure ? » */
export const PALIERS = [1, 5, 15, 30, 60];

/** À appeler une fois par page. */
export function demarrerMesure(f = globalThis.window) {
  if (!f?.document) return;
  f.addEventListener('pagehide', () => envoyerMesures(f));
  f.document.addEventListener('visibilitychange', () => { if (f.document.visibilityState === 'hidden') envoyerMesures(f); });
  if (!mesureActive(f)) return;
  const page = rubrique(f.location.pathname);
  compter('page', page, f);
  const arrivee = provenance(f.document.referrer, f.location.search, f.location.hostname);
  if (arrivee) { compter('visite', page, f); compter(...arrivee, f); }
  const nouvelle = nouvelleVisite(f);
  for (const e of nouvelle) compter(...e, f);
  if (nouvelle.length) compter('appareil', appareil(f), f);
  if (page === 'jouer') {
    // Temps passé page visible, par paliers
    let secondes = 0;
    const horloge = f.setInterval(() => {
      if (f.document.visibilityState !== 'visible') return;
      secondes += 15;
      const palier = PALIERS.find((m) => m * 60 === secondes);
      if (palier) compter('duree', `${palier}`, f);
      if (secondes >= PALIERS.at(-1) * 60) f.clearInterval(horloge);
    }, 15_000);
  }
}
