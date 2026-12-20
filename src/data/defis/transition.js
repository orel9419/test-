/**
 * Transition écologique et énergétique : solaire, gaz renouvelables
 * (biométhane, hydrogène), sobriété, réseaux électriques, adaptation au
 * changement climatique.
 *
 * Interactions : le solaire, l'hydrogène et les réseaux décalent la
 * trajectoire de référence de l'onglet Énergie (capacités installées,
 * consommation électrique) ; leur coût et leurs gains économiques sont portés
 * par la réforme elle-même, pour ne rien compter deux fois. Les émissions
 * évitées font baisser les volumes de pétrole et de gaz importés (facture
 * énergétique et commerce extérieur). L'adaptation réduit les dégâts des
 * canicules, des sécheresses et des inondations du catalogue d'événements.
 */
import { FR, prix, rampe, arrondi, enCours, fiche, source, groupes, reforme, effetsOption, cumuler, drapeau, ajuster } from './outils.js';

// ======================================================================
// 1. SOLAIRE
// ======================================================================
/**
 * gw : GW installés chaque année en plus de la trajectoire de référence ;
 * soutien : Md€ par an et par GW ajouté (complément de rémunération, tarifs
 * d'achat des petites toitures). Hypothèses de jeu.
 */
const SOLAIRE = {
  ppe_haute: { gw: 2, soutien: 0.04 },
  toitures: { gw: 1, soutien: 0.06 },
  acceleration: { gw: 3.5, soutien: 0.045 },
};
/** GW de solaire installés en plus de la référence (au plus quinze ans de programme). */
export function solaireEnPlus(o, age, a) {
  const s = SOLAIRE[o] ?? SOLAIRE.ppe_haute;
  return s.gw * (a?.pilotage?.gain ?? 1) * Math.min(15, Math.max(0, age) / 4);
}
function effetsSolaire(e, o, age, a) {
  const s = SOLAIRE[o] ?? SOLAIRE.ppe_haute;
  const k = a?.pilotage?.gain ?? 1;
  const gw = solaireEnPlus(o, age, a);
  // Électricité en plus (1,15 TWh par GW) : surtout exportée à midi, à des prix qui baissent quand le solaire se
  // développe (cannibalisation), et un peu de gaz évité dans les centrales françaises
  const valeur = 0.04 * gw * Math.max(0.3, 1 - gw / 60);
  return {
    depenses: { ecologieEnergie: s.soutien * gw * prix(e) * (a?.pilotage?.cout ?? 1) },
    soldeEnergie: valeur,
    emissionsEvitees: 0.05 * gw,
    // Panneaux et onduleurs importés (Chine surtout) : environ 0,15 Md€ par GW
    importations: 0.025 * s.gw * k * rampe(age, 2),
    chomageStructurel: -0.01 * s.gw * k * rampe(age, 4),
    potentielBonus: 0.001 * s.gw * k,
    souverainete: 0.05 * gw,
  };
}

// ======================================================================
// 2. GAZ RENOUVELABLES
// ======================================================================
/** Électricité consommée par les électrolyseurs (TWh par an), un TWh de plus chaque année pendant dix ans. */
export const hydrogeneTWh = (o, age, a) => (o === 'biomethane' ? 0 : Math.min(10, Math.max(0, age - 8) / 4) * (a?.pilotage?.gain ?? 1));
const GAZ = {
  biomethane: { depenses: { ecologieEnergie: 0.1 }, delai: 2, montee: 24, emissions: 3.6, souverainete: 1, chomage: -0.01, prix: [0.04, 2] },
  hydrogene: { depenses: { ecologieEnergie: 0.45 }, delai: 8, montee: 24, emissions: 2.5, souverainete: 1, potentiel: 0.005, chomage: -0.005 },
  les_deux: { depenses: { ecologieEnergie: 0.55 }, delai: 4, montee: 24, emissions: 6.1, souverainete: 2, potentiel: 0.005, chomage: -0.015, prix: [0.04, 2] },
};
function effetsGaz(e, o, age, a) {
  // L'électricité des électrolyseurs n'est plus exportée (environ 60 € le MWh)
  return cumuler(effetsOption(e, GAZ[o] ?? GAZ.biomethane, age, a), { soldeEnergie: -0.06 * hydrogeneTWh(o, age, a) });
}

// ======================================================================
// 4. RÉSEAUX ÉLECTRIQUES
// ======================================================================
/** Électrification (TWh par an) et solaire (GW par an) rendus possibles par des raccordements plus rapides. */
const RESEAUX = {
  raccordements: { twh: 0.6, gw: 0.3 },
  garantie_publique: { twh: 0.4, gw: 0.2 },
  adaptation: { twh: 0, gw: 0 },
};
function effetsReseaux(e, o, age, a) {
  const r = RESEAUX[o] ?? RESEAUX.raccordements;
  const ans = Math.min(15, Math.max(0, age - 4) / 4) * (a?.pilotage?.gain ?? 1);
  const twh = r.twh * ans;
  const gw = r.gw * ans;
  // Électricité consommée à la place du pétrole et du gaz (0,55 Mt de CO2 par TWh), moins d'électricité exportée
  return cumuler(effetsOption(e, PARAMS_RESEAUX[o] ?? PARAMS_RESEAUX.raccordements, age, a), {
    emissionsEvitees: 0.55 * twh + 0.05 * gw,
    soldeEnergie: -0.06 * twh + 0.035 * gw,
  });
}
const PARAMS_RESEAUX = {
  raccordements: { prix: [0.04, 4], prive: 3, finPrive: 40, delai: 4, montee: 16, potentiel: 0.008, souverainete: 0.5, chomage: -0.01 },
  garantie_publique: { capital: [10, 10], prix: [-0.02, 4], prive: 2, finPrive: 40, delai: 4, montee: 16, potentiel: 0.006, souverainete: 0.5, chomage: -0.008 },
  adaptation: { prix: [0.03, 4], prive: 1.5, finPrive: 40, delai: 4, montee: 20, potentiel: 0.002, chomage: -0.01 },
};

