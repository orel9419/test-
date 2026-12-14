/**
 * Cibles de dépense en pourcentage du PIB : recherche et développement,
 * défense, sécurité et justice.
 *
 * Le joueur fixe une part du PIB plutôt qu'une variation en volume. À chaque
 * trimestre, la cible est recalculée sur le PIB du moment (elle suit donc la
 * croissance), puis convertie en variation en volume du poste : le montant
 * la rejoint au rythme de l'inertie budgétaire, comme pour les autres
 * curseurs (on ne forme pas des chercheurs ni on ne recrute des gendarmes en
 * un trimestre). Les votes, la loi spéciale et les concessions s'appliquent
 * comme pour le reste du budget.
 *
 * Recherche : la cible porte sur l'effort TOTAL de R&D (public et privé), le
 * chiffre qu'on compare entre pays (2,18 % du PIB en France). L'État ne
 * finance directement que la part publique ; la recherche privée suit la
 * croissance, réagit à l'impôt sur les sociétés et à l'effet de levier de la
 * dépense publique (hypothèse de jeu, voir EFFET_LEVIER_PRIVE).
 *
 * Enveloppes en milliards : le joueur peut aussi fixer les crédits d'un poste
 * en milliards d'euros (ou de dollars) courants, au milliard près (voir plus
 * bas, variationPourMontant). Une cible par poste au plus : en fixer une
 * d'un type supprime celle de l'autre.
 */
import { borner } from '../model/outils.js';
import { MINISTERES } from '../model/ministeres.js';
import { inertiePoste, PLANCHER_POSTE, variationPourEnveloppe } from './depenses.js';

/** Clé de la cible de politique industrielle (voir industrie.js), rangée avec les autres cibles. */
export const CIBLE_INDUSTRIE = 'industrie';
/** Effort public de politique industrielle au départ, % du PIB (ordre de grandeur de France 2030 : 54 Md€ sur huit ans). */
export const INDUSTRIE_DEPART = 0.2;
export const INDUSTRIE_MAX = 10;

/** Part de la recherche exécutée par les administrations au départ (ordre de grandeur français : environ un tiers). */
export const PART_PUBLIQUE_RD = 0.35;
/**
 * Recherche privée supplémentaire entraînée par un euro de recherche publique
 * supplémentaire (hypothèse de jeu : les évaluations trouvent un effet
 * d'entraînement réel mais partiel des aides directes à la R&D).
 */
export const EFFET_LEVIER_PRIVE = 0.4;
/** On ne descend pas un poste sous 30 % de son niveau de départ (universités, commissariats, tribunaux). */
const PLANCHER = PLANCHER_POSTE;

/**
 * Priorités affichées en tête du budget, avec leurs repères. Tous les autres
 * postes pilotés par curseur peuvent aussi recevoir une cible (confCible).
 */
export const POSTES_CIBLES_PIB = {
  recherche: {
    nom: 'Recherche et développement (public et privé)',
    court: 'R&D (public et privé)',
    poste: 'Recherche et enseignement supérieur',
    max: 10,
    reperes: [
      { valeur: 3, texte: 'objectif européen de 3 %' },
      { valeur: 5, texte: 'Corée du Sud, environ 5 %' },
      { valeur: 6, texte: 'Israël, environ 6 %' },
    ],
    explication: 'Effort total de R&D, le chiffre qu\'on compare entre pays. L\'État ne paie que la part publique (universités, organismes, aides à l\'innovation) ; chaque euro public supplémentaire entraîne environ 0,40 € de recherche privée (hypothèse de jeu). Effets sur la croissance après 2 à 5 ans.',
  },
  defense: {
    nom: 'Défense',
    court: 'Défense',
    poste: 'Défense',
    max: 10,
    reperes: [
      { valeur: 3.5, texte: 'objectif OTAN pour 2035 (3,5 %)' },
      { valeur: 5, texte: 'OTAN, avec la sécurité au sens large (5 %)' },
    ],
    explication: 'Armées, équipements, dissuasion, aide militaire. Une partie des équipements est importée : l\'effet sur l\'activité est plus faible que pour d\'autres dépenses.',
  },
  interieurJustice: {
    nom: 'Sécurité et justice (régalien)',
    court: 'Sécurité et justice',
    poste: 'Intérieur et justice',
    max: 10,
    reperes: [],
    explication: 'Police, gendarmerie, sécurité civile, justice, prisons. Surtout des salaires : c\'est le poste qui monte le plus lentement (recrutements, formation).',
  },
};

/** Vrai si le poste peut être piloté en % du PIB (tous les postes à curseur ; pas les retraites, qui suivent des règles). */
export const pilotableEnPIB = (id) => MINISTERES[id]?.pilotage === 'curseur';

/** Description d'un poste pilotable en % du PIB (priorité avec repères, ou poste ordinaire). */
export function confCible(id) {
  if (POSTES_CIBLES_PIB[id]) return POSTES_CIBLES_PIB[id];
  const m = MINISTERES[id];
  return { nom: m.nom, court: m.nom, poste: m.nom, max: null, reperes: [], explication: m.description };
}

