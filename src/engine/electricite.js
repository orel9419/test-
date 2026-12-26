/**
 * Électricité : production, consommation, échanges, prix, émissions et
 * sécurité d'approvisionnement. France : parc nucléaire réacteur par réacteur
 * (âge, visites décennales, décisions de l'ASNR, EPR2) ; Allemagne et
 * États-Unis : par filière.
 *
 * Deux trajectoires sont calculées chaque trimestre :
 * - la référence : politique en vigueur (PPE3 en France) et réformes adoptées ;
 * - la trajectoire réelle : la même, plus les décisions prises dans l'onglet
 *   Énergie et les aléas (canicules, hydraulicité, vent, défaut générique,
 *   décisions de l'ASNR, retards de chantier, vagues de froid).
 * Seul l'écart entre les deux touche l'économie (balance énergétique, prix de
 * l'énergie, émissions, budget). Les réformes énergétiques, déjà chiffrées par
 * ailleurs, jouent sur les deux trajectoires : elles ne sont pas comptées deux
 * fois, et une partie sans décision ni aléa reste identique à ce qu'elle était
 * avant ce module.
 *
 * Les aléas ont leur propre générateur (même principe que le monde) : deux
 * parties aux décisions différentes traversent les mêmes canicules et les mêmes
 * hivers.
 */
import { creerAleatoire } from './aleatoire.js';
import { appliquerChocs } from './social.js';
import { libelleTrimestre } from './calendrier.js';
import { REACTEURS_FRANCE, PALIERS, EPR2, DEPART_ELECTRICITE, FILIERES, INTERCONNEXIONS, gwInterconnexions } from '../data/energie.js';
import {
  initialiserNucleaire, appliquerDecisionsNucleaire, avancerNucleaire, slotsLances, probabiliteAvecProgramme,
  bonusDisponibilite, perteSaturation, unitesHorsProgramme, etatReacteurScore, coutReacteur, possibiliteProlongation,
  serviceEPR2,
} from './nucleaire.js';
import { PROLONGATIONS } from '../data/nucleaire.js';
import { rythmesDefis } from '../data/reformesDefis.js';

const borner = (x, a, b) => Math.min(b, Math.max(a, x));
const HEURES = 8.76; // milliers d'heures par an : GW × 8,76 × facteur = TWh par an
const RENOUVELABLES = ['solaire', 'eolienTerrestre', 'eolienMer'];
const RYTHMES = ['solaire', 'eolienTerrestre', 'eolienMer', 'batteries', 'electrification'];
const SAISON_PRIX = { 1: 1.25, 2: 0.8, 3: 0.85, 4: 1.15 };
/** Leviers de rythme : nom et unité (GW installés par an ; TWh de consommation ajoutés par an pour l'électrification). */
export const RYTHMES_ELECTRICITE = {
  solaire: { nom: 'Solaire', unite: 'GW par an' },
  eolienTerrestre: { nom: 'Éolien terrestre', unite: 'GW par an' },
  eolienMer: { nom: 'Éolien en mer', unite: 'GW par an' },
  batteries: { nom: 'Batteries', unite: 'GW par an' },
  electrification: { nom: 'Électrification des usages', unite: 'TWh par an' },
};

/** Paramètres de jeu (hypothèses, calibrées sur les bilans 2023 à 2025 de RTE pour la France). */
const P = {
  kdBase: 0.705,            // facteur de production moyen d'un réacteur (373 TWh en 2025, 350 à 370 attendus par EDF en 2026)
  kdHiver: 0.88,            // disponibilité d'un réacteur en service lors de la pointe d'hiver
  kdEPR2: 0.8,
  fossileMin: 10,           // TWh : cogénérations et besoins locaux, même quand le bas carbone abonde
  seuilBasCarbone: 575,     // TWh : en dessous, le gaz complète (2023 : 461 TWh bas carbone → 32 TWh fossiles)
  pente: 0.19,              // TWh de gaz par TWh bas carbone manquant
  emissionGaz: 0.48,        // tCO2 par MWh (moyenne des centrales à gaz et au fioul françaises)
  emissionCharbon: 1.0,
  emissionBio: 0.15,        // part fossile des déchets incinérés
  croissanceDemande: { france: 0, allemagne: 0, etatsUnis: 0.015 }, // par an, hors électrification (centres de données aux États-Unis)
  co2Electrification: 0.55, // MtCO2 évitées par TWh d'électricité consommé à la place des fossiles (2,5 TWh de pétrole et de gaz à 0,22 t par MWh)
  coutElectrification: 0.8, // Md€ par an d'aides par TWh par an d'électrification en plus du rythme de référence (≈ 400 000 voitures ou 200 000 pompes à chaleur)
  pointeElectrification: 0.6, // élasticité de la pointe d'hiver à la consommation (recharge pilotée, industrie)
  partModulationNucleaire: 0.7, // part de l'excédent non exportable absorbée par la modulation du nucléaire (le reste : écrêtement éolien et solaire)
  elasticitePib: 0.3,
  // Probabilités d'autorisation par l'ASNR au réexamen de 40, 50, 60 et 70 ans (hypothèses)
  asn: { 4: 0.995, 5: 0.97, 6: 0.8, 7: 0.6 },
  asnPrepare: { 6: 0.93, 7: 0.8 },
  indemniteParAn: 0.1,      // Md€ par année d'exploitation perdue avant 60 ans, pour 900 MW (Fessenheim : 377 M€ fixes, plus une part variable)
};

/** Années décimales (milieu du trimestre). */
const dateDe = ({ annee, t }) => annee + (t - 1) / 4 + 0.125;

const entree = (e, id) => e.reformes?.actives?.find((a) => a.id === id && !a.diplomatique && a.appliquee) ?? null;
const sature = (x, echelle) => 1 - Math.exp(-Math.max(0, x) / echelle);

/** Facteur de prix mondial de l'énergie (1 = avant la guerre en Iran ; environ 2 fin 2026). */
const facteurGaz = (e) => (e.monde?.energie ?? 100) * (e.international?.facteurEnergie ?? 1) / 100;

// ======================================================================
// INITIALISATION
// ======================================================================
/** Trimestre de départ des données (bilans 2025, capacités de fin 2025, situation de l'automne 2026). */
const DEBUT = { annee: 2026, t: 4 };

export function initialiserElectricite(e) {
  const d = DEPART_ELECTRICITE[e.pays];
  if (!d) return null;
  const graine = (((e.graine ?? 1) ^ 0x5bd1e995) >>> 0) || 1;
  const tard = dateDe(e.trimestre) > dateDe(DEBUT) + 0.01;
  const st = {
    pays: e.pays,
    graine,
    debut: tard ? { ...DEBUT } : { ...e.trimestre },
    pib0: e.macro.pibReel,
    gaz0: facteurGaz(e),
    politique: {
      rythmes: { ...d.rythmes },
      charbon: 'loi', gaz: 'reference', nucleaireNeuf: null, credits: false,
      effacement: false, turbines: false, reserveCharbon: false,
    },
    reacteurs: {},           // France, trajectoire réelle : { id: { ferme, arret, hausse, vd } }
    nucleaire: initialiserNucleaire(e), // France : prolongations, EPR2 hors programme, cycle du combustible
    indemnites: [],          // indemnités de fermeture en cours de versement
    capacites: { reel: { ...d.capacites }, ref: { ...d.capacites } },
    aleas: { hydraulicite: 1, vent: 1, canicule: false, froid: false, defaut: null, retardEPR2: 0, retardsEPR2: [] },
    prix: null,
    dernier: null,
    effets: { soldeEnergie: 0, emissions: 0, facteurPrix: 1, depenses: 0, chocPIB: 0 },
    evenements: [],
    historique: [],
    cumul: null,
  };
  // Partie sauvegardée avant ce module : capacités rattrapées depuis le départ (les deux trajectoires restent égales)
  if (tard) {
    let q = { ...DEBUT };
    let garde = 0;
    while (dateDe(q) < dateDe(e.trimestre) - 0.01 && garde++ < 200) {
      q = q.t === 4 ? { annee: q.annee + 1, t: 1 } : { annee: q.annee, t: q.t + 1 };
      avancerCapacites(e, st, 'reel', dateDe(q));
      avancerCapacites(e, st, 'ref', dateDe(q));
    }
  }
  // Premier bilan (trimestre de départ, sans aléa)
  const ctx = contexte(e, st);
  const reel = bilanPhysique(e, st, 'reel', e.trimestre, ctx);
  const ref = bilanPhysique(e, st, 'ref', e.trimestre, ctx);
  st.depart = { exportations: ref.exportations, tension: ref.tension, prixBrut: null };
  st.prix = initialiserPrix(e, st, reel);
  completerPrix(e, st, reel, ref, true);
  st.dernier = { reel, ref, trimestre: libelleTrimestre(e.trimestre) };
  st.trimestres = [];
  if (e.pays === 'france') {
    st.echanges = {
      twh: reel.exportations, valeur: valeurExportationsElectricite(reel), prix: reel.prixGrosAnnuel,
      twhRef: ref.exportations, valeurRef: valeurExportationsElectricite(ref),
      plafond: plafondExportations(e, ctx), ecretement: reel.ecretement, gwInterconnexions: ctx.gwInterconnexions ?? 0,
      bonusTWh: ctx.exportBonus ?? 0,
    };
  }
  return st;
}

/** Point de l'historique trimestriel (graphiques). */
function pointTrimestre(e, reel, ref) {
  return {
    trimestre: libelleTrimestre(e.trimestre),
    nucleaire: reel.production.nucleaire ?? 0,
    renouvelables: (reel.production.hydraulique ?? 0) + (reel.production.eolienTerrestre ?? 0) + (reel.production.eolienMer ?? 0) + (reel.production.solaire ?? 0),
    fossiles: (reel.production.gaz ?? 0) + (reel.production.charbon ?? 0),
    exportations: reel.exportations,
    demande: reel.demande,
    prixGros: reel.prixGros,
    tarif: reel.tarif ?? null,
    prixDetail: reel.prixDetail ?? null,
    emissions: reel.emissions,
    emissionsRef: ref.emissions,
    partBasCarbone: reel.partBasCarbone,
    marge: reel.marge,
  };
}

