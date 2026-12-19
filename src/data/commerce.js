/**
 * Commerce extérieur approfondi (France) : secteurs, partenaires,
 * dépendances stratégiques, politique commerciale et événements.
 *
 * Données de départ (année 2025, biens hors énergie, Md€) : les soldes
 * publiés sont repris quand ils existent (aéronautique et spatial,
 * automobile, informatique, parfums et cosmétiques, vins et spiritueux,
 * agroalimentaire hors boissons, pharmacie ; Chine, Allemagne, Royaume-Uni,
 * États-Unis). Le reste est une répartition estimée par le jeu, calée pour
 * retomber sur les totaux de 2025 : 594,7 Md€ d'exportations et 618,1 Md€
 * d'importations hors énergie (614,7 Md€ d'exportations au total, solde de
 * −69,2 Md€, facture énergétique de 45,8 Md€).
 *
 * Le croisement secteur × partenaire est reconstruit par la méthode RAS
 * (ajustement biproportionnel, utilisée par les statisticiens pour les
 * tableaux entrées-sorties) à partir de quelques faits connus (les
 * États-Unis achètent plus d'un cinquième des vins et spiritueux français,
 * la Chine fournit l'essentiel de l'électronique importée…).
 *
 * Comportements (tendances, effets des leviers, probabilités des
 * événements) : hypothèses de jeu, signalées comme telles à l'écran.
 */

export const SOURCES_COMMERCE = {
  douanes2025: { titre: 'Douanes : résultats du commerce extérieur de la France pour l\'année 2025 (solde de −69,2 Md€)', url: 'https://www.douane.gouv.fr/actualites/resultats-du-commerce-exterieur-de-la-france-pour-le-mois-de-decembre-et-pour-lannee' },
  tresor2026: { titre: 'Direction générale du Trésor : rapport 2026 sur le commerce extérieur de la France', url: 'https://www.tresor.economie.gouv.fr/Articles/2026/02/06/rapport-2026-sur-le-commerce-exterieur-de-la-france' },
  rapportAnnuel: { titre: 'Commerce extérieur de la France, rapport annuel 2026 (excédent de +13,8 Md€ avec le Royaume-Uni, variations par pays et par produit)', url: 'https://www.vie-publique.fr/files/rapport/pdf/302049.pdf' },
  diplomatie2025: { titre: 'Ministère de l\'Europe et des Affaires étrangères : commerce extérieur 2025, une amélioration confirmée', url: 'https://www.diplomatie.gouv.fr/fr/presse-et-ressources/decouvrir-et-informer/actualites/commerce-exterieur-2025-une-amelioration-confirmee-et-un-cap-clair-pour-2026' },
  aeronautique: { titre: 'Aeromorning : GIFAS 2025, une filière aéronautique solide (excédent record d\'environ 33 Md€)', url: 'https://aeromorning.com/gifas-2025-une-filiere-aeronautique-solide/' },
  automobile: { titre: 'Journal de l\'Automobile : le déficit commercial de l\'automobile française reste abyssal en 2025 (−20 Md€ ; −46 Md€ avec la Chine ; informatique −10,3 Md€)', url: 'https://journalauto.com/constructeurs/le-deficit-commercial-de-lautomobile-francaise-reste-abyssal-en-2025/' },
  cosmetiques: { titre: 'FEBEA : exportations de cosmétiques en 2025 (22,4 Md€, solde de près de 17 Md€, −19 % vers les États-Unis)', url: 'https://www.febea.fr/sites/default/files/2026-02/CP%20FEBEA%20Export%202025.pdf' },
  vins: { titre: 'Pleinchamp : en 2025, les exportations de vins et spiritueux reculent à 14,3 Md€ (−21 % vers les États-Unis, −20 % vers la Chine)', url: 'https://www.pleinchamp.com/actualite/en-2025-les-exportations-de-vins-et-spiritueux-en-recul-de-7-9-a-14-3-milliards-d-euros' },
  agro: { titre: 'Pleinchamp : en 2025, l\'excédent agroalimentaire dégringole à 181 millions d\'euros, le plus faible depuis 1978', url: 'https://www.pleinchamp.com/actualite/en-2025-l-excedent-agroalimentaire-degringole-a-181-millions-d-euros-le-plus-faible-depuis-1978' },
  agroHorsBoissons: { titre: 'La France Agricole : l\'excédent commercial alimentaire français au plus bas depuis 25 ans (−12,5 Md€ hors boissons)', url: 'https://www.lafranceagricole.fr/omc-organisation-mondiale-du-commerce/article/894314/l-excedent-commercial-alimentaire-francais-au-plus-bas-depuis-25-ans' },
  pharmacie: { titre: 'Rexecode : les mutations de l\'économie du médicament au défi des tensions commerciales (excédent de 4,1 Md€ en 2024)', url: 'https://www.rexecode.fr/media/documents/document-de-travail/reperes/reperes-16-les-mutations-de-l-economie-du-medicament-au-defi-des-tensions-commerciales-juin-2025' },
  armement: { titre: 'Rapport au Parlement 2026 sur les exportations d\'armement de la France (21,2 Md€ de prises de commandes en 2025)', url: 'https://www.vie-publique.fr/files/rapport/pdf/304339_0.pdf' },
  allemagne: { titre: 'Direction générale du Trésor : les relations économiques entre la France et l\'Allemagne', url: 'https://www.tresor.economie.gouv.fr/Pays/DE/les-relations-economiques-entre-la-france-et-l-allemagne-1' },
  dependancesUE: { titre: 'Euronews : Bruxelles veut réduire la dépendance de l\'Union aux importations clés (137 produits, dont la moitié en valeur venant de Chine)', url: 'https://www.euronews.com/2021/05/05/brussels-wants-to-cut-down-eu-s-dependence-on-key-imports' },
  dependancesSWD: { titre: 'Commission européenne : dépendances et capacités stratégiques, document de travail (2021)', url: 'https://www.parlament.gv.at/dokument/XXVII/EU/60419/imfname_11064800.pdf' },
  garanties: { titre: 'Direction générale du Trésor : 80 ans des garanties publiques à l\'export (plus de 30 Md€ de promesses de garantie en 2025)', url: 'https://www.tresor.economie.gouv.fr/Articles/2026/10/02/80-ans-des-garanties-publiques-a-l-export-un-outil-de-l-etat-au-service-des-entreprises-francaises' },
  insee: { titre: 'Insee : solde des échanges extérieurs et principales composantes', url: 'https://www.insee.fr/fr/statistiques/2830252' },
  medicamentsCritiques: { titre: 'Gouvernement : manifeste pour les médicaments critiques (2025) : 60 à 80 % des principes actifs des génériques utilisés en Europe sont fabriqués en Inde ou en Chine', url: 'https://www.entreprises.gouv.fr/files/files/presse/2025/manifeste_medicaments_critiques_FR.pdf' },
  trompeLoeil: { titre: 'L\'Usine Nouvelle : l\'amélioration en trompe-l\'œil de la balance commerciale française', url: 'https://www.usinenouvelle.com/eco-social/economie/malgre-les-tensions-commerciales-lamelioration-en-trompe-loeil-de-la-balance-commerciale-francaise.SIG4BXPIAZGUJPPA7ZREP75ZNQ.html' },
};

