/**
 * La France des régions : une carte tirée de la partie en cours, des dossiers
 * locaux, des déplacements. Rien ne change tant qu'on ne se déplace pas.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  creerPartie, jouerTour, etatRegions, etatRegion, dossiersActifs, attitudesPossibles, accueilAttendu, deplacementsPossibles, sitesFrance,
  bilanTerritoires, primeRegionales, suiviEngagement, texteEngagement, deplacementConseille, ATTITUDES, DOSSIERS_LOCAUX, REGIONS, GROUPES_CIBLES,
} from '../src/engine/index.js';
import { executifsRegionaux, majTerritoires, oublierVisites, visiter, DELAI_PROMESSE } from '../src/engine/territoires.js';
import { SOURCES_REGIONS, NATIONAL, LIEUX_RELOCALISATION } from '../src/data/regions.js';
import { TRACES, CENTRES, POINTS } from '../src/data/carteFrance.js';
import { COUCHES, centreRegion } from '../src/ui/composants/CarteFrance.jsx';
import { trouverReforme } from '../src/engine/reformes.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, mode: 'facile', calendrier: 'horizon2050', rythme: 'semestre', graine: 7, ...options });
const sansReforme = { reformes: [], abrogations: [] };
const visite = (region, attitude, option = 'salaries') => ({ ...sansReforme, communication: { id: 'terrain', option, region, attitude } });
const moyenne = (regions, valeur) => regions.reduce((s, r) => s + r.population * valeur(r), 0) / regions.reduce((s, r) => s + r.population, 0);
/** Joue des tours sans rien décider. */
const attendre = (e, n) => { for (let i = 0; i < n; i++) e = jouerTour(e, sansReforme); return e; };

