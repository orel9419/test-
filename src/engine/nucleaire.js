/**
 * Politique nucléaire de long terme (France), greffée sur le moteur de
 * l'électricité, qu'elle complète sans le remplacer :
 *
 * - chaque réacteur : état (synthèse de l'âge, des défauts et des travaux),
 *   coût d'exploitation calé sur l'évaluation de la CRE, production ;
 * - programmes de prolongation réacteur par réacteur (60 ou 80 ans) : EDF
 *   les paie, ils réduisent le risque d'un refus de l'ASNR aux réexamens ;
 * - nouveaux EPR2 lancés un par un, en plus du programme voté : coût (effet
 *   de série), préparation, chantier, retards et surcoûts aléatoires, prêt de
 *   la Caisse des dépôts garanti par l'État (60 %), coût complet du MWh ;
 * - cycle du combustible : combustible usé, traitement à La Hague, place
 *   dans les piscines, nouvelle piscine d'EDF, entreposage à sec, Cigéo,
 *   uranium économisé par le recyclage.
 *
 * Comme le reste du module électrique, seules les décisions du joueur et les
 * aléas (trajectoire réelle) touchent l'économie : une partie sans décision
 * reste identique. Les aléas ont leur propre générateur et un nombre fixe de
 * tirages par trimestre : ils ne dépendent pas des décisions.
 */
import { creerAleatoire } from './aleatoire.js';
import { REACTEURS_FRANCE, EPR2 } from '../data/energie.js';
import { NOUVEAUX_REACTEURS as N, PROLONGATIONS, COUTS_EXPLOITATION as CE, CYCLE, SITES_EPR2, EPR2_FICHE } from '../data/nucleaire.js';

const borner = (x, a, b) => Math.min(b, Math.max(a, x));
const HEURES = 8.76;
const KD_BASE = 0.705; // même hypothèse que le moteur électrique (373 TWh en 2025)
const dateDe = ({ annee, t }) => annee + (t - 1) / 4 + 0.125;
const rampe = (x, n) => Math.min(1, Math.max(0, (x + 1) / n));
const md = (x, d = 1) => `${x.toFixed(d).replace('.', ',')} Md€`;
const ans = (x) => `${String(Math.round(x * 10) / 10).replace('.', ',')} an${x >= 2 ? 's' : ''}`;
const TIRAGES = 40;           // tirages par trimestre (fixe)
const TIRAGES_CHANTIERS = 10; // chantiers suivis par les aléas (3 tirages chacun)

/** Prix du contrat pour différence (100 € de 2024 par MWh) en euros de 2020. */
export const CFD_2020 = EPR2_FICHE.financement.cfd / 1.14;

// ======================================================================
// INITIALISATION
// ======================================================================
export function initialiserNucleaire(e) {
  if (e.pays !== 'france') return null;
  return {
    graine: (Math.imul((e.graine ?? 1) >>> 0, 2654435761) ^ 0x6a09e667) >>> 0 || 1,
    programmes: {},   // { id du réacteur: { type, debut, fin, cout, decennies } }
    chantiers: [],    // EPR2 lancés hors programme
    compteur: 0,
    cycle: {
      retraitement: 'poursuivre', piscine: 'prevue', sec: false, cigeo: 'prevu', depuis: {},
      marge: CYCLE.margeDepart, ajoute: { densification: 0, densification2: 0, piscine: 0, sec: 0 },
      traitement: CYCLE.traitement, decharge: CYCLE.combustibleParTWh * KD_BASE * 63 * HEURES, economie: CYCLE.economieUranium,
      ratioProduction: 1, incident: null, retardPiscine: 0, tiragePiscine: false, alerte: false, perte: 0, cigeoRetard: 0, cigeoSurcout: 0,
    },
    pret: 0,          // encours du prêt de la Caisse des dépôts pour les réacteurs hors programme (Md€ courants)
    effortEDF: 0,     // Md€ par an que les décisions du joueur coûtent à EDF
    effets: null,
    historique: [],
  };
}

// ======================================================================
// EMPLACEMENTS D'EPR2 (programme voté et lancements hors programme)
// ======================================================================
/** Emplacements d'une liste du programme : [{ nom, id, slot: 'penly-1' }, ...]. */
export function slotsProgramme(liste) {
  const compte = {};
  return liste.map(([nom, id]) => { compte[id] = (compte[id] ?? 0) + 1; return { nom, id, slot: `${id}-${compte[id]}` }; });
}
const SLOTS_PHASE1 = slotsProgramme(EPR2.phase1).map((x) => x.slot);
const SLOTS_PHASE2 = slotsProgramme(EPR2.phase2).map((x) => x.slot);
const phaseDuSlot = (slot) => (SLOTS_PHASE1.includes(slot) ? 1 : SLOTS_PHASE2.includes(slot) ? 2 : 0);

/** Emplacements déjà pris par des réacteurs lancés hors programme (exclus du calendrier du programme). */
export function slotsLances(nu) {
  return new Set((nu?.chantiers ?? []).filter((c) => c.statut !== 'abandonne').map((c) => c.slot));
}

