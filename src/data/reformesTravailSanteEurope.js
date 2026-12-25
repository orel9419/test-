/**
 * Quatre réformes proposées par le joueur (décembre 2026) :
 *
 *  1. baisser la contribution de la France au budget européen ;
 *  2. taxer à 15 % la « malbouffe » d'origine étrangère (et deux variantes,
 *     dont une compatible avec le droit européen) ;
 *  3. un nouveau système de retraite : 68 ans rapidement, 60 % répartition
 *     et 40 % capitalisation ;
 *  4. défiscaliser à 100 % toutes les heures supplémentaires.
 *
 * Pas de double comptage :
 *  - la réforme des retraites remplace « Âge légal », « Système mixte » et
 *    « Transition partielle » (mêmes leviers). Les économies dues à l'âge
 *    sont calculées par le sous-modèle des retraites, pas ici ;
 *  - les heures supplémentaires remplacent l'option « exonérer totalement
 *    les heures supplémentaires » de la réforme du temps de travail (le
 *    sous-modèle du temps de travail ne la compte plus quand cette réforme
 *    est en vigueur), et ne comptent pas deux fois les heures déjà exonérées
 *    par l'annualisation ;
 *  - un budget européen réduit n'est pas compté deux fois avec les coupes
 *    acceptées lors de la négociation diplomatique du budget 2028-2034.
 *
 * Les montants de départ sont sourcés ; les comportements (reports de
 * consommation, optimisation, chances de succès des négociations, frais de
 * gestion) sont des hypothèses de jeu, signalées comme telles.
 */
import { masseSalarialePrivee, etatCapitalisationInitial } from '../engine/capitalisation.js';
import { partHeuresSupRestantes } from '../engine/travail.js';
import { libelleTrimestre } from '../engine/calendrier.js';
import { mot } from '../engine/accord.js';

const FR = ['france'];
const prix = (e) => e.macro.niveauPrix / 100;
const rampe = (age, n) => Math.min(1, Math.max(0, (age + 1) / n));
const arrondi = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const entree = (e, id) => e.reformes?.actives?.find((a) => a.id === id && !a.diplomatique) ?? null;
const enVigueur = (e, id, options) => { const a = entree(e, id); return a?.appliquee && (!options || options.includes(a.option)) ? a : null; };
const ageDe = (e, a) => e.tour - (a.tourEffet ?? e.tour);
const pilote = (a) => (a.pilotage ??= {});
const capi = (e) => (e.capitalisation ??= etatCapitalisationInitial());
const rel = (e, k) => e.international?.relations?.[k] ?? 0;
/** Tirage avec le générateur de la partie (déterministe) ; sans générateur, l'issue la plus probable. */
const tirer = (alea, p) => (alea?.tirage ? alea.tirage(p) : p >= 0.5);

/** Décale des relations (partenaires suivis par le pays seulement). */
function decaler(e, decalage) {
  const r = e.international?.relations;
  if (!r) return;
  for (const [k, v] of Object.entries(decalage)) if (r[k] !== undefined) r[k] = Math.max(-100, Math.min(100, r[k] + v));
}
/** Change l'option d'une réforme en vigueur (décision prise lors d'un événement). */
function basculer(e, id, option) {
  const a = entree(e, id);
  if (!a) return;
  a.option = option;
  a.libelleOption = REFORMES_TRAVAIL_SANTE_EUROPE.find((r) => r.id === id)?.options.find((o) => o.id === option)?.nom ?? a.libelleOption;
}
/** Décision prise lors d'un événement, mémorisée dans le pilotage de la réforme. */
function drapeau(e, id, cle, valeur = true) {
  const a = entree(e, id);
  if (a) pilote(a)[cle] = valeur;
}
/** Supprime une réforme en vigueur (abrogation décidée lors d'un événement). */
function abroger(e, id) {
  const a = entree(e, id);
  if (!a) return;
  const def = REFORMES_TRAVAIL_SANTE_EUROPE.find((r) => r.id === id);
  if (a.appliquee) def?.annuler?.(e, a.option);
  e.reformes.actives = e.reformes.actives.filter((x) => x !== a);
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'reforme', texte: `Réforme abrogée : ${def?.nom ?? id}.` });
}

// ======================================================================
// 1. CONTRIBUTION AU BUDGET EUROPÉEN
// ======================================================================
/** Prélèvement sur recettes au profit de l'Union (Md€) : 23,1 en 2025 (LFI), environ 28,4 en 2026 (LFI), 30,9 prévus en 2027 (PLF). */
export const PSR_UE = { 2025: 23.1, 2026: 28.4, 2027: 30.9 };
/** Part de la France dans le revenu national brut de l'Union (environ 17,5 %) : elle finance cette part de chaque rabais, y compris le sien. */
export const PART_RNB_FRANCE = 0.175;
/**
 * Baisse de la contribution versée par l'État (Md€ par an, euros de 2026) et
 * conséquences pour les bénéficiaires français des fonds européens :
 * hypothèses de jeu.
 *  - Rabais : 2 Md€ bruts, dont la France paie elle-même 17,5 % ; les fonds
 *    européens versés en France ne changent pas.
 *  - Budget européen plafonné à 1 % du revenu national (environ −20 %) :
 *    environ 6 Md€ de contribution en moins pour l'État, mais environ la
 *    moitié en moins pour les agriculteurs, les régions et les laboratoires
 *    français (fondsPerdus), qui reçoivent ces fonds directement de l'Union.
 *    La PAC est en partie protégée (pac : part des aides européennes d'un
 *    exploitant).
 *  - Retenue : 5 Md€ par an non versés, illégalement.
 */
export const GAINS_UE = {
  rabais: { plein: 2 * (1 - PART_RNB_FRANCE), compromis: 0.8 },
  budget_reduit: { plein: 6, compromis: 3, fondsPerdus: 0.5, pac: { plein: -0.06, compromis: -0.02 } },
  retenue: 5,
};
const AIDES_PAC_DEFAUT = 1800;

/**
 * Taux des intérêts de retard (règlement 609/2014, article 12) : taux
 * principal de la BCE plus 2 points, majoré de 0,25 point par mois de retard
 * (16 points au plus), appliqué à toute la période. Retard moyen retenu : la
 * moitié de la durée de la retenue (simplification).
 */
export function tauxRetard(e, p) {
  const mois = 3 * Math.max(0, e.tour - (p?.tourRetenue ?? e.tour)) / 2;
  return ((e.monde?.tauxBCE ?? 2.15) + 2 + Math.min(16, 0.25 * mois)) / 100;
}

/** Coupes déjà obtenues lors de la négociation diplomatique du budget 2028-2034 (Md€ par an de contribution), pour ne pas les compter deux fois. */
export function coupesDejaNegociees(e) {
  return e.international?.actionsRealisees?.some((x) => x.id === 'cfp' && x.option === 'accepter_coupes' && x.reussite) ? 3 : 0;
}
/** Chances d'obtenir un rabais entier en menaçant d'un veto (hypothèse de jeu) : il faut l'unanimité, et les autres paieraient. */
export function chanceRabais(e) {
  const tard = e.trimestre.annee >= 2028 ? 0.5 : 1; // cadre 2028-2034 adopté : seule une révision à mi-parcours reste possible
  const base = 0.15 + 0.002 * rel(e, 'ue') + 0.002 * rel(e, 'allemagne') + 0.001 * (rel(e, 'pologne') + rel(e, 'italie') + rel(e, 'espagne')) / 3;
  return Math.min(0.5, Math.max(0.05, base * tard));
}
/** Chances d'imposer un budget européen plafonné à 1 % du revenu national avec les pays frugaux (hypothèse de jeu). */
export function chanceFrugaux(e) {
  const tard = e.trimestre.annee >= 2028 ? 0.5 : 1;
  const base = 0.3 + 0.002 * rel(e, 'frugaux') + 0.002 * rel(e, 'allemagne') - 0.001 * rel(e, 'pologne');
  return Math.min(0.6, Math.max(0.05, base * tard));
}
const ue = (e) => entree(e, 'contribution_ue');
const statutUE = (e, options) => enVigueur(e, 'contribution_ue', options)?.pilotage?.statut ?? null;
const cumulUE = (e) => ue(e)?.pilotage?.cumul ?? 0;
function majUE(e, patch) {
  const a = ue(e);
  if (!a) return;
  const p = Object.assign(pilote(a), { tourDecision: e.tour }, patch);
  // Un gain négocié s'applique au plus tôt l'année suivante (budget 2028-2034, ou sa révision)
  if (patch.statut === 'obtenu' || patch.statut === 'compromis') p.debut = Math.max(2028, e.trimestre.annee + 1);
}
/** Arriéré à rembourser (Md€) : les intérêts de retard sont comptés à mesure, trimestre après trimestre. */
const arriere = (e) => cumulUE(e);
/** Budget européen réduit : fonds perdus par les bénéficiaires français (Md€ par an courants). */
export const fondsPerdusUE = (e, p) => (p?.fondsPerdus ?? 0) * (p?.gain ?? 0) * prix(e);

function piloterUE(e, a, age) {
  const p = pilote(a);
  if (!p.statut) {
    const retenue = a.option === 'retenue';
    Object.assign(p, { statut: retenue ? 'retenue' : 'negociation', gain: retenue ? GAINS_UE.retenue : 0, pac: 0, fondsPerdus: 0, debut: retenue ? e.trimestre.annee : 2028, cumul: 0, tourRetenue: retenue ? e.tour : null, age: -1 });
  }
  if (p.age === age) return;
  p.age = age;
  // Contribution non versée : l'arriéré s'accumule (en conflit, Bruxelles se rembourse en retenant les fonds destinés à la France)
  if (p.statut === 'retenue') p.cumul += p.gain * prix(e) / 4;
}

function effetsUE(e, o, age, a) {
  const p = a?.pilotage;
  if (!p) return {};
  const eff = { recettes: {}, depenses: {} };
  // En conflit, Bruxelles retient les fonds destinés à la France et l'État avance les aides agricoles : le gain disparaît
  const gain = p.gain && e.trimestre.annee >= p.debut && p.statut !== 'conflit' ? p.gain * prix(e) : 0;
  if (gain) {
    eff.recettes.fixe = gain;
    // Ne pas verser une somme à Bruxelles ne pèse pas sur la demande intérieure ; perdre des fonds européens, si
    eff.recettesNeutres = gain * (1 - (p.fondsPerdus ?? 0));
  }
  if ((p.statut === 'retenue' || p.statut === 'conflit') && p.cumul > 0) eff.depenses.economieFinances = tauxRetard(e, p) * p.cumul;
  if (p.pac) {
    const aides = e.statique?.menages?.find((m) => m.id === 'agriculteur')?.aidesPAC ?? AIDES_PAC_DEFAUT;
    eff.menages = { agriculteur: [{ montant: Math.round(aides * p.pac), texte: 'Budget européen réduit : aides de la PAC en baisse' }] };
  }
  // Moins de fonds régionaux et de crédits de recherche européens
  if (p.fondsPerdus && gain) eff.potentielBonus = -0.002 * fondsPerdusUE(e, p) / prix(e);
  return eff;
}

// ======================================================================
// 2. TAXE SUR LA MALBOUFFE
// ======================================================================
/**
 * Dépense des ménages en produits les plus gras, sucrés ou salés (sodas,
 * confiseries, biscuits, snacks, glaces, céréales sucrées, plats
 * ultra-transformés), en Md€ TTC par an : environ 13 % des 192,8 Md€
 * d'alimentation et de boissons non alcoolisées (Insee, 2025). Hypothèse de jeu.
 */
export const BASE_MALBOUFFE = 25;
/**
 * part : part de l'assiette visée par l'option ; report : part des achats qui
 * se reportent (vers des produits fabriqués en France, des marques
 * françaises ou des produits plus sains) ; reformulation : baisse de
 * l'assiette quand les fabricants réduisent sucre et sel ; importations :
 * variation des importations de biens (%). Hypothèses de jeu.
 */
