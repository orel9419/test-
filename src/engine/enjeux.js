/**
 * Enjeux d'un dossier : ce que chaque choix change, lu dans les effets réels
 * du choix (les mêmes que ceux que le moteur appliquera), puis l'avis des
 * conseillers, qui jugent chacun selon leur domaine. Rien n'est inventé pour
 * l'affichage : si le budget et l'opinion ne recommandent pas le même choix,
 * c'est que les effets du choix les opposent.
 *
 * Module en lecture seule : la partie n'est jamais modifiée (les effets sont
 * évalués sur une copie, avec un aléa séparé).
 */
import { trouverDossier } from './evenements.js';
import { creerAleatoire } from './aleatoire.js';
import { DOMAINES_EVENEMENTS, PREFIXES_EVENEMENTS } from '../data/cabinet.js';
import { normaliserMode } from '../model/parametres.js';
import { partiAdverse, partiPresident } from './camps.js';

/** Capitales et noms courts des partenaires, pour les étiquettes et les phrases. */
export const CAPITALES = {
  ue: 'Bruxelles', allemagne: 'Berlin', france: 'Paris', etatsUnis: 'Washington', chine: 'Pékin', royaumeUni: 'Londres', italie: 'Rome', espagne: 'Madrid',
  pologne: 'Varsovie', frugaux: 'Pays « frugaux »', ukraine: 'Kiev', golfe: 'Pays du Golfe', norvege: 'Oslo', mercosur: 'Mercosur', afrique: 'Afrique',
  inde: 'New Delhi', canada: 'Ottawa', mexique: 'Mexico', japon: 'Tokyo',
};
/** Partenaires désignés par un groupe : la phrase se met au pluriel. */
const PLURIELS = { frugaux: 'Les pays « frugaux »', golfe: 'Les pays du Golfe', mercosur: 'Les pays du Mercosur', afrique: 'Nos partenaires africains' };

export const NOMS_GROUPES = { jeunes: 'jeunes', salaries: 'salariés', fonctionnaires: 'fonctionnaires', entrepreneurs: 'entrepreneurs', agriculteurs: 'agriculteurs', retraites: 'retraités' };
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const somme = (o) => Object.values(o ?? {}).reduce((s, x) => s + (Number(x) || 0), 0);
const ajouter = (cible, source, facteur = 1) => { for (const [k, v] of Object.entries(source ?? {})) cible[k] = (cible[k] ?? 0) + (Number(v) || 0) * facteur; return cible; };

