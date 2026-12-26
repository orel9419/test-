/**
 * Commerce extérieur de biens (France) : exportations, importations,
 * facture énergétique et solde, année après année.
 *
 * Point de départ (sourcé) : en 2025, 614,7 Md€ d'exportations, un solde de
 * −69,2 Md€ (Douanes) et une facture énergétique de 45,8 Md€ (SDES). Fin
 * 2026, la guerre en Iran renchérit l'énergie : le déficit mensuel atteint
 * 7,7 Md€ en octobre (Douanes), soit un rythme annuel proche de −88 Md€.
 *
 * Mécanique (hypothèses de jeu) :
 *  - exportations hors énergie : suivent la demande mondiale (2,8 % par an
 *    en moyenne dans le jeu) et les prix français, moins une érosion des
 *    parts de marché (0,9 % par an : la France en perd depuis le début des
 *    années 2000, plus lentement depuis 2010), plus les gains de
 *    compétitivité des réformes (clé « exportations », en %) et de la part
 *    de l'industrie ;
 *  - importations hors énergie : suivent l'activité intérieure (élasticité
 *    de 1,8 : entre 2000 et 2019, les importations ont crû deux à deux fois
 *    et demie plus vite que le PIB ; un peu moins à l'avenir) et les prix,
 *    moins la production rapatriée (clé « importations », en %). Sans
 *    décision nouvelle, le solde reste ainsi à peu près stable en volume ;
 *  - facture énergétique : pétrole, gaz et charbon suivent les prix mondiaux
 *    (module Ressources) et le volume de fossiles consommés (qui baisse avec
 *    les émissions) ; l'électricité exportée vient en déduction, au prix de
 *    gros (5,5 Md€ pour 92,3 TWh en 2025, SDES) : ses volumes sortent du bilan
 *    électrique (parc nucléaire, renouvelables, consommation, plafond des
 *    interconnexions). S'y ajoutent les gains des décisions énergétiques
 *    (clé « soldeEnergie », en Md€) ;
 *  - chaque point de PIB gagné par l'industrie relève les exportations de
 *    2,5 % et réduit les importations hors énergie de 1,5 %.
 *
 * Les effets de ces flux sur la croissance passent par les réformes
 * elles-mêmes (demande, PIB potentiel) : ce module tient la comptabilité.
 */
import { libelleTrimestre } from './calendrier.js';
import { grandNombre } from './accord.js';
import { factureEnergieBrute, detailFactureEnergieBrute, electriciteFacture, indicesPetroleGaz } from './matieres.js';
import { FACTURE_BASE } from '../data/matieres.js';
import { initialiserDetail, majDetail, enregistrerPrixVolumes, resumeDetail } from './commerceDetail.js';

/** Soldes annuels réels de la balance des biens (Md€, Douanes et Trésor ; 2026 : douze mois à fin octobre). */
export const HISTORIQUE_COMMERCE = [
  { annee: 2019, solde: -58.0, source: 'Douanes (2024 inférieure de 23 Md€ à 2019)' },
  { annee: 2020, solde: -65.2, source: 'Douanes' },
  { annee: 2021, solde: -84.7, source: 'Douanes' },
  { annee: 2022, solde: -162.6, energie: 127, source: 'Douanes (record) ; facture énergétique : SDES' },
  { annee: 2023, solde: -98.4, source: 'Trésor, rapport 2026' },
  { annee: 2024, solde: -79.3, exportations: 598.3, energie: 57.8, electricite: 5.2, source: 'Trésor ; SDES' },
  { annee: 2025, solde: -69.2, exportations: 614.7, energie: 45.8, electricite: 5.5, source: 'Douanes (bilan du 9 février 2026) ; SDES' },
  { annee: 2026, solde: -69.0, provisoire: true, source: 'Douanes : douze mois à fin octobre 2026' },
];

/** Calibrage du départ (fin 2026, flux annuels en Md€). */
export const COMMERCE_DEPART = {
  /** Facture énergétique de 2025, aux prix d'avant la guerre (indice de l'énergie ≈ 100). */
  factureEnergie2025: 45.8,
  /** Part de la hausse des prix mondiaux répercutée sur la facture (contrats, nucléaire, électricité exportée). */
  repercussionEnergie: 0.55,
  /** Exportations hors énergie au départ (2025 : 614,7 Md€ dont une vingtaine de milliards de produits énergétiques). */
  exportations: 600,
  /** Solde visé au départ : rythme annuel de septembre-octobre 2026 (−7,1 et −7,7 Md€ par mois). */
  solde: -88,
  elasticiteImportations: 1.8,
  /** Érosion tendancielle des parts de marché à l'exportation, par an (hypothèse de jeu). */
  erosionPartsDeMarche: 0.009,
  exportsParPointIndustrie: 0.025,
  importsParPointIndustrie: -0.015,
};
const C = COMMERCE_DEPART;

// Avec le module Ressources : facture décomposée en pétrole (Brent) et gaz (TTF), plus le charbon et le solde électrique
const factureBrute = (e) => (e.matieres ? factureEnergieBrute(e) : C.factureEnergie2025 * (1 + C.repercussionEnergie * ((e.monde?.energie ?? 100) * (e.international?.facteurEnergie ?? 1) / 100 - 1)));

