/**
 * Contribution au budget européen, taxe sur la malbouffe, nouveau système de
 * retraite (68 ans, 60 % répartition et 40 % capitalisation) et heures
 * supplémentaires défiscalisées à 100 % : chiffres, événements, pas de
 * double comptage.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, bilanReformes, parametresProjection, projeterCapitalisation } from '../src/engine/index.js';
import { trouverReforme, remplacements } from '../src/engine/reformes.js';
import { EVENEMENTS, resoudreEvenements } from '../src/engine/evenements.js';
import { risqueConstitutionnel } from '../src/engine/constitution.js';
import { majTempsTravail, partHeuresSupRestantes } from '../src/engine/travail.js';
import { majCapitalisation } from '../src/engine/capitalisation.js';
import { executerAction } from '../src/engine/international.js';
import { ACTIONS_DIPLOMATIQUES } from '../src/data/diplomatie.js';
import { PROGRAMMES } from '../src/data/programmes.js';
import { REFORMES } from '../src/data/reformes.js';
import {
  REFORMES_TRAVAIL_SANTE_EUROPE, EVENEMENTS_TRAVAIL_SANTE_EUROPE, GAINS_UE, PART_RNB_FRANCE, tauxRetard, chanceRabais, chanceFrugaux,
  BASE_MALBOUFFE, DEPENSE_MALBOUFFE, rendementMalbouffe, CIBLE_40, SCENARIOS_68, COUT_HEURES_SUP, effetsHeuresSup,
} from '../src/data/reformesTravailSanteEurope.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (graine = 7) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine, mode: 'intermediaire', calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
const jouer = (e, n, premier = {}) => { let x = jouerTour(e, premier, SANS); for (let k = 1; k < n; k++) x = jouerTour(x, {}, SANS); return x; };
const avec = (n, id, option) => jouer(nouvelle(), n, { reformes: [{ id, option }] });
const entree = (e, id) => e.reformes.actives.find((a) => a.id === id);
const def = (id) => REFORMES.find((r) => r.id === id);
const ligne = (e, id) => bilanReformes(e).find((l) => l.id === id);
/** Résout un événement avec le choix indiqué et un tirage forcé. */
function resoudre(e, id, choix, tirage = true) {
  const ev = EVENEMENTS.find((x) => x.id === id);
  e.evenements.enAttente = [{ id, titre: ev.titre, description: ev.description(e), choix: [], tour: e.tour }];
  return resoudreEvenements(e, { [id]: choix }, { tirage: () => tirage, normale: () => 0 });
}
/** État minimal pour tester les effets d'une réforme. */
const etat = (actives = [], travail = {}) => ({
  pays: 'france', tour: 20, trimestre: { annee: 2031, t: 1 }, macro: { niveauPrix: 100, pibNominal: 3200 },
  travail: { pays: 'france', traitement: null, trimestreDebut: null, ...travail },
  reformes: { actives: actives.map(([id, option]) => ({ id, option, appliquee: true, tourEffet: 0 })) },
});

const IDS = ['contribution_ue', 'taxe_malbouffe', 'retraite_mixte_68', 'heures_sup_100'];
const AXES = ['social', 'fiscal', 'retraites', 'travail', 'ecologie', 'europe', 'marche', 'securite', 'rigueur'];

