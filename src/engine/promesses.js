/**
 * Feuille de route : signer des promesses, les suivre, les juger.
 *
 * On signe jusqu'à trois promesses à la fois, pour deux ans environ. Un « cap »
 * est un résultat chiffré, jugé à l'échéance. Une « ligne rouge » est une chose
 * à ne jamais faire, surveillée chaque trimestre et trahie au premier écart.
 *
 * La cible d'un cap part de ce que donnerait la politique en place, simulée
 * jusqu'à l'échéance sans nouvelle décision : promettre ce qui arriverait de
 * toute façon n'est pas une promesse.
 *
 * Tant que rien n'est signé, `e.promesses` n'existe pas et ce module ne fait rien.
 */
import { PROMESSES, HAUSSES_IMPOTS } from '../data/promesses.js';
import { SITES_EPR2 } from '../data/nucleaire.js';
import { IMPOTS } from '../model/impots.js';
import { borner } from '../model/outils.js';
import { enumeration, grandNombre, nombreTexte } from './accord.js';
import { compterTours, libelleTrimestre, rythmePartie, trimestreDuTour } from './calendrier.js';
import { calendrierEPR2 } from './electricite.js';
import { cohabitationJoueur } from './institutions.js';
import { apercuLancement } from './nucleaire.js';
import { MESURES } from './objectifs.js';
import { promesseEnCours, promessesEnCours } from './parole.js';
import { exigeVote, trouverReforme } from './reformes.js';
import { chocsImmediats } from './social.js';

export const MAX_PROMESSES = 3;
export const MAX_LIGNES = 2;
/** Trimestres au moins entre la signature et l'échéance. */
const DUREE_MIN = 3;
/** Une promesse se retire à moitié prix pendant la première année ; ensuite, il est trop tard. */
const TRIMESTRES_AVANT_ECHEANCE = 4;
/** Un cap manqué est « tenu en partie » si vous avez fait au moins la moitié du chemin (de la tendance à la cible). */
const TOLERANCE = 0.5;

/** Un cap audacieux rapporte (et coûte) davantage. */
export const NIVEAUX = [{ nom: 'Raisonnable', poids: 1 }, { nom: 'Audacieuse', poids: 1.6 }];

/**
 * Points de popularité dans un groupe très attaché à la promesse. Une parole
 * trahie pèse plus qu'une parole tenue, surtout pour une ligne rouge : on félicite
 * peu de ne pas avoir fait, on pardonne mal d'avoir fait ce qu'on excluait.
 */
const POINTS = { cap: { signee: 1, tenue: 4, trahie: -6, abandonnee: -3 }, ligne: { signee: 1, tenue: 3, trahie: -7, abandonnee: -3.5 } };
/** Crédibilité budgétaire (de −1 à 1), pour les promesses qui touchent aux comptes. */
const CREDIBILITE = { tenue: 0.05, trahie: -0.08, abandonnee: -0.04 };

export const NOMS_GROUPES = { jeunes: 'les jeunes', salaries: 'les salariés', fonctionnaires: 'les fonctionnaires', entrepreneurs: 'les entrepreneurs', agriculteurs: 'les agriculteurs', retraites: 'les retraités' };

const DEFINITIONS = Object.fromEntries(PROMESSES.map((d) => [d.id, d]));
export const definitionPromesse = (id) => DEFINITIONS[id];
const arrondi = (x, decimales = 0) => Math.round(x * 10 ** decimales) / 10 ** decimales;

// ======================================================================
// MESURES
// ======================================================================
/** Réacteurs lancés par le joueur en plus du programme voté, projets abandonnés exclus. */
const reacteursLances = (e) => (e.electricite?.nucleaire?.chantiers ?? []).filter((c) => c.statut !== 'abandonne').length;

