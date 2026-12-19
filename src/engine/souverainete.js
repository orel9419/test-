/**
 * Souveraineté et puissance économique (France) : indicateurs, événements
 * propres aux six réformes du programme, tableau de bord.
 *
 * Indicateurs (valeurs de départ sourcées, évolutions selon les hypothèses du
 * jeu) : effort de recherche, part européenne du cloud, autonomie
 * technologique, auto-approvisionnement alimentaire, solde agroalimentaire,
 * part de l'industrie dans le PIB, emplois soutenus.
 *
 * Les événements ne sont tirés que si la réforme concernée est en vigueur :
 * une partie sans ces réformes se déroule exactement comme avant.
 */
import {
  REFORMES_SOUVERAINETE, CONFIGS_PLANS, DEPART_SOUVERAINETE, entreeReforme, sature,
  souveraineteIA, capitalQuantique, capitalIndustriel, probabilitePercee, gainAlimentaire, gainIndustrie,
  PART_ORIGINE_FRANCE, PART_FRANCE_ET_UE, coutTVA, GAIN_INDUSTRIE, EMPLOIS_PAR_POINT_INDUSTRIE,
  capitalCompetences, ingenieursParAn, scoreMaths, INGENIEURS_DEPART, TIMSS_DEPART, FORMULES_FONDS, POCHES_FONDS,
} from '../data/reformesSouverainete.js';
import { etatPlan, resumePlan } from './plans.js';
import { gainPolitiqueIndustrielle } from './industrie.js';
import { gainIndustrieInvestissement } from '../data/reformesTourismeInvestissement.js';
import { gainIndustrieCompetitivite, CONFIGS_PLANS_COMPETITIVITE, REFORMES_COMPETITIVITE } from '../data/reformesCompetitivite.js';
import { libelleTrimestre } from './calendrier.js';
import { borner } from '../model/outils.js';

const FR = ['france'];
const actif = (e, id) => { const p = etatPlan(e, id); return p && p.actif ? p : null; };
const age = (entree, e) => (entree?.appliquee ? e.tour - (entree.tourEffet ?? e.tour) : -1);
const fonds = (e) => {
  const a = entreeReforme(e, 'fonds_souverain_citoyen');
  return a?.appliquee && a.pilotage ? a : null;
};
const tva = (e) => {
  const a = entreeReforme(e, 'tva_agriculture_francaise');
  return a?.appliquee && a.pilotage ? a : null;
};

// ======================================================================
// INDICATEURS
// ======================================================================
/** Indicateurs de souveraineté à l'instant présent. */
export function indicateursSouverainete(e) {
  const D = DEPART_SOUVERAINETE;
  const pIA = etatPlan(e, 'plan_ia');
  const pQ = etatPlan(e, 'plan_quantique');
  const pA = etatPlan(e, 'autosuffisance_alimentaire');
  const pRD = etatPlan(e, 'rd_excedents');
  const sIA = pIA?.stocks ?? {};
  const sQ = pQ?.stocks ?? {};
  // Réforme « Réindustrialisation » abrogée : les usines aidées restent (le stock s'use), les leviers fiscaux disparaissent
  const gainInd = gainIndustrieTotal(e);
  // Commerce extérieur : production rapatriée par la défense commerciale, contrats et crises (calculé au trimestre précédent)
  const gainCommerce = e.commerce?.detail?.effets?.gainIndustrie ?? 0;
  const gainAli = gainAlimentaire(pA);
  const t = tva(e)?.pilotage;
  const balanceTVA = t && t.part < 1 ? (t.part > PART_ORIGINE_FRANCE ? 0.2 : 0.8) * Math.min(1, t.rep / 0.8) : 0;
  const flux = (p) => (p ? 4 * (p.executeTrimestre + p.priveTrimestre) : 0);
  return {
    dird: e.recherche?.effortPctPIB ?? null,
    cloud: D.cloudEuropeen + 10 * sature(0.8 * (sIA.calcul ?? 0) + 0.3 * (sIA.entreprises ?? 0) + 0.3 * (sQ.crypto ?? 0), 60),
    autonomie: D.autonomieTechnologique + 25 * sature(souveraineteIA(sIA), 60) + 15 * sature(capitalQuantique(sQ) + (sQ.crypto ?? 0), 40)
      + 5 * sature(pRD?.stocks?.recherche ?? 0, 40) + 1.5 * gainInd + 5 * sature(capitalCompetences(etatPlan(e, 'education_metiers_demain')?.stocks ?? {}), 30),
    ingenieurs: ingenieursParAn(e),
    maths: scoreMaths(e),
    fondsCitoyen: fonds(e)?.pilotage?.encours ?? 0,
    alimentaire: D.alimentaire + gainAli,
    balanceAgricole: D.balanceAgricole + 0.25 * gainAli + balanceTVA,
    industrie: D.industrie + gainInd + gainCommerce,
    industrieCommerce: gainCommerce,
    emplois: {
      ia: Math.round(4000 * flux(pIA) * 0.8),        // environ 4 emplois par million d'euros dépensé en France (matériel importé exclu)
      quantique: Math.round(4000 * flux(pQ) * 0.9),
      alimentation: Math.round(3500 * gainAli),
      industrie: Math.round(EMPLOIS_PAR_POINT_INDUSTRIE * (gainInd + gainCommerce)), // en partie venus d'autres secteurs
    },
  };
}

