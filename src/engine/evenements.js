/**
 * Moteur des événements : tirage en fin de trimestre, présentation au
 * joueur au trimestre suivant, application du choix retenu.
 */
import { EVENEMENTS_INSTITUTIONS } from '../data/evenementsInstitutions.js';
import { EVENEMENTS as BASE } from '../data/evenements.js';
import { GRANDS_EVENEMENTS } from '../data/grandsEvenements.js';
import { CRISES } from '../data/geopolitique.js';
import { PENURIES } from '../data/relocalisations.js';
import { CRISES_OPEX } from '../data/opex.js';
import { EVENEMENTS_MENACE, appliquerEffetsSecurite, enregistrerAttentat } from './terrorisme.js';
import { EVENEMENTS_GUERRE_ECO, appliquerEffetsGuerre } from './guerreEconomique.js';
import { EVENEMENTS_SOUVERAINETE, appliquerEffetsSouverainete } from './souverainete.js';
import { EVENEMENTS_TOURISME_INVESTISSEMENT } from '../data/reformesTourismeInvestissement.js';
import { EVENEMENTS_COMPETITIVITE } from '../data/reformesCompetitivite.js';
import { EVENEMENTS_TRAVAIL_SANTE_EUROPE } from '../data/reformesTravailSanteEurope.js';
import { EVENEMENTS_MATIERES, appliquerEffetsMatieres, appliquerLiensMatieres, CLES_EFFETS_MATIERES } from './matieres.js';
import { EVENEMENTS_COMMERCE_CATALOGUE, appliquerEffetsCommerce, appliquerLiensCommerce, CLES_EFFETS_COMMERCE } from './commerceDetail.js';
import { EVENEMENTS_DEFIS } from '../data/reformesDefis.js';
import { EVENEMENTS_CONGRES } from '../data/evenementsCongres.js';
import { DOSSIERS_PAR_PAYS } from '../data/dossiersPays.js';
import { appliquerEffetsCongres } from './politique.js';

/** Catalogue complet : événements aléatoires, dossiers d'entreprises et grands rendez-vous à date fixe. */
export const EVENEMENTS = [...BASE, ...GRANDS_EVENEMENTS, ...CRISES, ...PENURIES, ...EVENEMENTS_INSTITUTIONS, ...CRISES_OPEX, ...EVENEMENTS_MENACE, ...EVENEMENTS_GUERRE_ECO, ...EVENEMENTS_SOUVERAINETE, ...EVENEMENTS_TOURISME_INVESTISSEMENT, ...EVENEMENTS_COMPETITIVITE, ...EVENEMENTS_TRAVAIL_SANTE_EUROPE, ...EVENEMENTS_MATIERES, ...EVENEMENTS_COMMERCE_CATALOGUE, ...EVENEMENTS_DEFIS, ...EVENEMENTS_CONGRES];
import { appliquerChocs } from './social.js';
import { trouverReforme } from './reformes.js';
import { borner } from '../model/outils.js';
import { libelleTrimestre, trimestreDuTour, trimestreSuivant } from './calendrier.js';
import { appliquerEffetsEntreprise } from './entreprises.js';
import { engagerForces, appliquerTensions } from './opex.js';

/** Versions américaines et allemandes des dossiers communs, déjà assemblées. */
const versions = new Map();
/** Dossier tel qu'un pays le reçoit : les dossiers communs ont leur version américaine et allemande (src/data/dossiersPays.js). */
function versionDuPays(ev, pays) {
  const propre = DOSSIERS_PAR_PAYS[pays]?.[ev.id];
  if (!propre) return ev;
  const cle = `${pays}:${ev.id}`;
  if (!versions.has(cle)) versions.set(cle, { ...ev, ...propre });
  return versions.get(cle);
}
/** Définition d'un dossier dans le pays du joueur (undefined si l'identifiant est inconnu). */
export function trouverDossier(id, pays) {
  const ev = EVENEMENTS.find((x) => x.id === id);
  return ev && versionDuPays(ev, pays);
}

/** Rendez-vous annuels reconduits : années au bout desquelles la question est de nouveau posée (par défaut). */
export const ANNEES_RECONDUCTION = 5;