const LIRE = {
  chomage: (e) => e.macro.chomage,
  pouvoirAchat: (e) => { const m = e.menages.filter((x) => ['smic', 'jeune'].includes(x.id)); return m.reduce((s, x) => s + (x.variationPct ?? 0), 0) / m.length; },
  deficit: (e) => e.finances.deficitRatio, // le chiffre affiché au tableau de bord
  dette: (e) => e.finances.detteRatio,
  defense: (e) => MESURES.defense(e),
  recherche: (e) => MESURES.effortRD(e),
  emissions: (e) => MESURES.emissions(e),
  commerce: (e) => e.commerce?.solde ?? 0,
  reacteurs: reacteursLances,
  textes: (e) => e.promesses?.textes ?? 0,
};

/** Valeur d'une promesse signée ; depuis le jour de la signature pour les mesures relatives. */
export const mesurePromesse = (e, p) => (LIRE[p.id] ? LIRE[p.id](e) - (p.base ?? 0) : null);

/** Valeur écrite avec son unité : « 7,5 % », « +0,8 % », « −58 Md€ ». */
export function valeurPromesse(id, x) {
  const d = DEFINITIONS[id];
  if (!d || !Number.isFinite(x)) return '–';
  const v = arrondi(x, d.decimales);
  return `${d.signe && v > 0 ? '+' : ''}${grandNombre(v, d.decimales)}${d.unite}`;
}

/** Ce que la simulation sans aléa ne voit pas (crises de l'énergie...), en moyenne, sur les trimestres qui restent. */
const derive = (e, id, tour) => (DEFINITIONS[id].derive?.[e.pays] ?? 0) * Math.max(0, tour - e.tour + 1);

const mieux = (sens, a, b) => (sens === '<=' ? a <= b : a >= b);
const atteint = (d, valeur, cible) => mieux(d.sens, arrondi(valeur, d.decimales), arrondi(cible, d.decimales));

/** Moyens de l'école et de l'hôpital, inflation et besoins de santé déduits (1 = la politique de départ). */
function credits(e, poste) {
  const l = e.budget[poste];
  return l ? l.montant / (l.montantInitial * (l.facteurBesoins ?? 1) * e.macro.niveauPrix / e.reference.niveauPrix) : 1;
}

/** « 62 ans et 9 mois ». */
export function ageTexte(age) {
  const ans = Math.floor(age + 1e-6);
  const mois = Math.round((age - ans) * 12);
  return mois ? `${ans} ans et ${mois} mois` : `${ans} ans`;
}

/** Âge de la retraite à ne pas dépasser : celui du jour en France, 67 ans ailleurs (hausse déjà votée). */
const plafondRetraite = (e) => (e.pays === 'france' ? e.retraites.ageLegal : 67);

// ======================================================================
// CATALOGUE
// ======================================================================
/** Échéance d'une promesse signée maintenant : la fin de l'année suivante, ou de celle d'après au second semestre. */
export function echeancePromesses(e) {
  const { annee, t } = e.trimestre;
  const fin = t <= 2 ? annee + 1 : annee + 2;
  const tour = Math.min(e.tour + (fin - annee) * 4 + (4 - t), e.nbTours);
  return { tour, annee: trimestreDuTour(e, tour).annee };
}

/** Pourquoi on ne peut pas signer maintenant (null si l'on peut). */
export function blocageSignature(e) {
  if (e.termine) return 'La partie est terminée.';
  if (e.promesses?.echeanceTour >= e.tour) return `Votre feuille de route court jusqu'à la fin de ${e.promesses.echeanceAnnee}.`;
  if (cohabitationJoueur(e)) return 'En cohabitation, c\'est Matignon qui gouverne : vous n\'avez pas les moyens de promettre.';
  if (echeancePromesses(e).tour - e.tour < DUREE_MIN) return 'La partie se termine trop tôt pour une nouvelle promesse.';
  return null;
}

