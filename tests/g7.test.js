/**
 * Négociations au G7 : rotation, domaine réservé, consensus, concessions,
 * bilatérales, préparation et effets du sommet.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, previsionG7, prochainSommet, peutNegocier } from '../src/engine/index.js';
import { autresMembres, hoteG7 } from '../src/engine/g7.js';
import { CONCESSIONS_G7, DOSSIERS_G7, concessionsG7, dossierG7 } from '../src/data/g7.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (pays = 'france', options = {}) => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine: 8, mode: 'facile', calendrier: 'horizon2050', ...options });
const ambition = (ids, niveau = 'ambitieux') => Object.fromEntries(ids.map((i) => [i, niveau]));

describe('G7', () => {
  it('rotation de la présidence : États-Unis 2027, Royaume-Uni 2028, France 2033 et 2040', () => {
    expect(hoteG7(2026)).toBe('france');
    expect(hoteG7(2027)).toBe('etatsUnis');
    expect(hoteG7(2028)).toBe('royaumeUni');
    expect(hoteG7(2033)).toBe('france');
    expect(hoteG7(2040)).toBe('france');
    const s = prochainSommet(nouvelle());
    expect(s).toMatchObject({ annee: 2027, hote: 'etatsUnis', trimestresAvant: 2, ceTrimestre: false });
  });
  it('domaine réservé : le président négocie, pas le Premier ministre ; le chancelier et le président américain négocient', () => {
    expect(peutNegocier(nouvelle('france', { role: 'president' }))).toBe(true);
    expect(peutNegocier(nouvelle('france'))).toBe(false);
    expect(peutNegocier(nouvelle('allemagne'))).toBe(true);
    expect(peutNegocier(nouvelle('etatsUnis'))).toBe(true);
  });
  it('consensus : face à Washington, les bilatérales et les concessions débloquent un accord commercial', () => {
    const e = nouvelle('france', { role: 'president' });
    const base = { priorites: ['commerce'], ambition: ambition(['commerce']) };
    const seul = previsionG7(e, base).agenda.find((d) => d.id === 'commerce').probabilites;
    const aide = previsionG7(e, { ...base, bilaterales: ['etatsUnis'], concessions: ['gnl', 'numerique'] }).agenda.find((d) => d.id === 'commerce').probabilites;
    expect(seul.echec).toBeGreaterThan(0.8);
    expect(aide.echec).toBeLessThan(seul.echec - 0.5);
    expect(aide.ambitieux).toBeGreaterThan(seul.ambitieux);
    // Viser un compromis est plus sûr que viser un accord ambitieux
    const modeste = previsionG7(e, { priorites: ['commerce'], ambition: ambition(['commerce'], 'compromis') }).agenda.find((d) => d.id === 'commerce').probabilites;
    expect(modeste.echec).toBeLessThan(seul.echec);
  });
  it('préparation par les sherpas : coûte du capital diplomatique et améliore les chances', () => {
    let e = nouvelle('france', { role: 'president' });
    const dec = { priorites: ['energie'], ambition: ambition(['energie']) };
    const avant = previsionG7(e, dec).agenda.find((d) => d.id === 'energie').probabilites.ambitieux;
    e = jouerTour(e, { g7Preparation: true });
    expect(e.g7.preparation).toBe(1);
    e = jouerTour(e, { g7Preparation: true });
    expect(e.g7.preparation).toBe(2);
    expect(previsionG7(e, dec).agenda.find((d) => d.id === 'energie').probabilites.ambitieux).toBeGreaterThan(avant);
  });
  it('le sommet se tient au T2 : résultats, journal, effets (énergie), concessions appliquées', () => {
    let e = nouvelle('france', { role: 'president' });
    e = jouerTour(e, { g7Preparation: true });
    e = jouerTour(e, { g7Preparation: true });
    expect(prochainSommet(e).ceTrimestre).toBe(true);
    const relUE = e.international.relations.ue;
    e = jouerTour(e, { g7: { priorites: ['energie', 'commerce'], ambition: { energie: 'ambitieux', commerce: 'compromis' }, bilaterales: ['etatsUnis'], concessions: ['gnl'] } });
    const g = e.resultatsTour.g7;
    expect(g.annee).toBe(2027);
    expect(g.resultats).toHaveLength(4);
    expect(g.priorites).toEqual(['energie', 'commerce']);
    expect(e.g7.historique).toHaveLength(1);
    expect(e.g7.preparation).toBe(0);
    expect(e.journal.some((j) => /Sommet du G7 2027/.test(j.texte))).toBe(true);
    const energie = g.resultats.find((r) => r.id === 'energie');
    if (energie.niveau === 'ambitieux') expect(e.international.modificateurs.some((m) => m.type === 'facteurEnergie' && m.valeur < 0.9)).toBe(true);
    expect(e.international.relations.ue).toBeLessThan(relUE + 0.01); // concession GNL : relations européennes en baisse
  });
  it('un Premier ministre voit le sommet se tenir avec les priorités de l\'Élysée', () => {
    let e = nouvelle('france');
    for (let k = 0; k < 3; k++) e = jouerTour(e, { g7: { priorites: ['commerce'] } });
    expect(e.g7.historique[0].negocie).toBe(false);
    expect(e.g7.historique[0].priorites).not.toContain('commerce');
  });
  it('les anciens événements G7 du calendrier sont remplacés par le module de négociation', () => {
    let e = nouvelle('allemagne');
    for (let k = 0; k < 12; k++) {
      expect(e.evenements.enAttente.some((ev) => ev.id.startsWith('g7_'))).toBe(false);
      e = jouerTour(e, { evenements: Object.fromEntries(e.evenements.enAttente.map((ev) => [ev.id, ev.choix[0].id])) });
    }
    expect(e.g7.historique.map((h) => h.annee)).toEqual([2027, 2028, 2029]);
  });
});

describe('Le G7 vu de chaque capitale', () => {
  const PAYS = ['france', 'allemagne', 'etatsUnis'];

  it('chaque pays a ses propres concessions, et chacune rapproche quelqu\'un d\'autre que lui', () => {
    for (const pays of PAYS) {
      const liste = concessionsG7(pays);
      expect(liste.length, pays).toBeGreaterThanOrEqual(4);
      for (const [id, c] of liste) expect(Object.entries(c.bonus).some(([m, v]) => m !== pays && v > 0), `${pays} : ${id}`).toBe(true);
    }
    const noms = concessionsG7('etatsUnis').map(([id]) => id);
    // Un président américain n'achète pas de gaz américain et ne s'aligne pas sur Washington
    for (const id of ['gnl', 'numerique', 'ukraine', 'chine', 'agriculture']) expect(noms).not.toContain(id);
    for (const id of ['surtaxes', 'armes_ukraine', 'troupes_europe', 'gaz_allies']) {
      expect(noms).toContain(id);
      expect(CONCESSIONS_G7[id].bonus).not.toHaveProperty('etatsUnis');
      for (const europeen of ['france', 'allemagne']) expect(concessionsG7(europeen).map(([x]) => x)).not.toContain(id);
    }
  });

  it('chaque dossier garde ses trois issues ; aucun effet ne touche les relations d\'un pays avec lui-même', () => {
    for (const pays of PAYS) {
      const e = nouvelle(pays);
      for (const id of Object.keys(DOSSIERS_G7)) {
        const d = dossierG7(id, pays);
        for (const m of autresMembres(e)) expect(typeof d.positions[m], `${pays}, ${id} : ${m}`).toBe('number');
        for (const niveau of ['ambitieux', 'compromis', 'echec']) {
          const eff = d.effets(niveau, 'ambitieux');
          expect(eff.texte, `${pays}, ${id}, ${niveau}`).toBeTruthy();
          for (const x of Object.keys(eff.relations ?? {})) expect(x, `${pays}, ${id}, ${niveau}`).not.toBe(pays);
        }
      }
    }
  });

  it('les dossiers français restent ceux d\'origine', () => {
    for (const id of Object.keys(DOSSIERS_G7)) expect(dossierG7(id, 'france')).toBe(DOSSIERS_G7[id]);
  });

  it('une concession réservée à un autre pays est ignorée', () => {
    const e = nouvelle('etatsUnis');
    const base = { priorites: ['commerce'], ambition: ambition(['commerce']) };
    const chances = (concessions) => previsionG7(e, { ...base, concessions }).agenda.find((d) => d.id === 'commerce').probabilites;
    expect(chances(['gnl', 'agriculture'])).toEqual(chances([]));
    expect(chances(['surtaxes']).echec).toBeLessThan(chances([]).echec);
  });

  it('Washington préside le sommet de 2027 : suspendre les surtaxes coûte des recettes et rapproche les alliés', () => {
    let e = nouvelle('etatsUnis');
    while (!prochainSommet(e).ceTrimestre) e = jouerTour(e, {}, { evenementsActifs: false });
    const avant = { ...e.international.relations };
    const joue = (concessions) => jouerTour(e, { g7: { priorites: ['commerce'], ambition: { commerce: 'compromis' }, concessions } }, { evenementsActifs: false });
    const avec = joue(['surtaxes']), sans = joue([]);
    expect(avec.resultatsTour.g7).toMatchObject({ annee: 2027, presidence: true, concessions: ['surtaxes'] });
    const surtaxes = avec.international.modificateurs.filter((m) => /surtaxes/.test(m.source ?? ''));
    expect(surtaxes.some((m) => m.type === 'recettes' && m.valeur === -20)).toBe(true);
    expect(avec.international.relations.canada).toBeGreaterThan(sans.international.relations.canada);
    expect(avec.international.relations.canada).toBeGreaterThan(avant.canada);
  });
});