/** Effets d'un choix ramenés à des grandeurs comparables d'un choix à l'autre. */
function mesurer(e, eff, impotsAvant, impotsApres) {
  const groupes = {};
  ajouter(groupes, eff.opinion);
  ajouter(groupes, eff.chocs);
  if (eff.fierte) for (const g of Object.keys(e.social.groupes)) groupes[g] = (groupes[g] ?? 0) + eff.fierte;
  const v = {
    cout: (eff.depensesExceptionnelles ?? 0) + (eff.depensesTemporaires ?? []).reduce((s, d) => s + d.valeur * d.duree / 4, 0),
    dette: (eff.acquisition ?? 0) - (eff.cession ?? 0),
    pib: eff.chocPIB ?? 0,
    credibilite: eff.credibilite ?? 0,
    taux: eff.chocTaux ?? 0,
    prix: eff.chocPrix ?? 0,
    energie: eff.energie ? eff.energie - 1 : 0,
    climat: eff.climatAffaires ?? 0,
    exportations: (eff.exportations ?? 0) + (eff.commerce ?? []).reduce((s, c) => s + (c.flux === 'm' ? -1 : 1) * (c.valeur ?? 0) * 0.5, 0),
    souverainete: eff.souverainete ?? 0,
    entreprise: (eff.entreprise?.sante ?? 0) + (eff.entreprise?.emplois ?? 0),
    ressources: somme(eff.stocksMatieres) - 40 * somme(eff.dependanceMetaux) + (eff.appro ? 4 : 0),
    influence: eff.influence ?? 0,
    tensions: somme(eff.tensionCommerciale) + somme(eff.tensions),
    instabilite: eff.instabilite ?? 0,
    coalition: eff.coalition ?? 0,
    menace: typeof eff.menace === 'number' ? eff.menace : 0,
    protection: (eff.renseignement ?? 0) * 2 + (eff.securite?.sentinelle ?? 0) / 4000,
    forces: eff.envoiForces?.unites?.length ?? 0,
    retrait: eff.retirerReforme ? 1 : 0,
    promis: eff.engagement?.montant ?? 0,
    juge: eff.institutions?.severiteCC ?? 0,
    entente: eff.institutions?.entente ?? 0,
    riposte: eff.mesureGuerre ? 1 : 0,
    amorti: eff.amortissement ? 1 - (eff.amortissement.valeur ?? 1) : 0,
    // États-Unis : humeur du camp du président et de l'autre parti après sa réponse à une loi du Congrès
    camp: eff.congres?.groupes[partiPresident(e).id] ?? 0,
    adverse: eff.congres?.groupes[partiAdverse(e).id] ?? 0,
    plan: eff.plan ? (eff.plan.efficacite ?? 0) + (eff.plan.capacite ? eff.plan.capacite - 1 : 0) + (eff.plan.retard ? -0.1 : 0) : 0,
    groupes,
    relations: {},
    griefs: eff.reduireGrief ? { [eff.reduireGrief.groupe]: eff.reduireGrief.part } : {},
    impots: {},
  };
  // Seuls comptent les partenaires suivis par le pays joué, comme dans le moteur
  for (const [p, x] of Object.entries(eff.relations ?? {})) if (e.international.relations[p] !== undefined) v.relations[p] = x;
  for (const [id, taux] of Object.entries(eff.impots ?? {})) if (e.impots[id] && taux !== e.impots[id].taux) v.impots[id] = taux - e.impots[id].taux;
  for (const id of Object.keys(impotsAvant)) if (Math.abs((impotsApres[id] ?? 0) - impotsAvant[id]) > 1e-9) v.impots[id] = impotsApres[id] - impotsAvant[id];
  return v;
}

/** Moyenne de plusieurs mesures (choix dont l'issue dépend du hasard). */
function moyenne(liste) {
  if (liste.length === 1) return liste[0];
  const r = {};
  for (const k of Object.keys(liste[0])) {
    if (typeof liste[0][k] === 'object') {
      r[k] = {};
      for (const x of liste) ajouter(r[k], x[k], 1 / liste.length);
    } else r[k] = liste.reduce((s, x) => s + x[k], 0) / liste.length;
  }
  return r;
}

const tauxImpots = (e) => Object.fromEntries(Object.entries(e.impots ?? {}).map(([id, x]) => [id, x.taux]));

/** Évalue un choix sur une copie de la partie ; huit tirages quand son issue dépend du hasard. */
function evaluer(partie, choix) {
  const mesures = [];
  let hasard = false;
  for (let k = 0; k < 8; k++) {
    const e = structuredClone(partie);
    const base = creerAleatoire(1009 * (k + 1) + (partie.graine ?? 0) % 997);
    let appels = 0;
    const alea = Object.fromEntries(Object.entries(base).map(([nom, f]) => [nom, (...a) => { appels += 1; return f(...a); }]));
    const avant = tauxImpots(e);
    let eff = {};
    try { eff = choix.effets(e, alea) ?? {}; } catch { eff = {}; }
    mesures.push(mesurer(partie, eff, avant, tauxImpots(e)));
    if (!appels) break; // issue certaine : un seul tirage suffit
    hasard = true;
  }
  const v = moyenne(mesures);
  v.hasard = hasard;
  const poids = partie.statique.groupes;
  v.popularite = Object.entries(v.groupes).reduce((s, [g, x]) => s + (poids[g]?.poids ?? 0) * x, 0);
  return v;
}

const force = (x, a, b) => (Math.abs(x) >= b ? 3 : Math.abs(x) >= a ? 2 : 1);
const fr = (x, d = 1) => x.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: d });
/** « +1 pt », « +3 pts » : le pluriel commence à deux. */
const pts = (x) => `${sg(x)}\u00a0pt${Math.abs(x) >= 2 ? 's' : ''}`;
const sg = (x, d = 1) => `${x > 0 ? '+' : '−'}${fr(Math.abs(x), d)}`;

