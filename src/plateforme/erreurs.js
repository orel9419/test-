/**
 * Rapports d'erreur : ce qui a cassé, où, dans quelle version. Jamais la partie, jamais
 * l'adresse complète de la page (un code de partie peut s'y trouver), jamais de texte
 * saisi. Mêmes règles d'opposition que la mesure d'audience.
 */
import { plateforme } from './configuration.js';
import { mesureRefusee, rubrique } from './mesure.js';

const MAXIMUM = 5;
/** Bruits connus, sans rapport avec le jeu : extensions, scripts tiers, avertissement bénin des navigateurs. */
const IGNORER = [/^Script error\.?$/i, /ResizeObserver loop/i, /(chrome|moz|safari-web)-extension:/i, /^(NetworkError|Load failed|Failed to fetch)/i, /The operation was aborted/i];

/** Fichier du jeu impossible à télécharger (formulations de Chrome, Firefox, Safari et Vite) : pas un défaut du programme. */
const FICHIER_MANQUANT = /dynamically imported module|Importing a module script failed|Unable to preload CSS/i;
export const fichierManquant = (erreur) => FICHIER_MANQUANT.test(String(erreur?.message ?? erreur ?? ''));

let envoyes = new Set();

/** Retire d'un texte ce qui pourrait identifier quelqu'un ou dévoiler un code de sauvegarde. */
export function nettoyer(texte, max) {
  return String(texte ?? '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[adresse]')
    .replace(/\b[2-9A-HJ-NP-Z]{4}(?:-[2-9A-HJ-NP-Z]{4}){3}\b/g, '[code]')
    .replace(/https?:\/\/[^\s)'"]+/g, (u) => { try { return new URL(u).pathname.replace(/^.*\/(assets\/)/, '$1'); } catch { return '[lien]'; } })
    .slice(0, max);
}

export function preparerErreur(erreur, contexte, f = globalThis.window) {
  const message = nettoyer(erreur?.message ?? erreur, 300).trim();
  const pile = nettoyer(erreur?.stack ?? '', 1500);
  if (!message || fichierManquant(erreur) || IGNORER.some((m) => m.test(message) || m.test(String(erreur?.stack ?? '')))) return null;
  return { message, pile, contexte: nettoyer(contexte, 60), page: rubrique(f.location.pathname), version: plateforme().version };
}

/** Signale une erreur (une seule fois par page, cinq différentes au plus). */
export function signalerErreur(erreur, contexte = 'programme', f = globalThis.window) {
  if (!plateforme().erreurs || !f || mesureRefusee(f)) return false;
  const rapport = preparerErreur(erreur, contexte, f);
  if (!rapport || envoyes.size >= MAXIMUM || envoyes.has(rapport.message)) return false;
  envoyes.add(rapport.message);
  try {
    f.fetch(`${plateforme().api}erreurs`, { method: 'POST', body: JSON.stringify(rapport), headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
  } catch { return false; }
  return true;
}

export function surveillerErreurs(f = globalThis.window) {
  if (!f?.addEventListener || !plateforme().erreurs) return;
  f.addEventListener('error', (ev) => { if (ev.error || ev.message) signalerErreur(ev.error ?? ev.message, 'page', f); });
  f.addEventListener('unhandledrejection', (ev) => signalerErreur(ev.reason, 'promesse', f));
}

/** Pour les tests. */
export const oublierErreurs = () => { envoyes = new Set(); };
