/**
 * Alternance : après une présidentielle perdue, le joueur prend la relève, passe dans l'opposition, reste
 * (mode Facile) ou s'en va. Le calcul d'un tour, lui, ne change pas.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  creerPartie, jouerTour, alternancePossible, prendreLaReleve, passerDansLOpposition, resterEnPoste, quitterLePouvoir, recitOpposition, recitLu,
  heritage, continuerPartie, signerFeuilleDeRoute, feuilleDeRoute,
} from '../src/engine/index.js';
import { POPULARITE_INSTALLATION } from '../src/engine/alternance.js';
import { CAMPS } from '../src/engine/camps.js';
import { titulaires } from '../src/engine/institutions.js';
import { pageHistoire } from '../src/engine/histoire.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (options) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, mode: 'intermediaire', calendrier: 'horizon2050', rythme: 'semestre', ...options });

/** Une partie arrivée au lendemain d'une présidentielle perdue. */
const memoire = new Map();
function perdue(options = {}) {
  const cle = JSON.stringify(options);
  if (!memoire.has(cle)) {
    for (let graine = 1; graine < 60; graine++) {
      let e = nouvelle({ graine, ...options });
      while (!(e.politique.presidentielles ?? []).length && !e.termine) e = jouerTour(e, {});
      if (alternancePossible(e)) { memoire.set(cle, e); break; }
    }
  }
  return memoire.get(cle);
}
const sieges = (e, ids) => ids.reduce((s, id) => s + e.politique.groupes.find((g) => g.id === id).sieges, 0);
const figer = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) figer(v); return Object.freeze(o); };

describe('Le choix proposé', () => {
  it('après une présidentielle perdue, et seulement là', () => {
    const e = perdue();
    expect(e.trimestre).toEqual({ annee: 2027, t: 3 });
    const c = alternancePossible(e);
    expect(c.part).toBeLessThan(50);
    expect(c.part + c.partVainqueur).toBeCloseTo(100);
    expect(c.releves.map((r) => r.camp.id)).toEqual(['RN']);
    expect(c.prochaine).toBe(2032);
    expect(c.peutRester).toBe(false); // mode Intermédiaire : la partie était arrêtée
    const debut = nouvelle({ graine: 1 });
    expect(alternancePossible(debut)).toBeNull();
    expect(alternancePossible(jouerTour(debut, {}))).toBeNull();
  });
  it('un joueur du RN choisit entre trois camps, le mieux placé d\'abord', () => {
    const c = alternancePossible(perdue({ camp: 'RN' }));
    expect(c.releves.map((r) => r.camp.id).sort()).toEqual(['DR', 'EPR', 'SOC']);
  });
  it('en mode Facile, il peut aussi rester en poste ; le choix ne revient pas', () => {
    const e = perdue({ mode: 'facile' });
    expect(alternancePossible(e).peutRester).toBe(true);
    const apres = resterEnPoste(e);
    expect(alternancePossible(apres)).toBeNull();
    expect(apres.politique.cohabitation).toBe(true);
    expect(jouerTour(apres, {}).tour).toBeGreaterThan(e.tour);
  });
  it('pas d\'opposition possible quand la partie s\'arrête avant la présidentielle suivante', () => {
    const e = structuredClone(perdue());
    e.nbTours = e.tour + 12;
    expect(alternancePossible(e).prochaine).toBeNull();
    expect(passerDansLOpposition(e)).toBe(e);
  });
  it('les autres pays ne sont pas concernés, et le bac à sable existant marche toujours', () => {
    expect(alternancePossible(creerPartie({ pays: 'allemagne', donnees: lire('allemagne'), contexte, graine: 3 }))).toBeNull();
    const suite = continuerPartie(perdue());
    expect(suite.termine).toBe(false);
    expect(jouerTour(suite, {}).tour).toBeGreaterThan(suite.tour);
  });
});

