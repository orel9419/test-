/**
 * « Et dans la réalité ? » et trajectoire de départ : les premières années sans décision suivent les prévisions
 * officielles de décembre 2026 (Insee, Banque de France), et le bilan compare la partie à l'actualité.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import { faitsReels, faceAuxPrevisions, croissanceAnnuelleMoyenne } from '../src/engine/realite.js';
import { FAITS_REELS, PREVISIONS_REELLES } from '../src/data/realite.js';
import { CONJONCTURE } from '../src/model/pays/france.js';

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
  it('elle s\'efface avec le temps et ne concerne que la France', () => {
    for (const serie of Object.values(CONJONCTURE)) expect(serie.length).toBeLessThan(24);
    expect(nouvelle('allemagne', 1).macro.conjoncture).toBeUndefined();
    expect(nouvelle('etatsUnis', 1).macro.conjoncture).toBeUndefined();
  });
  it('une partie enregistrée avant cette mise à jour garde l\'ancien calcul', () => {
    const ancienne = nouvelle('france', 3); delete ancienne.macro.conjoncture;
    const suite = jouerTour(ancienne, {});
    expect(suite.macro.effetsIndirects).toBeUndefined();
    expect(Number.isFinite(suite.macro.inflation)).toBe(true);
  });
});

describe('Et dans la réalité ?', () => {
  const avant = nouvelle('france', 4, { rythme: 'semestre' });
  const apres = jouerTour(avant, {});
  it('raconte le vrai budget 2027 et la vraie décision de la BCE après le premier tour, avec le résultat du joueur', () => {
    const faits = faitsReels(avant, apres);
    expect(faits.map((f) => f.cle)).toEqual(['budget', 'bce']);
    for (const f of faits) { expect(f.source.url).toMatch(/^https:\/\//); expect(f.vous, f.cle).toBeTruthy(); }
    expect(faitsReels(apres, jouerTour(apres, {}))).toEqual([]);
  });
  it('ne raconte rien pour un pays sans faits renseignés', () => {
    const de = nouvelle('allemagne', 4);
    expect(faitsReels(de, jouerTour(de, {}))).toEqual([]);
    expect(faceAuxPrevisions(de, jouerTour(de, {}))).toBeNull();
  });
  it('compare chaque fin d\'année aux prévisions, de 2027 à 2029 seulement', () => {
    let e = apres; const annees = [];
    for (let k = 0; k < 9; k++) { const x = jouerTour(e, {}); const f = faceAuxPrevisions(e, x); if (f) { annees.push(f.annee); expect(f.lignes.length).toBeGreaterThan(0); for (const l of f.lignes) expect(Math.abs(l.obtenu - l.prevu - l.ecart)).toBeLessThan(1e-9); } e = x; }
    expect(annees).toEqual([2027, 2028, 2029]);
  });
  it('sources complètes, sans nom de personne', () => {
    for (const parTrimestre of Object.values(FAITS_REELS)) for (const l of Object.values(parTrimestre)) for (const f of l) expect(f.texte).not.toMatch(/Lecornu|Lagarde|Macron/);
  });
});