/**
 * Date de mise en service d'un EPR2 du programme voté, retards de chantier compris. Un retard ne décale que les
 * réacteurs pas encore raccordés au moment où il survient : un réacteur en service ne redevient pas un chantier.
 * @param {object} u unité du calendrier (calendrierEPR2)
 * @param {object} aleas aléas de la trajectoire réelle ({ retardEPR2, retardsEPR2: [{ an, retard }] })
 * @returns {number} année décimale de mise en service
 */
export function serviceEPR2(u, aleas) {
  const liste = aleas?.retardsEPR2;
  if (!Array.isArray(liste)) return u.service + (aleas?.retardEPR2 ?? 0); // parties enregistrées avant le détail des retards
  let s = u.service;
  for (const r of liste) if (r.an < s) s += r.retard;
  return s;
}

/** Part du programme d'une phase encore financée par la loi (les emplacements lancés hors programme ont leur propre prêt). */
export function partProgramme(e, phase) {
  const lances = slotsLances(e.electricite?.nucleaire);
  const liste = phase === 2 ? SLOTS_PHASE2 : SLOTS_PHASE1;
  return liste.filter((s) => !lances.has(s)).length / liste.length;
}

// ======================================================================
// ÉTAT ET COÛTS D'UN RÉACTEUR
// ======================================================================
/** Score d'état (0 à 100) : âge, palier, travaux de prolongation, défaut générique, prescriptions. */
export function etatReacteurScore(e, st, r, age) {
  let score = 96 - 0.55 * Math.max(0, age);
  const facteurs = [`${Math.floor(Math.max(0, age))} ans`];
  if (r.palier === 'CP0') { score -= 4; facteurs.push('palier le plus ancien'); }
  const prog = st.nucleaire?.programmes?.[r.id];
  if (prog) {
    const def = PROLONGATIONS[prog.type];
    if (e.tour >= prog.fin) { score += def.etat; facteurs.push(`travaux « ${def.court} » faits`); } else { score += 4; facteurs.push('travaux en cours'); }
  }
  const def = st.aleas?.defaut;
  if (def && e.tour <= def.jusqua && def.paliers.includes(r.palier)) { score -= 15; facteurs.push('défaut générique en cours'); }
  const o = st.reacteurs?.[r.id];
  if (o?.arret?.motif === 'prescriptions') { score -= 6; facteurs.push('prescriptions de l\'ASNR'); }
  score = borner(score, 5, 98);
  const libelle = score >= 80 ? 'Très bon' : score >= 68 ? 'Bon' : score >= 55 ? 'À surveiller' : 'Fragile';
  return { score, libelle, facteurs };
}

/** Coûts fixes bruts d'un réacteur (M€ par an, avant calage sur la CRE). */
const fixeBrut = (r, age) => (CE.fixeBase + CE.fixeParMW * r.mw) * (1 + CE.vieillissement * Math.max(0, age - 35));
// Calage : le coût moyen du parc en 2026, à la production moyenne, égale l'évaluation de la CRE (60,3 €/MWh)
const CALAGE = (() => {
  const variable = CE.variable.amont + CE.variable.aval;
  let twh = 0, fixe = 0;
  for (const r of REACTEURS_FRANCE) {
    const age = 2026.875 - (r.annee + 0.5);
    twh += r.mw / 1000 * HEURES * KD_BASE;
    fixe += fixeBrut(r, age);
  }
  return (CE.creCoutComplet - variable) * twh / fixe; // M€ = €/MWh × TWh
})();

/**
 * Coût d'exploitation d'un réacteur (euros de 2026) : fixe (personnel,
 * maintenance, investissements courants, rémunération du capital) et variable
 * (combustible neuf, puis aval du cycle).
 */
export function coutReacteur(r, age, kd = KD_BASE) {
  const fixe = fixeBrut(r, age) * CALAGE; // M€ par an
  const twh = r.mw / 1000 * HEURES * kd;
  const variable = CE.variable.amont + CE.variable.aval;
  return { fixe, variable, twh, annuel: fixe + variable * twh, parMWh: twh > 0 ? fixe / twh + variable : null };
}

/** Le joueur peut-il engager ce programme de prolongation sur ce réacteur ? */
export function possibiliteProlongation(e, st, r, type) {
  const def = PROLONGATIONS[type];
  const nu = st?.nucleaire;
  if (!def || !nu) return { possible: false, raison: 'Indisponible.' };
  const o = st.reacteurs?.[r.id] ?? {};
  const age = dateDe(e.trimestre) - (r.annee + 0.5);
  if (o.ferme || age >= 80) return { possible: false, raison: 'Réacteur fermé.' };
  const actuel = nu.programmes[r.id];
  if (actuel?.type === type || actuel?.type === 'quatreVingts') return { possible: false, raison: 'Programme déjà engagé.' };
  if (actuel && e.tour < actuel.fin) return { possible: false, raison: 'Travaux de prolongation en cours.' };
  if (age < def.ageMin) return { possible: false, raison: `Trop tôt : ce programme se prépare à partir de ${def.ageMin} ans.` };
  if (age > def.ageMax) return { possible: false, raison: 'Trop tard pour ce programme.' };
  const base = actuel?.type === 'soixante' && type === 'quatreVingts' ? def.coutApresSoixante : def.cout;
  return { possible: true, cout: base * r.mw / 900, duree: def.duree };
}

