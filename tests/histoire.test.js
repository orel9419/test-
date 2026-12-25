/**
 * La page d'Histoire : ce qu'un manuel retiendrait de la partie.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, quitterLePouvoir } from '../src/engine/index.js';
import { forcesHistoire, mesuresHistoire, pageHistoire, PLACES, RECUL } from '../src/engine/histoire.js';
import { CAMPS } from '../src/engine/camps.js';
import { REFORMES } from '../src/data/reformes.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url)));
const contexte = lire('_contexte-mondial');
const donnees = { france: lire('france'), allemagne: lire('allemagne'), etatsUnis: lire('etats-unis') };
const nouvelle = (o = {}) => { const pays = o.pays ?? 'france'; return creerPartie({ pays, donnees: donnees[pays], contexte, graine: 11, mode: 'facile', role: pays === 'france' ? 'president' : undefined, camp: 'EPR', rythme: 'semestre', calendrier: 'mandat_complet', ...o }); };
const jouerJusquAuBout = (e, decisions = () => ({}), max = 60) => { let x = e; for (let i = 0; i < max && !x.termine; i++) x = jouerTour(x, decisions(x, i)); return x; };
const texte = (p) => JSON.stringify(p);

/** Partie retouchée : mêmes données, dernier état imposé (pour viser un thème). */
function retoucher(e, fin = {}, autres = {}) {
  const x = structuredClone(e);
  Object.assign(x.historique.at(-1), fin);
  return Object.assign(x, autres);
}

