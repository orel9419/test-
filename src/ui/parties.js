/**
 * Petits outils d'affichage partagés par « Mes parties », l'enregistrement et
 * la comparaison des parties.
 */
import { MODES, normaliserMode } from '../model/parametres.js';

/** Chaque partie comparée garde sa lettre et sa couleur, dans l'ordre où elle a été cochée. */
export const LETTRES = ['A', 'B', 'C', 'D'];
export const couleurPartie = (i) => `var(--serie-${i + 1})`;

export const nomMode = (mode) => (mode ? MODES[normaliserMode(mode)]?.nom ?? null : null);

/** « à la fin du T1 2027 », « au départ ». */
export const aLaDate = (t) => (!t ? 'à une date inconnue' : t === 'Départ' ? 'au départ' : `à la fin du ${t}`);

/** Étape d'une copie figée, pour son nom : « fin T1 2027 », « départ ». */
export const etapeCopie = (t) => (!t || t === 'Départ' ? 'départ' : `fin ${t}`);

/** Dernière valeur connue d'un indicateur dans la fiche d'une partie. */
export function valeurFinale(resume, id) {
  const v = resume?.series?.[id];
  if (!Array.isArray(v)) return null;
  for (let k = v.length - 1; k >= 0; k--) if (typeof v[k] === 'number') return v[k];
  return null;
}

/** Nom raccourci pour les petites étiquettes (légende de courbe, en-tête de tableau). */
export function court(nom, n = 12) {
  const c = Array.from(String(nom ?? ''));
  return c.length > n ? `${c.slice(0, n - 1).join('').trimEnd()}…` : String(nom ?? '');
}

/** Recherche sans tenir compte des accents ni des majuscules. */
export const sansAccents = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** « 🇫🇷 France · Premier ministre · Facile » */
export const descriptionPartie = (r) => [`${r.drapeau ? `${r.drapeau} ` : ''}${r.nomPays}`, r.titre, r.campNom, nomMode(r.mode)].filter(Boolean).join(' · ');

/** « jouée jusqu'à la fin du T1 2027 · tour 3 sur 97 », « début de partie », « partie terminée ». */
export const avancement = (r) => {
  const fin = r.dernierTrimestre && r.dernierTrimestre !== 'Départ' ? r.dernierTrimestre : null;
  if (r.termine) return `${r.issue?.type === 'defaite' ? 'partie perdue' : 'partie terminée'}${fin ? ` (${fin})` : ''}`;
  const tour = r.tour ? ` · tour ${r.tour}${r.nbTours ? ` sur ${r.nbTours}` : ''}` : '';
  return `${fin ? `jouée jusqu'à la fin du ${fin}` : 'début de partie'}${tour}`;
};

/** Version courte, pour les boutons de l'accueil : « fin T1 2027 », « départ », « terminée ». */
export const avancementCourt = (r) => (r.termine ? 'terminée' : etapeCopie(r.dernierTrimestre));

/** « a », « a et b », « a, b et c ». */
export const enumerer = (liste) => (liste.length < 2 ? liste.join('') : `${liste.slice(0, -1).join(', ')} et ${liste.at(-1)}`);

/** Réglages qui changent les règles du jeu, nommés pour la note de lecture. */
export const NOMS_REGLAGES = { mode: 'mode de jeu', role: 'rôle', camp: 'camp politique', intensite: 'effets des réformes', horizon: 'durée de la partie' };