/** Probabilité d'autorisation à un réexamen, une fois pris en compte les programmes de prolongation (terminés à temps). */
export function probabiliteAvecProgramme(e, st, r, decennie, p, quandTour = e.tour) {
  const prog = st?.nucleaire?.programmes?.[r.id];
  if (!prog || quandTour < prog.fin || !(prog.decennies ?? []).includes(decennie)) return p;
  return 1 - (1 - p) * PROLONGATIONS[prog.type].risque;
}

/** Disponibilité améliorée après des travaux de prolongation (trajectoire réelle). */
export function bonusDisponibilite(e, st, r) {
  const prog = st?.nucleaire?.programmes?.[r.id];
  return prog && e.tour >= prog.fin ? 1 + PROLONGATIONS[prog.type].kd : 1;
}

// ======================================================================
// NOUVEAUX RÉACTEURS (un par un)
// ======================================================================
/**
 * Coût complet de l'électricité d'un EPR2 (€ de 2020 par MWh) : capital
 * (avec les intérêts pendant le chantier), exploitation, combustible.
 * @param {number} partPret part financée par le prêt de la Caisse des dépôts
 */
export function coutCompletMWh(cout2020, duree, partPret = N.partPret) {
  const t = partPret * N.taux.pret + (1 - partPret) * N.taux.edf;
  const capex = cout2020 * 1e9 / (EPR2.mw * 1e3); // € par kW
  const intercalaires = Math.pow(1 + t, duree / 2);
  const annuite = t / (1 - Math.pow(1 + t, -N.exploitation.vie));
  const annuel = capex * intercalaires * annuite + N.exploitation.fixe;
  return annuel / (HEURES * N.kd) + N.exploitation.combustible;
}

/** Coût du n-ième EPR2 de la série, rapporté au coût moyen des six premiers. */
export const facteurSerie = (rang) => Math.max(N.serie.plancher, N.serie.premier - N.serie.pas * (rang - 1));
/** Durée du chantier du n-ième EPR2 (années du premier béton à la mise en service). */
export const dureeSerie = (rang) => Math.max(N.duree.plancher, N.duree.premier - N.duree.pas * (rang - 1));

/**
 * Ce que coûterait et quand produirait un EPR2 lancé sur ce site maintenant.
 * @param {Array} calendrier unités du programme voté (calendrierEPR2)
 */
export function apercuLancement(e, st, siteId, calendrier = []) {
  const nu = st?.nucleaire;
  const site = SITES_EPR2.find((s) => s.id === siteId);
  if (!nu || !site) return { possible: false, raison: 'Site inconnu.' };
  const an = dateDe(e.trimestre);
  const actifs = nu.chantiers.filter((c) => c.statut !== 'abandonne');
  const programmeSurSite = calendrier.filter((u) => u.siteId === siteId).length;
  const horsSurSite = actifs.filter((c) => c.siteId === siteId);
  if (programmeSurSite > 0) return { possible: false, raison: 'Ce site accueille déjà une paire d\'EPR2 du programme voté.' };
  if (horsSurSite.length >= N.maxParSite) return { possible: false, raison: 'Deux nouveaux réacteurs au plus par site.' };
  const rang = calendrier.length + actifs.length + 1;
  const premier = horsSurSite[0];
  const slot = `${siteId}-${horsSurSite.length + 1}`;
  const phase = phaseDuSlot(slot);
  const preparation = phase === 1 ? N.preparation.phase1 : phase === 2 ? N.preparation.phase2 : site.id === 'creys' ? N.preparation.sansReacteur : N.preparation.nouveauSite;
  let beton = premier
    ? Math.max(an + Math.min(preparation, N.preparation.siteEPR2), premier.beton + N.preparation.secondeTranche)
    : an + preparation;
  beton = Math.max(beton, N.premierBetonMin);
  if (actifs.length) beton = Math.max(beton, Math.max(...actifs.map((c) => c.beton)) + N.ecartBetons);
  const duree = dureeSerie(rang);
  const cout = N.coutMoyen2020 * facteurSerie(rang);
  return {
    possible: true, rang, beton, duree, service: beton + duree, cout,
    coutAujourdhui: cout * N.euros2026 * (e.macro?.niveauPrix ?? 100) / 100,
    pret: cout * N.partPret * N.euros2026 * (e.macro?.niveauPrix ?? 100) / 100,
    mwh: coutCompletMWh(cout, duree), mwhSansPret: coutCompletMWh(cout, duree, 0),
    chantier: {
      site: site.nom, siteId, slot, phase, rang, dateLancement: an, beton, betonVise: beton, duree,
      service: beton + duree, serviceVise: beton + duree, cout0: cout, cout, depense: 0, pret: 0, rembourse: 0,
      statut: 'preparation', retard: 0, incidents: [],
    },
  };
}

