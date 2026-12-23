/**
 * Bilan du tour : ce que l'écran raconte doit venir de la partie, sans répéter
 * deux fois la même chose ni laisser de texte bancal.
 */
import { describe, it, expect } from 'vitest';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import { recitBudget, recitNotation, tempsForts, faitsMarquants, autresNouvelles, chiffresMarquants, ordreDuJour, aFeter, domaineReforme, sceneUne } from '../src/ui/compteRendu.js';
import { DOMAINES } from '../src/data/cabinet.js';
import { REFORMES } from '../src/data/reformes.js';
import france from '../countries/france.json';
import allemagne from '../countries/allemagne.json';
import etatsUnis from '../countries/etats-unis.json';
import contexte from '../countries/_contexte-mondial.json';

const DONNEES = { france, allemagne, etatsUnis };
const partie = (pays, plus = {}) => creerPartie({ pays, donnees: DONNEES[pays], contexte, mode: 'facile', calendrier: 'horizon2050', role: 'chef_gouvernement', graine: 11, rythme: 'semestre', ...plus });
const choix = (p, k) => Object.fromEntries(p.evenements.enAttente.map((ev, i) => [ev.id, ev.choix[(i + k) % ev.choix.length].id]));

/** Joue n tours en tranchant tous les dossiers et rend les couples avant / après. */
function derouler(p, n, plus = () => ({})) {
  const r = [];
  for (let i = 0; i < n && !p.termine; i++) {
    const avant = p;
    p = jouerTour(p, { evenements: choix(p, i), ...plus(p, i) });
    r.push({ avant, apres: p });
  }
  return r;
}

const TOURS = Object.fromEntries(Object.keys(DONNEES).map((pays) => [pays, derouler(partie(pays), 12)]));
const TOUS = Object.values(TOURS).flat();

describe('récit du budget', () => {
  it('distingue le vote, le 49.3, les ordonnances, le rejet et la chute', () => {
    expect(recitBudget({ adopte: true, pour: 300, contre: 250, abstention: 1 })).toBe('Adopté par 300 voix contre 250 et 1 abstention.');
    expect(recitBudget({ adopte: true, pour: 161, contre: 298, procedure: '49.3', censure: { voix: 264, majorite: 289, adoptee: false } })).toMatch(/49\.3.*264 voix.*289/);
    expect(recitBudget({ adopte: false, pour: 161, contre: 298, procedure: '49.3', censure: { voix: 300, majorite: 289, adoptee: true } })).toMatch(/censure est votée par 300 députés.*tombe avec le gouvernement/);
    expect(recitBudget({ adopte: true, pour: 200, contre: 280, procedure: 'ordonnances' })).toMatch(/ordonnances \(article 47\)/);
    expect(recitBudget({ adopte: false, pour: 210, contre: 215, senat: 52 }, 'etatsUnis')).toMatch(/Au Sénat, il réunit 52 voix sur les 60/);
    expect(recitBudget(null)).toBeNull();
  });
});

describe('agences de notation', () => {
  it('regroupe les agences en une phrase et ne garde que la dernière note de chacune', () => {
    const faits = recitNotation([
      { agence: 'fitch', nom: 'Fitch', action: 'degradation', note: 'A' }, { agence: 'moodys', nom: 'Moody\'s', action: 'degradation', note: 'A1' },
      { agence: 'fitch', nom: 'Fitch', action: 'degradation', note: 'A-' }, { agence: 'sp', nom: 'S&P', action: 'maintien', note: 'A+' },
    ]);
    expect(faits).toHaveLength(1);
    expect(faits[0].texte).toBe('Fitch et Moody\'s abaissent la note du pays : A- et A1.');
    expect(faits[0].sens).toBe(-1);
    expect(recitNotation([{ agence: 'sp', nom: 'S&P', action: 'relevement', note: 'AA-' }])[0].texte).toBe('S&P relève la note du pays : AA-.');
    expect(recitNotation()).toEqual([]);
  });
});

