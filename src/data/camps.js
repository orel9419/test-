/**
 * Camps politiques jouables (France) : le joueur choisit son orientation
 * (gauche, centre, droite) et le parti du chef de gouvernement.
 *
 * L'Assemblée nationale reste celle élue en 2024 (sièges réels) : seule
 * l'attitude des groupes change selon le camp au pouvoir (gouvernement,
 * soutien sans participation, pivot qui vote au cas par cas, opposition) et,
 * avec elle, l'arithmétique de la censure (289 voix). Le centre (Renaissance)
 * reproduit la situation réelle de décembre 2026 ; les autres camps sont des
 * scénarios fictifs : « et si le président avait nommé un Premier ministre
 * issu de ce parti ? » (ou, pour le rôle de président, « et si l'Élysée
 * appartenait à ce camp ? »).
 *
 * Le camp change aussi :
 *  - la famille d'électeurs qui profite (ou pâtit) de votre bilan ;
 *  - le point de départ du second tour de la présidentielle (sondages publiés) ;
 *  - l'entente avec l'Élysée tant qu'Emmanuel Macron l'occupe (rôle de Premier ministre) ;
 *  - l'accueil de départ des groupes sociaux, de la presse et des marchés ;
 *  - le programme mis en avant, les suggestions et un objectif « tenir vos engagements ».
 *
 * Positions, seuils de censure, accueil de départ : hypothèses de jeu, à
 * lire comme des ordres de grandeur.
 */

/** Orientations proposées à l'accueil (couleurs politiques usuelles en France). */
export const ORIENTATIONS = [
  { id: 'gauche', nom: 'Gauche', pastille: '🔴', texte: 'Salaires, services publics, redistribution, transition écologique.', partis: ['SOC', 'LFI', 'ECOS', 'GDR'], defaut: 'SOC' },
  { id: 'centre', nom: 'Centre', pastille: '🟡', texte: 'Europe, compétitivité, réformes graduelles, sérieux budgétaire.', partis: ['EPR', 'DEM', 'HOR'], defaut: 'EPR' },
  { id: 'droite', nom: 'Droite', pastille: '🔵', texte: 'Baisse des impôts et des dépenses, sécurité, immigration, travail.', partis: ['DR', 'RN', 'UDR'], defaut: 'DR' },
];

/** Camp par défaut : la situation réelle (gouvernement Lecornu II, bloc central). */
export const CAMP_DEFAUT = 'EPR';

/**
 * Coalitions : position de chaque groupe et seuil de censure (satisfaction en
 * dessous de laquelle un groupe hors gouvernement vote la censure). « null » :
 * les positions réelles de data/partis.js.
 */
