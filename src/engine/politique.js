/**
 * Vie politique et institutions.
 *
 * Chaque groupe parlementaire a une « satisfaction » vis-à-vis du
 * gouvernement : posture de départ + adéquation entre ses positions et la
 * politique menée (sur neuf axes) + popularité du gouvernement + concessions
 * obtenues. La satisfaction détermine les votes (pour, abstention, contre) et
 * la participation à une motion de censure.
 *
 * France (semi-présidentiel) : vote du budget au T4, 49.3 (sans limite pour
 * le budget, une fois par session pour un autre texte), motion de censure à
 * la majorité absolue, ordonnances budgétaires (art. 47), dissolution,
 * présidentielle d'avril 2027 suivie de législatives.
 * Allemagne (coalition) : accord de coalition, satisfaction du partenaire
 * (SPD), défections, Bundesrat pour les lois fiscales, majorité des deux
 * tiers pour réviser la Constitution, élection fédérale de 2029.
 * États-Unis (présidentiel) : le président ne dissout pas et ne peut pas être
 * renversé, mais il lui faut la Chambre (majorité simple) ET le Sénat
 * (60 voix pour vaincre l'obstruction, ou 51 par la « réconciliation »
 * budgétaire, une fois par exercice et hors Social Security), un budget voté
 * avant le 1er octobre (sinon shutdown) et le relèvement du plafond de la dette.
 */
import { PARTIS, SONDAGES_DEPART, ACCORD_COALITION } from '../data/partis.js';
import { exigeVote, reconciliable, trouverReforme } from './reformes.js';
import { borner } from '../model/outils.js';
import { dateEnLettres, ecartTrimestres, libelleTrimestre, prochainScrutin } from './calendrier.js';
import { legislativesFrance, electionsDuTrimestre } from './elections.js';
import { MODES, normaliserMode } from '../model/parametres.js';
import { projectionPresidentielle } from './objectifs.js';
import { etatDeGrace } from './opinion.js';
import { confianceParlementaire, effetParole, promesseEnCours } from './parole.js';
import { replanifier } from './horizon.js';
import { navette, revisionConstitutionnelle, voteSenatTexte, accordPresident, apresLegislatives, ENTENTE_PROFIL } from './institutions.js';
import { campDe, familleCamp, adversairePresidentielle, posturesCoalition, ententeDepart, COALITIONS, CAMP_DEFAUT, partiPresident, partiAdverse } from './camps.js';
import { enumeration, grandNombre, mot, surCent, voixEnClair } from './accord.js';
import { NOMS_PARTIS_ALLEMANDS } from '../data/laender.js';
import { decrireChangementImpot, nomImpot } from './fiscalite.js';
import { bundesratDeDepart, majLaender, parcoursLoi, voixAcquises } from './loiAllemande.js';
import { accordAllies, allieMecontent, engagementsDe, installerCoalition, nomAllies, phraseAllies } from './coalition.js';

const AXES = ['social', 'fiscal', 'retraites', 'travail', 'ecologie', 'europe', 'marche', 'securite', 'rigueur'];
const POSTURE = { gouvernement: 1.5, soutien: 0.5, pivot: -0.3, opposition: -1.5 };
/** Popularité « normale » de l'exécutif, au-delà de laquelle les partis hésitants se rallient (estimation). */
const POPULARITE_REFERENCE = { france: 26, allemagne: 18, etatsUnis: 38 };

export function initialiserPolitique(e, donnees) {
  const defs = PARTIS[e.pays];
  let groupes;
  if (e.pays === 'france') {
    const sources = donnees.politique.assemblee_nationale.groupes;
    groupes = defs.map((p) => ({ ...p, sieges: p.siegesEstimes ?? sources.find((g) => g.id === p.id)?.sieges ?? 0 }));
  } else if (e.pays === 'etatsUnis') {
    // Chambre : 217 républicains (dont environ 30 au Freedom Caucus), 214 démocrates + 1 indépendant, 3 sièges vacants
    groupes = defs.map((p) => ({ ...p, sieges: p.siegesEstimes }));
  } else {
    const sources = donnees.politique.bundestag.groupes;
    groupes = defs.map((p) => ({ ...p, sieges: sources.find((g) => g.id === p.id)?.sieges ?? 0 }));
  }
  const total = groupes.reduce((s, g) => s + g.sieges, 0);
  const pol = {
    regime: e.statique.regime,
    sieges: total,
    majorite: Math.floor(total / 2) + 1,
    groupes: groupes.map((g) => ({ ...g, postureInitiale: g.posture, satisfaction: 0, concessions: 0 })),
    positions: Object.fromEntries(AXES.map((a) => [a, 0])),
    utilisations493: {},
    derniereDissolution: { annee: 2024, t: 2 },
    cohabitation: false,
    budgetsAdoptes: [],
    votes: [],
    anneeBudget: e.trimestre.annee,
    tauxDebutAnnee: Object.fromEntries(Object.entries(e.impots).map(([id, c]) => [id, c.taux])),
    variationsDebutAnnee: Object.fromEntries(Object.entries(e.budget).map(([id, l]) => [id, l.variationVolume])),
    ciblesDebutAnnee: { ...(e.ciblesPIB ?? {}) },
    ciblesMdDebutAnnee: { ...(e.ciblesMd ?? {}) },
  };
  if (e.pays === 'allemagne') {
    pol.coalition = { allies: ['SPD'], satisfaction: 45, trimestresCrise: 0, rompue: false, engagements: engagementsDe(['SPD']) };
    pol.bundesrat = bundesratDeDepart();
    pol.intentions = { ...SONDAGES_DEPART.allemagne.intentions };
    pol.departIntentions = { ...pol.intentions, popularite: e.social?.popularite ?? 12, chomage: e.macro.chomage };
  } else if (e.pays === 'etatsUnis') {
    const senat = donnees?.politique?.senat?.groupes ?? [];
    pol.senat = { REP: senat.find((g) => g.id === 'REP')?.sieges ?? 53, DEM: senat.find((g) => g.id === 'DEM')?.sieges ?? 47, obstruction: 60 };
    pol.gouvernementDivise = false;
    pol.reconciliations = [];
    pol.shutdown = null;
    pol.shutdowns = [];
    pol.plafondDette = { trimestresMesuresExceptionnelles: 0, relevements: [] };
    pol.presidentielle = { partCamp: SONDAGES_DEPART.etatsUnis.presidentielle.camp, tenue: false };
  } else {
    pol.presidentielle = { partCamp: SONDAGES_DEPART.france.presidentielle2ndTour.camp, tenue: false };
  }
  e.politique = pol;
  calculerPositions(e);
  majSatisfactions(e);
  return pol;
}

/** Variation en volume moyenne (%) d'une liste de postes. */
function variationPostes(e, postes) {
  const prix = e.macro.niveauPrix / 100;
  const v = postes.filter((p) => e.budget[p]).map((p) => (e.budget[p].montant / (e.budget[p].montantInitial * (e.budget[p].facteurBesoins ?? 1) * prix) - 1) * 100);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
}

/** Position de la politique gouvernementale sur chaque axe (−1 à +1). */
export function calculerPositions(e, reformesEnPlus = []) {
  const imp = e.impots;
  const p = Object.fromEntries(AXES.map((a) => [a, 0]));
  p.social += variationPostes(e, ['protectionSociale', 'sante', 'logement', 'education', 'travailEmploi']) / 8;
  p.fiscal += (imp.impotRevenu.taux - 100) / 10 + ((imp.impotSocietes?.taux ?? 0) - (imp.impotSocietes?.tauxRef ?? 0)) / 5
    + ((imp.droitsSuccession?.taux ?? 100) - 100) / 60;
  p.social -= (imp.tva ? (imp.tva.taux - imp.tva.tauxRef) / 4 : 0) + ((imp.csg ? imp.csg.taux - imp.csg.tauxRef : 0) / 2)
    + (imp.droitsDouane ? (imp.droitsDouane.taux - imp.droitsDouane.tauxRef) / 10 : 0);
  // Droits de douane : position protectionniste (contre l'Europe et le marché ouvert)
  if (imp.droitsDouane) { p.marche -= (imp.droitsDouane.taux - imp.droitsDouane.tauxRef) / 15; p.europe -= (imp.droitsDouane.taux - imp.droitsDouane.tauxRef) / 15; }
  p.ecologie += variationPostes(e, ['ecologieEnergie', 'transports']) / 10 + ((imp.accisesEnergie?.taux ?? 100) - 100) / 40;
  p.marche += -((imp.impotSocietes?.taux ?? 0) - (imp.impotSocietes?.tauxRef ?? 0)) / 5 - ((imp.cotisations?.taux ?? 100) - 100) / 10;
  p.securite += variationPostes(e, ['defense', 'interieurJustice']) / 10;
  const deficit0 = e.reference.deficitRatio ?? e.finances.deficitRatio;
  p.rigueur += (deficit0 - e.finances.deficitRatio) / 1.5;
  const reformes = [...e.reformes.actives.filter((r) => !r.diplomatique), ...reformesEnPlus];
  for (const r of reformes) {
    const def = trouverReforme(r.id, e.pays);
    if (!def) continue;
    const axes = { ...(def.axes ?? {}), ...(def.axesParOption?.[r.option] ?? {}) };
    for (const [a, v] of Object.entries(axes)) p[a] = (p[a] ?? 0) + v * 0.6;
  }
  const prises = {}; // dernière prise de position sur chaque sujet diplomatique (président américain)
  for (const a of e.international?.actionsRealisees ?? []) {
    if (a.axes) prises[a.id] = a.axes;
    if (!a.reussite) continue;
    if (['emprunt_commun', 'achats_groupes', 'pret_safe'].includes(a.id) || a.option === 'front_europeen') p.europe += 0.3;
    if (a.id === 'mercosur' && a.option === 'bloquer') p.europe -= 0.3;
    if (a.id === 'aide_ukraine') p.securite += 0.2;
  }
  for (const axes of Object.values(prises)) for (const [x, v] of Object.entries(axes)) p[x] = (p[x] ?? 0) + v;
  for (const a of AXES) p[a] = borner(p[a], -1.5, 1.5);
  if (!reformesEnPlus.length) e.politique.positions = p;
  return p;
}

/** Satisfaction d'un groupe pour une politique donnée (positions). */
export function satisfaction(e, g, positions = e.politique.positions, saillance = {}) {
  let s = POSTURE[g.posture] ?? 0;
  for (const a of AXES) s += 0.8 * (saillance[a] ?? 1) * (g.axes[a] ?? 0) * (positions[a] ?? 0);
  const pop = e.social?.popularite ?? 25;
  const ref = POPULARITE_REFERENCE[e.pays] ?? 26;
  if (g.posture === 'pivot' || g.posture === 'soutien') s += 0.03 * (pop - ref);
  else if (g.posture === 'opposition') s += 0.01 * (pop - ref);
  // Approche des élections : les oppositions durcissent leur position
  if (g.posture === 'opposition' && trimestresAvantElection(e) <= 3) s -= 0.3;
  return s + (g.concessions ?? 0) + confianceParlementaire(e, g);
}

