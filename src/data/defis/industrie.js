/**
 * Réindustrialisation, souveraineté économique et secteurs stratégiques :
 * métaux critiques, médicaments, batteries, semi-conducteurs, spatial,
 * économie de guerre, cloud souverain, centres de données.
 *
 * Interactions : les métaux critiques réduisent la dépendance de l'onglet
 * Matières premières (et l'effet d'un embargo sur les aimants de terres
 * rares) ; les usines relocalisées recomposent les échanges par secteur de
 * l'onglet Commerce et mettent le secteur à l'abri des pénuries (écran
 * « Produire en France ») ; les centres de données augmentent la
 * consommation d'électricité de l'onglet Énergie.
 */
import {
  FR, rampe, arrondi, enCours, fiche, source, groupes, reforme, effetsOption, cumuler,
  ajuster, basculer, decalerRelations, proteger, progression,
} from './outils.js';

// ======================================================================
// PARAMÈTRES (hypothèses de jeu)
// ======================================================================
const METAUX = {
  recyclage: { depenses: { economieFinances: 0.3 }, prive: 0.4, finPrive: 40, delai: 4, montee: 40, souverainete: 1.2, importations: -0.01, chomage: -0.005 },
  mines: { depenses: { economieFinances: 0.1 }, capital: [1, 2], prive: 0.5, finPrive: 24, delai: 16, montee: 12, souverainete: 1.5, importations: -0.02, chomage: -0.005, potentiel: 0.002 },
  complet: { depenses: { economieFinances: 0.4 }, capital: [1, 2], prive: 0.9, finPrive: 32, delai: 8, montee: 24, souverainete: 2.5, importations: -0.03, chomage: -0.01, potentiel: 0.002 },
};
const MEDICAMENTS = {
  relocaliser: { depenses: { economieFinances: 0.3 }, finCout: 20, prive: 0.3, finPrive: 20, delai: 12, montee: 12, importations: -0.1, exportations: 0.02, souverainete: 1.5, chomage: -0.005, potentiel: 0.001 },
  stocks_prix: { depenses: { economieFinances: 0.05 }, delai: 2, montee: 8, souverainete: 0.7 },
  complet: { depenses: { economieFinances: 0.35 }, finCout: 20, prive: 0.3, finPrive: 20, delai: 12, montee: 12, importations: -0.12, exportations: 0.02, souverainete: 2, chomage: -0.005, potentiel: 0.001 },
};
/** Prix plus élevés payés par l'Assurance maladie pour les médicaments produits en Europe et stockés (Md€ par an, sans fin). */
const MEDICAMENTS_PRIX = { relocaliser: { depenses: { sante: 0.1 }, monteeCout: 16 }, stocks_prix: { depenses: { sante: 0.4 }, monteeCout: 8 }, complet: { depenses: { sante: 0.5 }, monteeCout: 12 } };
const BATTERIES = {
  production: { recettes: { impotSocietes: -0.5 }, monteeCout: 12, prive: 1, finPrive: 20, delai: 2, montee: 12, exportations: 0.05, importations: -0.08, souverainete: 1.2, chomage: -0.01, potentiel: 0.004 },
  bonus_europeen: { delai: 1, montee: 8, importations: -0.06, souverainete: 0.8, prix: [0.02, 0], chomage: -0.005 },
  complet: { recettes: { impotSocietes: -0.5 }, monteeCout: 12, prive: 1, finPrive: 20, delai: 2, montee: 12, exportations: 0.06, importations: -0.13, souverainete: 1.8, chomage: -0.015, potentiel: 0.004, prix: [0.02, 0] },
};
const PUCES = {
  crolles: { depenses: { economieFinances: 0.6 }, finCout: 20, prive: 1, finPrive: 16, delai: 12, montee: 12, exportations: 0.1, importations: -0.05, souverainete: 2, chomage: -0.008, potentiel: 0.008 },
  puissance_conception: { depenses: { recherche: 0.25, economieFinances: 0.15 }, delai: 8, montee: 16, exportations: 0.05, importations: -0.02, souverainete: 1.2, potentiel: 0.006 },
  europeen: { depenses: { economieFinances: 0.8 }, finCout: 24, prive: 1.5, finPrive: 20, delai: 16, montee: 16, exportations: 0.12, importations: -0.06, souverainete: 2.5, influence: 0.5, chomage: -0.01, potentiel: 0.01 },
};
const SPATIAL = {
  lanceurs: { depenses: { recherche: 0.4 }, prive: 0.3, finPrive: 40, delai: 8, montee: 16, exportations: 0.02, souverainete: 1, influence: 0.3, potentiel: 0.004, chomage: -0.003 },
  constellation: { depenses: { recherche: 0.3, defense: 0.2 }, delai: 8, montee: 16, souverainete: 1.5, influence: 0.5, potentiel: 0.003 },
  defense_spatiale: { depenses: { defense: 0.6 }, delai: 4, montee: 12, souverainete: 1.5, influence: 0.3, potentiel: 0.001 },
};
const GUERRE = {
  munitions: { depenses: { defense: 1 }, prive: 0.5, finPrive: 16, delai: 4, montee: 12, exportations: 0.04, souverainete: 1.5, chomage: -0.01, potentiel: 0.002 },
  drones: { depenses: { defense: 0.8, recherche: 0.2 }, delai: 4, montee: 8, exportations: 0.02, souverainete: 1.2, chomage: -0.005, potentiel: 0.004 },
  stocks_strategiques: { depenses: { defense: 0.6 }, delai: 2, montee: 8, souverainete: 1, importations: 0.01 },
};
const CLOUD = {
  obligation_etendue: { depenses: { economieFinances: 0.3 }, delai: 4, montee: 12, souverainete: 1.5, potentiel: 0.001, prix: [0.01, 4] },
  commande_publique: { depenses: { economieFinances: 0.2 }, delai: 2, montee: 12, souverainete: 1.2, potentiel: 0.003, chomage: -0.003 },
  credits_cloud: { recettes: { impotSocietes: -0.2 }, delai: 2, montee: 8, souverainete: 0.8, potentiel: 0.003 },
};
const DONNEES = {
  cles_en_main: { depenses: { economieFinances: 0.05 }, prive: 5, finPrive: 32, delai: 4, montee: 16, importations: 0.03, souverainete: 0.8, chomage: -0.005, potentiel: 0.01 },
  conditions: { depenses: { economieFinances: 0.05 }, prive: 3, finPrive: 32, delai: 4, montee: 16, importations: 0.02, souverainete: 1, emissions: 0.3, chomage: -0.004, potentiel: 0.006 },
  calcul_public: { depenses: { recherche: 0.4 }, delai: 4, montee: 12, importations: 0.005, souverainete: 1, potentiel: 0.004 },
};
/** Électricité consommée en plus chaque année par les centres de données (TWh par an, à partir du délai). */
const DONNEES_TWH = { cles_en_main: 2, conditions: 1.2, calcul_public: 0.3 };
export const twhCentresDonnees = (o, age, a) => (DONNEES_TWH[o] ?? 0) * Math.min(12, Math.max(0, age - 4) / 4) * (a?.pilotage?.gain ?? 1);

/** Médicaments : effet générique plus les prix payés par l'Assurance maladie. */
function effetsMedicaments(e, o, age, a) {
  const r = cumuler(effetsOption(e, MEDICAMENTS[o] ?? MEDICAMENTS.relocaliser, age, a), effetsOption(e, MEDICAMENTS_PRIX[o], age, a));
  return r;
}
/** Centres de données : l'électricité consommée n'est plus exportée (environ 60 € le MWh). */
function effetsDonnees(e, o, age, a) {
  return cumuler(effetsOption(e, DONNEES[o] ?? DONNEES.cles_en_main, age, a), { soldeEnergie: -0.06 * twhCentresDonnees(o, age, a) });
}

// ======================================================================
// CROCHETS POUR LE MOTEUR
// ======================================================================
/**
 * Baisse de la dépendance aux métaux (points de part importée de pays à risque, de 0 à 1) au terme de la montée en
 * charge : onglet Matières premières (score de sécurité, effet d'un embargo sur les aimants pour les terres rares).
 * Une option peut avoir plusieurs entrées, chacune avec son délai et sa montée en charge.
 */
