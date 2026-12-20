/**
 * Agriculture et souveraineté alimentaire, infrastructures et transports :
 * eau, installation des jeunes agriculteurs, revenu agricole, engrais, ponts
 * et routes, ports et fleuves, petites lignes ferroviaires.
 *
 * Interactions : l'eau réduit les dégâts des sécheresses du catalogue
 * d'événements ; les engrais produits en France réduisent les importations de
 * chimie et consomment de l'électricité (onglet Énergie) ; les achats publics
 * de produits français recomposent les échanges agroalimentaires. Les crédits
 * de transports alimentent le stock d'infrastructures du moteur, qui soutient
 * le PIB potentiel : ces réformes n'ajoutent donc qu'un petit bonus propre
 * (logistique portuaire).
 */
import { FR, arrondi, enCours, fiche, source, groupes, reforme, effetsOption, cumuler, ajuster, progression, entree } from './outils.js';

// ======================================================================
// PARAMÈTRES (hypothèses de jeu)
// ======================================================================
const EAU = {
  reutilisation: { depenses: { ecologieEnergie: 0.3 }, delai: 4, montee: 16, souverainete: 0.3, chomage: -0.002 },
  stockage: { depenses: { agriculture: 0.3 }, prive: 0.2, finPrive: 24, delai: 8, montee: 12, exportations: 0.01, souverainete: 0.4, chomage: -0.003 },
  sobriete: { depenses: { agriculture: 0.1 }, delai: 2, montee: 16, prix: [0.01, 2], souverainete: 0.2 },
};
const ENGRAIS = {
  ammoniac_bas_carbone: { depenses: { economieFinances: 0.25 }, prive: 0.3, finPrive: 20, delai: 12, montee: 12, importations: -0.02, souverainete: 0.8, emissions: 0.5, chomage: -0.002 },
  agronomie: { depenses: { agriculture: 0.15 }, delai: 4, montee: 20, importations: -0.01, souverainete: 0.5, emissions: 1.5 },
  stockage: { depenses: { agriculture: 0.1 }, delai: 1, montee: 4, souverainete: 0.4 },
};
/** Électricité consommée par les électrolyseurs des usines d'ammoniac (TWh par an, dix ans de montée). */
export const twhAmmoniac = (o, age, a) => (o === 'ammoniac_bas_carbone' ? 0.5 * Math.min(10, Math.max(0, age - 12) / 4) * (a?.pilotage?.gain ?? 1) : 0);
function effetsEngrais(e, o, age, a) {
  // L'électricité des électrolyseurs n'est plus exportée (environ 60 € le MWh)
  return cumuler(effetsOption(e, ENGRAIS[o] ?? ENGRAIS.agronomie, age, a), { soldeEnergie: -0.06 * twhAmmoniac(o, age, a) });
}

// ======================================================================
// CROCHETS POUR LE MOTEUR
// ======================================================================
/** Part des dégâts évités par type de catastrophe, au terme de la montée en charge. */
export const CLIMAT_TERRITOIRES = {
  eau_agriculture: { reutilisation: { secheresse: 0.15 }, stockage: { secheresse: 0.25 }, sobriete: { secheresse: 0.15 } },
};
/** Recomposition des échanges par secteur (part du secteur, en relatif ; le total est conservé). */
export const RECOMPOSITION_TERRITOIRES = {
  engrais_souverainete: { ammoniac_bas_carbone: { m: { chimie: -0.03 } }, agronomie: { m: { chimie: -0.015 } } },
  revenu_agricole: { contrats_publics: { m: { agroalimentaire: -0.02 } } },
  installation_agriculteurs: { foncier: { x: { agroalimentaire: 0.01 } }, prets: { x: { agroalimentaire: 0.01 } } },
  eau_agriculture: { stockage: { x: { agroalimentaire: 0.01 } } },
};
/** Consommation d'électricité ajoutée à la trajectoire de référence de l'onglet Énergie (TWh par an, pendant `duree` années). */
export const RYTHMES_TERRITOIRES = {
  engrais_souverainete: { ammoniac_bas_carbone: { electrification: 0.5, delai: 12, duree: 10 } },
};

/** Atténuation propre à cette réforme (pour sa note). */
function attenuationEau(e, a) {
  const h = CLIMAT_TERRITOIRES.eau_agriculture[a.option];
  return h ? h.secheresse * progression(e, a, EAU[a.option]) : 0;
}

