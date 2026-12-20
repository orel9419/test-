/**
 * Réformes pour réduire le déficit commercial (décembre 2026).
 *
 * Trois postes pèsent lourd dans le solde des biens, en plus de l'énergie
 * importée : l'électronique (ordinateurs −10,3 Md€, téléphones −9,3 Md€ en
 * 2025), l'habillement (−9,4 Md€) et les produits du bois (7 à 8,5 Md€ de
 * déficit). L'électricité, elle, est le seul poste énergétique excédentaire
 * (5,5 Md€ en 2025) et ses ventes butent sur la capacité des lignes vers les
 * voisins.
 *
 *  - interconnexions : lignes nouvelles vers les voisins. Le module électrique
 *    lit la réforme (plafond des exportations, marge à la pointe d'hiver) : le
 *    gain arrive par le bilan électrique, seulement s'il y a des surplus à
 *    vendre ; ici ne figurent que le coût pour l'État et les effets politiques ;
 *  - reparation_reconditionnement : faire durer les objets (TVA, chèque
 *    réparation, garantie de cinq ans) ;
 *  - filiere_bois : transformer en France le bois des forêts françaises.
 *
 * Effets aux unités du catalogue (voir defis/outils.js). Hypothèses de jeu
 * signalées dans chaque chiffrage.
 */
import { reforme, groupes, fiche, source, decalerRelations, arrondi } from './defis/outils.js';
import { apportInterconnexions } from './energie.js';

