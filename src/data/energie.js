/**
 * Électricité : parc nucléaire français réacteur par réacteur, mix électrique
 * de départ des trois pays, objectifs publics, sources.
 *
 * Règle : les chiffres sourcés sont signalés par leur source ; tout le reste
 * (facteurs de charge, coûts, rythmes de référence, probabilités) est une
 * hypothèse de jeu, à lire comme un ordre de grandeur.
 */

// ======================================================================
// PARC NUCLÉAIRE FRANÇAIS
// ======================================================================
/**
 * Sites et tranches : [tranche, puissance nette (MWe), année du premier
 * couplage au réseau, palier si différent de celui du site].
 * Années recoupées avec la base de réacteurs de la World Nuclear Association
 * et les tableaux de l'ASNR (les dates de mise en service commerciale sont
 * parfois plus tardives de quelques mois). Puissances nettes arrondies.
 * « Fleuve » : refroidissement en rivière (sensible aux canicules) ; sinon mer ou estuaire.
 */
export const SITES_NUCLEAIRES = [
  { id: 'bugey', nom: 'Bugey', region: 'Auvergne-Rhône-Alpes', eau: 'Rhône', fleuve: true, sud: true, palier: 'CP0', tranches: [[2, 910, 1978], [3, 910, 1978], [4, 880, 1979], [5, 880, 1979]] },
  { id: 'tricastin', nom: 'Tricastin', region: 'Auvergne-Rhône-Alpes', eau: 'Rhône', fleuve: true, sud: true, palier: 'CPY', tranches: [[1, 915, 1980], [2, 915, 1980], [3, 915, 1981], [4, 915, 1981]] },
  { id: 'gravelines', nom: 'Gravelines', region: 'Hauts-de-France', eau: 'mer du Nord', palier: 'CPY', tranches: [[1, 910, 1980], [2, 910, 1980], [3, 910, 1980], [4, 910, 1981], [5, 910, 1984], [6, 910, 1985]] },
  { id: 'dampierre', nom: 'Dampierre', region: 'Centre-Val de Loire', eau: 'Loire', fleuve: true, palier: 'CPY', tranches: [[1, 890, 1980], [2, 890, 1980], [3, 890, 1981], [4, 890, 1981]] },
  { id: 'blayais', nom: 'Le Blayais', region: 'Nouvelle-Aquitaine', eau: 'estuaire de la Gironde', sud: true, palier: 'CPY', tranches: [[1, 910, 1981], [2, 910, 1982], [3, 910, 1983], [4, 910, 1983]] },
  { id: 'saint_laurent', nom: 'Saint-Laurent', region: 'Centre-Val de Loire', eau: 'Loire', fleuve: true, palier: 'CPY', tranches: [['B1', 915, 1981], ['B2', 915, 1981]] },
  { id: 'chinon', nom: 'Chinon', region: 'Centre-Val de Loire', eau: 'Loire', fleuve: true, palier: 'CPY', tranches: [['B1', 905, 1982], ['B2', 905, 1983], ['B3', 905, 1986], ['B4', 905, 1987]] },
  { id: 'cruas', nom: 'Cruas', region: 'Auvergne-Rhône-Alpes', eau: 'Rhône', fleuve: true, sud: true, palier: 'CPY', tranches: [[1, 915, 1983], [2, 915, 1984], [3, 915, 1984], [4, 915, 1984]] },
  { id: 'paluel', nom: 'Paluel', region: 'Normandie', eau: 'Manche', palier: 'P4', tranches: [[1, 1330, 1984], [2, 1330, 1984], [3, 1330, 1985], [4, 1330, 1986]] },
  { id: 'saint_alban', nom: 'Saint-Alban', region: 'Auvergne-Rhône-Alpes', eau: 'Rhône', fleuve: true, sud: true, palier: 'P4', tranches: [[1, 1335, 1985], [2, 1335, 1986]] },
  { id: 'flamanville', nom: 'Flamanville', region: 'Normandie', eau: 'Manche', palier: 'P4', tranches: [[1, 1330, 1985], [2, 1330, 1986], [3, 1600, 2024, 'EPR']] },
  { id: 'cattenom', nom: 'Cattenom', region: 'Grand Est', eau: 'Moselle', fleuve: true, palier: 'P4p', tranches: [[1, 1300, 1986], [2, 1300, 1987], [3, 1300, 1990], [4, 1300, 1991]] },
  { id: 'belleville', nom: 'Belleville', region: 'Centre-Val de Loire', eau: 'Loire', fleuve: true, palier: 'P4p', tranches: [[1, 1310, 1987], [2, 1310, 1988]] },
  { id: 'nogent', nom: 'Nogent', region: 'Grand Est', eau: 'Seine', fleuve: true, palier: 'P4p', tranches: [[1, 1310, 1987], [2, 1310, 1988]] },
  { id: 'penly', nom: 'Penly', region: 'Normandie', eau: 'Manche', palier: 'P4p', tranches: [[1, 1330, 1990], [2, 1330, 1992]] },
  { id: 'golfech', nom: 'Golfech', region: 'Occitanie', eau: 'Garonne', fleuve: true, sud: true, palier: 'P4p', tranches: [[1, 1310, 1990], [2, 1310, 1993]] },
  { id: 'chooz', nom: 'Chooz', region: 'Grand Est', eau: 'Meuse', fleuve: true, palier: 'N4', tranches: [['B1', 1500, 1996], ['B2', 1500, 1997]] },
  { id: 'civaux', nom: 'Civaux', region: 'Nouvelle-Aquitaine', eau: 'Vienne', fleuve: true, palier: 'N4', tranches: [[1, 1495, 1997], [2, 1495, 1999]] },
];

