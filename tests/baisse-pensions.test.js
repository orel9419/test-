/**
 * Baisser de 5, 7 ou 10 % les pensions de retraite au-dessus de 1 700 € par
 * mois : calage sur la répartition DREES, clause anti-effet de seuil,
 * chiffrage, effets dans la partie, vote et contrôle de constitutionnalité.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, bilanReformes } from '../src/engine/index.js';
import { effetOpinionReforme } from '../src/engine/reformes.js';
import { voterTexte } from '../src/engine/politique.js';
import { risqueConstitutionnel } from '../src/engine/constitution.js';
import { REFORMES } from '../src/data/reformes.js';
import {
  SEUIL_BAISSE_PENSIONS, TAUX_BAISSE_PENSIONS, PERTES_PRELEVEMENTS, phi, baisseIndividuelle, chiffrerBaissePensions, effetsBaissePensions,
} from '../src/engine/baissePensions.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (graine = 7) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine, mode: 'intermediaire', calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
const ID = 'baisse_pensions_1700';
const OPTIONS = ['baisse5', 'baisse7', 'baisse10'];
const def = REFORMES.find((r) => r.id === ID);
const AXES = ['social', 'fiscal', 'retraites', 'travail', 'ecologie', 'europe', 'marche', 'securite', 'rigueur'];
/** État minimal : la pension moyenne du jeu exclut les majorations pour enfants (1 705 € contre 1 752 € fin 2024). */
const etat = (moyenneAvecMajorations, indicePensions = 1, nbRetraites = 17) => ({
  retraites: { pensionMoyenne: moyenneAvecMajorations * 1705 / 1752, indicePensions, nbRetraites },
});
/** Part des retraités au-dessus d'un montant donné, en déplaçant le seuil par l'indice de revalorisation. */
const partAuDessus = (moyenne, montant) => chiffrerBaissePensions(etat(moyenne, montant / SEUIL_BAISSE_PENSIONS), 'baisse5').part;