function trimestresAvantElection(e) {
  const prochaine = prochainScrutin(e, ['presidentielle', 'legislatives', 'mi_mandat']);
  return prochaine ? ecartTrimestres(e.trimestre, prochaine) : 99;
}

/** Recalcule la satisfaction de chaque groupe et l'instabilité politique. */
export function majSatisfactions(e) {
  const pol = e.politique;
  for (const g of pol.groupes) {
    g.satisfaction = satisfaction(e, g);
    g.concessions = (g.concessions ?? 0) * 0.9;
  }
  if (e.pays === 'france') {
    const censeurs = pol.groupes.filter((g) => g.posture !== 'gouvernement' && g.satisfaction < (g.seuilCensure ?? -0.5)).reduce((s, g) => s + g.sieges, 0);
    pol.siegesCenseurs = censeurs;
    const base = 0.2 + 0.5 * Math.max(0, censeurs - 240) / 50 + (pol.cohabitation ? 0.3 : 0);
    e.macro.instabilitePolitique = borner(0.7 * e.macro.instabilitePolitique + 0.3 * base + (pol.chocInstabilite ?? 0), 0, 1);
  } else if (e.pays === 'etatsUnis') {
    // Instabilité : gouvernement divisé, shutdown, bras de fer sur le plafond de la dette
    const base = 0.25 + (pol.gouvernementDivise ? 0.15 : 0) + (pol.shutdown ? 0.2 : 0) + (pol.plafondDette?.trimestresMesuresExceptionnelles ? 0.25 : 0);
    e.macro.instabilitePolitique = borner(0.7 * e.macro.instabilitePolitique + 0.3 * base + (pol.chocInstabilite ?? 0), 0, 1);
  } else {
    const c = pol.coalition;
    const base = 0.15 + 0.5 * Math.max(0, 50 - c.satisfaction) / 50 + (c.rompue ? 0.4 : 0);
    e.macro.instabilitePolitique = borner(0.7 * e.macro.instabilitePolitique + 0.3 * base + (pol.chocInstabilite ?? 0), 0, 1);
  }
  pol.chocInstabilite = 0;
}

/**
 * Vote d'un texte à l'Assemblée nationale ou au Bundestag.
 * @param {object} positions politique évaluée
 * @param {object} saillance poids des axes concernés par le texte
 * @returns {object} { adopte, pour, contre, abstention, detail }
 */
export function voter(e, positions, saillance = {}) {
  const pol = e.politique;
  let pour = 0, contre = 0, abstention = 0;
  const detail = [];
  for (const g of pol.groupes) {
    let sat = satisfaction(e, g, positions, saillance);
    // Au Congrès américain, on vote pour ou contre (l'abstention « present » est rarissime)
    let vote = e.pays === 'etatsUnis' ? (sat > 0 ? 'pour' : 'contre') : sat > 0.3 ? 'pour' : sat < -0.3 ? 'contre' : 'abstention';
    let sieges = g.sieges;
    let defections = 0;
    // Allemagne : défections dans la coalition si le partenaire est mécontent
    if (e.pays === 'allemagne' && g.posture === 'gouvernement') {
      vote = 'pour';
      const satCoalition = g.partenaire ? pol.coalition.satisfaction : 60;
      defections = Math.round(Math.max(0, 35 - satCoalition) / 2);
      if (pol.coalition.rompue && g.partenaire) { vote = sat > 0.3 ? 'pour' : 'contre'; defections = 0; }
    }
    if (e.pays === 'etatsUnis') {
      // Élus peu disciplinés : la part de « oui » croît avec la satisfaction du groupe (de 0 à −0,5 jusqu'à 100 % à +0,5)
      const oui = Math.round(sieges * borner(0.5 + sat, 0, 1));
      pour += oui; contre += sieges - oui;
      defections = vote === 'pour' ? sieges - oui : oui;
    } else if (vote === 'pour') { pour += sieges - defections; contre += defections; } else if (vote === 'contre') contre += sieges; else abstention += sieges;
    detail.push({ id: g.id, nom: g.nom, sieges, vote, defections, satisfaction: sat });
  }
  return { adopte: pour > contre && (e.pays !== 'allemagne' || pour >= pol.majorite || pour > contre), pour, contre, abstention, detail };
}

/** Contenu politique d'un texte : somme des positions (−1 à +1) des réformes qu'il contient. */
export function contenuTexte(reformes, pays) {
  const t = {};
  for (const r of reformes) {
    const def = trouverReforme(r.id, pays);
    const axes = { ...(def?.axes ?? {}), ...(def?.axesParOption?.[r.option] ?? {}) };
    for (const [a, v] of Object.entries(axes)) t[a] = (t[a] ?? 0) + v;
    const positions = { ...(def?.positionsGroupes ?? {}), ...(def?.positionsGroupesParOption?.[r.option] ?? {}) };
    for (const [id, v] of Object.entries(positions)) (t.groupes ??= {})[id] = (t.groupes[id] ?? 0) + v;
  }
  return t;
}

/** Vrai si tous les textes sont financiers (PLF, PLFSS) : le 49.3 y est utilisable sans limite. */
export function texteFinancier(reformes, pays) {
  return reformes.length > 0 && reformes.every((r) => ['PLF', 'PLFSS', 'PLFR'].includes(trouverReforme(r.id, pays)?.vehicule));
}

/**
 * France : accueil d'un texte par un groupe. Un député juge d'abord le
 * CONTENU du texte (proximité avec ses positions), puis, plus faiblement, son
 * appartenance à la majorité ou à l'opposition et la politique générale du
 * gouvernement. C'est ce qui permet des majorités d'idées texte par texte,
 * comme dans l'Assemblée élue en 2024 (hypothèse de modélisation).
 */
export function satisfactionTexte(e, g, contenu) {
  const mode = MODES[normaliserMode(e.mode)];
  const durete = g.posture === 'opposition' ? (mode?.exigencePartenaires ?? 1) : 1;
  let s = 0.3 * (POSTURE[g.posture] ?? 0) * durete;
  let accord = 0;
  for (const [a, v] of Object.entries(contenu)) if (a !== 'groupes') accord += (g.axes[a] ?? 0) * v;
  s += 1.2 * accord;
  // Positions propres à ce texte, quand elles s'écartent des positions générales du groupe
  s += contenu.groupes?.[g.id] ?? 0;
  let general = 0;
  for (const a of AXES) general += (g.axes[a] ?? 0) * (e.politique.positions[a] ?? 0);
  s += 0.15 * general;
  const pop = e.social?.popularite ?? 25;
  const ref = POPULARITE_REFERENCE[e.pays] ?? 26;
  if (g.posture === 'pivot' || g.posture === 'soutien') s += 0.02 * (pop - ref);
  if (g.posture === 'opposition' && trimestresAvantElection(e) <= 3) s -= 0.15;
  return s + 0.5 * (g.concessions ?? 0) + 0.5 * confianceParlementaire(e, g);
}

/** France : vote d'un texte de réformes (pour au-delà de +0,25, contre en deçà de −0,25). */
export function voterTexte(e, reformes) {
  const contenu = contenuTexte(reformes, e.pays);
  let pour = 0, contre = 0, abstention = 0;
  const detail = [];
  for (const g of e.politique.groupes) {
    const sat = satisfactionTexte(e, g, contenu);
    const vote = sat > 0.25 ? 'pour' : sat < -0.25 ? 'contre' : 'abstention';
    if (vote === 'pour') pour += g.sieges; else if (vote === 'contre') contre += g.sieges; else abstention += g.sieges;
    detail.push({ id: g.id, nom: g.nom, sieges: g.sieges, vote, satisfaction: sat });
  }
  return { adopte: pour > contre, pour, contre, abstention, detail };
}

/** Motion de censure (France). */
export function motionCensure(e, decalage = 0) {
  const pol = e.politique;
  let voix = 0;
  const detail = [];
  for (const g of pol.groupes) {
    if (g.posture === 'gouvernement') continue;
    const sat = g.satisfaction + decalage;
    const vote = sat < (g.seuilCensure ?? -0.5);
    if (vote) voix += g.sieges;
    detail.push({ id: g.id, vote, sieges: g.sieges });
  }
  return { adoptee: voix >= pol.majorite, voix, majorite: pol.majorite, detail };
}

function session(e) {
  // Session parlementaire française : d'octobre à juin
  return e.trimestre.t === 4 ? e.trimestre.annee : e.trimestre.annee - 1;
}

/** Saillance d'un texte : les axes des réformes concernées pèsent davantage. */
export function saillanceReformes(reformes, pays) {
  const s = {};
  for (const r of reformes) {
    const def = trouverReforme(r.id, pays);
    const axes = { ...(def?.axes ?? {}), ...(def?.axesParOption?.[r.option] ?? {}) };
    for (const a of Object.keys(axes)) s[a] = 2;
  }
  return s;
}

/**
 * Filtre les réformes proposées ce trimestre selon le processus législatif.
 * @param {string} procedure 'vote' | '49.3' (France) | 'reconciliation' (États-Unis) | 'conciliation' (Allemagne)
 * @param {object} impots États-Unis : taux d'impôts soumis au même vote (voir impotsAuCongres)
 * @returns {object} { acceptees: [...], rejet: { raison, vote } | null, censure, impots, compromis } (compromis : Allemagne,
 *   réformes adoptées en partie après conciliation avec les Länder)
 */