/**
 * Points de PIB gagnés par l'industrie depuis le départ : réforme « Réindustrialisation »
 * (abrogée : le capital aidé reste et s'use), politique industrielle pilotée en % du PIB,
 * investissements sans impôt, leviers de compétitivité (zones, impôts de production,
 * charges, délais, prolongation des réacteurs, partenariats) ; part plafonnée à 25 % du PIB.
 */
export function gainIndustrieTotal(e) {
  if (e.pays !== 'france') return 0;
  const ind = entreeReforme(e, 'industrie_22');
  const pInd = etatPlan(e, 'industrie_22');
  const gainReforme = ind?.appliquee ? gainIndustrie(e, ind.option, age(ind, e)) : (pInd ? GAIN_INDUSTRIE.plan * sature(capitalIndustriel(pInd.stocks), 80) : 0);
  return Math.min(25 - DEPART_SOUVERAINETE.industrie, gainReforme + gainPolitiqueIndustrielle(e) + gainIndustrieInvestissement(e) + gainIndustrieCompetitivite(e));
}

/** Mise à jour trimestrielle : historique des indicateurs, apport au renseignement. */
export function majSouverainete(e) {
  if (e.pays !== 'france') return;
  const s = (e.souverainete ??= { historique: [], bonusRenseignement: 0 });
  const pQ = etatPlan(e, 'plan_quantique');
  const pIA = etatPlan(e, 'plan_ia');
  // Chiffrement et capteurs quantiques, IA de défense : un renseignement un peu plus efficace (hypothèse de jeu)
  s.bonusRenseignement = 0.03 * sature((pQ?.stocks?.crypto ?? 0) + (pQ?.stocks?.defense ?? 0) + 0.3 * (pIA?.stocks?.deploiement ?? 0), 20);
  if (!e.plans && ![...REFORMES_SOUVERAINETE, ...REFORMES_COMPETITIVITE].some((r) => entreeReforme(e, r.id))) return; // rien à suivre
  const i = indicateursSouverainete(e);
  s.historique.push({ tour: e.tour, dird: i.dird, cloud: i.cloud, autonomie: i.autonomie, alimentaire: i.alimentaire, balanceAgricole: i.balanceAgricole, industrie: i.industrie, ingenieurs: i.ingenieurs, maths: i.maths, fondsCitoyen: i.fondsCitoyen });
  if (s.historique.length > 120) s.historique.shift();
}

/** Tableau de bord : indicateurs, plans (annoncé, voté, exécuté), TVA, règle de la recherche. */
export function tableauSouverainete(e) {
  const configs = { ...CONFIGS_PLANS, ...CONFIGS_PLANS_COMPETITIVITE };
  const plans = Object.keys(configs).map((id) => {
    const p = etatPlan(e, id);
    if (!p) return null;
    const entree = entreeReforme(e, id);
    const config = configs[id](entree?.option);
    return { ...resumePlan(e, id, config), option: entree?.option ?? null, enVigueur: !!entree?.appliquee, axes: config.axes.map((a) => ({ id: a.id, nom: a.nom, part: a.part, stock: p.stocks[a.id] ?? 0 })) };
  }).filter(Boolean);
  const t = entreeReforme(e, 'tva_agriculture_francaise');
  const rd = entreeReforme(e, 'rd_excedents');
  const f = entreeReforme(e, 'fonds_souverain_citoyen');
  return {
    indicateurs: indicateursSouverainete(e),
    depart: { ...DEPART_SOUVERAINETE, ingenieurs: INGENIEURS_DEPART, maths: TIMSS_DEPART },
    fonds: f?.pilotage ? { ...f.pilotage, option: f.option, formule: FORMULES_FONDS[f.option], poches: POCHES_FONDS.map((x) => ({ ...x, montant: f.pilotage.poches[x.id] ?? 0 })) } : null,
    historique: e.souverainete?.historique ?? [],
    plans,
    tva: t?.pilotage ? { ...t.pilotage, option: t.option, cout: coutTVA(t.pilotage) * e.macro.niveauPrix / 100 } : null,
    rd: rd ? { option: rd.option, allocations: rd.pilotage?.allocations ?? [] } : null,
  };
}