describe('Catalogue', () => {
  it('une réforme complète : trois options, fiche en neuf lignes, sources, axes valides', () => {
    expect(def).toBeTruthy();
    expect(def.categorie).toBe('retraites');
    expect(def.vehicule).toBe('PLFSS');
    expect(def.pays).toEqual(['france']);
    expect(def.options.map((o) => o.id)).toEqual(OPTIONS);
    expect(def.fiche.map((l) => l[0])).toEqual(['Coût initial', 'Coût annuel', 'Financement', 'Déficit et dette', 'PIB et croissance', 'Emploi', 'Court, moyen, long terme', 'Réactions', 'Risques']);
    expect(def.sources.length).toBeGreaterThanOrEqual(5);
    for (const s of def.sources) expect(s.url).toMatch(/^https:\/\//);
    expect(def.chiffrage).toMatch(/[Hh]ypoth/);
    for (const ax of [def.axes, ...Object.values(def.axesParOption)]) for (const k of Object.keys(ax)) expect(AXES).toContain(k);
    expect(def.pedagogie).toMatch(/anti-effet de seuil/);
    expect(def.pedagogie).toMatch(/par personne et non par foyer/);
  });
});

describe('Répartition des pensions', () => {
  it('loi normale : valeurs de référence', () => {
    expect(phi(0)).toBeCloseTo(0.5, 6);
    expect(phi(1.959964)).toBeCloseTo(0.975, 5);
    expect(phi(-1)).toBeCloseTo(0.158655, 5);
  });

  it('calée sur l\'Échantillon interrégimes de retraités 2020 : 34 % à 1 000 € ou moins, 8 % au-dessus de 3 000 €, 1 % au-dessus de 5 150 €', () => {
    const moyenne2020 = 1532;
    expect(1 - partAuDessus(moyenne2020, 1000)).toBeCloseTo(0.34, 1);
    expect(partAuDessus(moyenne2020, 3000)).toBeCloseTo(0.08, 1);
    expect(partAuDessus(moyenne2020, 5150)).toBeGreaterThan(0.005);
    expect(partAuDessus(moyenne2020, 5150)).toBeLessThan(0.015);
  });

  it('la moyenne dépasse la médiane : nettement moins de la moitié des retraités au-dessus de la moyenne', () => {
    expect(partAuDessus(1752, 1752)).toBeLessThan(0.4);
    expect(partAuDessus(1752, 1500)).toBeGreaterThan(0.45);
  });

  it('seuil revalorisé comme les pensions : la part concernée ne bouge pas si tout augmente de 10 %', () => {
    const a = chiffrerBaissePensions(etat(1800), 'baisse7');
    const b = chiffrerBaissePensions(etat(1800 * 1.1, 1.1), 'baisse7');
    expect(b.part).toBeCloseTo(a.part, 6);
    expect(b.seuil).toBeCloseTo(1870, 6);
    expect(b.brute / a.brute).toBeCloseTo(1.1, 6); // même part de la masse, masse plus élevée de 10 %
  });
});

describe('Clause anti-effet de seuil', () => {
  it('aucune pension ne descend sous 1 700 €, les autres baissent du taux choisi', () => {
    expect(baisseIndividuelle(1650, 0.1)).toBe(0);
    expect(baisseIndividuelle(1700, 0.1)).toBe(0);
    expect(baisseIndividuelle(1750, 0.1)).toBeCloseTo(50, 6);
    expect(baisseIndividuelle(1800, 0.05)).toBeCloseTo(90, 6);
    expect(baisseIndividuelle(2000, 0.07)).toBeCloseTo(140, 6);
    expect(baisseIndividuelle(3000, 0.1)).toBeCloseTo(300, 6);
  });

  it('l\'ordre des pensions est respecté : une pension plus élevée reste au moins aussi élevée après la baisse', () => {
    for (const taux of Object.values(TAUX_BAISSE_PENSIONS)) {
      let avant = -Infinity;
      for (let p = 1500; p <= 2600; p += 5) {
        const apres = p - baisseIndividuelle(p, taux);
        expect(apres).toBeGreaterThanOrEqual(avant);
        expect(apres).toBeGreaterThanOrEqual(Math.min(p, SEUIL_BAISSE_PENSIONS));
        avant = apres;
      }
    }
  });
});

describe('Chiffrage au départ (décembre 2026)', () => {
  const e = nouvelle();
  const c = Object.fromEntries(OPTIONS.map((o) => [o, chiffrerBaissePensions(e, o)]));

  it('environ 4 retraités sur 10, un peu plus de 7 millions de personnes', () => {
    expect(c.baisse7.part).toBeGreaterThan(0.38);
    expect(c.baisse7.part).toBeLessThan(0.46);
    expect(c.baisse7.concernes).toBeGreaterThan(6.5);
    expect(c.baisse7.concernes).toBeLessThan(8);
  });

  it('économie brute d\'environ 12, 16 et 23 Md€ par an, nette d\'environ 78 %', () => {
    expect(c.baisse5.brute).toBeGreaterThan(10);
    expect(c.baisse5.brute).toBeLessThan(14);
    expect(c.baisse7.brute).toBeGreaterThan(14);
    expect(c.baisse7.brute).toBeLessThan(19);
    expect(c.baisse10.brute).toBeGreaterThan(20);
    expect(c.baisse10.brute).toBeLessThan(26);
    for (const o of OPTIONS) expect(c[o].nette / c[o].brute).toBeCloseTo(1 - PERTES_PRELEVEMENTS.social - PERTES_PRELEVEMENTS.impot, 6);
  });

  it('la baisse moyenne des retraités touchés est inférieure au taux appliqué à leur pension moyenne (clause de seuil)', () => {
    for (const o of OPTIONS) {
      expect(c[o].baisseMoyenne).toBeGreaterThan(100);
      expect(c[o].baisseMoyenne).toBeLessThan(300);
      expect(c[o].ramenes).toBeGreaterThan(0);
      expect(c[o].ramenes).toBeLessThan(c[o].part);
    }
    expect(c.baisse5.ramenes).toBeLessThan(c.baisse10.ramenes);
  });

  it('effets : pensions en moins, CSG et impôt perdus, ménage retraité ramené au seuil', () => {
    const eff = effetsBaissePensions(e, 'baisse7');
    expect(eff.depenses.retraites).toBeCloseTo(-c.baisse7.brute, 6);
    expect(eff.recettes.csg).toBeLessThan(0);
    expect(eff.recettes.impotRevenu).toBeLessThan(0);
    // Le ménage type touche 1 705 € : il ne perd que les 5 € au-dessus du seuil, nets de prélèvements
    expect(eff.menages.retraite[0].montant).toBeCloseTo(-5 * (1 - 0.091), 3);
  });
});

describe('Dans la partie', () => {
  const jouer = (option, n) => {
    let a = nouvelle(), b = nouvelle();
    for (let k = 0; k < n; k++) {
      a = jouerTour(a, k === 0 && option ? { reformes: [{ id: ID, option }] } : {}, SANS);
      b = jouerTour(b, {}, SANS);
    }
    return { a, b };
  };

  it('7 % : appliquée après deux trimestres, dépense de retraite réduite, PIB un peu plus bas, popularité des retraités en baisse', () => {
    const { a, b } = jouer('baisse7', 6);
    const ligne = bilanReformes(a).find((l) => l.id === ID);
    expect(ligne.appliquee).toBe(true);
    expect(a.budget.retraites.ajustementReformes).toBeLessThan(-14);
    expect(a.budget.retraites.montant).toBeLessThan(b.budget.retraites.montant - 14);
    expect(ligne.recettes).toBeLessThan(0);
    expect(ligne.solde).toBeGreaterThan(10);
    expect(a.macro.pibReel).toBeLessThan(b.macro.pibReel);
    expect(a.macro.pibReel / b.macro.pibReel).toBeGreaterThan(0.995);
    expect(a.social.groupes.retraites.popularite).toBeLessThan(b.social.groupes.retraites.popularite - 5);
    expect(ligne.note).toMatch(/millions de retraités concernés/);
    expect(a.menages.find((m) => m.id === 'retraite').details.some((d) => /seuil/.test(d.cause))).toBe(true);
  });

  it('plus la baisse est forte, plus l\'économie est grande et plus l\'opinion se retourne', () => {
    const e = nouvelle();
    const opinion = OPTIONS.map((o) => effetOpinionReforme(e, ID, o));
    expect(opinion[0]).toBeLessThan(0);
    expect(opinion[1]).toBeLessThan(opinion[0]);
    expect(opinion[2]).toBeLessThan(opinion[1]);
    // Bien plus impopulaire qu'un point de sous-indexation de toutes les pensions
    expect(opinion[0]).toBeLessThan(effetOpinionReforme(e, 'retraites_indexation', 'sous_indexation'));
  });

  it('aucune majorité dans l\'Assemblée élue en 2024, et moins de voix pour 10 % que pour 5 %', () => {
    const e = nouvelle();
    const votes = OPTIONS.map((o) => voterTexte(e, [{ id: ID, option: o }]));
    for (const v of votes) expect(v.adopte).toBe(false);
    expect(votes[2].pour).toBeLessThan(votes[0].pour);
    const rn = votes[0].detail.find((d) => d.id === 'RN');
    expect(rn.vote).toBe('contre');
  });
});

describe('Contrôle de constitutionnalité', () => {
  it('risque partiel, croissant avec le taux, précédents réels cités', () => {
    const r = OPTIONS.map((o) => risqueConstitutionnel('france', ID, o));
    for (const x of r) expect(x.type).toBe('partielle');
    expect(r[0].risque).toBeLessThan(r[1].risque);
    expect(r[1].risque).toBeLessThan(r[2].risque);
    expect(r[0].precedent).toMatch(/2014-698 DC/);
    expect(r[0].precedent).toMatch(/2017-756 DC/);
    expect(r[0].motif).toMatch(/Agirc-Arrco/);
  });
});