export function validerReformes(e, reformes, procedure = 'vote', impots = {}) {
  const legislatives = reformes.filter((r) => exigeVote(e, trouverReforme(r.id, e.pays)));
  const directes = reformes.filter((r) => !exigeVote(e, trouverReforme(r.id, e.pays)));
  if (vide(legislatives, impots)) return { acceptees: directes, rejet: null };
  if (e.pays === 'etatsUnis') return validerReformesEtatsUnis(e, legislatives, directes, procedure, impots);
  const pol = e.politique;
  const lib = libelleTrimestre(e.trimestre);

  if (e.pays === 'allemagne') {
    const loi = parcoursLoi(e, legislatives, procedure);
    const vote = loi.bundestag;
    // Un texte bloqué par la coalition n'est jamais mis aux voix
    if (loi.coalition.accord) pol.votes.push({ tour: e.tour, texte: 'Réformes', ...resumeVote(vote) });
    return {
      acceptees: [...directes, ...legislatives.filter((r) => !loi.rejetees.includes(r.id))],
      rejet: loi.raison ? { raison: loi.raison, vote } : null,
      ...(loi.coalition.accord ? { vote } : {}),
      compromis: loi.compromis,
    };
  }
  const positions = calculerPositions(e, legislatives);
  const saillance = saillanceReformes(legislatives, e.pays);

  // France : révision constitutionnelle (article 89) : vote conforme de l'Assemblée et du Sénat, puis
  // trois cinquièmes des suffrages exprimés au Congrès ; pas de 49.3 possible
  const constitutionnelles = legislatives.filter((r) => trouverReforme(r.id, e.pays)?.majoriteRenforcee);
  if (constitutionnelles.length) {
    let vc, raison = null;
    if (e.institutions) {
      const rev = revisionConstitutionnelle(e, constitutionnelles);
      vc = { ...rev.an, pour: rev.congres.pour, contre: rev.an.contre + rev.senat.contre, abstention: rev.an.abstention + rev.senat.abstention, adopte: rev.adopte };
      raison = rev.raison;
    } else {
      vc = voterTexte(e, constitutionnelles);
      const exprimes = vc.pour + vc.contre;
      if (vc.pour < 0.6 * exprimes) raison = `${vc.pour} voix sur ${exprimes} exprimées, trois cinquièmes nécessaires.`;
    }
    if (raison) {
      e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `Révision constitutionnelle rejetée : ${raison}` });
      const reste = legislatives.filter((r) => !constitutionnelles.includes(r));
      if (!reste.length) return { acceptees: directes, rejet: { raison: `Révision constitutionnelle : ${raison}`, vote: vc } };
      return validerReformes(e, [...directes, ...reste], procedure);
    }
    if (legislatives.length === constitutionnelles.length) {
      pol.votes.push({ tour: e.tour, texte: 'Révision constitutionnelle (Congrès)', ...resumeVote(vc) });
      return { acceptees: reformes, rejet: null, vote: vc };
    }
  }
  // France : le texte est jugé sur son contenu
  const vote = voterTexte(e, legislatives);
  pol.votes.push({ tour: e.tour, texte: 'Projet de loi de réformes', ...resumeVote(vote) });
  // Navette avec le Sénat (procédure accélérée) : il ne bloque que les lois organiques qui le concernent
  const apresNavette = (resultat) => {
    const nav = navette(e, legislatives.filter((r) => !trouverReforme(r.id, e.pays)?.majoriteRenforcee));
    if (!nav) return resultat;
    if (!nav.bloquees.length) return { ...resultat, navette: nav };
    return { ...resultat, acceptees: resultat.acceptees.filter((r) => !nav.bloquees.includes(r)), rejet: { raison: nav.texte }, navette: nav };
  };
  if (vote.adopte) return apresNavette({ acceptees: reformes, rejet: null, vote });
  if (procedure === '49.3') {
    const s = session(e);
    // Le 49.3 est illimité pour les lois de finances et de financement de la Sécurité sociale (article 49, alinéa 3)
    const financier = texteFinancier(legislatives, e.pays);
    if (!financier && (pol.utilisations493[s] ?? 0) >= 1) {
      return { acceptees: directes, rejet: { raison: 'Le 49.3 a déjà été utilisé pour un texte hors budget lors de cette session (il reste illimité pour les textes financiers : PLF, PLFSS).', vote } };
    }
    if (!financier) pol.utilisations493[s] = (pol.utilisations493[s] ?? 0) + 1;
    pol.chocInstabilite = (pol.chocInstabilite ?? 0) + 0.08;
    for (const g of pol.groupes) g.satisfaction = satisfaction(e, g, positions, saillance);
    const censure = motionCensure(e, -0.2);
    noterMotion(e, censure, '49.3', 'Projet de loi de réformes');
    e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `49.3 sur le projet de loi de réformes. Motion de censure : ${censure.voix} voix (majorité requise : ${censure.majorite}). ${censure.adoptee ? 'ADOPTÉE : le gouvernement est renversé.' : 'Rejetée.'}` });
    if (censure.adoptee) return { acceptees: [], rejet: null, vote, censure };
    return apresNavette({ acceptees: reformes, rejet: null, vote, censure });
  }
  return { acceptees: directes, rejet: { raison: `Rejet à l'Assemblée (${voixEnClair(vote)}).`, vote } };
}

// ---------------------------------------------------------------------------
// États-Unis : Sénat, réconciliation, shutdown, plafond de la dette
// ---------------------------------------------------------------------------

/** Exercice budgétaire fédéral (du 1er octobre au 30 septembre) : FY2027 commence en octobre 2026. */
export function exerciceBudgetaire(e) {
  return e.trimestre.annee + (e.trimestre.t === 4 ? 1 : 0);
}

/**
 * Vote au Sénat. Chaque camp vote selon la satisfaction de son groupe à la
 * Chambre ; une fraction des sénateurs franchit la ligne quand le texte leur
 * convient à moitié (de 0 % à une satisfaction de −0,3 jusqu'à 100 % à +0,5).
 */
export function voteSenat(e, positions, saillance = {}) {
  const pol = e.politique;
  const g = (id) => pol.groupes.find((x) => x.id === id);
  const sat = (id) => satisfaction(e, g(id), positions, saillance);
  const satR = 0.85 * sat('REP') + 0.15 * sat('FREEDOM');
  const satD = sat('DEM');
  const part = (x) => borner((x + 0.3) / 0.8, 0, 1);
  // Un sénateur républicain sur sept environ vote comme l'aile droite de la Chambre ; les autres jugent par eux-mêmes.
  // Le camp présidentiel occupe la vice-présidence, qui départage les égalités
  const pourR = Math.round(pol.senat.REP * (0.85 * part(sat('REP')) + 0.15 * part(sat('FREEDOM'))));
  const pourD = Math.round(pol.senat.DEM * part(satD));
  return { pour: pourR + pourD, contre: 100 - pourR - pourD, pourR, pourD, satR, satD };
}

/** Impôts fédéraux fixés par la loi : les changer demande un vote du Congrès. Les droits de douane, eux, sont décidés par le président. */
const IMPOTS_FEDERAUX = ['impotRevenu', 'cotisations', 'impotSocietes', 'accisesEnergie'];
/** Ces cotisations financent la Social Security : leur taux ne peut pas passer par la réconciliation. */
const IMPOTS_HORS_RECONCILIATION = ['cotisations'];

/** Impôts dont le taux se vote au Congrès (liste vide hors des États-Unis). Les droits de douane n'y sont que si une loi signée par le président le prévoit. */
export const impotsVotes = (e) => (e.pays !== 'etatsUnis' ? [] : e.politique.douanesAuCongres ? [...IMPOTS_FEDERAUX, 'droitsDouane'] : IMPOTS_FEDERAUX);

/** Parmi les taux demandés, ceux que le Congrès doit voter : { impotSocietes: 25 } (objet vide hors des États-Unis). */
export function impotsAuCongres(e, impots = {}) {
  return Object.fromEntries(impotsVotes(e).filter((id) => impots?.[id] !== undefined && e.impots[id] && Number(impots[id]) !== e.impots[id].taux)
    .map((id) => [id, borner(Number(impots[id]), ...e.impots[id].bornes)]).filter(([id, taux]) => taux !== e.impots[id].taux));
}

/** Sort des changements d'impôts soumis au Congrès : journal, et lignes pour le bilan du tour. */
export function noterImpotsAuCongres(e, avant, demandes) {
  const lignes = Object.entries(demandes).map(([id, vers]) => ({ id, texte: decrireChangementImpot(id, avant.impots[id].taux, vers), adopte: e.impots[id].taux === vers }));
  for (const l of lignes) if (l.adopte) e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique', texte: `Loi fiscale votée par le Congrès. ${l.texte}.` });
  return lignes;
}

/** Contenu politique d'un changement d'impôts, sur les mêmes axes que les réformes. */
function contenuImpots(e, impots) {
  const ecart = (id) => (impots[id] === undefined ? 0 : impots[id] - e.impots[id].taux);
  const c = {
    fiscal: ecart('impotRevenu') / 10 + ecart('impotSocietes') / 5,
    marche: -ecart('impotSocietes') / 5 - ecart('cotisations') / 10,
    ecologie: ecart('accisesEnergie') / 40,
    europe: -ecart('droitsDouane') / 6,
  };
  return Object.fromEntries(Object.entries(c).filter(([, v]) => v));
}

/**
 * Accueil d'un texte par un groupe du Congrès. Comme à l'Assemblée nationale, un
 * élu juge d'abord le CONTENU du texte, puis le camp qui le propose. Hypothèse de
 * jeu, calée sur des votes réels : loi fiscale de 2025 (un parti seul), aides à
 * l'assurance santé de janvier 2026 (majorité à la Chambre, blocage au Sénat),
 * hausses d'impôts de 1990 (un président républicain, un Congrès démocrate).
 */
const ACCUEIL_CONGRES = { gouvernement: 0.4, soutien: 0.1, opposition: -0.25, aileOpposee: -0.4, contenu: 1.6, pente: 4 };

function accueilCongres(e, g, contenu) {
  const A = ACCUEIL_CONGRES;
  const durete = MODES[normaliserMode(e.mode)]?.exigencePartenaires ?? 1;
  let s = g.posture === 'opposition' ? (g.id === 'FREEDOM' ? A.aileOpposee : A.opposition) * durete : A[g.posture] ?? 0;
  for (const a of AXES) s += (g.axes[a] ?? 0) * (A.contenu * (contenu[a] ?? 0) + 0.15 * (e.politique.positions[a] ?? 0));
  s += 0.01 * ((e.social?.popularite ?? POPULARITE_REFERENCE.etatsUnis) - POPULARITE_REFERENCE.etatsUnis);
  if (g.posture === 'opposition' && trimestresAvantElection(e) <= 3) s -= 0.1;
  return s + 0.5 * (g.concessions ?? 0) + 0.5 * confianceParlementaire(e, g);
}

/** Part de « oui » dans un groupe : peu disciplinés, les élus se partagent sur un texte moyen et font bloc sur un texte tranché. */
function partDeOui(accueil) {
  const p = 1 / (1 + Math.exp(-ACCUEIL_CONGRES.pente * accueil));
  return p > 0.97 ? 1 : p < 0.03 ? 0 : p;
}

/**
 * Vote d'un texte par la Chambre des représentants et par le Sénat : réformes et
 * changements d'impôts réunis dans une même loi. Ne modifie pas la partie.
 * @returns { adopte, pour, contre, abstention, detail, senat: { pour, contre, pourR, pourD } } `adopte` : la Chambre
 */
export function voterAuCongres(e, reformes, impots = {}) {
  const pol = e.politique;
  const contenu = contenuTexte(reformes, e.pays);
  for (const [a, v] of Object.entries(contenuImpots(e, impots))) contenu[a] = (contenu[a] ?? 0) + v;
  // Une échéance que personne ne veut assumer rapproche les camps (voir `urgence` dans les réformes)
  const urgence = Math.max(0, ...reformes.map((r) => trouverReforme(r.id, e.pays)?.urgence?.(e) ?? 0));
  const accueils = {};
  const detail = pol.groupes.map((g) => {
    const accueil = accueils[g.id] = accueilCongres(e, g, contenu) + urgence;
    const oui = Math.round(g.sieges * partDeOui(accueil));
    const vote = oui * 2 > g.sieges ? 'pour' : 'contre';
    return { id: g.id, nom: g.nom, sieges: g.sieges, vote, defections: vote === 'pour' ? g.sieges - oui : oui, satisfaction: accueil, oui };
  });
  const pour = detail.reduce((s, d) => s + d.oui, 0);
  const contre = detail.reduce((s, d) => s + d.sieges, 0) - pour;
  // Le Freedom Caucus n'existe qu'à la Chambre : au Sénat, son poids chez les républicains est plus faible
  const pourR = Math.round(pol.senat.REP * partDeOui(0.85 * accueils.REP + 0.15 * accueils.FREEDOM));
  const pourD = Math.round(pol.senat.DEM * partDeOui(accueils.DEM));
  return { adopte: pour > contre, pour, contre, abstention: 0, detail, senat: { pour: pourR + pourD, contre: 100 - pourR - pourD, pourR, pourD } };
}