describe('Prendre la tête de la nouvelle majorité', () => {
  for (const [camp, role] of [['EPR', 'chef_gouvernement'], ['RN', 'president'], ['SOC', 'chef_gouvernement']]) {
    it(`${camp}, ${role} : autre camp, autre majorité, partie qui repart`, () => {
      const avant = figer(perdue({ camp, role }));
      const e = prendreLaReleve(avant);
      const nouveau = CAMPS[e.politique.camp];
      expect(nouveau.famille).not.toBe(CAMPS[camp].famille);
      expect(e.termine).toBe(false);
      expect(e.politique.cohabitation).toBe(false);
      expect(e.politique.engagements.programme).toBe(nouveau.programmes[0]);
      expect(e.politique.groupes.filter((g) => g.posture === 'gouvernement').map((g) => g.id)).toEqual(expect.arrayContaining(nouveau.groupesMajorite));
      expect(e.politique.groupes.reduce((s, g) => s + g.sieges, 0)).toBe(577);
      // Le camp d'un président tout juste élu arrive en tête, à l'aléa du scrutin près
      expect(sieges(e, nouveau.groupesMajorite)).toBeGreaterThan(160);
      expect(e.social.popularite).toBeGreaterThan(POPULARITE_INSTALLATION - 6);
      expect(e.social.popularite).toBeLessThan(POPULARITE_INSTALLATION + 6);
      expect(e.evenements.enAttente.length).toBeGreaterThan(0);
      expect(e.presse.unes.at(-1).titre).toMatch(/^Alternance/);
      expect(e.alternances).toHaveLength(1);
      expect(JSON.stringify(titulaires(e))).not.toMatch(/Lecornu|Macron/);
      // L'économie, elle, ne change pas du jour au lendemain
      expect(e.finances.dette).toBe(avant.finances.dette);
      expect(e.macro.chomage).toBe(avant.macro.chomage);
      expect(jouerTour(e, {}).tour).toBeGreaterThan(e.tour);
    });
  }
  it('l\'état de grâce passe : la popularité retombe dans les deux ans', () => {
    let e = prendreLaReleve(perdue());
    const debut = e.social.popularite;
    for (let i = 0; i < 4; i++) e = jouerTour(e, {});
    expect(e.social.popularite).toBeLessThan(debut - 4);
  });
  it('les promesses de l\'ancienne équipe s\'arrêtent, une nouvelle feuille de route se signe', () => {
    for (let graine = 1; graine < 40; graine++) {
      let e = nouvelle({ graine });
      e = signerFeuilleDeRoute(e, feuilleDeRoute(e).propositions.slice(0, 2).map((p) => ({ id: p.id })));
      expect(e.promesses.liste).toHaveLength(2);
      while (!(e.politique.presidentielles ?? []).length && !e.termine) e = jouerTour(e, {});
      if (!alternancePossible(e)) continue;
      const apres = prendreLaReleve(e);
      expect(apres.promesses.liste.every((p) => p.statut !== 'en_cours' && p.archivee)).toBe(true);
      expect(feuilleDeRoute(apres).possible).toBe(true);
      return;
    }
    throw new Error('aucune présidentielle perdue');
  });
  it('le bilan de l\'équipe sortante compare l\'arrivée et le départ', () => {
    const h = heritage(perdue());
    expect(h.debut.trimestre).toBe('Départ');
    expect(h.fin.trimestre).toBe('T2 2027');
  });
});