/** Ce qui rend une promesse sans objet dans la situation du moment. */
const SANS_OBJET = {
  // La dette ne recule que si le déficit est déjà modeste : sinon, aucune cible honnête à deux ans
  dette: (e, fin) => fin.finances.deficitRatio > 3.5,
  commerce: (e) => !e.commerce,
  reacteurs: (e) => { const programme = calendrierEPR2(e); return SITES_EPR2.filter((s) => apercuLancement(e, e.electricite, s.id, programme).possible).length < 2; },
  sans493: (e) => !!e.politique.cohabitation && e.role === 'president',
  // Le recul de l'âge est déjà en marche, par votre propre réforme
  retraite: (e) => (e.pays === 'france' ? e.retraites.calendrier === 'libre' && e.retraites.ageCible > e.retraites.ageLegal : e.retraites.ageLegal > 67.01 || e.retraites.ageCible > 67.01),
  paixSociale: (e) => !!e.social.mobilisation,
  shutdown: (e) => !!e.politique.shutdown,
  schuldenbremse: (e) => e.statique.regles.nationale?.type !== 'schuldenbremse' || (e.reformes?.historique ?? []).some((r) => r.id === 'schuldenbremse_reforme'),
};

function cibles(d, pays, tendance) {
  if (d.cibles) return d.cibles[pays];
  const pas = 10 ** -d.decimales;
  const signe = d.sens === '<=' ? -1 : 1;
  const gains = d.gainsPct ? d.gainsPct[pays].map((x) => Math.abs(tendance) * x / 100) : d.gains[pays];
  // Toujours au moins un cran de mieux que la tendance, et un cran entre les deux niveaux
  const premier = arrondi(tendance, d.decimales) + signe * Math.max(pas, arrondi(gains[0], d.decimales));
  const second = arrondi(tendance, d.decimales) + signe * Math.max(2 * pas, arrondi(gains[1], d.decimales));
  return [arrondi(premier, d.decimales), arrondi(second, d.decimales)];
}

/**
 * Promesses que l'on peut signer aujourd'hui.
 * @param {(e, tour) => object} projeter simule la partie sans décision jusqu'à la fin de ce tour
 * @returns {{ possible, raison, echeance, propositions }}
 */
export function proposerPromesses(e, projeter) {
  const raison = blocageSignature(e);
  const echeance = echeancePromesses(e);
  if (raison) return { possible: false, raison, echeance, propositions: [] };
  const fin = projeter(e, echeance.tour);
  const propositions = PROMESSES
    .filter((d) => (!d.pays || d.pays.includes(e.pays)) && !SANS_OBJET[d.id]?.(e, fin))
    .map((d) => {
      const commun = {
        id: d.id, type: d.type, domaine: d.domaine, icone: d.icone, theme: d.theme, groupes: d.groupes, leviers: d.leviers,
        precedent: d.precedents[e.pays] ?? d.precedents.defaut,
      };
      if (d.type === 'ligne') {
        const c = d.id === 'retraite' && e.pays !== 'france' ? 67 : null;
        return { ...commun, poids: d.poids, titre: d.titre(c), slogan: d.slogan(c), interdit: d.interdit, contrepartie: d.contreparties?.[e.pays] ?? d.contrepartie };
      }
      const depart = d.relatif ? 0 : LIRE[d.id](e);
      const tendance = (d.relatif ? LIRE[d.id](fin) - LIRE[d.id](e) : LIRE[d.id](fin)) + derive(e, d.id, echeance.tour);
      return {
        ...commun, sens: d.sens, nomMesure: d.nomMesure, savoir: d.savoirs?.[e.pays] ?? d.savoir, depart, tendance,
        niveaux: cibles(d, e.pays, tendance).map((cible, i) => ({ ...NIVEAUX[i], niveau: i, cible, titre: d.titre(cible, depart), slogan: d.slogan(cible, depart) })),
      };
    });
  return { possible: true, raison: null, echeance, propositions };
}

