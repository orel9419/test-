/**
 * Classements internationaux : PIB des grandes économies (en dollars) et
 * finances publiques des 21 pays de la zone euro.
 *
 * Le pays joué suit la simulation (vos décisions) ; les autres pays suivent
 * une trajectoire de croissance nominale et de solde public (hypothèses de
 * jeu, voir countries/_contexte-mondial.json), frappée par les mêmes chocs
 * mondiaux que la partie (demande mondiale, conjoncture de la zone euro) et
 * par des aléas propres. Les taux de change sont supposés constants.
 *
 * Tirage aléatoire séparé : les classements ne modifient pas l'aléa de la
 * partie (même partie, mêmes événements).
 */
import { creerAleatoire } from './aleatoire.js';
import { borner } from '../model/outils.js';

/** Identifiant du pays joué dans les classements. */
export const ID_PAYS = { france: 'FR', allemagne: 'DE', etatsUnis: 'US' };

const val = (x) => (x && typeof x === 'object' && 'valeur' in x ? x.valeur : x);

/** Croissance nominale annuelle d'un pays non joué, à `annees` du départ. */
function croissanceTendancielle(p, annees) {
  return p.g0 + (p.gl - p.g0) * Math.min(1, annees / 25);
}

/**
 * État initial des classements. Les données sont celles de 2025 : les pays
 * non joués sont avancés d'un an (sans aléa) pour représenter 2026, année de
 * départ de la partie.
 */
export function initialiserClassements(e, donnees) {
  if (!donnees?.pib_monde || !donnees?.zone_euro) return null;
  const joue = ID_PAYS[e.pays];
  const euro = donnees.zone_euro.map((p) => {
    const g = val(p.croissance_nominale);
    const solde0 = val(p.solde_2025), dette0 = val(p.dette_2025);
    return {
      id: p.id, nom: p.nom, drapeau: p.drapeau,
      pib: val(p.pib_2025) * (1 + g / 100),
      croissance: g, soldeVise: val(p.solde_vise),
      solde: solde0 + 0.25 * (val(p.solde_vise) - solde0),
      dette: dette0 / (1 + g / 100) - (solde0 + 0.25 * (val(p.solde_vise) - solde0)),
      statutDonnees: [p.dette_2025?.statut, p.solde_2025?.statut].includes('estimation') ? 'estimation' : 'officiel',
    };
  });
  const parId = Object.fromEntries(euro.map((p) => [p.id, p]));
  const monde = donnees.pib_monde.map((p) => {
    const g0 = p.croissance_nominale_dollars.depart, gl = p.croissance_nominale_dollars.long_terme;
    const pib = val(p.pib_2025) * (1 + g0 / 100);
    // Pays de la zone euro : le PIB en dollars suit le PIB en euros (change constant)
    const e2 = parId[p.id];
    return { id: p.id, nom: p.nom, drapeau: p.drapeau, pib, g0, gl, volatilite: p.volatilite ?? 1, change: e2 ? pib / e2.pib : null, statutDonnees: val(p.pib_2025) && p.pib_2025.statut };
  });
  // Dépenses militaires (SIPRI 2025) : part du PIB qui suit une trajectoire (hypothèses de jeu)
  const parIdMonde = Object.fromEntries(donnees.pib_monde.map((p) => [p.id, val(p.pib_2025)]));
  const defense = (donnees.defense ?? []).map((p) => {
    const pib2025 = parIdMonde[p.id] ?? val(p.pib_2025);
    const part0 = val(p.depense_2025) / pib2025 * 100;
    return {
      id: p.id, nom: p.nom, drapeau: p.drapeau, part0, part: part0, montant: val(p.depense_2025),
      trajectoire: [{ annee: 2025, part: part0 }, ...(p.trajectoire_part_pib ?? [])],
      pibPropre: parIdMonde[p.id] ? null : pib2025, croissancePropre: 4,
    };
  });
  const c = {
    joue,
    graine: ((e.graine ^ 0x5bd1e995) >>> 0) || 1,
    ecartZEPrecedent: e.monde?.ecartZE ?? 0,
    monde, euro, defense,
    partDefenseJoueDepart: e.budget?.defense ? e.budget.defense.montant / e.macro.pibNominal : null,
    pibJoueDepart: e.macro.pibNominal,
    pibDollarsJoueDepart: monde.find((p) => p.id === joue)?.pib ?? null,
    comparatif: initialiserComparatif(e, donnees),
    historique: [],
  };
  e.classements = c;
  synchroniserPaysJoue(e);
  initialiserCroissances(e);
  majDefense(e);
  c.depart = rangs(e);
  const t = classementsTries(e);
  c.rangsDepartParPays = Object.fromEntries(Object.entries(t).map(([k, l]) => [k, Object.fromEntries(l.map((p, i) => [p.id, i + 1]))]));
  if (c.comparatif) c.comparatif.rangsDepart = rangsComparatif(e);
  c.historique.push({ trimestre: `T${e.trimestre.t} ${e.trimestre.annee}`, ...c.depart });
  return c;
}