/** Prix de départ : moyenne lissée (France : tarif réglementé de l'été 2026). */
function initialiserPrix(e, st, b) {
  const d = DEPART_ELECTRICITE[e.pays];
  const brut = prixGrosAnnuel(e, st, b, true);
  st.depart.prixBrut = brut;
  if (e.pays === 'france') {
    const eff = prixEffectif(brut, d.seuilVNU);
    // Une partie de la hausse de 2026 est déjà dans les contrats : le reste arrivera au fil des révisions du tarif
    const lisse = 0.6 * d.prixGros2025 + 0.4 * eff;
    return { lisse, lisseRef: lisse, lisse0: lisse, tarif: d.tarif, tarifRef: d.tarif, reseau: 1, reseauRef: 1 };
  }
  return { lisse: 100, lisseRef: 100, lisse0: 100, detail: 100, detailRef: 100, reseau: 1, reseauRef: 1 };
}

// ======================================================================
// CONTEXTE COMMUN AUX DEUX TRAJECTOIRES (réformes, demande, prix mondiaux)
// ======================================================================
export function contexteElectricite(e) { return e.electricite ? contexte(e, e.electricite) : null; }

function contexte(e, st) {
  const an = dateDe(e.trimestre);
  const annees = Math.max(0, an - dateDe(st.debut));
  const d = DEPART_ELECTRICITE[e.pays];
  const pib = (e.macro?.pibReel ?? st.pib0) / st.pib0;
  // Demande : tendance (centres de données aux États-Unis) et activité économique ; l'électrification
  // (TWh ajoutés chaque année) est propre à chaque trajectoire et s'ajoute dans le bilan
  const ctx = { an, annees, d, demandeBase: demandeDepart(e.pays) * (1 + P.croissanceDemande[e.pays] * annees), facteurPib: Math.pow(pib, P.elasticitePib), gaz: facteurGaz(e) };
  if (e.pays === 'france') {
    // Réformes qui changent le parc (dans les deux trajectoires)
    const prolong = entree(e, 'prolongation_nucleaire');
    const age = (a) => e.tour - (a.tourEffet ?? e.tour);
    const rampe = (x, n) => Math.min(1, Math.max(0, (x + 1) / n));
    let kd = P.kdBase;
    if (prolong?.option === 'production_400') kd += 0.045 * rampe(age(prolong) - 4, 16) * (prolong.pilotage?.avis === 'reserve' ? 0.6 : 1);
    const plan = e.plans?.puissance_nucleaire;
    if (plan?.actif || plan?.stocks?.parc) kd += 0.02 * sature(plan.stocks?.parc ?? 0, 10);
    ctx.kd = kd;
    ctx.prepare = ['quatre_vingts', 'production_400'].includes(prolong?.option);
    ctx.epr2 = calendrierEPR2(e);
    const smr = entree(e, 'smr');
    ctx.smr = (smr?.option === 'prototype' || (plan?.stocks?.smr ?? 0) > 5) && an >= 2036 ? 0.2 : 0;
    // Interconnexions nouvelles (réforme) : plus d'exportations possibles, un peu plus de marge à la pointe d'hiver
    const inter = entree(e, 'interconnexions');
    const gw = inter ? gwInterconnexions(inter.option, age(inter) / 4) : 0;
    ctx.gwInterconnexions = gw;
    ctx.exportBonus = gw * (INTERCONNEXIONS[inter?.option]?.twhParGW ?? 0);
    ctx.margeInterconnexions = gw * (INTERCONNEXIONS[inter?.option]?.margeParGW ?? 0);
  }
  return ctx;
}

/**
 * Contexte « sans vos réformes électriques » (France) : ni EPR2 du programme, ni SMR, ni interconnexions
 * nouvelles, disponibilité de base du parc. Sert seulement à chiffrer ce que ces réformes apportent.
 */
function contexteSansReformes(ctx) {
  return { ...ctx, kd: P.kdBase, epr2: [], smr: 0, exportBonus: 0, margeInterconnexions: 0, gwInterconnexions: 0 };
}

/** Plafond des exportations nettes (TWh par an) : capacité d'échange aux frontières, projets décidés, réforme. */
export function plafondExportations(e, ctx) {
  const d = DEPART_ELECTRICITE[e.pays];
  // Nouvelles interconnexions décidées (golfe de Gascogne, mer Celtique), puis un lent renforcement
  return d.exportMax + 2.5 * Math.min(4, Math.max(0, ctx.an - 2027)) + Math.max(0, ctx.an - 2031) + (ctx.exportBonus ?? 0);
}

/** Valeur des exportations nettes d'électricité d'une trajectoire (Md€ par an ; France) : volume × prix de gros × 0,98 (2025 : 5,5 Md€). */
export function valeurExportationsElectricite(b) {
  return b.exportations * DEPART_ELECTRICITE.france.valeurExportations * b.prixGrosAnnuel / 1000;
}

/** Consommation de départ (TWh par an, y compris pompage et pertes de stockage). */
function demandeDepart(pays) {
  const d = DEPART_ELECTRICITE[pays];
  if (pays === 'france') return d.consommation2025 + 4;
  if (pays === 'allemagne') return Object.values(d.production2025).reduce((s, v) => s + v, 0) + d.importationsNettes2025;
  return d.production2025.total;
}

/**
 * Calendrier des EPR2 selon les réformes adoptées (identique dans les deux
 * trajectoires ; les retards aléatoires ne touchent que la trajectoire réelle).
 * Sans le vote du prêt de l'État (réforme « Nouveaux réacteurs nucléaires
 * EPR2 »), la décision d'EDF reste suspendue : pas de premier béton.
 */
export function calendrierEPR2(e) {
  const epr = entree(e, 'nucleaire_epr2');
  const plan = e.plans?.puissance_nucleaire;
  const unites = [];
  if (!epr || epr.option === 'renoncer') return unites;
  const anneeVote = e.trimestre && epr.tourAdoption ? anneeDuTour(e, epr.tourAdoption) : 2027;
  const beton = Math.max(EPR2.premierBeton, anneeVote + 0.5);
  // Les emplacements où le joueur a déjà lancé un EPR2 hors programme sortent du programme (pas de doublon)
  const lances = slotsLances(e.electricite?.nucleaire);
  const compte = {};
  const slot = (id) => { compte[id] = (compte[id] ?? 0) + 1; return `${id}-${compte[id]}`; };
  const phase1 = EPR2.phase1.map(([site, id], i) => ({ id: `epr2-${i + 1}`, site, siteId: id, slot: slot(id), phase: 1, beton: beton + i * EPR2.ecart, service: beton + EPR2.dureeChantier + i * EPR2.ecart }));
  unites.push(...phase1.filter((u) => !lances.has(u.slot)));
  if (epr.option === 'quatorze' || plan?.actif) {
    const vote2 = epr.option === 'quatorze' ? anneeVote : anneeDuTour(e, plan.tourAnnonce ?? e.tour);
    const decision = Math.max(EPR2.decisionPhase2, vote2 + 1);
    const debut = Math.max(decision + 1.5 + EPR2.dureeChantier, phase1.at(-1).service + EPR2.ecart);
    const phase2 = EPR2.phase2.map(([site, id], i) => ({ id: `epr2-${i + 7}`, site, siteId: id, slot: slot(id), phase: 2, beton: debut - EPR2.dureeChantier + i * EPR2.ecart, service: debut + i * EPR2.ecart }));
    unites.push(...phase2.filter((u) => !lances.has(u.slot)));
  }
  return unites;
}

/** Année (décimale) correspondant à un tour de la partie. */
function anneeDuTour(e, tour) {
  const ecart = (tour - e.tour) / 4;
  return dateDe(e.trimestre) + ecart;
}

// ======================================================================
// PARC NUCLÉAIRE (FRANCE)
// ======================================================================
/**
 * État d'un réacteur à une date, pour une trajectoire.
 * @returns {{ statut: string, kd: number, mw: number, age: number, hiver: number, prochaineVD: number|null }}
 */
export function etatReacteur(e, st, r, quand, traj, ctx) {
  const date = dateDe(quand);
  const age = date - (r.annee + 0.5);
  const o = traj === 'reel' ? st.reacteurs[r.id] : null;
  const k = quand.annee - r.annee;
  const prochaineVD = r.annee + 10 * (Math.floor(Math.max(0, k - (quand.t > 3 ? 0 : 1)) / 10) + 1);
  const mw = r.mw * (o?.hausse && e.tour >= o.hausse + 8 ? 1 + (PALIERS[r.palier]?.hausse ?? 0) : 1);
  if (o?.ferme) return { statut: 'ferme', kd: 0, mw, age, hiver: 0, motif: o.ferme.motif, prochaineVD: null };
  if (age >= 80) return { statut: 'ferme', kd: 0, mw, age, hiver: 0, motif: 'age', prochaineVD: null };
  // Visite décennale : l'arrêt (environ six mois à partir de 40 ans, trois avant) est programmé hors hiver ;
  // la perte de production est répartie sur l'année pour ne pas créer de faux pics saisonniers
  const decennie = k > 0 && k % 10 === 0 ? k / 10 : 0;
  const perteVD = decennie >= 4 ? 0.5 : decennie > 0 ? 0.25 : 0;
  const enVD = decennie > 0 && (decennie >= 4 ? quand.t === 2 || quand.t === 3 : quand.t === 2);
  if (o?.arret && e.tour <= o.arret.jusqua) return { statut: 'arret', kd: 0, mw, age, hiver: 0, motif: o.arret.motif, prochaineVD };
  let kd = ctx.kd * (1 - perteVD);
  let hiver = mw * P.kdHiver;
  if (traj === 'reel') {
    kd *= bonusDisponibilite(e, st, r);
    const def = st.aleas.defaut;
    if (def && e.tour <= def.jusqua && def.paliers.includes(r.palier)) { kd *= 0.45; hiver *= 0.45; }
    // Canicule : limites de température des rivières (pertes d'EDF de l'ordre de 1 à 3 TWh les étés les plus chauds)
    if (st.aleas.canicule && quand.t === 3) kd *= 1 - (0.5 + (st.aleas.intensite ?? 0.5)) * (r.fleuve && r.sud ? 0.07 : r.fleuve ? 0.015 : 0);
  }
  return { statut: enVD ? 'vd' : 'service', kd, mw, age, hiver, decennie: enVD ? decennie : undefined, prochaineVD };
}