export const REFORMES_TRANSITION = [
  reforme({
    id: 'plan_solaire',
    nom: 'Accélérer le solaire',
    categorie: 'energie', vehicule: 'décret',
    vote: false, // programmation pluriannuelle de l'énergie et appels d'offres : décrets et arrêtés
    resume: "La programmation de l'énergie (PPE3, décret du 12 février 2026) vise 48 GW de solaire en 2030 et 55 à 80 GW en 2035, contre environ 30 GW fin 2025. Choisir le haut de la fourchette, miser sur les toitures, ou accélérer au rythme allemand.",
    pedagogie: "Le solaire est l'électricité nouvelle la moins chère à construire, et il s'installe en quelques mois. Mais il produit l'été, à midi, quand la France exporte déjà beaucoup et que les prix de marché sont bas : plus on en installe, moins chaque kWh rapporte (on parle de cannibalisation), et plus il faut des réseaux, des batteries et un soutien public pour garantir un revenu aux producteurs. La PPE3 a plafonné les appels d'offres à 2,9 GW par an jusqu'en 2028, avec une clause de revoyure en 2027. Autre limite : les panneaux et les onduleurs viennent à plus de 80 % de Chine. Dans le jeu, les GW ajoutés apparaissent dans l'onglet Énergie (capacités, production) ; leur coût de soutien et leurs gains (électricité exportée, gaz évité) sont portés par la réforme.",
    pour: ["Électricité la moins chère à construire, installée en quelques mois", "Moins de gaz brûlé dans les centrales et plus d'électricité à exporter", "Des emplois d'installation dans tous les territoires"],
    contre: ["Production concentrée l'été à midi : prix bas, parfois négatifs, et soutien public qui augmente", "Panneaux et onduleurs importés de Chine à plus de 80 %", "Concurrence avec les terres agricoles (agrivoltaïsme)"],
    exemples: ["Allemagne : plus de 14 GW de solaire installés par an depuis 2023", "France : obligation d'ombrières solaires sur les grands parkings (loi d'accélération des énergies renouvelables, 2023)", "PPE3 : objectif de 48 GW en 2030 (54 GW dans le projet initial)"],
    sources: [
      source("Maire-info : la PPE enfin publiée, le soutien aux renouvelables maintenu", "https://www.maire-info.com/anergie/la-programmation-pluriannuelle-de-lenergie-enfin-publiee-le-soutien-aux-energies-renouvelables-maintenu-article-30480"),
      source("DLA Piper : la feuille de route énergétique 2026-2035 de la France", "https://www.dlapiper.com/insights/publications/2026/03/france-s-2026-2035-energy-roadmap"),
      source("Connaissance des énergies : ce que contient la PPE3", "https://www.connaissancedesenergies.org/ppe-3-ce-que-contient-la-feuille-de-route-tant-attendue?sstc=u82381nl183411"),
      source("Réseau Action Climat : analyse détaillée de la PPE3", "https://reseauactionclimat.org/wp-content/uploads/2026/03/analyse-detaillee-ppe3-rac-1.pdf"),
      source("Réussir : PPE3, les objectifs du solaire et de l'agrivoltaïsme", "https://www.reussir.fr/fruits-legumes/ppe-3-et-objectifs-pour-l-energie-solaire-les-filieres-photovoltaiques-et-agrivoltaiques-entre"),
    ],
    options: [
      { id: 'ppe_haute', nom: "Viser le haut de la fourchette : 80 GW en 2035", description: "Appels d'offres relevés après la clause de revoyure de 2027 : environ 2 GW de plus chaque année que la trajectoire de référence. Soutien public d'environ 40 M€ par an pour chaque GW ajouté." },
      { id: 'toitures', nom: "Priorité aux toitures, aux parkings et aux friches", description: "Obligations élargies (bâtiments neufs, entrepôts, parkings), guichet unique, tarif d'achat simplifié pour les petites installations : 1 GW de plus par an, sans toucher aux terres agricoles, mais un soutien plus cher par kWh." },
      { id: 'acceleration', nom: "Rythme allemand : 7 GW par an, appels d'offres doublés et agrivoltaïsme", description: "3,5 GW de plus chaque année et des batteries pour décaler la production vers le soir. Le plus d'électricité, mais des prix de marché qui s'effondrent à midi et des terres agricoles convoitées." },
    ],
    delai: 1,
    effets: (e, o, age, a) => effetsSolaire(e, o, age, a),
    noteExtra: (e, a, age) => `+${arrondi(solaireEnPlus(a.option, age, a), 1)} GW de solaire au-delà de la trajectoire de référence`,
    reactions: {
      ppe_haute: { chocs: { jeunes: 1.5, entrepreneurs: 0.5, agriculteurs: -0.5 } },
      toitures: { chocs: { jeunes: 1, entrepreneurs: 0.5 } },
      acceleration: { chocs: { jeunes: 2.5, agriculteurs: -2, retraites: -0.5 }, credibilite: -0.01 },
    },
    axes: { ecologie: 0.8, europe: 0.1 },
    axesParOption: { acceleration: { ecologie: 1, marche: -0.1 }, toitures: { ecologie: 0.7, marche: 0.1 } },
    positionsGroupesParOption: {
      ppe_haute: groupes(0.6, 0.6, 0.4, -0.2, -0.6, -0.7, 0.2, 0.7, 0.9, 0.6, 0.5),
      toitures: groupes(0.7, 0.7, 0.6, 0.3, -0.2, -0.2, 0.5, 0.7, 0.8, 0.5, 0.5),
      acceleration: groupes(0.2, 0.3, 0, -0.6, -0.9, -0.9, -0.1, 0.6, 1, 0.7, 0.4),
    },
    chiffrage: "Repères : environ 30 GW fin 2025 ; PPE3 : 48 GW en 2030 et 55 à 80 GW en 2035, appels d'offres plafonnés à 2,9 GW par an jusqu'en 2028 (Maire-info, DLA Piper). Hypothèses de jeu : 1,15 TWh par GW et par an ; soutien public de 40 à 60 M€ par an et par GW ajouté ; électricité en plus valorisée environ 35 €/MWh, de moins en moins à mesure que le solaire se développe ; panneaux importés pour environ 0,15 Md€ par GW.",
    fiche: fiche(
      "Faible : appels d'offres et obligations par décret, guichet unique pour les toitures.",
      "Monte avec les GW installés : environ 0,3 à 0,6 Md€ par an après huit ans selon l'option (soutien aux producteurs).",
      "Budget de l'État (charges de service public de l'énergie) ; les réseaux sont payés par le tarif d'acheminement.",
      "Coût budgétaire en partie compensé par l'électricité exportée et le gaz évité ; peu d'effet sur la dette.",
      "Petit effet positif : investissements, électricité exportée ; les panneaux importés en limitent la portée.",
      "Plusieurs milliers d'emplois d'installation et de maintenance par GW et par an.",
      "Court terme : chantiers rapides. Moyen terme : prix négatifs à midi, besoin de batteries. Long terme : une électricité plus abondante si les réseaux suivent.",
      "Écologistes et filière favorables ; RN et une partie de la droite préfèrent le nucléaire ; agriculteurs divisés sur l'agrivoltaïsme.",
      "Cannibalisation des prix, dépendance aux panneaux chinois, conflits d'usage des sols, saturation des réseaux.",
    ),
  }),

  reforme({
    id: 'gaz_renouvelables',
    nom: 'Biométhane et hydrogène décarboné',
    categorie: 'energie',
    resume: "Le biométhane injecté dans les réseaux a atteint 13,6 TWh en 2025 ; la PPE vise 44 TWh en 2030. La stratégie hydrogène révisée en avril 2025 vise 4,5 GW d'électrolyseurs en 2030, avec environ 4 Md€ de soutien. Remplacer une partie du gaz importé et de l'hydrogène fabriqué à partir de gaz fossile.",
    pedagogie: "Le biométhane vient de la méthanisation : des déchets agricoles, des effluents d'élevage et des biodéchets fermentent et produisent un gaz injecté dans le réseau. Il coûte deux à trois fois plus cher que le gaz fossile. Depuis le 1er janvier 2026, les fournisseurs de gaz doivent en incorporer une part (certificats de production de biogaz) : le surcoût passe sur la facture des abonnés au gaz plutôt que sur le budget. L'hydrogène est aujourd'hui fabriqué à partir de gaz fossile (raffineries, engrais) ; le produire par électrolyse, avec l'électricité nucléaire et renouvelable, le décarbone, mais il reste cher et la France a revu ses objectifs à la baisse en 2025 (4,5 GW au lieu de 6,5 GW en 2030). Dans le jeu, les émissions évitées font baisser les importations de gaz ; les électrolyseurs consomment de l'électricité qui n'est plus exportée.",
    pour: ["Moins de gaz importé (Norvège, gaz naturel liquéfié américain et qatari)", "Des revenus pour les agriculteurs et une valorisation des déchets", "Décarboner l'industrie lourde (raffineries, engrais, acier)"],
    contre: ["Biométhane deux à trois fois plus cher que le gaz fossile : la facture des abonnés augmente", "Méthaniseurs parfois contestés (odeurs, camions, cultures dédiées)", "Hydrogène par électrolyse coûteux : projets reportés partout en Europe"],
    exemples: ["France : première production européenne de gaz renouvelable en 2025 (803 sites d'injection)", "Stratégie hydrogène révisée en avril 2025 : 4,5 GW en 2030, 8 GW en 2035", "Certificats de production de biogaz : obligation des fournisseurs depuis 2026"],
    sources: [
      source("Ministère de la Transition écologique : le biogaz", "https://www.ecologie.gouv.fr/politiques-publiques/biogaz"),
      source("Panorama des gaz renouvelables 2025", "https://www.natrangroupe.com/sites/default/files/pa/panorama-gaz-renouvelables-2025.pdf"),
      source("Connaissance des énergies : la France première productrice de gaz renouvelable en Europe", "https://www.connaissancedesenergies.org/afp/la-france-se-hisse-la-premiere-place-de-la-production-de-gaz-renouvelable-en-europe-260409"),
      source("Iddri : quel avenir pour le biogaz ?", "https://www.iddri.org/sites/default/files/PDF/Publications/Catalogue%20Iddri/D%C3%A9cryptage/202510-IB0625-biogaz.pdf"),
      source("Ministère de l'Économie : la stratégie nationale hydrogène actualisée", "https://www.economie.gouv.fr/actualites/le-gouvernement-actualise-la-strategie-nationale-de-lhydrogene-decarbone"),
      source("France Hydrogène : décryptage de la stratégie révisée", "https://www.france-hydrogene.org/app/uploads/sites/4/2025/09/France-Hydrogene_Decryptage-SNH-II.pdf"),
    ],
    options: [
      { id: 'biomethane', nom: "Biométhane : tenir 44 TWh en 2030 grâce aux certificats de production", description: "Obligation d'incorporation relevée chaque année et accompagnement des projets agricoles. Environ 3 TWh de plus par an que la tendance : le surcoût passe sur les factures de gaz." },
      { id: 'hydrogene', nom: "Hydrogène décarboné : 4 Md€ de soutien à la production, priorité à l'industrie", description: "Contrats de soutien pour les électrolyseurs des raffineries, des usines d'engrais et de la sidérurgie. Environ 0,45 Md€ par an ; l'électricité consommée n'est plus exportée." },
      { id: 'les_deux', nom: "Les deux : biométhane et hydrogène", description: "Le plus d'émissions évitées et de gaz importé en moins, pour 0,55 Md€ par an et une hausse modérée des factures de gaz." },
    ],
    effets: (e, o, age, a) => effetsGaz(e, o, age, a),
    parametres: GAZ,
    noteExtra: (e, a, age) => (a.option === 'biomethane' ? null : `électrolyseurs : ${arrondi(hydrogeneTWh(a.option, age, a), 1)} TWh d'électricité consommés par an`),
    reactions: {
      biomethane: { chocs: { agriculteurs: 2, jeunes: 1, retraites: -0.5 } },
      hydrogene: { chocs: { jeunes: 1, entrepreneurs: 1, salaries: 0.5 }, credibilite: -0.01 },
      les_deux: { chocs: { agriculteurs: 2, jeunes: 1.5, entrepreneurs: 1, retraites: -0.5 }, credibilite: -0.02 },
    },
    axes: { ecologie: 0.8, marche: -0.1 },
    positionsGroupesParOption: {
      biomethane: groupes(0.6, 0.7, 0.5, 0.5, 0.2, 0.1, 0.6, 0.6, 0.6, 0.2, 0.4),
      hydrogene: groupes(0.7, 0.6, 0.6, 0.3, 0, 0.1, 0.4, 0.5, 0.4, 0.2, 0.4),
      les_deux: groupes(0.6, 0.6, 0.5, 0.2, -0.1, 0, 0.4, 0.6, 0.6, 0.3, 0.4),
    },
    chiffrage: "Repères : 13,6 TWh de biométhane injectés en 2025, objectif de 44 TWh en 2030 ; stratégie hydrogène : 4,5 GW en 2030 et environ 4 Md€ pour le mécanisme de soutien (ministère de l'Économie). Hypothèses de jeu : 0,2 Mt de CO2 évitée par TWh de gaz fossile remplacé ; jusqu'à 18 TWh de biométhane en plus de la tendance ; jusqu'à 2,5 Mt évitées par l'hydrogène dans l'industrie ; un TWh d'électricité de plus consommé chaque année par les électrolyseurs, valorisé 60 €/MWh à l'export.",
    fiche: fiche(
      "Faible pour le biométhane (obligation des fournisseurs) ; premiers contrats de soutien à l'hydrogène dès la deuxième année.",
      "0,1 à 0,55 Md€ par an sur le budget ; le biométhane coûte surtout aux abonnés au gaz (quelques pour cent de la facture).",
      "Factures de gaz (certificats) et budget de l'État (soutien à l'hydrogène).",
      "Effet limité sur le déficit ; la facture de gaz importé baisse avec les émissions.",
      "Peu d'effet immédiat ; moins de gaz importé et une industrie lourde décarbonée à long terme.",
      "Emplois agricoles et industriels dans les territoires (méthaniseurs, électrolyseurs).",
      "Court terme : hausse modérée des factures de gaz. Moyen terme : production en hausse. Long terme : moins de dépendance au gaz importé.",
      "Agriculteurs et industriels favorables ; riverains des méthaniseurs et associations de consommateurs réservés.",
      "Projets d'hydrogène retardés ou abandonnés, contestation locale, cultures détournées vers la méthanisation.",
    ),
  }),

  reforme({
    id: 'sobriete_energetique',
    nom: 'Sobriété énergétique',
    categorie: 'energie',
    resume: "En 2022, le plan de sobriété visait −10 % de consommation d'énergie en deux ans ; la consommation de gaz et d'électricité a baissé d'environ 12 % sur un an (corrigée du climat). Pérenniser l'effort : État exemplaire, bâtiments tertiaires, ou tarifs progressifs.",
    pedagogie: "La sobriété consiste à consommer moins sans changer d'équipement : chauffer moins fort, éteindre l'éclairage inutile, réguler les bâtiments. C'est l'économie d'énergie la moins chère, mais elle dépend des comportements et s'essouffle quand la crise passe. Le décret tertiaire impose déjà aux bâtiments de plus de 1 000 m² de réduire leur consommation de 40 % en 2030 par rapport à 2010, avec peu de contrôles. Une tarification progressive (bonus-malus selon la consommation) est la plus efficace sur le papier mais pénalise les logements mal isolés et les familles nombreuses. Dans le jeu, le gaz et le pétrole économisés réduisent les importations par les émissions évitées ; l'électricité économisée est exportée.",
    pour: ["L'économie d'énergie la moins coûteuse et la plus rapide", "Moins de gaz importé : protège contre les crises de prix", "L'hiver 2022-2023 a montré qu'une baisse de 10 % était possible"],
    contre: ["Efficacité qui s'érode une fois la crise passée", "Contraintes mal acceptées (19 °C, éclairage)", "Le bonus-malus pénalise les logements mal isolés et les familles nombreuses"],
    exemples: ["France, 2022 : plan de sobriété et baisse d'environ 12 % de la consommation de gaz et d'électricité sur un an", "Acte 2 du plan (2023) : −40 % de consommation d'énergie en 2050 par rapport à 2019", "Décret tertiaire : −40 % en 2030 pour les bâtiments de plus de 1 000 m²"],
    sources: [
      source("Ministère de la Transition écologique : plan de sobriété, acte 2", "https://www.ecologie.gouv.fr/plan-sobriete-acte-2-mobilisation-se-poursuit"),
      source("Dossier de presse : sobriété énergétique, acte 2", "https://www.ecologie.gouv.fr/sites/default/files/documents/DP_sobriete_2.pdf"),
      source("Gouvernement : sobriété énergétique, cinq annonces pour aller plus loin", "https://www.info.gouv.fr/actualite/sobriete-energetique-cinq-annonces-pour-aller-plus-loin"),
      source("Sénat : rapport sur la sobriété énergétique", "https://www.senat.fr/rap/r22-867/r22-86715.html"),
    ],
    options: [
      { id: 'etat_exemplaire', nom: "Plan de sobriété : État et collectivités exemplaires, campagne nationale", description: "Chauffage à 19 °C dans les bâtiments publics, éclairage réduit, pilotage des consommations, campagne d'information. Environ 0,1 Md€ par an, effet rapide mais limité." },
      { id: 'tertiaire', nom: "Décret tertiaire renforcé et contrôlé : −40 % en 2030", description: "Contrôles et sanctions pour les bureaux, commerces et entrepôts de plus de 1 000 m², travaux des bâtiments publics (0,3 Md€ par an). Environ 3 Md€ par an de travaux privés pendant cinq ans." },
      { id: 'bonus_malus', nom: "Tarifs progressifs : bonus pour les sobres, malus au-delà d'un seuil", description: "Un premier niveau de consommation moins cher, un malus au-delà, selon la taille du foyer. Neutre pour le budget, le plus efficace, mais impopulaire auprès des ménages mal logés." },
    ],
    parametres: {
      etat_exemplaire: { depenses: { ecologieEnergie: 0.1 }, delai: 0, montee: 4, emissions: 2.5, soldeEnergie: 0.3, souverainete: 0.3 },
      tertiaire: { depenses: { logement: 0.3 }, prive: 3, finPrive: 20, delai: 2, montee: 20, emissions: 4, soldeEnergie: 0.4, souverainete: 0.5, chomage: -0.01 },
      bonus_malus: { delai: 1, montee: 8, emissions: 5, soldeEnergie: 0.5, souverainete: 0.7, prix: [0.05, 0] },
    },
    reactions: {
      etat_exemplaire: { chocs: { jeunes: 1, retraites: -0.5, fonctionnaires: -0.5 } },
      tertiaire: { chocs: { entrepreneurs: -2, jeunes: 1 } },
      bonus_malus: { chocs: { retraites: -2, salaries: -1, agriculteurs: -1, jeunes: 1 }, credibilite: 0.01 },
    },
    axes: { ecologie: 0.7, rigueur: 0.1 },
    axesParOption: { bonus_malus: { ecologie: 0.9, fiscal: 0.2, social: 0.2 } },
    positionsGroupesParOption: {
      etat_exemplaire: groupes(0.7, 0.7, 0.6, 0.4, 0.1, 0.1, 0.5, 0.6, 0.8, 0.3, 0.4),
      tertiaire: groupes(0.5, 0.5, 0.3, -0.2, -0.5, -0.4, 0.2, 0.6, 0.8, 0.5, 0.5),
      bonus_malus: groupes(0, 0.1, -0.2, -0.6, -0.8, -0.9, -0.3, 0.3, 0.6, 0.1, 0.1),
    },
    chiffrage: "Repères : objectif de −10 % en deux ans (2022), baisse d'environ 12 % de la consommation de gaz et d'électricité sur un an, objectif de −40 % en 2050 (ministère de la Transition écologique). Hypothèses de jeu : de 2,5 à 5 Mt de CO2 évitées par an selon l'option ; électricité économisée exportée (0,3 à 0,5 Md€ par an) ; hausse ponctuelle de 0,05 point des prix avec le bonus-malus.",
    fiche: fiche(
      "Très faible pour le plan de sobriété ; travaux des bâtiments publics pour le décret tertiaire.",
      "0,1 à 0,3 Md€ par an ; le bonus-malus est neutre pour le budget.",
      "Budget de l'État ; travaux privés financés par les entreprises (environ 3 Md€ par an) ; bonus financés par les malus.",
      "Effet négligeable sur le déficit ; la facture d'énergie importée baisse.",
      "Neutre à court terme ; moins d'énergie importée, plus de travaux dans le bâtiment.",
      "Emplois du bâtiment avec le décret tertiaire.",
      "Court terme : économies rapides. Moyen terme : risque de relâchement. Long terme : bâtiments plus sobres.",
      "Écologistes favorables ; entreprises réservées sur les contrôles ; ménages hostiles au malus.",
      "Effet qui s'érode, sentiment de contrainte, injustice pour les logements mal isolés.",
    ),
  }),

  reforme({
    id: 'reseaux_electriques',
    nom: 'Investir dans les réseaux électriques',
    categorie: 'energie',
    resume: "Le schéma décennal de RTE prévoit près de 100 Md€ d'investissements d'ici 2040, et Enedis chiffre ses besoins à 96 Md€ sur 2022-2040. Sans réseaux, ni usines électrifiées, ni pompes à chaleur, ni renouvelables : accélérer les raccordements, financer moins cher, ou adapter le réseau au climat.",
    pedagogie: "Électrifier l'économie (voitures, chauffage, industrie, centres de données) et ajouter des éoliennes et du solaire suppose de renforcer les lignes, de construire des postes et de raccorder des milliers de projets qui attendent parfois des années. Ces investissements sont payés par le tarif d'acheminement (TURPE) inclus dans toutes les factures d'électricité : la Commission de régulation de l'énergie estime l'effet du schéma de RTE à environ +1 % par an hors inflation pour les ménages jusqu'en 2040. La puissance publique peut accélérer les procédures, garantir les emprunts pour baisser le coût du financement, ou faire porter l'effort sur la résistance aux tempêtes et aux canicules. Dans le jeu, des raccordements plus rapides augmentent l'électrification et le solaire de la trajectoire de référence (onglet Énergie).",
    pour: ["Condition de l'électrification et de la réindustrialisation", "Raccorde plus vite les usines et les projets d'énergie", "Moins de coupures lors des tempêtes et des canicules"],
    contre: ["Hausse du tarif de réseau sur toutes les factures", "Chantiers longs et contestés (lignes à très haute tension)", "Garanties publiques : un risque pour les finances de l'État"],
    exemples: ["Schéma décennal de RTE : près de 100 Md€ d'ici 2040, dont 37 Md€ pour raccorder 22 GW d'éolien en mer", "Enedis : 96 Md€ d'investissements sur 2022-2040", "Plan d'adaptation du réseau de RTE au changement climatique (2025)"],
    sources: [
      source("CRE : avis sur le schéma décennal de développement du réseau de RTE (février 2026)", "https://www.cre.fr/fileadmin/Documents/Communiques_de_presse/2026/260223_CP_CRE_SDDR_RTE.pdf"),
      source("Enedis : contribution au débat public sur le schéma décennal", "https://www.debatpublic.fr/sites/default/files/2026-01/SDDR-CA50-Enedis.pdf"),
      source("Vie publique : le développement du réseau de transport électrique à l'horizon 2040", "https://www.vie-publique.fr/en-bref/297381-le-developpement-du-reseau-de-transport-electrique-lhorizon-2040"),
      source("Banque des territoires : un plan à 100 milliards d'euros pour moderniser le réseau électrique", "https://www.banquedesterritoires.fr/un-plan-100-milliards-deuros-pour-moderniser-le-reseau-electrique"),
      source("Connaissance des énergies : le plan d'adaptation du réseau de RTE au changement climatique", "https://www.connaissancedesenergies.org/afp/rte-presente-son-plan-dadaptation-de-son-reseau-electrique-au-changement-climatique-250212"),
    ],
    options: [
      { id: 'raccordements', nom: "Accélérer les raccordements : postes électriques, files d'attente, procédures", description: "Délais d'instruction réduits, raccordement prioritaire des projets industriels, environ 3 Md€ par an d'investissements de réseau en plus, payés par le tarif d'acheminement (hausse ponctuelle des prix)." },
      { id: 'garantie_publique', nom: "Financer moins cher : garantie de l'État et prêts de la Caisse des dépôts", description: "Prêts publics d'environ 1 Md€ par an pendant dix ans (la dette augmente, pas le déficit) : le coût du capital baisse, la hausse du tarif est contenue." },
      { id: 'adaptation', nom: "Un réseau résistant au climat : lignes enfouies, postes protégés des crues et des canicules", description: "Environ 1,5 Md€ par an d'investissements de réseau : moins de coupures et de dégâts lors des tempêtes et des inondations." },
    ],
    effets: (e, o, age, a) => effetsReseaux(e, o, age, a),
    parametres: PARAMS_RESEAUX,
    reactions: {
      raccordements: { chocs: { entrepreneurs: 2, jeunes: 1, retraites: -1, salaries: -0.5 } },
      garantie_publique: { chocs: { entrepreneurs: 1.5, jeunes: 1 }, credibilite: -0.02 },
      adaptation: { chocs: { retraites: 1, agriculteurs: 1, salaries: -0.5 } },
    },
    axes: { ecologie: 0.5, marche: 0.1 },
    axesParOption: { garantie_publique: { ecologie: 0.5, rigueur: -0.2, marche: -0.2 } },
    positionsGroupesParOption: {
      raccordements: groupes(0.7, 0.6, 0.7, 0.5, 0.3, 0.3, 0.4, 0.4, 0.5, 0, 0.2),
      garantie_publique: groupes(0.6, 0.6, 0.4, 0.2, 0, 0.2, 0.4, 0.6, 0.6, 0.4, 0.5),
      adaptation: groupes(0.6, 0.6, 0.5, 0.5, 0.3, 0.4, 0.6, 0.6, 0.7, 0.4, 0.5),
    },
    chiffrage: "Repères : près de 100 Md€ pour RTE d'ici 2040, 96 Md€ pour Enedis sur 2022-2040, effet estimé à +1 % par an hors inflation sur le tarif des ménages (CRE). Hypothèses de jeu : 1,5 à 3 Md€ par an d'investissements en plus pendant dix ans ; électrification accélérée de 0,4 à 0,6 TWh par an et solaire de 0,2 à 0,3 GW par an ; 0,55 Mt de CO2 évitée par TWh d'électricité qui remplace des fossiles ; électricité consommée en France plutôt qu'exportée (60 €/MWh).",
    fiche: fiche(
      "Aucun pour le budget (sauf les prêts de la Caisse des dépôts) : les investissements sont faits par RTE et Enedis.",
      "Payé par le tarif d'acheminement : quelques euros par an et par foyer en plus chaque année.",
      "Factures d'électricité ; prêts publics avec l'option garantie (environ 1 Md€ par an, remboursés par les gestionnaires de réseau).",
      "Pas d'effet sur le déficit ; les prêts augmentent la dette brute.",
      "Investissements en plus, usines raccordées plus vite, électrification des usages.",
      "Emplois de chantiers (lignes, postes, câbles) et dans l'industrie raccordée.",
      "Court terme : hausse des tarifs de réseau. Moyen terme : files d'attente résorbées. Long terme : un réseau prêt pour l'électrification.",
      "Industriels et filières renouvelables favorables ; associations de consommateurs attentives aux factures ; riverains des lignes hostiles.",
      "Hausse des factures, retards de chantiers, contentieux sur les tracés.",
    ),
  }),

  reforme({
    id: 'adaptation_climat',
    nom: 'Adaptation au changement climatique',
    categorie: 'energie', vehicule: 'PLF',
    resume: "Le troisième plan national d'adaptation (mars 2025) prépare la France à +2,7 °C en 2050 et +4 °C en 2100 ; le fonds de prévention des risques naturels (« fonds Barnier ») dispose d'environ 300 M€ en 2025. Financer la prévention des inondations, l'eau, les forêts et les bâtiments, ou réformer l'assurance des catastrophes naturelles.",
    pedagogie: "S'adapter, c'est réduire les dégâts d'un climat qui change déjà : digues et zones d'expansion des crues, villes et écoles rafraîchies, forêts replantées avec des essences résistantes, réseaux d'eau économes. Chaque euro de prévention évite plusieurs euros de dégâts, mais les bénéfices sont invisibles tant que la catastrophe n'arrive pas, ce qui pousse à sous-investir. Le régime des catastrophes naturelles (une surprime sur tous les contrats d'assurance habitation) est sous tension : les sinistres liés à la sécheresse et aux inondations augmentent. Un rapport de l'Assemblée nationale relève que le plan de 2025 a été lancé à budgets quasi constants. Dans le jeu, l'adaptation réduit les dégâts et les pertes d'activité des canicules, des sécheresses et des inondations.",
    pour: ["Des dégâts évités bien supérieurs aux coûts, selon la plupart des évaluations", "Protège les agriculteurs, les communes et les assureurs", "Rend le régime des catastrophes naturelles soutenable"],
    contre: ["Bénéfices invisibles tant que la catastrophe n'arrive pas", "Dépense nouvelle en période de redressement des comptes", "Surprime d'assurance en hausse pour tous les ménages (option assurance)"],
    exemples: ["Troisième plan national d'adaptation (10 mars 2025) : 51 mesures, trajectoire de référence à +4 °C en 2100", "Pays-Bas : programme Delta, financé chaque année pour protéger le pays des crues", "Fonds Barnier : environ 300 M€ en 2025"],
    sources: [
      source("Ministère de la Transition écologique : le gouvernement lance le plan national d'adaptation", "https://www.ecologie.gouv.fr/actualites/gouvernement-lance-nouveau-plan-national-dadaptation-changement-climatique"),
      source("Ministère de la Transition écologique : le troisième plan national d'adaptation", "https://www.ecologie.gouv.fr/dossiers/france-sadapte/3e-plan-national-dadaptation-changement-climatique"),
      source("Assemblée nationale : rapport d'information sur le financement de l'adaptation", "https://www.assemblee-nationale.fr/dyn/17/rapports/cion_fin/l17b1666_rapport-information.pdf"),
      source("Agence européenne pour l'environnement : le plan d'adaptation français", "https://climate-adapt.eea.europa.eu/en/news-archive/french-third-national-adaptation-plan"),
      source("Point d'avancement du plan d'adaptation (juin 2026)", "https://www.ecologie.gouv.fr/sites/default/files/documents/Point_d_avancement_du_PNACC_juin_2026.pdf"),
    ],
    options: [
      { id: 'fonds_barnier', nom: "Tripler le fonds de prévention des risques naturels : 0,9 Md€ par an", description: "Digues, zones d'expansion des crues, relocalisation des habitations les plus exposées. Les dégâts des inondations baissent d'environ 30 % en quatre ans." },
      { id: 'plan_adaptation', nom: "Financer le plan d'adaptation : 2,5 Md€ par an", description: "Eau, forêts, écoles et bâtiments, infrastructures, agriculture. Les dégâts des sécheresses et des inondations baissent d'environ un tiers en cinq ans." },
      { id: 'assurance', nom: "Assurance des catastrophes naturelles : surprime relevée, prévention obligatoire", description: "La surprime payée sur les contrats d'habitation augmente, les travaux de prévention deviennent obligatoires dans les zones à risque. Presque rien pour le budget, mais les primes augmentent." },
    ],
    delai: 2,
    parametres: {
      fonds_barnier: { depenses: { ecologieEnergie: 0.6 }, delai: 4, montee: 16, potentiel: 0.001 },
      plan_adaptation: { depenses: { ecologieEnergie: 1.5, agriculture: 0.5, transports: 0.5 }, delai: 4, montee: 20, potentiel: 0.003, chomage: -0.01 },
      assurance: { depenses: { ecologieEnergie: 0.1 }, delai: 2, montee: 12, prix: [0.02, 0] },
    },
    noteExtra: (e) => {
      const s = attenuationLocale(e, 'secheresse');
      const i = attenuationLocale(e, 'inondations');
      return `dégâts des sécheresses −${Math.round(100 * (1 - s))} %, des inondations −${Math.round(100 * (1 - i))} %`;
    },
    reactions: {
      fonds_barnier: { chocs: { retraites: 1, agriculteurs: 1, jeunes: 1 } },
      plan_adaptation: { chocs: { jeunes: 2, agriculteurs: 2, retraites: 1 }, credibilite: -0.02 },
      assurance: { chocs: { retraites: -1.5, salaries: -1, agriculteurs: -0.5 }, credibilite: 0.01 },
    },
    axes: { ecologie: 0.7, rigueur: -0.2 },
    axesParOption: { assurance: { ecologie: 0.4, marche: 0.3, rigueur: 0.2 } },
    positionsGroupesParOption: {
      fonds_barnier: groupes(0.7, 0.8, 0.6, 0.6, 0.3, 0.4, 0.8, 0.8, 0.9, 0.6, 0.7),
      plan_adaptation: groupes(0.5, 0.6, 0.3, 0.1, -0.3, -0.1, 0.5, 0.8, 1, 0.7, 0.7),
      assurance: groupes(0.4, 0.4, 0.6, 0.3, 0, -0.3, 0.1, -0.2, 0, -0.6, -0.5),
    },
    chiffrage: "Repères : trajectoire de référence à +2,7 °C en 2050 et +4 °C en 2100 ; fonds Barnier d'environ 300 M€ en 2025 (ministère de la Transition écologique, Assemblée nationale). Hypothèses de jeu : dégâts et pertes d'activité des inondations réduits de 15 à 35 %, des sécheresses de 5 à 30 % selon l'option, au terme de quatre à cinq ans ; légère hausse des prix avec la surprime d'assurance.",
    fiche: fiche(
      "Faible la première année : études, appels à projets, premiers chantiers.",
      "0,1 à 2,5 Md€ par an selon l'option.",
      "Budget de l'État ; surprime d'assurance payée par les assurés (option assurance).",
      "Jusqu'à 0,08 point de PIB de déficit par an, en partie compensé par les dégâts évités.",
      "Moins de pertes d'activité lors des canicules et des crues.",
      "Emplois de travaux publics, de génie écologique et forestiers.",
      "Court terme : dépense sans résultat visible. Moyen terme : dégâts réduits lors des catastrophes. Long terme : un pays préparé à +4 °C.",
      "Élus locaux, agriculteurs et assureurs favorables ; débat sur le financement ; ménages hostiles à la surprime.",
      "Projets lents à sortir, mal ciblés, ou contestés (relocalisation d'habitations).",
    ),
  }),
];