export const COALITIONS = {
  centrale: {
    nom: 'Socle commun (bloc central)',
    resume: 'Le bloc central gouverne (161 députés) ; LR soutient au cas par cas ; le PS et LIOT arbitrent la censure.',
    arbitres: 'Le PS (69 sièges) est le groupe pivot.',
    postures: null,
    seuils: {},
  },
  gaucheGouvernement: {
    nom: 'Gouvernement de gauche (PS, écologistes, communistes)',
    resume: 'Le PS, les écologistes et les communistes gouvernent (124 députés) ; LFI soutient sans participer ; le bloc central arbitre la censure, la droite et le RN s\'y opposent.',
    arbitres: 'Le bloc central (Ensemble pour la République, 91 sièges) et LFI (71 sièges) tiennent votre sort : chacun peut faire tomber le gouvernement avec la droite et le RN.',
    postures: { SOC: 'gouvernement', ECOS: 'gouvernement', GDR: 'gouvernement', LFI: 'soutien', EPR: 'pivot', DEM: 'pivot', LIOT: 'pivot', HOR: 'opposition', DR: 'opposition', RN: 'opposition', UDR: 'opposition' },
    seuils: { LFI: -0.2, EPR: -0.65, DEM: -0.9, LIOT: -1.0, HOR: -0.6, DR: -0.6, RN: -0.5, UDR: -0.4 },
  },
  unionGauche: {
    nom: 'Union de la gauche (LFI, PS, écologistes, communistes)',
    resume: 'Les quatre groupes de gauche gouvernent ensemble (195 députés), comme le Nouveau Front populaire l\'avait proposé en 2024 ; le bloc central arbitre la censure.',
    arbitres: 'Ensemble pour la République (91 sièges) est le seul arbitre : s\'il rejoint la droite et le RN, le gouvernement tombe.',
    postures: { LFI: 'gouvernement', SOC: 'gouvernement', ECOS: 'gouvernement', GDR: 'gouvernement', EPR: 'pivot', DEM: 'pivot', LIOT: 'pivot', HOR: 'opposition', DR: 'opposition', RN: 'opposition', UDR: 'opposition' },
    seuils: { EPR: -0.6, DEM: -0.8, LIOT: -1.0, HOR: -0.5, DR: -0.5, RN: -0.5, UDR: -0.4 },
  },
  socleDroite: {
    nom: 'Socle commun mené par la droite (LR et bloc central)',
    resume: 'LR et le bloc central gouvernent (210 députés), comme le gouvernement Barnier en 2024 ; le RN arbitre la censure, la gauche s\'y oppose.',
    arbitres: 'Le RN (122 sièges) est l\'arbitre : avec la gauche, il suffit à renverser le gouvernement (le gouvernement Barnier est tombé ainsi le 4 décembre 2024).',
    postures: { DR: 'gouvernement', EPR: 'gouvernement', DEM: 'gouvernement', HOR: 'gouvernement', RN: 'pivot', UDR: 'pivot', LIOT: 'pivot', SOC: 'opposition', LFI: 'opposition', ECOS: 'opposition', GDR: 'opposition' },
    seuils: { RN: -0.7, UDR: -0.8, LIOT: -1.0, SOC: -0.6, LFI: 0.5, ECOS: 0, GDR: 0.3 },
  },
  unionDroites: {
    nom: 'Union des droites (RN et UDR)',
    resume: 'Le RN et ses alliés de l\'UDR gouvernent (138 députés) ; LR soutient sans participer ; Horizons, le MoDem et LIOT arbitrent ; la gauche et Ensemble pour la République s\'y opposent.',
    arbitres: 'La gauche et Ensemble pour la République réunissent déjà 286 voix, 3 de moins que la majorité : la défection d\'un seul groupe pivot (Horizons, MoDem ou LIOT) suffit à vous renverser.',
    postures: { RN: 'gouvernement', UDR: 'gouvernement', DR: 'soutien', HOR: 'pivot', DEM: 'pivot', LIOT: 'pivot', EPR: 'opposition', SOC: 'opposition', LFI: 'opposition', ECOS: 'opposition', GDR: 'opposition' },
    seuils: { DR: -0.8, HOR: -0.7, DEM: -0.8, LIOT: -0.9, EPR: -0.6, SOC: -0.6, LFI: 0.5, ECOS: 0, GDR: 0.3 },
  },
};

/**
 * Accueil de départ selon la coalition (hypothèses de jeu, inspirées de la
 * sociologie électorale) :
 *  - social : points de popularité par groupe (la moyenne pondérée reste proche de zéro) ;
 *  - presse : décalage de l'attitude de départ des titres, par ligne éditoriale ;
 *  - marches : crédibilité budgétaire perçue (−1 à +1) et choc d'instabilité.
 */