/** Paliers techniques : réacteurs de même conception (un défaut peut les toucher tous). */
export const PALIERS = {
  CP0: { nom: '900 MWe (CP0)', court: '900 MW', hausse: 0 },
  CPY: { nom: '900 MWe (CPY)', court: '900 MW', hausse: 0 },
  P4: { nom: '1 300 MWe (P4)', court: '1 300 MW', hausse: 0.03 },
  P4p: { nom: '1 300 MWe (P\'4)', court: '1 300 MW', hausse: 0.03 },
  N4: { nom: '1 450 MWe (N4)', court: '1 450 MW', hausse: 0.03 },
  EPR: { nom: 'EPR (Flamanville 3)', court: 'EPR', hausse: 0 },
  EPR2: { nom: 'EPR2', court: 'EPR2', hausse: 0 },
};

/** Les 57 réacteurs en service fin 2026 (identifiant, site, puissance, année de couplage). */
export const REACTEURS_FRANCE = SITES_NUCLEAIRES.flatMap((s) => s.tranches.map(([t, mw, annee, palier]) => ({
  id: `${s.id}-${String(t).toLowerCase()}`,
  site: s.id,
  nom: `${s.nom} ${t}`,
  palier: palier ?? s.palier,
  mw,
  annee,
  fleuve: !!s.fleuve,
  sud: !!s.sud,
})));

/**
 * Programme EPR2 (1 670 MWe chacun). Phase 1 : décision finale d'investissement
 * d'EDF le 10 décembre 2026 (Penly, Gravelines, Bugey), sous réserve de l'aval
 * européen sur les aides d'État et du vote d'une garantie publique ; premier
 * béton de Penly visé en mars 2029, première mise en service en 2038, puis un
 * réacteur tous les 12 à 18 mois. Phase 2 : huit réacteurs annoncés au conseil
 * de politique nucléaire du 8 décembre 2026 (Chinon, Nogent-sur-Seine,
 * Creys-Mépieu, Le Blayais), décision d'investissement visée en 2030.
 */
export const EPR2 = {
  mw: 1670,
  phase1: [['Penly', 'penly'], ['Penly', 'penly'], ['Gravelines', 'gravelines'], ['Gravelines', 'gravelines'], ['Bugey', 'bugey'], ['Bugey', 'bugey']],
  phase2: [['Chinon', 'chinon'], ['Chinon', 'chinon'], ['Nogent', 'nogent'], ['Nogent', 'nogent'], ['Creys-Mépieu', 'creys'], ['Creys-Mépieu', 'creys'], ['Le Blayais', 'blayais'], ['Le Blayais', 'blayais']],
  premierBeton: 2029.2,   // mars 2029 (EDF)
  dureeChantier: 9,       // premier béton → mise en service (Penly 1 : 2029 → 2038)
  ecart: 1.1,             // années entre deux mises en service (EDF : 12 à 18 mois)
  decisionPhase2: 2030,   // décision d'investissement visée par EDF
};

