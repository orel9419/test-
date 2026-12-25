import React, { useEffect, useRef, useState } from 'react';
import { partagerImage } from '../partage.js';
import { IDENTITE } from '../../identite.js';
import { fichierManquant } from '../../plateforme/erreurs.js';

/** Fiches techniques affichées sous les modèles (sources publiques). */
const FICHES = {
  rafale: {
    titre: 'Rafale',
    lignes: ['Longueur 15,27 m · envergure 10,80 m · hauteur 5,34 m (ministère des Armées)', 'Deux réacteurs Safran M88 (7,5 t de poussée chacun avec postcombustion)', 'Vitesse maximale Mach 1,8 · 14 points d\'emport · 24,5 t au décollage au maximum', 'Versions : C (monoplace, armée de l\'Air et de l\'Espace), B (biplace), M (Marine)', 'Configuration affichée : 2 MICA, 2 Meteor, 2 réservoirs de 2 000 litres'],
  },
  snle: {
    titre: 'SNLE de la classe Le Triomphant',
    lignes: ['Longueur 138 m · diamètre 12,5 m · environ 14 000 t en plongée', '16 missiles balistiques M51 · propulsion nucléaire, hydrojet silencieux', 'Deux équipages (bleu et rouge) d\'environ 110 marins qui se relaient', 'Au moins un SNLE en patrouille en permanence depuis 1972'],
  },
  snle3g: {
    titre: 'SNLE de 3e génération (L\'Invincible)',
    lignes: ['Construction lancée le 20 mars 2024 à Cherbourg (Naval Group) · premier en service vers 2035', 'Quatre sous-marins prévus, environ un tous les cinq ans · 16 missiles M51', 'Le plus grand sous-marin jamais construit en France', 'Environ 150 m et 15 000 t en plongée, une centaine de marins (sources ouvertes, non confirmées officiellement) · nom du premier annoncé le 2 mars 2026', 'D\'après une image de présentation : kiosque avancé à congé de raccordement, trappes au ras du pont, antenne latérale, gouvernes en X et aileron du sonar remorqué, hydrojet ; les plans définitifs ne sont pas publics'],
  },
  porteAvions: {
    titre: 'Porte-avions « France Libre »',
    lignes: ['310 m · 78 000 t · 2 réacteurs nucléaires de 220 MW · 27 nœuds (50 km/h)', 'Environ 2 000 marins · mise en service prévue en 2038 · durée de vie estimée : 45 ans', 'Groupe aérien : jusqu\'à 30 avions de combat, 2 avions de guet aérien, 6 hélicoptères, des drones', '9e porte-avions français · construit à Saint-Nazaire (Chantiers de l\'Atlantique, avec Naval Group) · source : Marine nationale'],
  },
  charlesDeGaulle: {
    titre: 'Porte-avions « Charles-de-Gaulle »',
    lignes: ['261,5 m de long · 64,4 m de large · mis en service en mai 2001 · port d\'attache : base navale de Toulon', '2 réacteurs nucléaires et 2 groupes turbo-réducteurs : 61 MW (83 000 ch) · 27 nœuds (50 km/h)', 'Équipage : 1 900 marins · 40 aéronefs, dont 24 Rafale Marine · 2 catapultes de 75 m', '8e porte-avions français · seul bâtiment de combat de surface à propulsion nucléaire en Europe · source : Marine nationale'],
  },
  f35a: {
    titre: 'F-35A Lightning II (version de l\'armée de l\'air)',
    lignes: ['Lockheed Martin · 15,67 m de long · 10,67 m d\'envergure · 4,38 m de haut · un réacteur Pratt & Whitney F135 (191 kN avec postcombustion) · Mach 1,6', 'Furtivité : armes en soute, formes à facettes et arêtes alignées, joints en dents de scie, revêtement absorbant les ondes radar ; capteurs fusionnés (radar, EOTS, six caméras DAS)', 'Canon interne de 25 mm · jusqu\'à 8,2 t d\'armement (18 000 livres) · rayon d\'action d\'environ 1 100 km · ravitaillé par perche rigide (réceptacle sur le dos)', 'En Europe : Allemagne (35 commandés fin 2022 pour la dissuasion partagée de l\'OTAN), Belgique, Pays-Bas, Norvège, Danemark, Italie, Pologne, Finlande, Suisse… Concurrent américain du Rafale à l\'export · sources : Lockheed Martin, US Air Force'],
  },
  f35b: {
    titre: 'F-35B (décollage court et atterrissage vertical)',
    lignes: ['15,61 m · 10,67 m d\'envergure · 4,36 m · même réacteur F135, relié par un arbre à une soufflante de sustentation placée derrière le pilote', 'En vol vertical : grande trappe dorsale et trappes ventrales ouvertes, tuyère orientée vers le sol (trois segments pivotants), buses de roulis sous les ailes pour l\'équilibre', 'Pas de canon interne · 6,8 t d\'armement (15 000 livres) · rayon d\'action d\'environ 830 km · ravitaillé par perche', 'Corps des Marines américain, Royaume-Uni (porte-avions Queen Elizabeth et Prince of Wales), Italie (porte-aéronefs Cavour), Japon · sources : Lockheed Martin, US Marine Corps'],
  },
  f35c: {
    titre: 'F-35C (version embarquée de l\'US Navy)',
    lignes: ['15,70 m · 13,11 m d\'envergure (bouts d\'aile repliables pour le hangar) · 4,48 m', 'Aile et empennages agrandis pour apponter plus lentement, train renforcé, roue avant double avec barre de catapultage, crosse d\'appontage', '8,2 t d\'armement (18 000 livres) · rayon d\'action d\'environ 1 100 km · ravitaillé par perche', 'US Navy et Marines sur les porte-avions nucléaires américains ; son équivalent français est le Rafale Marine du Charles-de-Gaulle · sources : Lockheed Martin, US Navy'],
  },
  mirage2000: {
    titre: 'Mirage 2000-5F',
    lignes: ['Avion de défense aérienne de Dassault Aviation · longueur 14,36 m · envergure 9,13 m · hauteur 5,20 m', 'Réacteur M53-P2 (95 kN avec postcombustion) · Mach 2,2 · aile delta à commandes de vol électriques, sans plans canard mobiles', 'Version -5 : radar RDY et missiles MICA ; la France a livré des Mirage 2000-5F à l\'Ukraine à partir de février 2025', 'Formes revues d\'après des photos (2-EQ au parking, 2-MK en vol) : radôme en ogive du radar RDY, entrées d\'air en « D » avec demi-cône et piège à couche limite, verrière haute prolongée par la dorsale, conteneur du parachute de freinage au pied de la dérive', 'Configuration affichée : 2 réservoirs à nez arrondi et 2 MICA · camouflage deux tons de gris bleuté (EC 2/5, d\'après un profil) ou gris foncé (EC 2/2, bouton « Livrée »), dessus plus foncé que le dessous'],
  },
  phenix: {
    titre: 'Airbus A330 MRTT « Phénix »',
    lignes: ['Ravitailleur et avion de transport stratégique : 58,80 m de long, 60,30 m d\'envergure, 17,40 m de haut (Airbus)', 'Jusqu\'à 110 t de carburant dans les ailes : il ravitaille deux chasseurs à la fois (tuyaux et paniers) ou un avion lourd par sa perche rigide', 'Transport de troupes et évacuation sanitaire (jusqu\'à 272 passagers ou des blessés couchés) · deux pilotes', '15 Phénix prévus en 2028, en remplacement des C-135 · 31e escadre aérienne de ravitaillement et de transport stratégiques (Istres) · sources : ministère des Armées, Airbus'],
  },
  caiman: {
    titre: 'NH90 Caïman (armée de Terre)',
    lignes: ['Hélicoptère de manœuvre : fuselage de 16,13 m, rotor de 16,30 m, environ 5,3 m de haut (Airbus, NHIndustries)', 'Deux pilotes et jusqu\'à 20 soldats, porte coulissante de chaque côté, rampe arrière', 'Environ 64 Caïman standard 1 livrés à l\'armée de Terre, le dernier début 2025', 'Camouflage centre-Europe · bouton : livrée forces spéciales · descente en corde lisse'],
  },
  caimanFS: {
    titre: 'NH90 Caïman standard 2 (forces spéciales)',
    lignes: ['Version du 4e régiment d\'hélicoptères des forces spéciales (Pau) : 18 commandés, le premier livré le 30 juillet 2026, le dernier vers le printemps 2029', 'Boule optronique Safran Euroflir 410 (jour, nuit, désignation laser), mitrailleuses de sabord, équipements de vol de nuit', 'Remplace les Caracal et les Cougar des forces spéciales', 'Livrée sombre unie : couleur exacte non confirmée par une source · bouton : livrée armée de Terre'],
  },
  caimanMarine: {
    titre: 'NH90 Caïman Marine (NFH)',
    lignes: ['Hélicoptère de frégate de la Marine nationale : 27 en service, flottilles 31F (Hyères) et 33F (Lanvéoc-Poulmic), en service depuis décembre 2011 (remplace les Lynx et les Super Frelon)', 'Lutte anti-sous-marine (sonar trempé FLASH, bouées acoustiques, torpilles MU90 : capacité opérationnelle en mars 2015), lutte contre les navires, sauvetage en mer', 'Radar de surveillance sous le nez, boule optronique, treuil, flotteurs de secours pour se poser sur l\'eau en cas d\'urgence', 'Livrée gris deux tons, cocarde de l\'aéronavale avec son ancre, rotor de queue à bouts rouges · d\'après une photo · sources : ministère des Armées (fiche LPM), Naval News'],
  },
  tigre: {
    titre: 'Tigre HAD (hélicoptère d\'appui et de destruction)',
    lignes: ['Airbus Helicopters · fuselage de 14,08 m, rotor de 13 m, 3,83 m de haut · deux turbines MTR390 · fuselage étroit (environ 1 m) pour offrir une cible minimale', 'Deux pilotes en tandem : le pilote devant, le tireur derrière et plus haut ; viseur de toit pour observer et tirer caché derrière un relief', 'Canon de 30 mm en tourelle sous le nez, roquettes de 68 mm, missiles air-sol · rénovation au standard 3 prévue pour 42 Tigre français : combat collaboratif SCORPION, liaison avec les drones', 'Relevé sur des plans (dessus, face) et des photos · camouflage trois tons de l\'armée de Terre (brun, vert, noir), code « BJD » ; bouton : livrée vert olive'],
  },
  puma: {
    titre: 'SA330 Puma',
    lignes: ['Hélicoptère de manœuvre conçu par Sud-Aviation, en service en France depuis le début des années 1970', 'Deux turbines Turmo, rotor à quatre pales d\'environ 15 m, 16 à 20 soldats', 'En retrait progressif : remplacé par le Caïman dans l\'armée de Terre et par le Caracal dans l\'armée de l\'Air et de l\'Espace (Guyane en 2026, Nouvelle-Calédonie)', 'Camouflage vert, brun et noir de l\'armée de Terre · dimensions approximatives'],
  },
  caracal: {
    titre: 'H225M Caracal',
    lignes: ['Hélicoptère de transport et de recherche et sauvetage au combat : rotor à cinq pales de 16,20 m (Airbus)', 'Ravitaillable en vol grâce à sa perche, grands réservoirs dans les sponsons : plusieurs heures d\'autonomie', 'Armée de l\'Air et de l\'Espace et forces spéciales ; huit Caracal commandés en 2021 pour remplacer des Puma, le dernier livré en juin 2026', 'Livrée gris bleuté · porte ouverte avec deux tireurs de sabord, comme sur la photo'],
  },
  caesar: {
    titre: 'Canon Caesar MkII',
    lignes: ['Camion équipé d\'un système d\'artillerie : canon de 155 mm (52 calibres) sur châssis 6×6 Arquus, cabine blindée à quatre portes, moteur de 460 ch', 'Portée d\'environ 40 km (plus de 50 km avec des obus à propulsion additionnelle) · 6 coups par minute · 18 coups à bord', 'Mise en batterie en moins d\'une minute : il tire puis repart avant la riposte · 5 artilleurs · transportable par A400M', '109 Caesar MkII commandés par la France en 2024, premières livraisons en 2026 · livrée brune du rendu KNDS (bouton : camouflage) · sources : KNDS, ministère des Armées'],
  },
  griffon: {
    titre: 'Véhicule blindé multirôle Griffon',
    lignes: ['6×6 du programme SCORPION (KNDS, Arquus, Thales) · environ 24 t · remplace le VAB', 'Équipage de 3 et 8 fantassins · tourelleau téléopéré (mitrailleuse de 12,7 mm ou lance-grenades), détecteur de tirs, lance-pots fumigènes', 'Partage environ 70 % de ses composants avec le Jaguar · 1 437 en service prévus en 2030 (loi de programmation militaire)', 'Livrée sable (bouton : camouflage centre-Europe) · proportions approximatives, détails simplifiés'],
  },
  jaguar: {
    titre: 'Engin blindé de reconnaissance et de combat Jaguar',
    lignes: ['6×6 du programme SCORPION · 25 t · 7,8 m canon compris (châssis 7,1 m) · 2,99 m de large · 2,8 m de haut', 'Canon de 40 mm à munitions télescopées (CTA) et deux missiles MMP (portée 4 000 m) sur un lanceur escamotable', 'Équipage de 3 · remplace les AMX-10 RC, ERC-90 Sagaie et VAB HOT · 238 en service prévus en 2030', 'Livrée brune (bouton : camouflage centre-Europe) · sources : ministère des Armées (fiche LPM), détails simplifiés'],
  },
  patroller: {
    titre: 'Drone tactique Patroller (SDT)',
    lignes: ['Drone de renseignement de l\'armée de Terre (Safran), mis en œuvre par le 61e régiment d\'artillerie de Chaumont', 'Envergure 18 m · longueur 8,5 m · autonomie de l\'ordre de 20 heures · jusqu\'à 250 kg de capteurs', 'Boule optronique Euroflir sous le fuselage : observation de jour comme de nuit, désignation de cibles pour l\'artillerie', 'Dérivé d\'un motoplaneur (Stemme) · source : ministère des Armées (fiche LPM), Safran'],
  },
  satellite: {
    titre: 'Satellite d\'observation militaire (type CSO)',
    lignes: ['Composante spatiale optique : CSO-1 (2018), CSO-2 (2020) et CSO-3 (2025, lancé par Ariane 6)', 'Images à très haute résolution pour le renseignement et le ciblage, partagées avec des partenaires européens', 'Orbite basse (quelques centaines de kilomètres) : un passage au-dessus d\'un même point à intervalles réguliers', 'Silhouette indicative : télescope, panneaux solaires et antennes ; la forme exacte n\'est pas publique'],
  },
  elysee: {
    titre: 'Palais de l\'Élysée',
    lignes: ['Siège de la présidence de la République, rue du Faubourg-Saint-Honoré (Paris 8e)', 'Hôtel construit de 1718 à 1722 par Armand-Claude Mollet pour le comte d\'Évreux · cour d\'honneur devant, parc derrière', 'Le président accueille ses hôtes sur le perron, sous la marquise ; le Conseil des ministres s\'y réunit chaque semaine', 'Proportions approximatives, façades simplifiées'],
  },
  matignon: {
    titre: 'Hôtel de Matignon',
    lignes: ['Résidence et bureau du Premier ministre, rue de Varenne (Paris 7e)', 'Construit de 1722 à 1725 (architecte Jean Courtonne) · portail en hémicycle sur la rue, cour d\'honneur', 'Parc d\'environ 3 hectares dessiné en 1902 par Achille Duchêne : le plus grand jardin privé de Paris', 'Proportions approximatives, façades simplifiées'],
  },
  assemblee: {
    titre: 'Palais Bourbon (Assemblée nationale)',
    lignes: ['Siège de l\'Assemblée nationale (577 députés), face à la Seine et au pont de la Concorde', 'Façade sur la Seine de Bernard Poyet (1806-1810) : péristyle de douze colonnes corinthiennes sur un grand escalier, fronton', 'Statues de quatre grands serviteurs de l\'État au pied de l\'escalier (Sully, Colbert, L\'Hospital, d\'Aguesseau)', 'Proportions approximatives · bouton « Hémicycle » dans l\'écran Institutions : les sièges aux couleurs de votre partie'],
  },
  senat: {
    titre: 'Palais du Luxembourg (Sénat)',
    lignes: ['Siège du Sénat (348 sénateurs) depuis 1799, au bord du jardin du Luxembourg (Paris 6e)', 'Construit à partir de 1615 par Salomon de Brosse pour Marie de Médicis, sur le modèle du palais Pitti de Florence', 'Pavillon central à dôme, pavillons d\'angle, bossages à la florentine ; grand bassin octogonal dans le jardin', 'Proportions approximatives, façades simplifiées'],
  },
  hemicycleAN: {
    titre: 'Hémicycle de l\'Assemblée nationale',
    lignes: ['577 sièges aux couleurs des groupes de votre partie, de la gauche à la droite vue du « perchoir » (le fauteuil du président)', 'Au centre : la tribune des orateurs et, au premier rang, le banc du Gouvernement', 'Les places réelles dépendent du règlement et des groupes : la répartition affichée est schématique'],
  },
  hemicycleSenat: {
    titre: 'Hémicycle du Sénat',
    lignes: ['348 sièges aux couleurs des groupes de votre partie, de la gauche à la droite vue du fauteuil du président du Sénat', 'Hémicycle aménagé au XIXe siècle dans le palais du Luxembourg', 'Répartition schématique des places'],
  },
  sna: {
    titre: 'Sous-marin nucléaire d\'attaque (classe Suffren)',
    lignes: ['99 m de long · 8,8 m de diamètre · 5 300 t en plongée (Naval Group) · environ 65 marins · chaufferie nucléaire de TechnicAtome', 'Torpilles lourdes F21, missiles antinavires Exocet SM39, missile de croisière naval (environ 1 000 km), mines : quatre tubes de 533 mm', 'Hangar de pont amovible (environ 15 m, 43 t) pour les nageurs de combat et leurs propulseurs ; mâts optroniques au lieu de périscopes', 'Suffren, Duguay-Trouin, Tourville, De Grasse (livré le 24 juin 2026), puis Rubis et Casabianca · d\'après les infographies de Naval Group et de la Marine nationale'],
  },
  pha: {
    titre: 'Porte-hélicoptères amphibie (classe Mistral)',
    lignes: ['199 m · 32 m de large · environ 21 000 t · Mistral (L9013), Tonnerre (L9014), Dixmude (L9015)', 'Pont d\'envol à six spots, hangar pour 16 hélicoptères lourds, radier pour les engins de débarquement, 450 soldats (900 sur une courte durée)', 'Hôpital embarqué de 69 lits, poste de commandement d\'état-major : opérations amphibies, évacuations, aide humanitaire', 'Sur le pont : Caïman Marine (pales repliées automatiquement pour le hangar, dépliées au décollage) et Tigre de l\'ALAT, comme en Libye en 2011, où les Tigre et les Gazelle ont mené leurs raids depuis le Tonnerre puis le Mistral', 'Mode amphibie : le navire ballaste pour noyer son radier (57,5 × 15,4 × 8,2 m), abaisse sa porte ; deux engins de débarquement rapides EDA-R (catamarans de 30 m, plateforme de 80 t relevée en transit, abaissée pour s\'échouer) en sortent, l\'un avec un char Leclerc, l\'autre avec deux Griffon. Le radier peut aussi recevoir quatre EDA-S', 'Construits à Saint-Nazaire (Chantiers de l\'Atlantique) avec Naval Group · d\'après des photos · distances resserrées : un débarquement commence bien plus au large · sources : Marine nationale, CNIM, Naval News'],
  },
  fda: {
    titre: 'Frégate de défense aérienne Chevalier Paul (classe Horizon)',
    lignes: ['153 m · 20 m de large · environ 7 000 t · programme franco-italien · Forbin (D620) et Chevalier Paul (D621)', 'Système PAAMS : radar multifonction sous le grand radôme et 48 missiles Aster 15 et Aster 30 pour protéger le porte-avions', 'Deux canons de 76 mm, huit Exocet MM40, torpilles MU90, un hélicoptère Caïman Marine', 'Tir d\'Aster 30 : l\'accélérateur l\'éjecte de sa cellule Sylver, le propulse à plusieurs fois la vitesse du son puis se détache ; la flèche vire vers la menace. Pas de missile de croisière à bord : seules les FREMM anti-sous-marines en emportent', 'Caïman Marine : pales repliées automatiquement, dépliées avant le décollage ; à l\'appontage, son harpon s\'accroche à la grille de la plateforme · d\'après des photos · disposition simplifiée des superstructures'],
  },
  fremm: {
    titre: 'Frégate multi-missions (FREMM)',
    lignes: ['142 m · 20 m de large · environ 6 000 t · huit en service, de l\'Aquitaine (2012) à la Lorraine (2022) · construites à Lorient par Naval Group', 'Mât intégré et radar Herakles (Thales) · 32 cellules Sylver : 16 A70 pour le missile de croisière naval, 16 A43 pour l\'Aster 15 · Exocet MM40 · canon de 76 mm', 'Missile de croisière naval (MBDA) : environ 6,3 m et 1,4 t, portée d\'environ 1 000 km ; un accélérateur le sort de sa cellule et le bascule à l\'horizontale, puis il se détache ; ailes et entrée d\'air se déploient, un turboréacteur prend le relais pour un vol à très basse altitude', 'Premier tir au combat le 14 avril 2018 (opération Hamilton, Syrie) : la Languedoc en tire trois ; l\'Aquitaine et l\'Auvergne n\'ont pas pu tirer les leurs', 'Six anti-sous-marines (sonar remorqué, Caïman Marine) et deux à défense aérienne renforcée (Alsace, Lorraine), sans missile de croisière', 'Caïman Marine : pales repliées automatiquement, dépliées avant le décollage ; harpon accroché à la grille de la plateforme · d\'après un plan trois vues · numéro de coque de l\'Aquitaine (D650) · sources : ministère des Armées, Naval Technology, Seaforces'],
  },
  brf: {
    titre: 'Ravitailleur de forces (BRF, classe Jacques Chevallier)',
    lignes: ['194 m · environ 31 000 t · conception dérivée du Vulcano italien (Fincantieri), construction à Saint-Nazaire', 'Quatre portiques pour ravitailler deux navires à la fois en route : gazole, carburéacteur, eau, munitions, vivres', 'Jacques Chevallier (2023), Jacques Stosskopf (service actif en mai 2026), Émile Bertin (attendu en 2027), Gustave Zédé (vers 2032)', 'D\'après une photo et une image de synthèse'],
  },
  groupeAeronaval: {
    titre: 'Groupe aéronaval',
    lignes: ['Un porte-avions et son groupe aérien (Rafale Marine, avions de guet, hélicoptères), escorté d\'une frégate de défense aérienne, de frégates anti-sous-marines, d\'un sous-marin nucléaire d\'attaque et d\'un ravitailleur', 'Le président de la République, chef des armées, décide de son déploiement ; il peut tenir un théâtre pendant quatre à cinq mois', 'Composition tirée de votre partie : porte-avions en service et bâtiments d\'escorte disponibles · avec deux porte-avions, deux groupes', 'Un A321 MPA, futur avion de patrouille maritime de la Marine, surveille les abords du groupe en orbite large (sous-marins, navires suspects)', 'Défense aérienne : en cas de raid (bouton « Raid aérien ennemi »), la frégate de défense aérienne tire ses Aster 30 et un Rafale de la patrouille un Meteor ; un missile peut manquer sa cible et appeler un second tir. Vue « Combat aérien » pour suivre l\'interception', 'Frappe dans la profondeur : les FREMM tirent leurs missiles de croisière naval (environ 1 000 km) ; le porte-hélicoptères fait décoller Tigre et Caïman Marine et met à l\'eau ses engins de débarquement', 'Tous les navires à la même échelle ; distances resserrées (en réalité plusieurs kilomètres entre les bâtiments), avions, missiles et fumées agrandis pour rester visibles ; chasseurs adverses génériques, scénario de jeu'],
  },
  gtia: {
    titre: 'Groupement tactique interarmes (GTIA)',
    lignes: ['Environ un millier de soldats réunis pour une mission : infanterie sur Griffon, Jaguar de reconnaissance et de combat, artillerie Caesar, génie et soutien', 'En mission : les Jaguar en tête, les Griffon et leurs sections au centre, les Caesar en batterie à l\'arrière, un Tigre en appui', 'En métropole : les engins alignés en garnison ; livrée sable pour le désert, camouflage centre-Europe ailleurs', 'Engins à la même échelle, distances resserrées, effectifs réduits à quelques véhicules pour rester lisible'],
  },
  forcesSpeciales: {
    titre: 'Détachement des forces spéciales',
    lignes: ['Commandement des opérations spéciales (COS) : commandos des trois armées et leurs hélicoptères (4e régiment d\'hélicoptères des forces spéciales, escadron « Pyrénées »)', 'Scène type : un Caïman dépose des commandos en corde lisse sur le toit de l\'objectif, un Caracal posé débarque le groupe d\'assaut, un Tigre assure l\'appui feu', 'Véhicules légers armés pour l\'approche et le recueil', 'Scénario et décor imaginaires ; engins à la même échelle, distances resserrées'],
  },
  policeDuCielMirage: {
    titre: 'Police du ciel en Estonie : Mirage 2000-5F à Ämari',
    lignes: ['Les pays baltes n\'ont pas d\'aviation de chasse : les alliés de l\'OTAN y assurent la police du ciel depuis Šiauliai (Lituanie) et Ämari (Estonie)', 'La France a déployé quatre Mirage 2000-5F et une centaine d\'aviateurs à Ämari en 2018, en 2020 et du 15 mars au 1er août 2022 ; en février 2024, des Mirage partis de Šiauliai ont intercepté au large de l\'Estonie un Il-78 puis un Il-20 russes', 'Alerte QRA : deux avions armés attendent dans leurs abris bétonnés, prêts à décoller en quelques minutes ; configuration de police du ciel : trois bidons (2 × 1 700 L, 1 × 1 300 L) et quatre missiles MICA', 'D\'après des photos du détachement : roulage en file sur la voie de circulation, balises bleues, forêt de pins et de bouleaux · distances resserrées · sources : OTAN (Allied Air Command), ministère des Armées'],
  },
  interceptionMirage: {
    titre: 'Interception au-dessus de la Baltique : deux Mirage 2000-5F',
    lignes: ['Le leader se place à gauche de l\'appareil intercepté, à vue de son pilote ; l\'ailier reste en retrait, en couverture', 'Les appareils russes interceptés au large des pays baltes sont surtout des avions de renseignement (Il-20), des ravitailleurs (Il-78), des transports (An-12, An-72) et des chasseurs d\'escorte (Su-30SM)', 'Battre des ailes signifie « suivez-moi » (signaux internationaux d\'interception de l\'OACI)', 'Mirage 2000-5F en configuration de police du ciel : trois bidons, quatre MICA · appareil intercepté de forme générique, distances resserrées'],
  },
  policeDuCiel: {
    titre: 'Police du ciel : deux Rafale en interception',
    lignes: ['Posture permanente de sûreté aérienne : des chasseurs armés décollent en quelques minutes pour identifier tout aéronef suspect', 'Le leader se place à gauche de l\'appareil intercepté, à vue de son pilote ; l\'ailier reste en retrait, en couverture', 'Battre des ailes signifie « suivez-moi » (signaux internationaux d\'interception de l\'OACI)', 'Dans les pays baltes, qui n\'ont pas d\'aviation de chasse, les alliés de l\'OTAN se relaient à Šiauliai · aéronef intercepté générique, distances resserrées'],
  },
  ravitaillement: {
    titre: 'Ravitaillement en vol : A330 Phénix et Rafale',
    lignes: ['L\'A330 Phénix transporte jusqu\'à 111 tonnes de carburant : il allonge le rayon d\'action des chasseurs et des raids nucléaires', 'Deux nacelles sous les ailes déroulent chacune un tuyau terminé par un panier ; le Rafale y engage sa perche', 'Une perche rigide centrale sert aux avions à réceptacle (F-16, F-35A, avions radar)', 'Avions à la même échelle ; l\'avion radar du détachement n\'est pas modélisé'],
  },
  monge: {
    titre: 'Bâtiment d\'essais et de mesures Monge (A601)',
    lignes: ['Environ 225 m · en service depuis 1992 · équipage mixte Marine nationale et DGA', 'Radars de trajectographie, antennes de télémesure et moyens optiques : il suit les tirs d\'essai du missile M51 et des lancements spatiaux', 'Unique en Europe : la France valide seule ses missiles · plateforme hélicoptère en porte-à-faux à la poupe', 'D\'après une photo · antennes et radômes simplifiés'],
  },
  a321mpa: {
    titre: 'Airbus A321 MPA : futur avion de patrouille maritime',
    lignes: ['Version militaire de l\'A321XLR proposée pour remplacer les 18 Atlantique 2 de la Marine nationale : 44,51 m de long, 35,80 m d\'envergure (A321neo)', 'Airbus retenu en 2025 face à une offre de Dassault dérivée du Falcon 10X ; Thales fournit les capteurs (radar, détection, détecteur d\'anomalie magnétique)', 'Programme suspendu en novembre 2026 faute d\'accord sur le prix : la presse évoque 10 à 12 Md€ pour douze avions', 'D\'après la maquette d\'Euronaval et une image d\'Airbus · soute, lance-bouées, tourelle optronique et radar ventral placés à titre indicatif (non publiés)'],
  },
  escadronLeclerc: {
    titre: 'Escadron de chars Leclerc',
    lignes: ['Treize chars Leclerc et leurs dépanneurs, environ 150 militaires : quatre chars montrés ici', 'En mission : en ligne face à l\'objectif, tourelles en chasse ; le canon de 120 mm tire en marche, à plus de 2 km (distances resserrées ici)', 'Un escadron sert en Roumanie depuis novembre 2022 (mission Aigle) ; des Leclerc ont servi en Estonie (2017) et au Sud-Liban (2006, FINUL)', 'Livrée selon le terrain : camouflage centre-Europe sur le flanc est, sable au Levant et au désert · en métropole, alignés devant le hangar du régiment'],
  },
  dissuasion: {
    titre: 'Dissuasion océanique : patrouille et tir d\'essai du M51',
    lignes: ['Un SNLE en patrouille, indétectable, en permanence depuis 1972 : 16 missiles M51 de plusieurs milliers de kilomètres de portée', 'Sa sortie et sa patrouille sont protégées : sous-marin nucléaire d\'attaque, frégates anti-sous-marines et leurs hélicoptères, avions de patrouille maritime', 'Tir d\'essai : le missile est éjecté à froid, sort de l\'eau, puis son premier étage s\'allume ; le Monge suit sa trajectoire jusqu\'à la retombée en Atlantique Nord', 'Le 6 octobre 2026, Le Vigilant a tiré pour la première fois un M51.3 en plongée, au large du Finistère · navires à la même échelle, distances resserrées, missile agrandi'],
  },
  leclerc: {
    titre: 'Char Leclerc rénové (XLR)',
    lignes: ['Char de combat de l\'armée de Terre, en service depuis 1992 · 9,87 m canon compris · 3,71 m de large · environ 57 t', 'Canon de 120 mm à chargement automatique : trois hommes d\'équipage au lieu de quatre · 72 km/h sur route', 'Rénovation XLR : intégration au combat collaboratif SCORPION, protection renforcée, tourelleau téléopéré ; 160 chars rénovés fin 2030, 200 fin 2035', 'Livrée sable (opérations extérieures) ou camouflage centre-Europe · silhouette fidèle, détails simplifiés'],
  },
  epr: {
    titre: 'EPR de Flamanville 3 (environ 1 600 MW nets)',
    lignes: [
      'Couplé au réseau le 21 décembre 2024, à 100 % de sa puissance le 14 décembre 2025 : 1 669 MW bruts, le plus puissant réacteur de France (EDF)',
      'Bâtiment réacteur d\'environ 54 m de diamètre et 60 m de haut (Bouygues Construction) ; double enceinte de béton (2,6 m au total), l\'espace entre les deux parois est maintenu en dépression pour piéger d\'éventuelles fuites',
      'Quatre boucles primaires, 241 assemblages de combustible ; quatre bâtiments de sauvegarde indépendants, dont deux, le bâtiment combustible et le bâtiment réacteur protégés contre la chute d\'avion ; récupérateur de corium d\'environ 170 m² sous la cuve (IRSN)',
      'Turbine Arabelle de 1 750 MW (un corps haute et moyenne pression, trois corps basse pression) ; refroidissement par l\'eau de mer, sans tour aéroréfrigérante',
      'Première visite complète depuis le 26 septembre 2026, environ 350 jours : on remplace le couvercle de la cuve (environ 5,75 m de diamètre), dont l\'acier présentait un excès de carbone révélé en 2015',
      'Coût estimé par la Cour des comptes (janvier 2025) : 23,7 milliards d\'euros de 2023, contre 3,3 milliards prévus, avec douze ans de retard',
      'Boutons : vue en coupe, les trois circuits (primaire, secondaire, eau de mer) et le remplacement du couvercle · disposition des bâtiments et intérieur simplifiés, centrales voisines en silhouette',
    ],
  },
  epr2: {
    titre: 'EPR2 : la paire de réacteurs du nouveau programme nucléaire',
    lignes: [
      'Six réacteurs de 1 670 MW, construits par paires à Penly, Gravelines et Bugey ; huit autres en option',
      'Plus simple à construire que l\'EPR : enceinte à paroi unique doublée d\'une peau métallique, trois trains de sauvegarde au lieu de quatre, maintenance des circuits seulement à l\'arrêt (avis ASN-IRSN de 2025)',
      'Penly : travaux préparatoires depuis 2024, premier béton nucléaire visé en mars 2029, mise en service vers 2038, puis un réacteur tous les 12 à 18 mois (EDF)',
      'Devis de 72,8 milliards d\'euros de 2020 pour les six ; coût de production visé de 65 à 70 €/MWh',
      'Bouton « Étape suivante du chantier » : terrassement, radier, murs, levage du dôme, équipements, mise en service · dans une partie, le chantier montré suit celui de votre partie',
      'Plans détaillés non publics : on reprend la disposition de l\'EPR avec les différences connues',
    ],
  },
};

