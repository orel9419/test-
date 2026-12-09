/**
 * Compétitivité, exportations, compétences et énergie : douze réformes,
 * balance commerciale année après année, pas de double comptage.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, resumeCommerce, actionsDisponibles } from '../src/engine/index.js';
import { executerAction } from '../src/engine/international.js';
import { partenairesEnDeficit, ciblesDeficits, probabiliteDeficitsPartenaires } from '../src/data/diplomatie.js';
import { EVENEMENTS } from '../src/engine/evenements.js';
import { risqueConstitutionnel } from '../src/engine/constitution.js';
import { initialiserPlan, piloterPlan, etatPlan } from '../src/engine/plans.js';
import { gainIndustrieTotal, indicateursSouverainete, tableauSouverainete } from '../src/engine/souverainete.js';
import { HISTORIQUE_COMMERCE } from '../src/engine/commerceExterieur.js';
import {
  REFORMES_COMPETITIVITE, EVENEMENTS_COMPETITIVITE, baisseNetteProduction, reacteursDuPlan, configNucleaire,
  gainsFilieres, FILIERES_EXPORT, diplomesEnPlus, pointsMaths,
} from '../src/data/reformesCompetitivite.js';
import { REFORMES } from '../src/data/reformes.js';
import { PLAFOND_MATHS, TIMSS_DEPART, INGENIEURS_DEPART, PLAFOND_INGENIEURS, scoreMaths, ingenieursParAn } from '../src/data/reformesSouverainete.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (graine = 7) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine, mode: 'intermediaire', calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
const jouer = (e, n, premier = {}) => { let x = jouerTour(e, premier, SANS); for (let k = 1; k < n; k++) x = jouerTour(x, {}, SANS); return x; };
const avec = (n, id, option) => jouer(nouvelle(), n, { reformes: [{ id, option }] });
const entree = (e, id) => e.reformes.actives.find((a) => a.id === id);
const def = (id) => REFORMES.find((r) => r.id === id);
/** État minimal pour tester une fonction sur des réformes en vigueur. */
const etat = (actives, plans = {}) => ({ pays: 'france', tour: 20, trimestre: { annee: 2031, t: 1 }, macro: { niveauPrix: 100, pibNominal: 3200 }, reformes: { actives: actives.map(([id, option]) => ({ id, option, appliquee: true, tourEffet: 0 })) }, plans });

const IDS = ['zones_industrielles_strategiques', 'baisse_impots_production', 'baisse_charges_salaires', 'banque_export', 'plan_export_filieres', 'partenariats_emergents', 'delais_investissements', 'maths_sciences_informatique', 'ecoles_ingenieurs', 'prolongation_nucleaire', 'puissance_nucleaire', 'stockage_energie'];
const AXES = ['social', 'fiscal', 'retraites', 'travail', 'ecologie', 'europe', 'marche', 'securite', 'rigueur'];

