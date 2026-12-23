/**
 * Bilan du trimestre : note en étoiles, Une du journal, série et stature.
 */
import { describe, it, expect } from 'vitest';
import { noteTrimestre, uneDuTrimestre, serieBonsTrimestres, stature, etoiles, STATURES } from '../src/ui/bilan.js';

const h = (x = {}) => ({ croissanceA: 1, chomage: 8, deficit: 5, dette: 115, inflation: 2, taux10: 3.5, popularite: 26, cohesion: 70, ...x });

describe('Bilan du trimestre', () => {
  it('note : un bon trimestre gagne des étoiles, un budget rejeté en coûte', () => {
    const bon = noteTrimestre(h(), h({ chomage: 7.8, deficit: 4.8, popularite: 28 }), { budget: { adopte: true } });
    expect(bon.etoiles).toBeGreaterThanOrEqual(4);
    expect(bon.meilleur).not.toBeNull();
    const mauvais = noteTrimestre(h(), h({ chomage: 8.3, popularite: 23 }), { budget: { adopte: false } });
    expect(mauvais.etoiles).toBeLessThanOrEqual(2);
    expect(mauvais.pire.cle).toBeDefined();
    expect(etoiles(Number.NaN)).toBe(3);
  });

  it('un budget passé en force ou une note dégradée plafonnent la note', () => {
    const net = h({ chomage: 7.4, deficit: 4.4, popularite: 31, croissanceA: 2 });
    const plein = noteTrimestre(h(), net, { budget: { adopte: true, pour: 300, contre: 200 } }, 'semestre');
    const force = noteTrimestre(h(), net, { budget: { adopte: true, pour: 160, contre: 298, censure: { voix: 260, majorite: 289, adoptee: false } } }, 'semestre');
    expect(plein.points).toBeGreaterThan(force.points);
    const degrade = noteTrimestre(h(), net, { budget: { adopte: true, pour: 300, contre: 200 }, notation: [{ action: 'degradation' }] }, 'semestre');
    expect(degrade.etoiles).toBeLessThanOrEqual(3);
    expect(degrade.libelle).toMatch(/semestre/i);
    const chute = noteTrimestre(h(), net, { budget: { adopte: false, censure: { voix: 300, majorite: 289, adoptee: true } } }, 'semestre');
    expect(chute.etoiles).toBeLessThanOrEqual(3);
  });

  it('un scrutin perdu retire des étoiles, davantage s\'il est national', () => {
    const net = h({ chomage: 7.4, deficit: 4.4, popularite: 31, croissanceA: 2 });
    expect(noteTrimestre(h(), net, {}, 'semestre').etoiles).toBe(5);
    expect(noteTrimestre(h(), net, {}, 'semestre', ['europeennes']).etoiles).toBe(4);
    const national = noteTrimestre(h(), net, {}, 'semestre', ['mi_mandat']);
    expect(national.etoiles).toBe(3);
    expect(national.libelle).toBe('Semestre contrasté');
  });

  it('un indicateur affiché « stable » n\'est ni un point fort ni un point faible', () => {
    const n = noteTrimestre(h(), h({ chomage: 8.04, deficit: 4.5 }), {}, 'semestre');
    expect(n.pire).toBeNull();
    expect(n.meilleur.cle).toBe('deficit');
  });

  it('la Une met en avant le budget, puis les succès et les indicateurs marquants', () => {
    const une = uneDuTrimestre(h(), h({ chomage: 7.5 }), { budget: { adopte: true, procedure: '49.3' }, succes: [{ nom: 'Premier budget' }] }, { pays: 'france' });
    expect(une.titre).toBe('Le budget adopté grâce au 49.3');
    expect(une.sousTitre).toBe('Exploit : Premier budget');
    expect(uneDuTrimestre(h(), h(), {}, {}).titre).toBe('Un trimestre sans secousse');
  });

  it('série et stature s\'accumulent au fil des trimestres', () => {
    const historique = [h(), h({ popularite: 27 }), h({ popularite: 28 }), h({ popularite: 29 })];
    expect(serieBonsTrimestres(historique, 4)).toBe(3);
    expect(serieBonsTrimestres(historique, 2)).toBe(0);
    const s = stature(historique);
    expect(s.total).toBeGreaterThan(0);
    expect(s.titre).toBe(STATURES[s.rang].titre);
    expect(s.progression).toBeGreaterThan(0);
  });
});
