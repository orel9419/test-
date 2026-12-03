/**
 * Taxe de 15 € par touriste étranger affectée au désendettement, et 500 Md€
 * d'investissements sans impôt en cinq ans.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import { EVENEMENTS } from '../src/engine/evenements.js';
import { risqueConstitutionnel } from '../src/engine/constitution.js';
import { REFORMES_TOURISME_INVESTISSEMENT, comptesTaxeTouristes, fluxInvestissement, gainIndustrieInvestissement, coutsInvestissement } from '../src/data/reformesTourismeInvestissement.js';
import { REFORMES } from '../src/data/reformes.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = () => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 7, mode: 'intermediaire', calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
const jouer = (e, n, premier = {}) => { let x = jouerTour(e, premier, SANS); for (let k = 1; k < n; k++) x = jouerTour(x, {}, SANS); return x; };
const entree = (e, id) => e.reformes.actives.find((a) => a.id === id);

describe('Catalogue', () => {
  it('deux réformes complètes, avec fiche d\'impact et sources', () => {
    for (const id of ['taxe_entree_touristes', 'investissement_sans_impot']) {
      const r = REFORMES.find((x) => x.id === id);
      expect(r, id).toBeTruthy();
      expect(r.options).toHaveLength(3);
      expect(r.fiche).toHaveLength(9);
      expect(r.sources.length).toBeGreaterThanOrEqual(4);
    }
    expect(REFORMES.find((x) => x.id === 'taxe_entree_touristes').categorie).toBe('dette');
    expect(REFORMES.find((x) => x.id === 'investissement_sans_impot').categorie).toBe('croissance');
    expect(REFORMES_TOURISME_INVESTISSEMENT).toHaveLength(2);
  });
});

describe('Taxe de 15 € par touriste étranger', () => {
  it('rapporte environ 0,8 Md€ net par an si tous les étrangers paient, 0,4 Md€ pour les non-Européens', () => {
    expect(comptesTaxeTouristes('tous', 0).net).toBeGreaterThan(0.7);
    expect(comptesTaxeTouristes('tous', 0).net).toBeLessThan(0.9);
    expect(comptesTaxeTouristes('hors_ue', 0).net).toBeGreaterThan(0.3);
    expect(comptesTaxeTouristes('hors_ue', 0).net).toBeLessThan(0.5);
    // Le guide numérique coûte moins que le guide papier
    expect(comptesTaxeTouristes('hors_ue_numerique', 0).net).toBeGreaterThan(comptesTaxeTouristes('hors_ue', 0).net);
  });
  it('réduit la dette et s\'éteint au bout de dix ans', () => {
    const avec = jouer(nouvelle(), 20, { reformes: [{ id: 'taxe_entree_touristes', option: 'tous' }] });
    const sans = jouer(nouvelle(), 20);
    expect(avec.finances.dette).toBeLessThan(sans.finances.dette - 2);
    const def = REFORMES.find((x) => x.id === 'taxe_entree_touristes');
    expect(def.effets(avec, 'tous', 40)).toEqual({});
    expect(entree(avec, 'taxe_entree_touristes').pilotage.desendettement).toBeGreaterThan(2.5);
    expect(def.note(avec, entree(avec, 'taxe_entree_touristes'))).toMatch(/désendettement/);
  });
  it('procédure européenne seulement si les Européens paient', () => {
    const ev = EVENEMENTS.find((x) => x.id === 'touristes_procedure_ue');
    const tous = jouer(nouvelle(), 3, { reformes: [{ id: 'taxe_entree_touristes', option: 'tous' }] });
    const horsUE = jouer(nouvelle(), 3, { reformes: [{ id: 'taxe_entree_touristes', option: 'hors_ue' }] });
    expect(ev.condition(tous)).toBe(true);
    expect(ev.condition(horsUE)).toBe(false);
  });
});

describe('500 Md€ d\'investissements sans impôt', () => {
  it('500 Md€ investis en cinq ans, puis plus rien', () => {
    let total = 0;
    for (let age = 0; age < 24; age++) total += fluxInvestissement('cac40', age) / 4;
    expect(total).toBeCloseTo(500, 6);
    expect(fluxInvestissement('cac40', 20)).toBe(0);
  });
  it('aucun impôt pendant dix ans : sociétés pendant les investissements, sites et salaires ensuite', () => {
    const e = jouer(nouvelle(), 21, { reformes: [{ id: 'investissement_sans_impot', option: 'cac40' }] });
    const p = entree(e, 'investissement_sans_impot').pilotage;
    expect(p.investi).toBeCloseTo(500, 0);
    const pendant = coutsInvestissement(e, 'cac40', 10, p);
    const apres = coutsInvestissement(e, 'cac40', 24, p);
    const fin = coutsInvestissement(e, 'cac40', 40, p);
    expect(pendant.is).toBeGreaterThan(20);
    expect(apres.is).toBe(0);
    expect(apres.salaires).toBeGreaterThan(10);   // 500 000 emplois exonérés
    expect(fin.total).toBe(0);
  });
  it('relance l\'activité et l\'industrie, mais creuse la dette (version CAC 40)', () => {
    const avec = jouer(nouvelle(), 16, { reformes: [{ id: 'investissement_sans_impot', option: 'cac40' }] });
    const sans = jouer(nouvelle(), 16);
    expect(avec.macro.pibReel).toBeGreaterThan(sans.macro.pibReel * 1.005);
    expect(avec.macro.chomage).toBeLessThan(sans.macro.chomage);
    expect(avec.finances.dette).toBeGreaterThan(sans.finances.dette + 30);
    expect(gainIndustrieInvestissement(avec)).toBeGreaterThan(0.5);
  });
  it('Bruxelles enquête sur l\'aide réservée au CAC 40, pas sur la mesure générale', () => {
    const ev = EVENEMENTS.find((x) => x.id === 'investissement_aide_etat');
    const cac = jouer(nouvelle(), 3, { reformes: [{ id: 'investissement_sans_impot', option: 'cac40' }] });
    const toutes = jouer(nouvelle(), 3, { reformes: [{ id: 'investissement_sans_impot', option: 'toutes' }] });
    expect(ev.condition(cac)).toBe(true);
    expect(ev.condition(toutes)).toBe(false);
    // Ouvrir le dispositif à toutes les entreprises change l'option en cours
    ev.choix.find((c) => c.id === 'ouvrir').effets(cac);
    expect(entree(cac, 'investissement_sans_impot').option).toBe('toutes');
  });
  it('risque constitutionnel plus fort quand l\'exonération touche l\'impôt sur le revenu de certains salariés', () => {
    expect(risqueConstitutionnel('france', 'investissement_sans_impot', 'cac40').risque).toBeGreaterThan(risqueConstitutionnel('france', 'investissement_sans_impot', 'conditionne').risque);
  });
});
