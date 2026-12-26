/**
 * Alternance (France et États-Unis) : ce qui se passe quand votre camp perd la présidentielle.
 *
 * En France, le gouvernement sortant démissionne, le nouveau président nomme
 * un Premier ministre de son camp et dissout l'Assemblée. Les législatives qui
 * suivent lui donnent une majorité, absolue ou relative (en 1988 et en 2022).
 * Aux États-Unis, le nouveau président prête serment le 20 janvier, face à un
 * Congrès élu le même jour que lui (voir alternanceUS.js). Le joueur choisit la suite :
 *  - la relève : il prend la tête de la nouvelle majorité, avec d'autres
 *    alliés et un autre programme, dans le pays tel qu'il l'a laissé ;
 *  - l'opposition : le nouveau gouvernement applique son programme jusqu'à la
 *    présidentielle suivante, qui dira si le camp du joueur revient ;
 *  - le départ : la partie s'arrête (quitterLePouvoir) ;
 *  - en mode Facile ou en bac à sable, rester en poste.
 *
 * Fonctions pures, appelées entre deux tours : le calcul d'un tour ne change pas.
 */
import { creerAleatoire } from './aleatoire.js';
import { borner } from '../model/outils.js';
import { enMonnaie } from './accord.js';
import { PARTIS } from '../data/partis.js';
import { libelleTrimestre } from './calendrier.js';
import { CAMPS, COALITIONS, PARTIS_AMERICAINS, campDe, familleCamp, posturesCoalition, engagementsCamp, partiPresident, partiAdverse } from './camps.js';
import { ACCUEIL_COALITION } from '../data/camps.js';
import { siegesLegislativesFrance, legislativesFrance } from './elections.js';
import { apresLegislatives, reformesSoutenues } from './institutions.js';
import { intentions as intentionsCourantes } from './opinion.js';
import { calculerPositions, majSatisfactions, voterTexte } from './politique.js';
import { objectifProgramme, cloturerObjectifs } from './objectifs.js';
import { reformesDisponibles, trouverReforme } from './reformes.js';
import { editionPassation } from './presse.js';
import { calculerScore } from './score.js';
import { opinionNeuve, solderEngagements, trimestrePrecedent, trimestresEntre } from './passation.js';
import { decisionsAmericaines, faitsAmericains, forcesAuCongres, installerPresident, marquerPresidentielleAmericaine, presidentielleAmericaine } from './alternanceUS.js';

/**
 * Popularité d'un exécutif qui s'installe, et niveau vers lequel elle retombe
 * (hypothèses de jeu). Les premiers baromètres Ifop ont donné 65 % à Nicolas
 * Sarkozy (2007) et 61 % à François Hollande (2012) ; le pays est plus divisé,
 * et chaque état de grâce a été plus court que le précédent.
 */
export const POPULARITE_INSTALLATION = 45;
export const POPULARITE_ANCRAGE = 33;
/** Popularité d'un exécutif sortant avec laquelle la présidentielle suivante serait un duel serré (calée par simulation). */
export const POPULARITE_SORTANT = 30;

const americaine = (e) => e?.pays === 'etatsUnis';
/** Dernière présidentielle, vue du camp au pouvoir : { annee, part, victoire, traitee }. */
const derniere = (e) => (americaine(e) ? presidentielleAmericaine(e) : e.politique?.presidentielles?.at(-1) ?? null);
/** Le joueur a choisi : cette présidentielle ne posera plus la question. */
function marquerTraitee(e) {
  if (americaine(e)) marquerPresidentielleAmericaine(e);
  else if (e.politique?.presidentielles?.length) e.politique.presidentielles.at(-1).traitee = true;
}
/** Premier trimestre du nouveau pouvoir : l'été en France, le 20 janvier aux États-Unis. */
const entreeEnFonctions = (e, annee) => (americaine(e) ? { annee: annee + 1, t: 1 } : { annee, t: 3 });
/** Camp (ou parti américain) d'après son identifiant, camp au pouvoir, et camp que joue le joueur, même quand un autre gouverne. */
export const campNomme = (e, id) => (americaine(e) ? PARTIS_AMERICAINS : CAMPS)[id];
const campAuPouvoir = (e) => (americaine(e) ? partiPresident(e) : campDe(e));
export const campDuJoueur = (e) => (e.opposition ? campNomme(e, e.opposition.camp) : campAuPouvoir(e));