/** L'autre parti tient-il les deux chambres ? Il peut alors voter ses propres lois (voir evenementsCongres.js). */
export function congresAdverse(e) {
  if (e.pays !== 'etatsUnis') return false;
  const autre = partiAdverse(e);
  const chambre = e.politique.groupes.filter((g) => autre.groupesMajorite.includes(g.id)).reduce((s, g) => s + g.sieges, 0);
  return chambre >= e.politique.majorite && e.politique.senat[autre.id] > 50;
}

/**
 * Le Congrès tente de passer outre un veto : il faut les deux tiers de chaque
 * chambre. Le parti qui a voté le texte le confirme ; chez les élus du président,
 * la loyauté l'emporte presque toujours, sauf quand il est très impopulaire. En
 * deux siècles, à peine plus de 4 % des vetos ont été surmontés
 * (https://sgp.fas.org/crs/misc/RS22188.pdf).
 * @returns {{ pour, seuil, senat, seuilSenat, adopte }}
 */
export function passerOutreVeto(e, contenu) {
  const pol = e.politique;
  const autre = partiAdverse(e);
  const oui = (g) => {
    let s = autre.groupesMajorite.includes(g.id) ? 0.6 : -0.55 - 0.02 * (e.social.popularite - POPULARITE_REFERENCE.etatsUnis);
    for (const a of AXES) s += ACCUEIL_CONGRES.contenu * (g.axes[a] ?? 0) * (contenu[a] ?? 0);
    return partDeOui(s);
  };
  const groupe = (id) => pol.groupes.find((g) => g.id === id);
  const pour = pol.groupes.reduce((s, g) => s + Math.round(g.sieges * oui(g)), 0);
  const senat = Math.round(pol.senat.REP * oui(groupe('REP'))) + Math.round(pol.senat.DEM * oui(groupe('DEM')));
  const seuil = Math.ceil(pol.sieges * 2 / 3), seuilSenat = 67;
  return { pour, seuil, senat, seuilSenat, adopte: pour >= seuil && senat >= seuilSenat };
}

/** Suites politiques d'un texte envoyé par le Congrès : humeur des groupes, lois signées, vetos (voir evenementsCongres.js). */
export function appliquerEffetsCongres(e, { groupes = {}, loi, veto, douanes }) {
  const pol = e.politique;
  for (const g of pol.groupes) g.concessions = (g.concessions ?? 0) + (groupes[g.id] ?? 0);
  if (douanes) pol.douanesAuCongres = true;
  if (loi) pol.loisCongresAdverse = (pol.loisCongresAdverse ?? 0) + 1;
  // Pendant les années d'opposition, c'est un autre président qui met son veto
  if (veto && !e.opposition) pol.vetos = [...(pol.vetos ?? []), { tour: e.tour, trimestre: libelleTrimestre(e.trimestre), ...veto }];
}

/**
 * Sort probable d'une réforme américaine proposée seule : 'ordinaire' (60
 * sénateurs), 'reconciliation' (majorité simple, une fois par exercice) ou null.
 */
export function voieProbable(e, reforme) {
  const vote = voterAuCongres(e, [reforme]);
  if (!vote.adopte) return { voie: null, vote };
  if (vote.senat.pour >= e.politique.senat.obstruction) return { voie: 'ordinaire', vote };
  const possible = vote.senat.pour >= 50 && reconciliable(reforme.id) && !e.politique.reconciliations.includes(exerciceBudgetaire(e));
  return { voie: possible ? 'reconciliation' : null, vote };
}

/** Ce qui peut figurer dans une loi de réconciliation, et ce que la « règle Byrd » en écarte. */
export function trierReconciliation(reformes, impots = {}) {
  const horsImpots = Object.keys(impots).filter((id) => IMPOTS_HORS_RECONCILIATION.includes(id));
  return {
    reformes: reformes.filter((r) => reconciliable(r.id)),
    impots: Object.fromEntries(Object.entries(impots).filter(([id]) => !horsImpots.includes(id))),
    exclues: reformes.filter((r) => !reconciliable(r.id)),
    impotsExclus: horsImpots,
  };
}

const vide = (reformes, impots) => !reformes.length && !Object.keys(impots).length;

function validerReformesEtatsUnis(e, legislatives, directes, procedure, impots) {
  const pol = e.politique;
  // Réconciliation : la procédure et son périmètre sont fixés avant les votes (résolution budgétaire, règle Byrd)
  let texte = { reformes: legislatives, impots, exclues: [], impotsExclus: [] };
  let seuil = pol.senat.obstruction;
  if (procedure === 'reconciliation') {
    const fy = exerciceBudgetaire(e);
    if (pol.reconciliations.includes(fy)) {
      return { acceptees: directes, rejet: { raison: `Une loi de réconciliation a déjà été adoptée pour l'exercice ${fy} : ce texte doit réunir 60 sénateurs.` } };
    }
    texte = trierReconciliation(legislatives, impots);
    if (vide(texte.reformes, texte.impots)) return { acceptees: directes, rejet: { raison: 'Règle Byrd : aucune de ces mesures ne peut passer par la réconciliation (sans effet budgétaire direct, ou touchant la Social Security).' } };
    seuil = 50; // 50 voix + la voix du vice-président
  }
  const vote = voterAuCongres(e, texte.reformes, texte.impots);
  const { senat } = vote;
  pol.votes.push({ tour: e.tour, texte: 'Projet de loi (Chambre)', ...resumeVote(vote) });
  if (!vote.adopte) return { acceptees: directes, rejet: { raison: `Rejet à la Chambre des représentants (${vote.pour} pour, ${vote.contre} contre).`, vote } };
  const lib = libelleTrimestre(e.trimestre);
  pol.votes.push({ tour: e.tour, texte: 'Projet de loi (Sénat)', ...resumeSenat(e, senat, senat.pour >= seuil) });
  if (senat.pour < seuil) {
    const raison = seuil === 50
      ? `Le Sénat rejette la loi de réconciliation (${senat.pour} voix, il en faut 50 plus celle du vice-président).`
      : `Obstruction au Sénat : ${senat.pour} voix seulement, il en faut 60 pour clore les débats. Essayez la réconciliation (mesures budgétaires) ou un texte plus proche des ${partiAdverse(e).pluriel}.`;
    return { acceptees: directes, rejet: { raison, vote }, senat };
  }
  if (procedure === 'reconciliation') {
    pol.reconciliations.push(exerciceBudgetaire(e));
    e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `Loi de réconciliation adoptée au Sénat (${senat.pour} voix) pour l'exercice ${exerciceBudgetaire(e)}.` });
  }
  pol.loisVotees = (pol.loisVotees ?? 0) + 1;
  if (pol.gouvernementDivise) pol.loisCongresAdverse = (pol.loisCongresAdverse ?? 0) + 1;
  const ecartees = [...texte.exclues.map((r) => trouverReforme(r.id, e.pays)?.nom), ...texte.impotsExclus.map((id) => nomImpot(id))];
  return {
    acceptees: [...directes, ...texte.reformes],
    impots: texte.impots,
    rejet: ecartees.length ? { raison: `Règle Byrd : ${ecartees.join(', ')} ne peut pas figurer dans une loi de réconciliation.` } : null,
    vote, senat,
  };
}

/** Postes discrétionnaires du budget fédéral (votés chaque année ; le reste est « obligatoire »). */
const POSTES_DISCRETIONNAIRES = ['defense', 'education', 'recherche', 'affairesEtrangeres', 'interieurJustice', 'ecologieEnergie', 'transports', 'logement', 'culture', 'economieFinances', 'agriculture'];

/** Ce que coûte l'accord de l'autre parti, en variation des crédits (%) : ce que chacun réclame d'ordinaire. */
export const COMPROMIS_AMERICAIN = {
  DEM: { postes: { protectionSociale: 2, education: 2, sante: 1 }, texte: '+2 % pour les solidarités et l\'éducation, +1 % pour la santé' },
  REP: { postes: { defense: 2, interieurJustice: 2, agriculture: 1 }, texte: '+2 % pour la défense, la justice et les frontières, +1 % pour l\'agriculture' },
};

/** Compromis sur les crédits : ce que réclame l'autre parti est inscrit au budget, et ses élus s'en souviennent. */
function concederAuParti(e) {
  const autre = partiAdverse(e);
  const { postes, texte } = COMPROMIS_AMERICAIN[autre.id];
  for (const [p, v] of Object.entries(postes)) e.budget[p].variationVolume = (e.budget[p].variationVolume ?? 0) + v;
  e.politique.groupes.find((g) => g.id === autre.id).concessions += 1.2;
  // L'aile droite républicaine fait payer à son président tout accord avec les démocrates
  if (autre.id === 'DEM') e.politique.groupes.find((g) => g.id === 'FREEDOM').concessions -= 0.6;
  return `Compromis avec les ${autre.pluriel} : ${texte}.`;
}

/**
 * Vote des crédits annuels (appropriations) aux États-Unis : Chambre, puis
 * 60 voix au Sénat. Procédures :
 *  - 'complet'   : vos crédits, tels quels ;
 *  - 'cr'        : loi de financement provisoire (continuing resolution) qui
 *                  reconduit les crédits discrétionnaires de l'an passé ;
 *  - 'compromis' : concessions à l'autre parti (voir COMPROMIS_AMERICAIN).
 * Sans accord : shutdown des administrations non essentielles.
 */
