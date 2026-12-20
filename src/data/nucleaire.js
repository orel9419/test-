/**
 * Politique nucléaire de long terme (France) : coûts d'exploitation du parc,
 * programmes de prolongation, nouveaux réacteurs lancés un par un, cycle du
 * combustible et déchets.
 *
 * Chiffres publics vérifiés en décembre 2026 (sources ci-dessous) ; les autres
 * valeurs sont des hypothèses de jeu, signalées comme telles.
 */
import { SITES_NUCLEAIRES } from './energie.js';

export const SOURCES_NUCLEAIRE = [
  { texte: 'EDF : devis prévisionnel du programme EPR2, 72,8 Md€ (euros 2020) pour six réacteurs', url: 'https://www.edf.fr/groupe-edf/espaces-dedies/journalistes/tous-les-communiques-de-presse/edf-presente-son-devis-previsionnel-du-programme-epr2-a-hauteur-de-728-mdeu' },
  { texte: 'EDF : décision finale d\'investissement pour les six premiers EPR2 et études pour huit de plus (10 décembre 2026)', url: 'https://www.edf.fr/groupe-edf/espaces-dedies/journalistes/tous-les-communiques-de-presse/le-conseil-d-administration-d-edf-autorise-la-decision-finale-d-investissement-pour-les-six-premiers-reacteurs-du-programme-epr2-et-le-lancement-des-etudes-pour-les-huit-reacteurs' },
  { texte: 'Connaissance des énergies (AFP) : premier béton de Penly en mars 2029, mises en service de 2038 à 2043', url: 'https://www.connaissancedesenergies.org/afp/nucleaire-edf-donne-son-feu-vert-financier-a-la-construction-des-six-premiers-reacteurs-epr2-261210' },
  { texte: 'Connaissance des énergies (AFP) : coût, financement et prix du programme EPR2 (prêt de la Caisse des dépôts à 60 %, contrat pour différence à 100 €/MWh)', url: 'https://www.connaissancedesenergies.org/afp/cout-financement-et-prix-ce-que-contient-le-programme-de-nouveau-nucleaire-epr2-261207' },
  { texte: 'EDF : le programme EPR2', url: 'https://www.edf.fr/groupe-edf/produire-une-energie-respectueuse-du-climat/lenergie-nucleaire/nouveau-nucleaire/programme-epr2' },
  { texte: 'CRE : coût complet du parc nucléaire existant, 60,3 €/MWh pour 2026-2028 (septembre 2025)', url: 'https://www.cre.fr/fileadmin/Documents/Communiques_de_presse/2025/250930_CP_CRE_Couts_complets_nucleaire.pdf' },
  { texte: 'EDF : coût du programme Grand Carénage réajusté', url: 'https://www.edf.fr/groupe-edf/espaces-dedies/journalistes/tous-les-communiques-de-presse/edf-reajuste-le-cout-du-programme-grand-carenage' },
  { texte: 'Connaissance des énergies (AFP) : pas d\'obstacle identifié au-delà de 60 ans, selon l\'ASNR (octobre 2026)', url: 'https://www.connaissancedesenergies.org/afp/nucleaire-pas-dobstacle-au-prolongement-des-reacteurs-dedf-au-dela-de-60-ans-regulateur-261022' },
  { texte: 'EDF : dossier sur la poursuite de fonctionnement des réacteurs au-delà de 60 ans (octobre 2026)', url: 'https://www.edf.fr/sites/groupe/files/2026-10/edfgroup_dossier_MOA-EDF_poursuite-fonctionnement-au-dela-60-ans.pdf' },
  { texte: 'Arrêté du 30 mars 2026 : coût de Cigéo fixé à 33,36 Md€ (conditions économiques de janvier 2025)', url: 'https://aida.ineris.fr/reglementation/arrete-300326-relatif-couts-afferents-a-mise-oeuvre-gestion-a-long-terme-dechets' },
  { texte: 'World Nuclear News : l\'Andra réévalue Cigéo entre 26,1 et 37,5 Md€ (2025)', url: 'https://wnn.world-nuclear.org/articles/andra-updates-french-repository-cost-estimate' },
  { texte: 'Connaissance des énergies (AFP) : risque de saturation des piscines, nouvelle piscine d\'EDF à 1,25 Md€ (2021)', url: 'https://www.connaissancedesenergies.org/afp/risque-de-saturation-des-piscines-nucleaires-edf-va-investir-125-milliard-210218' },
  { texte: 'ASN : horizons de saturation des capacités d\'entreposage existantes', url: 'https://www.asn.fr/content/download/187585/file/Rapport%20d%E2%80%99analyse%20pr%C3%A9cisant%20les%20horizons%20de%20saturation%20des%20capacit%C3%A9s%20d%E2%80%99entreposage%20existantes.pdf' },
  { texte: 'Connaissance des énergies (AFP) : densifier les piscines de La Hague, une solution transitoire selon l\'IRSN', url: 'https://www.connaissancedesenergies.org/afp/nucleaire-accroitre-la-capacite-des-piscines-de-la-hague-est-une-solution-transitoire-insiste-lirsn-210628' },
  { texte: 'Connaissance des énergies (AFP) : Orano veut entreposer davantage dans ses piscines (12 000 à 15 600 tonnes)', url: 'https://www.connaissancedesenergies.org/afp/nucleaire-orano-veut-entreposer-plus-de-combustibles-irradies-dans-ses-piscines-de-la-hague-210527' },
  { texte: 'Orano : le projet Aval du futur (nouvelles installations de La Hague)', url: 'https://www.orano.group/my-orano/2026/en/aval-du-futur/' },
  { texte: 'AIEA : environ 1 150 tonnes de combustible usé par an en France', url: 'https://iaea.org/sites/default/files/publications/magazines/bulletin/bull60-2/6020809_fr.pdf' },
  { texte: 'Ministère de la Transition écologique : approvisionnement en uranium et cycle du combustible', url: 'https://www.ecologie.gouv.fr/politiques-publiques/approvisionnement-uranium-cycle-du-combustible-nucleaire' },
  { texte: 'Connaissance des énergies : le traitement du combustible usé', url: 'https://www.connaissancedesenergies.org/fiche-pedagogique/retraitement-du-combustible-nucleaire-use' },
];