// ======================================================================
// SIGNATURE, RETRAIT, RENONCEMENT
// ======================================================================
/** Ce qu'il faut garder du jour de la signature pour juger une ligne rouge. */
function referenceLigne(e, id) {
  if (id === 'impots') return { taux: Object.fromEntries(Object.entries(e.impots).filter(([, c]) => c.tauxRef !== null).map(([k, c]) => [k, c.taux])) };
  if (id === 'ecole') return { education: credits(e, 'education'), sante: credits(e, 'sante') };
  if (id === 'retraite') return { plafond: plafondRetraite(e) };
  if (id === 'schuldenbremse') return { depassements: e.finances.depassementsSchuldenbremse ?? 0 };
  return null;
}

/**
 * Signe une feuille de route. L'annonce est faite au tour suivant : d'ici là,
 * dechirerPromesses() l'annule sans frais.
 * @param {Array<{ id, niveau? }>} choix
 */
export function signerPromesses(etat, choix, projeter) {
  const offre = proposerPromesses(etat, projeter);
  if (!offre.possible) return etat;
  const e = structuredClone(etat);
  const signees = [];
  for (const c of choix ?? []) {
    const o = offre.propositions.find((x) => x.id === c.id);
    if (!o || signees.length >= MAX_PROMESSES || signees.some((x) => x.id === o.id)) continue;
    if (o.type === 'ligne' && signees.filter((x) => x.type === 'ligne').length >= MAX_LIGNES) continue;
    const niveau = o.type === 'cap' ? o.niveaux[c.niveau === 1 ? 1 : 0] : null;
    const d = DEFINITIONS[o.id];
    signees.push({
      id: o.id, type: o.type, statut: 'en_cours', titre: (niveau ?? o).titre, slogan: (niveau ?? o).slogan, poids: niveau?.poids ?? o.poids,
      signeTour: e.tour, signeLe: libelleTrimestre(e.trimestre), echeanceTour: offre.echeance.tour, echeanceAnnee: offre.echeance.annee, annoncee: false,
      ...(niveau ? { niveau: niveau.niveau, cible: niveau.cible, depart: o.depart, tendance: o.tendance, base: d.relatif ? LIRE[o.id](e) : 0 } : { reference: referenceLigne(e, o.id) }),
    });
  }
  if (!signees.length) return etat;
  e.promesses = { textes: 0, ...e.promesses, liste: [...(e.promesses?.liste ?? []), ...signees], echeanceTour: offre.echeance.tour, echeanceAnnee: offre.echeance.annee };
  return e;
}

/** Vrai tant que la feuille de route n'a pas été rendue publique (le tour n'est pas joué). */
export const peutDechirer = (e) => (e.promesses?.liste ?? []).some((p) => !p.annoncee);

/** Reprend une feuille de route signée pendant ce tour, sans conséquence. */
export function dechirerPromesses(etat) {
  if (!peutDechirer(etat)) return etat;
  const e = structuredClone(etat);
  const liste = e.promesses.liste.filter((p) => p.annoncee);
  if (!liste.length) { delete e.promesses; return e; }
  e.promesses.liste = liste;
  e.promesses.echeanceTour = Math.max(...liste.map((p) => p.echeanceTour));
  e.promesses.echeanceAnnee = Math.max(...liste.map((p) => p.echeanceAnnee));
  return e;
}

/** Renoncer publiquement coûte deux fois moins que trahir, mais seulement la première année. */
export const peutRenoncer = (e, p) => p.statut === 'en_cours' && p.annoncee && !e.termine && e.tour + TRIMESTRES_AVANT_ECHEANCE <= p.echeanceTour;

export function renoncerPromesse(etat, id) {
  const p0 = promesseEnCours(etat, id);
  if (!p0 || !peutRenoncer(etat, p0)) return etat;
  const e = structuredClone(etat);
  conclure(e, promesseEnCours(e, id), 'abandonnee', 'Vous y avez renoncé publiquement.');
  return e;
}

