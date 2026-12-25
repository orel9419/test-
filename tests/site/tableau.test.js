/** Tableau de bord privé : calculs sur les données du serveur. */
import { describe, expect, it } from 'vitest';
import { classement, graduations, joursDe, nomDe, pointsAVoir, preparer } from '../../site/script/tableau.js';

const JOUR = 86_400_000;
const donnees = (plus = {}) => ({
  periode: { debut: '2027-01-30', fin: '2027-02-02' },
  series: [
    { jour: '2027-01-30', mesure: 'visiteur', detail: 'jour', valeur: 10 }, { jour: '2027-02-02', mesure: 'visiteur', detail: 'jour', valeur: 30 },
    { jour: '2027-02-02', mesure: 'partie', detail: 'commencee', valeur: 8 },
  ],
  details: [
    { mesure: 'visiteur', detail: 'jour', valeur: 40 }, { mesure: 'visite', detail: 'jouer', valeur: 20 }, { mesure: 'visite', detail: 'accueil', valeur: 30 }, { mesure: 'partie', detail: 'commencee', valeur: 8 },
    { mesure: 'formule', detail: 'classique', valeur: 5 }, { mesure: 'avancee', detail: '1', valeur: 4 }, { mesure: 'source', detail: 'google', valeur: 25 }, { mesure: 'campagne', detail: 'reddit-janvier', valeur: 5 }, { mesure: 'pays', detail: 'FR', valeur: 45 },
  ],
  avant: [{ mesure: 'visiteur', detail: 'jour', valeur: 20 }],
  revenus: [{ jour: '2027-01-31', source: 'publicite', centimes: 150 }, { jour: '2027-02-01', source: 'premium', centimes: 399 }],
  revenusAvant: [],
  erreurs: [],
  technique: { base: { octets: 1e6, capacite: 1e8 }, ecritures: { nombre: 10, plafond: 1000 } },
  etat: {},
  ...plus,
});

describe('tableau de bord', () => {
  it('chaque jour de la période a une valeur, même sans visite', () => {
    expect(joursDe({ debut: '2027-01-30', fin: '2027-02-02' })).toEqual(['2027-01-30', '2027-01-31', '2027-02-01', '2027-02-02']);
    expect(joursDe({ debut: '2027-03-27', fin: '2027-03-29' })).toHaveLength(3); // passage à l'heure d'été
    const p = preparer(donnees());
    expect(p.visiteurs).toEqual([10, 0, 0, 30]);
    expect(p.parties).toEqual([0, 0, 0, 8]);
    expect(p.revenus).toEqual({ publicite: [0, 1.5, 0, 0], premium: [0, 0, 3.99, 0] });
  });

  it('chiffres clés, comparaison avec la période précédente et revenu pour mille visites', () => {
    const { chiffres, parcours, provenance } = preparer(donnees());
    const c = Object.fromEntries(chiffres.map((x) => [x.id, x]));
    expect(c.visiteurs).toMatchObject({ valeur: 40, avant: 20 });
    expect(c.revenus.valeur).toBeCloseTo(5.49);
    expect(c.revenus.aide).toContain('109,80 € pour 1 000 visites');
    expect(parcours.slice(0, 3).map((l) => l.part)).toEqual([1, 0.25, 0.2]);
    expect(provenance[0]).toEqual({ nom: 'Google', valeur: 25 });
    expect(provenance[1].nom).toBe('Campagne «\u00a0reddit-janvier\u00a0»');
  });

  it('sans revenus, aucune courbe à zéro ; sans visites, aucune division par zéro', () => {
    const p = preparer(donnees({ details: [], avant: [], series: [], revenus: [] }));
    expect(p.revenus).toBe(null);
    expect(p.parcours.every((l) => l.part === null)).toBe(true);
    expect(p.chiffres.find((c) => c.id === 'revenus').aide).toContain('Rien tant que');
  });

  it('un classement long regroupe la fin sans rien perdre', () => {
    const lignes = Array.from({ length: 12 }, (_, i) => ({ mesure: 'site', detail: `site${i}.exemple`, valeur: 12 - i }));
    const c = classement(lignes, ['site'], 5);
    expect(c).toHaveLength(5);
    expect(c.at(-1)).toMatchObject({ nom: '8 autres', reste: true });
    expect(c.reduce((n, l) => n + l.valeur, 0)).toBe(78);
    expect(nomDe('pays', 'FR')).toBe('France');
    expect(nomDe('pays', 'XX')).toBe('Inconnu');
  });

  it('signale ce qui demande une action, et rien quand tout va bien', () => {
    const maintenant = Date.parse('2027-02-02T12:00:00Z');
    expect(pointsAVoir(donnees({ etat: { entretien: { le: maintenant - 3_600_000 }, 'copie-de-secours': { le: maintenant - JOUR } } }), maintenant)).toEqual([]);
    const points = pointsAVoir(donnees({
      erreurs: [{ nombre: 25, resolue_le: null }, { nombre: 90, resolue_le: 1 }],
      technique: { base: { octets: 95e6, capacite: 1e8 }, ecritures: { nombre: 1000, plafond: 1000 } },
      etat: { entretien: { le: maintenant - 3 * JOUR }, 'copie-de-secours': { le: maintenant - 10 * JOUR } },
    }), maintenant);
    expect(points.map((p) => p.niveau)).toEqual(['critique', 'critique', 'attention', 'attention', 'attention']);
    expect(points[1].texte).toContain('1 erreur à examiner');
  });

  it('graduations rondes, de zéro au-dessus du maximum', () => {
    expect(graduations(0)).toEqual([0, 1]);
    expect(graduations(3)).toEqual([0, 1, 2, 3]);
    for (const max of [1, 7, 42, 99, 101, 12345, 0.37]) {
      const g = graduations(max);
      expect(g[0]).toBe(0);
      expect(g.at(-1)).toBeGreaterThanOrEqual(max);
      expect(g.length, String(max)).toBeLessThanOrEqual(6);
    }
  });
});
