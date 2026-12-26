/**
 * Camp politique du joueur (France) : application au démarrage de la partie
 * et accès pour les autres modules (opinion, élections, institutions,
 * presse, objectifs, suggestions).
 *
 * Les anciennes sauvegardes n'ont pas de camp : elles jouent le camp par
 * défaut (Renaissance, situation réelle), ce qui reproduit exactement le
 * comportement d'avant.
 */
import { CAMPS, CAMP_DEFAUT, COALITIONS, ACCUEIL_COALITION, ORIENTATIONS, COHABITATION_CENTRE, PARTIS_AMERICAINS } from '../data/camps.js';
import { PARTIS, SONDAGES_DEPART } from '../data/partis.js';
import { PROGRAMMES } from '../data/programmes.js';
import { trouverReforme } from './reformes.js';
import { libelleTrimestre } from './calendrier.js';
import { borner } from '../model/outils.js';

export { CAMPS, CAMP_DEFAUT, COALITIONS, ORIENTATIONS, PARTIS_AMERICAINS };

/** Camp du joueur : null hors de France ; le camp par défaut pour les anciennes sauvegardes. */
export function campDe(e) {
  if (e?.pays && e.pays !== 'france') return null;
  return CAMPS[e?.politique?.camp] ?? CAMPS[CAMP_DEFAUT];
}

/** États-Unis : le parti qui occupe la Maison-Blanche (républicain au départ), et le parti adverse. */
export const partiPresident = (e) => PARTIS_AMERICAINS[e?.politique?.partiPresident] ?? PARTIS_AMERICAINS.REP;
export const partiAdverse = (e) => (partiPresident(e).id === 'REP' ? PARTIS_AMERICAINS.DEM : PARTIS_AMERICAINS.REP);

/** Identifiant de camp valide (le camp par défaut sinon). */
export function campValide(id) {
  return CAMPS[id] ? id : CAMP_DEFAUT;
}

/** Noms courts des familles d'électeurs, pour les textes de résultats. */
export const FAMILLES_COURT = { centre: 'bloc central', RN: 'RN et alliés', LR: 'droite (LR)', gauche: 'gauche sociale-démocrate', LFI: 'gauche radicale (LFI, PCF)', ecolos: 'écologistes', autres: 'divers' };

/** Famille d'électeurs du camp dans le baromètre (« centre » par défaut). */
export function familleCamp(e) {
  return campDe(e)?.famille ?? 'centre';
}

/** Coalition gouvernementale du camp. */
export function coalitionDe(e) {
  const c = campDe(e);
  return c ? COALITIONS[c.coalition] : null;
}

/** Le camp reproduit-il la configuration réelle de l'Assemblée (bloc central) ? */
export function coalitionReelle(e) {
  return (campDe(e)?.coalition ?? 'centrale') === 'centrale';
}

/** Postures de tous les groupes dans une coalition (les positions réelles pour le bloc central). */
export function posturesCoalition(id) {
  const c = COALITIONS[id];
  if (c?.postures) return { ...c.postures };
  return Object.fromEntries(PARTIS.france.map((p) => [p.id, p.posture]));
}

/** Programme de référence du camp (le premier de sa liste). */
export function programmeCamp(e) {
  const c = campDe(e);
  return c ? PROGRAMMES.find((p) => p.id === c.programmes[0]) ?? null : null;
}

/** Programmes du camp (pour les mettre en avant). */
export function programmesCamp(campOuPartie) {
  const c = typeof campOuPartie === 'string' ? CAMPS[campOuPartie] : campDe(campOuPartie);
  return c ? c.programmes.map((id) => PROGRAMMES.find((p) => p.id === id)).filter(Boolean) : [];
}

/** Mesures d'un programme qui existent dans le catalogue (France). */
function mesuresValides(programme) {
  return (programme?.mesures ?? []).filter((m) => {
    const def = trouverReforme(m.reforme, 'france');
    return def && (def.pays === 'tous' || def.pays.includes('france')) && def.options.some((o) => o.id === m.option);
  }).map((m) => ({ reforme: m.reforme, option: m.option }));
}

/** Engagements d'un camp : les mesures de son programme de référence que le jeu connaît. */
export function engagementsCamp(camp) {
  const prog = PROGRAMMES.find((p) => p.id === camp.programmes[0]);
  return { programme: prog?.id ?? null, nom: prog?.nom ?? null, mesures: mesuresValides(prog) };
}