describe('la page du manuel', () => {
  const mandat = jouerJusquAuBout(nouvelle());

  it('est complète, datée d\'une génération plus tard, et ne modifie pas la partie', () => {
    const avant = JSON.stringify(mandat);
    const p = pageHistoire(mandat);
    expect(JSON.stringify(mandat)).toBe(avant);
    expect(p.titre).toMatch(/^(Les|Le|Un|La) /);
    expect(p.periode).toBe('2026-2031');
    expect(p.edition).toBe(2031 + RECUL);
    expect(p.recit).toMatch(/^Fin 2026, la France porte une dette de \d+/);
    expect(p.retenu.length).toBeGreaterThan(0); expect(p.retenu.length).toBeLessThanOrEqual(3);
    expect(p.debat.length).toBeGreaterThan(0); expect(p.debat.length).toBeLessThanOrEqual(3);
    expect(p.courbe.valeurs).toHaveLength(mandat.historique.length);
    expect(p.reperes).toHaveLength(5);
    expect(p.sujet.question).toMatch(/\?$/);
    expect(p.sujet.pistes).toHaveLength(3);
    expect(PLACES.map((x) => x.nom)).toContain(p.place.nom);
    expect(texte(p)).not.toMatch(/undefined|NaN|null,"texte|\[object/);
  });

  it('range les dates dans l\'ordre et les rattache à la bonne année', () => {
    // Motion de censure au tout premier tour : elle est de 2026, pas de la fin de la partie
    const e = structuredClone(mandat);
    e.politique.motions = [{ tour: 1, article: '49.3', texte: 'Budget 2027', adoptee: true }];
    const p = pageHistoire(e);
    expect(p.chronologie[0].texte).toBe('Prise de fonctions.');
    expect(p.chronologie.at(-1).type).toBe('fin');
    expect(p.chronologie.find((x) => /motion de censure/.test(x.texte)).annee).toBe(2026);
    const annees = p.chronologie.map((x) => x.annee);
    expect(annees).toEqual([...annees].sort((a, b) => a - b));
    expect(p.chronologie.length).toBeLessThanOrEqual(8);
  });

  it('écrit des textes sans signe seul en début de ligne', () => {
    for (const x of [pageHistoire(mandat).recit, ...pageHistoire(mandat).retenu, ...pageHistoire(mandat).debat]) expect(x).not.toMatch(/ [%»:;?!]/);
  });

  it('existe en cours de partie, dès le premier tour joué, et après un départ volontaire', () => {
    const e = jouerTour(nouvelle({ calendrier: 'horizon2050' }), {});
    expect(pageHistoire(e).chronologie.some((x) => x.type === 'fin')).toBe(false);
    const parti = quitterLePouvoir(e);
    expect(parti.termine).toBe(true);
    expect(pageHistoire(parti).chronologie.at(-1).texte).toBe('Départ volontaire.');
    expect(pageHistoire({})).toBeNull();
  });

  it('vaut pour les trois pays', () => {
    for (const pays of ['allemagne', 'etatsUnis']) {
      const p = pageHistoire(jouerJusquAuBout(nouvelle({ pays })));
      expect(p.recit).toMatch(pays === 'allemagne' ? /l'Allemagne porte/ : /les États-Unis portent/);
      expect(texte(p)).not.toMatch(/undefined|NaN/);
    }
  });
});

describe('les scrutins américains', () => {
  const e = jouerJusquAuBout(nouvelle({ pays: 'etatsUnis', calendrier: 'horizon2050' }));

  it('chaque élection au Congrès dit qui garde et qui prend la Chambre', () => {
    let tenaient = false; // les républicains au départ
    const scrutins = e.elections.historique.filter((x) => x.type === 'mi_mandat');
    expect(scrutins.length).toBeGreaterThan(8);
    for (const x of scrutins) {
      const democrates = x.resultats.find((r) => r.nom === 'Démocrates').sieges >= 218;
      expect(x.resume).toContain(`Les ${democrates ? 'démocrates' : 'républicains'} ${democrates === tenaient ? 'gardent' : 'prennent'} la Chambre`);
      tenaient = democrates;
    }
  });

  it('les dates clés distinguent présidentielles et mi-mandats', () => {
    const dates = pageHistoire(e).chronologie;
    expect(dates.some((x) => /^Présidentielle (gagnée|perdue) \(\d+,\d\u00a0%\)\.$/.test(x.texte))).toBe(true);
    for (const x of dates) {
      if (/^Mi-mandat/.test(x.texte)) expect((x.annee - 2026) % 4).toBe(0);
      if (/^(Congrès|Présidentielle)/.test(x.texte)) expect((x.annee - 2028) % 4).toBe(0);
    }
  });
});

describe('le nom donné à l\'époque', () => {
  const base = jouerJusquAuBout(nouvelle({ graine: 26 }));
  const depart = base.historique[0];
  const titre = (e) => pageHistoire(e).titre;

  it('suit le changement le plus marqué', () => {
    const calme = { chomage: depart.chomage, dette: depart.dette + 3, deficit: depart.deficit, emissions: depart.emissions, influence: depart.influence };
    const sans = { ...base, politique: { ...base.politique, gouvernementsRenverses: 0 }, reformes: { ...base.reformes, actives: [] } };
    expect(titre(retoucher(sans, calme))).toBe('Les années de continuité');
    expect(titre(retoucher(sans, { ...calme, chomage: depart.chomage - 3 }))).toBe('Les années du plein-emploi');
    expect(titre(retoucher(sans, { ...calme, chomage: depart.chomage + 3 }))).toBe('Les années de crise');
    expect(titre(retoucher(sans, { ...calme, dette: depart.dette + 40 }))).toBe('Les années à crédit');
    expect(titre(retoucher(sans, { ...calme, emissions: depart.emissions * 0.7 }))).toBe('Le grand virage vert');
    expect(titre(retoucher(sans, calme, { politique: { ...sans.politique, gouvernementsRenverses: 4 } }))).toBe('Les années d\'instabilité');
    expect(titre(retoucher(sans, calme, { issue: { type: 'defaite', texte: 'Le gouvernement est tombé.' } }))).toBe('Le mandat interrompu');
  });

  it('retient la priorité du joueur quand les chiffres bougent peu', () => {
    const e = structuredClone(base);
    e.politique.gouvernementsRenverses = 0;
    const energie = REFORMES.filter((r) => r.categorie === 'energie').slice(0, 3);
    e.reformes.actives = energie.map((r, i) => ({ id: r.id, option: r.options[0].id, nom: r.nom, tourAdoption: 2 + i, appliquee: true }));
    Object.assign(e.historique.at(-1), { chomage: depart.chomage, dette: depart.dette + 3, deficit: depart.deficit, emissions: depart.emissions, influence: depart.influence });
    expect(mesuresHistoire(e).reformes).toBe(3);
    expect(pageHistoire(e).titre).toBe('Les années de l\'énergie');
    expect(pageHistoire(e).sujet.question).toMatch(/émissions/);
  });

  it('ne dépend pas du camp au pouvoir', () => {
    const autre = structuredClone(base);
    for (const camp of Object.keys(CAMPS)) {
      autre.politique.camp = camp;
      expect(forcesHistoire(mesuresHistoire(autre))).toEqual(forcesHistoire(mesuresHistoire(base)));
    }
  });
});

describe('l\'influence internationale', () => {
  it('ne grimpe plus toute seule : les sommets s\'oublient, les moyens restent', () => {
    for (const graine of [3, 8, 21]) {
      const e = jouerJusquAuBout(nouvelle({ graine }));
      expect(e.international.influence - e.international.influenceInitiale).toBeLessThan(11);
    }
  });
});