const prixCourant = (e) => e.macro.niveauPrix / 100;
/** Montant « à politique inchangée » d'un poste (niveau de départ en prix courants, besoins compris). */
const reference = (e, id) => e.budget[id].montantInitial * (e.budget[id].facteurBesoins ?? 1) * prixCourant(e);

/** Éléments de la comptabilité de la R&D au trimestre courant (Md€ par an). */
function comptesRD(e) {
  const p = e.budget.recherche;
  const dird0 = (e.statique.stocksInitiaux?.recherche ?? 2) / 100 * e.reference.pibNominal;
  // R&D publique par euro du poste « Recherche et enseignement supérieur » (le reste finance l'enseignement)
  const k = PART_PUBLIQUE_RD * dird0 / p.montantInitial;
  const is = e.impots.impotSocietes;
  const varIS = is ? -(is.taux - is.tauxRef) * 0.01 : 0;
  // Recherche privée « spontanée » : suit l'activité et les prix, réagit à l'impôt sur les sociétés
  const priveBase = (1 - PART_PUBLIQUE_RD) * dird0 * prixCourant(e) * (e.macro.pibReel / 100) * (1 + varIS / (1 - PART_PUBLIQUE_RD));
  return { k, priveBase, publicReference: k * p.montantInitial * prixCourant(e) };
}

/** Effort total de R&D (% du PIB) pour un montant donné du poste recherche. */
export function effortRD(e, montantRecherche = e.budget.recherche.montant) {
  const { k, priveBase, publicReference } = comptesRD(e);
  const publique = k * montantRecherche;
  const privee = Math.max(0, priveBase + EFFET_LEVIER_PRIVE * (publique - publicReference));
  return (publique + privee) / e.macro.pibNominal * 100;
}

/** Montant du poste recherche (Md€ par an) qui donne un effort total de R&D donné. */
export function montantPourEffortRD(e, cible) {
  const { k, priveBase, publicReference } = comptesRD(e);
  const total = cible / 100 * e.macro.pibNominal;
  return (total - priveBase + EFFET_LEVIER_PRIVE * publicReference) / (k * (1 + EFFET_LEVIER_PRIVE));
}

/** Part actuelle du PIB (%) : effort total de R&D pour la recherche, dépense du poste sinon. */
export function partPIB(e, id, montant = e.budget[id].montant) {
  return id === 'recherche' ? effortRD(e, montant) : montant / e.macro.pibNominal * 100;
}

/** Montant total du poste (Md€ par an) qui correspond à une part du PIB. */
export function montantPourCible(e, id, cible) {
  return id === 'recherche' ? montantPourEffortRD(e, cible) : cible / 100 * e.macro.pibNominal;
}

/**
 * Bornes du curseur : de la moitié du niveau de départ à 10 % du PIB (ou une
 * fois et demie le niveau de départ pour les gros postes : santé, solidarités).
 * Les petits postes (moins de 1 % du PIB) se règlent au centième.
 */
export function bornesCible(e, id) {
  const depart = partPIB(e, id, referenceDepart(e, id));
  const pas = depart < 1 ? 0.01 : 0.1;
  const min = Math.max(pas, Math.floor(depart / 2 / pas) * pas);
  const max = confCible(id).max ?? Math.max(10, Math.ceil(depart * 1.5));
  return { min: Number(min.toFixed(2)), max, pas };
}

/** Montant du poste à politique inchangée (pour situer le niveau de départ). */
function referenceDepart(e, id) {
  return e.budget[id].montantInitial * prixCourant(e) * (e.budget[id].facteurBesoins ?? 1);
}

/**
 * Variation en volume (%) qui fait atteindre la cible : les ajustements des
 * réformes et des plans (plan IA, loi de programmation...) comptent dans la cible.
 */
export function variationPourCible(e, id, cible) {
  const l = e.budget[id];
  const ref = reference(e, id);
  const base = Math.max(PLANCHER * ref, montantPourCible(e, id, cible) - (l.ajustementReformes ?? 0));
  return (base / ref - 1) * 100;
}

/** Copie d'un ensemble de cibles sans le poste id. */
const sans = (cibles, id) => { const { [id]: _, ...reste } = cibles ?? {}; return reste; };
const absente = (v) => v === null || v === undefined || v === '' || !Number.isFinite(Number(v));

/**
 * Enregistre les cibles décidées (null : retour au pilotage en volume) puis
 * convertit toutes les cibles actives en variations en volume. Un poste a au
 * plus une cible : en % du PIB ou en milliards (la dernière fixée l'emporte).
 * @param {object} e état (modifié en place)
 * @param {object} [cibles] cibles en % du PIB : { recherche: 5, defense: null, ... }
 * @param {object} [ciblesMd] enveloppes en milliards courants : { defense: 70, culture: null, ... }
 */