// ======================================================================
// INTERCONNEXIONS ÉLECTRIQUES
// ======================================================================
const INTERCONNEXIONS_REFORME = reforme({
  id: 'interconnexions',
  nom: 'Interconnexions électriques : vendre notre électricité bas carbone aux voisins',
  categorie: 'energie',
  resume: "Fin 2024, 37 lignes relient la France à ses voisins, pour environ 20 GW d'échanges. En 2025, la France a exporté 92,3 TWh nets d'électricité, pour 5,5 Md€. Sans lignes nouvelles, vers 2030, les surplus du nucléaire et des renouvelables ne trouvent plus d'acheteurs : il faut moduler les réacteurs ou arrêter des éoliennes. Tenir les délais et ajouter un projet, accélérer, ou viser un doublement.",
  pedagogie: "Une interconnexion est une ligne à très haute tension, souvent souterraine ou sous-marine, entre deux réseaux nationaux. Quand l'électricité française est moins chère que celle des voisins (nucléaire, hydraulique, solaire à midi), elle part vers l'Allemagne, l'Italie, la Belgique, la Suisse, le Royaume-Uni ou l'Espagne ; lors d'un hiver froid, la France en importe. Le schéma décennal de RTE prévoit déjà environ 11 GW de capacités d'exportation en plus en dix ans, dont le golfe de Gascogne vers l'Espagne et la mer Celtique vers l'Irlande : le jeu les compte dans la trajectoire de référence. Aller au-delà demande des accords avec les voisins, qui paient la moitié de chaque ouvrage, et huit à quinze ans de procédures et de chantier. La part française, environ 1 Md€ par GW, est payée par le tarif de réseau (TURPE), pas par le budget de l'État ; l'Union européenne en cofinance une partie. Revers de la médaille : plus d'échanges rapprochent le prix français de celui des voisins, souvent plus élevé. Dans le jeu, chaque GW nouveau permet d'exporter jusqu'à 3,5 TWh de plus par an et ajoute 0,5 GW de marge à la pointe d'hiver ; il ne rapporte que si la France a des surplus à vendre (onglet Énergie).",
  pour: ["Vendre à l'étranger une électricité qui serait sinon perdue (réacteurs modulés, éoliennes arrêtées)", "Sécurité d'approvisionnement : les voisins peuvent aider lors d'un hiver froid", "Moins de centrales au gaz et au charbon chez les voisins : moins de CO2 en Europe"],
  contre: ["Rapproche le prix français de celui des voisins, souvent plus cher", "Chantiers longs (huit à quinze ans) et oppositions locales aux lignes", "Payé par le tarif de réseau de tous les consommateurs"],
  exemples: ["Golfe de Gascogne : ligne sous-marine France-Espagne d'environ 400 km, mise en service attendue vers 2028", "Mer Celtique : 700 MW entre la Bretagne et l'Irlande, cofinancés par l'Union européenne", "Norvège : ses câbles vers le Royaume-Uni et l'Allemagne valorisent son hydraulique"],
  sources: [
    source("Direction générale du Trésor : interconnexions électriques de la France (37 lignes, environ 20 GW en 2024)", 'https://www.tresor.economie.gouv.fr/Articles/8d260ce2-a4da-4272-9ea6-f7856824bacf/files/60778887-4aff-4152-87fc-19a3e96e62b2'),
    source("RTE : schéma décennal de développement du réseau 2025, fiche interconnexions", 'https://assets.rte-france.com/prod/public/2025-02/2025-02-28-sddr-fiche-11-interconnexion.pdf'),
    source("SDES : bilan énergétique de la France en 2025 (92,3 TWh exportés, 5,5 Md€)", 'https://www.statistiques.developpement-durable.gouv.fr/bilan-energetique-de-la-france-en-2025-donnees-provisoires'),
    source("CRE : avis sur le schéma décennal de RTE (février 2026)", 'https://www.cre.fr/fileadmin/Documents/Communiques_de_presse/2026/260223_CP_CRE_SDDR_RTE.pdf'),
  ],
  options: [
    { id: 'securiser', nom: 'Tenir les délais des projets décidés et ajouter 1,5 GW (Suisse, Italie)', description: "Le plus rapide : premières capacités en deux ans, 1,5 GW en cinq ans, environ 5 TWh exportables en plus par an." },
    { id: 'accelerer', nom: 'Accélérer : 3 GW de plus en huit ans (Espagne, Italie, Belgique)', description: "Environ 10 TWh exportables en plus par an au terme ; payé par le tarif de réseau, cofinancé par l'Union européenne." },
    { id: 'doubler', nom: 'Viser 8 GW de plus en treize ans (Allemagne, Espagne, Royaume-Uni, Italie)', description: "Jusqu'à 28 TWh exportables en plus : utile si le nucléaire et les renouvelables dégagent de gros surplus ; chantiers lourds." },
  ],
  // Coût pour l'État seulement (études, négociations, accompagnement des territoires) : les ouvrages sont payés par
  // le tarif de réseau. Les GW et les exportations sont calculés par le module électrique (data/energie.js).
  parametres: {
    securiser: { depenses: { ecologieEnergie: 0.05 }, finCout: 20, delai: 8, montee: 12, souverainete: 0.3, influence: 0.2 },
    accelerer: { depenses: { ecologieEnergie: 0.1 }, finCout: 32, delai: 12, montee: 20, souverainete: 0.5, influence: 0.4 },
    doubler: { depenses: { ecologieEnergie: 0.2 }, finCout: 52, delai: 16, montee: 36, souverainete: 0.8, influence: 0.8 },
  },
  appliquer(e, o) {
    decalerRelations(e, { securiser: { ue: 1, italie: 1 }, accelerer: { ue: 2, espagne: 2, italie: 1 }, doubler: { ue: 3, espagne: 3, allemagne: 2, italie: 2, royaumeUni: 1 } }[o] ?? {});
  },
  noteExtra(e) {
    const a = apportInterconnexions(e.electricite?.echanges);
    if (a.gw <= 0) return "lignes en études et en chantier : pas encore d'électricité vendue en plus";
    return a.twh > 0.05
      ? `${arrondi(a.gw, 1)} GW nouveaux en service · ${arrondi(a.twh, 1)} TWh vendus en plus · ${arrondi(a.md, 2)} Md€ par an au solde commercial`
      : `${arrondi(a.gw, 1)} GW nouveaux en service, mais pas de surplus à vendre en plus pour l'instant`;
  },
  reactions: {
    securiser: { chocs: { entrepreneurs: 0.5 } },
    accelerer: { chocs: { entrepreneurs: 1, retraites: -0.3 } },
    doubler: { chocs: { entrepreneurs: 1, retraites: -0.5, agriculteurs: -0.5 } },
  },
  axes: { europe: 0.6, marche: 0.3, ecologie: 0.3 },
  positionsGroupesParOption: {
    securiser: groupes(0.7, 0.6, 0.6, 0.3, -0.2, -0.3, 0.4, 0.5, 0.5, -0.1, 0),
    accelerer: groupes(0.7, 0.6, 0.6, 0.2, -0.4, -0.6, 0.3, 0.4, 0.5, -0.3, -0.2),
    doubler: groupes(0.6, 0.5, 0.5, 0, -0.6, -0.8, 0.2, 0.3, 0.6, -0.5, -0.4),
  },
  chiffrage: "Repères : 37 interconnexions et environ 20 GW d'échanges en 2024 (Trésor) ; 92,3 TWh d'exportations nettes pour 5,5 Md€ en 2025 (SDES) ; environ 11 GW de capacités d'exportation en plus prévues en dix ans par RTE, comptées dans la trajectoire de référence. Hypothèses de jeu : 1,5, 3 ou 8 GW de plus que ces projets, mis en service sur trois, cinq ou neuf ans après un délai de deux à quatre ans ; 3,5 TWh exportables par GW et par an ; 0,5 GW de marge en plus à la pointe d'hiver par GW ; part française d'environ 1 Md€ par GW payée par le tarif de réseau ; 0,05 à 0,2 Md€ par an pour l'État. Le gain n'existe que si la France a des surplus : il est chiffré par le bilan électrique, au prix de gros du moment.",
  fiche: fiche(
    "Aucun gros chèque de l'État : RTE et son homologue étranger paient chacun la moitié de l'ouvrage (environ 1 Md€ par GW pour la part française).",
    "0,05 à 0,2 Md€ par an pour l'État (études, négociations, accompagnement des territoires) ; le reste passe par le tarif de réseau.",
    "Tarif d'utilisation des réseaux (TURPE), recettes de congestion des lignes existantes et cofinancement européen.",
    "Effet négligeable sur le déficit public ; la dette de RTE augmente, pas celle de l'État.",
    "Plus d'électricité vendue à l'étranger quand la France a des surplus : un gain pour le solde commercial, et des chantiers.",
    "Quelques milliers d'emplois de chantier (câbles, stations de conversion) pendant les travaux.",
    "Court terme : rien, les lignes prennent des années. Moyen terme : les premiers GW. Long terme : les surplus du parc nucléaire et renouvelable vendus au lieu d'être perdus.",
    "Énergéticiens et Bruxelles favorables ; le RN et LFI dénoncent l'alignement des prix français sur le marché européen ; riverains parfois opposés aux lignes.",
    "Retards de chantier, refus d'un voisin, prix de gros qui baisse partout en Europe à midi (solaire), prix intérieur qui monte en se rapprochant de celui des voisins.",
  ),
});

