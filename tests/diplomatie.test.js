/**
 * Diplomatie : chaque pays a ses propres initiatives. Un président américain est partie à la guerre
 * avec l'Iran et peut peser dessus ; il ne négocie pas la politique agricole commune.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, actionsDisponibles } from '../src/engine/index.js';
import { executerAction, pressionsSurLeConflit } from '../src/engine/international.js';
import { calculerPositions } from '../src/engine/politique.js';
import { majMonde } from '../src/engine/monde.js';
import { creerAleatoire } from '../src/engine/aleatoire.js';
import { ACTIONS_DIPLOMATIQUES, PARTENAIRES, nomPartenaire } from '../src/data/diplomatie.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const DONNEES = { france: lire('france'), allemagne: lire('allemagne'), etatsUnis: lire('etats-unis') };
const nouvelle = (pays, options = {}) => creerPartie({ pays, donnees: DONNEES[pays], contexte, graine: 3, mode: 'intermediaire', calendrier: 'horizon2050', ...options });
const calme = { evenementsActifs: false };
const REUSSITE = { tirage: () => true, uniforme: () => 0.5, normale: () => 0 };
const ECHEC = { tirage: () => false, uniforme: () => 0.5, normale: () => 0 };
/** Partie placée à une date, sans la jouer (les textes et conditions lisent la date). */
const en = (e, annee, t = 1) => { const x = structuredClone(e); x.tour += (annee - x.trimestre.annee) * 4 + t - x.trimestre.t; x.trimestre = { annee, t }; x.international.capitalDiplomatique = 4; return x; };

const PARTIES = Object.fromEntries(Object.keys(DONNEES).map((p) => [p, nouvelle(p)]));