export function appliquerCiblesPIB(e, cibles, ciblesMd) {
  for (const [id, v] of Object.entries(cibles ?? {})) {
    const industrie = id === CIBLE_INDUSTRIE && e.pays === 'france';
    if (!industrie && !(pilotableEnPIB(id) && e.budget[id])) continue;
    if (absente(v)) {
      if (e.ciblesPIB) e.ciblesPIB = sans(e.ciblesPIB, id);
    } else {
      const max = industrie ? INDUSTRIE_MAX : (confCible(id).max ?? 40);
      e.ciblesPIB = { ...(e.ciblesPIB ?? {}), [id]: borner(Number(v), industrie ? INDUSTRIE_DEPART : 0.01, max) };
      if (e.ciblesMd?.[id] !== undefined) e.ciblesMd = sans(e.ciblesMd, id);
    }
  }
  for (const [id, v] of Object.entries(ciblesMd ?? {})) {
    if (!(pilotableEnPIB(id) && e.budget[id])) continue;
    if (absente(v)) {
      if (e.ciblesMd) e.ciblesMd = sans(e.ciblesMd, id);
    } else {
      // Au milliard près ; les bornes valent au moment de la décision (l'inflation peut ensuite éroder l'enveloppe)
      const { min, max } = bornesMontant(e, id);
      e.ciblesMd = { ...(e.ciblesMd ?? {}), [id]: borner(Math.round(Number(v)), min, max) };
      if (e.ciblesPIB?.[id] !== undefined) e.ciblesPIB = sans(e.ciblesPIB, id);
    }
  }
  for (const [id, c] of Object.entries(e.ciblesPIB ?? {})) {
    if (e.budget[id]) e.budget[id].variationVolume = variationPourCible(e, id, c);
  }
  for (const [id, m] of Object.entries(e.ciblesMd ?? {})) {
    if (e.budget[id]) e.budget[id].variationVolume = variationPourMontant(e, id, m);
  }
}

/**
 * Délai estimé (en trimestres) pour que le poste atteigne le montant visé, au
 * rythme maximal permis par l'inertie budgétaire. 0 si la cible est atteinte.
 */
export function delaiPourCible(e, id, cible) {
  const l = e.budget[id];
  return delaiVers(e, id, Math.max(PLANCHER * reference(e, id), montantPourCible(e, id, cible) - (l.ajustementReformes ?? 0)));
}

/** Trimestres nécessaires pour que les crédits ordinaires du poste (base) rejoignent un montant, à prix constants. */
function delaiVers(e, id, vise) {
  const l = e.budget[id];
  const pas = inertiePoste(id, e.mode);
  if (Math.abs(vise - l.base) / l.base < 0.005 || pas <= 0) return 0;
  return vise > l.base
    ? Math.ceil(Math.log(vise / l.base) / Math.log(1 + pas))
    : Math.ceil(Math.log(l.base / vise) / -Math.log(1 - pas));
}

/* -------------------------------------------------------------------------- */
/* Enveloppes en milliards (monnaie courante), au milliard près                */
/* -------------------------------------------------------------------------- */

/*
 * Le joueur fixe les crédits ordinaires d'un poste en milliards d'euros (ou
 * de dollars) courants : « défense, 70 milliards ». C'est un gel en valeur :
 * sans nouvelle décision, l'inflation ronge l'enveloppe, qui baisse donc en
 * volume, comme une norme de dépense en euros courants. Comme avec le curseur
 * en volume, les mesures des réformes, des plans et des événements s'ajoutent
 * ou se retranchent à l'enveloppe, et la part conjoncturelle des allocations
 * chômage suit toujours le chômage : l'enveloppe porte sur ce que le
 * gouvernement décide chaque année dans la loi de finances, pas sur les
 * dépenses que d'autres décisions entraînent.
 */

/** Crédits ordinaires actuels d'un poste (hors réformes et hors conjoncture), en milliards par an. */
export const creditsOrdinaires = (e, id) => e.budget[id].base;

/**
 * Bornes de la saisie, au milliard près : de la moitié du niveau à politique
 * inchangée à 10 % du PIB (une fois et demie ce niveau pour les gros postes),
 * comme pour les cibles en % du PIB.
 */
export function bornesMontant(e, id) {
  const ref = reference(e, id);
  return { min: Math.max(1, Math.ceil(ref / 2)), max: Math.max(Math.ceil(ref * 1.5), Math.round(e.macro.pibNominal / 10)), pas: 1 };
}

/** Variation en volume (%) équivalente à une enveloppe (le plancher de 30 % du niveau de départ s'applique). */
export function variationPourMontant(e, id, montant) {
  return variationPourEnveloppe(reference(e, id), montant);
}

/** Vrai si l'enveloppe est sous le plancher (les crédits restent alors à 30 % du niveau à politique inchangée). */
export const sousPlancher = (e, id, montant) => montant < PLANCHER * reference(e, id);

/** Délai estimé (en trimestres) pour que les crédits rejoignent l'enveloppe, au rythme maximal. 0 si c'est fait. */
export function delaiPourMontant(e, id, montant) {
  return delaiVers(e, id, Math.max(PLANCHER * reference(e, id), montant));
}