export const ACCUEIL_COALITION = {
  centrale: { social: {}, presse: {}, marches: { credibilite: 0, instabilite: 0 } },
  gaucheGouvernement: {
    social: { jeunes: 3, salaries: 1, fonctionnaires: 3, entrepreneurs: -4, agriculteurs: -2, retraites: -2 },
    presse: { reference: 0.15, economique: -0.25, gauche: 0.3, droite: -0.2, international: -0.1 },
    marches: { credibilite: -0.15, instabilite: 0 },
  },
  unionGauche: {
    social: { jeunes: 4, salaries: 1, fonctionnaires: 4, entrepreneurs: -8, agriculteurs: -2, retraites: -3 },
    presse: { reference: -0.1, economique: -0.45, gauche: 0.55, droite: -0.3, populaire: -0.05, international: -0.35 },
    marches: { credibilite: -0.4, instabilite: 0.05 },
  },
  socleDroite: {
    social: { jeunes: -2, salaries: 0, fonctionnaires: -3, entrepreneurs: 4, agriculteurs: 3, retraites: 2 },
    presse: { reference: -0.15, economique: 0.1, gauche: -0.2, droite: 0.25, regional: 0.05, international: 0.05 },
    marches: { credibilite: 0.05, instabilite: 0 },
  },
  unionDroites: {
    social: { jeunes: -1, salaries: 2, fonctionnaires: -3, entrepreneurs: -2, agriculteurs: 3, retraites: -1 },
    presse: { reference: -0.45, economique: -0.2, gauche: -0.35, droite: 0.5, populaire: 0.05, regional: 0.05, international: -0.25 },
    marches: { credibilite: -0.3, instabilite: 0.05 },
  },
};

/** Sources des points de départ de la présidentielle (sondages de second tour). */
export const SOURCES_CAMPS = [
  { texte: 'Ifop-Fiducial, 14-16 décembre 2026 (1 605 inscrits) : résultats détaillés, hypothèses de second tour', url: 'https://www.sudradio.fr/wp-content/uploads/2026/12/123025-Resultats-detailles-sondage-presidentielle-16-dec-2026.pdf' },
  { texte: 'Sondax : sondage Ifop du 16 décembre 2026 (Le Pen 57 – Philippe 43 ; Le Pen 55 – Glucksmann 45)', url: 'https://sondax.fr/sondages/ifop-2026-12-16.html' },
  { texte: 'Revue des sondages de décembre 2026 : Ifop 50-50 (Le Pen – Lisnard), Odoxa 53-47 et Elabe 50,5-49,5 pour Lisnard', url: 'https://stephanelarue.com/sondage-lisnard-le-pen-50-50-chez-ifop-trois-enquetes-resserrent-le-second-tour/' },
  { texte: 'Public Sénat : Odoxa, David Lisnard donné gagnant au second tour (53-47)', url: 'https://www.publicsenat.fr/actualites/politique/sondage-exclusif-david-lisnard-donne-gagnant-au-second-tour-a-53-des-voix-contre-47-pour-marine-le-pen' },
  { texte: 'La Libre Belgique : derniers sondages de novembre 2026 (Toluna Harris Interactive : Le Pen 65 – Mélenchon 35)', url: 'https://www.lalibre.be/international/europe/elections-france/2026/11/18/un-candidat-en-chute-libre-une-entree-surprenante-ce-que-president-les-derniers-sondages-pour-la-presidentielle-2027-2DK6TJLX5ZB43FPVZUP3TRUE3M/' },
  { texte: 'LCP : ce que disent les sondages sur la candidature de Raphaël Glucksmann (Odoxa, juin 2026 : Bardella 58 – Glucksmann 42)', url: 'https://lcp.fr/actualites/presidentielle-que-disent-les-sondages-sur-la-candidature-de-raphael-glucksmann-443701' },
];

/**
 * Partis jouables. « famille » : famille d'électeurs du baromètre (opinion.js) ;
 * « blocs » : blocs du modèle des législatives qui forment votre majorité ;
 * « groupesMajorite » : groupes de l'Assemblée comptés pour une majorité absolue ;
 * « opposes » : blocs adverses qui, majoritaires, imposent la cohabitation ;
 * « partCamp » : point de départ du second tour de la présidentielle (votre camp, %) ;
 * « entente » : entente de départ avec l'Élysée quand vous êtes Premier ministre
 * d'Emmanuel Macron, et « ententeCible » son niveau habituel jusqu'en 2027.
 */