/** Production nucléaire (TWh par an) et puissance disponible en hiver (GW). */
function parcNucleaire(e, st, traj, quand, ctx) {
  let twh = 0, hiver = 0, enService = 0, puissance = 0;
  for (const r of REACTEURS_FRANCE) {
    const s = etatReacteur(e, st, r, quand, traj, ctx);
    if (s.statut === 'ferme') continue;
    enService++;
    puissance += s.mw / 1000;
    twh += s.mw / 1000 * HEURES * s.kd;
    hiver += s.hiver / 1000;
  }
  // EPR2 : montée en charge la première année
  const date = dateDe(quand);
  let epr2 = 0;
  for (const u of ctx.epr2 ?? []) {
    const service = traj === 'reel' ? serviceEPR2(u, st.aleas) : u.service;
    if (date < service) continue;
    epr2++;
    const k = date - service < 1 ? 0.5 : P.kdEPR2;
    twh += EPR2.mw / 1000 * HEURES * k;
    hiver += EPR2.mw / 1000 * P.kdHiver;
    puissance += EPR2.mw / 1000;
  }
  if (ctx.smr) { twh += ctx.smr * HEURES * 0.8; hiver += ctx.smr * 0.9; puissance += ctx.smr; }
  if (traj === 'reel') {
    // EPR2 lancés un par un par le joueur (hors programme voté)
    for (const c of unitesHorsProgramme(st)) {
      if (date < c.service) continue;
      epr2++;
      twh += EPR2.mw / 1000 * HEURES * (date - c.service < 1 ? 0.5 : P.kdEPR2);
      hiver += EPR2.mw / 1000 * P.kdHiver;
      puissance += EPR2.mw / 1000;
    }
    // Piscines pleines : des réacteurs ne peuvent plus décharger leur combustible
    const perte = perteSaturation(st);
    if (perte > 0) { twh *= 1 - perte; hiver *= 1 - perte / 2; }
  }
  return { twh, hiver, enService, epr2, puissance };
}

// ======================================================================
// BILAN PHYSIQUE D'UNE TRAJECTOIRE
// ======================================================================
/**
 * Production par filière (TWh par an au rythme du trimestre), échanges,
 * émissions, marge de sécurité et tension du système.
 */
export function bilanPhysique(e, st, traj, quand, ctx) {
  const d = DEPART_ELECTRICITE[e.pays];
  const cap = st.capacites[traj];
  const reel = traj === 'reel';
  const vent = reel ? st.aleas.vent : 1;
  const hydrau = reel ? st.aleas.hydraulicite : 1;
  const f = d.facteurs;
  const prod = {
    hydraulique: cap.hydraulique * HEURES * f.hydraulique * hydrau,
    eolienTerrestre: cap.eolienTerrestre * HEURES * f.eolienTerrestre * vent,
    eolienMer: cap.eolienMer * HEURES * f.eolienMer * vent,
    solaire: cap.solaire * HEURES * f.solaire,
    bioenergies: cap.bioenergies * HEURES * f.bioenergies,
  };
  let nucleaire = { twh: 0, hiver: 0, enService: 0, epr2: 0, puissance: 0 };
  if (e.pays === 'france') nucleaire = parcNucleaire(e, st, traj, quand, ctx);
  else if (cap.nucleaire > 0) {
    nucleaire = { twh: cap.nucleaire * HEURES * f.nucleaire, hiver: cap.nucleaire * 0.95, enService: null, epr2: 0, puissance: cap.nucleaire };
  }
  prod.nucleaire = nucleaire.twh;
  const basCarbone = prod.nucleaire + prod.hydraulique + prod.eolienTerrestre + prod.eolienMer + prod.solaire + prod.bioenergies;
  const demande = (ctx.demandeBase + (cap.electrification ?? 0)) * ctx.facteurPib * (reel && st.aleas.froid && (quand.t === 1 || quand.t === 4) ? 1.02 : 1);
  let gaz = 0, charbon = 0, exportations = 0, ecretement = 0, importationsNettes = 0;
  if (e.pays === 'france') {
    const seuil = P.seuilBasCarbone * demande / demandeDepart('france');
    const fossile = Math.min((cap.gaz + cap.charbon) * HEURES * 0.6, P.fossileMin + P.pente * Math.max(0, seuil - basCarbone));
    charbon = cap.charbon > 0.5 ? Math.min(0.3, fossile) : 0;
    gaz = fossile - charbon;
    exportations = basCarbone + fossile - demande;
    const max = plafondExportations(e, ctx);
    if (exportations > max) {
      ecretement = exportations - max;
      exportations = max;
      // Excédent sans débouché : le nucléaire module sa production, l'éolien et le solaire sont écrêtés
      // (prix négatifs) ; la modulation ne peut pas descendre sous 60 % de la production possible
      const modulation = Math.min(ecretement * P.partModulationNucleaire, prod.nucleaire * 0.4);
      prod.nucleaire -= modulation;
      const variables = prod.solaire + prod.eolienTerrestre + prod.eolienMer;
      const reste = ecretement - modulation;
      if (variables > 0) for (const k of ['solaire', 'eolienTerrestre', 'eolienMer']) prod[k] -= reste * prod[k] / variables;
    }
  } else {
    const autres = e.pays === 'allemagne' ? d.production2025.autres : 0;
    const imports0 = e.pays === 'allemagne' ? d.importationsNettes2025 : 0;
    // Intégration de l'éolien et du solaire : au-delà de la part de départ, chaque TWh de plus remplace de moins
    // en moins de fossiles (il produit souvent quand les autres produisent déjà : midi en été, nuits venteuses) ;
    // les batteries récupèrent une partie de l'excédent
    const variables = prod.solaire + prod.eolienTerrestre + prod.eolienMer;
    const utile = Math.min(variables, variablesUtilisables(e.pays, variables, demande) + Math.max(0, (cap.batteries ?? 0) - d.capacites.batteries) * 0.6);
    const surplus = variables - utile;
    const residuel = demande - imports0 - (basCarbone - surplus) - autres;
    // Cogénérations et centrales indispensables au réseau (Allemagne : réserve pour les périodes sans vent ni soleil)
    const minimum = e.pays === 'allemagne' ? Math.max(30, 0.1 * demande) : 600;
    const fossile = Math.max(minimum, residuel);
    // Une moitié de l'excédent d'éolien et de solaire trouve preneur à l'étranger, l'autre est perdue
    importationsNettes = imports0 - Math.max(0, minimum - residuel) - 0.5 * surplus;
    ecretement = 0.5 * surplus;
    const c0 = DEPART_ELECTRICITE[e.pays].capacites.charbon;
    const part0 = e.pays === 'allemagne' ? (67.2 + 26.7) / (67.2 + 26.7 + 55) : 750 / (750 + 1810);
    charbon = fossile * part0 * (c0 > 0 ? cap.charbon / c0 : 0);
    gaz = fossile - charbon;
    const maxGaz = cap.gaz * HEURES * 0.65;
    if (gaz > maxGaz) { importationsNettes += gaz - maxGaz; gaz = maxGaz; }
    // Exportations plafonnées par les interconnexions (Allemagne : 52 TWh au plus haut, en 2017) : au-delà,
    // l'éolien et le solaire sont écrêtés
    const maxExport = e.pays === 'allemagne' ? 45 + 1.5 * Math.max(0, ctx.an - 2030) : 30;
    if (-importationsNettes > maxExport) {
      ecretement += -importationsNettes - maxExport;
      importationsNettes = -maxExport;
    }
    if (ecretement > 0 && variables > 0) for (const k of ['solaire', 'eolienTerrestre', 'eolienMer']) prod[k] -= Math.min(ecretement, variables) * prod[k] / variables;
    exportations = -importationsNettes;
    prod.autres = autres;
  }
  prod.gaz = gaz;
  prod.charbon = charbon;
  const total = Object.values(prod).reduce((s, v) => s + v, 0);
  const basCarboneProduit = prod.nucleaire + prod.hydraulique + prod.eolienTerrestre + prod.eolienMer + prod.solaire + prod.bioenergies;
  // Facteurs d'émission (tCO2 par MWh) : Allemagne, lignite et houille mêlés ; États-Unis, parc au charbon et au gaz
  const emissions = e.pays === 'france'
    ? P.emissionGaz * gaz + P.emissionCharbon * charbon + P.emissionBio * prod.bioenergies
    : e.pays === 'allemagne'
      ? 1.1 * charbon + 0.4 * gaz + 0.5 * (prod.autres ?? 0)
      : 0.98 * charbon + 0.4 * gaz;
  // Marge de sécurité lors d'un froid décennal (GW) : moyens disponibles moins la pointe (et importations en plus)
  const marge = margeHiver(e, st, traj, cap, nucleaire, demande) + (ctx.margeInterconnexions ?? 0);
  // Tension : part de la demande couverte par les fossiles et les importations (pèse sur les prix)
  const tension = e.pays === 'france' ? -exportations : (gaz + charbon + Math.max(0, importationsNettes)) / demande;
  return {
    production: prod,
    total,
    basCarbone: basCarboneProduit,
    partBasCarbone: total > 0 ? basCarboneProduit / total * 100 : 0,
    demande,
    exportations,
    ecretement,
    emissions,
    intensite: total > 0 ? emissions / total * 1000 : 0,
    marge,
    tension,
    capacites: { ...cap, nucleaire: e.pays === 'france' ? nucleaire.puissance : cap.nucleaire },
    reacteursEnService: nucleaire.enService,
    epr2EnService: nucleaire.epr2,
  };
}

/**
 * Éolien et solaire réellement utilisés dans le pays (TWh), hors France : rendement décroissant au-delà de
 * la part de départ (Allemagne : 48 % de la consommation en 2025 ; États-Unis : 18 %).
 */
const K_INTEGRATION = 2;
function variablesUtilisables(pays, v, demande) {
  const p = DEPART_ELECTRICITE[pays].production2025;
  const s0 = pays === 'allemagne' ? (p.eolienTerrestre + p.eolienMer + p.solaire) / demandeDepart(pays) : (p.eolien + p.solaire) / demandeDepart(pays);
  const s = v / demande;
  const x = Math.max(0, s - s0);
  const xMax = 0.75 / K_INTEGRATION; // au-delà, seul un quart de chaque TWh supplémentaire est utile
  const gain = x <= xMax ? x - K_INTEGRATION / 2 * x * x : xMax - K_INTEGRATION / 2 * xMax * xMax + 0.25 * (x - xMax);
  return (Math.min(s, s0) + gain) * demande;
}