export const REFORMES_TERRITOIRES = [
  reforme({
    id: 'eau_agriculture',
    nom: 'Eau et agriculture : partager une ressource qui se raréfie',
    categorie: 'agriculture',
    resume: "Le plan eau de mars 2023 (53 mesures) vise 10 % de prélèvements en moins d'ici 2030 et dix fois plus d'eaux usées réutilisées. Fin février 2026, 508 installations valorisaient des eaux non conventionnelles, et le fonds hydraulique agricole avait retenu 145 projets pour 40 M€. Réutiliser les eaux usées, stocker l'eau l'hiver, ou miser sur la sobriété.",
    pedagogie: "L'agriculture représente près de 60 % de l'eau consommée en France (l'eau prélevée qui ne retourne pas aux rivières et aux nappes), surtout l'été, quand elle manque le plus. Les sécheresses de 2022 et 2023 ont multiplié les restrictions. Trois leviers : réutiliser les eaux usées traitées (la France en réutilise moins de 1 %, l'Italie et l'Espagne bien davantage) ; stocker l'eau l'hiver dans des retenues pour irriguer l'été, ce qui sécurise les récoltes mais suscite de fortes oppositions (« méga-bassines », Sainte-Soline en 2023) ; ou réduire les besoins (cultures moins gourmandes, goutte-à-goutte, tarification progressive). Dans le jeu, la réforme réduit les pertes agricoles et les dégâts des sécheresses du catalogue d'événements.",
    pour: ["Des récoltes moins exposées aux sécheresses", "Moins de conflits d'usage entre agriculteurs, villes et milieux naturels", "La réutilisation valorise une eau aujourd'hui rejetée"],
    contre: ["Les retenues d'eau sont contestées et accaparées par quelques exploitations", "La réutilisation coûte cher et se heurte à des normes sanitaires", "La sobriété contraint les agriculteurs les plus dépendants de l'irrigation"],
    exemples: ["Plan eau (mars 2023) : 53 mesures, −10 % de prélèvements d'ici 2030", "Espagne et Italie : réutilisation des eaux usées bien plus développée qu'en France", "Sainte-Soline (2023) : affrontements autour d'une réserve de substitution"],
    sources: [
      source("Gouvernement : les 53 mesures du plan eau", "https://www.info.gouv.fr/grand-dossier/preservons-notre-ressource-en-eau/les-53-mesures-du-plan-eau"),
      source("Ministère de la Transition écologique : le plan eau, trois ans après (avril 2026)", "https://www.ecologie.gouv.fr/sites/default/files/documents/09042026_PLAN%20EAU_3ans.pdf"),
      source("Ministère de la Transition écologique : accélérer la réutilisation des eaux usées traitées", "https://www.ecologie.gouv.fr/presse/plan-eau-gouvernement-accelere-reutilisation-eaux-usees-traitees-reut"),
      source("Banque des territoires : le plan eau six mois après, des avancées sur la réutilisation", "https://www.banquedesterritoires.fr/le-plan-eau-six-mois-apres-des-avancees-sur-la-reutilisation-des-eaux-usees-et-sur-le-volet"),
    ],
    options: [
      { id: 'reutilisation', nom: "Réutiliser les eaux usées traitées : 1 000 projets d'ici 2030", description: "Irrigation, nettoyage, industrie : 0,3 Md€ par an d'aides aux collectivités et aux exploitations. Les dégâts des sécheresses baissent d'environ 15 % en cinq ans." },
      { id: 'stockage', nom: "Stocker l'eau l'hiver : retenues de substitution et irrigation modernisée", description: "0,3 Md€ par an pour les retenues collectives et le goutte-à-goutte. Les récoltes sont mieux protégées (−25 % de dégâts), mais la contestation est vive." },
      { id: 'sobriete', nom: "Sobriété : compteurs, tarification progressive de l'eau, cultures économes", description: "Peu coûteux (0,1 Md€ par an) : l'eau devient plus chère au-delà d'un seuil, les cultures moins gourmandes sont aidées. Les irrigants protestent." },
    ],
    delai: 2,
    parametres: EAU,
    noteExtra: (e, a) => `dégâts des sécheresses −${Math.round(100 * attenuationEau(e, a))} %`,
    reactions: {
      reutilisation: { chocs: { agriculteurs: 1.5, jeunes: 1, retraites: 0.5 } },
      stockage: { chocs: { agriculteurs: 3, jeunes: -2 }, instabilite: 0.01 },
      sobriete: { chocs: { agriculteurs: -2, jeunes: 1.5, retraites: -0.3 } },
    },
    axes: { ecologie: 0.4 },
    axesParOption: { stockage: { ecologie: -0.4, marche: 0.1 }, sobriete: { ecologie: 0.8, marche: -0.2 } },
    positionsGroupesParOption: {
      reutilisation: groupes(0.8, 0.8, 0.7, 0.7, 0.5, 0.5, 0.7, 0.8, 0.8, 0.5, 0.6),
      stockage: groupes(0.6, 0.6, 0.6, 0.9, 0.8, 0.8, 0.5, -0.2, -0.9, -0.9, -0.4),
      sobriete: groupes(0.3, 0.4, 0.2, -0.5, -0.7, -0.6, 0, 0.6, 0.9, 0.8, 0.6),
    },
    chiffrage: "Repères : plan eau de 2023, −10 % de prélèvements visés en 2030 ; 508 installations valorisant des eaux non conventionnelles fin février 2026 ; 145 projets retenus par le fonds hydraulique agricole pour 40 M€ (ministère de la Transition écologique). Hypothèses de jeu : dégâts et pertes agricoles des sécheresses réduits de 15 à 25 % au terme de la montée en charge ; 0,1 à 0,3 Md€ par an.",
    fiche: fiche(
      "Faible : appels à projets la première année.",
      "0,1 à 0,3 Md€ par an.",
      "Budget de l'État (agences de l'eau, agriculture) ; redevances et tarifs de l'eau.",
      "Moins de 0,01 point de PIB de déficit par an ; dégâts évités ensuite.",
      "Moins de pertes de récoltes les années sèches.",
      "Emplois de travaux publics et d'ingénierie de l'eau.",
      "Court terme : premiers projets. Moyen terme : retenues et réseaux en service. Long terme : une agriculture adaptée au climat.",
      "Syndicats agricoles favorables au stockage, écologistes à la sobriété ; consensus sur la réutilisation.",
      "Conflits autour des retenues, normes sanitaires, sécheresses plus fortes que prévu.",
    ),
  }),

  reforme({
    id: 'installation_agriculteurs',
    nom: 'Installer les jeunes agriculteurs',
    categorie: 'agriculture',
    resume: "Plus d'un tiers des agriculteurs atteindront l'âge de la retraite d'ici dix ans. La loi d'orientation du 24 mars 2025 pour la souveraineté alimentaire et agricole a créé un guichet unique (« France services agriculture ») et fait du renouvellement des générations un objectif. Faciliter l'accès à la terre, alléger la fiscalité des transmissions, ou bonifier les prêts d'installation.",
    pedagogie: "S'installer en agriculture demande un capital important (terres, bâtiments, matériel, animaux), souvent plusieurs centaines de milliers d'euros, pour un revenu incertain. Les départs à la retraite sont plus nombreux que les installations : les terres libérées agrandissent les exploitations voisines ou partent à d'autres usages, et l'emploi agricole recule. Le portage foncier (une structure publique achète les terres et les loue au jeune jusqu'à ce qu'il puisse les racheter) réduit la mise de départ ; les exonérations de droits sur les transmissions à un jeune qui s'installe encouragent la reprise plutôt que la vente au plus offrant. Dans le jeu, plus d'installations soutiennent la production agricole, les exportations agroalimentaires et l'emploi rural.",
    pour: ["Des exploitations reprises plutôt qu'absorbées ou abandonnées", "Une agriculture plus jeune, plus ouverte aux nouvelles pratiques", "La souveraineté alimentaire passe par des agriculteurs nombreux"],
    contre: ["Coût budgétaire pour un effet lent", "Le portage foncier mobilise beaucoup de capital public", "Sans revenu suffisant, les aides à l'installation ne suffisent pas"],
    exemples: ["Loi d'orientation du 24 mars 2025 : guichet unique et diagnostic des exploitations", "Dotation jeunes agriculteurs : aide à l'installation existante", "Terres de Liens : foncière citoyenne qui achète des terres pour installer des agriculteurs"],
    sources: [
      source("Ministère de l'Agriculture : la loi d'orientation pour la souveraineté alimentaire et agricole", "https://agriculture.gouv.fr/LOSARGA"),
      source("Vie publique et Ineris : texte de la loi n° 2025-268 du 24 mars 2025", "https://aida.ineris.fr/reglementation/loi-ndeg-2025-268-240325-dorientation-souverainete-alimentaire-renouvellement"),
      source("Sénat : l'essentiel sur le projet de loi d'orientation agricole", "https://www.senat.fr/lessentiel/pjl23-639.pdf"),
    ],
    options: [
      { id: 'foncier', nom: "Portage foncier : l'État achète des terres et les loue aux jeunes", description: "0,5 Md€ par an pendant cinq ans de capital public (la dette augmente, pas le déficit) ; les terres sont revendues aux exploitants installés." },
      { id: 'transmission', nom: "Transmissions exonérées quand l'exploitation va à un jeune qui s'installe", description: "Droits de mutation réduits pour les cessions à un nouvel agriculteur plutôt qu'à l'agrandissement : environ 0,3 Md€ de recettes en moins par an." },
      { id: 'prets', nom: "Prêts d'installation bonifiés et garantis, dotation relevée", description: "0,4 Md€ par an : taux réduits, garantie publique, aide au démarrage plus élevée." },
    ],
    delai: 2,
    parametres: {
      foncier: { depenses: { agriculture: 0.05 }, capital: [2.5, 5], delai: 4, montee: 20, exportations: 0.01, souverainete: 0.3, chomage: -0.005 },
      transmission: { recettes: { droitsSuccession: -0.3 }, delai: 2, montee: 16, exportations: 0.005, souverainete: 0.2, chomage: -0.003 },
      prets: { depenses: { agriculture: 0.4 }, delai: 2, montee: 16, exportations: 0.01, souverainete: 0.3, chomage: -0.005 },
    },
    reactions: {
      foncier: { chocs: { agriculteurs: 2.5, jeunes: 1 } },
      transmission: { chocs: { agriculteurs: 2, retraites: 0.5 } },
      prets: { chocs: { agriculteurs: 2.5, jeunes: 0.5 } },
    },
    axes: { social: 0.1, marche: -0.2 },
    axesParOption: { foncier: { marche: -0.5, social: 0.2 }, transmission: { fiscal: -0.3, marche: 0 } },
    positionsGroupesParOption: {
      foncier: groupes(0.5, 0.6, 0.4, 0.4, 0.3, 0.4, 0.6, 0.7, 0.8, 0.7, 0.8),
      transmission: groupes(0.7, 0.7, 0.7, 0.9, 0.8, 0.7, 0.7, 0.3, 0.2, -0.2, 0.1),
      prets: groupes(0.8, 0.8, 0.7, 0.8, 0.6, 0.7, 0.8, 0.7, 0.6, 0.5, 0.7),
    },
    chiffrage: "Repères : loi n° 2025-268 du 24 mars 2025 (ministère de l'Agriculture, Sénat). Hypothèses de jeu : 2,5 Md€ de portage foncier sur cinq ans, 0,3 Md€ de droits de mutation en moins ou 0,4 Md€ d'aides par an ; exportations de biens +0,005 à +0,01 % et emploi rural préservé au bout de quatre à six ans.",
    fiche: fiche(
      "Capital du portage foncier : 0,5 Md€ par an pendant cinq ans (option foncier).",
      "0,05 à 0,4 Md€ par an selon l'option.",
      "Budget de l'État ; droits de mutation (option transmission).",
      "Effet faible sur le déficit ; la dette augmente du portage, compensé par la valeur des terres.",
      "Production agricole préservée à long terme.",
      "Emplois agricoles maintenus dans les territoires ruraux.",
      "Court terme : guichets et premiers dossiers. Moyen terme : installations en hausse. Long terme : une génération d'agriculteurs renouvelée.",
      "Syndicats agricoles favorables, avec des préférences différentes (foncier pour la Confédération paysanne, fiscalité pour la FNSEA).",
      "Effet d'aubaine, terres trop chères malgré le portage, installations fragiles faute de revenu.",
    ),
  }),

  reforme({
    id: 'revenu_agricole',
    nom: 'Revenu agricole : des prix qui couvrent les coûts',
    categorie: 'agriculture',
    resume: "La loi d'urgence du 18 août 2026 pour la protection et la souveraineté agricoles renforce la position des agriculteurs et des fournisseurs face à la grande distribution, dans la continuité des lois EGalim. Aller jusqu'à des prix planchers, contrôler et sanctionner davantage, ou faire de la restauration collective un débouché garanti.",
    pedagogie: "Les agriculteurs vendent à quelques acheteurs puissants (industriels, centrales d'achat) : leurs prix sont tirés vers le bas. Les lois EGalim (2018, 2021, 2023) obligent à partir des coûts de production et protègent le prix de la matière première agricole dans les négociations commerciales. Un prix plancher garantit un revenu, mais renchérit l'alimentation et peut faire perdre des marchés face aux importations moins chères. La restauration collective publique doit déjà servir 50 % de produits durables, dont 20 % de bio, un objectif rarement atteint. Dans le jeu, des prix plus élevés améliorent le revenu et l'opinion des agriculteurs mais font monter l'inflation ; la commande publique soutient la production française face aux importations.",
    pour: ["Un revenu décent pour les agriculteurs, qui gagnent souvent moins que le SMIC", "Moins de dépendance aux importations alimentaires", "Des cantines qui servent des produits français et de qualité"],
    contre: ["Hausse des prix alimentaires pour tous les ménages", "Risque de perte de marchés face aux importations moins chères", "Contrôles difficiles sur des milliers de contrats"],
    exemples: ["Lois EGalim 1, 2 et 3 (2018, 2021, 2023)", "Loi d'urgence du 18 août 2026 : calendrier de négociations aménagé jusqu'en 2029 pour les fournisseurs de moins de 350 M€ de chiffre d'affaires", "Espagne : interdiction de vendre en dessous du coût de production (2021)"],
    sources: [
      source("KPMG Avocats : la loi d'urgence pour la protection et la souveraineté agricoles (2026)", "https://kpmg.com/av/fr/avocats/eclairages/2026/09/loi-d-urgence-pour-la-protection-et-la-souverainete-agricoles-sur-les-negociations-commerciales-en-aval.html"),
      source("Réussir : relations commerciales, vers un EGalim 4", "https://www.reussir.fr/relations-commerciales-vers-un-egalim-4"),
      source("LSA : les amendements de la loi d'urgence qui inquiètent la grande distribution", "https://www.lsa-conso.fr/grande-distribution-ces-amendements-du-projet-de-loi-d-urgence-sur-la-souverainete-agricole-qui-inquietent-le-secteur,465654"),
      source("Assemblée nationale : rapport sur le projet de loi", "https://www.assemblee-nationale.fr/dyn/17/rapports/954/l17b1263_rapport-fond.pdf"),
    ],
    options: [
      { id: 'prix_plancher', nom: "Prix planchers par filière, fixés à partir des coûts de production", description: "Interdiction d'acheter en dessous d'un prix de référence fixé par les interprofessions : le revenu agricole monte, les prix alimentaires aussi." },
      { id: 'egalim_controles', nom: "Appliquer EGalim : contrôles, sanctions, transparence des marges", description: "Plus d'enquêteurs et des amendes dissuasives pour les acheteurs qui ne respectent pas la loi : 50 M€ par an, effet plus modeste sur les prix." },
      { id: 'contrats_publics', nom: "Débouché garanti : cantines, hôpitaux et armées achètent français", description: "0,3 Md€ par an pour atteindre les objectifs de la loi EGalim dans la restauration collective et privilégier les produits français." },
    ],
    delai: 2,
    parametres: {
      prix_plancher: { prix: [0.2, 2], delai: 2, montee: 4, importations: 0.02, exportations: -0.01, souverainete: 0.5 },
      egalim_controles: { depenses: { economieFinances: 0.05 }, prix: [0.05, 2], delai: 2, montee: 8, souverainete: 0.2 },
      contrats_publics: { depenses: { education: 0.15, sante: 0.1, defense: 0.05 }, delai: 2, montee: 12, importations: -0.01, souverainete: 0.3, chomage: -0.002 },
    },
    reactions: {
      prix_plancher: { chocs: { agriculteurs: 5, salaries: -1.5, retraites: -1, entrepreneurs: -1 } },
      egalim_controles: { chocs: { agriculteurs: 2, entrepreneurs: -0.5 } },
      contrats_publics: { chocs: { agriculteurs: 2.5, jeunes: 0.5, retraites: 0.5 } },
    },
    axes: { marche: -0.4, social: 0.2 },
    axesParOption: { prix_plancher: { marche: -0.8, social: 0.3 }, contrats_publics: { marche: -0.3, ecologie: 0.3 } },
    positionsGroupesParOption: {
      prix_plancher: groupes(0, 0.2, -0.2, 0.2, 0.6, 0.8, 0.4, 0.6, 0.6, 0.9, 0.9),
      egalim_controles: groupes(0.6, 0.7, 0.5, 0.5, 0.5, 0.6, 0.6, 0.7, 0.7, 0.7, 0.7),
      contrats_publics: groupes(0.6, 0.7, 0.5, 0.6, 0.7, 0.8, 0.7, 0.8, 0.8, 0.7, 0.8),
    },
    chiffrage: "Repères : loi n° 2026-796 du 18 août 2026, en vigueur le 20 août (KPMG) ; objectif EGalim de 50 % de produits durables dont 20 % de bio dans la restauration collective. Hypothèses de jeu : hausse ponctuelle des prix de 0,05 à 0,2 point ; importations alimentaires en hausse avec les prix planchers (+0,02 %) ou en baisse avec la commande publique (−0,01 %) ; 0,05 à 0,3 Md€ par an de dépenses.",
    fiche: fiche(
      "Très faible : textes d'application et contrôles.",
      "Aucun pour les prix planchers ; 0,05 à 0,3 Md€ par an sinon.",
      "Consommateurs (prix alimentaires) ; budget de l'État et des hôpitaux (restauration collective).",
      "Effet négligeable sur le déficit.",
      "Un peu d'inflation ; risque de pertes de marchés avec les prix planchers.",
      "Exploitations préservées, surtout en élevage.",
      "Court terme : prix et revenus en hausse. Moyen terme : négociations commerciales sous tension. Long terme : une agriculture plus rémunératrice, si les importations ne prennent pas le relais.",
      "Syndicats agricoles favorables ; grande distribution et industriels hostiles aux prix planchers ; associations de consommateurs inquiètes des prix.",
      "Inflation alimentaire, contournements, importations moins chères qui remplacent la production française.",
    ),
  }),

  reforme({
    id: 'engrais_souverainete',
    nom: 'Engrais : produire en Europe, consommer moins',
    categorie: 'agriculture',
    resume: "La France importe l'essentiel de ses engrais azotés, dont une partie venait de Russie. Depuis l'été 2025, l'Union européenne taxe les engrais russes et biélorusses : 6,5 % plus 40 à 45 € par tonne, jusqu'à 315 à 430 € par tonne en 2028. Produire de l'ammoniac bas carbone en France, réduire les besoins par l'agronomie, ou constituer des stocks.",
    pedagogie: "Les engrais azotés sont fabriqués à partir d'ammoniac, lui-même produit avec du gaz naturel : leur prix suit celui du gaz, et a flambé en 2022. Plusieurs usines européennes ont alors fermé, faute de rentabilité. L'ammoniac peut être fabriqué avec de l'hydrogène produit par électrolyse, donc avec de l'électricité bas carbone, mais il coûte plus cher. Les légumineuses (pois, féveroles, luzerne) fixent l'azote de l'air et réduisent les besoins d'engrais, tout comme l'épandage de précision. Les engrais émettent aussi du protoxyde d'azote, un puissant gaz à effet de serre. Dans le jeu, la réforme réduit les importations de chimie, les émissions et la dépendance ; l'ammoniac bas carbone consomme de l'électricité (onglet Énergie).",
    pour: ["Moins de dépendance au gaz et aux engrais importés", "Moins d'émissions de gaz à effet de serre agricoles", "Des récoltes à l'abri d'une flambée des prix des engrais"],
    contre: ["Ammoniac bas carbone plus cher que l'ammoniac fossile", "Rendements parfois plus faibles avec moins d'engrais", "Droits sur les engrais russes : coûts en hausse pour les agriculteurs"],
    exemples: ["Règlement européen 2025/1227 : droits sur les engrais russes et biélorusses, jusqu'à 315 à 430 € par tonne en 2028", "Norvège : Yara, premier producteur européen d'engrais", "France : plan protéines végétales pour développer les légumineuses"],
    sources: [
      source("Commission européenne : hausse des droits sur les produits agricoles et les engrais russes et biélorusses", "https://trade.ec.europa.eu/access-to-markets/fr/news/lue-augmente-les-droits-de-douane-sur-les-importations-russes-et-bielorusses-de-produits-agricoles"),
      source("Sénat : question sur la dépendance aux engrais (2025)", "https://www.senat.fr/questions/base/2025/qSEQ250203294.html"),
      source("Conseil de l'Union européenne : document sur les engrais (2026)", "https://data.consilium.europa.eu/doc/document/ST-7113-2026-INIT/fr/pdf"),
      source("Terre-net : premier déficit commercial agroalimentaire en 50 ans pour la France (2025)", "https://www.terre-net.fr/echanges-mondiaux/article/890279/1er-deficit-commercial-agroalimentaire-en-50-ans-pour-la-france-en-2025"),
    ],
    options: [
      { id: 'ammoniac_bas_carbone', nom: "Ammoniac bas carbone : deux usines d'électrolyse soutenues par l'État", description: "0,25 Md€ par an de soutien, production au bout de trois ans ; les usines consomment de l'électricité qui n'est plus exportée." },
      { id: 'agronomie', nom: "Moins d'engrais : légumineuses, couverts végétaux, épandage de précision", description: "0,15 Md€ par an d'aides aux pratiques économes : les besoins baissent, les émissions aussi." },
      { id: 'stockage', nom: "Stocks stratégiques d'engrais et fournisseurs diversifiés", description: "0,1 Md€ par an : quelques mois de stocks et des contrats avec la Norvège, le Maroc ou le Canada, pour passer une crise sans rationnement." },
    ],
    delai: 2,
    effets: (e, o, age, a) => effetsEngrais(e, o, age, a),
    parametres: ENGRAIS,
    noteExtra: (e, a, age) => (a.option === 'ammoniac_bas_carbone' ? `électrolyseurs : ${arrondi(twhAmmoniac(a.option, age, a), 1)} TWh d'électricité consommés par an` : null),
    reactions: {
      ammoniac_bas_carbone: { chocs: { agriculteurs: 1, salaries: 0.5, jeunes: 0.5 } },
      agronomie: { chocs: { agriculteurs: -0.5, jeunes: 1 } },
      stockage: { chocs: { agriculteurs: 1.5 } },
    },
    axes: { ecologie: 0.3, securite: 0.2, marche: -0.2 },
    axesParOption: { agronomie: { ecologie: 0.8, marche: -0.1 }, stockage: { securite: 0.4, ecologie: 0 } },
    positionsGroupesParOption: {
      ammoniac_bas_carbone: groupes(0.7, 0.7, 0.6, 0.5, 0.4, 0.5, 0.5, 0.5, 0.4, 0.2, 0.4),
      agronomie: groupes(0.5, 0.6, 0.4, 0, -0.3, -0.2, 0.4, 0.7, 0.9, 0.7, 0.6),
      stockage: groupes(0.7, 0.7, 0.7, 0.8, 0.8, 0.8, 0.6, 0.5, 0.3, 0.3, 0.5),
    },
    chiffrage: "Repères : droits européens sur les engrais russes et biélorusses de 6,5 % plus 40 à 45 € par tonne, jusqu'à 315 à 430 € par tonne en 2028 (Commission européenne) ; forte dépendance de la France aux engrais azotés importés (Sénat). Hypothèses de jeu : importations de chimie réduites de 1,5 à 3 % ; 0,5 à 1,5 Mt de CO2 évitées par an ; 0,5 TWh d'électricité consommés en plus chaque année pendant dix ans avec l'ammoniac bas carbone.",
    fiche: fiche(
      "Faible : appels à projets et contrats de soutien.",
      "0,1 à 0,25 Md€ par an.",
      "Budget de l'État ; investissements des industriels de la chimie.",
      "Moins de 0,01 point de PIB de déficit par an.",
      "Moins d'importations, une agriculture moins exposée aux prix du gaz.",
      "Emplois industriels dans la chimie (ammoniac) ; conseil agronomique.",
      "Court terme : stocks et pratiques économes. Moyen terme : usines d'ammoniac bas carbone. Long terme : une agriculture moins dépendante des engrais importés.",
      "Agriculteurs attentifs aux coûts ; industriels favorables au soutien ; écologistes favorables à l'agronomie.",
      "Ammoniac bas carbone trop cher, baisse de rendements, contournement des droits européens.",
    ),
  }),

  reforme({
    id: 'ponts_routes',
    nom: 'Ponts et routes : entretenir le patrimoine',
    categorie: 'infrastructures',
    resume: "En 2019, le Sénat estimait à au moins 25 000 le nombre de ponts en mauvais état structurel, puis à 30 000 à 35 000 en 2022 ; selon une question sénatoriale, 14,5 % des ponts étaient en mauvais état en 2023, contre 11,1 % en 2018. Le programme national ponts (40 M€ de diagnostics, puis 55 M€ de travaux) reste modeste. Un plan ponts, un programme pour les communes, ou un effort sur les routes nationales.",
    pedagogie: "La France a construit l'essentiel de ses ponts entre 1950 et 1975 : ils arrivent en fin de vie en même temps. L'effondrement du pont de Gênes en 2018 (43 morts) a servi d'alerte. Les communes, qui possèdent une grande partie des ponts, n'ont souvent ni les moyens ni les ingénieurs pour les surveiller. Entretenir coûte bien moins cher que reconstruire, ou que fermer un pont (détours, commerces isolés). Dans le jeu, les crédits de transports alimentent le stock d'infrastructures du moteur, qui soutient le PIB potentiel avec retard ; les chantiers provoquent aussi des embouteillages.",
    pour: ["Éviter un accident grave et des fermetures d'ouvrages", "Entretenir coûte moins cher que reconstruire", "Des chantiers dans tous les territoires"],
    contre: ["Une dépense peu visible, sans inauguration", "Chantiers et embouteillages pendant des années", "Les communes n'ont pas toujours les ingénieurs pour gérer les travaux"],
    exemples: ["Italie : effondrement du pont Morandi à Gênes (2018)", "Programme national ponts du Cerema : 40 M€ de diagnostics puis 55 M€ de travaux", "Allemagne : plan d'investissement de 500 Md€ dans les infrastructures (2025)"],
    sources: [
      source("Public Sénat : sécurité des ponts, une situation alarmante (2019)", "https://www.publicsenat.fr/article/parlementaire/securite-des-ponts-une-situation-alarmante-selon-un-rapport-du-senat-142477"),
      source("Vie publique : sécurité des ponts, une dégradation qui se poursuit", "https://www.vie-publique.fr/en-bref/285508-securite-des-ponts-une-degradation-qui-se-poursuit"),
      source("Sénat : question écrite sur l'état des ponts (2024)", "https://www.senat.fr/questions/base/2024/qSEQ241000968.html"),
      source("Banque des territoires : sécurité des ponts des collectivités, la marge de progression reste importante", "https://www.banquedesterritoires.fr/securite-des-ponts-des-collectivites-la-marge-de-progression-reste-importante"),
      source("Sénat : question sur le programme national ponts (2025)", "https://www.senat.fr/questions/base/2025/qSEQ250203413.html"),
    ],
    options: [
      { id: 'plan_ponts', nom: "Plan ponts : 1 Md€ par an pendant dix ans", description: "Réparation des ouvrages les plus dégradés, de l'État comme des collectivités, avec un cofinancement de l'État." },
      { id: 'programme_national', nom: "Programme national pour les ponts des communes : ingénierie et cofinancement", description: "0,3 Md€ par an : diagnostics, ingénieurs mis à disposition, travaux les plus urgents." },
      { id: 'routes_nationales', nom: "Routes nationales : rattraper le retard d'entretien (2 Md€ par an)", description: "Chaussées, ponts et tunnels du réseau de l'État remis à niveau en dix ans." },
    ],
    delai: 2,
    parametres: {
      plan_ponts: { depenses: { transports: 1 }, finCout: 40, delai: 4, montee: 20 },
      programme_national: { depenses: { transports: 0.3 }, delai: 2, montee: 12 },
      routes_nationales: { depenses: { transports: 2 }, finCout: 40, delai: 2, montee: 12, chomage: -0.002 },
    },
    reactions: {
      plan_ponts: { chocs: { retraites: 1, agriculteurs: 1, salaries: 0.5 } },
      programme_national: { chocs: { retraites: 0.5, agriculteurs: 0.5 } },
      routes_nationales: { chocs: { salaries: 1, agriculteurs: 1, entrepreneurs: 1, jeunes: -0.5 } },
    },
    axes: { rigueur: -0.2, securite: 0.2 },
    axesParOption: { routes_nationales: { rigueur: -0.3, ecologie: -0.2 } },
    positionsGroupesParOption: {
      plan_ponts: groupes(0.7, 0.8, 0.6, 0.7, 0.6, 0.7, 0.8, 0.8, 0.6, 0.6, 0.8),
      programme_national: groupes(0.8, 0.8, 0.7, 0.7, 0.6, 0.6, 0.8, 0.7, 0.6, 0.5, 0.7),
      routes_nationales: groupes(0.5, 0.6, 0.5, 0.7, 0.7, 0.8, 0.6, 0.4, -0.3, 0.1, 0.4),
    },
    chiffrage: "Repères : au moins 25 000 ponts en mauvais état structurel en 2019, 30 000 à 35 000 en 2022 (Public Sénat, Vie publique) ; 14,5 % de ponts en mauvais état en 2023 contre 11,1 % en 2018 (Sénat) ; programme national ponts : 40 M€ puis 55 M€ (Banque des territoires). Hypothèses de jeu : 0,3 à 2 Md€ par an ; effets sur la croissance par le stock d'infrastructures du moteur, sans bonus supplémentaire.",
    fiche: fiche(
      "Diagnostics la première année, premiers chantiers ensuite.",
      "0,3 à 2 Md€ par an, pendant dix ans pour les plans.",
      "Budget de l'État ; cofinancement des collectivités.",
      "Jusqu'à 0,07 point de PIB de déficit par an.",
      "Soutien à l'activité pendant les travaux ; à long terme, des infrastructures préservées.",
      "Emplois de travaux publics dans tous les territoires.",
      "Court terme : chantiers et embouteillages. Moyen terme : ouvrages réparés. Long terme : pas de fermetures ni d'accidents.",
      "Élus locaux et entreprises de travaux publics favorables ; écologistes réservés sur les routes.",
      "Chantiers en retard, entreprises de travaux publics saturées, coûts en hausse.",
    ),
  }),

  reforme({
    id: 'ports_fleuves',
    nom: 'Ports et fleuves : reconquérir le trafic de marchandises',
    categorie: 'infrastructures',
    resume: "HAROPA (Le Havre, Rouen, Paris), premier port français, a traité 3,1 millions de conteneurs (en équivalent vingt pieds) en 2025, contre plus de 14 millions à Rotterdam et 13,5 millions à Anvers-Bruges : une partie des marchandises destinées à la France passe par les ports du Nord. Le canal Seine-Nord Europe doit relier la Seine aux voies d'eau du Nord au début des années 2030 ; la Cour des comptes s'inquiète de la dérive de ses coûts. Investir dans les ports, achever le canal, ou alléger la fiscalité portuaire.",
    pedagogie: "Un port ne vit pas seulement de ses quais : il lui faut des liaisons ferroviaires et fluviales vers l'intérieur des terres, des procédures douanières rapides et des tarifs compétitifs. Les ports du Nord (Rotterdam, Anvers) ont gagné la bataille des conteneurs grâce au Rhin et à leurs réseaux ferroviaires ; les ports français ont longtemps souffert de grèves et d'accès terrestres insuffisants. Le transport fluvial émet beaucoup moins de CO2 par tonne que la route, mais les grands canaux coûtent des milliards et mettent des années à se construire. Dans le jeu, des ports plus compétitifs font un peu monter les exportations et l'activité logistique ; le canal évite des émissions.",
    pour: ["Ramener en France l'activité logistique captée par Anvers et Rotterdam", "Moins de camions sur les routes grâce au fleuve et au train", "Des emplois industriels et logistiques autour des ports"],
    contre: ["Investissements de plusieurs milliards, rentables à très long terme", "Dérive des coûts du canal Seine-Nord", "La concurrence des ports du Nord reste très forte"],
    exemples: ["HAROPA : 3,1 millions d'EVP en 2025, premier port français pour les conteneurs", "Canal Seine-Nord Europe : 107 km entre l'Oise et le canal Dunkerque-Escaut, cofinancé par l'Union européenne", "Rotterdam : plus de 14 millions d'EVP par an"],
    sources: [
      source("Ministère de la Transition écologique : la stratégie nationale portuaire", "https://www.ecologie.gouv.fr/politiques-publiques/strategie-nationale-portuaire-snp"),
      source("Comité de pilotage de la stratégie nationale portuaire (février 2025)", "https://www.ecologie.gouv.fr/sites/default/files/documents/DGITM%20-%20Comit%C3%A9%20de%20Pilotage%20de%20la%20Strat%C3%A9gie%20Nationale%20Portuaire%20du%2003%20F%C3%A9vrier%20-%202025.pdf"),
      source("Banque des territoires : la dérive des coûts du canal Seine-Nord crée un risque fort pour l'État, selon la Cour des comptes", "https://www.banquedesterritoires.fr/canal-seine-nord-europe-la-derive-des-couts-cree-un-risque-fort-pour-letat-estime-la-cour-des"),
      source("Assemblée nationale : rapport d'information sur les ports", "https://www.assemblee-nationale.fr/dyn/17/rapports/cec/l17b3020_rapport-information.pdf"),
    ],
    options: [
      { id: 'ports', nom: "Ports : terminaux à conteneurs, accès ferroviaires et fluviaux", description: "0,5 Md€ par an d'investissements publics, autant d'investissements privés : les ports gagnent des parts de marché au bout de deux à quatre ans." },
      { id: 'seine_nord', nom: "Achever le canal Seine-Nord Europe et développer le fret fluvial", description: "0,6 Md€ par an pendant huit ans pour la part de l'État : mise en service au début des années 2030, des péniches à la place des camions." },
      { id: 'fiscalite_portuaire', nom: "Fiscalité et procédures portuaires alignées sur Anvers et Rotterdam", description: "Taxes portuaires et délais de dédouanement réduits : environ 0,2 Md€ de recettes en moins par an, un effet rapide sur les trafics." },
    ],
    delai: 2,
    parametres: {
      ports: { depenses: { transports: 0.5 }, prive: 0.5, finPrive: 40, delai: 8, montee: 16, exportations: 0.05, chomage: -0.005, potentiel: 0.002, souverainete: 0.3 },
      seine_nord: { depenses: { transports: 0.6 }, finCout: 32, delai: 24, montee: 16, emissions: 0.5, exportations: 0.02, souverainete: 0.2 },
      fiscalite_portuaire: { recettes: { fixe: -0.2 }, delai: 2, montee: 12, exportations: 0.04, chomage: -0.003, potentiel: 0.001 },
    },
    reactions: {
      ports: { chocs: { salaries: 1, entrepreneurs: 1 } },
      seine_nord: { chocs: { salaries: 0.5, agriculteurs: 1, jeunes: 0.5 } },
      fiscalite_portuaire: { chocs: { entrepreneurs: 1.5 } },
    },
    axes: { marche: 0.1, ecologie: 0.2 },
    axesParOption: { seine_nord: { ecologie: 0.5, rigueur: -0.2 }, fiscalite_portuaire: { marche: 0.4, fiscal: -0.2 } },
    positionsGroupesParOption: {
      ports: groupes(0.8, 0.7, 0.7, 0.7, 0.6, 0.6, 0.6, 0.6, 0.4, 0.3, 0.6),
      seine_nord: groupes(0.6, 0.6, 0.5, 0.4, 0.3, 0.4, 0.5, 0.6, 0.6, 0.4, 0.6),
      fiscalite_portuaire: groupes(0.8, 0.7, 0.8, 0.8, 0.6, 0.4, 0.5, 0.1, 0, -0.5, -0.3),
    },
    chiffrage: "Repères : 3,1 millions d'EVP traités par HAROPA en 2025, plus de 14 millions à Rotterdam ; Cour des comptes : la dérive des coûts du canal Seine-Nord crée un « risque fort » pour l'État (Banque des territoires). Hypothèses de jeu : 0,2 à 0,6 Md€ par an ; exportations de biens +0,02 à +0,05 % ; 0,5 Mt de CO2 évitées par an avec le canal, au bout de six ans.",
    fiche: fiche(
      "Investissements étalés ; le canal demande huit ans de crédits.",
      "0,2 à 0,6 Md€ par an.",
      "Budget de l'État, Union européenne et collectivités (canal) ; investisseurs privés (terminaux).",
      "Environ 0,02 point de PIB de déficit par an.",
      "Activité logistique et exportations un peu plus fortes.",
      "Emplois portuaires, logistiques et industriels autour du Havre, de Marseille-Fos et de Dunkerque.",
      "Court terme : chantiers. Moyen terme : trafics en hausse. Long terme : un axe Seine-Nord qui concurrence le Rhin.",
      "Élus portuaires et chargeurs favorables ; débat sur le coût du canal.",
      "Dérive des coûts, grèves portuaires, trafics captés par les ports du Nord malgré tout.",
    ),
  }),

  reforme({
    id: 'petites_lignes',
    nom: 'Petites lignes ferroviaires : desservir les territoires',
    categorie: 'infrastructures',
    resume: "Les lignes de desserte fine du territoire représentent environ un tiers du réseau ferroviaire ; beaucoup sont ralenties ou menacées faute d'entretien. Les TER ont transporté 378 millions de voyageurs en 2023 sur 434 lignes. Régénérer les petites lignes avec les régions, développer des cars express là où le train ne reviendra pas, ou transférer les lignes aux régions avec une ressource dédiée.",
    pedagogie: "Une petite ligne coûte cher à entretenir pour peu de voyageurs, mais sa fermeture isole des territoires et met des voitures sur les routes. Depuis 2020, l'État et les régions se partagent la remise en état, ligne par ligne, et certaines régions ont pris la gestion de lignes entières. L'ouverture des TER à la concurrence, en cours, peut baisser les coûts d'exploitation. Les cars express sur voies réservées offrent une alternative moins chère là où la demande est faible. Dans le jeu, les crédits de transports alimentent le stock d'infrastructures du moteur ; le report de la voiture vers le train évite des émissions et soutient l'opinion des territoires ruraux.",
    pour: ["Ne pas abandonner les territoires ruraux et les villes moyennes", "Moins de voitures, moins d'émissions", "Des lignes rouvertes qui retrouvent souvent des voyageurs"],
    contre: ["Coût élevé par voyageur sur les lignes peu fréquentées", "Le car peut rendre le même service pour beaucoup moins cher", "Les régions demandent des moyens, pas seulement des compétences"],
    exemples: ["TER : 378 millions de voyageurs en 2023 sur 434 lignes", "Région Grand Est : gestion de petites lignes transférée par l'État", "Allemagne : réouvertures de lignes régionales grâce au billet unique à prix réduit"],
    sources: [
      source("Autorité de régulation des transports : bilan ferroviaire 2024, l'essentiel", "https://www.autorite-transports.fr/wp-content/uploads/2025/12/bilan-ferroviaire-2024-essentiel-2.pdf"),
      source("Assemblée nationale : le rôle du train dans le désenclavement des territoires (dossier de presse)", "https://www.assemblee-nationale.fr/dyn/media/travail-parlementaire/presse/document/dossier-de-presse-mission-d-information-sur-le-role-du-transport-ferroviaire-dans-le-desenclavement-des-territoires"),
      source("Vie publique : TER, le bilan contrasté de l'ouverture à la concurrence", "https://www.vie-publique.fr/en-bref/295444-ter-le-bilan-contraste-de-louverture-la-concurrence"),
      source("Inspection générale des finances : le financement des autorités organisatrices de la mobilité (2024)", "https://www.igf.finances.gouv.fr/files/live/sites/igf/files/contributed/Rapports%20de%20mission/2024/2024-M-040-03%20Rapport%20Financement%20AOM_WEB.pdf"),
    ],
    options: [
      { id: 'regenerer', nom: "Régénérer les petites lignes avec les régions : 1 Md€ par an pendant dix ans", description: "Voies, signalisation, gares : les trains roulent à nouveau à vitesse normale et certaines lignes rouvrent." },
      { id: 'cars_express', nom: "Cars express sur voies réservées là où le train ne reviendra pas", description: "0,2 Md€ par an : des cars rapides et fréquents, moins chers que la régénération des voies, mais moins attractifs." },
      { id: 'transfert_regions', nom: "Transférer les petites lignes aux régions avec une ressource dédiée", description: "Les régions gèrent et financent leurs lignes, avec une part d'impôt national transférée (0,5 Md€ par an)." },
    ],
    delai: 2,
    parametres: {
      regenerer: { depenses: { transports: 1 }, finCout: 40, delai: 8, montee: 16, emissions: 0.2, chomage: -0.003 },
      cars_express: { depenses: { transports: 0.2 }, delai: 2, montee: 8, emissions: 0.1 },
      transfert_regions: { recettes: { fixe: -0.5 }, delai: 4, montee: 16, emissions: 0.1 },
    },
    reactions: {
      regenerer: { chocs: { retraites: 1, agriculteurs: 1.5, jeunes: 1 } },
      cars_express: { chocs: { jeunes: 0.5, agriculteurs: -0.5 } },
      transfert_regions: { chocs: { agriculteurs: 0.5 } },
    },
    axes: { ecologie: 0.4, rigueur: -0.2 },
    axesParOption: { cars_express: { ecologie: 0.2, rigueur: 0.2 }, transfert_regions: { rigueur: 0 } },
    positionsGroupesParOption: {
      regenerer: groupes(0.5, 0.7, 0.4, 0.5, 0.5, 0.7, 0.8, 0.8, 0.9, 0.9, 0.9),
      cars_express: groupes(0.7, 0.6, 0.7, 0.5, 0.2, 0, 0.3, 0.1, -0.2, -0.5, -0.3),
      transfert_regions: groupes(0.6, 0.7, 0.6, 0.6, 0.2, 0, 0.6, 0.5, 0.5, 0.1, 0.3),
    },
    chiffrage: "Repères : environ un tiers du réseau en lignes de desserte fine ; 378,1 millions de voyageurs TER en 2023 sur 434 lignes (Cour des comptes, Autorité de régulation des transports). Hypothèses de jeu : 0,2 à 1 Md€ par an ; 0,1 à 0,2 Mt de CO2 évitées par an ; effets sur la croissance par le stock d'infrastructures du moteur.",
    fiche: fiche(
      "Études et premiers chantiers la première année.",
      "0,2 à 1 Md€ par an.",
      "Budget de l'État et des régions ; impôt national transféré avec l'option régions.",
      "Jusqu'à 0,03 point de PIB de déficit par an.",
      "Effet faible sur la croissance nationale, réel pour les territoires desservis.",
      "Emplois de travaux ferroviaires et d'exploitation.",
      "Court terme : chantiers et lignes fermées pour travaux. Moyen terme : trains plus rapides. Long terme : des territoires mieux reliés.",
      "Élus ruraux, écologistes et gauche favorables à la régénération ; libéraux favorables aux cars.",
      "Coûts qui dérapent, fréquentation décevante, régions sans moyens suffisants.",
    ),
  }),
];