describe('chaque pays a ses initiatives', () => {
  it('aucune initiative européenne pour Washington, aucune américaine pour Paris ou Berlin', () => {
    const ids = (pays) => new Set([2026, 2027, 2030].flatMap((a) => actionsDisponibles(en(PARTIES[pays], a, a === 2026 ? 4 : 1)).map((x) => x.id)));
    const us = ids('etatsUnis');
    expect([...us].sort()).toEqual(['accord_ue', 'aeumc', 'aide_etrangere', 'gnl_allies', 'iran', 'minerais', 'sommet_us', 'traite_nucleaire', 'treve_chine', 'ukraine_us']);
    for (const pays of ['france', 'allemagne']) {
      const liste = ids(pays);
      expect(liste.has('mercosur') && liste.has('cfp') && liste.has('emprunt_commun')).toBe(true);
      expect([...liste].some((id) => us.has(id))).toBe(false);
    }
    expect(executerAction(structuredClone(PARTIES.etatsUnis), 'mercosur', 'soutenir', REUSSITE).erreur).toMatch(/dans ce pays/);
    expect(executerAction(structuredClone(PARTIES.france), 'iran', 'treve', REUSSITE).erreur).toMatch(/dans ce pays/);
  });

  it('chaque option s\'exécute, réussie ou non, avec un texte lisible et des partenaires suivis par le pays', () => {
    for (const a of ACTIONS_DIPLOMATIQUES) for (const pays of a.pays) for (const o of a.options ?? [{ id: undefined }]) for (const alea of [REUSSITE, ECHEC]) {
      const e = en(PARTIES[pays], 2027);
      if (a.condition && !a.condition(e)) continue;
      const ou = `${pays} ${a.id} ${o.id}`;
      const r = executerAction(e, a.id, o.id, alea);
      expect(r.erreur, ou).toBeUndefined();
      expect(r.texte, ou).not.toMatch(/undefined|NaN|\[object/);
      expect(Object.values(e.international.relations).every((x) => Number.isFinite(x) && Math.abs(x) <= 100), ou).toBe(true);
      if (pays === 'etatsUnis') {
        const eff = alea === REUSSITE ? a.succes(e, o.id) : a.echec(e, o.id);
        expect(eff.texte.length, ou).toBeGreaterThan(25);
        for (const p of Object.keys(eff.relations ?? {})) expect(e.international.relations[p], `${ou} : ${p}`).toBeDefined();
      }
    }
  });

  it('les textes suivent la date et le pays', () => {
    const texte = (pays, id, annee) => actionsDisponibles(en(PARTIES[pays], annee)).find((a) => a.id === id)?.description;
    expect(texte('allemagne', 'cfp', 2027)).toMatch(/premier contributeur net \(14,9 Md€ en 2025/);
    expect(texte('france', 'cfp', 2027)).toMatch(/première bénéficiaire de la PAC/);
    expect(texte('etatsUnis', 'treve_chine', 2027)).toMatch(/10 juillet 2027/);
    expect(texte('etatsUnis', 'treve_chine', 2031)).not.toMatch(/2027|2026/);
    expect(texte('etatsUnis', 'accord_ue', 2030)).toMatch(/ont expiré fin 2029/);
    expect(texte('etatsUnis', 'aide_etrangere', 2031)).not.toMatch(/2027/);
    // Un joueur allemand ne lit pas que « Berlin » a bloqué sa propre proposition
    expect(executerAction(en(PARTIES.allemagne, 2027), 'emprunt_commun', undefined, ECHEC).texte).toMatch(/La Haye et Vienne/);
    expect(executerAction(en(PARTIES.france, 2027), 'emprunt_commun', undefined, ECHEC).texte).toMatch(/Berlin et La Haye/);
    expect([nomPartenaire('ue', 'etatsUnis'), nomPartenaire('ue', 'france')]).toEqual(['Union européenne', 'Commission européenne']);
    for (const pays of Object.keys(PARTIES)) for (const p of Object.keys(PARTIES[pays].international.relations)) expect(PARTENAIRES[p], p).toBeTruthy();
  });

  it('les chances affichées sont celles du tirage, et une décision unilatérale s\'applique toujours', () => {
    for (const pays of Object.keys(PARTIES)) {
      const e = en(PARTIES[pays], 2027);
      for (const a of actionsDisponibles(e)) for (const [option, p] of Object.entries(a.chances)) {
        expect(p, `${a.id} ${option}`).toBeGreaterThanOrEqual(0.02);
        expect(p, `${a.id} ${option}`).toBeLessThanOrEqual(1);
        expect(executerAction(structuredClone(e), a.id, option === 'seule' ? undefined : option, REUSSITE).probabilite).toBe(p);
      }
    }
    expect(actionsDisponibles(PARTIES.france).find((a) => a.id === 'aide_ukraine').chances).toEqual({ seule: 1 });
    expect(actionsDisponibles(PARTIES.etatsUnis).every((a) => a.id === 'sommet_us' || a.sources.length >= 2)).toBe(true);
  });
});

describe('peser sur la guerre avec l\'Iran', () => {
  const apres = (option, alea) => { const e = en(PARTIES.etatsUnis, 2027); executerAction(e, 'iran', option, alea); return e; };
  /** Part des mondes où une trêve (ou une escalade) survient dans l'année qui suit. */
  const frequence = (depart, issue) => {
    let n = 0;
    for (let graine = 1; graine <= 400; graine++) {
      const e = structuredClone(depart); const alea = creerAleatoire(graine);
      for (let k = 0; k < 4; k++) { majMonde(e, alea, pressionsSurLeConflit(e)); e.tour += 1; if (e.monde.conflit === issue) { n += 1; break; } if (e.monde.conflit === 'desescalade') break; }
    }
    return n / 400;
  };

  it('des pourparlers réussis rendent une trêve bien plus probable et éloignent l\'escalade', () => {
    const sans = en(PARTIES.etatsUnis, 2027), avec = apres('treve', REUSSITE);
    expect(pressionsSurLeConflit(sans)).toEqual({ chancesTreve: 1, risqueEscalade: 1 });
    expect(pressionsSurLeConflit(avec)).toEqual({ chancesTreve: 2.5, risqueEscalade: 0.5 });
    expect(frequence(avec, 'desescalade')).toBeGreaterThan(frequence(sans, 'desescalade') + 0.25);
    expect(frequence(avec, 'escalade')).toBeLessThan(frequence(sans, 'escalade'));
  });
  it('la pression maximale est un pari : elle peut aussi embraser le Golfe', () => {
    expect(frequence(apres('pression', ECHEC), 'escalade')).toBeGreaterThan(1.6 * frequence(en(PARTIES.etatsUnis, 2027), 'escalade'));
    expect(frequence(apres('pression', REUSSITE), 'desescalade')).toBeGreaterThan(0.7);
  });
  it('l\'effet commence dès le tour de la décision, puis s\'éteint', () => {
    let e = nouvelle('etatsUnis', { rythme: 'trimestre' });
    for (let g = 1; !e.international.modificateurs.some((m) => m.type === 'chancesTreve') && g < 40; g++) e = jouerTour(nouvelle('etatsUnis', { rythme: 'trimestre', graine: g }), { diplomatie: [{ id: 'iran', option: 'treve' }] }, calme);
    expect(e.international.modificateurs.find((m) => m.type === 'chancesTreve')).toMatchObject({ debut: e.tour - 1, fin: e.tour + 3 }); // le trimestre où la décision est prise compte
    expect(pressionsSurLeConflit({ ...e, tour: e.tour + 3 })).toEqual({ chancesTreve: 1, risqueEscalade: 1 });
  });
  it('rien ne change pour les pays qui ne sont pas partie au conflit', () => {
    for (const pays of ['france', 'allemagne']) expect(pressionsSurLeConflit(jouerTour(PARTIES[pays], { diplomatie: [{ id: 'aide_ukraine' }] }, calme))).toEqual({ chancesTreve: 1, risqueEscalade: 1 });
  });
});

describe('le Congrès et les électeurs lisent aussi la diplomatie', () => {
  it('quitter l\'accord nord-américain éloigne le président des démocrates, le prolonger l\'en rapproche', () => {
    const europe = (option) => { const e = en(PARTIES.etatsUnis, 2027); if (option) executerAction(e, 'aeumc', option, REUSSITE); return calculerPositions(e).europe; };
    expect(europe('quitter')).toBeLessThan(europe(null));
    expect(europe('prolonger')).toBeGreaterThan(europe(null));
  });
  it('une même négociation reprise ne compte qu\'une fois', () => {
    const e = en(PARTIES.etatsUnis, 2027);
    executerAction(e, 'accord_ue', 'tenir', REUSSITE);
    const une = calculerPositions(e).europe;
    e.international.actionsRealisees.push({ ...e.international.actionsRealisees.at(-1), tour: e.tour + 9 });
    expect(calculerPositions(e).europe).toBeCloseTo(une, 9);
  });
  it('l\'aide directe à l\'Ukraine dépend du Congrès', () => {
    const chance = (e) => actionsDisponibles(e).find((a) => a.id === 'ukraine_us').chances.aide;
    const sortant = en(PARTIES.etatsUnis, 2027);
    const elu = structuredClone(sortant);
    for (const g of elu.politique.groupes) g.sieges = { REP: 145, FREEDOM: 30, DEM: 260 }[g.id];
    expect(chance(elu)).toBeGreaterThan(chance(sortant) + 0.05);
  });
});