/** EPR2 : ce qu'annonce EDF (infographie du programme, communiqués) et le montage financier voté. */
export const EPR2_FICHE = {
  mw: 1670,
  conception: '8 ans de conception (2014-2022)',
  objectifDuree: '6 à 7 ans entre le début de la construction et la mise en service',
  objectifCout: [65, 70], // €/MWh : coût de production complet visé par EDF
  partenaires: ['EDF', 'Framatome', 'Dassault Systèmes', 'Bouygues', 'Eiffage', 'Vinci'],
  innovations: [
    { nom: 'Enceinte ultra résistante', texte: 'Le bâtiment du réacteur résiste aux agressions extérieures, dont la chute d\'un avion.' },
    { nom: 'Récupérateur de cœur fondu', texte: 'En cas d\'accident grave, le corium est recueilli et refroidi sous la cuve, dans l\'enceinte.' },
    { nom: 'Couloirs élargis', texte: 'Plus de place pour construire, entretenir et remplacer les équipements.' },
    { nom: 'Tuyaux en polyéthylène (PE-HD)', texte: 'Sur une partie des circuits d\'eau, ils remplacent l\'acier, qui se corrode.' },
    { nom: 'Jumeau numérique natif', texte: 'Une maquette numérique complète suit le réacteur de la conception à l\'exploitation.' },
    { nom: 'Éléments préfabriqués et standardisés', texte: 'Moins de références à fabriquer (spécifications de tuyaux divisées par trois), des modules montés en usine.' },
  ],
  devis: { total: 72.8, unites: 6, euros: 2020, precedent: 67.4, courants: 100 },
  financement: { partPret: 0.6, plafondPret: 60, cfd: 100, cfdEuros: 2024, cfdDuree: 40, finPret: 2090 },
  calendrier: { premierBeton: 'mars 2029 (Penly)', premiereMiseEnService: 2038, rythme: '12 à 18 mois entre deux mises en service', six: '2038 à 2043' },
};

/**
 * Nouveaux réacteurs lancés un par un, en plus du programme voté par la loi.
 * Hypothèses de jeu, calées sur le devis d'EDF et le calendrier de Penly.
 */