/** Évalue `fn` comme si la partie était `decalage` trimestres plus loin (second trimestre d'un tour semestriel). */
function auTrimestre(e, decalage, fn) {
  if (!decalage) return fn();
  const { trimestre, tour } = e;
  let t = trimestre;
  for (let i = 0; i < decalage; i++) t = trimestreSuivant(t);
  e.trimestre = t;
  e.tour = tour + decalage;
  try { return fn(); } finally { e.trimestre = trimestre; e.tour = tour; }
}

function conditionRemplie(ev, e) {
  try { return !!ev.condition(e); } catch { return false; }
}

const titreDe = (ev, e) => (typeof ev.titre === 'function' ? ev.titre(e) : ev.titre);

/**
 * Rendez-vous annuel reconduit (sommet Choose France, sommet de l'OTAN...) :
 * le dernier choix appliqué et l'année où le joueur l'a arrêté (une
 * reconduction ne compte pas comme une décision).
 * @returns {null|{ id, choix, texte, tour, annee, revision }} revision : année où la question est reposée
 */
export function reconductionDe(e, id) {
  const def = trouverDossier(id, e.pays);
  if (!def?.reconduction) return null;
  const h = e.evenements?.historique ?? [];
  let dernier = null;
  let decision = null;
  for (let i = h.length - 1; i >= 0 && !decision; i--) {
    if (h[i].id !== id) continue;
    dernier ??= h[i];
    if (!h[i].reconduit) decision = h[i];
  }
  if (!dernier) return null;
  decision ??= dernier;
  const c = def.choix.find((x) => x.id === dernier.choix) ?? def.choix[0];
  const annee = trimestreDuTour(e, decision.tour).annee;
  return { id, choix: c.id, texte: c.texte, tour: decision.tour, annee, revision: annee + (def.reconduction.annees ?? ANNEES_RECONDUCTION) };
}

/** Le rendez-vous reprend-il le dernier choix sans le soumettre au joueur ? (null : il faut décider) */
function aReconduire(e, ev) {
  if (!ev.reconduction) return null;
  const r = reconductionDe(e, ev.id);
  if (!r) return null;
  if (e.tour - r.tour >= 4 * (ev.reconduction.annees ?? ANNEES_RECONDUCTION)) return null;
  if (ev.reconduction.redemander?.(e, r)) return null;
  return r;
}

/** Description d'un rendez-vous reconductible : rappelle le choix en vigueur et la règle de reconduction. */
function descriptionDe(ev, e) {
  const base = ev.description(e);
  if (!ev.reconduction) return base;
  const r = reconductionDe(e, ev.id);
  const nom = ev.reconduction.nom ?? 'rendez-vous';
  const annees = ev.reconduction.annees ?? ANNEES_RECONDUCTION;
  const avant = r ? `Votre choix de ${r.annee} (« ${r.texte} ») a été reconduit chaque année ; ${annees} ans plus tard, la question se pose de nouveau. ` : '';
  return `${avant}${base} Votre choix sera ensuite reconduit d'année en année sans nouvelle décision : vous pourrez en changer à chaque ${nom} (onglet Événements), et la question vous sera reposée dans ${annees} ans.`;
}

/**
 * Tire les événements du prochain tour (au plus `max`, plus les dossiers injectés par les autres modules).
 * Un tour semestriel couvre deux trimestres (`options.trimestres`) : un événement possible aux deux
 * trimestres a deux fois plus de chances de survenir ; un événement saisonnier (canicule de l'été,
 * sommet annuel...) n'en a qu'une, au trimestre où il peut se produire. Les rendez-vous annuels
 * reconductibles déjà tranchés reprennent le dernier choix sans occuper de place parmi les dossiers.
 */