describe('Passer dans l\'opposition', () => {
  const avant = perdue();
  const e = passerDansLOpposition(figer(structuredClone(avant)));
  const recit = recitOpposition(e);
  it('cinq ans passent, racontés semestre par semestre', () => {
    expect(e.trimestre).toEqual({ annee: 2032, t: 3 });
    expect(recit.etapes).toHaveLength(10);
    expect(recit.etapes.flatMap((x) => x.reformes).length).toBeGreaterThan(2);
    expect(recit.etapes.every((x) => x.reformes.every((r) => r.nom && r.nom !== r.id))).toBe(true);
    expect(recit.partRetour >= 50).toBe(recit.retour);
  });
  it('le récit et le journal ne s\'adressent pas au joueur comme s\'il gouvernait', () => {
    for (const x of recit.etapes) expect(x.une ?? '').not.toMatch(/\b(vous|votre|vos)\b/i);
    const depuis = e.journal.filter((j) => j.tour >= avant.tour && j.type !== 'election' && !/^Alternance/.test(j.texte));
    expect(depuis.length).toBeGreaterThan(10);
    for (const j of depuis) expect(j.texte).not.toMatch(/\b(vous|votre|vos)\b/i);
  });
  it('les chutes de ce gouvernement et ses succès ne comptent pas pour le joueur', () => {
    expect(e.politique.gouvernementsRenverses ?? 0).toBe(avant.politique.gouvernementsRenverses ?? 0);
    expect(e.succes).toEqual(avant.succes);
    expect(e.bacASable).toBe(avant.bacASable);
  });
  it('une fois lu, le récit laisse place au pouvoir retrouvé ou à un nouveau choix', () => {
    const suite = recitLu(e);
    expect(recitOpposition(suite)).toBeNull();
    if (recit.retour) {
      expect(suite.politique.camp ?? 'EPR').toBe('EPR');
      expect(alternancePossible(suite)).toBeNull();
      expect(suite.evenements.enAttente.length).toBeGreaterThan(0);
    } else expect(alternancePossible(suite).enOpposition).toBe(true);
  });
  it('la page d\'Histoire date la défaite, puis le verdict suivant, sans compter les gouvernements des autres', () => {
    const page = pageHistoire(quitterLePouvoir(recitLu(e)));
    const dates = page.chronologie.map((x) => ({ ...x, texte: x.texte.replace(/\u00a0/g, ' ') }));
    expect(dates.filter((x) => x.annee === 2027 && /^Présidentielle/.test(x.texte)).map((x) => x.texte)).toEqual([expect.stringMatching(/^Présidentielle perdue \(\d+,\d %\) : passage dans l'opposition\.$/)]);
    expect(dates.filter((x) => x.annee === 2032 && /^Présidentielle/.test(x.texte)).map((x) => x.texte)).toEqual([expect.stringMatching(recit.retour ? /^Présidentielle gagnée .* : retour au pouvoir\.$/ : /^Présidentielle perdue \(\d+,\d %\)\.$/)]);
    const chute = (tour) => ({ tour, article: '49.3', texte: 'Budget', adoptee: true });
    const x = structuredClone(quitterLePouvoir(recitLu(e)));
    x.politique.motions = [chute(1), chute(1), chute(recit.etapes[3].tour)];
    const motions = pageHistoire(x).chronologie.filter((y) => /motions? de censure/.test(y.texte));
    expect(motions).toEqual([{ annee: 2026, texte: 'Deux motions de censure renversent le gouvernement.', type: 'crise' }]);
  });
  it('mêmes décisions, même graine : même histoire', () => {
    const autre = passerDansLOpposition(avant);
    expect(JSON.stringify(autre)).toBe(JSON.stringify(e));
  });
  it('les deux issues existent, pour des camps différents', () => {
    const issues = new Set();
    for (const camp of ['EPR', 'RN', 'SOC']) {
      for (let graine = 1; graine < 26 && issues.size < 2; graine++) {
        let x = nouvelle({ graine, camp });
        while (!(x.politique.presidentielles ?? []).length && !x.termine) x = jouerTour(x, {});
        if (!alternancePossible(x)) continue;
        const o = passerDansLOpposition(x);
        issues.add(recitOpposition(o).retour);
        // Battu de nouveau : rejoindre la majorité en place, ou attendre encore
        if (!recitOpposition(o).retour) {
          const rejoint = prendreLaReleve(o);
          expect(rejoint.opposition).toBeUndefined();
          expect(rejoint.politique.camp).toBe(o.politique.camp);
          expect(alternancePossible(recitLu(rejoint))).toBeNull();
          expect(jouerTour(rejoint, {}).tour).toBeGreaterThan(rejoint.tour);
        }
      }
    }
    expect(issues).toEqual(new Set([true, false]));
  }, 30000);
});

describe('S\'en aller', () => {
  it('la défaite garde son score ; un départ volontaire clôt la partie', () => {
    const e = perdue();
    const fini = quitterLePouvoir(e);
    expect(fini.termine).toBe(true);
    expect(fini.score.total).toBe(e.score.total);
    expect(alternancePossible(fini)).toBeNull();
    const libre = quitterLePouvoir(nouvelle({ graine: 2 }));
    expect(libre.issue.type).toBe('retrait');
    expect(libre.score.total).toBeGreaterThanOrEqual(0);
  });
  it('chaque alternance coûte de la stabilité, moins qu\'une défaite en bac à sable', () => {
    const e = perdue();
    const releve = quitterLePouvoir(prendreLaReleve(e));
    const sable = quitterLePouvoir(continuerPartie(e));
    expect(releve.score.composantes.stabilite).toBeGreaterThanOrEqual(sable.score.composantes.stabilite);
  });
});