/**
 * Croissance annuelle des pays suivis (nominale : réelle + inflation ; en
 * dollars pour le monde, en euros pour la zone euro, change constant).
 * Première année : hypothèse de départ ; ensuite, croissance constatée de
 * fin d'année en fin d'année.
 */
function initialiserCroissances(e) {
  const c = e.classements;
  const nominaleJoue = (e.macro.croissanceAnnuelle ?? 0) + (e.macro.inflation ?? 0);
  c.croissances = {
    annees: [e.trimestre.annee],
    monde: Object.fromEntries(c.monde.map((p) => [p.id, [p.id === c.joue ? nominaleJoue : p.g0]])),
    euro: Object.fromEntries(c.euro.map((p) => [p.id, [p.id === c.joue ? nominaleJoue : p.croissance]])),
  };
  c.pibDebutAnnee = { monde: Object.fromEntries(c.monde.map((p) => [p.id, p.pib])), euro: Object.fromEntries(c.euro.map((p) => [p.id, p.pib])) };
}

/** En fin d'année : croissance de l'année écoulée, puis nouvelle base. */
function majCroissances(e) {
  const c = e.classements;
  if (!c.croissances) initialiserCroissances(e); // sauvegardes antérieures
  if (e.trimestre.t !== 4) return;
  const cr = c.croissances;
  if (!cr.annees.includes(e.trimestre.annee)) {
    cr.annees.push(e.trimestre.annee);
    for (const [liste, cle] of [[c.monde, 'monde'], [c.euro, 'euro']]) {
      for (const p of liste) {
        const base = c.pibDebutAnnee[cle][p.id];
        (cr[cle][p.id] ??= []).push(base ? (p.pib / base - 1) * 100 : null);
      }
    }
  }
  c.pibDebutAnnee = { monde: Object.fromEntries(c.monde.map((p) => [p.id, p.pib])), euro: Object.fromEntries(c.euro.map((p) => [p.id, p.pib])) };
}

/** Part du PIB consacrée à la défense, interpolée sur la trajectoire d'un pays. */
function partDefense(p, annee) {
  const t = p.trajectoire;
  if (annee <= t[0].annee) return t[0].part;
  for (let k = 1; k < t.length; k++) {
    if (annee <= t[k].annee) return t[k - 1].part + (t[k].part - t[k - 1].part) * (annee - t[k - 1].annee) / (t[k].annee - t[k - 1].annee);
  }
  return t.at(-1).part;
}

/** Dépenses militaires : part du PIB (trajectoire, ou budget du jeu pour le pays joué) × PIB en dollars. */
function majDefense(e) {
  const c = e.classements;
  if (!c.defense?.length) return;
  const annee = e.trimestre.annee + (e.trimestre.t - 1) / 4;
  const pibMonde = Object.fromEntries(c.monde.map((p) => [p.id, p.pib]));
  for (const p of c.defense) {
    let pib = pibMonde[p.id];
    if (!pib) { p.pibPropre *= 1 + p.croissancePropre / 400; pib = p.pibPropre; }
    if (p.id === c.joue && c.partDefenseJoueDepart && e.budget?.defense) {
      // Le pays joué : sa part (au sens du SIPRI) varie comme la part de son budget de la défense dans le PIB
      p.part = p.part0 * (e.budget.defense.montant / e.macro.pibNominal) / c.partDefenseJoueDepart;
    } else p.part = partDefense(p, annee);
    p.montant = p.part / 100 * pib;
  }
}