export function genererEvenements(e, alea, frequence = 1, options = {}) {
  const deja = new Set(e.evenements.historique.map((h) => h.id));
  const candidats = EVENEMENTS.filter((ev) => (ev.pays === 'tous' || ev.pays.includes(e.pays)) && !(ev.unique && deja.has(ev.id))
    && !(e.g7 && ev.id.startsWith('g7_')) // les sommets du G7 relèvent du module de négociation
    && (!options.calendrierSeulement || ev.calendrier)).map((ev) => versionDuPays(ev, e.pays));
  const n = Math.max(1, options.trimestres ?? 1);
  const tires = [];
  for (const ev of candidats) {
    // Trimestres du tour où l'événement peut survenir ; les rendez-vous à date fixe du second
    // trimestre sont tirés à part, à leur date (evenementsDuSecondTrimestre)
    const quand = [];
    if (conditionRemplie(ev, e)) quand.push(0);
    if (n > 1 && !ev.calendrier && auTrimestre(e, 1, () => conditionRemplie(ev, e))) quand.push(1);
    if (!quand.length) continue;
    const decalage = quand[0];
    const p0 = auTrimestre(e, decalage, () => ev.probabilite(e));
    const p = p0 >= 1 ? 1 : Math.min(1, p0 * frequence * quand.length);
    if (alea.tirage(p)) tires.push({ ev, decalage });
  }
  // Les rendez-vous à date fixe et les événements certains passent en premier
  tires.sort((a, b) => (b.ev.calendrier ? 1 : 0) - (a.ev.calendrier ? 1 : 0) || b.ev.probabilite(e) - a.ev.probabilite(e));
  // Mode « ajouter » (second trimestre d'un tour semestriel) : les dossiers s'ajoutent à ceux déjà en attente
  const presents = new Set(options.ajouter ? [...e.evenements.enAttente, ...(e.evenements.reconduits ?? [])].map((x) => x.id) : []);
  const fiche = (ev, decalage) => auTrimestre(e, decalage, () => ({
    id: ev.id,
    titre: titreDe(ev, e),
    description: descriptionDe(ev, e),
    choix: ev.choix.map((c) => ({ id: c.id, texte: c.texte })),
    tour: e.tour,
    grandRendezVous: !!ev.calendrier,
  }));
  const aDecider = [];
  const reconduits = [];
  for (const { ev, decalage } of tires) {
    if (presents.has(ev.id)) continue;
    const r = auTrimestre(e, decalage, () => aReconduire(e, ev));
    if (!r) { aDecider.push({ ev, decalage }); continue; }
    reconduits.push(auTrimestre(e, decalage, () => ({
      id: ev.id, titre: titreDe(ev, e), description: ev.description(e),
      choix: ev.choix.map((c) => ({ id: c.id, texte: c.texte })), tour: e.tour,
      choixReconduit: r.choix, texteReconduit: r.texte, depuis: r.annee, revision: r.revision,
    })));
  }
  const nouveaux = aDecider.slice(0, options.max ?? 3).map(({ ev, decalage }) => fiche(ev, decalage));
  e.evenements.enAttente = options.ajouter ? [...e.evenements.enAttente, ...nouveaux] : nouveaux;
  e.evenements.reconduits = options.ajouter ? [...(e.evenements.reconduits ?? []), ...reconduits] : reconduits;
}

