/**
 * Crédits des ministères fixés en milliards (monnaie courante), au milliard près.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, previsionPolitique } from '../src/engine/index.js';
import { bornesMontant, variationPourMontant, delaiPourMontant, sousPlancher } from '../src/engine/ciblesPIB.js';
import { remaniement } from '../src/engine/politique.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (mode = 'facile', pays = 'france') => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine: 7, mode, calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true };
const jouer = (e, n, premier = {}) => { let x = jouerTour(e, premier, SANS); for (let k = 1; k < n; k++) x = jouerTour(x, {}, SANS); return x; };

describe('Enveloppes en milliards', () => {
  it('défense à 70 Md€ : le montant tombe exactement sur l\'enveloppe et y reste malgré l\'inflation', () => {
    const e = jouer(nouvelle(), 4, { ciblesMd: { defense: 70 } });
    expect(e.ciblesMd.defense).toBe(70);
    expect(e.budget.defense.montant).toBeCloseTo(70, 6);
    const plus = jouer(e, 12);
    expect(plus.macro.niveauPrix).toBeGreaterThan(e.macro.niveauPrix);
    expect(plus.budget.defense.montant).toBeCloseTo(70, 6);
    // Gel en valeur : l'inflation grignote l'enveloppe en volume
    expect(plus.budget.defense.variationVolume).toBeLessThan(e.budget.defense.variationVolume - 1);
  });
  it('santé : l\'enveloppe est tenue même quand les besoins liés au vieillissement augmentent', () => {
    const e = jouer(nouvelle(), 20, { ciblesMd: { sante: 280 } });
    expect(e.budget.sante.facteurBesoins).toBeGreaterThan(1.01);
    expect(e.budget.sante.montant).toBeCloseTo(280, 6);
  });
  it('mode intermédiaire : la hausse est progressive et le délai annoncé est tenu', () => {
    const e0 = nouvelle('intermediaire');
    const delai = delaiPourMontant(e0, 'defense', 70);
    expect(delai).toBeGreaterThan(2);
    expect(delai).toBeLessThan(10);
    const avant = jouer(e0, delai - 1, { ciblesMd: { defense: 70 } });
    expect(avant.budget.defense.montant).toBeLessThan(69.5);
    const apres = jouer(e0, delai + 1, { ciblesMd: { defense: 70 } });
    expect(apres.budget.defense.montant).toBeCloseTo(70, 6);
  });
  it('au milliard près, entre la moitié du niveau de départ et 10 % du PIB', () => {
    const e0 = nouvelle();
    const { min, max, pas } = bornesMontant(e0, 'defense');
    expect(pas).toBe(1);
    expect(min).toBe(30);                                    // moitié de 60 Md€
    expect(max).toBeCloseTo(e0.macro.pibNominal / 10, -1);
    expect(bornesMontant(e0, 'sante').max).toBeGreaterThan(400); // gros poste : une fois et demie le niveau de départ
    let e = jouerTour(e0, { ciblesMd: { culture: 40.4, defense: 1, transports: 1e6 } }, SANS);
    expect(e.ciblesMd.culture).toBe(40);
    expect(e.ciblesMd.defense).toBe(30);
    expect(e.ciblesMd.transports).toBe(bornesMontant(e0, 'transports').max);
    e = jouerTour(e, { ciblesMd: { culture: null, defense: '' } }, SANS);
    expect(e.ciblesMd.culture).toBeUndefined();
    expect(e.ciblesMd.defense).toBeUndefined();
  });
  it('le plancher de 30 % s\'applique si l\'inflation a fait passer l\'enveloppe dessous', () => {
    const e = nouvelle();
    expect(sousPlancher(e, 'defense', 15)).toBe(true);
    expect(variationPourMontant(e, 'defense', 15)).toBeCloseTo(-70, 6);
  });
  it('une enveloppe remplace la cible en % du PIB du même poste, et inversement', () => {
    let e = jouerTour(nouvelle(), { ciblesPIB: { defense: 3.5 } }, SANS);
    e = jouerTour(e, { ciblesMd: { defense: 70 } }, SANS);
    expect(e.ciblesPIB.defense).toBeUndefined();
    expect(e.ciblesMd.defense).toBe(70);
    e = jouerTour(e, { ciblesPIB: { defense: 3 } }, SANS);
    expect(e.ciblesMd.defense).toBeUndefined();
    expect(e.ciblesPIB.defense).toBe(3);
  });
  it('les mesures s\'ajoutent à l\'enveloppe : la politique industrielle n\'est pas absorbée', () => {
    const e = jouer(nouvelle(), 12, { ciblesMd: { economieFinances: 190 }, ciblesPIB: { industrie: 1 } });
    const l = e.budget.economieFinances;
    expect(l.base).toBeCloseTo(190, 6);
    expect(l.ajustementReformes).toBeGreaterThan(5);
    expect(l.montant).toBeCloseTo(190 + l.ajustementReformes, 6);
  });
  it('emploi : l\'enveloppe porte sur les crédits votés, les allocations suivent le chômage', () => {
    const e = jouer(nouvelle(), 8, { ciblesMd: { travailEmploi: 50 } });
    expect(e.budget.travailEmploi.base).toBeCloseTo(50, 6);
    expect(Math.abs(e.budget.travailEmploi.montant - 50)).toBeGreaterThan(0.01);
  });
  it('supprimer l\'enveloppe revient au curseur en volume sans saut', () => {
    const e = jouer(nouvelle(), 4, { ciblesMd: { defense: 70 } });
    const v = e.budget.defense.variationVolume;
    const f = jouerTour(e, { ciblesMd: { defense: null }, budget: { defense: v } }, SANS);
    expect(f.ciblesMd.defense).toBeUndefined();
    expect(f.budget.defense.variationVolume).toBeCloseTo(v, 6);
    expect(Math.abs(f.budget.defense.montant - 70)).toBeLessThan(1);
  });
  it('les retraites restent pilotées par leurs règles', () => {
    const e = jouerTour(nouvelle(), { ciblesMd: { retraites: 300 } }, SANS);
    expect(e.ciblesMd?.retraites).toBeUndefined();
  });
  it('les partis jugent le budget sur l\'enveloppe visée', () => {
    const e = nouvelle();
    const p = previsionPolitique(e, { ciblesMd: { defense: 90 } });
    expect(p.budget.pour + p.budget.contre).toBeGreaterThan(0);
  });
  it('un gouvernement renversé avec son budget ramène les enveloppes de début d\'année', () => {
    const e = jouerTour(nouvelle(), { ciblesMd: { defense: 75 } }, SANS);
    remaniement(e, { budget: true });
    expect(e.ciblesMd.defense).toBeUndefined();
  });
  it('fonctionne aussi en dollars pour le budget fédéral américain', () => {
    const e0 = nouvelle('facile', 'etatsUnis');
    const id = Object.keys(e0.budget).find((k) => k === 'defense');
    const cible = Math.round(e0.budget[id].montant) + 50;
    const e = jouer(e0, 6, { ciblesMd: { [id]: cible } });
    expect(e.budget[id].montant).toBeCloseTo(cible, 6);
  });
});