function voterBudgetEtatsUnis(e, procedure) {
  const pol = e.politique;
  const lib = libelleTrimestre(e.trimestre);
  const fy = exerciceBudgetaire(e) + (e.trimestre.t === 3 ? 1 : 0);
  let note = '';
  if (procedure === 'compromis') note = concederAuParti(e);
  if (procedure === 'cr' || procedure === 'auto_cr') {
    for (const id of POSTES_DISCRETIONNAIRES) if (e.budget[id] && pol.variationsDebutAnnee[id] !== undefined) e.budget[id].variationVolume = pol.variationsDebutAnnee[id];
    e.ciblesPIB = { ...(pol.ciblesDebutAnnee ?? {}) };
    e.ciblesMd = { ...(pol.ciblesMdDebutAnnee ?? {}) };
    const fin = (e.statique.calendrier.echeances ?? []).find((x) => x.siProvisoire && ecartTrimestres(e.trimestre, x) > 0);
    note = `Financement provisoire : les crédits discrétionnaires de l'an passé sont reconduits${fin ? `, jusqu'au ${dateEnLettres(fin.siProvisoire)} seulement` : ''}.`;
  }
  const { vote, senat, adopte } = scrutinBudgetEtatsUnis(e, procedure);
  if (!adopte && (procedure === 'cr' || procedure === 'auto_cr')) note = 'Même le financement provisoire, qui reconduirait les crédits de l\'an passé, ne passe pas.';
  pol.votes.push({ tour: e.tour, texte: `Crédits de l'exercice ${fy}`, ...resumeVote(vote), senat: senat.pour });
  // Votés par la Chambre, mais arrêtés par l'obstruction : le scrutin qui compte est celui du Sénat
  if (vote.adopte && !adopte) pol.votes.push({ tour: e.tour, texte: `Crédits de l'exercice ${fy} (Sénat)`, ...resumeSenat(e, senat, false) });
  const resultat = { vote, senat, procedure, adopte, censure: null, note };
  if (adopte) {
    pol.budgetsAdoptes.push(fy);
    pol.creditsProvisoires = procedure === 'cr' || procedure === 'auto_cr';
    pol.variationsDebutAnnee = Object.fromEntries(Object.entries(e.budget).map(([id, l]) => [id, l.variationVolume]));
    pol.ciblesDebutAnnee = { ...(e.ciblesPIB ?? {}) };
    pol.ciblesMdDebutAnnee = { ...(e.ciblesMd ?? {}) };
    pol.tauxDebutAnnee = Object.fromEntries(Object.entries(e.impots).map(([id, c]) => [id, c.taux]));
    if (pol.shutdown) {
      pol.shutdowns.push({ ...pol.shutdown, fin: e.tour });
      note += ` Fin du shutdown après ${pol.shutdown.trimestres} ${mot(pol.shutdown.trimestres, 'trimestre')}.`;
      pol.shutdown = null;
    }
  } else {
    // Shutdown : les dépenses obligatoires (Social Security, Medicare) continuent, pas les administrations
    if (!pol.shutdown) pol.shutdown = { debut: e.tour, trimestres: 0, exercice: fy };
    pol.shutdown.trimestres += 1;
    appliquerChocsSociaux(e, { fonctionnaires: -6, salaries: -2, retraites: -1, jeunes: -2, entrepreneurs: -2, agriculteurs: -2 });
    pol.chocInstabilite = (pol.chocInstabilite ?? 0) + 0.08;
    note = `${note} SHUTDOWN : environ 750 000 agents fédéraux au chômage technique, parcs et services fermés, versements agricoles suspendus.`.trim();
  }
  e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `Crédits de l'exercice ${fy} : Chambre ${vote.pour} pour, ${vote.contre} contre ; Sénat ${senat.pour} voix (60 nécessaires). ${adopte ? 'Adoptés.' : 'Rejetés.'} ${note}`.trim() });
  return resultat;
}

/** Poids de la politique du président dans le vote d'une loi provisoire, qui ne tranche presque rien (1,5 pour un budget complet). */
const SAILLANCE_CR = 0.1;
/** Ce que vaut, pour l'autre parti, une loi provisoire « propre » plutôt qu'une fermeture dont il partagerait le blâme. */
const PRIX_FERMETURE = 1.75;

/**
 * Scrutin sur les crédits (Chambre puis Sénat), sans effet de bord durable.
 * Une loi de financement provisoire « propre » est le véhicule habituel du
 * compromis : l'autre parti la juge bien moins sévèrement qu'un budget
 * complet, et d'autant moins que le shutdown dure. Hypothèses de jeu, calées
 * sur les faits : une fermeture survient tous les quatre ans environ depuis
 * 1980, plutôt sous un président très partisan, et aucune n'a duré un
 * trimestre entier (43 jours à l'automne 2025 ; 76 jours, au printemps 2026,
 * pour le seul ministère de la Sécurité intérieure). Mêmes réglages pour les
 * deux partis ; vote de départ comparable à celui de décembre 2026 (344 voix
 * contre 74 à la Chambre, 82 contre 14 au Sénat).
 */
function scrutinBudgetEtatsUnis(e, procedure) {
  const pol = e.politique;
  calculerPositions(e);
  majSatisfactions(e);
  const provisoire = procedure === 'cr' || procedure === 'auto_cr';
  const saillance = provisoire ? Object.fromEntries(AXES.map((a) => [a, SAILLANCE_CR])) : { social: 1.5, fiscal: 1.5, rigueur: 1.5 };
  // À l'approche d'un scrutin, l'opposition se durcit sur tout, sauf sur ce point : aucun parti ne veut porter une fermeture
  const bonusCR = provisoire ? PRIX_FERMETURE + 1.2 * (pol.shutdown?.trimestres ?? 0) + (trimestresAvantElection(e) <= 3 ? 0.3 : 0) : 0;
  const sauvegarde = pol.groupes.map((g) => g.concessions);
  for (const g of pol.groupes) if (g.id === partiAdverse(e).id) g.concessions += bonusCR;
  const vote = voter(e, pol.positions, saillance);
  const senat = voteSenat(e, pol.positions, saillance);
  pol.groupes.forEach((g, i) => { g.concessions = sauvegarde[i]; });
  limiterConsensus(vote, senat);
  return { vote, senat, adopte: vote.adopte && senat.pour >= pol.senat.obstruction };
}

/** Même les crédits les plus consensuels perdent des voix : 366 contre 34 en décembre 2024, 344 contre 74 en décembre 2026. */
const PART_CONSENSUS = 0.92;
function limiterConsensus(vote, senat) {
  const total = vote.pour + vote.contre;
  if (vote.pour > PART_CONSENSUS * total) {
    const part = PART_CONSENSUS * total / vote.pour;
    vote.pour = 0;
    for (const d of vote.detail) {
      const oui = Math.round((d.vote === 'pour' ? d.sieges - d.defections : d.defections) * part);
      d.defections = d.vote === 'pour' ? d.sieges - oui : oui;
      vote.pour += oui;
    }
    vote.contre = total - vote.pour;
  }
  if (senat.pour > PART_CONSENSUS * 100) {
    const part = PART_CONSENSUS * 100 / senat.pour;
    senat.pourR = Math.round(senat.pourR * part); senat.pourD = Math.round(senat.pourD * part);
    senat.pour = senat.pourR + senat.pourD; senat.contre = 100 - senat.pour;
  }
}

/** Chocs de popularité par groupe (sans dépendance circulaire avec social.js). */
function appliquerChocsSociaux(e, chocs) {
  for (const [g, v] of Object.entries(chocs)) if (e.social.groupes[g]) e.social.groupes[g].chocs += v;
}

/**
 * Plafond légal de la dette. Quand la dette brute l'atteint, le Trésor recourt
 * à des « mesures exceptionnelles » pendant environ un trimestre (la « date X »),
 * puis ne peut plus payer toutes ses factures.
 * @param {string} choix 'negocier' | 'reconciliation' | 'bras_de_fer'
 * @returns {object|null} défaite éventuelle
 */
function gererPlafondDette(e, choix = 'negocier') {
  const f = e.finances;
  const pol = e.politique;
  const pl = pol.plafondDette;
  const lib = libelleTrimestre(e.trimestre);
  if (f.margePlafond === undefined || f.margePlafond > 0) { pl.trimestresMesuresExceptionnelles = 0; return null; }
  pl.trimestresMesuresExceptionnelles += 1;
  const releve = (montant, comment) => {
    e.statique.regles.nationale.plafond += montant;
    f.margePlafond += montant;
    pl.relevements.push({ tour: e.tour, montant, comment });
    pl.trimestresMesuresExceptionnelles = 0;
    e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `Plafond de la dette relevé de ${grandNombre(montant)} Md$ (${comment}). Nouveau plafond : ${grandNombre(e.statique.regles.nationale.plafond)} Md$.` });
  };
  if (choix === 'reconciliation') {
    const fy = exerciceBudgetaire(e);
    const senat = voteSenat(e, pol.positions, { rigueur: 2 });
    const parti = partiPresident(e);
    if (!pol.reconciliations.includes(fy) && (parti.id === 'DEM' ? senat.pourD : senat.pourR) >= 50 && voter(e, pol.positions, { rigueur: 2 }).adopte) {
      pol.reconciliations.push(fy);
      // Le Freedom Caucus exige des économies en échange de son vote
      if (parti.id === 'REP') pol.groupes.find((g) => g.id === 'FREEDOM').concessions -= 0.4;
      releve(5000, `par une loi de réconciliation votée par les seuls ${parti.pluriel}`);
      return null;
    }
  } else if (choix === 'negocier') {
    const senat = voteSenat(e, pol.positions, { rigueur: 1 });
    const chambre = voter(e, pol.positions, { rigueur: 1 });
    // Personne ne veut porter la responsabilité d'un défaut : chaque trimestre de mesures exceptionnelles rapproche les camps
    const pression = 0.6 * pl.trimestresMesuresExceptionnelles;
    const autre = partiAdverse(e).id;
    if ((chambre.adopte || pol.gouvernementDivise) && senat.pour + Math.round(pol.senat[autre] * borner(pression, 0, 1)) >= 60) {
      pol.groupes.find((g) => g.id === autre).concessions += 0.3;
      releve(2500, 'après un accord bipartisan qui plafonne les dépenses discrétionnaires');
      for (const id of POSTES_DISCRETIONNAIRES) if (e.budget[id]) e.budget[id].variationVolume = (e.budget[id].variationVolume ?? 0) - 1;
      return null;
    }
  }
  // Bras de fer ou échec : les marchés s'inquiètent, la note souveraine est menacée
  f.chocTaux = (f.chocTaux ?? 0) + 0.25;
  f.credibilite = borner(f.credibilite - 0.15, -1, 1);
  appliquerChocsSociaux(e, { retraites: -3, salaries: -2, entrepreneurs: -3 });
  e.journal.push({ tour: e.tour, trimestre: lib, type: 'alerte', texte: `Plafond de la dette atteint : le Trésor recourt aux mesures exceptionnelles (${pl.trimestresMesuresExceptionnelles}e trimestre). Les taux montent, les agences de notation menacent.` });
  if (pl.trimestresMesuresExceptionnelles >= 3) {
    return { cause: 'defaut', texte: 'Le plafond de la dette n\'a pas été relevé à temps : les États-Unis ont fait défaut sur une partie de leurs paiements, une première historique.' };
  }
  return null;
}

/** Scrutin du Sénat américain, tel qu'il est gardé dans l'historique des votes. */
function resumeSenat(e, senat, adopte) {
  const { REP, DEM } = e.politique.senat;
  return { adopte, pour: senat.pour, contre: senat.contre, abstention: 0, detail: [{ id: 'REP', vote: `${senat.pourR} pour`, sieges: REP }, { id: 'DEM', vote: `${senat.pourD} pour`, sieges: DEM }] };
}

export function resumeVote(v) {
  return { adopte: v.adopte, pour: v.pour, contre: v.contre, abstention: v.abstention, detail: v.detail.map((d) => ({ id: d.id, vote: d.vote, sieges: d.sieges, ...(d.defections ? { defections: d.defections } : {}) })) };
}