/** Applique les effets d'un choix. */
function appliquerEffets(e, eff, alea) {
  const r = { depensesExceptionnelles: 0, chocPIB: 0, cessions: 0 };
  if (eff.depensesExceptionnelles) r.depensesExceptionnelles += eff.depensesExceptionnelles;
  // Opérations sur le capital (dossiers d'entreprises) : acquisition = dette en plus, cession = dette en moins
  r.cessions += (eff.cession ?? 0) - (eff.acquisition ?? 0);
  appliquerEffetsEntreprise(e, eff);
  for (const d of eff.depensesTemporaires ?? []) e.depensesTemporaires.push({ ...d, fin: e.tour + d.duree });
  appliquerChocs(e, eff.chocs);
  if (eff.opinion) e.reformes.actives.push({ id: 'evenement', nom: 'Événement', diplomatique: true, opinion: { ...eff.opinion }, grief: {}, appliquee: true, tourAdoption: e.tour });
  // Seuls les partenaires suivis par le pays joué sont concernés (pas de relation avec soi-même)
  for (const [p, v] of Object.entries(eff.relations ?? {})) if (e.international.relations[p] !== undefined) e.international.relations[p] = borner(e.international.relations[p] + v, -100, 100);
  if (eff.influence) e.international.bonusInfluence += eff.influence;
  if (eff.instabilite) e.politique.chocInstabilite = (e.politique.chocInstabilite ?? 0) + eff.instabilite;
  if (eff.credibilite) e.finances.credibilite = borner(e.finances.credibilite + eff.credibilite, -1, 1);
  if (eff.chocPIB) r.chocPIB += eff.chocPIB;
  if (eff.chocTaux) e.finances.chocTaux = (e.finances.chocTaux ?? 0) + eff.chocTaux;
  if (eff.energie) e.monde.energie *= eff.energie;
  if (eff.coalition && e.politique.coalition) e.politique.coalition.choc = (e.politique.coalition.choc ?? 0) + eff.coalition;
  // Institutions (France) : sévérité du Conseil constitutionnel, entente entre l'Élysée et Matignon, article 16
  if (eff.institutions && e.institutions) {
    const ins = eff.institutions;
    if (ins.severiteCC) e.institutions.conseil.severite = borner(e.institutions.conseil.severite + ins.severiteCC, -0.3, 0.3);
    if (ins.entente) e.institutions.entente = borner(e.institutions.entente + ins.entente, 0, 100);
    if (ins.article16) e.institutions.article16 = { tour: e.tour };
  }
  if (eff.chocAfD) e.politique.chocAfD = (e.politique.chocAfD ?? 0) + eff.chocAfD;
  // Fierté nationale (grands événements) : choc de popularité dans tous les groupes
  if (eff.fierte) appliquerChocs(e, Object.fromEntries(Object.keys(e.social.groupes).map((g) => [g, eff.fierte])));
  // Engagements d'investissement (Choose France...)
  if (eff.engagement && e.entreprises) e.entreprises.engagements.push({ id: eff.engagement.id, montant: eff.engagement.montant, debut: e.tour, fin: e.tour + 8 });
  // Préparation d'un grand événement : les choix sont mémorisés pour le jour J
  if (eff.grandEvenement) {
    const { id, ...reste } = eff.grandEvenement;
    e.grandsEvenements ??= {};
    e.grandsEvenements[id] = { ...(e.grandsEvenements[id] ?? {}), ...reste };
  }
  // Opérations extérieures (France) : forces engagées, tension des théâtres
  if (eff.envoiForces) engagerForces(e, eff.envoiForces.operation, eff.envoiForces.unites);
  if (eff.tensions) appliquerTensions(e, eff.tensions);
  // Sécurité intérieure (France) : niveau de menace, renseignement, Sentinelle, état d'urgence, attentats
  if (eff.menace || eff.renseignement || eff.securite) appliquerEffetsSecurite(e, eff);
  if (eff.attentat) enregistrerAttentat(e, eff.attentat);
  // Guerre économique (France) : tension commerciale, mesures, trêve
  if (eff.tensionCommerciale || eff.mesureGuerre || eff.treve) appliquerEffetsGuerre(e, eff);
  // Souveraineté et puissance économique : aléas des plans, TVA « origine France »
  if (eff.plan || eff.tva || eff.fonds) appliquerEffetsSouverainete(e, eff);
  // Ressources (France) : chocs de marché, stocks stratégiques, fournisseurs, contrats
  if (CLES_EFFETS_MATIERES.some((k) => eff[k] !== undefined)) {
    const rm = appliquerEffetsMatieres(e, eff);
    r.depensesExceptionnelles += rm.depensesExceptionnelles;
    r.chocPIB += rm.chocPIB;
  }
  // Commerce extérieur (France) : chocs sur les échanges d'un secteur ou d'un partenaire, prix, recettes douanières
  if (CLES_EFFETS_COMMERCE.some((k) => eff[k] !== undefined)) appliquerEffetsCommerce(e, eff);
  // Texte envoyé par le Congrès (États-Unis) : les nouveaux taux d'impôt s'appliquent avec les décisions du tour (index.js)
  if (eff.congres) appliquerEffetsCongres(e, eff.congres);
  if (eff.impots) r.impots = eff.impots;
  if (eff.reduireGrief) {
    for (const ref of e.reformes.actives) if (ref.grief?.[eff.reduireGrief.groupe]) ref.grief[eff.reduireGrief.groupe] *= 1 - eff.reduireGrief.part;
  }
  if (eff.retirerReforme) {
    // Retire la réforme qui crée le plus de grief dans le groupe mobilisé
    const groupe = e.social.mobilisation?.groupe;
    const cible = e.reformes.actives.filter((x) => !x.diplomatique)
      .sort((a, b) => (b.grief?.[groupe] ?? 0) - (a.grief?.[groupe] ?? 0))[0];
    if (cible) {
      const def = trouverReforme(cible.id, e.pays);
      if (cible.appliquee && def?.annuler) def.annuler(e, cible.option);
      e.reformes.actives = e.reformes.actives.filter((x) => x !== cible);
      e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'reforme', texte: `Réforme retirée : ${cible.nom}.` });
    }
    if (e.social.mobilisation) e.social.mobilisation.trimestres = 0;
  }
  return r;
}

