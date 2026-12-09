/**
 * Plans d'investissement pluriannuels : l'annonce, les crédits votés et
 * l'exécution réelle sont trois choses différentes.
 *
 * 1. ANNONCE : une loi de programmation fixe une enveloppe (par exemple
 *    300 Md€ sur dix ans), parfois en comptant sur l'argent du privé ou de
 *    l'Union européenne. Elle n'ouvre aucun crédit : elle n'engage pas les
 *    lois de finances suivantes.
 * 2. CRÉDITS VOTÉS : chaque année, la loi de finances ouvre une tranche
 *    (des crédits de paiement). Si le budget n'est pas adopté (loi spéciale),
 *    aucune tranche nouvelle n'est ouverte. Une part (réserve de précaution)
 *    est gelée en début d'année ; elle est rendue en fin d'année si les
 *    finances publiques tiennent leur trajectoire, annulée sinon.
 * 3. EXÉCUTION : les crédits ne se dépensent qu'au rythme des projets
 *    (appels à projets, chantiers, recrutements, raccordements). C'est
 *    l'exécution, et elle seule, qui creuse le déficit (comptabilité
 *    nationale) et produit des effets sur l'économie. Les crédits votés et
 *    non dépensés restent disponibles (ils sont confiés à un opérateur, comme
 *    pour France 2030), sauf annulation.
 *
 * L'état de chaque plan vit dans e.plans[id] (indépendant de l'entrée de la
 * réforme : changer d'option conserve ce qui a été voté et exécuté).
 * Montants en Md€ courants : une enveloppe votée en euros n'est pas indexée
 * sur l'inflation, qui en rogne la valeur réelle.
 */
import { libelleTrimestre } from './calendrier.js';
import { borner } from '../model/outils.js';

/** Rythme demandé dans le prochain projet de loi de finances. */
export const RYTHMES = {
  accelerer: { nom: 'Accélérer', facteur: 1.3, description: 'Demander 130 % de la tranche prévue. Inutile tant que des crédits votés restent à dépenser : on ne dépense pas plus vite qu\'on ne sait exécuter.' },
  programme: { nom: 'Suivre la programmation', facteur: 1, description: 'Inscrire la tranche prévue par la loi de programmation.' },
  etaler: { nom: 'Étaler', facteur: 0.5, description: 'Moitié de la tranche : le plan dure plus longtemps, le déficit de l\'année est moins creusé.' },
  suspendre: { nom: 'Suspendre', facteur: 0, description: 'Aucun crédit nouveau cette année. Les crédits déjà votés continuent d\'être dépensés.' },
};

/** Réserve de précaution : part des crédits gelée en début d'année (de l'ordre de 5 % des crédits hors personnel). */
export const TAUX_RESERVE = 0.05;

const libelle = (e) => libelleTrimestre(e.trimestre);
const arrondi = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');

/** État d'un plan (ou null). */
export function etatPlan(e, id) {
  return e.plans?.[id] ?? null;
}

/**
 * Crée (ou réactive) un plan. Une réactivation (changement d'option, nouvelle
 * adoption après un abandon) conserve les crédits votés, l'exécution et les
 * stocks déjà constitués ; l'enveloppe et le financement suivent l'option.
 * @param {object} config { nom, enveloppe, publique, privee, annees, axes: [{ id, part }], rampe: [..] }
 */
