/**
 * Les 18 régions françaises : repères réels au départ du jeu (fin 2026) et
 * dossiers locaux que le joueur peut traiter en se déplaçant.
 *
 * Population : Insee, 1er janvier 2026. Chômage : Insee, premier trimestre 2026
 * pour la métropole, moyenne 2025 outre-mer (sens du BIT). Vote : premier tour
 * de la présidentielle de 2022 (% des exprimés). Part des 65 ans ou plus :
 * Insee, 2023 (2026 pour la Provence). Emploi : part de l'agriculture, de
 * l'industrie et des services non marchands, Insee 2023 ; « null » : donnée non
 * relevée, la moyenne nationale est alors utilisée. Exécutif : couleur
 * politique de la majorité régionale fin 2026, sans nom de personne (« Divers » à
 * Mayotte : étiquette non confirmée).
 */

export const SOURCES_REGIONS = {
  population: { titre: 'Insee : estimation de population au 1er janvier 2026, par région', url: 'https://www.insee.fr/fr/statistiques/8721456' },
  chomage: { titre: 'Insee : taux de chômage localisés, premier trimestre 2026', url: 'https://www.insee.fr/fr/statistiques/2012804' },
  chomageOutremer: { titre: 'Insee : chômage dans les départements d\'outre-mer en 2025', url: 'https://www.insee.fr/fr/statistiques/8733061?sommaire=8733125' },
  vote: { titre: 'Ministère de l\'Intérieur (data.gouv.fr) : résultats définitifs du premier tour de la présidentielle de 2022', url: 'https://www.data.gouv.fr/datasets/election-presidentielle-des-10-et-24-avril-2022-resultats-definitifs-du-1er-tour' },
  ages: { titre: 'Insee : projections de population par région, structure par âge', url: 'https://www.insee.fr/fr/statistiques/9148164' },
  emploi: { titre: 'Insee : emploi par région et secteur d\'activité', url: 'https://www.insee.fr/fr/statistiques/2012798' },
  executifs: { titre: 'Wikipédia : liste des présidents des conseils régionaux', url: 'https://fr.wikipedia.org/wiki/Liste_des_pr%C3%A9sidents_des_conseils_r%C3%A9gionaux_en_France' },
  calendrier: { titre: 'Service-public : les élections régionales (prochain scrutin en mars 2028)', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1939?lang=fr' },
};

/** Moyennes nationales de référence (mêmes sources ; 65 ans ou plus : 21,3 % en 2023, comme les chiffres régionaux, et 22,2 % début 2026). */
export const NATIONAL = { vote: { macron: 27.84, lepen: 23.15, melenchon: 21.95 }, plus65: 21.3, emploi: { agriculture: 2, industrie: 11.4, public: 30 } };

const r = (id, nom, dans, court, population, chomage, vote, plus65, emploi, executif, outremer = false) => ({
  id, nom, dans, court, population, chomage, outremer,
  vote: { macron: vote[0], lepen: vote[1], melenchon: vote[2] },
  plus65, emploi: { agriculture: emploi[0], industrie: emploi[1], public: emploi[2] },
  executif: { famille: executif[0], etiquette: executif[1] },
});

/** `dans` : la région précédée de sa préposition ; `court` : étiquette sur la carte. */
export const REGIONS = [
  r('idf', 'Île-de-France', 'en Île-de-France', 'Île-de-France', 12594502, 7.9, [30.19, 12.97, 30.24], 16, [0.1, 6.6, null], ['droite', 'Droite']),
  r('aura', 'Auvergne-Rhône-Alpes', 'en Auvergne-Rhône-Alpes', 'Auvergne-Rhône-Alpes', 8303191, 7.0, [27.75, 22.28, 21.20], 21, [1.7, 14.3, 28.9], ['droite', 'Droite']),
  r('occitanie', 'Occitanie', 'en Occitanie', 'Occitanie', 6246988, 9.5, [23.48, 24.62, 22.42], 24, [2.8, 10.0, 33.3], ['gauche', 'Gauche']),
  r('nouvelle_aquitaine', 'Nouvelle-Aquitaine', 'en Nouvelle-Aquitaine', 'Nouvelle-Aquitaine', 6241784, 7.3, [27.64, 22.80, 19.92], 25, [3.7, 11.4, null], ['gauche', 'Gauche']),
  r('hdf', 'Hauts-de-France', 'dans les Hauts-de-France', 'Hauts-de-France', 5965800, 9.8, [25.39, 33.36, 18.98], 19, [1.8, 12.8, 34.0], ['droite', 'Droite']),
  r('grand_est', 'Grand Est', 'dans le Grand Est', 'Grand Est', 5544000, 7.7, [27.28, 29.54, 17.63], 22, [2.5, 14.5, null], ['droite', 'Droite']),
  r('paca', 'Provence-Alpes-Côte d\'Azur', 'en Provence-Alpes-Côte d\'Azur', 'Provence-Alpes-Côte d\'Azur', 5318370, 8.5, [23.34, 27.60, 19.76], 25, [1.3, 8.0, 32.1], ['droite', 'Droite']),
  r('pays_loire', 'Pays de la Loire', 'dans les Pays de la Loire', 'Pays de la Loire', 3965000, 6.6, [33.27, 20.78, 19.22], 22, [2.9, 15.9, null], ['centre', 'Droite et centre']),
  r('bretagne', 'Bretagne', 'en Bretagne', 'Bretagne', 3510100, 6.6, [32.79, 19.53, 20.65], 24, [3.3, 13.1, null], ['gauche', 'Gauche']),
  r('normandie', 'Normandie', 'en Normandie', 'Normandie', 3353726, 7.7, [29.26, 27.14, 18.82], 23, [2.9, 15.5, 31.6], ['centre', 'Droite et centre']),
  r('bfc', 'Bourgogne-Franche-Comté', 'en Bourgogne-Franche-Comté', 'Bourgogne-Franche-Comté', 2794043, 7.3, [26.31, 27.35, 18.56], 25, [3.6, 15.7, null], ['gauche', 'Gauche']),
  r('centre', 'Centre-Val de Loire', 'en Centre-Val de Loire', 'Centre-Val de Loire', 2589286, 7.5, [28.53, 25.86, 18.68], 24, [2.8, 14.8, 31.1], ['gauche', 'Gauche']),
  r('corse', 'Corse', 'en Corse', 'Corse', 365636, 6.8, [18.11, 28.58, 13.37], 25, [3.7, 6.0, 35.3], ['locaux', 'Autonomistes']),
  r('reunion', 'La Réunion', 'à La Réunion', 'La Réunion', 910985, 16.3, [18.04, 24.73, 40.26], 14, [3.0, 7.0, 39.4], ['gauche', 'Gauche'], true),
  r('guadeloupe', 'Guadeloupe', 'en Guadeloupe', 'Guadeloupe', 382586, 16.6, [13.43, 17.92, 56.16], 22, [3.4, 7.3, 37.8], ['centre', 'Divers centre'], true),
  r('martinique', 'Martinique', 'en Martinique', 'Martinique', 358818, 13.4, [16.30, 13.42, 53.10], 24, [3.9, 6.6, 39.1], ['gauche', 'Gauche'], true),
  r('mayotte', 'Mayotte', 'à Mayotte', 'Mayotte', 338208, 24.9, [16.94, 42.68, 23.96], 3, [null, null, null], ['locaux', 'Divers'], true),
  r('guyane', 'Guyane', 'en Guyane', 'Guyane', 298554, 16.9, [14.22, 17.66, 50.59], 7, [2.4, 6.7, 49.2], ['gauche', 'Gauche'], true),
];

const s = (titre, url) => ({ titre, url });

/**
 * Dossiers locaux, un par région. `texte` : la situation telle qu'on vous la
 * décrit sur place ; `repere` : les faits réels et leur date ; `cible` : le
 * groupe le plus concerné ; `aide` : ce que l'État peut débloquer tout de suite
 * (Md€, hypothèse de jeu, sauf mention) ; `reformes` : celles qui répondent au
 * dossier (déjà votées, elles se défendent sur place ; sinon, on peut les
 * promettre) ; `engagement` : ce que vous promettez, jugé deux ans plus tard.
 */
export const DOSSIERS_LOCAUX = [
  {
    id: 'wateringues', region: 'hdf', icone: '🌊', titre: 'Les polders du Nord sous l\'eau',
    texte: 'Entre Calais, Dunkerque et Saint-Omer, 450 000 personnes vivent sur des terres situées en grande partie sous le niveau des hautes mers. Les pompes qui évacuent l\'eau sont à bout de souffle.',
    repere: 'Après les inondations de l\'hiver 2023-2024, 262 M€ de travaux ont été annoncés en octobre 2024 pour le Nord et le Pas-de-Calais ; les pompes sont remplacées une à une.',
    sources: [s('RCF : crues du Pas-de-Calais, les habitants craignent à nouveau le pire', 'https://www.rcf.fr/articles/ecologie-et-solidarite/crues-du-pasdecalais-les-habitants-craignent-a-nouveau-le-pire'), s('Europe 1 : pourquoi l\'aménagement du territoire favorise les inondations', 'https://www.europe1.fr/Environnement/pas-de-calais-pourquoi-lamenagement-du-territoire-favorise-t-il-les-inondations-4223411'), s('Préfecture des Hauts-de-France : une pompe de grande capacité à nouveau opérationnelle à Mardyck', 'https://www.prefectures-regions.gouv.fr/hauts-de-france/Actualites/Lutte-contre-les-inondations-une-pompe-de-grande-capacite-a-nouveau-operationnelle-a-Mardyck')],
    cible: 'agriculteurs', aide: { nom: 'Remplacer les pompes et curer les canaux', cout: 0.12, poste: 'ecologieEnergie' },
    reformes: ['adaptation_climat'], engagement: { credits: 'ecologieEnergie', hausse: 3 },
  },
  {
    id: 'urgences_nuit', region: 'normandie', icone: '🚑', titre: 'Urgences fermées la nuit',
    texte: 'Dans la Manche, un maire attaque la fermeture des urgences après 20 heures. À Caen, les cliniques ferment les leurs à tour de rôle et le CHU déborde.',
    repere: 'À Saint-Hilaire-du-Harcouët, l\'hôpital n\'accueille plus d\'urgences la nuit ; le maire élu en mars 2026 a déposé un recours devant l\'agence régionale de santé.',
    sources: [s('Info.fr : le maire de Saint-Hilaire-du-Harcouët dépose un recours', 'https://info.fr/saint-hilaire-du-harcouet-recours-maire-fermeture-urgences-nuit-ars/'), s('Tendance Ouest : à Caen, l\'hôpital privé Saint-Martin ferme ses urgences de nuit', 'https://www.tendanceouest.com/actualite-427353-caen-l-hopital-prive-saint-martin-ferme-une-nouvelle-fois-ses-urgences-de-nuit')],
    cible: 'retraites', aide: { nom: 'Financer des équipes de nuit et des SMUR', cout: 0.08, poste: 'sante' },
    reformes: ['plan_hopital', 'deserts_medicaux', 'former_soignants'], engagement: { credits: 'sante', hausse: 2 },
  },
  {
    id: 'rer', region: 'idf', icone: '🚆', titre: 'Le RER à bout de souffle',
    texte: 'Sur le quai, les voyageurs du RER B et du RER D comptent les minutes de retard. Les nouvelles rames n\'arriveront pas avant plusieurs années.',
    repere: 'Juin 2026 : 82 % de trains à l\'heure sur le RER B, 77 % sur le RER D. Les nouvelles rames du RER B sont attendues à partir de 2030 ; 7,2 Md€ sont prévus de 2026 à 2030 pour les trains et RER franciliens.',
    sources: [s('Île-de-France Mobilités : ponctualité des lignes, juin 2026', 'https://www.iledefrance-mobilites.fr/medias/portail-idfm/G3RWe60Rz4--cq7d_IDFM_A4_Tableau-ponctualite-Juin.pdf'), s('RATP : les nouveaux trains du RER B', 'https://www.ratp.fr/nouveaux-trains-rer-b'), s('Déplacements Pros : le contrat de 7,2 Md€ entre IDFM et SNCF Voyageurs', 'https://www.deplacementspros.com/transport/contrat-idfm-sncf')],
    cible: 'salaries', aide: { nom: 'Accélérer la signalisation et la maintenance', cout: 0.3, poste: 'transports' },
    reformes: ['plan_ferroviaire'], engagement: { credits: 'transports', hausse: 3 },
  },
  {
    id: 'frontaliers', region: 'grand_est', icone: '🚉', titre: 'Des trains bondés vers le Luxembourg',
    texte: 'Chaque matin, des dizaines de milliers de Lorrains partent travailler au Luxembourg, debout dans le train ou à l\'arrêt sur l\'A31. Une pétition circule.',
    repere: 'En juin 2026, des frontaliers ont lancé une pétition contre les trains saturés. France et Luxembourg cofinancent 460 M€ d\'infrastructures, mais la fréquentation augmente plus vite que les travaux.',
    sources: [s('Lesfrontaliers.lu : trains saturés, les frontaliers lancent une pétition', 'https://www.lesfrontaliers.lu/mobilite/trains-satures-vers-le-luxembourg-les-frontaliers-lancent-une-petition/'), s('Gouvernement luxembourgeois : la coopération franco-luxembourgeoise sur la mobilité', 'https://gouvernement.lu/fr/actualites/toutes_actualites/communiques/2025/01-janvier/29-mobilite-cooperation-franco-luxembourgeois.html')],
    cible: 'salaries', aide: { nom: 'Commander des rames et des quais plus longs', cout: 0.1, poste: 'transports' },
    reformes: ['plan_ferroviaire', 'petites_lignes'], engagement: { credits: 'transports', hausse: 3 },
  },
  {
    id: 'algues_vertes', region: 'bretagne', icone: '🟢', titre: 'Marées vertes sur les plages',
    texte: 'Les algues vertes reviennent s\'échouer et pourrir sur les plages. Riverains et associations demandent d\'agir à la source : les nitrates.',
    repere: 'En juillet 2026, la Cour des comptes demande d\'accélérer : l\'État a dépensé 6,8 M€ de 2017 à 2021 puis 4,8 M€ de 2022 à 2024. Un nouveau programme sur les nitrates s\'applique depuis le 1er septembre 2026.',
    sources: [s('Cour des comptes (juillet 2026), sur vie-publique.fr', 'https://www.vie-publique.fr/files/rapport/pdf/304053.pdf'), s('Banque des Territoires : la Cour des comptes appelle à renforcer la lutte', 'https://www.banquedesterritoires.fr/lutte-contre-la-proliferation-des-algues-vertes-en-bretagne-la-cour-des-comptes-appelle-renforcer')],
    cible: 'jeunes', aide: { nom: 'Payer les agriculteurs qui changent de pratiques', cout: 0.05, poste: 'agriculture' },
    reformes: ['shift_elevage', 'eau_agriculture'], engagement: { credits: 'ecologieEnergie', hausse: 3 },
  },
  {
    id: 'lait', region: 'pays_loire', icone: '🥛', titre: 'Des éleveurs laitiers sans laiterie',
    texte: 'Le premier groupe laitier réduit sa collecte. Des éleveurs qui venaient d\'investir cherchent un autre acheteur pour leur lait.',
    repere: 'Lactalis a mis fin à la collecte de 272 exploitations en France, dont environ 120 dans les Pays de la Loire, avec une échéance fixée au 31 juillet 2026.',
    sources: [s('Réussir Lait : le projet d\'arrêt de la collecte visant 272 exploitations', 'https://www.reussir.fr/lactalis-nous-sommes-inquiets-du-projet-darret-de-la-collecte-visant-272-exploitations-laitieres'), s('Le Journal des entreprises : des collecteurs pourraient reprendre les producteurs', 'https://www.lejournaldesentreprises.com/article/en-pays-de-la-loire-plusieurs-collecteurs-pourraient-reprendre-les-futurs-ex-producteurs-lactalis-2105719')],
    cible: 'agriculteurs', aide: { nom: 'Aider les reprises de contrats et l\'installation', cout: 0.04, poste: 'agriculture' },
    reformes: ['installation_agriculteurs', 'revenu_agricole'], engagement: { credits: 'agriculture', hausse: 3 },
  },
  {
    id: 'desert_medical', region: 'centre', icone: '🩺', titre: 'Trouver un médecin, un parcours du combattant',
    texte: 'Un habitant sur trois vit dans une commune où il manque des généralistes. À la réunion publique, la même question revient : « Qui va nous soigner ? »',
    repere: 'La région a la plus faible densité de généralistes de France : environ 100 pour 100 000 habitants, contre 124 en moyenne. Depuis 2019, elle salarie elle-même des médecins.',
    sources: [s('Insee : l\'accès aux soins en Centre-Val de Loire', 'https://www.insee.fr/fr/statistiques/8677556'), s('Vidal : la région salarie des médecins', 'https://www.vidal.fr/actualites/36905-pour-lutter-contre-les-deserts-medicaux-la-region-centre-val-de-loire-salarie-des-medecins.html')],
    cible: 'retraites', aide: { nom: 'Ouvrir vingt centres de santé avec médecins salariés', cout: 0.06, poste: 'sante' },
    reformes: ['deserts_medicaux', 'former_soignants'], engagement: { credits: 'sante', hausse: 2 },
  },
  {
    id: 'automobile', region: 'bfc', icone: '🚗', titre: 'L\'automobile franc-comtoise licencie',
    texte: 'L\'usine de Sochaux arrête son équipe de nuit. Autour, les sous-traitants craignent de fermer les uns après les autres.',
    repere: 'Stellantis arrête l\'équipe de nuit de Sochaux en janvier 2027 : 500 postes intérimaires supprimés. La sous-traitance automobile de la région a perdu 5,5 % de ses emplois en deux ans.',
    sources: [s('Économie Matin : Stellantis Sochaux supprime son équipe de nuit', 'https://www.economiematin.fr/stellantis-sochaux-emplois-crise-automobile'), s('Insee : la sous-traitance automobile en Bourgogne-Franche-Comté', 'https://www.insee.fr/fr/statistiques/9112973')],
    cible: 'salaries', aide: { nom: 'Un fonds de reconversion et de formation', cout: 0.1, poste: 'travailEmploi' },
    reformes: ['filiere_batteries', 'education_metiers_demain'], engagement: { chomage: 0.3 },
  },
  {
    id: 'trait_de_cote', region: 'nouvelle_aquitaine', icone: '🏖️', titre: 'La côte recule, les maisons aussi',
    texte: 'À chaque tempête, l\'océan gagne quelques mètres. À Lacanau, on ne demande plus s\'il faut reculer, mais qui va payer.',
    repere: 'Près de 480 km de côte sont concernés en Nouvelle-Aquitaine. À Lacanau, le projet d\'adaptation du front de mer s\'élève à 9,2 M€.',
    sources: [s('Banque des Territoires : Lacanau face au recul du trait de côte', 'https://www.banquedesterritoires.fr/realisations/anticiper-lerosion-lacanau-face-au-recul-du-trait-de-cote'), s('Préfecture de Nouvelle-Aquitaine : anticiper le littoral de demain', 'https://www.prefectures-regions.gouv.fr/nouvelle-aquitaine/Actualites/Anticiper-le-littoral-de-demain-en-Nouvelle-Aquitaine-l-Etat-accompagne-les-territoires')],
    cible: 'retraites', aide: { nom: 'Racheter les logements menacés', cout: 0.08, poste: 'ecologieEnergie' },
    reformes: ['adaptation_climat'], engagement: { credits: 'ecologieEnergie', hausse: 3 },
  },
  {
    id: 'stations_ski', region: 'aura', icone: '⛷️', titre: 'Des stations de ski sans neige',
    texte: 'En moyenne montagne, une station n\'a pas ouvert cet hiver. Saisonniers et commerçants demandent de quoi vivre l\'été comme l\'hiver.',
    repere: 'Un géographe a recensé 186 domaines skiables définitivement fermés en France, dont 104 en Auvergne-Rhône-Alpes : surtout de petites stations de moyenne altitude.',
    sources: [s('Lyon Capitale : les stations fantômes', 'https://www.lyoncapitale.fr/?p=323712'), s('Slate : les stations de ski sans neige et sans touristes', 'https://www.slate.fr/story/266367/montagne-sans-neige-stations-ski-2050-rechauffement-changement-climatique-tourisme-montagne-sports-hiver')],
    cible: 'entrepreneurs', aide: { nom: 'Un fonds pour la montagne quatre saisons', cout: 0.07, poste: 'economieFinances' },
    reformes: ['adaptation_climat'], engagement: { chomage: 0.2 },
  },
  {
    id: 'vignes', region: 'occitanie', icone: '🍇', titre: 'Les vignerons arrachent leurs vignes',
    texte: 'Le vin se vend mal, la sécheresse brûle les récoltes. Dans l\'Aude et l\'Hérault, des vignerons arrachent des parcelles plantées par leurs grands-parents.',
    repere: 'L\'État a ouvert en février 2026 une aide à l\'arrachage définitif de 130 M€ (4 000 € par hectare) ; près de 28 000 hectares ont été demandés dans toute la France.',
    sources: [s('Préfecture du Centre-Val de Loire : l\'aide à l\'arrachage pérenne des vignes', 'https://www.prefectures-regions.gouv.fr/centre-val-de-loire/Actualites/Principales/Aide-a-l-arrachage-perenne-des-vignes-communique-de-presse'), s('Réussir Vigne : la crise viticole', 'https://www.reussir.fr/vigne/crise')],
    cible: 'agriculteurs', aide: { nom: 'Rouvrir l\'aide à la reconversion des vignobles', cout: 0.13, poste: 'agriculture' },
    reformes: ['eau_agriculture', 'revenu_agricole'], engagement: { credits: 'agriculture', hausse: 3 },
  },
  {
    id: 'incendies', region: 'paca', icone: '🔥', titre: 'Trop peu d\'avions contre les feux',
    texte: 'Les pompiers montrent le ciel vide : quand plusieurs feux partent en même temps, il faut choisir ce que l\'on sauve.',
    repere: 'La France compte douze Canadair, de trente ans d\'âge en moyenne. Fin juillet 2026, les feux avaient déjà brûlé plus de terrain qu\'en 2022, année noire. Deux appareils neufs sont attendus en 2028, deux autres en 2032.',
    sources: [s('La Libre : face aux incendies, la polémique monte en France (juillet 2026)', 'https://www.lalibre.be/planete/environnement/2026/07/27/face-aux-incendies-la-polemique-monte-en-france-on-arrive-au-bout-dun-systeme-qui-va-exploser-ELMISMGMOZGJRL556A5P3N3IOY/'), s('Banque des Territoires : la campagne 2026 de lutte contre les feux de forêt', 'https://www.banquedesterritoires.fr/campagne-2026-de-lutte-contre-les-feux-de-foret-quand-les-annonces-sentrechoquent')],
    cible: 'retraites', aide: { nom: 'Louer des avions et commander deux appareils', cout: 0.15, poste: 'interieurJustice' },
    reformes: ['adaptation_climat'], engagement: { credits: 'interieurJustice', hausse: 3 },
  },
  {
    id: 'dechets', region: 'corse', icone: '🗑️', titre: 'L\'île ne sait plus où mettre ses déchets',
    texte: 'Les deux centres d\'enfouissement débordent. À chaque pic touristique, les poubelles s\'entassent et le ton monte.',
    repere: 'L\'île a produit plus de 216 000 tonnes de déchets en 2023 et n\'en trie que 38 %. En juillet 2026, malgré 61 installations, le stockage reste « sous tension ».',
    sources: [s('Banque des Territoires : la Corse adopte un plan de gestion des déchets', 'https://www.banquedesterritoires.fr/la-corse-finit-par-adopter-un-plan-territorial-de-prevention-et-de-gestion-des-dechets'), s('Corse Net Infos : le stockage reste sous tension (juillet 2026)', 'https://www.corsenetinfos.corsica/Dechets-en-Corse-le-plan-de-gestion-montre-des-resultats-mais-le-stockage-reste-sous-tension_a91653.html')],
    cible: 'entrepreneurs', aide: { nom: 'Cofinancer les centres de tri', cout: 0.04, poste: 'ecologieEnergie' },
    reformes: [], engagement: { credits: 'ecologieEnergie', hausse: 3 },
  },
  {
    id: 'eau', region: 'guadeloupe', icone: '🚱', titre: 'Pas d\'eau au robinet',
    texte: 'Dans certaines communes, l\'eau ne coule qu\'un jour sur deux. Les familles remplissent des bidons ; les canalisations perdent plus d\'eau qu\'elles n\'en livrent.',
    repere: 'Près de 60 % de l\'eau se perd dans les fuites, selon le Sénat. En juin 2026, les « tours d\'eau » touchaient 40 % de la population ; les élus visent leur disparition d\'ici 2031.',
    sources: [s('Sénat : rapport sur la gestion de l\'eau en Guadeloupe', 'https://senat.fr/rap/r24-440/r24-4401.pdf'), s('L\'Info durable : les élus votent un plan d\'urgence', 'https://www.linfodurable.fr/crise-de-leau-en-guadeloupe-les-elus-votent-un-plan-durgence-et-sollicitent-letat-57433')],
    cible: 'salaries', aide: { nom: 'Remplacer les canalisations les plus percées', cout: 0.15, poste: 'logement' },
    reformes: [], engagement: { credits: 'logement', hausse: 3 },
  },
  {
    id: 'vie_chere', region: 'martinique', icone: '🛒', titre: 'La vie chère, colère qui revient',
    texte: 'Au supermarché, le même panier coûte bien plus cher qu\'à Paris. Le protocole signé en 2024 a fait baisser quelques prix ; le reste du chariot n\'a pas suivi.',
    repere: 'Les prix alimentaires dépassent d\'environ 40 % ceux de l\'Hexagone. Un protocole a été signé le 16 octobre 2024 ; l\'Autorité de la concurrence a rendu neuf recommandations en février 2026.',
    sources: [s('Autorité de la concurrence : le coût de la vie en Martinique (février 2026)', 'https://www.autoritedelaconcurrence.fr/en/press-release/autorite-analyses-causes-high-cost-living-martinique-and-makes-9-recommendations'), s('RCI : les produits du protocole restent moins chers', 'https://rci.fm/martinique/infos/Economie/Vie-chere-en-Martinique-les-produits-concernes-par-le-protocole-restent-moins-chers')],
    cible: 'salaries', aide: { nom: 'Prendre en charge une partie du fret', cout: 0.05, poste: 'economieFinances' },
    reformes: ['vie_chere_outremer'], engagement: { inflation: 2 },
  },
  {
    id: 'ecoles', region: 'guyane', icone: '🎒', titre: 'Des enfants sans école',
    texte: 'Le long des fleuves, des enfants n\'ont pas de place en classe et des collégiens partent vivre loin de leur famille pour étudier.',
    repere: 'En 2020, 6 207 enfants de 3 à 16 ans n\'étaient pas scolarisés en Guyane (7 %), et 16 % dans l\'intérieur. Un lycée a ouvert par étapes à Maripasoula à partir de 2025.',
    sources: [s('Insee : la non-scolarisation en Guyane', 'https://www.insee.fr/fr/statistiques/7758364'), s('Outremers 360 : la rentrée 2025 en Guyane', 'https://outremers360.com/bassin-atlantique-appli/rentree-scolaire-2025-entre-retards-et-ouverture-progressive-en-guyane-la-collectivite-territoriale-veut-rassurer')],
    cible: 'jeunes', aide: { nom: 'Construire deux collèges dans l\'intérieur', cout: 0.05, poste: 'education' },
    reformes: [], engagement: { credits: 'education', hausse: 2 },
  },
  {
    id: 'emploi_jeunes', region: 'reunion', icone: '🧑‍🔧', titre: 'Des jeunes sans travail',
    texte: 'Diplôme en poche, beaucoup de jeunes hésitent entre un contrat aidé qui se raréfie et un billet d\'avion pour l\'Hexagone.',
    repere: 'Le chômage des jeunes atteignait 29 % en 2024, neuf points de moins qu\'en 2019. Mi-2026, les contrats aidés et l\'apprentissage reculent.',
    sources: [s('Insee : la conjoncture à La Réunion, deuxième trimestre 2026', 'https://www.insee.fr/fr/statistiques/9051955'), s('Insee : les jeunes et l\'emploi à La Réunion', 'https://www.insee.fr/fr/statistiques/8994356')],
    cible: 'jeunes', aide: { nom: 'Rouvrir des contrats aidés avec formation', cout: 0.05, poste: 'travailEmploi' },
    reformes: ['tzcld', 'formation_chomeurs'], engagement: { chomage: 0.5 },
  },
  {
    id: 'reconstruction', region: 'mayotte', icone: '🌀', titre: 'Après le cyclone, l\'attente',
    texte: 'Des toits de tôle rafistolés, des écoles qui tournent par demi-journées. On vous demande des dates, pas des mots.',
    repere: 'Deux ans après le cyclone Chido (14 décembre 2024), la loi de programmation du 11 août 2025 s\'applique : 817 logements ont été mis en chantier en 2026.',
    sources: [s('Outremers 360 : la reconstruction de Mayotte avance difficilement', 'https://outremers360.com/bassin-indien-appli/deux-ans-apres-le-cyclone-chido-la-reconstruction-de-mayotte-avance-difficilement'), s('Mayotte Hebdo : deux ans après Chido, Mayotte toujours en chantier', 'https://www.mayottehebdo.com/actualite/societe/deux-ans-apres-chido-mayotte-toujours-en-chantier/')],
    cible: 'jeunes', aide: { nom: 'Accélérer les logements et les écoles', cout: 0.3, poste: 'logement' },
    reformes: ['logement_social'], engagement: { credits: 'logement', hausse: 3 },
  },
];

/**
 * Où vont vos projets « Produire en France » : ville réelle quand le site
 * existe, sinon ville retenue pour le jeu (`fictif`).
 */
export const LIEUX_RELOCALISATION = {
  doliprane: { point: 'roussillon', region: 'aura', ville: 'Roussillon (Isère)' },
  medicaments_essentiels: { point: 'elbeuf', region: 'normandie', ville: 'Saint-Aubin-lès-Elbeuf', fictif: true },
  twingo: { point: 'douai', region: 'hdf', ville: 'Douai', fictif: true },
  batteries: { point: 'billy_berclau', region: 'hdf', ville: 'Billy-Berclau et Douvrin' },
  puces: { point: 'crolles', region: 'aura', ville: 'Crolles (Isère)' },
  transformateurs: { point: 'metz', region: 'grand_est', ville: 'près de Metz', fictif: true },
  munitions: { point: 'la_ferte', region: 'centre', ville: 'La Ferté-Saint-Aubin', fictif: true },
  moteurs_rafale: { point: 'villaroche', region: 'idf', ville: 'Villaroche (Seine-et-Marne)', fictif: true },
  hydrogene: { point: 'belfort', region: 'bfc', ville: 'Belfort', fictif: true },
  cloud: { point: 'saint_cloud', region: 'idf', ville: 'Saint-Cloud', fictif: true },
  maroquinerie: { point: 'ardennes', region: 'grand_est', ville: 'les Ardennes', fictif: true },
  solaire: { point: 'fos', region: 'paca', ville: 'Fos-sur-Mer', fictif: true },
  pneus: { point: 'cholet', region: 'pays_loire', ville: 'Cholet' },
};