// ======================================================================
// SUIVI TRIMESTRIEL
// ======================================================================
/** Points gagnés ou perdus par groupe selon l'issue. */
export function effetsPromesse(p, issue) {
  const base = POINTS[p.type][issue];
  if (!base) return {};
  return Object.fromEntries(Object.entries(DEFINITIONS[p.id].groupes).map(([g, coef]) => [g, arrondi(base * coef * (issue === 'signee' ? 1 : p.poids), 1)]));
}

const TEXTES_ISSUE = {
  tenue: 'Promesse tenue', partielle: 'Promesse tenue en partie', trahie: 'Promesse non tenue', abandonnee: 'Promesse abandonnée', caduque: 'Promesse sans objet',
};
export const libelleIssue = (p) => (p.type === 'ligne' && p.statut === 'trahie' ? 'Ligne rouge franchie' : TEXTES_ISSUE[p.statut] ?? 'En cours');

function conclure(e, p, statut, motif = null) {
  p.statut = statut;
  p.finTour = e.tour;
  p.finLe = libelleTrimestre(e.trimestre);
  p.motif = motif;
  if (p.type === 'cap') p.valeur = mesurePromesse(e, p);
  const effets = effetsPromesse(p, statut);
  chocsImmediats(e, effets);
  if (DEFINITIONS[p.id].finances && CREDIBILITE[statut]) e.finances.credibilite = borner(e.finances.credibilite + CREDIBILITE[statut] * p.poids, -1, 1);
  e.journal.push({ tour: e.tour, trimestre: p.finLe, type: 'promesse', texte: `${libelleIssue(p)} : « ${p.slogan} »${motif ? ` ${motif}` : ''}` });
  (e.resultatsTour ??= {}).promesses = [...(e.resultatsTour.promesses ?? []), { id: p.id, type: p.type, statut, signeTour: p.signeTour, effets }];
}

/** Début du trimestre : la feuille de route signée est rendue publique ; en cohabitation, elle n'a plus d'objet. */
export function annoncerPromesses(e) {
  if (!e.promesses) return;
  if (cohabitationJoueur(e)) {
    for (const p of promessesEnCours(e)) { p.annoncee = true; conclure(e, p, 'caduque', 'Le Gouvernement a changé de mains : vous n\'avez plus les moyens de la tenir.'); }
    return;
  }
  const nouvelles = e.promesses.liste.filter((p) => !p.annoncee);
  if (!nouvelles.length) return;
  for (const p of nouvelles) {
    p.annoncee = true;
    const effets = effetsPromesse(p, 'signee');
    chocsImmediats(e, effets);
    (e.resultatsTour.promesses ??= []).push({ id: p.id, type: p.type, statut: 'signee', signeTour: p.signeTour, effets });
  }
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'promesse', texte: `Feuille de route signée, à juger fin ${nouvelles[0].echeanceAnnee} : ${nouvelles.map((p) => `« ${p.slogan} »`).join(' ')}` });
}

/** Un impôt dépasse-t-il son niveau du jour de la signature (hausses déjà prévues par la loi exclues) ? */
function hausseTaux(e, avant, p, seuls = null) {
  for (const [id, c] of Object.entries(e.impots)) {
    if (c.tauxRef === null || (seuls && !seuls.includes(id))) continue;
    const plafond = Math.max(p.reference.taux[id] ?? c.taux, avant.impots[id]?.taux ?? c.taux);
    if (c.taux > plafond + 1e-6) return texteHausse(id, c.taux, plafond);
  }
  return null;
}
const NOMS_IMPOTS = {
  tva: ['la TVA', 0], impotRevenu: ['le barème de l\'impôt sur le revenu', 0], impotSocietes: ['l\'impôt sur les sociétés', 0], csg: ['la CSG', 0], cotisations: ['les cotisations sociales', 1],
  accisesEnergie: ['les taxes sur l\'énergie', 1], droitsSuccession: ['les droits de succession', 1], droitsDouane: ['les droits de douane', 1],
};
function texteHausse(id, taux, plafond) {
  const [nom, pluriel] = NOMS_IMPOTS[id] ?? [IMPOTS[id].nom, 0];
  const Nom = nom.replace(/^./, (x) => x.toUpperCase());
  const taux1 = (x) => nombreTexte(x, Number.isInteger(arrondi(x, 1)) ? 0 : 1);
  if (IMPOTS[id].unite === '%') return `${Nom} ${pluriel ? 'passent' : 'passe'} de ${taux1(plafond)} à ${taux1(taux)} %.`;
  return `${Nom} ${pluriel ? 'augmentent' : 'augmente'} de ${nombreTexte((taux / plafond - 1) * 100, 0)} %.`;
}