export const DEPENDANCES_INDUSTRIE = {
  metaux_critiques: {
    recyclage: { delai: 4, montee: 40, cobalt: -0.15, nickel: -0.1, cuivre: -0.05, lithium: -0.05, terresRares: -0.05 },
    mines: { delai: 16, montee: 12, lithium: -0.3, terresRares: -0.03 },
    complet: [
      { delai: 4, montee: 40, cobalt: -0.15, nickel: -0.1, cuivre: -0.05, lithium: -0.05, terresRares: -0.05 },
      { delai: 16, montee: 12, lithium: -0.25, terresRares: -0.03 },
    ],
  },
  economie_guerre: { stocks_strategiques: { delai: 2, montee: 8, terresRares: -0.05, cobalt: -0.03, nickel: -0.03 } },
};
/** Recomposition des échanges par secteur (part du secteur, en relatif ; le total est conservé). */
export const RECOMPOSITION_INDUSTRIE = {
  medicaments_souverains: { relocaliser: { x: { pharmacie: 0.02 }, m: { pharmacie: -0.06 } }, complet: { x: { pharmacie: 0.02 }, m: { pharmacie: -0.07 } } },
  filiere_batteries: {
    production: { x: { automobile: 0.03, equipements: 0.02 }, m: { equipements: -0.03, automobile: -0.02 } },
    bonus_europeen: { m: { automobile: -0.04 } },
    complet: { x: { automobile: 0.04, equipements: 0.02 }, m: { equipements: -0.03, automobile: -0.05 } },
  },
  semi_conducteurs: {
    crolles: { x: { electronique: 0.1 }, m: { electronique: -0.04 } },
    puissance_conception: { x: { electronique: 0.05 }, m: { electronique: -0.02 } },
    europeen: { x: { electronique: 0.12 }, m: { electronique: -0.05 } },
  },
  spatial_souverain: { lanceurs: { x: { aeronautique: 0.02 } }, constellation: { x: { aeronautique: 0.01 } } },
  economie_guerre: { munitions: { x: { defense: 0.1 } }, drones: { x: { defense: 0.06, electronique: 0.01 } } },
};
/** Consommation d'électricité ajoutée à la trajectoire de référence de l'onglet Énergie (TWh par an). */
export const RYTHMES_INDUSTRIE = {
  centres_donnees: { cles_en_main: { electrification: 2, delai: 4, duree: 12 }, conditions: { electrification: 1.2, delai: 4, duree: 12 }, calcul_public: { electrification: 0.3, delai: 4, duree: 12 } },
};
/** Secteurs mis à l'abri des pénuries par une production en France : [clé, âge en trimestres]. */
const PROTECTIONS = {
  medicaments_souverains: { relocaliser: ['medicaments', 16], complet: ['medicaments', 16] },
  filiere_batteries: { production: ['batteries', 8], complet: ['batteries', 8] },
  semi_conducteurs: { crolles: ['puces', 16], europeen: ['puces', 20] },
  economie_guerre: { munitions: ['munitions', 8] },
  cloud_souverain: { obligation_etendue: ['cloud', 8], commande_publique: ['cloud', 8] },
};
const piloterProtection = (id) => (e, a, age) => {
  const p = PROTECTIONS[id]?.[a.option];
  if (p && age >= p[1] && (a.pilotage?.gain ?? 1) > 0.5) proteger(e, p[0]);
};
/** Baisse de dépendance d'une réforme pour un métal (pour sa note). */
function baisseLocale(e, a, id, metal) {
  const P = id === 'metaux_critiques' ? METAUX : GUERRE;
  return [].concat(DEPENDANCES_INDUSTRIE[id]?.[a.option] ?? []).reduce((s, h) => s + (h[metal] ?? 0) * progression(e, a, P[a.option], h), 0);
}
const points = (x) => `${arrondi(Math.abs(100 * x), 0)} points`;