/**
 * Secteurs (biens hors énergie). x, m : exportations et importations de 2025
 * (Md€) ; sourcé : le solde est publié ; tx, tm : dérive annuelle de la part
 * du secteur dans les exportations et les importations (hypothèse de jeu,
 * sans effet sur les totaux) ; industrie : produits manufacturés (emplois
 * industriels, valeur ajoutée).
 */
export const SECTEURS = [
  { id: 'aeronautique', nom: 'Aéronautique et spatial', court: 'Aéronautique', icone: '✈️', x: 72, m: 39, sourcé: true, tx: 0.02, tm: 0.005, industrie: true, sources: ['aeronautique', 'tresor2026'],
    texte: 'Premier excédent industriel du pays : environ 33 Md€ en 2025, un record. Airbus livre plus de 700 avions par an et son carnet de commandes couvre une dizaine d\'années ; les moteurs et une partie des pièces viennent d\'Allemagne, du Royaume-Uni et des États-Unis.' },
  { id: 'automobile', nom: 'Automobile (véhicules et équipements)', court: 'Automobile', icone: '🚗', x: 51, m: 71, sourcé: true, tx: -0.005, tm: 0.01, industrie: true, sources: ['automobile'],
    texte: 'Environ −20 Md€ en 2025 : les constructeurs français produisent une grande partie de leurs voitures en Espagne, au Maroc, en Turquie ou en Europe centrale, et les voitures électriques chinoises gagnent des parts de marché.' },
  { id: 'pharmacie', nom: 'Médicaments et produits pharmaceutiques', court: 'Pharmacie', icone: '💊', x: 37, m: 33, sourcé: true, tx: 0.005, tm: 0.005, industrie: true, sources: ['pharmacie'],
    texte: 'Excédent d\'environ 4 Md€ (2024), loin de l\'Irlande, de l\'Allemagne ou de la Belgique. Une grande partie des principes actifs est fabriquée en Asie.' },
  { id: 'cosmetiques', nom: 'Parfums et cosmétiques', court: 'Cosmétiques', icone: '🧴', x: 22.4, m: 5.4, sourcé: true, tx: 0.005, tm: 0, industrie: true, sources: ['cosmetiques'],
    texte: '22,4 Md€ d\'exportations en 2025 et un excédent de près de 17 Md€. Les droits de douane américains de 15 % ont fait reculer les ventes aux États-Unis de 19 %.' },
  { id: 'chimie', nom: 'Chimie, plastiques et caoutchouc', court: 'Chimie', icone: '🧪', x: 45, m: 52, sourcé: false, tx: -0.005, tm: 0, industrie: true, sources: [],
    texte: 'Chimie de base, plastiques, engrais : une industrie très consommatrice d\'énergie, fragilisée par les prix du gaz et la concurrence américaine et chinoise (estimation du jeu).' },
  { id: 'vins', nom: 'Vins et spiritueux', court: 'Vins et spiritueux', icone: '🍷', x: 14.3, m: 1.3, sourcé: true, tx: -0.01, tm: 0, industrie: false, sources: ['vins'],
    texte: '14,3 Md€ d\'exportations en 2025, en recul de 8 % : droits de douane aux États-Unis (−21 %) et droits antidumping chinois sur le cognac (−20 % vers la Chine).' },
  { id: 'agroalimentaire', nom: 'Agriculture et agroalimentaire (hors boissons)', court: 'Agroalimentaire', icone: '🌾', x: 52, m: 64.4, sourcé: true, tx: -0.005, tm: 0.012, industrie: false, sources: ['agroHorsBoissons', 'agro'],
    texte: 'Hors vins et spiritueux, le déficit atteint environ 12,5 Md€ en 2025 : la France importe de plus en plus de fruits et légumes, de volaille et de produits transformés. Avec les boissons, l\'excédent agroalimentaire est tombé à 0,2 Md€, le plus bas depuis 1978.' },
  { id: 'electronique', nom: 'Informatique, électronique et optique', court: 'Électronique', icone: '💻', x: 25, m: 35.3, sourcé: true, tx: 0, tm: 0.005, industrie: true, sources: ['automobile'],
    texte: 'Ordinateurs, téléphones, composants : déficit d\'environ 10 Md€ en 2025, surtout vis-à-vis de la Chine et de l\'Asie.' },
  { id: 'equipements', nom: 'Machines et équipements électriques', court: 'Machines', icone: '⚙️', x: 60, m: 80, sourcé: false, tx: 0, tm: 0.003, industrie: true, sources: [],
    texte: 'Machines, moteurs, équipements électriques, panneaux solaires : un déficit ancien, face à l\'Allemagne, l\'Italie et la Chine (estimation du jeu).' },
  { id: 'metallurgie', nom: 'Métallurgie et produits métalliques', court: 'Métallurgie', icone: '🏗️', x: 30, m: 42, sourcé: false, tx: -0.005, tm: 0, industrie: true, sources: [],
    texte: 'Acier, aluminium, pièces métalliques : un secteur touché par les surcapacités chinoises et protégé par des mesures de sauvegarde européennes (estimation du jeu).' },
  { id: 'textile', nom: 'Textile, habillement, cuir et chaussures', court: 'Textile et cuir', icone: '👗', x: 30, m: 36, sourcé: false, tx: 0, tm: 0.005, industrie: true, sources: ['diplomatie2025'],
    texte: 'Le luxe (maroquinerie) exporte beaucoup, mais l\'habillement et les chaussures sont massivement importés d\'Asie ; les petits colis du commerce en ligne accélèrent la tendance (estimation du jeu).' },
  { id: 'defense', nom: 'Navires, trains et armement', court: 'Navires et armement', icone: '⚓', x: 15, m: 9, sourcé: false, tx: 0.02, tm: 0, industrie: true, sources: ['armement'],
    texte: 'Sous-marins, frégates, missiles, blindés, trains : les prises de commandes d\'armement ont atteint 21,2 Md€ en 2025 (Rafale compris, compté dans l\'aéronautique). Les livraisons s\'étalent sur plusieurs années.' },
  { id: 'autres', nom: 'Autres produits industriels', court: 'Autres produits', icone: '📦', x: 141, m: 149.7, sourcé: false, tx: 0, tm: 0, industrie: true, sources: [],
    texte: 'Bois, papier, meubles, verre, bijouterie, jouets, produits divers… Le reste des échanges, déduit des totaux (estimation du jeu).' },
];