/**
 * Facture par poste (Md€ par an, avant les volumes) : les fossiles (pétrole, gaz, charbon) suivent les volumes
 * consommés ; l'électricité suit les exportations nettes de la trajectoire de référence (module électrique).
 */
function detailBrut(e) {
  if (e.matieres) return detailFactureEnergieBrute(e);
  // Partie sans module Ressources : une seule ligne « fossiles », calée sur 2025 hors électricité
  return { petrole: factureBrute(e) - FACTURE_BASE.electricite, gaz: 0, charbon: 0, electricite: electriciteFacture(e) };
}

/** État initial (France uniquement). */
export function initialiserCommerce(e) {
  if (e.pays !== 'france') return null;
  const energie = factureBrute(e);
  const fb = detailBrut(e);
  const importations = C.exportations - energie - C.solde;
  return {
    exportations0: C.exportations, importations0: importations,
    prix0: e.macro.niveauPrix, pib0: e.macro.pibReel, demande0: e.monde?.demandeMondiale ?? 100,
    emissions0: e.climat?.emissions ?? 1,
    exportations: C.exportations, importations, energie, solde: C.solde,
    // Facture par poste au départ (Md€ par an ; électricité négative = vendue à l'étranger)
    energieDetail: {
      petrole: fb.petrole, gaz: fb.gaz, charbon: fb.charbon, electricite: fb.electricite,
      electriciteTWh: e.electricite?.dernier?.reel?.exportations ?? null, stocks: 0, autres: 0,
    },
    apportsEnergie: { electricite: 0, fossiles: 0, autres: 0 },
    annee: null,             // cumul de l'année civile en cours (à partir de 2027)
    historique: [],          // années simulées complètes
    detail: initialiserDetail(e), // secteurs, partenaires, politique commerciale (commerceDetail.js)
  };
}

/**
 * Mise à jour trimestrielle.
 * @param {object} e état
 * @param {object} effets effets agrégés des réformes { exportations (%), importations (%), soldeEnergie (Md€) },
 *   et du module Ressources { importationsMd : uranium, métaux et leurs stocks ; energieMd : stocks de pétrole et de gaz (Md€ par an) }
 * @param {number} gainIndustrie points de PIB gagnés par l'industrie depuis le départ
 */
