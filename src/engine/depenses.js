/**
 * Dépenses publiques par poste (« ministères »).
 *
 * Le joueur fixe, pour chaque poste piloté par curseur, une variation EN
 * VOLUME par rapport au niveau de départ (−20 % à +30 %). La cible nominale
 * suit donc l'inflation : 0 % = maintenir le pouvoir d'achat du poste.
 * Le montant effectif rejoint la cible avec une inertie qui dépend de la
 * nature de la dépense (on ne licencie pas des enseignants en un trimestre,
 * on peut en revanche différer un investissement).
 */
import { MINISTERES } from '../model/ministeres.js';
import { PARAMETRES } from '../model/parametres.js';

/** Plancher : un poste ne descend pas sous 30 % de son niveau à politique inchangée (universités, commissariats, tribunaux). */
export const PLANCHER_POSTE = 0.3;

/**
 * Variation en volume (%) qui donne des crédits ordinaires égaux à une
 * enveloppe en milliards courants, plancher compris.
 * @param {number} reference montant du poste à politique inchangée (prix et besoins du moment)
 * @param {number} enveloppe montant visé, en milliards par an
 */
export const variationPourEnveloppe = (reference, enveloppe) => (Math.max(PLANCHER_POSTE * reference, enveloppe) / reference - 1) * 100;

/**
 * Dépense déjà programmée par un plan voté (défense allemande) : volume de l'année rapporté au départ, interpolé d'un
 * trimestre à l'autre. Le jeu part de la dépense de la première année, au T4 ; le montant de chaque année suivante est
 * atteint en son milieu. Après la dernière année du plan, le volume ne change plus.
 */
export function volumeProgramme(volumes, trimestre) {
  const annees = Object.keys(volumes).map(Number).sort((a, b) => a - b);
  const moment = (a) => (a === annees[0] ? a + 0.375 : a); // milieu de l'année a, sauf la première : son T4
  const x = trimestre.annee + (trimestre.t - 2.5) / 4;
  if (x <= moment(annees[0])) return volumes[annees[0]];
  const suivante = annees.findIndex((a) => moment(a) >= x);
  if (suivante < 0) return volumes[annees[annees.length - 1]];
  const a = annees[suivante - 1], b = annees[suivante];
  return volumes[a] + (x - moment(a)) / (moment(b) - moment(a)) * (volumes[b] - volumes[a]);
}

/** Inertie trimestrielle maximale (part du montant) d'un poste. */
export function inertiePoste(id, mode) {
  const comp = MINISTERES[id].composition;
  let inertie = 0;
  for (const [nature, part] of Object.entries(comp)) inertie += part * PARAMETRES.inertie[nature];
  return inertie * (PARAMETRES.inertieParMode[mode] ?? 1);
}

/**
 * Somme des dépenses pondérées par leur multiplicateur, en Md€/an : sert à
 * mesurer l'impulsion budgétaire d'un trimestre sur l'autre.
 */
export function depensesPondereesMultiplicateur(budget) {
  let total = 0;
  for (const [id, ligne] of Object.entries(budget)) {
    const def = MINISTERES[id];
    const facteur = def.facteurMultiplicateur ?? 1;
    for (const [nature, part] of Object.entries(def.composition)) {
      total += ligne.montant * part * PARAMETRES.multiplicateursDepense[nature] * facteur;
    }
  }
  return total;
}

/**
 * Met à jour les postes de dépense pour le trimestre.
 * @param {object} e état
 * @param {object} effets effets agrégés des réformes ({ depenses: { poste: Md€ } })
 */
export function majDepenses(e, effets) {
  const indicePrix = e.macro.niveauPrix / e.reference.niveauPrix;
  const chomageRelatif = e.macro.chomage / e.reference.chomage;
  // Santé : à politique inchangée, la dépense suit les besoins liés au vieillissement
  const besoins = e.statique.vieillissement?.besoinsSanteParAn ?? 0;
  if (e.budget.sante) e.budget.sante.facteurBesoins = Math.pow(1 + besoins / 100, Math.max(0, e.tour - 1) / 4);
  // Hausses déjà engagées (plan voté, droits en vigueur) : la dépense de référence les suit, et la dépense
  // réelle aussi, sans l'inertie qui freine les décisions nouvelles
  for (const [id, plan] of Object.entries(e.statique.programmation ?? {})) {
    const l = e.budget[id];
    if (!l) continue;
    const volume = volumeProgramme(plan.volumes, e.trimestre);
    l.base *= volume / (l.volumeProgramme ?? 1);
    l.volumeProgramme = volume;
    l.facteurBesoins = (id === 'sante' ? l.facteurBesoins : 1) * volume;
  }
  for (const [id, ligne] of Object.entries(e.budget)) {
    const def = MINISTERES[id];
    if (def.pilotage === 'regles') continue; // retraites : sous-modèle dédié
    // Enveloppe en milliards courants (voir ciblesPIB.js) : reconvertie avec les besoins du trimestre (santé),
    // pour que les crédits tombent exactement sur le montant fixé
    const enveloppe = e.ciblesMd?.[id];
    if (Number.isFinite(enveloppe)) ligne.variationVolume = variationPourEnveloppe(ligne.montantInitial * (ligne.facteurBesoins ?? 1) * indicePrix, enveloppe);
    // Cible nominale = niveau de départ × besoins × prix × (1 + variation en volume)
    ligne.cible = ligne.montantInitial * (ligne.facteurBesoins ?? 1) * indicePrix * (1 + (ligne.variationVolume ?? 0) / 100);
    const pas = inertiePoste(id, e.mode) * ligne.base;
    const ecart = ligne.cible - ligne.base;
    ligne.base += Math.max(-pas, Math.min(pas, ecart));
    // Part cyclique (allocations chômage) : suit le taux de chômage
    const partCyclique = def.partCyclique ?? 0;
    const cyclique = partCyclique ? ligne.base * partCyclique * (chomageRelatif - 1) : 0;
    ligne.ajustementReformes = effets.depenses?.[id] ?? 0;
    ligne.montant = Math.max(0, ligne.base + cyclique + ligne.ajustementReformes);
  }
  // Retraites : montant calculé par le sous-modèle, plus ajustements éventuels
  const r = e.budget.retraites;
  r.ajustementReformes = effets.depenses?.retraites ?? 0;
  r.montant = e.retraites.depenses + r.ajustementReformes;
}

/**
 * Montant de référence d'un poste « à politique inchangée » : niveau de
 * départ, en prix courants, augmenté des besoins liés au vieillissement
 * (santé) ou d'un plan déjà voté (défense allemande). Les variations « en
 * volume » se mesurent par rapport à lui.
 */
export function referencePoste(e, id) {
  const l = e.budget[id];
  return l ? l.montantInitial * (l.facteurBesoins ?? 1) * e.macro.niveauPrix / 100 : 0;
}

/** Total des dépenses primaires (hors intérêts), Md€/an. */
export function totalDepensesPrimaires(e) {
  return Object.values(e.budget).reduce((s, l) => s + l.montant, 0);
}