/** Une réforme qui crée ou alourdit un prélèvement (voir HAUSSES_IMPOTS). */
export function reformeHausseImpot(pays, id, option) {
  const h = HAUSSES_IMPOTS[id];
  if (!h) return false;
  if (h === true) return true;
  return Array.isArray(h) ? h.includes(option) : h.pays.includes(pays);
}

/**
 * Lignes rouges : pour chacune, la phrase qui dit pourquoi elle est franchie,
 * ou null. `moment` : 'decisions' (décisions prises, avant tout le reste) ou
 * 'fin' (budget voté, trimestre terminé).
 */
const LIGNES = {
  sans493(e) {
    const m = (e.politique.motions ?? []).find((x) => x.tour === e.tour && x.article === '49.3');
    if (m) return m.texte.startsWith('Budget') ? `Le 49.3 a été engagé sur le ${m.texte.replace(/^B/, 'b')}.` : 'Le 49.3 a été engagé sur un projet de loi.';
    return e.resultatsTour.budget?.procedure === 'ordonnances' && e.resultatsTour.budget.pour <= e.resultatsTour.budget.contre ? 'Le budget est passé par ordonnances.' : null;
  },
  impots(e, p, avant, moment) {
    // En fin de trimestre, seul le compromis budgétaire a pu relever un impôt (droits de succession)
    if (moment === 'fin') return hausseTaux(e, avant, p, ['droitsSuccession']);
    const r = e.resultatsTour.reformes.find((x) => !x.erreur && reformeHausseImpot(e.pays, x.id, x.option));
    return r ? `Réforme adoptée : « ${trouverReforme(r.id, e.pays)?.nom} ».` : hausseTaux(e, avant, p);
  },
  ecole(e, p, avant, moment) {
    if (moment !== 'fin') return null;
    for (const [poste, nom] of [['education', 'L\'éducation'], ['sante', 'La santé']]) {
      const perte = (1 - credits(e, poste) / p.reference[poste]) * 100;
      if (perte > 2) return `${nom} a perdu ${nombreTexte(perte)} % de ses moyens, inflation déduite.`;
    }
    return null;
  },
  retraite: (e, p) => (e.retraites.ageLegal > p.reference.plafond + 0.01 ? `L'âge de la retraite atteint ${ageTexte(e.retraites.ageLegal)}.` : null),
  paixSociale: (e) => (e.social.mobilisation?.debut === e.tour ? `${NOMS_GROUPES[e.social.mobilisation.groupe].replace(/^l/, 'L')} sont dans la rue : grèves et blocages.` : null),
  shutdown: (e) => (e.politique.shutdown?.debut === e.tour ? 'Faute d\'accord au Congrès, l\'administration fédérale a fermé.' : null),
  schuldenbremse(e, p) {
    if (e.resultatsTour.reformes.some((x) => !x.erreur && x.id === 'schuldenbremse_reforme')) return 'Vous avez réformé la règle elle-même.';
    return (e.finances.depassementsSchuldenbremse ?? 0) > p.reference.depassements ? `La règle a été dépassée en ${e.trimestre.annee}.` : null;
  },
};
/** Lignes qui dépendent de la vie politique ou de la rue : elles ne se vérifient pas dans une simulation d'aperçu. */
const LIGNES_POLITIQUES = ['sans493', 'paixSociale', 'shutdown'];