// ======================================================================
// DÉCISIONS (trajectoire réelle)
// ======================================================================
/**
 * @param {object} dec décisions « energie » : prolonger { id: type }, construire [site], abandonner [id], dechets { ... }
 * @param {object} outils { reagir(chocs), calendrier }
 * @returns {Array<{ type: string, texte: string }>}
 */
export function appliquerDecisionsNucleaire(e, st, dec, { reagir = () => {}, calendrier = [] } = {}) {
  const nu = st?.nucleaire;
  if (!nu || !dec) return [];
  const faits = [];
  // Prolongations
  for (const [id, type] of Object.entries(dec.prolonger ?? {})) {
    const r = REACTEURS_FRANCE.find((x) => x.id === id);
    if (!r) continue;
    const v = possibiliteProlongation(e, st, r, type);
    if (!v.possible) continue;
    const def = PROLONGATIONS[type];
    const avant = nu.programmes[id];
    const decennies = [...new Set([...(avant?.decennies ?? []), ...def.decennies])];
    nu.programmes[id] = { type, debut: e.tour, fin: e.tour + def.duree, cout: v.cout, decennies };
    faits.push({ type: 'prolongation', reacteur: r.nom, texte: `${r.nom} : EDF engage le programme « ${def.nom} » (${md(v.cout)} sur ${def.duree / 4} ans). L'ASNR restera seule juge à chaque réexamen.` });
    reagir({ entrepreneurs: 0.15, jeunes: -0.1 });
  }
  // Abandon d'un projet avant le premier béton
  for (const cid of [].concat(dec.abandonner ?? [])) {
    const c = nu.chantiers.find((x) => x.id === cid);
    if (!c || c.statut !== 'preparation') continue;
    c.statut = 'abandonne';
    c.abandonLe = e.tour;
    faits.push({ type: 'abandon_epr2', texte: `Projet d'EPR2 à ${c.site} abandonné avant le premier béton : ${md(c.depense * N.euros2026)} d'études et de terrassements perdus.` });
    reagir({ entrepreneurs: -0.6, salaries: -0.3, jeunes: 0.3 });
  }
  // Nouveaux réacteurs, un par un (deux au plus par tour)
  let lances = 0;
  for (const siteId of [].concat(dec.construire ?? [])) {
    if (lances >= N.maxParTour) break;
    const ap = apercuLancement(e, st, siteId, calendrier);
    if (!ap.possible) continue;
    nu.compteur = (nu.compteur ?? 0) + 1;
    nu.chantiers.push({ ...ap.chantier, id: `hp-${nu.compteur}`, lance: e.tour });
    lances++;
    faits.push({ type: 'lancement_epr2', site: ap.chantier.site, texte: `Nouvel EPR2 lancé à ${ap.chantier.site} : ${md(ap.coutAujourdhui, 0)} d'aujourd'hui (le ${ap.rang === 1 ? '1er' : `${ap.rang}e`} de la série), premier béton vers ${Math.floor(ap.beton)}, mise en service visée en ${Math.floor(ap.service)}. Prêt de la Caisse des dépôts garanti par l'État pour 60 %.` });
    reagir({ entrepreneurs: 0.6, salaries: 0.3, jeunes: -0.4 });
  }
  // Cycle du combustible
  const c = nu.cycle;
  const d = dec.dechets ?? {};
  const CHOIX = { retraitement: ['poursuivre', 'multirecyclage', 'arreter'], piscine: ['prevue', 'accelerer', 'reporter'], cigeo: ['prevu', 'accelerer', 'moratoire'] };
  const TEXTES = {
    retraitement: {
      poursuivre: 'Le traitement du combustible usé se poursuit à La Hague.',
      multirecyclage: 'Recycler davantage : relance du recyclage de l\'uranium de traitement et préparation du multirecyclage (CEA, Orano, EDF).',
      arreter: 'Fin programmée du traitement à La Hague : le combustible usé sera entreposé puis stocké directement. Les syndicats d\'Orano dénoncent un plan social.',
    },
    piscine: {
      prevue: 'La nouvelle piscine d\'EDF à La Hague reste prévue en 2034.',
      accelerer: 'Nouvelle piscine d\'EDF avancée à 2032, et second palier de densification des piscines de La Hague.',
      reporter: 'La nouvelle piscine d\'EDF est reportée à 2037.',
    },
    cigeo: {
      prevu: 'Cigéo suit le calendrier de l\'Andra.',
      accelerer: 'Cigéo accéléré : l\'État veut gagner deux ans sur la phase pilote.',
      moratoire: 'Moratoire de cinq ans sur Cigéo.',
    },
  };
  const REACTIONS = {
    retraitement: { multirecyclage: { entrepreneurs: 0.3, jeunes: -0.2 }, arreter: { salaries: -0.8, entrepreneurs: -0.6, jeunes: 0.6 } },
    piscine: { accelerer: { entrepreneurs: 0.1 }, reporter: { jeunes: -0.1 } },
    cigeo: { accelerer: { jeunes: -0.5, entrepreneurs: 0.2 }, moratoire: { jeunes: 0.5, entrepreneurs: -0.3 } },
  };
  for (const cle of ['retraitement', 'piscine', 'cigeo']) {
    const v = d[cle];
    if (!v || v === c[cle] || !CHOIX[cle].includes(v)) continue;
    // La piscine ne se reporte plus une fois construite
    if (cle === 'piscine' && c.ajoute.piscine > 0) continue;
    c[cle] = v;
    c.depuis[cle] = e.tour;
    faits.push({ type: `cycle_${cle}`, choix: v, texte: TEXTES[cle][v] });
    if (REACTIONS[cle][v]) reagir(REACTIONS[cle][v]);
  }
  if (d.sec !== undefined && !!d.sec !== c.sec && !(c.sec && c.ajoute.sec > 0)) {
    c.sec = !!d.sec;
    c.depuis.sec = e.tour;
    faits.push({ type: 'cycle_sec', actif: c.sec, texte: c.sec ? 'Entreposage à sec : EDF commande des conteneurs pour 2 000 tonnes de combustible usé, en service d\'ici quatre ans.' : 'Le projet d\'entreposage à sec est abandonné.' });
  }
  return faits;
}