export const REFORMES_INDUSTRIE = [
  reforme({
    id: 'metaux_critiques',
    nom: 'Métaux critiques : recycler, extraire, raffiner',
    categorie: 'souverainete',
    resume: "La France importe la quasi-totalité de son lithium, de son cobalt, de son nickel et de ses terres rares, le plus souvent raffinés en Chine. Le projet de mine de lithium d'Imerys dans l'Allier (EMILI) vise 34 000 tonnes d'hydroxyde de lithium par an, de quoi équiper environ 700 000 voitures électriques (projection de l'entreprise) ; l'État y prend une participation d'environ 50 M€ en 2026. Recycler les batteries, ouvrir des mines, ou les deux.",
    pedagogie: "Les métaux de la transition (lithium, nickel, cobalt pour les batteries, cuivre pour les réseaux, terres rares pour les aimants des moteurs et des éoliennes) sont extraits dans quelques pays et raffinés surtout en Chine, qui a déjà restreint ses exportations de graphite et de terres rares. Deux leviers. Le recyclage récupère plus de 90 % du cobalt, du nickel et du cuivre des batteries usagées (usine de Veolia en Moselle, novembre 2026), mais le gisement de batteries en fin de vie mettra une quinzaine d'années à grossir. La mine peut couvrir une grande part des besoins en lithium, mais elle met près de dix ans à ouvrir et suscite des oppositions (eau, paysages, camions). L'Union européenne vise, pour 2030, 10 % de sa consommation extraite, 40 % transformée et 25 % recyclée sur son sol. Dans le jeu, la réforme réduit la dépendance aux métaux de l'onglet Matières premières et atténue l'effet sur l'industrie d'un embargo sur les aimants de terres rares.",
    pour: ["Moins de dépendance à la Chine pour les batteries, les moteurs et les éoliennes", "Valeur ajoutée et emplois industriels (raffinage, recyclage)", "Un lithium extrait avec des normes environnementales européennes"],
    contre: ["Mines longues à ouvrir (près de dix ans) et contestées localement", "Recyclage limité tant que peu de batteries arrivent en fin de vie", "Production plus chère qu'en Chine : risque de pertes si les prix des métaux chutent"],
    exemples: ["Projet EMILI (Imerys, Allier) : première mine de lithium française, débat public en 2024", "Veolia : usine de recyclage de « masse noire » de batteries près d'Amnéville (Moselle), novembre 2026", "Règlement européen sur les matières premières critiques (2024) : 10 % extraits, 40 % transformés, 25 % recyclés dans l'UE en 2030"],
    sources: [
      source("Imerys : le projet EMILI", "https://emili.imerys.com/en/emili-project"),
      source("Débat public sur le projet de mine de lithium : synthèse du dossier", "https://www.debatpublic.fr/sites/default/files/2024-02/DPLithium-Imerys-Emili-SYNTHESE.pdf"),
      source("Mining.com : la France investit 50 M€ dans le projet de lithium d'Imerys", "https://www.mining.com/web/france-to-invest-50m-euros-for-stake-in-imerys-lithium-project"),
      source("Autorité environnementale : avis sur le projet EMILI", "https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/1_-_241120_emili__imerys_delibere_cle01861a.pdf"),
      source("Electrive : Veolia ouvre une usine de recyclage de batteries en France", "https://electrive.com/2026/11/16/veolia-opens-battery-black-mass-recycling-plant-in-france"),
      source("Connaissance des énergies : Veolia parie sur le recyclage des batteries", "https://www.connaissancedesenergies.org/afp/dans-lest-de-la-france-veolia-parie-sur-le-recyclage-des-batteries-261112"),
    ],
    options: [
      { id: 'recyclage', nom: "Recyclage : boucler la filière des batteries usagées et des aimants", description: "Soutien aux usines de recyclage et de raffinage (0,3 Md€ par an), collecte obligatoire et contenu recyclé minimal. Effet lent : la dépendance au cobalt et au nickel baisse sur une dizaine d'années." },
      { id: 'mines', nom: "Mines et raffinage : lithium de l'Allier et participations publiques", description: "Procédures accélérées et prises de participation de l'État (1 Md€ sur deux ans : la dette augmente, pas le déficit). Le lithium arrive au bout de quatre ans si les recours n'aboutissent pas." },
      { id: 'complet', nom: "Les deux : recycler, extraire et raffiner", description: "La dépendance baisse le plus, pour 0,4 Md€ par an et 1 Md€ de participations, avec le risque d'une contestation des mines." },
    ],
    parametres: METAUX,
    noteExtra: (e, a) => {
      const li = baisseLocale(e, a, 'metaux_critiques', 'lithium');
      const co = baisseLocale(e, a, 'metaux_critiques', 'cobalt');
      return [li < -0.005 && `dépendance au lithium −${points(li)}`, co < -0.005 && `au cobalt −${points(co)}`].filter(Boolean).join(', ') || null;
    },
    reactions: {
      recyclage: { chocs: { jeunes: 1, salaries: 0.5, entrepreneurs: 0.5 } },
      mines: { chocs: { salaries: 1, entrepreneurs: 1, jeunes: -1.5 }, credibilite: -0.01 },
      complet: { chocs: { salaries: 1, entrepreneurs: 1, jeunes: -0.5 }, credibilite: -0.01 },
    },
    axes: { marche: -0.3, ecologie: 0.2, securite: 0.2 },
    axesParOption: { recyclage: { marche: -0.2, ecologie: 0.6 }, mines: { marche: -0.3, ecologie: -0.3, securite: 0.3 } },
    positionsGroupesParOption: {
      recyclage: groupes(0.7, 0.7, 0.6, 0.5, 0.3, 0.3, 0.5, 0.7, 0.8, 0.5, 0.6),
      mines: groupes(0.7, 0.6, 0.6, 0.6, 0.5, 0.4, 0.4, 0.2, -0.6, -0.5, 0.1),
      complet: groupes(0.7, 0.7, 0.6, 0.6, 0.4, 0.4, 0.4, 0.4, -0.2, -0.2, 0.3),
    },
    chiffrage: "Repères : 34 000 t d'hydroxyde de lithium par an visées par le projet EMILI, soit environ 700 000 voitures électriques (projection d'Imerys) ; participation de l'État d'environ 50 M€ (Mining.com) ; plus de 90 % du cobalt, du nickel et du cuivre récupérés dans l'usine de Veolia (Electrive). Hypothèses de jeu : dépendance au cobalt réduite de 15 points et au nickel de 10 points en dix ans avec le recyclage ; dépendance au lithium réduite de 25 à 30 points quatre à sept ans après le lancement des mines ; 0,1 à 0,4 Md€ par an de soutien public et 1 Md€ de participations publiques sur deux ans.",
    fiche: fiche(
      "Participations publiques : 1 Md€ sur deux ans avec les mines (comptées en dette, pas en déficit).",
      "0,1 à 0,4 Md€ par an de soutien aux usines de recyclage et de raffinage.",
      "Budget de l'État (France 2030) ; investissements des industriels (Imerys, Veolia, Eramet…).",
      "Effet faible sur le déficit ; la dette augmente des participations, qui ont une valeur.",
      "Petit effet positif : usines, moins d'importations de métaux raffinés.",
      "Quelques milliers d'emplois industriels (mine, raffinage, recyclage).",
      "Court terme : procédures et recours. Moyen terme : premières productions. Long terme : une filière européenne moins dépendante de la Chine.",
      "Industriels et syndicats favorables ; écologistes et riverains hostiles aux mines, favorables au recyclage.",
      "Recours contre les mines, chute des prix des métaux, gisement de batteries usagées plus lent que prévu.",
    ),
  }),

  reforme({
    id: 'medicaments_souverains',
    nom: 'Médicaments essentiels : produire et stocker en Europe',
    categorie: 'souverainete',
    resume: "Entre 60 et 80 % des principes actifs des médicaments génériques utilisés en Europe sont fabriqués en Inde ou en Chine. Depuis le plan de juin 2023, une cinquantaine de médicaments essentiels très dépendants des importations sont ciblés et 14 projets de relocalisation ont été soutenus par France 2030. Relocaliser la production, imposer des stocks et des prix qui rémunèrent les génériques, ou les deux.",
    pedagogie: "Les pénuries d'antibiotiques et de paracétamol de l'hiver 2022-2023 ont révélé la dépendance de l'Europe : les génériques sont vendus si peu cher que leur production s'est concentrée en Asie, où les coûts sont plus bas. Relocaliser coûte cher : une usine de principes actifs en France produit plus cher qu'en Inde, il faut donc des aides à l'investissement, des prix d'achat plus élevés pour les médicaments fabriqués en Europe, ou des commandes garanties. Les stocks obligatoires (deux mois au minimum, jusqu'à quatre pour certains médicaments) protègent des ruptures courtes, pas d'un arrêt durable des approvisionnements. L'Union européenne prépare un règlement sur les médicaments critiques (proposé en 2025). Dans le jeu, la production relocalisée met la France à l'abri des pénuries de médicaments (écran Produire en France) et réduit les importations pharmaceutiques ; les prix plus élevés pèsent sur l'Assurance maladie.",
    pour: ["Moins de pénuries en pharmacie chaque hiver", "Des usines chimiques et des emplois qualifiés en France", "Moins de dépendance à l'Inde et à la Chine en cas de crise"],
    contre: ["Production plus chère : prix des génériques et dépenses de l'Assurance maladie en hausse", "Plusieurs années avant la mise en service des usines", "Une relocalisation isolée ne suffit pas : il faut tous les maillons (principes actifs, solvants, emballages)"],
    exemples: ["Plan du 13 juin 2023 : une cinquantaine de médicaments essentiels ciblés pour la relocalisation", "France 2030 : 14 projets de relocalisation soutenus, environ 50 M€ d'aides publiques", "Union européenne : proposition de règlement sur les médicaments critiques (2025)"],
    sources: [
      source("Gouvernement : dossier de presse sur la relocalisation des médicaments (13 juin 2023)", "https://info.gouv.fr/upload/media/organization/0001/01/sites_default_files_contenu_piece-jointe_2023_06_dp_relocalisation_production_medicaments_13_juin_2023_bd.pdf"),
      source("Direction générale des entreprises : accélérer la relocalisation des médicaments essentiels", "https://www.entreprises.gouv.fr/la-dge/actualites/france-2030-accelerer-la-relocalisation-des-medicaments-essentiels"),
      source("Manifeste gouvernemental pour les médicaments critiques (2025)", "https://www.entreprises.gouv.fr/files/files/presse/2025/manifeste_medicaments_critiques_FR.pdf"),
      source("Vie publique : médicaments critiques, les propositions de l'UE contre les pénuries", "https://www.vie-publique.fr/en-bref/297780-medicaments-critiques-les-propositions-de-lue-contre-les-penuries"),
      source("Assemblée nationale : question écrite sur la relocalisation des médicaments", "https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE17696.pdf"),
    ],
    options: [
      { id: 'relocaliser', nom: "Relocaliser une cinquantaine de principes actifs : aides et prix garantis", description: "Aides à l'investissement (0,3 Md€ par an pendant cinq ans) et prix d'achat plus élevés pour les médicaments produits en Europe (0,1 Md€ par an). Les usines ouvrent au bout de trois à quatre ans." },
      { id: 'stocks_prix', nom: "Stocks de quatre mois et prix plancher pour les génériques essentiels", description: "Les laboratoires doivent stocker plus et l'Assurance maladie ne baisse plus les prix des génériques essentiels : 0,4 Md€ par an, effet rapide sur les ruptures courtes." },
      { id: 'complet', nom: "Les deux : relocaliser et stocker", description: "La meilleure protection contre les pénuries, pour 0,35 Md€ d'aides pendant cinq ans et 0,5 Md€ par an de prix plus élevés." },
    ],
    delai: 2,
    effets: (e, o, age, a) => effetsMedicaments(e, o, age, a),
    piloter: piloterProtection('medicaments_souverains'),
    parametres: MEDICAMENTS,
    reactions: {
      relocaliser: { chocs: { retraites: 1.5, salaries: 1 } },
      stocks_prix: { chocs: { retraites: 1, salaries: 0.5 } },
      complet: { chocs: { retraites: 2, salaries: 1 }, credibilite: -0.01 },
    },
    axes: { marche: -0.3, social: 0.2, securite: 0.1 },
    positionsGroupesParOption: {
      relocaliser: groupes(0.7, 0.8, 0.6, 0.6, 0.6, 0.7, 0.6, 0.7, 0.6, 0.6, 0.7),
      stocks_prix: groupes(0.6, 0.6, 0.5, 0.4, 0.4, 0.5, 0.5, 0.6, 0.5, 0.4, 0.5),
      complet: groupes(0.6, 0.7, 0.5, 0.5, 0.6, 0.7, 0.6, 0.7, 0.6, 0.6, 0.7),
    },
    chiffrage: "Repères : 60 à 80 % des principes actifs des génériques utilisés en Europe fabriqués en Inde ou en Chine (manifeste gouvernemental, 2025) ; une cinquantaine de médicaments ciblés en 2023 ; 14 projets soutenus par France 2030 pour environ 50 M€ (Direction générale des entreprises). Hypothèses de jeu : 0,3 Md€ par an d'aides pendant cinq ans ; 0,1 à 0,5 Md€ par an de prix plus élevés pour l'Assurance maladie ; importations pharmaceutiques réduites d'environ 2 % ; production à l'abri des pénuries quatre ans après le lancement.",
    fiche: fiche(
      "Aides à l'investissement dès la première année : 0,3 Md€ par an pendant cinq ans (options relocaliser et complet).",
      "0,1 à 0,5 Md€ par an de prix plus élevés payés par l'Assurance maladie, durablement.",
      "Budget de l'État (France 2030) et Assurance maladie.",
      "Moins de 0,03 point de PIB de déficit par an.",
      "Petit effet positif : usines chimiques, moins d'importations.",
      "Quelques milliers d'emplois industriels qualifiés.",
      "Court terme : stocks et prix. Moyen terme : premières usines. Long terme : une production européenne des médicaments essentiels.",
      "Consensus politique large ; laboratoires favorables aux prix plus élevés ; Assurance maladie attentive aux coûts.",
      "Usines non rentables sans prix garantis, maillons manquants (solvants, emballages), pénuries d'autres médicaments.",
    ),
  }),

  reforme({
    id: 'filiere_batteries',
    nom: 'Batteries : réussir les gigafactories du Nord',
    categorie: 'souverainete',
    resume: "Trois gigafactories produisent ou démarrent dans les Hauts-de-France : ACC à Billy-Berclau (plus de 13 GWh, bientôt près de 26 GWh), Verkor à Dunkerque (16 GWh, inaugurée en décembre 2025) et AESC à Douai. Mais les batteries chinoises restent moins chères et la voiture électrique progresse moins vite que prévu. Soutenir la production, réserver les aides aux voitures à batteries européennes, ou les deux.",
    pedagogie: "La batterie représente une grande part du prix d'une voiture électrique (souvent 30 à 40 %). Si l'Europe ne la produit pas, elle importera la valeur ajoutée de l'automobile de demain, comme elle importe déjà ses panneaux solaires. Les usines européennes produisent plus cher que CATL ou BYD, qui ont l'avantage de l'échelle et du raffinage des métaux. Les États-Unis ont choisi un crédit d'impôt par kWh produit ; la France a créé en 2023 un crédit d'impôt pour les industries vertes et réserve son bonus écologique aux voitures dont la fabrication émet le moins (score environnemental), ce qui écarte la plupart des modèles produits en Chine. Dans le jeu, la production fait monter les exportations automobiles, baisse les importations d'équipements électriques et de voitures, et met la France à l'abri des pénuries de batteries (écran Produire en France).",
    pour: ["Garder en Europe la valeur ajoutée de la voiture électrique", "Des milliers d'emplois dans un bassin industriel en reconversion", "Moins de dépendance aux batteries chinoises"],
    contre: ["Coût budgétaire élevé par emploi créé", "Batteries européennes plus chères : voitures électriques plus chères", "Risque de représailles chinoises (cognac, porc, produits laitiers)"],
    exemples: ["ACC (Stellantis, Mercedes-Benz, TotalEnergies) : cinq millions de cellules produites en octobre 2026", "Verkor (Dunkerque) : gigafactory de 16 GWh inaugurée en décembre 2025", "États-Unis : crédit d'impôt à la production de batteries (2022)"],
    sources: [
      source("Electrive : ACC annonce cinq millions de cellules produites en France (octobre 2026)", "https://electrive.com/2026/10/12/acc-announces-five-million-battery-cells-made-in-france"),
      source("Connaissance des énergies : la gigafactory de Verkor inaugurée dans le Nord", "https://www.connaissancedesenergies.org/afp/voitures-electriques-la-gigafactory-de-batteries-de-verkor-inauguree-dans-le-nord-251211"),
      source("Techniques de l'ingénieur : gigafactories, quelle actualité en 2026 ?", "https://www.techniques-ingenieur.fr/actualite/articles/gigafactories-quelle-actualite-en-2026-155361/amp"),
      source("Automobile Propre : la France a sa première usine géante de batteries", "https://www.automobile-propre.com/articles/la-france-a-enfin-sa-premiere-usine-geante-de-batteries-pour-voitures-electriques"),
      source("Direction générale des entreprises : France Batterie, une filière compétitive et souveraine", "https://www.entreprises.gouv.fr/espace-presse/avec-france-batterie-la-france-structure-une-filiere-competitive-et-souveraine"),
    ],
    options: [
      { id: 'production', nom: "Crédit d'impôt à la production : environ 10 € par kWh fabriqué en France", description: "Une aide proportionnelle à la production plutôt qu'aux investissements : environ 0,5 Md€ par an une fois les usines à pleine capacité." },
      { id: 'bonus_europeen', nom: "Bonus et location sociale réservés aux voitures à batteries européennes", description: "Les aides à l'achat existantes sont réservées aux voitures dont la batterie est produite en Europe. Neutre pour le budget, mais le choix se réduit et les prix montent un peu ; Pékin proteste." },
      { id: 'complet', nom: "Les deux : produire et acheter européen", description: "Le plus d'effet sur les usines du Nord et la balance commerciale, pour 0,5 Md€ par an et des tensions avec la Chine." },
    ],
    delai: 2,
    parametres: BATTERIES,
    piloter: piloterProtection('filiere_batteries'),
    appliquer(e, o) { if (o !== 'production') decalerRelations(e, { chine: -3 }); },
    reactions: {
      production: { chocs: { salaries: 1.5, entrepreneurs: 1, jeunes: 0.5 } },
      bonus_europeen: { chocs: { salaries: 1, jeunes: -0.5, entrepreneurs: 0.5 } },
      complet: { chocs: { salaries: 2, entrepreneurs: 1, jeunes: -0.5 }, credibilite: -0.01 },
    },
    axes: { marche: -0.4, ecologie: 0.4, europe: 0.3 },
    axesParOption: { bonus_europeen: { marche: -0.5, ecologie: 0.3, europe: 0.4, securite: 0.2 } },
    positionsGroupesParOption: {
      production: groupes(0.7, 0.7, 0.6, 0.5, 0.3, 0.4, 0.5, 0.6, 0.6, 0.3, 0.5),
      bonus_europeen: groupes(0.7, 0.6, 0.5, 0.5, 0.6, 0.7, 0.5, 0.6, 0.5, 0.5, 0.6),
      complet: groupes(0.7, 0.7, 0.5, 0.5, 0.5, 0.6, 0.5, 0.6, 0.6, 0.4, 0.6),
    },
    chiffrage: "Repères : ACC, plus de 13 GWh puis près de 26 GWh, cinq millions de cellules produites en octobre 2026 (Electrive) ; Verkor, 16 GWh inaugurés en décembre 2025 (Connaissance des énergies). Hypothèses de jeu : environ 50 GWh produits en France à pleine capacité, 10 € par kWh, soit 0,5 Md€ par an de crédit d'impôt ; exportations de biens +0,05 %, importations −0,06 à −0,13 % ; hausse ponctuelle de 0,02 point des prix avec le bonus réservé.",
    fiche: fiche(
      "Faible : crédit d'impôt versé à mesure que les usines produisent.",
      "Jusqu'à 0,5 Md€ par an de crédit d'impôt ; le bonus réservé est neutre.",
      "Budget de l'État (impôt sur les sociétés) ; réorientation des aides à l'achat existantes.",
      "Environ 0,02 point de PIB de déficit par an.",
      "Usines qui tournent à pleine capacité, moins d'importations de batteries et de voitures.",
      "Plusieurs milliers d'emplois directs dans les Hauts-de-France, davantage chez les sous-traitants.",
      "Court terme : montée en cadence. Moyen terme : une filière rentable si la demande suit. Long terme : une industrie automobile électrique européenne.",
      "Syndicats et élus du Nord favorables ; Pékin hostile au bonus réservé ; libéraux réservés sur les aides.",
      "Demande de voitures électriques trop faible, concurrence chinoise, représailles commerciales.",
    ),
  }),

  reforme({
    id: 'semi_conducteurs',
    nom: 'Semi-conducteurs : produire des puces en France',
    categorie: 'strategiques',
    resume: "Le projet d'usine de STMicroelectronics et GlobalFoundries à Crolles (Isère), 7,5 Md€ dont 2,9 Md€ d'aides publiques autorisées par Bruxelles en 2023, a été suspendu en 2025. La France conçoit des puces mais en fabrique peu. Relancer une grande usine, miser sur les puces de puissance et la conception, ou porter un projet européen.",
    pedagogie: "Les puces sont partout : voitures, avions, armes, téléphones, centres de données. Les plus fines sont fabriquées à Taïwan et en Corée ; l'Europe produit environ 10 % des puces mondiales, surtout des puces dites matures pour l'automobile et l'industrie. Une usine coûte plusieurs milliards, met trois à quatre ans à sortir de terre et dépend de clients qui s'engagent à acheter : c'est faute de demande que le projet de Crolles a été suspendu. Le règlement européen sur les puces (2023) autorise les aides d'État pour les usines « premières en leur genre ». La France a une carte à jouer dans les puces de puissance (carbure de silicium, nitrure de gallium), indispensables aux voitures électriques et aux réseaux. Dans le jeu, la production en France fait monter les exportations d'électronique, réduit les importations et met la France à l'abri des pénuries de puces (écran Produire en France).",
    pour: ["Moins de vulnérabilité en cas de crise autour de Taïwan", "Une industrie de pointe et des emplois très qualifiés (Grenoble, Crolles, Tours, Rousset)", "Des puces pour l'automobile, la défense et l'énergie produites en Europe"],
    contre: ["Plusieurs milliards d'aides pour une seule usine", "Marché cyclique : surproduction et prix en baisse possibles", "La France seule n'a pas la taille : il faut des clients et des partenaires européens"],
    exemples: ["Crolles : projet ST-GlobalFoundries de 7,5 Md€ suspendu en 2025", "Allemagne : projet d'Intel à Magdebourg abandonné en 2025", "Règlement européen sur les puces (2023) : objectif de 20 % de la production mondiale en 2030"],
    sources: [
      source("eeNews Europe : la fab ST-GlobalFoundries prévue à Crolles ne se fera pas", "https://www.eenewseurope.com/fr/la-fab-st-glofo-prevue-a-crolles-ne-se-fera-pas/"),
      source("Bits&Chips : le projet d'usine FD-SOI de ST et GlobalFoundries suspendu", "https://bits-chips.com/article/st-gf-fdsoi-fab-paused-among-market-headwinds/"),
      source("All About Circuits : la France veut reconstruire une industrie des semi-conducteurs", "https://www.allaboutcircuits.com/news/frances-drive-to-rebuild-a-native-semiconductor-industry/"),
      source("TrendForce : deux projets d'usines de semi-conducteurs brusquement arrêtés", "https://www.trendforce.com/news/2025/01/29/news-two-semiconductor-fab-projects-abruptly-halted/"),
    ],
    options: [
      { id: 'crolles', nom: "Relancer la grande usine de Crolles : aides et commandes garanties", description: "Environ 3 Md€ d'aides sur cinq ans (0,6 Md€ par an) et des engagements d'achat de l'automobile et de la défense. Production au bout de trois ans." },
      { id: 'puissance_conception', nom: "Puces de puissance et conception : carbure de silicium, nitrure de gallium, processeurs", description: "Moins cher (0,4 Md€ par an), sur des marchés où la France est déjà bien placée, mais sans grande usine de puces avancées." },
      { id: 'europeen', nom: "Projet européen avec l'Allemagne et les Pays-Bas : une usine de puces avancées", description: "Environ 0,8 Md€ par an pendant six ans pour la part française ; la plus forte production à terme, mais quatre ans de délai et une négociation à plusieurs." },
    ],
    delai: 2,
    parametres: PUCES,
    piloter: piloterProtection('semi_conducteurs'),
    reactions: {
      crolles: { chocs: { salaries: 1, entrepreneurs: 1, jeunes: 0.5 }, credibilite: -0.01 },
      puissance_conception: { chocs: { entrepreneurs: 1, jeunes: 1 } },
      europeen: { chocs: { entrepreneurs: 1, jeunes: 0.5, salaries: 0.5 }, credibilite: -0.02 },
    },
    axes: { marche: -0.4, securite: 0.3, europe: 0.2 },
    axesParOption: { europeen: { marche: -0.3, europe: 0.7, securite: 0.3 } },
    positionsGroupesParOption: {
      crolles: groupes(0.7, 0.6, 0.6, 0.5, 0.4, 0.5, 0.4, 0.5, 0.3, 0.2, 0.4),
      puissance_conception: groupes(0.8, 0.7, 0.7, 0.6, 0.4, 0.4, 0.5, 0.5, 0.4, 0.2, 0.4),
      europeen: groupes(0.8, 0.8, 0.7, 0.4, -0.3, -0.4, 0.4, 0.6, 0.5, 0, 0.2),
    },
    chiffrage: "Repères : projet de Crolles de 7,5 Md€, 2,9 Md€ d'aides publiques autorisées en 2023, suspendu en 2025 (eeNews Europe, Bits&Chips). Hypothèses de jeu : 0,4 à 0,8 Md€ par an d'aides ; exportations de biens +0,05 à +0,12 % ; importations d'électronique en baisse ; production à l'abri des pénuries de puces au bout de quatre à cinq ans.",
    fiche: fiche(
      "Premières aides dès la première année ; production au bout de trois à quatre ans.",
      "0,4 à 0,8 Md€ par an pendant cinq à six ans (sans fin pour l'option conception).",
      "Budget de l'État (France 2030, aides autorisées par le règlement européen sur les puces) ; investissement des industriels.",
      "0,01 à 0,03 point de PIB de déficit par an.",
      "Exportations d'électronique en hausse, un peu de croissance potentielle en plus.",
      "Quelques milliers d'emplois très qualifiés, davantage chez les fournisseurs.",
      "Court terme : négociations et chantier. Moyen terme : production. Long terme : une Europe moins dépendante de l'Asie.",
      "Industriels et élus de l'Isère favorables ; débat sur le coût par emploi ; souverainistes réservés sur le projet européen.",
      "Partenaire qui se retire, marché en surproduction, retards de chantier.",
    ),
  }),

  reforme({
    id: 'spatial_souverain',
    nom: 'Spatial : lanceurs, constellation et défense spatiale',
    categorie: 'strategiques',
    resume: "La stratégie spatiale nationale présentée le 12 novembre 2025 prévoit plus de 16 Md€ d'ici 2030, et un commandement de l'espace a été inauguré à Toulouse. La constellation européenne de communications sécurisées IRIS² (348 satellites) doit commencer à être lancée en 2029. Soutenir les lanceurs réutilisables, accélérer les constellations, ou renforcer la défense spatiale.",
    pedagogie: "Le spatial est devenu une infrastructure critique : communications militaires, navigation (Galileo), observation de la Terre, météo, internet par satellite. SpaceX lance désormais la grande majorité des satellites mondiaux avec des fusées réutilisables, et Starlink domine l'internet par satellite : l'Ukraine en a mesuré l'intérêt et la dépendance. L'Europe a retrouvé un accès autonome à l'espace avec Ariane 6 (2024), mais ses lanceurs coûtent plus cher que les américains. Investir dans le spatial soutient une industrie de pointe (Toulouse, Bordeaux, Cannes, Les Mureaux) et l'influence de la France, mais les retombées économiques sont lentes et les grands programmes se négocient entre les pays de l'Agence spatiale européenne. Dans le jeu, la réforme renforce la souveraineté et l'influence, et un peu les exportations aéronautiques et spatiales.",
    pour: ["Ne pas dépendre de SpaceX et de Starlink pour les communications et l'accès à l'espace", "Une industrie de pointe, première d'Europe", "Protéger les satellites militaires des menaces (brouillage, satellites espions)"],
    contre: ["Dépenses élevées pour des retombées lentes", "Concurrence américaine très en avance (réutilisation, cadence de lancement)", "Programmes européens longs à négocier et à exécuter"],
    exemples: ["Stratégie spatiale nationale (12 novembre 2025) : plus de 16 Md€ d'ici 2030", "IRIS² : 348 satellites, premiers lancements en 2029", "États-Unis : la NASA achète des lancements à des entreprises privées (SpaceX), avec des coûts en forte baisse"],
    sources: [
      source("Vie publique : discours du président sur la stratégie spatiale nationale (12 novembre 2025)", "https://www.vie-publique.fr/discours/300917-emmanuel-macron-12112025-strategie-spatiale-nationale"),
      source("Élysée : inauguration du commandement de l'espace à Toulouse", "https://www.elysee.fr/emmanuel-macron/2025/11/12/inauguration-du-commandement-de-lespace-a-toulouse"),
      source("Commission européenne : IRIS² accéléré et renforcé (août 2026)", "https://defence-industry-space.ec.europa.eu/european-union-accelerating-and-reinforcing-iris2-2026-08-07_en"),
      source("Agence spatiale européenne : IRIS² renforcé et accéléré", "https://www.esa.int/Applications/Connectivity_and_Secure_Communications/IRIS2_reinforced_and_accelerated_as_implementation_advances"),
      source("Direction générale des entreprises : 30 nouveaux lauréats pour le New Space", "https://www.entreprises.gouv.fr/la-dge/actualites/letat-designe-30-nouveaux-laureats-pour-des-projets-sur-le-new-space"),
      source("CNES : rapport d'activité 2025", "https://cnes.fr/sites/default/files/2026-09/rapport-activite-cnes-2025.pdf"),
    ],
    options: [
      { id: 'lanceurs', nom: "Lanceurs réutilisables et micro-lanceurs : soutenir le New Space", description: "Commandes publiques de lancements, concours pour les jeunes entreprises, essais de réutilisation : 0,4 Md€ par an. Les premiers vols arrivent au bout de deux ans." },
      { id: 'constellation', nom: "Accélérer IRIS² et une constellation d'observation nationale", description: "Communications sécurisées et images pour les armées et l'agriculture : 0,5 Md€ par an, effets au bout de deux ans." },
      { id: 'defense_spatiale', nom: "Commandement de l'espace : surveillance et protection des satellites", description: "Satellites patrouilleurs, radars et télescopes de surveillance, protection contre le brouillage : 0,6 Md€ par an de crédits militaires en plus." },
    ],
    delai: 2,
    parametres: SPATIAL,
    reactions: {
      lanceurs: { chocs: { jeunes: 1, entrepreneurs: 1 } },
      constellation: { chocs: { jeunes: 0.5, entrepreneurs: 0.5, agriculteurs: 0.5 } },
      defense_spatiale: { chocs: { retraites: 0.5, salaries: 0.3 } },
    },
    axes: { securite: 0.4, europe: 0.3, marche: -0.2 },
    axesParOption: { lanceurs: { marche: 0.1, europe: 0.2, securite: 0.2 }, defense_spatiale: { securite: 0.8, rigueur: -0.1 } },
    positionsGroupesParOption: {
      lanceurs: groupes(0.8, 0.7, 0.7, 0.6, 0.4, 0.4, 0.5, 0.5, 0.3, 0, 0.3),
      constellation: groupes(0.8, 0.8, 0.7, 0.5, 0.2, 0.2, 0.5, 0.6, 0.5, 0.1, 0.3),
      defense_spatiale: groupes(0.8, 0.7, 0.7, 0.8, 0.7, 0.7, 0.4, 0.4, 0, -0.4, -0.1),
    },
    chiffrage: "Repères : plus de 16 Md€ prévus d'ici 2030 par la stratégie spatiale nationale (Vie publique) ; IRIS² : 348 satellites, premiers lancements en 2029 (Commission européenne). Hypothèses de jeu : 0,4 à 0,6 Md€ par an en plus ; souveraineté +1 à +1,5 et influence +0,3 à +0,5 ; exportations aéronautiques et spatiales légèrement en hausse avec les lanceurs.",
    fiche: fiche(
      "Faible : commandes et appels à projets la première année.",
      "0,4 à 0,6 Md€ par an.",
      "Budget de l'État (recherche spatiale, défense) ; investissements privés du New Space.",
      "Environ 0,02 point de PIB de déficit par an.",
      "Effet faible et lent sur la croissance ; une industrie de pointe préservée.",
      "Emplois très qualifiés à Toulouse, Bordeaux, Cannes et aux Mureaux.",
      "Court terme : commandes. Moyen terme : premiers vols et satellites. Long terme : un accès autonome et moins cher à l'espace.",
      "Large soutien ; la gauche radicale réservée sur la militarisation de l'espace.",
      "Échecs de lancement, retards des programmes européens, concurrence américaine.",
    ),
  }),

  reforme({
    id: 'economie_guerre',
    nom: 'Économie de guerre : munitions, drones et stocks',
    categorie: 'strategiques',
    resume: "En novembre 2026, l'État a commandé 50 000 obus de 155 mm à KNDS France et cofinance le triplement des capacités de son usine de La Chapelle-Saint-Ursin (Cher). Passer de commandes à l'unité à une production de masse : munitions, drones, stocks stratégiques.",
    pedagogie: "La guerre en Ukraine a montré qu'un conflit de haute intensité consomme en quelques jours ce que l'industrie produisait en un an. Depuis 2022, le gouvernement parle d'« économie de guerre » : les cadences de production des obus et des canons CAESAR ont été multipliées, les délais de fabrication raccourcis. Mais les industriels n'investissent que s'ils ont des commandes sur plusieurs années, et la défense ne représente qu'une petite part de l'industrie. Les drones changent la donne : peu chers, produits par milliers, ils exigent une filière de masse, loin des grands programmes. Les stocks stratégiques (munitions, pièces, métaux) coûtent cher à entretenir mais évitent la rupture. Dans le jeu, la réforme fait monter les exportations d'armement, met la France à l'abri des pénuries de munitions, et les stocks réduisent la dépendance aux métaux critiques.",
    pour: ["Tenir dans un conflit long et aider l'Ukraine", "Des usines et des emplois industriels dans les territoires", "Des exportations d'armement en hausse"],
    contre: ["Des milliards qui manquent à d'autres priorités", "Des stocks qui coûtent cher à entretenir et vieillissent", "Risque de surcapacités si les tensions retombent"],
    exemples: ["KNDS France : 50 000 obus de 155 mm commandés en novembre 2026, capacités triplées à La Chapelle-Saint-Ursin", "Canons CAESAR : cadence triplée depuis 2022", "Ukraine : plusieurs millions de drones produits par an"],
    sources: [
      source("EDR Magazine : la France commande 50 000 obus de 155 mm à KNDS", "https://www.edrmagazine.eu/france-orders-50000-155-mm-shells-from-knds-and-invests-in-increasing-prodcution-capacity-at-la-chapelle-saint-ursin"),
      source("Defence Industry Europe : la France cofinance le triplement des capacités de production d'obus", "https://defence-industry.eu/france-orders-50000-artillery-shells-from-knds-and-co-funds-plan-to-triple-capacity-at-its-la-chapelle-saint-ursin-plant/"),
      source("Militär Aktuell : la France augmente sa production d'obus d'artillerie", "https://militaeraktuell.at/en/france-increases-artillery-ammunition-production-to-150000-shells-per-year/"),
      source("Theatrum Belli : KNDS France et les Forges de Tarbes signent un contrat pluriannuel", "https://theatrum-belli.com/knds-france-signe-avec-les-forges-de-tarbes-un-contrat-pluriannuel-de-3-ans-reconductible/?pdf=373329"),
      source("Army Recognition : KNDS France triple la production de CAESAR", "https://armyrecognition.com/news/army-news/2025/artillery-production-knds-france-triples-caesar-output-and-aims-to-double-it-again-by-2026"),
    ],
    options: [
      { id: 'munitions', nom: "Obus et missiles : commandes sur cinq ans et capacités triplées", description: "Commandes pluriannuelles garanties et cofinancement des usines : 1 Md€ par an de crédits militaires en plus. Les cadences montent au bout d'un an." },
      { id: 'drones', nom: "Drones et lutte anti-drones : une filière de masse", description: "Commandes par milliers aux petites entreprises comme aux grands groupes, essais en conditions réelles : 1 Md€ par an, effets rapides." },
      { id: 'stocks_strategiques', nom: "Stocks stratégiques : munitions, pièces détachées et métaux critiques", description: "Des stocks pour tenir plusieurs mois de conflit et résister à un embargo sur les métaux (terres rares, cobalt, nickel) : 0,6 Md€ par an." },
    ],
    delai: 1,
    parametres: GUERRE,
    piloter: piloterProtection('economie_guerre'),
    noteExtra: (e, a) => {
      if (a.option !== 'stocks_strategiques') return null;
      const tr = baisseLocale(e, a, 'economie_guerre', 'terresRares');
      return tr < -0.005 ? `dépendance aux terres rares −${points(tr)}` : null;
    },
    reactions: {
      munitions: { chocs: { salaries: 0.5, retraites: 0.5, jeunes: -0.5 } },
      drones: { chocs: { entrepreneurs: 0.5, jeunes: 0.3 } },
      stocks_strategiques: { chocs: { retraites: 0.5 } },
    },
    axes: { securite: 0.8, rigueur: -0.2, marche: -0.2 },
    positionsGroupesParOption: {
      munitions: groupes(0.8, 0.7, 0.8, 0.8, 0.7, 0.6, 0.4, 0.4, -0.2, -0.7, -0.4),
      drones: groupes(0.8, 0.7, 0.8, 0.8, 0.7, 0.6, 0.4, 0.4, -0.1, -0.6, -0.3),
      stocks_strategiques: groupes(0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.5, 0.4, 0, -0.5, -0.2),
    },
    chiffrage: "Repères : 50 000 obus de 155 mm commandés à KNDS France, livrables en 2029 et 2030, et triplement des capacités de La Chapelle-Saint-Ursin (EDR Magazine, Defence Industry Europe) ; contrat de 60 000 à 150 000 corps d'obus sur 2026-2028 avec les Forges de Tarbes (Theatrum Belli). Hypothèses de jeu : 0,6 à 1 Md€ par an de crédits en plus ; exportations de biens +0,02 à +0,04 % ; dépendance aux terres rares réduite de 5 points avec les stocks.",
    fiche: fiche(
      "Commandes dès la première année.",
      "0,6 à 1 Md€ par an, au-delà de la loi de programmation militaire.",
      "Budget de l'État (défense) ; investissements des industriels garantis par les commandes.",
      "Environ 0,03 point de PIB de déficit par an.",
      "Effet modeste et positif : usines, exportations d'armement.",
      "Plusieurs milliers d'emplois industriels (Bourges, Tarbes, Roanne, sous-traitants).",
      "Court terme : commandes. Moyen terme : cadences multipliées. Long terme : une armée capable de tenir un conflit long.",
      "Droite, centre et RN favorables ; gauche radicale hostile ; débat sur les exportations d'armes.",
      "Surcapacités si les tensions retombent, pénuries de composants (poudres, explosifs, puces).",
    ),
  }),

  reforme({
    id: 'cloud_souverain',
    nom: 'Cloud souverain : héberger les données sensibles en Europe',
    categorie: 'strategiques',
    resume: "Le décret de 2026 sur les données sensibles oblige les administrations et six groupements publics à les héberger chez des prestataires qualifiés SecNumCloud, à l'abri des lois extraterritoriales. Mi-2026, seule une petite vingtaine de services étaient qualifiés. Étendre l'obligation, réserver la commande publique aux offres européennes, ou aider les entreprises à migrer.",
    pedagogie: "Trois géants américains (Amazon, Microsoft, Google) détiennent environ deux tiers du marché européen du cloud. Leurs données peuvent être réclamées par la justice américaine (Cloud Act), même stockées en Europe. La qualification SecNumCloud de l'ANSSI garantit un hébergement à l'abri de ces lois, mais les offres qualifiées sont moins nombreuses, parfois moins complètes, et plus chères. Les obligations protègent les données sensibles (santé, défense, impôts) mais coûtent aux administrations et aux entreprises ; une préférence européenne dans la commande publique crée un marché pour les acteurs français, au risque de tensions avec Washington. Dans le jeu, la réforme renforce la souveraineté et met la France à l'abri des ruptures de services numériques (écran Produire en France).",
    pour: ["Protéger les données de santé, de défense et des impôts des lois étrangères", "Un marché pour les acteurs français et européens du cloud", "Moins de dépendance en cas de crise avec les États-Unis"],
    contre: ["Offres qualifiées moins nombreuses, moins complètes et plus chères", "Migrations longues et coûteuses pour les administrations", "Tensions commerciales avec les États-Unis"],
    exemples: ["Décret de 2026 : données sensibles définies, six groupements d'intérêt public assujettis", "Loi « SREN » (2024) : hébergement qualifié pour les données sensibles de l'État", "Allemagne : clouds souverains pour les administrations"],
    sources: [
      source("Banque des territoires : SecNumCloud, six GIP assujettis, les données sensibles enfin définies", "https://www.banquedesterritoires.fr/secnumcloud-6-gip-assujettis-les-donnees-sensibles-enfin-definies"),
      source("ANSSI : le cloud", "https://cyber.gouv.fr/enjeux-technologiques/cloud/"),
      source("Banque des territoires : l'ANSSI défend la solidité du label SecNumCloud", "https://www.banquedesterritoires.fr/souverainete-numerique-lanssi-defend-la-solidite-du-label-secnumcloud"),
      source("Banque des territoires : élargir l'offre SecNumCloud ou imposer des obligations strictes", "https://www.banquedesterritoires.fr/souverainete-numerique-entre-necessite-delargir-loffre-secnumcloud-et-menace-dobligations-strictes"),
      source("Assemblée nationale : question écrite sur le cloud souverain", "https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE12798.pdf"),
    ],
    options: [
      { id: 'obligation_etendue', nom: "Étendre l'obligation aux hôpitaux, aux collectivités et aux opérateurs vitaux", description: "Données de santé, collectivités et opérateurs d'importance vitale hébergés en cloud qualifié : 0,3 Md€ par an de surcoût pour le public, et un peu plus cher pour les entreprises concernées." },
      { id: 'commande_publique', nom: "Préférence européenne dans la commande publique numérique", description: "Les marchés publics de cloud et de logiciels sont réservés aux offres à l'abri des lois extraterritoriales : 0,2 Md€ par an de surcoût, un marché pour les acteurs européens, et Washington proteste." },
      { id: 'credits_cloud', nom: "Crédit d'impôt pour la migration des PME vers un cloud européen", description: "Les PME et les start-up qui migrent vers une offre européenne déduisent une partie du coût : environ 0,2 Md€ par an." },
    ],
    delai: 2,
    parametres: CLOUD,
    piloter: piloterProtection('cloud_souverain'),
    appliquer(e, o) { if (o === 'commande_publique') decalerRelations(e, { etatsUnis: -3 }); },
    reactions: {
      obligation_etendue: { chocs: { fonctionnaires: -0.5, entrepreneurs: -0.5, jeunes: 0.5 } },
      commande_publique: { chocs: { entrepreneurs: 0.5, jeunes: 0.5 } },
      credits_cloud: { chocs: { entrepreneurs: 1 } },
    },
    axes: { securite: 0.4, europe: 0.4, marche: -0.2 },
    axesParOption: { credits_cloud: { marche: 0.2, fiscal: -0.2, europe: 0.3 } },
    positionsGroupesParOption: {
      obligation_etendue: groupes(0.6, 0.6, 0.5, 0.5, 0.5, 0.6, 0.5, 0.6, 0.6, 0.6, 0.6),
      commande_publique: groupes(0.5, 0.6, 0.4, 0.4, 0.6, 0.7, 0.5, 0.6, 0.6, 0.7, 0.7),
      credits_cloud: groupes(0.7, 0.6, 0.7, 0.6, 0.4, 0.3, 0.5, 0.3, 0.3, -0.2, 0),
    },
    chiffrage: "Repères : décret de 2026 sur les données sensibles, six GIP assujettis (Banque des territoires) ; une petite vingtaine de services qualifiés SecNumCloud mi-2026 (ANSSI). Hypothèses de jeu : 0,2 à 0,3 Md€ par an de surcoût pour les administrations ou de crédit d'impôt ; souveraineté +0,8 à +1,5 ; hausse ponctuelle de 0,01 point des prix avec l'obligation étendue ; relations avec les États-Unis −3 avec la préférence européenne.",
    fiche: fiche(
      "Migrations des systèmes publics étalées sur plusieurs années.",
      "0,2 à 0,3 Md€ par an.",
      "Budget de l'État et des hôpitaux ; impôt sur les sociétés (crédit d'impôt).",
      "Environ 0,01 point de PIB de déficit par an.",
      "Petit effet positif sur l'écosystème numérique français ; coûts plus élevés pour les utilisateurs.",
      "Emplois dans les centres de données et chez les éditeurs français.",
      "Court terme : surcoûts et migrations. Moyen terme : offres européennes plus nombreuses. Long terme : des données sensibles à l'abri.",
      "Consensus sur le principe ; entreprises réservées sur les coûts ; Washington hostile à la préférence européenne.",
      "Offres insuffisantes, retards de migration, rétorsions commerciales américaines.",
    ),
  }),

  reforme({
    id: 'centres_donnees',
    nom: "Centres de données : accueillir l'industrie de l'IA",
    categorie: 'strategiques',
    resume: "Au sommet sur l'IA de février 2025, 109 Md€ d'investissements privés ont été annoncés, surtout dans des centres de données, et 35 sites prêts à l'emploi ont été identifiés. L'électricité nucléaire, abondante et peu carbonée, est un atout. Accueillir les projets clés en main, sous conditions, ou miser sur le calcul public.",
    pedagogie: "Entraîner et faire tourner les modèles d'intelligence artificielle demande d'immenses centres de données : un campus d'un gigawatt consomme autant qu'une ville d'un million d'habitants. La France a des arguments (électricité bas carbone, réseau solide, foncier industriel) et des contraintes (délais de raccordement, eau pour le refroidissement, acceptation locale). Ces centres créent peu d'emplois directs une fois construits, mais attirent l'écosystème de l'IA et consomment l'électricité qui serait sinon exportée. Les serveurs et les puces sont importés (États-Unis, Taïwan). Dans le jeu, les centres de données augmentent la consommation d'électricité de l'onglet Énergie et réduisent les exportations d'électricité ; ils apportent de l'investissement et un peu de croissance potentielle.",
    pour: ["Des dizaines de milliards d'investissements privés", "Valoriser l'électricité nucléaire plutôt que l'exporter à bas prix", "Attirer l'écosystème de l'IA en France"],
    contre: ["Peu d'emplois une fois construits", "Électricité et eau en concurrence avec d'autres usages", "Serveurs et puces importés : dépendance aux fournisseurs américains et asiatiques"],
    exemples: ["Sommet sur l'IA (février 2025) : 109 Md€ d'investissements privés annoncés", "Émirats arabes unis : campus d'IA d'un gigawatt annoncé en France", "Irlande : les centres de données consomment plus d'un cinquième de l'électricité du pays"],
    sources: [
      source("Public Sénat : 109 milliards d'euros d'investissements privés dans l'IA", "https://www.publicsenat.fr/actualites/economie/intelligence-artificielle-emmanuel-macron-annonce-109-milliards-deuros-dinvestissements-prives"),
      source("Gouvernement : IA, une nouvelle impulsion pour la stratégie nationale", "https://www.info.gouv.fr/actualite/ia-une-nouvelle-impulsion-pour-la-strategie-nationale"),
      source("Ifri : intelligence artificielle et centres de données (2025)", "https://www.ifri.org/sites/default/files/2025-05/ifri_buffard_rochegonde_ia_centres_donnees_2025.pdf"),
      source("Ministère de l'Économie : rencontres sur les centres de données", "https://www.economie.gouv.fr/node/3239124"),
    ],
    options: [
      { id: 'cles_en_main', nom: "Sites clés en main : raccordement prioritaire et procédures accélérées", description: "Les grands projets deviennent d'intérêt national majeur : environ 5 Md€ d'investissements privés par an pendant huit ans, et 2 TWh d'électricité consommés en plus chaque année." },
      { id: 'conditions', nom: "Accueillir sous conditions : chaleur récupérée, eau économisée, données en Europe", description: "Moins de projets (3 Md€ par an, 1,2 TWh de plus chaque année), mais mieux intégrés : chaleur récupérée pour les réseaux de chaleur, refroidissement sans eau potable." },
      { id: 'calcul_public', nom: "Supercalculateurs publics et IA souveraine pour la recherche", description: "0,4 Md€ par an pour des supercalculateurs ouverts aux chercheurs et aux start-up : moins d'investissement privé, plus de souveraineté." },
    ],
    delai: 2,
    effets: (e, o, age, a) => effetsDonnees(e, o, age, a),
    parametres: DONNEES,
    noteExtra: (e, a, age) => `centres de données : +${arrondi(twhCentresDonnees(a.option, age, a), 1)} TWh d'électricité consommés par an`,
    reactions: {
      cles_en_main: { chocs: { entrepreneurs: 1.5, jeunes: -0.5, retraites: -0.5 } },
      conditions: { chocs: { entrepreneurs: 0.5, jeunes: 0.5 } },
      calcul_public: { chocs: { jeunes: 1, entrepreneurs: 0.5 } },
    },
    axes: { marche: 0.3, ecologie: -0.2 },
    axesParOption: { conditions: { marche: 0, ecologie: 0.2, europe: 0.2 }, calcul_public: { marche: -0.3, rigueur: -0.1, securite: 0.2 } },
    positionsGroupesParOption: {
      cles_en_main: groupes(0.8, 0.7, 0.8, 0.6, 0.3, 0.1, 0.3, 0, -0.6, -0.7, -0.4),
      conditions: groupes(0.6, 0.7, 0.5, 0.4, 0.2, 0.2, 0.5, 0.6, 0.4, 0, 0.2),
      calcul_public: groupes(0.6, 0.7, 0.6, 0.4, 0.3, 0.3, 0.5, 0.6, 0.5, 0.4, 0.5),
    },
    chiffrage: "Repères : 109 Md€ d'investissements privés annoncés en février 2025 (Public Sénat) ; 35 sites identifiés (gouvernement). Hypothèses de jeu : 3 à 5 Md€ par an d'investissements privés pendant huit ans, dont environ 20 % de serveurs importés ; 0,3 à 2 TWh d'électricité consommés en plus chaque année, jusqu'à 24 TWh, autant d'électricité qui n'est plus exportée (60 €/MWh) ; croissance potentielle +0,004 à +0,01 point.",
    fiche: fiche(
      "Quasi nul pour le budget, sauf le calcul public (0,4 Md€ par an).",
      "Très faible : accompagnement des projets et raccordements, payés par le tarif de réseau.",
      "Investisseurs privés (fonds, géants du numérique) ; budget de la recherche pour le calcul public.",
      "Pas d'effet notable sur le déficit ; recettes fiscales locales en plus.",
      "Investissement en hausse pendant les chantiers ; un peu de croissance potentielle.",
      "Emplois de chantier, peu d'emplois permanents (quelques dizaines par centre).",
      "Court terme : chantiers. Moyen terme : consommation d'électricité en hausse. Long terme : un pôle européen de l'IA, si l'électricité suit.",
      "Entreprises et élus des sites favorables ; écologistes et riverains réservés (eau, électricité, paysages).",
      "Conflits d'usage de l'électricité et de l'eau, projets abandonnés, dépendance aux puces américaines.",
    ),
  }),
];