/** Le pays joué reprend les valeurs de la simulation. */
function synchroniserPaysJoue(e) {
  const c = e.classements;
  const m = c.monde.find((p) => p.id === c.joue);
  if (m && c.pibDollarsJoueDepart) m.pib = c.pibDollarsJoueDepart * e.macro.pibNominal / c.pibJoueDepart;
  const z = c.euro.find((p) => p.id === c.joue);
  if (z) {
    z.pib = e.macro.pibNominal;
    z.dette = e.finances.detteRatio;
    z.solde = -e.finances.deficitRatio;
  }
}

/**
 * Fait évoluer les autres pays d'un trimestre, puis synchronise le pays joué.
 * Chocs communs : demande mondiale (tous les pays) et variation de l'écart
 * de production de la zone euro (pays de l'euro).
 */
export function majClassements(e) {
  const c = e.classements;
  if (!c) return;
  const alea = creerAleatoire(c.graine);
  const annees = (e.tour - 1) / 4;
  const chocMonde = 0.6 * ((e.monde?.croissanceDemandeMondiale ?? 2.8) - 2.8);
  const chocZE = 2 * ((e.monde?.ecartZE ?? 0) - c.ecartZEPrecedent); // variation de l'écart, en points de croissance annualisée
  c.ecartZEPrecedent = e.monde?.ecartZE ?? 0;

  for (const p of c.euro) {
    if (p.id === c.joue) continue;
    const surprise = chocMonde + chocZE + alea.normale(0, 1.2);
    const g = p.croissance + surprise;
    p.pib *= 1 + g / 400;
    // Le solde converge vers son niveau visé ; une conjoncture plus faible le dégrade (stabilisateurs automatiques)
    p.solde = borner(p.solde + 0.06 * (p.soldeVise - p.solde) + 0.08 * surprise / 4 + alea.normale(0, 0.08), -12, 8);
    p.dette = Math.max(0, p.dette / (1 + g / 400) - p.solde / 4);
  }
  const parIdEuro = Object.fromEntries(c.euro.map((p) => [p.id, p]));
  for (const p of c.monde) {
    if (p.id === c.joue) continue;
    if (p.change && parIdEuro[p.id]) { p.pib = parIdEuro[p.id].pib * p.change; continue; }
    const g = croissanceTendancielle(p, annees) + chocMonde + alea.normale(0, p.volatilite);
    p.pib *= 1 + g / 400;
  }
  c.graine = alea.etat();
  synchroniserPaysJoue(e);
  majCroissances(e);
  majDefense(e);
  const r = rangs(e);
  c.dernier = r;
  if (e.trimestre.t === 4 || e.tour === e.nbTours) c.historique.push({ trimestre: `T${e.trimestre.t} ${e.trimestre.annee}`, ...r });
}

/** Listes triées et rang des pays suivis (pays joué et France). */
export function classementsTries(e) {
  const c = e.classements;
  if (!c) return null;
  const monde = [...c.monde].sort((a, b) => b.pib - a.pib);
  const pibEuro = [...c.euro].sort((a, b) => b.pib - a.pib);
  const dette = [...c.euro].sort((a, b) => b.dette - a.dette);
  const deficit = [...c.euro].sort((a, b) => a.solde - b.solde);
  const defense = [...(c.defense ?? [])].sort((a, b) => b.montant - a.montant);
  return { monde, pibEuro, dette, deficit, defense };
}

/*
 * Comparatif international : chômage, R&D, natalité, dépenses sociales.
 * Les autres pays restent à leur dernière valeur connue (le jeu ne simule pas
 * leur marché du travail ni leur budget social). Le pays joué part de sa
 * valeur officielle, puis varie comme la mesure correspondante de la partie
 * (même variation relative) : on garde ainsi la définition internationale
 * (chômage au sens du BIT, dépenses sociales au sens de l'OCDE) même quand le
 * jeu suit une autre définition (chômage des inscrits en Allemagne, budget
 * fédéral seul aux États-Unis). La natalité n'est pas modélisée : elle reste
 * figée.
 */

