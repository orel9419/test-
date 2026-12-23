/**
 * Feuille de route : le catalogue des promesses que l'on peut signer.
 *
 * Deux familles :
 * - « cap » : un résultat chiffré, jugé à l'échéance. La cible n'est pas écrite
 *   ici : elle se calcule à partir de ce que donnerait la politique actuelle,
 *   sans nouvelle décision (voir src/engine/promesses.js) ; `gains` dit de
 *   combien il faut faire mieux, pour un niveau raisonnable et un niveau audacieux ;
 * - « ligne » : une chose à ne jamais faire, trahie au premier écart.
 *
 * `derive` : la simulation qui sert de repère ignore les crises (chocs de
 * l'énergie, tensions...). Écart moyen par trimestre avec les parties jouées,
 * mesuré sur 40 parties par pays sans aucune décision.
 *
 * `groupes` : qui attend cette promesse, et à quel point. `precedents` : un cas
 * réel par pays (ou `defaut`), vérifié en décembre 2026 et relié à sa source.
 */
import { grandNombre, nombreTexte } from '../engine/accord.js';

const LETTRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
const enLettres = (n) => LETTRES[n] ?? String(n);
/** « Je ramènerai » si l'on part de plus haut que la cible, « Je contiendrai » si la pente mène au-dessus. */
const baisse = (c, depart) => (c < depart ? 'Je ramènerai' : 'Je contiendrai');