/**
 * Partenaires (biens hors énergie, 2025, Md€). L'énergie est répartie à
 * part, selon les fournisseurs de pétrole et de gaz de l'onglet Ressources.
 * relation : relation diplomatique suivie dans le jeu ; ue : membre de
 * l'Union ; tx, tm : dérive annuelle de la part du partenaire (demande plus
 * ou moins dynamique ; hypothèse de jeu, sans effet sur les totaux).
 */
export const PARTENAIRES = [
  { id: 'allemagne', nom: 'Allemagne', drapeau: '🇩🇪', x: 72, m: 78, relation: 'allemagne', ue: true, tx: -0.005, tm: 0, sourcé: true, note: 'Premier client et premier fournisseur. Déficit de biens de 8,7 Md€ en 2024, réduit d\'environ 3 Md€ en 2025.' },
  { id: 'belgique', nom: 'Belgique', drapeau: '🇧🇪', x: 42, m: 44, relation: 'ue', ue: true, tx: 0, tm: 0 },
  { id: 'italie', nom: 'Italie', drapeau: '🇮🇹', x: 43, m: 51, relation: 'italie', ue: true, tx: 0, tm: 0, note: 'Solde dégradé de 3,6 Md€ en 2025.' },
  { id: 'espagne', nom: 'Espagne', drapeau: '🇪🇸', x: 45, m: 48, relation: 'espagne', ue: true, tx: 0, tm: 0.003, note: 'Une partie des voitures des marques françaises y est produite. Solde amélioré de 3,2 Md€ en 2025.' },
  { id: 'paysBas', nom: 'Pays-Bas', drapeau: '🇳🇱', x: 25, m: 30, relation: 'frugaux', ue: true, tx: 0, tm: 0, note: 'Rotterdam, premier port d\'Europe : une partie des produits venus d\'Asie y entre dans l\'Union.' },
  { id: 'autresUE', nom: 'Autres pays de l\'Union', drapeau: '🇪🇺', x: 62, m: 70, relation: 'ue', ue: true, tx: 0.005, tm: 0.005, note: 'Irlande (médicaments), Pologne, Europe centrale (automobile), Autriche, pays nordiques, Portugal…' },
  { id: 'royaumeUni', nom: 'Royaume-Uni', drapeau: '🇬🇧', x: 37, m: 23.2, relation: 'royaumeUni', ue: false, tx: 0, tm: 0, sourcé: true, note: 'Premier excédent bilatéral : +13,8 Md€ en 2025.' },
  { id: 'suisse', nom: 'Suisse', drapeau: '🇨🇭', x: 22, m: 22, relation: null, ue: false, tx: 0, tm: 0 },
  { id: 'etatsUnis', nom: 'États-Unis', drapeau: '🇺🇸', x: 49, m: 43, relation: 'etatsUnis', ue: false, tx: 0, tm: 0.005, sourcé: true, note: 'Premier client hors d\'Europe (48,6 Md€ en 2024), qui taxe depuis août 2025 la plupart des produits européens à 15 %. Avec le gaz naturel liquéfié et le pétrole, le solde est déficitaire.' },
  { id: 'chine', nom: 'Chine', drapeau: '🇨🇳', x: 24, m: 70, relation: 'chine', ue: false, tx: 0, tm: 0.01, sourcé: true, note: 'Premier déficit bilatéral : environ −46 Md€ en 2025, deux tiers du déficit hors énergie.' },
  { id: 'asie', nom: 'Japon, Corée, Asie du Sud-Est', drapeau: '🌏', x: 42, m: 39, relation: null, ue: false, tx: 0.01, tm: 0.01, note: 'Excédents avec Singapour et Hong Kong (luxe, aéronautique), déficits avec le Vietnam, le Japon et la Corée.' },
  { id: 'inde', nom: 'Inde', drapeau: '🇮🇳', x: 8, m: 7, relation: 'inde', ue: false, tx: 0.03, tm: 0.02, note: 'Partenaire stratégique (Rafale, sous-marins, Airbus) dont la croissance dépasse 6 % par an.' },
  { id: 'golfe', nom: 'Golfe et Proche-Orient', drapeau: '🕌', x: 21, m: 6, relation: 'golfe', ue: false, tx: 0.01, tm: 0, note: 'Émirats, Arabie saoudite, Qatar : avions, armement, luxe. Le pétrole et le gaz qu\'on leur achète sont comptés à part.' },
  { id: 'afrique', nom: 'Afrique (dont Maghreb)', drapeau: '🌍', x: 32, m: 22, relation: 'afrique', ue: false, tx: 0.01, tm: 0.005, note: 'Céréales, médicaments, véhicules vers le Maghreb et l\'Afrique de l\'Ouest ; pétrole (Nigeria, Libye, Algérie) compté à part.' },
  { id: 'ameriques', nom: 'Amériques hors États-Unis', drapeau: '🌎', x: 24, m: 18, relation: 'mercosur', ue: false, tx: 0.005, tm: 0.005, note: 'Canada, Mexique, Brésil et Mercosur : l\'accord UE-Mercosur, approuvé en janvier 2026 malgré l\'opposition française, ouvre des débouchés à l\'industrie et inquiète les éleveurs.' },
  { id: 'norvege', nom: 'Norvège', drapeau: '🇳🇴', x: 2.5, m: 2, relation: 'norvege', ue: false, tx: 0, tm: 0, note: 'Premier fournisseur de gaz naturel : l\'essentiel des achats est compté dans l\'énergie.' },
  { id: 'autres', nom: 'Autres pays (Turquie, Asie centrale, Océanie…)', drapeau: '🗺️', x: 44.2, m: 44.9, relation: null, ue: false, tx: 0, tm: 0 },
];