export const MALBOUFFE = {
  origine: { part: 0.35, report: 0.4, importations: -0.25 },
  marques: { part: 0.45, report: 0.3, importations: -0.1 },
  nutriments: { part: 1, report: 0.1, reformulation: 0.25, importations: -0.05 },
};
/** Achats mensuels de ces produits par ménage type (€, hypothèse de jeu). */
export const DEPENSE_MALBOUFFE = { smic: 45, couple: 120, retraite: 35, jeune: 50, fonctionnaire: 60, artisan: 60, agriculteur: 45 };
const TAUX_MALBOUFFE = 0.15;

/** Assiette taxée (Md€ TTC par an, euros de 2026) selon l'option, l'âge de la mesure et les décisions prises lors des événements. */
export function assietteMalbouffe(o, age, p = {}) {
  const m = MALBOUFFE[o] ?? MALBOUFFE.nutriments;
  const reformulation = (m.reformulation ?? 0) * rampe(age - 2, 12) * (p.seuilsAbaisses ? 0.4 : 1);
  return BASE_MALBOUFFE * m.part * (1 - m.report * rampe(age, 4)) * (1 - reformulation) * (p.seuilsAbaisses ? 1.1 : 1) * (p.exemptionUSA ? 0.7 : 1);
}
/** Rendement total (droit de 15 % et TVA sur ce droit), Md€ par an aux prix de 2026. */
export const rendementMalbouffe = (o, age, p) => TAUX_MALBOUFFE * assietteMalbouffe(o, age, p);

function piloterMalbouffe(e, a, age) {
  const p = pilote(a);
  if (p.age === age) return;
  p.age = age;
  p.chocTrimestre = 0;
  // Hausse des prix : 15 % sur les produits taxés, pondérés par leur poids dans la consommation (environ 53 % du PIB),
  // recalculée quand l'assiette change (option, seuils, exemption)
  const signature = `${a.option}|${!!p.seuilsAbaisses}|${!!p.exemptionUSA}`;
  if (p.signaturePrix !== signature) {
    const vise = TAUX_MALBOUFFE * assietteMalbouffe(a.option, 0, p) * prix(e) / (0.53 * e.macro.pibNominal) * 100;
    p.chocTrimestre = vise - (p.effetPrix ?? 0);
    p.effetPrix = vise;
    p.signaturePrix = signature;
  }
}

function effetsMalbouffe(e, o, age, a) {
  const m = MALBOUFFE[o];
  if (!m) return {};
  const p = a?.pilotage ?? {};
  const taxe = TAUX_MALBOUFFE * assietteMalbouffe(o, age, p) * prix(e) / 1.055; // droit sur le prix hors TVA
  const eff = {
    recettes: { fixe: taxe, tva: 0.055 * taxe },
    chocPrix: p.chocTrimestre ?? 0,
    importations: m.importations * rampe(age, 4),
    menages: {},
  };
  const achats = m.part * (1 - m.report * rampe(age, 4)) * (p.exemptionUSA ? 0.7 : 1);
  for (const [id, d] of Object.entries(DEPENSE_MALBOUFFE)) {
    eff.menages[id] = [{ montant: -Math.round(d * achats * TAUX_MALBOUFFE * prix(e)), texte: 'Taxe de 15 % sur la malbouffe (achats moyens)' }];
  }
  // Moins d'obésité et de diabète à long terme, seulement si la taxe vise la composition (hypothèse de jeu)
  if (o === 'nutriments') eff.depenses = { sante: -0.5 * rampe(age - 8, 40) * prix(e) };
  if (p.affectation) eff.depenses = { ...(eff.depenses ?? {}), sante: (eff.depenses?.sante ?? 0) + 0.5 * prix(e), education: 0.5 * prix(e) };
  // Représailles américaines (droits de douane sur des produits français)
  if (p.choc && e.tour < p.choc.fin) eff.exportations = p.choc.exportations;
  return eff;
}

/** Annulation : les prix redescendent de la hausse due à la taxe. */
function annulerMalbouffe(e) {
  const p = entree(e, 'taxe_malbouffe')?.pilotage;
  if (!p?.effetPrix) return;
  const q = e.macro.chocsPrixEnAttente;
  q[0] = (q[0] ?? 0) - p.effetPrix;
}

// ======================================================================
// 3. RETRAITES : 68 ANS, 60 % RÉPARTITION ET 40 % CAPITALISATION
// ======================================================================
/** 40 % des environ 28 points de cotisation retraite du privé (base et complémentaire, parts salariale et patronale). */
export const CIBLE_40 = 0.4 * 28;
/** Rythme de la bascule (points de cotisation par an) ; « entrants » : seuls les nouveaux entrants cotisent d'abord en capitalisation. */
export const SCENARIOS_68 = {
  rapide: { rythme: 0.75, entrants: false },
  autofinance: { rythme: 0.5, entrants: false },
  jeunes: { rythme: 0.3, entrants: true },
};
/** Âge légal fin 2026 (62 ans et 9 mois) et calendrier légal sans réforme : 64 ans, 3 mois de plus par an à partir de 2028. */
const AGE_DEPART = 62.75;
const ageSansReforme = (e) => Math.min(64, AGE_DEPART + Math.max(0, e.trimestre.annee + (e.trimestre.t - 1) / 4 - 2028) * 0.25);
/** Économie de pensions par année d'âge légal en plus (Md€ par an, euros de 2026), nette des prestations versées aux seniors sans emploi : hypothèse cohérente avec le sous-modèle des retraites. */
const ECONOMIE_PAR_ANNEE_D_AGE = 8;
/** Économies dues au report de l'âge, par rapport au calendrier légal (Md€ par an, estimation pour l'affichage). */
export const economiesAge = (e) => ECONOMIE_PAR_ANNEE_D_AGE * prix(e) * Math.max(0, e.retraites.ageLegal - ageSansReforme(e));

function effetsMixte68(e, o, age) {
  const t = e.capitalisation?.transition;
  if (!t || t.financement !== 'age') return {};
  const montant = t.points / 100 * masseSalarialePrivee(e);
  if (montant <= 0) return {};
  // Économie lente sur la répartition : les nouveaux retraités ont moins de droits par répartition (plein effet en 40 à 60 ans)
  const annees = Math.max(0, age) / 4;
  // Nouveaux entrants seulement : rien avant leurs premiers départs, à 68 ans, une quarantaine d'années plus tard
  const k = t.entrants ? Math.min(1, Math.max(0, (annees - 38) / 40)) : Math.min(1, annees / 60);
  const economie = montant * k ** 1.5;
  // Part de la double charge qui n'est couverte ni par l'âge ni par la répartition : empruntée, elle ne crée pas d'épargne nationale
  const partDette = Math.min(1, Math.max(0, (montant - economie - economiesAge(e)) / montant));
  return {
    recettes: { cotisations: -montant },
    depenses: { retraites: -economie },
    potentielBonus: t.points * (0.0005 + 0.0025 * (1 - partDette)),
  };
}

// ======================================================================
// 4. HEURES SUPPLÉMENTAIRES DÉFISCALISÉES À 100 %
// ======================================================================
/** Salaires versés au titre des heures supplémentaires : 14,9 Md€ en 2022 (Cour des comptes), environ 16,5 Md€ en 2026 (hypothèse). */
export const MASSE_HEURES_SUP = 16.5;
/**
 * Coûts en plus de l'exonération actuelle (Md€ par an, euros de 2026).
 * Plafond : 1 Md€ selon le gouvernement (octobre 2025). CSG-CRDS : 9,7 % sur
 * 98,25 % de 16,5 Md€. Cotisations patronales : hypothèse d'un taux effectif
 * de 18 % après allègements généraux, moins les déductions forfaitaires
 * actuelles. offre : heures travaillées (%) ; optimisation : surcoût quand
 * des primes deviennent des heures sup ; substitution : chômage structurel
 * (points) quand une heure sup coûte moins cher qu'une embauche.
 */
export const COUT_HEURES_SUP = {
  plafond: { impotRevenu: 1.0, csg: 0, cotisations: 0, offre: 0.01, optimisation: 0.05 },
  net_total: { impotRevenu: 1.0, csg: 1.6, cotisations: 0, offre: 0.06, optimisation: 0.15 },
  zero_charges: { impotRevenu: 1.0, csg: 1.6, cotisations: 2.4, offre: 0.1, optimisation: 0.25, substitution: 0.02 },
};

/** Coût budgétaire et effets de la réforme (Md€ par an courants). */
export function effetsHeuresSup(e, o, age, a) {
  const c = COUT_HEURES_SUP[o];
  if (!c) return {};
  const p = a?.pilotage ?? {};
  const base = partHeuresSupRestantes(e); // moins d'heures sup si la durée légale augmente
  const annualisation = !!enVigueur(e, 'annualisation', ['1623h_defisc']);
  const dejaExonere = annualisation ? 0.3 : 1; // l'annualisation exonère déjà d'impôt et de cotisations (pas de CSG) les heures au-delà de 1 623 h
  const montee = rampe(age, 2);
  const optimisation = c.optimisation * rampe(age - 2, 8) * (p.controles ? 0.5 : p.aubaine ? 1.4 : 1);
  const f = base * montee * (1 + optimisation) * (p.plafond300 ? 0.85 : 1) * prix(e);
  const eff = {
    recettes: { impotRevenu: -c.impotRevenu * dejaExonere * f },
    offreTravail: c.offre * base * rampe(age, 4) * (annualisation ? 0.5 : 1) * (p.plafond300 ? 0.9 : 1),
  };
  if (c.csg) eff.recettes.csg = -c.csg * f;
  if (c.cotisations) eff.recettes.cotisations = -c.cotisations * dejaExonere * f;
  if (c.substitution && !p.conditionEmploi) eff.chomageStructurel = c.substitution * base * rampe(age, 4);
  if (p.controles) eff.depenses = { travailEmploi: 0.1 * prix(e) };
  if (o !== 'plafond') {
    eff.menages = {
      couple: [{ montant: Math.round(60 * base * montee * prix(e)), texte: 'Heures sup sans CSG-CRDS (3,8 h par semaine chacun, environ 645 € bruts par mois à deux)' }],
      fonctionnaire: [{ montant: Math.round(5 * montee * prix(e)), texte: 'Heures supplémentaires (études, remplacements) sans CSG-CRDS' }],
    };
  }
  return eff;
}
const coutHeuresSup = (eff) => -Object.values(eff.recettes ?? {}).reduce((s, v) => s + v, 0) + (eff.depenses?.travailEmploi ?? 0);

