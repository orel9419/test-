/**
 * Réformes des grands défis (décembre 2026) : transition énergétique,
 * industrie et secteurs stratégiques, recherche, éducation, santé,
 * agriculture, infrastructures. Catalogue complet, effets sans valeur
 * aberrante, crochets du moteur (onglet Énergie, métaux critiques, commerce
 * par secteur, catastrophes climatiques), événements, et partie inchangée
 * sans ces réformes.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, reformesDisponibles } from '../src/engine/index.js';
import { EVENEMENTS } from '../src/engine/evenements.js';
import { EVENEMENTS as EVENEMENTS_BASE } from '../src/data/evenements.js';
import { resumeMatieres, appliquerEffetsMatieres } from '../src/engine/matieres.js';
import { REFORMES } from '../src/data/reformes.js';
import { SECTEURS } from '../src/data/commerce.js';
import {
  REFORMES_DEFIS, EVENEMENTS_DEFIS, rythmesDefis, dependancesDefis, recompositionDefis, attenuationClimat, attenuerCatastrophe,
} from '../src/data/reformesDefis.js';
import { solaireEnPlus, hydrogeneTWh } from '../src/data/defis/transition.js';
import { twhCentresDonnees } from '../src/data/defis/industrie.js';
import { twhAmmoniac } from '../src/data/defis/territoires.js';
import { LIGNES_FICHE } from '../src/data/defis/outils.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (pays = 'france') => creerPartie({ pays, donnees: lire(pays), contexte, graine: 7, mode: 'intermediaire', calendrier: 'horizon2050', rythme: 'semestre' });
const SANS = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
/** Partie jouée n semestres, les réformes étant adoptées au premier. */
const jouer = (n, reformes = []) => { let e = jouerTour(nouvelle(), { reformes }, SANS); for (let k = 1; k < n; k++) e = jouerTour(e, {}, SANS); return e; };
const memo = new Map();
const partie = (n, reformes = []) => { const k = `${n}:${JSON.stringify(reformes)}`; if (!memo.has(k)) memo.set(k, jouer(n, reformes)); return memo.get(k); };
/** État minimal : réformes en vigueur depuis le tour indiqué. */
const etat = (actives, tour = 40) => ({
  pays: 'france', tour, trimestre: { annee: 2036, t: 1 }, macro: { niveauPrix: 100, pibNominal: 3200 },
  reformes: { actives: actives.map(([id, option, tourEffet = 0]) => ({ id, option, appliquee: true, tourEffet })) },
});
const IDX = Object.fromEntries(SECTEURS.map((s, i) => [s.id, i]));
const AXES = ['social', 'fiscal', 'retraites', 'travail', 'ecologie', 'europe', 'marche', 'securite', 'rigueur'];
const GROUPES = ['EPR', 'DEM', 'HOR', 'DR', 'UDR', 'RN', 'LIOT', 'SOC', 'ECOS', 'LFI', 'GDR'];
const THEMES = readFileSync(new URL('../src/ui/ecrans/Reformes.jsx', import.meta.url), 'utf8').match(/const THEMES = \{([\s\S]*?)\};/)[1];
const finis = (o, chemin = '') => Object.entries(o ?? {}).flatMap(([k, v]) => (typeof v === 'number' ? (Number.isFinite(v) ? [] : [`${chemin}${k}`]) : v && typeof v === 'object' ? finis(v, `${chemin}${k}.`) : []));