describe('Catalogue', () => {
  it('douze réformes complètes : trois options, fiche d\'impact en neuf lignes, sources, axes valides', () => {
    expect(REFORMES_COMPETITIVITE.map((r) => r.id)).toEqual(IDS);
    for (const r of REFORMES_COMPETITIVITE) {
      expect(def(r.id), r.id).toBe(r);
      expect(r.options, r.id).toHaveLength(3);
      expect(r.fiche, r.id).toHaveLength(9);
      expect(r.fiche.map((l) => l[0])).toEqual(['Coût initial', 'Coût annuel', 'Financement', 'Déficit et dette', 'PIB et croissance', 'Emploi', 'Court, moyen, long terme', 'Réactions', 'Risques']);
      expect(r.sources.length, r.id).toBeGreaterThanOrEqual(2);
      for (const s of r.sources) expect(s.url, r.id).toMatch(/^https:\/\//);
      expect(r.chiffrage, r.id).toMatch(/[Hh]ypoth/);
      for (const ax of [r.axes, ...Object.values(r.axesParOption ?? {})]) for (const k of Object.keys(ax ?? {})) expect(AXES, `${r.id} : ${k}`).toContain(k);
    }
  });
  it('dix-neuf événements, tous tirés dans la partie', () => {
    expect(EVENEMENTS_COMPETITIVITE).toHaveLength(19);
    for (const ev of EVENEMENTS_COMPETITIVITE) expect(EVENEMENTS.find((x) => x.id === ev.id), ev.id).toBe(ev);
  });
  it('aucun effet sans la réforme : les événements restent inactifs dans une partie normale', () => {
    const e = jouer(nouvelle(), 8);
    for (const ev of EVENEMENTS_COMPETITIVITE) expect(ev.condition(e), ev.id).toBe(false);
  });
});

describe('Balance commerciale', () => {
  it('part du rythme de fin 2026 et reste réaliste sans décision nouvelle', () => {
    const e0 = nouvelle();
    expect(e0.commerce.solde).toBeCloseTo(-88, 0);
    const e = jouer(nouvelle(), 16);
    const h = e.commerce.historique;
    expect(h.length).toBeGreaterThanOrEqual(3);
    for (const an of h) {
      expect(an.solde).toBeGreaterThan(-110);
      expect(an.solde).toBeLessThan(-40);
      expect(an.trimestres).toBe(4);
    }
    const r = resumeCommerce(e);
    expect(r.serie.filter((x) => x.reel).map((x) => x.annee)).toEqual(HISTORIQUE_COMMERCE.map((x) => x.annee));
    expect(r.serie.filter((x) => !x.reel)).toHaveLength(h.length);
    expect(r.couverture).toBeGreaterThan(80);
    expect(r.couverture).toBeLessThan(100);
  });
  it('les réformes d\'exportation améliorent le solde', () => {
    const base = jouer(nouvelle(), 24);
    for (const [id, option] of [['banque_export', 'banque'], ['plan_export_filieres', 'six'], ['prolongation_nucleaire', 'production_400'], ['zones_industrielles_strategiques', 'credit_impot']]) {
      const e = avec(24, id, option);
      expect(e.commerce.solde, `${id}/${option}`).toBeGreaterThan(base.commerce.solde + 1);
    }
  });
  it('filières : six leviers, gains atteints après la montée en charge', () => {
    const g = gainsFilieres('six', 60);
    expect(Object.keys(g)).toEqual(Object.keys(FILIERES_EXPORT));
    for (const [id, v] of Object.entries(g)) expect(v).toBeCloseTo(FILIERES_EXPORT[id].gain, 5);
    expect(Object.keys(gainsFilieres('souverainete', 60))).toEqual(['armement', 'aeronautique', 'nucleaire']);
  });
});

describe('Pas de double comptage', () => {
  it('impôts de production : les baisses déjà votées ne sont pas comptées deux fois', () => {
    expect(baisseNetteProduction(etat([]), 'cvae_c3s')).toBeCloseTo(8.8, 5);
    expect(baisseNetteProduction(etat([['cvae', 'supprimer']]), 'cvae_c3s')).toBeCloseTo(4.3, 5);
    expect(baisseNetteProduction(etat([['cvae', 'supprimer'], ['industrie_22', 'competitivite']]), 'cvae_c3s')).toBeCloseTo(0, 5);
    expect(baisseNetteProduction(etat([['industrie_22', 'complet']]), 'vingt')).toBeCloseTo(20 - 4.3 - 3.7, 5);
  });
  it('mathématiques et ingénieurs : une limite commune avec le plan « métiers de demain »', () => {
    const e = etat([], { education_metiers_demain: { stocks: { secondaire: 100, superieur: 500, ecoles: 500 } } });
    e.competences = { maths: 22, ingenieurs: 15000 };
    expect(scoreMaths(e)).toBeCloseTo(TIMSS_DEPART + PLAFOND_MATHS, 5);
    expect(ingenieursParAn(e)).toBeCloseTo(INGENIEURS_DEPART * (1 + PLAFOND_INGENIEURS), 5);
    // Le plan a déjà presque tout pris : la réforme ne compte plus pour la croissance
    expect(def('maths_sciences_informatique').effets(e, 'complet', 60, null).potentielBonus).toBeLessThan(0.002 * 11);
    expect(def('ecoles_ingenieurs').effets(e, 'montaigne', 60, null).potentielBonus).toBeLessThan(0.012 * 0.5);
  });
  it('EPR2 : les huit réacteurs « en option » ne sont pas financés deux fois', () => {
    const epr = def('nucleaire_epr2');
    const sansPlan = etat([['nucleaire_epr2', 'quatorze']]);
    const avecPlan = etat([['nucleaire_epr2', 'quatorze'], ['puissance_nucleaire', 'public']], { puissance_nucleaire: { actif: true, stocks: { reacteurs: 40 } } });
    expect(epr.effets(sansPlan, 'quatorze').cessions).toBeCloseTo(-1.4, 5);
    expect(epr.effets(avecPlan, 'quatorze').cessions).toBeCloseTo(-0.72, 5);
    // Et le plan n'ajoute pas de réacteurs à ceux de la réforme EPR2
    avecPlan.trimestre.annee = 2048;
    expect(reacteursDuPlan(avecPlan)).toBe(0);
    const seul = etat([['puissance_nucleaire', 'public']], { puissance_nucleaire: { actif: true, stocks: { reacteurs: 40 } } });
    seul.trimestre.annee = 2050;
    expect(reacteursDuPlan(seul)).toBeCloseTo(8, 5);
    seul.trimestre.annee = 2040;
    expect(reacteursDuPlan(seul)).toBe(0);
  });
  it('SMR : inclus dans le plan nucléaire (remplacé à l\'adoption, sans effet propre ensuite)', () => {
    expect(def('puissance_nucleaire').remplace).toContain('smr');
    expect(def('smr').effets(etat([], { puissance_nucleaire: { actif: true, stocks: {} } }), 'prototype', 4)).toEqual({});
    const e = jouer(nouvelle(), 4, { reformes: [{ id: 'smr', option: 'soutenir' }] });
    const x = jouerTour(e, { reformes: [{ id: 'puissance_nucleaire', option: 'public' }] }, SANS);
    expect(entree(x, 'smr')).toBeUndefined();
    expect(entree(x, 'puissance_nucleaire')).toBeTruthy();
  });
  it('l\'industrie gagnée par les nouvelles réformes entre dans le total plafonné', () => {
    const base = jouer(nouvelle(), 24);
    const e = avec(24, 'baisse_impots_production', 'vingt');
    expect(gainIndustrieTotal(e) - gainIndustrieTotal(base)).toBeGreaterThan(0.5);
    expect(indicateursSouverainete(e).industrie).toBeGreaterThan(indicateursSouverainete(base).industrie + 0.5);
  });
});

describe('Rester une puissance nucléaire : 100 Md€', () => {
  it('annoncé, voté, dépensé ; les prêts à EDF et Orano augmentent la dette, pas le déficit', () => {
    const e = avec(20, 'puissance_nucleaire', 'public');
    const p = etatPlan(e, 'puissance_nucleaire');
    expect(p.enveloppe).toBe(100);
    expect(p.vote).toBeGreaterThan(20);
    expect(p.execute).toBeGreaterThan(15);
    expect(p.execute).toBeLessThanOrEqual(p.vote);
    const r = def('puissance_nucleaire').effets(e, 'public', 16, entree(e, 'puissance_nucleaire'));
    expect(r.cessions).toBeLessThan(0);
    expect(tableauSouverainete(e).plans.map((x) => x.id)).toContain('puissance_nucleaire');
  });
  it('trois options : public, partagé avec EDF et l\'Europe, civil et militaire', () => {
    expect(configNucleaire('public')).toMatchObject({ enveloppe: 100, publique: 100, privee: 0 });
    expect(configNucleaire('partage')).toMatchObject({ enveloppe: 100, publique: 50, privee: 50 });
    const m = configNucleaire('civil_militaire');
    expect(m.axes.map((a) => a.id)).toContain('dissuasion');
    expect(m.axes.reduce((s, a) => s + a.part, 0)).toBeCloseTo(1, 5);
    expect(configNucleaire('public').axes.reduce((s, a) => s + a.part, 0)).toBeCloseTo(1, 5);
  });
});

describe('Délais administratifs', () => {
  it('accélèrent tous les plans d\'investissement', () => {
    const config = { nom: 'Test', annees: 10, axes: [{ id: 'a', part: 1, postes: { recherche: 1 } }], enveloppe: 40, publique: 40, privee: 0, rampe: [1] };
    const executer = (acceleration) => {
      const e = etat([]);
      e.trimestre = { annee: 2031, t: 1 };
      e.finances = { dernierBilan: null, crise: false };
      e.journal = [];
      e.accelerationProjets = acceleration;
      initialiserPlan(e, 'test', config);
      etatPlan(e, 'test').disponible = 100;
      etatPlan(e, 'test').anneesCredits = 1;
      etatPlan(e, 'test').derniereAnnee = 2031;
      return piloterPlan(e, 'test', config).executeTrimestre;
    };
    expect(executer(0.15) / executer(0)).toBeCloseTo(1.15, 5);
  });
  it('un contentieux européen sur la décision tacite divise l\'accélération par deux', () => {
    const e = avec(8, 'delais_investissements', 'silence_accord');
    expect(e.accelerationProjets).toBeCloseTo(0.15, 5);
    entree(e, 'delais_investissements').pilotage.contentieux = true;
    const x = jouerTour(e, {}, SANS);
    expect(x.accelerationProjets).toBeCloseTo(0.075, 5);
    const ev = EVENEMENTS_COMPETITIVITE.find((v) => v.id === 'delais_decision_tacite');
    expect(ev.condition(e)).toBe(true);
  });
});

describe('Compétences', () => {
  it('mathématiques : des progrès lents, au fil des cohortes', () => {
    expect(pointsMaths('complet', 3)).toBe(0);
    expect(pointsMaths('complet', 44)).toBeCloseTo(22, 5);
    expect(pointsMaths('plan_maths', 24)).toBeLessThan(pointsMaths('plan_maths', 44));
    const e = avec(24, 'maths_sciences_informatique', 'complet');
    expect(scoreMaths(e)).toBeGreaterThan(TIMSS_DEPART + 5);
  });
  it('ingénieurs : il faut ouvrir les places puis attendre la fin du cycle', () => {
    expect(diplomesEnPlus('montaigne', 6)).toBe(0);
    expect(diplomesEnPlus('apprentissage', 6)).toBeGreaterThan(0);
    expect(diplomesEnPlus('montaigne', 60)).toBe(15000);
    const e = avec(24, 'ecoles_ingenieurs', 'plus_10000');
    expect(ingenieursParAn(e)).toBeGreaterThan(INGENIEURS_DEPART + 5000);
  });
});

describe('Diplomatie, Constitution', () => {
  it('l\'Inde est un partenaire suivi ; un partenariat déplace durablement les relations', () => {
    const e = nouvelle();
    expect(e.international.relations.inde).toBe(35);
    const x = avec(4, 'partenariats_emergents', 'inde');
    expect(x.international.relationsInitiales.inde).toBeCloseTo(39, 5);
    expect(x.international.relations.inde).toBeGreaterThan(38);
  });
  it('risques constitutionnels : décision tacite et recours, égalité devant l\'impôt', () => {
    expect(risqueConstitutionnel('france', 'delais_investissements', 'silence_accord').risque).toBeGreaterThan(0.4);
    expect(risqueConstitutionnel('france', 'delais_investissements', 'silence_accord').motif).toMatch(/Charte de l'environnement/);
    expect(risqueConstitutionnel('france', 'delais_investissements', 'contentieux').risque).toBeLessThan(0.2);
    expect(risqueConstitutionnel('france', 'zones_industrielles_strategiques', 'zones_franches').risque).toBeGreaterThan(risqueConstitutionnel('france', 'zones_industrielles_strategiques', 'cles_en_main').risque);
    expect(risqueConstitutionnel('france', 'baisse_charges_salaires', 'salariales').precedent).toMatch(/2014-698 DC/);
    expect(risqueConstitutionnel('france', 'baisse_charges_salaires', 'competitivite')).toBeNull();
  });
});

describe('Demander aux partenaires européens de réduire leurs déficits', () => {
  const REUSSITE = { tirage: () => true };
  const ECHEC = { tirage: () => false };
  const debut = () => jouer(nouvelle(), 1);
  const disponible = (e) => actionsDisponibles(e).some((a) => a.id === 'deficits_partenaires');
  const solde = (e, id) => e.classements.euro.find((p) => p.id === id).soldeVise;

  it('proposée à un pays de la zone euro, avec les pays concernés et les chances estimées', () => {
    const e = debut();
    const a = actionsDisponibles(e).find((x) => x.id === 'deficits_partenaires');
    expect(a.options.map((o) => o.id)).toEqual(['pacte', 'procedures', 'bilateral']);
    expect(typeof a.description).toBe('string');
    expect(a.description).toMatch(/Allemagne .*\(vers 4,4 %\)/);
    expect(a.description).toMatch(/Chances estimées : pacte \d+ %/);
    expect(partenairesEnDeficit(e).every((p) => p.id !== 'FR' && (p.solde < -3 || p.soldeVise < -3))).toBe(true);
    expect(ciblesDeficits(e, 'bilateral')).toHaveLength(3);
    const usa = creerPartie({ pays: 'etatsUnis', donnees: lire('etats-unis'), contexte, graine: 7, mode: 'intermediaire', calendrier: 'horizon2050' });
    expect(disponible(jouer(usa, 1))).toBe(false);
  });

  it('un pays qui dépasse lui-même les 3 % est peu entendu', () => {
    const e = debut();
    const haut = structuredClone(e); haut.finances.deficitRatio = 6;
    const bas = structuredClone(e); bas.finances.deficitRatio = 2.5;
    expect(probabiliteDeficitsPartenaires(bas, 'pacte') - probabiliteDeficitsPartenaires(haut, 'pacte')).toBeGreaterThan(0.3);
    expect(probabiliteDeficitsPartenaires(e, 'pacte')).toBeGreaterThan(probabiliteDeficitsPartenaires(e, 'bilateral'));
    expect(probabiliteDeficitsPartenaires(e, 'pacte')).toBeLessThan(0.4);
  });

  it('pacte réussi : soldes visés relevés sans dépasser 2,5 %, trajectoire française resserrée, demande un peu plus faible', () => {
    const e = debut();
    const base = structuredClone(e);
    const cibles = ciblesDeficits(e, 'pacte').map((p) => p.id);
    const r = executerAction(e, 'deficits_partenaires', 'pacte', REUSSITE);
    expect(r.reussite).toBe(true);
    for (const p of base.classements.euro) {
      const attendu = cibles.includes(p.id) ? Math.min(Math.max(p.soldeVise, -2.5), p.soldeVise + 0.5) : p.soldeVise;
      expect(solde(e, p.id), p.id).toBeCloseTo(attendu, 9);
    }
    expect(solde(e, 'DE')).toBeCloseTo(-3.9, 9);
    expect(solde(e, 'FI')).toBe(-2.5);
    expect(e.international.effortsObtenus).toEqual([{ tour: e.tour, ampleur: 0.5, pays: cibles }]);
    // Relations : la Commission approuve ; l'Autriche et la Finlande visées ne comptent qu'une fois chez les « frugaux »
    const delta = (k) => e.international.relations[k] - base.international.relations[k];
    expect(delta('ue')).toBe(5);
    expect(delta('frugaux')).toBe(2);
    expect(delta('allemagne')).toBe(-2);
    // Trajectoire européenne de la France : 0,3 point de moins pour les années suivantes
    const annee = e.trimestre.annee;
    for (const [a, v] of Object.entries(base.statique.regles.ue.cibleDeficit)) {
      expect(e.statique.regles.ue.cibleDeficit[a], a).toBeCloseTo(Number(a) > annee ? v - 0.3 : v, 9);
    }
    // Moins de demande chez nos clients : exportations et activité un peu plus faibles
    let x = e; let b = base;
    for (let k = 0; k < 8; k++) { x = jouerTour(x, {}, SANS); b = jouerTour(b, {}, SANS); }
    expect(x.international.partExport).toBeLessThan(-0.1);
    expect(x.international.partExport).toBeGreaterThan(-0.3);
    expect(x.commerce.exportations).toBeLessThan(b.commerce.exportations);
    const ecartPIB = x.macro.pibReel / b.macro.pibReel - 1;
    expect(ecartPIB).toBeLessThan(0);
    expect(ecartPIB).toBeGreaterThan(-0.001);
    // Les partenaires visés réduisent réellement leur déficit
    expect(x.classements.euro.find((p) => p.id === 'DE').solde).toBeGreaterThan(b.classements.euro.find((p) => p.id === 'DE').solde);
  });

  it('pression bilatérale : trois pays, sans engagement de la France ; pas plus d\'une démarche réussie tous les deux ans', () => {
    const e = debut();
    const base = structuredClone(e);
    executerAction(e, 'deficits_partenaires', 'bilateral', REUSSITE);
    expect(e.international.effortsObtenus[0].pays).toHaveLength(3);
    expect(e.statique.regles.ue.cibleDeficit).toEqual(base.statique.regles.ue.cibleDeficit);
    expect(disponible(e)).toBe(false);
    expect(disponible(jouer(e, 7))).toBe(false);
    expect(disponible(jouer(e, 8))).toBe(true);
  });

  it('échec : « commencez par balayer devant votre porte », rien ne change chez les partenaires', () => {
    const e = debut();
    const base = structuredClone(e);
    const r = executerAction(e, 'deficits_partenaires', 'procedures', ECHEC);
    expect(r.reussite).toBe(false);
    expect(r.texte).toMatch(/balayer devant votre porte/);
    expect(e.classements.euro.map((p) => p.soldeVise)).toEqual(base.classements.euro.map((p) => p.soldeVise));
    expect(e.statique.regles.ue.cibleDeficit).toEqual(base.statique.regles.ue.cibleDeficit);
    expect(e.international.relations.ue).toBe(base.international.relations.ue - 1);
    expect(e.international.effortsObtenus).toBeUndefined();
    expect(disponible(jouer(e, 1))).toBe(true);
  });
});