/** Garde en mémoire le détail d'une motion de censure : l'interface en rejoue le dépouillement. */
function noterMotion(e, censure, article, texte) {
  const m = { tour: e.tour, article, texte, voix: censure.voix, majorite: censure.majorite, adoptee: censure.adoptee, detail: censure.detail.filter((d) => d.vote).map((d) => ({ id: d.id, sieges: d.sieges })) };
  e.politique.motions = [...(e.politique.motions ?? []), m].slice(-8);
}

/**
 * Concessions accordées pour faire voter le budget (France : aux socialistes ;
 * Allemagne : aux alliés de la CDU/CSU). Elles modifient le budget et la satisfaction.
 */
function compromisBudgetaire(e) {
  const pol = e.politique;
  for (const p of ['protectionSociale', 'education', 'sante']) e.budget[p].variationVolume = (e.budget[p].variationVolume ?? 0) + (p === 'protectionSociale' ? 2 : 1);
  if (e.impots.droitsSuccession) e.impots.droitsSuccession.taux = Math.min(e.impots.droitsSuccession.bornes[1], e.impots.droitsSuccession.taux + 10);
  for (const g of pol.groupes) if (e.pays === 'france' ? g.id === 'SOC' : g.partenaire) g.concessions += 1.2;
  for (const g of pol.groupes) if (g.axes.rigueur > 0.6 && g.posture !== 'gouvernement') g.concessions -= 0.3;
  if (pol.coalition) pol.coalition.satisfaction = Math.min(100, pol.coalition.satisfaction + 10);
  return 'Compromis : +2 % pour les solidarités, +1 % pour l\'éducation et la santé, droits de succession relevés.';
}

/**
 * Vote annuel du budget (au T4).
 * @param {string} procedure 'vote' | '49.3' | 'ordonnances' | 'compromis' | 'auto'
 * @returns {object} résultat
 */
export function voterBudget(e, procedure = 'auto') {
  if (e.pays === 'etatsUnis') {
    // Par défaut : le budget complet s'il passe, sinon une loi de financement provisoire
    if (procedure === 'auto' || procedure === 'vote') procedure = scrutinBudgetEtatsUnis(e, 'complet').adopte ? 'complet' : 'cr';
    return voterBudgetEtatsUnis(e, procedure);
  }
  const pol = e.politique;
  const lib = libelleTrimestre(e.trimestre);
  let note = '';
  if (procedure === 'compromis') note = compromisBudgetaire(e);
  calculerPositions(e);
  majSatisfactions(e);
  const saillance = { social: 1.5, fiscal: 1.5, rigueur: 1.5 };
  const vote = voter(e, pol.positions, saillance);
  pol.votes.push({ tour: e.tour, texte: `Budget ${e.trimestre.annee + 1}`, ...resumeVote(vote) });
  const resultat = { vote, procedure, adopte: vote.adopte, censure: null, note };

  if (!vote.adopte && e.pays === 'france') {
    // Le compromis vise l'abstention des socialistes ; s'il ne suffit pas pour une majorité, on engage le 49.3,
    // sauf si vous avez promis de ne pas le faire : le budget est alors rejeté
    if (procedure === '49.3' || (['auto', 'compromis'].includes(procedure) && !promesseEnCours(e, 'sans493'))) {
      pol.chocInstabilite = (pol.chocInstabilite ?? 0) + 0.05;
      const censure = motionCensure(e);
      noterMotion(e, censure, '49.3', `Budget ${e.trimestre.annee + 1}`);
      resultat.censure = censure;
      resultat.adopte = !censure.adoptee;
      resultat.procedure = '49.3';
    } else if (procedure === 'ordonnances') {
      resultat.adopte = true;
      pol.chocInstabilite = (pol.chocInstabilite ?? 0) + 0.2;
      for (const g of Object.values(e.social.groupes)) g.chocs -= 3;
      resultat.note = 'Budget mis en œuvre par ordonnances (article 47) : une première sous la Ve République, très contestée.';
    }
  }
  if (!resultat.adopte && !(resultat.censure?.adoptee)) {
    // Loi spéciale / gestion budgétaire provisoire : on revient au budget de l'année précédente
    for (const [id, v] of Object.entries(pol.variationsDebutAnnee)) e.budget[id].variationVolume = v;
    e.ciblesPIB = { ...(pol.ciblesDebutAnnee ?? {}) };
    e.ciblesMd = { ...(pol.ciblesMdDebutAnnee ?? {}) };
    for (const [id, t] of Object.entries(pol.tauxDebutAnnee)) if (e.impots[id] && t !== null && t !== undefined) e.impots[id].taux = t;
    pol.chocInstabilite = (pol.chocInstabilite ?? 0) + 0.15;
    resultat.note = e.pays === 'france'
      ? 'Budget rejeté : une loi spéciale reconduit les crédits et les impôts de l\'année précédente.'
      : 'Budget rejeté : gestion budgétaire provisoire, sur la base de l\'année précédente.';
  }
  if (resultat.adopte) {
    pol.budgetsAdoptes.push(e.trimestre.annee + 1);
    pol.tauxDebutAnnee = Object.fromEntries(Object.entries(e.impots).map(([id, c]) => [id, c.taux]));
    pol.variationsDebutAnnee = Object.fromEntries(Object.entries(e.budget).map(([id, l]) => [id, l.variationVolume]));
    pol.ciblesDebutAnnee = { ...(e.ciblesPIB ?? {}) };
    pol.ciblesMdDebutAnnee = { ...(e.ciblesMd ?? {}) };
  }
  let texte = `Budget ${e.trimestre.annee + 1} : ${voixEnClair(vote)}.`;
  if (resultat.censure) texte += ` Adoption par le 49.3. Motion de censure : ${resultat.censure.voix} voix sur ${resultat.censure.majorite} nécessaires — ${resultat.censure.adoptee ? 'ADOPTÉE, le gouvernement est renversé.' : 'rejetée, le budget est adopté.'}`;
  else if (resultat.adopte) texte += ' Budget adopté.';
  if (resultat.note) texte += ` ${resultat.note}`;
  e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte });
  return resultat;
}

/** Score au-dessous duquel un allié s'inquiète pour sa survie électorale (% des intentions de vote). */
const PLANCHER_ALLIES = { SPD: 14, GRUENE: 12.5 };

/** Satisfaction des partenaires de coalition (Allemagne) et respect de l'accord. */
function majCoalition(e) {
  const pol = e.politique;
  const c = pol.coalition;
  if (!c || c.rompue) return null;
  const violations = {};
  for (const eng of c.engagements) {
    const def = ACCORD_COALITION.find((x) => x.id === eng.id);
    eng.respecte = def.test(e);
    if (!eng.respecte) violations[eng.porteur] = (violations[eng.porteur] ?? 0) + 1;
  }
  // À deux ou à trois, la coalition ne tient que si le moins content de ses alliés y trouve son compte
  const attentes = pol.groupes.filter((g) => g.partenaire).map((g) => ({
    id: g.id,
    cible: 50 + 18 * satisfaction(e, { ...g, posture: 'pivot', concessions: 0 }, pol.positions)
      - 8 * (violations[g.id] ?? 0) - 2 * (violations.CDUCSU ?? 0) - 0.8 * Math.max(0, PLANCHER_ALLIES[g.id] - pol.intentions[g.id]) - (e.social.mobilisation ? 5 : 0),
  })).sort((a, b) => a.cible - b.cible);
  c.mecontent = attentes[0].id;
  c.satisfaction = borner(c.satisfaction + 0.2 * (attentes[0].cible - c.satisfaction) + (c.choc ?? 0), 0, 100);
  c.choc = 0;
  c.violations = violations;
  // Revendications internes de la CDU/CSU : leur non-respect pèse sur la popularité chez les entrepreneurs
  if (violations.CDUCSU) e.social.groupes.entrepreneurs.chocs -= 0.5 * violations.CDUCSU;
  if (c.satisfaction < 20) c.trimestresCrise += 1; else c.trimestresCrise = 0;
  if (c.trimestresCrise >= 2) {
    c.rompue = true;
    return { rupture: true };
  }
  return null;
}

/** Intentions de vote allemandes, mises à jour selon la situation. */
function majIntentions(e) {
  const i = e.politique.intentions;
  const m = e.macro;
  // Tout se mesure par rapport au départ : sondages, popularité et chômage du premier jour
  const d = e.politique.departIntentions ?? { CDUCSU: 19, AFD: 28, SPD: 14, popularite: 20, chomage: 6.4 };
  const pop = e.social.popularite - d.popularite, chomage = m.chomage - d.chomage;
  const cibleUnion = d.CDUCSU + 0.35 * pop + 0.8 * (m.croissanceAnnuelle - 1) - 0.6 * chomage + 0.7 * effetParole(e);
  const cibleAfD = d.AFD - 0.25 * pop + 0.6 * chomage + 1.5 * Math.max(0, m.inflation - 2.5) + (e.politique.chocAfD ?? 0);
  const cibleSPD = d.SPD + 0.1 * ((e.politique.coalition?.satisfaction ?? 45) - 45) + 0.1 * pop;
  i.CDUCSU = borner(i.CDUCSU + 0.25 * (cibleUnion - i.CDUCSU), 8, 45);
  i.AFD = borner(i.AFD + 0.25 * (cibleAfD - i.AFD), 8, 45);
  i.SPD = borner(i.SPD + 0.25 * (cibleSPD - i.SPD), 5, 30);
  // Les Verts, Die Linke et les autres se partagent le reste, dans leurs proportions : le total fait toujours 100 %
  const reste = Object.keys(i).filter((k) => !['CDUCSU', 'AFD', 'SPD'].includes(k));
  const place = Math.max(10, 100 - i.CDUCSU - i.AFD - i.SPD) / reste.reduce((s, k) => s + i[k], 0);
  for (const k of reste) i[k] *= place;
  e.politique.chocAfD = (e.politique.chocAfD ?? 0) * 0.8;
}

/** Élection présidentielle française (au T2 2027). */
function presidentielle(e, alea) {
  const pol = e.politique;
  // 2027 se joue à quelques mois des sondages de départ, avant même la campagne : 3 points d'écart type, 2 ensuite
  const part = projectionPresidentielle(e) + alea.normale(0, pol.presidentielles?.length ? 2 : 3);
  pol.presidentielle = { ...pol.presidentielle, tenue: true, resultat: part };
  const victoire = part >= 50;
  const lib = libelleTrimestre(e.trimestre);
  let defaiteLegislatives = null;
  pol.presidentielles = [...(pol.presidentielles ?? []), { annee: e.trimestre.annee, part, victoire }];
  if (victoire) {
    e.journal.push({ tour: e.tour, trimestre: lib, type: 'election', texte: `Présidentielle : la candidate ou le candidat de votre camp l'emporte avec ${part.toFixed(1).replace('.', ',')} % au second tour.${e.role === 'president' ? ' Vous incarnez désormais le nouveau président, issu de votre camp.' : ''}` });
    // Législatives qui suivent : le « fait majoritaire » donne un élan au camp présidentiel (hypothèse : 8 points + l'avance du second tour)
    legislativesFrance(e, alea, 8 + 0.8 * (part - 50));
    defaiteLegislatives = apresLegislatives(e).defaite ?? null;
    etatDeGrace(e, familleCamp(e));
  } else {
    pol.cohabitation = true;
    e.journal.push({ tour: e.tour, trimestre: lib, type: 'election', texte: `Présidentielle : ${adversairePresidentielle(e).vainqueur} l'emporte (${(100 - part).toFixed(1).replace('.', ',')} % au second tour). Votre camp perd l'Élysée.` });
  }
  // Partie longue : la présidentielle suivante repart d'un duel serré (48/52, usure du pouvoir),
  // puis bouge avec l'évolution de la situation pendant le nouveau quinquennat
  if (e.horizon) {
    pol.presidentielle = { ...pol.presidentielle, partCamp: 48, tenue: false, reference: { popularite: e.social.popularite, croissance: e.macro.croissanceAnnuelle, chomage: e.macro.chomage, inflation: e.macro.inflation, cohesion: e.social.cohesion } };
  }
  return { victoire, part, defaite: defaiteLegislatives };
}