// ======================================================================
// MIX DE DÉPART (fin 2026)
// ======================================================================
/**
 * Filières affichées, dans l'ordre des graphiques. « pilotable » : produit à
 * la demande ; « fossile » : émet du CO2.
 */
export const FILIERES = {
  nucleaire: { nom: 'Nucléaire', couleur: '#d4a017', pilotable: true },
  hydraulique: { nom: 'Hydraulique', couleur: '#2f7fc1', pilotable: true },
  eolienTerrestre: { nom: 'Éolien terrestre', couleur: '#5aa469' },
  eolienMer: { nom: 'Éolien en mer', couleur: '#2a9d8f' },
  solaire: { nom: 'Solaire', couleur: '#f4a259' },
  bioenergies: { nom: 'Bioénergies', couleur: '#8a9a5b', pilotable: true },
  gaz: { nom: 'Gaz', couleur: '#9c6ade', pilotable: true, fossile: true },
  charbon: { nom: 'Charbon et lignite', couleur: '#6b5e57', pilotable: true, fossile: true },
};

/**
 * Données de départ par pays.
 * - production2025 : TWh (bilans 2025, voir sources) ;
 * - capacites : GW en fin 2026 (fin 2025 sourcée + estimation de 2026, hypothèse de jeu) ;
 * - facteurs : facteurs de charge calibrés sur 2025 (hypothèse de jeu) ;
 * - rythmes : GW ajoutés par an dans la trajectoire de référence (politique en vigueur) ;
 * - population : millions d'habitants (instituts statistiques).
 */