/** Marge de sécurité d'approvisionnement lors d'un froid décennal (GW). */
function margeHiver(e, st, traj, cap, nucleaire, demande) {
  const d = DEPART_ELECTRICITE[e.pays];
  const pol = traj === 'reel' ? st.politique : null;
  const pointe = d.pointe * (1 + P.pointeElectrification * (demande / demandeDepart(e.pays) - 1));
  if (e.pays === 'france') {
    const charbon = cap.charbon > 0.5 ? cap.charbon * 0.9 : 0;
    const dispo = nucleaire.hiver + 0.7 * cap.hydraulique + 0.9 * cap.gaz + charbon
      + 0.12 * (cap.eolienTerrestre + cap.eolienMer) + 0.6 * cap.batteries + 1.5 + 9 + 2.5 + (pol?.effacement ? 2 : 0);
    return dispo - pointe;
  }
  if (e.pays === 'allemagne') {
    const dispo = 0.9 * cap.gaz + 0.85 * cap.charbon + 0.8 * cap.bioenergies + 0.5 * cap.hydraulique + 6
      + 0.1 * (cap.eolienTerrestre + cap.eolienMer) + 0.5 * cap.batteries + 12 + 3;
    return dispo - pointe;
  }
  const dispo = 0.9 * cap.gaz + 0.85 * cap.charbon + 0.95 * cap.nucleaire + 0.6 * cap.hydraulique
    + 0.15 * (cap.eolienTerrestre + cap.eolienMer) + 0.3 * cap.solaire + 0.8 * cap.batteries + 0.8 * cap.bioenergies;
  return dispo - pointe;
}

// ======================================================================
// PRIX
// ======================================================================
/** Prix de gros annuel moyen (France : €/MWh ; autres pays : indice 100 au départ). */
function prixGrosAnnuel(e, st, b, depart = false) {
  const g = facteurGaz(e);
  if (e.pays === 'france') {
    const d = DEPART_ELECTRICITE.france;
    const tension = depart ? 1 : 1 + 0.004 * ((st.depart?.exportations ?? b.exportations) - b.exportations);
    const ecretement = 1 - 0.004 * b.ecretement;
    return Math.max(10, d.prixGros2025 * (0.45 + 0.55 * g) * tension * ecretement);
  }
  const g0 = st.gaz0 ?? g;
  const gEff = e.pays === 'etatsUnis' ? 1 + 0.3 * (g / g0 - 1) : g / g0;
  const base = e.pays === 'allemagne' ? 0.4 + 0.6 * gEff : 0.5 + 0.5 * gEff;
  const tension = depart ? 0 : b.tension - (st.depart?.tension ?? b.tension);
  return Math.max(20, 100 * base * (1 + 1.2 * tension));
}

/** Prix tenant compte du versement nucléaire universel : la moitié des revenus au-delà du seuil revient aux consommateurs (hypothèse). */
const prixEffectif = (p, seuil) => p - 0.5 * Math.max(0, p - seuil);

/**
 * Met à jour les prix des deux trajectoires et l'écart de prix de détail.
 * France : tarif réglementé révisé en février et en août (premier et troisième
 * trimestres) sur un prix de gros lissé sur deux ans environ.
 */
function completerPrix(e, st, reel, ref, depart = false) {
  const pr = st.prix;
  const t = e.trimestre.t;
  const pReel = prixGrosAnnuel(e, st, reel, depart);
  const pRef = prixGrosAnnuel(e, st, ref, depart);
  reel.prixGros = pReel * (e.pays === 'france' ? SAISON_PRIX[t] : 1);
  ref.prixGros = pRef * (e.pays === 'france' ? SAISON_PRIX[t] : 1);
  reel.prixGrosAnnuel = pReel;
  ref.prixGrosAnnuel = pRef;
  // Réseaux : chaque GW renouvelable de plus qu'au départ renchérit un peu les raccordements (hypothèse)
  const d = DEPART_ELECTRICITE[e.pays];
  const gwEnr = (c) => RENOUVELABLES.reduce((s, k) => s + c[k] - d.capacites[k], 0);
  pr.reseau = 1 + 0.0015 * gwEnr(st.capacites.reel) + (st.politique.turbines ? 0.004 : 0) + (st.politique.effacement ? 0.002 : 0);
  pr.reseauRef = 1 + 0.0015 * gwEnr(st.capacites.ref);
  if (e.pays === 'france') {
    if (!depart) {
      pr.lisse += 0.125 * (prixEffectif(pReel, d.seuilVNU) - pr.lisse);
      pr.lisseRef += 0.125 * (prixEffectif(pRef, d.seuilVNU) - pr.lisseRef);
      if (t === 1 || t === 3) {
        pr.tarif = d.tarif * (0.38 * pr.lisse / pr.lisse0 + 0.62 * pr.reseau);
        pr.tarifRef = d.tarif * (0.38 * pr.lisseRef / pr.lisse0 + 0.62 * pr.reseauRef);
      }
    }
    reel.tarif = pr.tarif;
    ref.tarif = pr.tarifRef;
  } else {
    if (!depart) {
      pr.lisse += 0.2 * (pReel - pr.lisse);
      pr.lisseRef += 0.2 * (pRef - pr.lisseRef);
    }
    const partEnergie = e.pays === 'allemagne' ? 0.45 : 0.5;
    pr.detail = 100 * (partEnergie * pr.lisse / 100 + (1 - partEnergie) * pr.reseau);
    pr.detailRef = 100 * (partEnergie * pr.lisseRef / 100 + (1 - partEnergie) * pr.reseauRef);
    reel.prixDetail = pr.detail;
    ref.prixDetail = pr.detailRef;
  }
}

// ======================================================================
// DÉCISIONS DE L'ONGLET ÉNERGIE
// ======================================================================
/** Leviers disponibles selon le pays (pour l'interface). */
export function leviersElectricite(e) {
  const d = DEPART_ELECTRICITE[e.pays];
  if (!d) return null;
  return {
    rythmes: RYTHMES.map((k) => ({ id: k, ...RYTHMES_ELECTRICITE[k], reference: rythmeReference(e, k, dateDe(e.trimestre)), choix: e.electricite?.politique?.rythmes?.[k] ?? d.rythmes[k], effectif: e.electricite ? rythmeReel(e, e.electricite, k, dateDe(e.trimestre)) : rythmeReference(e, k, dateDe(e.trimestre)), depart: d.rythmes[k], bornes: d.bornes[k] })),
    france: e.pays === 'france',
    allemagne: e.pays === 'allemagne',
    etatsUnis: e.pays === 'etatsUnis',
  };
}

/** Rythme de référence (GW par an) d'une filière : politique en vigueur et réformes adoptées. */
export function rythmeReference(e, k, an) {
  const d = DEPART_ELECTRICITE[e.pays];
  let r = d.rythmes[k];
  if (e.pays === 'france') {
    if (k === 'solaire' && an >= 2031) r = 3.9;
    if (k === 'eolienTerrestre' && an >= 2031) r = 1.4;
    if (k === 'eolienMer') r = an < 2029 ? 0.3 : an < 2036 ? 1.8 : 1.2;
    // Électrification : trajectoire « lente » du Bilan prévisionnel 2025 de RTE (environ 470 TWh en 2030, 505 en 2035)
    if (k === 'electrification') r = an < 2030 ? 4 : an < 2036 ? 6 : 5;
    const eol = entree(e, 'eolien_mer');
    if (eol?.option === 'moratoire' && (k === 'eolienMer' || k === 'eolienTerrestre')) r = 0;
    if (eol?.option === 'accelerer' && k === 'eolienMer') r = an < 2029 ? 0.4 : an < 2036 ? 2.3 : 2.0;
    if (entree(e, 'nucleaire_epr2')?.option === 'renoncer') r += { solaire: 1.5, eolienTerrestre: 0.5, eolienMer: 0.4, batteries: 0.5 }[k] ?? 0;
    const sto = entree(e, 'stockage_energie');
    if (k === 'batteries' && sto && sto.option !== 'step') r += sto.pilotage?.moratoire ? 0.75 : 1.5;
    if (k === 'electrification') r += electrificationReformes(e, an);
    // Réformes des grands défis : solaire, batteries, électrolyseurs, centres de données, réseaux
    r += rythmesDefis(e, k, an);
  }
  if (e.pays === 'etatsUnis' && an >= 2028) {
    // Fin progressive des crédits d'impôt à l'éolien et au solaire (loi budgétaire de juillet 2025)
    if (k === 'solaire') r = 18;
    if (k === 'eolienTerrestre') r = 3;
  }
  return r;
}

/**
 * Électrification apportée par les réformes adoptées (TWh de consommation en
 * plus chaque année, dans les deux trajectoires) : voitures et camions
 * électriques, pompes à chaleur, acier produit à l'électricité et à l'hydrogène.
 */
function electrificationReformes(e, an) {
  let r = 0;
  if (entree(e, 'leasing_social')) r += 0.15;           // environ 50 000 voitures par an, 2,5 MWh chacune
  if (entree(e, 'shift_voiture_electrique')) r += 0.6;
  if (entree(e, 'shift_poids_lourds')) r += 0.5;
  const pac = entree(e, 'shift_pompes_chaleur');
  if (pac) r += pac.option === 'obligation' ? (an >= 2030 ? 1.6 : 0.6) : 1;
  const acier = entree(e, 'shift_acier');
  if (acier) {
    const ya = an - anneeDuTour(e, acier.tourEffet ?? acier.tourAdoption ?? e.tour);
    if (ya >= 3 && ya < 8) r += 2;                     // fours électriques et hydrogène à Dunkerque et à Fos
  }
  return r;
}

/** Rythme effectif de la trajectoire réelle. */
export function rythmeReel(e, st, k, an) {
  const ref = rythmeReference(e, k, an);
  const choix = st.politique.rythmes[k];
  const base = DEPART_ELECTRICITE[e.pays].rythmes[k];
  if (e.pays === 'france') {
    const eol = entree(e, 'eolien_mer');
    if (eol?.option === 'moratoire' && (k === 'eolienMer' || k === 'eolienTerrestre')) return 0;
  }
  // Le choix du joueur s'exprime en écart au rythme de départ ; les réformes décalent aussi la référence
  let r = ref + (choix - base);
  if (e.pays === 'etatsUnis' && st.politique.credits && (k === 'solaire' || k === 'eolienTerrestre')) r *= 1.4;
  return Math.max(0, r);
}

/**
 * Applique les décisions du trimestre (trajectoire réelle seulement).
 * @returns {Array<{ texte: string, type: string }>} décisions retenues (pour le bilan et la presse)
 */
