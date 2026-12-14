/**
 * Comparatif international de l'onglet Classements : chômage, R&D, natalité,
 * dépenses sociales. Données sourcées, valeurs du pays joué qui suivent la
 * partie, ordre des classements, sauvegardes antérieures.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, comparatifTries, partSocialeJeu, INDICATEURS_COMPARATIF } from '../src/engine/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (pays = 'france') => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine: 7, mode: 'facile', calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true };
const jouer = (e, n, decisions = {}) => { let x = e; for (let k = 0; k < n; k++) x = jouerTour(x, decisions, SANS); return x; };
const ligne = (e, k, groupe) => {
  const l = comparatifTries(e)[k][groupe].classes;
  const i = l.findIndex((p) => p.id === e.classements.joue);
  return i < 0 ? null : { valeur: l[i].valeur, rang: i + 1, sur: l.length };
};

describe('données du comparatif', () => {
  const cmp = contexte.classements.comparatif;
  const ids = [...new Set([...contexte.classements.pib_monde, ...contexte.classements.zone_euro].map((p) => p.id))];

  it('couvre les 36 pays des classements sur les quatre indicateurs, avec source et période', () => {
    expect(ids).toHaveLength(36);
    for (const id of ids) {
      for (const k of Object.keys(INDICATEURS_COMPARATIF)) {
        const d = cmp.pays[id]?.[k];
        expect(d, `${id} ${k}`).toBeTruthy();
        expect(['officiel', 'secondaire', 'estimation', 'introuvable']).toContain(d.statut);
        if (d.valeur === null) {
          expect(d.statut).toBe('introuvable');
          expect(d.note).toBeTruthy();
        } else {
          expect(Number.isFinite(d.valeur)).toBe(true);
          expect(d.periode, `${id} ${k}`).toBeTruthy();
          expect(d.source, `${id} ${k}`).toBeTruthy();
        }
        if (d.url) expect(d.url).toMatch(/^https:\/\//);
      }
    }
  });

  it('a des valeurs plausibles et des définitions pour chaque indicateur', () => {
    const bornes = { chomage: [1, 20], rd: [0.1, 6], natalite: [4, 25], social: [5, 35] };
    for (const id of ids) {
      for (const [k, [lo, hi]] of Object.entries(bornes)) {
        const x = cmp.pays[id][k].valeur;
        if (x !== null) { expect(x, `${id} ${k}`).toBeGreaterThanOrEqual(lo); expect(x, `${id} ${k}`).toBeLessThanOrEqual(hi); }
      }
    }
    for (const k of Object.keys(INDICATEURS_COMPARATIF)) {
      const m = cmp.indicateurs[k];
      expect(m.titre && m.unite && m.definition && m.jeu).toBeTruthy();
      expect(m.sources.length).toBeGreaterThan(0);
    }
    // Seules les dépenses sociales ont des pays sans série comparable (hors OCDE)
    const manquants = ids.filter((id) => cmp.pays[id].social.valeur === null).sort();
    expect(manquants).toEqual(['BR', 'ID', 'IN', 'RU', 'SA']);
  });
});

describe('classement et valeurs du pays joué', () => {
  it('France au départ : valeurs officielles et rangs enregistrés', () => {
    const e = nouvelle('france');
    expect(ligne(e, 'chomage', 'monde')).toEqual({ valeur: 8.2, rang: 18, sur: 20 });
    expect(ligne(e, 'chomage', 'euro')).toEqual({ valeur: 8.2, rang: 19, sur: 21 });
    expect(ligne(e, 'rd', 'euro').valeur).toBeCloseTo(2.18, 6);
    expect(ligne(e, 'natalite', 'euro')).toEqual({ valeur: 9.6, rang: 3, sur: 21 });
    expect(ligne(e, 'social', 'monde')).toEqual({ valeur: 30.6, rang: 1, sur: 15 });
    expect(e.classements.comparatif.rangsDepart.chomage.monde.FR).toBe(18);
    expect(e.classements.comparatif.rangsDepart.social.euro.FR).toBe(3);
  });

  it('ordre : 1er = chômage le plus faible ; plus forte valeur en tête pour les autres', () => {
    const t = comparatifTries(nouvelle('france'));
    const chom = t.chomage.monde.classes.map((p) => p.valeur);
    expect(chom).toEqual([...chom].sort((a, b) => a - b));
    for (const k of ['rd', 'natalite', 'social']) {
      const v = t[k].euro.classes.map((p) => p.valeur);
      expect(v).toEqual([...v].sort((a, b) => b - a));
    }
    expect(t.chomage.monde.classes[0].id).toBe('RU');
    expect(t.rd.monde.classes[0].id).toBe('KR');
    expect(t.social.monde.absents.map((p) => p.id).sort()).toEqual(['BR', 'ID', 'IN', 'RU', 'SA']);
    expect(t.social.euro.absents).toHaveLength(0);
  });

  it('le pays joué suit la partie (R&D, chômage, dépenses sociales) ; la natalité reste figée', () => {
    const e0 = nouvelle('france');
    const e = jouer(e0, 12, { budget: { recherche: 25, protectionSociale: -8 } });
    const rd = ligne(e, 'rd', 'euro');
    expect(rd.valeur).toBeCloseTo(e.recherche.effortPctPIB, 6); // même définition que le jeu pour la France
    expect(rd.valeur).toBeGreaterThan(2.3);
    expect(rd.rang).toBeLessThan(6);
    expect(ligne(e, 'chomage', 'monde').valeur).toBeCloseTo(8.2 * e.macro.chomage / e0.macro.chomage, 6);
    expect(ligne(e, 'social', 'monde').valeur).toBeCloseTo(30.6 * partSocialeJeu(e) / partSocialeJeu(e0), 6);
    expect(ligne(e, 'social', 'monde').valeur).toBeLessThan(30.6);
    expect(ligne(e, 'natalite', 'euro').valeur).toBe(9.6);
    // Les autres pays ne bougent pas
    const de = comparatifTries(e).chomage.euro.classes.find((p) => p.id === 'DE');
    expect(de.valeur).toBe(4.0);
  });

  it('Allemagne : chômage au sens du BIT, qui varie comme le chômage national suivi par le jeu', () => {
    const e0 = nouvelle('allemagne');
    expect(e0.macro.chomage).toBeCloseTo(6.4, 6);
    expect(ligne(e0, 'chomage', 'euro').valeur).toBeCloseTo(4.0, 6);
    const e = jouer(e0, 8);
    expect(ligne(e, 'chomage', 'euro').valeur).toBeCloseTo(4.0 * e.macro.chomage / 6.4, 6);
  });

  it('États-Unis : hors zone euro ; dépenses sociales au sens de l\'OCDE qui suivent le budget fédéral', () => {
    const e0 = nouvelle('etatsUnis');
    expect(ligne(e0, 'chomage', 'euro')).toBeNull();
    expect(ligne(e0, 'social', 'monde').valeur).toBeCloseTo(19.8, 6);
    expect(partSocialeJeu(e0)).toBeGreaterThan(13);
    expect(partSocialeJeu(e0)).toBeLessThan(17);
    const e = jouer(e0, 4, { budget: { protectionSociale: 15 } });
    expect(ligne(e, 'social', 'monde').valeur).toBeGreaterThan(19.8);
  });

  it('partSocialeJeu : retraites, protection sociale, santé et emploi rapportés au PIB', () => {
    const e = nouvelle('france');
    const somme = ['retraites', 'protectionSociale', 'sante', 'travailEmploi'].reduce((s, id) => s + e.budget[id].montant, 0);
    expect(partSocialeJeu(e)).toBeCloseTo(somme / e.macro.pibNominal * 100, 9);
  });

  it('sauvegarde antérieure sans comparatif : pas d\'erreur, comparatif indisponible', () => {
    const e = nouvelle('france');
    delete e.classements.comparatif;
    expect(comparatifTries(e)).toBeNull();
    const x = jouer(e, 2);
    expect(x.classements.comparatif).toBeUndefined();
    expect(x.classements.dernier.monde).toBeGreaterThan(0);
  });
});
