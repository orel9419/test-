/**
 * Alternance aux États-Unis : après une présidentielle perdue, un président de l'autre parti prend ses fonctions en
 * janvier, face à un Congrès déjà élu. Mêmes règles pour les républicains et pour les démocrates.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  creerPartie, jouerTour, alternancePossible, prendreLaReleve, passerDansLOpposition, resterEnPoste, quitterLePouvoir, recitOpposition, recitLu,
  partiPresident, partiAdverse, campDuJoueur, previsionPolitique,
} from '../src/engine/index.js';
import { pageHistoire } from '../src/engine/histoire.js';
import { exigeVote, reformesDisponibles, trouverReforme } from '../src/engine/reformes.js';
import { POPULARITE_PRESIDENT } from '../src/engine/alternanceUS.js';
import { PARTIS_AMERICAINS } from '../src/data/camps.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial'), donnees = lire('etats-unis');
const nouvelle = (options) => creerPartie({ pays: 'etatsUnis', donnees, contexte, mode: 'facile', calendrier: 'horizon2050', rythme: 'semestre', ...options });
const figer = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) figer(v); return Object.freeze(o); };
const avancer = (e) => { let x = e; for (let i = 0; i < 60 && !x.termine; i++) { x = jouerTour(x, {}); if (alternancePossible(x)) return x; } return null; };
/** Une partie arrivée en janvier, après une présidentielle perdue. */
function perdue(options = {}) {
  for (let graine = 1; graine < 30; graine++) { const e = avancer(nouvelle({ graine, ...options })); if (e) return e; }
  throw new Error('aucune présidentielle perdue');
}
const siegesDe = (e, parti) => parti.groupesMajorite.reduce((s, id) => s + e.politique.groupes.find((g) => g.id === id).sieges, 0);
const { REP, DEM } = PARTIS_AMERICAINS;

const battue = perdue();
const releve = prendreLaReleve(battue);
const opposition = passerDansLOpposition(battue);
const recit = recitOpposition(opposition);

describe('Le choix proposé', () => {
  it('en janvier, une fois le président et le Congrès élus', () => {
    const c = alternancePossible(battue);
    expect(battue.trimestre.t).toBe(1);
    expect(battue.trimestre.annee).toBe(c.annee + 1);
    expect((c.annee - 2028) % 4).toBe(0);
    expect(c.prochaine).toBe(c.annee + 4);
    expect(c.part).toBeLessThan(50);
    expect(c.camp).toBe(REP);
    expect(c.releves).toHaveLength(1);
    expect(c.releves[0]).toMatchObject({ camp: DEM, sieges: siegesDe(battue, DEM), senat: battue.politique.senat.DEM });
    expect(c.dissolution).toBe(false);
    expect(alternancePossible(nouvelle({ graine: 1 }))).toBeNull();
  });
  it('un mandat joué seul se termine avec lui : pas de suite', () => {
    let e = nouvelle({ graine: 1, calendrier: 'reel' });
    while (!e.termine) { e = jouerTour(e, {}); expect(alternancePossible(e)).toBeNull(); }
  });
  it('en mode Facile, on peut rester ; dans les autres, la défaite arrête la partie sans fermer les autres portes', () => {
    expect(alternancePossible(battue).peutRester).toBe(true);
    const reste = resterEnPoste(battue);
    expect(partiPresident(reste)).toBe(REP);
    expect(alternancePossible(reste)).toBeNull();
    const intermediaire = perdue({ mode: 'intermediaire' });
    expect(intermediaire.termine).toBe(true);
    expect(alternancePossible(intermediaire).peutRester).toBe(false);
    expect(prendreLaReleve(intermediaire).termine).toBe(false);
    expect(quitterLePouvoir(intermediaire).score.total).toBe(intermediaire.score.total);
  });
});