export const DEPART_ELECTRICITE = {
  france: {
    population: 69.1,
    production2025: { nucleaire: 373, hydraulique: 62.4, eolien: 49.6, solaire: 32.9, bioenergies: 10.9, fossile: 18.7, total: 547.5 },
    consommation2025: 451.2,
    exportations2025: 92.3,
    intensite2025: 19.6,
    capacites: { hydraulique: 25.7, eolienTerrestre: 25.1, eolienMer: 2.5, solaire: 35.4, bioenergies: 2.2, gaz: 13.0, charbon: 1.8, batteries: 2.2 },
    facteurs: { hydraulique: 63 / (25.7 * 8.76), eolienTerrestre: 0.215, eolienMer: 0.33, solaire: 0.122, bioenergies: 10.9 / (2.2 * 8.76) },
    // electrification : TWh de consommation électrique ajoutés chaque année (pompes à chaleur, véhicules, industrie)
    rythmes: { solaire: 3.5, eolienTerrestre: 1.5, eolienMer: 0.4, batteries: 0.5, electrification: 4 },
    // Bornes des curseurs (GW par an ; TWh par an pour l'électrification)
    bornes: { solaire: [0, 10], eolienTerrestre: [0, 4], eolienMer: [0, 4], batteries: [0, 4], electrification: [0, 16] },
    // Mix énergétique final (part de chaque énergie dans la consommation finale, ordre de grandeur ; RTE : 60 % de fossiles)
    energieFinale: { total: 1500, electricite: 27, fossiles: 60, autres: 13 },
    // Prix d'exercice des contrats de soutien (€/MWh, hypothèses de jeu proches des derniers appels d'offres)
    soutien: { solaire: 85, eolienTerrestre: 87, eolienMer: 115 },
    prixGros2025: 61,          // €/MWh, moyenne spot 2025 (RTE, CRE)
    tarif: 0.199,              // €/kWh TTC, tarif réglementé option base (0,1940 € en février 2026, +2,6 % en août)
    seuilVNU: 78,              // €/MWh : au-delà, une partie des revenus du nucléaire historique revient aux consommateurs (hypothèse)
    exportMax: 105,            // TWh par an : capacité d'échange aux frontières (hypothèse de jeu)
    // Électricité dans la balance commerciale : 5,5 Md€ de solde exportateur pour 92,3 TWh en 2025 (SDES), soit
    // environ 60 € par MWh exporté pour un prix spot moyen de 61 €/MWh : la valeur d'un MWh exporté suit le prix de gros
    soldeElectrique2025: 5.5,  // Md€
    valeurExportations: 5.5 / (92.3 * 61 / 1000),
    pointe: 96,                // GW : pointe de consommation lors d'un froid décennal (hypothèse de jeu)
    partElecEnergieMenages: 0.35, // part de l'électricité dans les dépenses d'énergie des ménages (ordre de grandeur)
  },
  allemagne: {
    population: 83.5,
    production2025: { eolienTerrestre: 106, eolienMer: 26.1, solaire: 87, hydraulique: 17.8, bioenergies: 36, lignite: 67.2, houille: 26.7, gaz: 55, autres: 10 },
    importationsNettes2025: 21.9,
    // Point de départ : l'année 2025 (dernière année complète publiée), capacités de fin 2025 en ordre de grandeur
    capacites: { nucleaire: 0, hydraulique: 5.9, eolienTerrestre: 68.1, eolienMer: 9.7, solaire: 115, bioenergies: 9, gaz: 36, charbon: 27, batteries: 3 },
    facteurs: { hydraulique: 17.8 / (5.9 * 8.76), eolienTerrestre: 106 / (68.1 * 8.76), eolienMer: 26.1 / (9.7 * 8.76), solaire: 87 / (115 * 8.76), bioenergies: 36 / (9 * 8.76) },
    rythmes: { solaire: 15, eolienTerrestre: 5, eolienMer: 1.5, batteries: 3, electrification: 3 },
    bornes: { solaire: [0, 30], eolienTerrestre: [0, 12], eolienMer: [0, 5], batteries: [0, 8], electrification: [0, 20] },
    energieFinale: { total: 2400, electricite: 20, fossiles: 70, autres: 10 },
    soutien: { solaire: 55, eolienTerrestre: 72, eolienMer: 85 },
    prixGrosDepart: 110,       // €/MWh pendant la crise du gaz de 2026 (ordre de grandeur, hypothèse de jeu)
    pointe: 82,
    partElecEnergieMenages: 0.3,
  },
  etatsUnis: {
    population: 341.8,
    production2025: { gaz: 1810, nucleaire: 790, charbon: 750, eolien: 485, solaire: 310, hydraulique: 250, bioenergies: 35, total: 4430 },
    // Point de départ : l'année 2025 ; capacités en ordre de grandeur (hypothèses de jeu, sauf le nucléaire)
    capacites: { nucleaire: 97, hydraulique: 80, eolienTerrestre: 155, eolienMer: 0.2, solaire: 150, bioenergies: 6, gaz: 510, charbon: 165, batteries: 45 },
    facteurs: { nucleaire: 790 / (97 * 8.76), hydraulique: 250 / (80 * 8.76), eolienTerrestre: 485 / (155 * 8.76), eolienMer: 0.4, solaire: 310 / (150 * 8.76), bioenergies: 35 / (6 * 8.76) },
    rythmes: { solaire: 25, eolienTerrestre: 6, eolienMer: 0.5, batteries: 15, electrification: 20 },
    bornes: { solaire: [0, 60], eolienTerrestre: [0, 20], eolienMer: [0, 4], batteries: [0, 40], electrification: [0, 60] },
    energieFinale: { total: 18500, electricite: 22, fossiles: 72, autres: 6 },
    pointe: 760,
    partElecEnergieMenages: 0.3,
    // Redémarrages annoncés (World Nuclear Association) : [nom, GW, année visée, hypothèse de jeu]
    redemarrages: [['Palisades (Michigan)', 0.8, 2027], ['Crane, ex-Three Mile Island 1 (Pennsylvanie)', 0.835, 2028], ['Duane Arnold (Iowa)', 0.6, 2029]],
  },
};

/**
 * Objectifs de la programmation pluriannuelle de l'énergie (PPE3, décret
 * n° 2026-76 du 12 février 2026) pour comparer la trajectoire du joueur.
 */