/**
 * Faits connus pour croiser secteurs et partenaires : multiplicateurs de la
 * part attendue si les échanges se répartissaient comme la moyenne (1 =
 * moyenne). Exemple : les États-Unis pèsent 8 % des exportations françaises,
 * mais 21 % de celles de vins et spiritueux (×2,6).
 */
export const CROISEMENTS = {
  x: {
    vins: { etatsUnis: 2.6, chine: 1.3, royaumeUni: 1.8, asie: 1.5, autresUE: 0.8 },
    cosmetiques: { etatsUnis: 1.3, chine: 2.5, golfe: 1.6, asie: 1.8 },
    aeronautique: { golfe: 3, asie: 2.2, chine: 2.2, inde: 2.5, allemagne: 1.4, etatsUnis: 1.1, royaumeUni: 0.8, belgique: 0.3, espagne: 0.6, italie: 0.5, paysBas: 0.4 },
    defense: { golfe: 4, inde: 4, asie: 1.5, autresUE: 1.2, belgique: 0.5 },
    agroalimentaire: { belgique: 1.5, allemagne: 1.2, italie: 1.4, espagne: 1.3, paysBas: 1.3, afrique: 1.6, chine: 0.9, etatsUnis: 0.5, golfe: 0.7 },
    automobile: { allemagne: 1.3, espagne: 1.6, italie: 1.4, belgique: 1.4, autresUE: 1.2, chine: 0.2, etatsUnis: 0.4, afrique: 1.3 },
    pharmacie: { etatsUnis: 1.6, belgique: 1.4, chine: 1.2, suisse: 1.5 },
  },
  m: {
    electronique: { chine: 3, asie: 2.5, etatsUnis: 1.2, allemagne: 0.8, espagne: 0.4, italie: 0.5 },
    textile: { chine: 2.5, asie: 2, autres: 2, italie: 1.4, allemagne: 0.4, etatsUnis: 0.2 },
    automobile: { allemagne: 1.8, espagne: 2.2, autresUE: 1.4, chine: 0.9, afrique: 1.2, autres: 1.3, etatsUnis: 0.3, royaumeUni: 0.6 },
    equipements: { chine: 1.8, allemagne: 1.5, italie: 1.4, etatsUnis: 0.9 },
    pharmacie: { autresUE: 2.5, suisse: 3, etatsUnis: 1.6, allemagne: 1.2, belgique: 1.6, chine: 0.4, inde: 2 },
    agroalimentaire: { espagne: 2, paysBas: 1.6, belgique: 1.6, ameriques: 2, afrique: 1.2, chine: 0.3, allemagne: 1 },
    metallurgie: { chine: 1.6, allemagne: 1.3, italie: 1.3, inde: 1.5 },
    aeronautique: { etatsUnis: 3, allemagne: 2.2, royaumeUni: 2.2, chine: 0.3, belgique: 0.4 },
    chimie: { allemagne: 1.3, belgique: 1.5, paysBas: 1.5, etatsUnis: 1.2 },
  },
};

/** Fournisseurs d'énergie (onglet Ressources) : partenaire commercial correspondant. */
export const ENERGIE_PARTENAIRE = {
  etats_unis: 'etatsUnis', norvege: 'norvege', arabie_saoudite: 'golfe', irak: 'golfe', qatar: 'golfe',
  algerie: 'afrique', libye: 'afrique', nigeria: 'afrique', angola: 'afrique', bresil_guyana: 'ameriques',
  kazakhstan: 'autres', azerbaidjan: 'autres', russie: 'autres', autres: 'autres',
};