/** Étiquettes lisibles d'un choix, de la plus importante à la moins importante. */
function etiquettes(partie, v, unite) {
  const pibMd = partie.macro.pibNominal;
  const liste = [];
  const pousser = (cle, icone, libelle, valeur, sens, f, rang) => liste.push({ cle, icone, libelle, valeur, sens, force: f, rang: rang ?? f });
  if (Math.abs(v.cout) >= 0.05) pousser('cout', '💶', v.cout > 0 ? 'Budget' : 'Recettes', `${v.cout > 0 ? '−' : '+'}${fr(Math.abs(v.cout))}\u00a0${unite}`, v.cout > 0 ? -1 : 1, force(v.cout / pibMd * 100, 0.04, 0.15), 4);
  if (Math.abs(v.dette) >= 0.05) pousser('dette', '🏦', 'Dette', `${v.dette > 0 ? '+' : '−'}${fr(Math.abs(v.dette))}\u00a0${unite}`, v.dette > 0 ? -1 : 1, force(v.dette / pibMd * 100, 0.05, 0.2), 3.5);
  // Opinion : un seul mot si tout le pays réagit de la même façon, sinon les groupes les plus touchés
  const gs = Object.entries(v.groupes).filter(([, x]) => Math.abs(x) >= 0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const tous = gs.length >= 6 && Math.max(...gs.map((x) => x[1])) - Math.min(...gs.map((x) => x[1])) <= 1.01;
  if (tous) pousser('opinion', '👥', 'Tout le pays', pts(gs[0][1]), Math.sign(gs[0][1]), force(gs[0][1], 2, 5), 4);
  else for (const [g, x] of gs.slice(0, 4)) pousser(`groupe_${g}`, '👥', majuscule(NOMS_GROUPES[g] ?? g), pts(x), Math.sign(x), force(x, 3, 6), 1 + force(x, 3, 6) * 0.8);
  for (const [g, part] of Object.entries(v.griefs)) pousser(`grief_${g}`, '🕊️', `Colère des ${NOMS_GROUPES[g] ?? g}`, `−${fr(part * 100, 0)}\u00a0%`, 1, part >= 0.45 ? 3 : 2, 2.9);
  for (const [p, x] of Object.entries(v.relations).filter(([, x]) => Math.abs(x) >= 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3)) pousser(`relation_${p}`, '🌍', CAPITALES[p] ?? p, sg(x, 0), Math.sign(x), force(x, 4, 8), 0.8 + force(x, 4, 8) * 0.8);
  if (Math.abs(v.influence) >= 0.5) pousser('influence', '🎖️', 'Influence', sg(v.influence), Math.sign(v.influence), force(v.influence, 1.5, 3), 1.6 + force(v.influence, 1.5, 3) * 0.3);
  if (Math.abs(v.pib) >= 0.01) pousser('pib', '📈', 'Activité', `${sg(v.pib, 2)}\u00a0pt`, Math.sign(v.pib), force(v.pib, 0.1, 0.25), 2 + force(v.pib, 0.1, 0.25) * 0.5);
  if (Math.abs(v.climat) >= 1) pousser('climat', '🏢', 'Confiance des entreprises', sg(v.climat, 0), Math.sign(v.climat), force(v.climat, 2, 4), 1 + force(v.climat, 2, 4) * 0.5);
  if (Math.abs(v.entreprise) >= 4) pousser('entreprise', '🏭', 'Santé de l\'entreprise', v.entreprise > 0 ? 'mieux' : 'moins bien', Math.sign(v.entreprise), force(v.entreprise, 8, 15), 1.7);
  if (Math.abs(v.souverainete) >= 1) pousser('souverainete', '🛡️', 'Souveraineté', sg(v.souverainete, 0), Math.sign(v.souverainete), force(v.souverainete, 3, 5), 1.2 + force(v.souverainete, 3, 5) * 0.4);
  if (Math.abs(v.credibilite) >= 0.02) pousser('credibilite', '🏦', 'Confiance des prêteurs', v.credibilite > 0 ? 'en hausse' : 'en baisse', Math.sign(v.credibilite), force(v.credibilite, 0.06, 0.12), 2.2);
  if (Math.abs(v.taux) >= 0.005) pousser('taux', '🏦', 'Taux d\'emprunt', `${sg(v.taux, 2)}\u00a0pt`, -Math.sign(v.taux), force(v.taux, 0.05, 0.1), 2.3);
  if (Math.abs(v.instabilite) >= 0.01) pousser('instabilite', '⚖️', v.instabilite > 0 ? 'Tension politique' : 'Apaisement politique', v.instabilite > 0 ? 'monte' : 'retombe', -Math.sign(v.instabilite), force(v.instabilite, 0.04, 0.08), 2.1);
  if (Math.abs(v.coalition) >= 1) pousser('coalition', '🤝', 'Coalition', sg(v.coalition, 0), Math.sign(v.coalition), force(v.coalition, 5, 9), 2.4);
  if (Math.abs(v.menace) >= 1) pousser('menace', '🚨', 'Menace terroriste', sg(v.menace, 0), -Math.sign(v.menace), force(v.menace, 4, 8), 2.8);
  if (v.protection >= 0.5) pousser('protection', '👮', 'Protection', 'renforcée', 1, 2, 2.1);
  if (v.forces >= 1) pousser('forces', '🪖', v.forces > 1 ? 'Unités engagées' : 'Unité engagée', fr(v.forces, 0), 0, 2, 3);
  if (Math.abs(v.tensions) >= 2) pousser('tensions', '⚡', v.tensions > 0 ? 'Tensions' : 'Détente', v.tensions > 0 ? 'en hausse' : 'en vue', -Math.sign(v.tensions), force(v.tensions, 6, 12), 2);
  if (Math.abs(v.exportations) >= 0.04) pousser('exportations', '🚢', 'Commerce extérieur', v.exportations > 0 ? 'soutenu' : 'pénalisé', Math.sign(v.exportations), force(v.exportations, 0.1, 0.3), 1.9);
  if (Math.abs(v.prix) >= 0.01) pousser('prix', '🛒', 'Prix', `${sg(v.prix, 2)}\u00a0pt`, -Math.sign(v.prix), force(v.prix, 0.05, 0.15), 1.8);
  if (Math.abs(v.energie) >= 0.005) pousser('energie', '⛽', 'Prix de l\'énergie', `${sg(v.energie * 100, 0)}\u00a0%`, -Math.sign(v.energie), force(v.energie, 0.03, 0.06), 2);
  if (Math.abs(v.ressources) >= 2) pousser('ressources', '🛢️', 'Approvisionnement', v.ressources > 0 ? 'plus sûr' : 'plus fragile', Math.sign(v.ressources), 2, 1.8);
  if (v.promis >= 1) pousser('promis', '🤝', 'Investissements annoncés', `${fr(v.promis, 0)}\u00a0${unite}`, 1, force(v.promis, 10, 25), 3);
  if (Math.abs(v.juge) >= 0.01) pousser('juge', '⚖️', 'Conseil constitutionnel', v.juge > 0 ? 'plus strict' : 'plus souple', -Math.sign(v.juge), 1, 2);
  if (Math.abs(v.entente) >= 1) pousser('entente', '🏛️', 'Entente Élysée-Matignon', sg(v.entente, 0), Math.sign(v.entente), force(v.entente, 5, 10), 2);
  if (v.riposte) pousser('riposte', '🛃', 'Riposte commerciale', 'engagée', 0, 2, 2.4);
  if (v.amorti >= 0.005) pousser('amorti', '🧯', 'Hausse des prix', 'amortie', 1, 2, 2.2);
  if (Math.abs(v.plan) >= 0.02) pousser('plan', '🗓️', 'Plan en cours', v.plan > 0 ? 'accéléré' : 'ralenti', Math.sign(v.plan), 2, 2.2);
  if (v.retrait) pousser('retrait', '📜', 'Réforme contestée', 'retirée', -1, 3, 3.6);
  for (const [id, x] of Object.entries(v.impots)) {
    if (id === 'droitsDouane') pousser('impot_droitsDouane', '🛃', 'Droits de douane', x > 0 ? 'relevés' : 'abaissés', 0, 2, 2.6);
    else pousser(`impot_${id}`, '🧾', x > 0 ? 'Impôts relevés' : 'Impôts allégés', '', x > 0 ? -1 : 1, 2, 2.6);
  }
  if (Math.abs(v.camp) >= 0.1) pousser('camp', '🏛️', 'Votre camp', v.camp > 0 ? 'soudé' : 'mécontent', Math.sign(v.camp), force(v.camp, 0.2, 0.4), 2.7);
  if (Math.abs(v.adverse) >= 0.1) pousser('adverse', '🤝', 'Autre parti', v.adverse > 0 ? 'plus conciliant' : 'plus hostile', Math.sign(v.adverse), force(v.adverse, 0.35, 0.6), 2.8);
  return liste.sort((a, b) => b.rang - a.rang || b.force - a.force).map(({ rang, ...x }) => x);
}

// ---------------------------------------------------------------------------
// Avis des conseillers
// ---------------------------------------------------------------------------

const MODESTES = ['jeunes', 'salaries', 'fonctionnaires', 'retraites'];

/** Ce que chaque domaine cherche à améliorer (points sans unité, comparables entre les choix d'un même dossier). */
const SCORES = {
  economie: (v, k) => -2 * (v.cout + 0.5 * v.dette) / k.repere + 12 * v.pib + 0.5 * v.climat + 18 * v.credibilite - 18 * v.taux + 3 * v.exportations - 4 * v.prix,
  opinion: (v) => 1.6 * v.popularite - 14 * v.instabilite + 0.15 * v.coalition,
  diplomatie: (v) => 0.35 * somme(v.relations) + 1.2 * v.influence - 0.12 * v.tensions,
  securite: (v) => -0.5 * v.menace + 0.8 * v.protection + 0.35 * v.forces + 0.25 * v.souverainete - 8 * v.instabilite,
  social: (v) => 0.45 * MODESTES.reduce((s, g) => s + (v.groupes[g] ?? 0), 0) + 3 * somme(v.griefs),
  industrie: (v) => 0.6 * v.souverainete + 0.4 * v.climat + 8 * v.pib + 0.12 * v.entreprise + 0.25 * v.ressources - 20 * v.energie,
};
/** Écart de points à partir duquel un conseiller a une préférence. */
const SEUIL_AVIS = 0.7;

/** Phrases des conseillers : raison → variantes (le positif, puis le moins mauvais). */
const PHRASES = {
  cout: { plus: ['Elle fait rentrer de l\'argent dans les caisses.', 'Pour une fois, le budget y gagne.'], moins: ['C\'est l\'option la moins chère.', 'Le budget ne supporterait pas mieux.', 'C\'est la plus sobre pour les finances publiques.'], nul: ['Elle ne coûte rien au budget.', 'Pas un euro de plus à emprunter.'] },
  dette: { plus: ['Elle allège la dette.'], moins: ['Elle évite d\'alourdir la dette.'] },
  pib: { plus: ['L\'activité y gagne.', 'La croissance a besoin de ce coup de pouce.'], moins: ['C\'est celle qui freine le moins l\'activité.', 'Les autres coûteraient plus de croissance.'] },
  climat: { plus: ['Les entreprises attendent ce signal.', 'Les investisseurs sauront le lire.'], moins: ['Elle inquiète moins les entreprises.', 'Les investisseurs la digéreront mieux.'] },
  credibilite: { plus: ['Nos prêteurs nous feront davantage confiance.'], moins: ['Elle abîme le moins notre crédibilité.'] },
  taux: { plus: ['Les taux d\'emprunt s\'en porteront mieux.'], moins: ['Les marchés la sanctionneront moins.'] },
  exportations: { plus: ['Nos exportateurs y gagnent.'], moins: ['Nos exportateurs y perdent moins.'] },
  prix: { plus: ['Elle protège les prix.'], moins: ['Elle protège les prix.'] },
  influence: { plus: ['Notre voix portera plus loin.', 'On nous écoutera davantage.'], moins: ['Nous y perdons moins d\'influence.'] },
  tensions: { plus: ['Elle fait retomber la tension.'], moins: ['C\'est celle qui évite l\'escalade.'] },
  instabilite: { plus: ['Elle calme le jeu politique.'], moins: ['C\'est celle qui agite le moins les élus.', 'Les autres mettraient le feu au débat politique.'] },
  coalition: { plus: ['Nos partenaires de coalition y tiennent.'], moins: ['Elle ménage la coalition.'] },
  menace: { plus: ['La menace recule, c\'est l\'essentiel.'], moins: ['C\'est celle qui contient le mieux la menace.'] },
  protection: { plus: ['Les Français seront mieux protégés.', 'Il faut des moyens tout de suite.'], moins: ['Il faut des moyens tout de suite.'] },
  forces: { plus: ['Nos forces sont prêtes.', 'L\'état-major attend votre feu vert.'], moins: ['Nos forces sont prêtes.'] },
  souverainete: { plus: ['C\'est une question de souveraineté.', 'Nous gardons la main, c\'est ce qui compte.'], moins: ['C\'est là que nous perdons le moins la main.'] },
  entreprise: { plus: ['L\'entreprise s\'en relèvera mieux.', 'Les sites gardent un avenir.'], moins: ['C\'est la moins dure pour l\'entreprise.'] },
  ressources: { plus: ['Nos approvisionnements seront plus sûrs.'], moins: ['Elle entame le moins nos réserves.'] },
  energie: { plus: ['Les prix de l\'énergie seront mieux tenus.'], moins: ['Les prix de l\'énergie grimperont moins.'] },
};

const PHRASES_GROUPE = {
  plus: ['Les %s nous suivront.', 'Les %s attendent ce geste.', 'C\'est ce que demandent les %s.'],
  moins: ['C\'est celle qui fâche le moins les %s.', 'Les %s encaisseront mieux.'],
};
const PHRASES_GRIEF = ['Elle apaise la colère des %s.', 'Les %s ont besoin d\'être entendus.'];
const PHRASES_PARTENAIRE = {
  plus: ['%s s\'en souviendra.', '%s appréciera.'],
  moins: ['%s nous en voudra moins.', 'Avec %s, c\'est la moins risquée.'],
};
const PHRASES_PARTENAIRES = {
  plus: ['%s s\'en souviendront.', '%s apprécieront.'],
  moins: ['%s nous en voudront moins.'],
};

/** Nombre stable tiré d'un texte : la même situation donne la même phrase. */
function empreinte(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
const piocher = (liste, cle) => liste[empreinte(cle) % liste.length];

/** Raisons d'un domaine : { cle, poids } avec poids = avantage du choix retenu sur la moyenne des autres. */
function raisons(domaine, v, autres, k) {
  const moy = (f) => autres.reduce((s, x) => s + f(x), 0) / autres.length;
  const ecart = (f) => f(v) - moy(f);
  const r = [];
  const pousser = (cle, poids, positif) => { if (poids > 0.15) r.push({ cle, poids, positif }); };
  if (domaine === 'economie') {
    pousser('cout', -2 * ecart((x) => x.cout) / k.repere, v.cout < -0.05 ? 'plus' : Math.abs(v.cout) < 0.05 ? 'nul' : 'moins');
    pousser('dette', -ecart((x) => x.dette) / k.repere, v.dette < 0 ? 'plus' : 'moins');
    pousser('pib', 12 * ecart((x) => x.pib), v.pib > 0 ? 'plus' : 'moins');
    pousser('climat', 0.5 * ecart((x) => x.climat), v.climat > 0 ? 'plus' : 'moins');
    pousser('credibilite', 18 * ecart((x) => x.credibilite), v.credibilite > 0 ? 'plus' : 'moins');
    pousser('taux', -18 * ecart((x) => x.taux), v.taux < 0 ? 'plus' : 'moins');
    pousser('exportations', 3 * ecart((x) => x.exportations), v.exportations > 0 ? 'plus' : 'moins');
    pousser('prix', -4 * ecart((x) => x.prix), 'plus');
  }
  if (domaine === 'opinion' || domaine === 'social') {
    const cibles = domaine === 'social' ? MODESTES : Object.keys(k.poids);
    for (const g of cibles) pousser(`groupe:${g}`, (domaine === 'social' ? 0.45 : 1.6 * (k.poids[g]?.poids ?? 0)) * ecart((x) => x.groupes[g] ?? 0), (v.groupes[g] ?? 0) > 0 ? 'plus' : 'moins');
  }
  if (domaine === 'opinion') {
    pousser('instabilite', -14 * ecart((x) => x.instabilite), v.instabilite < 0 ? 'plus' : 'moins');
    pousser('coalition', 0.15 * ecart((x) => x.coalition), v.coalition > 0 ? 'plus' : 'moins');
  }
  if (domaine === 'social') for (const g of Object.keys(v.griefs)) pousser(`grief:${g}`, 3 * ecart((x) => x.griefs[g] ?? 0), 'plus');
  if (domaine === 'diplomatie') {
    for (const p of new Set([v, ...autres].flatMap((x) => Object.keys(x.relations)))) pousser(`partenaire:${p}`, 0.35 * ecart((x) => x.relations[p] ?? 0), (v.relations[p] ?? 0) > 0 ? 'plus' : 'moins');
    pousser('influence', 1.2 * ecart((x) => x.influence), v.influence > 0 ? 'plus' : 'moins');
    pousser('tensions', -0.12 * ecart((x) => x.tensions), v.tensions < 0 ? 'plus' : 'moins');
  }
  if (domaine === 'securite') {
    pousser('menace', -0.5 * ecart((x) => x.menace), v.menace < 0 ? 'plus' : 'moins');
    pousser('protection', 0.8 * ecart((x) => x.protection), 'plus');
    pousser('forces', 0.35 * ecart((x) => x.forces), 'plus');
    pousser('souverainete', 0.25 * ecart((x) => x.souverainete), v.souverainete > 0 ? 'plus' : 'moins');
    pousser('instabilite', -8 * ecart((x) => x.instabilite), v.instabilite < 0 ? 'plus' : 'moins');
  }
  if (domaine === 'industrie') {
    pousser('souverainete', 0.6 * ecart((x) => x.souverainete), v.souverainete > 0 ? 'plus' : 'moins');
    pousser('climat', 0.4 * ecart((x) => x.climat), v.climat > 0 ? 'plus' : 'moins');
    pousser('pib', 8 * ecart((x) => x.pib), v.pib > 0 ? 'plus' : 'moins');
    pousser('entreprise', 0.12 * ecart((x) => x.entreprise), v.entreprise > 0 ? 'plus' : 'moins');
    pousser('ressources', 0.25 * ecart((x) => x.ressources), v.ressources > 0 ? 'plus' : 'moins');
    pousser('energie', -20 * ecart((x) => x.energie), v.energie < 0 ? 'plus' : 'moins');
  }
  return r.sort((a, b) => b.poids - a.poids);
}

const PHRASES_HESITATION = ['De mon côté, deux options se valent.', 'J\'hésite entre deux options.', 'Deux options se tiennent, à vous de choisir.', 'Je n\'ai pas de préférence nette.'];

function phrase(raison, cle) {
  if (!raison) return 'C\'est la plus équilibrée.';
  const [type, cible] = raison.cle.split(':');
  const signe = raison.positif;
  if (type === 'groupe') return piocher(PHRASES_GROUPE[signe] ?? PHRASES_GROUPE.moins, cle).replace('%s', NOMS_GROUPES[cible] ?? cible);
  if (type === 'grief') return piocher(PHRASES_GRIEF, cle).replace('%s', NOMS_GROUPES[cible] ?? cible);
  if (type === 'partenaire') {
    const pluriel = PLURIELS[cible];
    return piocher((pluriel ? PHRASES_PARTENAIRES : PHRASES_PARTENAIRE)[signe], cle).replace('%s', pluriel ?? CAPITALES[cible] ?? cible);
  }
  const variantes = PHRASES[type] ?? {};
  return piocher(variantes[signe] ?? variantes.moins ?? variantes.plus ?? ['C\'est la plus équilibrée.'], cle);
}


/** Domaine du conseiller qui présente le dossier (sécurité, économie, diplomatie…). */
export function domaineEvenement(id) {
  if (DOMAINES_EVENEMENTS[id]) return DOMAINES_EVENEMENTS[id];
  const p = PREFIXES_EVENEMENTS.find(([debut]) => id.startsWith(debut));
  return p ? p[1] : null;
}

/**
 * Enjeux d'un dossier en attente.
 * @param {object} partie état de la partie (jamais modifié)
 * @param {object} ev dossier de `partie.evenements.enAttente`
 * @returns {{ domaine: string, choix: Array<{ id, enjeux: Array, incertain: boolean }>, avis: Array<{ domaine, choix: string|null, phrase }>, unanime: boolean }}
 */
export function enjeuxEvenement(partie, ev) {
  const def = trouverDossier(ev.id, partie.pays);
  if (!def) return { domaine: 'direction', choix: ev.choix.map((c) => ({ id: c.id, enjeux: [], incertain: false })), avis: [], unanime: false };
  const unite = `Md${partie.statique.devise ?? '€'}`;
  const mesures = ev.choix.map((c) => {
    const d = def.choix.find((x) => x.id === c.id);
    return { id: c.id, v: d ? evaluer(partie, d) : null };
  }).filter((x) => x.v);
  const choix = ev.choix.map((c) => {
    const m = mesures.find((x) => x.id === c.id);
    return { id: c.id, enjeux: m ? etiquettes(partie, m.v, unite) : [], incertain: !!m?.v.hasard };
  });
  // Repère de coût : 0,1 % du PIB (environ 3 Md€ en France)
  const k = { repere: partie.macro.pibNominal * 0.001, poids: partie.statique.groupes };
  const avis = [];
  for (const [domaine, score] of Object.entries(SCORES)) {
    if (mesures.length < 2) break;
    const notes = mesures.map((m) => ({ id: m.id, note: score(m.v, k), v: m.v })).sort((a, b) => b.note - a.note);
    const etendue = notes[0].note - notes.at(-1).note;
    if (etendue < SEUIL_AVIS) continue;
    // Deux choix presque à égalité en tête : le conseiller ne tranche pas
    const net = notes[0].note - notes[1].note >= Math.min(0.3, etendue * 0.15);
    const autres = notes.slice(1).map((x) => x.v);
    avis.push({ domaine, choix: net ? notes[0].id : null, etendue, phrase: net ? phrase(raisons(domaine, notes[0].v, autres, k)[0], `${ev.id}:${domaine}:${partie.tour}`) : piocher(PHRASES_HESITATION, `${ev.id}:${domaine}:${partie.tour}`) });
  }
  const domaine = domaineEvenement(ev.id) ?? [...avis].filter((a) => a.domaine !== 'opinion').sort((a, b) => b.etendue - a.etendue)[0]?.domaine ?? 'direction';
  // Trois voix au plus : celles pour qui le choix change le plus de choses (le budget et l'opinion comptent toujours)
  const priorite = (a) => a.etendue + (a.domaine === 'economie' || a.domaine === 'opinion' ? 1.5 : 0) + (a.domaine === domaine ? 1 : 0);
  // Le social et l'opinion disent souvent la même chose : on garde le plus concerné des deux
  const tries = [...avis].sort((a, b) => priorite(b) - priorite(a));
  const retenus = [];
  for (const a of tries) {
    if (retenus.length >= 3) break;
    const jumeau = a.domaine === 'social' ? 'opinion' : a.domaine === 'opinion' ? 'social' : null;
    if (jumeau && retenus.some((x) => x.domaine === jumeau && x.choix === a.choix)) continue;
    retenus.push(a);
  }
  const preferences = new Set(retenus.filter((a) => a.choix).map((a) => a.choix));
  return { domaine, choix, avis: retenus.map(({ etendue, ...a }) => a), unanime: retenus.length >= 2 && preferences.size === 1 && retenus.every((a) => a.choix) };
}

/**
 * Ce que le joueur voit selon la difficulté : tout en Facile (étiquettes
 * chiffrées et avis), le sens des effets et les avis en Intermédiaire, rien
 * en Expert (il faut lire le dossier).
 */
export function niveauIndices(partie) {
  const mode = normaliserMode(partie.mode);
  return mode === 'facile' ? 'complet' : mode === 'intermediaire' ? 'partiel' : 'aucun';
}
