/**
 * Alternance aux États-Unis : ce qui se passe quand un parti perd la Maison-Blanche.
 *
 * On vote en novembre ; le nouveau président prête serment le 20 janvier à midi
 * (20e amendement), face à un Congrès élu le même jour que lui. Rien ne se
 * dissout et personne ne cohabite : le parti battu se reconstruit au Congrès, et
 * les élections de mi-mandat lui rendent souvent une chambre deux ans plus tard.
 *
 * Mêmes règles pour les républicains et pour les démocrates. Le déroulement
 * (relève, opposition, départ) est dans alternance.js.
 */
import { borner } from '../model/outils.js';
import { PARTIS_AMERICAINS, partiPresident } from './camps.js';
import { libelleTrimestre, voteBudgetPendantLeTour } from './calendrier.js';
import { calculerPositions, exerciceBudgetaire, majSatisfactions, saillanceReformes, voter, voterBudget, voteSenat } from './politique.js';
import { reconciliable, reformesDisponibles } from './reformes.js';
import { editionPassation } from './presse.js';
import { opinionNeuve, solderEngagements } from './passation.js';

/**
 * Popularité d'un président qui s'installe : 50 %, la moyenne des premières
 * mesures de Gallup pour les trois dernières investitures (45 % en 2017, 57 %
 * en 2021, 47 % en 2025) : https://news.gallup.com/poll/655955/trump-inaugural-approval-rating-historically-low-again.aspx.
 * Niveau vers lequel elle retombe : hypothèse de jeu, calée pour que la réélection de son parti soit un duel ouvert.
 */
export const POPULARITE_PRESIDENT = { installation: 50, ancrage: 44 };

/** Attitude des groupes de la Chambre selon le parti du président. */
const POSTURES = {
  REP: { REP: 'gouvernement', FREEDOM: 'soutien', DEM: 'opposition' },
  DEM: { DEM: 'gouvernement', REP: 'opposition', FREEDOM: 'opposition' },
};

const scrutinPresidentiel = (e) => (e.elections?.historique ?? []).filter((x) => x.type === 'presidentielle').at(-1) ?? null;
const siegesChambre = (e, parti) => parti.groupesMajorite.reduce((s, id) => s + (e.politique.groupes.find((g) => g.id === id)?.sieges ?? 0), 0);

/** Dernière présidentielle, vue du parti qui tenait la Maison-Blanche : { annee, part, victoire, traitee } ou null. */
export function presidentielleAmericaine(e) {
  const r = scrutinPresidentiel(e);
  if (!r) return null;
  const { part } = r.resultats[0];
  return { annee: Number(r.trimestre.slice(-4)), part, victoire: part >= 50, traitee: !!r.traitee };
}
/** Le joueur a choisi la suite de cette présidentielle. */
export function marquerPresidentielleAmericaine(e) {
  const r = scrutinPresidentiel(e);
  if (r) r.traitee = true;
}

/** Ce que pèse un parti au Congrès : { camp, coalition, sieges, senat }. */
export const forcesAuCongres = (e, parti) => ({ camp: parti, coalition: null, sieges: siegesChambre(e, parti), senat: e.politique.senat[parti.id] });