/** Secteurs visés par une politique de défense commerciale (surcapacités chinoises). */
export const SECTEURS_DEFENSE = ['automobile', 'metallurgie', 'equipements', 'electronique', 'textile', 'chimie'];

/**
 * Ligne défendue par la France à Bruxelles face aux importations à bas prix
 * (la politique commerciale est une compétence exclusive de l'Union). baisse :
 * baisse des importations chinoises dans les secteurs visés ; substitution :
 * part des achats évités produite en France (le reste vient d'autres pays) ;
 * prix : hausse des prix de ces produits (%) ; riposte : probabilité par
 * trimestre de représailles chinoises ; recettes : droits de douane perçus
 * (part restant à la France, Md€ par an) ; cout : préférence européenne
 * dans les achats publics (Md€ par an). Hypothèses de jeu.
 */
export const DEFENSE_COMMERCIALE = {
  souple: {
    nom: 'Ouverture', court: 'ouverture', baisse: 0, substitution: 0, prix: 0, riposte: 0, recettes: 0, cout: 0,
    texte: 'Laisser faire les mesures déjà en place (sauvegarde sur l\'acier, droits sur les voitures électriques chinoises depuis 2024). Des prix bas pour les ménages et les entreprises, mais une industrie exposée aux surcapacités.',
  },
  ferme: {
    nom: 'Défense commerciale ferme', court: 'ferme', baisse: 0.1, substitution: 0.4, prix: 2, riposte: 0.04, recettes: 0.5, cout: 0, relations: { chine: -5, allemagne: -2, ue: 2 },
    texte: 'Pousser la Commission à multiplier les enquêtes antidumping et antisubventions (voitures, acier, chimie, machines, panneaux solaires), à taxer les petits colis du commerce en ligne et à imposer un contenu européen minimal dans les aides publiques.',
  },
  offensive: {
    nom: 'Préférence européenne offensive', court: 'offensive', baisse: 0.22, substitution: 0.45, prix: 4.5, riposte: 0.1, recettes: 1.2, cout: 0.6, relations: { chine: -12, allemagne: -5, ue: -1, etatsUnis: 1 },
    texte: 'Droits de douane élevés sur tous les produits en surcapacité, préférence européenne obligatoire dans les achats publics et les aides, contrôle des investissements chinois. Plus de production en Europe, des prix plus élevés et un risque élevé de représailles.',
  },
};

/** Marchés prioritaires de la diplomatie économique (deux au plus). */
export const MARCHES_PRIORITAIRES = {
  nombreMax: 2,
  /** Hausse des exportations vers chaque marché choisi, atteinte en un an. */
  gain: 0.04,
  /** Coût par marché (Md€ par an) : bureaux de Business France, missions, visites officielles. */
  cout: 0.15,
  /** Relation gagnée une fois avec le partenaire. */
  relation: 3,
  partenaires: ['etatsUnis', 'royaumeUni', 'allemagne', 'chine', 'asie', 'inde', 'golfe', 'afrique', 'ameriques'],
};

/**
 * Dépendances stratégiques : produits critiques. part : part du premier
 * fournisseur (ou de la Chine) dans l'approvisionnement, quand elle est
 * publiée ; ressource : lien avec l'onglet Ressources ; secteur : lien
 * avec le croisement secteurs × partenaires (calculé par le jeu).
 */
export const DEPENDANCES = [
  { id: 'aimants', nom: 'Terres rares et aimants permanents', usage: 'Moteurs électriques, éoliennes, missiles, électronique', fournisseur: 'Chine', part: 0.98, ressource: 'terresRares', niveau: 'critique', source: 'La Chine fournit près de 98 % des aimants permanents utilisés dans l\'Union (Parlement européen).' },
  { id: 'gaz', nom: 'Gaz naturel', usage: 'Chauffage, industrie, électricité', ressource: 'gaz', niveau: 'eleve', source: 'Importé à 99 % ; fournisseurs : onglet Ressources.' },
  { id: 'petrole', nom: 'Pétrole brut', usage: 'Carburants, chimie', ressource: 'petrole', niveau: 'eleve', source: 'Importé à 99 % ; fournisseurs : onglet Ressources.' },
  { id: 'uranium', nom: 'Uranium naturel', usage: 'Combustible des 57 réacteurs', ressource: 'uranium', niveau: 'moyen', source: 'Importé en totalité, mais stocké pour environ deux ans et acheté par contrats de long terme.' },
  { id: 'batteries', nom: 'Batteries et métaux de la transition', usage: 'Voitures électriques, stockage', ressource: 'lithium', niveau: 'eleve', source: 'Le raffinage du lithium, du cobalt et du graphite est dominé par la Chine.' },
  { id: 'solaire', nom: 'Panneaux solaires', usage: 'Production d\'électricité', fournisseur: 'Chine', part: 0.63, secteur: 'equipements', niveau: 'eleve', source: 'La Chine fournissait 63 % des panneaux importés dans l\'Union en 2019 et domine toute la chaîne de fabrication (Commission européenne).' },
  { id: 'electronique', nom: 'Ordinateurs, téléphones et composants', usage: 'Toute l\'économie numérique', secteur: 'electronique', niveau: 'eleve', source: 'Part de la Chine et de l\'Asie calculée par le jeu ; les semi-conducteurs avancés viennent surtout de Taïwan et de Corée.' },
  { id: 'principes_actifs', nom: 'Principes actifs des médicaments', usage: 'Antibiotiques, paracétamol, génériques', fournisseur: 'Inde et Chine', part: 0.7, partTexte: '60 à 80 %', niveau: 'eleve', source: 'Entre 60 et 80 % des principes actifs des médicaments génériques utilisés en Europe sont fabriqués en Inde ou en Chine (manifeste gouvernemental pour les médicaments critiques, 2025) ; les pénuries de médicaments l\'ont rappelé. En valeur, les médicaments finis viennent surtout d\'Europe, de Suisse et des États-Unis.' },
  { id: 'textile', nom: 'Habillement et chaussures', usage: 'Consommation courante', secteur: 'textile', niveau: 'moyen', source: 'Part de la Chine et de l\'Asie calculée par le jeu.' },
];

