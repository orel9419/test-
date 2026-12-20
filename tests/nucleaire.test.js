/**
 * Politique nucléaire (France) : état et coûts de chaque réacteur,
 * prolongations, nouveaux EPR2 lancés un par un (coûts, délais, aléas, prêt
 * de l'État), cycle du combustible et déchets, projection du parc.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  creerPartie, jouerTour, reacteursFrance, resumeNucleaire, calendrierEPR2, coutCompletMWh, apercuLancement,
  facteurUranium, nombreDecisionsNucleaire, CFD_2020, NOUVEAUX_REACTEURS, PROLONGATIONS, SITES_EPR2, CYCLE, ANNEES_PARC,
} from '../src/engine/index.js';
import { REFORMES } from '../src/data/reformes.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (graine = 7) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine, mode: 'facile' });
const SANS_ALEA = { evenementsActifs: false };
const jouer = (e, n, decisions = () => ({}), options = SANS_ALEA) => {
  let x = e;
  for (let k = 0; k < n && !x.termine; k++) x = jouerTour(x, decisions(k, x), options);
  return x;
};
const energie = (d) => (k) => (k === 0 ? { energie: d } : {});
const adopter = (e, id, option) => {
  e.reformes.actives.push({ id, option, appliquee: true, tourAdoption: e.tour, tourEffet: e.tour, pilotage: {} });
  return e;
};
const def = (id) => REFORMES.find((r) => r.id === id);

describe('le parc existant, réacteur par réacteur', () => {
  it('coût moyen du parc calé sur l\'évaluation de la CRE (60,3 €/MWh), état et production pour chaque réacteur', () => {
    const r = reacteursFrance(nouvelle());
    const twh = r.reduce((s, x) => s + x.cout.twh, 0);
    const cout = r.reduce((s, x) => s + x.cout.annuel, 0);
    expect(cout / twh).toBeCloseTo(60.3, 0);
    for (const x of r) {
      expect(['Très bon', 'Bon', 'À surveiller', 'Fragile']).toContain(x.etat.libelle);
      expect(x.etat.score).toBeGreaterThan(0);
      expect(x.production).toBeGreaterThan(0);
      expect(x.cout.parMWh).toBeGreaterThan(40);
      expect(x.cout.parMWh).toBeLessThan(110);
    }
    // Les plus anciens (900 MW, palier CP0) sont en moins bon état et plus chers que les plus récents
    const bugey = r.find((x) => x.id === 'bugey-2');
    const civaux = r.find((x) => x.id === 'civaux-2');
    expect(bugey.etat.score).toBeLessThan(civaux.etat.score);
    expect(bugey.cout.parMWh).toBeGreaterThan(civaux.cout.parMWh);
  });

  it('prolongation : le programme relève la chance d\'autorisation au réexamen suivant (s\'il est fini à temps)', () => {
    const e0 = nouvelle();
    const avant = reacteursFrance(e0).find((x) => x.id === 'paluel-1');
    expect(avant.reexamen.decennie).toBe(5);
    expect(avant.prolongations.soixante.possible).toBe(true);
    const e = jouer(e0, 1, energie({ prolonger: { 'paluel-1': 'soixante' } }));
    const apres = reacteursFrance(e).find((x) => x.id === 'paluel-1');
    expect(apres.programme.type).toBe('soixante');
    expect(apres.reexamen.p).toBeCloseTo(1 - (1 - apres.reexamen.pSans) * PROLONGATIONS.soixante.risque, 6);
    // Un programme déjà engagé ne se relance pas ; trop jeune pour préparer 80 ans : refusé avec une raison
    expect(apres.prolongations.soixante.possible).toBe(false);
    expect(reacteursFrance(e).find((x) => x.id === 'civaux-2').prolongations.quatreVingts.raison).toMatch(/Trop tôt/);
    expect(e.journal.some((j) => /Prolonger jusqu'à 60 ans/.test(j.texte))).toBe(true);
  });

  it('compte des décisions nucléaires (badge de l\'onglet)', () => {
    expect(nombreDecisionsNucleaire({ prolonger: { a: 'soixante', b: 'quatreVingts' }, construire: ['tricastin'], dechets: { retraitement: 'arreter' } })).toBe(4);
    expect(nombreDecisionsNucleaire({})).toBe(0);
  });
});

describe('nouveaux réacteurs lancés un par un', () => {
  it('effet de série : le premier coûte plus cher et dure plus longtemps ; prêt bonifié et prix garanti', () => {
    const N = NOUVEAUX_REACTEURS;
    const premier = coutCompletMWh(N.coutMoyen2020 * N.serie.premier, N.duree.premier);
    const septieme = coutCompletMWh(N.coutMoyen2020 * 0.85, 7.5);
    expect(premier).toBeGreaterThan(80);
    expect(premier).toBeLessThan(95);
    expect(septieme).toBeLessThan(premier - 10);
    expect(coutCompletMWh(N.coutMoyen2020 * N.serie.premier, N.duree.premier, 0)).toBeGreaterThan(premier + 30); // sans le prêt
    expect(CFD_2020).toBeCloseTo(87.7, 1);
  });

  it('lancement : chantier, dépenses, prêt de l\'État compté dans la dette, emplois ; deux au plus par tour et par site', () => {
    const t = jouer(nouvelle(), 1, energie({ construire: ['tricastin', 'tricastin', 'cruas'] }));
    const nu = t.electricite.nucleaire;
    expect(nu.chantiers).toHaveLength(2); // deux par tour
    expect(nu.chantiers.every((c) => c.siteId === 'tricastin' && c.statut === 'preparation')).toBe(true);
    expect(apercuLancement(t, t.electricite, 'tricastin', calendrierEPR2(t)).possible).toBe(false); // deux par site
    expect(nu.chantiers[1].beton).toBeGreaterThan(nu.chantiers[0].beton);
    expect(nu.chantiers[0].beton).toBeGreaterThanOrEqual(NOUVEAUX_REACTEURS.premierBetonMin);
    // Quelques années plus tard : prêt versé, dette plus haute qu'une partie jumelle sans chantier
    // (moins que le prêt : l'activité du chantier rapporte des recettes fiscales)
    const avec = jouer(t, 16);
    const sans = jouer(jouer(nouvelle(), 1), 16);
    const pret = avec.electricite.nucleaire.pret;
    expect(pret).toBeGreaterThan(1);
    expect(avec.finances.dette - sans.finances.dette).toBeGreaterThan(0.3 * pret);
    expect(avec.finances.dette - sans.finances.dette).toBeLessThan(1.2 * pret);
    expect(avec.macro.pibReel).toBeGreaterThan(sans.macro.pibReel);
    expect(avec.electricite.nucleaire.effets.emplois).toBeGreaterThan(0);
    expect(avec.electricite.nucleaire.chantiers.map((c) => c.statut)).toEqual(['chantier', 'preparation']); // le second démarre un an après le premier
  });

  it('aléas de chantier reproductibles (même graine, mêmes décisions, mêmes retards)', () => {
    const decisions = energie({ construire: ['tricastin', 'cruas'] });
    const a = jouer(nouvelle(3), 40, decisions, {});
    const b = jouer(nouvelle(3), 40, decisions, {});
    expect(a.electricite.nucleaire.chantiers).toEqual(b.electricite.nucleaire.chantiers);
    // Avec ou sans retard, la mise en service ne précède jamais la date visée de plus de quelques mois
    for (const c of a.electricite.nucleaire.chantiers) expect(c.service).toBeGreaterThan(c.serviceVise - 1);
  });

  it('programme voté : les emplacements déjà lancés un par un en sortent, et son prêt diminue d\'autant', () => {
    const e = jouer(nouvelle(), 1, energie({ construire: ['penly'] }));
    expect(e.electricite.nucleaire.chantiers[0].slot).toBe('penly-1');
    adopter(e, 'nucleaire_epr2', 'six');
    const cal = calendrierEPR2(e);
    expect(cal).toHaveLength(5);
    expect(cal.some((u) => u.slot === 'penly-1')).toBe(false);
    const sansLancement = adopter(nouvelle(), 'nucleaire_epr2', 'six');
    const pret = (x) => -def('nucleaire_epr2').effets(x, 'six').cessions / ((x.macro.niveauPrix ?? 100) / 100);
    expect(pret(e) / pret(sansLancement)).toBeCloseTo(5 / 6, 5);
    // Un site du programme voté n'accueille pas de réacteur supplémentaire hors programme
    expect(apercuLancement(sansLancement, sansLancement.electricite, 'gravelines', calendrierEPR2(sansLancement)).possible).toBe(false);
  });

  it('abandon d\'un projet avant le premier béton : l\'argent dépensé est perdu, le prêt est remboursé', () => {
    const t = jouer(nouvelle(), 3, energie({ construire: ['creys'] }));
    const c = t.electricite.nucleaire.chantiers[0];
    expect(c.statut).toBe('preparation');
    const ab = jouer(t, 1, () => ({ energie: { abandonner: [c.id] } }));
    expect(ab.electricite.nucleaire.chantiers[0].statut).toBe('abandonne');
    const plusTard = jouer(ab, 8);
    const x = plusTard.electricite.nucleaire.chantiers[0];
    expect(x.rembourse).toBeGreaterThan(0);
    expect(x.rembourse).toBeLessThanOrEqual(x.pret + 1e-9);
  });
});

describe('combustible usé et déchets', () => {
  it('au départ : environ 1 150 t déchargées, 1 000 t traitées, pas de saturation projetée avant 2050', () => {
    const n = resumeNucleaire(jouer(nouvelle(), 1));
    expect(n.cycle.decharge).toBeGreaterThan(1000);
    expect(n.cycle.decharge).toBeLessThan(1250);
    expect(n.cycle.traitement).toBeCloseTo(CYCLE.traitement, -1);
    expect(n.cycle.saturation).toBeNull();
    expect(n.cycle.economieUranium).toBeGreaterThan(0.05);
  });

  it('arrêter le traitement : piscines saturées vers 2030, réacteurs arrêtés, électricité importée et PIB plus bas ; plus d\'uranium importé', () => {
    const decisions = energie({ dechets: { retraitement: 'arreter' } });
    const t12 = jouer(nouvelle(), 12, decisions);
    expect(t12.electricite.nucleaire.cycle.traitement).toBeLessThan(50);
    expect(t12.electricite.nucleaire.cycle.marge).toBeLessThan(0);
    expect(facteurUranium(t12)).toBeGreaterThan(1.08); // plus de MOX : environ 11 % d'uranium naturel en plus
    const t = jouer(t12, 7);
    const ref = jouer(nouvelle(), 19);
    expect(t.tour).toBe(ref.tour);
    const c = t.electricite.nucleaire.cycle;
    expect(c.perte).toBeGreaterThan(0.3);
    expect(t.electricite.dernier.reel.production.nucleaire).toBeLessThan(0.9 * ref.electricite.dernier.reel.production.nucleaire);
    expect(t.macro.pibReel).toBeLessThan(ref.macro.pibReel);
    expect(facteurUranium(t)).toBeLessThan(facteurUranium(t12)); // réacteurs arrêtés : moins d'uranium consommé
    expect(t.journal.some((j) => /Piscines de La Hague/.test(j.texte))).toBe(true);
  });

  it('entreposage à sec et nouvelle piscine avancée : la saturation recule', () => {
    const seul = resumeNucleaire(jouer(nouvelle(), 1, energie({ dechets: { retraitement: 'arreter' } })));
    const parade = resumeNucleaire(jouer(nouvelle(), 1, energie({ dechets: { retraitement: 'arreter', sec: true, piscine: 'accelerer' } })));
    expect(seul.cycle.saturation).not.toBeNull();
    expect(parade.cycle.saturation === null || parade.cycle.saturation > seul.cycle.saturation + 2).toBe(true);
  });
});

describe('vue de la politique nucléaire', () => {
  it('projection du parc jusqu\'en 2070 : 63 GW aujourd\'hui, la « falaise » des 60 ans, des chances d\'autorisation', () => {
    const n = resumeNucleaire(nouvelle());
    expect(n.projection.points.map((p) => p.annee)).toEqual(ANNEES_PARC);
    expect(n.projection.aujourdhui.total).toBeGreaterThan(62.5);
    expect(n.projection.falaise.reacteurs).toBeGreaterThan(40);
    const p2050 = n.projection.points.find((p) => p.annee === 2050);
    expect(p2050.arret60).toBeLessThan(p2050.existant); // l'espérance compte les autorisations au-delà de 60 ans
    expect(p2050.existant).toBeLessThan(p2050.toutAutorise);
    expect(n.sites).toHaveLength(SITES_EPR2.length);
  });

  it('les décisions en préparation sont prises en compte sur une copie (la partie n\'est pas modifiée)', () => {
    const e = nouvelle();
    const avant = JSON.stringify(e.electricite);
    const n = resumeNucleaire(e, { construire: ['tricastin'] });
    expect(JSON.stringify(e.electricite)).toBe(avant);
    expect(n.horsProgramme).toHaveLength(1);
    expect(n.horsProgramme[0].enPreparation).toBe(true);
    expect(n.sites.find((s) => s.id === 'cruas').rang).toBe(2);
    const p2050 = n.projection.points.find((p) => p.annee === 2050);
    expect(p2050.lances).toBeGreaterThan(1.6);
  });

  it('partie sauvegardée avant la politique nucléaire : la vue fonctionne, l\'état est créé au tour suivant', () => {
    const e = nouvelle();
    delete e.electricite.nucleaire;
    const n = resumeNucleaire(e);
    expect(n).not.toBeNull();
    expect(n.cycle.marge).toBeCloseTo(CYCLE.margeDepart, 0);
    const t = jouerTour(e, { energie: { prolonger: { 'paluel-1': 'soixante' } } }, SANS_ALEA);
    expect(t.electricite.nucleaire.programmes['paluel-1']?.type).toBe('soixante');
  });
});