export const PROMESSES = [
  // --------------------------------------------------------------- Caps
  {
    id: 'chomage', type: 'cap', domaine: 'social', icone: '👷', theme: 'Emploi',
    sens: '<=', decimales: 1, unite: ' %', nomMesure: 'Taux de chômage',
    gains: { france: [0.25, 0.6], allemagne: [0.2, 0.45], etatsUnis: [0.2, 0.4] },
    titre: (c) => `Chômage : ${nombreTexte(c)} %`,
    slogan: (c, d) => `${baisse(c, d)} le chômage à ${nombreTexte(c)} %.`,
    groupes: { jeunes: 1, salaries: 1 },
    leviers: [{ onglet: 'reformes', texte: 'Réformes du travail' }, { onglet: 'budget', texte: 'Budget de l\'emploi' }],
    savoir: 'Le chômage suit d\'abord la croissance. L\'État agit sur le reste : coût du travail, formation, durée du travail.',
    precedents: {
      defaut: { tenue: false, texte: 'François Hollande voulait « inverser la courbe du chômage » avant la fin de 2013. Elle ne s\'est retournée que vers la fin de 2015.', source: 'Slate', url: 'https://www.slate.fr/story/135404/chomage-succes-tardifs-echec-hollande' },
      allemagne: { tenue: false, texte: 'Juillet 1990 : Helmut Kohl promet des « paysages florissants » à l\'Est. Suivent la désindustrialisation et un chômage élevé ; la formule devient ironique.', source: 'German History Documents', url: 'https://germanhistorydocs.org/en/a-new-germany-1990-2023/helmut-kohl-promises-blooming-landscapes-october-2-1990' },
    },
  },
  {
    id: 'pouvoirAchat', type: 'cap', domaine: 'social', icone: '🛒', theme: 'Pouvoir d\'achat', relatif: true,
    sens: '>=', decimales: 1, unite: ' %', signe: true, nomMesure: 'Pouvoir d\'achat des plus modestes',
    gains: { france: [1, 3], allemagne: [0.6, 1.5], etatsUnis: [0.6, 1.5] },
    titre: (c) => `Pouvoir d'achat : +${nombreTexte(c)} %`,
    slogan: (c) => `Je ferai gagner ${nombreTexte(c)} % de pouvoir d'achat aux plus modestes.`,
    groupes: { salaries: 1, jeunes: 1 },
    leviers: [{ onglet: 'reformes', texte: 'Salaires et prestations' }, { onglet: 'menages', texte: 'Ménages' }],
    savoir: 'On mesure le revenu, inflation déduite, de deux ménages : un salarié au salaire minimum et un jeune actif.',
    precedents: {
      defaut: { tenue: false, texte: 'Présenté comme le « président du pouvoir d\'achat », Nicolas Sarkozy répond en janvier 2008 qu\'il ne va pas « vider des caisses qui sont déjà vides ».', source: 'AFP', url: 'https://www.webmanagercenter.com/2008/01/17/37954/sarkozy-travailler-davantage-seule-facon-d-ameliorer-le-pouvoir-d-achat/' },
      etatsUnis: { tenue: null, texte: '« Vivez-vous mieux qu\'il y a quatre ans ? » : posée par Ronald Reagan le 28 octobre 1980, la question reste le test de tout président sortant.', source: 'Reagan Foundation', url: 'https://www.reaganfoundation.org/ronald-reagan/quotes/are-you-better-off-than-you-were-four-years-ago' },
    },
  },
  {
    id: 'deficit', type: 'cap', domaine: 'economie', icone: '📉', theme: 'Déficit', finances: true,
    sens: '<=', decimales: 1, unite: ' % du PIB', nomMesure: 'Déficit public',
    gains: { france: [0.6, 1.5], allemagne: [0.4, 1], etatsUnis: [0.5, 1.2] },
    derive: { france: 0.025, allemagne: 0.025 },
    titre: (c) => `Déficit : ${nombreTexte(c)} %`,
    slogan: (c, d) => `${baisse(c, d)} le déficit à ${nombreTexte(c)} % du PIB.`,
    groupes: { entrepreneurs: 1.2, retraites: 0.8 },
    leviers: [{ onglet: 'budget', texte: 'Dépenses' }, { onglet: 'fiscalite', texte: 'Impôts' }, { onglet: 'reformes', texte: 'Réformes' }],
    savoir: 'Un déficit réduit trop vite freine l\'activité, donc les recettes : une partie de l\'effort se perd en route.',
    precedents: {
      defaut: { tenue: false, texte: 'Repasser sous 3 % : la France devait y arriver en 2012, puis en 2013, puis en 2015. Elle y est parvenue en 2017.', source: 'Assemblée nationale', url: 'https://www.assemblee-nationale.fr/dyn/15/eurodoc/l15e13142_document-europeen-art88-4' },
      allemagne: { tenue: true, texte: 'Promesse tenue en avance : le budget fédéral 2014 finit sans dette nouvelle, une première depuis 1969. C\'était prévu pour 2015.', source: 'Verivox', url: 'https://www.verivox.de/geldanlage/nachrichten/bundeshaushalt-2014-die-schwarz-null-steht-102687/' },
      etatsUnis: { tenue: false, texte: 'Février 2009 : Barack Obama s\'engage à diviser le déficit par deux avant la fin de son premier mandat. Il y arrive, mais plus tard, en 2014.', source: 'PolitiFact', url: 'https://politifact.com/factchecks/2012/oct/21/leonard-lance/barack-obama-broke-promise-cut-annual-deficit-half/' },
    },
  },
  {
    id: 'dette', type: 'cap', domaine: 'economie', icone: '🏦', theme: 'Dette', finances: true,
    sens: '<=', decimales: 0, unite: ' % du PIB', nomMesure: 'Dette publique',
    gains: { france: [2, 4], allemagne: [2, 4], etatsUnis: [2, 4] },
    titre: (c) => `Dette : ${nombreTexte(c, 0)} %`,
    slogan: (c, d) => `${baisse(c, d)} la dette à ${nombreTexte(c, 0)} % du PIB.`,
    groupes: { entrepreneurs: 1.2, retraites: 0.8 },
    leviers: [{ onglet: 'budget', texte: 'Dépenses' }, { onglet: 'fonds', texte: 'Fonds souverain' }, { onglet: 'reformes', texte: 'Réformes' }],
    savoir: 'La dette recule si la croissance dépasse les taux d\'intérêt, ou si le budget hors intérêts est assez excédentaire.',
    precedents: {
      defaut: { tenue: false, texte: '2007 : le gouvernement français vise une dette sous 60 % du PIB en 2012. Une crise financière plus tard, elle approche 90 %.', source: 'Sénat', url: 'https://www.senat.fr/seances/s201207/s20120717/s20120717009.html' },
    },
  },
  {
    id: 'defense', type: 'cap', domaine: 'securite', icone: '🛡️', theme: 'Défense',
    sens: '>=', decimales: 1, unite: ' % du PIB', nomMesure: 'Effort de défense',
    gains: { france: [0.2, 0.5], allemagne: [0.2, 0.4], etatsUnis: [0.3, 0.6] },
    derive: { france: 0.02, allemagne: 0.02 },
    titre: (c) => `Défense : ${nombreTexte(c)} %`,
    slogan: (c) => `Je porterai l'effort de défense à ${nombreTexte(c)} % du PIB.`,
    groupes: { retraites: 0.8, entrepreneurs: 0.8, fonctionnaires: 0.5 },
    leviers: [{ onglet: 'budget', texte: 'Budget des armées' }, { onglet: 'reformes', texte: 'Réformes de défense' }],
    savoir: 'Un euro pour les armées est un euro pris ailleurs, ou emprunté : cette promesse pèse sur le déficit.',
    precedents: {
      defaut: { tenue: null, texte: '2014 : les alliés de l\'OTAN promettent 2 % du PIB. Trois pays y étaient. Dix ans plus tard, ils étaient 23, selon les estimations de l\'Alliance.', source: 'OTAN', url: 'https://www.nato.int/fr/what-we-do/introduction-to-nato/defence-expenditures-and-natos-5-commitment' },
    },
  },
  {
    id: 'recherche', type: 'cap', domaine: 'industrie', icone: '🔬', theme: 'Recherche',
    sens: '>=', decimales: 2, unite: ' % du PIB', nomMesure: 'Effort de recherche',
    gains: { france: [0.1, 0.2], allemagne: [0.1, 0.25], etatsUnis: [0.1, 0.25] },
    titre: (c) => `Recherche : ${nombreTexte(c, 2)} %`,
    slogan: (c) => `Je porterai la recherche à ${nombreTexte(c, 2)} % du PIB.`,
    groupes: { jeunes: 1, entrepreneurs: 1 },
    leviers: [{ onglet: 'budget', texte: 'Budget de la recherche' }, { onglet: 'reformes', texte: 'Réformes de recherche' }],
    savoir: 'Les deux tiers de la recherche sont privés : l\'argent public entraîne le reste, il ne suffit pas.',
    precedents: {
      defaut: { tenue: false, texte: '2002 : l\'Union européenne se fixe 3 % du PIB pour 2010. Cette année-là, la France en était à 2,24 %.', source: 'Assemblée nationale', url: 'https://questions.assemblee-nationale.fr/dyn/14/questions/QANR5L14QE32033.pdf' },
    },
  },
  {
    id: 'emissions', type: 'cap', domaine: 'industrie', icone: '🌱', theme: 'Climat',
    sens: '<=', decimales: 0, unite: ' Mt', nomMesure: 'Émissions de gaz à effet de serre',
    // En pourcentage du niveau tendanciel : les trois pays n'ont pas la même taille
    gainsPct: { france: [2.5, 5], allemagne: [2.2, 4.5], etatsUnis: [2.2, 4.5] },
    titre: (c) => `Climat : ${grandNombre(c)} Mt`,
    slogan: (c, d) => `${baisse(c, d)} nos émissions à ${grandNombre(c)} millions de tonnes.`,
    groupes: { jeunes: 1.4, fonctionnaires: 0.7 },
    leviers: [{ onglet: 'reformes', texte: 'Réformes de l\'énergie' }, { onglet: 'budget', texte: 'Budget de l\'écologie' }, { onglet: 'fiscalite', texte: 'Taxes sur l\'énergie' }],
    savoir: 'Une récession aussi fait baisser les émissions. Une baisse durable vient du prix du carbone et des investissements.',
    precedents: {
      defaut: { tenue: false, texte: 'Premier « budget carbone » dépassé : en octobre 2021, la justice ordonne à l\'État français de réparer 15 millions de tonnes de trop.', source: 'Banque des Territoires', url: 'https://www.banquedesterritoires.fr/affaire-du-siecle-letat-condamne-reparer-le-prejudice-ecologique-cause-par-son-inaction-climatique' },
      allemagne: { tenue: true, texte: 'En 2018, Berlin juge hors d\'atteinte sa baisse de 40 % pour 2020. Elle est finalement tenue (−40,8 %), en grande partie grâce à la pandémie.', source: 'Direction générale du Trésor', url: 'https://www.tresor.economie.gouv.fr/Articles/2021/03/22/allemagne-bilan-de-la-protection-du-climat-pour-2020-objectif-tenu' },
    },
  },
  {
    id: 'commerce', type: 'cap', domaine: 'economie', icone: '🚢', theme: 'Commerce extérieur', pays: ['france'],
    sens: '>=', decimales: 0, unite: ' Md€', signe: true, nomMesure: 'Balance commerciale',
    gains: { france: [6, 14] },
    derive: { france: -1.5 },
    titre: (c) => (c < 0 ? `Déficit commercial : ${nombreTexte(-c, 0)} Md€` : `Excédent commercial : ${nombreTexte(c, 0)} Md€`),
    slogan: (c) => (c < 0 ? `Je ramènerai le déficit commercial à ${nombreTexte(-c, 0)} milliards.` : `Je porterai l'excédent commercial à ${nombreTexte(c, 0)} milliards.`),
    groupes: { entrepreneurs: 1.1, agriculteurs: 1, salaries: 0.5 },
    leviers: [{ onglet: 'commerce', texte: 'Commerce extérieur' }, { onglet: 'reformes', texte: 'Compétitivité' }, { onglet: 'energie', texte: 'Énergie' }],
    savoir: 'Le solde dépend beaucoup du prix du pétrole et du gaz, que personne ne fixe à Paris.',
    precedents: {
      defaut: { tenue: false, texte: 'L\'équilibre hors énergie était promis pour 2017. Cette année-là, ce déficit atteint un record, selon la première estimation du Trésor.', source: 'Direction générale du Trésor', url: 'https://www.tresor.economie.gouv.fr/Articles/2018/02/08/commerce-exterieur-de-la-france-resultats-2017' },
    },
  },
  {
    id: 'reacteurs', type: 'cap', domaine: 'industrie', icone: '⚛️', theme: 'Nucléaire', pays: ['france'], relatif: true, entier: true,
    sens: '>=', decimales: 0, unite: '', nomMesure: 'EPR2 lancés en plus du programme',
    cibles: { france: [2, 4] },
    titre: (c) => (c > 1 ? `${enLettres(c).replace(/^./, (x) => x.toUpperCase())} EPR2 de plus` : 'Un EPR2 de plus'),
    slogan: (c) => `Je lancerai ${enLettres(c)} réacteur${c > 1 ? 's' : ''} EPR2 de plus que prévu.`,
    groupes: { entrepreneurs: 1, salaries: 0.6, retraites: 0.5 },
    leviers: [{ onglet: 'energie', texte: 'Énergie : lancer un réacteur' }],
    savoir: 'Entre la décision et la première électricité, il faut plus de dix ans : on promet un lancement, pas des kilowattheures.',
    precedents: {
      defaut: { tenue: false, texte: 'Flamanville 3 est raccordé au réseau le 21 décembre 2024, douze ans après la date prévue au départ.', source: 'AFP', url: 'https://www.connaissancedesenergies.org/afp/lepr-de-flamanville-raccorde-au-reseau-electrique-une-premiere-en-france-depuis-25-ans-241221' },
    },
  },
  {
    id: 'textes', type: 'cap', domaine: 'direction', icone: '🗳️', theme: 'Parlement', relatif: true, entier: true,
    sens: '>=', decimales: 0, unite: '', nomMesure: 'Lois votées, sans passage en force',
    // Aux États-Unis, il faut 60 voix au Sénat, ou une loi de réconciliation (une par exercice budgétaire)
    cibles: { france: [3, 4], allemagne: [2, 3], etatsUnis: [2, 3] },
    titre: (c) => `${enLettres(c).replace(/^./, (x) => x.toUpperCase())} lois votées`,
    slogan: (c) => `Je ferai voter ${enLettres(c)} lois, sans passage en force.`,
    groupes: { fonctionnaires: 0.8, retraites: 0.8, entrepreneurs: 0.6 },
    leviers: [{ onglet: 'reformes', texte: 'Déposer un texte' }, { onglet: 'parlement', texte: 'Compter ses voix' }],
    savoir: 'Un projet de loi au plus par semestre, quel que soit son contenu. Les décrets et les passages en force ne comptent pas.',
    savoirs: { france: 'Un projet de loi au plus par semestre, quel que soit son contenu. Un référendum gagné compte aussi ; les décrets et le 49.3, non.' },
    precedents: {
      defaut: { tenue: null, texte: 'Sans majorité absolue, Élisabeth Borne a engagé le 49.3 vingt-trois fois en vingt mois.', source: 'Public Sénat', url: 'https://www.publicsenat.fr/actualites/politique/la-premiere-ministre-elisabeth-borne-a-demissionne' },
      allemagne: { tenue: true, texte: '2018-2021 : la grande coalition a tenu 73 % de ses 294 promesses en entier, et 5 % en partie. La suivante, rompue avant terme, 45 % et 7 %.', source: 'Bertelsmann Stiftung', url: 'https://www.bertelsmann-stiftung.de/de/unsere-projekte/monitoring-der-demokratie/projektnachrichten/versprechen-gehalten-schlussbilanz-zum-koalitionsvertrag-der-groko-2018-21' },
      etatsUnis: { tenue: true, texte: '1994 : le « Contrat avec l\'Amérique » promet dix textes soumis au vote en cent jours. C\'est tenu, et la Chambre en adopte neuf. Trois seulement ont force de loi fin 1995.', source: 'Encyclopedia.com', url: 'https://www.encyclopedia.com/social-sciences-and-law/law/law/contract-america' },
    },
  },

  // --------------------------------------------------------------- Lignes rouges
  {
    id: 'sans493', type: 'ligne', domaine: 'direction', icone: '✋', theme: 'Parlement', pays: ['france'], poids: 1.5,
    titre: () => 'Pas de 49.3',
    slogan: () => 'Je n\'utiliserai pas le 49.3.',
    groupes: { fonctionnaires: 1, jeunes: 1, salaries: 0.8 },
    interdit: 'Trahie si un 49.3 est engagé, ou si un budget passe par ordonnances.',
    contrepartie: 'Les groupes qui hésitent vous écoutent davantage. Mais sans majorité, le budget tombe : une loi spéciale reconduit celui de l\'année précédente.',
    leviers: [{ onglet: 'parlement', texte: 'Compter ses voix' }],
    precedents: {
      defaut: { tenue: false, texte: 'Octobre 2025 : Sébastien Lecornu renonce au 49.3, comme le demandaient les socialistes. Janvier 2026 : il l\'engage sur le budget, avec « regret ».', source: 'LCP', url: 'https://lcp.fr/actualites/budget-2026-sebastien-lecornu-enclenche-un-ultime-493-ouvrant-la-voie-a-l-adoption' },
    },
  },
  {
    id: 'impots', type: 'ligne', domaine: 'economie', icone: '🧾', theme: 'Impôts', poids: 1, finances: true,
    titre: () => 'Aucune hausse d\'impôt',
    slogan: () => 'Je n\'augmenterai aucun impôt.',
    groupes: { entrepreneurs: 1.3, salaries: 0.8, retraites: 0.9 },
    interdit: 'Trahie dès qu\'un taux monte, ou qu\'une réforme crée ou alourdit un prélèvement.',
    contrepartie: 'Il reste la dépense pour redresser les comptes.',
    contreparties: { etatsUnis: 'Les droits de douane comptent aussi : ce sont des impôts, payés par ceux qui importent.' },
    leviers: [{ onglet: 'fiscalite', texte: 'Fiscalité' }, { onglet: 'reformes', texte: 'Réformes' }],
    precedents: {
      defaut: { tenue: false, texte: '« Lisez sur mes lèvres : pas de nouveaux impôts » : George H. W. Bush, 1988. Il les relève en 1990 et perd en 1992 ; le lien entre les deux reste débattu.', source: 'NPR', url: 'https://www.npr.org/2018/12/04/673249018/6-little-words-helped-make-george-h-w-bush-a-one-term-president' },
      allemagne: { tenue: false, texte: '2005 : le SPD fait campagne contre la hausse de deux points de TVA voulue par la CDU. Alliés après le scrutin, ils la relèvent de trois points.', source: 'bpb', url: 'https://www.bpb.de/kurz-knapp/hintergrund-aktuell/262186/seit-50-jahren-einschliesslich-mehrwertsteuer/' },
    },
  },
  {
    id: 'ecole', type: 'ligne', domaine: 'social', icone: '🏫', theme: 'Services publics', poids: 1,
    titre: () => 'École et hôpital protégés',
    slogan: () => 'Je ne prendrai rien à l\'école ni à l\'hôpital.',
    groupes: { fonctionnaires: 1.3, jeunes: 1, salaries: 0.6 },
    interdit: 'Trahie si l\'éducation ou la santé perd plus de 2 % de son budget, inflation déduite, quelle qu\'en soit la cause.',
    contrepartie: 'Ces deux budgets sont parmi les plus lourds : les économies devront venir d\'ailleurs.',
    leviers: [{ onglet: 'budget', texte: 'Budget' }, { onglet: 'reformes', texte: 'Réformes' }],
    precedents: {
      defaut: { tenue: null, texte: '60 000 postes promis à l\'école en 2012. Ils sont créés dans les budgets, mais 5 752 postes de titulaires n\'étaient pas pourvus fin 2016, selon la Cour des comptes.', source: 'Acteurs publics', url: 'https://acteurspublics.fr/articles/le-rendez-vous-rate-des-creations-de-postes-a-leducation-nationale/' },
    },
  },
  {
    id: 'retraite', type: 'ligne', domaine: 'social', icone: '👵', theme: 'Retraites', poids: 1.2,
    titre: (c) => (c ? `Retraite : pas après ${c}` : 'Âge de la retraite'),
    slogan: (c) => (c ? `L'âge de la retraite ne dépassera pas ${c}.` : 'Je ne reculerai pas l\'âge de la retraite.'),
    groupes: { salaries: 1.1, fonctionnaires: 1 },
    interdit: 'Trahie dès que l\'âge légal dépasse ce plafond.',
    contreparties: {
      france: 'La réforme de 2023 est suspendue, pas supprimée : l\'âge remonte tout seul en 2028 si rien n\'est voté avant.',
      allemagne: 'La hausse vers 67 ans en 2031 est déjà votée : elle ne compte pas. Aller au-delà, si.',
      etatsUnis: 'L\'âge du taux plein atteint 67 ans par une loi de 1983 : cela ne compte pas. Aller au-delà, si.',
    },
    leviers: [{ onglet: 'reformes', texte: 'Réformes des retraites' }],
    precedents: {
      defaut: { tenue: false, texte: 'Avril 2019 : Emmanuel Macron refuse de relever l\'âge légal au-delà de 62 ans. La réforme de 2023 le porte vers 64 ans, puis elle est suspendue fin 2025.', source: 'Public Sénat', url: 'https://www.publicsenat.fr/actualites/politique/face-aux-francais-macron-se-defend-d-avoir-fait-fausse-route-mais-promet-une' },
      allemagne: { tenue: null, texte: 'Le contrat de coalition de 2025 écarte toute nouvelle hausse de l\'âge légal et mise sur des départs plus souples.', source: 'EY', url: 'https://www.ey.com/de_de/technical/news-zum-internationalen-mitarbeitereinsatz/zukunft-der-sozialen-systeme-koalitionsvertrag-mit-den-schwerpunkten-altersrente-und-buerokratieabbau' },
      etatsUnis: { tenue: null, texte: 'En campagne, Donald Trump promet de ne pas relever l\'âge de la retraite « d\'un seul jour ». La dernière hausse remonte à la loi de 1983 : de 65 à 67 ans.', source: 'Social Security Administration', url: 'https://www.ssa.gov/history/1983amend.html' },
    },
  },
  {
    id: 'paixSociale', type: 'ligne', domaine: 'opinion', icone: '🕊️', theme: 'Paix sociale', poids: 1.2,
    titre: () => 'Pas de pays bloqué',
    slogan: () => 'Je ne laisserai pas le pays se bloquer.',
    groupes: { retraites: 1, entrepreneurs: 1.1 },
    interdit: 'Trahie dès qu\'un mouvement social éclate.',
    contrepartie: 'Les réformes les plus dures attendront, ou devront être compensées. Surveillez le risque social.',
    leviers: [{ onglet: 'menages', texte: 'Ménages et risque social' }, { onglet: 'communication', texte: 'Prendre la parole' }],
    precedents: {
      defaut: { tenue: false, texte: '« Désormais, quand il y a une grève, personne ne s\'en aperçoit » (Nicolas Sarkozy, juillet 2008). Octobre 2010 : 2 500 stations-service à sec.', source: 'Acteurs publics', url: 'https://acteurspublics.fr/articles/colere-syndicale-apres-des-propos-de-nicolas-sarkozy-sur-le-faible-impact-des-greves/' },
    },
  },
  {
    id: 'shutdown', type: 'ligne', domaine: 'direction', icone: '🏛️', theme: 'Administration', pays: ['etatsUnis'], poids: 0.8,
    titre: () => 'Pas un jour de shutdown',
    slogan: () => 'Je n\'accepterai pas un seul jour de shutdown.',
    groupes: { fonctionnaires: 1.4, salaries: 0.7, retraites: 0.7 },
    interdit: 'Trahie au premier trimestre de fermeture de l\'administration fédérale.',
    contrepartie: 'Il faut 60 voix au Sénat : vous devrez négocier avec les démocrates, ou vous contenter d\'un financement provisoire.',
    leviers: [{ onglet: 'parlement', texte: 'Congrès' }],
    precedents: {
      defaut: { tenue: null, texte: 'Du 1er octobre au 12 novembre 2025 : 43 jours de fermeture, un record. Le précédent, en 2018-2019, avait duré 35 jours.', source: 'PBS', url: 'https://www.pbs.org/newshour/politics/trump-signs-government-funding-bill-ending-record-43-day-shutdown' },
    },
  },
  {
    id: 'schuldenbremse', type: 'ligne', domaine: 'economie', icone: '⛓️', theme: 'Règle budgétaire', pays: ['allemagne'], poids: 1, finances: true,
    titre: () => 'Frein à l\'endettement',
    slogan: () => 'Je respecterai le frein à l\'endettement.',
    groupes: { entrepreneurs: 1.3, retraites: 1 },
    interdit: 'Trahie si la règle est dépassée en fin d\'année, ou si vous la réformez.',
    contrepartie: 'La CDU/CSU y tient, et la Cour constitutionnelle veille. Les investissements devront trouver d\'autres financements.',
    leviers: [{ onglet: 'budget', texte: 'Dépenses' }, { onglet: 'fiscalite', texte: 'Impôts' }],
    precedents: {
      defaut: { tenue: false, texte: 'Février 2025 : Friedrich Merz écarte toute réforme rapide du frein à l\'endettement. Moins de quatre semaines plus tard, elle est votée pour financer la défense.', source: 'ZDF', url: 'https://www.zdfheute.de/politik/deutschland/merz-cdu-kritik-kanzler-schuldenbremse-waehlerbetrug-waehlertaeuschung-100.html' },
    },
  },
];