/** Le nouveau président prend ses fonctions : Congrès, opinion, engagements, presse. Modifie `e`. */
export function installerPresident(e, partiId, part) {
  const pol = e.politique;
  const parti = PARTIS_AMERICAINS[partiId];
  const { annee } = presidentielleAmericaine(e);
  marquerPresidentielleAmericaine(e);

  // 1. Le parti au pouvoir et l'attitude de chaque groupe. Le vice-président départage un Sénat à 50 contre 50.
  if (partiId === 'REP') delete pol.partiPresident; else pol.partiPresident = partiId;
  for (const g of pol.groupes) {
    g.posture = POSTURES[partiId][g.id];
    g.postureInitiale = g.posture;
    g.concessions = 0;
  }
  const { sieges, senat } = forcesAuCongres(e, parti);
  pol.gouvernementDivise = sieges < pol.majorite || senat < 50;
  pol.presidentielle = { ...pol.presidentielle, mandatsConsecutifs: 1 };
  // Un shutdown en cours s'arrête avec l'administration qui l'a subi
  if (pol.shutdown) { pol.shutdowns.push({ ...pol.shutdown, fin: e.tour }); pol.shutdown = null; }
  e.statique.chefGouvernement = { ...e.statique.chefGouvernement, nomActuel: `Un président ${parti.singulier} (alternance de ${annee})` };

  // 2. L'opinion. Au départ, chaque groupe social juge un président républicain : l'accueil d'un démocrate en est le miroir.
  const moyenne = e.historique[0].popularite;
  opinionNeuve(e, partiId === 'REP' ? () => 0 : (_, base) => 2 * (moyenne - base.popularite), POPULARITE_PRESIDENT);
  const i = e.opinion.intentions;
  i[partiId] = borner(i[partiId] + 3, 1, 99);
  i[partiId === 'REP' ? 'DEM' : 'REP'] = 100 - i[partiId];

  // 3. Engagements de l'équipe sortante, rapports de force, presse
  solderEngagements(e);
  calculerPositions(e);
  majSatisfactions(e);
  pol.chocInstabilite = 0;
  e.macro.instabilitePolitique = 0.25 + (pol.gouvernementDivise ? 0.15 : 0);
  e.journal.push({
    tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique',
    texte: `Alternance : un président ${parti.singulier}, élu avec ${part.toFixed(1).replace('.', ',')} % du vote des deux grands partis, prête serment le 20 janvier ${annee + 1}. Les ${parti.pluriel} ont ${sieges} sièges sur ${pol.sieges} à la Chambre et ${senat} sur 100 au Sénat.`,
  });
  editionPassation(e, { camp: parti, part, legislatives: null, groupes: sieges });
  return { groupes: sieges, legislatives: null };
}

// ---------------------------------------------------------------------------
// Une administration que le joueur ne dirige pas
// ---------------------------------------------------------------------------

/** Déficit (% du PIB) au-delà duquel elle renonce aux mesures coûteuses. Il dépasse déjà 6 % : aucun des deux partis n'en fait une limite stricte. */
const DEFICIT_PLAFOND = 8;
/** Mesures réunies au plus dans une loi de réconciliation, en plus de son volet fiscal. */
const MESURES_RECONCILIATION = 3;

/** Crédits de l'année : ceux du président s'ils passent, sinon ceux de l'an passé, sinon un compromis avec l'autre parti. */
const procedureCredits = (e) => ['complet', 'cr', 'compromis'].find((p) => voterBudget(structuredClone(e), p).adopte) ?? 'compromis';

/** Taux d'impôt que vise le parti au pouvoir, quand ils changent quelque chose : { impotSocietes: 25 }. */
function voletFiscal(e, parti) {
  const cibles = Object.entries(parti.impots).map(([id, viser]) => [id, borner(viser(e.impots[id].taux), ...e.impots[id].bornes)]).filter(([id, taux]) => taux !== e.impots[id].taux);
  return cibles.length ? Object.fromEntries(cibles) : null;
}

/**
 * Décisions d'une administration que le joueur ne dirige pas : un texte par
 * tour. D'abord la grande loi budgétaire de l'année, votée à la majorité simple
 * (réconciliation), qui réunit ses impôts et plusieurs mesures ; sinon un texte
 * ordinaire, s'il trouve 60 voix au Sénat, ou une décision du seul président.
 */
export function decisionsAmericaines(e, suivi, chiffrer) {
  return { ...(voteBudgetPendantLeTour(e) ? { procedureBudget: procedureCredits(e) } : {}), ...textesDuPresident(e, suivi, chiffrer) };
}

