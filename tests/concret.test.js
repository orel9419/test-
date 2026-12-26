/**
 * Chiffres parlants : équivalences concrètes des indicateurs (par habitant,
 * par seconde, en nombre de chômeurs, en prix d'un panier de courses).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, chiffresParlants, variationsParlantes, effectif, montant, parHabitant, parSeconde, chomeurs, comparaisonBudget, coutParHabitant, POPULATIONS } from '../src/engine/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (pays = 'france') => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine: 5, mode: 'facile' });
const SANS = { evenementsActifs: false, sansPolitique: true };
const sansEspaces = (s) => s.replace(/\s/g, ' ');

describe('Chiffres parlants', () => {
  it('populations sourcées (Insee, Destatis, Census Bureau)', () => {
    expect(POPULATIONS.france.habitants).toBe(69.1);
    expect(POPULATIONS.allemagne.habitants).toBe(83.5);
    expect(POPULATIONS.etatsUnis.habitants).toBe(341.8);
    for (const p of Object.values(POPULATIONS)) expect(p.adultes).toBeLessThan(p.habitants);
  });

  it('mise en forme lisible des effectifs et des montants', () => {
    expect(sansEspaces(effectif(2.67))).toBe('2,7 millions');
    expect(sansEspaces(effectif(1.0))).toBe('1,0 million');
    expect(sansEspaces(effectif(0.53))).toBe('530 000');
    expect(sansEspaces(effectif(0.0456))).toBe('46 000');
    expect(sansEspaces(effectif(-0.018))).toBe('18 000');
    expect(sansEspaces(montant(52645))).toBe('52 600 €');
    expect(sansEspaces(montant(1234, '$'))).toBe('1 230 $');
    expect(sansEspaces(montant(9.84))).toBe('9,8 €');
  });

  it('conversions : par habitant, par seconde, chômeurs', () => {
    const e = nouvelle();
    expect(parHabitant(e, 69.1)).toBeCloseTo(1000, 6); // 69,1 Md€ = 1 000 € par habitant
    expect(parSeconde(31.5576)).toBeCloseTo(1000, 6); // 31,56 Md€ par an = 1 000 € par seconde
    expect(chomeurs(e)).toBeCloseTo(e.macro.populationActive * e.macro.chomage / 100, 10);
  });

  it('les grands indicateurs de départ ramenés à une échelle humaine (France)', () => {
    const e = nouvelle();
    const p = chiffresParlants(e);
    const detteHab = e.finances.dette * 1000 / 69.1;
    expect(sansEspaces(p.dette)).toContain(`${sansEspaces(montant(detteHab))} par habitant`);
    expect(p.chomage).toMatch(/millions? de chômeurs/);
    expect(p.deficit).toMatch(/empruntés chaque seconde/);
    expect(p.inflation).toMatch(/un panier de 100/);
    expect(p.interets).toMatch(/plus que le budget de la Défense/); // 79 Md€ d'intérêts, 60 Md€ pour les armées au départ
    expect(p.popularite).toMatch(/de Français adultes vous approuvent/);
    expect(p.emissions).toMatch(/t de CO₂e par habitant/);
    expect(p.croissance).toMatch(/−.*de richesse/); // −0,2 % sur un an au troisième trimestre 2026 (Insee)
  });

  it('élision et comparaisons selon le pays', () => {
    expect(chiffresParlants(nouvelle('allemagne')).popularite).toMatch(/d'Allemands adultes/);
    expect(chiffresParlants(nouvelle('etatsUnis')).popularite).toMatch(/d'Américains adultes/);
    expect(chiffresParlants(nouvelle('etatsUnis')).dette).toMatch(/\$ par habitant/);
    const e = nouvelle();
    expect(comparaisonBudget(e, 1)).toBeNull();
    expect(comparaisonBudget(e, e.budget.education.montant * 2.5)).toMatch(/fois le budget de l'Éducation/);
    expect(coutParHabitant(e, 10)).toMatch(/par habitant et par an/);
  });

  it('variations d\'un trimestre : chômeurs en plus ou en moins, déficit, popularité', () => {
    const e = nouvelle();
    const h0 = e.historique.at(-1);
    const pire = { ...h0, chomage: h0.chomage + 0.2, deficit: h0.deficit + 0.5, popularite: h0.popularite - 3, croissanceA: 1 };
    const v = variationsParlantes(e, h0, pire);
    const attendu = e.macro.populationActive * 0.2 / 100; // en millions
    expect(sansEspaces(v.chomage)).toContain(`${sansEspaces(effectif(attendu))} chômeurs de plus`);
    expect(v.deficit).toMatch(/Md€ de déficit en plus par an/);
    expect(v.popularite).toMatch(/de moins vous approuvent/);
    expect(v.croissanceA).toMatch(/de richesse par habitant/);
    const mieux = variationsParlantes(e, h0, { ...h0, chomage: h0.chomage - 0.1 });
    expect(mieux.chomage).toMatch(/de moins$/);
    expect(variationsParlantes(e, null, h0)).toEqual({});
  });

  it('la presse donne l\'équivalent concret des variations économiques', () => {
    let e = nouvelle();
    let trouve = false;
    for (let k = 0; k < 6 && !trouve; k++) {
      e = jouerTour(e, {}, { evenementsActifs: false });
      trouve = (e.presse?.editions.at(-1)?.sujets ?? []).some((s) => s.id?.startsWith('eco-') && /Concrètement : /.test(s.chapo ?? ''));
    }
    expect(trouve).toBe(true);
    expect(Number.isFinite(jouerTour(nouvelle(), {}, SANS).social.popularite)).toBe(true);
  });
});