describe('Prendre la tête de la nouvelle administration', () => {
  it('change le parti, ses alliés et l\'opinion, pas l\'économie ni le Congrès', () => {
    const avant = figer(structuredClone(battue));
    const e = prendreLaReleve(avant);
    expect(JSON.stringify(e)).toBe(JSON.stringify(releve));
    expect(partiPresident(e)).toBe(DEM);
    expect(partiAdverse(e)).toBe(REP);
    expect(campDuJoueur(e)).toBe(DEM);
    const posture = Object.fromEntries(e.politique.groupes.map((g) => [g.id, g.posture]));
    expect(posture).toMatchObject({ DEM: 'gouvernement', REP: 'opposition', FREEDOM: 'opposition' });
    expect(e.politique.gouvernementDivise).toBe(siegesDe(e, DEM) < 218 || e.politique.senat.DEM < 50);
    expect(Math.abs(e.social.popularite - POPULARITE_PRESIDENT.installation)).toBeLessThan(5);
    expect(e.finances.dette).toBe(avant.finances.dette);
    expect(e.politique.groupes.map((g) => g.sieges)).toEqual(avant.politique.groupes.map((g) => g.sieges));
    expect(e.politique.senat).toEqual(avant.politique.senat);
    expect(e.presse.unes.at(-1).titre).toMatch(/^Alternance/);
    expect(e.statique.chefGouvernement.nomActuel).toBe(`Un président démocrate (alternance de ${alternancePossible(battue).annee})`);
    expect(jouerTour(e, {}).tour).toBeGreaterThan(e.tour);
  });
  it('le joueur démocrate peut perdre à son tour, et les républicains revenir', () => {
    const e = avancer(releve);
    const c = alternancePossible(e);
    expect(c.camp).toBe(DEM);
    expect(c.releves[0].camp).toBe(REP);
    const retour = prendreLaReleve(e);
    expect(partiPresident(retour)).toBe(REP);
    expect(retour.politique.partiPresident).toBeUndefined();
    expect(retour.politique.groupes.find((g) => g.id === 'DEM').posture).toBe('opposition');
  });
  it('les textes parlent du bon parti : résultats, conseils, journal', () => {
    let e = releve;
    for (let i = 0; i < 6 && !alternancePossible(e); i++) e = jouerTour(e, {});
    const scrutin = e.elections.historique.filter((x) => x.tour >= releve.tour && x.type === 'mi_mandat').at(-1);
    expect(scrutin.resume).toMatch(/^Chambre : \d+ démocrates, \d+ républicains/);
    expect(scrutin.victoireCamp).toBe(siegesDe(e, DEM) >= 218);
    if (e.politique.gouvernementDivise) expect(scrutin.resume).toContain('l\'accord des républicains');
  });
});