// ======================================================================
// RÉPARER ET RECONDITIONNER
// ======================================================================
const REPARATION = reforme({
  id: 'reparation_reconditionnement',
  nom: 'Réparer et reconditionner plutôt que racheter du neuf importé',
  categorie: 'competitivite',
  resume: "En 2025, les ordinateurs (−10,3 Md€) et les téléphones (−9,3 Md€) creusent à eux seuls près de 20 Md€ de déficit commercial, les vêtements 9,4 Md€. Faire durer ces objets, c'est en importer moins. Le bonus réparation, créé fin 2022, a aidé plus d'un million de réparations en 2025 ; une TVA réduite sur la réparation revient en débat au Sénat pour 2027. Baisser la TVA, payer la moitié de la facture, ou allonger la durée de vie garantie.",
  pedagogie: "Un téléphone ou un ordinateur neuf vendu en France est presque toujours importé ; sa réparation est un service rendu en France, par un artisan ou une entreprise locale. Prolonger la vie des objets réduit donc les importations et crée des emplois qu'on ne peut pas délocaliser. Trois leviers. La TVA : réparer coûte souvent presque autant que racheter ; le Sénat a proposé un taux de 5,5 % lors du budget 2026, des députés en ont demandé la suppression (mesure jugée coûteuse et peu ciblée), et le débat est revenu au Sénat en novembre 2026 ; le droit européen permet un taux réduit pour la réparation des appareils ménagers, des chaussures, des vêtements et des vélos. Le chèque réparation : aujourd'hui, le bonus réparation est une remise immédiate (25 € pour un téléphone, 50 € pour un ordinateur portable), payée par les producteurs ; en moyenne 33 € pour une facture de 145 € (CLCV). L'Autriche a choisi de prendre en charge la moitié de la facture. La durée de vie : la directive européenne de 2024 sur le droit à la réparation oblige les fabricants à réparer certains produits et à vendre des pièces ; la France peut aller plus loin, en portant la garantie légale de deux à cinq ans pour l'électronique et l'électroménager (le droit européen le permet) et en imposant dix ans de pièces détachées. Limites : des objets neufs plus durables coûtent un peu plus cher, et les pièces détachées sont elles aussi souvent importées.",
  pour: ["Moins d'appareils neufs importés, surtout d'Asie", "Des emplois locaux de réparateurs, impossibles à délocaliser", "Moins de déchets et de métaux à extraire"],
  contre: ["Recettes de TVA en moins ou chèque à financer", "Objets neufs un peu plus chers si la garantie s'allonge", "Pièces détachées souvent importées elles aussi"],
  exemples: ["Suède : TVA réduite sur la réparation des vélos, des chaussures et des vêtements depuis 2017", "Autriche : bonus réparation couvrant la moitié de la facture (jusqu'à 200 €), lancé en 2022", "France : bonus réparation depuis décembre 2022, plus d'un million de réparations aidées en 2025"],
  sources: [
    source("JeChange : ordinateurs, téléphones, voitures, vêtements, 4 produits font 49 des 69 milliards de déficit commercial", 'https://www.jechange.fr/credit/news/ordinateurs-telephones-voitures-vetements-4-produits-49-des-69-milliards-deficit-commercial'),
    source("CLCV : bilan du fonds réparation en 2025", 'https://www.clcv.org/storage/app/media/Bilan%20fonds%20r%C3%A9paration%202025.pdf'),
    source("Ministère de la Transition écologique : réparer plutôt que remplacer", 'https://www.ecologie.gouv.fr/actualites/anti-gaspillage-reparer-plutot-que-remplacer'),
    source("Ville de Paris : montants du bonus réparation (juin 2026)", 'https://www.paris.fr/pages/avant-de-jeter-pensez-au-bonus-reparation-30758'),
    source("Assemblée nationale : amendement de suppression de la TVA à 5,5 % sur la réparation (budget 2026)", 'https://www.assemblee-nationale.fr/dyn/17/amendements/2247/CION_FIN/CF659.pdf'),
    source("Sénat : compte rendu de la séance du 27 novembre 2026 (budget 2027)", 'https://www.senat.fr/cra/s20261127/s20261127.pdf'),
  ],
  options: [
    { id: 'tva_reparation', nom: 'TVA à 5,5 % sur la réparation (appareils ménagers, vêtements, chaussures, vélos)', description: "Environ 0,4 Md€ par an de recettes en moins ; la réparation devient moins chère tout de suite." },
    { id: 'cheque_reparation', nom: "Chèque réparation : l'État paie la moitié de la facture, jusqu'à 200 € (environ 0,5 Md€ par an)", description: "Le plus visible pour les ménages ; téléphones et ordinateurs compris. À surveiller : la fraude et les prix gonflés." },
    { id: 'duree_de_vie', nom: 'Durée de vie garantie : cinq ans de garantie légale, dix ans de pièces détachées', description: "Pas de coût pour l'État et le plus efficace à terme, mais lent : les fabricants adaptent leurs produits en quelques années ; le neuf coûte un peu plus cher." },
  ],
  parametres: {
    tva_reparation: { recettes: { tva: -0.4 }, monteeCout: 2, delai: 2, montee: 12, importations: -0.05, chomage: -0.01, emissions: 0.05 },
    cheque_reparation: { depenses: { economieFinances: 0.5 }, monteeCout: 4, delai: 2, montee: 12, importations: -0.1, chomage: -0.015, emissions: 0.08 },
    duree_de_vie: { depenses: { economieFinances: 0.02 }, delai: 8, montee: 24, importations: -0.15, chomage: -0.01, emissions: 0.15, prix: [0.03, 2] },
  },
  reactions: {
    tva_reparation: { chocs: { salaries: 0.5, jeunes: 1, entrepreneurs: 0.5 }, credibilite: -0.005 },
    cheque_reparation: { chocs: { salaries: 1, jeunes: 1, retraites: 0.5 }, credibilite: -0.01 },
    duree_de_vie: { chocs: { salaries: 1, jeunes: 1.5, entrepreneurs: -1 } },
  },
  axes: { ecologie: 0.6, social: 0.2, rigueur: -0.1 },
  axesParOption: {
    tva_reparation: { ecologie: 0.5, fiscal: -0.2, rigueur: -0.2 },
    cheque_reparation: { ecologie: 0.5, social: 0.3, rigueur: -0.3 },
    duree_de_vie: { ecologie: 0.7, marche: -0.4, social: 0.2 },
  },
  positionsGroupesParOption: {
    tva_reparation: groupes(0.3, 0.5, 0.2, 0.4, 0.4, 0.5, 0.6, 0.6, 0.8, 0.6, 0.6),
    cheque_reparation: groupes(0.2, 0.4, 0, -0.1, 0, 0.3, 0.4, 0.7, 0.8, 0.7, 0.7),
    duree_de_vie: groupes(0.2, 0.4, 0, -0.2, -0.2, 0.3, 0.4, 0.7, 0.9, 0.8, 0.8),
  },
  chiffrage: "Repères : solde commercial de −10,3 Md€ pour les ordinateurs, −9,3 Md€ pour les téléphones et −9,4 Md€ pour les vêtements en 2025 ; plus d'un million de réparations aidées en 2025, environ 1,9 million depuis décembre 2022, avec une aide moyenne de 33 € pour une facture moyenne de 145 € (CLCV). Hypothèses de jeu : TVA à 5,5 % sur la réparation, 0,4 Md€ par an de recettes en moins et des importations réduites de 0,05 % ; chèque de la moitié de la facture (jusqu'à 200 €), 0,5 Md€ par an et des importations réduites de 0,1 % ; garantie de cinq ans et dix ans de pièces, importations réduites de 0,15 % au bout de huit ans et une hausse ponctuelle de 0,03 % des prix.",
  fiche: fiche(
    "Aucun investissement public : un texte de loi et, pour le chèque, une plateforme de remboursement.",
    "TVA : environ 0,4 Md€ de recettes en moins par an ; chèque réparation : environ 0,5 Md€ par an ; garantie de cinq ans : pas de coût pour l'État.",
    "Budget de l'État pour la TVA et le chèque ; la garantie et les pièces détachées sont à la charge des fabricants, en partie répercutée sur les prix.",
    "Plus 0,01 à 0,02 point de PIB de déficit par an pour la TVA ou le chèque ; rien pour la garantie.",
    "Effet faible sur la croissance : moins d'achats d'objets importés, plus de services de réparation rendus en France.",
    "Quelques milliers d'emplois de réparateurs, de cordonniers et de couturiers, répartis sur tout le territoire.",
    "Court terme : la TVA et le chèque rendent la réparation moins chère. Moyen et long terme : des produits conçus pour durer et des pièces disponibles.",
    "Artisans, associations de consommateurs et écologistes favorables ; fabricants et distributeurs opposés à la garantie de cinq ans ; Bercy réticent sur la TVA.",
    "Baisse de TVA en partie captée par les marges, fraude au chèque, objets neufs plus chers, pièces détachées importées.",
  ),
});