// ======================================================================
// ÉVOLUTION TRIMESTRIELLE
// ======================================================================
const MOTIFS_RETARD = [
  'soudures à reprendre sur le circuit primaire',
  'retards de livraison des gros composants',
  'manque de soudeurs et de tuyauteurs qualifiés',
  'modifications demandées par l\'ASNR',
  'béton non conforme à démolir et à recouler',
];

/**
 * Avance d'un trimestre : chantiers (dépenses, prêt, aléas, mises en
 * service), programmes de prolongation, cycle du combustible.
 * @param {object} ctx contexte électrique (an, epr2...)
 * @param {object} o { actifs: aléas actifs, nucleaireTWh: production réelle (TWh/an), nucleaireRef: production de référence, competences: 0 à 1 }
 * @returns {{ depenses: object, cessions: number, recettes: number, chocPIB: number, souverainete: number, potentielBonus: number, evenements: Array }}
 */
export function avancerNucleaire(e, st, ctx, { actifs = true, nucleaireTWh = 0, nucleaireRef = 0, competences = 0 } = {}) {
  const nu = st?.nucleaire;
  const resultat = { depenses: {}, cessions: 0, recettes: 0, chocPIB: 0, souverainete: 0, potentielBonus: 0, evenements: [] };
  if (!nu) return resultat;
  const an = ctx.an;
  const prix = (e.macro?.niveauPrix ?? 100) / 100;
  const conv = N.euros2026 * prix; // Md€ de 2020 → Md€ courants
  const pib = e.macro?.pibNominal ?? 3000;
  const alea = creerAleatoire(nu.graine);
  const u = Array.from({ length: TIRAGES }, () => alea.uniforme());
  nu.graine = alea.etat();
  const evts = resultat.evenements;

  // --- Chantiers hors programme -------------------------------------------------------
  const simultanes = (ctx.epr2 ?? []).filter((x) => an >= x.beton && an < x.service).length
    + nu.chantiers.filter((c) => c.statut === 'chantier').length;
  let depense2020 = 0, actifsChantiers = 0, remboursement = 0;
  nu.chantiers.forEach((c, k) => {
    if (c.statut === 'abandonne' || c.statut === 'service') {
      // Remboursement du prêt sur 25 ans à partir de la mise en service (ou de l'abandon du projet)
      if (c.pret > c.rembourse + 1e-9) {
        const r = Math.min(c.pret - c.rembourse, c.pret / N.remboursement / 4);
        c.rembourse += r;
        remboursement += r;
      }
      return;
    }
    actifsChantiers++;
    if (c.statut === 'preparation' && an >= c.beton) {
      c.statut = 'chantier';
      evts.push({ type: 'premier_beton', site: c.site, texte: `Premier béton de l'EPR2 de ${c.site} : début du chantier, ${String(Math.round((c.service - c.beton) * 10) / 10).replace('.', ',')} ans de travaux prévus.` });
    }
    // Aléas de chantier (trois tirages par chantier, toujours consommés)
    if (c.statut === 'chantier' && actifs && k < TIRAGES_CHANTIERS) {
      const [u1, u2, u3] = [u[3 * k], u[3 * k + 1], u[3 * k + 2]];
      const p = N.aleas.probabilite * (1 - 0.4 * borner(competences, 0, 1)) * (1 + 0.15 * Math.max(0, simultanes - N.aleas.seuilSimultanes));
      if (u1 < p) {
        const retard = N.aleas.retards[Math.min(N.aleas.retards.length - 1, Math.floor(u2 * N.aleas.retards.length))];
        const surcout = N.aleas.surcout[0] + u3 * (N.aleas.surcout[1] - N.aleas.surcout[0]) + N.aleas.surcoutParAnRetard * retard;
        c.service += retard;
        c.retard += retard;
        c.cout *= 1 + surcout;
        c.incidents.push({ tour: e.tour, retard, surcout });
        evts.push({ type: 'retard_chantier', texte: `EPR2 de ${c.site} : ${MOTIFS_RETARD[Math.floor(u3 * MOTIFS_RETARD.length)]}. ${ans(retard)} de retard et ${Math.round(surcout * 100)} % de surcoût.` });
      } else if (u1 > 1 - 0.006) {
        c.service -= 0.25;
        c.retard -= 0.25;
        evts.push({ type: 'avance_chantier', texte: `EPR2 de ${c.site} : les modules préfabriqués arrivent en avance, trois mois de gagnés.` });
      }
    }
    // Dépenses : préparation à rythme constant, puis courbe en cloche sur le chantier
    const fin = an + 0.25;
    let cible;
    if (fin < c.beton) cible = N.partPreparation * borner((fin - c.dateLancement) / Math.max(0.25, c.beton - c.dateLancement), 0, 1);
    else {
      const x = borner((fin - c.beton) / Math.max(0.25, c.service - c.beton), 0, 1);
      cible = N.partPreparation + (1 - N.partPreparation) * (1 - Math.cos(Math.PI * x)) / 2;
    }
    const depense = Math.max(0, cible * c.cout - c.depense);
    c.depense += depense;
    depense2020 += depense;
    const pret = N.partPret * depense * conv;
    c.pret += pret;
    if (an >= c.service) {
      c.statut = 'service';
      evts.push({ type: 'mise_en_service', site: c.site, texte: `L'EPR2 de ${c.site} est raccordé au réseau : ${Math.round(EPR2.mw).toLocaleString('fr-FR')} MW de plus, environ 11,7 TWh par an en régime de croisière.` });
    }
  });
  const depenseCourante = depense2020 * conv;          // Md€ dépensés ce trimestre
  const pretTrimestre = N.partPret * depenseCourante;

  // --- Programme voté (réformes) : les chantiers d'EDF font aussi travailler le pays ---------------------------
  // Même règle que pour les réacteurs lancés un par un : préparation du site pendant deux ans, puis courbe en
  // cloche du premier béton à la mise en service. Le prêt de l'État est compté par la réforme ; les huit réacteurs
  // financés par le plan « Puissance nucléaire » le sont dans la demande du plan (pas de double compte).
  const planActif = !!e.plans?.puissance_nucleaire?.actif;
  let depenseProgramme2020 = 0, chantiersProgramme = 0;
  (ctx.epr2 ?? []).forEach((u, i) => {
    if (u.phase === 2 && planActif) return;
    const service = serviceEPR2(u, st?.aleas);
    const debut = u.beton - 2;
    const cumul = (t) => {
      if (t <= debut) return 0;
      if (t < u.beton) return N.partPreparation * (t - debut) / (u.beton - debut);
      const x = borner((t - u.beton) / Math.max(0.25, service - u.beton), 0, 1);
      return N.partPreparation + (1 - N.partPreparation) * (1 - Math.cos(Math.PI * x)) / 2;
    };
    const part = cumul(an + 0.125) - cumul(an - 0.125);
    if (part <= 0) return;
    if (an >= u.beton && an < service) chantiersProgramme++;
    depenseProgramme2020 += part * N.coutMoyen2020 * facteurSerie(i + 1);
  });
  const depenseProgramme = depenseProgramme2020 * conv; // Md€ dépensés ce trimestre
  nu.pret = nu.chantiers.reduce((s, c) => s + Math.max(0, c.pret - c.rembourse), 0);
  resultat.cessions = -pretTrimestre + remboursement;  // prêt versé : la dette monte ; remboursé : elle baisse
  if (nu.pret > 1e-9) resultat.depenses.economieFinances = N.bonification * nu.pret;
  // Activité : la dépense de chantier soutient la demande (contenu français élevé), programme voté compris
  resultat.chocPIB = 0.2 * N.multiplicateur * (4 * (depenseCourante + depenseProgramme)) / pib * 100;
  resultat.souverainete += Math.min(3, 0.3 * actifsChantiers);
  resultat.potentielBonus += Math.min(0.012, 0.0015 * actifsChantiers);

  // --- Programmes de prolongation -----------------------------------------------------------
  let effortProlongation = 0, programmes = 0;
  for (const [id, p] of Object.entries(nu.programmes)) {
    const o = st.reacteurs?.[id];
    if (o?.ferme) continue;
    programmes++;
    if (e.tour >= p.debut && e.tour < p.fin) effortProlongation += p.cout / Math.max(1, p.fin - p.debut) * 4 * prix; // Md€ par an
  }
  resultat.souverainete += Math.min(1, 0.05 * programmes);

  // --- Cycle du combustible -------------------------------------------------------------------
  const c = nu.cycle;
  const depuis = (cle) => e.tour - (c.depuis[cle] ?? e.tour);
  c.decharge = CYCLE.combustibleParTWh * nucleaireTWh;
  let traitement = CYCLE.traitement;
  if (c.retraitement === 'arreter') traitement *= Math.max(0, 1 - depuis('retraitement') / 8);
  if (c.incident && e.tour > c.incident.jusqua) {
    evts.push({ type: 'fin_incident_hague', texte: 'La Hague : les ateliers de traitement retrouvent leur rythme normal.' });
    c.incident = null;
  }
  if (c.incident) traitement *= 0.65;
  c.traitement = traitement;
  // Aléas du cycle (tirages fixes 30 à 33)
  if (actifs) {
    if (!c.incident && c.retraitement !== 'arreter' && u[30] < 0.012) {
      c.incident = { debut: e.tour, jusqua: e.tour + 4 };
      evts.push({ type: 'incident_hague', texte: 'La Hague : une fuite sur un évaporateur réduit d\'un tiers le traitement pendant un an. Les piscines se remplissent plus vite.' });
    }
    if (!c.tiragePiscine && an >= 2031 && c.ajoute.piscine === 0) {
      c.tiragePiscine = true;
      const p = c.piscine === 'accelerer' ? 0.15 : 0.35;
      if (u[31] < p) {
        c.retardPiscine += c.piscine === 'accelerer' ? 1 : 2;
        evts.push({ type: 'retard_piscine', texte: `Nouvelle piscine d'EDF à La Hague : génie civil en retard, mise en service repoussée de ${c.piscine === 'accelerer' ? 'un an' : 'deux ans'}.` });
      }
    }
  }
  // Nouvelles capacités
  let ajout = 0;
  const etaler = (cle, def, debut, finDate) => {
    if (an < debut || c.ajoute[cle] >= def.ajout) return;
    const pas = def.ajout / Math.max(1, (finDate - debut) * 4);
    const x = Math.min(pas, def.ajout - c.ajoute[cle]);
    c.ajoute[cle] += x;
    ajout += x;
  };
  etaler('densification', CYCLE.densification, CYCLE.densification.debut, CYCLE.densification.fin);
  if (c.piscine === 'accelerer') {
    const debut = Math.max(CYCLE.densification2.debut, anneeDuTour(e, c.depuis.piscine ?? e.tour) + 1);
    etaler('densification2', CYCLE.densification2, debut, debut + (CYCLE.densification2.fin - CYCLE.densification2.debut));
  }
  const datePiscine = { prevue: CYCLE.piscineEDF.prevue, accelerer: CYCLE.piscineEDF.acceleree, reporter: CYCLE.piscineEDF.reportee }[c.piscine] + c.retardPiscine;
  if (an >= datePiscine && c.ajoute.piscine === 0) {
    c.ajoute.piscine = CYCLE.piscineEDF.ajout;
    ajout += CYCLE.piscineEDF.ajout;
    evts.push({ type: 'piscine_edf', texte: 'La nouvelle piscine d\'EDF à La Hague entre en service : 6 500 tonnes de place pour le combustible usé.' });
  }
  if (c.sec) {
    const debut = anneeDuTour(e, c.depuis.sec ?? e.tour) + CYCLE.sec.delai;
    etaler('sec', CYCLE.sec, debut, debut + CYCLE.sec.duree);
  }
  const accumulation = c.decharge - traitement; // t par an
  c.marge += ajout - accumulation / 4;
  // Saturation : les piscines des réacteurs servent de tampon, puis des réacteurs doivent s'arrêter
  const depassement = -c.marge - CYCLE.tamponReacteurs;
  const perteAvant = c.perte;
  c.perte = depassement > 0 ? Math.min(CYCLE.perteMax, depassement / 1500) : 0;
  if (c.perte > 0 && perteAvant === 0) {
    evts.push({ type: 'saturation', texte: `Piscines pleines : faute de place pour décharger le combustible usé, EDF arrête des réacteurs (${Math.round(c.perte * 100)} % de la production nucléaire perdue).` });
  } else if (c.perte === 0 && perteAvant > 0) {
    evts.push({ type: 'fin_saturation', texte: 'De la place à nouveau dans les piscines : les réacteurs arrêtés redémarrent.' });
  }
  const annees = accumulation > 1 ? c.marge / accumulation : Infinity;
  if (!c.alerte && c.marge > -CYCLE.tamponReacteurs && annees < 1.5) {
    c.alerte = true;
    evts.push({ type: 'alerte_piscines', texte: `Piscines de La Hague : plus que ${Math.max(0, Math.round(annees * 12))} mois de place au rythme actuel. Densifier, avancer la nouvelle piscine ou entreposer à sec (onglet Énergie).` });
  } else if (c.alerte && annees > 3) c.alerte = false;
  // Uranium économisé (MOX, uranium de traitement)
  if (c.retraitement === 'multirecyclage') c.economie = CYCLE.economieUranium + (CYCLE.economieMultirecyclage - CYCLE.economieUranium) * rampe(depuis('retraitement') - 4, 16);
  else if (c.retraitement === 'arreter') c.economie = CYCLE.economieUranium * Math.max(0, 1 - depuis('retraitement') / 8);
  else c.economie = CYCLE.economieUranium;
  const ratio = nucleaireRef > 0 ? borner(nucleaireTWh / nucleaireRef, 0.4, 1.6) : 1;
  c.ratioProduction = 0.75 * (c.ratioProduction ?? 1) + 0.25 * ratio;
  // Cigéo : un moratoire retarde et renchérit ; une accélération avance la phase pilote
  if (c.cigeo === 'moratoire') { c.cigeoRetard = Math.min(5, (c.cigeoRetard ?? 0) + 0.25); c.cigeoSurcout = (c.cigeoSurcout ?? 0) + 1.5 / 4; }
  if (c.cigeo === 'accelerer') c.cigeoRetard = Math.max(-2, (c.cigeoRetard ?? 0) - 0.125);

  // --- Effort d'EDF et budget de l'État ---------------------------------------------------------
  let effortCycle = 0;
  if (c.retraitement === 'multirecyclage' && depuis('retraitement') < 32) { resultat.depenses.recherche = 0.25 * prix; effortCycle += 0.2; }
  if (c.retraitement === 'arreter') effortCycle -= 0.4 * Math.min(1, depuis('retraitement') / 8);
  if (c.piscine === 'accelerer' && depuis('piscine') < 8) effortCycle += 0.15;
  if (c.piscine === 'reporter' && depuis('piscine') < 12) effortCycle -= 0.1;
  if (c.sec && depuis('sec') < 4 * (CYCLE.sec.delai + CYCLE.sec.duree)) effortCycle += CYCLE.sec.cout / (CYCLE.sec.delai + CYCLE.sec.duree);
  if (c.cigeo === 'accelerer' && depuis('cigeo') < 24) { effortCycle += 0.2; resultat.depenses.ecologieEnergie = 0.05 * prix; }
  if (c.cigeo === 'moratoire' && depuis('cigeo') < 20) effortCycle -= 0.15;
  const effortChantiers = (1 - N.partPret) * 4 * depenseCourante;
  nu.effortEDF = effortChantiers + effortProlongation + effortCycle * prix;
  // EDF autofinance l'essentiel ; l'État actionnaire touche moins de dividendes (ou un peu plus quand EDF économise)
  resultat.recettes = -borner(0.25 * nu.effortEDF, -0.3, 1.5);
  const edf = e.entreprises?.fleurons?.find((f) => f.id === 'edf');
  if (edf && nu.effortEDF > 3) edf.sante = Math.max(0, edf.sante - 0.5 * (nu.effortEDF - 3));
  // Réacteurs arrêtés faute de place : EDF perd ses ventes, l'État ses dividendes
  if (c.perte > 0) {
    resultat.recettes -= 1.5 * c.perte * prix;
    if (edf) edf.sante = Math.max(0, edf.sante - 3 * c.perte);
  }
  if (c.retraitement === 'multirecyclage') resultat.souverainete += 1;
  if (c.retraitement === 'arreter') resultat.souverainete -= 2;

  // --- Mémoire pour l'interface -------------------------------------------------------------------
  nu.effets = {
    depenseChantiers: 4 * depenseCourante, pretTrimestre, remboursement, encours: nu.pret,
    bonification: resultat.depenses.economieFinances ?? 0, effortEDF: nu.effortEDF, recettes: resultat.recettes,
    chocPIB: resultat.chocPIB, effetPIB: 5 * resultat.chocPIB, emplois: N.emploisParMd * 4 * (depenseCourante + depenseProgramme),
    depenseProgramme: 4 * depenseProgramme, chantiersProgramme, emploisProgramme: N.emploisParMd * 4 * depenseProgramme,
    emploisUnParUn: N.emploisParMd * 4 * depenseCourante,
    souverainete: resultat.souverainete, chantiers: actifsChantiers, programmes,
    accumulation, anneesMarge: annees, perte: c.perte,
  };
  nu.historique = [...(nu.historique ?? []), { tour: e.tour, marge: Math.round(c.marge), pret: Math.round(nu.pret * 10) / 10, effort: Math.round(nu.effortEDF * 100) / 100 }].slice(-60);
  return resultat;
}