export const CAMPS = {
  SOC: {
    id: 'SOC', orientation: 'gauche', nom: 'Parti socialiste', court: 'PS', issu: 'du Parti socialiste',
    coalition: 'gaucheGouvernement', famille: 'gauche', blocs: ['gauche'], groupesMajorite: ['SOC', 'LFI', 'ECOS', 'GDR'], opposes: ['RN', 'centre'],
    programmes: ['glucksmann'], partCamp: 44, adversaire: 'le RN',
    notePresidentielle: 'Ifop (14-16 décembre 2026) : Le Pen 55 – Glucksmann 45 selon deux compilations, 59-41 selon une troisième ; Odoxa (juin 2026) : Bardella 58 – Glucksmann 42. Départ : 44 (estimation).',
    entente: 50, ententeCible: 50,
    texte: 'Gauche sociale-démocrate et européenne : justice fiscale, services publics, transition écologique.',
  },
  LFI: {
    id: 'LFI', orientation: 'gauche', nom: 'La France insoumise', court: 'LFI', issu: 'de La France insoumise',
    coalition: 'unionGauche', famille: 'LFI', blocs: ['gauche'], groupesMajorite: ['SOC', 'LFI', 'ECOS', 'GDR'], opposes: ['RN', 'centre'],
    programmes: ['melenchon'], partCamp: 35, adversaire: 'le RN',
    notePresidentielle: 'Toluna Harris Interactive (18-19 novembre 2026) : Le Pen 65 – Mélenchon 35.',
    entente: 30, ententeCible: 35,
    texte: 'Gauche de rupture : hausse des salaires et des minima, taxation des plus riches, retraite à 60 ans, VIe République.',
  },
  ECOS: {
    id: 'ECOS', orientation: 'gauche', nom: 'Les Écologistes', court: 'Écologistes', issu: 'des Écologistes',
    coalition: 'gaucheGouvernement', famille: 'ecolos', blocs: ['gauche'], groupesMajorite: ['SOC', 'LFI', 'ECOS', 'GDR'], opposes: ['RN', 'centre'],
    programmes: ['tondelier'], partCamp: 42, adversaire: 'le RN',
    notePresidentielle: 'Aucun duel publié pour une candidature écologiste : 42 (estimation, proche des scores de la gauche sociale-démocrate).',
    entente: 45, ententeCible: 45,
    texte: 'Transition écologique et justice sociale : rénovation, transports, sortie des énergies fossiles, fiscalité verte.',
  },
  GDR: {
    id: 'GDR', orientation: 'gauche', nom: 'Parti communiste français', court: 'PCF', issu: 'du Parti communiste',
    coalition: 'unionGauche', famille: 'LFI', blocs: ['gauche'], groupesMajorite: ['SOC', 'LFI', 'ECOS', 'GDR'], opposes: ['RN', 'centre'],
    programmes: ['roussel'], partCamp: 37, adversaire: 'le RN',
    notePresidentielle: 'Aucun duel publié pour une candidature communiste : 37 (estimation, entre Mélenchon et Glucksmann).',
    entente: 35, ententeCible: 40,
    texte: 'Gauche communiste : salaires, industrie, services publics, nucléaire public, taxation du capital.',
  },
  EPR: {
    id: 'EPR', orientation: 'centre', nom: 'Renaissance', court: 'Renaissance', issu: 'de Renaissance',
    coalition: 'centrale', famille: 'centre', blocs: ['centre'], groupesMajorite: ['EPR', 'DEM', 'HOR'], opposes: ['RN', 'gauche'],
    programmes: ['attal'], partCamp: null, adversaire: 'le RN',
    notePresidentielle: null,
    entente: 70, ententeCible: 60,
    texte: 'Situation réelle : le gouvernement Lecornu II, issu du bloc central, sans majorité absolue.',
    reel: true,
  },
  DEM: {
    id: 'DEM', orientation: 'centre', nom: 'Les Démocrates (MoDem)', court: 'MoDem', issu: 'du MoDem',
    coalition: 'centrale', famille: 'centre', blocs: ['centre'], groupesMajorite: ['EPR', 'DEM', 'HOR'], opposes: ['RN', 'gauche'],
    programmes: ['attal'], partCamp: null, adversaire: 'le RN',
    notePresidentielle: null,
    entente: 65, ententeCible: 60,
    texte: 'Centre démocrate et européen : même coalition que la situation réelle (comme le gouvernement Bayrou en 2025).',
  },
  HOR: {
    id: 'HOR', orientation: 'centre', nom: 'Horizons', court: 'Horizons', issu: 'd\'Horizons',
    coalition: 'centrale', famille: 'centre', blocs: ['centre'], groupesMajorite: ['EPR', 'DEM', 'HOR'], opposes: ['RN', 'gauche'],
    programmes: ['philippe'], partCamp: null, adversaire: 'le RN',
    notePresidentielle: null,
    entente: 60, ententeCible: 55,
    texte: 'Centre droit : rigueur budgétaire, réformes de l\'État, retraites, sécurité. Même coalition que la situation réelle.',
  },
  DR: {
    id: 'DR', orientation: 'droite', nom: 'Les Républicains', court: 'LR', issu: 'des Républicains',
    coalition: 'socleDroite', famille: 'LR', blocs: ['LR', 'centre'], groupesMajorite: ['DR', 'EPR', 'DEM', 'HOR'], opposes: ['RN', 'gauche'],
    programmes: ['retailleau', 'lisnard'], partCamp: 50, adversaire: 'le RN',
    notePresidentielle: 'Décembre 2026 : Ifop 50-50 (Le Pen – Lisnard), Odoxa 53-47 et Elabe 50,5-49,5 pour David Lisnard, seul candidat de droite donné gagnant. Départ : 50 (estimation prudente).',
    entente: 55, ententeCible: 55,
    texte: 'Droite républicaine : baisse de la dépense publique et des impôts, travail, sécurité, immigration.',
  },
  RN: {
    id: 'RN', orientation: 'droite', nom: 'Rassemblement national', court: 'RN', issu: 'du Rassemblement national',
    coalition: 'unionDroites', famille: 'RN', blocs: ['RN'], groupesMajorite: ['RN', 'UDR'], opposes: ['gauche', 'centre'],
    programmes: ['le_pen'], partCamp: 53, adversaire: 'le candidat soutenu par le « front républicain »',
    notePresidentielle: 'Fin novembre 2026 (Ifop) : Le Pen 53 – Lisnard 47 ; en décembre, Le Pen bat Philippe (57-43) et Glucksmann (55-45) mais fait jeu égal avec Lisnard. Départ : 53 (estimation).',
    entente: 30, ententeCible: 35,
    texte: 'Droite nationale, souvent classée à l\'extrême droite : pouvoir d\'achat (TVA sur l\'énergie), immigration, sécurité, retour à 62 ans, méfiance envers Bruxelles.',
  },
  UDR: {
    id: 'UDR', orientation: 'droite', nom: 'Union des droites pour la République', court: 'UDR', issu: 'de l\'UDR',
    coalition: 'unionDroites', famille: 'RN', blocs: ['RN'], groupesMajorite: ['RN', 'UDR'], opposes: ['gauche', 'centre'],
    programmes: ['le_pen'], partCamp: 53, adversaire: 'le candidat soutenu par le « front républicain »',
    notePresidentielle: 'Allié du RN : même point de départ que lui (53, estimation).',
    entente: 35, ententeCible: 40,
    texte: 'Droite alliée au RN depuis 2024 : baisse des impôts et des charges, libéralisme économique, immigration, sécurité.',
  },
};