// ======================================================================
// RÉFORMES
// ======================================================================
export const REFORMES_TRAVAIL_SANTE_EUROPE = [
  {
    id: 'contribution_ue',
    nom: 'Baisser la contribution de la France au budget européen',
    categorie: 'depenses', pays: FR, vehicule: 'PLF',
    resume: 'La France verse environ 28,4 Md€ au budget européen en 2026 et 30,9 Md€ sont prévus en 2027. Trois voies pour payer moins : un rabais, un budget européen plus petit, ou ne pas payer.',
    pedagogie: 'Chaque loi de finances prévoit un « prélèvement sur recettes » au profit de l\'Union : 23,1 Md€ en 2025, environ 28,4 Md€ en 2026, 30,9 Md€ prévus pour 2027 (Sénat). La France en reçoit une grande partie en retour (politique agricole commune surtout, dont elle est la première bénéficiaire, fonds régionaux, recherche) : sa contribution nette est de l\'ordre de 10 Md€ par an, environ 0,3 % du PIB (12,4 Md€ en 2021 selon un rapport de l\'Assemblée, la méthode change le chiffre). Ce montant ne se décide pas à Paris : il découle de la décision sur les ressources propres, adoptée à l\'unanimité puis ratifiée par les 27 parlements (article 311 du traité), et du cadre financier pluriannuel, voté lui aussi à l\'unanimité. Le prochain cadre (2028-2034, environ 2 000 Md€ proposés par la Commission) se négocie en 2026-2027. Un rabais, comme ceux de l\'Allemagne, des Pays-Bas, de l\'Autriche, de la Suède et du Danemark, est payé par tous les autres États… y compris par la France pour environ 17,5 %, comme elle paie déjà une part des rabais des autres. Un budget plus petit réduit aussi ce que la France reçoit : l\'État paie moins, mais les agriculteurs, les régions et les laboratoires, qui reçoivent directement les fonds européens, perdent une partie de ce gain. Ne pas payer est illégal : intérêts de retard (taux de la BCE plus 2 points, majoré de 0,25 point par mois de retard), procédure d\'infraction et fonds européens retenus. Le Rassemblement national veut réduire de moitié la contribution nette ; le gouvernement a écarté en 2026 toute logique de « rabais ».',
    pour: ['La contribution a augmenté de plus de 5 Md€ entre 2025 et 2026', 'Cinq pays ont déjà un rabais : pourquoi pas la France ?', 'Un budget européen plus sobre, comme les ménages et l\'État français'],
    contre: ['Unanimité : les pays qui paieraient à la place de la France peuvent bloquer', 'Un budget plus petit, c\'est moins de PAC, de fonds régionaux et de recherche en France', 'Ne pas payer : procédure d\'infraction, intérêts, fonds retenus, perte d\'influence'],
    exemples: ['Royaume-Uni (1984) : Margaret Thatcher obtient le « chèque britannique » à Fontainebleau, en partie payé par la France', 'Allemagne, Pays-Bas, Autriche, Suède, Danemark : rabais forfaitaires maintenus pour 2021-2027 (accord de juillet 2020)', 'Royaume-Uni (2014) : David Cameron refuse de payer un rappel de 2,1 Md€, puis le règle en deux fois après un geste sur son rabais'],
    sources: [
      { texte: 'Sénat : le prélèvement sur recettes au profit de l\'Union dans le projet de loi de finances pour 2027', url: 'https://www.senat.fr/fileadmin/cru-1794931274/Europe_et_international/Europe/Notes/Note_d_actualites_PSR-UEplf2027.pdf' },
      { texte: 'Banque des territoires : budget 2027, la facture européenne continue de gonfler', url: 'https://www.banquedesterritoires.fr/budget-2027-la-facture-europeenne-continue-de-gonfler' },
      { texte: 'Commission européenne : les rabais (corrections) du budget 2021-2027', url: 'https://commission.europa.eu/strategy-and-policy/eu-budget/long-term-eu-budget/2021-2027/revenue/rebates_en' },
      { texte: 'EUR-Lex : traité sur le fonctionnement de l\'Union européenne, article 311 (ressources propres)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:12016E311' },
      { texte: 'EUR-Lex : règlement (UE, Euratom) n° 609/2014 sur la mise à disposition des ressources propres (intérêts de retard)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32014R0609' },
      { texte: 'Public Sénat : diminuer la part française au budget de l\'Union, la promesse incertaine du Rassemblement national', url: 'https://www.publicsenat.fr/actualites/politique/diminuer-la-part-francaise-au-budget-de-lunion-la-promesse-incertaine-du-rassemblement-national' },
      { texte: 'Public Sénat : « Ce n\'est pas un rabais », le ministre délégué à l\'Europe dément toute demande de baisse de la contribution', url: 'https://www.publicsenat.fr/actualites/politique/budget-europeen-ce-nest-pas-un-rabais-le-ministre-delegue-a-leurope-dement-toute-demande-de-baisse-de-la-contribution-francaise' },
      { texte: 'IRIS : le budget pluriannuel de l\'Europe sous tensions (contribution nette de la France)', url: 'https://www.iris-france.org/le-budget-pluriannuel-de-leurope-sous-tensions-financieres-et-pressions-politiques/' },
    ],
    options: [
      { id: 'rabais', nom: 'Exiger un rabais pour la France dans le budget 2028-2034 (environ 2 Md€ par an)', description: 'Comme les cinq pays qui en ont un. Il faut l\'unanimité : la négociation se tranche au Conseil européen, avec la menace d\'un veto. Gain net d\'environ 1,7 Md€ par an à partir de 2028 si la France l\'obtient (elle paie elle-même une part de chaque rabais).' },
      { id: 'budget_reduit', nom: 'S\'allier aux pays frugaux pour plafonner le budget européen à 1 % du revenu national', description: 'Environ 6 Md€ de contribution en moins pour l\'État à partir de 2028, mais environ 3 Md€ de fonds européens en moins pour les agriculteurs, les régions et les laboratoires français : le pays ne gagne que la moitié. La PAC est en partie protégée (aides −6 %). Si des coupes ont déjà été acceptées lors de la négociation du budget (action diplomatique), elles ne sont pas comptées deux fois.' },
      { id: 'retenue', nom: 'Voter un prélèvement réduit de 5 Md€ et ne pas payer la différence', description: 'Illégal : la contribution est une obligation fixée par les traités. Gain immédiat, puis intérêts de retard, procédure d\'infraction et risque de voir Bruxelles retenir les fonds versés à la France, à commencer par les aides agricoles.' },
    ],
    delai: 2,
    appliquer(e, o) {
      if (o === 'rabais') decaler(e, { ue: -2 });
      if (o === 'budget_reduit') decaler(e, { frugaux: 4, ue: -2, pologne: -2 });
      if (o === 'retenue') {
        decaler(e, { ue: -10, allemagne: -4, frugaux: -6, italie: -2, espagne: -2, pologne: -3 });
        if (e.international) e.international.bonusInfluence = (e.international.bonusInfluence ?? 0) - 2;
      }
    },
    // Changer d'option ou abandonner la retenue ne dispense pas de payer l'arriéré : remboursé en deux ans, intérêts compris
    annuler(e) {
      const p = ue(e)?.pilotage;
      if (!p || !(p.statut === 'retenue' || p.statut === 'conflit') || !(p.cumul > 0)) return;
      const du = arriere(e);
      e.depensesTemporaires?.push({ poste: 'economieFinances', valeur: du / 2, duree: 8, fin: e.tour + 8 });
      e.journal?.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'reforme', texte: `Contribution européenne : l'arriéré de ${arrondi(du, 1)} Md€ (intérêts compris) sera remboursé en deux ans.` });
    },
    piloter: (e, a, age) => piloterUE(e, a, age),
    effets: (e, o, age, a) => effetsUE(e, o, age, a),
    note(e, a) {
      const p = a.pilotage;
      if (!p) return null;
      const gain = `${arrondi(p.gain * prix(e), 1)} Md€ par an`;
      return {
        negociation: 'négociation en cours au Conseil européen (unanimité)',
        obtenu: `${a.option === 'rabais' ? 'rabais obtenu' : 'budget européen réduit'} : ${gain} de contribution en moins à partir de ${p.debut}${p.fondsPerdus ? `, dont ≈ ${arrondi(fondsPerdusUE(e, p), 1)} Md€ de fonds européens perdus par les bénéficiaires français` : ''}`,
        compromis: `compromis : ${gain} de contribution en moins à partir de ${p.debut}${p.fondsPerdus ? `, dont ≈ ${arrondi(fondsPerdusUE(e, p), 1)} Md€ de fonds européens perdus par les bénéficiaires français` : ''}`,
        echec: 'échec de la négociation : aucun gain',
        abandon: 'demande abandonnée : aucun gain',
        retenue: `${gain} non versés · arriéré ${arrondi(p.cumul, 1)} Md€, intérêts de retard à ${arrondi(tauxRetard(e, p) * 100, 1)} %`,
        conflit: `conflit avec Bruxelles : fonds européens retenus, arriéré ${arrondi(p.cumul, 1)} Md€`,
        payee: 'arriéré remboursé : retour à la contribution normale',
      }[p.statut] ?? null;
    },
    reaction: (e, o) => ({
      rabais: { chocs: { retraites: 1, salaries: 1 } },
      budget_reduit: { chocs: { agriculteurs: -4, retraites: 1 } },
      retenue: { chocs: { retraites: 1, agriculteurs: -3, entrepreneurs: -3 }, credibilite: -0.15, instabilite: 0.04 },
    }[o] ?? {}),
    // Un rabais ou un budget plus petit se négocient dans le cadre européen (cinq pays pro-européens ont un rabais) ; refuser de payer est une rupture
    axes: { europe: -0.4, rigueur: 0.2 },
    axesParOption: { budget_reduit: { europe: -0.5, rigueur: 0.4, marche: 0.1 }, retenue: { europe: -1.2, rigueur: -0.2 } },
    positionsGroupesParOption: {
      rabais: { RN: 0.9, UDR: 0.9, DR: 0.6, EPR: 0.1, HOR: 0.2, DEM: 0, LIOT: 0.3, SOC: -0.3, ECOS: -0.6, LFI: -0.1, GDR: 0 },
      budget_reduit: { RN: 0.2, UDR: 0.6, DR: 0.3, EPR: -0.3, HOR: 0, DEM: -0.5, LIOT: -0.3, SOC: -0.7, ECOS: -0.8, LFI: -0.5, GDR: -0.6 },
      retenue: { RN: 0.4, UDR: 0.5, DR: -0.4, EPR: -1, HOR: -1, DEM: -1, LIOT: -0.6, SOC: -1, ECOS: -1, LFI: -0.2, GDR: -0.4 },
    },
    chiffrage: 'Prélèvement au profit de l\'Union : 23,1 Md€ en 2025, environ 28,4 Md€ en 2026, 30,9 Md€ prévus en 2027 (Sénat). Hypothèses de jeu : rabais de 2 Md€ bruts, 1,7 Md€ nets ; budget plafonné à 1 % du revenu national (environ −20 %) : 6 Md€ de contribution en moins pour l\'État, dont la moitié perdue par les bénéficiaires français des fonds européens, aides de la PAC −6 % ; retenue de 5 Md€ par an ; intérêts de retard selon le règlement 609/2014 (taux de la BCE plus 2 points, plus 0,25 point par mois de retard) ; chances de succès selon les relations avec les partenaires (environ 30 % au départ).',
    fiche: [
      ['Coût initial', 'Aucun : c\'est une négociation (rabais, budget réduit) ou un vote du prélèvement (retenue).'],
      ['Coût annuel', 'C\'est un gain espéré pour l\'État : environ 1,7 Md€ par an (rabais), 6 Md€ (budget réduit, dont 3 Md€ perdus par les bénéficiaires français des fonds européens) ou 5 Md€ (retenue, à rembourser), à partir de 2028 pour les deux premières options et seulement si elles aboutissent.'],
      ['Financement', 'Sans objet : la mesure réduit une dépense. Un rabais est payé par les autres États, et en partie par la France elle-même.'],
      ['Déficit et dette', 'Moins 0,05 à 0,2 point de PIB de déficit par an en cas de succès ; une retenue finit le plus souvent remboursée, intérêts en plus.'],
      ['PIB et croissance', 'Un budget européen réduit, c\'est moins d\'aides agricoles, de fonds régionaux et de crédits de recherche versés en France.'],
      ['Emploi', 'Effet faible, sauf pour les agriculteurs si la politique agricole commune est réduite.'],
      ['Court, moyen, long terme', 'Court terme : négociation au Conseil européen (unanimité) ou bras de fer. Moyen terme : gain à partir de 2028 si la France obtient gain de cause. Long terme : moins d\'alliés pour les priorités françaises (défense, agriculture, nucléaire).'],
      ['Réactions', 'Populaire dans l\'opinion ; pays bénéficiaires (Europe centrale, Sud) hostiles ; pays frugaux favorables à un budget réduit mais attachés à leurs propres rabais ; agriculteurs inquiets pour la PAC.'],
      ['Risques', 'Échec de la négociation et perte d\'influence ; en cas de non-paiement, procédure d\'infraction, fonds européens retenus et hausse des taux d\'intérêt.'],
    ],
  },

  // ---------------------------------------------------------------------
  {
    id: 'taxe_malbouffe',
    nom: 'Taxer à 15 % la malbouffe d\'origine étrangère',
    categorie: 'sante', pays: FR, vehicule: 'PLFSS',
    resume: 'Une taxe de 15 % sur les aliments les plus nocifs pour la santé. Viser l\'origine étrangère, des marques comme Coca-Cola, ou la composition des produits ? Le choix change tout, en droit comme pour la santé.',
    pedagogie: 'La « malbouffe » n\'a pas de définition légale : les pays qui la taxent visent des nutriments (sucre, sel, graisses saturées) ou des catégories de produits. La France taxe déjà les boissons sucrées selon leur teneur en sucre depuis 2018, barème durci en 2025 (environ 440 M€ en 2023, nettement plus attendu ensuite). Viser l\'« origine étrangère » pose trois problèmes. Juridique : le traité européen (article 110) interdit de taxer plus lourdement les produits des autres pays de l\'Union, et les règles de l\'OMC posent le même principe ; en 1980, la Cour de justice a condamné la France qui taxait davantage le whisky et le gin, importés, que le cognac et l\'armagnac (arrêt 168/78). Pratique : environ 95 % des boissons de Coca-Cola vendues en France sont fabriquées dans ses usines françaises ; une taxe sur l\'origine ne le toucherait presque pas. Viser les marques des groupes étrangers serait une discrimination selon la nationalité des actionnaires, encore plus fragile, et Washington a déjà riposté contre la taxe française sur les services numériques (25 % de droits annoncés en 2020 sur 1,3 Md$ de produits français, puis suspendus). Constitutionnel : une taxe de santé publique doit reposer sur un critère en rapport avec la santé ; en 2014, le Conseil constitutionnel a censuré la taxe réservée aux boissons « dites énergisantes », parce que d\'autres boissons aussi riches en caféine n\'étaient pas taxées. Pour la santé, c\'est la composition qui compte, pas l\'origine : l\'OMS recommande des taxes qui augmentent d\'au moins 20 % le prix des boissons sucrées ; au Mexique, une taxe d\'environ 10 % a réduit les achats de 6 % la première année.',
    pour: ['Obésité et diabète coûtent cher à l\'Assurance maladie', 'Une recette de 0,8 à 3,4 Md€ par an', 'Avec une taxe sur la composition, les industriels réduisent le sucre et le sel (Royaume-Uni)'],
    contre: ['Taxer selon l\'origine est contraire aux traités européens et à l\'égalité devant l\'impôt', 'Coca-Cola est fabriqué en France : une taxe sur l\'origine le manque', 'Taxe régressive : elle pèse davantage sur les ménages modestes'],
    exemples: ['Royaume-Uni (2018) : taxe sur les sodas selon leur teneur en sucre ; sucre des boissons taxées −47 % entre 2015 et 2024, recette de 336 M£ en 2019-2020 au lieu des 520 M£ prévus', 'Mexique (2014) : 1 peso par litre de boisson sucrée (environ 10 %), achats en baisse de 6 % en 2014, de 12 % en fin d\'année', 'Danemark (2011-2012) : taxe sur les graisses saturées abrogée après quinze mois (achats en Allemagne, coûts pour les entreprises)', 'Hongrie (2011) : taxe sur les produits trop salés ou sucrés, encore en vigueur'],
    sources: [
      { texte: 'Coca-Cola en France : 95 % des boissons vendues produites en France', url: 'https://www.coca-cola.com/fr/fr/social/produit-en-france' },
      { texte: 'EUR-Lex : traité sur le fonctionnement de l\'Union européenne, article 110', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:12016E110' },
      { texte: 'EUR-Lex : arrêt 168/78 Commission contre France (eaux-de-vie, 1980)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:61978CJ0168' },
      { texte: 'Conseil constitutionnel : décision n° 2014-417 QPC (boissons « dites énergisantes »)', url: 'https://www.conseil-constitutionnel.fr/decision/2014/2014417QPC.htm' },
      { texte: 'Public Sénat : la taxe soda multipliée par trois pour certaines boissons (budget de la Sécurité sociale 2025)', url: 'https://www.publicsenat.fr/actualites/sante/budget-de-la-secu-la-taxe-soda-multipliee-par-trois-pour-certaines-boissons' },
      { texte: 'BMJ : Colchero et al., les achats de boissons au Mexique après la taxe (2016)', url: 'https://www.bmj.com/content/352/bmj.h6704' },
      { texte: 'LSE : bilan de la taxe britannique sur les sodas (recette de 336 M£ en 2019-2020)', url: 'https://blogs.lse.ac.uk/politicsandpolicy/soft-drinks-levy' },
      { texte: 'PubMed : la naissance et la mort de la première taxe sur les graisses (Danemark)', url: 'https://pubmed.ncbi.nlm.nih.gov/25840733/' },
      { texte: 'BDO : les États-Unis annoncent 25 % de droits sur 1,3 Md$ de produits français (taxe numérique, 2020)', url: 'https://www.bdo.com/insights/tax/u-s-imposes-25-tariffs-on-1-3-billion-of-french-goods' },
      { texte: 'Insee Première n° 2110 : la consommation des ménages en 2025 (192,8 Md€ pour l\'alimentation et les boissons non alcoolisées)', url: 'https://www.insee.fr/fr/statistiques/9006503' },
    ],
    options: [
      { id: 'origine', nom: '15 % sur la malbouffe fabriquée à l\'étranger', description: 'Votre proposition au sens strict. Environ 0,8 Md€ par an une fois que les achats se reportent sur des produits fabriqués en France. Le Coca-Cola, produit en France, n\'est presque pas concerné. Procédure européenne et censure constitutionnelle très probables.' },
      { id: 'marques', nom: '15 % sur la malbouffe des marques de groupes étrangers, où qu\'elle soit fabriquée (Coca-Cola, PepsiCo, Mars, Ferrero…)', description: 'Touche bien le Coca-Cola, mais aussi des usines installées en France (Coca-Cola, Mars à Haguenau, Ferrero à Villers-Écalles). Environ 1,2 Md€ par an. Discrimination selon la nationalité des actionnaires : risque juridique maximal et représailles américaines probables.' },
      { id: 'nutriments', nom: '15 % sur les produits les plus sucrés, salés ou gras, quelle que soit leur origine', description: 'Ce que font le Royaume-Uni, la Hongrie ou le Mexique, compatible avec le droit européen. Environ 3,4 Md€ par an au départ, 2,5 Md€ ensuite quand les fabricants réduisent sucre et sel (c\'est le but). Touche aussi des produits français et pèse davantage sur les ménages modestes.' },
    ],
    delai: 2,
    annuler: (e) => annulerMalbouffe(e),
    piloter: (e, a, age) => piloterMalbouffe(e, a, age),
    effets: (e, o, age, a) => effetsMalbouffe(e, o, age, a),
    note(e, a) {
      const p = a.pilotage ?? {};
      const proc = { defendue: ' · procédure européenne en cours', astreinte: ' · condamnée, astreinte', close: '' }[p.procedure] ?? '';
      return `recette ${arrondi(rendementMalbouffe(a.option, ageDe(e, a), p) * prix(e), 1)} Md€ par an · prix +${arrondi(p.effetPrix ?? 0, 2)} %${p.choc && e.tour < p.choc.fin ? ' · représailles américaines' : ''}${proc}`;
    },
    reaction: (e, o) => ({
      origine: { chocs: { agriculteurs: 3, salaries: 1, entrepreneurs: -1 }, credibilite: -0.02 },
      marques: { chocs: { agriculteurs: 2, salaries: 1, entrepreneurs: -3 }, credibilite: -0.04 },
      nutriments: { chocs: { salaries: -2, jeunes: -1, retraites: -1, entrepreneurs: -3, agriculteurs: -1 }, credibilite: 0.02 },
    }[o] ?? {}),
    axes: { fiscal: 0.4, marche: -0.4, europe: -0.6 },
    axesParOption: { marques: { fiscal: 0.3, marche: -0.6, europe: -0.8 }, nutriments: { fiscal: 0.5, social: 0.1, marche: -0.3, rigueur: 0.3, europe: 0 } },
    positionsGroupesParOption: {
      origine: { RN: 0.5, UDR: 0.2, DR: 0, LIOT: 0, EPR: -0.6, DEM: -0.6, HOR: -0.6, SOC: -0.3, ECOS: -0.2, LFI: -0.1, GDR: 0 },
      marques: { RN: 0.3, UDR: -0.3, DR: -0.3, LIOT: -0.2, EPR: -0.8, DEM: -0.7, HOR: -0.8, SOC: -0.3, ECOS: 0, LFI: 0.3, GDR: 0.3 },
      nutriments: { RN: -0.5, UDR: -0.7, DR: -0.5, LIOT: -0.1, EPR: 0, DEM: 0.3, HOR: -0.2, SOC: 0.6, ECOS: 0.8, LFI: 0.4, GDR: 0.3 },
    },
    chiffrage: 'Hypothèses de jeu : achats visés de 25 Md€ TTC par an (environ 13 % de l\'alimentation, Insee 2025) ; part fabriquée à l\'étranger 35 %, part des groupes étrangers 45 % ; reports d\'achats de 40 %, 30 % et 10 % ; reformulation de 25 % en trois ans pour la taxe sur la composition ; économies de santé de 0,5 Md€ par an au bout d\'une dizaine d\'années. Recettes : environ 0,8, 1,2 et 3,4 Md€ par an (2,5 Md€ après reformulation).',
    fiche: [
      ['Coût initial', 'Définir l\'assiette (liste de produits, seuils de sucre, de sel et de graisses) et la contrôler : quelques dizaines de millions d\'euros.'],
      ['Coût annuel', 'C\'est une recette : environ 0,8 Md€ (origine étrangère), 1,2 Md€ (marques étrangères) ou 2,5 à 3,4 Md€ par an (selon la composition).'],
      ['Financement', 'Sans objet ; la recette peut réduire le déficit ou financer la prévention (choix proposé en cours de partie).'],
      ['Déficit et dette', 'Moins 0,03 à 0,11 point de PIB de déficit par an, si la taxe n\'est pas annulée par la justice.'],
      ['PIB et croissance', 'Effet faible ; hausse ponctuelle des prix de 0,05 à 0,2 point. Avec une taxe sur l\'origine, les achats se reportent vers des produits fabriqués en France, sans gain de santé.'],
      ['Emploi', 'Taxe sur l\'origine : un peu plus de production en France. Taxe sur les marques étrangères : menace sur leurs usines françaises. Taxe sur la composition : recettes reformulées, peu d\'effet sur l\'emploi.'],
      ['Court, moyen, long terme', 'Court terme : hausse des prix, recours. Moyen terme : procédure européenne et représailles pour les options fondées sur l\'origine ; reformulation pour l\'option fondée sur la composition. Long terme : moins d\'obésité et de diabète, seulement si la taxe vise la composition.'],
      ['Réactions', 'Médecins et associations de santé favorables à une taxe sur la composition ; industriels hostiles ; Commission européenne, Italie et États-Unis hostiles à une taxe sur l\'origine ; ménages modestes les plus touchés.'],
      ['Risques', 'Censure par le Conseil constitutionnel, condamnation par la Cour de justice de l\'Union, représailles commerciales, achats à l\'étranger (comme au Danemark), taxe régressive.'],
    ],
  },

  // ---------------------------------------------------------------------
  {
    id: 'retraite_mixte_68',
    nom: 'Nouveau système de retraite : 68 ans rapidement, 60 % répartition et 40 % capitalisation',
    categorie: 'retraites', pays: FR, vehicule: 'loi',
    resume: 'Relever l\'âge légal de 9 mois par an jusqu\'à 68 ans (en 2034) et verser 40 % des cotisations retraite (11,2 points sur environ 28) sur des comptes de capitalisation. Les économies dues à l\'âge doivent financer la bascule.',
    pedagogie: 'Les salariés du privé cotisent environ 28 % de leur salaire brut pour la retraite. En verser 40 % sur des comptes de capitalisation, c\'est retirer environ 85 Md€ par an aux pensions actuelles une fois la bascule achevée : c\'est la « double charge » des générations de la transition, qui paient les pensions d\'aujourd\'hui et épargnent pour les leurs. Le report à 68 ans rapporte beaucoup, mais moins : environ 8 à 10 Md€ par an et par année d\'âge, soit 40 à 50 Md€ par an vers 2034, une partie des seniors maintenus touchant chômage, invalidité ou RSA. Il manque donc de l\'ordre de 35 à 45 Md€ par an une fois la bascule achevée, jusqu\'à ce que les pensions par répartition des nouveaux retraités baissent, ce qui prend 30 à 60 ans. D\'où trois rythmes : rapide (l\'écart est emprunté), au rythme des économies, ou réservé d\'abord aux nouveaux entrants. Les expériences étrangères invitent à la prudence : la Pologne avait versé environ 37 % des cotisations à des fonds privés en 1999 ; la dette de transition l\'a conduite à réduire cette part en 2011, puis à transférer en 2014 la moitié des actifs des fonds vers la caisse publique. La Hongrie a de fait nationalisé ses fonds en 2010. À l\'inverse, la Suède verse depuis 1998 2,5 points sur 18,5 en capitalisation, avec un fonds public à très bas coût. Le Danemark relève l\'âge vers 70 ans en 2040, mais avec des fonds de pension professionnels construits sur des décennies.',
    pour: ['Moins de dépendance à la démographie : 2,5 personnes d\'âge actif pour une de 65 ans et plus aujourd\'hui, 1,6 en 2070 (COR)', 'Des droits individuels, propriété de chaque salarié, et une épargne longue pour les entreprises françaises', 'Le report de l\'âge finance une bonne partie de la transition'],
    contre: ['Double charge de l\'ordre de 85 Md€ par an une fois la bascule achevée', '68 ans dès 2034 : rejet massif, seniors sans emploi, inégalités d\'espérance de vie entre ouvriers et cadres', 'Pensions exposées aux krachs et aux frais de gestion ; réforme réversible par la majorité suivante'],
    exemples: ['Suède (1998) : 18,5 % du salaire, dont 2,5 points en capitalisation dans des comptes individuels', 'Pologne (1999) : 7,3 points sur 19,52 versés à des fonds privés ; part réduite à 2,3 points en 2011, moitié des actifs transférée à la caisse publique en 2014', 'Hongrie (2010) : fonds de pension obligatoires de fait nationalisés pour réduire le déficit', 'Danemark : 68 ans en 2030, 70 ans en 2040 (loi de mai 2025), fonds de pension professionnels très développés', 'Chili (1981) : capitalisation intégrale ; pensions jugées trop faibles, réforme de 2025 qui ajoute une cotisation patronale'],
    sources: [
      { texte: 'COR, rapport annuel 2026', url: 'https://www.cor-retraites.fr/sites/default/files/2026-06/RA_2026_def.pdf' },
      { texte: 'Georgetown Center for Retirement Initiatives : le système de retraite polonais', url: 'https://cri.georgetown.edu/countries/poland/' },
      { texte: 'bpb : correction, réforme ou suppression du deuxième pilier en Pologne (2014)', url: 'https://www.bpb.de/177436/analyse-korrektur-reform-oder-aufloesung-der-zweiten-saeule-des-rentensystems-in-polen' },
      { texte: 'Danemark : retraite à 70 ans en 2040 (The Local, mai 2025)', url: 'https://www.thelocal.dk/20250522/denmark-formally-raises-retirement-age-to-70-in-2040' },
      { texte: 'Conseil constitutionnel : décision n° 2023-849 DC (réforme des retraites de 2023)', url: 'https://www.conseil-constitutionnel.fr/decision/2023/2023849DC.htm' },
      { texte: 'AFG : livre blanc sur la capitalisation (juin 2026)', url: 'https://www.afg.asso.fr/app/uploads/2026/06/AFG_CP-Livre-blanc-Capitalisation_17062026.pdf' },
    ],
    options: [
      { id: 'rapide', nom: '68 ans en 2034 et 40 % de capitalisation en 15 ans (0,75 point par an), l\'écart financé par la dette', description: 'La bascule va presque aussi vite que l\'âge : économies et cotisations détournées s\'équilibrent jusque vers 2034, puis l\'écart (environ 35 Md€ par an, plus d\'un point de PIB) est emprunté.' },
      { id: 'autofinance', nom: '68 ans en 2034 et bascule au rythme des économies (0,5 point par an, 40 % en 22 ans)', description: 'Le déficit baisse pendant une quinzaine d\'années, la bascule s\'achève vers 2050 ; l\'écart n\'apparaît que dans les années 2040.' },
      { id: 'jeunes', nom: '68 ans en 2034 et 40 % de capitalisation pour les nouveaux entrants, les autres restent en répartition', description: 'Les jeunes cotisent tout de suite à 40 % en capitalisation ; la part totale monte lentement (environ 0,3 point par an, 37 ans). Le déficit baisse pendant plus de vingt ans ; deux systèmes coexistent pendant une génération.' },
    ],
    delai: 3,
    appliquer(e, o) {
      const s = SCENARIOS_68[o] ?? SCENARIOS_68.autofinance;
      const r = e.retraites;
      r.calendrier = 'libre';
      r.ageCible = 68;
      r.rythme = 0.75;
      capi(e).transition = { points: 0, cible: CIBLE_40, rythme: s.rythme, financement: 'age', entrants: s.entrants };
    },
    annuler(e) {
      const c = capi(e);
      if (c.transition?.financement === 'age') c.transition = null;
      // Retour au calendrier légal (64 ans, 3 mois de plus par an à partir de 2028)
      const r = e.retraites;
      const p = e.statique.retraites;
      r.calendrier = p.calendrierLegal;
      r.ageCible = p.ageLegal;
      r.rythme = 0;
    },
    effets: (e, o, age) => effetsMixte68(e, o, age),
    note(e) {
      const t = e.capitalisation?.transition;
      const montant = t?.financement === 'age' ? t.points / 100 * masseSalarialePrivee(e) : 0;
      return `âge légal ${arrondi(e.retraites.ageLegal, 2)} ans, vers 68 · capitalisation ${arrondi(t?.points ?? 0, 1)} ${mot(t?.points ?? 0, 'point')} sur ${arrondi(CIBLE_40, 1)} · cotisations versées aux comptes ${arrondi(montant, 1)} Md€ par an · économies dues à l'âge ≈ ${arrondi(economiesAge(e), 1)} Md€ par an`;
    },
    reaction(e, o) {
      return {
        rapide: { chocs: { salaries: -23, fonctionnaires: -24, jeunes: -10, retraites: -1, entrepreneurs: 6 }, grief: { salaries: 36, fonctionnaires: 36, jeunes: 14, retraites: 2 }, credibilite: 0.1, instabilite: 0.18 },
        autofinance: { chocs: { salaries: -22, fonctionnaires: -23, jeunes: -10, entrepreneurs: 6 }, grief: { salaries: 35, fonctionnaires: 35, jeunes: 13, retraites: 1 }, credibilite: 0.28, instabilite: 0.16 },
        jeunes: { chocs: { salaries: -21, fonctionnaires: -21, jeunes: -9, retraites: 1, entrepreneurs: 5 }, grief: { salaries: 33, fonctionnaires: 33, jeunes: 13 }, credibilite: 0.35, instabilite: 0.14 },
      }[o] ?? {};
    },
    axes: { retraites: 1.8, marche: 1, social: -0.8 },
    axesParOption: {
      rapide: { retraites: 1.8, marche: 1, social: -0.7, rigueur: -0.3 },
      autofinance: { retraites: 1.8, marche: 0.9, social: -0.7, rigueur: 0.3 },
      jeunes: { retraites: 1.6, marche: 0.7, social: -0.6, rigueur: 0.5 },
    },
    positionsGroupes: { LFI: -1, GDR: -1, ECOS: -1, SOC: -1, RN: -1, LIOT: -0.7, DEM: -0.5, EPR: -0.4, HOR: 0, DR: 0, UDR: 0.2 },
    chiffrage: '40 % d\'environ 28 points de cotisation : 11,2 points, soit environ 85 Md€ par an une fois la bascule achevée (masse salariale privée estimée à 25 % du PIB). Âge : 9 mois de plus par an, 68 ans en 2034 ; environ 10 Md€ bruts d\'économie par année d\'âge dans le modèle, 8 Md€ nets des prestations versées aux seniors sans emploi. Rythmes de bascule, économies lentes sur la répartition (plein effet en 40 à 60 ans) et effet sur l\'épargne : hypothèses de jeu.',
    fiche: [
      ['Coût initial', 'Créer les comptes individuels et leur gestionnaire : quelques centaines de millions d\'euros. Aucune économie la première année.'],
      ['Coût annuel', 'Les cotisations versées aux comptes augmentent chaque année de 2,3 à 5,7 Md€ selon l\'option, jusqu\'à environ 85 Md€ par an. Le report à 68 ans économise 40 à 50 Md€ par an vers 2034.'],
      ['Financement', 'Les économies dues à l\'âge financent la bascule au début ; ensuite l\'écart est emprunté, jusqu\'à ce que les pensions par répartition des nouveaux retraités baissent (dans 30 à 60 ans).'],
      ['Déficit et dette', 'Rapide : déficit plus bas jusque vers 2034, puis plus élevé d\'environ un point de PIB dans les années 2040. Au rythme des économies : déficit plus bas pendant une quinzaine d\'années. Nouveaux entrants : plus bas pendant plus de vingt ans.'],
      ['PIB et croissance', 'Plus d\'actifs (seniors maintenus en emploi) et une épargne longue pour les entreprises ; une partie des seniors reste sans emploi et touche d\'autres prestations.'],
      ['Emploi', 'Environ 400 000 actifs de plus par année d\'âge à terme, mais un taux d\'emploi des 60-64 ans encore faible : chômage, invalidité et RSA augmentent aussi.'],
      ['Court, moyen, long terme', 'Court terme : rejet massif, grèves, risque de censure ou de 49.3. Moyen terme : économies sur les pensions, comptes qui grossissent. Long terme : une pension faite de 60 % de répartition et de 40 % de rente, moins sensible à la démographie mais exposée aux marchés.'],
      ['Réactions', 'Syndicats unanimes contre ; gauche et Rassemblement national opposés ; une partie de la droite, du centre et du patronat favorables ; marchés attentifs à la dette de transition.'],
      ['Risques', 'Krach à la veille de la retraite, frais de gestion, inégalités entre carrières, seniors sans emploi, retour en arrière par la majorité suivante (Pologne, Hongrie). Si vous remplacez ensuite l\'âge légal ou le système mixte par une autre réforme, celle-ci annule ce système.'],
    ],
    remplace: ['retraites_age', 'capi_mixte', 'capi_transition'],
  },

  // ---------------------------------------------------------------------
  {
    id: 'heures_sup_100',
    nom: 'Défiscaliser à 100 % toutes les heures supplémentaires',
    categorie: 'travail', pays: FR, vehicule: 'PLF',
    resume: 'Les heures supplémentaires sont déjà en partie exonérées. Aller jusqu\'au bout : plus de plafond d\'impôt, plus de CSG, voire plus de cotisations patronales.',
    pedagogie: 'Depuis 2019, les heures supplémentaires ne supportent plus de cotisations salariales d\'assurance vieillesse (réduction jusqu\'à 11,31 %) ni d\'impôt sur le revenu jusqu\'à 7 500 € nets par an (plafond relevé de 5 000 € en 2022) ; les employeurs déduisent en plus 1,50 € de cotisations par heure dans les entreprises de moins de 20 salariés et 0,50 € au-delà, y compris, depuis la loi de financement de la Sécurité sociale pour 2026, dans celles de 250 salariés et plus. Restent dus : la CSG et la CRDS (9,7 %), l\'impôt au-delà du plafond et l\'essentiel des cotisations patronales. Les heures supplémentaires représentaient 14,9 Md€ de salaires en 2022 ; l\'exonération actuelle coûte environ 4,5 Md€ par an (un peu plus de 2 Md€ d\'impôt, 2,2 Md€ de cotisations). En moyenne, un salarié en touche environ 1 900 € par an. Le sujet revient à chaque budget : en octobre 2025, l\'Assemblée a voté la suppression du plafond (coût estimé à 1 Md€ par le gouvernement), mesure non retenue dans la loi de finances 2026 ; en octobre 2026, elle a voté son doublement à 15 000 €, et le Sénat a rejeté de justesse le relèvement à 10 000 € proposé par le gouvernement. Effet sur le travail : l\'évaluation de la loi TEPA (2007-2012), qui exonérait déjà les heures supplémentaires, n\'a pas trouvé de hausse mesurable des heures travaillées, mais une hausse des heures déclarées, surtout chez les cadres, par optimisation (Cahuc et Carcillo, 2014). Ce que vous voyez dans le jeu suit cette prudence. À comparer avec l\'option « exonérer totalement les heures supplémentaires » de la réforme du temps de travail, plus optimiste (elle suppose 0,3 h de plus par semaine pour les non-cadres) : cette réforme-ci la remplace si vous l\'adoptez. Même mesure, hypothèses différentes, résultats différents.',
    pour: ['Pouvoir d\'achat immédiat pour ceux qui font des heures sup : environ 60 € par mois pour un couple qui en fait 3,8 h par semaine (sans CSG)', '« Travailler plus pour gagner plus » : un signal pour les métiers en tension (transport, BTP, hôpital)', 'Simple et lisible sur la fiche de paie'],
    contre: ['1 à 5 Md€ par an en plus des 4,5 Md€ actuels', 'Effet sur les heures travaillées non démontré ; optimisation (primes déguisées en heures sup)', 'Inégalité entre salariés : temps partiels, cadres au forfait et chômeurs n\'en profitent pas ; une heure sup exonérée côté employeur peut remplacer une embauche'],
    exemples: ['France (2007-2012) : loi TEPA, heures sup exonérées d\'impôt et de cotisations, environ 4,5 Md€ par an, supprimée en 2012', 'France (2019) : exonération de cotisations salariales et d\'impôt (jusqu\'à 5 000 €, puis 7 500 € en 2022)', 'Allemagne (2025) : l\'accord de coalition prévoit d\'exonérer d\'impôt les majorations pour heures supplémentaires'],
    sources: [
      { texte: 'LCP : les députés votent la défiscalisation totale des heures supplémentaires (octobre 2025)', url: 'https://lcp.fr/actualites/un-signal-pour-la-france-qui-travaille-les-deputes-votent-pour-une-defiscalisation' },
      { texte: 'MoneyVox : suppression du plafond, coût estimé à 1 Md€ par le gouvernement, 1 900 € par salarié en moyenne', url: 'https://www.moneyvox.fr/impot/actualites/105808/impot-sur-le-revenu-suppression-du-plafond-de-defiscalisation-des-heures-sup' },
      { texte: 'Public Sénat : heures supplémentaires, le gouvernement mis en minorité au Sénat (budget 2027)', url: 'https://www.publicsenat.fr/actualites/politique/heures-supplementaires-defiscalisees-mis-en-minorite-au-senat-le-gouvernement-veut-un-nouveau-vote' },
      { texte: 'Éditions Tissot : la déduction forfaitaire de cotisations patronales étendue à toutes les entreprises (LFSS 2026)', url: 'https://www.editions-tissot.fr/actualite/droit-du-travail/heures-supplementaires-la-deduction-forfaitaire-de-cotisations-patronales-etendue-a-toutes-les-entreprises' },
      { texte: 'Force ouvrière, citant la Cour des comptes : 14,9 Md€ d\'heures supplémentaires en 2022, 2,2 Md€ de cotisations exonérées', url: 'https://www.force-ouvriere.fr/pouvoir-d-achat-la-secu-et-les-salaries-sont-les-premiers-a-19012' },
      { texte: 'VoxEU (CEPR) : Cahuc et Carcillo, les leçons de la défiscalisation des heures supplémentaires en France', url: 'https://cepr.org/voxeu/columns/de-taxation-overtime-hours-lessons-french-experiment' },
      { texte: 'Conseil constitutionnel : décision n° 2007-555 DC (loi TEPA)', url: 'https://www.conseil-constitutionnel.fr/decision/2007/2007555DC.htm' },
    ],
    options: [
      { id: 'plafond', nom: 'Supprimer le plafond de 7 500 € : toutes les heures sup sans impôt sur le revenu', description: 'La mesure votée par l\'Assemblée en octobre 2025, non retenue ensuite. Environ 1 Md€ par an selon le gouvernement ; concerne surtout les salariés qui font beaucoup d\'heures.' },
      { id: 'net_total', nom: 'Zéro prélèvement pour le salarié : ni impôt, ni CSG-CRDS, ni cotisation', description: 'L\'heure supplémentaire est payée « brut = net ». Environ 2,6 Md€ par an de plus ; la CSG finance la Sécurité sociale.' },
      { id: 'zero_charges', nom: 'Exonération totale, salarié et employeur : ni impôt, ni CSG, ni cotisations patronales', description: 'Une loi TEPA en plus large : environ 5 Md€ par an de plus, davantage si des primes deviennent des heures sup. Une heure sup coûte moins cher qu\'une embauche.' },
    ],
    delai: 1,
    appliquer(e, o) { if (e.travail) e.travail.heuresSupReforme = o; },
    annuler(e) { if (e.travail) e.travail.heuresSupReforme = null; },
    effets: (e, o, age, a) => effetsHeuresSup(e, o, age, a),
    note(e, a) {
      const eff = effetsHeuresSup(e, a.option, ageDe(e, a), a);
      const base = partHeuresSupRestantes(e);
      return `coût ${arrondi(coutHeuresSup(eff), 1)} Md€ par an en plus de l'exonération actuelle${base < 0.99 ? ` · ${arrondi(base * 100)} % des heures sup actuelles restent des heures sup (durée légale relevée)` : ''}${enVigueur(e, 'annualisation', ['1623h_defisc']) ? ' · heures déjà exonérées par l\'annualisation non comptées deux fois' : ''}`;
    },
    reaction: (e, o) => ({
      plafond: { chocs: { salaries: 2, entrepreneurs: 1 }, credibilite: -0.02 },
      net_total: { chocs: { salaries: 3, fonctionnaires: 1, entrepreneurs: 1 }, credibilite: -0.05 },
      zero_charges: { chocs: { salaries: 3, fonctionnaires: 1, entrepreneurs: 4 }, credibilite: -0.08 },
    }[o] ?? {}),
    axes: { travail: 0.8, fiscal: -0.5, marche: 0.3, rigueur: -0.3 },
    axesParOption: { plafond: { travail: 0.4, fiscal: -0.3, marche: 0.1, rigueur: -0.1 }, zero_charges: { travail: 0.9, fiscal: -0.7, marche: 0.5, rigueur: -0.5 } },
    positionsGroupesParOption: {
      plafond: { DR: 1, UDR: 1, RN: 0.6, EPR: 0.2, HOR: 0.3, DEM: 0, LIOT: 0.2, SOC: -0.6, ECOS: -0.7, LFI: -1, GDR: -0.9 },
      net_total: { DR: 0.8, UDR: 0.9, RN: 0.5, EPR: -0.1, HOR: 0, DEM: -0.2, LIOT: 0, SOC: -0.8, ECOS: -0.8, LFI: -1, GDR: -1 },
      zero_charges: { DR: 0.7, UDR: 1, RN: 0.3, EPR: 0, HOR: 0.2, DEM: -0.2, LIOT: -0.1, SOC: -0.9, ECOS: -0.9, LFI: -1, GDR: -1 },
    },
    chiffrage: 'Heures supplémentaires : 14,9 Md€ de salaires en 2022 (Cour des comptes), environ 16,5 Md€ en 2026 (hypothèse). Coûts en plus de l\'exonération actuelle : plafond 1 Md€ (gouvernement, octobre 2025) ; CSG-CRDS 1,6 Md€ (9,7 % sur 98,25 % de la masse) ; cotisations patronales 2,4 Md€ (hypothèse de jeu : taux effectif de 18 % après allègements, moins les déductions actuelles) ; optimisation de 5 à 25 % en deux ans (hypothèse de jeu). Heures travaillées : +0,01 à +0,1 % (hypothèse prudente, l\'évaluation de la loi TEPA n\'ayant pas trouvé d\'effet mesurable).',
    fiche: [
      ['Coût initial', 'Aucun investissement : la mesure s\'applique à la paie suivante.'],
      ['Coût annuel', 'Environ 1 Md€ (plafond supprimé), 2,6 Md€ (zéro prélèvement pour le salarié) ou 5 Md€ par an (exonération totale), en plus des 4,5 Md€ que coûte déjà l\'exonération actuelle ; davantage si les entreprises transforment des primes en heures supplémentaires.'],
      ['Financement', 'Aucun prévu : la CSG et les cotisations non perçues manquent à la Sécurité sociale, que l\'État doit compenser.'],
      ['Déficit et dette', 'De 0,03 à 0,17 point de PIB de déficit en plus par an.'],
      ['PIB et croissance', 'Effet faible : l\'évaluation de la loi TEPA n\'a pas trouvé de hausse mesurable des heures travaillées. Gain de pouvoir d\'achat pour ceux qui font des heures sup.'],
      ['Emploi', 'Un peu plus d\'heures pour ceux qui en font déjà ; avec l\'exonération patronale, une heure sup devient moins chère qu\'une embauche : risque de moins embaucher quand l\'activité ralentit.'],
      ['Court, moyen, long terme', 'Court terme : salaire net des heures sup en hausse (environ 60 € par mois pour un couple qui en fait 3,8 h par semaine, sans changement pour un salarié à 35 h). Moyen terme : optimisation, coût qui grimpe. Long terme : un dispositif difficile à supprimer (supprimé en 2012, rétabli en 2019).'],
      ['Réactions', 'Salariés qui font des heures sup, droite et patronat favorables ; syndicats partagés (pouvoir d\'achat contre financement de la Sécurité sociale) ; gauche opposée.'],
      ['Risques', 'Effet d\'aubaine, heures fictives, inégalité entre salariés selon qu\'ils peuvent ou non faire des heures sup, recettes en moins pour la Sécurité sociale.'],
    ],
    remplace: [{ id: 'temps_travail', options: ['heures_sup_libres'] }],
  },
];

