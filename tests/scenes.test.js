import { describe, it, expect } from 'vitest';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import { scenesDuTour, groupeDecisif, ordreSuspense, positionDuGroupe } from '../src/ui/scenes.js';
import france from '../countries/france.json';
import allemagne from '../countries/allemagne.json';
import etatsUnis from '../countries/etats-unis.json';
import contexte from '../countries/_contexte-mondial.json';

const DONNEES = { france, allemagne, etatsUnis };
const partie = (pays, plus = {}) => creerPartie({ pays, donnees: DONNEES[pays], contexte, mode: 'facile', calendrier: 'horizon2050', role: 'chef_gouvernement', graine: 7, rythme: 'semestre', ...plus });
const somme = (l, f) => l.reduce((s, x) => s + f(x), 0);

/** Joue n tours et rend toutes les scènes, avec les parties avant et après. */
function derouler(p, n, decisions = () => ({})) {
  const r = [];
  for (let i = 0; i < n && !p.termine; i++) {
    const avant = p;
    p = jouerTour(p, decisions(avant));
    for (const s of scenesDuTour(avant, p)) r.push({ s, avant, apres: p });
  }
  return r;
}

const PARTIES = Object.fromEntries(Object.keys(DONNEES).map((pays) => [pays, derouler(partie(pays), 14)]));

describe('scènes du vote', () => {
  it('compte exactement les mêmes voix que le moteur, groupe par groupe', () => {
    for (const pays of Object.keys(DONNEES)) {
      const votes = PARTIES[pays].filter((x) => x.s.type === 'vote');
      expect(votes.length, pays).toBeGreaterThan(2);
      for (const { s } of votes) {
        expect(somme(s.groupes, (g) => g.pour), `${pays} ${s.titre} pour`).toBe(s.pour);
        expect(somme(s.groupes, (g) => g.contre), `${pays} ${s.titre} contre`).toBe(s.contre);
        expect([...s.ordre].sort()).toEqual(s.groupes.map((g) => g.id).sort());
        expect(s.conclusion).not.toMatch(/undefined|NaN/);
        if (s.decisif) expect(s.ordre.at(-1)).toBe(s.decisif);
      }
    }
  });

  it('annonce le vote de chaque groupe avec ses défections, et rien ne se perd', () => {
    expect(positionDuGroupe({ sieges: 215, pour: 79, contre: 136 })).toBe('79 pour, 136 contre');
    expect(positionDuGroupe({ sieges: 16, pour: 0, contre: 16 })).toBe('16 contre');
    expect(positionDuGroupe({ sieges: 34, pour: 0, contre: 0 })).toBe('34 abstentions');
    expect(positionDuGroupe({ sieges: 1, pour: 0, contre: 0 })).toBe('1 abstention');
    const groupes = Object.values(PARTIES).flat().filter((x) => x.s.type === 'vote').flatMap((x) => x.s.groupes);
    expect(groupes.some((g) => g.pour > 0 && g.contre > 0)).toBe(true);
    for (const g of groupes) expect(somme(positionDuGroupe(g).match(/\d+/g), Number), g.id).toBe(g.sieges);
  });

  it('enchaîne le 49.3 et la motion de censure, avec le bon total', () => {
    const { s, apres } = PARTIES.france.find((x) => x.s.type === 'vote' && x.s.motion);
    expect(s.titre).toBe('Budget 2027');
    expect(s.pointage).toBe(true);
    expect(somme(s.motion.votants, (v) => v.sieges)).toBe(s.motion.voix);
    expect(s.motion.voix).toBe(apres.resultatsTour.budget.censure.voix);
    expect(s.motion.majorite).toBe(289);
    expect(s.motion.adoptee).toBe(apres.resultatsTour.budget.censure.adoptee);
    expect(s.motion.conclusion).toMatch(/il lui a manqué \d+\u00a0voix/);
  });

  it('désigne le groupe dont le vote change l\'issue, et le révèle en dernier', () => {
    const g = (id, sieges, vote, posture) => ({ id, sieges, vote, posture, pour: vote === 'pour' ? sieges : 0, contre: vote === 'contre' ? sieges : 0 });
    const groupes = [g('GOUV', 210, 'pour', 'gouvernement'), g('OPP', 200, 'contre', 'opposition'), g('PIVOT', 66, 'abstention', 'pivot'), g('PETIT', 5, 'contre', 'pivot')];
    expect(groupeDecisif(groupes, true).id).toBe('PIVOT');
    expect(ordreSuspense(groupes, 'PIVOT').at(-1)).toBe('PIVOT');
    // Large victoire : personne n'est décisif
    expect(groupeDecisif([g('GOUV', 400, 'pour', 'gouvernement'), g('OPP', 100, 'contre', 'opposition')], true)).toBe(null);
  });
});

