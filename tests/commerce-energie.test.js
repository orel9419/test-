/**
 * Énergie et commerce extérieur : l'électricité vendue à l'étranger dans la
 * facture énergétique (volumes du bilan électrique, prix de gros), plafond des
 * interconnexions, chantiers d'EPR2 du programme, et trois réformes pour
 * réduire le déficit commercial.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, resumeCommerce, continuerPartie } from '../src/engine/index.js';
import { electriciteFacture } from '../src/engine/matieres.js';
import { plafondExportations, chantiersEPR2 } from '../src/engine/electricite.js';
import { serviceEPR2 } from '../src/engine/nucleaire.js';
import { REFORMES } from '../src/data/reformes.js';
import { REFORMES_COMMERCE } from '../src/data/reformesCommerce.js';
import { DEPART_ELECTRICITE, INTERCONNEXIONS, gwInterconnexions, apportInterconnexions } from '../src/data/energie.js';
import { FACTURE_BASE } from '../src/data/matieres.js';
import { LIGNES_FICHE } from '../src/data/defis/outils.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (graine = 7) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine, mode: 'intermediaire', calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
/** Joue jusqu'au premier trimestre de l'année donnée (une crise de la dette n'arrête pas la comparaison). */
const jusqua = (annee, premier = {}) => {
  let e = jouerTour(nouvelle(), premier, SANS);
  while (e.trimestre.annee < annee || e.trimestre.t !== 1) {
    if (e.termine) { if (e.issue?.type !== 'defaite') break; e = continuerPartie(e); }
    e = jouerTour(e, {}, SANS);
  }
  return e;
};
const AXES = ['social', 'fiscal', 'retraites', 'travail', 'ecologie', 'europe', 'marche', 'securite', 'rigueur'];
const GROUPES = ['EPR', 'DEM', 'HOR', 'DR', 'UDR', 'RN', 'LIOT', 'SOC', 'ECOS', 'LFI', 'GDR'];
const THEMES = readFileSync(new URL('../src/ui/ecrans/Reformes.jsx', import.meta.url), 'utf8').match(/const THEMES = \{([\s\S]*?)\};/)[1];