export function majCommerce(e, effets = {}, gainIndustrie = 0, decision = null) {
  const c = e.commerce;
  if (!c) return;
  const prix = e.macro.niveauPrix / c.prix0;
  const demande = (e.monde?.demandeMondiale ?? 100) / c.demande0;
  const activite = e.macro.pibReel / c.pib0;
  const gainExport = (effets.exportations ?? 0) / 100 + C.exportsParPointIndustrie * gainIndustrie;
  const gainImport = (effets.importations ?? 0) / 100 + C.importsParPointIndustrie * gainIndustrie;
  const annees = Math.max(0, e.tour - 1) / 4;
  const x0 = c.exportations0 * demande * prix * (1 - C.erosionPartsDeMarche) ** annees;
  const m0 = c.importations0 * activite ** C.elasticiteImportations * prix;
  // Moins d'émissions, c'est moins de pétrole et de gaz importés ; l'électricité, elle, suit le bilan électrique
  const volumeFossiles = Math.max(0.2, (e.climat?.emissions ?? c.emissions0) / c.emissions0);
  const fb = detailBrut(e);
  const fossilesBruts = fb.petrole + fb.gaz + fb.charbon;
  const facture = fossilesBruts * volumeFossiles + fb.electricite + (effets.energieMd ?? 0);
  const soldeEnergie = effets.soldeEnergie ?? 0;
  c.energie = Math.max(0, facture - soldeEnergie);
  // Électricité : écart de votre trajectoire (onglet Énergie) et apport des réformes (EPR2 du programme, interconnexions…)
  const ef = e.electricite?.effets ?? {};
  const ecartElectrique = ef.soldeEnergie ?? 0;
  // dont électricité vendue (volumes et prix) et combustible des centrales (gaz et charbon brûlés en plus ou en moins)
  const ecartVentes = ef.soldeExportations ?? ecartElectrique;
  const ecartCentrales = ecartElectrique - ecartVentes;
  const reformesElectriques = ef.apportReformes ?? 0;
  // Pétrole et gaz évités : émissions évitées par vos décisions (électrification, réformes) converties en volumes importés
  const evitees = e.effetsDurables?.emissionsEvitees ?? 0;
  const volumeSans = Math.max(0.2, ((e.climat?.emissions ?? c.emissions0) + evitees) / c.emissions0);
  const fossilesEvites = fossilesBruts * (volumeSans - volumeFossiles);
  // Détail de la facture du trimestre (rythme annuel) : ce que paient le pays et ce que rapporte l'électricité exportée
  c.energieDetail = {
    petrole: fb.petrole * volumeFossiles, gaz: fb.gaz * volumeFossiles - ecartCentrales, charbon: fb.charbon * volumeFossiles,
    electricite: fb.electricite - ecartVentes,
    electriciteTWh: e.electricite?.dernier?.reel?.exportations ?? null,
    stocks: effets.energieMd ?? 0,
    autres: -(soldeEnergie - ecartElectrique),
  };
  // Détail par secteur et par partenaire (France) : chocs, politique commerciale, compétitivité-prix
  const detail = majDetail(e, { exportations: x0 * (1 + gainExport), importations: m0 * Math.max(0.5, 1 + gainImport) }, decision);
  c.exportations = detail.exportations;
  c.importations = detail.importations + (effets.importationsMd ?? 0);
  // Uranium et métaux critiques : écart de facture avec le départ (prix, stocks), compté hors du détail par secteur
  c.importationsMatieres = effets.importationsMd ?? 0;
  c.solde = c.exportations - c.importations - c.energie;
  // Ce que les décisions apportent au solde (Md€ par an, positif = amélioration)
  c.apports = {
    exportations: x0 * (effets.exportations ?? 0) / 100,
    importations: -m0 * (effets.importations ?? 0) / 100,
    energie: facture - c.energie + reformesElectriques + fossilesEvites,
    industrie: gainIndustrie * (x0 * C.exportsParPointIndustrie - m0 * C.importsParPointIndustrie),
  };
  // Décomposition de l'apport énergétique : électricité (exportations), pétrole et gaz évités, autres réformes
  c.apportsEnergie = { electricite: ecartVentes + reformesElectriques, fossiles: fossilesEvites + ecartCentrales, autres: facture - c.energie - ecartElectrique };
  // Prix et volumes échangés (base 100 au départ)
  if (c.detail) {
    const ind = e.matieres ? indicesPetroleGaz(e) : null;
    const prixEnergie = (ind ? 0.7 * ind.petrole + 0.3 * ind.gaz : (e.monde?.energie ?? 100) / 100) * (e.international?.facteurEnergie ?? 1);
    enregistrerPrixVolumes(e, { prixImportations: detail.prixImportations, prixEnergie, volumeEnergie: volumeFossiles });
  }

  // Cumul par année civile, à partir de la première année complète simulée
  const { annee, t } = e.trimestre;
  if (!c.annee && t === 1) c.annee = { annee, exportations: 0, importations: 0, energie: 0, solde: 0, electricite: 0, trimestres: 0 };
  if (c.annee) {
    for (const k of ['exportations', 'importations', 'energie', 'solde']) c.annee[k] += c[k] / 4;
    // Électricité vendue à l'étranger (Md€, positif = exportations nettes)
    c.annee.electricite = (c.annee.electricite ?? 0) - (c.energieDetail?.electricite ?? 0) / 4;
    c.annee.trimestres += 1;
    if (t === 4) {
      c.historique.push({ ...c.annee });
      e.journal?.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'info', texte: `Commerce extérieur ${annee} : solde de ${c.annee.solde >= 0 ? '+' : '−'}${Math.abs(c.annee.solde).toFixed(1).replace('.', ',')} Md€ (exportations ${grandNombre(c.annee.exportations)} Md€, facture énergétique ${c.annee.energie.toFixed(0)} Md€, dont ${c.annee.electricite >= 0 ? `${c.annee.electricite.toFixed(1).replace('.', ',')} Md€ d'électricité vendue à l'étranger` : `${(-c.annee.electricite).toFixed(1).replace('.', ',')} Md€ d'électricité achetée à l'étranger`}).` });
      c.annee = { annee: annee + 1, exportations: 0, importations: 0, energie: 0, solde: 0, electricite: 0, trimestres: 0 };
    }
  }
}

/** Série annuelle complète : années réelles, puis années simulées. */
export function serieCommerce(e) {
  const c = e.commerce;
  const reel = HISTORIQUE_COMMERCE.map((h) => ({ ...h, reel: true }));
  return c ? [...reel, ...c.historique.map((h) => ({ ...h, reel: false }))] : reel;
}

/** Résumé pour l'interface : flux du trimestre (rythme annuel), apports des décisions, série annuelle. */
export function resumeCommerce(e) {
  const c = e.commerce;
  if (!c) return null;
  const apports = c.apports ?? { exportations: 0, importations: 0, energie: 0, industrie: 0 };
  return {
    exportations: c.exportations, importations: c.importations, energie: c.energie, solde: c.solde,
    energieDetail: c.energieDetail ?? null,
    apportsEnergie: c.apportsEnergie ?? { electricite: 0, fossiles: 0, autres: 0 },
    // Taux de couverture : exportations / importations totales (100 % = équilibre)
    couverture: (c.exportations / (c.importations + c.energie)) * 100,
    soldePIB: (c.solde / e.macro.pibNominal) * 100,
    apports, apportTotal: apports.exportations + apports.importations + apports.energie + apports.industrie,
    anneeEnCours: c.annee && c.annee.trimestres > 0 ? { ...c.annee } : null,
    serie: serieCommerce(e),
    depart: C.solde,
    detail: resumeDetail(e),
  };
}