const VUES = {
  rafale: { '3/4': [-13, 4.5, 15], Profil: [0, 1.2, 21], Dessus: [0, 27, 0.01], Face: [-20, 1.6, 0.01], Arrière: [13, 6, 15] },
  snle: { '3/4': [11, 6.5, 13], Profil: [0, 1.5, 19], Dessus: [0, 21, 0.01], Face: [-18, 2, 0.01] },
  snle3g: { '3/4': [-12, 8, -14], Profil: [0, 1.5, 20], Dessus: [0, 22, 0.01], Face: [-19, 2, 0.01], Arrière: [12, 6.5, 14] },
  porteAvions: { '3/4': [-11, 7.5, -13], Profil: [0, 2.5, -21], Dessus: [0, 24, -0.01], Face: [-20, 4, -0.01] },
  charlesDeGaulle: { '3/4': [-10, 7, -12], Profil: [0, 2.3, -19], Dessus: [0, 21, -0.01], Face: [-18, 3.5, -0.01] },
  groupeAeronaval: { '3/4': [-12, 8, 13], Dessus: [0, 24, 0.01], Profil: [0, 2.5, 21], 'Côté tribord': [0, 2.5, -21], Face: [-21, 3.5, 0.01], 'Combat aérien': [-3, 4.5, 8, -13, 3.2, -13] },
  gtia: { '3/4': [-14, 7, 15], 'De l\'avant': [-22, 4, 4], Dessus: [0, 26, 0.01], Profil: [0, 3, 22], Arrière: [16, 6, -13] },
  forcesSpeciales: { '3/4': [-12, 8, 15], 'Toit': [-7, 5, 8], Dessus: [0, 25, 0.01], 'Côté Caracal': [15, 4, 15], Profil: [0, 3, 22] },
  policeDuCiel: { '3/4': [-12, 5, 15], 'Leader': [-9, 2.5, 13], Dessus: [0, 24, 0.01], 'Sous l\'appareil': [-8, -5, 12], Arrière: [15, 5, 10] },
  interceptionMirage: { '3/4': [-12, 5, 15], 'Leader': [-9, 2.5, 13], Dessus: [0, 24, 0.01], 'Sous l\'appareil': [-8, -5, 12], Arrière: [15, 5, 10] },
  policeDuCielMirage: { '3/4': [-14, 9, -22], 'Roulage (photo)': [-7.5, 1.0, -1.6], 'Abris d\'alerte': [-4, 4.5, -7], Dessus: [0, 44, 0.01], 'Bout de piste': [-40, 3, -8.4] },
  ravitaillement: { '3/4': [-12, 5, 16], 'Au contact': [12, 1.5, 12], Dessus: [0, 25, 0.01], 'Dessous': [-6, -6, 14], Arrière: [18, 4, 0.01] },
  sna: { '3/4': [-11, 6.5, -13], Profil: [0, 1.2, 18], Dessus: [0, 20, 0.01], Face: [-18, 1.6, 0.01], Arrière: [11, 5.5, 13] },
  pha: { '3/4': [-10, 6.5, 12], 'Côté île': [0, 2.3, -19], Profil: [0, 2.3, 19], Dessus: [0, 21, 0.01], Face: [-18, 3.5, 0.01], 'Radier (arrière)': [11.6, 1.3, 3.8, 6.2, 0.5, 0], 'Assaut amphibie': [-2, 8, 17, 16, 0, -1] },
  fda: { '3/4': [-10, 5.5, 12], Profil: [0, 2, 19], Dessus: [0, 21, 0.01], Face: [-18, 3, 0.01], Arrière: [11, 5.5, 12], 'Plateforme (Caïman)': [10, 3.6, 7], 'Tir de missile': [-11, 4, 11, -4, 3.4, 0] },
  fremm: { '3/4': [-10, 5.5, 12], Profil: [0, 2, 19], Dessus: [0, 21, 0.01], Face: [-18, 3, 0.01], Arrière: [11, 5.5, 12], 'Plateforme (Caïman)': [10, 3.4, 7], 'Tir de missile': [-10, 4, 11, -3, 3.4, 0] },
  brf: { '3/4': [-10, 6, 12], Profil: [0, 2, 19], Dessus: [0, 21, 0.01], Face: [-18, 3, 0.01], Arrière: [11, 6, 12] },
  monge: { '3/4': [-10, 6, 12], Profil: [0, 2, 19], Dessus: [0, 21, 0.01], Face: [-18, 3, 0.01], Arrière: [11, 6, -12] },
  leclerc: { '3/4': [-11, 5.5, 13], Profil: [0, 1, 18], Dessus: [0, 21, 0.01], Face: [-18, 1.5, 0.01] },
  escadronLeclerc: { '3/4': [-14, 6.5, 15], 'Ligne de chars': [-22, 3, 4], Dessus: [0, 26, 0.01], Profil: [0, 3, 22], Arrière: [15, 6, -13] },
  dissuasion: { '3/4': [-15, 7, 16], 'Tir (vue large)': [-24, 9, 26], 'Au ras de l\'eau': [-17, 1.4, 9], Dessus: [0, 27, 0.01], 'Côté Monge': [19, 6, -4] },
  f35a: { '3/4': [-13, 2.5, 14], Face: [-20, 0.3, 0.01], Profil: [0, 0.3, 20], Dessus: [0, 26, 0.01], Dessous: [0.01, -14, 6], Arrière: [13, 4.5, 14], 'Au roulage': [-15, 0.2, -9.5] },
  f35b: { '3/4': [-13, 2.5, 14], Face: [-20, 0.3, 0.01], Profil: [0, 0.3, 20], Dessus: [0, 26, 0.01], Dessous: [0.01, -14, 6], Arrière: [13, 4.5, 14], 'Au roulage': [-15, 0.2, -9.5] },
  f35c: { '3/4': [-13, 2.5, 15], Face: [-21, 0.3, 0.01], Profil: [0, 0.3, 21], Dessus: [0, 28, 0.01], Dessous: [0.01, -15, 6], Arrière: [13, 4.5, 15], 'Au roulage': [-15, 0.2, -9.5] },
  mirage2000: { '3/4': [-13.5, 0.4, 13.5], Profil: [0, -0.2, 20], Dessus: [0, 26, 0.01], Dessous: [0.01, -14, 6], Face: [-19, 0.4, 0.01], Haut: [-13, 4, 15], Arrière: [13, 5.5, 14] },
  a321mpa: { '3/4': [-13, 5, 15], 'Maquette (Euronaval)': [8, 6, -15], Profil: [0, 1, 22], Dessus: [0, 26, 0.01], Dessous: [3, -16, 8], Face: [-21, 1, 0.01] },
  phenix: { '3/4': [-17, 7, 19], Profil: [0, 1.5, 27], 'Côté droit': [0, 1.5, -27], Dessus: [0, 32, 0.01], Dessous: [0.01, -26, 8], Face: [-27, 2, 0.01], Arrière: [18, 6, 18] },
  caiman: { '3/4': [-13, 5, 15], Profil: [0, 2, 20], Dessus: [0, 24, 0.01], Face: [-20, 2.5, 0.01], Arrière: [14, 6, 14] },
  caimanFS: { '3/4': [-13, 5, 15], Profil: [0, 2, 20], Dessus: [0, 24, 0.01], Face: [-20, 2.5, 0.01], Arrière: [14, 6, 14] },
  caimanMarine: { '3/4': [-13, 2, 15], Profil: [0, 1.2, 20], 'Côté droit': [0, 1.2, -20], Dessous: [0.01, -14, 6], Face: [-20, 1.5, 0.01], Arrière: [14, 6, 14] },
  tigre: { '3/4': [-12, 3.5, 13], 'Côté droit': [0, 1.2, -19], Profil: [0, 1.2, 19], Dessus: [0, 23, 0.01], Face: [-19, 1.2, 0.01], 'Avant droit': [-13, 1.0, -10], Arrière: [13, 5, 13] },
  puma: { '3/4': [-12, 5, 14], Profil: [0, 2, 19], Dessus: [0, 22, 0.01], Face: [-19, 2.5, 0.01], Arrière: [13, 6, 13] },
  caracal: { '3/4': [-13, 5, 15], Profil: [0, 2, 20], Dessus: [0, 24, 0.01], Face: [-20, 2.5, 0.01], Arrière: [14, 6, 14] },
  caesar: { '3/4': [-12, 6, 13], Profil: [0, 1.5, 19], Dessus: [0, 22, 0.01], Face: [-19, 2, 0.01] },
  griffon: { '3/4': [-11, 5.5, 13], Profil: [0, 1.2, 18], Dessus: [0, 21, 0.01], Face: [-18, 1.8, 0.01] },
  jaguar: { '3/4': [-11, 5.5, 13], Profil: [0, 1.2, 18], Dessus: [0, 21, 0.01], Face: [-18, 1.8, 0.01] },
  patroller: { '3/4': [-11, 6, 14], Profil: [0, 0.5, 20], Dessus: [0, 23, 0.01], Face: [-20, 1, 0.01] },
  satellite: { '3/4': [-10, 5, 12], Profil: [0, 0.5, 17], Dessus: [0, 18, 0.01], Face: [-17, 0.5, 0.01] },
  elysee: { '3/4': [-11, 9, 15], Face: [0, 5, 20], Dessus: [0, 24, 0.01], Jardin: [0, 6, -20] },
  matignon: { '3/4': [-11, 9, 15], Face: [0, 5, 20], Dessus: [0, 26, 0.01], Jardin: [0, 7, -22] },
  assemblee: { '3/4': [-11, 8, 15], Face: [0, 4, 20], Dessus: [0, 24, 0.01], Côté: [-20, 6, 2] },
  senat: { '3/4': [-11, 8, 15], Face: [0, 4.5, 20], Dessus: [0, 25, 0.01], Cour: [0, 7, -20] },
  hemicycleAN: { Tribunes: [0, 9, -15], Perchoir: [0, 12.5, 12], Dessus: [0, 21, 0.01], Côté: [-17, 8, 3] },
  hemicycleSenat: { Tribunes: [0, 9, -15], Perchoir: [0, 12.5, 12], Dessus: [0, 21, 0.01], Côté: [-17, 8, 3] },
  epr: { '3/4': [-16, 9, 18, 0, -0.8, 2], Intérieur: [-5.8, 1.9, 1.4, 0, -0.25, 0], 'Depuis la mer': [5, 3.2, 27, 0, -0.9, 2.5], 'Salle des machines': [-6.5, 1.2, 7.5, 0, -0.9, 5.7], Dessus: [0, 26, 0.01, 0, -1.6, 3] },
  epr2: { '3/4': [-17, 10, 20, 0, -0.8, 2], Intérieur: [-11.3, 0.9, 1.6, -5.25, -0.2, 0], Chantier: [-15, 6, 10, -5.25, -0.6, 0.5], 'Depuis la mer': [4, 3.4, 28, 0, -0.9, 3], Dessus: [0, 30, 0.01, 0, -1.6, 2] },
};
/** Recule la caméra sur les écrans étroits (téléphone en portrait) pour que l'appareil tienne dans le cadre. */
const recul = (aspect) => Math.max(1, 1.45 / Math.max(0.5, aspect));
/** Fichiers de modèles chargés à la demande (un par famille, pour ne télécharger que le nécessaire). */
const MODULES = {
  modeles: () => import('./modeles.js'),
  materiels: () => import('./materiels.js'),
  palais: () => import('./palais.js'),
  avions: () => import('./avions.js'),
  aeronefs: () => import('./aeronefs.js'),
  marine: () => import('./marine.js'),
  f35: () => import('./f35.js'),
  tigre: () => import('./tigre.js'),
  unites: () => import('./unites.js'),
  nucleaire: () => import('./nucleaire.js'),
};
const CONSTRUCTEURS = {
  rafale: ['modeles', 'construireRafale'], snle: ['modeles', 'construireSnle'], snle3g: ['modeles', 'construireSnle3G'],
  porteAvions: ['modeles', 'construirePorteAvions'], charlesDeGaulle: ['modeles', 'construireCharlesDeGaulle'], leclerc: ['modeles', 'construireLeclerc'],
  mirage2000: ['avions', 'construireMirage2000'], f35a: ['f35', 'construireF35'], f35b: ['f35', 'construireF35'], f35c: ['f35', 'construireF35'], phenix: ['aeronefs', 'construirePhenix'], a321mpa: ['aeronefs', 'construireA321Mpa'],
  caiman: ['aeronefs', 'construireCaiman'], caimanFS: ['aeronefs', 'construireCaiman'], caimanMarine: ['aeronefs', 'construireCaiman'], tigre: ['tigre', 'construireTigre'], puma: ['aeronefs', 'construirePuma'], caracal: ['aeronefs', 'construireCaracal'], caesar: ['materiels', 'construireCaesar'], griffon: ['materiels', 'construireGriffon'], jaguar: ['materiels', 'construireJaguar'],
  patroller: ['materiels', 'construirePatroller'], satellite: ['materiels', 'construireSatellite'],
  groupeAeronaval: ['marine', 'construireGroupeAeronaval'],
  gtia: ['unites', 'construireGtia'], forcesSpeciales: ['unites', 'construireForcesSpeciales'], policeDuCiel: ['unites', 'construirePoliceDuCiel'], policeDuCielMirage: ['unites', 'construirePoliceDuCielMirage'], interceptionMirage: ['unites', 'construireInterceptionMirage'], ravitaillement: ['unites', 'construireRavitaillement'],
  escadronLeclerc: ['unites', 'construireEscadronLeclerc'], dissuasion: ['marine', 'construireDissuasion'],
  sna: ['marine', 'construireSna'], pha: ['marine', 'construirePha'], fda: ['marine', 'construireFda'], fremm: ['marine', 'construireFremm'], brf: ['marine', 'construireBrf'], monge: ['marine', 'construireMonge'],
  elysee: ['palais', 'construireElysee'], matignon: ['palais', 'construireMatignon'], assemblee: ['palais', 'construireAssemblee'], senat: ['palais', 'construireSenat'],
  hemicycleAN: ['palais', 'construireHemicycle'], hemicycleSenat: ['palais', 'construireHemicycle'],
  epr: ['nucleaire', 'construireEPR'], epr2: ['nucleaire', 'construireEPR'],
};
/** Modèles posés sur leur propre sol (palais, hémicycles) et modèles dans l'espace. */
const TERRAIN = new Set(['elysee', 'matignon', 'assemblee', 'senat', 'hemicycleAN', 'hemicycleSenat', 'epr', 'epr2']);
/** Sous-marins (lumière sous-marine) et navires de surface (mer, horizon). */
const SOUS = new Set(['snle', 'snle3g', 'sna']);
const NAVIRES = new Set(['porteAvions', 'charlesDeGaulle', 'pha', 'fda', 'fremm', 'brf', 'monge', 'groupeAeronaval', 'dissuasion']);
const ESPACE = new Set(['satellite']);
/** Rendu réaliste : catégories pour les joints de panneaux et l'usure des surfaces (pas en mètres). */
const AIR = new Set(['rafale', 'mirage2000', 'f35a', 'f35b', 'f35c', 'phenix', 'a321mpa', 'caiman', 'caimanFS', 'caimanMarine', 'tigre', 'puma', 'caracal', 'patroller', 'satellite', 'policeDuCiel', 'policeDuCielMirage', 'interceptionMirage', 'ravitaillement']);
const TERRE = new Set(['leclerc', 'griffon', 'jaguar', 'caesar', 'gtia', 'forcesSpeciales', 'escadronLeclerc']);
const DETAILS = { air: { pas: 1.3, joints: 0.1, usure: 0.05 }, mer: { pas: 2.4, joints: 0.07, usure: 0.07 }, terre: { pas: 0, joints: 0, usure: 0.09 } };
/** Véhicules terrestres seuls : posés sur un disque de terrain. */
const VEHICULES = new Set(['leclerc', 'griffon', 'jaguar', 'caesar']);
/** Lieux clos et espace : éclairage de studio plutôt que de ciel. */
const INTERIEUR = new Set(['hemicycleAN', 'hemicycleSenat', 'satellite']);
/** Rayon de l'occlusion ambiante (unités de scène) : plus petit dans les scènes où les engins sont petits. */
const RAYON_AO = { groupeAeronaval: 0.1, dissuasion: 0.14, gtia: 0.22, forcesSpeciales: 0.22, escadronLeclerc: 0.25, policeDuCiel: 0.3, policeDuCielMirage: 0.3, interceptionMirage: 0.3, ravitaillement: 0.3, epr: 0.15, epr2: 0.15 };
/** Qualité du rendu, mémorisée sur l'appareil : « réaliste » (occlusion ambiante) ou « rapide ». */
const lireQualite = () => { try { return localStorage.getItem('rendu3d') !== 'rapide'; } catch { return true; } };
const ecrireQualite = (realiste) => { try { localStorage.setItem('rendu3d', realiste ? 'realiste' : 'rapide'); } catch { /* stockage indisponible */ } };