function appliquerDecisions(e, st, dec, options) {
  if (!dec) return [];
  const faits = [];
  const pol = st.politique;
  const d = DEPART_ELECTRICITE[e.pays];
  const reagir = (chocs) => { if (!options.sansPolitique) appliquerChocs(e, chocs); };
  for (const k of RYTHMES) {
    const v = dec.rythmes?.[k];
    if (v === undefined || v === null || Number.isNaN(Number(v))) continue;
    const nouveau = borner(Number(v), d.bornes[k][0], d.bornes[k][1]);
    const ancien = pol.rythmes[k];
    if (Math.abs(nouveau - ancien) < 0.05) continue;
    pol.rythmes[k] = Math.round(nouveau * 10) / 10;
    const plus = nouveau > ancien;
    const { nom, unite } = RYTHMES_ELECTRICITE[k];
    const effectif = Math.round(rythmeReel(e, st, k, dateDe(e.trimestre)) * 10) / 10;
    faits.push({ type: 'rythme', filiere: k, hausse: plus, texte: k === 'electrification'
      ? `Électrification des usages ${plus ? 'accélérée' : 'ralentie'} : ${String(effectif).replace('.', ',')} TWh de consommation électrique en plus chaque année (pompes à chaleur, véhicules électriques, industrie), ${plus ? 'avec des aides renforcées' : 'avec moins d\'aides'}.`
      : `${nom} : ${plus ? 'accélération' : 'ralentissement'} à ${String(effectif).replace('.', ',')} ${unite} (programmation de l'énergie).` });
    const s = borner((nouveau - ancien) / Math.max(1, d.rythmes[k]), -1, 1);
    if (k === 'solaire') reagir({ jeunes: 0.8 * s, entrepreneurs: 0.3 * s });
    if (k === 'eolienTerrestre' || k === 'eolienMer') reagir({ jeunes: 0.8 * s, agriculteurs: -0.6 * s, retraites: -0.3 * s });
    if (k === 'electrification') reagir({ jeunes: 0.6 * s, salaries: 0.3 * s, entrepreneurs: 0.2 * s });
  }
  if (e.pays === 'france') {
    for (const id of [].concat(dec.fermer ?? [])) {
      const r = REACTEURS_FRANCE.find((x) => x.id === id);
      const o = (st.reacteurs[id] ??= {});
      if (!r || o.ferme) continue;
      const age = dateDe(e.trimestre) - (r.annee + 0.5);
      const reste = Math.min(20, Math.max(0, 60 - age));
      const indemnite = P.indemniteParAn * r.mw / 900 * reste;
      o.ferme = { tour: e.tour, motif: 'decision', annee: e.trimestre.annee };
      if (indemnite > 0) st.indemnites.push({ montant: indemnite, reste: 4, reacteur: r.nom });
      faits.push({ type: 'fermeture', reacteur: r.nom, texte: `Fermeture anticipée de ${r.nom} (${r.mw} MW, ${Math.floor(age)} ans) : ${(r.mw / 1000 * HEURES * P.kdBase).toFixed(1).replace('.', ',')} TWh par an de moins, indemnité d'environ ${indemnite.toFixed(1).replace('.', ',')} Md€ pour EDF.` });
      reagir({ jeunes: 0.6, salaries: -0.6, entrepreneurs: -1 });
    }
    for (const id of [].concat(dec.hausse ?? [])) {
      const r = REACTEURS_FRANCE.find((x) => x.id === id);
      const o = (st.reacteurs[id] ??= {});
      if (!r || o.ferme || o.hausse || !(PALIERS[r.palier]?.hausse > 0)) continue;
      o.hausse = e.tour;
      faits.push({ type: 'hausse', reacteur: r.nom, texte: `Hausse de puissance engagée sur ${r.nom} (+${Math.round(r.mw * PALIERS[r.palier].hausse)} MW dans deux ans, travaux financés par EDF).` });
    }
    faits.push(...appliquerDecisionsNucleaire(e, st, dec, { reagir, calendrier: calendrierEPR2(e) }));
    for (const cle of ['effacement', 'turbines', 'reserveCharbon']) {
      const v = dec.securite?.[cle];
      if (v === undefined || !!v === pol[cle]) continue;
      pol[cle] = !!v;
      const textes = {
        effacement: v ? 'Programme d\'effacement : 2 GW de consommation industrielle et tertiaire rémunérés pour s\'interrompre lors des pointes.' : 'Fin du programme d\'effacement renforcé.',
        turbines: v ? 'Construction de turbines à combustion de pointe (1,5 GW), au gaz puis au biométhane, pour sécuriser les hivers.' : 'Abandon des turbines de pointe supplémentaires.',
        reserveCharbon: v ? 'La centrale de Cordemais est maintenue en réserve pour les hivers difficiles, au lieu de fermer en mars 2027.' : 'Cordemais fermera comme prévu.',
      };
      faits.push({ type: 'securite', mesure: cle, actif: !!v, texte: textes[cle] });
      if (v) reagir({ effacement: { entrepreneurs: -0.3 }, turbines: { jeunes: -0.4 }, reserveCharbon: { jeunes: -1, salaries: 0.3 } }[cle]);
    }
  }
  if (e.pays !== 'france') {
    if (dec.charbon && dec.charbon !== pol.charbon && ['accelerer', 'loi', 'reporter'].includes(dec.charbon)) {
      pol.charbon = dec.charbon;
      const textes = e.pays === 'allemagne'
        ? { accelerer: 'Sortie du charbon avancée à 2030 : indemnités aux exploitants et aides aux bassins miniers.', loi: 'Sortie du charbon en 2038, comme le prévoit la loi.', reporter: 'Les centrales à charbon restent disponibles jusqu\'en 2030 au moins, puis la sortie reprend.' }
        : { accelerer: 'Fermeture accélérée des centrales à charbon (environ 10 GW par an).', loi: 'Les centrales à charbon ferment au rythme prévu par leurs exploitants.', reporter: 'Ordres d\'urgence fédéraux : les centrales à charbon restent ouvertes.' };
      faits.push({ type: 'charbon', choix: dec.charbon, texte: textes[dec.charbon] });
      reagir({ accelerer: { jeunes: 1, salaries: -0.8, entrepreneurs: -0.4 }, loi: {}, reporter: { jeunes: -1.2, salaries: 0.4, entrepreneurs: 0.3 } }[dec.charbon]);
    }
    if (dec.gaz && dec.gaz !== pol.gaz && ['aucun', 'reference', 'renforce'].includes(dec.gaz)) {
      pol.gaz = dec.gaz;
      const textes = e.pays === 'allemagne'
        ? { aucun: 'Renoncement aux nouvelles centrales à gaz : priorité aux batteries et aux importations.', reference: 'Appel d\'offres de 12 GW de centrales pilotables, comme convenu avec la Commission européenne.', renforce: 'Appel d\'offres porté à 20 GW de centrales à gaz prêtes pour l\'hydrogène.' }
        : { aucun: 'Moins de nouvelles centrales à gaz : priorité aux renouvelables et au stockage.', reference: 'Construction de centrales à gaz au rythme du marché.', renforce: 'Accélération des centrales à gaz pour suivre la demande des centres de données.' };
      faits.push({ type: 'gaz', choix: dec.gaz, texte: textes[dec.gaz] });
      reagir({ aucun: { jeunes: 0.5, entrepreneurs: -0.5 }, reference: {}, renforce: { jeunes: -0.6, entrepreneurs: 0.5 } }[dec.gaz]);
    }
    if (e.pays === 'etatsUnis') {
      if (dec.nucleaireNeuf && !pol.nucleaireNeuf) {
        pol.nucleaireNeuf = e.tour;
        faits.push({ type: 'nucleaire', texte: 'Programme fédéral : dix grands réacteurs à lancer d\'ici 2030 (prêts garantis et partage des coûts), premières mises en service vers 2036.' });
        reagir({ entrepreneurs: 1, salaries: 0.4, jeunes: -0.3 });
      }
      if (dec.credits !== undefined && !!dec.credits !== pol.credits) {
        pol.credits = !!dec.credits;
        faits.push({ type: 'credits', actif: pol.credits, texte: pol.credits ? 'Rétablissement des crédits d\'impôt à l\'éolien et au solaire.' : 'Les crédits d\'impôt à l\'éolien et au solaire s\'éteignent comme prévu.' });
        reagir(pol.credits ? { jeunes: 1, entrepreneurs: 0.4, retraites: -0.3 } : { jeunes: -0.6 });
      }
    }
  }
  return faits;
}

// ======================================================================
// CAPACITÉS (évolution trimestrielle)
// ======================================================================
function avancerCapacites(e, st, traj, an) {
  const c = st.capacites[traj];
  const pol = traj === 'reel' ? st.politique : { charbon: 'loi', gaz: 'reference' };
  for (const k of RYTHMES) {
    const r = traj === 'reel' ? rythmeReel(e, st, k, an) : rythmeReference(e, k, an);
    c[k] = Math.max(0, (c[k] ?? 0) + r / 4);
  }
  if (e.pays === 'france') {
    // STEP prévues par la PPE3 (environ 1,7 GW d'ici 2035), et deux de plus avec la réforme du stockage
    if (an >= 2028 && an < 2036) c.hydraulique += 1.7 / 32;
    const sto = entree(e, 'stockage_energie');
    if (sto && sto.option !== 'batteries' && an >= 2033 && an < 2037) c.hydraulique += 2 / 16;
    // Charbon : Cordemais ferme le 31 mars 2027 (EDF), sauf réserve ; Saint-Avold est converti au gaz
    const fermeture = traj === 'reel' && st.politique.reserveCharbon ? 2030.25 : 2027.25;
    if (an >= fermeture && c.charbon > 0.7) { c.gaz += 0.6; c.charbon = 0; }
    // Turbines de pointe : 1,5 GW construits en trois ans (elles restent une fois construites)
    if (traj === 'reel' && st.politique.turbines && (c.turbines ?? 0) < 1.5) { const ajout = Math.min(0.125, 1.5 - (c.turbines ?? 0)); c.turbines = (c.turbines ?? 0) + ajout; c.gaz += ajout; }
  } else if (e.pays === 'allemagne') {
    // Sortie du charbon : trajectoire linéaire jusqu'à l'échéance choisie (2038 dans la loi)
    const fin = pol.charbon === 'accelerer' ? 2030.5 : 2038.5;
    const debut = pol.charbon === 'reporter' ? 2030.5 : -Infinity;
    if (an >= debut) c.charbon = Math.max(0, c.charbon - c.charbon / Math.max(1, (fin - an) * 4));
    // Nouvelles centrales pilotables (stratégie des centrales) : en service à partir de 2031
    const cible = { aucun: 0, reference: 12, renforce: 20 }[pol.gaz] ?? 12;
    const ajoute = c.gazNeuf ?? 0;
    if (an >= 2031 && ajoute < cible) { const x = Math.min(cible / 8, cible - ajoute); c.gazNeuf = ajoute + x; c.gaz += x; }
  } else {
    const fermetures = { accelerer: 10, loi: 4, reporter: 0 }[pol.charbon] ?? 4;
    c.charbon = Math.max(0, c.charbon - fermetures / 4);
    const gaz = { aucun: 4, reference: 10, renforce: 18 }[pol.gaz] ?? 10;
    c.gaz += gaz / 4;
    // Redémarrages annoncés (dans les deux trajectoires) et programme fédéral de nouveaux réacteurs
    for (const [nom, gw, annee] of DEPARTS_US()) if (an >= annee && !(c.redemarres ?? []).includes(nom)) { c.nucleaire += gw; c.redemarres = [...(c.redemarres ?? []), nom]; }
    if (traj === 'reel' && st.politique.nucleaireNeuf && an >= 2036 && (c.neufs ?? 0) < 11) { c.neufs = (c.neufs ?? 0) + 0.275; c.nucleaire += 0.275; }
  }
}
const DEPARTS_US = () => DEPART_ELECTRICITE.etatsUnis.redemarrages ?? [];