describe('Quatre ans dans l\'opposition', () => {
  it('quatre années passent, racontées semestre par semestre', () => {
    expect(opposition.trimestre).toEqual({ annee: battue.trimestre.annee + 4, t: 1 });
    expect(recit.etapes).toHaveLength(8);
    expect(recit.gouvernement).toBe('DEM');
    expect(recit.partRetour >= 50).toBe(recit.retour);
    const faits = recit.etapes.flatMap((x) => x.reformes);
    expect(faits.length).toBeGreaterThan(1);
    expect(faits.every((r) => r.nom && r.nom !== r.id)).toBe(true);
    // Un renouvellement du Congrès au milieu, et un seul
    const miMandats = recit.etapes.filter((x) => x.miMandat);
    expect(miMandats.map((x) => x.annee)).toEqual([recit.depuis + 2]);
    expect(miMandats[0].miMandat).toMatch(/^Les (démocrates|républicains) (gardent|prennent) la Chambre/);
  });
  it('le récit et le journal ne s\'adressent pas au joueur comme s\'il gouvernait', () => {
    for (const x of recit.etapes) expect(x.une ?? '').not.toMatch(/\b(vous|votre|vos)\b/i);
    for (const j of opposition.journal.filter((x) => x.tour > battue.tour && x.type !== 'election' && !/^Alternance/.test(x.texte))) expect(j.texte).not.toMatch(/\b(vous|votre|vos)\b/i);
  });
  it('mêmes décisions, même graine : même histoire, sans toucher à la partie de départ', () => {
    expect(JSON.stringify(passerDansLOpposition(figer(structuredClone(battue))))).toBe(JSON.stringify(opposition));
  });
  it('battu de nouveau ou de retour, le joueur garde son parti', () => {
    const suite = recitLu(opposition);
    if (recit.retour) {
      expect(partiPresident(suite)).toBe(REP);
      expect(alternancePossible(suite)).toBeNull();
    } else {
      expect(campDuJoueur(suite)).toBe(REP);
      expect(partiPresident(suite)).toBe(DEM);
      const c = alternancePossible(suite);
      expect(c.enOpposition).toBe(true);
      expect(partiPresident(prendreLaReleve(suite))).toBe(DEM);
    }
  });
  it('les deux issues existent, et la page d\'Histoire les date à la bonne année', () => {
    const issues = new Map();
    for (let graine = 1; graine < 40 && issues.size < 2; graine++) {
      const e = avancer(nouvelle({ graine }));
      if (!e) continue;
      const o = passerDansLOpposition(e), r = recitOpposition(o);
      if (issues.has(r.retour)) continue;
      issues.set(r.retour, true);
      const dates = pageHistoire(quitterLePouvoir(recitLu(o))).chronologie.filter((x) => /^Présidentielle/.test(x.texte)).map((x) => ({ ...x, texte: x.texte.replace(/\u00a0/g, ' ') }));
      expect(dates.find((x) => x.annee === r.depuis).texte).toMatch(/^Présidentielle perdue \(4\d,\d %\) : passage dans l'opposition\.$/);
      expect(dates.find((x) => x.annee === r.annee).texte).toMatch(r.retour ? /^Présidentielle gagnée \(5\d,\d %\) : retour au pouvoir\.$/ : /^Présidentielle perdue \(4\d,\d %\)\.$/);
      expect(new Set(dates.map((x) => x.annee)).size).toBe(dates.length); // chaque présidentielle une seule fois
    }
    expect(issues.size).toBe(2);
  }, 30000);
});

describe('Le Congrès, pour les deux partis', () => {
  it('le président ne crée ni taxe ni aide, et ne vend rien, sans le Congrès', () => {
    const e = nouvelle({ graine: 4 });
    for (const id of ['taxe_superprofits', 'bouclier_energie', 'privatisations']) {
      expect(exigeVote(e, trouverReforme(id))).toBe(true);
      expect(reformesDisponibles(e).find((r) => r.id === id).vote).toBe(true);
      expect(exigeVote({ ...e, pays: 'france' }, trouverReforme(id))).toBe(trouverReforme(id).vote !== false);
    }
    // Une décision sur sa seule administration reste possible
    expect(exigeVote(e, trouverReforme('non_remplacement'))).toBe(false);
  });
  it('les administrations ne restent jamais fermées un trimestre entier de plus', () => {
    // Un président très partisan, qui coupe dans les crédits et exige son budget complet
    for (const graine of [2, 5, 9]) {
      let e = nouvelle({ graine });
      for (let i = 0; i < 10 && !alternancePossible(e); i++) e = jouerTour(e, { budget: { education: -6, travailEmploi: -6, recherche: -6 }, impots: { impotSocietes: 15 }, procedureBudget: 'auto' });
      for (const s of e.politique.shutdowns ?? []) expect(s.trimestres).toBeLessThanOrEqual(1);
    }
  });
  it('l\'État fédéral ne ferme pas plus souvent sous un parti que sous l\'autre', () => {
    // Administrations simulées, quatre ans chacune : une fermeture reste un accident, pas une habitude annuelle
    const fermetures = (o) => recitOpposition(o).etapes.reduce((s, x) => s + (x.fermeture ?? 0), 0);
    const total = { DEM: 0, REP: 0 }, mandats = { DEM: 0, REP: 0 };
    for (const graine of [3, 4, 5, 7, 8, 10, 13, 14]) {
      let e = avancer(nouvelle({ graine }));
      for (const parti of ['DEM', 'REP']) {
        if (!e || !alternancePossible(e).prochaine) break;
        total[parti] += fermetures(passerDansLOpposition(e)); mandats[parti] += 1;
        if (parti === 'DEM') e = avancer(prendreLaReleve(e));
      }
    }
    for (const parti of ['DEM', 'REP']) { expect(mandats[parti]).toBeGreaterThan(3); expect(total[parti] / mandats[parti], parti).toBeLessThanOrEqual(0.75); }
  }, 30000);
  it('un président démocrate obtient les voix démocrates, un républicain les voix républicaines', () => {
    const pour = (e) => { const p = previsionPolitique(e, {}); return Object.fromEntries(p.satisfactions.map((g) => [g.id, g.satisfaction])); };
    const r = pour(battue), d = pour(releve);
    expect(r.REP).toBeGreaterThan(r.DEM);
    expect(d.DEM).toBeGreaterThan(d.REP);
  });
});