// ======================================================================
// EFFETS DES ÉVÉNEMENTS
// ======================================================================
/** Supprime une réforme en vigueur (abrogation décidée lors d'un événement). */
function abroger(e, id) {
  const entree = entreeReforme(e, id);
  if (!entree) return;
  const def = REFORMES_SOUVERAINETE.find((r) => r.id === id);
  if (entree.appliquee) def?.annuler?.(e, entree.option);
  e.reformes.actives = e.reformes.actives.filter((a) => a !== entree);
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'reforme', texte: `Réforme abrogée : ${def?.nom ?? id}.` });
}

/**
 * Effets propres au programme :
 * - plan : { id, capacite (facteur), duree (trimestres), efficacite (écart), bonusPercee (pt/an) }
 * - tva : { procedure, part, controle, rep (écart), abroger }
 * - fonds : { chocStartup (variation de la poche start-up), perte (Md€ perdus sur la poche PME) }
 */
export function appliquerEffetsSouverainete(e, eff) {
  if (eff.plan) {
    const p = etatPlan(e, eff.plan.id);
    if (p) {
      if (eff.plan.capacite !== undefined) { p.facteurCapacite = eff.plan.capacite; p.finAlea = e.tour + (eff.plan.duree ?? 4); }
      if (eff.plan.efficacite) p.efficacite = borner(p.efficacite + eff.plan.efficacite, 0.5, 1.3);
      if (eff.plan.bonusPercee) p.bonusPercee = (p.bonusPercee ?? 0) + eff.plan.bonusPercee;
    }
  }
  if (eff.fonds) {
    const f = fonds(e)?.pilotage;
    if (f) {
      if (eff.fonds.chocStartup) f.poches.startup = Math.max(0, f.poches.startup * (1 + eff.fonds.chocStartup));
      if (eff.fonds.perte) f.poches.pme = Math.max(0, f.poches.pme - eff.fonds.perte);
    }
  }
  if (eff.tva) {
    const entree = entreeReforme(e, 'tva_agriculture_francaise');
    if (eff.tva.abroger) { abroger(e, 'tva_agriculture_francaise'); return; }
    const t = entree?.pilotage;
    if (!t) return;
    if (eff.tva.procedure !== undefined) { t.procedure = eff.tva.procedure; t.tourProcedure = e.tour; }
    if (eff.tva.part !== undefined) t.part = eff.tva.part;
    if (eff.tva.controle !== undefined) t.controle = eff.tva.controle;
    if (eff.tva.rep) t.rep = borner(t.rep + eff.tva.rep, 0, 1);
    if (eff.tva.alerte) t.alerte = true;
  }
}