// ======================================================================
// CROCHETS POUR LE MOTEUR
// ======================================================================
/** Rythmes ajoutés à la trajectoire de référence de l'onglet Énergie (GW par an ; électrification : TWh par an), à partir de `delai` trimestres et pendant `duree` années, comme les effets propres des réformes. */
export const RYTHMES_TRANSITION = {
  plan_solaire: { ppe_haute: { solaire: 2, duree: 15 }, toitures: { solaire: 1, duree: 15 }, acceleration: { solaire: 3.5, batteries: 0.3, duree: 15 } },
  gaz_renouvelables: { hydrogene: { electrification: 1, delai: 8, duree: 10 }, les_deux: { electrification: 1, delai: 8, duree: 10 } },
  reseaux_electriques: { raccordements: { electrification: 0.6, solaire: 0.3, delai: 4, duree: 15 }, garantie_publique: { electrification: 0.4, solaire: 0.2, delai: 4, duree: 15 } },
};
/** Part des dégâts évités par type de catastrophe, au terme de la montée en charge. */
export const CLIMAT_TRANSITION = {
  adaptation_climat: { fonds_barnier: { inondations: 0.3, secheresse: 0.05 }, plan_adaptation: { secheresse: 0.3, inondations: 0.35 }, assurance: { inondations: 0.15 } },
  reseaux_electriques: { adaptation: { inondations: 0.1 } },
};