/** Mesures du programme de référence déjà en vigueur (avec la bonne option). */
export function mesuresProgrammeEnVigueur(e) {
  const eng = e.politique?.engagements;
  if (!eng?.mesures?.length) return 0;
  const actives = e.reformes?.actives ?? [];
  return eng.mesures.filter((m) => actives.some((a) => a.id === m.reforme && a.option === m.option)).length;
}

/** Blocs de l'Assemblée et groupe proche de l'Élysée selon le camp. */
export const BLOCS_ASSEMBLEE = { RN: ['RN', 'UDR'], gauche: ['SOC', 'LFI', 'ECOS', 'GDR'], centre: ['EPR', 'DEM', 'HOR', 'DR'] };

/** Groupes comptés pour une majorité absolue de votre camp. */
export function groupesCamp(e) {
  return campDe(e)?.groupesMajorite ?? ['EPR', 'DEM', 'HOR'];
}

/** Blocs adverses qui, majoritaires à l'Assemblée, imposent une cohabitation. */
export function blocsOpposes(e) {
  const opposes = campDe(e)?.opposes ?? ['RN', 'gauche'];
  return Object.fromEntries(opposes.map((b) => [b, BLOCS_ASSEMBLEE[b]]));
}

/** Gouvernement de cohabitation d'un bloc (le bloc central n'est pas dans les données réelles). */
export function cohabitationDuBloc(bloc, donnees) {
  return donnees?.[bloc] ?? (bloc === 'centre' ? COHABITATION_CENTRE : null);
}

/** Adversaire au second tour de la présidentielle. */
export function adversairePresidentielle(e) {
  return familleCamp(e) === 'RN'
    ? { nom: 'le candidat soutenu par le « front républicain »', vainqueur: 'le candidat soutenu par le « front républicain »', face: 'au candidat soutenu par le « front républicain »', court: 'le front républicain' }
    : { nom: 'le RN', vainqueur: 'le Rassemblement national', face: 'au RN', court: 'le RN' };
}

/** Groupe dont les vues guident l'Élysée : Emmanuel Macron (EPR) jusqu'à la présidentielle, puis votre camp. */
export function groupeElysee(e) {
  if (e.role !== 'president' && !(e.politique?.presidentielles ?? []).length) return 'EPR';
  return campDe(e)?.id ?? 'EPR';
}

/** Entente de départ entre l'Élysée et Matignon (nouveau gouvernement de votre camp). */
export function ententeDepart(e) {
  if (e.role === 'president' || (e.politique?.presidentielles ?? []).length) return 70;
  return campDe(e)?.entente ?? 70;
}

/** Niveau habituel de l'entente, hors cohabitation. */
export function ententeHabituelle(e) {
  if (e.role === 'president' || (e.politique?.presidentielles ?? []).length) return 60;
  return campDe(e)?.ententeCible ?? 60;
}

/** Décalage de l'attitude de départ des titres de presse selon la coalition au pouvoir. */
export function decalagePresse(e) {
  const c = campDe(e);
  return c ? ACCUEIL_COALITION[c.coalition]?.presse ?? {} : {};
}

/** Sièges de départ des groupes (données sourcées, ou estimations du jeu). */
function siegesDepart(donnees) {
  const sources = donnees?.politique?.assemblee_nationale?.groupes ?? [];
  return Object.fromEntries(PARTIS.france.map((p) => [p.id, p.siegesEstimes ?? sources.find((g) => g.id === p.id)?.sieges ?? 0]));
}

/**
 * Aperçu d'un camp avant la partie (écran d'accueil) : qui gouverne, qui
 * arbitre la censure, combien de voix la censure réunit au départ.
 */