describe('temps forts', () => {
  it('raconte chaque dossier tranché : le choix, la suite et ses effets', () => {
    let vus = 0;
    for (const { avant, apres } of TOUS) {
      const cartes = tempsForts(avant, apres).filter((c) => c.genre === 'dossier');
      const tranches = avant.evenements.enAttente.map((e) => e.id);
      for (const c of cartes) {
        expect(DOMAINES[c.domaine], c.titre).toBeDefined();
        expect(c.choix, c.titre).toBeTruthy();
        expect(c.suite ?? '', c.titre).not.toContain(c.choix);
        vus++;
      }
      // Tous les dossiers posés au début du tour ont leur carte
      const titres = cartes.map((c) => c.cle);
      for (const id of tranches) expect(titres.some((k) => k.startsWith(`dossier-${id}-`)), id).toBe(true);
    }
    expect(vus).toBeGreaterThan(40);
  });

  it('n\'a ni texte bancal ni doublon, dans les trois pays', () => {
    for (const { avant, apres } of TOUS) {
      const cartes = tempsForts(avant, apres);
      const faits = faitsMarquants(avant, apres);
      const autres = autresNouvelles(avant, apres, cartes, faits);
      const textes = [...cartes.flatMap((c) => [c.titre, c.choix, c.suite, ...(c.reformes ?? []).map((r) => `${r.nom} ${r.note}`)]), ...faits.map((f) => f.texte), ...autres].filter(Boolean);
      for (const t of textes) expect(t).not.toMatch(/undefined|NaN|null|\[object|\(s\)|[?!]\.|\d\.\d+ %/);
      expect(new Set(cartes.map((c) => c.cle)).size).toBe(cartes.length);
      expect(new Set(faits.map((f) => f.cle)).size).toBe(faits.length);
      for (const c of cartes.filter((x) => x.genre === 'dossier')) expect(autres.some((a) => a.startsWith(`${c.titre} — `)), c.titre).toBe(false);
      const scrutins = cartes.filter((c) => c.genre === 'election').length;
      if (scrutins) expect(autres.filter((a) => /^(Présidentielle|Élections législatives) :/.test(a))).toEqual([]);
    }
  });

  it('donne le sort de chaque réforme et son délai d\'entrée en vigueur', () => {
    const p = partie('france', { mode: 'facile', graine: 3 });
    const ref = REFORMES.find((r) => r.id === 'nucleaire_epr2') ?? REFORMES.find((r) => r.delai >= 2);
    const apres = jouerTour(p, { reformes: [{ id: ref.id, option: ref.options[0].id }] });
    const carte = tempsForts(p, apres).find((c) => c.genre === 'reformes');
    expect(carte).toBeDefined();
    expect(carte.reformes[0].nom).toBe(ref.nom);
    expect(carte.titre).toBe(carte.reformes[0].adoptee ? 'Votre réforme est adoptée' : 'Votre réforme est rejetée');
    expect(carte.reformes[0].note.length).toBeGreaterThan(5);
    expect(DOMAINES[domaineReforme(ref.id)]).toBeDefined();
    for (const r of REFORMES) expect(DOMAINES[domaineReforme(r.id)], r.id).toBeDefined();
  });

  it('le budget a toujours une phrase et un titre qui dit ce qui s\'est passé', () => {
    let budgets = 0;
    for (const { avant, apres } of TOUS) {
      const c = tempsForts(avant, apres).find((x) => x.genre === 'budget');
      if (!c) continue;
      budgets++;
      expect(c.titre).toMatch(/voté|rejeté|49\.3|ordonnances|renversé/);
      expect(c.suite.length).toBeGreaterThan(20);
      expect(c.vote.pour + c.vote.contre).toBeGreaterThan(100);
    }
    expect(budgets).toBeGreaterThan(10);
  });
});

describe('chiffres, ordre du jour et confettis', () => {
  it('quatre indicateurs au plus, ceux qui ont le plus bougé d\'abord', () => {
    const h = { croissanceA: 1, chomage: 8, deficit: 5, dette: 115, inflation: 2, taux10: 3.5, popularite: 26, cohesion: 70 };
    const c = chiffresMarquants(h, { ...h, chomage: 7, popularite: 25.9 });
    expect(c.length).toBeLessThanOrEqual(4);
    expect(c[0].cle).toBe('chomage');
    expect(c.every((x, i) => i === 0 || x.poids <= c[i - 1].poids)).toBe(true);
  });

  it('l\'ordre du jour liste les dossiers du tour suivant, sans parenthèse finale', () => {
    for (const { apres } of TOUS) {
      const o = ordreDuJour(apres);
      if (!apres.evenements.enAttente.length || apres.termine) { expect(o).toBeNull(); continue; }
      expect(o.nombre).toBe(apres.evenements.enAttente.length);
      for (const d of o.dossiers) { expect(d.titre).not.toMatch(/\)$/); expect(DOMAINES[d.domaine]).toBeDefined(); }
    }
  });

  it('les confettis récompensent un succès, une élection gagnée ou une fin sans défaite', () => {
    const base = { resultatsTour: {}, journal: [], elections: { historique: [] }, grandsEvenements: {}, politique: {}, tour: 3, historique: [] };
    const { avant, apres } = TOURS.france[0];
    const calme = { ...apres, resultatsTour: { ...apres.resultatsTour, succes: [] }, grandsEvenements: avant.grandsEvenements };
    expect(aFeter(avant, { ...apres, resultatsTour: { ...base.resultatsTour, succes: [{ id: 'x', nom: 'X' }] } })).toBe(true);
    if (!tempsForts(avant, calme).some((c) => c.genre === 'election')) expect(aFeter(avant, calme)).toBe(false);
  });

  it('la Une a toujours une illustration', () => {
    for (const id of ['notation-fitch', 'conflit-ormuz', 'g7', 'eco-chomage', 'cohesion', 'budget', 'inconnu']) expect(typeof sceneUne({ id })).toBe('string');
    expect(sceneUne({ id: 'reforme-plan_hopital' })).toBeTruthy();
    expect(sceneUne(null)).toBe('presse');
  });
});
