/**
 * Cibles de dépense en % du PIB : recherche (effort total de R&D), défense,
 * sécurité et justice.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, previsionPolitique } from '../src/engine/index.js';
import { effortRD, montantPourEffortRD, partPIB, variationPourCible, delaiPourCible, bornesCible } from '../src/engine/ciblesPIB.js';
import { remaniement } from '../src/engine/politique.js';
import { gainPolitiqueIndustrielle, supplementIndustrie, delaiIndustrie } from '../src/engine/industrie.js';
import { tableauSouverainete } from '../src/engine/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (mode = 'facile') => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 7, mode, calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true };
const jouer = (e, n, premier = {}) => { let x = jouerTour(e, premier, SANS); for (let k = 1; k < n; k++) x = jouerTour(x, {}, SANS); return x; };

describe('Comptabilité de la R&D', () => {
  it('part de l\'effort réel de départ (2,18 % du PIB en France)', () => {
    const e = nouvelle();
    expect(effortRD(e)).toBeCloseTo(2.18, 6);
    expect(partPIB(e, 'recherche')).toBeCloseTo(2.18, 6);
  });
  it('le montant calculé pour une cible redonne bien cette cible', () => {
    const e = nouvelle();
    for (const cible of [1.5, 3, 5, 10]) expect(effortRD(e, montantPourEffortRD(e, cible))).toBeCloseTo(cible, 6);
  });
  it('l\'État paie la part publique, la recherche privée suit en partie', () => {
    const e = nouvelle();
    const surcout = montantPourEffortRD(e, 3) - e.budget.recherche.montant;
    const gainTotal = (3 - 2.18) / 100 * e.macro.pibNominal;
    // Le poste public augmente plus que la R&D totale (il finance aussi l'enseignement), mais l'effet de levier privé aide
    expect(surcout).toBeGreaterThan(gainTotal * 0.8);
    expect(surcout).toBeLessThan(gainTotal * 1.5);
  });
});

describe('Cibles en % du PIB', () => {
  it('une cible de défense à 3,5 % du PIB est atteinte puis suit le PIB', () => {
    const e = jouer(nouvelle(), 12, { ciblesPIB: { defense: 3.5 } });
    expect(e.ciblesPIB.defense).toBe(3.5);
    expect(partPIB(e, 'defense')).toBeCloseTo(3.5, 1);
    const plus = jouer(e, 4);
    expect(plus.budget.defense.montant).toBeGreaterThan(e.budget.defense.montant); // le PIB nominal grandit
    expect(partPIB(plus, 'defense')).toBeCloseTo(3.5, 1);
  });
  it('mode intermédiaire : la hausse est progressive et le délai annoncé est réaliste', () => {
    const e0 = nouvelle('intermediaire');
    const delai = delaiPourCible(e0, 'defense', 3.5);
    expect(delai).toBeGreaterThan(8);
    expect(delai).toBeLessThan(30);
    const e = jouer(e0, 4, { ciblesPIB: { defense: 3.5 } });
    expect(partPIB(e, 'defense')).toBeGreaterThan(2.1);
    expect(partPIB(e, 'defense')).toBeLessThan(3);
  });
  it('R&D : la cible porte sur l\'effort total, public et privé', () => {
    const e = jouer(nouvelle(), 12, { ciblesPIB: { recherche: 4 } });
    expect(e.recherche.effortPctPIB).toBeCloseTo(4, 1);
    expect(e.budget.recherche.montant).toBeGreaterThan(2 * nouvelle().budget.recherche.montant);
  });
  it('les cibles sont bornées à 10 % du PIB et null revient au curseur en volume', () => {
    let e = jouerTour(nouvelle(), { ciblesPIB: { interieurJustice: 50 } }, SANS);
    expect(e.ciblesPIB.interieurJustice).toBe(10);
    e = jouerTour(e, { ciblesPIB: { interieurJustice: null } }, SANS);
    expect(e.ciblesPIB.interieurJustice).toBeUndefined();
    expect(bornesCible(e, 'recherche').max).toBe(10);
  });
  it('la cible remplace la variation en volume, sans plafond de +30 %', () => {
    const e = nouvelle();
    expect(variationPourCible(e, 'defense', 6)).toBeGreaterThan(150);
    const p = previsionPolitique(e, { ciblesPIB: { defense: 6 } });
    expect(p.budget.pour + p.budget.contre).toBeGreaterThan(0);
  });
  it('un gouvernement renversé avec son budget ramène les cibles de début d\'année', () => {
    const e = jouerTour(nouvelle(), { ciblesPIB: { defense: 5 } }, SANS);
    remaniement(e, { budget: true });
    expect(e.ciblesPIB.defense).toBeUndefined();
  });
});

describe('Capacité d\'absorption', () => {
  it('au-delà d\'un doublement, l\'effort de R&D rapporte moins au stock de recherche', () => {
    const fort = jouer(nouvelle(), 40, { ciblesPIB: { recherche: 10 } });
    const moyen = jouer(nouvelle(), 40, { ciblesPIB: { recherche: 4 } });
    const ratioDepense = fort.budget.recherche.montant / moyen.budget.recherche.montant;
    const ratioStock = fort.stocks.recherche.niveau / moyen.stocks.recherche.niveau;
    expect(ratioDepense).toBeGreaterThan(2.5);
    expect(ratioStock).toBeLessThan(ratioDepense * 0.8);
  });
});

describe('Tous les postes en % du PIB', () => {
  it('éducation : une cible de 5 % du PIB est atteinte', () => {
    const e = jouer(nouvelle(), 12, { ciblesPIB: { education: 5 } });
    expect(partPIB(e, 'education')).toBeCloseTo(5, 1);
  });
  it('bornes adaptées à la taille du poste', () => {
    const e = nouvelle();
    expect(bornesCible(e, 'sante').max).toBeGreaterThan(12);         // environ 9 % du PIB au départ
    expect(bornesCible(e, 'affairesEtrangeres').pas).toBe(0.01);     // petit poste, réglé au centième
    expect(bornesCible(e, 'education').max).toBe(10);
  });
  it('les retraites restent pilotées par leurs règles', () => {
    const e = jouerTour(nouvelle(), { ciblesPIB: { retraites: 10 } }, SANS);
    expect(e.ciblesPIB?.retraites).toBeUndefined();
  });
});

describe('Politique industrielle', () => {
  it('l\'effort monte progressivement et le délai annoncé est tenu', () => {
    const e0 = nouvelle('intermediaire');
    const delai = delaiIndustrie(e0, 1);
    expect(delai).toBe(8);
    const e = jouer(e0, delai, { ciblesPIB: { industrie: 1 } });
    expect(e.politiqueIndustrielle.effort).toBeCloseTo(1, 6);
    expect(supplementIndustrie(e)).toBeCloseTo(0.008 * e.macro.pibNominal, 3);
  });
  it('le supplément passe par le budget et fait monter l\'industrie', () => {
    const avec = jouer(nouvelle(), 24, { ciblesPIB: { industrie: 2 } });
    const sans = jouer(nouvelle(), 24);
    expect(avec.budget.economieFinances.montant).toBeGreaterThan(sans.budget.economieFinances.montant + 10);
    expect(gainPolitiqueIndustrielle(avec)).toBeGreaterThan(1);
    expect(gainPolitiqueIndustrielle(sans)).toBe(0);
    expect(tableauSouverainete(avec).indicateurs.industrie).toBeGreaterThan(11.8);
    expect(avec.finances.detteRatio).toBeGreaterThan(sans.finances.detteRatio);
  });
  it('rendements décroissants : dix fois plus d\'argent ne fait pas dix fois plus d\'industrie', () => {
    const un = jouer(nouvelle(), 40, { ciblesPIB: { industrie: 1 } });
    const dix = jouer(nouvelle(), 40, { ciblesPIB: { industrie: 10 } });
    expect(gainPolitiqueIndustrielle(dix)).toBeLessThan(4 * gainPolitiqueIndustrielle(un));
    expect(gainPolitiqueIndustrielle(dix)).toBeLessThan(8);
  });
  it('réservée à la France', () => {
    const de = creerPartie({ pays: 'allemagne', donnees: lire('allemagne'), contexte, graine: 7, mode: 'facile' });
    expect(de.politiqueIndustrielle).toBeNull();
    const e = jouerTour(de, { ciblesPIB: { industrie: 3 } }, SANS);
    expect(e.ciblesPIB?.industrie).toBeUndefined();
  });
});