/** Atténuation propre à cette réforme (pour sa note) : même calcul que le crochet du moteur. */
function attenuationLocale(e, type) {
  const a = e.reformes?.actives?.find((x) => x.id === 'adaptation_climat' && x.appliquee && !x.diplomatique);
  const h = a && CLIMAT_TRANSITION.adaptation_climat[a.option];
  if (!h?.[type]) return 1;
  const p = REFORMES_TRANSITION.find((r) => r.id === 'adaptation_climat').parametres[a.option];
  const age = e.tour - (a.tourEffet ?? e.tour);
  return 1 - h[type] * rampe(age - (p.delai ?? 0), p.montee ?? 12) * (a.pilotage?.gain ?? 1);
}

// ======================================================================
// ÉVÉNEMENTS
// ======================================================================
export const EVENEMENTS_TRANSITION = [
  {
    id: 'solaire_terres_agricoles', titre: 'Agrivoltaïsme : les agriculteurs se divisent', pays: FR, unique: true,
    condition: (e) => enCours(e, 'plan_solaire', ['acceleration'], 4),
    probabilite: () => 0.35,
    description: () => "Des développeurs proposent des loyers de 2 000 à 3 000 € par hectare pour couvrir des prairies de panneaux. Les jeunes agriculteurs dénoncent une flambée du prix des terres ; d'autres y voient un complément de revenu indispensable.",
    choix: [
      { id: 'encadrer', texte: "Encadrer : panneaux seulement au-dessus de cultures qui continuent, plafond par exploitation", effets: (e) => { ajuster(e, 'plan_solaire', 'gain', 0.8); return { chocs: { agriculteurs: 2, jeunes: -0.5 }, texte: "Le rythme d'installation baisse d'un cinquième ; la profession agricole salue un compromis." }; } },
      { id: 'maintenir', texte: "Maintenir le rythme : la transition énergétique passe d'abord", effets: () => ({ chocs: { agriculteurs: -3, jeunes: 1 }, texte: "Les chambres d'agriculture dénoncent une « artificialisation déguisée » des terres." }) },
    ],
  },
  {
    id: 'solaire_prix_negatifs', titre: 'Prix négatifs à midi : le soutien au solaire coûte plus cher', pays: FR, unique: true,
    condition: (e) => enCours(e, 'plan_solaire', null, 8),
    probabilite: () => 0.25,
    description: () => "Un dimanche de mai, l'électricité se vend à prix négatif pendant six heures : trop de production solaire en Europe à la même heure. Le complément de rémunération versé aux producteurs s'envole.",
    choix: [
      { id: 'batteries', texte: "Exiger des batteries pour décaler la production vers le soir (coût en hausse de 10 %)", effets: (e) => { ajuster(e, 'plan_solaire', 'cout', 1.1); return { chocs: { jeunes: 1 }, texte: "Les nouveaux projets stockent une partie de leur production : plus cher, mais mieux valorisé." }; } },
      { id: 'ecreter', texte: "Ne plus payer les producteurs quand les prix sont négatifs (production écrêtée)", effets: (e) => { ajuster(e, 'plan_solaire', 'cout', 0.85); ajuster(e, 'plan_solaire', 'gain', 0.9); return { chocs: { entrepreneurs: -1 }, texte: "Le soutien baisse de 15 % ; la filière proteste et ralentit un peu." }; } },
    ],
  },
  {
    id: 'methaniseurs_riverains', titre: 'Méthaniseurs : des riverains en colère', pays: FR, unique: true,
    condition: (e) => enCours(e, 'gaz_renouvelables', ['biomethane', 'les_deux'], 2),
    probabilite: () => 0.3,
    description: () => "Odeurs, rotations de camions, maïs cultivé pour nourrir les digesteurs : dans plusieurs départements, des collectifs de riverains attaquent les permis de nouveaux méthaniseurs.",
    choix: [
      { id: 'limiter', texte: "Limiter les cultures dédiées et imposer des distances aux habitations", effets: (e) => { ajuster(e, 'gaz_renouvelables', 'gain', 0.9); return { chocs: { jeunes: 1, retraites: 1, agriculteurs: -1 }, texte: "La production progresse un peu moins vite, l'acceptation s'améliore." }; } },
      { id: 'soutenir', texte: "Soutenir les projets agricoles et accélérer les recours", effets: () => ({ chocs: { agriculteurs: 2, retraites: -1.5 }, texte: "Les projets avancent ; les tensions locales persistent." }) },
    ],
  },
  {
    id: 'sobriete_hopitaux_ecoles', titre: 'Chauffage à 19 °C : écoles et hôpitaux s\'inquiètent', pays: FR, unique: true,
    condition: (e) => enCours(e, 'sobriete_energetique', ['etat_exemplaire', 'tertiaire'], 2) && e.trimestre?.t === 1,
    probabilite: () => 0.4,
    description: () => "En plein hiver, des parents d'élèves et des soignants dénoncent des salles trop froides. Les syndicats demandent des dérogations.",
    choix: [
      { id: 'derogations', texte: "Accorder des dérogations aux crèches, écoles et hôpitaux", effets: (e) => { ajuster(e, 'sobriete_energetique', 'gain', 0.9); return { chocs: { fonctionnaires: 1, retraites: 1 }, texte: "Les économies baissent d'un dixième ; la polémique retombe." }; } },
      { id: 'tenir', texte: "Tenir la règle partout, en expliquant les économies réalisées", effets: () => ({ chocs: { fonctionnaires: -1.5, retraites: -1, jeunes: 0.5 }, texte: "La règle tient, mais l'image de l'État exemplaire en souffre." }) },
    ],
  },
  {
    id: 'reseaux_tarifs_hausse', titre: 'Tarif de réseau : la facture d\'électricité augmente', pays: FR, unique: true,
    condition: (e) => enCours(e, 'reseaux_electriques', ['raccordements', 'adaptation'], 4),
    probabilite: () => 0.3,
    description: () => "La Commission de régulation de l'énergie relève le tarif d'acheminement pour financer les investissements de RTE et d'Enedis. Les associations de consommateurs dénoncent une hausse « invisible » des factures.",
    choix: [
      { id: 'etaler', texte: "Étaler la hausse : l'État prend en charge une partie pendant deux ans (0,5 Md€ par an)", effets: () => ({ depensesTemporaires: [{ poste: 'ecologieEnergie', valeur: 0.5, duree: 8 }], chocs: { retraites: 1, salaries: 0.5 }, texte: "La hausse est lissée ; le budget en paie une partie." }) },
      { id: 'assumer', texte: "Assumer : les réseaux sont la condition de l'électrification", effets: () => ({ chocs: { retraites: -1.5, salaries: -1 }, credibilite: 0.01, texte: "La hausse passe sur les factures ; le gouvernement défend un investissement d'avenir." }) },
    ],
  },
  {
    id: 'crue_ouvrages_tiennent', titre: 'Crue majeure : les ouvrages de prévention tiennent', pays: FR, unique: true,
    condition: (e) => enCours(e, 'adaptation_climat', ['fonds_barnier', 'plan_adaptation'], 8),
    probabilite: () => 0.1,
    description: () => "Une crue comparable aux grandes inondations du passé frappe une vallée densément peuplée. Les digues renforcées et les zones d'expansion aménagées depuis le lancement du plan limitent les dégâts.",
    choix: [
      { id: 'saluer', texte: "Saluer le travail des collectivités et des services de l'État", effets: () => ({ chocs: { retraites: 1.5, agriculteurs: 1, salaries: 1 }, texte: "Les dégâts sont deux fois moindres que lors de la dernière crue comparable." }) },
      { id: 'etendre', texte: "Étendre le programme aux petites rivières (0,2 Md€ par an pendant deux ans)", effets: () => ({ depensesTemporaires: [{ poste: 'ecologieEnergie', valeur: 0.2, duree: 8 }], chocs: { jeunes: 1, agriculteurs: 1, retraites: 1 }, texte: "Les communes des petites vallées entrent dans le programme." }) },
    ],
  },
];

export { drapeau };