/** Alliances qui garderaient la chancellerie à la CDU/CSU, dans l'ordre où elle les cherche ; aucune avec l'AfD ni Die Linke. */
export const COALITIONS_DU_CHANCELIER = [['CDUCSU', 'SPD'], ['CDUCSU', 'GRUENE'], ['CDUCSU', 'SPD', 'GRUENE']];

/** Élection fédérale allemande. */
function electionFederale(e, alea) {
  const pol = e.politique;
  majIntentions(e);
  const i = surCent(Object.fromEntries(Object.entries(pol.intentions).map(([k, v]) => [k, Math.max(0, v + alea.normale(0, 1))])));
  const representes = ['CDUCSU', 'AFD', 'SPD', 'GRUENE', 'LINKE'].filter((k) => (i[k] ?? 0) >= 5);
  const total = representes.reduce((s, k) => s + i[k], 0);
  const sieges = Object.fromEntries(representes.map((k) => [k, Math.round(630 * i[k] / total)]));
  for (const g of pol.groupes) g.sieges = sieges[g.id] ?? 0;
  const majorite = 316;
  const possible = COALITIONS_DU_CHANCELIER.find((c) => c.reduce((s, k) => s + (sieges[k] ?? 0), 0) >= majorite);
  const premierHorsAfD = (sieges.CDUCSU ?? 0) >= Math.max(sieges.SPD ?? 0, sieges.GRUENE ?? 0);
  const victoire = !!possible && premierHorsAfD;
  const devant = ['SPD', 'GRUENE'].find((k) => (sieges[k] ?? 0) > (sieges.CDUCSU ?? 0));
  const issue = victoire ? `Une coalition ${enumeration(possible.map((k) => NOMS_PARTIS_ALLEMANDS[k]))} dispose de la majorité : vous restez chancelier.`
    : possible && devant ? `La CDU/CSU n'est plus le premier parti hors AfD : ${devant === 'SPD' ? 'le SPD la devance' : 'les Verts la devancent'}, et vous perdez la chancellerie.`
      : 'Aucune majorité sans l\'AfD ne se dessine autour de la CDU/CSU : vous perdez la chancellerie.';
  const lib = libelleTrimestre(e.trimestre);
  e.journal.push({ tour: e.tour, trimestre: lib, type: 'election', texte: `Élections fédérales : CDU/CSU ${i.CDUCSU.toFixed(1).replace('.', ',')} %, AfD ${i.AFD.toFixed(1).replace('.', ',')} %, SPD ${i.SPD.toFixed(1).replace('.', ',')} %. ${issue}` });
  if (victoire && pol.coalition) {
    const sortants = pol.coalition.allies;
    installerCoalition(e, possible);
    Object.assign(pol.coalition, { rompue: false, satisfaction: 55, trimestresCrise: 0 });
    pol.bundesrat.soutien = voixAcquises(e);
    const entrants = pol.coalition.allies.filter((p) => !sortants?.includes(p));
    if (entrants.length) e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `${phraseAllies(entrants, 'entre', 'entrent')} au gouvernement. Leur accord devient nécessaire pour chaque texte ; en échange, la coalition dispose de ${pol.bundesrat.soutien} voix sûres au Bundesrat, sur ${pol.bundesrat.majorite} nécessaires.` });
  }
  pol.dernierScrutin = { victoire, tour: e.tour, intentions: i, coalition: possible ?? null };
  return { victoire, intentions: i, sieges };
}

/**
 * Mise à jour politique de fin de trimestre : satisfactions, coalition,
 * censure spontanée, élections prévues au calendrier.
 * @returns {object} { defaite: { cause, texte } | null }
 */
export function majPolitique(e, alea, decisions = {}) {
  const pol = e.politique;
  const lib = libelleTrimestre(e.trimestre);
  calculerPositions(e);
  majSatisfactions(e);
  let defaite = null;

  if (e.pays === 'etatsUnis') {
    // Shutdown en cours : nouvelle tentative de financement provisoire à chaque trimestre
    if (pol.shutdown && pol.shutdown.debut !== e.tour) voterBudgetEtatsUnis(e, 'auto_cr');
    const d = gererPlafondDette(e, decisions.plafondDette);
    if (d) defaite = d;
  } else if (e.pays === 'allemagne') {
    majLaender(e);
    majIntentions(e);
    const r = majCoalition(e);
    if (r?.rupture) {
      e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `Rupture de la coalition : ${nomAllies(e, 'le', [allieMecontent(e)])} ${accordAllies([allieMecontent(e)], 'quitte', 'quittent')} le gouvernement. Vous posez la question de confiance, qui ouvre la voie à des élections anticipées.` });
      const el = electionFederale(e, alea);
      if (e.horizon) replanifier(e, 'legislatives', 4);
      if (!el.victoire) defaite = { cause: 'coalition', texte: 'La coalition s\'est rompue et les élections anticipées vous ont fait perdre la chancellerie.' };
    }
  } else {
    // Motion de censure spontanée (article 49.2) : il faut une hostilité nettement plus forte
    // qu'en réponse à un 49.3, car l'opposition doit en prendre l'initiative et s'unir.
    const censure = motionCensure(e, 0.4);
    const grace = (pol.graceJusqua ?? 0) >= e.tour;
    if (censure.adoptee && !grace && alea.tirage(0.5)) {
      noterMotion(e, censure, '49.2', 'Motion de censure de l\'opposition');
      e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `Motion de censure spontanée adoptée (${censure.voix} voix) : le gouvernement est renversé.` });
      defaite = { cause: 'censure', texte: 'Une motion de censure a renversé votre gouvernement.' };
    }
    // Dissolution demandée par le joueur (article 12 : pas de nouvelle dissolution dans l'année qui suit)
    if (decisions.dissolution && !defaite) {
      const d = pol.derniereDissolution;
      const ecart = (e.trimestre.annee - d.annee) * 4 + (e.trimestre.t - d.t);
      const accord = accordPresident(e, 'dissolution');
      if (ecart >= 4 && !pol.cohabitation && !accord.accord) {
        e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: accord.raison });
      } else if (ecart >= 4 && !pol.cohabitation) {
        // Article 12 : après consultation du Premier ministre et des présidents des assemblées ; le résultat découle des intentions de vote
        e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: 'Dissolution de l\'Assemblée nationale (article 12), après consultation du Premier ministre et des présidents des deux assemblées. Les élections ont lieu dans les vingt à quarante jours.' });
        legislativesFrance(e, alea, 0);
        pol.derniereDissolution = { ...e.trimestre };
        const apres = apresLegislatives(e);
        if (apres.defaite) defaite = apres.defaite;
        majSatisfactions(e);
      }
    }
  }

  // Allemagne : question de confiance (article 68 de la Loi fondamentale)
  if (e.pays === 'allemagne' && decisions.questionConfiance && !defaite) {
    const c = pol.coalition;
    if (!c.rompue && c.satisfaction >= 30) {
      c.satisfaction = Math.min(100, c.satisfaction + 10);
      pol.chocInstabilite = (pol.chocInstabilite ?? 0) - 0.05;
      e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: 'Question de confiance : le Bundestag vous renouvelle sa confiance. La coalition se ressoude, pour un temps.' });
    } else {
      e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: 'Question de confiance perdue : le président fédéral dissout le Bundestag (comme en décembre 2024). Élections anticipées.' });
      const el = electionFederale(e, alea);
      if (e.horizon) replanifier(e, 'legislatives', 4);
      if (!el.victoire) defaite = { cause: 'election', texte: 'Les élections anticipées après la question de confiance vous ont fait perdre la chancellerie.' };
    }
  }

  // Élections intermédiaires et nationales du calendrier (régionales, Länder, européennes, mi-mandat, présidentielle américaine)
  const dEl = electionsDuTrimestre(e, alea);
  if (dEl) defaite = defaite ?? dEl;
  majSatisfactions(e);

  // Élections prévues au calendrier
  for (const ech of (e.statique.calendrier.echeances || [])) {
    if (ech.annee !== e.trimestre.annee || ech.t !== e.trimestre.t) continue;
    if (ech.type === 'presidentielle' && e.pays === 'france') {
      const r = presidentielle(e, alea);
      if (r.defaite) defaite = defaite ?? r.defaite;
      if (!r.victoire) defaite = { cause: 'presidentielle', texte: e.role === 'president' ? 'Le candidat de votre camp a perdu l\'élection présidentielle : vous quittez l\'Élysée.' : 'Votre camp a perdu l\'élection présidentielle : un nouveau Premier ministre est nommé.' };
    }
    if (ech.type === 'legislatives' && e.pays === 'allemagne') {
      const r = electionFederale(e, alea);
      if (!r.victoire) defaite = { cause: 'election', texte: 'Vous avez perdu les élections fédérales.' };
    }
  }
  return { defaite };
}

/**
 * Président de la République (France) : profils de Premier ministre qu'il peut
 * nommer. Le profil change la position des groupes à l'Assemblée : un Premier
 * ministre de droite fait entrer LR au gouvernement et passer le PS dans
 * l'opposition ; un Premier ministre socialiste fait l'inverse (hypothèses de jeu).
 */
export const PROFILS_PREMIER_MINISTRE = {
  camp: { nom: 'Issu de votre camp (bloc central)', description: 'Statu quo : le bloc central gouverne, LR soutient au cas par cas, le PS est le groupe pivot.', postures: {} },
  droite: { nom: 'Issu de la droite (LR)', description: 'LR entre au gouvernement ; le PS passe dans l\'opposition. Les réformes de droite passent plus facilement, la censure de gauche menace davantage.', postures: { DR: 'gouvernement', SOC: 'opposition', LIOT: 'pivot' } },
  gauche: { nom: 'Issu du Parti socialiste', description: 'Le PS entre au gouvernement, les écologistes deviennent le groupe pivot ; LR passe dans l\'opposition. Les réformes sociales passent plus facilement.', postures: { SOC: 'gouvernement', ECOS: 'pivot', DR: 'opposition', HOR: 'soutien' } },
  technocrate: { nom: 'Technicien sans étiquette', description: 'Haut fonctionnaire ou personnalité de la société civile : aucun groupe ne change de camp, mais les pivots acceptent plus volontiers des compromis.', postures: {}, concessions: 0.15 },
};