// ======================================================================
// ÉVÉNEMENTS
// ======================================================================
export const EVENEMENTS_INDUSTRIE = [
  {
    id: 'mine_lithium_contestation', titre: "Mine de lithium : l'Allier se mobilise", pays: FR, unique: true,
    condition: (e) => enCours(e, 'metaux_critiques', ['mines', 'complet'], 2),
    probabilite: () => 0.35,
    description: () => "Des associations dénoncent la consommation d'eau de l'usine de conversion, le trafic de camions et les risques pour la forêt. Un recours est déposé contre l'autorisation environnementale ; une manifestation rassemble plusieurs milliers de personnes.",
    choix: [
      { id: 'concertation', texte: "Rouvrir la concertation : garanties sur l'eau, transport par rail, suivi indépendant", effets: (e) => { ajuster(e, 'metaux_critiques', 'gain', 0.85); return { chocs: { jeunes: 1, retraites: 0.5 }, texte: "Le calendrier glisse d'environ six mois ; la contestation reflue." }; } },
      { id: 'tenir', texte: "Tenir : projet d'intérêt national majeur, procédure accélérée", effets: () => ({ chocs: { jeunes: -2, retraites: -0.5, salaries: 0.5 }, instabilite: 0.02, texte: "Le chantier avance ; les opposants promettent de poursuivre devant les tribunaux." }) },
      { id: 'recyclage', texte: "Renoncer à la mine et miser sur le recyclage", effets: (e) => { basculer(e, 'metaux_critiques', 'recyclage'); return { chocs: { jeunes: 2 }, souverainete: -1, texte: "Le projet minier est gelé ; la dépendance au lithium importé restera forte." }; } },
    ],
  },
  {
    id: 'batteries_prix_chinois', titre: 'Batteries chinoises à prix cassés', pays: FR, unique: true,
    condition: (e) => enCours(e, 'filiere_batteries', null, 4),
    probabilite: () => 0.3,
    description: () => "Les fabricants chinois baissent leurs prix de 20 % : les constructeurs européens hésitent à s'engager sur les cellules des usines du Nord, qui tournent en dessous de leur capacité.",
    choix: [
      { id: 'antidumping', texte: "Demander à Bruxelles des droits antidumping sur les batteries", effets: (e) => { decalerRelations(e, { chine: -4 }); return { relations: { ue: 1 }, chocs: { salaries: 1.5 }, texte: "La Commission ouvre une enquête ; Pékin menace le cognac et les produits laitiers." }; } },
      { id: 'soutenir', texte: "Augmenter l'aide à la production pendant deux ans (coût en hausse de 25 %)", effets: (e) => { ajuster(e, 'filiere_batteries', 'cout', 1.25); return { chocs: { salaries: 1, entrepreneurs: -0.5 }, texte: "Les usines tiennent leurs cadences, au prix d'un soutien public plus élevé." }; } },
      { id: 'laisser', texte: "Laisser le marché trancher", effets: (e) => { ajuster(e, 'filiere_batteries', 'gain', 0.7); return { chocs: { salaries: -2 }, souverainete: -1, texte: "Une ligne de production est mise en sommeil ; les syndicats dénoncent un abandon." }; } },
    ],
  },
  {
    id: 'puces_partenaire', titre: 'Semi-conducteurs : le partenaire industriel veut plus', pays: FR, unique: true,
    condition: (e) => enCours(e, 'semi_conducteurs', ['crolles', 'europeen'], 4),
    probabilite: () => 0.3,
    description: () => "Le marché des puces se retourne. Le partenaire industriel du projet demande des aides supplémentaires et des engagements d'achat fermes, faute de quoi il reportera la construction.",
    choix: [
      { id: 'accepter', texte: "Accepter : 25 % d'aides en plus et des commandes publiques garanties", effets: (e) => { ajuster(e, 'semi_conducteurs', 'cout', 1.25); return { credibilite: -0.01, chocs: { salaries: 0.5 }, texte: "Le chantier continue ; la Cour des comptes s'interroge sur le coût par emploi." }; } },
      { id: 'refuser', texte: "Refuser et chercher un autre partenaire", effets: (e) => { ajuster(e, 'semi_conducteurs', 'gain', 0.6); return { souverainete: -1, texte: "Le projet est réduit : une partie de la production prévue ne verra pas le jour." }; } },
    ],
  },
  {
    id: 'lanceur_echec', titre: "Échec d'un tir : le lanceur réutilisable explose", pays: FR, unique: true,
    condition: (e) => enCours(e, 'spatial_souverain', ['lanceurs'], 8),
    probabilite: () => 0.2,
    description: () => "Le premier vol d'essai du lanceur réutilisable soutenu par l'État se termine par une explosion peu après le décollage. Les images font le tour du monde.",
    choix: [
      { id: 'poursuivre', texte: "Poursuivre : les échecs font partie du développement (coût en hausse de 10 %)", effets: (e) => { ajuster(e, 'spatial_souverain', 'cout', 1.1); return { chocs: { jeunes: 0.5 }, texte: "Le deuxième prototype est commandé ; SpaceX a connu les mêmes échecs." }; } },
      { id: 'reduire', texte: "Réduire la voilure et revenir aux lanceurs éprouvés", effets: (e) => { ajuster(e, 'spatial_souverain', 'gain', 0.7); return { influence: -0.5, texte: "Le programme est ralenti ; la start-up licencie une partie de ses ingénieurs." }; } },
    ],
  },
  {
    id: 'obus_allies', titre: "L'Ukraine et des alliés demandent des obus", pays: FR, unique: true,
    condition: (e) => enCours(e, 'economie_guerre', ['munitions'], 4),
    probabilite: () => 0.35,
    description: () => "Les nouvelles lignes de production tournent. Kiev et plusieurs pays d'Europe centrale demandent à acheter une partie des obus destinés aux stocks de l'armée française.",
    choix: [
      { id: 'vendre', texte: "Vendre une partie de la production aux alliés", effets: () => ({ relations: { ukraine: 5, pologne: 3 }, influence: 1, depensesExceptionnelles: -0.3, texte: "Les livraisons partent vers l'est ; les stocks français se reconstituent plus lentement." }) },
      { id: 'stocks', texte: "Priorité aux stocks français", effets: () => ({ relations: { ukraine: -2 }, souverainete: 1, texte: "L'armée reconstitue ses réserves ; Kiev exprime sa déception." }) },
    ],
  },
  {
    id: 'cloud_washington', titre: 'Cloud : Washington dénonce une discrimination', pays: FR, unique: true,
    condition: (e) => enCours(e, 'cloud_souverain', ['commande_publique', 'obligation_etendue'], 2),
    probabilite: () => 0.3,
    description: () => "Le représentant américain au Commerce accuse la France d'exclure les entreprises américaines de ses marchés publics et évoque des droits de douane sur les vins et les cosmétiques.",
    choix: [
      { id: 'tenir', texte: "Tenir : la protection des données n'est pas négociable", effets: () => ({ relations: { etatsUnis: -3, ue: 1 }, souverainete: 1, texte: "Paris obtient le soutien de plusieurs capitales européennes ; la menace de droits de douane demeure." }) },
      { id: 'coentreprises', texte: "Accepter les offres hébergées par des coentreprises françaises qualifiées", effets: (e) => { ajuster(e, 'cloud_souverain', 'gain', 0.8); return { relations: { etatsUnis: 2 }, texte: "Les géants américains s'associent à des groupes français ; la souveraineté réelle de ces offres fait débat." }; } },
    ],
  },
  {
    id: 'centre_donnees_eau', titre: "Centre de données géant : l'eau et l'électricité en question", pays: FR, unique: true,
    condition: (e) => enCours(e, 'centres_donnees', ['cles_en_main', 'conditions'], 4),
    probabilite: () => 0.3,
    description: () => "En pleine sécheresse, un campus de centres de données d'un gigawatt prévoit de prélever de l'eau dans la nappe locale. Les agriculteurs et les élus voisins s'insurgent ; RTE rappelle que le raccordement mobilisera une ligne à très haute tension.",
    choix: [
      { id: 'refroidissement', texte: "Imposer un refroidissement sans eau potable et la récupération de chaleur", effets: (e) => { ajuster(e, 'centres_donnees', 'gain', 0.9); return { chocs: { agriculteurs: 1.5, jeunes: 1 }, texte: "Le projet est retardé de quelques mois mais mieux accepté." }; } },
      { id: 'maintenir', texte: "Maintenir le projet tel quel", effets: () => ({ chocs: { agriculteurs: -2, jeunes: -1, entrepreneurs: 1 }, texte: "Le chantier démarre ; un recours est déposé par des associations locales." }) },
    ],
  },
];