// ======================================================================
// ÉVÉNEMENTS
// ======================================================================
export const EVENEMENTS_TERRITOIRES = [
  {
    id: 'bassines_contestation', titre: 'Réserves d\'eau : nouvelle manifestation contre les « bassines »', pays: FR, unique: true,
    condition: (e) => enCours(e, 'eau_agriculture', ['stockage'], 2),
    probabilite: () => 0.4,
    description: () => "Des milliers de manifestants convergent vers un chantier de réserve de substitution. Les organisations agricoles dénoncent des « saboteurs » ; les opposants accusent l'État de réserver l'eau à quelques exploitations.",
    choix: [
      { id: 'protocole', texte: "Conditionner chaque réserve à un protocole de partage de l'eau et à des pratiques économes", effets: (e) => { ajuster(e, 'eau_agriculture', 'gain', 0.85); return { chocs: { jeunes: 1, agriculteurs: -0.5 }, texte: "Les chantiers reprennent plus lentement ; la tension baisse." }; } },
      { id: 'ordre', texte: "Protéger les chantiers et poursuivre", effets: () => ({ chocs: { jeunes: -2, agriculteurs: 1.5, retraites: 0.5 }, instabilite: 0.02, texte: "Les forces de l'ordre sécurisent les chantiers ; les images d'affrontements font le tour des réseaux sociaux." }) },
    ],
  },
  {
    id: 'distributeurs_hausse_prix', titre: 'Prix agricoles : la grande distribution répercute', pays: FR, unique: true,
    condition: (e) => enCours(e, 'revenu_agricole', ['prix_plancher', 'egalim_controles'], 2),
    probabilite: () => 0.35,
    description: () => "Les enseignes affichent en rayon des étiquettes « hausse imposée par la loi ». Les associations de consommateurs accusent les distributeurs de gonfler leurs marges au passage.",
    choix: [
      { id: 'marges', texte: "Publier les marges par produit et encadrer celles de la distribution", effets: () => ({ chocs: { salaries: 1, retraites: 1, entrepreneurs: -1.5 }, texte: "L'observatoire des prix et des marges publie ses chiffres ; les enseignes reculent sur plusieurs produits." }) },
      { id: 'cheque', texte: "Un chèque alimentaire pour les ménages modestes (0,5 Md€ pendant un an)", effets: () => ({ depensesTemporaires: [{ poste: 'protectionSociale', valeur: 0.5, duree: 4 }], chocs: { salaries: 1, retraites: 0.5 }, texte: "Le chèque compense la hausse pour les plus modestes." }) },
    ],
  },
  {
    id: 'terres_investisseurs', titre: 'Des investisseurs rachètent des terres agricoles', pays: FR, unique: true,
    condition: (e) => enCours(e, 'installation_agriculteurs', ['foncier', 'transmission'], 4),
    probabilite: () => 0.25,
    description: () => "Des sociétés d'investissement, dont certaines étrangères, rachètent des centaines d'hectares par le biais de parts de sociétés, ce qui échappe au contrôle des SAFER.",
    choix: [
      { id: 'controle', texte: "Étendre le contrôle des SAFER aux cessions de parts de sociétés", effets: () => ({ chocs: { agriculteurs: 2, entrepreneurs: -1 }, souverainete: 0.5, texte: "Les montages sont désormais contrôlés ; les investisseurs dénoncent une atteinte au droit de propriété." }) },
      { id: 'laisser', texte: "Laisser faire : les capitaux sont les bienvenus", effets: (e) => { ajuster(e, 'installation_agriculteurs', 'gain', 0.8); return { chocs: { agriculteurs: -2 }, texte: "Les prix des terres montent ; les jeunes peinent davantage à s'installer." }; } },
    ],
  },
  {
    id: 'engrais_flambee', titre: 'Le gaz flambe : les engrais aussi', pays: FR, unique: true,
    condition: (e) => enCours(e, 'engrais_souverainete', ['stockage', 'ammoniac_bas_carbone'], 2),
    probabilite: () => 0.25,
    description: () => "Une crise sur les marchés du gaz fait doubler le prix des engrais azotés à quelques semaines des épandages de printemps.",
    choix: [
      { id: 'stocks', texte: "Mettre les stocks et la production nationale à disposition des agriculteurs", effets: (e) => ({ chocs: { agriculteurs: entree(e, 'engrais_souverainete')?.option === 'stockage' ? 3 : 2 }, souverainete: 1, texte: "Les épandages se font normalement : les stocks constitués font leurs preuves." }) },
      { id: 'aide', texte: "Une aide exceptionnelle à l'achat d'engrais (0,3 Md€)", effets: () => ({ depensesExceptionnelles: 0.3, chocs: { agriculteurs: 2 }, texte: "L'aide compense une partie de la hausse." }) },
    ],
  },
  {
    id: 'travaux_bouchons', titre: 'Chantiers routiers : la France des bouchons', pays: FR, unique: true,
    condition: (e) => enCours(e, 'ponts_routes', ['plan_ponts', 'routes_nationales'], 2),
    probabilite: () => 0.3,
    description: () => "Plusieurs grands axes sont réduits à une voie pour des mois de travaux sur les ponts et les chaussées. Les transporteurs et les élus locaux protestent.",
    choix: [
      { id: 'nuit', texte: "Travaux de nuit et le week-end (coût en hausse de 10 %)", effets: (e) => { ajuster(e, 'ponts_routes', 'cout', 1.1); return { chocs: { salaries: 1, entrepreneurs: 0.5 }, texte: "La gêne diminue, la facture augmente." }; } },
      { id: 'expliquer', texte: "Assumer : mieux vaut des bouchons qu'un pont qui s'effondre", effets: () => ({ chocs: { salaries: -1, entrepreneurs: -0.5 }, credibilite: 0.03, texte: "Le ministère publie la liste des ouvrages réparés ; la grogne persiste." }) },
    ],
  },
  {
    id: 'canal_surcout', titre: 'Canal Seine-Nord : nouveau surcoût', pays: FR, unique: true,
    condition: (e) => enCours(e, 'ports_fleuves', ['seine_nord'], 8),
    probabilite: () => 0.35,
    description: () => "Terrassements plus difficiles que prévu, prix des matériaux en hausse : la société du canal annonce un surcoût de plusieurs centaines de millions d'euros et demande à l'État de compléter le financement.",
    choix: [
      { id: 'payer', texte: "Payer : 0,5 Md€ par an pendant deux ans", effets: () => ({ depensesTemporaires: [{ poste: 'transports', valeur: 0.5, duree: 8 }], credibilite: -0.03, texte: "Le calendrier est tenu ; la Cour des comptes s'inquiète à nouveau." }) },
      { id: 'etaler', texte: "Étaler les travaux et reporter la mise en service", effets: (e) => { ajuster(e, 'ports_fleuves', 'gain', 0.8); return { chocs: { agriculteurs: -1, entrepreneurs: -0.5 }, texte: "La mise en service glisse de plusieurs années." }; } },
    ],
  },
  {
    id: 'ligne_rouverte', titre: 'Une petite ligne rouverte fait le plein', pays: FR, unique: true,
    condition: (e) => enCours(e, 'petites_lignes', ['regenerer'], 8),
    probabilite: () => 0.3,
    description: () => "Rouverte après des années de fermeture, une ligne entre deux villes moyennes dépasse ses objectifs de fréquentation dès le premier mois : étudiants, salariés et retraités l'ont adoptée.",
    choix: [
      { id: 'inaugurer', texte: "Inaugurer la ligne et en faire un symbole", effets: () => ({ chocs: { retraites: 1.5, jeunes: 1.5, agriculteurs: 1 }, texte: "Les élus de dizaines d'autres territoires réclament leur ligne." }) },
      { id: 'frequences', texte: "Augmenter les fréquences avec la région (0,1 Md€ par an pendant deux ans)", effets: () => ({ depensesTemporaires: [{ poste: 'transports', valeur: 0.1, duree: 8 }], chocs: { jeunes: 1, salaries: 1 }, texte: "Les trains passent toutes les heures ; la fréquentation continue de monter." }) },
    ],
  },
];
