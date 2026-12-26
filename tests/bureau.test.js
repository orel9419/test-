import { describe, it, expect } from 'vitest';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import { REFORMES } from '../src/data/reformes.js';
import { conseils } from '../src/engine/conseiller.js';
import { CABINETS, DOMAINES } from '../src/data/cabinet.js';
import { MAQUETTES, cielDuPouvoir, decisionsPreparees, domaineOnglet, etatBureau, motDuCabinet, vitrine } from '../src/ui/bureau.js';
import france from '../countries/france.json';
import allemagne from '../countries/allemagne.json';
import etatsUnis from '../countries/etats-unis.json';
import contexte from '../countries/_contexte-mondial.json';

const DONNEES = { france, allemagne, etatsUnis };
const partieDe = (pays, extra = {}) => creerPartie({ pays, donnees: DONNEES[pays], contexte, mode: 'facile', calendrier: 'horizon2050', role: 'chef_gouvernement', graine: 42, rythme: 'semestre', ...extra });
const trancher = (p) => Object.fromEntries(p.evenements.enAttente.map((ev) => [ev.id, ev.choix[0].id]));

describe('Le bureau : décor', () => {
  it('fait suivre au ciel la solidité du pouvoir, sans trou ni retour en arrière', () => {
    const ordre = ['orage', 'couvert', 'eclaircies', 'clair'];
    let precedent = 0;
    for (let s = 0; s <= 100; s++) {
      const i = ordre.indexOf(cielDuPouvoir(s));
      expect(i).toBeGreaterThanOrEqual(precedent);
      precedent = i;
    }
    expect(cielDuPouvoir(0)).toBe('orage');
    expect(cielDuPouvoir(100)).toBe('clair');
  });

  it('montre la saison du tour, les dossiers et leur état', () => {
    for (const pays of Object.keys(DONNEES)) {
      const p = partieDe(pays);
      const e = etatBureau(p);
      expect(e.saison).toBe('automne');
      expect(e.dossiers).toHaveLength(p.evenements.enAttente.length);
      expect(e.restants).toBe(p.evenements.enAttente.length);
      for (const d of e.dossiers) expect(DOMAINES).toHaveProperty(d.domaine);
      const tout = etatBureau(p, { decisions: { evenements: trancher(p) } });
      expect(tout.restants).toBe(0);
      expect(tout.dossiers.every((d) => d.decide)).toBe(true);
    }
  });

  it('inscrit sur la mallette l\'exercice du budget qui se vote', () => {
    // France et Allemagne : le budget de l'année suivante, voté à l'automne
    for (const pays of ['france', 'allemagne']) {
      let p = partieDe(pays);
      expect(etatBureau(p).budget).toMatchObject({ vote: true, annee: 2027 });
      p = jouerTour(p, { evenements: trancher(p) });
      expect(etatBureau(p).budget).toMatchObject({ vote: false, annee: 2027 });
      p = jouerTour(p, { evenements: trancher(p) });
      expect(etatBureau(p).budget).toMatchObject({ vote: true, annee: 2028 });
    }
    // États-Unis : l'exercice 2027 court jusqu'en septembre 2027, et ses crédits se votent en mars
    let p = partieDe('etatsUnis');
    expect(etatBureau(p).budget.annee).toBe(2027);
    p = jouerTour(p, { evenements: trancher(p) });
    expect(p.trimestre).toEqual({ annee: 2027, t: 1 });
    expect(etatBureau(p).budget).toMatchObject({ vote: true, annee: 2027 });
    p = jouerTour(p, { evenements: trancher(p) });
    expect(etatBureau(p).budget).toMatchObject({ vote: true, annee: 2028 });
  });

  it('ne modifie jamais la partie', () => {
    const p = partieDe('france');
    const avant = JSON.stringify(p);
    etatBureau(p, { conseils: conseils(p) });
    motDuCabinet(p, { conseils: conseils(p) });
    expect(JSON.stringify(p)).toBe(avant);
  });

  it('associe chaque maquette à des réformes qui existent', () => {
    const connues = new Set(REFORMES.map((r) => r.id));
    for (const m of MAQUETTES) for (const id of m.reformes) expect(connues.has(id), `${m.id} : ${id}`).toBe(true);
  });

  it('pose sur l\'étagère une maquette par chantier engagé, neuf au plus', () => {
    const p = partieDe('france');
    expect(vitrine(p)).toEqual([]);
    p.reformes.actives.push({ id: 'spatial_souverain', tour: 1, option: 'x' }, { id: 'plan_hopital', tour: 2, option: 'x' });
    expect(vitrine(p).map((o) => o.id)).toEqual(['fusee', 'sante']);
    p.reformes.actives.push(...MAQUETTES.map((m, i) => ({ id: m.reformes[0], tour: 3 + i, option: 'x' })));
    expect(vitrine(p)).toHaveLength(9);
  });
});