/** Camps qui peuvent former la nouvelle majorité, le mieux placé d'abord. */
function campsDeReleve(e) {
  if (e.opposition) return [campAuPouvoir(e)];
  if (americaine(e)) return [partiAdverse(e)];
  if (familleCamp(e) !== 'RN') return [CAMPS.RN];
  const i = intentionsCourantes(e);
  return [CAMPS.DR, CAMPS.EPR, CAMPS.SOC].sort((a, b) => (i[b.famille] ?? 0) - (i[a.famille] ?? 0));
}

/**
 * Législatives tenues dans la foulée d'une présidentielle, sans aléa. L'élan du vainqueur est celui d'une victoire de
 * votre camp (8 points, plus l'avance du second tour), augmenté si besoin pour que son camp arrive en tête : c'est
 * arrivé à tous les présidents qui ont voté dans la foulée depuis 1981, même sans majorité absolue (1988, 2022).
 */
function legislativesAttendues(e, camp, part) {
  let elan = 8 + 0.8 * (part - 50);
  for (;;) {
    const i = intentionsCourantes(e);
    i[camp.famille] = (i[camp.famille] ?? 0) + elan;
    const { blocs } = siegesLegislativesFrance(e, i);
    const sieges = camp.blocs.reduce((s, b) => s + (blocs[b] ?? 0), 0);
    const rival = Math.max(...Object.entries(blocs).filter(([b]) => !camp.blocs.includes(b)).map(([, n]) => n));
    if (sieges > rival + 10 || elan >= 30) return { sieges, elan };
    elan += 1.5;
  }
}

/** Le nouveau président peut-il dissoudre ? (article 12 : pas dans l'année qui suit une dissolution) */
const peutDissoudre = (e) => trimestresEntre(e.politique.derniereDissolution, e.trimestre) > 4;

/** Ce que pèserait un camp au pouvoir : { camp, coalition, sieges } (et `senat` aux États-Unis, où le Congrès est déjà élu). */
function forces(e, camp, part) {
  if (americaine(e)) return forcesAuCongres(e, camp);
  const sieges = e.opposition ? camp.groupesMajorite.reduce((s, id) => s + (e.politique.groupes.find((g) => g.id === id)?.sieges ?? 0), 0) : legislativesAttendues(e, camp, part).sieges;
  return { camp, coalition: COALITIONS[camp.coalition], sieges };
}

/**
 * Suites possibles après une présidentielle perdue ; null quand il n'y a rien à choisir.
 * @returns {{ annee, part, partVainqueur, camp, enOpposition, releves, prochaine, peutRester, dissolution } | null}
 */
export function alternancePossible(e) {
  // Hors de ces deux pays, ou dans un mandat américain joué seul (sans horizon 2050), une défaite n'a pas de suite
  if (e?.pays !== 'france' && !(americaine(e) && e.horizon)) return null;
  const p = derniere(e);
  if (!p || e.tour > e.nbTours) return null;
  if (e.opposition) {
    if (!e.opposition.attente) return null;
  } else {
    if (p.victoire || p.traitee || trimestresEntre(entreeEnFonctions(e, p.annee), e.trimestre) !== 0) return null;
    if (e.termine && e.issue?.type !== 'defaite') return null;
  }
  const enOpposition = !!e.opposition;
  const part = enOpposition ? 100 - p.part : p.part;
  const prochaine = (e.statique.calendrier.echeances ?? []).find((x) => x.type === 'presidentielle' && x.annee > p.annee);
  return {
    annee: p.annee, part, partVainqueur: 100 - part, camp: campDuJoueur(e), enOpposition,
    releves: campsDeReleve(e).map((c) => forces(e, c, 100 - part)),
    majorite: e.politique.majorite,
    dissolution: !americaine(e) && peutDissoudre(e),
    prochaine: prochaine && e.tour + trimestresEntre(e.trimestre, prochaine) <= e.nbTours ? prochaine.annee : null,
    peutRester: !enOpposition && !e.termine,
  };
}