/**
 * Gouvernement de cohabitation imposé par le bloc central et LR quand ils
 * obtiennent la majorité absolue face à un président d'un autre camp
 * (complète GOUVERNEMENTS_COHABITATION de data/institutions.js).
 */
export const COHABITATION_CENTRE = {
  bloc: 'centre', nom: 'Un Premier ministre du bloc central et de la droite', etiquette: 'Le bloc central et LR', groupes: ['EPR', 'DEM', 'HOR', 'DR'],
  mesures: [
    { reforme: 'assurance_chomage', option: 'durcir' },
    { reforme: 'retraites_age', option: 'acceleration_64' },
    { reforme: 'effort_defense', option: 'trois' },
    { reforme: 'baisse_impots_production', option: 'cvae_c3s' },
    { reforme: 'nucleaire_epr2', option: 'quatorze' },
    { reforme: 'annee_blanche', option: 'oui' },
    { reforme: 'oqtf', option: 'retention' },
  ],
  referendum: null,
};

/**
 * États-Unis : les deux grands partis. La partie commence avec une administration républicaine (situation réelle de
 * décembre 2026) ; les démocrates gouvernent après une présidentielle perdue, avec le joueur ou sans lui (voir
 * engine/alternance.js). Les mêmes règles valent pour les deux.
 *  - groupesMajorite : groupes de la Chambre élus sous son étiquette ;
 *  - mesures : réformes du jeu les plus proches de son programme ou de son action récente, dans l'ordre où il les défend ;
 *  - impots : taux visés, selon le taux en vigueur (son volet fiscal, voté dans une loi de réconciliation), et son nom ;
 *  - priorites : son programme en une ligne.
 * Sources. Républicains : baisses d'impôt de 2017 rendues permanentes et complétées (programme de 2024,
 * https://dhub.deloitte.com/Newsletters/Tax/2024/TNV/240712_9.html) ; une embauche pour quatre départs (décret 14210 du
 * 11 février 2025, https://www.presidency.ucsb.edu/documents/executive-order-14210-implementing-the-presidents-department-government-efficiency) ;
 * groupe de travail contre la fraude (décret 14395 du 16 mars 2026,
 * https://www.presidency.ucsb.edu/documents/executive-order-14395-establishing-the-task-force-eliminate-fraud).
 * Démocrates : impôt minimum des plus grandes fortunes, salaire minimum à 15 $, impôt sur les sociétés à 28 % (programme
 * de 2024, https://www.presidency.ucsb.edu/documents/2024-democratic-party-platform ; en 2021, l'aile modérée du Sénat s'était
 * arrêtée à 25 %, taux retenu ici, https://www.axios.com/2021/04/18/senate-democrats-tax-rate-biden) ; taxe sur les rachats
 * d'actions portée de 1 à 4 % (https://semafor.com/article/08/19/2024/harris-camp-signals-it-backs-biden-bid-to-raise-taxes-on-wealthy-corporations).
 */