// ======================================================================
// ÉVÉNEMENTS
// ======================================================================
export const EVENEMENTS_SOUVERAINETE = [
  // --- Intelligence artificielle -----------------------------------------
  {
    id: 'ia_raccordement', titre: 'Centres de données : la file d\'attente des raccordements', pays: FR, unique: true,
    condition: (e) => { const p = actif(e, 'plan_ia'); return !!p && p.anneesCredits >= 1 && (p.stocks.calcul ?? 0) >= 3; },
    probabilite: () => 0.15,
    description: () => 'Les projets de centres de données du plan IA attendent leur raccordement au réseau électrique : plusieurs gigawatts sont demandés au même moment. RTE prévient que certains chantiers ne seront pas branchés avant deux ou trois ans.',
    choix: [
      { id: 'prioriser', texte: 'Accélérer le renforcement du réseau et prioriser les sites du plan (1 Md€)', effets: () => ({ depensesExceptionnelles: 1, chocs: { entrepreneurs: 1 }, texte: 'Les raccordements prioritaires sont lancés.' }) },
      { id: 'nucleaire', texte: 'Réserver de l\'électricité nucléaire aux centres de données par des contrats de long terme avec EDF', effets: () => ({ chocs: { entrepreneurs: 2, jeunes: -1 }, texte: 'Les écologistes dénoncent une électricité « réservée aux machines ».' }) },
      { id: 'attendre', texte: 'Laisser les projets attendre leur tour', effets: () => ({ plan: { id: 'plan_ia', capacite: 0.7, duree: 6 }, texte: 'Le plan ralentit : les crédits votés attendront.' }) },
    ],
  },
  {
    id: 'ia_talents', titre: 'Les géants américains débauchent vos chercheurs en IA', pays: FR, unique: true,
    condition: (e) => { const p = actif(e, 'plan_ia'); return !!p && (p.stocks.modeles ?? 0) >= 3; },
    probabilite: () => 0.12,
    description: () => 'Des laboratoires américains offrent à des chercheurs français des salaires trois à cinq fois supérieurs. Plusieurs équipes financées par le plan IA risquent de partir.',
    choix: [
      { id: 'chaires', texte: 'Créer des chaires et revaloriser les salaires des chercheurs (0,6 Md€ par an pendant trois ans)', effets: () => ({ depensesTemporaires: [{ poste: 'recherche', valeur: 0.6, duree: 12 }], plan: { id: 'plan_ia', efficacite: 0.05 }, chocs: { jeunes: 1 }, texte: 'Les équipes restent ; d\'autres disciplines réclament le même traitement.' }) },
      { id: 'visa', texte: 'Ouvrir un visa « talents » accéléré pour attirer des chercheurs étrangers', effets: () => ({ plan: { id: 'plan_ia', efficacite: 0.03 }, chocs: { entrepreneurs: 1 }, texte: 'Des chercheurs d\'autres pays arrivent ; une partie de la droite proteste.' }) },
      { id: 'laisser', texte: 'Laisser faire : la recherche est mondiale', effets: () => ({ plan: { id: 'plan_ia', efficacite: -0.15 }, chocs: { entrepreneurs: -1 }, texte: 'Une partie de l\'argent public a formé des chercheurs qui travaillent désormais ailleurs.' }) },
    ],
  },
  {
    id: 'ia_modele_souverain', titre: 'Un modèle d\'IA français rejoint le meilleur niveau mondial', pays: FR, unique: true,
    condition: (e) => { const p = actif(e, 'plan_ia'); return !!p && souveraineteIA(p.stocks) >= 25; },
    probabilite: () => 0.08,
    description: () => 'Un modèle de langage développé en France égale les meilleurs modèles américains sur plusieurs tests de référence. Les administrations et les entreprises européennes s\'y intéressent.',
    choix: [
      { id: 'administration', texte: 'En équiper toutes les administrations', effets: () => ({ souverainete: 2, influence: 1, fierte: 1, texte: 'Les ministères abandonnent progressivement les outils américains.' }) },
      { id: 'europe', texte: 'En faire un projet européen ouvert aux partenaires', effets: () => ({ influence: 2, relations: { ue: 2, allemagne: 1 }, texte: 'Berlin et Rome rejoignent le projet.' }) },
    ],
  },
  {
    id: 'ia_aides_etat', titre: 'La Commission européenne examine les aides du plan IA', pays: FR, unique: true,
    condition: (e) => { const a = entreeReforme(e, 'plan_ia'); const p = actif(e, 'plan_ia'); return !!p && ['emprunt', 'redeploiement'].includes(a?.option) && age(a, e) >= 6 && (p.stocks.entreprises ?? 0) >= 2; },
    probabilite: () => 0.1,
    description: () => 'La Commission européenne s\'interroge sur les aides directes aux entreprises françaises de l\'IA : elles pourraient fausser la concurrence dans le marché unique.',
    choix: [
      { id: 'notifier', texte: 'Notifier les aides et les inscrire dans un projet important d\'intérêt européen commun', effets: () => ({ plan: { id: 'plan_ia', capacite: 0.85, duree: 4 }, relations: { ue: 2 }, texte: 'Procédure plus longue, mais aides sécurisées.' }) },
      { id: 'passer_outre', texte: 'Maintenir les aides sans attendre', effets: () => ({ relations: { ue: -4, allemagne: -1 }, credibilite: -0.02, texte: 'Bruxelles ouvre une enquête approfondie.' }) },
    ],
  },

  // --- Technologies quantiques -----------------------------------------
  {
    id: 'quantique_percee', titre: 'Percée quantique dans un laboratoire français', pays: FR, unique: true,
    condition: (e) => { const a = entreeReforme(e, 'plan_quantique'); return !!actif(e, 'plan_quantique') && age(a, e) >= 12; },
    probabilite: (e) => probabilitePercee(etatPlan(e, 'plan_quantique')),
    description: () => 'Une équipe financée par le plan quantique fait fonctionner des qubits logiques corrigés des erreurs, une étape clé vers un ordinateur quantique utile. La presse scientifique du monde entier en parle.',
    choix: [
      { id: 'industrie', texte: 'Accélérer l\'industrialisation avec les start-up françaises', effets: () => ({ plan: { id: 'plan_quantique', bonusPercee: 0.02 }, souverainete: 3, influence: 1, chocs: { entrepreneurs: 3, jeunes: 1 }, texte: 'Les investisseurs affluent vers la filière française.' }) },
      { id: 'defense', texte: 'Réserver d\'abord la technologie à la défense et au renseignement', effets: () => ({ renseignement: 2, souverainete: 4, influence: 1, texte: 'Les applications militaires et de chiffrement passent en priorité.' }) },
      { id: 'europe', texte: 'Partager les résultats avec les partenaires européens (science ouverte)', effets: () => ({ plan: { id: 'plan_quantique', bonusPercee: 0.01 }, influence: 3, relations: { ue: 4, allemagne: 2 }, texte: 'L\'Europe salue un succès commun.' }) },
    ],
  },
  {
    id: 'quantique_bulle', titre: 'Les valorisations des start-up quantiques s\'effondrent', pays: FR, unique: true,
    condition: (e) => { const p = actif(e, 'plan_quantique'); return !!p && (p.priveRealise >= 3 || (p.stocks.filiere ?? 0) >= 3); },
    probabilite: () => 0.06,
    description: () => 'Les promesses tardent : les investisseurs se retirent du quantique, les valorisations chutent et plusieurs start-up françaises financées par le plan manquent de trésorerie.',
    choix: [
      { id: 'soutenir', texte: 'Entrer au capital des start-up menacées (1 Md€ de prises de participation)', effets: () => ({ acquisition: 1, chocs: { entrepreneurs: 1 }, texte: 'L\'État devient actionnaire : la dette augmente, la filière tient.' }) },
      { id: 'laisser', texte: 'Laisser le marché trier', effets: () => ({ plan: { id: 'plan_quantique', efficacite: -0.1 }, chocs: { entrepreneurs: -2 }, texte: 'Deux start-up sont rachetées par des groupes étrangers.' }) },
    ],
  },

  // --- TVA sur les produits de l'agriculture française ------------------
  {
    id: 'tva_mise_en_demeure', titre: 'TVA « origine France » : la Commission met la France en demeure', pays: FR, unique: true,
    condition: (e) => { const a = tva(e); return !!a && a.pilotage.part < 1 && a.pilotage.procedure === null && age(a, e) >= 2; },
    probabilite: () => 1,
    description: () => 'La Commission européenne ouvre une procédure d\'infraction : réserver un taux de TVA plus bas aux produits français taxe davantage les produits des autres pays de l\'Union, ce que l\'article 110 du traité interdit. L\'Espagne et l\'Italie, grands exportateurs de fruits et légumes, applaudissent.',
    choix: [
      { id: 'defendre', texte: 'Défendre la mesure : circuits courts, sécurité alimentaire, intérêt général', effets: () => ({ tva: { procedure: 'defendue' }, relations: { ue: -3, espagne: -3, italie: -2 }, chocs: { agriculteurs: 3 }, texte: 'La procédure suit son cours vers la Cour de justice de l\'Union.' }) },
      { id: 'etendre', texte: 'Étendre la baisse aux produits de toute l\'Union (environ 1 Md€ par an de plus)', effets: () => ({ tva: { part: PART_FRANCE_ET_UE, procedure: 'close' }, relations: { ue: 1 }, chocs: { agriculteurs: -3 }, texte: 'La procédure est close ; l\'avantage des produits français disparaît.' }) },
      { id: 'abroger', texte: 'Renoncer à la mesure', effets: () => ({ tva: { abroger: true }, chocs: { agriculteurs: -6, salaries: -2 }, credibilite: 0.02, texte: 'Les prix remontent ; les agriculteurs se sentent trahis.' }) },
    ],
  },
  {
    id: 'tva_arret_cour', titre: 'La Cour de justice de l\'Union condamne la TVA « origine France »', pays: FR, unique: true,
    condition: (e) => { const a = tva(e); return !!a && a.pilotage.procedure === 'defendue' && e.tour - (a.pilotage.tourProcedure ?? e.tour) >= 10; },
    probabilite: () => 0.35,
    description: () => 'La Cour de justice constate le manquement : la France doit mettre fin à la discrimination. Si elle n\'exécute pas l\'arrêt, elle s\'expose à une somme forfaitaire et à une astreinte.',
    choix: [
      { id: 'conformer', texte: 'Se conformer : étendre la baisse aux produits de toute l\'Union', effets: () => ({ tva: { part: PART_FRANCE_ET_UE, procedure: 'close' }, relations: { ue: 2 }, chocs: { agriculteurs: -3 }, texte: 'La baisse profite désormais à tous les produits européens.' }) },
      { id: 'abroger', texte: 'Supprimer la mesure', effets: () => ({ tva: { abroger: true }, chocs: { agriculteurs: -5, salaries: -2 }, texte: 'Retour à 5,5 %.' }) },
      { id: 'resister', texte: 'Ne pas exécuter l\'arrêt et payer les sanctions', effets: () => ({ tva: { procedure: 'astreinte' }, depensesExceptionnelles: 0.5, depensesTemporaires: [{ poste: 'economieFinances', valeur: 0.4, duree: 12 }], relations: { ue: -6, allemagne: -2 }, influence: -1, chocs: { agriculteurs: 2 }, texte: 'Somme forfaitaire et astreinte : la France paie pour garder sa mesure.' }) },
    ],
  },
  {
    id: 'tva_repercussion', titre: 'Baisse de TVA : les prix n\'ont pas suivi', pays: FR, unique: true,
    condition: (e) => { const a = tva(e); return !!a && !a.pilotage.controle && !a.pilotage.alerte && age(a, e) >= 4 && a.pilotage.rep < 0.55; },
    probabilite: () => 0.5,
    description: (e) => `Une association de consommateurs compare les tickets de caisse : la baisse de TVA n'a fait baisser les prix que d'environ ${Math.round(100 * (tva(e)?.pilotage?.rep ?? 0.5))} % de ce qu'elle aurait dû. Distributeurs et industriels ont gardé le reste.`,
    choix: [
      { id: 'controle', texte: 'Instaurer le contrôle : observatoire des prix et des marges, contrôles de la répression des fraudes, affichage', effets: () => ({ tva: { controle: true, alerte: true }, chocs: { entrepreneurs: -2, salaries: 1 }, texte: 'Les enseignes devront justifier leurs prix.' }) },
      { id: 'moderation', texte: 'Négocier un accord de modération des prix avec la grande distribution', effets: () => ({ tva: { rep: 0.12, alerte: true }, chocs: { entrepreneurs: -1 }, texte: 'Les enseignes s\'engagent ; l\'effet risque de s\'éroder.' }) },
      { id: 'laisser', texte: 'Ne rien faire : la concurrence finira par jouer', effets: () => ({ tva: { alerte: true }, chocs: { salaries: -1, retraites: -1 }, texte: 'L\'opinion retient que la baisse a surtout profité aux marges.' }) },
    ],
  },


  // --- Formation aux métiers de demain ----------------------------------
  {
    id: 'education_professeurs', titre: 'Les postes de professeurs de mathématiques ne sont pas pourvus', pays: FR, unique: true,
    condition: (e) => { const p = actif(e, 'education_metiers_demain'); return !!p && (p.stocks.secondaire ?? 0) >= 0.5; },
    probabilite: () => 0.15,
    description: () => 'Le plan prévoit des heures de mathématiques, de sciences et d\'informatique en plus au collège et au lycée, mais les concours ne font pas le plein : il manque des centaines de professeurs de mathématiques.',
    choix: [
      { id: 'revaloriser', texte: 'Revaloriser les professeurs de sciences (0,8 Md€ par an pendant trois ans)', effets: () => ({ depensesTemporaires: [{ poste: 'education', valeur: 0.8, duree: 12 }], plan: { id: 'education_metiers_demain', efficacite: 0.05 }, chocs: { fonctionnaires: 2 }, texte: 'Les candidats reviennent ; les autres disciplines demandent la même chose.' }) },
      { id: 'reconversion', texte: 'Recruter des ingénieurs en reconversion, formés en un an', effets: () => ({ depensesExceptionnelles: 0.2, plan: { id: 'education_metiers_demain', efficacite: 0.02 }, texte: 'Des ingénieurs rejoignent l\'enseignement ; les syndicats s\'inquiètent de leur formation.' }) },
      { id: 'contractuels', texte: 'Recourir à des contractuels peu formés', effets: () => ({ plan: { id: 'education_metiers_demain', efficacite: -0.08 }, chocs: { fonctionnaires: -1, salaries: -1 }, texte: 'Les heures sont assurées, la qualité moins.' }) },
    ],
  },
  {
    id: 'education_chercheurs', titre: 'Des chercheurs américains frappent à la porte', pays: FR, unique: true,
    condition: (e) => { const p = actif(e, 'education_metiers_demain'); return !!p && (p.stocks.chercheurs ?? 0) >= 0.5; },
    probabilite: () => 0.12,
    description: () => 'Coupes budgétaires et pressions politiques aux États-Unis : des centaines de chercheurs reconnus demandent à venir travailler en France. Le plan peut en accueillir une partie.',
    choix: [
      { id: 'accueillir', texte: 'En accueillir largement : chaires, laboratoires, visas rapides (0,4 Md€ par an pendant trois ans)', effets: () => ({ depensesTemporaires: [{ poste: 'recherche', valeur: 0.4, duree: 12 }], plan: { id: 'education_metiers_demain', efficacite: 0.06 }, influence: 1, texte: 'Plusieurs équipes de premier plan s\'installent en France.' }) },
      { id: 'europe', texte: 'Les accueillir avec les partenaires européens (programme commun)', effets: () => ({ plan: { id: 'education_metiers_demain', efficacite: 0.03 }, relations: { ue: 2, allemagne: 1 }, texte: 'L\'effort est partagé ; la France en accueille moins.' }) },
      { id: 'selectionner', texte: 'S\'en tenir aux places prévues', effets: () => ({ texte: 'Les autres partent au Canada, en Suisse ou en Allemagne.' }) },
    ],
  },
  {
    id: 'education_ecoles', titre: 'Où implanter les dix grandes écoles ?', pays: FR, unique: true,
    condition: (e) => { const p = actif(e, 'education_metiers_demain'); return !!p && p.anneesCredits >= 1; },
    probabilite: () => 0.25,
    description: () => 'Les régions se disputent les dix écoles nationales des technologies stratégiques. Les métropoles promettent des laboratoires et des entreprises ; les villes moyennes, un nouvel élan.',
    choix: [
      { id: 'metropoles', texte: 'Dans les grandes métropoles scientifiques, près des laboratoires et des entreprises', effets: () => ({ plan: { id: 'education_metiers_demain', efficacite: 0.04 }, chocs: { agriculteurs: -1 }, texte: 'Les écoles bénéficient des laboratoires voisins ; les territoires ruraux se sentent oubliés.' }) },
      { id: 'villes_moyennes', texte: 'Dans des villes moyennes, pour l\'aménagement du territoire', effets: () => ({ plan: { id: 'education_metiers_demain', efficacite: -0.03 }, chocs: { agriculteurs: 2, salaries: 1 }, texte: 'Les villes choisies se transforment ; recruter des professeurs y est plus difficile.' }) },
    ],
  },

  // --- Fonds souverain citoyen -------------------------------------------
  {
    id: 'fonds_licorne', titre: 'Une start-up du fonds citoyen devient une « licorne »', pays: FR, unique: true,
    condition: (e) => { const a = fonds(e); return !!a && age(a, e) >= 8 && a.pilotage.poches.startup >= 1; },
    probabilite: () => 0.08,
    description: () => 'Une start-up financée par le fonds souverain citoyen dépasse le milliard de dollars de valorisation. Un fonds américain propose de racheter la participation des épargnants français.',
    choix: [
      { id: 'garder', texte: 'Garder la participation : l\'entreprise reste française', effets: () => ({ fonds: { chocStartup: 0.25 }, souverainete: 1, fierte: 1, texte: 'La valeur de la poche start-up bondit ; l\'entreprise garde son siège en France.' }) },
      { id: 'ceder', texte: 'Vendre au fonds américain avec une forte plus-value', effets: () => ({ fonds: { chocStartup: 0.35 }, souverainete: -2, relations: { etatsUnis: 1 }, texte: 'Les épargnants gagnent davantage ; la technologie part aux États-Unis.' }) },
    ],
  },
  {
    id: 'fonds_krach', titre: 'Krach des valeurs technologiques : le fonds citoyen perd de la valeur', pays: FR, unique: true,
    condition: (e) => { const a = fonds(e); return !!a && a.pilotage.poches.startup >= 1; },
    probabilite: () => 0.05,
    description: (e) => (FORMULES_FONDS[fonds(e)?.option]?.garanti
      ? 'Les valorisations des start-up s\'effondrent : la poche start-up du fonds perd plus d\'un tiers de sa valeur. Le livret étant garanti, c\'est l\'État qui comblera l\'écart si les autres placements ne suffisent pas.'
      : 'Les valorisations des start-up s\'effondrent : la poche start-up du fonds perd plus d\'un tiers de sa valeur, et la valeur des parts des épargnants baisse.'),
    choix: [
      { id: 'tenir', texte: 'Tenir le cap : c\'est un placement de long terme', effets: () => ({ fonds: { chocStartup: -0.35 }, chocs: { retraites: -1, salaries: -1 }, texte: 'Les épargnants s\'inquiètent ; les gérants rachètent à bas prix.' }) },
      { id: 'soutenir', texte: 'Faire racheter des participations par Bpifrance pour soutenir les cours (1 Md€)', effets: () => ({ fonds: { chocStartup: -0.2 }, acquisition: 1, credibilite: -0.02, texte: 'La chute est amortie ; l\'État s\'expose davantage.' }) },
    ],
  },
  {
    id: 'fonds_pression', titre: 'Des élus demandent au fonds citoyen de sauver une usine', pays: FR, unique: true,
    condition: (e) => { const a = fonds(e); return !!a && age(a, e) >= 4 && a.pilotage.encours >= 5; },
    probabilite: () => 0.08,
    description: () => 'Une usine historique de 1 200 salariés va fermer. Des élus de tous bords demandent que le fonds souverain citoyen la rachète, alors que ses gérants la jugent condamnée.',
    choix: [
      { id: 'sauver', texte: 'Imposer le rachat : 0,8 Md€ de l\'épargne des Français', effets: () => ({ fonds: { perte: 0.8 }, chocs: { salaries: 2 }, credibilite: -0.03, texte: 'L\'usine tient un temps ; les épargnants paient la facture et l\'indépendance du fonds est mise en doute.' }) },
      { id: 'refuser', texte: 'Respecter l\'indépendance des gérants', effets: () => ({ chocs: { salaries: -2 }, credibilite: 0.02, texte: 'L\'usine ferme ; le fonds garde la confiance des épargnants.' }) },
    ],
  },

  // --- Industrie --------------------------------------------------------
  {
    id: 'industrie_usine', titre: 'Une grande usine hésite entre la France et les États-Unis', pays: FR, unique: true,
    condition: (e) => { const a = entreeReforme(e, 'industrie_22'); return !!a?.appliquee && age(a, e) >= 2; },
    probabilite: () => 0.12,
    description: () => 'Un groupe industriel prépare une usine de batteries de 3 000 emplois. Les États-Unis lui offrent des crédits d\'impôt généreux ; il demande à la France de s\'aligner.',
    choix: [
      { id: 'surencherir', texte: 'S\'aligner : 1,5 Md€ d\'aides publiques', effets: () => ({ depensesExceptionnelles: 1.5, engagement: { id: 'usine_batteries', montant: 5 }, chocs: { salaries: 2, entrepreneurs: 1 }, texte: 'L\'usine sera française ; d\'autres industriels feront la même demande.' }) },
      { id: 'europe', texte: 'Proposer un financement européen (Banque européenne d\'investissement)', effets: () => ({ depensesExceptionnelles: 0.5, engagement: { id: 'usine_batteries', montant: 3 }, relations: { ue: 1 }, texte: 'Une usine plus petite est confirmée en France.' }) },
      { id: 'refuser', texte: 'Refuser la surenchère des subventions', effets: () => ({ chocs: { salaries: -1, entrepreneurs: -1 }, texte: 'L\'usine s\'installe en Caroline du Sud.' }) },
    ],
  },
];