/** Photographie de ce que laisse l'équipe sortante, comparé à ce qu'elle avait trouvé. */
export function heritage(e) {
  const depuis = e.alternances?.at(-1)?.tour ?? 0;
  const debut = [...e.historique].reverse().find((h) => h.tour <= depuis) ?? e.historique[0];
  const fin = e.historique.at(-1);
  const lire = (h) => ({ trimestre: h.trimestre, croissance: h.croissanceA, chomage: h.chomage, inflation: h.inflation, deficit: h.deficit, dette: h.dette, popularite: h.popularite });
  return { debut: lire(debut), fin: lire(fin), reformes: (e.reformes?.historique ?? []).filter((r) => r.tour > depuis).length };
}

/** Le pouvoir change de main : camp, coalition, Assemblée, opinion, institutions, presse. Modifie `e`. */
function installer(e, campId, part) {
  if (americaine(e)) return installerPresident(e, campId, part);
  const pol = e.politique;
  const alea = creerAleatoire(((e.graine ?? 1) ^ Math.imul(e.tour + 17, 0x5bd1e995)) >>> 0);
  const ancien = campDe(e);
  const camp = CAMPS[campId];
  const annee = derniere(e).annee;
  // La journée appartient encore au trimestre de l'élection
  const { trimestre, tour } = e;
  e.trimestre = trimestrePrecedent(trimestre);
  e.tour = tour - 1;

  // 1. Le nouveau camp, ses alliés, son programme
  pol.presidentielles = [...pol.presidentielles.slice(0, -1), { ...derniere(e), annee, part, victoire: true, alternance: true }];
  pol.camp = camp.id;
  pol.engagements = engagementsCamp(camp);
  pol.cohabitation = false;
  const postures = posturesCoalition(camp.coalition);
  const seuils = COALITIONS[camp.coalition].seuils;
  for (const g of pol.groupes) {
    g.posture = postures[g.id] ?? g.posture;
    g.postureInitiale = g.posture;
    g.seuilCensure = seuils[g.id] ?? PARTIS.france.find((p) => p.id === g.id)?.seuilCensure;
    g.concessions = 0;
  }
  if (pol.premierMinistre) pol.premierMinistre = { profil: 'camp', depuis: tour };
  pol.nominations = 0;
  const x = e.institutions;
  if (x) { x.cohabitation = null; x.entente = 70; x.demissions = 0; x.navettes = []; x.senat.relation = 50; }
  const qui = e.role === 'president' ? `Un président issu ${camp.issu}` : `Un Premier ministre issu ${camp.issu}`;
  e.statique.chefGouvernement = { ...e.statique.chefGouvernement, nomActuel: `${qui} (alternance de ${annee})` };

  // 2. Législatives : le nouveau président dissout l'Assemblée. Un président qui vient d'être élu n'a jamais
  //    perdu ces élections sous la Ve République : un tirage qui donnerait la majorité à ses adversaires est rejoué.
  let legislatives = null;
  if (peutDissoudre({ ...e, trimestre })) {
    const journal = e.journal.length;
    const passees = e.elections.historique.length;
    const sieges = pol.groupes.map((g) => g.sieges);
    const { elan } = legislativesAttendues(e, camp, part);
    for (let essai = 0; essai < 8; essai++) {
      legislatives = legislativesFrance(e, alea, elan);
      const role = e.role;
      e.role = 'chef_gouvernement'; // seulement pour savoir si une majorité opposée s'est formée
      const perdues = !!apresLegislatives(e).defaite;
      e.role = role;
      if (!perdues) break;
      pol.groupes.forEach((g, i) => { g.sieges = sieges[i]; });
      e.journal.length = journal;
      e.elections.historique.length = passees;
    }
    pol.derniereDissolution = { ...e.trimestre };
  }

  // 3. Opinion : état de grâce, et un jugement qui repart de la situation trouvée en arrivant
  const accueil = ACCUEIL_COALITION[camp.coalition];
  opinionNeuve(e, (id) => accueil.social[id] ?? 0, { installation: POPULARITE_INSTALLATION, ancrage: POPULARITE_ANCRAGE });
  e.opinion.intentions[camp.famille] = (e.opinion.intentions[camp.famille] ?? 0) + 3;

  // 4. Marchés : l'accueil du nouveau gouvernement remplace celui de l'ancien
  const avant = ACCUEIL_COALITION[ancien.coalition].marches;
  e.finances.credibilite = borner((e.finances.credibilite ?? 0) + accueil.marches.credibilite - avant.credibilite, -1, 1);
  pol.chocInstabilite = Math.max(0, accueil.marches.instabilite);
  pol.graceJusqua = tour + 1;

  // 5. Prochaine présidentielle : un duel serré, jugé sur l'évolution du pays à partir d'aujourd'hui
  pol.presidentielle = {
    ...pol.presidentielle, partCamp: 48, tenue: false,
    reference: { popularite: POPULARITE_SORTANT, croissance: e.macro.croissanceAnnuelle, chomage: e.macro.chomage, inflation: e.macro.inflation, cohesion: e.social.cohesion },
  };

  // 6. Promesses et objectif de programme : ceux de l'ancienne équipe s'arrêtent ici
  solderEngagements(e);

  calculerPositions(e);
  majSatisfactions(e);
  e.macro.instabilitePolitique = borner(0.2 + 0.5 * Math.max(0, (pol.siegesCenseurs ?? 0) - 240) / 50 + accueil.marches.instabilite, 0, 1);
  const groupes = camp.groupesMajorite.reduce((s, id) => s + (pol.groupes.find((g) => g.id === id)?.sieges ?? 0), 0);
  e.journal.push({
    tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique',
    texte: `Alternance : ${camp.nom} arrive au pouvoir avec ${part.toFixed(1).replace('.', ',')} % au second tour. ${legislatives ? `Le nouveau président dissout l'Assemblée ; ses alliés y comptent ${groupes} sièges sur ${pol.sieges} (majorité absolue : ${pol.majorite}).` : 'L\'Assemblée ne peut pas être dissoute une seconde fois dans l\'année (article 12) : il gouverne avec celle en place.'}`,
  });
  e.trimestre = trimestre;
  e.tour = tour;
  const programme = objectifProgramme(e, tour + 19);
  if (programme) e.objectifs.push(programme);
  editionPassation(e, { camp, ancien, part, legislatives, groupes });
  return { groupes, legislatives };
}

/** La partie arrêtée par la défaite repart. */
function reprendrePartie(e) {
  e.termine = false;
  e.issue = null;
  e.score = null;
  e.defaiteBacASable = null;
  for (const o of e.objectifs) if (!o.echeanceTour || o.echeanceTour >= e.tour) o.statut = 'en_cours';
  if (e.resultatsTour?.alertes) e.resultatsTour.alertes = e.resultatsTour.alertes.filter((a) => a.type !== 'defaite_evitee');
  e.journal = e.journal.filter((j) => !(j.tour === e.tour - 1 && j.type === 'alerte' && /bac à sable : la partie continue/.test(j.texte)));
}

const noter = (e, x) => { e.alternances = [...(e.alternances ?? []), x]; };

/**
 * La relève : le joueur prend la tête de la nouvelle majorité.
 * @param {string} campId l'un des camps proposés par alternancePossible (le premier par défaut)
 */
export function prendreLaReleve(etat, campId) {
  const choix = alternancePossible(etat);
  if (!choix) return etat;
  const camp = choix.releves.find((r) => r.camp.id === campId)?.camp ?? choix.releves[0].camp;
  const e = structuredClone(etat);
  const bilan = heritage(e);
  reprendrePartie(e);
  if (choix.enOpposition) {
    // Le camp au pouvoir est déjà installé : le joueur le rejoint
    delete e.opposition;
    noter(e, { type: 'releve', tour: e.tour, annee: choix.annee, de: choix.camp.id, vers: camp.id, part: choix.part, bilan });
    return e;
  }
  const { groupes } = installer(e, camp.id, choix.partVainqueur);
  noter(e, { type: 'releve', tour: e.tour, annee: choix.annee, de: choix.camp.id, vers: camp.id, part: choix.part, sieges: groupes, bilan });
  return e;
}

/** En mode Facile ou en bac à sable : le joueur garde son poste (en France, en cohabitation avec le nouveau président). */
export function resterEnPoste(etat) {
  const choix = alternancePossible(etat);
  if (!choix?.peutRester) return etat;
  const e = structuredClone(etat);
  marquerTraitee(e);
  return e;
}

/** Quitter le pouvoir de soi-même, ou s'en tenir à la défaite : la partie est close. */
export function quitterLePouvoir(etat) {
  const e = structuredClone(etat);
  marquerTraitee(e);
  if (e.opposition) e.opposition.attente = false;
  if (e.termine) return e;
  e.termine = true;
  e.issue = { type: 'retrait', texte: `Vous quittez le pouvoir en ${e.trimestre.annee}, de votre plein gré.` };
  cloturerObjectifs(e);
  e.score = calculerScore(e);
  return e;
}

// ---------------------------------------------------------------------------
// L'opposition
// ---------------------------------------------------------------------------

/** Déficit au-delà duquel un gouvernement renonce aux mesures coûteuses, et celui qui le pousse à économiser (% du PIB). */
const DEFICIT_PLAFOND = 6;
const DEFICIT_RIGUEUR = 5;
/** Postes touchés par le « rabot » budgétaire : ni pensions, ni prestations, ni santé, ni missions régaliennes. */
const POSTES_RABOT = ['travailEmploi', 'education', 'recherche', 'affairesEtrangeres', 'ecologieEnergie', 'transports', 'agriculture', 'logement', 'culture', 'economieFinances'];

/**
 * Décisions d'un gouvernement que le joueur ne dirige pas. Mêmes règles pour
 * tous les camps : une mesure par tour, celles de son programme d'abord, puis
 * celles que son groupe soutient le plus ; il la reporte si elle creuse un
 * déficit déjà trop élevé, use du 49.3 une fois par an au plus, et rabote les
 * crédits chaque automne tant que le déficit dépasse 5 % du PIB.
 */
function decisionsDuGouvernement(e, suivi, chiffrer) {
  const d = {};
  const pib = e.macro.pibNominal;
  if (e.trimestre.t >= 3 && e.finances.deficitRatio > DEFICIT_RIGUEUR && suivi.rabot < 6) {
    suivi.rabot += 1.5;
    d.budget = Object.fromEntries(POSTES_RABOT.filter((p) => e.budget[p]).map((p) => [p, (e.budget[p].variationVolume ?? 0) - 1.5]));
  }
  const dispo = new Map(reformesDisponibles(e).map((r) => [r.id, r]));
  const programme = (e.politique.engagements?.mesures ?? []).map((m) => ({ id: m.reforme, option: m.option, promise: true }));
  const pistes = [...programme, ...reformesSoutenues(e, campDe(e).id)]
    .filter((m) => dispo.get(m.id)?.disponible && dispo.get(m.id).active !== m.option && !suivi.tentees.has(m.id)).slice(0, 5);
  for (const m of pistes) {
    const def = dispo.get(m.id);
    if (def.majoriteRenforcee) { suivi.tentees.add(m.id); suivi.bloquees.set(m.id, def.nom); continue; }
    if (!suivi.couts.has(m.id)) suivi.couts.set(m.id, chiffrer(e, m.id, m.option));
    const cout = -suivi.couts.get(m.id) / pib * 100;
    if (cout > 0.05 && e.finances.deficitRatio + cout > DEFICIT_PLAFOND) { if (m.promise) suivi.reportees.set(m.id, def.nom); continue; }
    const vote = !def.vote || voterTexte(e, [{ id: m.id, option: m.option }]).adopte;
    const force = !vote && m.promise && e.trimestre.annee !== suivi.annee493;
    if (!vote && !force) continue;
    if (force) suivi.annee493 = e.trimestre.annee;
    suivi.tentees.add(m.id);
    suivi.reportees.delete(m.id);
    return { ...d, reformes: [{ id: m.id, option: m.option }], procedureReformes: force ? '49.3' : 'vote' };
  }
  return d;
}

/** Un texte écrit pour le joueur au pouvoir n'a pas de sens pour celui qui n'y est pas. */
const pourLeJoueur = (texte) => /\b(vous|votre|vos)\b/i.test(texte) || /bac à sable/.test(texte);
const vuDeLOpposition = (texte) => texte.replace(/\bde votre camp\b/g, 'du camp au pouvoir').replace(/\b([Vv])otre camp\b/g, (_, v) => (v === 'V' ? 'Le camp au pouvoir' : 'le camp au pouvoir')).replace(/\bvos textes\b/g, 'les textes du président');

/** Une d'une période d'opposition : le premier sujet qui ne s'adresse pas à un joueur au pouvoir. */
function uneDeLOpposition(e) {
  const titres = (e.presse?.editions?.at(-1)?.sujets ?? []).filter((x) => !/^(agenda|sondage|election-)/.test(x.id)).map((x) => vuDeLOpposition(x.titre));
  return titres.find((t) => !pourLeJoueur(t)) ?? null;
}

/** Une loi fiscale entre au journal à sa date, avant les faits des trimestres suivants. */
function noterImpots(e, avant, impots) {
  const i = e.journal.findIndex((j) => j.tour > avant.tour);
  e.journal.splice(i < 0 ? e.journal.length : i, 0, { tour: avant.tour, trimestre: libelleTrimestre(avant.trimestre), type: 'reforme', texte: `Loi fiscale adoptée. ${impots.map((x) => x.nom).join(' ; ')}.` });
}

/** Réforme adoptée, avec son nom et celui de l'option retenue. */
function reformeAdoptee(e, { id, option }) {
  const def = trouverReforme(id, e.pays);
  return enMonnaie(e, { id, nom: def?.nom ?? id, option: def?.options.find((o) => o.id === option)?.nom ?? null });
}

/**
 * L'opposition : le nouveau gouvernement applique son programme jusqu'à la
 * présidentielle suivante. Si son camp la perd, celui du joueur revient ;
 * sinon `alternancePossible` propose de nouveau un choix.
 * @param {(etat, decisions) => object} jouer jouerTour
 * @param {(etat, id, option) => number} chiffrer effet d'une réforme sur le solde public après un an, en milliards
 */
export function passerDansLOpposition(etat, jouer, chiffrer) {
  const choix = alternancePossible(etat);
  if (!choix?.prochaine) return etat;
  let e = structuredClone(etat);
  const bilan = heritage(e);
  const depart = e.trimestre;
  const joueur = choix.camp.id;
  reprendrePartie(e);
  if (!choix.enOpposition) installer(e, choix.releves[0].camp.id, choix.partVainqueur);
  const gouvernement = campAuPouvoir(e).id;
  e.opposition = { camp: joueur, depuis: e.opposition?.depuis ?? e.tour, attente: false };

  // Le pays continue sans le joueur : ses succès, le mode de la partie et le décompte de ses gouvernements sont mis de côté.
  // Les objectifs qui tombent pendant l'absence s'arrêtent avec le mandat perdu
  const { bacASable, succes } = e;
  const renverses = e.politique.gouvernementsRenverses ?? 0;
  const fermetures = e.politique.shutdowns;
  const retourPrevu = e.tour + trimestresEntre(e.trimestre, entreeEnFonctions(e, choix.prochaine));
  e.objectifs = e.objectifs.filter((o) => o.statut !== 'en_cours' || !o.echeanceTour || o.echeanceTour >= retourPrevu);
  const debut = { tour: e.tour, journal: e.journal.length, elections: e.elections.historique.length, unes: e.presse?.unes?.length ?? 0 };
  const suivi = { tentees: new Set(), couts: new Map(), reportees: new Map(), bloquees: new Map(), rabot: 0, annee493: null };
  const etapes = [];
  e.bacASable = true;
  while (!e.termine && derniere(e).annee < choix.prochaine) {
    const avant = e;
    e = jouer(e, (americaine(e) ? decisionsAmericaines : decisionsDuGouvernement)(e, suivi, chiffrer));
    const h = e.historique.at(-1);
    const { impots = [], ...faits } = americaine(e) ? faitsAmericains(avant, e) : {};
    if (impots.length) noterImpots(e, avant, impots);
    etapes.push({
      trimestre: libelleTrimestre(avant.trimestre), annee: avant.trimestre.annee, tour: avant.tour,
      reformes: [...impots, ...e.reformes.historique.slice(avant.reformes.historique.length).map((r) => reformeAdoptee(e, r))],
      chomage: h.chomage, deficit: h.deficit, dette: h.dette, inflation: h.inflation, croissance: h.croissanceA, popularite: h.popularite,
      une: uneDeLOpposition(e), censure: (e.politique.gouvernementsRenverses ?? 0) > (avant.politique.gouvernementsRenverses ?? 0),
      ...faits,
    });
  }
  e.bacASable = bacASable;
  e.succes = succes;
  e.politique.gouvernementsRenverses = renverses;
  if (fermetures) { e.politique.shutdowns = fermetures; e.politique.shutdown = null; }
  e.termine = false;
  e.issue = null;
  e.score = null;
  e.defaiteBacASable = null;
  const p = derniere(e);
  const partJoueur = 100 - p.part;
  const retour = !p.victoire;
  const pc = (x) => `${x.toFixed(1).replace('.', ',')} % ${americaine(e) ? 'du vote des deux grands partis' : 'au second tour'}`;
  const verdict = retour ? `Présidentielle : votre camp l'emporte avec ${pc(partJoueur)}, après ${p.annee - choix.annee} ans d'opposition.` : `Présidentielle : le camp au pouvoir l'emporte avec ${pc(p.part)}. Votre camp reste dans l'opposition.`;
  e.journal = [
    ...e.journal.slice(0, debut.journal),
    ...e.journal.slice(debut.journal).map((j) => (j.type === 'election' && /^(Présidentielle|Élection présidentielle) :/.test(j.texte) ? { ...j, texte: verdict } : { ...j, texte: vuDeLOpposition(j.texte) }))
      .filter((j) => j.texte === verdict || !pourLeJoueur(j.texte)),
  ];
  e.elections.historique = e.elections.historique.map((r, i) => (i < debut.elections ? r : { ...r, victoireCamp: null, opposition: true, resume: vuDeLOpposition(r.resume), resultats: r.resultats?.map((x) => ({ ...x, nom: x.nom.replace(' (votre camp)', '') })) }));
  if (e.presse) e.presse.unes = e.presse.unes.filter((u, i) => i < debut.unes || !pourLeJoueur(u.titre ?? ''));

  noter(e, {
    type: 'opposition', tour: e.tour, annee: p.annee, depuis: choix.annee, de: joueur, gouvernement, part: choix.part, partRetour: partJoueur, retour, bilan, etapes,
    reportees: [...suivi.reportees.values()], bloquees: [...suivi.bloquees.values()],
    debut: libelleTrimestre(depart), fin: libelleTrimestre(trimestrePrecedent(e.trimestre)),
  });
  if (retour) {
    delete e.opposition;
    if (e.presse) e.presse.editions = e.presse.editions.filter((x) => x.tour < debut.tour); // elles s'adressaient à l'ancien pouvoir
    installer(e, joueur, partJoueur);
  } else {
    e.opposition.attente = true;
  }
  return e;
}

/** Récit des années d'opposition qui viennent de passer, tant que le joueur ne l'a pas lu. */
export const recitOpposition = (e) => {
  const a = e?.alternances?.at(-1);
  return a?.type === 'opposition' && !a.lu ? a : null;
};
/** Le récit est lu : la partie reprend, ou le joueur choisit de nouveau. */
export const recitLu = (etat) => (recitOpposition(etat) ? { ...etat, alternances: [...etat.alternances.slice(0, -1), { ...etat.alternances.at(-1), lu: true }] } : etat);