describe('Électricité dans la facture énergétique', () => {
  it('calage 2025 : 92,3 TWh vendus 5,5 Md€ au prix spot moyen de 61 €/MWh', () => {
    const d = DEPART_ELECTRICITE.france;
    expect(92.3 * d.valeurExportations * 61 / 1000).toBeCloseTo(5.5, 2);
    // Repli sans bilan électrique : 37 + 13 + 1,3 − 5,5 = 45,8 Md€ (facture de 2025, SDES)
    expect(FACTURE_BASE.petrole.montant + FACTURE_BASE.gaz.montant + FACTURE_BASE.charbon + FACTURE_BASE.electricite).toBeCloseTo(45.8, 1);
  });

  it('au départ : la ligne électricité suit les exportations et le prix de la trajectoire de référence', () => {
    const e = nouvelle();
    const ref = e.electricite.dernier.ref;
    const attendu = -ref.exportations * DEPART_ELECTRICITE.france.valeurExportations * ref.prixGrosAnnuel / 1000;
    expect(electriciteFacture(e)).toBeCloseTo(attendu, 6);
    expect(electriciteFacture(e)).toBeLessThan(0);
    const r = resumeCommerce(e);
    const d = r.energieDetail;
    for (const k of ['petrole', 'gaz', 'charbon', 'electricite']) expect(Number.isFinite(d[k]), k).toBe(true);
    // La facture de départ est la somme de ses postes, et le solde part du rythme de fin 2026
    expect(d.petrole + d.gaz + d.charbon + d.electricite).toBeCloseTo(r.energie, 6);
    expect(r.solde).toBeCloseTo(-88, 0);
    expect(r.energie).toBeGreaterThan(60);
    expect(r.energie).toBeLessThan(78);
    expect(r.apportsEnergie).toEqual({ electricite: 0, fossiles: 0, autres: 0 });
  });

  it('plafond des exportations : projets décidés, puis interconnexions de la réforme', () => {
    const e = nouvelle();
    const d = DEPART_ELECTRICITE.france;
    expect(plafondExportations(e, { an: 2027 })).toBeCloseTo(d.exportMax, 6);
    expect(plafondExportations(e, { an: 2031 })).toBeCloseTo(d.exportMax + 10, 6);
    expect(plafondExportations(e, { an: 2035, exportBonus: 7 })).toBeCloseTo(d.exportMax + 10 + 4 + 7, 6);
    // GW de la réforme : rien avant le délai, tout au terme
    for (const [o, p] of Object.entries(INTERCONNEXIONS)) {
      expect(gwInterconnexions(o, p.debut)).toBe(0);
      expect(gwInterconnexions(o, p.debut + p.duree)).toBeCloseTo(p.gw, 6);
      expect(gwInterconnexions(o, p.debut + p.duree / 2)).toBeCloseTo(p.gw / 2, 6);
    }
    expect(gwInterconnexions('inconnue', 20)).toBe(0);
  });

  it('apport des interconnexions : seulement les TWh qui auraient buté sur le plafond', () => {
    const v = DEPART_ELECTRICITE.france.valeurExportations;
    expect(apportInterconnexions(null)).toEqual({ gw: 0, twh: 0, md: 0 });
    // Plafond atteint : tout le bonus est vendu
    const plein = apportInterconnexions({ gwInterconnexions: 3, bonusTWh: 10.5, twh: 130, plafond: 130, prix: 60 });
    expect(plein.twh).toBeCloseTo(10.5, 6);
    expect(plein.md).toBeCloseTo(10.5 * v * 60 / 1000, 6);
    // Pas de surplus : rien de vendu en plus
    expect(apportInterconnexions({ gwInterconnexions: 3, bonusTWh: 10.5, twh: 100, plafond: 130, prix: 60 }).twh).toBe(0);
    // Entre les deux : une partie
    expect(apportInterconnexions({ gwInterconnexions: 3, bonusTWh: 10.5, twh: 125, plafond: 130, prix: 60 }).twh).toBeCloseTo(5.5, 6);
  });

  it('les échanges sont suivis chaque trimestre : volumes, plafond, électricité perdue faute de débouché', () => {
    const e = jusqua(2034);
    const ech = e.electricite.echanges;
    expect(ech.twh).toBeGreaterThan(80);
    expect(ech.twh).toBeLessThanOrEqual(ech.plafond + 1e-9);
    expect(ech.ecretement).toBeGreaterThanOrEqual(0);
    expect(ech.valeur).toBeCloseTo(ech.twh * DEPART_ELECTRICITE.france.valeurExportations * ech.prix / 1000, 6);
    const r = resumeCommerce(e);
    expect(r.energieDetail.electriciteTWh).toBeCloseTo(ech.twh, 6);
    // L'électricité vendue à l'étranger est cumulée dans l'année (positive : exportations nettes)
    expect(e.commerce.historique.at(-1).electricite).toBeGreaterThan(3);
  });
});

describe('Interconnexions électriques', () => {
  it('plus de lignes : plus d\'électricité vendue quand le plafond est atteint, et un meilleur solde', () => {
    const base = jusqua(2038);
    const avec = jusqua(2038, { reformes: [{ id: 'interconnexions', option: 'doubler' }] });
    expect(avec.electricite.echanges.gwInterconnexions).toBeGreaterThan(4);
    expect(avec.electricite.echanges.plafond).toBeGreaterThan(base.electricite.echanges.plafond + 10);
    expect(avec.electricite.echanges.twh).toBeGreaterThan(base.electricite.echanges.twh + 5);
    expect(avec.electricite.effets.apportReformes).toBeGreaterThan(0.3);
    expect(resumeCommerce(avec).solde).toBeGreaterThan(resumeCommerce(base).solde + 0.3);
    // Marge de sécurité à la pointe d'hiver un peu meilleure
    expect(avec.electricite.dernier.ref.marge).toBeGreaterThan(base.electricite.dernier.ref.marge);
    // Note de la réforme : GW en service et TWh vendus en plus
    const def = REFORMES.find((r) => r.id === 'interconnexions');
    const a = avec.reformes.actives.find((x) => x.id === 'interconnexions');
    expect(def.note(avec, a)).toMatch(/GW nouveaux en service/);
  });

  it('aucun effet sur le bilan électrique tant que la réforme n\'est pas votée', () => {
    const e = jusqua(2033);
    expect(e.electricite.echanges.gwInterconnexions).toBe(0);
    expect(e.electricite.echanges.bonusTWh).toBe(0);
  });
});