describe('soirées électorales', () => {
  it('commence par la présidentielle de 2027 puis les législatives', () => {
    const elections = PARTIES.france.filter((x) => x.s.type === 'election').map((x) => x.s);
    expect(elections[0].genre).toBe('presidentielle');
    expect(elections[0].duel[0].part + elections[0].duel[1].part).toBeCloseTo(100, 6);
    expect(elections[0].victoire).toBe(elections[0].duel[0].part >= 50);
    if (elections[0].victoire) {
      expect(elections[1].genre).toBe('legislatives');
      expect(somme(elections[1].barres, (b) => b.sieges)).toBe(577);
    }
    expect(elections.some((e) => e.genre === 'europeennes')).toBe(true);
    expect(elections.some((e) => e.genre === 'regionales')).toBe(true);
  });

  it('couvre les scrutins allemands et américains', () => {
    const de = PARTIES.allemagne.map((x) => x.s).filter((s) => s.type === 'election');
    expect(de.some((s) => s.genre === 'landtag' && s.regions.every((r) => r.barres.length === 4))).toBe(true);
    expect(de.some((s) => s.titre === 'Élections fédérales' && s.barres.some((b) => b.sieges > 0))).toBe(true);
    const us = PARTIES.etatsUnis.map((x) => x.s).filter((s) => s.type === 'election');
    expect(us.some((s) => s.genre === 'mi_mandat' && somme(s.barres, (b) => b.sieges) === 435)).toBe(true);
    expect(us.some((s) => s.genre === 'presidentielle' && s.duel.length === 2)).toBe(true);
  });

  it('annonce les Länder qui changent de tête, avec le bon pluriel', () => {
    const { avant, apres } = PARTIES.allemagne.find((x) => x.s.genre === 'landtag');
    const scrutin = apres.elections.historique.find((r) => r.type === 'landtag' && r.tour >= avant.tour);
    const land = (nom, conserve) => ({ ...scrutin.laender[0], nom, conserve });
    const annonce = (laender) => scenesDuTour(avant, { ...apres, elections: { ...apres.elections, historique: [{ ...scrutin, laender }] } }).find((s) => s.genre === 'landtag').annonce;
    expect(annonce([land('Berlin', false), land('Hesse', true), land('Saxe', true)])).toBe('1 Land sur 3 change de tête');
    expect(annonce([land('Berlin', false), land('Hesse', false), land('Saxe', true)])).toBe('2 Länder sur 3 changent de tête');
    expect(annonce([land('Berlin', false)])).toBe('Le parti sortant perd la tête');
    expect(annonce([land('Berlin', true)])).toBe('Les gouvernements sortants gardent la tête');
  });

  it('ne laisse aucun texte ni aucun nombre cassé', () => {
    for (const pays of Object.keys(DONNEES)) for (const { s } of PARTIES[pays]) {
      expect(JSON.stringify(s), `${pays} ${s.cle}`).not.toMatch(/undefined|NaN/);
      expect(s.date).toMatch(/20\d\d/);
      if (s.type === 'election') { expect(s.annonce.length).toBeGreaterThan(8); expect(s.barres || s.duel || s.regions).toBeTruthy(); for (const b of s.barres ?? s.duel ?? []) expect(b.couleur).toMatch(/^#/); }
    }
  });

  it('ne rejoue jamais une scène déjà vue', () => {
    for (const pays of Object.keys(DONNEES)) { const cles = PARTIES[pays].map((x) => x.s.cle); expect(new Set(cles).size).toBe(cles.length); }
  });
});
