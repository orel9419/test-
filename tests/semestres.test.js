/**
 * Rythme semestriel : un tour de jeu = six mois, simulés trimestre par
 * trimestre. Les parties sauvegardées avant le changement restent au
 * trimestre.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, apercuDecisions } from '../src/engine/index.js';
import { resumerPartie } from '../src/engine/comparaison.js';
import {
  libellePeriode, libellePeriodePartie, trimestresDuTour, compterTours, dureeTrimestres, tourDeJeu, nbToursDeJeu,
  voteBudgetPendantLeTour, trimestresCouverts, dateDuTour, moisDuTour,
} from '../src/engine/calendrier.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 11, calendrier: 'horizon2050', mode: 'facile', rythme: 'semestre', ...options });
const SANS = { evenementsActifs: false, sansPolitique: true };

describe('Calendrier semestriel', () => {
  it('nomme les périodes de jeu', () => {
    expect(libellePeriode({ annee: 2027, t: 1 })).toBe('1er semestre 2027');
    expect(libellePeriode({ annee: 2027, t: 3 })).toBe('2e semestre 2027');
    expect(libellePeriode({ annee: 2026, t: 4 })).toBe('Fin 2026 (oct.-déc.)');
    expect(libellePeriode({ annee: 2026, t: 4 }, 'trimestre')).toBe('T4 2026');
  });

  it('compte deux trimestres par tour, sauf pour finir l\'année entamée', () => {
    expect(trimestresDuTour({ annee: 2027, t: 1 })).toBe(2);
    expect(trimestresDuTour({ annee: 2027, t: 3 })).toBe(2);
    expect(trimestresDuTour({ annee: 2026, t: 4 })).toBe(1);
    expect(trimestresDuTour({ annee: 2027, t: 1 }, 'trimestre')).toBe(1);
    // Du T4 2026 au T4 2050 : 97 trimestres = 1 + 48 semestres
    expect(compterTours({ annee: 2026, t: 4 }, 97)).toBe(49);
  });

  it('écrit les durées en mois et en années', () => {
    expect(dureeTrimestres(0)).toBe('immédiatement');
    expect(dureeTrimestres(2)).toBe('6 mois');
    expect(dureeTrimestres(4)).toBe('1 an');
    expect(dureeTrimestres(10)).toBe('2 ans et demi');
    expect(dureeTrimestres(5)).toBe('1 an et 3 mois');
  });
});

describe('Partie au semestre', () => {
  it('commence par la fin de 2026, puis avance de six mois par tour', () => {
    let e = nouvelle();
    expect(e.rythme).toBe('semestre');
    expect(libellePeriodePartie(e)).toBe('Fin 2026 (oct.-déc.)');
    expect(tourDeJeu(e)).toBe(1);
    expect(nbToursDeJeu(e)).toBe(49);
    e = jouerTour(e, {}, SANS);
    expect(libellePeriodePartie(e)).toBe('1er semestre 2027');
    expect(moisDuTour(e)).toBe('janvier à juin 2027');
    expect(tourDeJeu(e)).toBe(2);
    e = jouerTour(e, {}, SANS);
    expect(e.trimestre).toEqual({ annee: 2027, t: 3 });
    expect(e.tour).toBe(4); // le moteur a simulé deux trimestres
    expect(tourDeJeu(e)).toBe(3);
    expect(e.resultatsTour.trimestres).toBe(2);
    expect(nbToursDeJeu(e)).toBe(49);
    // L'historique reste trimestriel (courbes et comparaisons précises)
    expect(e.historique.map((h) => h.trimestre)).toEqual(['Départ', 'T4 2026', 'T1 2027', 'T2 2027']);
    expect(dateDuTour(e, 3)).toBe('T2 2027');
  });

  it('équivaut à deux trimestres simulés, les décisions s\'appliquant au premier', () => {
    const decisions = { impots: { tva: 21 } };
    const s0 = jouerTour(nouvelle(), {}, SANS);
    const t0 = jouerTour(nouvelle({ rythme: undefined }), {}, SANS);
    const s = jouerTour(s0, decisions, SANS);
    const t = jouerTour(jouerTour(t0, decisions, SANS), {}, SANS);
    expect(s.tour).toBe(t.tour);
    expect(s.macro.pibNominal).toBeCloseTo(t.macro.pibNominal, 6);
    expect(s.finances.dette).toBeCloseTo(t.finances.dette, 6);
    expect(s.macro.chomage).toBeCloseTo(t.macro.chomage, 9);
  });

  it('vote le budget au tour qui contient décembre', () => {
    let e = jouerTour(jouerTour(nouvelle(), {}, { evenementsActifs: false }), {}, { evenementsActifs: false });
    expect(trimestresCouverts(e).map((q) => q.t)).toEqual([3, 4]);
    expect(voteBudgetPendantLeTour(e)).toBe(true);
    e = jouerTour(e, {}, { evenementsActifs: false });
    expect(e.resultatsTour.budget).toBeTruthy();
    expect(voteBudgetPendantLeTour(e)).toBe(false);
  });

  it('garde les rendez-vous du second trimestre en attente jusqu\'à leur date', () => {
    let e = nouvelle();
    let trouve = null;
    for (let k = 0; k < 12 && !trouve && !e.termine; k++) {
      e = jouerTour(e, {});
      trouve = e.evenements.enAttente.find((ev) => ev.tour > e.tour) ?? null;
    }
    expect(trouve).toBeTruthy();
    expect(trouve.tour).toBe(e.tour + 1);
    // Aucun doublon dans les dossiers en attente
    const ids = e.evenements.enAttente.map((ev) => ev.id);
    expect(new Set(ids).size).toBe(ids.length);
    const choix = trouve.choix.at(-1).id;
    const apres = jouerTour(e, { evenements: { [trouve.id]: choix } });
    const h = apres.evenements.historique.find((x) => x.id === trouve.id && x.tour === e.tour + 1);
    expect(h).toBeTruthy();
    expect(h.choix).toBe(choix);
  });

  it('publie une revue de presse par tour', () => {
    let e = nouvelle();
    const n0 = e.presse.editions.length;
    e = jouerTour(jouerTour(e, {}), {});
    expect(e.presse.editions.length).toBe(n0 + 2);
    expect(e.presse.editions.at(-1).trimestre).toBe('1er semestre 2027');
  });

  it('chiffre un aperçu à un an et résume la partie en tours de six mois', () => {
    const e = jouerTour(nouvelle(), {}, SANS);
    const a = apercuDecisions(e, { impots: { tva: 21 } });
    expect(a.unAn.soldeMd).toBeGreaterThan(0);
    const r = resumerPartie(jouerTour(e, {}, SANS));
    expect(r.tour).toBe(3);
    expect(r.nbTours).toBe(49);
    expect(r.rythme).toBe('semestre');
  });
});

describe('Parties sauvegardées avant les semestres', () => {
  it('continuent au trimestre', () => {
    let e = nouvelle({ rythme: undefined });
    expect(e.rythme).toBeUndefined();
    expect(libellePeriodePartie(e)).toBe('T4 2026');
    e = jouerTour(jouerTour(e, {}, SANS), {}, SANS);
    expect(e.tour).toBe(3);
    expect(tourDeJeu(e)).toBe(3);
    expect(nbToursDeJeu(e)).toBe(97);
    expect(libellePeriodePartie(e)).toBe('T2 2027');
  });
});