/**
 * Profils de Premier ministre proposés au président selon son camp. Pour le
 * bloc central, ceux de PROFILS_PREMIER_MINISTRE (positions relatives à la
 * situation réelle). Pour un autre camp, les profils décrivent des coalitions
 * complètes : votre camp, le bloc central, la droite (LR), la gauche (PS),
 * ou un technicien.
 */
export function profilsPremierMinistre(e) {
  const camp = campDe(e);
  if (!camp || camp.id === CAMP_DEFAUT) return PROFILS_PREMIER_MINISTRE;
  const nomCamp = `Issu de votre camp (${camp.court})`;
  if (camp.coalition === 'centrale') return { ...PROFILS_PREMIER_MINISTRE, camp: { ...PROFILS_PREMIER_MINISTRE.camp, nom: nomCamp } };
  const profils = { camp: { nom: nomCamp, description: COALITIONS[camp.coalition].resume, postures: {} } };
  profils.centre = { nom: 'Issu du bloc central', description: `${COALITIONS.centrale.resume} Votre parti quitte le gouvernement.`, postures: posturesCoalition('centrale') };
  if (camp.coalition !== 'socleDroite') profils.droite = { nom: PROFILS_PREMIER_MINISTRE.droite.nom, description: COALITIONS.socleDroite.resume, postures: posturesCoalition('socleDroite') };
  if (camp.coalition !== 'gaucheGouvernement') profils.gauche = { nom: PROFILS_PREMIER_MINISTRE.gauche.nom, description: COALITIONS.gaucheGouvernement.resume, postures: posturesCoalition('gaucheGouvernement') };
  profils.technocrate = PROFILS_PREMIER_MINISTRE.technocrate;
  return profils;
}

/**
 * Le président nomme un nouveau Premier ministre : les groupes reprennent leur
 * position de départ, puis celle qu'implique le profil choisi. Un nouveau
 * gouvernement bénéficie de deux trimestres de répit, mais chaque changement
 * ajoute de l'instabilité.
 */
export function nommerPremierMinistre(e, profil) {
  const def = e.pays === 'france' ? profilsPremierMinistre(e)[profil] : null;
  const pol = e.politique;
  if (!def || e.pays !== 'france') return { erreur: 'Profil inconnu.' };
  if (pol.premierMinistre?.profil === profil) return { erreur: 'Ce profil est déjà à Matignon.' };
  for (const g of pol.groupes) {
    g.posture = def.postures[g.id] ?? g.postureInitiale ?? g.posture;
    g.concessions = def.concessions && ['pivot', 'soutien'].includes(g.posture) ? def.concessions : 0;
  }
  pol.premierMinistre = { profil, depuis: e.tour };
  pol.nominations = (pol.nominations ?? 0) + 1;
  if (e.institutions) e.institutions.entente = ENTENTE_PROFIL[profil] ?? 60;
  pol.graceJusqua = e.tour + 1;
  pol.chocInstabilite = (pol.chocInstabilite ?? 0) + 0.03;
  for (const g of Object.values(e.social.groupes)) g.chocs += 1; // nouveau gouvernement : brève embellie
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique', texte: `Vous nommez un nouveau Premier ministre : ${def.nom.toLowerCase()}. ${def.description}` });
  calculerPositions(e);
  majSatisfactions(e);
  return { ok: true };
}

/**
 * Partie longue (France) : un gouvernement renversé n'arrête pas la partie.
 * Le président de la République nomme un nouveau Premier ministre issu du
 * même camp, que le joueur incarne (Michel Barnier, renversé en décembre
 * 2024, a été remplacé par François Bayrou ; Sébastien Lecornu a été
 * reconduit en octobre 2025 quelques jours après sa démission). Coût :
 * crédibilité, instabilité, concessions à renégocier ; un budget censuré
 * est remplacé par une loi spéciale. Deux trimestres de répit suivent.
 */
export function remaniement(e, { budget = false, cause = 'censure' } = {}) {
  const pol = e.politique;
  pol.gouvernementsRenverses = (pol.gouvernementsRenverses ?? 0) + 1;
  if (e.institutions && !e.institutions.cohabitation) e.institutions.entente = ententeDepart(e);
  if (budget) {
    for (const [id, v] of Object.entries(pol.variationsDebutAnnee)) if (e.budget[id]) e.budget[id].variationVolume = v;
    e.ciblesPIB = { ...(pol.ciblesDebutAnnee ?? {}) };
    e.ciblesMd = { ...(pol.ciblesMdDebutAnnee ?? {}) };
    for (const [id, t] of Object.entries(pol.tauxDebutAnnee)) if (e.impots[id] && t !== null && t !== undefined) e.impots[id].taux = t;
  }
  pol.chocInstabilite = (pol.chocInstabilite ?? 0) + 0.1;
  e.finances.credibilite = borner(e.finances.credibilite - 0.08, -1, 1);
  for (const g of pol.groupes) g.concessions = 0;
  pol.graceJusqua = e.tour + 2;
  const suite = e.institutions?.cohabitation
    ? 'Vous nommez un nouveau Premier ministre issu de la majorité de l\'Assemblée.'
    : e.role === 'president'
      ? 'Vous nommez un nouveau Premier ministre, du même profil.'
      : 'Le président de la République nomme un nouveau Premier ministre issu de votre camp : vous en reprenez la direction.';
  const debut = cause === 'demission'
    ? 'À la demande du président de la République, le Premier ministre remet la démission du Gouvernement'
    : 'Le gouvernement est renversé';
  const texte = `${debut} (${pol.gouvernementsRenverses}${pol.gouvernementsRenverses === 1 ? 'er' : 'e'} changement de gouvernement depuis le début de la partie). ${suite}${budget ? ' Une loi spéciale reconduit le budget de l\'année précédente.' : ''}`;
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique', texte });
  return texte;
}

/** Pronostic d'un texte au Congrès, par la procédure ordinaire et par la réconciliation (null s'il n'y a rien à voter). */
function prevoirTexteAmericain(e, reformes, impots) {
  if (vide(reformes, impots)) return null;
  const vote = voterAuCongres(e, reformes, impots);
  const tri = trierReconciliation(reformes, impots);
  const parReconciliation = vide(tri.reformes, tri.impots) ? null : voterAuCongres(e, tri.reformes, tri.impots);
  return {
    ...vote,
    senat: { pour: vote.senat.pour, obstruction: e.politique.senat.obstruction },
    reconciliation: parReconciliation && { adopte: parReconciliation.adopte, pour: parReconciliation.pour, contre: parReconciliation.contre, senat: parReconciliation.senat.pour },
    reconciliationDisponible: !e.politique.reconciliations.includes(exerciceBudgetaire(e)),
    horsReconciliation: [...tri.exclues.map((r) => trouverReforme(r.id, e.pays)?.nom), ...tri.impotsExclus.map((id) => nomImpot(id))],
  };
}

/**
 * Prévision des votes pour l'interface, sans modifier l'état : vote du budget
 * avec les décisions en cours, vote des réformes proposées, menace de censure.
 * @param {object} e état déjà modifié par les décisions envisagées (copie)
 * @param {Array} reformes réformes proposées ce trimestre
 * @param {object} impots États-Unis : taux d'impôts soumis au Congrès avec elles
 * @param {string} procedure procédure choisie pour les réformes (Allemagne : 'conciliation')
 */
export function prevoirVotes(e, reformes = [], impots = {}, procedure = 'vote') {
  calculerPositions(e);
  majSatisfactions(e);
  const budget = voter(e, e.politique.positions, { social: 1.5, fiscal: 1.5, rigueur: 1.5 });
  const censure = e.pays === 'france' ? motionCensure(e) : null;
  const senatBudget = e.pays === 'etatsUnis' ? voteSenat(e, e.politique.positions, { social: 1.5, fiscal: 1.5, rigueur: 1.5 }).pour : null;
  // États-Unis : que donneraient, à défaut, un financement provisoire ou un compromis avec l'autre parti ?
  const essai = (procedure) => {
    const x = structuredClone(e);
    if (procedure === 'compromis') concederAuParti(x);
    const s = scrutinBudgetEtatsUnis(x, procedure);
    return { pour: s.vote.pour, contre: s.vote.contre, senat: s.senat.pour, adopte: s.adopte };
  };
  const secours = e.pays === 'etatsUnis' ? { provisoire: essai('cr'), compromis: essai('compromis') } : {};
  let texte = null;
  const legislatives = reformes.filter((r) => exigeVote(e, trouverReforme(r.id, e.pays)));
  if (e.pays === 'etatsUnis') texte = prevoirTexteAmericain(e, legislatives, impots);
  else if (legislatives.length) {
    const positions = calculerPositions(e, legislatives);
    const saillance = saillanceReformes(legislatives, e.pays);
    const loi = e.pays === 'allemagne' ? parcoursLoi(e, legislatives, procedure) : null;
    texte = loi ? { ...loi.bundestag, adopte: loi.adopte, loi } : voterTexte(e, legislatives);
    if (e.pays === 'france' && e.institutions) {
      const ordinaires = legislatives.filter((r) => !trouverReforme(r.id, e.pays)?.majoriteRenforcee);
      const constitutionnelles = legislatives.filter((r) => trouverReforme(r.id, e.pays)?.majoriteRenforcee);
      const s = ordinaires.length ? voteSenatTexte(e, ordinaires) : null;
      texte.senatFrance = s ? { pour: s.pour, contre: s.contre, abstention: s.abstention, adopte: s.adopte } : null;
      if (constitutionnelles.length) {
        const rev = revisionConstitutionnelle(e, constitutionnelles);
        texte.revision = { adopte: rev.adopte, raison: rev.raison, senat: { pour: rev.senat.pour, contre: rev.senat.contre }, congres: rev.congres };
      }
    }
    if (e.pays === 'france') {
      const sauvegarde = e.politique.groupes.map((g) => g.satisfaction);
      for (const g of e.politique.groupes) g.satisfaction = satisfaction(e, g, positions, saillance);
      texte.censureApres493 = motionCensure(e, -0.2);
      e.politique.groupes.forEach((g, i) => { g.satisfaction = sauvegarde[i]; });
    }
  }
  return {
    budget: { ...resumeVote(budget), senat: senatBudget, ...secours },
    censure: censure ? { voix: censure.voix, majorite: censure.majorite, adoptee: censure.adoptee } : null,
    texte: texte ? { ...resumeVote(texte), censureApres493: texte.censureApres493 ? { voix: texte.censureApres493.voix, majorite: texte.censureApres493.majorite, adoptee: texte.censureApres493.adoptee } : null, senatFrance: texte.senatFrance ?? null, revision: texte.revision ?? null, loi: texte.loi ?? null, senat: texte.senat, reconciliation: texte.reconciliation, reconciliationDisponible: texte.reconciliationDisponible, horsReconciliation: texte.horsReconciliation } : null,
    satisfactions: e.politique.groupes.map((g) => ({ id: g.id, nom: g.nom, sieges: g.sieges, satisfaction: g.satisfaction, posture: g.posture, couleur: g.couleur })),
  };
}