/** Repère européen : 137 produits très dépendants, 6 % des importations de l'Union, la moitié en valeur venant de Chine. */
export const REPERE_DEPENDANCES_UE = { produits: 137, partImportations: 0.06, partChine: 0.52 };

/**
 * Crises du commerce extérieur (France) : injectées par le module, avec un
 * aléa propre. Chaque choix produit des chocs { secteur?, partenaire?, flux
 * ('x' exportations, 'm' importations), valeur (fraction), duree (trimestres) }
 * qui pèsent sur la croissance, l'industrie et l'emploi, et d'autres effets
 * habituels (dépenses, relations, opinion).
 */
/** Client d'une commande d'avions : selon le trimestre de l'année (stable pendant un tour semestriel). */
const clientAvions = (e) => ['golfe', 'asie', 'inde', 'golfe'][(e.trimestre?.t ?? 1) - 1];
const NOMS_CLIENTS = { golfe: 'du Golfe', asie: 'd\'Asie du Sud-Est', inde: 'indienne' };

export const EVENEMENTS_COMMERCE = [
  {
    id: 'commande_avions', titre: 'Commande géante d\'avions Airbus', probabilite: 0.045,
    description: (e) => 'Une grande compagnie aérienne ' + NOMS_CLIENTS[clientAvions(e)] + ' s\'apprête à commander près de 200 avions Airbus, l\'une des plus grosses commandes de l\'histoire. Elle attend un geste politique : visite officielle, accord sur les droits de trafic, coopération industrielle.',
    choix: [
      { id: 'visite', texte: 'Accompagner la signature par une visite officielle', effets: (e) => ({ commerce: [{ secteur: 'aeronautique', partenaire: clientAvions(e), flux: 'x', valeur: 0.25, duree: 12 }], influence: 1, depensesExceptionnelles: 0.02, relations: { [clientAvions(e)]: 2 }, texte: 'Le contrat est signé en grande pompe : les livraisons s\'étaleront sur trois ans, avec des emplois chez Airbus et ses sous-traitants.' }) },
      { id: 'laisser', texte: 'Laisser Airbus négocier seul', effets: (e) => ({ commerce: [{ secteur: 'aeronautique', partenaire: clientAvions(e), flux: 'x', valeur: 0.12, duree: 12 }], texte: 'Airbus décroche une partie de la commande ; Boeing emporte le reste.' }) },
    ],
  },
  {
    id: 'penurie_moteurs', titre: 'Pénurie de moteurs : Airbus ralentit ses livraisons', probabilite: 0.035,
    description: () => 'Faute de moteurs et de pièces forgées, des dizaines d\'avions attendent sans moteur sur les parkings de Toulouse. Les livraisons ralentissent et les sous-traitants les plus fragiles risquent la faillite.',
    choix: [
      { id: 'soutien', texte: 'Prêts aux sous-traitants et appui à la formation de soudeurs (0,3 Md€)', effets: () => ({ commerce: [{ secteur: 'aeronautique', flux: 'x', valeur: -0.03, duree: 4 }], depensesExceptionnelles: 0.3, chocs: { salaries: 1 }, texte: 'Les sous-traitants tiennent ; les livraisons reprennent en quelques mois.' }) },
      { id: 'rien', texte: 'Laisser la filière s\'organiser', effets: () => ({ commerce: [{ secteur: 'aeronautique', flux: 'x', valeur: -0.07, duree: 4 }], chocs: { salaries: -1, entrepreneurs: -1 }, texte: 'Les retards s\'accumulent : plusieurs sous-traitants licencient.' }) },
    ],
  },
  {
    id: 'riposte_chinoise', titre: 'Pékin surtaxe le cognac, le porc et les produits laitiers', probabilite: 0.01, riposte: true,
    description: () => 'En représailles aux mesures européennes contre ses voitures et son acier, la Chine impose des droits antidumping sur le cognac et l\'armagnac, et ouvre des enquêtes sur le porc et les produits laitiers européens. Les régions de Cognac et de Bretagne s\'inquiètent.',
    choix: [
      { id: 'negocier', texte: 'Négocier un engagement de prix minimum (avec la Commission)', effets: () => ({ commerce: [{ secteur: 'vins', partenaire: 'chine', flux: 'x', valeur: -0.2, duree: 8 }, { secteur: 'agroalimentaire', partenaire: 'chine', flux: 'x', valeur: -0.05, duree: 6 }], relations: { chine: 2 }, chocs: { agriculteurs: -1 }, texte: 'Un accord de prix limite les dégâts, mais les ventes de cognac en Chine reculent.' }) },
      { id: 'indemniser', texte: 'Indemniser les filières touchées (0,4 Md€) et chercher d\'autres marchés', effets: () => ({ commerce: [{ secteur: 'vins', partenaire: 'chine', flux: 'x', valeur: -0.4, duree: 8 }, { secteur: 'agroalimentaire', partenaire: 'chine', flux: 'x', valeur: -0.12, duree: 8 }, { secteur: 'vins', partenaire: 'asie', flux: 'x', valeur: 0.06, duree: 8 }], depensesTemporaires: [{ poste: 'agriculture', valeur: 0.4, duree: 4 }], chocs: { agriculteurs: 2 }, texte: 'Les viticulteurs sont aidés ; les ventes vers la Chine s\'effondrent.' }) },
      { id: 'omc', texte: 'Saisir l\'OMC et maintenir la ligne européenne', effets: () => ({ commerce: [{ secteur: 'vins', partenaire: 'chine', flux: 'x', valeur: -0.4, duree: 8 }, { secteur: 'agroalimentaire', partenaire: 'chine', flux: 'x', valeur: -0.12, duree: 8 }], influence: 1, relations: { chine: -2, ue: 1 }, chocs: { agriculteurs: -3 }, texte: 'La procédure durera des années ; les filières paient l\'addition.' }) },
    ],
  },
  {
    id: 'vehicules_chinois', titre: 'Déferlante de voitures électriques chinoises', probabilite: 0.035,
    description: () => 'Malgré les droits européens, les constructeurs chinois baissent leurs prix et ouvrent des usines en Hongrie et en Turquie. Leurs voitures électriques gagnent rapidement des parts de marché en France ; les usines françaises craignent pour leur avenir.',
    choix: [
      { id: 'droits', texte: 'Exiger des droits compensateurs européens plus élevés', effets: () => ({ commerce: [{ secteur: 'automobile', partenaire: 'chine', flux: 'm', valeur: 0.08, duree: 8 }], relations: { chine: -3, allemagne: -2 }, chocPrix: 0.05, texte: 'Bruxelles relève ses droits ; Pékin dénonce un protectionnisme déguisé.' }) },
      { id: 'bonus', texte: 'Réserver les aides à l\'achat aux voitures produites en Europe (0,3 Md€ par an)', effets: () => ({ commerce: [{ secteur: 'automobile', partenaire: 'chine', flux: 'm', valeur: 0.12, duree: 8 }], depensesTemporaires: [{ poste: 'ecologieEnergie', valeur: 0.3, duree: 8 }], chocs: { salaries: 1 }, texte: 'Le « score environnemental » écarte la plupart des modèles chinois des aides.' }) },
      { id: 'laisser', texte: 'Laisser faire : des voitures électriques moins chères pour les ménages', effets: () => ({ commerce: [{ secteur: 'automobile', partenaire: 'chine', flux: 'm', valeur: 0.3, duree: 8 }], chocPrix: -0.05, chocs: { salaries: -1, jeunes: 1 }, texte: 'Les ventes de voitures chinoises s\'envolent ; les syndicats de l\'automobile s\'alarment.' }) },
    ],
  },
  {
    id: 'surtaxe_vins_us', titre: 'Washington surtaxe les vins et spiritueux européens', probabilite: 0.025,
    description: () => 'Dans un nouveau différend commercial, les États-Unis portent à 50 % les droits sur les vins, champagnes et cognacs européens. Les États-Unis achètent plus d\'un cinquième des vins et spiritueux français.',
    choix: [
      { id: 'commission', texte: 'Laisser la Commission négocier une exemption', effets: () => ({ commerce: [{ secteur: 'vins', partenaire: 'etatsUnis', flux: 'x', valeur: -0.2, duree: 6 }], texte: 'Une exemption partielle est obtenue après des mois de discussions.' }) },
      { id: 'riposte', texte: 'Demander une riposte ciblée (bourbon, motos, jeans)', effets: () => ({ commerce: [{ secteur: 'vins', partenaire: 'etatsUnis', flux: 'x', valeur: -0.35, duree: 6 }], relations: { etatsUnis: -3, ue: 1 }, influence: 1, texte: 'L\'Union riposte ; Washington menace d\'étendre la liste.' }) },
      { id: 'filiere', texte: 'Aider la filière à prospecter d\'autres marchés (0,3 Md€)', effets: () => ({ commerce: [{ secteur: 'vins', partenaire: 'etatsUnis', flux: 'x', valeur: -0.35, duree: 6 }, { secteur: 'vins', partenaire: 'asie', flux: 'x', valeur: 0.08, duree: 8 }, { secteur: 'vins', partenaire: 'royaumeUni', flux: 'x', valeur: 0.05, duree: 8 }], depensesExceptionnelles: 0.3, chocs: { agriculteurs: 2 }, texte: 'Les ventes progressent en Asie et au Royaume-Uni, sans compenser les États-Unis.' }) },
    ],
  },
  {
    id: 'contrat_armement', titre: 'Un grand contrat d\'armement à portée de main', probabilite: 0.035,
    description: () => 'Un pays du Golfe ou d\'Asie est prêt à commander des Rafale, des frégates et des missiles. Le contrat soutiendrait des milliers d\'emplois, mais des associations dénoncent les conflits dans lesquels ces armes pourraient servir.',
    choix: [
      { id: 'signer', texte: 'Signer, avec une garantie de l\'État sur le financement', effets: () => ({ commerce: [{ secteur: 'defense', partenaire: 'golfe', flux: 'x', valeur: 0.35, duree: 16 }, { secteur: 'aeronautique', partenaire: 'golfe', flux: 'x', valeur: 0.06, duree: 16 }], influence: 1, relations: { golfe: 3 }, chocs: { salaries: 1, jeunes: -1 }, texte: 'Le contrat est signé : les livraisons s\'étaleront sur quatre ans.' }) },
      { id: 'conditions', texte: 'Signer, avec des garanties sur l\'usage des armes', effets: () => ({ commerce: [{ secteur: 'defense', partenaire: 'golfe', flux: 'x', valeur: 0.2, duree: 16 }], relations: { golfe: 1 }, texte: 'Une partie du contrat est conclue ; le client achète le reste ailleurs.' }) },
      { id: 'renoncer', texte: 'Renoncer', effets: () => ({ relations: { golfe: -3 }, chocs: { jeunes: 1 }, texte: 'Le contrat part chez un concurrent américain.' }) },
    ],
  },
  {
    id: 'recession_allemande', titre: 'L\'industrie allemande en récession', probabilite: 0.03,
    description: () => 'Chimie, machines, automobile : l\'industrie allemande, premier client de la France, recule pour le troisième trimestre de suite. Les commandes aux sous-traitants français fondent.',
    choix: [
      { id: 'relance', texte: 'Plaider pour une relance européenne de l\'investissement', effets: () => ({ commerce: [{ partenaire: 'allemagne', flux: 'x', valeur: -0.03, duree: 6 }], influence: 1, relations: { allemagne: -1, frugaux: -2 }, texte: 'Berlin assouplit son frein à l\'endettement pour la défense et les infrastructures ; la reprise sera lente.' }) },
      { id: 'attendre', texte: 'Attendre la reprise', effets: () => ({ commerce: [{ partenaire: 'allemagne', flux: 'x', valeur: -0.05, duree: 6 }], texte: 'Les exportations vers l\'Allemagne reculent nettement.' }) },
    ],
  },
  {
    id: 'petits_colis', titre: 'Explosion des petits colis du commerce en ligne', probabilite: 0.03,
    description: () => 'Des centaines de millions de petits colis venus de plateformes chinoises de commerce en ligne arrivent chaque année, souvent sans droits de douane ni contrôle des normes. Les commerçants et l\'industrie textile dénoncent une concurrence déloyale.',
    choix: [
      { id: 'taxe', texte: 'Obtenir une taxe forfaitaire européenne sur chaque petit colis', effets: () => ({ commerce: [{ secteur: 'textile', partenaire: 'chine', flux: 'm', valeur: 0.04, duree: 8 }], recettesCommerce: { valeur: 0.2, duree: 8 }, chocPrix: 0.03, relations: { chine: -1 }, texte: 'La taxe s\'applique ; les plateformes augmentent leurs prix.' }) },
      { id: 'controles', texte: 'Renforcer les contrôles douaniers (0,1 Md€)', effets: () => ({ commerce: [{ secteur: 'textile', partenaire: 'chine', flux: 'm', valeur: 0.1, duree: 8 }], depensesExceptionnelles: 0.1, texte: 'Les produits dangereux sont mieux repérés ; les volumes restent élevés.' }) },
      { id: 'laisser', texte: 'Laisser faire : du pouvoir d\'achat pour les ménages modestes', effets: () => ({ commerce: [{ secteur: 'textile', partenaire: 'chine', flux: 'm', valeur: 0.2, duree: 8 }], chocPrix: -0.02, chocs: { entrepreneurs: -2 }, texte: 'Les petits colis continuent d\'affluer ; plusieurs enseignes d\'habillement ferment.' }) },
    ],
  },
  {
    id: 'accord_inde', titre: 'L\'accord de libre-échange avec l\'Inde entre en vigueur', probabilite: 0.02, unique: true,
    description: () => 'L\'accord négocié par l\'Union avec l\'Inde réduit fortement les droits indiens sur les vins, les voitures, les machines et les produits chimiques. En échange, l\'Inde exporte davantage de textile et de médicaments génériques.',
    choix: [
      { id: 'soutenir', texte: 'Soutenir l\'accord et lancer une offensive commerciale', effets: () => ({ commerce: [{ partenaire: 'inde', flux: 'x', valeur: 0.2, duree: 24 }, { partenaire: 'inde', flux: 'm', valeur: 0.15, duree: 24 }], relations: { inde: 4 }, depensesExceptionnelles: 0.05, chocs: { entrepreneurs: 1 }, texte: 'Les entreprises françaises se positionnent sur un marché de 1,4 milliard d\'habitants.' }) },
      { id: 'clauses', texte: 'Exiger des clauses miroirs (normes sociales et environnementales)', effets: () => ({ commerce: [{ partenaire: 'inde', flux: 'x', valeur: 0.1, duree: 24 }, { partenaire: 'inde', flux: 'm', valeur: 0.05, duree: 24 }], relations: { inde: -1 }, chocs: { agriculteurs: 1 }, texte: 'L\'accord s\'applique avec des garde-fous ; les gains sont plus modestes.' }) },
    ],
  },
];