describe('Les données', () => {
  it('dix-huit régions, un dossier par région, un tracé et un centre pour chacune', () => {
    expect(REGIONS).toHaveLength(18);
    expect(new Set(DOSSIERS_LOCAUX.map((d) => d.region)).size).toBe(18);
    for (const r of REGIONS) {
      expect(TRACES[r.id], r.id).toMatch(/^M/);
      expect(!!CENTRES[r.id]).toBe(!r.outremer);
      expect(centreRegion(r.id).every(Number.isFinite)).toBe(true);
      expect(Object.keys(r.vote).length).toBe(3);
    }
    expect(moyenne(REGIONS, (r) => r.plus65)).toBeCloseTo(NATIONAL.plus65, 0);
  });
  it('chaque dossier propose une aide chiffrée, des réformes qui existent, un groupe connu et des sources', () => {
    const e = nouvelle();
    for (const d of DOSSIERS_LOCAUX) {
      expect(d.reformes.length > 0 || !!d.engagement.credits, d.id).toBe(true); // on peut toujours s'engager sur quelque chose
      for (const id of d.reformes) expect(trouverReforme(id), `${d.id} : ${id}`).toBeTruthy();
      expect(e.budget[d.aide.poste], `${d.id} : ${d.aide.poste}`).toBeTruthy();
      expect(d.aide.cout).toBeGreaterThan(0);
      expect(d.aide.cout).toBeLessThan(1); // une aide locale se compte en millions
      expect(GROUPES_CIBLES[d.cible] ?? e.social.groupes[d.cible], `${d.id} : ${d.cible}`).toBeTruthy();
      expect(d.sources.length).toBeGreaterThan(0);
      for (const s of d.sources) expect(s.url).toMatch(/^https:\/\//);
      expect(texteEngagement(e, d)).toMatch(/^(de |d')/);
    }
    for (const s of Object.values(SOURCES_REGIONS)) { expect(s.titre).toBeTruthy(); expect(s.url).toMatch(/^https:\/\//); }
  });
  it('tous les chantiers ont une place sur la carte, y compris les usines encore à obtenir', () => {
    for (const s of sitesFrance(nouvelle())) expect(POINTS[s.point], s.id).toHaveLength(2);
    for (const [id, l] of Object.entries(LIEUX_RELOCALISATION)) { expect(POINTS[l.point], id).toHaveLength(2); expect(REGIONS.some((r) => r.id === l.region), id).toBe(true); }
  });
});

describe('La carte', () => {
  it('au départ : les moyennes régionales redonnent la popularité et le chômage nationaux', () => {
    let e = nouvelle();
    for (let i = 0; i < 4; i++) {
      const regions = etatRegions(e);
      expect(moyenne(regions, (r) => r.humeur)).toBeCloseTo(e.social.popularite, 1);
      expect(moyenne(regions, (r) => r.chomage)).toBeCloseTo(e.macro.chomage, 1);
      for (const r of regions) expect(Object.values(r.facteurs).reduce((s, v) => s + v, 0), r.id).toBeCloseTo(r.ecart, 6);
      e = jouerTour(e, i === 1 ? visite('bretagne', 'aide') : sansReforme);
    }
  });
  it('au départ du jeu, le chômage affiché est celui de l\'Insee', () => {
    for (const r of etatRegions(nouvelle())) expect(Math.abs(r.chomage - r.chomageDepart), r.id).toBeLessThan(0.35);
  });
  it('l\'humeur suit le camp : l\'Ouest pour le centre, le Nord et l\'Est pour le RN', () => {
    const [centre, rn] = ['EPR', 'RN'].map((camp) => { const e = nouvelle({ camp }); return (id) => etatRegion(e, id).facteurs.vote; });
    expect(centre('bretagne')).toBeGreaterThan(centre('hdf'));
    expect(rn('hdf')).toBeGreaterThan(rn('bretagne'));
  });
  it('un EPR2 lancé et une usine relocalisée apparaissent dans leur région et y créent des emplois', () => {
    const e = nouvelle();
    expect(sitesFrance(e).filter((s) => s.type === 'centrale')).toHaveLength(18);
    const f = structuredClone(e);
    f.reformes.actives.push({ id: 'nucleaire_epr2', option: 'six', appliquee: true, tourAdoption: f.tour, tourEffet: f.tour, pilotage: {} });
    const penly = sitesFrance(f).find((s) => s.type === 'epr2' && s.point === 'penly');
    expect(penly.region).toBe('normandie');
    expect(etatRegion(f, 'normandie').sites.some((s) => s.id === penly.id)).toBe(true);
    // Une usine de batteries ouverte : plus d'emplois dans les Hauts-de-France, moins de chômage que sans elle
    f.relocalisation.dossiers.batteries = { statut: 'en_service' };
    const usine = sitesFrance(f).find((s) => s.id === 'usine:batteries');
    expect(usine).toMatchObject({ region: 'hdf', statut: 'service' });
    expect(etatRegion(f, 'hdf').chomage - etatRegion(e, 'hdf').chomage).toBeLessThan(0);
    expect(etatRegion(f, 'hdf').facteurs.chantiers).toBeGreaterThan(etatRegion(e, 'hdf').facteurs.chantiers);
  });
  it('chaque couche donne une classe et une valeur à chaque région', () => {
    for (const camp of ['EPR', 'RN', 'LFI']) for (const r of etatRegions(attendre(nouvelle({ camp }), 3))) for (const [id, c] of Object.entries(COUCHES)) {
      expect(c.classe(r), `${id} ${r.id}`).toMatch(/^(humeur-[0-6]|chomage-[0-5]|executif-(gauche|centre|droite|RN|locaux))$/);
      expect(c.valeur(r)).toBeTruthy();
    }
  });
  it('les autres pays n\'ont pas de carte', () => {
    const e = nouvelle({ pays: 'allemagne', donnees: lire('allemagne') });
    expect(etatRegions(e)).toEqual([]);
    expect(dossiersActifs(e)).toEqual([]);
    expect(deplacementConseille(e)).toBeNull();
    expect(deplacementsPossibles(e, 'bretagne')).toEqual([]);
  });
  it('après des régionales gagnées par le RN, la Corse et l\'outre-mer gardent leur majorité', () => {
    const e = nouvelle();
    const f = structuredClone(e);
    (f.elections ??= { historique: [] }).historique.push({ type: 'regionales', nom: 'Élections régionales', resultats: [{ nom: 'RN', part: 60 }] });
    const x = executifsRegionaux(f);
    expect(Object.values(x).filter((v) => v.famille === 'RN')).toHaveLength(10);
    expect(x.hdf.famille).toBe('RN');
    expect(x.corse.famille).not.toBe('RN');
    expect(x.guyane.famille).not.toBe('RN');
    expect(executifsRegionaux(e).hdf.famille).not.toBe('RN');
  });
});

describe('Les dossiers locaux', () => {
  it('trois à la fois, un nouveau par semestre, le même tirage pour la même graine', () => {
    let e = nouvelle(), f = nouvelle({ graine: 8 });
    expect(dossiersActifs(e).map((d) => d.id)).not.toEqual(dossiersActifs(f).map((d) => d.id));
    e = jouerTour(e, sansReforme); // la partie commence par un trimestre isolé (fin 2026)
    let avant = dossiersActifs(e).map((d) => d.rang);
    for (let i = 0; i < 6; i++) {
      e = jouerTour(e, sansReforme);
      const ici = dossiersActifs(e).map((d) => d.rang);
      expect(ici).toHaveLength(3);
      expect(ici.filter((x) => !avant.includes(x))).toHaveLength(1);
      avant = ici;
    }
  });
  it('un dossier refermé sans réponse pèse sur l\'humeur de la région', () => {
    const e = attendre(nouvelle(), 1);
    const dernier = dossiersActifs(e).find((d) => d.resteSemestres === 1);
    const plusTard = attendre(e, 1);
    const r = etatRegion(plusTard, dernier.region);
    expect(r.dossier).toBeNull();
    expect(r.oubli.id).toBe(dernier.id);
    expect(r.facteurs.dossier).toBeLessThan(-1.5);
  });
});

describe('Se déplacer', () => {
  it('sans région, l\'action « terrain » reste celle d\'avant ; sans déplacement, rien ne s\'ajoute à la partie', () => {
    const e = nouvelle();
    const a = jouerTour(e, { ...sansReforme, communication: { id: 'terrain', option: 'salaries' } });
    expect(a.territoires).toBeUndefined();
    expect(attendre(e, 3).territoires).toBeUndefined();
    expect(bilanTerritoires(a)).toMatchObject({ visites: 0, regions: 0, total: REGIONS.length });
    expect(primeRegionales(a)).toBe(0);
  });
  it('une aide règle le dossier, coûte un an de crédits et laisse un souvenir qui s\'estompe', () => {
    const e = nouvelle();
    const d = dossiersActifs(e)[0];
    const sans = jouerTour(e, sansReforme), avec = jouerTour(e, visite(d.region, 'aide'));
    expect(avec.depensesTemporaires.filter((x) => x.source === `territoires:${d.id}`)).toHaveLength(1);
    expect(dossiersActifs(avec).find((x) => x.rang === d.rang).traite).toBe('aide');
    const [s, a] = [sans, avec].map((x) => etatRegion(x, d.region));
    expect(a.facteurs.visites).toBeGreaterThan(s.facteurs.visites + 3);
    expect(etatRegion(attendre(avec, 6), d.region).facteurs.visites).toBeLessThan(a.facteurs.visites);
    expect(attitudesPossibles(avec, d.region).map((x) => x.id)).toEqual(['ecouter']);
  });
  it('l\'accueil est d\'autant plus rude que la région est hostile, et l\'aide apaise', () => {
    const e = nouvelle({ mode: 'expert' });
    const regions = etatRegions(e).sort((a, b) => a.humeur - b.humeur);
    const risque = (r, a) => accueilAttendu(e, r.id, a).hostile;
    expect(risque(regions[0], 'ecouter')).toBeGreaterThanOrEqual(risque(regions.at(-1), 'ecouter'));
    expect(risque(regions[0], 'aide')).toBeLessThan(risque(regions[0], 'ecouter'));
    for (const r of regions) for (const a of Object.keys(ATTITUDES)) { const x = accueilAttendu(e, r.id, a); expect(x.hostile).toBeGreaterThanOrEqual(0); expect(x.hostile).toBeLessThanOrEqual(0.6); }
  });
  it('l\'écran annonce ce que le tour applique', () => {
    const e = nouvelle();
    const d = dossiersActifs(e)[0];
    const prevus = deplacementsPossibles(e, d.region);
    expect(prevus.map((x) => x.id)).toEqual(expect.arrayContaining(['ecouter', 'aide', 'promettre']));
    for (const p of prevus) {
      expect(p.cible).toBe(d.cible);
      expect(p.effetCible).toBeGreaterThan(0);
      const copie = structuredClone(e);
      const v = visiter(copie, { region: d.region, attitude: p.id }, 'salaries');
      expect(v.cible).toBe(p.cible);
      if (v.accueil === 'poli') expect(copie.territoires.memoire[d.region]).toBeCloseTo(p.effetLocal, 6);
    }
  });
  it('une région ou une attitude inconnue ne casse rien', () => {
    const e = nouvelle();
    expect(() => jouerTour(e, visite('atlantide', 'aide'))).not.toThrow();
    expect(jouerTour(e, visite('atlantide', 'aide')).territoires).toBeUndefined();
    expect(jouerTour(e, visite('bretagne', 'danser')).territoires.visites[0].attitude).toBe('ecouter');
  });
});

describe('Les engagements', () => {
  /** Visite du premier dossier dont l'engagement est du type voulu, l'accueil important peu. */
  const promettre = (type) => {
    for (let graine = 1; graine < 80; graine++) {
      const e = nouvelle({ graine });
      const d = dossiersActifs(e).find((x) => x.engagement[type] && x.reformes.length);
      if (d) return { e, d };
    }
    throw new Error(`aucun dossier de type ${type}`);
  };
  it('jugé non tenu à l\'échéance : la région et le groupe s\'en souviennent', () => {
    const { e, d } = promettre('credits');
    let f = jouerTour(e, visite(d.region, 'promettre'));
    expect(f.territoires.promesses[0]).toMatchObject({ statut: 'en_cours', region: d.region, echeance: e.tour + DELAI_PROMESSE });
    expect(attitudesPossibles(f, d.region).some((a) => a.id === 'promettre' && a.disponible)).toBe(false);
    expect(suiviEngagement(f, f.territoires.promesses[0]).texte).toMatch(/Crédits/);
    const avant = etatRegion(f, d.region).facteurs.visites;
    const jugements = [];
    for (let i = 0; i < 5; i++) { f = jouerTour(f, sansReforme); jugements.push(...(f.resultatsTour.territoires ?? [])); }
    expect(f.territoires.promesses[0].statut).toBe('rompue');
    expect(jugements).toHaveLength(1);
    expect(etatRegion(f, d.region).facteurs.visites).toBeLessThan(avant);
    expect(bilanTerritoires(f)).toMatchObject({ visites: 1, regions: 1, tenues: 0, rompues: 1 });
    expect(f.journal.some((j) => /Engagement non tenu/.test(j.texte))).toBe(true);
  });
  it('tenu dès que la réforme promise est votée', () => {
    const { e, d } = promettre('credits');
    const f = jouerTour(e, visite(d.region, 'promettre'));
    const p = f.territoires.promesses[0];
    const g = structuredClone(f);
    const reforme = trouverReforme(p.reformes[0]);
    g.reformes.actives.push({ id: reforme.id, option: reforme.options[0].id, nom: reforme.nom, tourAdoption: g.tour, effets: {} });
    g.resultatsTour = {};
    expect(suiviEngagement(g, p)).toMatchObject({ tenu: true });
    majTerritoires(g);
    expect(g.territoires.promesses[0].statut).toBe('tenue');
    expect(g.resultatsTour.territoires[0].statut).toBe('tenue');
  });
  it('une promesse sur l\'inflation n\'est jugée qu\'à l\'échéance', () => {
    const { e, d } = promettre('inflation');
    const f = structuredClone(jouerTour(e, visite(d.region, 'promettre')));
    f.macro.inflation = 0.5;
    f.resultatsTour = {};
    majTerritoires(f);
    expect(f.territoires.promesses[0].statut).toBe('en_cours');
    f.tour = f.territoires.promesses[0].echeance;
    majTerritoires(f);
    expect(f.territoires.promesses[0].statut).toBe('tenue');
  });
  it('une nouvelle équipe n\'hérite ni du souvenir ni des promesses', () => {
    const { e, d } = promettre('credits');
    const f = structuredClone(jouerTour(e, visite(d.region, 'promettre')));
    oublierVisites(f);
    expect(f.territoires.promesses[0].statut).toBe('caduque');
    expect(f.territoires.memoire).toEqual({});
  });
  it('la prime aux régionales reste bornée à trois points', () => {
    const e = structuredClone(nouvelle());
    e.territoires = { visites: [], traites: {}, promesses: [], memoire: Object.fromEntries(REGIONS.map((r) => [r.id, 25])) };
    expect(primeRegionales(e)).toBe(3);
    for (const r of REGIONS) e.territoires.memoire[r.id] = -25;
    expect(primeRegionales(e)).toBe(-3);
  });
});

describe('Le reste du jeu', () => {
  it('la presse raconte la visite, sans texte à trous', () => {
    let e = nouvelle();
    for (let i = 0; i < 8; i++) {
      const c = deplacementConseille(e);
      const libres = c ? attitudesPossibles(e, c.region).filter((a) => a.disponible) : [];
      e = jouerTour(e, c ? visite(c.region, libres[i % libres.length].id) : sansReforme);
      const edition = JSON.stringify(e.presse.editions.at(-1));
      expect(edition).not.toMatch(/\{[A-Za-zé]+\}|undefined|NaN/);
      if (c) expect(e.resultatsTour.communication.visite.region).toBe(c.region);
    }
    expect(e.territoires.visites.length).toBeGreaterThan(5);
    expect(JSON.stringify(e.presse.editions)).toMatch(/deplacement|region/);
  });
  it('la partie se sauvegarde et se relit à l\'identique', () => {
    const e = jouerTour(nouvelle(), visite(dossiersActifs(nouvelle())[0].region, 'promettre'));
    const relue = JSON.parse(JSON.stringify(e));
    expect(relue.territoires).toEqual(e.territoires);
    expect(etatRegions(relue).map((r) => r.humeur)).toEqual(etatRegions(e).map((r) => r.humeur));
  });
});