describe('Catalogue des grands défis', () => {
  it('28 réformes complètes, toutes dans le catalogue du jeu, sans doublon', () => {
    expect(REFORMES_DEFIS).toHaveLength(28);
    const ids = REFORMES.map((r) => r.id);
    for (const r of REFORMES_DEFIS) {
      expect(ids.filter((x) => x === r.id), r.id).toHaveLength(1);
      expect(REFORMES.find((x) => x.id === r.id)).toBe(r);
      expect(THEMES, `${r.id} : thème ${r.categorie}`).toContain(`${r.categorie}:`);
      expect(r.options, r.id).toHaveLength(3);
      expect(new Set(r.options.map((o) => o.id)).size).toBe(3);
      expect(r.fiche.map(([l]) => l), r.id).toEqual(LIGNES_FICHE);
      for (const [, t] of r.fiche) expect(t.length, r.id).toBeGreaterThan(15);
      expect(r.sources.length, r.id).toBeGreaterThanOrEqual(3);
      expect(new Set(r.sources.map((s) => s.url)).size, r.id).toBe(r.sources.length);
      for (const s of r.sources) expect(s.url, r.id).toMatch(/^https:\/\//);
      expect(r.chiffrage, r.id).toMatch(/[Hh]ypoth/);
      for (const k of ['pour', 'contre', 'exemples']) expect(r[k].length, `${r.id} ${k}`).toBeGreaterThanOrEqual(2);
      for (const ax of [r.axes, ...Object.values(r.axesParOption ?? {})]) for (const k of Object.keys(ax ?? {})) expect(AXES, `${r.id} : ${k}`).toContain(k);
      for (const k of Object.keys(r.axesParOption ?? {})) expect(r.options.map((o) => o.id), r.id).toContain(k);
      for (const o of r.options) {
        const p = r.positionsGroupesParOption[o.id];
        for (const g of GROUPES) expect(Math.abs(p[g]), `${r.id}/${o.id} ${g}`).toBeLessThanOrEqual(1);
      }
      if (r.vote === false) expect(r.vehicule, r.id).toBe('décret');
    }
  });

  it('les thèmes demandés sont couverts, IA et quantique rangés avec les secteurs stratégiques', () => {
    const parTheme = (c) => REFORMES.filter((r) => r.categorie === c && [].concat(r.pays).includes('france')).map((r) => r.id);
    expect(parTheme('energie')).toEqual(expect.arrayContaining(['plan_solaire', 'gaz_renouvelables', 'sobriete_energetique', 'reseaux_electriques', 'adaptation_climat']));
    expect(parTheme('strategiques')).toEqual(expect.arrayContaining(['plan_ia', 'plan_quantique', 'semi_conducteurs', 'spatial_souverain', 'economie_guerre', 'cloud_souverain', 'centres_donnees']));
    expect(parTheme('recherche')).toEqual(expect.arrayContaining(['rd_excedents', 'recherche_publique', 'attirer_chercheurs', 'agence_rupture']));
    expect(parTheme('souverainete')).toEqual(expect.arrayContaining(['metaux_critiques', 'medicaments_souverains', 'filiere_batteries']));
    expect(parTheme('agriculture')).toEqual(expect.arrayContaining(['eau_agriculture', 'installation_agriculteurs', 'revenu_agricole', 'engrais_souverainete']));
    expect(parTheme('infrastructures')).toEqual(expect.arrayContaining(['ponts_routes', 'ports_fleuves', 'petites_lignes']));
    expect(parTheme('education')).toEqual(expect.arrayContaining(['ecrans_enfants', 'universites']));
    expect(parTheme('sante')).toEqual(expect.arrayContaining(['prevention_sante', 'sante_mentale', 'former_soignants']));
  });

  it('réservées à la France', () => {
    const ids = REFORMES_DEFIS.map((r) => r.id);
    const fr = reformesDisponibles(nouvelle()).map((r) => r.id);
    for (const id of ids) expect(fr, id).toContain(id);
    expect(reformesDisponibles(nouvelle('allemagne')).some((r) => ids.includes(r.id))).toBe(false);
  });
});

describe('Effets des options', () => {
  it('chaque option donne des effets chiffrés, une note et une réaction, à tout âge', () => {
    for (const r of REFORMES_DEFIS) {
      for (const o of r.options) {
        const e = etat([[r.id, o.id, 0]]);
        const a = e.reformes.actives[0];
        for (const age of [0, 1, 4, 8, 16, 40, 80]) {
          e.tour = age;
          const eff = r.effets(e, o.id, age, a);
          expect(finis(eff), `${r.id}/${o.id} âge ${age}`).toEqual([]);
        }
        expect(typeof r.note(e, a), r.id).toBe('string');
        expect(r.note(e, a).length).toBeGreaterThan(5);
        expect(typeof r.reaction(e, o.id)).toBe('object');
      }
    }
  });

  it('les 28 réformes adoptées ensemble se jouent sans valeur aberrante (trois jeux d\'options)', () => {
    for (const k of [0, 1, 2]) {
      const e = partie(6, REFORMES_DEFIS.map((r) => ({ id: r.id, option: r.options[k].id })));
      for (const r of REFORMES_DEFIS) expect(e.reformes.actives.find((a) => a.id === r.id)?.appliquee, `${r.id} (jeu ${k})`).toBe(true);
      for (const v of [e.macro.pibReel, e.macro.pibPotentiel, e.macro.chomage, e.finances.deficitRatio, e.finances.detteRatio, e.climat.emissions, e.commerce.solde, e.social.popularite]) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it('solaire : les GW ajoutés apparaissent dans l\'onglet Énergie', () => {
    const base = partie(12);
    const e = partie(12, [{ id: 'plan_solaire', option: 'acceleration' }]);
    const gw = e.electricite.capacites.reel.solaire - base.electricite.capacites.reel.solaire;
    expect(gw).toBeGreaterThan(15);
    expect(gw).toBeLessThan(25);
    expect(e.climat.emissions).toBeLessThan(base.climat.emissions);
  });

  it('métaux critiques : dépendance et sécurité d\'approvisionnement améliorées, choc des aimants amorti', () => {
    const base = partie(12);
    const e = partie(12, [{ id: 'metaux_critiques', option: 'complet' }]);
    const dep = (x, id) => resumeMatieres(x).metaux.find((m) => m.id === id).dependance;
    expect(dep(e, 'lithium')).toBeLessThan(dep(base, 'lithium') - 0.1);
    expect(dep(e, 'cobalt')).toBeLessThan(dep(base, 'cobalt'));
    expect(resumeMatieres(e).securite.metaux).toBeGreaterThan(resumeMatieres(base).securite.metaux + 2);
    const choc = (x) => appliquerEffetsMatieres(structuredClone(x), { marche: 'aimants_chine' }).chocPIB;
    expect(choc(base)).toBeCloseTo(-0.12, 6);
    expect(choc(e)).toBeGreaterThan(-0.12);
  });

  it('puces : l\'électronique pèse plus dans les exportations, à total inchangé', () => {
    const base = partie(12);
    const e = partie(12, [{ id: 'semi_conducteurs', option: 'crolles' }]);
    const part = (x) => x.commerce.detail.flux.secteurs[IDX.electronique].x / x.commerce.exportations;
    expect(part(e)).toBeGreaterThan(part(base) * 1.05);
    const total = e.commerce.detail.flux.secteurs.reduce((s, x) => s + x.x, 0);
    expect(total).toBeCloseTo(e.commerce.exportations, 6);
  });

  it('relocalisations : batteries et médicaments à l\'abri des pénuries une fois les usines en service', () => {
    const e = partie(12, [{ id: 'filiere_batteries', option: 'production' }, { id: 'medicaments_souverains', option: 'complet' }]);
    expect(e.relocalisation.resilience.batteries).toBe(true);
    expect(e.relocalisation.resilience.medicaments).toBe(true);
    expect(partie(12).relocalisation.resilience.batteries).toBeFalsy();
  });

  it('recherche publique : crédits et croissance potentielle en hausse', () => {
    const base = partie(12);
    const e = partie(12, [{ id: 'recherche_publique', option: 'un_pourcent' }]);
    expect(e.budget.recherche.montant - base.budget.recherche.montant).toBeGreaterThan(5);
    expect(e.macro.pibPotentiel).toBeGreaterThan(base.macro.pibPotentiel);
  });

  it('prix planchers agricoles : prix à la consommation en hausse', () => {
    const base = partie(12);
    const e = partie(12, [{ id: 'revenu_agricole', option: 'prix_plancher' }]);
    expect(e.macro.niveauPrix).toBeGreaterThan(base.macro.niveauPrix + 0.1);
  });
});

describe('Crochets du moteur', () => {
  it('sans ces réformes, aucun crochet n\'agit', () => {
    const e = nouvelle();
    expect(rythmesDefis(e, 'solaire', 2030)).toBe(0);
    expect(rythmesDefis(e, 'electrification', 2030)).toBe(0);
    expect(dependancesDefis(e)).toEqual({});
    expect(recompositionDefis(e)).toBeNull();
    expect(attenuationClimat(e, 'secheresse')).toBe(1);
    const eff = { depensesExceptionnelles: 1.2, chocPIB: -0.05, texte: 'x' };
    expect(attenuerCatastrophe(e, 'secheresse', eff)).toBe(eff);
    for (const ev of EVENEMENTS_DEFIS) expect(ev.condition(e), ev.id).toBe(false);
  });

  it('rythmes : commencent après le délai, s\'arrêtent avec le programme, y compris en projection', () => {
    const e = etat([['plan_solaire', 'ppe_haute', 0], ['gaz_renouvelables', 'hydrogene', 0]], 40);
    const date = 2036.125;
    expect(rythmesDefis(e, 'solaire', date)).toBe(2);
    expect(rythmesDefis(e, 'solaire', date + 4.75)).toBe(2);
    expect(rythmesDefis(e, 'solaire', date + 5)).toBe(0);
    expect(rythmesDefis(e, 'electrification', date)).toBe(1);
    expect(rythmesDefis(e, 'electrification', date - 8.25)).toBe(0);
    expect(rythmesDefis(e, 'electrification', date + 2)).toBe(0);
  });

  it('rythmes cumulés = électricité et GW comptés par les réformes elles-mêmes', () => {
    const cas = [
      ['plan_solaire', 'acceleration', 'solaire', (age, a) => solaireEnPlus('acceleration', age, a)],
      ['gaz_renouvelables', 'les_deux', 'electrification', (age, a) => hydrogeneTWh('les_deux', age, a)],
      ['centres_donnees', 'cles_en_main', 'electrification', (age, a) => twhCentresDonnees('cles_en_main', age, a)],
      ['engrais_souverainete', 'ammoniac_bas_carbone', 'electrification', (age, a) => twhAmmoniac('ammoniac_bas_carbone', age, a)],
    ];
    for (const [id, option, k, propre] of cas) {
      let cumul = 0;
      for (let age = 0; age <= 80; age++) {
        const e = etat([[id, option, 0]], age);
        expect(cumul, `${id} âge ${age}`).toBeCloseTo(propre(age, e.reformes.actives[0]), 6);
        cumul += rythmesDefis(e, k) / 4;
      }
    }
  });

  it('dépendances, recomposition et climat montent en charge puis plafonnent', () => {
    const e = etat([['metaux_critiques', 'complet', 0], ['semi_conducteurs', 'crolles', 0], ['adaptation_climat', 'plan_adaptation', 0], ['eau_agriculture', 'stockage', 0]], 80);
    const d = dependancesDefis(e);
    expect(d.lithium).toBeCloseTo(-0.3, 6);
    expect(d.cobalt).toBeCloseTo(-0.15, 6);
    expect(recompositionDefis(e).x.electronique).toBeCloseTo(0.1, 6);
    expect(attenuationClimat(e, 'secheresse')).toBeCloseTo(0.7 * 0.75, 6);
    expect(attenuationClimat(e, 'inondations')).toBeCloseTo(0.65, 6);
    const tot = etat([['adaptation_climat', 'plan_adaptation', 0], ['eau_agriculture', 'stockage', 0], ['reseaux_electriques', 'adaptation', 0]], 80);
    expect(attenuationClimat(tot, 'secheresse')).toBeGreaterThanOrEqual(0.4);
    // Une réforme pas encore appliquée (vote en cours) n'agit pas
    const vote = etat([['metaux_critiques', 'complet', 0]], 80);
    vote.reformes.actives[0].appliquee = false;
    expect(dependancesDefis(vote)).toEqual({});
  });

  it('la sécheresse coûte moins cher avec la gestion de l\'eau', () => {
    const ev = EVENEMENTS_BASE.find((x) => x.id === 'secheresse');
    const sans = ev.choix[0].effets(etat([]));
    const avec = ev.choix[0].effets(etat([['eau_agriculture', 'stockage', 0]], 40));
    expect(sans.depensesExceptionnelles).toBe(1.2);
    expect(avec.depensesExceptionnelles).toBeCloseTo(1.2 * 0.75, 6);
    expect(avec.chocPIB).toBeGreaterThan(sans.chocPIB);
    expect(avec.texte).toMatch(/adaptation/);
  });
});

describe('Événements', () => {
  it('28 événements inscrits au catalogue, réservés à la France, au moins deux choix', () => {
    expect(EVENEMENTS_DEFIS).toHaveLength(28);
    for (const ev of EVENEMENTS_DEFIS) {
      expect(EVENEMENTS.filter((x) => x.id === ev.id), ev.id).toHaveLength(1);
      expect(ev.pays).toEqual(['france']);
      expect(ev.choix.length, ev.id).toBeGreaterThanOrEqual(2);
      expect(typeof ev.description({})).toBe('string');
    }
  });

  it('chaque événement peut survenir avec sa réforme, et chaque choix produit des effets lisibles', () => {
    const jeu = partie(6, REFORMES_DEFIS.map((r) => ({ id: r.id, option: r.options[0].id })));
    for (const ev of EVENEMENTS_DEFIS) {
      // Une option au moins de la réforme visée déclenche l'événement après la montée en charge
      const possible = [0, 1, 2].some((k) => {
        const e = etat(REFORMES_DEFIS.map((r) => [r.id, r.options[k].id, 0]), 40);
        return ev.condition(e);
      });
      expect(possible, ev.id).toBe(true);
      for (const c of ev.choix) {
        const e = structuredClone(jeu);
        const eff = c.effets(e);
        expect(typeof eff.texte, `${ev.id}/${c.id}`).toBe('string');
        expect(finis(eff), `${ev.id}/${c.id}`).toEqual([]);
      }
    }
  });
});