describe('Catalogue', () => {
  it('quatre réformes complètes : trois options, fiche d\'impact en neuf lignes, sources, axes valides', () => {
    expect(REFORMES_TRAVAIL_SANTE_EUROPE.map((r) => r.id)).toEqual(IDS);
    for (const r of REFORMES_TRAVAIL_SANTE_EUROPE) {
      expect(def(r.id), r.id).toBe(r);
      expect(r.options, r.id).toHaveLength(3);
      expect(r.fiche.map((l) => l[0])).toEqual(['Coût initial', 'Coût annuel', 'Financement', 'Déficit et dette', 'PIB et croissance', 'Emploi', 'Court, moyen, long terme', 'Réactions', 'Risques']);
      expect(r.sources.length, r.id).toBeGreaterThanOrEqual(5);
      for (const s of r.sources) expect(s.url, r.id).toMatch(/^https:\/\//);
      expect(r.chiffrage, r.id).toMatch(/[Hh]ypoth/);
      for (const ax of [r.axes, ...Object.values(r.axesParOption ?? {})]) for (const k of Object.keys(ax ?? {})) expect(AXES, `${r.id} : ${k}`).toContain(k);
    }
  });
  it('treize événements, tous tirés dans la partie, inactifs sans les réformes', () => {
    expect(EVENEMENTS_TRAVAIL_SANTE_EUROPE).toHaveLength(13);
    for (const ev of EVENEMENTS_TRAVAIL_SANTE_EUROPE) expect(EVENEMENTS.find((x) => x.id === ev.id), ev.id).toBe(ev);
    const e = jouer(nouvelle(), 8);
    for (const ev of EVENEMENTS_TRAVAIL_SANTE_EUROPE) expect(ev.condition(e), ev.id).toBe(false);
  });
  it('risques constitutionnels : l\'origine et les marques étrangères bien plus exposées que la composition', () => {
    const r = (id, o) => risqueConstitutionnel('france', id, o)?.risque ?? 0;
    expect(r('taxe_malbouffe', 'marques')).toBeGreaterThan(r('taxe_malbouffe', 'origine'));
    expect(r('taxe_malbouffe', 'origine')).toBeGreaterThan(0.5);
    expect(r('taxe_malbouffe', 'nutriments')).toBeLessThan(0.1);
    expect(risqueConstitutionnel('france', 'taxe_malbouffe', 'origine').precedent).toMatch(/2014-417 QPC/);
    expect(r('contribution_ue', 'retenue')).toBeGreaterThan(0);
    expect(r('contribution_ue', 'rabais')).toBe(0);
    expect(risqueConstitutionnel('france', 'retraite_mixte_68', 'rapide').precedent).toMatch(/2023-849 DC/);
    expect(risqueConstitutionnel('france', 'heures_sup_100', 'net_total').precedent).toMatch(/2007-555 DC/);
  });
  it('le programme du RN reprend la baisse de la contribution européenne, avec une source', () => {
    const p = PROGRAMMES.find((x) => x.id === 'le_pen');
    const m = p.mesures.find((x) => x.reforme === 'contribution_ue');
    expect(trouverReforme('contribution_ue').options.some((o) => o.id === m.option)).toBe(true);
    expect(p.sources.some((s) => s.url.includes('promesse-incertaine'))).toBe(true);
  });
});

describe('Contribution au budget européen', () => {
  it('un rabais rapporte 2 Md€ bruts, dont la France paie 17,5 % ; rien avant la décision du Conseil européen', () => {
    expect(GAINS_UE.rabais.plein).toBeCloseTo(2 * (1 - PART_RNB_FRANCE), 6);
    const e = avec(4, 'contribution_ue', 'rabais');
    expect(entree(e, 'contribution_ue').pilotage.statut).toBe('negociation');
    expect(ligne(e, 'contribution_ue').solde).toBe(0);
    expect(chanceRabais(e)).toBeGreaterThan(0.15);
    expect(chanceRabais(e)).toBeLessThan(0.45);
    resoudre(e, 'ue_rabais_conseil', 'veto', true);
    const x = jouer(e, 6);
    expect(x.trimestre.annee).toBeGreaterThanOrEqual(2028);
    const l = ligne(x, 'contribution_ue');
    expect(l.recettes).toBeGreaterThan(1.6);
    expect(l.recettes).toBeLessThan(1.9);
    expect(l.note).toMatch(/rabais obtenu/);
  });
  it('échec du veto : aucun gain et de l\'influence perdue', () => {
    const e = avec(4, 'contribution_ue', 'rabais');
    const influence = e.international.bonusInfluence;
    resoudre(e, 'ue_rabais_conseil', 'veto', false);
    expect(entree(e, 'contribution_ue').pilotage.statut).toBe('echec');
    expect(e.international.bonusInfluence).toBeLessThan(influence);
    expect(ligne(jouer(e, 6), 'contribution_ue').solde).toBe(0);
  });
  it('budget réduit : 6 Md€ de contribution en moins pour l\'État, la moitié perdue par les bénéficiaires français, PAC −6 %', () => {
    const e = avec(4, 'contribution_ue', 'budget_reduit');
    expect(chanceFrugaux(e)).toBeGreaterThan(0.2);
    resoudre(e, 'ue_frugaux_conseil', 'plafond', true);
    const x = jouer(e, 6);
    const a = entree(x, 'contribution_ue');
    const eff = trouverReforme('contribution_ue').effets(x, a.option, x.tour - a.tourEffet, a);
    expect(eff.recettes.fixe / (x.macro.niveauPrix / 100)).toBeCloseTo(6, 6);
    expect(eff.recettesNeutres).toBeCloseTo(eff.recettes.fixe / 2, 6); // seule la contribution non versée est sans effet sur la demande
    expect(eff.menages.agriculteur[0].montant).toBe(Math.round(-0.06 * 1800));
    expect(eff.potentielBonus).toBeLessThan(0);
  });
  it('pas de double comptage avec les coupes acceptées lors de la négociation diplomatique du budget', () => {
    // Action diplomatique d'abord : la réforme n'ajoute que ce qui manque
    const e = avec(4, 'contribution_ue', 'budget_reduit');
    e.international.capitalDiplomatique = 5;
    executerAction(e, 'cfp', 'accepter_coupes', { tirage: () => true });
    resoudre(e, 'ue_frugaux_conseil', 'plafond', true);
    expect(entree(e, 'contribution_ue').pilotage.gain).toBe(GAINS_UE.budget_reduit.plein - 3);
    // Réforme d'abord : l'action diplomatique n'ajoute plus rien
    const f = avec(4, 'contribution_ue', 'budget_reduit');
    resoudre(f, 'ue_frugaux_conseil', 'plafond', true);
    const cfp = ACTIONS_DIPLOMATIQUES.find((x) => x.id === 'cfp').succes(f, 'accepter_coupes');
    expect(cfp.modificateurs.find((m) => m.type === 'recettes').valeur).toBe(0);
    expect(cfp.modificateurs.find((m) => m.type === 'effetPAC').valeur).toBeCloseTo(0, 9);
  });
  it('retenue : l\'arriéré s\'accumule, les intérêts de retard montent de 0,25 point par mois, le bras de fer annule le gain', () => {
    const e = avec(5, 'contribution_ue', 'retenue');
    const p = entree(e, 'contribution_ue').pilotage;
    expect(p.statut).toBe('retenue');
    expect(p.cumul).toBeGreaterThan(1);
    expect(tauxRetard({ ...e, tour: p.tourRetenue + 8 }, p)).toBeCloseTo(tauxRetard({ ...e, tour: p.tourRetenue }, p) + 0.03, 6);
    expect(tauxRetard({ ...e, tour: p.tourRetenue + 400 }, p)).toBeLessThanOrEqual(((e.monde.tauxBCE ?? 2.15) + 18) / 100 + 1e-9);
    expect(ligne(e, 'contribution_ue').recettes).toBeGreaterThan(4.5);
    resoudre(e, 'ue_retenue_commission', 'tenir');
    const cumul = entree(e, 'contribution_ue').pilotage.cumul;
    const x = jouer(e, 3);
    const l = ligne(x, 'contribution_ue');
    expect(l.recettes).toBe(0); // Bruxelles retient les fonds destinés à la France : le gain disparaît
    expect(l.depenses).toBeGreaterThan(0); // intérêts de retard
    expect(entree(x, 'contribution_ue').pilotage.cumul).toBe(cumul);
    const r = resoudre(x, 'ue_retenue_commission', 'payer');
    expect(r.depensesExceptionnelles).toBeCloseTo(cumul, 6);
    expect(entree(x, 'contribution_ue').pilotage).toMatchObject({ statut: 'payee', cumul: 0, gain: 0 });
  });
  it('changer d\'option ne dispense pas de rembourser l\'arriéré', () => {
    const e = avec(5, 'contribution_ue', 'retenue');
    const cumul = entree(e, 'contribution_ue').pilotage.cumul;
    const n = e.depensesTemporaires.length;
    const x = jouerTour(e, { reformes: [{ id: 'contribution_ue', option: 'rabais' }] }, SANS);
    const d = x.depensesTemporaires.slice(n).find((t) => t.poste === 'economieFinances');
    expect(d.valeur * 2).toBeCloseTo(cumul, 6);
  });
});

describe('Taxe sur la malbouffe', () => {
  it('rendements : environ 0,8 (origine), 1,2 (marques) et 3,4 puis 2,5 Md€ par an (composition)', () => {
    expect(BASE_MALBOUFFE).toBe(25);
    expect(rendementMalbouffe('origine', 8)).toBeCloseTo(0.79, 2);
    expect(rendementMalbouffe('marques', 8)).toBeCloseTo(1.18, 2);
    expect(rendementMalbouffe('nutriments', 0)).toBeGreaterThan(3.3);
    expect(rendementMalbouffe('nutriments', 0)).toBeLessThan(3.7);
    expect(rendementMalbouffe('nutriments', 20)).toBeCloseTo(2.53, 2);
  });
  it('hausse des prix une seule fois, annulée si la taxe disparaît ; seule la taxe sur la composition fait économiser l\'Assurance maladie', () => {
    const d = avec(3, 'taxe_malbouffe', 'origine');
    expect(entree(d, 'taxe_malbouffe').pilotage.chocTrimestre).toBeGreaterThan(0.05); // trimestre d'entrée en vigueur
    const e = jouer(d, 1);
    const p = entree(e, 'taxe_malbouffe').pilotage;
    expect(p.effetPrix).toBeGreaterThan(0.05);
    expect(p.chocTrimestre).toBe(0); // le choc n'est appliqué qu'au premier trimestre
    const def2 = trouverReforme('taxe_malbouffe');
    const a = entree(e, 'taxe_malbouffe');
    expect(def2.effets(e, 'origine', 40, a).depenses).toBeUndefined();
    expect(def2.effets(e, 'nutriments', 40, a).depenses.sante).toBeLessThan(0);
    expect(def2.effets(e, 'origine', 8, a).importations).toBeLessThan(def2.effets(e, 'nutriments', 8, a).importations);
    const avant = e.macro.chocsPrixEnAttente[0] ?? 0;
    def2.annuler(e, 'origine');
    expect(e.macro.chocsPrixEnAttente[0]).toBeCloseTo(avant - p.effetPrix, 9);
  });
  it('procédure européenne : taxer selon la composition clôt le litige et triple la recette', () => {
    const e = avec(4, 'taxe_malbouffe', 'origine');
    const prixOrigine = entree(e, 'taxe_malbouffe').pilotage.effetPrix;
    resoudre(e, 'malbouffe_infraction', 'etendre');
    const a = entree(e, 'taxe_malbouffe');
    expect(a.option).toBe('nutriments');
    expect(a.libelleOption).toMatch(/sucrés, salés ou gras/);
    expect(a.pilotage.procedure).toBe('close');
    const x = jouer(e, 2);
    expect(entree(x, 'taxe_malbouffe').pilotage.effetPrix).toBeGreaterThan(2 * prixOrigine);
    expect(ligne(x, 'taxe_malbouffe').recettes).toBeGreaterThan(2.5);
  });
  it('représailles américaines : droits de douane pendant deux ans si la taxe est maintenue', () => {
    const e = avec(4, 'taxe_malbouffe', 'marques');
    resoudre(e, 'malbouffe_represailles', 'tenir');
    const a = entree(e, 'taxe_malbouffe');
    expect(trouverReforme('taxe_malbouffe').effets(e, 'marques', 4, a).exportations).toBeLessThan(0);
    const x = jouer(e, 9);
    const b = entree(x, 'taxe_malbouffe');
    expect(trouverReforme('taxe_malbouffe').effets(x, 'marques', 12, b).exportations).toBeUndefined();
  });
  it('les ménages modestes paient une part plus grande de leur revenu (taxe régressive)', () => {
    const e = avec(6, 'taxe_malbouffe', 'nutriments');
    const eff = trouverReforme('taxe_malbouffe').effets(e, 'nutriments', 4, entree(e, 'taxe_malbouffe'));
    const revenu = (id) => e.statique.menages.find((m) => m.id === id).revenuNet;
    // La taxe est proportionnelle à la dépense : on compare la dépense au revenu, sans l'arrondi à l'euro du montant affiché
    expect(DEPENSE_MALBOUFFE.smic / revenu('smic')).toBeGreaterThan(DEPENSE_MALBOUFFE.couple / revenu('couple'));
    for (const id of ['smic', 'couple']) expect(eff.menages[id][0].montant, id).toBeLessThan(0);
  });
});

describe('Retraites : 68 ans, 60 % répartition et 40 % capitalisation', () => {
  it('40 % d\'environ 28 points de cotisation ; trois rythmes de bascule', () => {
    expect(CIBLE_40).toBeCloseTo(11.2, 6);
    expect(SCENARIOS_68.rapide.rythme).toBeGreaterThan(SCENARIOS_68.autofinance.rythme);
    expect(SCENARIOS_68.jeunes.entrants).toBe(true);
  });
  it('remplace l\'âge légal et le système mixte, et réciproquement', () => {
    expect(remplacements(def('retraite_mixte_68')).map((x) => x.id)).toEqual(['retraites_age', 'capi_mixte', 'capi_transition']);
    for (const id of ['retraites_age', 'capi_mixte', 'capi_transition']) expect(remplacements(def(id)).map((x) => x.id), id).toContain('retraite_mixte_68');
    const e = avec(4, 'retraites_age', 'age_65');
    const x = jouerTour(e, { reformes: [{ id: 'retraite_mixte_68', option: 'autofinance' }] }, SANS);
    expect(entree(x, 'retraites_age')).toBeUndefined();
    expect(x.journal.some((j) => /Âge légal de départ à la retraite est remplacée/.test(j.texte))).toBe(true);
  });
  it('68 ans en 2034, bascule progressive vers 11,2 points, financée d\'abord par les économies dues à l\'âge', () => {
    const e = avec(8, 'retraite_mixte_68', 'autofinance');
    expect(e.retraites).toMatchObject({ calendrier: 'libre', ageCible: 68, rythme: 0.75 });
    const t = e.capitalisation.transition;
    expect(t).toMatchObject({ cible: CIBLE_40, rythme: 0.5, financement: 'age', entrants: false });
    expect(t.points).toBeGreaterThan(0.4);
    expect(t.points).toBeLessThan(1);
    const l = ligne(e, 'retraite_mixte_68');
    expect(l.recettes).toBeLessThan(-3); // cotisations versées aux comptes
    expect(l.note).toMatch(/vers 68/);
    const x = jouer(e, 32);
    expect(x.trimestre.annee).toBeGreaterThanOrEqual(2034);
    expect(x.retraites.ageLegal).toBe(68);
  });
  it('nouveaux entrants : taux cible d\'emblée dans la projection, aucune économie sur la répartition avant leurs départs', () => {
    const e = avec(8, 'retraite_mixte_68', 'jeunes');
    expect(parametresProjection(e).tauxIndividuel).toBeCloseTo(CIBLE_40, 6);
    expect(parametresProjection(e).montee.taux).toBe(0);
    const a = entree(e, 'retraite_mixte_68');
    expect(trouverReforme('retraite_mixte_68').effets(e, 'jeunes', 100, a).depenses.retraites).toBeCloseTo(0, 9); // 25 ans
    const f = avec(8, 'retraite_mixte_68', 'autofinance');
    expect(parametresProjection(f).tauxIndividuel).toBeLessThan(1);
    expect(trouverReforme('retraite_mixte_68').effets(f, 'autofinance', 100, entree(f, 'retraite_mixte_68')).depenses.retraites).toBeLessThan(0);
  });
  it('abandon : retour au calendrier légal et fin de la bascule', () => {
    const e = avec(8, 'retraite_mixte_68', 'rapide');
    trouverReforme('retraite_mixte_68').annuler(e, 'rapide');
    expect(e.capitalisation.transition).toBeNull();
    expect(e.retraites.calendrier).toBe(e.statique.retraites.calendrierLegal);
  });
  it('frais de gestion : 0,8 % par an amputent nettement le capital, à rendement égal', () => {
    const e = avec(8, 'retraite_mixte_68', 'rapide');
    const sans = projeterCapitalisation(parametresProjection(e, { annees: 40 }));
    resoudre(e, 'mixte68_gestion', 'prive');
    expect(e.capitalisation.frais.transition).toBe(0.8);
    const avecFrais = projeterCapitalisation(parametresProjection(e, { annees: 40 }));
    expect(avecFrais.pensionCadre.p50 / sans.pensionCadre.p50).toBeLessThan(0.88);
    // Les frais sont aussi prélevés sur les fonds de la partie
    const x = structuredClone(e); const y = structuredClone(e);
    y.capitalisation.frais = {};
    majCapitalisation(x); majCapitalisation(y);
    expect(x.capitalisation.encours.transition).toBeLessThan(y.capitalisation.encours.transition);
  });
  it('au moins aussi impopulaire que 68 ans seuls', () => {
    const r = def('retraite_mixte_68').reaction(nouvelle(), 'rapide');
    const ref = def('retraites_age').reaction(nouvelle(), 'age_68_rapide');
    expect(r.grief.salaries).toBeGreaterThanOrEqual(ref.grief.salaries);
    expect(r.credibilite).toBeLessThan(ref.credibilite); // la dette de transition inquiète
  });
});

describe('Heures supplémentaires défiscalisées à 100 %', () => {
  it('coûts en plus de l\'exonération actuelle : environ 1, 2,6 et 5 Md€ par an, plus l\'optimisation', () => {
    const e = etat();
    const cout = (o, age) => -Object.values(effetsHeuresSup(e, o, age).recettes).reduce((s, v) => s + v, 0);
    expect(cout('plafond', 1)).toBeCloseTo(1, 6);
    expect(cout('net_total', 1)).toBeCloseTo(2.6, 6);
    expect(cout('zero_charges', 1)).toBeCloseTo(5, 6);
    expect(cout('zero_charges', 20)).toBeCloseTo(5 * (1 + COUT_HEURES_SUP.zero_charges.optimisation), 6);
    expect(effetsHeuresSup(e, 'zero_charges', 20).chomageStructurel).toBeGreaterThan(0); // une heure sup moins chère qu'une embauche
    expect(effetsHeuresSup(e, 'net_total', 20).chomageStructurel).toBeUndefined();
  });
  it('effet sur le travail prudent (évaluation de la loi TEPA) et gain de 60 € par mois pour un couple qui fait 3,8 h sup chacun', () => {
    const e = etat();
    expect(effetsHeuresSup(e, 'zero_charges', 20).offreTravail).toBeLessThanOrEqual(0.1);
    expect(effetsHeuresSup(e, 'net_total', 20).menages.couple[0].montant).toBe(60);
    expect(effetsHeuresSup(e, 'plafond', 20).menages).toBeUndefined();
  });
  it('pas de double comptage : annualisation déjà exonérée, durée légale relevée, option équivalente du temps de travail', () => {
    const e = etat();
    const avecAnnualisation = etat([['annualisation', '1623h_defisc']]);
    expect(effetsHeuresSup(avecAnnualisation, 'zero_charges', 1).recettes.impotRevenu).toBeCloseTo(0.3 * effetsHeuresSup(e, 'zero_charges', 1).recettes.impotRevenu, 9);
    expect(effetsHeuresSup(avecAnnualisation, 'zero_charges', 1).recettes.csg).toBeCloseTo(effetsHeuresSup(e, 'zero_charges', 1).recettes.csg, 9);
    // 39 h : les heures entre 35 et 39 h ne sont plus des heures supplémentaires
    const e39 = etat([], { traitement: 'normal', dureeReference: 39, trimestreDebut: 0 });
    expect(partHeuresSupRestantes(etat())).toBe(1);
    expect(partHeuresSupRestantes(e39)).toBe(0.25);
    expect(effetsHeuresSup(e39, 'plafond', 1).recettes.impotRevenu).toBeCloseTo(0.25 * effetsHeuresSup(e, 'plafond', 1).recettes.impotRevenu, 9);
    // L'option « exonérer totalement les heures sup » du temps de travail n'est plus comptée quand cette réforme est en vigueur
    const x = avec(6, 'temps_travail', 'heures_sup_libres');
    expect(majTempsTravail(x).recettes).toBeLessThan(0);
    x.travail.heuresSupReforme = 'net_total';
    expect(majTempsTravail(x).recettes).toBe(0);
  });
  it('remplace seulement l\'option équivalente du temps de travail, et réciproquement', () => {
    const e = avec(3, 'temps_travail', 'heures_sup_libres');
    const x = jouerTour(e, { reformes: [{ id: 'heures_sup_100', option: 'net_total' }] }, SANS);
    expect(entree(x, 'temps_travail')).toBeUndefined();
    expect(x.travail.heuresSupLibres).toBe(false);
    const f = avec(3, 'temps_travail', '39h_normal');
    const y = jouerTour(f, { reformes: [{ id: 'heures_sup_100', option: 'net_total' }] }, SANS);
    expect(entree(y, 'temps_travail')).toBeDefined();
    const z = jouerTour(jouer(y, 2), { reformes: [{ id: 'temps_travail', option: 'heures_sup_libres' }] }, SANS);
    expect(entree(z, 'heures_sup_100')).toBeUndefined();
    expect(z.travail.heuresSupReforme).toBeNull();
  });
  it('dans la partie : coût budgétaire visible au bilan, heures sup restantes quand la durée légale augmente', () => {
    const e = avec(10, 'heures_sup_100', 'zero_charges');
    expect(e.travail.heuresSupReforme).toBe('zero_charges');
    const l = ligne(e, 'heures_sup_100');
    expect(l.solde).toBeLessThan(-5);
    expect(l.note).toMatch(/en plus de l'exonération actuelle/);
    resoudre(e, 'heures_sup_optimisation', 'controles');
    expect(ligne(e, 'heures_sup_100').solde).toBeGreaterThan(l.solde);
  });
});