export const NOUVEAUX_REACTEURS = {
  coutMoyen2020: 72.8 / 6,  // Md€ 2020 par réacteur : moyenne des six premiers (hors frais financiers)
  euros2026: 1.17,           // prix 2020 → 2026 (environ +17 % d'inflation)
  serie: { premier: 1.15, pas: 0.05, plancher: 0.8 },  // n-ième EPR2 : 1,15 − 0,05 × (n − 1) fois le coût moyen, au moins 0,8
  duree: { premier: 9, pas: 0.25, plancher: 7 },        // années du premier béton à la mise en service
  // Années avant le premier béton (autorisations, terrassement) : les sites du programme sont déjà préparés
  // (travaux préparatoires à Penly depuis 2024, études lancées en décembre 2026 pour la seconde vague)
  preparation: { phase1: 1.5, phase2: 3, nouveauSite: 4, sansReacteur: 5, siteEPR2: 2.5, secondeTranche: 1.1 },
  premierBetonMin: 2029.2,   // aucun premier béton avant celui de Penly (mars 2029)
  ecartBetons: 0.5,          // au moins six mois entre deux premiers bétons hors programme (capacité de la filière)
  partPreparation: 0.1,      // part du coût dépensée avant le premier béton
  partPret: 0.6,             // prêt de la Caisse des dépôts garanti par l'État
  bonification: 0.0075,      // coût budgétaire annuel du prêt, par euro prêté (hypothèse du programme EPR2 du jeu)
  remboursement: 25,         // années de remboursement après la mise en service
  kd: 0.8,
  aleas: { probabilite: 0.03, retards: [0.5, 1, 1.5], surcout: [0.03, 0.08], surcoutParAnRetard: 0.04, seuilSimultanes: 6 },
  taux: { pret: 0.022, edf: 0.07 }, // coût du financement : prêt indexé sur le Livret A ; capitaux d'EDF (hypothèses)
  exploitation: { fixe: 95, combustible: 8, vie: 60 }, // €2020 par kW et par an ; €2020 par MWh ; années
  emploisParMd: 4000,        // emplois directs et indirects par milliard dépensé dans l'année (hypothèse)
  multiplicateur: 0.6,       // effet de la dépense de chantier sur l'activité (contenu français élevé)
  maxParTour: 2,
  maxParSite: 2,
};

/**
 * Arrêts réels en cours au début de la partie, montrés dans le détail du réacteur
 * et sa vue 3D (dates décimales). Le moteur ne les retire pas un à un de la
 * production : la disponibilité moyenne du parc, calée sur la production réelle
 * et les prévisions d'EDF, compte déjà les arrêts programmés.
 */
export const ARRETS_CONNUS = {
  'flamanville-3': {
    debut: 2026.735, // 26 septembre 2026
    fin: 2027.69, // environ 350 jours plus tard
    titre: 'Première visite complète',
    texte: 'à l\'arrêt depuis le 26 septembre 2026 pour environ 350 jours : le couvercle de la cuve est remplacé (son acier contenait trop de carbone par endroits, anomalie révélée en 2015) ; jusqu\'à 2 500 intervenants sur le site.',
    source: 'https://www.edf.fr/centrale-nucleaire-flamanville/actualites/actualites-de-la-visite-complete-de-flamanville-3',
  },
};

/** Sites où lancer un EPR2 : les dix-huit sites en service, et Creys-Mépieu (ancien Superphénix), retenu pour la seconde vague. */
export const SITES_EPR2 = [
  ...SITES_NUCLEAIRES.map((s) => ({ id: s.id, nom: s.nom, region: s.region, eau: s.eau })),
  { id: 'creys', nom: 'Creys-Mépieu', region: 'Auvergne-Rhône-Alpes', eau: 'Rhône', note: 'Ancien site de Superphénix' },
];

/**
 * Programmes de prolongation, réacteur par réacteur. EDF les paie ; ils
 * réduisent le risque qu'un réexamen de sûreté de l'ASNR se conclue par un
 * arrêt définitif. Coûts : hypothèses de jeu, à l'échelle du Grand Carénage
 * (environ 66 Md€ de 2015 à 2028 pour 56 réacteurs, soit un peu plus d'un
 * milliard par réacteur, maintenance comprise).
 */
export const PROLONGATIONS = {
  soixante: {
    nom: 'Prolonger jusqu\'à 60 ans', court: '60 ans', ageMin: 30, ageMax: 58, cout: 0.5, duree: 8, decennies: [5, 6], risque: 0.4, kd: 0.02, etat: 12,
    texte: 'Les travaux des cinquième et sixième réexamens sont préparés à l\'avance : remplacement de gros composants (générateurs de vapeur, câbles, contrôle-commande) et améliorations de sûreté demandées par l\'ASNR.',
  },
  quatreVingts: {
    nom: 'Préparer 80 ans', court: '80 ans', ageMin: 40, ageMax: 72, cout: 1.0, coutApresSoixante: 0.7, duree: 12, decennies: [6, 7], risque: 0.35, kd: 0.02, etat: 16,
    texte: 'Recherche et travaux sur le vieillissement de la cuve, de l\'enceinte et des piscines pour viser 80 ans, comme plusieurs réacteurs américains déjà autorisés.',
  },
};