describe('Chantiers des EPR2 du programme', () => {
  it('dépenses, emplois et PIB des chantiers du programme voté, distincts des réacteurs lancés un par un', () => {
    const e = jusqua(2034, { reformes: [{ id: 'nucleaire_epr2', option: 'six' }] });
    const nu = e.electricite.nucleaire.effets;
    expect(nu.chantiersProgramme).toBeGreaterThan(0);
    expect(nu.depenseProgramme).toBeGreaterThan(2);
    expect(nu.emploisProgramme).toBeGreaterThan(8000);
    expect(nu.emploisUnParUn).toBe(0);
    expect(nu.emplois).toBeCloseTo(nu.emploisProgramme + nu.emploisUnParUn, 6);
    expect(nu.chocPIB).toBeGreaterThan(0);
    const sans = jusqua(2034).electricite.nucleaire.effets;
    expect(sans.depenseProgramme ?? 0).toBe(0);
  });
});

describe('Réformes pour réduire le déficit commercial', () => {
  it('trois réformes complètes, dans le catalogue, sans doublon', () => {
    expect(REFORMES_COMMERCE.map((r) => r.id)).toEqual(['interconnexions', 'reparation_reconditionnement', 'filiere_bois']);
    const ids = REFORMES.map((r) => r.id);
    for (const r of REFORMES_COMMERCE) {
      expect(ids.filter((x) => x === r.id), r.id).toHaveLength(1);
      expect(THEMES, `${r.id} : thème ${r.categorie}`).toContain(`${r.categorie}:`);
      expect(r.options, r.id).toHaveLength(3);
      expect(r.fiche.map(([l]) => l), r.id).toEqual(LIGNES_FICHE);
      expect(r.sources.length, r.id).toBeGreaterThanOrEqual(4);
      expect(new Set(r.sources.map((s) => s.url)).size, r.id).toBe(r.sources.length);
      for (const s of r.sources) expect(s.url, r.id).toMatch(/^https:\/\//);
      expect(r.chiffrage, r.id).toMatch(/[Hh]ypoth/);
      for (const k of ['pour', 'contre', 'exemples']) expect(r[k].length, `${r.id} ${k}`).toBeGreaterThanOrEqual(2);
      for (const ax of [r.axes, ...Object.values(r.axesParOption ?? {})]) for (const k of Object.keys(ax ?? {})) expect(AXES, `${r.id} : ${k}`).toContain(k);
      for (const o of r.options) {
        expect(r.parametres[o.id], `${r.id}/${o.id}`).toBeDefined();
        const p = r.positionsGroupesParOption[o.id];
        for (const g of GROUPES) expect(Math.abs(p[g]), `${r.id}/${o.id} ${g}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('les options réduisent les importations (réparation, bois) ; la TVA réduite passe par les recettes de TVA', () => {
    const e = jusqua(2030);
    const rep = REFORMES.find((r) => r.id === 'reparation_reconditionnement');
    const bois = REFORMES.find((r) => r.id === 'filiere_bois');
    for (const [def, o] of [[rep, 'tva_reparation'], [rep, 'cheque_reparation'], [rep, 'duree_de_vie'], [bois, 'scieries'], [bois, 'construction'], [bois, 'filiere']]) {
      const fx = def.effets(e, o, 40, { pilotage: {} });
      expect(fx.importations, `${def.id}/${o}`).toBeLessThan(0);
      expect(fx.chocDemande ?? 0, `${def.id}/${o}`).toBeGreaterThan(0);
    }
    expect(rep.effets(e, 'tva_reparation', 8, {}).recettes.tva).toBeLessThan(-0.3);
    // Rien avant l'entrée en vigueur des bénéfices (durée de vie : quelques années)
    expect(Math.abs(rep.effets(e, 'duree_de_vie', 0, {}).importations ?? 0)).toBe(0);
  });

  it('chaque réforme améliore le solde commercial au bout de dix ans', () => {
    const reference = jusqua(2038);
    expect(reference.trimestre).toEqual({ annee: 2038, t: 1 });
    const base = resumeCommerce(reference).solde;
    for (const [id, option] of [['reparation_reconditionnement', 'duree_de_vie'], ['filiere_bois', 'filiere'], ['interconnexions', 'accelerer']]) {
      const avec = resumeCommerce(jusqua(2038, { reformes: [{ id, option }] })).solde;
      expect(avec - base, `${id}/${option}`).toBeGreaterThan(0.3);
      expect(avec - base, `${id}/${option}`).toBeLessThan(3);
    }
  });
});

describe('Journal de l\'énergie : chantiers, raccordements, électricité sans débouché', () => {
  it('un retard de chantier ne décale que les EPR2 pas encore raccordés', () => {
    const aleas = { retardEPR2: 2, retardsEPR2: [{ an: 2030, retard: 1 }, { an: 2039.5, retard: 1 }] };
    // Raccordé en 2039 (après le premier retard) : le second retard, survenu ensuite, ne le touche pas
    expect(serviceEPR2({ service: 2038 }, aleas)).toBe(2039);
    // Encore en chantier lors des deux retards : décalé deux fois
    expect(serviceEPR2({ service: 2041 }, aleas)).toBe(2043);
    // Parties enregistrées avant le détail des retards : le total s'applique à tous, comme avant
    expect(serviceEPR2({ service: 2038 }, { retardEPR2: 2 })).toBe(2040);
    expect(serviceEPR2({ service: 2038 }, {})).toBe(2038);
  });

  it('programme voté : premier béton et raccordement de chaque EPR2 annoncés une fois ; alerte de surproduction espacée', () => {
    const OPT = { evenementsActifs: true, forcerReformes: true };
    let e = jouerTour(nouvelle(), { reformes: [{ id: 'nucleaire_epr2', option: 'six' }, { id: 'prolongation_nucleaire', option: 'production_400' }] }, OPT);
    while (e.trimestre.annee < 2047 && e.tour <= e.nbTours) {
      e = jouerTour(e, {}, OPT);
      if (e.termine && e.issue?.type === 'defaite') e = continuerPartie(e);
      if (e.termine) break;
    }
    const lignes = e.journal.filter((j) => j.type === 'energie');
    const beton = lignes.filter((j) => /^Premier béton de l'EPR2 de .* du programme\)/.test(j.texte));
    const raccordes = lignes.filter((j) => /^EPR2 raccordé au réseau à /.test(j.texte));
    expect(beton).toHaveLength(6);
    expect(raccordes.length).toBeGreaterThanOrEqual(4);
    expect(new Set(raccordes.map((j) => j.texte.match(/le (\d+)/)[1])).size).toBe(raccordes.length);
    // Chaque raccordement correspond à un réacteur en service dans le bilan (aucun ne redevient un chantier)
    const enService = chantiersEPR2(e).filter((u) => u.statut === 'service');
    expect(enService.length).toBeGreaterThanOrEqual(raccordes.length);
    // Alerte « trop d'électricité » : au plus une tous les deux ans (8 trimestres)
    const alertes = lignes.filter((j) => /^Trop d'électricité/.test(j.texte)).map((j) => j.tour);
    expect(alertes.length).toBeGreaterThan(0);
    for (let i = 1; i < alertes.length; i++) expect(alertes[i] - alertes[i - 1]).toBeGreaterThanOrEqual(8);
  }, 60000);
});