export function initialiserPlan(e, id, config) {
  e.plans ??= {};
  const ancien = e.plans[id];
  const axes = Object.fromEntries(config.axes.map((a) => [a.id, ancien?.stocks?.[a.id] ?? 0]));
  e.plans[id] = {
    id, nom: config.nom,
    enveloppe: config.enveloppe, publique: config.publique, privee: config.privee ?? 0,
    annees: config.annees,
    trancheNominale: config.annees > 0 ? config.publique / config.annees : 0,
    tourAnnonce: ancien?.tourAnnonce ?? e.tour,
    anneeAnnonce: ancien?.anneeAnnonce ?? e.trimestre.annee,
    vote: ancien?.vote ?? 0, execute: ancien?.execute ?? 0, annule: ancien?.annule ?? 0,
    disponible: ancien?.disponible ?? 0, reserve: ancien?.reserve ?? 0,
    privePrevu: ancien?.privePrevu ?? 0, priveRealise: ancien?.priveRealise ?? 0,
    anneesCredits: ancien?.anneesCredits ?? 0,     // années pour lesquelles une tranche a été ouverte
    derniereAnnee: ancien?.derniereAnnee ?? null,  // dernière année traitée
    rythme: ancien?.rythme ?? 'programme',
    facteurCapacite: ancien?.facteurCapacite ?? 1, // aléas : raccordements, talents, percées
    finAlea: ancien?.finAlea ?? null,
    efficacite: ancien?.efficacite ?? 1,          // aléas : talents débauchés, bulle financière
    bonusPercee: ancien?.bonusPercee ?? 0,        // croissance potentielle gagnée par une percée scientifique
    stocks: axes,
    executeTrimestre: 0, priveTrimestre: 0,
    historique: ancien?.historique ?? [],
    actif: true,
  };
  return e.plans[id];
}

/** Arrêt du plan (réforme abrogée) : plus aucun crédit nouveau ; l'historique est conservé. */
export function arreterPlan(e, id) {
  const p = etatPlan(e, id);
  if (!p) return;
  p.actif = false;
  p.executeTrimestre = 0;
  p.priveTrimestre = 0;
}

/** Choix du rythme pour le prochain projet de loi de finances. */
export function choisirRythme(e, id, rythme) {
  const p = etatPlan(e, id);
  if (!p || !RYTHMES[rythme]) return false;
  p.rythme = rythme;
  return true;
}

/**
 * Le budget de l'année a-t-il été adopté ? Sans vote enregistré (partie sans
 * vie politique, chiffrage d'une réforme), on considère qu'il l'est.
 */
export function budgetAdopte(e, annee) {
  const pol = e.politique;
  if (!pol) return true;
  if ((pol.budgetsAdoptes ?? []).includes(annee)) return true;
  return !(pol.votes ?? []).some((v) => v.texte === `Budget ${annee}`);
}

/**
 * La trajectoire budgétaire de l'année écoulée a-t-elle dérapé ? Sert à la
 * régulation (gel puis annulation de crédits).
 * @returns {number} 0 (tenue), 1 (dérapage : réserve annulée), 2 (dérapage grave : annulations en plus)
 */
export function derapage(e) {
  const b = e.finances.dernierBilan;
  if (e.finances.crise) return 2;
  if (!b || b.annee !== e.trimestre.annee - 1) return 0;
  const pde = b.regles.find((r) => r.id === 'pde' || r.id === 'trajectoire');
  if (!pde || pde.respect) return 0;
  return pde.realise - pde.cible > 1 ? 2 : 1;
}

/**
 * Capacité d'exécution annuelle (Md€) : montée en charge (appels à projets,
 * recrutements, chantiers), puis rythme de croisière. La rampe est exprimée
 * en part de la tranche annuelle prévue ; au-delà de 1, le plan rattrape son
 * retard. Une capacité en Md€ par an (année par année, ou fixe) peut la remplacer.
 */
export function capaciteAnnuelle(p, config) {
  const k = Math.max(0, p.anneesCredits - 1);
  // Capacité en Md€ par an, année après année (filière à construire : elle ne dépend pas de l'enveloppe)
  if (config.capaciteParAnnee) {
    const c = config.capaciteParAnnee;
    return c[Math.min(k, c.length - 1)] * p.facteurCapacite;
  }
  if (config.capaciteFixe) return config.capaciteFixe * p.facteurCapacite;
  const rampe = config.rampe ?? [0.5, 0.8, 1];
  return p.trancheNominale * rampe[Math.min(k, rampe.length - 1)] * p.facteurCapacite;
}

/**
 * Début d'année (T1) : régulation de l'année écoulée, puis ouverture de la
 * tranche de l'année si le budget est adopté.
 */