// ======================================================================
// ALÉAS (trajectoire réelle seulement)
// ======================================================================
function tirerAleas(e, st, ctx, actifs) {
  const alea = creerAleatoire(st.graine);
  const t = e.trimestre.t;
  // Nombre de tirages fixe à chaque trimestre : la suite des aléas ne dépend pas des décisions
  const hydro = alea.normale(1, 0.12);
  const vent = alea.normale(1, 0.06);
  const uCanicule = alea.uniforme();
  const uIntensite = alea.uniforme();
  const uFroid = alea.uniforme();
  const uDefaut = alea.uniforme();
  const uPalier = alea.uniforme();
  const uChantier = alea.uniforme();
  const uRetard = alea.uniforme();
  const uAsn = REACTEURS_FRANCE.map(() => alea.uniforme());
  st.graine = alea.etat();
  const evts = [];
  if (!actifs) { st.aleas.canicule = false; st.aleas.froid = false; return evts; }
  const a = st.aleas;
  if (t === 1) { a.hydraulicite = borner(hydro, 0.75, 1.25); a.vent = borner(vent, 0.88, 1.12); }
  a.canicule = t === 3 && uCanicule < 0.35;
  a.intensite = uIntensite;
  a.froid = (t === 1 || t === 4) && uFroid < 0.25;
  if (a.canicule) evts.push({ type: 'canicule', intensite: uIntensite, texte: e.pays === 'france' ? 'Canicule : EDF réduit la production des centrales refroidies par le Rhône et la Garonne pour respecter les limites de température des rivières.' : 'Canicule : climatiseurs et ventilateurs tournent à plein. La demande d\'électricité atteint des pics inhabituels en été, surtout en fin de journée, quand les panneaux solaires produisent moins.' });
  if (t === 1 && a.hydraulicite < 0.88) evts.push({ type: 'secheresse', texte: `Hiver sec : les barrages produiront environ ${Math.round((1 - a.hydraulicite) * 100)} % de moins cette année.` });
  if (e.pays === 'france') {
    // Défaut générique (comme la corrosion sous contrainte de 2022) : un palier entier sous surveillance
    if (!a.defaut && uDefaut < 0.006) {
      const groupes = [['P4p', 'N4'], ['CPY'], ['P4'], ['CP0', 'CPY']];
      const paliers = groupes[Math.floor(uPalier * groupes.length)];
      a.defaut = { paliers, jusqua: e.tour + 5, debut: e.tour };
      const n = REACTEURS_FRANCE.filter((r) => paliers.includes(r.palier) && !st.reacteurs[r.id]?.ferme).length;
      evts.push({ type: 'defaut', paliers, texte: `Défaut générique détecté sur les réacteurs ${paliers.map((p) => PALIERS[p].court).filter((x, i, l) => l.indexOf(x) === i).join(' et ')} : ${n} réacteurs contrôlés ou arrêtés pendant plus d'un an.` });
    } else if (a.defaut && e.tour > a.defaut.jusqua) {
      evts.push({ type: 'fin_defaut', texte: 'Fin des contrôles du défaut générique : les réacteurs concernés reprennent une production normale.' });
      a.defaut = null;
    }
    // Réexamens décennaux : avis de l'ASNR à 40, 50, 60 et 70 ans
    REACTEURS_FRANCE.forEach((r, i) => {
      const k = e.trimestre.annee - r.annee;
      const o = st.reacteurs[r.id];
      if (o?.ferme || t !== 3 || k <= 0 || k % 10 !== 0 || k / 10 < 4) return;
      const dec = k / 10;
      const p = probabiliteAvecProgramme(e, st, r, dec, (ctx.prepare ? P.asnPrepare[dec] : null) ?? P.asn[dec] ?? 0.5);
      const oo = (st.reacteurs[r.id] ??= {});
      if (oo.vd >= dec) return;
      oo.vd = dec;
      if (uAsn[i] >= p) {
        oo.ferme = { tour: e.tour, motif: 'asn', annee: e.trimestre.annee };
        evts.push({ type: 'asn_refus', reacteur: r.nom, texte: `L'ASNR n'autorise pas ${r.nom} à fonctionner au-delà de ${dec * 10} ans : le réacteur s'arrête définitivement.` });
      } else if (uAsn[i] < p * 0.06) {
        oo.arret = { jusqua: e.tour + 2, motif: 'prescriptions' };
        evts.push({ type: 'asn_prescriptions', reacteur: r.nom, texte: `${r.nom} : l'ASNR autorise la poursuite au-delà de ${dec * 10} ans, avec des travaux qui prolongent l'arrêt de six mois.` });
      } else if (dec >= 5) {
        evts.push({ type: 'asn_accord', reacteur: r.nom, discret: true, texte: `${r.nom} : feu vert de l'ASNR pour dix ans de plus (${dec * 10} ans).` });
      }
    });
    // Chantiers EPR2 : aléas de construction
    const enChantier = (ctx.epr2 ?? []).filter((u) => ctx.an >= u.beton && ctx.an < serviceEPR2(u, a));
    if (enChantier.length && uChantier < 0.025) {
      const retard = 0.5 + Math.round(uRetard * 2) / 2;
      // Le retard ne touche que les réacteurs pas encore raccordés (liste datée ; parties anciennes : total converti)
      if (!Array.isArray(a.retardsEPR2)) a.retardsEPR2 = a.retardEPR2 > 0 ? [{ an: 0, retard: a.retardEPR2 }] : [];
      a.retardsEPR2.push({ an: ctx.an, retard });
      a.retardEPR2 = (a.retardEPR2 ?? 0) + retard;
      evts.push({ type: 'retard_epr2', texte: `Chantier EPR2 de ${enChantier[0].site} : soudures à reprendre et fournisseurs en retard, ${String(retard).replace('.', ',')} an de décalage pour les réacteurs en construction.` });
    }
  }
  return evts;
}

// ======================================================================
// MISE À JOUR TRIMESTRIELLE
// ======================================================================
/**
 * @param {object} e état (modifié)
 * @param {object} decisions décisions du trimestre (clé « energie »)
 * @param {object} options options de jouerTour (sansPolitique, evenementsActifs)
 * @returns {{ depenses: object, soldeEnergie: number, emissions: number, chocPIB: number, faits: Array, evenements: Array }}
 */