/** Coûts d'exploitation du parc existant. */
export const COUTS_EXPLOITATION = {
  creCoutComplet: 60.3, // €2026/MWh pour 2026-2028 (CRE)
  creSuivant: 63.4,     // €/MWh pour 2029-2031 (CRE)
  edf: 79.6,            // estimation d'EDF pour 2026-2028
  variable: { amont: 5.5, aval: 3.5 }, // €/MWh : combustible neuf, puis transport, traitement et stockage (hypothèses)
  fixeBase: 100, fixeParMW: 0.205, vieillissement: 0.012, // M€ par an et par réacteur ; +1,2 % par an au-delà de 35 ans (hypothèses)
};

/**
 * Cycle du combustible et déchets. Les volumes de départ sont des ordres de
 * grandeur cohérents avec les rapports publics : une saturation des piscines
 * de La Hague vers 2030 sans parade (ASN), la densification autorisée en
 * décembre 2024, une nouvelle piscine d'EDF de 6 500 tonnes prévue en 2034.
 */
export const CYCLE = {
  combustibleParTWh: 3.0,    // t de combustible usé par TWh produit (environ 1 150 t par an selon l'AIEA)
  traitement: 1000,          // t traitées chaque année à La Hague
  economieUranium: 0.1,      // MOX : environ 10 % d'uranium naturel économisé
  economieMultirecyclage: 0.2, // avec le recyclage de l'uranium de traitement : 20 à 25 % (EDF)
  margeDepart: 600,          // t de place restante fin 2026 dans les piscines de La Hague (hypothèse)
  densification: { ajout: 1500, debut: 2027.25, fin: 2030 },   // premier palier, autorisé fin 2024
  densification2: { ajout: 2100, debut: 2029, fin: 2031.5 },   // second palier, conditionnel (15 600 t au total)
  piscineEDF: { ajout: 6500, prevue: 2034, acceleree: 2032, reportee: 2037, cout: 1.25 },
  sec: { ajout: 2000, delai: 1, duree: 3, cout: 0.5 },
  tamponReacteurs: 500,      // t : les piscines des réacteurs absorbent un temps le surplus
  perteMax: 0.6,             // au pire, part de la production nucléaire perdue faute de place
  cigeo: { cout: 33.36, construction: 9.74, andra: [26.1, 37.5], cout2016: 25, piloteVers: 2035 },
};

/** Choix offerts pour le cycle du combustible (onglet Énergie). */
export const DECISIONS_CYCLE = {
  retraitement: [
    { id: 'poursuivre', nom: 'Poursuivre le traitement à La Hague', texte: 'Environ 1 000 tonnes traitées par an ; le plutonium revient sous forme de MOX, qui économise environ 10 % d\'uranium naturel.' },
    { id: 'multirecyclage', nom: 'Recycler davantage', texte: 'Relancer le recyclage de l\'uranium de traitement et préparer le multirecyclage : jusqu\'à 20 % d\'uranium économisé vers 2032. 0,25 Md€ par an de recherche (CEA, Orano).' },
    { id: 'arreter', nom: 'Arrêter le traitement (stockage direct)', texte: 'Comme la Finlande ou la Suède : plus de MOX, environ 11 % d\'uranium importé en plus, des milliers d\'emplois à La Hague, et tout le combustible usé à entreposer puis à stocker.' },
  ],
  piscine: [
    { id: 'prevue', nom: 'Nouvelle piscine d\'EDF en 2034', texte: 'Le calendrier d\'EDF : 6 500 tonnes de place en plus à La Hague.' },
    { id: 'accelerer', nom: 'Accélérer : 2032, et le second palier de densification', texte: 'Procédures accélérées et 2 100 tonnes de place en plus dans les piscines existantes. Environ 0,3 Md€ de plus pour EDF.' },
    { id: 'reporter', nom: 'Reporter à 2037', texte: 'EDF économise environ 0,1 Md€ par an d\'ici là, au risque de manquer de place.' },
  ],
  cigeo: [
    { id: 'prevu', nom: 'Cigéo au calendrier de l\'Andra', texte: 'Décret d\'autorisation attendu, chantier, puis une phase industrielle pilote vers 2035-2040.' },
    { id: 'accelerer', nom: 'Accélérer Cigéo', texte: 'Deux ans de gagnés sur la phase pilote : environ 0,25 Md€ par an de plus pour les producteurs et l\'État, des emplois en Meuse et en Haute-Marne, une opposition locale plus vive.' },
    { id: 'moratoire', nom: 'Moratoire de cinq ans', texte: 'Quelques économies aujourd\'hui ; le coût final augmente et la charge passe aux générations suivantes.' },
  ],
};