/**
 * Crises déjà présentes dans le jeu, dont la résolution déplace aussi les
 * échanges. Ces crises ont déjà leur effet sur la croissance : ici, seule
 * la comptabilité des échanges bouge (pas de double compte).
 */
export const LIENS_COMMERCE = {
  secheresse: { tous: [{ secteur: 'agroalimentaire', flux: 'x', valeur: -0.05, duree: 4 }, { secteur: 'agroalimentaire', flux: 'm', valeur: 0.03, duree: 4 }] },
  crise_mer_rouge: { tous: [{ partenaire: 'asie', flux: 'x', valeur: -0.03, duree: 2 }, { partenaire: 'chine', flux: 'x', valeur: -0.03, duree: 2 }], choix: { escorter: [] } },
  crise_indo_pacifique: { tous: [{ secteur: 'electronique', flux: 'm', valeur: -0.04, duree: 2 }] },
  menace_tarifs_us: { choix: { negocier: [], concessions: [{ partenaire: 'etatsUnis', flux: 'm', valeur: 0.05, duree: 8 }] } },
  // Ormuz : les livraisons vers le Golfe sont désorganisées quelques mois (moins si la Marine sécurise le détroit)
  crise_ormuz: { tous: [{ partenaire: 'golfe', flux: 'x', valeur: -0.08, duree: 2 }], choix: { dissuader: [{ partenaire: 'golfe', flux: 'x', valeur: -0.03, duree: 2 }] } },
};

/** Exportations vers le Golfe selon l'état de la guerre au Moyen-Orient (1 = situation de départ ; comptabilité seulement). */
export const EXPORTS_GOLFE_CONFLIT = { actif: 1, escalade: 0.88, desescalade: 1.03, apaise: 1.05 };
