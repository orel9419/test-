/**
 * Registre des fonctions demandées par le propriétaire du jeu.
 *
 * Chacune a déjà ses tests détaillés ; celui-ci garantit qu'aucune ne disparaît en route.
 * Une ligne ne se retire d'ici que si le propriétaire demande de retirer la fonction.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as moteur from '../src/engine/index.js';
import { REFORMES } from '../src/data/reformes.js';
import { REFORMES_DEFIS } from '../src/data/reformesDefis.js';
import { MINISTERES } from '../src/model/ministeres.js';
import { CIBLE_INDUSTRIE, INDUSTRIE_MAX, bornesCible, bornesMontant, confCible, pilotableEnPIB, variationPourCible } from '../src/engine/ciblesPIB.js';
import { ACTIONS_DIPLOMATIQUES } from '../src/data/diplomatie.js';
import { comparerParties, resumerPartie } from '../src/engine/comparaison.js';
import { ouvrirBibliotheque, stockageMemoire } from '../src/ui/bibliotheque.js';
import * as THREE from 'three';
import { installerFauxDocument } from './outils/faux-document.js';

installerFauxDocument();
const { construireEPR } = await import('../src/ui/3d/nucleaire.js');
const { construireRafale } = await import('../src/ui/3d/modeles.js');

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (plus = {}) => moteur.creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 5, mode: 'facile', rythme: 'semestre', calendrier: 'horizon2050', ...plus });
const e = nouvelle();
const CALME = { evenementsActifs: false, sansPolitique: true };
const reforme = (id) => { const r = REFORMES.find((x) => x.id === id); expect(r, `réforme « ${id} »`).toBeTruthy(); return r; };
const options = (id) => reforme(id).options.map((o) => o.id);

describe('budget et investissements', () => {
  it('un curseur en % du PIB pour chaque ministère : R&D, défense, industrialisation et tous les autres', () => {
    const postes = Object.keys(MINISTERES).filter((id) => MINISTERES[id].pilotage === 'curseur');
    expect(postes.length).toBeGreaterThan(12);
    for (const id of postes) {
      expect(pilotableEnPIB(id), id).toBe(true);
      expect(confCible(id).nom, id).toBeTruthy();
      const { min, max } = bornesCible(e, id);
      expect(max, id).toBeGreaterThan(min);
    }
    expect(postes).toEqual(expect.arrayContaining(['recherche', 'defense']));
    expect(variationPourCible(e, 'recherche', bornesCible(e, 'recherche').max)).toBeGreaterThan(0);
    // L'industrialisation : effort public de politique industrielle, jusqu'à 10 % du PIB
    expect(INDUSTRIE_MAX).toBe(10);
    expect(moteur.jouerTour(e, { ciblesPIB: { [CIBLE_INDUSTRIE]: 2 } }, CALME).ciblesPIB[CIBLE_INDUSTRIE]).toBe(2);
  });

  it('les crédits de chaque ministère se règlent au milliard près', () => {
    for (const id of Object.keys(MINISTERES).filter((k) => pilotableEnPIB(k))) expect(bornesMontant(e, id).pas, id).toBe(1);
    expect(moteur.jouerTour(e, { ciblesMd: { defense: 70 } }, CALME).ciblesMd.defense).toBe(70);
  });
});

describe('réformes demandées', () => {
  it('pensions au-dessus de 1 700 € : baisse de 5, 7 ou 10 %', () => {
    expect(options('baisse_pensions_1700')).toEqual(['baisse5', 'baisse7', 'baisse10']);
    expect(reforme('baisse_pensions_1700').nom).toContain('1 700 €');
  });

  it('retraite : 68 ans rapidement, 60 % répartition et 40 % capitalisation', () => {
    expect(options('retraite_mixte_68')).toContain('rapide');
    expect(reforme('retraite_mixte_68').nom).toMatch(/68 ans.*60 %.*40 %/);
  });

  it('heures supplémentaires défiscalisées à 100 %, malbouffe étrangère taxée à 15 %, contribution européenne réduite', () => {
    expect(options('heures_sup_100')).toEqual(expect.arrayContaining(['plafond', 'net_total', 'zero_charges']));
    expect(options('taxe_malbouffe')).toEqual(expect.arrayContaining(['origine', 'marques']));
    expect(options('contribution_ue')).toHaveLength(3);
  });

  it('taxe sur les touristes, 500 Md€ d\'investissements sans aucun impôt', () => {
    expect(reforme('taxe_entree_touristes').nom).toContain('15 €');
    expect(reforme('investissement_sans_impot').nom).toContain('500 Md€ d\'investissements sans aucun impôt');
    expect(options('investissement_sans_impot')).toContain('cac40');
  });

  it('souveraineté, réindustrialisation, plafond de dépense', () => {
    for (const id of ['plan_ia', 'plan_quantique', 'rd_excedents', 'tva_agriculture_francaise', 'autosuffisance_alimentaire', 'education_metiers_demain', 'fonds_souverain_citoyen']) reforme(id);
    expect(reforme('industrie_22').nom).toContain('de 11 % à 22 %');
    expect(options('plafond_depense_pib')).toContain('52_48');
  });

  it('compétitivité, exportations, énergie, délais', () => {
    for (const id of ['zones_industrielles_strategiques', 'baisse_impots_production', 'baisse_charges_salaires', 'banque_export', 'plan_export_filieres', 'partenariats_emergents',
      'delais_investissements', 'maths_sciences_informatique', 'ecoles_ingenieurs', 'prolongation_nucleaire', 'puissance_nucleaire', 'stockage_energie']) reforme(id);
  });

  it('réduire le déficit commercial', () => {
    for (const id of ['interconnexions', 'reparation_reconditionnement', 'filiere_bois', 'engrais_souverainete', 'filiere_batteries', 'medicaments_souverains']) reforme(id);
    expect(REFORMES_DEFIS.length).toBeGreaterThanOrEqual(28);
  });
});

describe('vie de la partie', () => {
  it('demander aux autres pays de l\'Union de réduire leurs déficits', () => {
    const action = ACTIONS_DIPLOMATIQUES.find((a) => a.id === 'deficits_partenaires');
    expect(action).toBeTruthy();
    expect(moteur.actionsDisponibles(e).some((a) => a.id === 'deficits_partenaires')).toBe(true);
  });

  it('un journal commente les réformes et l\'actualité : économie, monde, élections, sondages', () => {
    const suite = moteur.jouerTour(e, {}, { evenementsActifs: false });
    const presse = moteur.resumePresse(suite);
    expect(presse).toBeTruthy();
    for (const r of ['economie', 'monde', 'elections', 'sondages', 'politique']) expect(Object.keys(moteur.RUBRIQUES_PRESSE), r).toContain(r);
    expect(moteur.mediasDuPays('france').length).toBeGreaterThan(3);
  });

  it('le sujet de l\'allocution de 20 heures se choisit', () => {
    expect(Object.keys(moteur.SUJETS_ALLOCUTION).length).toBeGreaterThanOrEqual(11);
    expect(moteur.apercuAllocution(e, 'pouvoirAchat').effetImmediat).toBeTypeOf('number');
  });

  it('des chiffres parlants', () => {
    const c = moteur.chiffresParlants(e);
    expect(c.dette).toMatch(/€ par habitant/);
    expect(c.deficit).toMatch(/€ empruntés chaque seconde/);
    expect(c.chomage).toMatch(/chômeurs/);
  });

  it('comparatif : chômage, R&D, natalité, dépenses sociales', () => {
    expect(Object.keys(moteur.INDICATEURS_COMPARATIF)).toEqual(['chomage', 'rd', 'natalite', 'social']);
  });

  it('parties nommées : enregistrées, reprises et comparées', async () => {
    const b = await ouvrirBibliotheque({ stockage: stockageMemoire() });
    expect(b).toBeTruthy();
    const suite = moteur.jouerTour(e, {}, { evenementsActifs: false });
    const c = comparerParties([resumerPartie(suite), resumerPartie(moteur.jouerTour(e, { ciblesMd: { defense: 90 } }, { evenementsActifs: false }))]);
    expect(c).toBeTruthy();
  });

  it('Choose France ne revient plus chaque année en fenêtre : la formule se reconduit', () => expect(moteur.reconductionDe).toBeTypeOf('function'));
});

describe('énergie et commerce', () => {
  it('le mix se pilote et les centrales sont modélisées une par une', () => {
    expect(moteur.reacteursFrance(e).length).toBe(57);
    expect(moteur.leviersElectricite(e).rythmes.length).toBeGreaterThan(3);
    expect(moteur.projeterElectricite(e, [2035]).length ?? Object.keys(moteur.projeterElectricite(e, [2035])).length).toBeGreaterThan(0);
  });

  it('un EPR2 lancé apparaît dans le parc, avec sa vue 3D', () => {
    const site = moteur.resumeNucleaire(e);
    expect(site.programme).toBeTruthy();
    expect(site.horsProgramme).toBeTruthy();
    const ecran = readFileSync(new URL('../src/ui/ecrans/PolitiqueNucleaire.jsx', import.meta.url), 'utf8');
    expect(ecran).toContain('modele="epr2"');
    expect(ecran).toContain('modele="epr"');
  });

  it('commerce extérieur par secteur et par partenaire, matières premières', () => {
    const c = moteur.resumeCommerce(e);
    expect(c).toBeTruthy();
    expect(moteur.SECTEURS_COMMERCE).toBeTruthy();
    expect(moteur.PARTENAIRES_COMMERCE).toBeTruthy();
    expect(moteur.resumeMatieres(e)).toBeTruthy();
  });

  it('Rafale, EPR et EPR2 en 3D', () => {
    const pieces = (o) => { let n = 0; o.traverse((x) => { if (x.isMesh) n += 1; }); return n; };
    expect(pieces(construireRafale(THREE))).toBeGreaterThan(20);
    for (const modele of ['epr', 'epr2']) expect(pieces(construireEPR(THREE, { modele })), modele).toBeGreaterThan(30);
  });
});

describe('expérience de jeu', () => {
  const ecrans = readFileSync(new URL('../src/ui/complet.js', import.meta.url), 'utf8');
  it('chaque écran livré est toujours là', () => {
    for (const nom of ['TableauDeBord', 'Budget', 'Fiscalite', 'Reformes', 'Parlement', 'Entreprises', 'Opinion', 'Diplomatie', 'GrandsRendezVous', 'Evenements', 'Menages', 'Journal', 'RevuePresse', 'Sources',
      'FinDePartie', 'Passation', 'Objectifs', 'BilanTour', 'Classements', 'Communication', 'Territoires', 'Armees', 'Dissuasion', 'GroupeAeronaval', 'Securite', 'Geopolitique', 'ProduireEnFrance', 'FondsSouverain',
      'Institutions', 'CommerceExterieur', 'Energie', 'Ressources', 'MesParties', 'EnregistrerPartie', 'CarteEnLigne', 'SignerFeuille', 'Scenes', 'Hangar']) expect(ecrans, nom).toMatch(new RegExp(`\\b${nom}\\b`));
  });

  it('trois pays, jeu jusqu\'en 2050, camps politiques, feuille de route, alternance, carte de France, page d\'Histoire', () => {
    for (const [pays, fichier] of [['france', 'france'], ['allemagne', 'allemagne'], ['etatsUnis', 'etats-unis']]) expect(nouvelle({ pays, donnees: lire(fichier) }).pays, pays).toBe(pays);
    expect(Object.keys(moteur.CAMPS).length).toBeGreaterThan(4);
    for (const f of ['signerFeuilleDeRoute', 'prendreLaReleve', 'passerDansLOpposition', 'etatRegions', 'quitterLePouvoir']) expect(moteur[f], f).toBeTypeOf('function');
    expect(moteur.etatRegions(e).length).toBe(18); // outre-mer compris
  });
});