export function majElectricite(e, decisions = {}, options = {}) {
  if (e.electricite === undefined) e.electricite = initialiserElectricite(e); // parties sauvegardées avant ce module
  const st = e.electricite;
  const vide = { depenses: {}, soldeEnergie: 0, emissions: 0, chocPIB: 0, cessions: 0, recettes: 0, souverainete: 0, potentielBonus: 0, faits: [], evenements: [] };
  if (!st) return vide;
  if (e.pays === 'france' && st.nucleaire === undefined) st.nucleaire = initialiserNucleaire(e); // parties sauvegardées avant la politique nucléaire
  const faits = appliquerDecisions(e, st, decisions.energie, options);
  const ctx = contexte(e, st);
  avancerCapacites(e, st, 'reel', ctx.an);
  avancerCapacites(e, st, 'ref', ctx.an);
  const actifs = options.evenementsActifs !== false && !options.sansPolitique;
  const evenements = options.sansPolitique ? [] : tirerAleas(e, st, ctx, actifs);
  const reel = bilanPhysique(e, st, 'reel', e.trimestre, ctx);
  const ref = bilanPhysique(e, st, 'ref', e.trimestre, ctx);
  completerPrix(e, st, reel, ref);
  // Ce que les réformes électriques (EPR2 du programme, SMR, interconnexions, disponibilité du parc) changent aux
  // exportations de la référence : comparaison avec un parc « sans ces réformes » (pour l'affichage seulement ;
  // l'économie, elle, reçoit déjà ces exportations par la facture énergétique de référence)
  let apportReformes = 0, twhReformes = 0;
  if (e.pays === 'france') {
    const sans = bilanPhysique(e, st, 'ref', e.trimestre, contexteSansReformes(ctx));
    sans.prixGrosAnnuel = prixGrosAnnuel(e, st, sans);
    apportReformes = valeurExportationsElectricite(ref) - valeurExportationsElectricite(sans);
    twhReformes = ref.exportations - sans.exportations;
  }

  // Vague de froid : si la marge devient négative, délestages tournants
  let chocPIB = 0;
  if (actifs && st.aleas.froid) {
    // Froid plus intense que le froid décennal de référence : 3 % de pointe en plus
    const marge = reel.marge - DEPART_ELECTRICITE[e.pays].pointe * 0.03;
    if (marge < -1) {
      chocPIB = -0.08;
      appliquerChocs(e, { salaries: -2, retraites: -2, entrepreneurs: -2, jeunes: -1.5, fonctionnaires: -1.5, agriculteurs: -1.5 });
      evenements.push({ type: 'delestage', texte: `Vague de froid : il manque environ ${Math.round(-marge)} GW à la pointe. Délestages tournants de deux heures dans plusieurs régions.` });
    } else if (marge < 1.5) {
      evenements.push({ type: 'alerte_froid', texte: e.pays === 'france' ? 'Vague de froid : signal Écowatt rouge, appel national à réduire la consommation entre 8 h et 13 h et entre 18 h et 20 h.' : 'Vague de froid : le gestionnaire du réseau appelle à réduire la consommation aux heures de pointe.' });
    } else {
      evenements.push({ type: 'froid', discret: true, texte: 'Vague de froid : le système électrique tient la pointe sans difficulté.' });
    }
  }

  // --- Politique nucléaire de long terme : chantiers, prolongations, cycle du combustible ---
  const plan = e.plans?.puissance_nucleaire;
  const nuc = avancerNucleaire(e, st, ctx, {
    actifs, nucleaireTWh: reel.production.nucleaire ?? 0, nucleaireRef: ref.production.nucleaire ?? 0,
    competences: sature(plan?.stocks?.competences ?? 0, 8),
  });
  evenements.push(...nuc.evenements);
  chocPIB += nuc.chocPIB;
  if (e.pays === 'france' && !options.sansPolitique) {
    // Premier béton et mise en service des EPR2 du programme voté (ceux lancés un par un ont leurs propres annonces)
    for (const u of ctx.epr2 ?? []) {
      const service = serviceEPR2(u, st.aleas);
      const rang = Number(String(u.id).split('-')[1]) || 1;
      const ordinal = rang === 1 ? '1er' : `${rang}e`;
      if (ctx.an >= u.beton && ctx.an - 0.25 < u.beton) {
        evenements.push({ type: 'premier_beton', site: u.site, texte: `Premier béton de l'EPR2 de ${u.site} (le ${ordinal} du programme) : début du chantier, mise en service prévue vers ${Math.floor(service)}.` });
      }
      if (ctx.an >= service && ctx.an - 0.25 < service) {
        const sature = reel.ecretement > 1;
        evenements.push({ type: 'mise_en_service_epr2', site: u.site, sature, texte: `EPR2 raccordé au réseau à ${u.site} (le ${ordinal} du programme) : ${Math.round(EPR2.mw).toLocaleString('fr-FR')} MW de plus, environ 11,7 TWh par an en régime de croisière${sature ? ', mais le pays manque déjà de débouchés pour son électricité' : ''}.` });
      }
    }
    // Électricité sans débouché (ni consommée, ni exportable faute d'interconnexions) : une alerte au plus tous les deux ans
    if (reel.ecretement > 5 && (st.alerteEcretement == null || e.tour - st.alerteEcretement >= 8)) {
      st.alerteEcretement = e.tour;
      const perdu = reel.ecretement * DEPART_ELECTRICITE.france.valeurExportations * reel.prixGrosAnnuel / 1000;
      evenements.push({ type: 'ecretement', texte: `Trop d'électricité, pas assez de débouchés : au rythme de ce trimestre, ${String(Math.round(reel.ecretement)).replace('.', ',')} TWh par an ne trouvent pas preneur (nucléaire en modulation, éolien et solaire écrêtés, prix négatifs aux heures creuses). Manque à gagner à l'export : environ ${String(Math.round(perdu * 10) / 10).replace('.', ',')} Md€ par an. Électrifier les usages ou renforcer les interconnexions donnerait un débouché à cette production.` });
    }
  }

  // --- Écarts entre trajectoires : ce qui touche l'économie ---------------------------
  const ec = chiffrerEcarts(e, st, reel, ref, ctx, true);
  const { soldeEnergie, soldeExportations, soldeCentrales, emissions, facteurPrix, soutien, mesures, aidesElectrification, elecEnPlus } = ec;
  // Électricité achetée à l'étranger (ou vendue en plus) : comme tout échange extérieur, elle pèse sur l'activité
  // (même coefficient que la politique commerciale : 0,14 point d'impulsion par point de PIB de solde)
  if (Math.abs(soldeEnergie) > 1e-9) chocPIB += 0.14 * soldeEnergie / (e.macro.pibNominal ?? 3000) * 100;
  const prix = e.macro.niveauPrix / 100;
  const indemnites = st.indemnites.reduce((s, x) => s + (x.reste > 0 ? x.montant : 0), 0);
  for (const x of st.indemnites) x.reste--;
  st.indemnites = st.indemnites.filter((x) => x.reste > 0);
  const depenses = {};
  const ecologie = (soutien + mesures + aidesElectrification) * prix;
  if (Math.abs(ecologie) > 1e-9) depenses.ecologieEnergie = ecologie;
  if (indemnites > 0) depenses.economieFinances = indemnites * prix;
  for (const [poste, v] of Object.entries(nuc.depenses)) depenses[poste] = (depenses[poste] ?? 0) + v;

  st.effets = { soldeEnergie, soldeExportations, soldeCentrales, emissions, facteurPrix, depenses: Object.values(depenses).reduce((s, v) => s + v, 0), chocPIB, soutien, mesures, indemnites, electrification: aidesElectrification, elecEnPlus, apportReformes, twhReformes };
  // Échanges aux frontières (France) : volumes, valeur, plafond des interconnexions et électricité perdue faute de débouché
  if (e.pays === 'france') {
    st.echanges = {
      twh: reel.exportations, valeur: valeurExportationsElectricite(reel), prix: reel.prixGrosAnnuel,
      twhRef: ref.exportations, valeurRef: valeurExportationsElectricite(ref),
      plafond: plafondExportations(e, ctx), ecretement: reel.ecretement, gwInterconnexions: ctx.gwInterconnexions ?? 0,
      bonusTWh: ctx.exportBonus ?? 0,
    };
  }
  st.evenements = evenements;
  st.faits = faits;
  st.dernier = { reel, ref, trimestre: libelleTrimestre(e.trimestre) };
  st.trimestres = [...(st.trimestres ?? []), pointTrimestre(e, reel, ref)].slice(-40);
  cumulerAnnee(e, st, reel, ref);
  for (const x of [...faits, ...evenements.filter((v) => !v.discret)]) {
    e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'energie', texte: x.texte });
  }
  return { depenses, soldeEnergie, emissions, chocPIB, cessions: nuc.cessions, recettes: nuc.recettes, souverainete: nuc.souverainete, potentielBonus: nuc.potentielBonus, faits, evenements };
}

/**
 * Ce que l'écart entre trajectoire réelle et référence coûte ou rapporte (Md€ par an au rythme du trimestre,
 * MtCO2 par an) : balance énergétique, émissions, prix de détail, soutien aux renouvelables, mesures.
 */
function chiffrerEcarts(e, st, reel, ref, ctx, avecPrixDetail = false) {
  const d = DEPART_ELECTRICITE[e.pays];
  const g = facteurGaz(e);
  let soldeEnergie = 0, soldeExportations = 0, soldeCentrales = 0;
  if (e.pays === 'france') {
    // Électricité vendue à l'étranger : écart de valeur entre les deux trajectoires, volumes ET prix (exporter
    // davantage fait baisser le prix de gros de toutes les ventes ; un réacteur de plus sans débouché ne vend rien
    // de plus et fait baisser le prix). Un MWh exporté vaut un peu moins que le prix spot moyen (0,98 en 2025).
    soldeExportations = valeurExportationsElectricite(reel) - valeurExportationsElectricite(ref);
    // Combustible des centrales : la facture d'énergie suit déjà les émissions (module du commerce extérieur),
    // on n'ajoute ici que la moitié du coût du gaz brûlé
    const coutGaz = 0.5 * 2 * 32 * g; // €/MWh électrique (rendement d'environ 50 %)
    soldeCentrales = -((reel.production.gaz + reel.production.charbon) - (ref.production.gaz + ref.production.charbon)) * coutGaz / 1000;
    soldeEnergie = soldeExportations + soldeCentrales;
  }
  // Électrification : chaque TWh d'électricité consommé à la place du pétrole et du gaz évite des émissions
  // (et, par elles, des importations de fossiles) ; les aides coûtent au budget tant que le rythme dépasse la référence
  const elecEnPlus = ((st.capacites.reel.electrification ?? 0) - (st.capacites.ref.electrification ?? 0)) * ctx.facteurPib;
  const ecartRythme = rythmeReel(e, st, 'electrification', ctx.an) - rythmeReference(e, 'electrification', ctx.an);
  const aidesElectrification = (ecartRythme > 0 ? P.coutElectrification : 0.5 * P.coutElectrification) * ecartRythme;
  const emissions = reel.emissions - ref.emissions - P.co2Electrification * elecEnPlus;
  let facteurPrix = 1;
  if (avecPrixDetail) {
    facteurPrix = e.pays === 'france'
      ? 1 + d.partElecEnergieMenages * (reel.tarif / ref.tarif - 1)
      : 1 + d.partElecEnergieMenages * (reel.prixDetail / ref.prixDetail - 1);
  }
  // Soutien aux renouvelables (complément de rémunération : coûte quand les prix de gros sont bas, rapporte quand ils sont hauts)
  let soutien = 0;
  if (d.soutien) {
    for (const k of RENOUVELABLES) {
      const ecart = st.capacites.reel[k] - st.capacites.ref[k];
      if (Math.abs(ecart) < 1e-9) continue;
      const prixMarche = e.pays === 'france' ? reel.prixGrosAnnuel : (d.prixGrosDepart ?? 60) * reel.prixGrosAnnuel / 100;
      soutien += ecart * HEURES * d.facteurs[k] * (d.soutien[k] - prixMarche) / 1000;
    }
  }
  const pol = st.politique;
  let mesures = 0;
  if (e.pays === 'france') mesures = (pol.effacement ? 0.2 : 0) + (pol.turbines ? ((st.capacites.reel.turbines ?? 0) < 1.5 ? 0.4 : 0.1) : 0) + (pol.reserveCharbon && ctx.an < 2030.25 ? 0.15 : 0);
  if (e.pays === 'allemagne') {
    mesures = (pol.charbon === 'accelerer' && ctx.an < 2031 ? 1.5 : 0) + (pol.charbon === 'reporter' && ctx.an < 2031 ? 0.3 : 0)
      + (ctx.an >= 2029 ? ({ aucun: -0.6, reference: 0, renforce: 0.4 }[pol.gaz] ?? 0) : 0);
  }
  if (e.pays === 'etatsUnis') mesures = (pol.nucleaireNeuf ? 6 : 0) + (pol.credits ? 15 : 0);
  return { soldeEnergie, soldeExportations, soldeCentrales, emissions, facteurPrix, soutien, mesures, aidesElectrification, elecEnPlus };
}