/**
 * Visionneuse 3D interactive (three.js, chargé à la demande) : rotation au
 * doigt ou à la souris, vues prédéfinies, légendes, photo à partager ; options
 * propres à chaque modèle (biplace et train du Rafale, trappes et tir d'essai
 * des SNLE, catapultage depuis le porte-avions).
 */
export default function Visionneuse3D({ modele = 'rafale', hauteur = 360, donnees = null, nomsVues = null }) {
  const conteneur = useRef(null);
  const legendesRef = useRef(null);
  const hudRef = useRef(null); // messages de la scène (affichage tête haute)
  const api = useRef({});
  const [etat, setEtat] = useState('chargement'); // 'chargement' | 'pret' | 'indisponible' | 'absent'
  const [noms, setNoms] = useState([]);
  const [rotation, setRotation] = useState(true);
  const [legendes, setLegendes] = useState(false);
  const [trappes, setTrappes] = useState(false);
  const [biplace, setBiplace] = useState(false);
  const [train, setTrain] = useState(false);
  const [tourelle, setTourelle] = useState(false);
  const [livree, setLivree] = useState('sable');
  const [commandes, setCommandes] = useState([]);
  const [etats, setEtats] = useState({});
  const [message, setMessage] = useState(null);
  const [realiste, setRealiste] = useState(lireQualite);
  const sous = SOUS.has(modele);
  const navire = NAVIRES.has(modele);
  const snle = modele === 'snle' || modele === 'snle3g';
  const catapulte = modele === 'porteAvions' || modele === 'charlesDeGaulle';
  const terrain = TERRAIN.has(modele);
  const espace = ESPACE.has(modele);
  const cleDonnees = donnees ? JSON.stringify(donnees) : '';

  useEffect(() => {
    let annule = false;
    let nettoyer = () => {};
    (async () => {
      try {
        const c = document.createElement('canvas');
        if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('WebGL');
      } catch { setEtat('indisponible'); return; }
      const [THREE, { OrbitControls }, { RoomEnvironment }, modeles, rendu] = await Promise.all([
        import('three'),
        import('three/examples/jsm/controls/OrbitControls.js'),
        import('three/examples/jsm/environments/RoomEnvironment.js'),
        MODULES[CONSTRUCTEURS[modele][0]](),
        import('./rendu.js'),
      ]);
      const R = await rendu.chargerRendu();
      if (annule || !conteneur.current) return;
      const el = conteneur.current;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = INTERIEUR.has(modele) ? 1.05 : 1.15;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      // Lumière d'ambiance et reflets : un ciel d'extérieur (soleil dans l'axe de la lumière principale),
      // un studio pour les lieux clos et l'espace
      const directionSoleil = new THREE.Vector3(6, 14, 8);
      let environnement = null;
      if (INTERIEUR.has(modele)) scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      else {
        environnement = rendu.environnementCiel(THREE, renderer, directionSoleil, navire || sous ? { sol: 0x4a6a86 } : {});
        scene.environment = environnement.texture;
        scene.environmentIntensity = 1.7;
      }
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, terrain ? 400 : 600);
      if (sous) scene.fog = new THREE.Fog(0x0d2a48, 18, 60);
      if (navire) scene.fog = new THREE.Fog(0xc9dcec, 120, 420);
      if (terrain) scene.fog = new THREE.Fog(0xdfe6ee, 38, 110);

      scene.add(new THREE.HemisphereLight(sous ? 0x9fc6ff : 0xeaf2ff, sous ? 0x0a1a2c : espace ? 0x10141c : 0x6b6f75, sous ? 1.0 : espace ? 0.35 : INTERIEUR.has(modele) ? 0.75 : 0.5));
      const soleil = new THREE.DirectionalLight(0xfff6e8, sous ? 1.5 : espace ? 3 : 2.5);
      soleil.position.copy(directionSoleil);
      soleil.castShadow = true;
      soleil.shadow.mapSize.set(2048, 2048);
      soleil.shadow.bias = -0.0004;
      soleil.shadow.normalBias = 0.025;
      const borne = navire ? 14 : terrain ? 16 : 12;
      Object.assign(soleil.shadow.camera, { left: -borne, right: borne, top: borne, bottom: -borne, near: 1, far: 60 });
      scene.add(soleil);
      const contre = new THREE.DirectionalLight(0xbfd4ff, 0.6);
      contre.position.set(-8, 4, -10);
      scene.add(contre);

      const objet = modeles[CONSTRUCTEURS[modele][1]](THREE, { modele, donnees });
      scene.add(objet);
      // Scènes composées (unités en mission) : sol ou ciel propres, brume à leur couleur
      const solPropre = !!objet.userData.sol, ciel = !!objet.userData.ciel;
      if (objet.userData.brume) scene.fog = new THREE.Fog(...objet.userData.brume);
      // Rendu réaliste : mer animée, joints de panneaux et usure selon la famille de matériel
      const mer = rendu.oceaniser(THREE, objet, { reflets: environnement?.texture ?? null });
      const famille = AIR.has(modele) ? 'air' : TERRE.has(modele) ? 'terre' : navire ? 'mer' : null;
      if (famille) rendu.detailler(THREE, objet, DETAILS[famille]);
      if (VEHICULES.has(modele)) {
        // Véhicule terrestre : posé sur un disque de terrain qui se fond dans le fond
        scene.add(rendu.plateauSol(THREE, 15, -2.2));
      } else if (!navire && !terrain && !espace && !solPropre && !ciel) {
        // Ombre portée douce sous l'appareil (sol invisible)
        const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: sous ? 0.25 : 0.18 }));
        sol.rotation.x = -Math.PI / 2;
        sol.position.y = sous ? -1.6 : -2.2;
        sol.receiveShadow = true;
        scene.add(sol);
      }

      const controles = new OrbitControls(camera, renderer.domElement);
      controles.enableDamping = true;
      controles.enablePan = false;
      controles.minDistance = 6;
      controles.maxDistance = 60;
      controles.autoRotate = true;
      controles.autoRotateSpeed = 0.9;
      if (navire || terrain || solPropre) controles.maxPolarAngle = Math.PI / 2 - 0.06; // ne pas passer sous la mer ni sous le sol
      if (terrain || solPropre) controles.maxDistance = 45;
      const hauteurCible = sous ? 0.3 : solPropre ? 1.2 : 0.2;
      const mouvementReduit = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      controles.target.set(0, hauteurCible, 0);
      // Une vue est [x, y, z] (caméra, visant le centre du modèle) ou [x, y, z, cx, cy, cz] (caméra et
      // point visé) ; sur un écran étroit, la caméra recule depuis le point visé
      const placer = (nom) => {
        const k = recul(camera.aspect);
        const [x, y, z, cx = 0, cy = hauteurCible, cz = 0] = VUES[modele][nom];
        controles.target.set(cx, cy, cz);
        camera.position.set(cx + (x - cx) * k, cy + (y - cy) * k, cz + (z - cz) * k);
        controles.update();
      };
      // Chaîne de rendu réaliste (occlusion ambiante), créée à la demande
      let compo = null;
      const creerCompo = () => {
        const l = el.clientWidth || 600;
        compo = rendu.creerComposition(THREE, R, renderer, scene, camera, { largeur: l, hauteur, rayon: RAYON_AO[modele] ?? 0.45 });
      };
      const taille = () => {
        const l = el.clientWidth || 600;
        renderer.setSize(l, hauteur);
        camera.aspect = l / hauteur;
        camera.updateProjectionMatrix();
        compo?.taille(l, hauteur);
      };
      taille();
      if (lireQualite()) creerCompo();
      placer(Object.keys(VUES[modele])[0]);
      const ro = new ResizeObserver(taille);
      ro.observe(el);

      // Animations : trappes et missile (SNLE), catapultage (porte-avions), légendes
      const trappesObj = objet.userData.trappes ?? [];
      const missile = objet.userData.missile;
      const cat = objet.userData.catapulte;
      let tir = null;
      let lancement = null;
      const v = new THREE.Vector3();
      let boucle = 0;
      let visible = true;
      let tPrecedent = 0, cumul = 0, images = 0, echauffement = 0, surveiller = true;
      const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; }, { threshold: 0.05 });
      io.observe(el);
      const animer = (t) => {
        boucle = requestAnimationFrame(animer);
        if (!visible) return;
        const cible = api.current.trappes ? 1.75 : 0;
        for (const tr of trappesObj) {
          tr.userData.angle += (cible - tr.userData.angle) * 0.08;
          tr.rotation.x = tr.userData.cote * tr.userData.angle;
        }
        if (missile) {
          if (api.current.tir && !tir) { tir = t; missile.visible = true; api.current.tir = false; }
          if (tir) {
            const d = (t - tir) / 1000;
            missile.position.y = objet.userData.dessusDos - 1.2 + d * d * 1.6;
            if (d > 4.5) { tir = null; missile.visible = false; missile.position.y = objet.userData.dessusDos - 1.2; }
          }
        }
        if (cat) {
          // Catapulte électromagnétique : environ 3,8 g pendant 2,2 s, puis montée
          if (api.current.lancer && !lancement) { lancement = t; api.current.lancer = false; }
          if (lancement) {
            const d = (t - lancement) / 1000;
            const a = 37, tc = 2.2;
            const av = cat.avion;
            if (d < tc) { av.position.x = cat.x0 - 0.5 * a * d * d; av.position.y = cat.y0; av.rotation.z = 0; }
            else {
              const u = d - tc;
              av.position.x = cat.x0 - 0.5 * a * tc * tc - a * tc * u;
              av.position.y = cat.y0 + 6 * u * u + 4 * u;
              av.rotation.z = -Math.min(0.25, u * 0.2);
            }
            if (d > 6) { lancement = null; av.position.set(cat.x0, cat.y0, av.position.z); av.rotation.z = 0; }
          }
        }
        objet.userData.animer?.(t, api.current);
        mer?.animer(t);
        controles.update();
        // Secousse de la caméra (explosions) : décalage aléatoire qui s'amortit, retiré après le rendu
        const secousse = objet.userData.secousse ?? 0;
        let decalage = null;
        if (secousse > 0.01 && !mouvementReduit) {
          decalage = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.16 * secousse);
          camera.position.add(decalage);
          if (secousse > 0.95 && typeof navigator !== 'undefined') navigator.vibrate?.(40);
          objet.userData.secousse = secousse * 0.9;
        }
        if (compo?.actif) {
          compo.rendre();
          // Appareil trop lent pour l'occlusion ambiante (plus de 50 ms par image en moyenne, mesurée sur
          // 45 images ou 3 s, après les premières images qui compilent les shaders) : rendu rapide.
          // Si la personne le réactive elle-même, on respecte son choix.
          if (surveiller) {
            const dt = tPrecedent ? t - tPrecedent : 0;
            tPrecedent = t;
            if (dt > 0 && dt < 1500 && ++echauffement > 10) { cumul += dt; images += 1; }
            if (images >= 8 && (images >= 45 || cumul >= 3000)) {
              if (cumul / images > 50) { compo.actif = false; setRealiste(false); }
              cumul = 0; images = 0;
            }
          }
        } else renderer.render(scene, camera);
        if (decalage) camera.position.sub(decalage);
        // Affichage tête haute : seulement quand le message change
        const hud = objet.userData.hud;
        const texteHud = hud?.texte ?? '';
        const noeudHud = hudRef.current;
        if (noeudHud && noeudHud.dataset.texte !== texteHud) {
          noeudHud.dataset.texte = texteHud;
          noeudHud.textContent = texteHud;
          noeudHud.className = `visionneuse-hud ${hud?.ton ?? ''}`;
          noeudHud.style.display = texteHud ? 'block' : 'none';
          void noeudHud.offsetWidth; // relance l'animation d'apparition
          noeudHud.classList.add('flash');
        }
        const conteneurLegendes = legendesRef.current;
        if (conteneurLegendes) {
          const l = el.clientWidth;
          const placees = []; // légendes étagées : rectangles déjà posés dans cette image
          [...conteneurLegendes.children].forEach((n, i) => {
            const p = objet.userData.legendes[i];
            if (!p) return;
            v.copy(p.point).applyMatrix4(objet.matrixWorld).project(camera);
            // Légende propre à un état de la scène (vue en coupe, étape d'un chantier…) ; « toujours » : visible même sans le bouton Légendes
            const montrer = v.z < 1 && (api.current.legendes || p.toujours) && (p.montrer?.(api.current) ?? true);
            if (n.style.display !== (montrer ? 'block' : 'none')) n.style.display = montrer ? 'block' : 'none';
            const x = (v.x * 0.5 + 0.5) * l;
            let y = (-v.y * 0.5 + 0.5) * hauteur;
            // Scènes chargées (centrale nucléaire) : une légende qui en recouvre une autre, plus prioritaire, glisse en dessous
            if (montrer && objet.userData.legendesEtagees) {
              n.largeur ??= n.offsetWidth;
              n.hauteurLigne ??= n.offsetHeight;
              for (let k = 0; k < 6; k++) {
                const gene = placees.find((r) => x < r.x2 && r.x1 < x + n.largeur && y < r.y2 && r.y1 < y + n.hauteurLigne);
                if (!gene) break;
                y = gene.y2 + 2;
              }
              placees.push({ x1: x, y1: y, x2: x + n.largeur, y2: y + n.hauteurLigne });
            }
            n.style.transform = `translate(${x}px, ${y}px)`;
          });
        }
      };
      boucle = requestAnimationFrame(animer);

      api.current = {
        ...api.current,
        legendes: false,
        rotation: (on) => { controles.autoRotate = on; },
        vue: placer,
        basculer: objet.userData.basculer ?? {},
        photo: () => renderer.domElement.toDataURL('image/png'),
        realiste: (on) => {
          if (on && !compo) creerCompo();
          if (compo) compo.actif = on;
          surveiller = false; // choix explicite : plus de bascule automatique pour cette vue
        },
      };
      for (const c of objet.userData.commandes ?? []) api.current[c.id] = false;
      setNoms(objet.userData.legendes.map((l) => l.texte));
      setCommandes(objet.userData.commandes ?? []);
      setEtats({});
      setEtat('pret');

      nettoyer = () => {
        cancelAnimationFrame(boucle);
        ro.disconnect();
        io.disconnect();
        controles.dispose();
        scene.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.alphaMap?.dispose(); m.dispose(); });
        });
        pmrem.dispose();
        environnement?.dispose();
        compo?.liberer();
        mer?.liberer();
        renderer.dispose();
        renderer.forceContextLoss(); // libère tout de suite le contexte WebGL (les navigateurs en limitent le nombre)
        renderer.domElement.remove();
      };
    })().catch((err) => { if (!annule) setEtat(fichierManquant(err) ? 'absent' : 'indisponible'); });
    return () => { annule = true; nettoyer(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modele, hauteur, sous, navire, cleDonnees]);

  const fiche = FICHES[modele];
  const photo = async () => {
    const url = api.current.photo?.();
    if (!url) return;
    setMessage(await partagerImage(url, `${modele}-chef-de-gouvernement.png`, `${fiche.titre} en 3D, dans le jeu « ${IDENTITE.nom} »`));
  };
  return (
    <figure className={`visionneuse visionneuse-${modele}`}>
      <div className="visionneuse-scene" ref={conteneur} style={{ height: hauteur }}>
        {etat === 'chargement' && <div className="visionneuse-attente">Chargement du modèle 3D…</div>}
        {etat === 'indisponible' && <div className="visionneuse-attente">La 3D n'est pas disponible sur cet appareil (WebGL désactivé).</div>}
        {etat === 'absent' && <div className="visionneuse-attente">Ce modèle n'a pas pu être téléchargé : connexion coupée, ou jeu mis à jour depuis l'ouverture de la page. Rechargez-la ; votre partie est gardée.</div>}
        <div className="visionneuse-hud" ref={hudRef} role="status" aria-live="polite" style={{ display: 'none' }} />
        <div className="visionneuse-legendes" ref={legendesRef} aria-hidden="true">
          {noms.map((t) => <span key={t} className="legende-3d">{t}</span>)}
        </div>
      </div>
      {etat === 'pret' && (
        <div className="visionneuse-commandes">
          {Object.keys(VUES[modele]).map((n) => <button key={n} type="button" className="puce" onClick={() => api.current.vue?.(n)}>{nomsVues?.[n] ?? n}</button>)}
          <button type="button" className={`puce ${rotation ? 'active' : ''}`} aria-pressed={rotation} onClick={() => { api.current.rotation?.(!rotation); setRotation(!rotation); }}>⟳ Rotation</button>
          <button type="button" className={`puce ${legendes ? 'active' : ''}`} aria-pressed={legendes} onClick={() => { api.current.legendes = !legendes; setLegendes(!legendes); }}>Légendes</button>
          {modele === 'rafale' && <button type="button" className={`puce ${biplace ? 'active' : ''}`} aria-pressed={biplace} onClick={() => { api.current.basculer.biplace?.(!biplace); setBiplace(!biplace); }}>{biplace ? 'Biplace (B)' : 'Monoplace (C)'}</button>}
          {modele === 'rafale' && <button type="button" className={`puce ${train ? 'active' : ''}`} aria-pressed={train} onClick={() => { api.current.basculer.train?.(!train); setTrain(!train); }}>{train ? 'Train sorti' : 'Sortir le train'}</button>}
          {snle && <button type="button" className={`puce ${trappes ? 'active' : ''}`} aria-pressed={trappes} onClick={() => { api.current.trappes = !trappes; setTrappes(!trappes); }}>{trappes ? 'Fermer les trappes' : 'Ouvrir les trappes'}</button>}
          {snle && <button type="button" className="puce" disabled={!trappes} onClick={() => { api.current.tir = true; }} title={trappes ? '' : 'Ouvrez d\'abord les trappes'}>🚀 Tir d'essai (simulation)</button>}
          {catapulte && <button type="button" className="puce" onClick={() => { api.current.lancer = true; }}>🛫 Catapulter un Rafale</button>}
          {modele === 'leclerc' && <button type="button" className={`puce ${tourelle ? 'active' : ''}`} aria-pressed={tourelle} onClick={() => { api.current.tourelle = !tourelle; setTourelle(!tourelle); }}>{tourelle ? 'Tourelle en veille' : 'Faire pivoter la tourelle'}</button>}
          {commandes.map((c) => (c.type === 'action'
            ? <button key={c.id} type="button" className="puce" disabled={c.requiert && !etats[c.requiert]} title={c.requiert && !etats[c.requiert] ? c.aide : ''} onClick={() => { api.current[c.id] = true; }}>{c.libelle}</button>
            : <button key={c.id} type="button" className={`puce ${etats[c.id] ? 'active' : ''}`} aria-pressed={!!etats[c.id]} onClick={() => { const v = !etats[c.id]; api.current[c.id] = v; setEtats({ ...etats, [c.id]: v }); }}>{etats[c.id] ? c.actif : c.libelle}</button>))}
          {modele === 'leclerc' && <button type="button" className="puce" onClick={() => { const l = livree === 'sable' ? 'centreEurope' : 'sable'; api.current.livree = l; setLivree(l); }}>{livree === 'sable' ? 'Livrée : sable' : 'Livrée : centre-Europe'}</button>}
          <button type="button" className={`puce ${realiste ? 'active' : ''}`} aria-pressed={realiste} title="Rendu réaliste : ombres de contact (occlusion ambiante) et anticrénelage ; rendu rapide pour les appareils modestes" onClick={() => { const v = !realiste; api.current.realiste?.(v); setRealiste(v); ecrireQualite(v); }}>{realiste ? '✨ Rendu réaliste' : '⚡ Rendu rapide'}</button>
          <button type="button" className="puce" onClick={photo}>📸 Photo</button>
        </div>
      )}
      <figcaption className="petit">
        <strong>{fiche.titre}</strong> <span className="tres-petit muet">· faites tourner le modèle au doigt ou à la souris, zoomez en pinçant</span>
        <ul className="tres-petit muet" style={{ margin: '0.2rem 0 0', paddingLeft: '1rem' }}>{fiche.lignes.map((l) => <li key={l}>{l}</li>)}</ul>
        {message && <span className="tres-petit" role="status">{message}</span>}
      </figcaption>
    </figure>
  );
}