export const OBJECTIFS_PPE3 = [
  { filiere: 'nucleaire', annee: 2030, min: 380, max: 420, unite: 'TWh', texte: 'Production nucléaire de 380 à 420 TWh en 2030' },
  { filiere: 'solaire', annee: 2030, min: 48, max: 48, unite: 'GW', texte: '48 GW de solaire en 2030' },
  { filiere: 'solaire', annee: 2035, min: 55, max: 80, unite: 'GW', texte: '55 à 80 GW de solaire en 2035' },
  { filiere: 'eolienTerrestre', annee: 2030, min: 31, max: 31, unite: 'GW', texte: '31 GW d\'éolien terrestre en 2030' },
  { filiere: 'eolienTerrestre', annee: 2035, min: 35, max: 40, unite: 'GW', texte: '35 à 40 GW d\'éolien terrestre en 2035' },
  { filiere: 'eolienMer', annee: 2035, min: 15, max: 15, unite: 'GW', texte: '15 GW d\'éolien en mer raccordés en 2035' },
];

/**
 * Réforme « Interconnexions électriques » : lignes nouvelles au-delà des projets déjà décidés (golfe de Gascogne,
 * mer Celtique, comptés dans la trajectoire de référence). Hypothèses de jeu :
 * - gw : capacité d'échange ajoutée ; debut et duree : années entre l'entrée en vigueur et la première ligne, puis
 *   jusqu'à la dernière (études, débat public, autorisations, chantiers : sept à dix ans pour une ligne) ;
 * - twhParGW : exportations possibles en plus chaque année par GW (lignes utilisées à l'export environ 40 % du temps) ;
 * - margeParGW : GW d'importations mobilisables à la pointe d'hiver (les voisins ont aussi froid) ;
 * - coutParGW : Md€ de 2026 payés par RTE (tarif de réseau) et les fonds européens, en partie remboursés par les
 *   recettes de congestion ; ce n'est pas une dépense de l'État.
 */
export const INTERCONNEXIONS = {
  securiser: { gw: 1.5, debut: 2, duree: 3, twhParGW: 3.5, margeParGW: 0.5, coutParGW: 0.9 },
  accelerer: { gw: 3, debut: 3, duree: 5, twhParGW: 3.5, margeParGW: 0.5, coutParGW: 1 },
  doubler: { gw: 8, debut: 4, duree: 9, twhParGW: 3.5, margeParGW: 0.5, coutParGW: 1.1 },
};
/** GW d'interconnexion ajoutés par la réforme, à un âge donné (années depuis l'entrée en vigueur). */
export function gwInterconnexions(option, annees) {
  const p = INTERCONNEXIONS[option];
  if (!p) return 0;
  return p.gw * Math.min(1, Math.max(0, (annees - p.debut) / p.duree));
}
/**
 * Ce que rapportent les interconnexions nouvelles, d'après les échanges du trimestre (module électrique) :
 * GW en service, TWh vendus en plus (seulement si, sans elles, le plafond aurait été atteint) et Md€ par an.
 */
export function apportInterconnexions(ech) {
  if (!ech || !(ech.gwInterconnexions > 0)) return { gw: 0, twh: 0, md: 0 };
  const bonus = ech.bonusTWh ?? 0;
  const twh = Math.max(0, Math.min(bonus, ech.twh - (ech.plafond - bonus)));
  return { gw: ech.gwInterconnexions, twh, md: twh * DEPART_ELECTRICITE.france.valeurExportations * (ech.prix ?? 0) / 1000 };
}

/** Grands repères pour les « chiffres parlants » de l'électricité (ordres de grandeur). */
export const REPERES_ELECTRICITE = {
  mwhParFoyer: 4.7,  // consommation résidentielle annuelle moyenne d'un foyer (MWh, ordre de grandeur)
  twhParReacteur900: 0.9 * 8.76 * 0.72, // production annuelle d'un réacteur de 900 MW (TWh)
};

