/**
 * « Et dans la réalité ? » et trajectoire de départ : les premières années sans décision suivent les prévisions
 * officielles de décembre 2026 (Insee, Banque de France, Bundesbank, Fed), et le bilan compare la partie à l'actualité.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import { faitsReels, faceAuxPrevisions, croissanceAnnuelleMoyenne } from '../src/engine/realite.js';
import { FAITS_REELS, PREVISIONS_REELLES } from '../src/data/realite.js';
import { CONJONCTURE } from '../src/model/pays/france.js';
import { CONJONCTURE as CONJONCTURE_DE } from '../src/model/pays/allemagne.js';
import { CONJONCTURE as CONJONCTURE_US } from '../src/model/pays/etatsUnis.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (pays, graine, options = {}) => creerPartie({ pays, donnees: lire(pays === 'etatsUnis' ? 'etats-unis' : pays), contexte, graine, mode: 'facile', calendrier: 'horizon2050', ...options });

describe('Trajectoire de départ de la France, sans décision du joueur', () => {
  const an = {};
  beforeAll(() => { // moyenne de douze parties, trimestre par trimestre, jusqu'à fin 2029
    const N = 12;
    for (let g = 1; g <= N; g++) {
      let e = nouvelle('france', g);
      while (e.trimestre.annee < 2030) {
        e = jouerTour(e, {});
        const h = e.historique.at(-1); const [, t, a] = /^T(\d) (\d{4})$/.exec(h.trimestre);
        const x = (an[a] ??= { chomage: 0, inflation: 0, croissance: 0, juin: 0 });
        x.chomage += h.chomage / N / (a === '2026' ? 1 : 4); x.inflation += h.inflation / N / (a === '2026' ? 1 : 4);
        if (t === '2') x.juin += h.inflation / N;
        if (t === '4' && a !== '2026') x.croissance += croissanceAnnuelleMoyenne(e, Number(a)) / N;
      }
    }
  });
  it('croissance : 0,5 % en 2027, 1,0 % en 2028, 1,2 % en 2029 (à 0,25 point près)', () => {
    for (const a of [2027, 2028, 2029]) expect(Math.abs(an[a].croissance - PREVISIONS_REELLES.france.annees[a].croissance), String(a)).toBeLessThan(0.25);
  });
  it('chômage au plus haut en 2027, autour de 8,4 %, puis en baisse lente', () => {
    expect(an[2027].chomage).toBeGreaterThan(8.3);
    expect(an[2027].chomage).toBeLessThan(8.6);
    expect(an[2028].chomage).toBeLessThan(an[2027].chomage);
    expect(an[2029].chomage).toBeLessThan(an[2028].chomage);
  });
  it('l\'inflation reste proche de 3 % fin 2026, revient vers 2,5 % mi-2027 et vers 2 % en 2029', () => {
    expect(an[2026].inflation).toBeGreaterThan(2.6);
    expect(Math.abs(an[2027].juin - 2.5)).toBeLessThan(0.35);
    expect(an[2029].inflation).toBeGreaterThan(1.6);
    expect(an[2029].inflation).toBeLessThan(2.3);
  });
  it('une désescalade allège les effets indirects de l\'énergie, une escalade les aggrave', () => {
    const base = nouvelle('france', 5);
    const avecEnergie = (energie) => { const e = structuredClone(base); e.monde.energie = energie; e.monde.conflit = energie > 200 ? 'escalade' : 'apaise'; return jouerTour(e, {}).macro.effetsIndirects; };
    expect(avecEnergie(120)).toBeLessThan(avecEnergie(190));
    expect(avecEnergie(190)).toBeLessThan(avecEnergie(260));
  });
  it('chaque pays a la sienne, et elle s\'efface avec le temps', () => {
    for (const [pays, c] of [['france', CONJONCTURE], ['allemagne', CONJONCTURE_DE], ['etatsUnis', CONJONCTURE_US]]) {
      for (const serie of Object.values(c)) expect(serie.length, pays).toBeLessThan(24);
      expect(nouvelle(pays, 1).macro.conjoncture, pays).toMatchObject(c);
    }
  });
  it('une partie enregistrée avant cette mise à jour garde l\'ancien calcul', () => {
    const ancienne = nouvelle('france', 3); delete ancienne.macro.conjoncture;
    const suite = jouerTour(ancienne, {});
    expect(suite.macro.effetsIndirects).toBeUndefined();
    expect(Number.isFinite(suite.macro.inflation)).toBe(true);
  });
});

describe('Trajectoires de départ de l\'Allemagne et des États-Unis, sans décision du joueur', () => {
  // Moyenne de huit parties jusqu'à fin 2029, mesurée comme la mesure l'institut de chaque pays
  const moyennes = (pays) => {
    const N = 8, an = {};
    for (let g = 1; g <= N; g++) {
      let e = nouvelle(pays, g);
      while (e.trimestre.annee < 2030) {
        const apres = jouerTour(e, {}); const f = faceAuxPrevisions(e, apres);
        for (const l of f?.lignes ?? []) { const x = (an[f.annee] ??= {}); x[l.cle] = (x[l.cle] ?? 0) + l.obtenu / N; }
        e = apres;
      }
    }
    return an;
  };
  it.each([['allemagne', 0.35, 0.25], ['etatsUnis', 0.35, 0.2]])('%s : croissance et chômage proches des prévisions de 2027 à 2029', (pays, ecartCroissance, ecartChomage) => {
    const an = moyennes(pays);
    for (const [a, prevu] of Object.entries(PREVISIONS_REELLES[pays].annees)) {
      expect(Math.abs(an[a].croissance - prevu.croissance), `croissance ${a}`).toBeLessThan(ecartCroissance);
      expect(Math.abs(an[a].chomage - prevu.chomage), `chômage ${a}`).toBeLessThan(ecartChomage);
      if (prevu.deficit) expect(Math.abs(an[a].deficit - prevu.deficit), `déficit ${a}`).toBeLessThan(0.4);
    }
  });
  it('croissance sur un an au départ : celle des quatre derniers trimestres publiés', () => {
    expect(nouvelle('france', 1).macro.croissanceAnnuelle).toBeCloseTo(-0.2, 1);
    expect(nouvelle('allemagne', 1).macro.croissanceAnnuelle).toBeCloseTo(1.1, 1); // Destatis, 25/11/2026
    expect(nouvelle('etatsUnis', 1).macro.croissanceAnnuelle).toBeCloseTo(2.3, 1); // BEA, 23/12/2026
  });
});

describe('Et dans la réalité ?', () => {
  const avant = nouvelle('france', 4, { rythme: 'semestre' });
  const apres = jouerTour(avant, {});
  it('raconte le vrai budget 2027 et la vraie décision de la BCE après le premier tour, avec le résultat du joueur', () => {
    const faits = faitsReels(avant, apres);
    expect(faits.map((f) => f.cle)).toEqual(['budget', 'bce', 'g20']);
    for (const f of faits) { expect(f.source.url).toMatch(/^https:\/\//); expect(f.vous, f.cle).toBeTruthy(); }
    expect(faitsReels(apres, jouerTour(apres, {}))).toEqual([]);
  });
  it('l\'Allemagne et les États-Unis ont leurs propres faits, avec le résultat du joueur', () => {
    for (const [pays, cles] of [['allemagne', ['budget', 'bce', 'g20']], ['etatsUnis', ['budget', 'fed', 'g20']]]) {
      const de = nouvelle(pays, 4, { rythme: 'semestre' });
      const faits = faitsReels(de, jouerTour(de, {}));
      expect(faits.map((f) => f.cle), pays).toEqual(cles);
      for (const f of faits) { expect(f.source.url).toMatch(/^https:\/\//); expect(f.vous, `${pays} ${f.cle}`).toMatch(/Dans votre partie/); expect(f.vous).not.toMatch(/undefined|NaN|49\.3/); }
    }
  });
  it('États-Unis : le bilan dit si l\'État fédéral a fermé', () => {
    const us = nouvelle('etatsUnis', 4);
    const ferme = structuredClone(jouerTour(us, {})); ferme.resultatsTour.budget.adopte = false;
    expect(faitsReels(us, ferme)[0].vous).toMatch(/shutdown/);
  });
  it('compare chaque fin d\'année aux prévisions, de 2027 à 2029 seulement', () => {
    let e = apres; const annees = [];
    for (let k = 0; k < 9; k++) { const x = jouerTour(e, {}); const f = faceAuxPrevisions(e, x); if (f) { annees.push(f.annee); expect(f.lignes.length).toBeGreaterThan(0); for (const l of f.lignes) expect(Math.abs(l.obtenu - l.prevu - l.ecart)).toBeLessThan(1e-9); } e = x; }
    expect(annees).toEqual([2027, 2028, 2029]);
  });
  it('sources complètes, sans nom de personne', () => {
    for (const parTrimestre of Object.values(FAITS_REELS)) for (const l of Object.values(parTrimestre)) for (const f of l) expect(f.texte).not.toMatch(/Lecornu|Lagarde|Macron|Merz|Trump|Powell|Warsh/);
  });
});