/** Indicateurs du comparatif. 1 : le 1er a la plus petite valeur (chômage) ; −1 : la plus grande. */
export const INDICATEURS_COMPARATIF = { chomage: 1, rd: -1, natalite: -1, social: -1 };

/** Postes du budget comptés comme dépenses sociales. */
export const POSTES_SOCIAUX = ['retraites', 'protectionSociale', 'sante', 'travailEmploi'];

/** Dépenses sociales du budget du jeu (retraites, solidarité, santé, emploi), en % du PIB. */
export function partSocialeJeu(e) {
  if (!e.macro?.pibNominal) return null;
  const total = POSTES_SOCIAUX.reduce((s, id) => s + (e.budget?.[id]?.montant ?? 0), 0);
  return total / e.macro.pibNominal * 100;
}

/** Mesures de la partie que suit le pays joué dans le comparatif. */
function mesuresJeu(e) {
  return {
    chomage: e.macro?.chomage ?? null,
    rd: e.recherche?.effortPctPIB ?? e.statique?.stocksInitiaux?.recherche ?? null,
    social: partSocialeJeu(e),
  };
}

function initialiserComparatif(e, donnees) {
  const pays = donnees?.comparatif?.pays;
  if (!pays) return null;
  const valeurs = {};
  for (const [id, p] of Object.entries(pays)) {
    valeurs[id] = {};
    for (const k of Object.keys(INDICATEURS_COMPARATIF)) {
      const x = val(p[k]);
      valeurs[id][k] = Number.isFinite(x) ? x : null;
    }
  }
  return { valeurs, departJeu: mesuresJeu(e) };
}

/** Valeur d'un indicateur pour un pays (null : pas de donnée comparable). */
export function valeurComparatif(e, id, k) {
  const c = e.classements, cmp = c?.comparatif;
  const v = cmp?.valeurs?.[id]?.[k] ?? null;
  if (v === null || id !== c.joue || k === 'natalite') return v;
  const depart = cmp.departJeu?.[k], actuel = mesuresJeu(e)[k];
  return depart > 0 && Number.isFinite(actuel) ? v * actuel / depart : v;
}

/**
 * Comparatif trié : pour chaque indicateur et chaque groupe de pays (monde :
 * les 20 grandes économies ; euro : les 21 pays de l'euro), les pays classés
 * (le 1er en tête) et ceux sans donnée comparable.
 */
export function comparatifTries(e) {
  const c = e.classements;
  if (!c?.comparatif) return null;
  const res = {};
  for (const [k, sens] of Object.entries(INDICATEURS_COMPARATIF)) {
    res[k] = {};
    for (const [groupe, liste] of [['monde', c.monde], ['euro', c.euro]]) {
      const classes = [], absents = [];
      for (const p of liste) {
        const valeur = valeurComparatif(e, p.id, k);
        (valeur === null ? absents : classes).push({ id: p.id, nom: p.nom, drapeau: p.drapeau, valeur });
      }
      classes.sort((a, b) => sens * (a.valeur - b.valeur) || a.nom.localeCompare(b.nom, 'fr'));
      res[k][groupe] = { classes, absents };
    }
  }
  return res;
}

/** Rangs de tous les pays dans le comparatif : { indicateur: { groupe: { id: rang } } }. */
export function rangsComparatif(e) {
  const t = comparatifTries(e);
  if (!t) return null;
  return Object.fromEntries(Object.entries(t).map(([k, groupes]) => [k,
    Object.fromEntries(Object.entries(groupes).map(([g, { classes }]) => [g, Object.fromEntries(classes.map((p, i) => [p.id, i + 1]))]))]));
}

/** Rangs (1 = premier) d'un pays dans chaque classement. */
export function rangs(e, id = null) {
  const t = classementsTries(e);
  const cible = id ?? e.classements.joue;
  const rang = (liste) => { const i = liste.findIndex((p) => p.id === cible); return i < 0 ? null : i + 1; };
  return { monde: rang(t.monde), pibEuro: rang(t.pibEuro), dette: rang(t.dette), deficit: rang(t.deficit), defense: rang(t.defense) };
}