/**
 * Réformes qui créent ou alourdissent un prélèvement : elles trahissent la
 * promesse « Aucune hausse d'impôt ». `true` : toutes les options ; une liste :
 * ces options seulement ; `pays` : ces pays seulement (ailleurs, la mesure
 * existe déjà). Un test vérifie qu'aucune réforme fiscale n'est oubliée.
 */
export const HAUSSES_IMPOTS = {
  gel_bareme: true, annee_blanche: true, tva_sociale: true, taxe_hauts_patrimoines: true, rabot_niches: true,
  allegements_charges: ['recentrer'], taxe_superprofits: true, aides_entreprises: ['reduire'], rachats_actions: true,
  surtaxe_grandes_entreprises: { pays: ['allemagne', 'etatsUnis'] }, social_security: ['plafond', 'paquet'],
  abattement_retraites: ['forfait', 'suppression'], capi_fonds_souverain: ['csg'], cdhr: ['renforcer'], taxe_holdings: true,
  emploi_domicile: ['plafond'], cir: ['recentrer'], ifi: ['improductive', 'isf'], ir_progressif: ['quatorze'], taxe_carbone: true,
  ifrap_plan_2035: ['central'], lfi_fiscalite_2017: true, lfi_ultra_riches: true, lfi_grandes_entreprises: true,
  taxe_malbouffe: true, prevention_sante: ['tabac'],
};

/** Recettes nouvelles qui ne sont pas une hausse d'impôt, et pourquoi (contrôlé par les tests). */
export const RECETTES_SANS_IMPOT = {
  plan_antifraude: 'on fait payer ce qui était déjà dû',
  aides_entreprises: 'conditionner une aide n\'est pas la taxer',
  jour_ferie: 'on travaille un jour de plus',
  cdhr: 'prolonger une contribution existante ne la relève pas',
  immigration_travail: 'davantage de cotisants',
  autoroutes: 'des péages, payés par l\'usager',
  narcotrafic: 'les ventes d\'un monopole public',
  universites: 'des droits d\'inscription',
  taxe_entree_touristes: 'payée par les visiteurs étrangers',
  travailleurs_plateformes: 'des cotisations qui ouvrent des droits',
  bonus_malus_contrats: 'une modulation entre employeurs',
};