// ======================================================================
// FILIÈRE BOIS
// ======================================================================
const FILIERE_BOIS = reforme({
  id: 'filiere_bois',
  nom: 'Transformer en France le bois des forêts françaises',
  categorie: 'competitivite',
  resume: "La France a l'une des plus grandes forêts d'Europe, mais les produits du bois creusent 7 à 8,5 Md€ de déficit commercial par an : on exporte des grumes, on importe des meubles, du papier et des emballages. Le papier-carton (environ 4 Md€) et l'ameublement (environ 3 Md€) pèsent le plus. Moderniser scieries et papeteries, construire en bois français, ou organiser toute la filière.",
  pedagogie: "La forêt couvre environ un tiers du territoire métropolitain, et la France est l'un des premiers producteurs européens de chêne. Mais une part du bois récolté part brut à l'étranger, notamment en Asie, et revient transformé : meubles, panneaux, papier, emballages. Selon le Sénat (2025), la part du papier-carton « fait en France » sur le marché intérieur est passée de 77 % à 37 % depuis 2000, et la filière représente environ un dixième du déficit commercial du pays. Les scieries françaises, nombreuses et petites, manquent de capacité pour les résineux utilisés dans la construction. Trois leviers : aider l'investissement des scieries et des papeteries (lignes de sciage, séchoirs, papier recyclé) ; créer des débouchés par la commande publique et la construction en bois, que la réglementation environnementale des bâtiments (RE2020) favorise parce que le bois stocke du carbone ; réserver une part des ventes de bois des forêts publiques à des entreprises qui le transforment en Europe, comme l'Office national des forêts le fait déjà pour une partie du chêne. Limites : la forêt souffre des sécheresses et des scolytes, et une papeterie ou une usine de panneaux coûte plusieurs centaines de millions d'euros.",
  pour: ["Garder en France la valeur ajoutée du bois, avec des emplois dans les territoires ruraux", "Moins de meubles, de papier et d'emballages importés", "Construire en bois stocke du carbone et remplace une partie du ciment"],
  contre: ["Investissements lourds et longs (papeteries, usines de panneaux)", "Forêt fragilisée par les sécheresses, les incendies et les scolytes", "Réserver le bois public aux transformateurs européens fâche certains acheteurs"],
  exemples: ["Allemagne et Autriche : de grandes scieries de résineux qui exportent dans toute l'Europe", "Finlande et Suède : une industrie du papier et du carton adossée à la forêt", "France : une partie du chêne vendu par l'ONF réservée à une transformation dans l'Union européenne"],
  sources: [
    source("Sénat : rapport sur la filière bois (juillet 2025), synthèse", 'https://www.senat.fr/rap/r24-847/r24-847-syn.pdf'),
    source("Direction générale du Trésor : la forêt et la filière bois, piliers de la transition écologique (septembre 2026)", 'https://www.tresor.economie.gouv.fr/Articles/2026/09/03/la-foret-et-la-filiere-bois-des-piliers-de-la-transition-ecologique-et-de-la-resilience-economique'),
    source("Banque des territoires : les pistes du Sénat pour mieux valoriser le bois des forêts", 'https://www.banquedesterritoires.fr/filiere-bois-les-nouvelles-pistes-du-senat-pour-une-meilleure-valorisation-de-la-ressource-issue'),
    source("Revue forestière française : le commerce extérieur des produits du bois en 2024", 'https://revueforestierefrancaise.agroparistech.fr/article/download/9868/51332'),
    source("Ministère de l'Économie : le comité stratégique de la filière bois", 'https://www.entreprises.gouv.fr/secteurs-dactivite/industrie/les-comites-strategiques-de-filiere/la-filiere-bois'),
  ],
  options: [
    { id: 'scieries', nom: "Moderniser scieries et papeteries : 0,3 Md€ par an d'aides à l'investissement pendant huit ans", description: "Plus de bois scié, séché et transformé en France ; effets en quatre à sept ans." },
    { id: 'construction', nom: 'Construire en bois français : bâtiments publics et logements (environ 0,15 Md€ par an de surcoût)', description: "Débouchés rapides pour les scieries, moins de ciment ; effet limité sur le papier et les meubles." },
    { id: 'filiere', nom: 'Filière complète : aides, construction en bois et bois public transformé en Europe (environ 0,5 Md€ par an)', description: "Le plus efficace sur le solde commercial ; tensions avec les acheteurs de grumes, notamment chinois." },
  ],
  parametres: {
    scieries: { depenses: { agriculture: 0.3 }, finCout: 32, prive: 0.6, finPrive: 32, delai: 8, montee: 20, importations: -0.08, exportations: 0.02, chomage: -0.01, souverainete: 0.3 },
    construction: { depenses: { logement: 0.15 }, delai: 4, montee: 16, importations: -0.04, chomage: -0.008, emissions: 0.3 },
    filiere: { depenses: { agriculture: 0.35, logement: 0.15 }, finCout: 40, prive: 0.8, finPrive: 40, delai: 6, montee: 24, importations: -0.13, exportations: 0.03, chomage: -0.02, emissions: 0.3, souverainete: 0.5 },
  },
  appliquer(e, o) { if (o === 'filiere') decalerRelations(e, { chine: -1 }); },
  reactions: {
    scieries: { chocs: { agriculteurs: 1, entrepreneurs: 1, salaries: 0.5 } },
    construction: { chocs: { jeunes: 0.5, entrepreneurs: 0.5, agriculteurs: 0.5 } },
    filiere: { chocs: { agriculteurs: 1.5, entrepreneurs: 1, salaries: 0.5 }, credibilite: -0.01 },
  },
  axes: { marche: 0.1, ecologie: 0.3, rigueur: -0.2 },
  positionsGroupesParOption: {
    scieries: groupes(0.6, 0.7, 0.5, 0.7, 0.6, 0.6, 0.8, 0.5, 0.3, 0.3, 0.5),
    construction: groupes(0.6, 0.6, 0.5, 0.4, 0.3, 0.3, 0.6, 0.6, 0.8, 0.5, 0.5),
    filiere: groupes(0.5, 0.6, 0.4, 0.5, 0.5, 0.6, 0.8, 0.6, 0.6, 0.5, 0.6),
  },
  chiffrage: "Repères : déficit des produits du bois de 7,8 Md€ en 2024 (Revue forestière française) ; 8,5 Md€ et un dixième du déficit commercial selon le Sénat (2025), dont environ 4 Md€ pour le papier-carton et 3 Md€ pour l'ameublement ; 7,2 Md€ pour les produits en bois en 2025 (Trésor). Hypothèses de jeu : 0,15 à 0,5 Md€ par an d'argent public, entraînant jusqu'à 0,8 Md€ par an d'investissements privés pendant huit à dix ans ; au terme, importations réduites de 0,04 à 0,13 % (0,25 à 0,8 Md€ par an) et exportations de produits transformés en légère hausse ; 0,3 Mt de CO2 évitées par la construction en bois (moins de ciment).",
  fiche: fiche(
    "Appels à projets pour les scieries et les papeteries ; cahiers des charges de la commande publique à adapter.",
    "0,15 à 0,5 Md€ par an d'argent public pendant huit à dix ans, dont le surcoût modéré des bâtiments publics en bois.",
    "Budget de l'État (forêt, logement) et prêts de Bpifrance ; les industriels financent le reste.",
    "Plus 0,01 à 0,02 point de PIB de déficit par an pendant le plan.",
    "Investissements industriels dans les territoires ruraux ; moins de meubles, de papier et d'emballages importés.",
    "Quelques milliers d'emplois dans les scieries, les papeteries, l'ameublement et la construction.",
    "Court terme : commandes publiques en bois. Moyen terme : nouvelles lignes de sciage et de séchage. Long terme : papeteries et usines de panneaux, forêt replantée.",
    "Forestiers, élus ruraux et industriels favorables ; acheteurs de grumes réservés ; écologistes attentifs à l'intensification des coupes.",
    "Sécheresses, incendies et scolytes qui réduisent la ressource ; usines trop petites face aux concurrents nordiques ; coupes plus intensives contestées.",
  ),
});

export const REFORMES_COMMERCE = [INTERCONNEXIONS_REFORME, REPARATION, FILIERE_BOIS];
