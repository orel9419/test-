/**
 * Agrément de jeu : la variation de popularité couvre tout le tour joué
 * (six mois), et les textes du jeu écrivent les décimales à la française.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, conseils, continuerPartie, intentionsDeVote } from '../src/engine/index.js';
import { soliditePouvoir } from '../src/engine/pouvoir.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 7, calendrier: 'horizon2050', mode: 'facile', rythme: 'semestre', ...options });
const decisions = (e) => ({
  budget: Object.fromEntries(Object.entries(e.budget).map(([id, l]) => [id, l.variationVolume ?? 0])),
  impots: Object.fromEntries(Object.entries(e.impots).filter(([, c]) => c.taux !== null).map(([id, c]) => [id, c.taux])),
  reformes: [], diplomatie: [], evenements: {}, entreprises: [],
});

describe('Solidité du pouvoir : variation de popularité', () => {
  it('est nulle avant le premier tour', () => {
    expect(soliditePouvoir(nouvelle()).variation).toBe(0);
  });

  it('couvre tout le dernier tour, y compris le premier qui ne dure qu\'un trimestre', () => {
    let e = nouvelle();
    e = jouerTour(e, decisions(e)); // fin 2026 : un seul trimestre
    expect(e.historique.length).toBe(2);
    expect(soliditePouvoir(e).variation).toBeCloseTo(e.social.popularite - e.historique[0].popularite, 9);
    e = jouerTour(e, decisions(e)); // 1er semestre 2027 : deux trimestres
    expect(e.historique.length).toBe(4);
    expect(soliditePouvoir(e).variation).toBeCloseTo(e.social.popularite - e.historique[1].popularite, 9);
  });

  it('reste trimestrielle pour une partie au rythme du trimestre', () => {
    let e = nouvelle({ rythme: 'trimestre' });
    e = jouerTour(e, decisions(e));
    e = jouerTour(e, decisions(e));
    const h = e.historique;
    expect(soliditePouvoir(e).variation).toBeCloseTo(e.social.popularite - h.at(-2).popularite, 9);
  });
});

describe('Décimales à la française dans les textes du jeu', () => {
  // « 51.4 % », « 3.2 Md€ », « 1.5 pt » : un point entre deux chiffres, suivi d'une unité
  const POINT_DECIMAL = /\d\.\d+\s?(%|Md|M\b|pt|points?|h\b|ans?\b|TWh|GW|Mt)/;

  it('le journal, les résultats d\'élection et le conseiller n\'écrivent pas « 51.4 % »', () => {
    let e = nouvelle({ graine: 3 });
    const fautifs = [];
    // Dix ans de mandat : présidentielle 2027, législatives, municipales, européennes, bilans annuels…
    for (let k = 0; k < 20 && !e.termine; k++) {
      e = jouerTour(e, decisions(e));
      if (e.termine) e = continuerPartie(e);
      for (const c of conseils(e, null, decisions(e))) if (POINT_DECIMAL.test(`${c.titre} ${c.texte}`)) fautifs.push(`conseiller : ${c.titre} — ${c.texte}`);
    }
    for (const j of e.journal) if (POINT_DECIMAL.test(j.texte ?? '')) fautifs.push(`journal : ${j.texte}`);
    for (const el of e.elections?.historique ?? []) if (POINT_DECIMAL.test(el.resume ?? '')) fautifs.push(`élection : ${el.resume}`);
    for (const o of e.objectifs) if (POINT_DECIMAL.test(`${o.nom} ${o.description ?? ''}`)) fautifs.push(`objectif : ${o.nom} — ${o.description}`);
    expect(fautifs).toEqual([]);
    // La partie a bien couru une dizaine d'années, élections comprises
    expect(e.historique.length).toBeGreaterThan(30);
    expect((e.elections?.historique ?? []).length).toBeGreaterThan(2);
  });

  it('dans les trois pays : milliers séparés, partis nommés, scores qui font 100 %, et pas de crédits « reconduits » par un budget rejeté', () => {
    const somme = (l) => l.reduce((s, v) => s + v, 0);
    // « 43600 Md$ », « 3000 militaires » : quatre chiffres collés sans être une année
    const MILLIERS_COLLES = /(?<![\d_,.])(?!(?:19|20)\d\d(?!\d))\d{4,}\s?(%|Md|M\b|€|\$|militaires|emplois|places)/;
    const CONTRADICTION = /[Rr]ejetés?\.[^.]*sont reconduits/;
    const IDENTIFIANT = /CDUCSU|GRUENE|\bAFD\b|\bLINKE\b|etatsUnis/;
    for (const [pays, fichier] of [['france', 'france'], ['allemagne', 'allemagne'], ['etatsUnis', 'etats-unis']]) {
      let e = creerPartie({ pays, donnees: lire(fichier), contexte, graine: 3, calendrier: 'horizon2050', mode: 'intermediaire', rythme: 'semestre' });
      const textes = [];
      for (let k = 0; k < 16 && !e.termine; k++) {
        // Un budget sans concession une fois sur deux : il est parfois rejeté
        e = jouerTour(e, { procedureBudget: k % 2 ? 'complet' : 'cr' });
        for (const ev of e.evenements.enAttente) textes.push(ev.description ?? '');
        // Un sondage et les résultats d'un scrutin se partagent toujours 100 %
        expect(somme(Object.values(intentionsDeVote(e)))).toBeCloseTo(100, 6);
        if (e.termine) e = continuerPartie(e);
      }
      const scrutins = e.elections.historique.filter((x) => x.resultats?.length);
      expect(scrutins.length).toBeGreaterThan(0);
      for (const x of scrutins) expect(somme(x.resultats.map((r) => r.part)), `${pays} ${x.nom}`).toBeCloseTo(100, 6);
      textes.push(...e.journal.map((j) => j.texte ?? ''));
      expect(textes.length).toBeGreaterThan(50);
      expect(textes.filter((t) => MILLIERS_COLLES.test(t) || CONTRADICTION.test(t) || IDENTIFIANT.test(t) || /\b0 abstentions/.test(t))).toEqual([]);
    }
  });
});