/** Moyennes annuelles (graphiques et presse). */
function cumulerAnnee(e, st, reel, ref) {
  const an = e.trimestre.annee;
  if (!st.cumul || st.cumul.annee !== an) st.cumul = { annee: an, n: 0, production: {}, exportations: 0, emissions: 0, prix: 0, exportationsRef: 0 };
  const c = st.cumul;
  c.n++;
  for (const [k, v] of Object.entries(reel.production)) c.production[k] = (c.production[k] ?? 0) + v;
  c.exportations += reel.exportations;
  c.exportationsRef += ref.exportations;
  c.emissions += reel.emissions;
  c.prix += reel.prixGros;
  if (e.trimestre.t === 4) {
    const n = c.n;
    const prod = Object.fromEntries(Object.entries(c.production).map(([k, v]) => [k, v / n]));
    st.historique.push({ annee: an, production: prod, total: Object.values(prod).reduce((s, v) => s + v, 0), exportations: c.exportations / n, exportationsRef: c.exportationsRef / n, emissions: c.emissions / n, prixGros: c.prix / n, complet: n === 4 });
    if (st.historique.length > 40) st.historique.shift();
  }
}

// ======================================================================
// LECTURE POUR L'INTERFACE ET LA PRESSE
// ======================================================================
/**
 * Réacteurs français avec leur état au trimestre courant (trajectoire réelle) :
 * statut, âge, état, coûts, production, programme de prolongation, prochain
 * réexamen de sûreté et ses chances d'être autorisé.
 */
export function reacteursFrance(e) {
  const st = e.electricite;
  if (!st || e.pays !== 'france') return [];
  const ctx = contexte(e, st);
  const maintenant = dateDe(e.trimestre);
  return REACTEURS_FRANCE.map((r) => {
    const s = etatReacteur(e, st, r, e.trimestre, 'reel', ctx);
    const o = st.reacteurs[r.id] ?? {};
    const prog = st.nucleaire?.programmes?.[r.id] ?? null;
    // Prochain réexamen avec avis de l'ASNR (40 ans et plus) : chances avec et sans programme de prolongation
    let reexamen = null;
    if (s.statut !== 'ferme' && s.prochaineVD) {
      const decennie = Math.round((s.prochaineVD - r.annee) / 10);
      if (decennie >= 4 && decennie <= 7) {
        const base = (ctx.prepare ? P.asnPrepare[decennie] : null) ?? P.asn[decennie] ?? 0.5;
        const tourReexamen = e.tour + Math.max(0, Math.round((s.prochaineVD + 0.625 - maintenant) * 4));
        reexamen = { annee: s.prochaineVD, decennie, ans: decennie * 10, pSans: base, p: probabiliteAvecProgramme(e, st, r, decennie, base, tourReexamen) };
      }
    }
    const kdNormal = ctx.kd * bonusDisponibilite(e, st, r);
    return {
      ...r, ...s, hausse: !!o.hausse, hausseEnService: !!o.hausse && e.tour >= o.hausse + 8, possibleHausse: (PALIERS[r.palier]?.hausse ?? 0) > 0 && !o.hausse && s.statut !== 'ferme', fermeLe: o.ferme?.annee ?? null,
      etat: etatReacteurScore(e, st, r, s.age),
      cout: s.statut === 'ferme' ? null : coutReacteur({ ...r, mw: s.mw }, s.age, kdNormal),
      production: s.statut === 'ferme' ? 0 : s.mw / 1000 * HEURES * s.kd,
      programme: prog ? { ...prog, nom: PROLONGATIONS[prog.type]?.nom, court: PROLONGATIONS[prog.type]?.court, enCours: e.tour < prog.fin, finAnnee: Math.floor(anneeDuTour(e, prog.fin)) } : null,
      prolongations: Object.fromEntries(Object.keys(PROLONGATIONS).map((k) => [k, possibiliteProlongation(e, st, r, k)])),
      reexamen,
    };
  });
}

/** Paramètres du parc utiles aux projections de long terme (probabilités de l'ASNR, disponibilité, SMR, retards). */
export function parametresNucleaires(e) {
  const st = e.electricite;
  if (!st || e.pays !== 'france') return null;
  const ctx = contexte(e, st);
  const smr = entree(e, 'smr');
  const plan = e.plans?.puissance_nucleaire;
  return {
    asn: { ...P.asn }, asnPrepare: { ...P.asnPrepare }, prepare: !!ctx.prepare, kd: ctx.kd, kdEPR2: P.kdEPR2,
    smrPrevu: smr?.option === 'prototype' || (plan?.stocks?.smr ?? 0) > 5, retardEPR2: st.aleas.retardEPR2 ?? 0,
    retardsEPR2: Array.isArray(st.aleas.retardsEPR2) ? [...st.aleas.retardsEPR2] : undefined,
  };
}

/** Ce que coûterait la fermeture anticipée d'un réacteur (indemnité à EDF, production perdue). */
export function apercuFermeture(e, id) {
  const r = REACTEURS_FRANCE.find((x) => x.id === id);
  if (!r) return null;
  const age = dateDe(e.trimestre) - (r.annee + 0.5);
  const reste = Math.min(20, Math.max(0, 60 - age));
  return { indemnite: P.indemniteParAn * r.mw / 900 * reste, twh: r.mw / 1000 * HEURES * P.kdBase, age };
}

/** EPR2 prévus avec leur statut (trajectoire réelle). */
export function chantiersEPR2(e) {
  const st = e.electricite;
  if (!st || e.pays !== 'france') return [];
  const an = dateDe(e.trimestre);
  return calendrierEPR2(e).map((u) => {
    const service = serviceEPR2(u, st.aleas);
    return { ...u, service, statut: an >= service ? 'service' : an >= u.beton ? 'chantier' : 'projet' };
  });
}

/**
 * Projection déterministe (sans aléa) des deux trajectoires pour quelques
 * années : capacités au rythme actuel, réacteurs vieillissants, EPR2.
 */
export function projeterElectricite(e, annees = [2030, 2035, 2040, 2050], decisionsEnergie = null) {
  let st = e.electricite;
  if (!st) return [];
  // Décisions envisagées (pas encore jouées) : appliquées à une copie, sans réaction de l'opinion
  if (decisionsEnergie) {
    st = structuredClone(st);
    appliquerDecisions(e, st, decisionsEnergie, { sansPolitique: true });
  }
  const resultat = [];
  for (const an of annees) {
    const quand = { annee: an, t: 2 };
    if (an + 0.375 < dateDe(e.trimestre)) continue;
    const copie = { ...st, projection: true, capacites: { reel: { ...st.capacites.reel }, ref: { ...st.capacites.ref } }, aleas: { ...st.aleas, canicule: false, froid: false, hydraulicite: 1, vent: 1, defaut: null }, politique: { ...st.politique, rythmes: { ...st.politique.rythmes } }, reacteurs: Object.fromEntries(Object.entries(st.reacteurs).map(([k, v]) => [k, { ...v, arret: null }])) };
    // Avancer les capacités trimestre par trimestre jusqu'à l'année visée
    const fauxE = { ...e, trimestre: { ...e.trimestre } };
    let q = { ...e.trimestre };
    let garde = 0;
    while (dateDe(q) < an + 0.375 && garde++ < 200) {
      q = q.t === 4 ? { annee: q.annee + 1, t: 1 } : { annee: q.annee, t: q.t + 1 };
      fauxE.trimestre = q;
      fauxE.tour = e.tour + garde;
      avancerCapacites(fauxE, copie, 'reel', dateDe(q));
      avancerCapacites(fauxE, copie, 'ref', dateDe(q));
    }
    fauxE.trimestre = quand;
    fauxE.tour = e.tour + Math.round((dateDe(quand) - dateDe(e.trimestre)) * 4);
    const ctx = contexte(fauxE, copie);
    const moyenne = (traj) => {
      const bs = [1, 2, 3, 4].map((t) => bilanPhysique(fauxE, copie, traj, { annee: an, t }, ctx));
      const b = bs[1];
      const prod = Object.fromEntries(Object.keys(b.production).map((k) => [k, bs.reduce((s, x) => s + x.production[k], 0) / 4]));
      const total = Object.values(prod).reduce((s, v) => s + v, 0);
      const emissions = bs.reduce((s, x) => s + x.emissions, 0) / 4;
      const moy = { ...b, production: prod, total, demande: bs.reduce((s, x) => s + x.demande, 0) / 4, exportations: bs.reduce((s, x) => s + x.exportations, 0) / 4, ecretement: bs.reduce((s, x) => s + x.ecretement, 0) / 4, emissions, intensite: total > 0 ? emissions / total * 1000 : 0, marge: Math.min(bs[0].marge, bs[3].marge) };
      moy.basCarbone = bs.reduce((s, x) => s + x.basCarbone, 0) / 4;
      moy.partBasCarbone = total > 0 ? moy.basCarbone / total * 100 : 0;
      moy.prixGrosAnnuel = prixGrosAnnuel(fauxE, copie, moy);
      return moy;
    };
    const reel = moyenne('reel');
    const ref = moyenne('ref');
    const ec = chiffrerEcarts(fauxE, copie, reel, ref, ctx);
    resultat.push({ annee: an, reel, ref, ecarts: { soldeEnergie: ec.soldeEnergie, emissions: ec.emissions, budget: ec.soutien + ec.mesures + ec.aidesElectrification, elecEnPlus: ec.elecEnPlus } });
  }
  return resultat;
}

/** Résumé pour le tableau de bord, le bilan et la presse. */
export function resumeElectricite(e) {
  const st = e.electricite;
  if (!st?.dernier) return null;
  const r = st.dernier.reel;
  return {
    production: r.total,
    partNucleaire: r.total > 0 ? r.production.nucleaire / r.total * 100 : 0,
    partBasCarbone: r.partBasCarbone,
    exportations: r.exportations,
    prixGros: r.prixGros,
    tarif: r.tarif ?? null,
    prixDetail: r.prixDetail ?? null,
    intensite: r.intensite,
    marge: r.marge,
    reacteurs: r.reacteursEnService,
    epr2: r.epr2EnService ?? 0,
    evenements: st.evenements ?? [],
    faits: st.faits ?? [],
    effets: st.effets,
  };
}