/** Année (décimale) d'un tour de la partie (un tour du moteur = un trimestre). */
function anneeDuTour(e, tour) {
  return dateDe(e.trimestre) + (tour - e.tour) / 4;
}

/** Part de la production perdue faute de place dans les piscines (trajectoire réelle). */
export function perteSaturation(st) {
  return st?.projection ? 0 : (st?.nucleaire?.cycle?.perte ?? 0);
}

/** EPR2 lancés hors programme et non abandonnés (avec leur date de mise en service). */
export function unitesHorsProgramme(st) {
  return (st?.nucleaire?.chantiers ?? []).filter((c) => c.statut !== 'abandonne');
}

/**
 * Besoin d'uranium naturel par rapport au départ : recyclage (MOX, uranium de
 * traitement) et production nucléaire réelle rapportée à la référence.
 */
export function facteurUranium(e) {
  const c = e.electricite?.nucleaire?.cycle;
  if (!c) return 1;
  return (1 - c.economie) / (1 - CYCLE.economieUranium) * (c.ratioProduction ?? 1);
}

/** Nombre de décisions nucléaires en préparation (badge de l'onglet). */
export function nombreDecisionsNucleaire(d) {
  if (!d) return 0;
  return Object.keys(d.prolonger ?? {}).length + (d.construire?.length ?? 0) + (d.abandonner?.length ?? 0) + Object.keys(d.dechets ?? {}).length;
}