function debutAnnee(e, p, config) {
  const annee = e.trimestre.annee;
  // 1. Réserve de précaution de l'année écoulée : rendue, ou annulée si la trajectoire a dérapé
  const d = derapage(e);
  if (p.reserve > 0) {
    if (d === 0) {
      p.disponible += p.reserve;
    } else {
      p.annule += p.reserve;
      e.journal.push({ tour: e.tour, trimestre: libelle(e), type: 'budget', texte: `Régulation budgétaire : ${arrondi(p.reserve)} Md€ de crédits gelés du plan « ${p.nom} » sont annulés, faute de tenir la trajectoire du déficit.` });
    }
    p.reserve = 0;
  }
  if (d === 2 && p.disponible > 0) {
    const coupe = 0.15 * p.disponible;
    p.disponible -= coupe;
    p.annule += coupe;
    e.journal.push({ tour: e.tour, trimestre: libelle(e), type: 'budget', texte: `Décret d'annulation : ${arrondi(coupe)} Md€ de crédits votés et non dépensés du plan « ${p.nom} » sont annulés.` });
  }
  // 2. Tranche de l'année (loi de finances)
  if (!p.actif) return;
  // Les crédits annulés ne sont pas votés une seconde fois : ils manquent au plan
  const resteAVoter = Math.max(0, p.publique - p.vote);
  const demande = Math.min(resteAVoter, p.trancheNominale * RYTHMES[p.rythme].facteur);
  let tranche = 0;
  if (demande > 0.01) {
    if (budgetAdopte(e, annee)) {
      tranche = demande;
      p.anneesCredits += 1;
      p.vote += tranche;
      p.reserve = TAUX_RESERVE * tranche;
      p.disponible += tranche - p.reserve;
      e.journal.push({ tour: e.tour, trimestre: libelle(e), type: 'budget', texte: `Loi de finances pour ${annee} : ${arrondi(tranche)} Md€ ouverts pour le plan « ${p.nom} » (dont ${arrondi(p.reserve)} Md€ mis en réserve). Cumul voté : ${arrondi(p.vote)} Md€ sur ${arrondi(p.publique)} Md€ de crédits publics prévus.` });
    } else {
      e.journal.push({ tour: e.tour, trimestre: libelle(e), type: 'budget', texte: `Pas de budget adopté pour ${annee} : la loi spéciale n'ouvre aucun crédit nouveau pour le plan « ${p.nom} ». Seuls les crédits déjà votés continuent d'être dépensés.` });
    }
  }
  p.historique.push({ annee, vote: tranche, execute: 0, prive: 0, rythme: p.rythme });
  if (p.historique.length > 40) p.historique.shift();
}

/**
 * Trimestre : début d'année éventuel, exécution des crédits disponibles
 * (dans la limite de la capacité), investissements privés, stocks par axe.
 * @param {object} config configuration du plan (voir initialiserPlan) ; axes [{ id, part, depreciation, partPrive }]
 * @param {object} contexte { realisationPrivee (0 à 1), multiplicateurCapacite (talents formés) }
 */
export function piloterPlan(e, id, config, contexte = {}) {
  const p = etatPlan(e, id);
  if (!p) return null;
  if (e.trimestre.t === 1 && p.derniereAnnee !== e.trimestre.annee) {
    p.derniereAnnee = e.trimestre.annee;
    debutAnnee(e, p, config);
  }
  // Aléas temporaires (raccordements en retard, percée...) : fin de l'effet
  if (p.finAlea !== null && e.tour >= p.finAlea) { p.facteurCapacite = 1; p.finAlea = null; }

  // Exécution : au rythme des projets, jamais au-delà des crédits disponibles ; la dépense
  // s'étale sur les trimestres qui restent dans l'année (pas tout en janvier)
  // Des talents formés en plus (plan de formation) permettent de dépenser plus vite et mieux ;
  // des délais administratifs plafonnés (autorisations, recours) accélèrent les chantiers
  const capaciteTrim = capaciteAnnuelle(p, config) * (contexte.multiplicateurCapacite ?? 1) * (1 + (e.accelerationProjets ?? 0)) / 4;
  const restants = 5 - e.trimestre.t;
  const ex = p.anneesCredits > 0 ? Math.min(p.disponible / restants, capaciteTrim) : 0;
  p.disponible -= ex;
  p.execute += ex;
  p.executeTrimestre = ex;

  // Investissement privé (ou européen) attendu : il ne vient qu'en partie, selon le climat et l'exécution publique
  let prive = 0;
  const horizon = (p.annees + 2) * 4;
  if (p.privee > 0 && p.actif && p.anneesCredits > 0 && e.tour - p.tourAnnonce < horizon) {
    const attendu = p.privee / (p.annees * 4);
    p.privePrevu += attendu;
    prive = attendu * borner(contexte.realisationPrivee ?? 0.5, 0, 1);
    p.priveRealise += prive;
  }
  p.priveTrimestre = prive;

  // Stocks de capital par axe (Md€), nets de l'usure
  for (const axe of config.axes) {
    const dep = axe.depreciation ?? 0.1;
    const entrant = ex * axe.part + prive * (axe.partPrive ?? axe.part);
    p.stocks[axe.id] = (p.stocks[axe.id] ?? 0) * (1 - dep / 4) + entrant * p.efficacite;
  }
  const h = p.historique.at(-1);
  if (h) { h.execute += ex; h.prive += prive; }
  return p;
}

