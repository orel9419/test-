/**
 * Le jeu se charge en deux temps.
 * 1. L'accueil, léger, s'affiche tout de suite.
 * 2. Le reste (moteur, données des pays, écrans : complet.js, plus des quatre
 *    cinquièmes du programme) arrive juste derrière, pendant que l'on choisit
 *    son pays et son rôle.
 *
 * « Jeu » regroupe tout ce qu'exporte complet.js : Jeu.creerPartie(…),
 * <Jeu.TableauDeBord />… Il reste vide tant que jeuPret() est faux ; une partie
 * ne s'ouvre donc qu'une fois le reste arrivé (voir avecJeu dans App.jsx).
 */
import { useSyncExternalStore } from 'react';

export const Jeu = {};
let pret = false;
let demande = null;
const abonnes = new Set();

/** Le moteur et les écrans sont-ils arrivés ? */
export const jeuPret = () => pret;

/** Charge le moteur et les écrans, une seule fois. Après un échec, un nouvel appel réessaie. */
export function chargerJeu() {
  demande ??= import('./complet.js').then((m) => {
    Object.assign(Jeu, m);
    pret = true;
    abonnes.forEach((prevenir) => prevenir());
    return Jeu;
  }).catch((err) => { demande = null; throw err; });
  return demande;
}

const abonner = (prevenir) => { abonnes.add(prevenir); return () => abonnes.delete(prevenir); };
/** Même réponse que jeuPret, pour un composant : il se réaffiche quand tout est arrivé. */
export const useJeuPret = () => useSyncExternalStore(abonner, jeuPret, jeuPret);

/**
 * Au premier passage, la page se charge avant que le service worker ne soit
 * actif : on lui donne la liste des fichiers déjà reçus, pour que le jeu
 * s'ouvre ensuite hors connexion.
 */
export async function garderHorsConnexion() {
  try {
    if (!navigator.serviceWorker?.controller && !(await navigator.serviceWorker?.getRegistration())) return;
    const { active } = await navigator.serviceWorker.ready;
    const fichiers = performance.getEntriesByType('resource').map((x) => x.name).filter((u) => u.startsWith(`${window.location.origin}/`));
    active?.postMessage({ type: 'garder', fichiers });
  } catch { /* pas de service worker : le jeu reste en ligne seulement */ }
}