describe('Le bureau : mot du cabinet', () => {
  it('suit l\'ordre du tour : dossiers, danger, initiative, validation', () => {
    const p = partieDe('france');
    const a = motDuCabinet(p, { conseils: conseils(p) });
    expect(a.texte).toMatch(/^Bienvenue à Matignon\. .*« .+ »/);
    expect(a.actions[0].onglet).toBe('evenements');
    const decisions = { evenements: trancher(p) };
    const b = motDuCabinet(p, { decisions, conseils: conseils(p) });
    expect(b.humeur).toBe('inquiet'); // la France part en danger de censure
    const c = motDuCabinet(p, { decisions, conseils: [] });
    expect(c.actions.map((x) => x.onglet ?? 'valider')).toEqual(['reformes', 'valider']);
    const d = motDuCabinet(p, { decisions: { ...decisions, reformes: [{ id: 'spatial_souverain', option: 'x' }], communication: { action: 'allocution' } }, conseils: [], prevision: { budget: { adopte: true } } });
    expect(d.texte).toContain('une prise de parole');
    expect(d.actions[0].valider).toBe(true);
    const f = motDuCabinet(p, { decisions: { ...decisions, reformes: [{ id: 'spatial_souverain', option: 'x' }] }, conseils: [], prevision: { budget: { adopte: false } } });
    expect(f.texte).toContain('pas encore de majorité');
    expect(f.actions[0].onglet).toBe('parlement');
  });

  it('adapte l\'accueil au lieu du pouvoir', () => {
    expect(motDuCabinet(partieDe('france', { role: 'president' })).texte).toContain('à l\'Élysée');
    expect(motDuCabinet(partieDe('allemagne')).texte).toContain('à la Chancellerie');
    expect(motDuCabinet(partieDe('etatsUnis')).texte).toContain('à la Maison-Blanche');
  });

  it('donne toujours un conseiller connu et une action, tour après tour', () => {
    for (const pays of Object.keys(DONNEES)) {
      let p = partieDe(pays);
      for (let i = 0; i < 6 && !p.termine; i++) {
        for (const decisions of [null, { evenements: trancher(p) }]) {
          const m = motDuCabinet(p, { decisions, conseils: conseils(p, null, decisions) });
          expect(CABINETS[pays]).toHaveProperty(m.domaine);
          expect(m.actions.length).toBeGreaterThan(0);
          expect(m.texte).not.toMatch(/undefined|NaN|null/);
          expect(m.texte.length).toBeLessThan(420);
        }
        p = jouerTour(p, { evenements: trancher(p) });
      }
    }
  });

  it('compte les décisions préparées, dossiers exclus', () => {
    const p = partieDe('france');
    expect(decisionsPreparees(p, null)).toEqual({ reformes: 0, budget: 0, communication: 0, diplomatie: 0 });
    const poste = Object.keys(p.budget)[0];
    expect(decisionsPreparees(p, { budget: { [poste]: 5 }, reformes: [{ id: 'a' }], diplomatie: ['x', 'y'] })).toEqual({ reformes: 1, budget: 1, communication: 0, diplomatie: 2 });
    expect(domaineOnglet('budget')).toBe('economie');
    expect(domaineOnglet('inconnu')).toBe('direction');
  });
});