/**
 * Dépenses du trimestre en rythme annuel (Md€/an), réparties sur les postes
 * budgétaires selon les axes du plan.
 */
export function depensesPlan(e, id, config) {
  const p = etatPlan(e, id);
  const depenses = {};
  if (!p) return depenses;
  const annuel = 4 * p.executeTrimestre;
  for (const axe of config.axes) {
    for (const [poste, part] of Object.entries(axe.postes)) depenses[poste] = (depenses[poste] ?? 0) + annuel * axe.part * part;
  }
  return depenses;
}

/** Stock total (Md€) des axes demandés (tous par défaut). */
export function stockPlan(e, id, axes = null) {
  const p = etatPlan(e, id);
  if (!p) return 0;
  return Object.entries(p.stocks).filter(([a]) => !axes || axes.includes(a)).reduce((s, [, v]) => s + v, 0);
}

/** Taux d'exécution des crédits votés (0 à 1). */
export function tauxExecution(p) {
  return p.vote > 0 ? p.execute / p.vote : 0;
}

/**
 * Ajoute des crédits hors programmation (excédents réaffectés, rallonge) :
 * ils sont votés d'un coup et s'exécutent au rythme de la capacité.
 */
export function ajouterCredits(e, id, montant) {
  const p = etatPlan(e, id);
  if (!p || montant <= 0) return;
  p.vote += montant;
  p.publique += montant;
  p.enveloppe += montant;
  p.disponible += montant;
  p.anneesCredits += 1; // chaque dotation fait monter la filière en charge
  const h = p.historique.at(-1);
  if (h && h.annee === e.trimestre.annee) h.vote += montant;
  else p.historique.push({ annee: e.trimestre.annee, vote: montant, execute: 0, prive: 0, rythme: p.rythme });
}

/** Résumé pour l'interface : annoncé, voté, exécuté, reste, réserve, annulé, privé. */
export function resumePlan(e, id, config) {
  const p = etatPlan(e, id);
  if (!p) return null;
  const resteAVoter = Math.max(0, p.publique - p.vote);
  return {
    id, nom: p.nom, actif: p.actif,
    annonce: p.enveloppe, publique: p.publique, privee: p.privee,
    vote: p.vote, execute: p.execute, disponible: p.disponible, reserve: p.reserve, annule: p.annule,
    resteAVoter, privePrevu: p.privePrevu, priveRealise: p.priveRealise,
    tauxExecution: tauxExecution(p), capacite: config ? capaciteAnnuelle(p, config) : null,
    rythme: p.rythme, anneeAnnonce: p.anneeAnnonce, annees: p.annees, anneesCredits: p.anneesCredits,
    historique: p.historique, stocks: { ...p.stocks }, facteurCapacite: p.facteurCapacite, efficacite: p.efficacite,
    premiereTranche: p.anneesCredits === 0 ? (e.trimestre.t === 1 && p.derniereAnnee !== e.trimestre.annee ? e.trimestre.annee : e.trimestre.annee + 1) : null,
  };
}
