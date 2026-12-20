/**
 * Choix du camp politique au démarrage (France) : orientation (gauche,
 * centre, droite) ou parti, et ses conséquences (positions des groupes,
 * censure, accueil de départ, présidentielle, intentions de vote,
 * législatives, profils de Premier ministre, programme et objectif).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  creerPartie, jouerTour, campDe, apercuCamp, programmesCamp, programmeCamp, coalitionDe, mesuresProgrammeEnVigueur,
  CAMPS, CAMP_DEFAUT, COALITIONS, ORIENTATIONS, SOURCES_CAMPS, suggestionProgramme, profilsPremierMinistre, suggestionsReformes,
} from '../src/engine/index.js';
import { REFORMES } from '../src/data/reformes.js';
import { motionCensure } from '../src/engine/politique.js';
import { majOpinion } from '../src/engine/opinion.js';
import { legislativesFrance } from '../src/engine/elections.js';
import { resumerPartie, comparerParties } from '../src/engine/comparaison.js';
import { PARTIS } from '../src/data/partis.js';
import { PROGRAMMES } from '../src/data/programmes.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const france = lire('france');
const nouvelle = (camp, options = {}) => creerPartie({ pays: 'france', donnees: france, contexte, graine: 11, mode: 'intermediaire', camp, ...options });
const posture = (e, id) => e.politique.groupes.find((g) => g.id === id).posture;
const SANS_ALEA = { evenementsActifs: false };

describe('les camps proposés', () => {
  it('trois orientations, dix partis, chacun relié à une coalition et à un programme existant', () => {
    expect(ORIENTATIONS.map((o) => o.id)).toEqual(['gauche', 'centre', 'droite']);
    const ids = ORIENTATIONS.flatMap((o) => o.partis);
    expect(ids).toHaveLength(10);
    for (const o of ORIENTATIONS) expect(o.partis).toContain(o.defaut);
    for (const id of ids) {
      const c = CAMPS[id];
      expect(c.orientation).toBe(ORIENTATIONS.find((o) => o.partis.includes(id)).id);
      expect(COALITIONS[c.coalition]).toBeDefined();
      for (const p of c.programmes) expect(PROGRAMMES.some((x) => x.id === p)).toBe(true);
      // Les groupes d'une coalition existent tous à l'Assemblée
      for (const g of Object.keys(COALITIONS[c.coalition].postures ?? {})) expect(PARTIS.france.some((x) => x.id === g)).toBe(true);
    }
    expect(CAMP_DEFAUT).toBe('EPR');
    expect(SOURCES_CAMPS.every((s) => s.url.startsWith('https://'))).toBe(true);
  });
});

describe('le camp par défaut reproduit la situation réelle', () => {
  it('sans camp ou avec Renaissance : la même partie, positions réelles et départ 47/53', () => {
    const a = nouvelle(undefined);
    const b = nouvelle('EPR');
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    expect(a.politique.camp).toBe('EPR');
    for (const p of PARTIS.france) expect(posture(a, p.id)).toBe(p.posture);
    expect(a.politique.presidentielle.partCamp).toBe(47);
    expect(a.institutions.entente).toBe(70);
    expect(a.politique.engagements.programme).toBe('attal');
    expect(a.statique.chefGouvernement.nomActuel).not.toMatch(/fictif/);
  });

  it('un camp inconnu retombe sur le camp par défaut', () => {
    expect(nouvelle('XYZ').politique.camp).toBe('EPR');
  });

  it('une ancienne sauvegarde sans camp joue le bloc central', () => {
    const e = nouvelle(undefined);
    delete e.politique.camp;
    delete e.politique.engagements;
    expect(campDe(e).id).toBe('EPR');
    expect(mesuresProgrammeEnVigueur(e)).toBe(0);
    const suite = jouerTour(e, {}, SANS_ALEA);
    expect(suite.tour).toBeGreaterThan(e.tour);
  });

  it('hors de France, pas de camp', () => {
    const e = creerPartie({ pays: 'allemagne', donnees: lire('allemagne'), contexte, graine: 3, mode: 'intermediaire', camp: 'SOC' });
    expect(campDe(e)).toBeNull();
    expect(e.politique.camp).toBeUndefined();
  });
});

describe('gauche : un Premier ministre socialiste', () => {
  const e = nouvelle('SOC');
  it('le PS, les écologistes et les communistes gouvernent, LFI soutient, le bloc central arbitre', () => {
    expect(['SOC', 'ECOS', 'GDR'].map((g) => posture(e, g))).toEqual(['gouvernement', 'gouvernement', 'gouvernement']);
    expect(posture(e, 'LFI')).toBe('soutien');
    expect(posture(e, 'EPR')).toBe('pivot');
    expect(posture(e, 'RN')).toBe('opposition');
    expect(coalitionDe(e).nom).toMatch(/gauche/);
  });
  it('la censure réunit 221 voix au départ : il en manque 68, que le bloc central ou LFI peuvent apporter', () => {
    expect(motionCensure(e).voix).toBe(221);
    const a = apercuCamp('SOC', france);
    expect(a.gouvernement.sieges).toBe(124);
    expect(a.censure).toBe(221);
    expect(a.manque).toBe(68);
    expect(a.basculeurs.map((g) => g.id)).toEqual(['EPR', 'LFI']);
    expect(a.partDepart).toBe(44);
  });
  it('accueil de départ : jeunes et fonctionnaires plus favorables, entrepreneurs moins ; marchés plus prudents', () => {
    const ref = nouvelle(undefined);
    expect(e.social.groupes.jeunes.popularite - ref.social.groupes.jeunes.popularite).toBeCloseTo(3, 5);
    expect(e.social.groupes.entrepreneurs.popularite - ref.social.groupes.entrepreneurs.popularite).toBeCloseTo(-4, 5);
    expect(e.finances.credibilite).toBeLessThan(ref.finances.credibilite);
    expect(e.politique.presidentielle.partCamp).toBe(44);
    expect(e.institutions.entente).toBe(50);
    expect(e.statique.chefGouvernement.nomActuel).toMatch(/Parti socialiste.*fictif/);
    expect(e.journal.some((j) => /Scénario fictif/.test(j.texte))).toBe(true);
  });
  it('le programme de référence est celui de Raphaël Glucksmann, avec un objectif « tenir vos engagements »', () => {
    expect(programmeCamp(e).id).toBe('glucksmann');
    expect(programmesCamp('SOC').map((p) => p.id)).toEqual(['glucksmann']);
    const o = e.objectifs.find((x) => x.id === 'programme');
    expect(o).toBeDefined();
    expect(o.nom).toMatch(/Glucksmann/);
    expect(o.cible).toBeGreaterThanOrEqual(2);
    const s = suggestionProgramme(e);
    expect(s).not.toBeNull();
    expect(e.politique.engagements.mesures.some((m) => m.reforme === s.id && m.option === s.option)).toBe(true);
    expect(s.raison).toMatch(/PS/);
  });
  it('appliquer une mesure du programme fait progresser l\'engagement', () => {
    const x = nouvelle('SOC');
    const m = x.politique.engagements.mesures[0];
    x.reformes.actives.push({ id: m.reforme, option: m.option, appliquee: true, tourAdoption: x.tour, tourEffet: x.tour, pilotage: {} });
    expect(mesuresProgrammeEnVigueur(x)).toBe(1);
  });
});

describe('gauche de rupture et droite nationale', () => {
  it('LFI : union de la gauche, crédibilité budgétaire en recul, départ à 35 % au second tour', () => {
    const e = nouvelle('LFI');
    const ref = nouvelle(undefined);
    expect(['LFI', 'SOC', 'ECOS', 'GDR'].every((g) => posture(e, g) === 'gouvernement')).toBe(true);
    expect(ref.finances.credibilite - e.finances.credibilite).toBeCloseTo(0.4, 5);
    expect(e.politique.presidentielle.partCamp).toBe(35);
    expect(e.institutions.entente).toBe(30);
  });
  it('RN : 286 voix de censure au départ, 3 de moins que la majorité ; adversaire : le « front républicain »', () => {
    const e = nouvelle('RN');
    expect(['RN', 'UDR'].every((g) => posture(e, g) === 'gouvernement')).toBe(true);
    expect(posture(e, 'DR')).toBe('soutien');
    expect(posture(e, 'EPR')).toBe('opposition');
    expect(motionCensure(e).voix).toBe(286);
    expect(motionCensure(e).adoptee).toBe(false);
    const a = apercuCamp('RN', france);
    expect(a.manque).toBe(3);
    expect(a.adversaire.court).toBe('le front républicain');
    expect(e.politique.presidentielle.partCamp).toBe(53);
  });
  it('LR : socle commun mené par la droite, le RN arbitre (comme le gouvernement Barnier)', () => {
    const a = apercuCamp('DR', france);
    expect(a.gouvernement.sieges).toBe(210);
    expect(a.censure).toBe(195);
    expect(a.basculeurs.map((g) => g.id)).toEqual(['RN']);
    expect(motionCensure(nouvelle('DR')).voix).toBe(195);
  });
  it('président de la République : entente pleine avec votre Premier ministre, quel que soit le camp', () => {
    for (const id of ['SOC', 'LFI', 'DR', 'RN']) {
      const e = nouvelle(id, { role: 'president' });
      expect(e.institutions.entente).toBe(70);
      expect(e.statique.chefGouvernement.nomActuel).toMatch(/président issu/);
    }
  });
});

describe('le camp change les intentions de vote et les élections', () => {
  it('la popularité de l\'exécutif profite à la famille du camp au pouvoir', () => {
    for (const [camp, fam] of [['SOC', 'gauche'], ['EPR', 'centre'], ['RN', 'RN'], ['DR', 'LR']]) {
      const a = nouvelle(camp);
      const b = structuredClone(a);
      b.social.popularite += 10;
      majOpinion(a);
      majOpinion(b);
      expect(b.opinion.intentions[fam]).toBeGreaterThan(a.opinion.intentions[fam] + 1);
    }
  });
  it('législatives : la victoire se juge sur les sièges des blocs du camp', () => {
    const sansAlea = { normale: () => 0 };
    const regle = (camp) => {
      const e = nouvelle(camp);
      Object.assign(e.opinion.intentions, { RN: 44, centre: 12, LR: 8, gauche: 12, LFI: 10, ecolos: 5, autres: 9 });
      return legislativesFrance(e, sansAlea);
    };
    const rn = regle('RN');
    const centre = regle('EPR');
    expect(rn.victoireCamp).toBe(true);
    expect(centre.victoireCamp).toBe(false);
    expect(rn.resume).toMatch(/Votre camp et ses alliés/);
    expect(centre.resume).not.toMatch(/Votre camp et ses alliés/);
  });
});

describe('des pistes de réforme conformes à la ligne du camp', () => {
  it('trois pistes par camp, sans mesure contraire à la ligne du parti ni paquet estampillé par un autre parti', () => {
    for (const id of Object.keys(CAMPS)) {
      const e = nouvelle(id, { mode: 'facile' });
      const s = suggestionsReformes(e);
      expect(s, id).toHaveLength(3);
      if (id === CAMP_DEFAUT) continue; // situation réelle : les pistes neutres d'origine
      const ligne = PARTIS.france.find((p) => p.id === id).axes;
      for (const x of s) {
        const def = REFORMES.find((r) => r.id === x.id);
        const a = { ...(def.axes ?? {}), ...(def.axesParOption?.[x.option] ?? {}) };
        const affinite = Object.entries(a).reduce((t, [k, v]) => t + (ligne[k] ?? 0) * v, 0);
        expect(affinite, `${id} ${x.id}`).toBeGreaterThanOrEqual(-0.2);
        if (id !== 'LFI') expect(x.id.startsWith('lfi_'), `${id} ${x.id}`).toBe(false);
      }
    }
  });
});

describe('profils de Premier ministre (rôle de président)', () => {
  it('camp par défaut : les profils d\'origine', () => {
    const p = profilsPremierMinistre(nouvelle(undefined, { role: 'president' }));
    expect(Object.keys(p)).toEqual(expect.arrayContaining(['camp', 'droite', 'gauche', 'technocrate']));
  });
  it('camp de droite (LR) : votre camp, le bloc central, la gauche ou un technicien', () => {
    const p = profilsPremierMinistre(nouvelle('DR', { role: 'president' }));
    expect(p.camp.nom).toMatch(/LR/);
    expect(p.centre.postures.EPR).toBe('gouvernement');
    expect(p.gauche.postures.SOC).toBe('gouvernement');
    expect(p.droite).toBeUndefined();
    expect(p.technocrate).toBeDefined();
  });
});

describe('comparaison des parties', () => {
  it('le résumé retient le camp ; deux parties de camps différents sont signalées', () => {
    const a = resumerPartie(nouvelle('SOC'));
    const b = resumerPartie(nouvelle(undefined));
    expect(a.camp).toBe('SOC');
    expect(a.campNom).toBe('PS');
    expect(b.camp).toBe('EPR');
    const c = comparerParties([a, b]);
    expect(c.reglagesDifferents).toContain('camp');
  });
});

describe('une partie complète avec chaque camp', () => {
  it('quatre semestres sans erreur ni valeur aberrante', () => {
    for (const camp of Object.keys(CAMPS)) {
      let e = nouvelle(camp, { rythme: 'semestre' });
      for (let k = 0; k < 4 && !e.termine; k++) e = jouerTour(e, {}, SANS_ALEA);
      expect(Number.isFinite(e.social.popularite)).toBe(true);
      expect(Number.isFinite(e.finances.detteRatio)).toBe(true);
      const tot = Object.values(e.opinion.intentions).reduce((s, x) => s + x, 0);
      expect(tot).toBeCloseTo(100, 0);
    }
  });
});