// ======================================================================
// ÉVÉNEMENTS
// ======================================================================
const enCours = (e, id, options, ageMin = 0) => { const a = enVigueur(e, id, options); return !!a && ageDe(e, a) >= ageMin; };
const pilotage = (e, id) => entree(e, id)?.pilotage ?? {};
const ageUE = (e) => { const a = ue(e); return a?.appliquee ? ageDe(e, a) : -1; };

export const EVENEMENTS_TRAVAIL_SANTE_EUROPE = [
  // --- Contribution au budget européen ------------------------------------
  {
    id: 'ue_rabais_conseil', titre: 'Conseil européen : la France réclame un rabais', pays: FR, unique: true,
    condition: (e) => statutUE(e, ['rabais']) === 'negociation' && ageUE(e) >= 1,
    probabilite: () => 1,
    description: (e) => `Le budget européen 2028-2034 doit être adopté à l'unanimité des Vingt-Sept${e.trimestre.annee >= 2028 ? ' ; il est déjà en vigueur, seule une révision à mi-parcours reste possible' : ''}. Un rabais pour la France serait payé par les autres : les pays d'Europe centrale, l'Espagne et l'Italie refusent ; l'Allemagne, les Pays-Bas, l'Autriche, la Suède et le Danemark veulent d'abord garder les leurs. Chances estimées d'obtenir le rabais entier en menaçant d'un veto : environ ${Math.round(100 * chanceRabais(e))} %.`,
    choix: [
      { id: 'compromis', texte: 'Accepter un compromis : un rabais réduit (environ 0,8 Md€ net par an)', effets: (e, alea) => {
        if (tirer(alea, 0.7)) { majUE(e, { statut: 'compromis', gain: GAINS_UE.rabais.compromis }); return { relations: { ue: -2, pologne: -1 }, texte: 'Un petit rabais est accordé à partir de 2028, financé par tous les États.' }; }
        majUE(e, { statut: 'echec', gain: 0 });
        return { relations: { ue: -2 }, influence: -1, texte: 'Même le compromis est refusé : la France n\'obtient rien.' };
      } },
      { id: 'veto', texte: 'Menacer de bloquer tout le budget tant que la France n\'a pas son rabais', effets: (e, alea) => {
        if (tirer(alea, chanceRabais(e))) {
          majUE(e, { statut: 'obtenu', gain: GAINS_UE.rabais.plein });
          return { relations: { ue: -6, pologne: -4, espagne: -3, italie: -3, allemagne: -2 }, influence: -1, chocs: { retraites: 1, salaries: 1 }, texte: `Le rabais est accordé : environ ${arrondi(GAINS_UE.rabais.plein, 1)} Md€ net par an à partir de 2028. Les partenaires s'en souviendront.` };
        }
        majUE(e, { statut: 'echec', gain: 0 });
        return { relations: { ue: -8, pologne: -4, espagne: -3, italie: -3, allemagne: -3 }, influence: -3, chocs: { agriculteurs: -2 }, texte: 'Isolée, la France lève son veto sans rien obtenir. Le budget est adopté avec retard et les premiers versements européens tardent.' };
      } },
      { id: 'renoncer', texte: 'Renoncer au rabais en échange de garanties sur la politique agricole', effets: (e) => { majUE(e, { statut: 'abandon', gain: 0 }); return { relations: { ue: 2 }, chocs: { agriculteurs: 1 }, texte: 'La France garde ses alliés et une PAC préservée, mais paie autant.' }; } },
    ],
  },
  {
    id: 'ue_frugaux_conseil', titre: 'Budget européen : la France rejoint le camp des frugaux', pays: FR, unique: true,
    condition: (e) => statutUE(e, ['budget_reduit']) === 'negociation' && ageUE(e) >= 1,
    probabilite: () => 1,
    description: (e) => `Avec l'Allemagne, les Pays-Bas, l'Autriche, la Suède, le Danemark et la Finlande, la France défend un budget plafonné à 1 % du revenu national. La Commission, le Parlement européen et les pays du Sud et de l'Est s'y opposent ; les agriculteurs français craignent pour la PAC. Chances estimées : environ ${Math.round(100 * chanceFrugaux(e))} %.${coupesDejaNegociees(e) ? ' Des coupes ont déjà été acceptées lors de la négociation du budget : elles ne seront pas comptées deux fois.' : ''}`,
    choix: [
      { id: 'compromis', texte: 'Accepter un budget un peu plus serré qui préserve la PAC', effets: (e, alea) => {
        if (tirer(alea, 0.8)) {
          const gain = Math.max(0, GAINS_UE.budget_reduit.compromis - coupesDejaNegociees(e));
          majUE(e, { statut: 'compromis', gain, fondsPerdus: GAINS_UE.budget_reduit.fondsPerdus, pac: GAINS_UE.budget_reduit.pac.compromis * (gain > 0 ? 1 : 0) });
          return { relations: { frugaux: 3, ue: -1 }, chocs: { agriculteurs: -2 }, texte: `Compromis : environ ${arrondi(gain, 1)} Md€ de contribution en moins par an à partir de 2028, dont la moitié perdue par les bénéficiaires français des fonds européens.` };
        }
        majUE(e, { statut: 'echec', gain: 0 });
        return { relations: { ue: -1 }, texte: 'Le compromis échoue : rien ne change.' };
      } },
      { id: 'plafond', texte: 'Tenir la ligne du 1 % du revenu national', effets: (e, alea) => {
        if (tirer(alea, chanceFrugaux(e))) {
          const gain = Math.max(0, GAINS_UE.budget_reduit.plein - coupesDejaNegociees(e));
          majUE(e, { statut: 'obtenu', gain, fondsPerdus: GAINS_UE.budget_reduit.fondsPerdus, pac: GAINS_UE.budget_reduit.pac.plein * gain / GAINS_UE.budget_reduit.plein });
          return { relations: { frugaux: 6, allemagne: 2, ue: -5, pologne: -5, espagne: -3, italie: -3 }, chocs: { agriculteurs: -5 }, texte: `Le budget est resserré : environ ${arrondi(gain, 1)} Md€ de contribution en moins par an pour l'État à partir de 2028, mais environ ${arrondi(gain * GAINS_UE.budget_reduit.fondsPerdus, 1)} Md€ de fonds européens en moins pour les agriculteurs, les régions et les laboratoires français.` };
        }
        majUE(e, { statut: 'echec', gain: 0 });
        return { relations: { ue: -3, frugaux: 2 }, influence: -1, texte: 'La coalition échoue : le budget proposé par la Commission est adopté, à peine retouché.' };
      } },
      { id: 'renoncer', texte: 'Revenir à la défense de la PAC et des fonds régionaux', effets: (e) => { majUE(e, { statut: 'abandon', gain: 0 }); return { relations: { ue: 2, frugaux: -2 }, chocs: { agriculteurs: 2 }, texte: 'La France reprend sa position traditionnelle.' }; } },
    ],
  },
  {
    id: 'ue_retenue_commission', titre: 'Contribution non versée : Bruxelles réclame son dû', pays: FR, unique: true,
    condition: (e) => statutUE(e, ['retenue']) === 'retenue' && ageUE(e) >= 2,
    probabilite: () => 1,
    description: (e) => `La France doit déjà environ ${arrondi(cumulUE(e), 1)} Md€ au budget européen, plus des intérêts de retard (${arrondi(tauxRetard(e, pilotage(e, 'contribution_ue')) * 100, 1)} % par an, et 0,25 point de plus chaque mois). La Commission ouvre une procédure d'infraction et prévient qu'elle se remboursera sur les fonds destinés à la France, à commencer par les aides agricoles. Les agences de notation s'interrogent sur un État qui ne paie pas ce qu'il doit.`,
    choix: [
      { id: 'payer', texte: 'Payer l\'arriéré et les intérêts, et revenir à la contribution normale', effets: (e) => {
        const du = arriere(e);
        majUE(e, { statut: 'payee', gain: 0, cumul: 0 });
        return { depensesExceptionnelles: du, relations: { ue: 3 }, credibilite: 0.05, texte: `La France verse ${arrondi(du, 1)} Md€ : la mesure n'aura rien rapporté, intérêts en plus.` };
      } },
      { id: 'etaler', texte: 'Négocier un remboursement en trois ans', effets: (e) => {
        const du = arriere(e);
        majUE(e, { statut: 'payee', gain: 0, cumul: 0 });
        return { depensesTemporaires: [{ poste: 'economieFinances', valeur: du / 3, duree: 12 }], relations: { ue: 1 }, texte: `${arrondi(du / 3, 1)} Md€ par an pendant trois ans.` };
      } },
      { id: 'tenir', texte: 'Tenir bon : la France ne paiera pas', effets: (e) => {
        majUE(e, { statut: 'conflit' });
        return { relations: { ue: -10, allemagne: -4, frugaux: -5, pologne: -3 }, influence: -3, credibilite: -0.1, chocTaux: 0.15, chocs: { agriculteurs: -5, entrepreneurs: -2 }, texte: 'Bruxelles se rembourse en retenant les fonds destinés à la France : l\'État doit avancer lui-même les aides agricoles. Le gain disparaît, et les intérêts de retard courent toujours sur l\'arriéré.' };
      } },
    ],
  },
  {
    id: 'ue_retenue_cour', titre: 'La Cour de justice condamne la France pour sa contribution impayée', pays: FR, unique: true,
    condition: (e) => statutUE(e, ['retenue']) === 'conflit' && e.tour - (pilotage(e, 'contribution_ue').tourDecision ?? e.tour) >= 8,
    probabilite: () => 0.4,
    description: (e) => `Saisie par la Commission, la Cour de justice constate le manquement : la France doit verser l'arriéré (environ ${arrondi(cumulUE(e), 1)} Md€), les intérêts et une somme forfaitaire. Si elle n'exécute pas l'arrêt, une astreinte s'y ajoutera.`,
    choix: [
      { id: 'payer', texte: 'Exécuter l\'arrêt : payer et revenir à la contribution normale', effets: (e) => {
        const du = arriere(e) + 0.5;
        majUE(e, { statut: 'payee', gain: 0, cumul: 0 });
        return { depensesExceptionnelles: du, relations: { ue: 4, allemagne: 1 }, credibilite: 0.05, texte: `La France verse ${arrondi(du, 1)} Md€, somme forfaitaire comprise.` };
      } },
      { id: 'resister', texte: 'Ne pas exécuter l\'arrêt et payer l\'astreinte', effets: () => ({ depensesTemporaires: [{ poste: 'economieFinances', valeur: 1, duree: 8 }], relations: { ue: -6, allemagne: -2 }, influence: -2, credibilite: -0.05, texte: 'Astreinte d\'environ 1 Md€ par an : la France s\'isole durablement.' }) },
    ],
  },

  // --- Taxe sur la malbouffe -----------------------------------------------
  {
    id: 'malbouffe_infraction', titre: 'Taxe sur la malbouffe étrangère : la Commission ouvre une procédure', pays: FR, unique: true,
    condition: (e) => enCours(e, 'taxe_malbouffe', ['origine', 'marques'], 2) && !pilotage(e, 'taxe_malbouffe').procedure,
    probabilite: () => 1,
    description: (e) => (entree(e, 'taxe_malbouffe')?.option === 'origine'
      ? 'La Commission européenne ouvre une procédure d\'infraction : taxer davantage les produits fabriqués dans les autres pays de l\'Union est interdit par l\'article 110 du traité, comme la Cour l\'a jugé contre la France pour le whisky et le gin en 1980. L\'Italie, la Belgique et l\'Allemagne, grands exportateurs de biscuits, de chocolat et de confiseries, protestent.'
      : 'La Commission européenne ouvre une procédure d\'infraction : une taxe qui dépend de la nationalité des actionnaires du fabricant est une discrimination contraire aux traités. Ferrero, Nestlé et les groupes américains saisissent aussi la justice française.'),
    choix: [
      { id: 'defendre', texte: 'Défendre la taxe : la santé publique d\'abord', effets: (e) => { drapeau(e, 'taxe_malbouffe', 'procedure', 'defendue'); drapeau(e, 'taxe_malbouffe', 'tourProcedure', e.tour); return { relations: { ue: -3, italie: -3, allemagne: -1 }, texte: 'La procédure suit son cours vers la Cour de justice de l\'Union.' }; } },
      { id: 'etendre', texte: 'Taxer selon la composition, quelle que soit l\'origine', effets: (e) => { basculer(e, 'taxe_malbouffe', 'nutriments'); drapeau(e, 'taxe_malbouffe', 'procedure', 'close'); return { relations: { ue: 1, italie: 1 }, chocs: { entrepreneurs: -2, agriculteurs: -1, salaries: -1 }, texte: 'La procédure est close. La taxe touche désormais aussi les produits français : elle rapporte environ trois fois plus et vise enfin la santé.' }; } },
      { id: 'abroger', texte: 'Renoncer à la taxe', effets: (e) => { abroger(e, 'taxe_malbouffe'); return { chocs: { agriculteurs: -1 }, credibilite: -0.01, texte: 'Les prix redescendent ; le gouvernement recule.' }; } },
    ],
  },
  {
    id: 'malbouffe_cour', titre: 'La Cour de justice condamne la taxe sur la malbouffe étrangère', pays: FR, unique: true,
    condition: (e) => { const p = pilotage(e, 'taxe_malbouffe'); return enCours(e, 'taxe_malbouffe', ['origine', 'marques']) && p.procedure === 'defendue' && e.tour - (p.tourProcedure ?? e.tour) >= 8; },
    probabilite: () => 0.35,
    description: () => 'La Cour de justice constate le manquement : la taxe discrimine les produits des autres pays de l\'Union. La France doit la modifier ; sinon, somme forfaitaire et astreinte.',
    choix: [
      { id: 'conformer', texte: 'Se conformer : taxer selon la composition, quelle que soit l\'origine', effets: (e) => { basculer(e, 'taxe_malbouffe', 'nutriments'); drapeau(e, 'taxe_malbouffe', 'procedure', 'close'); return { relations: { ue: 2 }, chocs: { entrepreneurs: -2, agriculteurs: -1 }, texte: 'La taxe vise désormais le sucre, le sel et les graisses, d\'où que viennent les produits.' }; } },
      { id: 'abroger', texte: 'Supprimer la taxe', effets: (e) => { abroger(e, 'taxe_malbouffe'); return { relations: { ue: 1 }, texte: 'La taxe disparaît.' }; } },
      { id: 'resister', texte: 'Ne pas exécuter l\'arrêt et payer les sanctions', effets: (e) => { drapeau(e, 'taxe_malbouffe', 'procedure', 'astreinte'); return { depensesExceptionnelles: 0.3, depensesTemporaires: [{ poste: 'economieFinances', valeur: 0.4, duree: 12 }], relations: { ue: -6, italie: -3 }, influence: -1, texte: 'Somme forfaitaire et astreinte : la France paie pour garder sa taxe.' }; } },
    ],
  },
  {
    id: 'malbouffe_represailles', titre: 'Taxe sur la malbouffe : Washington menace de représailles', pays: FR, unique: true,
    condition: (e) => enCours(e, 'taxe_malbouffe', ['origine', 'marques'], 1),
    probabilite: (e) => (entree(e, 'taxe_malbouffe')?.option === 'marques' ? 0.5 : 0.2),
    description: () => 'Le représentant américain au commerce ouvre une enquête « section 301 » contre une taxe jugée discriminatoire envers Coca-Cola, PepsiCo, Mars ou Mondelez. En 2020, la même procédure contre la taxe française sur les services numériques avait abouti à 25 % de droits de douane annoncés sur 1,3 Md$ de produits français (cosmétiques, sacs à main), puis suspendus.',
    choix: [
      { id: 'tenir', texte: 'Maintenir la taxe et accepter les droits de douane', effets: (e) => { drapeau(e, 'taxe_malbouffe', 'choc', { fin: e.tour + 8, exportations: -0.15 }); return { relations: { etatsUnis: -8 }, chocs: { entrepreneurs: -2, agriculteurs: -1 }, texte: 'Droits de douane américains sur des cosmétiques, des vins et des fromages français pendant deux ans (environ 1 Md€ d\'exportations en moins par an).' }; } },
      { id: 'exempter', texte: 'Exempter les produits et les marques américains', effets: (e) => { drapeau(e, 'taxe_malbouffe', 'exemptionUSA'); return { relations: { etatsUnis: 2, ue: -3, italie: -2 }, chocs: { agriculteurs: -1 }, texte: 'Washington est apaisé ; la taxe vise désormais surtout les produits européens, ce qui aggrave le litige avec Bruxelles.' }; } },
      { id: 'abroger', texte: 'Renoncer à la taxe', effets: (e) => { abroger(e, 'taxe_malbouffe'); return { relations: { etatsUnis: 2 }, credibilite: -0.01, texte: 'La taxe disparaît ; l\'opinion retient un recul sous la pression américaine.' }; } },
    ],
  },
  {
    id: 'malbouffe_reformulation', titre: 'Moins de sucre et de sel : les industriels reformulent', pays: FR, unique: true,
    condition: (e) => enCours(e, 'taxe_malbouffe', ['nutriments'], 6),
    probabilite: () => 0.3,
    description: (e) => { const a = entree(e, 'taxe_malbouffe'); return `Comme au Royaume-Uni, où le sucre des boissons taxées a baissé de près de moitié, les fabricants réduisent sucre et sel pour passer sous les seuils. Bonne nouvelle pour la santé, moins pour le budget : la taxe rapporte environ ${arrondi(rendementMalbouffe('nutriments', ageDe(e, a), a?.pilotage ?? {}) * prix(e), 1)} Md€ par an au lieu de 3,4 au départ.`; },
    choix: [
      { id: 'accepter', texte: 'C\'est le but : garder les seuils', effets: () => ({ chocs: { salaries: 1 }, texte: 'Le rendement baisse, la qualité des produits s\'améliore.' }) },
      { id: 'seuils', texte: 'Abaisser les seuils pour garder le rendement', effets: (e) => { drapeau(e, 'taxe_malbouffe', 'seuilsAbaisses'); return { chocs: { entrepreneurs: -2, agriculteurs: -1, salaries: -1 }, texte: 'Plus de produits taxés : le rendement remonte, les industriels dénoncent l\'instabilité fiscale.' }; } },
      { id: 'affecter', texte: 'Affecter 1 Md€ par an à la prévention et aux fruits et légumes dans les cantines', effets: (e) => { drapeau(e, 'taxe_malbouffe', 'affectation'); return { chocs: { salaries: 1, jeunes: 1, agriculteurs: 1 }, texte: 'La taxe finance la prévention : mieux acceptée, elle réduit moins le déficit.' }; } },
    ],
  },

  // --- Nouveau système de retraite -----------------------------------------
  {
    id: 'mixte68_gestion', titre: 'Retraite par capitalisation : qui gérera les comptes ?', pays: FR, unique: true,
    condition: (e) => enCours(e, 'retraite_mixte_68', null, 1),
    probabilite: () => 0.6,
    description: () => 'Les cotisations versées en capitalisation doivent être confiées à des gestionnaires. Les frais comptent énormément sur quarante ans : 0,8 % de frais par an réduisent le capital final d\'environ 17 %, 0,1 % d\'environ 2 % (hypothèse de rendement de 3,5 %). La Suède a créé un fonds public par défaut à très bas coût ; le Chili a confié les comptes à des sociétés privées dont les frais ont longtemps été critiqués.',
    choix: [
      { id: 'public', texte: 'Un fonds public par défaut, à bas coût, géré par la Caisse des dépôts', effets: (e) => { capi(e).frais = { ...(capi(e).frais ?? {}), transition: 0.1 }; return { chocs: { entrepreneurs: -1, salaries: 1 }, texte: 'Frais d\'environ 0,1 % par an ; les sociétés de gestion dénoncent un monopole public.' }; } },
      { id: 'mixte', texte: 'Un fonds public par défaut et des gestionnaires agréés au choix du salarié', effets: (e) => { capi(e).frais = { ...(capi(e).frais ?? {}), transition: 0.35 }; return { chocs: { entrepreneurs: 1 }, texte: 'Frais moyens d\'environ 0,35 % par an (hypothèse de jeu).' }; } },
      { id: 'prive', texte: 'La concurrence entre assureurs et sociétés de gestion', effets: (e) => { capi(e).frais = { ...(capi(e).frais ?? {}), transition: 0.8 }; return { chocs: { entrepreneurs: 3, salaries: -1 }, texte: 'Frais d\'environ 0,8 % par an (hypothèse de jeu) : la place financière de Paris applaudit, les épargnants paieront.' }; } },
    ],
  },
  {
    id: 'mixte68_krach', titre: 'Krach boursier : les comptes de retraite fondent', pays: FR, unique: true,
    condition: (e) => enCours(e, 'retraite_mixte_68', null, 1) && (e.entreprises?.indice?.variation ?? 0) <= -10 && (e.capitalisation?.encours?.transition ?? 0) > 1,
    probabilite: () => 1,
    description: (e) => `L'indice boursier a perdu environ ${arrondi(-(e.entreprises?.indice?.variation ?? 0))} % ces derniers mois. Les comptes de capitalisation, qui détiennent environ ${arrondi(e.capitalisation?.encours?.transition ?? 0)} Md€, reculent d'autant sur leur part en actions. Les salariés proches de la retraite s'inquiètent : leur rente sera calculée sur un capital amputé.`,
    choix: [
      { id: 'tenir', texte: 'Tenir le cap : sur quarante ans, les krachs se rattrapent en général', effets: () => ({ chocs: { salaries: -3, jeunes: -1, retraites: -1 }, texte: 'Les syndicats réclament l\'arrêt de la capitalisation.' }) },
      { id: 'prudente', texte: 'Passer les comptes en gestion prudente', effets: (e) => { capi(e).allocation = 'prudente'; return { chocs: { salaries: 1 }, texte: 'Moins de risque, mais un rendement attendu plus faible (2 % par an au lieu de 3,5 %) : les rentes futures seront plus petites.' }; } },
      { id: 'garantie', texte: 'Garantir le capital versé aux salariés à moins de dix ans de la retraite (1,5 Md€)', effets: () => ({ depensesExceptionnelles: 1.5, chocs: { salaries: 2, retraites: 1 }, credibilite: -0.02, texte: 'L\'État absorbe une partie des pertes : les marchés se demandent qui paiera au prochain krach.' }) },
    ],
  },
  {
    id: 'mixte68_seniors', titre: '68 ans : les seniors sans emploi entre chômage et RSA', pays: FR, unique: true,
    condition: (e) => enCours(e, 'retraite_mixte_68', null, 6) && e.retraites.ageLegal >= 64.5,
    probabilite: () => 0.35,
    description: (e) => `Le recul rapide de l'âge maintient des centaines de milliers de seniors hors emploi : chômage, invalidité et RSA leur versent environ ${arrondi(e.retraites.autresPrestations ?? 0, 1)} Md€ par an dans le jeu. Syndicats et médecins du travail réclament des départs anticipés pour les métiers pénibles et les carrières longues.`,
    choix: [
      { id: 'seniors', texte: 'Aider l\'embauche et le maintien dans l\'emploi des seniors (1 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'travailEmploi', valeur: 1, duree: 40 }], chocs: { salaries: 1, entrepreneurs: 1 }, texte: 'Les entreprises qui gardent leurs seniors paient moins de cotisations ; l\'effet sera lent.' }) },
      { id: 'penibilite', texte: 'Départ anticipé possible à 64 ans pour carrières longues, invalidité et métiers pénibles (environ 4 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'retraites', valeur: 4, duree: 80 }], reduireGrief: { groupe: 'salaries', part: 0.25 }, chocs: { salaries: 3, fonctionnaires: 1 }, credibilite: -0.03, texte: 'La réforme s\'adoucit : un quart de la colère retombe, une partie des économies disparaît.' }) },
      { id: 'rien', texte: 'Maintenir la réforme sans aménagement', effets: () => ({ chocs: { salaries: -2, fonctionnaires: -1 }, credibilite: 0.02, texte: 'Les marchés saluent la fermeté ; la colère monte dans les métiers pénibles.' }) },
    ],
  },

  // --- Heures supplémentaires ----------------------------------------------
  {
    id: 'heures_sup_optimisation', titre: 'Heures supplémentaires : primes déguisées et heures fictives', pays: FR, unique: true,
    condition: (e) => enCours(e, 'heures_sup_100', ['net_total', 'zero_charges'], 4),
    probabilite: () => 0.3,
    description: () => 'L\'Urssaf constate une forte hausse des heures supplémentaires déclarées, sans hausse des heures travaillées : des primes et des augmentations sont versées sous forme d\'heures sup exonérées, comme sous la loi TEPA, où les heures déclarées avaient surtout augmenté chez les cadres.',
    choix: [
      { id: 'controles', texte: 'Renforcer les contrôles et exiger un décompte horaire (0,1 Md€ par an)', effets: (e) => { drapeau(e, 'heures_sup_100', 'controles'); return { chocs: { entrepreneurs: -1 }, texte: 'L\'optimisation recule de moitié.' }; } },
      { id: 'plafond300', texte: 'Limiter l\'exonération à 300 heures par an et par salarié', effets: (e) => { drapeau(e, 'heures_sup_100', 'plafond300'); return { chocs: { salaries: -1, entrepreneurs: -1 }, texte: 'Le coût baisse d\'environ 15 % ; les gros volumes d\'heures ne sont plus exonérés au-delà.' }; } },
      { id: 'laisser', texte: 'Laisser faire : c\'est du pouvoir d\'achat', effets: (e) => { drapeau(e, 'heures_sup_100', 'aubaine'); return { chocs: { salaries: 1 }, texte: 'Le coût continue de grimper.' }; } },
    ],
  },
  {
    id: 'heures_sup_embauches', titre: 'Les heures supplémentaires remplacent des embauches', pays: FR, unique: true,
    condition: (e) => enCours(e, 'heures_sup_100', ['zero_charges'], 4) && (e.macro.ecartProduction ?? 0) < 0,
    probabilite: () => 0.3,
    description: () => 'L\'activité ralentit : plutôt que d\'embaucher, des entreprises font faire des heures supplémentaires devenues moins chères qu\'un nouveau salarié. Des économistes rappellent que, pendant la récession de 2008-2009, l\'exonération des heures sup avait pu freiner les embauches.',
    choix: [
      { id: 'condition', texte: 'Réserver l\'exonération patronale aux entreprises qui ne suppriment pas d\'emplois', effets: (e) => { drapeau(e, 'heures_sup_100', 'conditionEmploi'); return { chocs: { entrepreneurs: -2, salaries: 1 }, texte: 'L\'effet sur les embauches disparaît ; la mesure devient plus complexe à gérer.' }; } },
      { id: 'maintenir', texte: 'Maintenir : les heures sup évitent aussi des licenciements', effets: () => ({ chocs: { salaries: -1, jeunes: -1 }, texte: 'Les demandeurs d\'emploi se sentent oubliés.' }) },
    ],
  },
];