function textesDuPresident(e, suivi, chiffrer) {
  const pol = e.politique;
  const parti = partiPresident(e);
  const dispo = new Map(reformesDisponibles(e).map((r) => [r.id, r]));
  const pistes = parti.mesures.map((m) => ({ id: m.reforme, option: m.option })).filter((m) => dispo.get(m.id)?.disponible && dispo.get(m.id).active !== m.option);
  const enPib = (milliards) => milliards / e.macro.pibNominal * 100;
  const cout = (m) => {
    if (!suivi.couts.has(m.id)) suivi.couts.set(m.id, enPib(-chiffrer(e, m.id, m.option)));
    return suivi.couts.get(m.id);
  };
  const supportable = (x, dejaPrevu = 0) => x <= 0.05 || e.finances.deficitRatio + dejaPrevu + x <= DEFICIT_PLAFOND;
  const abordable = (m, dejaPrevu) => {
    const ok = supportable(cout(m), dejaPrevu);
    if (!ok) suivi.reportees.set(m.id, dispo.get(m.id).nom);
    return ok;
  };
  /** Ces textes (et ces taux d'impôt) passeraient-ils la Chambre, avec `seuil` voix au Sénat ? Ne modifie pas la partie. */
  const passe = (textes, seuil, impots = {}) => {
    const vue = { ...e, politique: { ...pol }, impots: { ...e.impots, ...Object.fromEntries(Object.entries(impots).map(([id, taux]) => [id, { ...e.impots[id], taux }])) } };
    const positions = calculerPositions(vue, textes);
    const saillance = { ...saillanceReformes(textes), ...(Object.keys(impots).length ? { fiscal: 2, marche: 2 } : {}) };
    return voter(vue, positions, saillance).adopte && voteSenat(vue, positions, saillance).pour >= seuil;
  };
  const adopter = (textes) => { for (const m of textes) { suivi.reportees.delete(m.id); suivi.bloquees.delete(m.id); } return textes; };

  if (!pol.reconciliations.includes(exerciceBudgetaire(e))) {
    const textes = [];
    let impots = suivi.fiscal ? null : voletFiscal(e, parti);
    let total = impots ? enPib(Object.entries(impots).reduce((s, [id, taux]) => s + e.impots[id].rendement * (1 - taux / e.impots[id].taux), 0)) : 0;
    if (impots && !(supportable(total) && passe([], 50, impots))) { suivi.bloquees.set('impots', parti.nomImpots); impots = null; total = 0; }
    for (const m of pistes) {
      if (textes.length === MESURES_RECONCILIATION) break;
      if (!dispo.get(m.id).vote || !reconciliable(m.id) || !passe([...textes, m], 50, impots ?? {}) || !abordable(m, total)) continue;
      textes.push(m);
      total += cout(m);
    }
    if (impots) { suivi.fiscal = true; suivi.bloquees.delete('impots'); }
    if (impots || textes.length) return { ...(impots ? { impots } : {}), reformes: adopter(textes), procedureReformes: 'reconciliation' };
  }
  for (const m of pistes) {
    if (dispo.get(m.id).vote && !passe([m], pol.senat.obstruction)) { suivi.bloquees.set(m.id, dispo.get(m.id).nom); continue; }
    if (abordable(m)) return { reformes: adopter([m]), procedureReformes: 'vote' };
  }
  return {};
}

const NOMS_IMPOTS = { impotRevenu: 'Impôt sur le revenu', impotSocietes: 'Impôt sur les sociétés' };
const taux = (x) => x.toFixed(1).replace('.0', '').replace('.', ',');

/** Ce qu'un tour d'opposition a de proprement américain : lois fiscales, trimestres d'administrations fermées, Congrès renouvelé à mi-mandat. */
export function faitsAmericains(avant, apres) {
  const fermes = (x) => (x.politique.shutdowns ?? []).reduce((s, y) => s + y.trimestres, 0) + (x.politique.shutdown?.trimestres ?? 0);
  const miMandat = apres.elections.historique.slice(avant.elections.historique.length).find((x) => x.type === 'mi_mandat' && !/en même temps/.test(x.nom));
  const impots = Object.keys(NOMS_IMPOTS).filter((id) => apres.impots[id].taux !== avant.impots[id].taux).map((id) => {
    const [a, b] = [avant.impots[id].taux, apres.impots[id].taux];
    // L'impôt sur le revenu, progressif, se pilote par un indice : 100 au départ de la partie
    return { id, nom: `${NOMS_IMPOTS[id]} : ${id === 'impotRevenu' ? `${b < a ? 'baisse' : 'hausse'} de ${taux(Math.abs(1 - b / a) * 100)} %` : `taux porté de ${taux(a)} à ${taux(b)} %`}`, option: null };
  });
  return { impots, fermeture: Math.max(0, fermes(apres) - fermes(avant)), miMandat: miMandat?.resume.match(/Les (?:démocrates|républicains) [^.]*\./)?.[0] ?? null };
}