// ======================================================================
// SOURCES
// ======================================================================
export const SOURCES_ENERGIE = {
  france: [
    { texte: 'RTE : bilan électrique 2025, principaux résultats (production, consommation, échanges)', url: 'https://assets.rte-france.com/prod/public/2026-02/Bilan-electrique-2025-principaux-resultats.pdf' },
    { texte: 'Vie publique : électricité, production et exportations en hausse en 2025 (solde exportateur de 92,3 TWh)', url: 'https://www.vie-publique.fr/en-bref/301656-electricite-production-et-exportations-en-hausse-en-2025' },
    { texte: 'Connaissance des énergies : 95,2 % d\'électricité bas carbone en 2025 (nucléaire 373 TWh, 68,1 %)', url: 'https://www.connaissancedesenergies.org/la-production-electrique-bas-carbone-de-la-france-atteint-un-maximum-historique-en-2025' },
    { texte: 'EDF : le thermique à flamme en chiffres (thermique fossile 18,7 TWh sur 547,5 TWh en 2025)', url: 'https://www.edf.fr/groupe-edf/comprendre/production/thermique/thermique-a-flamme-en-chiffres' },
    { texte: 'Agence ORE : panorama de l\'électricité renouvelable au 31 décembre 2025 (solaire 30,4 GW, éolien en mer 1,9 GW, hydraulique 25,7 GW, batteries 1,6 GW)', url: 'https://www.agenceore.fr/sites/default/files/medias/fichiers/2026/07/Comit%C3%A9%20de%20Presse-Panorama-electricite-renouvelable-au-31-decembre-2025.pdf' },
    { texte: 'SDES : tableau de bord de l\'éolien, quatrième trimestre 2025', url: 'https://www.statistiques.developpement-durable.gouv.fr/tableau-de-bord-eolien-quatrieme-trimestre-2025' },
    { texte: 'RTE : bilan 2025, prix spot moyen de 61 €/MWh', url: 'https://analysesetdonnees.rte-france.com/en/annual-review-2025/prices' },
    { texte: 'SDES : bilan énergétique de la France en 2025 (facture énergétique de 45,8 Md€, solde exportateur d\'électricité de 5,5 Md€)', url: 'https://www.statistiques.developpement-durable.gouv.fr/bilan-energetique-de-la-france-en-2025-donnees-provisoires' },
    { texte: 'Direction générale du Trésor : 37 interconnexions aux frontières françaises, environ 20 GW de capacité d\'échange en 2024', url: 'https://www.tresor.economie.gouv.fr/Articles/8d260ce2-a4da-4272-9ea6-f7856824bacf/files/60778887-4aff-4152-87fc-19a3e96e62b2' },
    { texte: 'RTE : schéma décennal de développement du réseau 2025, fiche 11 « Interconnexions » (golfe de Gascogne, mer Celtique)', url: 'https://assets.rte-france.com/prod/public/2025-02/2025-02-28-sddr-fiche-11-interconnexion.pdf' },
    { texte: 'Connaissance des énergies (AFP) : décret de la PPE3 publié au Journal officiel le 13 février 2026', url: 'https://www.connaissancedesenergies.org/afp/ppe-3-le-decret-sur-la-feuille-de-route-energetique-publie-au-jo-260213' },
    { texte: 'Maire-info : la programmation pluriannuelle de l\'énergie enfin publiée (objectifs solaire et éolien)', url: 'https://www.maire-info.com/anergie/la-programmation-pluriannuelle-de-lenergie-enfin-publiee-le-soutien-aux-energies-renouvelables-maintenu-article-30480' },
    { texte: 'RTE : Bilan prévisionnel 2025, principaux résultats (trajectoires de consommation à 2030 et 2035)', url: 'https://assets.rte-france.com/prod/public/2025-12/2025-12-16-bilan-previsionnel-principaux-resultats-2025.pdf' },
    { texte: 'Banque des territoires : la France doit donner la priorité à l\'électricité pour s\'affranchir des fossiles, selon RTE (Bilan prévisionnel 2025)', url: 'https://www.banquedesterritoires.fr/la-france-doit-donner-la-priorite-lelectricite-pour-saffranchir-des-importations-denergies-fossiles' },
    { texte: 'EDF : décision finale d\'investissement pour les six premiers EPR2 (10 décembre 2026)', url: 'https://www.edf.fr/groupe-edf/espaces-dedies/journalistes/tous-les-communiques-de-presse/le-conseil-d-administration-d-edf-autorise-la-decision-finale-d-investissement-pour-les-six-premiers-reacteurs-du-programme-epr2-et-le-lancement-des-etudes-pour-les-huit-reacteurs' },
    { texte: 'Public Sénat : huit EPR2 supplémentaires annoncés au conseil de politique nucléaire du 8 décembre 2026', url: 'https://www.publicsenat.fr/actualites/politique/cest-le-choix-de-la-souverainete-emmanuel-macron-annonce-huit-epr2-supplementaires-bruxelles-donne-son-feu-vert-le-financement-des-six-premiers' },
    { texte: 'World Nuclear Association : base des réacteurs français (dates de couplage, puissances)', url: 'https://world-nuclear.org/nuclear-reactor-database/summary/France' },
    { texte: 'ASNR : les cahiers de l\'ASNR n° 7, réacteurs de 1 300 MWe', url: 'https://regulation-oversight.asnr.fr/publications/2026/Les-cahiers-de-lASNR-07-en/7/' },
    { texte: 'CRE : tarifs réglementés au 1er février 2026', url: 'https://www.cre.fr/fileadmin/Documents/Communiques_de_presse/2026/260120_CP_CRE_TRVE_Fev26.pdf' },
    { texte: 'CRE : hausse moyenne de 2,5 % des tarifs réglementés au 1er août 2026', url: 'https://www.cre.fr/fileadmin/Documents/Communiques_de_presse/2026/260716_CP_TRVE_Aout_2026.pdf' },
    { texte: 'EDF : du dispositif ARENH au versement nucléaire universel (VNU), les clés pour comprendre', url: 'https://www.edf.fr/entreprises/decryptages/normes-et-reglementations/versement-nucleaire-universel-les-cles-pour-tout-comprendre' },
    { texte: 'Vie publique : centrales à charbon, quel avenir en France ? (Cordemais, Saint-Avold)', url: 'https://www.vie-publique.fr/en-bref/302295-centrales-charbon-quel-avenir-en-france' },
    { texte: 'Insee : bilan démographique 2025 (69,1 millions d\'habitants au 1er janvier 2026)', url: 'https://www.insee.fr/fr/statistiques/8719824' },
  ],
  allemagne: [
    { texte: 'Fraunhofer ISE : production d\'électricité publique en 2025, l\'éolien et le solaire en tête', url: 'https://www.ise.fraunhofer.de/en/press-media/press-releases/2026/german-public-electricity-generation-in-2025-wind-and-solar-power-take-the-lead.html' },
    { texte: 'Fraunhofer ISE : production 2025, données détaillées (éolien terrestre 106 TWh, en mer 26,1 TWh, hydraulique 17,8 TWh)', url: 'https://www.ise.fraunhofer.de/content/dam/ise/de/documents/presseinformationen/2026/Stromerzeugung_2025_ausfuehrliche%20Daten.pdf' },
    { texte: 'Ministère fédéral de l\'Économie : accord de principe avec la Commission européenne sur la stratégie des centrales (janvier 2026)', url: 'https://www.bundeswirtschaftsministerium.de/Redaktion/DE/Pressemitteilungen/2026/01/20260115-grundsatzeinigung-mit-europaeischen-kommission-ueber-eckpunkte-der-kraftwerksstrategie.html' },
    { texte: 'pv magazine : la Commission européenne approuve le mécanisme de capacité allemand (septembre 2026)', url: 'https://www.pv-magazine.com/2026/09/02/eu-approves-german-capacity-mechanism/' },
    { texte: 'Destatis : 83,5 millions d\'habitants fin 2025', url: 'https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/01/PD26_032_124.html' },
  ],
  etatsUnis: [
    { texte: 'EIA : la production d\'électricité aux États-Unis par source (2025)', url: 'https://www.eia.gov/energyexplained/electricity/electricity-in-the-us-generation-capacity-and-sales.php' },
    { texte: 'EIA : flotte nucléaire américaine (94 réacteurs, environ 97 GW)', url: 'https://www.eia.gov/todayinenergy/detail.php?id=65104' },
    { texte: 'World Nuclear Association : redémarrages de Palisades, Crane et Duane Arnold, objectif de 400 GW en 2050', url: 'https://world-nuclear.org/our-association/publications/world-nuclear-outlook-report/united-states-of-america---world-nuclear-outlook-report' },
    { texte: 'Census Bureau : estimations de population 2025 (341,8 millions au 1er juillet 2025)', url: 'https://census.gov/newsroom/press-releases/2026/population-growth-slows.html' },
  ],
};