/**
 * Résout les événements en attente avec les choix du joueur (premier choix par défaut).
 * @returns {object} effets immédiats agrégés { depensesExceptionnelles, chocPIB }
 */
/**
 * États-Unis : signer, négocier ou refuser une loi du Congrès change les voix du
 * même tour. Pour la prévision des votes, seule la réaction des élus est appliquée
 * (à une copie). Sans réponse, c'est le premier choix qui vaut, comme à la validation.
 */
export function prevoirReactionsDuCongres(e, choix = {}) {
  for (const ev of e.evenements?.enAttente ?? []) {
    if (!ev.id.startsWith('congres_') || (ev.tour ?? e.tour) > e.tour) continue;
    const def = trouverDossier(ev.id, e.pays);
    const { congres } = (def?.choix.find((x) => x.id === choix[ev.id]) ?? def?.choix[0])?.effets(e) ?? {};
    if (congres) appliquerEffetsCongres(e, congres);
  }
}

export function resoudreEvenements(e, choix = {}, alea) {
  const total = { depensesExceptionnelles: 0, chocPIB: 0, cessions: 0 };
  // Un tour semestriel couvre deux trimestres : les dossiers du second trimestre attendent leur date
  const aSaDate = (ev) => (ev.tour ?? e.tour) <= e.tour;
  const plusTard = e.evenements.enAttente.filter((ev) => !aSaDate(ev));
  const reconduits = e.evenements.reconduits ?? [];
  const appliquer = (ev, def, c, reconduit) => {
    const eff = c.effets(e, alea) ?? {};
    const r = appliquerEffets(e, eff, alea);
    // Crises déjà présentes (Ormuz, mer Rouge, terres rares) : les marchés réagissent aussi
    const lien = appliquerLiensMatieres(e, ev.id, c.id);
    // … et les échanges (comptabilité par secteur et par partenaire)
    appliquerLiensCommerce(e, ev.id, c.id, ev.titre);
    total.depensesExceptionnelles += r.depensesExceptionnelles + lien.depensesExceptionnelles;
    total.chocPIB += r.chocPIB + lien.chocPIB;
    total.cessions += r.cessions;
    if (r.impots) total.impots = { ...total.impots, ...r.impots };
    e.evenements.historique.push({ id: ev.id, titre: ev.titre, choix: c.id, texteChoix: c.texte, tour: e.tour, ...(reconduit ? { reconduit: true } : {}) });
    e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'evenement', texte: `${ev.titre}${reconduit ? ' (choix reconduit)' : ''} — ${c.texte}. ${eff.texte ?? ''}`.trim() });
  };
  for (const ev of e.evenements.enAttente) {
    if (!aSaDate(ev)) continue;
    const def = trouverDossier(ev.id, e.pays);
    if (!def) continue;
    appliquer(ev, def, def.choix.find((x) => x.id === choix[ev.id]) ?? def.choix[0], false);
  }
  // Rendez-vous annuels reconduits : le dernier choix s'applique, sauf si le joueur en change
  for (const ev of reconduits) {
    if (!aSaDate(ev)) continue;
    const def = trouverDossier(ev.id, e.pays);
    if (!def) continue;
    const demande = def.choix.find((x) => x.id === choix[ev.id]);
    const c = demande ?? def.choix.find((x) => x.id === ev.choixReconduit) ?? def.choix[0];
    appliquer(ev, def, c, c.id === ev.choixReconduit);
  }
  e.evenements.enAttente = plusTard;
  if (reconduits.length) e.evenements.reconduits = reconduits.filter((ev) => !aSaDate(ev));
  return total;
}

/** Dépenses temporaires actives (Md€/an par poste), nettoyage des échues. */
export function depensesTemporairesActives(e) {
  e.depensesTemporaires = e.depensesTemporaires.filter((d) => e.tour < d.fin);
  const parPoste = {};
  for (const d of e.depensesTemporaires) {
    if ((d.debut ?? 0) > e.tour) continue; // dépense programmée pour plus tard (rattrapage après un étalement)
    parPoste[d.poste] = (parPoste[d.poste] ?? 0) + d.valeur * (e.macro.niveauPrix / 100);
  }
  return parPoste;
}