export const PARTIS_AMERICAINS = {
  REP: {
    id: 'REP', nom: 'Parti républicain', court: 'Républicains', singulier: 'républicain', pluriel: 'républicains', issu: 'du Parti républicain',
    famille: 'REP', groupesMajorite: ['REP', 'FREEDOM'],
    mesures: [{ reforme: 'plan_antifraude', option: 'oui' }, { reforme: 'non_remplacement', option: 'oui' }, { reforme: 'privatisations', option: 'dix' }],
    impots: { impotRevenu: (taux) => taux - 4, impotSocietes: (taux) => Math.min(taux, 21) }, nomImpots: 'Baisse des impôts',
    priorites: 'baisses d\'impôt, moins d\'agents fédéraux, lutte contre la fraude',
  },
  DEM: {
    id: 'DEM', nom: 'Parti démocrate', court: 'Démocrates', singulier: 'démocrate', pluriel: 'démocrates', issu: 'du Parti démocrate',
    famille: 'DEM', groupesMajorite: ['DEM'],
    mesures: [
      { reforme: 'aca_subventions', option: 'retablir' }, { reforme: 'taxe_hauts_patrimoines', option: 'oui' }, { reforme: 'rachats_actions', option: 'oui' },
      { reforme: 'taxe_superprofits', option: 'oui' }, { reforme: 'salaire_minimum_federal', option: 'quinze' },
    ],
    impots: { impotSocietes: (taux) => Math.max(taux, 25) }, nomImpots: 'Hausse de l\'impôt sur les sociétés',
    priorites: 'assurance santé, salaire minimum à 15 $, impôts des plus riches et des sociétés',
  },
};