/** Une loi votée sans passage en force (ou un référendum gagné) compte pour la promesse « lois votées ». */
export function compterLoi(e, { adoptee }) {
  if (e.promesses && adoptee) e.promesses.textes = (e.promesses.textes ?? 0) + 1;
}

/** Lignes rouges franchies à ce stade du trimestre. */
export function surveillerLignes(e, avant, moment, { simulation = false } = {}) {
  if (!e.promesses) return;
  for (const p of promessesEnCours(e)) {
    if (p.type !== 'ligne' || (simulation && LIGNES_POLITIQUES.includes(p.id))) continue;
    const motif = LIGNES[p.id](e, p, avant, moment);
    if (motif) conclure(e, p, 'trahie', motif);
  }
}

/** Échéance : le verdict des caps, ou celui des lignes rouges restées intactes. */
export function jugerPromesses(e, type) {
  if (!e.promesses) return;
  for (const p of promessesEnCours(e)) {
    if (p.type !== type || e.tour < p.echeanceTour) continue;
    if (type === 'ligne') { conclure(e, p, 'tenue'); continue; }
    const d = DEFINITIONS[p.id];
    const valeur = mesurePromesse(e, p);
    const manque = Math.abs(valeur - p.cible) / Math.max(1e-6, Math.abs(p.cible - (d.entier ? 0 : p.tendance)));
    const statut = atteint(d, valeur, p.cible) ? 'tenue' : manque <= TOLERANCE ? 'partielle' : 'trahie';
    conclure(e, p, statut, `${d.nomMesure} : ${d.entier ? `${Math.round(valeur)} sur ${p.cible}` : `${valeurPromesse(p.id, valeur)} pour une promesse de ${valeurPromesse(p.id, p.cible)}`}.`);
  }
}

// ======================================================================
// SUIVI POUR L'INTERFACE
// ======================================================================
/** Risque social au-delà duquel un mouvement peut éclater (voir social.js). */
export const SEUIL_MOUVEMENT = 55;
/** Groupe le plus près de se mettre en grève. */
export function groupeLePlusTendu(e) {
  const [id, g] = Object.entries(e.social.groupes).sort((a, b) => b[1].risque - a[1].risque)[0];
  return { id, nom: NOMS_GROUPES[id], risque: g.risque };
}

/**
 * Où en est chaque promesse de la feuille de route en cours : la valeur du
 * jour, celle de l'échéance « à ce rythme » (avec les décisions en
 * préparation), et ce qui menace les lignes rouges.
 * @param {(e, tour, decisions) => object} projeter
 */
