/**
 * La parole donnée : ce que les promesses signées changent dans le reste du
 * moteur (votes au Parlement, projections électorales, score).
 *
 * Module sans dépendance, lu par politique.js et objectifs.js. Sans feuille de
 * route signée, tout vaut zéro : la partie se déroule exactement comme avant.
 */

/** Les électeurs se souviennent d'une promesse pendant cinq ans (un quinquennat), en trimestres. */
export const MEMOIRE = 20;

/** Points de vote gagnés ou perdus par promesse : la sanction pèse plus que la récompense (Naurin, Soroka et Markwat, 2019). */
const POIDS_ELECTORAL = { tenue: 1.2, trahie: -1.8, abandonnee: -0.6 };

/** Promesse « Pas de 49.3 » : ceux qui hésitent négocient plus volontiers un texte qu'on ne leur imposera pas (hypothèse de jeu). */
const CONFIANCE_SANS_493 = { soutien: 0.3, pivot: 0.3, opposition: 0.15 };

export const promessesEnCours = (e) => (e.promesses?.liste ?? []).filter((p) => p.statut === 'en_cours');
export const promesseEnCours = (e, id) => (e.promesses?.liste ?? []).find((p) => p.id === id && p.statut === 'en_cours') ?? null;

/** Effet des promesses jugées depuis cinq ans sur un scrutin national, en points de vote (−4 à +3). */
export function effetParole(e) {
  if (!e.promesses) return 0;
  let s = 0;
  for (const p of e.promesses.liste) if (p.finTour && !p.archivee && e.tour - p.finTour <= MEMOIRE) s += POIDS_ELECTORAL[p.statut] ?? 0;
  return Math.max(-4, Math.min(3, s));
}

/** Bonus d'un groupe parlementaire tant que la promesse « Pas de 49.3 » tient. */
export function confianceParlementaire(e, groupe) {
  return e.promesses && promesseEnCours(e, 'sans493') ? CONFIANCE_SANS_493[groupe.posture] ?? 0 : 0;
}

/** Décompte des promesses jugées : { tenues, partielles, trahies, abandonnees, jugees, part }. */
export function bilanParole(e) {
  const n = { tenues: 0, partielles: 0, trahies: 0, abandonnees: 0 };
  const cles = { tenue: 'tenues', partielle: 'partielles', trahie: 'trahies', abandonnee: 'abandonnees' };
  for (const p of e.promesses?.liste ?? []) if (cles[p.statut]) n[cles[p.statut]] += 1;
  const jugees = n.tenues + n.partielles + n.trahies + n.abandonnees;
  // Une promesse tenue en partie compte avec les promesses tenues (convention de jeu)
  return { ...n, jugees, part: jugees ? (n.tenues + n.partielles) / jugees * 100 : null };
}