export function apercuCamp(campId, donnees) {
  const camp = CAMPS[campValide(campId)];
  const coal = COALITIONS[camp.coalition];
  const postures = posturesCoalition(camp.coalition);
  const sieges = siegesDepart(donnees);
  const total = Object.values(sieges).reduce((s, x) => s + x, 0);
  const majorite = Math.floor(total / 2) + 1;
  const parPosture = (p) => PARTIS.france.filter((g) => postures[g.id] === p).map((g) => ({ id: g.id, nom: g.nom, sieges: sieges[g.id] }));
  const somme = (l) => l.reduce((s, g) => s + g.sieges, 0);
  const gouvernement = parPosture('gouvernement');
  const soutien = parPosture('soutien');
  const pivots = parPosture('pivot');
  const opposition = parPosture('opposition');
  const censure = somme(opposition);
  const manque = majorite - censure;
  // Groupes qui, à eux seuls, feraient basculer la censure
  const basculeurs = [...pivots, ...soutien].filter((g) => g.sieges >= manque).sort((a, b) => b.sieges - a.sieges);
  return {
    camp, coalition: coal, majorite, total,
    gouvernement: { groupes: gouvernement, sieges: somme(gouvernement) },
    soutien: { groupes: soutien, sieges: somme(soutien) },
    pivots: { groupes: pivots, sieges: somme(pivots) },
    opposition: { groupes: opposition, sieges: censure },
    censure, manque, basculeurs,
    programmes: programmesCamp(camp.id),
    // Second tour de la présidentielle 2027 : point de départ et adversaire
    partDepart: camp.partCamp ?? SONDAGES_DEPART.france.presidentielle2ndTour.camp,
    adversaire: adversairePresidentielle({ pays: 'france', politique: { camp: camp.id } }),
    accueil: ACCUEIL_COALITION[camp.coalition],
  };
}

/**
 * Applique le camp choisi au démarrage (après initialiserPolitique et le
 * choix du rôle, avant l'opinion et les institutions). Le camp par défaut ne
 * change rien à la partie : seules ses données de suivi sont enregistrées.
 * @returns {boolean} vrai si la configuration politique a changé (positions et satisfactions à recalculer)
 */
export function appliquerCamp(e, campId) {
  if (e.pays !== 'france') return false;
  const camp = CAMPS[campValide(campId)];
  const pol = e.politique;
  pol.camp = camp.id;
  pol.engagements = engagementsCamp(camp);
  if (camp.id === CAMP_DEFAUT) return false;

  const president = e.role === 'president';
  if (president) {
    e.statique.chefGouvernement = { ...e.statique.chefGouvernement, nomActuel: `Un président issu ${camp.issu} (scénario fictif, mandat jusqu'en mai 2027)` };
  } else {
    e.statique.chefGouvernement = { ...e.statique.chefGouvernement, nomActuel: `Un Premier ministre issu ${camp.issu} (scénario fictif)` };
  }
  const coal = COALITIONS[camp.coalition];
  let change = false;
  if (coal.postures) {
    for (const g of pol.groupes) {
      const p = coal.postures[g.id];
      if (p) { g.posture = p; g.postureInitiale = p; }
      if (coal.seuils[g.id] !== undefined) g.seuilCensure = coal.seuils[g.id];
    }
    change = true;
  }
  if (camp.partCamp !== null && camp.partCamp !== undefined && pol.presidentielle) pol.presidentielle.partCamp = camp.partCamp;

  // Accueil de départ : groupes sociaux (niveau et ancrage), marchés
  const acc = ACCUEIL_COALITION[camp.coalition];
  if (acc && e.social?.groupes) {
    for (const [id, v] of Object.entries(acc.social)) {
      const g = e.social.groupes[id];
      if (!g) continue;
      g.popularite = borner(g.popularite + v, 2, 95);
      g.ancrage0 += v;
    }
    let pop = 0;
    for (const [id, g] of Object.entries(e.social.groupes)) pop += (e.statique.groupes[id]?.poids ?? 0) * g.popularite;
    e.social.popularite = pop;
  }
  if (acc?.marches) {
    e.finances.credibilite = borner((e.finances.credibilite ?? 0) + acc.marches.credibilite, -1, 1);
    pol.chocInstabilite = (pol.chocInstabilite ?? 0) + acc.marches.instabilite;
    if (acc.marches.instabilite) change = true;
  }

  const qui = president
    ? `vous êtes un président de la République issu ${camp.issu}, et votre Premier ministre vient de votre camp`
    : `le président de la République, Emmanuel Macron, nomme à Matignon un Premier ministre issu ${camp.issu} : vous`;
  e.journal.push({
    tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique',
    texte: `Scénario fictif : ${qui}. ${coal.resume} ${coal.arbitres} L'Assemblée reste celle élue en 2024 : seuls les soutiens changent.`,
  });
  return change;
}