export function suivrePromesses(e, projeter, decisions = {}) {
  if (!e.promesses || e.termine) return null;
  // La feuille de route reste affichée jusqu'à son échéance, promesses déjà jugées comprises
  const feuille = e.promesses.liste.filter((p) => p.echeanceTour === e.promesses.echeanceTour);
  if (e.promesses.echeanceTour < e.tour) return null;
  const actives = feuille.some((p) => p.statut === 'en_cours');
  const fin = actives ? projeter(e, e.promesses.echeanceTour, decisions) : e;
  const trimestres = e.promesses.echeanceTour - e.tour + 1;
  const tours = compterTours(e.trimestre, trimestres, rythmePartie(e));
  return {
    echeanceTour: e.promesses.echeanceTour, echeanceAnnee: e.promesses.echeanceAnnee, trimestres, tours,
    dechirable: peutDechirer(e),
    promesses: feuille.map((p) => {
      const d = DEFINITIONS[p.id];
      const commun = { ...p, domaine: d.domaine, icone: d.icone, theme: d.theme, leviers: d.leviers, groupes: d.groupes, renoncable: peutRenoncer(e, p) };
      if (p.statut !== 'en_cours') return commun;
      const prevue = fin.promesses.liste.find((x) => x.id === p.id && x.signeTour === p.signeTour);
      if (p.type === 'cap') {
        const valeur = mesurePromesse(e, p);
        const projection = (prevue.statut === 'en_cours' ? mesurePromesse(fin, p) : prevue.valeur) + derive(e, p.id, p.echeanceTour);
        const cap = { ...commun, sens: d.sens, nomMesure: d.nomMesure, entier: !!d.entier, valeur, projection };
        if (d.entier) {
          // Des unités à faire une par une : on compare ce qui reste à faire au temps qui reste, pas à une pente
          const manque = p.cible - Math.max(valeur, projection);
          return { ...cap, manque: Math.max(0, manque), allure: manque <= 0 ? 'bonne' : d.unParTour && manque > tours ? 'loin' : 'juste' };
        }
        const reste = atteint(d, projection, p.cible) ? 0 : Math.abs(projection - p.cible) / Math.max(1e-6, Math.abs(p.cible - p.tendance));
        return { ...cap, allure: reste === 0 ? 'bonne' : reste <= TOLERANCE ? 'juste' : 'loin' };
      }
      const alerte = prevue.statut === 'trahie' ? { quand: prevue.finTour <= e.tour + 1 ? 'maintenant' : prevue.finLe, texte: prevue.motif } : null;
      return { ...commun, interdit: d.interdit, contrepartie: d.contreparties?.[e.pays] ?? d.contrepartie, alerte, allure: alerte ? 'loin' : 'bonne' };
    }),
  };
}

/**
 * Lignes rouges que ce tour va franchir, à dire avant de valider.
 * `apres` : la partie simulée d'un tour avec les décisions ; `prevision` :
 * pointage des votes (previsionPolitique) s'il est connu.
 */
export function rupturesPrevues(e, decisions, apres, { voteBudget = false } = {}) {
  if (!e.promesses) return [];
  const ruptures = [];
  for (const p of promessesEnCours(e)) {
    if (p.type !== 'ligne') continue;
    const s = apres.promesses.liste.find((x) => x.id === p.id && x.signeTour === p.signeTour);
    if (s?.statut === 'trahie') ruptures.push({ id: p.id, slogan: p.slogan, motif: s.motif, certaine: true });
    else if (p.id === 'sans493') {
      const loi = (decisions.reformes ?? []).some((r) => exigeVote(e, trouverReforme(r.id, e.pays)));
      if (loi && decisions.procedureReformes === '49.3') ruptures.push({ id: p.id, slogan: p.slogan, motif: 'Vous avez prévu d\'engager le 49.3 si le projet de loi est rejeté.', certaine: false });
      else if (voteBudget && ['49.3', 'ordonnances'].includes(decisions.procedureBudget)) ruptures.push({ id: p.id, slogan: p.slogan, motif: `Vous avez prévu ${decisions.procedureBudget === '49.3' ? 'd\'engager le 49.3' : 'de passer par ordonnances'} si le budget est rejeté.`, certaine: false });
    } else if (p.id === 'impots' && voteBudget && decisions.procedureBudget === 'compromis' && e.impots.droitsSuccession && e.impots.droitsSuccession.taux < e.impots.droitsSuccession.bornes[1]) {
      ruptures.push({ id: p.id, slogan: p.slogan, motif: 'Le compromis sur le budget relève les droits de succession de 10 %.', certaine: false });
    }
  }
  return ruptures.map((r) => {
    const p = promesseEnCours(e, r.id);
    return { ...r, effets: effetsPromesse(p, 'trahie'), renoncable: peutRenoncer(e, p) };
  });
}

/** Les groupes gagnés ou perdus, en une phrase : « les jeunes et les salariés ». */
export const groupesTexte = (effets) => enumeration(Object.keys(effets).map((g) => NOMS_GROUPES[g] ?? g));
