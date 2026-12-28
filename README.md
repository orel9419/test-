# 🏛️ Chef de gouvernement

Jeu de simulation en français : vous dirigez le gouvernement d'un pays réel (France, Allemagne, États-Unis) à partir de sa **situation réelle au 2 décembre 2026** pour la France (1er novembre 2026 pour l'Allemagne et les États-Unis). Vous gérez le budget ministère par ministère, la fiscalité, la dette, les réformes structurelles et leurs compensations, le Parlement ou le Congrès, les entreprises et les participations de l'État, l'opinion et les élections, l'Europe, la diplomatie et les grands rendez-vous internationaux (sommets, Jeux olympiques). Les effets sur la population sont visibles en euros (ou en dollars) par mois pour des ménages types.

Le jeu calcule tout dans le navigateur (React + Vite), sans compte. La partie, tour en préparation compris, est gardée au fil de l'eau ; les parties nommées se reprennent et se comparent, s'exportent et s'importent en JSON. Autour du jeu, un **site complet** (présentation, guides, catalogue des réformes, candidats, pages légales) et un petit **serveur facultatif** : sauvegarde en ligne chiffrée, statistiques sans traceur, tableau de bord privé. Sans configuration, rien de tout cela n'est actif et rien ne quitte l'appareil du joueur.

Le **mode Express** s'ouvre directement avec `?express`, le **défi du jour** avec `?defi`. Sur l'accueil, trois gestes suffisent (pays, rôle, difficulté) avant « Prendre mes fonctions » ; « Changer de camp » et « Plus de réglages » donnent accès au reste.

## Lancer le jeu

Prérequis : Node.js 22.13 ou plus récent.

```bash
npm install
npm run dev        # serveur de développement : http://localhost:5173
npm test           # tests unitaires du moteur (Vitest)
npm run build      # version de production dans dist/
npm run preview    # sert la version de production

npm run site        # le site complet, dans site-construit/ (contrôles compris)
npm run site:essai  # le même, avec son serveur, sur http://localhost:8787 (HTTPS=oui pour https, que Safari exige)
```

Simulation en ligne de commande, utile pour tester des scénarios :

```bash
npm run simuler -- france statu_quo
npm run simuler -- france 39h_exo2 --sans-politique
npm run simuler -- france retraites_65_compensees --mandat-complet
npm run simuler -- allemagne rigueur
npm run simuler -- etatsUnis statu_quo --mode=expert
```

## Installer l'application sur un téléphone ou un ordinateur

Le jeu est une **application web installable** (PWA). Une fois installée, elle s'ouvre en plein écran depuis une icône et fonctionne **hors connexion** après la première visite.

1. Le jeu doit être servi en HTTPS : c'est le cas du site en ligne ([docs/mise-en-ligne.md](docs/mise-en-ligne.md)).
2. Installation :
   - **Android** (Chrome) : ouvrir l'adresse, puis toucher « Installer » sur l'écran d'accueil du jeu, ou le menu ⋮ → « Installer l'application » ;
   - **iPhone et iPad** (Safari) : bouton Partager → « Sur l'écran d'accueil » ;
   - **ordinateur** (Chrome, Edge) : icône d'installation dans la barre d'adresse.

Sur téléphone, la navigation passe dans une barre en bas de l'écran ; sur téléphone comme sur tablette, le bouton « Valider le semestre » reste toujours visible. La partie est sauvegardée sur l'appareil ; « ☰ Menu → Sauvegarder » permet aussi de la copier pour la reprendre ailleurs.

## Navigateurs pris en charge

Ordinateur, tablette et téléphone, avec **Chrome, Edge ou un navigateur de la même famille depuis la version 87 (fin 2020), Firefox depuis la 78, Safari depuis la 14.1** (iPhone et iPad : iOS 15). Parcours complet joué en vrai (tous les écrans, deux tours, sauvegardes, mode Express) avec Chromium 87, Firefox 78 et 162, et le moteur de Safari en version de 2022 et en version actuelle (WebKitGTK 2.36 et 2.52). La 3D a été vue avec Chromium 87, Firefox 162 et WebKitGTK 2.52 ; les deux autres installations d'essai n'avaient pas WebGL, et le jeu l'a annoncé. Safari 14.1 à 15.3 n'a pas pu être essayé.

- L'écriture récente du code est traduite à la construction (`scripts/compatibilite.mjs`), et les mélanges de couleurs, inconnus avant 2023, y reçoivent une couleur de repli.
- Les fonctions absentes de ces navigateurs sont ajoutées par `public/demarrage.js`, lu avant tout le reste. Si le jeu ne peut pas démarrer, ce fichier l'explique au joueur au lieu de laisser une page vide.
- Tout se joue au clavier : dans une fenêtre, la touche Tab n'en sort pas ; à la fermeture, le focus revient au bouton qui l'avait ouverte.

## Mode Express (3 minutes, à partager)

Un jeu de décisions rapides, pensé pour le téléphone et les réseaux sociaux :
- une carte par semaine : un ministre, un syndicat, une agence de notation, le chef d'état-major ou la direction d'une des **40 entreprises du CAC 40** vous soumet un dilemme ; **glissez à gauche ou à droite** (ou utilisez les boutons, ou les flèches du clavier) ;
- quatre jauges : **opinion, finances publiques, majorité, sécurité et souveraineté**. Si l'une tombe à zéro **ou monte au maximum**, c'est la chute (huit fins différentes, à collectionner : censure, crise de la dette, rue, dérive sécuritaire…). Pendant que vous hésitez, des points indiquent quelles jauges vont bouger, sans dire dans quel sens ;
- l'usure du pouvoir grignote l'opinion et les finances, et les effets s'amplifient avec le temps ;
- après une décision, un encadré « Le saviez-vous ? » donne un fait réel (49.3, censure de 1962 et de 2024, dissuasion, EPR de Flamanville, notes des agences…) ;
- **défi du jour** : les mêmes cartes pour tout le monde le même jour, une série de jours consécutifs ; records et fins découvertes enregistrés dans le navigateur ;
- **partage** : une image de score au format portrait (1080 × 1350) prête pour Instagram, X, WhatsApp ou LinkedIn, et des liens directs (`?express`, `?defi`) qui ouvrent la partie en un clic.

Les situations sont fictives, inspirées de l'actualité ; les entreprises citées n'ont pas fait ces demandes.

## Matériels des armées, centrales nucléaires et palais de la République en 3D

Dans la rubrique Régalien (Armées, Dissuasion), dans l'onglet Géopolitique, dans l'écran Institutions, dans l'onglet Énergie (centrales nucléaires) et dans le **Hangar 3D** (écran d'accueil, par familles : air, mer et dissuasion ; avions étrangers ; bâtiments de surface ; hélicoptères ; terre, drones et espace ; lieux de pouvoir), des modèles 3D (three.js) aux **proportions réelles** quand elles sont publiques :
- **Rafale**, relevé sur un plan trois vues (dessus, profil, face) et d'après les photos de l'armée de l'Air et de l'Espace (livrée gris Rafale, cocarde rouge, blanc, bleu au centre) : 15,27 m de long, 10,80 m d'envergure (ministère des Armées), aile delta, plans canard, entrées d'air, dérive unique avec drapeau tricolore, verrière dorée et habitacle, perche de ravitaillement, deux réacteurs M88, cocardes, et une configuration air-air (2 MICA, 2 Meteor, 2 réservoirs de 2 000 litres) ;
- **SNLE Le Triomphant** : 138 m de long, 12,5 m de diamètre, kiosque et barres de plongée, 16 tubes de missiles M51 avec leurs trappes, gouvernes en croix, hydrojet ; position et hauteur du kiosque, arrière et hydrojet recalés sur un plan de profil du domaine public (Wikimedia Commons) ; on peut **ouvrir les trappes** et lancer un **tir d'essai simulé** ;
- **SNA de la classe Suffren** (programme Barracuda), d'après les infographies de Naval Group et de la Marine nationale : 99 m, 8,8 m de diamètre, kiosque à grand congé avant et mâts optroniques, **hangar de pont** amovible (environ 15 m) dont on ouvre la porte pour faire sortir les **nageurs de combat**, antennes sonar de flanc, barres avant escamotables, tubes de 533 mm, gouvernes en X et hydrojet ; bouton **« Missile de croisière (simulation) »** ;
- **SNLE de 3e génération** (classe L'Invincible), d'après une image de présentation du programme : environ 150 m et 15 000 t (sources ouvertes), kiosque avancé à grand congé de raccordement et barres de plongée en flèche, 16 trappes de missiles M51 au ras du pont derrière le kiosque, longue antenne sonar sur chaque flanc, gouvernes arrière en X avec l'aileron du sonar remorqué, hydrojet ; les plans définitifs ne sont pas publics ;
- **porte-avions « France Libre »**, d'après les chiffres de la Marine nationale : 310 m, 78 000 t, deux réacteurs de 220 MW, 27 nœuds, environ 2 000 marins, mise en service prévue en 2038 ; île à tribord vers l'arrière, piste oblique, trois catapultes, deux ascenseurs latéraux, Rafale Marine, avion de guet et hélicoptères sur le pont, coque peinte en rouge sous la flottaison ; bouton **« Catapulter un Rafale »** (environ 3,8 g pendant 2,2 s, comme une catapulte électromagnétique) ;
- **porte-avions « Charles-de-Gaulle »**, d'après l'infographie de la Marine nationale (profil, plan du pont, photographies) : 261,5 m × 64,4 m, mis en service en mai 2001, port d'attache Toulon, 1 900 marins, 40 aéronefs dont 24 Rafale, 2 réacteurs nucléaires (61 MW, 83 000 ch), 27 nœuds ; pont relevé sur le plan (étrave large, bord bâbord dans l'axe de la piste oblique, piste sombre, zone hachurée, lignes de sécurité rouges et blanches, bande jaune à l'arrière, ascenseurs à bordure hachurée), île à tribord vers l'avant, sans cheminée, avec passerelles vitrées, numéro « R91 », tour, mât treillis, radars et radômes, 2 catapultes de 75 m, 2 ascenseurs en arrière de l'île, radeaux de survie, Rafale Marine, Hawkeye et hélicoptère sur le pont ; lui aussi peut catapulter un Rafale ;
- **bâtiments de surface**, posés sur la mer : **porte-hélicoptères amphibie Mistral** (L9013, 199 m × 32 m, d'après des photos : coque haute, étrave à bulbe, pont d'envol à six spots, île à tribord avec passerelle vitrée, mât treillis et radômes, ascenseurs, radier) ; **frégate de défense aérienne Chevalier Paul** (D621, 153 m : 48 cellules Sylver pour les Aster, deux canons de 76 mm, tour du radar multifonction sous son grand radôme, mât treillis, radar de veille à antenne tournante, Exocet, hangar et plateforme) ; **FREMM** (142 m, d'après un plan trois vues : canon de 76 mm, 32 cellules Sylver, façade de passerelle inclinée, mât intégré et radar Herakles, mât arrière, cheminée à sommet noir, logement d'embarcation) ; **ravitailleur de forces BRF** (A725, 194 m : grue, quatre portiques dont on **déploie les tuyaux** de ravitaillement, superstructure arrière, embarcations, plateforme hélicoptère) ; **bâtiment d'essais et de mesures Monge** (A601, environ 225 m : grand bloc blanc de l'avant, trois grandes paraboles de trajectographie et de télémesure qui **suivent un tir de missile**, radômes, mât arrière, plateforme en porte-à-faux) ;
- **frégates en action** : sur la plateforme de la FREMM et de la Chevalier Paul, un **Caïman Marine** détaillé, pales repliées le long de la poutre de queue, ancré par son harpon sur la grille de la plateforme. Bouton **« Faire décoller le Caïman Marine »** : les pales se déplient (repliage automatique du NH90 NFH), le rotor monte en régime, l'hélicoptère décolle à la verticale, dégage sur bâbord et rejoint son poste ; un second appui le fait revenir apponter et replier ses pales. **FREMM** : 16 cellules Sylver A70 pour le **missile de croisière naval** (MdCN) et 16 A43 pour l'Aster 15 (le modèle en avait 64 par erreur). Bouton **« Tir de missile de croisière naval »** : la trappe s'ouvre, l'accélérateur sort le missile dans un nuage de fumée, le bascule à l'horizontale puis se détache et retombe à la mer ; ailes, empennages et entrée d'air se déploient et le missile file au ras de l'eau. Bouton **« Tir d'Aster 15 »** (FREMM) ou **« Tir d'Aster 30 »** (Chevalier Paul, qui n'emporte pas de missile de croisière) : montée verticale très rapide, colonne de fumée. Vue **« Tir de missile »** cadrée sur les lanceurs ;
- **groupe aéronaval au combat** (Hangar, « Groupe aéronaval ») : les bâtiments du premier groupe sont complets (Caïman Marine, cellules Sylver, porte-hélicoptères et ses engins). Bouton **« Raid aérien ennemi »** : trois chasseurs adverses (génériques) foncent sur le porte-avions ; la frégate de défense aérienne tire ses **Aster 30** (montée verticale, puis guidage vers le point d'interception) et un **Rafale** de la patrouille un **Meteor** ; un Aster peut manquer sa cible et appeler un second tir. Explosions, débris, épaves en flammes qui tombent à la mer, **secousse de la caméra**, et messages en **affichage tête haute** (« Raid détecté », « Chasseur abattu (2/3) », « Raid repoussé »). Vue **« Combat aérien »**. Autres boutons : **frappe de missiles de croisière** par les FREMM, **décollage des hélicoptères** (frégates et porte-hélicoptères), **mise à l'eau des engins de débarquement**. Missiles, fumées et avions agrandis pour rester visibles ;
- **porte-hélicoptères en opération amphibie** : sur le pont du Mistral, deux **Tigre** de l'ALAT (comme en Libye en 2011, depuis le Tonnerre puis le Mistral) et trois **Caïman Marine** détaillés, dont un aux pales repliées pour le hangar. Boutons **« Faire décoller les Tigre »** (ils partent en orbite d'escorte autour du navire) et **« Faire décoller les Caïman Marine »** (pales dépliées, décollage, stationnaire sur le côté). Bouton **« Mode amphibie »** : le navire ballaste et s'enfonce par l'arrière pour noyer son **radier** (57,5 × 15,4 × 8,2 m, visible par la porte), la porte s'abaisse, et les deux **engins de débarquement rapides EDA-R** (catamarans de 30 m, plateforme de 80 t relevée en transit) sortent en marche arrière, l'un avec un **char Leclerc**, l'autre avec **deux Griffon**. Ils font demi-tour, filent vers une **plage** (sable, dunes, pins, collines), abaissent leur plateforme pour s'échouer, posent leur rampe, et les véhicules débarquent ; les Caïman se portent au-dessus de la plage, les Tigre tournent en appui sur la côte. Un second appui rembarque tout. Vues **« Radier (arrière) »** et **« Assaut amphibie »**. Distances resserrées : un vrai débarquement commence bien plus au large ;
- **char Leclerc rénové (XLR)**, d'après une maquette de référence : 9,87 m canon compris, 3,71 m de large, canon de 120 mm à chargement automatique (manchon thermique en segments, housse de masque en toile verte), modules de blindage autour du masque, tourelleau téléopéré et seconde mitrailleuse, viseurs, antennes, briques de blindage nervurées sur l'arrière des flancs, jupes à bavette noire, grilles anti-roquettes à l'arrière de la caisse et de la tourelle, phares ; six galets par côté ; **livrée sable** (opérations extérieures) ou **camouflage centre-Europe** au choix ; bouton **« Faire pivoter la tourelle »** ;
- les **voilures** du F-35 et du Tigre sont profilées et effilées (plus épaisses à l'emplanture, profil biconvexe à bords vifs pour le F-35, à bord d'attaque arrondi pour le Tigre) ; outils communs dans `src/ui/3d/formes.js` ;
- **F-35 Lightning II** (famille « Avions étrangers » du Hangar, et écran Armées quand on joue l'Allemagne, qui en a commandé 35), relevé sur des plans trois vues et d'après des photos (dont un F-35A belge au roulage, qui a servi à recaler l'épaisseur du fuselage et la teinte) et une infographie de comparaison : fuselage épais à arêtes vives (« chines ») du nez à l'aile, nez émoussé, grandes entrées d'air trapézoïdales à bosse DSI et lèvres inclinées, verrière d'une seule pièce teintée d'or et de rose, capteur EOTS à facettes, dérives inclinées, arrière plat en « queue de castor », tuyère dentelée, revêtement gris moyen satiné, trappes de train pendantes à face interne claire, jantes claires ; vue **« Au roulage »** cadrée comme la photo ; trois versions aux dimensions officielles : **F-35A** (15,67 m, 10,67 m d'envergure, 4,38 m ; canon de 25 mm, réceptacle de ravitaillement à ouvrir), **F-35B** (bouton **« Mode vol vertical »** : grande trappe dorsale et soufflante de sustentation, entrées d'air auxiliaires, tuyère à trois segments orientée vers le sol, buses de roulis, colonnes d'air) et **F-35C** (13,11 m d'envergure, **ailes repliables**, **crosse d'appontage**, roue avant double et barre de catapultage) ; **soutes** à ouvrir (missile AMRAAM et bombe guidée), train et perche ;
- **Mirage 2000-5F**, relevé sur un plan trois vues coté et d'après une photo du 188-EF : aile delta pure, entrées d'air à demi-cônes, perche de ravitaillement fixe, camouflage deux tons de gris peint par zones (gris bleuté de l'EC 2/5 ou gris foncé de l'EC 2/2, bouton « Livrée »), verrière à cadres et siège éjectable, tuyère à seize volets, 2 réservoirs de 1 700 L et 2 MICA ; train sorti ou rentré (14,36 m, 9,13 m d'envergure, réacteur M53-P2) ;
- **canon Caesar MkII**, d'après le rendu de KNDS (livrée brune) : canon de 155 mm (52 calibres) sur camion 6×6 Arquus à cabine blindée au capot en pointe, freins de recul au-dessus du tube, rambardes, coffres à munitions (18 coups), bêche arrière ; boutons **« Mettre en batterie »** (la bêche descend, le tube bascule vers l'arrière à 45°) et **« Tir (simulation) »** (recul, flamme, fumée) ;
- **Griffon** (véhicule blindé multirôle 6×6), d'après une photo de l'armée de Terre (livrée sable) : capot à grilles, grand pare-brise blindé, essieu avant et tandem arrière à pneus à crampons, tourelleau téléopéré sur couronne de lance-pots, mât et antennes, filet de camouflage roulé ; porte arrière qui s'ouvre ;
- **Jaguar** (engin blindé de reconnaissance et de combat), d'après une photo de l'armée de Terre (livrée brune) : nez en pointe à bandeau de phares, canon de 40 mm CTA décalé à droite, caisson du lanceur MMP qui se dresse capot ouvert, grappes de lance-pots, viseur panoramique, tourelleau ; tourelle qui pivote ;
- pour le Caesar, le Griffon et le Jaguar, un bouton remet le **camouflage centre-Europe** ;
- **A330 MRTT Phénix** (58,80 m, 60,30 m d'envergure), d'après des photos et un schéma de livrée (nez de l'A330 recalculé section par section d'après une photo du 041 : profil en ellipse, menton plein, bandeau du poste de pilotage) : bande gris foncé en deux parties (fine sous le poste, elle monte jusque sous les hublots ; double filet arrière jusqu'à la cocarde), « ARMEE DE L'AIR » au-dessus des hublots, portes cerclées de jaune, feux de formation, barres de guidage et bande d'alignement sous le ventre (repères pour l'avion ravitaillé), dérive redessinée avec son trait sombre, son badge et son numéro, bords d'attaque en métal nu, réacteurs Trent 772, winglets ; vues de côté droit et de dessous ; boutons pour **déployer la perche rigide**, **dérouler les tuyaux et paniers** des nacelles et sortir le train ;
- **A321 MPA**, futur avion de patrouille maritime de la Marine nationale (44,51 m, 35,80 m d'envergure), d'après la maquette d'Airbus présentée au salon Euronaval et une image de présentation : gris Marine, cocarde à ancre de l'aéronautique navale, « MARINE » et « A321 MPA », rangée d'antennes et radômes de télécommunications par satellite sur le dos, réacteurs à grande soufflante, sharklets, « 10 » sur l'aile ; soute, lance-bouées, tourelle optronique et radar ventral placés à titre indicatif ; boutons pour **ouvrir la soute**, **larguer une torpille** (parachute de freinage), **larguer des bouées acoustiques** et sortir le train. Programme « Avion de patrouille maritime futur » dans l'onglet Armées : Airbus retenu en 2025, coût en forte hausse, lancement suspendu en novembre 2026 ; signer pour douze avions ou prolonger les Atlantique 2 ;
- hélicoptères aux rotors animés : **NH90 Caïman** (porte, hublots, roue avant et poutre de queue recalés sur un plan trois vues de Wikimedia Commons, CC BY-SA 4.0) en camouflage de l'armée de Terre ou en livrée sombre des **forces spéciales** (standard 2, boule optronique Euroflir 410, mitrailleuses de sabord), avec une **descente en corde lisse** ; **Caïman Marine** (NH90 NFH, d'après une photo : gris deux tons, radar sous le nez, boule optronique, flotteurs de secours, cocarde de l'aéronavale à l'ancre, rotor de queue à bouts rouges), qui **trempe son sonar** et **hélitreuille un sauveteur** ; **Tigre HAD**, relevé sur des plans (dessus, face) et des photos (profil, trois-quarts avant) : fuselage étroit et haut à arêtes, nez noir, verrières à vitres planes étagées et montants peints (pilote devant, tireur derrière et plus haut), gros viseur de toit, bosse de transmission et deux turbines MTR390 à entrées grillagées et échappements carénés, rotor à quatre pales à saumon parabolique, ailerons profilés à dièdre négatif (panier de roquettes de 68 mm, lanceur de deux missiles), canon de 30 mm orientable, train à 3,3 m du nez (voie de 2,15 m), dérive très en flèche, rotor de queue tripale à gauche, plan horizontal à grandes dérives d'extrémité ; camouflage trois tons de l'armée de Terre (brun, vert, noir) et code « BJD », ou livrée vert olive ; **Puma** (camouflage vert, brun et noir, « armée de TERRE ») ; **H225M Caracal** (gris, perche de ravitaillement, sponsons, porte ouverte et tireurs de sabord) ;
- **drone tactique Patroller** : 18 m d'envergure, hélice, empennage en T, boule optronique qui balaie le terrain, représenté en vol ;
- **satellite d'observation** (type CSO, silhouette indicative) au-dessus de la Terre, panneaux solaires repliables ;
- **palais de l'Élysée** (portail à colonnes, cour d'honneur, perron et marquise, drapeaux français et européen, parc), **hôtel de Matignon** (portail en hémicycle, cour, avant-corps à fronton, parc d'environ 3 hectares), **palais Bourbon** (grand escalier, péristyle de douze colonnes corinthiennes, fronton, statues, verrière de l'hémicycle, Seine et pont de la Concorde) et **palais du Luxembourg** (pavillon central à dôme, pavillons d'angle, bossages, grand bassin du jardin) ; les drapeaux flottent au vent ;
- les **hémicycles de l'Assemblée et du Sénat** (écran Institutions, bouton « L'hémicycle en 3D ») : un fauteuil par élu, coloré selon son groupe **dans votre partie**, de la gauche à la droite vues du fauteuil du président, avec la tribune, le perchoir et le banc du Gouvernement ;
- l'**EPR de Flamanville 3** et l'**EPR2** (onglet Énergie, politique nucléaire : fiche de Flamanville 3 dans la vue « Parc existant », et vue « Nouveaux réacteurs ») : toute la centrale à l'échelle (une unité pour 20 m), entre la falaise de granite et la mer à Flamanville, au bord de la mer, de l'estuaire ou du fleuve sur les sites d'EPR2, avec les réacteurs déjà en service du site en silhouette. Bâtiment réacteur d'environ 54 m de diamètre et 60 m de haut, double enceinte de l'EPR (2,6 m de béton au total, espace en dépression entre les parois) ou enceinte unique doublée d'une peau métallique de l'EPR2, bâtiments de sauvegarde (quatre pour l'EPR, trois trains pour l'EPR2), bâtiment combustible, salle des machines et turbine Arabelle, station de pompage, lignes à haute tension. **Vue en coupe** : cuve, quatre générateurs de vapeur, pressuriseur, pont polaire, récupérateur de cœur fondu. **Les trois circuits** animés (primaire, secondaire, eau de mer ou de fleuve). Pour Flamanville 3, le **remplacement du couvercle de la cuve** pendant sa première visite complète (2026-2027), avec la base vie de l'arrêt ; la caméra entre dans l'enceinte pour le montrer. Pour un EPR2, les **six étapes du chantier** (terrassement, radier, murs, levage du dôme, équipements et essais, mise en service), datées d'après votre partie, et un bouton **« 🎬 Chantier en accéléré »**. **Quand vous commandez un EPR2** (« Lancer ce réacteur »), la page amène la vue 3D au centre de l'écran et joue son chantier, du terrain nu à la mise en service ; « 🏗️ Voir le chantier en 3D » rouvre chaque chantier lancé, et « 🏗️ 3D » chaque réacteur du programme voté.

Le Rafale existe en monoplace (C) et en biplace (B), train d'atterrissage rentré ou sorti.

Rotation au doigt ou à la souris, vues de profil, de dessus et de face, légendes, et bouton **Photo** pour partager sa plus belle vue. Les formes sont simplifiées : ce ne sont pas des plans.

**Rendu réaliste** (`src/ui/3d/rendu.js`, commun à tous les matériels des armées) :
- **ciel d'extérieur** : la lumière d'ambiance et les reflets viennent du ciel en haut (bleu pâle au zénith, voile clair à l'horizon, halo chaud côté soleil) et de la terre ou de la mer en bas. Les teintes sont calées pour que les livrées gardent leurs vraies couleurs, à une luminosité proche de l'ancien rendu ;
- **occlusion ambiante** (GTAO) : les recoins, les emplantures d'ailes, les passages de roues et le dessous des tourelles s'assombrissent comme en vrai ;
- **anticrénelage** (4 échantillons, 2 sur les écrans haute densité des téléphones) ;
- **mer animée** : houle en deux couches qui dérivent, avec l'indice de réfraction de l'eau (1,33), donc des reflets du ciel plus forts en incidence rasante. Au loin, la mer paraît plus lisse ;
- **joints de panneaux et usure légère**, calculés dans le shader à partir des coordonnées du modèle. Ils sont plus fins sur les avions, plus larges sur les navires ; les blindés n'ont que l'usure ;
- **sol texturé** : terre sèche sous les blindés, terrain des scènes d'unités en mission ;
- **soufflantes des réacteurs**, visibles dans les entrées d'air : A330 Phénix (Trent 772, 26 pales larges en titane) et A321 MPA (18 pales en carbone tissé comme le LEAP-1A ; le PW1100G en a 20).

**Fidélité vérifiée** : l'état des lieux [docs/etat-des-lieux-3d.md](docs/etat-des-lieux-3d.md) compare chaque modèle aux cotes officielles (mesures automatiques) et les nez des avions et hélicoptères à des photos. Il a conduit à refaire les nez du Caïman, du Puma, du Caracal, du Rafale et du Mirage 2000-5, avec des pare-brise vitrés en relief. Il a aussi fait corriger le dièdre des deux Airbus (leurs ailes descendaient) et recaler la longueur du Mirage, le Leclerc et le Griffon ; le contact au ravitaillement en vol est désormais calculé.

Tout est procédural : aucune image n'est téléchargée. Le bouton **« ✨ Rendu réaliste / ⚡ Rendu rapide »** permet de revenir au rendu simple ; ce choix est mémorisé sur l'appareil. Si l'appareil peine (plus de 50 ms par image en moyenne, mesurée sur 45 images ou 3 secondes après les premières images), la visionneuse repasse d'elle-même en rendu rapide ; si vous réactivez ensuite le rendu réaliste, ce choix est respecté.

La 3D n'est chargée qu'à l'ouverture de ces écrans ; dans l'écran Armées, chaque visionneuse n'est créée que lorsque sa carte arrive à l'écran (les navigateurs limitent le nombre de contextes WebGL actifs, environ 16).

Pour la fidélité des formes, des plans libres de droits ont été cherchés sur Wikimedia Commons (NH90, Tigre, Super Puma, SNLE Le Triomphant, PANG) : ils servent seulement de référence de mesure et ne sont pas inclus dans le jeu. Le serveur de Wikimedia limite le nombre de téléchargements ; les plans manquants (Puma, Caracal, Leclerc, A330, Caesar) pourront compléter le travail plus tard.

## Le site, le serveur et la mise en ligne

Le jeu n'est construit qu'une fois ; ses services se décident à la mise en ligne, dans la page qui l'entoure (`<script type="application/json" id="plateforme">`). Sans ce bloc, il n'y a ni serveur, ni statistiques, ni publicité.

| Guide | Ce qu'on y trouve |
| --- | --- |
| [Mise en ligne](docs/mise-en-ligne.md) | les quatre gestes du propriétaire, puis tout est automatique ; nom de domaine |
| [Exploitation](docs/exploitation.md) | ce qui tourne tout seul, les alertes, restaurer, grandir |
| [Coûts](docs/couts.md) | hébergeurs comparés, dépenses selon le nombre de visites |
| [Monétisation](docs/monetisation.md) | publicité et version sans publicité : verrouillées par défaut, comment et quand les ouvrir |
| [Marque et anonymat](docs/marque-et-anonymat.md) | noms possibles, ce que le public peut voir |
| [Registre RGPD](docs/registre-rgpd.md) | chaque traitement de données, sa durée, son lieu |

Chaque modification de la branche principale est testée, construite, envoyée puis vérifiée en ligne, avec retour automatique à la version précédente si elle répond mal. Le site est surveillé plusieurs fois par jour et sa base copiée chaque jour, chiffrée. **La toute première ouverture demande un geste volontaire** : aucune modification ne peut rendre le site public à elle seule.

Rien de personnel n'est écrit dans le dépôt : l'adresse de contact et l'identité légale de l'éditeur sont données à la mise en ligne. La construction s'arrête si une page légale serait incomplète, et refuse la publicité ou la vente sans éditeur professionnel identifié.

## Sécurité

Une politique de sécurité du contenu stricte limite ce qui s'exécute dans les pages ; les sauvegardes importées sont contrôlées avant d'être chargées ; les parties mises en ligne sont chiffrées dans le navigateur, avec une clé que le serveur ne connaît jamais ; l'API limite les abus et la chaîne de publication est verrouillée. Détails, limites et signalement d'une faille : [SECURITY.md](SECURITY.md).

## Comment jouer

**Un tour = un semestre (six mois).** Le premier tour couvre la fin 2026 (octobre à décembre) ; ensuite, chaque tour va de janvier à juin ou de juillet à décembre. Le moteur simule toujours deux trimestres par tour : vos décisions s'appliquent au premier, les rendez-vous datés (budget, élections, sommets) tombent à leur date, et chaque tour se conclut par un bilan et une revue de presse. Par défaut, la partie dure **jusqu'en 2050** (49 tours, de fin 2026 à fin 2050). Vous pouvez aussi jouer un seul mandat : 11 tours pour la France, 9 pour l'Allemagne, 5 pour les États-Unis (jusqu'à la présidentielle de novembre 2028). Les parties enregistrées avant le passage aux semestres continuent au trimestre. À chaque tour, vous pouvez :

1. **Prendre place au bureau** (tableau de bord) : les objets posés sur la table mènent aux dossiers, au budget, au journal ou au téléphone, et un membre du cabinet indique la prochaine chose utile à faire (voir « Vivre le pouvoir »). Dessous, les cadrans du pouvoir, dont la **« Solidité du pouvoir »** (note sur 100, popularité et sa variation, projection pour la prochaine élection décisive, menace de censure ou état de la coalition) ; puis PIB, croissance, inflation, chômage, dette, déficit, charge d'intérêts, taux à 10 ans et écart avec l'Allemagne, popularité, rapport de force parlementaire, cohésion sociale, émissions, effort de R&D, influence. Chaque indicateur a une infobulle explicative.
2. **Répartir le budget** entre 15 postes, avec des curseurs en volume (hors inflation). Le panneau d'impact estime en temps réel l'effet sur le solde, la croissance, le chômage, la popularité par groupe et le revenu de chaque ménage type. Une **inertie** réaliste s'applique : on réduit plus vite un investissement qu'une masse salariale. Chaque poste peut aussi se piloter **en % du PIB** (bouton « Piloter en : % du PIB » au-dessus du tableau ; jusqu'à 10 % du PIB, ou une fois et demie le niveau de départ pour la santé et les solidarités ; les retraites restent pilotées par leurs règles). On peut aussi fixer les crédits d'un ministère **en milliards, au milliard près** (bouton « milliards (Md€) », Md$ aux États-Unis) : on tape le montant de l'année ou on l'ajuste par pas de 1 ou 10 Md€. L'enveloppe est fixée en euros courants : l'inflation la grignote en volume, comme un « gel en valeur ». Elle fixe les crédits ordinaires du poste ; les mesures (réformes, plans, événements) s'y ajoutent, et la part de l'assurance chômage qui suit la conjoncture n'en fait pas partie. Elle va de la moitié à une fois et demie le niveau de départ (au moins 1 Md€, et jusqu'à 10 % du PIB), sans descendre sous 30 % du niveau de départ en volume ; comme pour une cible en % du PIB, le délai pour l'atteindre dépend de l'inertie du mode de jeu. Un poste se pilote soit en % du PIB, soit en milliards : fixer l'un remplace l'autre. Un encadré met en avant les priorités : l'effort total de **recherche et développement** (public et privé : l'État paie la part publique, chaque euro public entraîne environ 0,40 € de recherche privée, hypothèse de jeu), la **défense** et la **sécurité et justice**. La cible suit le PIB et passe par le vote du budget ; le délai pour l'atteindre est affiché. Au-delà d'un doublement de l'effort de départ, chaque euro supplémentaire rapporte moins au stock de recherche ou d'équipements (capacité d'absorption). En France, la **politique industrielle** se règle de la même façon, de 0,2 % du PIB (ordre de grandeur de France 2030) à 10 % : le supplément est réparti entre aides à l'investissement, formation, innovation, énergie et foncier, alimente un capital industriel aidé qui s'use, et fait monter la part de l'industrie dans le PIB (jusqu'à 8 points, rendements fortement décroissants, hypothèse de jeu).
3. **Fixer les impôts** (TVA, impôt sur le revenu, impôt sur les sociétés, CSG, cotisations, taxes sur l'énergie, successions), la part de dette émise à court terme, et annoncer une **trajectoire de déficit** (la tenir renforce la crédibilité, la manquer coûte cher).
4. **Proposer des réformes**, par exemple :
   - retraites : âge (de 62 à 68 ans, à deux rythmes possibles pour 68 ans), indexation, compensations sur la pénibilité, le minimum de pension, les carrières longues ;
   - temps de travail : 35, 37, 39 ou 40 h, heures payées, exonérées ou non payées ; ou **semaine de 42 h**, dont 5 h payées et exonérées d'impôt et 2 h dont la valeur est versée par l'employeur à une caisse d'amortissement de la dette (sur le modèle de la journée de solidarité) ;
   - **jobs étudiants** exonérés d'impôt sans plafond, sans limite d'âge, ou aussi sans cotisations salariales ;
   - **principe de précaution** (révision constitutionnelle) : le supprimer de la Charte de l'environnement, l'équilibrer par un « principe d'innovation » ou l'encadrer ; et un **grand ménage des doublons** (agences, opérateurs et commissions consultatives) dans la réforme des agences de l'État ;
   - **la France dans l'OTAN** : y rester en renforçant le pilier européen, quitter le commandement intégré (comme en 1966) ou quitter l'Alliance (préavis d'un an), avec leurs effets sur les relations avec les alliés, l'influence et le budget de la défense ;
   - fonction publique, assurance chômage, TVA sociale, impôt sur les très hauts patrimoines, bouclier énergétique ;
   - pour l'Allemagne : âge de la retraite, cotisation de 2028, frein à l'endettement, revenu citoyen.

   Un encadré **« Pour commencer »** suggère trois pistes selon la situation (une mesure populaire qui peut passer, une qui réduit le déficit, une adaptée à l'urgence du moment), avec la raison du choix ; les thèmes sont **repliés** par défaut, pour ne pas dérouler toutes les cartes d'un coup. En France, **219 réformes** (dont 46 d'inspiration libérale et 44 d'inspiration sociale, filtrables) couvrent 25 thèmes : retraites, capitalisation, travail, fonction publique, baisse des dépenses, règles budgétaires, fiscalité, santé, énergie et climat, éducation, **recherche et innovation**, **secteurs stratégiques** (IA, quantique, puces, spatial, défense), souveraineté, compétitivité, sécurité, défense, immigration, logement, agriculture, infrastructures et transports, outre-mer, institutions… (28 d'entre elles répondent aux grands défis de 2026 : voir plus bas). Chacune indique :
   - son **véhicule législatif** (loi de finances, financement de la Sécurité sociale, loi ordinaire, décret) ;
   - un **pronostic de vote** à l'Assemblée et le vote prévu de chaque groupe ;
   - les arguments des partisans et des opposants, et des exemples étrangers.

   Parmi elles, des **grands programmes et mesures régaliennes** :
   - énergie : nouveaux réacteurs EPR2 (6 ou 14, prêt de l'État, mises en service à partir de 2038), petits réacteurs modulaires, éolien en mer ou moratoire, leasing social, rénovation des logements ;
   - défense : successeur du Rafale (SCAF européen ou programme national confié à Dassault Aviation), trajectoire vers 3 ou 3,5 % du PIB, porte-avions de nouvelle génération, service militaire volontaire ou obligatoire, renseignement et cyberdéfense ;
   - sécurité et justice : prisons, narcotrafic (offensive ou légalisation du cannabis), peines planchers, exécution des OQTF, polices municipales ;
   - infrastructures : autoroutes (rachat immédiat, régie publique à la fin des concessions en 2031-2036, gratuité ou remise en concurrence), plan ferroviaire ;
   - dépense publique : ramener la dépense de 57,3 % du PIB (Insee, 2025) à 52 % en cinq ans puis 48 % en dix ans (la trajectoire la plus progressive : le niveau de 2007, puis un peu sous la moyenne de la zone euro), à 47,5 % puis 43 %, à 45 % puis 40 %, ou à 43 % puis 38 % ; les économies, retraites et santé comprises, sont recalculées chaque trimestre pour suivre la trajectoire ;
   - **fonds souverain français** : apporter les participations de l'État et réinvestir leurs dividendes (environ 4 Md€ par an), emprunter 20 Md€ par an pendant cinq ans, flécher 10 Md€ d'épargne par an (livret souverain) ou réinvestir 25 % des économies du plafond de dépense publique. Le fonds place ses apports en actions de grandes entreprises sur **quatre marchés : CAC 40, S&P 500, STOXX Europe 600 et marchés émergents (MSCI EM)**, selon une répartition au choix (équilibrée, priorité France, mondiale sur le modèle norvégien, pari sur les émergents) ; les dividendes sont réinvestis. Dès que la loi s'applique, l'onglet **« Fonds souverain »** (rubrique Économie) montre son évolution trimestre par trimestre : valeur, apports cumulés, plus-values, rendement annuel, courbe des quatre marchés depuis sa création (base 100) et composition du portefeuille. Le CAC 40 est celui de la partie (il réagit à vos décisions) ; les trois autres suivent la demande mondiale, un facteur commun et leurs propres aléas, avec des krachs possibles. Seule la part placée dans des entreprises françaises (CAC 40 et environ 17 % du STOXX Europe 600) soutient l'activité et la croissance potentielle en France : combiné au plafond de dépense (trajectoire 47,5 % puis 43 %), le fonds « Priorité France » relève le PIB réel de 2030 d'environ 2 points, la répartition équilibrée d'environ 1 point, la répartition mondiale presque pas, mais celle-ci diversifie mieux les risques. Financé par l'emprunt, il augmente la dette mais pas le déficit (c'est une acquisition d'actifs) ;
   - organisation de l'État, inspirée de Jean-Louis Borloo : « une compétence, un seul niveau », suppression des agences qui doublonnent avec les préfets et les collectivités, **fusion des opérateurs publics par grands pôles** (un tiers en moins, et suppression des 24 agences ciblées par le Sénat), fusion des régions et des départements en provinces (révision constitutionnelle), réduction du nombre de parlementaires ;
   - modernisation et performance de l'État :
     - **IA et robotisation** : un départ à la retraite sur trois non remplacé grâce à l'automatisation (variante prudente limitée aux fonctions support : 1 sur 5). Il faut d'abord investir (environ 1,5 Md€ par an au départ), les économies nettes viennent après 4 à 5 ans ;
     - **règle de performance budgétaire** : norme de dépense pluriannuelle avec revue annuelle des dispositifs, budget « base zéro » ou règle du gage (toute dépense nouvelle compensée) ;
     - **train de vie de l'État** (décret) : fin des avantages à vie des anciens ministres, réduction des véhicules et des cabinets. Économie symbolique, mais populaire ;
     - **prime de partage de la valeur** relevée et défiscalisée : du pouvoir d'achat sans dépense publique directe, mais avec un coût en cotisations.

   Les filtres par thème, la recherche et l'option « seulement celles qui peuvent passer » aident à s'y retrouver. Chaque réforme peut être **chiffrée sur 3 ans par simulation** avant d'être soumise au Parlement (ou à référendum).

   Les députés jugent d'abord le **contenu** de chaque texte, ce qui permet des majorités d'idées différentes d'un texte à l'autre. Le 49.3 est illimité pour les textes financiers et limité à un par session pour les autres.

   **Retraite par capitalisation** : quatre dispositifs combinables (PER renforcé, deuxième pilier obligatoire avec parts employeur et salarié, fonds souverain, transition partielle de la répartition), et un **système mixte mi-capitalisation, mi-répartition** : 14 points de cotisation sur environ 28 basculent progressivement (0,5 ou 1 point par an), avec une double charge d'environ 100 Md€ par an à terme, financée par la dette, la CSG, une baisse des pensions ou un panachage. Le système mixte remplace la transition partielle (les deux ne se cumulent pas). Le panneau dédié montre :
   - la double charge de transition ;
   - l'allocation des fonds et sa volatilité ;
   - le risque de krach ;
   - une projection sur 30 ans (scénarios défavorable, médian et favorable) et le supplément de pension d'un salarié au SMIC et d'un cadre ;
   - la part des gains captée par les ménages aisés.
5. **Agir à l'international** avec un capital diplomatique limité :
   - contrats de gaz, achats groupés ;
   - prêts européens SAFE, clause dérogatoire défense, emprunt commun européen ;
   - budget de l'UE 2028-2034, Mercosur, aide à l'Ukraine, droits de douane américains, projets franco-allemands.
6. **Piloter les entreprises et l'État stratège** (onglet « Entreprises et État stratège ») :
   - suivre l'indice boursier (CAC 40, DAX, S&P 500), le climat des affaires et la souveraineté économique ;
   - agir sur les fleurons nationaux : recevoir la direction, prendre 10 % du capital, nationaliser (il faut une loi), céder une participation, instituer une action spécifique ;
   - lancer des programmes d'investissement stratégique (nouveau nucléaire, défense, semi-conducteurs, batteries, IA, médicaments, hydrogène, terres rares) ;
   - faire contribuer les grandes entreprises (surtaxe d'impôt sur les sociétés, conditionnalité des aides, taxe sur les rachats d'actions) ;
   - trancher des dossiers : ArcelorMittal à Dunkerque, financement des EPR2, UniCredit et Commerzbank, Thyssenkrupp, vente d'Uniper, Intel, puces Nvidia vers la Chine…

   Une prise de participation augmente la dette sans creuser le déficit (opération financière) ; les dividendes s'ajoutent aux recettes.
   Dans la même rubrique « Économie », l'onglet **« Énergie et électricité »** gère le mix électrique et les centrales nucléaires (voir plus bas).
7. **Garder l'opinion** (onglet « Communication », rubrique « Politique et opinion ») :
   - **pourquoi votre popularité bouge** : chômage et inflation, pouvoir d'achat, services publics, impôts, réformes et communication, chacun avec un bouton « Agir » qui mène au bon onglet ;
   - **une action de communication par semestre** : allocution au 20 h (sur le sujet et avec le titre de votre choix, voir plus bas), déplacement de terrain auprès d'un groupe, rencontre avec les maires, feuille de route chiffrée (une fois par an), grand débat national ou convention citoyenne (tous les deux ans). Parler trop souvent use l'opinion : l'efficacité baisse (jusqu'à 40 %) et le risque de « petite phrase » malheureuse augmente ;
   - **mesures populaires** : les réformes disponibles qui font le plus gagner en popularité, avec un bouton « Proposer ». Dans l'onglet « Réformes », un badge 👍/👎 indique l'effet de chaque mesure sur l'opinion, et un filtre « Seulement les mesures populaires » les isole.

   Ordre de grandeur (France, mode Intermédiaire, sans événement ni autre décision) : une action de communication bien choisie à chaque semestre porte la popularité vers 32 % au bout de deux ans, contre 22 % sans rien faire.
8. **Exercer les missions régaliennes** (rubrique « Régalien ») :
   - **Armées** : budget de la défense (63,4 Md€ prévus en 2027 pour la mission Défense, hors pensions) et capacités (environ 150 Rafale en service ; objectif 178 fin 2030 et 225 en 2035). Les grands programmes sont illustrés (dessins originaux et modèles 3D), et filtrables par armée (Terre, Air, Marine, Dissuasion, Espace) : **Rafale**, **ravitailleurs A330 Phénix** (15 en 2028 ; commander 3 de plus ou renforcer leur soutien), **hélicoptères** (Caïman standard 2 des forces spéciales jusqu'en 2029, Tigre standard 3, retrait des Puma ; commander 12 Caïman de plus, rénover tous les Tigre ou prolonger les Puma), **maintien en condition opérationnelle** (un indice de disponibilité des hélicoptères, à relever par un plan de disponibilité ou à dégrader en réduisant l'entretien), **Mirage 2000** (50 Mirage 2000D rénovés, retirés en deux temps jusqu'au « tout Rafale » fin 2035 ; Mirage 2000-5F retirés vers 2030 ; vous pouvez prolonger la flotte de trois ans, céder davantage de 2000-5F à l'Ukraine ou les retirer plus tôt pour financer le Rafale), **SNLE de 3e génération**, porte-avions **« Charles-de-Gaulle »** et **« France Libre »**, **sous-marins nucléaires d'attaque de la classe Suffren** (4 livrés fin 2026, 6 vers 2030, jusqu'à 10 avec vos commandes), **porte-hélicoptères amphibies** (Mistral, Tonnerre, Dixmude), **frégates** (2 FDA Horizon dont le Chevalier Paul, 8 FREMM), **ravitailleurs de forces BRF** (2 en service, 4 vers 2032) et **bâtiment d'essais et de mesures Monge**, successeur du Rafale après l'abandon du chasseur commun du SCAF, espace ; et pour l'**armée de Terre** (77 000 combattants dans la force opérationnelle terrestre, 60 % de l'engagement opérationnel des armées) : **SCORPION** (Griffon, Jaguar, Serval : 1 437 Griffon et 238 Jaguar visés en 2030), **char Leclerc rénové** (160 fin 2030, 200 fin 2035) et char du futur (MGCS avec l'Allemagne ou char national), **artillerie** (109 Caesar MkII, frappe longue portée), drones et munitions. Pour chacun : faits sourcés, industriels, jalons, et vos décisions (accélérer le standard F5, étaler pour économiser, sécuriser le calendrier des SNLE…). Un étalement économise d'abord, puis coûte plus cher : le rattrapage est différé et renchérit chaque appareil.
     **Commandes supplémentaires**, renouvelables **une fois par an** pour chaque matériel : tranches de **30** (Rafale, Mirage 2000 – chaîne à rouvrir, fermée depuis 2007 –, Griffon, Jaguar, Serval, Leclerc rénovés à partir de chars stockés, Caesar MkII), de **10** (Caïman, Tigre, Caracal, Phénix) ou **un bâtiment de plus** (SNLE 3G, SNA – dix au plus –, porte-avions, porte-hélicoptères, frégate de défense aérienne, FREMM, ravitailleur, bâtiment d'essais). Chaque carte affiche le coût par an, le délai avant la première livraison, les commandes passées, les livraisons attendues et la date de la prochaine commande possible. Les unités commandées s'ajoutent à la trajectoire de la loi de programmation ; les porte-avions commandés rejoignent la flotte (et peuvent former un second groupe aéronaval).
   - **Opérations** : missions Aigle (Roumanie) et Lynx (Estonie), formation des soldats ukrainiens, force de réassurance en Ukraine (scénario de jeu) ; coût annuel, influence, relations.
   - **Exportations** : mobiliser « l'équipe France » pour des contrats de Rafale (appel d'offres indien de 114 avions, prospect dans le Golfe) ; chances selon les relations et l'influence.
   - **Dissuasion** : SNLE en vue en coupe (16 missiles M51, chaufferie nucléaire), composante aéroportée, et dimension européenne de la dissuasion, **domaine réservé du président** (en tant que Premier ministre, vous ne pouvez pas trancher).
   - **Sécurité et justice** : les réformes régaliennes (police, prisons, narcotrafic, immigration, renseignement) à proposer directement, avec leur effet sur l'opinion et leur risque constitutionnel.

   L'Allemagne (F-35A, bouclier antimissile Arrow 3, brigade en Lituanie) et les États-Unis (F-35 dans ses trois versions, avec sa modélisation 3D ; B-21, sous-marins Columbia, Golden Dome) ont leurs propres programmes.
9. **Suivre l'opinion et les élections** (onglet « Opinion et élections ») : baromètre de satisfaction sur dix thèmes, intentions de vote, projection « si l'élection avait lieu aujourd'hui », résultats. Les élections intermédiaires (régionales, Länder, européennes, mi-mandat américain) et nationales découlent de vos décisions. Vous pouvez déclencher un **référendum** (France, article 11), une **dissolution** (France) ou une **question de confiance** (Allemagne).
10. **Préparer les grands rendez-vous** (onglet « Grands rendez-vous ») : COP31, G20 de Miami, G7 2027 et 2029, OTAN à Tirana en 2028 (à confirmer : l'Alliance ne se réunit pas en 2027), JO de Los Angeles 2028, JO d'hiver des Alpes françaises 2030, candidature olympique de Munich (avec référendum local), sommets Choose France. Budget, sécurité et héritage décident du succès.

    **Chantiers et partenaires** : pour les Jeux d'hiver 2030, le sommet du G7 2033 sous présidence française et la **Coupe du monde de football 2038** (candidature : scénario de jeu), chaque lot (sites, sécurité, énergie, hébergement et restauration, numérique, stades) reçoit des offres de grandes entreprises, dont des membres du CAC 40 (Vinci, Bouygues, Eiffage, Capgemini, Orange, Engie, Accor, Veolia…), de Thales, EDF, Sodexo, ou de concurrents étrangers moins chers. Prix, qualité, risque de retard et emplois locaux diffèrent ; la qualité d'ensemble pèse sur la réussite de l'événement, une offre étrangère réduit la souveraineté. Dans la réalité, les marchés sont attribués par les acheteurs publics après mise en concurrence ; l'État fixe le cahier des charges.
11. **Trancher les événements**, avec 2 à 4 choix chacun : escalade dans le golfe Persique, dégradation de la note, mouvement social, blocages agricoles, sécheresse, crise de coalition, recours à Karlsruhe…
12. **Valider le semestre** (bouton ou **Ctrl + Entrée**) et lire le bilan chiffré.
13. **Enregistrer, comparer, reprendre** : donnez un nom à la partie (bouton 💾 en haut de l'écran), gardez une copie figée avant un grand choix, puis comparez vos stratégies et reprenez-les plus tard dans « 📂 Mes parties » (voir plus bas).

### Vivre le pouvoir

Décider plutôt que remplir un tableur. Tout ce qui suit s'appuie sur les mêmes calculs que le reste du jeu : c'est la façon de les vivre qui change.

- **Le cabinet** : sept conseillers fictifs par pays (direction, économie, opinion, diplomatie, sécurité, social, industrie), chacun avec son portrait. Ils portent les dossiers, donnent leur avis et racontent les suites. Ils ne représentent aucune personne réelle.
- **Le bureau** (Matignon, l'Élysée, la Chancellerie ou la Maison-Blanche) : le décor suit la partie. La saison, la météo politique, les manifestations sous la fenêtre et les maquettes des grands chantiers changent avec vos choix.
- **Les dossiers** : chaque événement devient un dossier illustré, porté par un conseiller. Les effets de chaque choix sont calculés sur une copie de la partie : chiffrés en mode Facile, donnés par leur sens en Intermédiaire, tus en Expert.
- **Les votes** : l'hémicycle s'allume groupe par groupe et le groupe décisif parle en dernier ; le 49.3 et la motion de censure se dépouillent jusqu'au seuil de la majorité.
- **Les soirées électorales** : compte à rebours, 20 heures, résultats.
- **Le bilan du semestre** : la Une du journal, une carte par décision (« Vos décisions, leurs suites », avec « Revoir le vote »), quatre chiffres marquants, puis l'ordre du jour suivant.
- **Les sons** (papier, plume, tampon, marteau, gong, applaudissements…) sont fabriqués par le navigateur : aucun fichier à télécharger. Un bouton 🔊 les coupe, sur l'accueil comme en partie.

Les scènes se passent d'un clic, se désactivent dans « Options », et se réduisent si l'appareil demande moins d'animations.

#### Feuille de route : trois promesses, jugées deux ans plus tard

Sous le bureau, vous pouvez signer jusqu'à trois promesses parmi 17 (selon le pays) :

- dix **caps chiffrés** (chômage, pouvoir d'achat, déficit, dette, défense, recherche, climat, commerce extérieur, réacteurs, lois votées), jugés à l'échéance. La cible part de ce que donnerait la politique en place, simulée sans nouvelle décision : promettre ce qui arriverait de toute façon n'est pas une promesse ;
- sept **lignes rouges** (pas de 49.3, aucun impôt relevé, école et hôpital, retraites, paix sociale, pas de shutdown, frein à l'endettement), trahies au premier écart. Deux au plus.

| Effet sur la popularité (points, avant pondération) | Cap | Ligne rouge |
|---|---|---|
| Signature | +1 | +1 |
| Promesse tenue | +4 | +3 |
| Promesse trahie | −6 | −7 |
| Renoncement annoncé | −3 | −3,5 |

Elles pèsent aussi sur la crédibilité, le Parlement, les urnes, la presse et le score. Chaque carte montre où vous en êtes (aujourd'hui, à ce rythme, promis) et les leviers utiles. Avant de valider un tour, le jeu prévient si une décision rompt une promesse ; on peut revenir en arrière, y renoncer publiquement ou passer outre.

Repères réels : les gouvernements étudiés tiennent en moyenne 67 % de leurs promesses ([Pétry et Collette, 2009](https://link.springer.com/chapter/10.1007%2F978-0-387-89672-4_5)), et une promesse rompue pèse plus qu'une promesse tenue ([Naurin, Soroka et Markwat, 2019](https://api.isr.umich.edu/?p=198685)). Chaque promesse du jeu cite un précédent et sa source (`src/data/promesses.js`).

### La France des régions (France)

L'onglet « Territoires » (et sa version réduite au tableau de bord) montre les 18 régions, outre-mer compris, avec trois lectures au choix : humeur, chômage, couleur des exécutifs régionaux. Choisir une région explique d'où vient son écart avec la moyenne du pays, puis permet de s'y rendre.

- **Une moyenne cache dix-huit histoires.** L'humeur d'une région est votre popularité nationale, corrigée de cinq causes affichées en points : population, habitudes de vote (2022), chantiers et usines, dossier local, souvenir de vos visites. La moyenne pondérée des régions redonne toujours le chiffre national, pour la popularité comme pour le chômage.
- **Dix-huit dossiers locaux réels**, un par région (désert médical en Centre-Val de Loire, trains saturés vers le Luxembourg, vie chère en Martinique, licenciements dans l'automobile franc-comtoise…), chacun avec ses faits et ses sources. Trois sont ouverts à la fois ; un dossier refermé sans réponse laisse un mauvais souvenir de deux ans.
- **Quatre façons de se déplacer** : écouter, défendre une réforme déjà votée, débloquer une aide (de 40 à 300 M€ sur un an), s'engager. L'accueil, chaleureux, poli ou hostile, dépend de l'humeur locale : le risque est affiché avant de partir. Un engagement est jugé dans les deux ans ; rompu, il coûte plus qu'il n'avait rapporté.
- **Vos chantiers sur la carte** : centrales, EPR2 lancés, usines obtenues dans « Produire en France », porte-avions, sous-marin, Jeux de 2030, canal ou ports si vous les faites voter. Les emplois créés font baisser le chômage de la région.
- **Suites** : la presse raconte la visite, le bilan du tour juge les engagements, et le souvenir laissé dans les régions vaut jusqu'à trois points aux élections régionales. Deux trophées (« Tour de France », « Retour sur place »).
- **Données de départ** (`src/data/regions.js`) : population et chômage 2025-2026, âge et emploi 2023 (Insee), premier tour de 2022 (ministère de l'Intérieur), majorités régionales de fin 2026. Tracés (`src/data/carteFrance.js`, générés par `scripts/carte-france.mjs`) simplifiés à partir de Natural Earth et Datamaps (licence MIT).
- **Calcul** (`src/engine/territoires.js`) : tout est déduit de la partie. Une partie sans déplacement régional reste identique au chiffre près (empreinte `27838a2af0abf29f`). Les effets d'une visite, le montant des aides et les coefficients sont des hypothèses de jeu.
- **Limite** : les régions suivent la moyenne nationale ; elles n'ont ni budget propre ni politique économique séparée.

### La page d'Histoire

À la fin d'une partie, le jeu écrit la page qu'un manuel scolaire vous consacrerait vingt-cinq ans plus tard (`src/engine/histoire.js`, `src/ui/composants/PageHistoire.jsx`) :

- un **nom d'époque** : « Les années à crédit », « Le retour des usines », « Les années de colère »… C'est le changement le plus marqué qui le donne, chacun étant comparé à un seuil. Si les chiffres bougent peu, c'est la priorité de vos réformes (« Les années de l'énergie », « Les années retraites »…), et à défaut « Les années de continuité ». Le camp au pouvoir ne compte jamais ;
- le **récit**, ce que l'on retient, ce qui fait débat et les dates clés, tirés de la partie ;
- trois **documents** : la courbe qui illustre l'époque, un tableau avant/après, une Une de la presse ;
- un **sujet de réflexion** (« Un État peut-il s'endetter sans limite ? »), avec des éléments de réponse, un exemple tiré de la partie et une source pour aller plus loin ;
- votre **place dans le manuel**, d'une note de bas de page à un chapitre entier, selon le score.

La page se partage en image. Elle se consulte aussi en cours de partie (☰ Menu → « Votre page d'Histoire »), dans une version provisoire ; on peut y clore la partie quand on le souhaite, puis encore revenir au pouvoir depuis l'écran de fin. Les seuils et les noms d'époque sont des hypothèses de jeu ; rien n'est ajouté à la sauvegarde.

**Influence internationale.** Les sommets et les grands événements réussis s'oublient en quelques années et rapportent de moins en moins quand ils s'accumulent (`src/engine/international.js`). Auparavant, un joueur inactif gagnait 16 à 22 points d'influence en cinq ans ; il en gagne maintenant 5 à 8. L'influence durable vient des moyens : défense, diplomatie, crédibilité budgétaire.

### Choisir son camp au démarrage (France)

À l'accueil rapide comme dans la partie personnalisée, choisissez une **orientation** (gauche, centre ou droite) ou directement un **parti** : PS, LFI, Les Écologistes, PCF, Renaissance, MoDem, Horizons, LR, RN ou UDR. Avant de commencer, un aperçu montre le rapport de force : sièges du gouvernement, voix qui manquent pour une censure, groupes arbitres, point de départ à la présidentielle, entente avec l'Élysée et programme de référence.

- **L'Assemblée reste celle de 2024** : seules changent les positions des groupes et leurs seuils de censure, selon la coalition (socle central, gauche de gouvernement, union de la gauche, socle mené par LR, union des droites). Renaissance reproduit exactement la situation réelle.
- **Accueil de départ selon le camp** : groupes sociaux, presse et marchés ne réagissent pas de la même façon. Les intentions de vote et les élections sont jugées sur la famille politique du camp ; les profils de Premier ministre et les cohabitations en tiennent compte.
- **Propositions adaptées** : le programme du camp apparaît en tête de l'onglet Réformes, son engagement phare parmi les pistes « Pour commencer », les suggestions suivent la ligne du parti, et un objectif « tenir vos engagements » s'ajoute.
- La comparaison des parties (« Mes parties ») affiche le camp parmi les réglages.

### Réalisme institutionnel

- **Agences de notation** : Fitch, Moody's et S&P partent de leurs notes réelles (France : A+ avec perspective négative chez Fitch depuis le 30/10/2026, Aa3 avec perspective négative chez Moody's le 23/10/2026, A+ chez S&P, qui doit se prononcer le 27/11/2026). Elles se prononcent à dates fixes, comme le prévoit le règlement européen, et jugent la dette, sa dynamique, le déficit, la stabilité politique et la crédibilité de vos engagements. Une perspective négative annonce une possible dégradation ; une dégradation renchérit un peu les emprunts, beaucoup plus si la note tombe en catégorie BBB ou sous BBB−. Une perspective négative met en général plusieurs trimestres à se traduire en dégradation, et une agence qui vient de changer la note attend une nouvelle évolution des fondamentaux pour bouger à nouveau. À politique inchangée, Moody's (perspective négative depuis octobre 2025) puis Fitch abaissent en général la note d'un cran en 2027-2028, S&P ensuite ; une trajectoire crédible et tenue permet de l'éviter.
- **Contrôle de constitutionnalité** : après leur adoption, les lois fragiles peuvent être censurées en tout ou en partie par le Conseil constitutionnel (France), la Cour constitutionnelle fédérale (Allemagne) ou la Cour suprême (États-Unis). Chaque réforme concernée affiche son risque, son motif et un précédent réel : taxe à 75 % censurée en 2012, 35 articles de la loi immigration censurés en janvier 2024, rétention de 210 jours censurée en août 2025, polices municipales en mai 2021, impôt sur la fortune allemand jugé inconstitutionnel en 1995. Une loi adoptée par référendum échappe au contrôle (jurisprudence de 1962).
- Le conseiller prévient avant une revue de notation risquée et avant de soumettre une réforme fragile.

### Trois modes de jeu

| | Facile | Intermédiaire | Expert |
|---|---|---|---|
| Pour qui | découvrir le jeu | jouer avec le réalisme des données | se confronter à l'incertitude |
| Défaites (censure, crise de la dette, élections) | désactivées (la partie continue avec un avertissement) | actives | actives |
| Effet des décisions budgétaires | rapide | inertie réaliste | inertie renforcée |
| Marchés, événements | indulgents, 2 événements au plus par trimestre | calibrés, 3 au plus | nerveux, plus fréquents, 4 au plus |
| Conseiller | oui | oui | non |
| Prévisions de vote | exactes | exactes | incertaines (± 25 voix) |
| Annuler le dernier trimestre | oui | non | non |
| Score | × 0,8 | × 1 | × 1,15 |

Durée et calendrier :
- **jusqu'en 2050** (par défaut) : voir ci-dessous ;
- **un mandat, calendrier réel** : présidentielle française en avril 2027, élections allemandes début 2029, présidentielle américaine en novembre 2028 ;
- **un mandat complet** : l'élection est jugée en fin de mandat.

### Programmes des personnalités (France)

Dans l'onglet « Réformes », le panneau « Programmes des personnalités » relie aux réformes du jeu les mesures emblématiques de onze personnalités : Jean-Luc Mélenchon, Marine Le Pen, Bruno Retailleau, David Lisnard, Raphaël Glucksmann, Édouard Philippe, Gabriel Attal, Fabien Roussel, Marine Tondelier, Éric Zemmour et François Ruffin (mise à jour du 19 novembre 2026 : livre-programme de la « Nouvelle France » de Mélenchon, réforme des retraites de Marine Le Pen du 17 novembre, retraites et fonction publique d'Édouard Philippe, « Révolution écologique » de Raphaël Glucksmann, plan d'économies de Bruno Retailleau ; aucun n'est un programme complet chiffré, d'où le statut de chaque mesure) (retraite à 60 ans, SMIC, blocage des prix, VIe République ; TVA à 5,5 % sur l'énergie, priorité nationale ; référendum élargi, AME, DPE ; 200 Md€ d'économies ; taxe sur les très hauts patrimoines ; règle d'or et capitalisation ; fin de l'âge légal unique ; nucléaire public ; ISF climatique ; peines planchers…). Pour chaque programme :
- les sources et le statut de chaque mesure (programme publié, proposition publique, à vérifier) ;
- le pronostic de vote à l'Assemblée du programme entier ;
- un chiffrage par simulation sur deux ans (solde public, dette, PIB, chômage, popularité) ;
- un bouton pour proposer tout le programme ce semestre.

Les programmes 2027 étant en cours d'écriture, le jeu les simplifie et ne reprend aucune citation.

### Propositions de think tanks : IFRAP et Shift Project (France)

Dans l'onglet « Réformes », un filtre **📘 IFRAP / 🌍 Shift Project** isole les propositions de deux think tanks aux priorités opposées, avec une fiche de présentation et leurs documents sources. Chaque réforme concernée porte un badge et un encadré « Ce que propose… ».
- **Fondation IFRAP** (libérale, baisse de la dépense publique), d'après sa Revue n° 263 (janvier 2025, 110 Md€ d'économies) et sa Revue n° 279 (juin 2026, règle d'or) : **plan de 180 Md€ d'économies d'ici 2035** (environ 30 Md€ la première année, 105 au bout de trois ans, 180 au bout de neuf, dans l'État, les opérateurs, les collectivités et la Sécurité sociale ; scénario central ou alternatif « 100 % dépense »), **pacte d'efficience de la dépense locale** (25,6 Md€), **absentéisme dans la fonction publique** (trois jours de carence, arrêts payés à 90 % : 1,36 Md€), **convergence des retraites publiques** vers le privé, **santé** (pertinence des soins, ARS, gestion : 17,6 Md€), **suppression de la CFE et de la C3S** (10,6 Md€), **aide au développement et subventions aux associations** (4,3 Md€), et une option « Proposition de l'IFRAP » sur l'âge de départ (64,5 ans en 2029, puis 66 ans). Seize réformes existantes qui reprennent ses propositions sont étiquetées (point d'indice, 1 607 heures, allocation sociale unique, dégressivité du chômage, règle d'or, année blanche…).
- **The Shift Project** (décarbonation), d'après son « Plan robuste pour l'économie française » en 20 chantiers (avril 2026) : **système vélo**, **fret ferroviaire à 30 % en 2050** (9 % en 2025), **petites voitures électriques et bornes dans les zones peu denses**, **poids lourds électriques**, **pompes à chaleur** à la place des chaudières (aides, ou interdiction des chaudières fossiles neuves en 2030), **acier bas carbone**, **élevages bovins bas carbone et légumineuses**, **forêts, haies et sols** (puits de carbone). Cinq réformes existantes sont étiquetées (rénovation, plan ferroviaire, leasing social, EPR2, éolien en mer). Le Shift Project ne chiffre pas le coût de son plan : coûts et émissions évitées sont des hypothèses de jeu.

### Programme de La France insoumise pour 2027 (France)

Le même filtre propose **φ LFI** : le programme de Jean-Luc Mélenchon, « L'Avenir en commun » (6e édition, 1 069 mesures), et son **contre-budget 2027** (« Comment nous allons remettre de l'ordre dans les comptes publics », 14 octobre 2026). La fiche affiche le bilan annoncé : **106,4 Md€ de recettes nouvelles, 81,7 Md€ de dépenses d'urgence, 24,7 Md€ de baisse du déficit**, et 100 Md€ d'investissements par an hors budget de l'État.
- **Dépenses d'urgence**, en trois réformes : **revenus populaires** (point d'indice +10 %, allocations familiales et APL +10 %, garantie d'autonomie des jeunes, logements d'urgence : 37,5 Md€), **services publics** (10 000 enseignants, cantine gratuite, 250 000 places à l'université, +3 Md€ pour l'hôpital, plans contre les violences, annulation des coupes depuis 2026 : 22,2 Md€), **planification écologique** (700 000 rénovations par an, canicules, pompiers : 10 Md€). Les 12 Md€ de la Sécurité sociale passent par les réformes existantes (retraite à 60 ans, assurance chômage).
- **Recettes**, en trois réformes : **retour sur les baisses d'impôts depuis 2017** (flat tax, ISF renforcé, niches dont les exonérations au-dessus de 2 SMIC, CVAE : 44 Md€), **taxe Zucman et successions** (35 Md€), **grandes entreprises et finance** (IS, multinationales, GAFAM, superprofits, transactions financières, rachats d'actions, cryptoactifs, fraude : 27,4 Md€). Chacune a une option **prudente** qui retient la moitié du rendement annoncé (hypothèse de jeu : évitement, contentieux), et un risque constitutionnel pour la taxe Zucman et l'ISF renforcé.
- **Hors budget** : **pôle public bancaire** (livrets centralisés à 80 %, livret A à 30 000 €, livret B ; le jeu suppose qu'un quart des 100 Md€ s'ajoute vraiment à l'investissement existant) et **demande à la BCE** de geler ou d'annuler les dettes qu'elle détient (sans effet budgétaire dans le jeu : la décision appartient à la BCE).
- **Nouvelles options** : SMIC à 1 700 € net, blocage du carburant à 1,70 € le litre. Vingt et une réformes existantes reprises par LFI sont étiquetées, et la fiche de Jean-Luc Mélenchon du panneau « Programmes » s'appuie désormais sur ce contre-budget.

Le jeu traduit ces propositions sans les reprendre à son compte : les effets sur l'économie, les émissions et l'opinion sont ceux de son modèle.

### Effets des réformes : réalistes ou accentués

À l'accueil, choisissez l'intensité des effets :
- **accentués** (par défaut) : effets doublés sur l'emploi, la croissance, les émissions et l'influence, réactions de l'opinion amplifiées de 40 % ; le coût budgétaire reste réaliste ;
- **réalistes** : calibrage prudent, proche des études économiques.

Le tableau de bord affiche l'**impact de vos réformes** : solde public, population active, chômage structurel, croissance potentielle et émissions, réforme par réforme et au total.

### Jouer le président de la République (France)

À l'accueil, choisissez votre rôle : Premier ministre (Matignon) ou président de la République (Élysée). Le président :
- nomme le Premier ministre : de son camp, de droite (LR entre au gouvernement, le PS passe dans l'opposition), de gauche (l'inverse) ou un technicien. Chaque profil change les majorités à l'Assemblée ;
- n'est pas renversé par une censure : le gouvernement tombe et un nouveau Premier ministre est nommé ;
- peut dissoudre l'Assemblée et convoquer un référendum ;
- ne peut pas se représenter en 2027 (deux mandats consécutifs au plus) : c'est le candidat de son camp qui affronte le RN.

### Institutions : Élysée, Matignon, Assemblée, Sénat (France)

L'onglet « Institutions » (rubrique Politique et opinion) modélise l'exécutif à deux têtes de la Constitution de 1958 :
- **cinq lieux du pouvoir**, dessinés et décrits : Élysée (président), Matignon (Premier ministre), Palais Bourbon (Assemblée, présidée par Yaël Braun-Pivet), Palais du Luxembourg (Sénat, présidé par Gérard Larcher, réélu le 1er octobre 2026) et Conseil constitutionnel (présidé par Richard Ferrand) ;
- la **configuration** de l'exécutif : fait majoritaire, majorité relative (la situation de départ) ou cohabitation, avec ce que chacune change ;
- l'**entente entre l'Élysée et Matignon** : elle monte quand les réformes adoptées vont dans le sens de l'autre tête de l'exécutif (les « priorités de l'Élysée » quand vous êtes Premier ministre) ; trop basse, le président refuse dissolution et référendum, et peut exiger la démission du Premier ministre ; un Premier ministre nommé par le président joué peut démissionner, comme Jacques Chirac en 1976 ;
- les **pouvoirs de chacun, article par article**, avec ceux que l'article 19 dispense de contreseing, un schéma « qui fait quoi » et le tableau de répartition des compétences.

Pouvoirs jouables :
- Premier ministre : question de confiance (article 49, alinéa 1 : une fois par session ; refusée, le Gouvernement tombe, comme celui de François Bayrou le 8 septembre 2025), 49.3, demande de dissolution ou de référendum au président (il décide) ;
- président : message au Parlement réuni en Congrès (article 18, une fois par an), dissolution, référendum (sur proposition du Gouvernement : un Premier ministre en désaccord peut refuser), nominations au Conseil constitutionnel (mars 2028, 2031... : un juriste rend le Conseil plus exigeant, un proche plus indulgent mais moins respecté), droit de grâce (événement), article 16 (crise extrême, rare : efficace à court terme, très coûteux pour la crédibilité démocratique).

**Le Sénat** (348 sièges, composition d'octobre 2026 : LR 124, Union centriste 63, socialistes 62, premier groupe RN-UDR de 15 élus…) vote chaque projet de loi. Le Gouvernement engage la procédure accélérée : en cas de désaccord, la commission mixte paritaire échoue et l'Assemblée a le dernier mot (article 45). Le Sénat peut en revanche **bloquer** une révision de la Constitution, qui doit être votée dans les mêmes termes par les deux assemblées puis par le Congrès aux trois cinquièmes (article 89), et une loi organique qui le concerne (réduction du nombre de parlementaires, article 46). La moitié des sièges est renouvelée tous les trois ans (2029, 2032...), selon l'implantation locale des partis.

**Cohabitation** : si une majorité absolue opposée au président sort des urnes (après une dissolution, par exemple), elle impose son Premier ministre.
- Président joué : la partie continue. Le Gouvernement (Jordan Bardella pour le RN, hypothèse de jeu ; ou un Premier ministre de la gauche unie) fixe le budget et fait voter son programme, un texte par trimestre ; vous gardez la défense, la diplomatie et vos pouvoirs propres, et vous répondez à chaque texte : promulguer, saisir le Conseil constitutionnel (article 61), demander une nouvelle délibération (article 10) ou refuser de signer des ordonnances (article 13, comme François Mitterrand en 1986).
- Premier ministre joué : vous quittez Matignon.

### Porte-avions : Charles-de-Gaulle et « France Libre »

Le Charles-de-Gaulle (en service depuis 2001) a son propre programme dans l'onglet Armées : arrêt technique majeur à Toulon en 2027-2028 (rechargement des réacteurs, environ dix-huit mois sans porte-avions disponible), retrait quand son successeur est opérationnel (vers 2038), prolongation possible jusqu'en 2040. Le « France Libre » n'est jamais disponible avant 2032 ; sans décision, il entre en service vers 2038.

**Deux groupes aéronavals** : la France a un seul porte-avions, donc un seul groupe aéronaval, souvent indisponible pendant les arrêts techniques. Deux décisions permettent d'en avoir deux :
- accélérer le « France Libre » (2032) **et** garder le Charles-de-Gaulle jusqu'en 2040 (onglet Armées) : deux groupes de 2032 à 2040 ;
- choisir « deux porte-avions de nouvelle génération » (réforme porte-avions) : le second entre en service en 2042, ou dès 2036 si le programme est accéléré ; les deux groupes sont alors permanents.

Tant que deux porte-avions sont en service, le surcoût d'exploitation est d'environ 0,5 Md€ par an (hypothèse de jeu). Dans l'onglet Géopolitique, chaque groupe a sa fiche, son potentiel et son propre bouton d'envoi : on peut tenir deux théâtres à la fois (Méditerranée et Indo-Pacifique, par exemple), sauf pendant l'arrêt technique d'un porte-avions. La **loi d'accélération du porte-avions « France Libre »** (onglet Réformes) vise une mise en service en 2032 : environ 0,9 Md€ par an de surcoût (hypothèse de jeu), au moins cinq ans de chantier après le vote, un risque de glissement d'un an, puis le retrait du Charles-de-Gaulle six mois plus tard.

### Négocier au G7

Chaque année au deuxième trimestre, le G7 se réunit chez le pays qui le préside (rotation réelle : États-Unis en 2027, Royaume-Uni en 2028, Allemagne en 2029, Japon en 2030, Italie en 2031, Canada en 2032, France en 2033, 2040 et 2047). Dans l'onglet « Diplomatie » :
- l'**agenda** compte quatre dossiers choisis par la présidence : commerce et droits de douane, Ukraine et avoirs russes gelés, énergie et détroit d'Ormuz, taxation des multinationales, minerais critiques, intelligence artificielle, climat, Afrique, Chine. Quand vous présidez, vous le fixez ;
- un tableau montre la **position de chaque membre** (favorable, réservé, opposé) ;
- vous choisissez **deux priorités** et, pour chacune, un **compromis** ou un **accord ambitieux** ;
- vous pouvez mettre des **concessions** sur la table (GNL et armes américains, taxe sur les services numériques, aide à l'Ukraine, fermeté face à la Chine, quotas agricoles) et tenir deux **bilatérales** (1 point de capital diplomatique chacune) ;
- dans les mois qui précèdent, vous pouvez **mobiliser vos sherpas** pour préparer le sommet ;
- une **prévision** donne les chances d'accord ambitieux, de compromis ou d'échec (qualitative en mode Expert).

Le G7 décide par **consensus** : un accord exige un soutien moyen suffisant et aucun membre franchement hostile. Les effets touchent les exportations, le prix de l'énergie, les recettes, la souveraineté, l'influence et les relations. En France, la politique étrangère relève du domaine réservé : seul le **président de la République** négocie ; un Premier ministre voit le sommet se dérouler avec les priorités de l'Élysée. Le chancelier allemand et le président américain négocient eux-mêmes.

### Géopolitique et groupes aéronavals (France)

L'onglet « Géopolitique » (rubrique Monde) montre une **carte du monde** avec les territoires d'outre-mer et sept théâtres d'opérations : Méditerranée orientale, mer Rouge, détroit d'Ormuz, océan Indien, Indo-Pacifique, Baltique et golfe de Guinée. Chacun a un **niveau de tension** qui évolue chaque trimestre.

Vous pouvez **déplacer le groupe aéronaval** (le porte-avions Charles-de-Gaulle, puis le « France Libre » s'il est mis en service), et un second groupe si deux porte-avions sont en service (voir plus haut) :
- chaque trimestre de présence coûte (budget des armées), use le **potentiel** du groupe (équipages, munitions, maintenance), rapporte de l'influence, améliore les relations avec les pays de la zone et fait baisser la tension ;
- en mer Rouge et à Ormuz, il protège les routes du commerce et du pétrole ; une escale dans l'océan Indien améliore les chances d'exporter le Rafale en Inde ;
- quand le potentiel est épuisé, le groupe rentre à Toulon pour son entretien ; l'Indo-Pacifique, très loin, l'use plus vite.

Quand la tension d'un théâtre devient forte, une **crise** peut éclater (attaques de navires en mer Rouge, menace de fermeture d'Ormuz, évacuation de ressortissants, incident en Baltique…). Elle arrive dans l'onglet Événements, et avoir le groupe aéronaval sur place donne de meilleures options.

**Le groupe aéronaval vu par le chef des armées** : un onglet dédié, **Régalien → Groupe aéronaval**, réunit pour le président (qui décide seul : domaine réservé) ou pour le Premier ministre (qui propose) la vue 3D, la fiche de chaque groupe (position, potentiel, escorte, ce qui manque) et les ordres de déploiement vers chaque théâtre. Le groupe comprend aussi une **FREMM anti-sous-marine avec son Caïman Marine** en vol stationnaire (bouton « Tremper le sonar » : le câble et le sonar plongent sous la surface) et, s'il est disponible, un **porte-hélicoptères amphibie** en renfort (d'ordinaire, il conduit son propre groupe amphibie). La 3D suit vos ordres : **à quai à Toulon** (porte-avions le long de la jetée, escorte de l'autre côté, avions sur le pont) ou **en mission** (formation, sillages, patrouille de Rafale). Dans l'onglet Géopolitique, le bouton « 🎖️ Voir le groupe aéronaval en 3D » (ou « les deux groupes ») montre la même scène : en 3D, à la même échelle, le porte-avions et son escorte **tels qu'ils existent dans votre partie** : frégate de défense aérienne, deux FREMM, sous-marin nucléaire d'attaque en plongée (on le devine sous la surface), ravitailleur, Rafale Marine en patrouille, sillages. Environ deux bâtiments sur trois sont disponibles à un moment donné (les autres sont en entretien ou en entraînement) : avec deux porte-avions, le second groupe manque souvent d'une frégate de défense aérienne et d'un ravitailleur, ce que la fiche signale. Bouton « Ravitaillement à la mer » : le ravitailleur vient à couple du porte-avions et déploie ses tuyaux. Distances resserrées et avions agrandis pour tout voir d'un coup d'œil ; la même scène est dans le Hangar 3D.

**Forces projetables et bases alliées** : dans le même onglet, cinq unités se déploient comme le groupe aéronaval (un groupement tactique interarmes d'environ mille soldats, un détachement des forces spéciales, deux détachements de Rafale, un détachement de soutien aérien avec un A330 Phénix et un avion radar), vers des bases françaises ou alliées : Abou Dhabi (base aérienne 104), Djibouti (base aérienne 188), Jordanie (opération Chammal, aviation seulement), Roumanie et Estonie (missions Aigle et Lynx de l'OTAN, troupes seulement), Lituanie (police du ciel balte, aviation seulement) et Nouvelle-Calédonie. Chaque unité déployée coûte (de 0,12 à 0,4 Md€ par an selon l'unité et la distance), s'use et doit rentrer en métropole pour se remettre en condition ; sa présence apaise la tension du théâtre voisin, renforce l'influence et les relations avec le pays hôte. Une base alliée refuse les unités françaises si les relations se dégradent trop, et les missions de l'OTAN ferment si la France quitte l'Alliance (réforme « La France dans l'OTAN ») : les unités présentes sont alors rapatriées. Effectifs, coûts et effets : hypothèses de jeu.

**Les unités en 3D, comme le groupe aéronaval** : chaque fiche d'unité a un bouton « 🎖️ Voir en 3D », et le Hangar 3D une famille « Unités en mission ». Quatre scènes assemblent les modèles existants à la même échelle (`src/ui/3d/unites.js`) :
- **groupement tactique interarmes** : Jaguar en tête, Griffon et leur infanterie (bouton « Débarquer l'infanterie »), Caesar à l'arrière (« Mettre en batterie », puis tir simulé), Tigre en appui ;
- **forces spéciales** : un Caïman dépose des commandos en corde lisse sur le toit d'un objectif, un Caracal posé débarque le groupe d'assaut, véhicules légers, Tigre en appui feu ;
- **police du ciel** : deux Rafale interceptent un aéronef non identifié (le leader à sa gauche, l'ailier en couverture ; boutons « Battre des ailes » et « Raccompagner hors de l'espace aérien »), ou patrouillent à deux sur les autres bases ;
- **ravitaillement en vol** : un A330 Phénix et deux Rafale, la perche dans le panier.

**Opérations extérieures (crises où l'on envoie des forces)** : au fil des mois, des crises éclatent (tirage avec un aléa séparé : au plus une tous les neuf mois, la même pas avant trois ans) et arrivent dans l'onglet Événements : un groupe terroriste déstabilise le Sud-Liban (la FINUL cesse ses opérations le 31 décembre 2026, résolution 2790 du Conseil de sécurité), des Français pris en otage au Sahel, des provocations sur le flanc est de l'OTAN, des drones et des missiles sur Abou Dhabi. Chaque choix qui engage des forces affiche les unités disponibles ou non (déjà engagées, en remise en condition, hors OTAN), les chances de succès et le coût ; les unités partent pour trois à neuf mois, coûtent plus cher et s'usent davantage qu'une présence sur une base, puis rentrent en métropole. L'issue est tirée à la fin : les chances dépendent des unités engagées (chars et GTIA au Liban, forces spéciales pour des otages, Rafale pour la défense aérienne), de leur potentiel et de la présence du groupe aéronaval. La carte de la Géopolitique montre les opérations en cours, et leur bilan (`src/data/opex.js`, `src/engine/opex.js`). Un sixième moyen projetable s'ajoute : **l'escadron de chars Leclerc** (treize chars ; hors opération, flanc est seulement : Roumanie, Estonie).

**Mirage 2000-5F en police du ciel en Estonie** : nouvelle unité « Escadron de chasse 1/2 « Cigognes » (Mirage 2000-5F) » et nouvelle base d'Ämari (police du ciel balte de l'OTAN), où la France a déployé quatre Mirage 2000-5F et une centaine d'aviateurs en 2018, en 2020 et du 15 mars au 1er août 2022. L'escadron est dissous au retrait des Mirage 2000-5F (vers 2030, date qui suit vos décisions sur le programme Mirage) : il rentre alors en métropole et ne peut plus partir. Scène 3D d'après des photos du détachement :
- deux Mirage en alerte QRA dans leurs abris bétonnés, deux autres qui roulent en file sur la voie de circulation (double ligne jaune, balises bleues, pissenlits) ;
- forêt de pins et de bouleaux, drapeaux estonien et français ;
- configuration de police du ciel : trois bidons (2 × 1 700 L, 1 × 1 300 L) et quatre MICA ;
- bouton « Alerte QRA : décollage » (sortie des abris, virage sur la piste, décollage, train rentré) et vue « Roulage (photo) » cadrée comme la photo.

Au Hangar s'ajoute l'« Interception au-dessus de la Baltique » : deux Mirage 2000-5 face à un aéronef non identifié, ici un avion de renseignement russe de type Il-20, comme en février 2024 au large de l'Estonie. Le modèle du Mirage reçoit aussi une commande « Emport police du ciel ».

**Escadron de chars Leclerc en 3D** : quatre Leclerc en ligne, tourelles en chasse, tir au canon de 120 mm (recul, lueur, fumée, impacts), bond en avant ; décor selon la base ou l'opération (camouflage centre-Europe sur le flanc est, sable au Levant et au désert, nouveau décor de collines sèches et d'oliviers pour le Liban) ; en métropole, alignés devant le hangar avec leurs équipages.

**Dissuasion : patrouille et tir d'essai du M51** : l'écran Dissuasion montre en 3D un SNLE en plongée (à partir de 2035, ou dès sa mise en service si elle est avancée, le SNLE de 3e génération L'Invincible : c'est lui qui tire les missiles d'essai, dans les deux vues 3D, dans le dessin en coupe (gouvernes en X, trappes au ras du pont, kiosque avancé), dans l'historique des tirs et dans la scène du Hangar 3D quand la partie sauvegardée a passé 2035 ; avant son admission au service actif, son tir est un tir de qualification, comme celui du Terrible en 2010), le SNA qui protège sa patrouille, une FREMM et son Caïman Marine à sonar trempé, et le bâtiment d'essais Monge au large du Finistère. On ouvre les trappes, puis on lance un tir d'essai : éjection à froid, sortie de l'eau, allumage, montée et basculement vers l'Atlantique. Le président peut ordonner un vrai tir d'essai dans la partie (un par an au plus, environ 0,1 Md€, 90 % de chances de succès : hypothèses de jeu), qui renforce ou entame l'influence de la France. Repères : tir du M51.3 par Le Vigilant le 6 octobre 2026, M51.3 depuis Biscarrosse le 18 novembre 2023, échec du 5 mai 2013.

La scène suit la partie : en métropole, l'unité est à sa base (engins alignés en garnison, Rafale en alerte devant leurs hangarettes avec un « Décollage sur alerte », Phénix au parking) ; déployée, elle est en mission dans le décor de la région (désert, Europe, Pacifique), avec la livrée qui convient. Décors, effectifs et dispositifs simplifiés ; l'aéronef intercepté est générique et l'avion radar du détachement de soutien n'est pas modélisé.

### Terrorisme, opérations antiterroristes et guerre économique (France)

**Menace terroriste** (onglet Sécurité) : un niveau de menace sur 100 (60 au départ, la France étant en « urgence attentat » depuis mars 2024) qui monte avec les tensions internationales et, un temps, après une intervention (risque de représailles), et qui baisse quand une opération antiterroriste réussit ou quand le renseignement est renforcé. Le Gouvernement choisit la **posture Vigipirate** et les effectifs de l'**opération Sentinelle** (3 000 militaires en permanence, 7 000 ou 10 000 en renfort, avec leur coût). Au fil des trimestres arrivent des **alertes du renseignement** (une filière djihadiste prépare un attentat : entraver, frapper la filière à l'étranger, renforcer Sentinelle, ne rien changer), des **attentats déjoués** et, quand la menace est forte et la protection faible, des **attentats** (choc sur l'activité et le tourisme, colère si les attentats se répètent ; réponses : unité nationale, état d'urgence, riposte militaire, loi antiterroriste). Ces événements apparaissent avec un bandeau « Flash info ».

**Opérations antiterroristes partout dans le monde** (onglet Géopolitique) : le joueur lance lui-même une opération, avec les forces projetables de son choix et ses chances de succès affichées : Levant (frappes contre Daech, opération Chammal), raid au Sahel, golfe de Guinée (appui au Bénin et au Togo), Somalie (depuis Djibouti), Mozambique (Cabo Delgado), Libye (Fezzan). Une réussite fait reculer la menace en France. Les opérations coûtent, usent les unités et suivent les mêmes règles que les opérations extérieures.

**Guerre économique** (onglet Géopolitique) : contre les États-Unis, la Chine ou la Russie, la France peut agir seule (contrôle des investissements étrangers, préférence européenne dans les achats publics) ou pousser Bruxelles, puisque la politique commerciale relève de l'Union : droits de douane de riposte, instrument anti-coercition (jamais utilisé), sanctions. Il faut alors l'accord des partenaires (chance affichée, plus faible contre la Chine, l'Allemagne craignant pour ses exportations). L'adversaire riposte : exportations perdues, secteurs touchés (agriculture, vins et spiritueux, luxe, aéronautique), prix des importations en hausse ; une guerre commerciale totale avec les États-Unis coûte de l'ordre de 0,4 point de PIB. Négocier fait redescendre d'un cran ; l'adversaire peut proposer une trêve. Crises subies : menace américaine de doubler les droits de douane, restrictions chinoises sur les terres rares.

Tous ces tirages ont un aléa séparé, et les réponses par défaut des nouvelles crises ne touchent qu'au niveau de menace ou à la tension commerciale : les parties de référence de la non-régression économique restent identiques.

**Réformes pour l'emploi, la croissance et les avancées sociales** : Territoires zéro chômeur de longue durée (pérenniser ou généraliser), formation massive des demandeurs d'emploi aux métiers en tension, bonus-malus généralisé sur les contrats courts, aide à l'embauche des chômeurs de 57 ans et plus ; nouveau thème « Croissance et investissement » : un « France 2030 » bis, un crédit d'impôt pour l'industrie verte et souveraine élargi, le rapport Draghi porté à Bruxelles ; service public de la petite enfance (100 000 places de crèche), allocations familiales dès le premier enfant, proches aidants. Chacune est sourcée (France Stratégie, Dares, Unédic, Insee, Cour des comptes, Commission européenne…) ; leurs effets sur le chômage et la croissance sont des hypothèses de jeu, signalées.

**Taxe de 15 € par touriste étranger** (thème Dette, France) : pendant dix ans, affectée au désendettement, contre un guide des monuments offert (papier à 2 €, ou numérique). Tous les étrangers (collecte par les hébergements et l'avion, environ 0,8 Md€ net par an, procédure européenne probable : la libre circulation interdit de taxer l'entrée des Européens) ou les seuls non-Européens (sur les billets, comme la taxe de départ japonaise, environ 0,4 Md€). La recette, payée par des non-résidents, réduit le déficit sans peser sur la consommation des ménages ; le recul de la fréquentation (de 0,4 à 0,8 %) coûte un peu d'activité pendant deux ans. La note de suivi affiche les sommes affectées au désendettement ; la taxe s'éteint seule au bout de dix ans.

**500 Md€ d'investissements sans aucun impôt** (thème Croissance, France) : en cinq ans, les sommes investies en France sont exonérées d'impôt sur les sociétés, les nouveaux sites d'impôts de production, et les salaires des emplois créés de cotisations, de CSG et d'impôt sur le revenu, pendant dix ans. Réservé au CAC 40 (aide d'État sélective : enquête européenne, remboursement possible ; risque de censure pour rupture d'égalité devant l'impôt), ouvert à toutes les entreprises, ou conditionné à l'industrie et à l'emploi (cotisations patronales seules jusqu'à 2,5 SMIC, remboursement en cas de départ). Le jeu suit les sommes investies, l'effet d'aubaine, le capital additionnel (qui élève le PIB potentiel puis s'use), les emplois exonérés, la part de l'industrie et le coût cumulé. L'impôt non payé qui finance l'investissement n'est pas compté une seconde fois comme relance de la consommation.

**Souveraineté et puissance économique** (thème de réformes, France) : huit réformes, chacune avec une fiche d'impact en neuf points (coût initial, coût annuel, financement, déficit et dette, PIB, emploi, court, moyen et long terme, réactions, risques) et ses sources. Un bouton propose tout le programme d'un coup.
   - **Excédents réinvestis dans la recherche** : excédents effectifs seulement (le dernier date de 1974), aussi les « bonnes surprises » (déficit meilleur que l'objectif), ou moitié recherche, moitié dette. La dotation de l'année est plafonnée à ce que la recherche peut absorber (6 Md€ la première année, 12 Md€ ensuite) ; au-delà, l'excédent réduit la dette.
   - **Plan de 300 Md€ pour l'intelligence artificielle** (calcul 100, recherche et modèles 70, entreprises 50, formation 40, services publics, défense et industrie 40), financé par l'emprunt, par effet de levier (100 Md€ publics, 200 Md€ attendus du privé et d'InvestAI) ou par redéploiement.
   - **Plan de 150 Md€ pour les technologies quantiques** : emprunt, effet de levier ou programme européen ; la filière n'absorbe que progressivement (moins de 1 Md€ la première année) ; une percée scientifique est possible.
   - **TVA réduite de moitié sur les produits de l'agriculture française** (5,5 % → 2,75 %), avec ou sans contrôle de la répercussion sur les prix (observatoire des prix et des marges, contrôles), ou sur toute l'alimentation (compatible avec le droit européen). Réservée à l'origine française, elle déclenche une procédure d'infraction européenne (article 110 du traité) : défendre, étendre aux produits européens ou abroger, puis, en cas de condamnation, se conformer ou payer une astreinte.
   - **Plan d'autosuffisance alimentaire** (30 ou 12 Md€ sur dix ans) : soutien, modernisation, stockage, agroalimentaire, relocalisations, transmission, recherche agronomique ; auto-approvisionnement des filières en recul et solde agroalimentaire suivis.
   - **Plan national de formation aux métiers de demain** (50 Md€ ou 20 Md€ sur dix ans, ou plan complet financé en partie en recentrant les aides à l'apprentissage, comme le recommande la Cour des comptes) : formations scientifiques et technologiques doublées, mathématiques, sciences et informatique au collège et au lycée, apprentissage industriel, dix grandes écoles nationales des technologies stratégiques, chercheurs internationaux. Suivi des ingénieurs diplômés par an (48 200 en 2023) et du score TIMSS des élèves de 4e (479 en 2023, contre 507 en moyenne dans l'Union et l'OCDE). Les talents formés font dépenser plus vite les plans IA, quantique et industrie.
   - **Fonds souverain citoyen** : l'épargne des particuliers investie en France dans les PME industrielles, les start-up, les entreprises stratégiques, les infrastructures et la recherche. Trois formules : un livret garanti par l'État (rémunéré 0,5 point au-dessus du livret A ; l'État paie si les placements ne suffisent pas), des parts avec réduction d'impôt de 25 % (les épargnants portent le risque), ou 2 % de l'assurance-vie orientés vers le fonds en cinq ans (sans coût budgétaire). Valeur de la part, rendement, garanties payées et répartition suivis trimestre par trimestre.
   - **Réindustrialisation : de 11 % à 22 % du PIB** : tous les leviers (plan de 150 Md€, impôts de production, électricité nucléaire à prix coûtant), la compétitivité seule, ou la préférence européenne. Les leviers rapprochent de l'objectif sans l'atteindre : environ 2 points en 2035 avec tous les leviers, ce qui serait déjà sans précédent récent.

   Les plans pluriannuels distinguent **l'annonce** (loi de programmation), **les crédits votés** chaque année en loi de finances (aucun en loi spéciale ; réserve de précaution gelée, rendue ou annulée selon la trajectoire du déficit ; annulations en cas de dérapage grave) et **la dépense réelle**, au rythme des projets : seule la dépense creuse le déficit. Chaque année, on choisit le rythme du prochain projet de loi de finances : accélérer, suivre la programmation, étaler ou suspendre. Le panneau « Souveraineté et puissance économique » (onglet Réformes) montre les barres annoncé, voté et dépensé, les investissements privés réalisés, le fonds citoyen et huit indicateurs : effort de recherche, part européenne du cloud, autonomie technologique, auto-approvisionnement alimentaire, solde agroalimentaire, part de l'industrie dans le PIB, ingénieurs diplômés par an, score en mathématiques. Événements propres : file d'attente des raccordements électriques des centres de données, chercheurs débauchés, modèle d'IA français au meilleur niveau, examen des aides d'État, percée quantique, bulle des start-up, procédure européenne contre la TVA « origine France », répercussion insuffisante de la baisse de TVA, usine convoitée par les États-Unis, professeurs de mathématiques introuvables, chercheurs américains qui demandent à venir, implantation des dix écoles, start-up du fonds devenue « licorne », krach des valeurs technologiques, pression politique pour sauver une usine avec l'argent des épargnants.

### Compétitivité, exportations et balance commerciale (France)

**Balance commerciale année après année** (onglet « Commerce », et une tuile du tableau de bord) : exportations, importations hors énergie, facture énergétique, solde et taux de couverture, au rythme du trimestre puis année par année, avec l'historique réel depuis 2019 (Douanes, SDES : −69,2 Md€ en 2025, −162,6 Md€ en 2022) suivi des années jouées. Ce que vos décisions apportent au solde est affiché à part. Mécanique (hypothèses de jeu) : les exportations suivent la demande mondiale, moins une érosion des parts de marché de 0,9 % par an ; les importations montent 1,8 fois plus vite que l'activité ; la facture énergétique suit les prix mondiaux (répercutés à 55 %) ; chaque point de PIB gagné par l'industrie relève les exportations de 2,5 % et réduit les importations de 1,5 %. Sans décision nouvelle, le déficit commercial se situe entre 55 et 85 Md€ en 2035 selon les parties.

**Douze réformes**, chacune avec trois options, sa fiche d'impact en neuf points et ses sources : sept dans le nouveau thème « Compétitivité et exportations », deux en Éducation (mathématiques, ingénieurs), trois en Énergie et climat (réacteurs, plan nucléaire, stockage) :
- **fiscalité avantageuse des zones industrielles stratégiques** : zones franches, crédit d'impôt de 30 % ou zones « clés en main » (examen européen des aides à finalité régionale, usines qui changent seulement de région) ;
- **baisse des impôts de production** : CVAE et C3S supprimées dès 2027, −20 Md€ en trois ans, ou −20 Md€ financés pour moitié par la suppression de niches ; les baisses déjà votées ne sont pas comptées deux fois ;
- **baisse des charges sur les salaires** : −4 points de cotisations patronales entre 1,6 et 3,5 SMIC, allègements renforcés près du SMIC (risque de « trappe à bas salaires ») ou −2 points de cotisations salariales (une baisse ciblée de ces cotisations a été censurée en 2014) ;
- **banque publique de développement des exportations** (10 Md€ de capital), renforcement de Bpifrance Assurance Export, ou banque européenne : grands contrats, défauts d'acheteurs ;
- **exportations par filière** : armement, aéronautique, nucléaire, luxe, agroalimentaire, technologies ;
- **partenariats industriels avec les pays émergents** : l'Inde (désormais suivie en diplomatie), cinq pays, ou le Maghreb et l'Afrique ; les transferts de technologie ont un prix ;
- **délais maximaux pour les décisions administratives** sur les investissements stratégiques : ils accélèrent tous les plans d'investissement du jeu ; une décision réputée favorable au bout de neuf mois, environnement compris, risque la censure (Charte de l'environnement) ;
- **mathématiques, sciences et informatique** et **formations d'ingénieurs** (+10 000 ou +15 000 diplômés par an) : des progrès lents, au fil des cohortes, plafonnés en commun avec le plan « métiers de demain » ;
- **prolongation des réacteurs** à 60 ans et au-delà quand l'ASNR le permet, **rester une puissance nucléaire : 100 Md€ en dix ans** (plan pluriannuel annoncé, voté, dépensé ; il reprend les huit EPR2 « en option » de la réforme EPR2 et les petits réacteurs SMR, sans les compter deux fois), et **stockage de l'énergie** (batteries, stations de pompage, chaleur).

Dix-neuf événements propres : grands contrats, droits de douane, avis de l'ASNR sur les 60 ans, défaut générique sur des réacteurs, incendie de batteries, ingénieurs partis à l'étranger, premiers résultats en mathématiques…

**Trois réformes de plus pour réduire le déficit commercial**, avec leurs fiches et leurs sources :
- **interconnexions électriques** (thème Énergie et climat) : tenir les délais des projets décidés et ajouter 1,5 GW, accélérer (+3 GW en huit ans) ou viser +8 GW en treize ans (Allemagne, Espagne, Royaume-Uni, Italie). Chaque GW de lignes nouvelles relève le plafond des exportations d'électricité d'environ 3,5 TWh par an et la marge d'hiver d'environ 0,5 GW. Elles ne rapportent que si la France produit plus qu'elle ne peut vendre : la fiche affiche les TWh réellement vendus en plus ;
- **réparer et reconditionner plutôt que racheter** : TVA à 5,5 % sur la réparation, chèque réparation (l'État paie la moitié de la facture, jusqu'à 200 €), ou durée de vie garantie (cinq ans de garantie légale, dix ans de pièces détachées). Téléphones, ordinateurs, électroménager : quatre produits font 49 des 69 Md€ du déficit ;
- **filière bois** : scieries et deuxième transformation, bois dans la construction publique, ou plan complet. La France exporte ses grumes et importe des meubles, du papier et des panneaux (déficit de 7 à 8,5 Md€ selon les sources).

Mesurés dans le jeu (simulation sans aléas ni vie politique), ces leviers améliorent le solde commercial de 0,3 à 0,9 Md€ par an chacun vers 2038 selon l'option ; le doublement des interconnexions, plus long à construire, atteint 1,2 Md€ en 2040. Ils comptent, mais aucun ne comble seul un déficit de 60 à 70 Md€.

**Demander aux partenaires européens de réduire leurs déficits** (action diplomatique, 2 points, pays de la zone euro) : proposer un pacte de consolidation coordonnée (votre propre trajectoire européenne se resserre aussi), exiger l'application stricte des procédures pour déficit excessif, ou faire pression sur les trois pays aux plus gros déficits. Un État ne peut rien imposer à un autre : les chances dépendent des relations et surtout de l'exemplarité (avec un déficit de 5,4 %, la France est peu entendue). En cas de succès, le solde visé des pays concernés se redresse (jusqu'à 2,5 % de déficit au plus), mais leur demande ralentit un peu, et nos exportations avec (leçon de 2011-2013). Pas plus d'une démarche réussie tous les deux ans. Données de départ mises à jour : Allemagne vers 4,4 % de déficit et Italie 3,2 % (prévisions d'automne 2026 de la Commission), Bulgarie 3,5 % en 2025 et plus de 4 % ensuite (procédure pour déficit excessif ouverte en juillet 2026).

### Contribution européenne, malbouffe, retraite à 68 ans et heures supplémentaires (France)

Quatre réformes, chacune avec trois options, sa fiche d'impact en neuf points, ses sources et un risque constitutionnel. Treize événements propres les accompagnent.

**Baisser la contribution au budget européen** (thème « Baisse des dépenses »). La France verse 23,1 Md€ en 2025, environ 28,4 Md€ en 2026 et 30,9 Md€ sont prévus en 2027 (prélèvement sur recettes, Sénat). Elle en récupère une grande partie (PAC, fonds régionaux, recherche) : sa contribution nette est de l'ordre de 10 Md€ par an. Le montant découle de décisions prises à l'unanimité des Vingt-Sept (article 311 du traité, cadre financier 2028-2034 en négociation).
- **Rabais** : à arracher au Conseil européen sous menace de veto. Les chances dépendent des relations avec l'Union, l'Allemagne et les pays du Sud et de l'Est (environ 30 % au départ) et baissent de moitié une fois le budget 2028-2034 adopté. En cas de succès, environ 1,7 Md€ net par an à partir de 2028, car la France paie elle-même 17,5 % de chaque rabais. Un compromis rapporte 0,8 Md€.
- **Budget plafonné avec les pays « frugaux »** : environ 6 Md€ de contribution en moins pour l'État à partir de 2028. Mais la moitié de ce gain est perdue par les bénéficiaires français des fonds européens (hypothèse de jeu), et les aides PAC baissent de 6 % (2 % en cas de compromis), soit 108 € par mois pour le ménage agriculteur. Cette moitié perdue ne soutient pas la demande intérieure. Les coupes déjà acceptées par l'action diplomatique sur le cadre financier ne sont pas comptées deux fois, dans un sens comme dans l'autre.
- **Ne pas payer 5 Md€** : c'est illégal. Les intérêts de retard courent au taux de la BCE plus 2 points, majoré de 0,25 point par mois de retard (règlement 609/2014, majoration plafonnée à 16 points dans le jeu). Viennent ensuite une procédure d'infraction, puis la retenue des fonds européens destinés à la France : le gain disparaît et l'État avance lui-même les aides agricoles. La Cour de justice peut enfin infliger une somme forfaitaire et une astreinte. Changer d'option ou abandonner la réforme fait payer l'arriéré.

**Taxer à 15 % la malbouffe** (thème « Santé »). L'assiette retenue est d'environ 25 Md€ d'achats de produits très sucrés, salés ou gras (hypothèse de jeu), sur 192,8 Md€ d'alimentation et de boissons non alcoolisées (Insee, 2025).
- **Origine étrangère**, la proposition au sens strict : environ 0,8 Md€ par an, une fois les achats reportés sur des produits fabriqués en France. Elle manque le Coca-Cola, fabriqué à 95 % en France. Elle contredit l'article 110 du traité : en 1980, la France a été condamnée pour avoir taxé le whisky plus lourdement que le cognac (arrêt 168/78).
- **Marques de groupes étrangers**, où que leurs produits soient fabriqués : environ 1,2 Md€. Elle touche le Coca-Cola, mais discrimine selon la nationalité des actionnaires. Le risque juridique est maximal, et des représailles américaines (« section 301 ») sont probables.
- **Composition (sucre, sel, graisses)**, quelle que soit l'origine : environ 3,4 Md€ au départ, puis 2,5 à 3 Md€ quand les fabricants reformulent leurs produits. Seule cette option réduit les dépenses de santé, lentement (jusqu'à 0,5 Md€ par an au bout d'une douzaine d'années, hypothèse de jeu). Elle pèse davantage sur les ménages modestes.

La hausse des prix n'est comptée qu'une fois, au moment de la mise en place. Si la taxe change d'assiette, seul l'écart est ajouté (ou retiré). Abroger la taxe fait redescendre les prix.

**Nouveau système de retraite : 68 ans, 60 % répartition et 40 % capitalisation** (thème « Retraites »). L'âge légal monte de 9 mois par an jusqu'à 68 ans en 2034. 40 % des cotisations retraite du privé (11,2 points sur environ 28) vont sur des comptes de capitalisation. Trois rythmes de bascule :
- **rapide** : 0,75 point par an, 40 % en 15 ans ; l'écart est emprunté ;
- **au rythme des économies** : 0,5 point par an, 40 % en 22 ans ;
- **nouveaux entrants d'abord** : les jeunes cotisent tout de suite à 40 % ; la part totale monte d'environ 0,3 point par an.

L'arbitrage est central. Une fois la bascule achevée, environ 85 Md€ par an ne financent plus les pensions actuelles : c'est la « double charge ». Le report à 68 ans rapporte environ 8 Md€ par an et par année d'âge, nets des prestations versées aux seniors sans emploi (hypothèse de jeu). Les pensions par répartition des nouveaux retraités ne baissent qu'en 30 à 60 ans.

La part de la double charge financée par la dette ne crée pas d'épargne nationale : elle ne relève presque pas la croissance potentielle. Les frais de gestion, choisis par un événement (0,1 %, 0,35 % ou 0,8 % par an), réduisent le capital final : −2 % à −17 % en quarante ans. Exemples étrangers : Pologne, Hongrie, Suède, Danemark, Chili.

Cette réforme remplace le report de l'âge et les deux réformes de capitalisation, et inversement. L'onglet « Capitalisation » montre sa projection.

**Défiscaliser à 100 % toutes les heures supplémentaires** (thème « Travail et emploi »). Aujourd'hui, les heures sup sont exonérées de cotisations salariales et d'impôt sur le revenu jusqu'à 7 500 € par an. Elles restent soumises à la CSG-CRDS (9,7 %) et à l'essentiel des cotisations patronales. Elles représentaient 14,9 Md€ de salaires en 2022 (Cour des comptes), et l'exonération actuelle coûte environ 4,5 Md€ par an.
- **Supprimer le plafond d'impôt** : environ 1 Md€ par an (estimation du gouvernement, octobre 2025).
- **Zéro prélèvement pour le salarié**, CSG-CRDS comprise : environ 2,6 Md€.
- **Exonération totale, cotisations patronales comprises** : environ 5 Md€, une « loi TEPA » élargie. Une heure sup peut alors remplacer une embauche.

Le coût monte de 5 à 25 % avec l'optimisation (primes versées sous forme d'heures sup) : l'évaluation de la loi TEPA n'a pas trouvé de hausse mesurable des heures réellement travaillées (Cahuc et Carcillo).

Rien n'est compté deux fois. La réforme remplace l'option « heures sup libres » du temps de travail, et inversement ; le jeu ne demande le remplacement que pour cette option. Elle tient compte des heures sup qui disparaissent si la durée légale augmente, et de l'annualisation à 1 623 heures par an, qui exonère déjà d'impôt et de cotisations les heures au-delà (mais pas de CSG).

### Baisser les pensions au-dessus de 1 700 € (France)

Réforme du thème « Retraites », votée dans la loi de financement de la Sécurité sociale (PLFSS) : baisser de **5 %, 7 % ou 10 %** les pensions de retraite supérieures à 1 700 € bruts par mois.
- **Qui est concerné ?** Le seuil est presque égal à la pension moyenne (1 705 € bruts fin 2024, DREES). Mais cette moyenne est tirée vers le haut par les fortes pensions : fin 2020, 34 % des retraités touchaient au plus 1 000 € bruts et 8 % plus de 3 000 €. Le jeu en déduit qu'environ 42 % des retraités, un peu plus de 7 millions de personnes, dépassent 1 700 € en 2026, et que la pension médiane est d'environ 1 500 €.
- **Clause anti-effet de seuil** : aucune pension ne descend sous 1 700 €. Sans elle, avec 10 %, une pension de 1 750 € tomberait à 1 575 €, sous une pension de 1 699 € laissée intacte. Exemples avec 5, 7 ou 10 % : une pension de 2 000 € perd 100, 140 ou 200 € par mois ; une de 3 000 € perd 150, 210 ou 300 €.
- **Par personne, pas par foyer** : un couple qui touche deux pensions de 1 600 € est épargné, une veuve seule à 1 800 € est touchée.
- **Économie** : environ 12, 16 ou 23 Md€ bruts par an au départ ; elle suit ensuite la masse des pensions, car le seuil est revalorisé comme les pensions (sinon l'inflation ferait entrer chaque année de nouveaux retraités dans la baisse). Environ 22 % de ce montant manque en CSG, CRDS, Casa et impôt sur le revenu : il reste 9, 13 ou 18 Md€ nets. Dans les simulations, le PIB est plus bas de 0,2 à 0,4 % la première année, car les retraités dépensent l'essentiel de leur pension ; l'écart se résorbe ensuite.
- **Seules les pensions de droit direct baissent**, de base et complémentaires ; la réversion et le minimum vieillesse ne changent pas. Les complémentaires Agirc-Arrco (101 Md€ en 2025, le quart des pensions) sont gérées par les syndicats et le patronat.
- **Politique et droit** : la mesure est très impopulaire chez les retraités, qui votent beaucoup. Elle n'a de majorité dans l'Assemblée élue en 2024 pour aucune des trois options ; le 49.3 reste possible pour un PLFSS, au risque d'une motion de censure. Le Conseil constitutionnel peut la censurer en partie (15, 20 ou 28 % de risque selon le taux), surtout pour les pensions complémentaires. Précédents réels : en France, gel des pensions de base au-dessus de 1 200 € (2014) et hausse de la CSG des retraités (2018) ; à l'étranger, baisses de pensions censurées en Lettonie, en Roumanie, au Portugal et en Grèce, contribution sur les pensions au-dessus de 1 350 € validée au Portugal parce que temporaire, prélèvement sur les pensions au-dessus de 100 000 € par an validé en Italie mais limité à trois ans.
- **Le ménage type « Michel, retraité »** touche 1 705 € : il ne perd que les 5 € au-dessus du seuil. Le « retraité moyen » est juste au seuil, et l'effort porte sur les pensions plus élevées.

Hypothèses : la répartition des pensions (loi log-normale calée sur l'Échantillon interrégimes de retraités 2020 de la DREES) garde la même forme depuis 2020 ; les recettes perdues (9 % de prélèvements sociaux, 13 % d'impôt) et les réactions politiques sont des estimations de jeu. Code : `src/engine/baissePensions.js` ; tests : `tests/baisse-pensions.test.js`.

### Produire en France

L'onglet « Produire en France » (rubrique Économie) propose 13 dossiers où l'État demande à un grand groupe de produire en France : le paracétamol du **Doliprane** et des médicaments essentiels (Sanofi), la Twingo électrique (Renault), des batteries (Stellantis), des puces (STMicroelectronics), des munitions (Thales), des moteurs du Rafale (Safran), de l'hydrogène (Air Liquide), du cloud de confiance (Dassault Systèmes), de la maroquinerie (Hermès), des panneaux solaires (TotalEnergies), des pneus (Michelin), des transformateurs électriques (Schneider Electric).

L'État ne peut pas obliger une entreprise privée : il choisit un **levier**, chacun avec ses chances d'accord et son coût :
- **convaincre** (gratuit, mais souvent insuffisant) ;
- **aide publique** (30 % de l'investissement, dans les limites des règles européennes sur les aides d'État) ;
- **commande publique** sur 5 ans (seulement là où l'État achète : médicaments, munitions, énergie…) ;
- **faire pression** (populaire, mais refroidit les investisseurs et la relation avec le groupe).

Les chances dépendent aussi de la relation avec l'entreprise et du climat des affaires. Si elle accepte, l'usine est construite en quelques trimestres, puis crée des emplois, renforce la souveraineté et **protège des pénuries** : une rupture d'approvisionnement en médicaments ou en puces (plus probable si les relations avec la Chine se dégradent ou si l'Indo-Pacifique se tend) a alors des effets bien plus faibles. Si elle refuse, il faut attendre un an pour revenir à la charge.

Contexte réel du Doliprane : il est fabriqué à Lisieux et à Compiègne par Opella, l'ancienne branche santé grand public de Sanofi, détenue depuis 2025 par le fonds américain CD&R (50 %), Sanofi (48,2 %) et Bpifrance (1,8 %) ; l'État a obtenu des engagements de maintien de la production en France, mais le paracétamol lui-même vient surtout d'Asie, et une production doit démarrer à Roussillon (Isère) chez Seqens.

Ces deux modules s'ajoutent au jeu sans modifier le modèle économique : ils ont leur propre tirage aléatoire, si bien qu'une partie où l'on ne s'en sert pas donne les mêmes indicateurs qu'avant, à l'exception des crises et pénuries qui peuvent désormais survenir.

### Classements internationaux

L'onglet « Classements » montre :
- les 10 premières économies mondiales (PIB en dollars, FMI) ;
- le PIB des pays de la zone euro ;
- la dette et le solde public des 21 pays de l'euro (Eurostat 2025, Bulgarie comprise depuis janvier 2026) ;
- les budgets militaires (SIPRI 2025 : États-Unis, Chine, Russie, Allemagne… France 9e avec 68 Md$) et l'effort de défense en % du PIB, avec la cible de 3,5 % de l'OTAN ;
- un **comparatif sur quatre indicateurs**, parmi les 20 grandes économies ou les 21 pays de l'euro : le **chômage** (au sens du Bureau international du travail, dernières données mensuelles d'août à novembre 2026), l'effort de **recherche et développement** (dépense intérieure de R&D en % du PIB, avec l'objectif européen de 3 %), le **taux de natalité** (naissances pour 1 000 habitants, surtout 2024 et 2025) et les **dépenses sociales publiques** (% du PIB, base SOCX de l'OCDE). Une tuile par indicateur donne votre valeur et votre rang ; chaque pays affiche la période de sa donnée, et la rubrique « Sources et définitions » donne la source, le statut (officiel, repris ou calculé, estimation) et les pièges de comparaison (≈ estimation, † définition différente). Votre pays part de sa valeur officielle puis suit la partie, avec la même variation relative que dans le jeu : chômage, effort total de R&D, part des postes Retraites, Protection sociale, Santé et Travail-emploi dans le PIB. Cela garde la définition internationale quand le jeu en suit une autre (chômage des inscrits en Allemagne, budget fédéral seul aux États-Unis). La natalité, que le jeu ne modélise pas, reste figée ; les autres pays restent à leur dernière valeur connue ;
- la **croissance du PIB, en % par an**, des 10 premières économies mondiales et des pays de la zone euro : une petite courbe par pays, les cinq dernières années et la moyenne depuis le début de la partie. C'est une croissance **nominale** (volume et prix, en dollars pour le monde, en euros pour la zone euro) ; pour la France, le texte rappelle la croissance réelle et l'inflation de l'année.

Votre pays bouge selon vos décisions. Les autres suivent leur trajectoire de croissance et de solde public (hypothèses calées sur le FMI et la Commission), avec les chocs mondiaux de la partie et leurs propres aléas. À politique inchangée, la France reste 2e de la zone euro mais glisse vers la 9e place mondiale en 2050, dépassée par le Brésil et l'Indonésie (taux de change constants).

### Revue de presse

La rubrique « Presse et journal » s'ouvre sur une **revue de presse** : chaque trimestre, sept titres fictifs commentent votre mandat. Ils parlent des réformes adoptées ou rejetées, du budget (49.3, censure, shutdown), des chiffres de l'économie, de la notation, de la banque centrale, des crises géopolitiques, des élections, des sondages et des mouvements sociaux.
- **Des lignes éditoriales différentes.** En France : un quotidien de référence (*Le Méridien*), un titre économique (*L'Indice*), un quotidien de gauche (*Le Tocsin*), un hebdomadaire de droite (*Le Rempart*), une chaîne d'information en continu (*En Continu*), un quotidien régional (*Le Clocher*) et un titre financier international (*The Bond Observer*). L'Allemagne et les États-Unis ont leurs propres titres. Chacun juge une réforme selon ses axes (fiscalité, social, retraites, marché, Europe, souveraineté…), selon son effet sur l'opinion, sur les marchés et sur les groupes qu'il suit. La même réforme est donc saluée par les uns et éreintée par les autres, avec les arguments pour et contre.
- **Une Une par trimestre**, choisie selon l'importance des sujets, avec le climat médiatique (regards favorables, mitigés, critiques). Elle apparaît aussi au tableau de bord et dans le bilan du trimestre, avec les réactions de trois titres.
- **Des faits identiques, des cadrages différents** : la baisse du déficit devient « le cap est tenu » pour un titre, « l'austérité comptable » pour un autre.
- **Le baromètre** : popularité, deux instituts fictifs qui interrogent chacun 1 000 personnes (leurs chiffres s'écartent selon l'erreur d'échantillonnage), marge d'erreur, intentions de vote, projection du second tour.
- **L'attitude des titres** envers l'exécutif évolue avec leurs jugements, puis revient lentement vers leur ligne habituelle.
- Les huit dernières éditions restent consultables, avec la liste des Unes du mandat, des encadrés « Pour comprendre » (cadrage, mise à l'agenda, marge d'erreur, 49.3, notation…) et une note « Comprendre les médias ».

La presse ne fait que lire la partie : elle a son propre tirage aléatoire et ne change ni les indicateurs, ni les votes, ni la popularité.

Elle couvre aussi l'**électricité** : délestage, alerte en cas de grand froid, canicule et centrales au ralenti, défaut générique, refus de l'ASNR, retard d'un chantier EPR2, et vos décisions (fermeture anticipée d'un réacteur, rythme du solaire ou de l'éolien, sécurité d'approvisionnement). Les articles sur l'économie se terminent par une ligne « Concrètement » (voir plus bas). Quand une nouvelle édition paraît, un **point** s'affiche sur la rubrique « Presse et journal » jusqu'à ce que vous l'ouvriez.

### Énergie et électricité : le mix et les centrales nucléaires

Rubrique « Économie », onglet **Énergie et électricité**. Le jeu calcule chaque trimestre la production de chaque filière, la consommation, les échanges aux frontières, le prix de gros, les émissions et la **marge de sécurité en hiver**.

- **Le mix électrique** : une barre par filière (nucléaire, hydraulique, éolien terrestre et en mer, solaire, bioénergies, gaz, charbon), la part bas carbone et les exportations, avec un tableau. Départ réel : en France, 547,5 TWh produits en 2025, dont 373 TWh nucléaires, 95,2 % d'électricité bas carbone et 92,3 TWh d'exportations nettes (RTE).
- **Les 57 réacteurs français, un par un** (18 sites, mis en service de 1978 à 2024) : âge, palier, refroidissement en rivière ou en mer, prochaine visite décennale. Vous pouvez :
  - **fermer un réacteur** avant 60 ans : la perte de production et l'indemnité due à EDF sont affichées avant de valider (comme pour Fessenheim) ;
  - **augmenter la puissance** d'un 1 300 ou 1 450 MW (environ +3 %, deux ans de travaux).
- **L'ASNR décide** : à 40, 50, 60 et 70 ans, chaque réacteur passe un réexamen. Les autorisations sont probables à 40 et 50 ans, moins à 60 et 70 ans (hypothèses de jeu) ; préparer la prolongation (réforme « prolongation des réacteurs ») les rend plus probables. À 80 ans, le réacteur s'arrête.
- **Les EPR2** : décision finale d'investissement d'EDF le 10 décembre 2026 pour six réacteurs (Penly, Gravelines, Bugey), huit autres à l'étude (Chinon, Nogent, Creys-Mépieu, Le Blayais). Dans le jeu, le programme de six réacteurs démarre avec le vote du prêt de l'État (réforme « Nouveaux réacteurs EPR2 ») : premier béton en 2029 au plus tôt, neuf ans de chantier, puis un réacteur tous les 13 mois environ ; d'autres EPR2 peuvent être lancés un par un (voir plus bas).
- **Les rythmes** : curseurs pour le solaire, l'éolien terrestre, l'éolien en mer et les batteries (GW installés par an), et pour l'**électrification des usages** (TWh de consommation ajoutés chaque année : pompes à chaleur, véhicules électriques, industrie). Plus d'électrification réduit les émissions et la facture d'énergies fossiles, mais coûte des aides et fait monter la pointe d'hiver. Les objectifs de la PPE3 (décret du 12 février 2026) servent de repères.
- **La sécurité d'approvisionnement** : effacement des industriels, turbines de pointe, Cordemais gardée en réserve. Si la marge d'hiver devient négative, un grand froid peut entraîner un délestage ; le conseiller vous prévient avant l'hiver.
- **Les aléas** : hydraulicité, vent, canicules (les centrales du Rhône et de la Garonne réduisent leur production), vagues de froid, défaut générique sur tout un palier (comme la corrosion sous contrainte de 2022), retards de chantier. Ils ont leur propre tirage : deux parties aux décisions différentes traversent les mêmes canicules.
- **Projections jusqu'en 2050** : votre trajectoire face à la référence, en 2030, 2035, 2040 et 2050, avec les décisions en préparation.
- **Allemagne et États-Unis** : pas de nucléaire en Allemagne (sortie en 2023) ; vous choisissez le rythme de sortie du charbon (2030, 2038 comme la loi, ou report) et les nouvelles centrales à gaz. Aux États-Unis : programme fédéral de dix grands réacteurs, crédits d'impôt à l'éolien et au solaire, charbon, gaz pour les centres de données ; trois réacteurs redémarrent (Palisades, Crane, Duane Arnold).

Deux trajectoires sont calculées : la **référence** (politique en vigueur et réformes adoptées) et la **trajectoire réelle** (la même, plus vos décisions de l'onglet et les aléas). Seul l'écart entre les deux touche l'économie : balance énergétique, prix de l'énergie, émissions, budget et popularité. Les réformes énergétiques, déjà chiffrées, ne sont donc pas comptées deux fois, et une partie sans décision ni aléa garde les mêmes résultats qu'avant ce module.

Le **parc nucléaire se gère sur le long terme** (quatre vues : parc, nouveaux réacteurs, combustible et déchets, long terme jusqu'en 2070) :

- **chaque réacteur** : âge, état (score et facteurs), production, coût de production (60,3 €/MWh en moyenne pour le parc existant selon la CRE), prochain réexamen et chances d'autorisation de l'ASNR ;
- **prolonger** à 60 puis 80 ans, réacteur par réacteur : coût pour EDF, durée des travaux, risque de refus réduit, disponibilité améliorée ; ou **fermer** un réacteur (indemnité affichée) ;
- **lancer des EPR2 un par un**, site par site, en plus du programme voté : effet de série (le premier coûte plus cher, les suivants moins), préparation, premier béton, chantier, aléas (retards, surcoûts), financement par un prêt de la Caisse des dépôts garanti par l'État (60 % du coût), coût complet du MWh comparé à l'objectif d'EDF (65 à 70 €/MWh) et au prix garanti (100 €/MWh) ; abandon possible avant le premier béton. Commander un réacteur montre aussitôt **son chantier en 3D, en accéléré** (voir « Matériels des armées, centrales nucléaires et palais de la République en 3D »). Une fiche présente l'EPR2 : 1 670 MW, innovations (récupérateur de cœur fondu, jumeau numérique, éléments préfabriqués…), devis de 72,8 Md€ de 2020 pour six réacteurs, premier béton à Penly en mars 2029 et mises en service de 2038 à 2043 selon EDF ;
- **combustible et déchets** : déchargement, traitement à La Hague, place dans les piscines, densification, nouvelle piscine d'EDF, entreposage à sec, stockage géologique Cigéo (coût fixé à 33,36 Md€ par l'arrêté du 30 mars 2026). Si les piscines saturent, des réacteurs s'arrêtent : il faut importer de l'électricité, et le PIB et les recettes baissent ;
- le solde des échanges d'électricité pèse sur l'activité.

**Ce que vos décisions changent** (en haut de l'onglet Énergie, France) : électricité vendue à l'étranger et électricité perdue faute de débouché, apport de vos réformes électriques (comparé au même parc sans ces réformes), pétrole et gaz importés en moins, dépenses, emplois et PIB des chantiers d'EPR2, coût pour le budget, et le total que l'énergie apporte au solde commercial. Un lien mène au commerce extérieur.

**Les EPR2 dans le plan du parc** : dès le vote du programme ou la commande d'un réacteur, chaque EPR2 apparaît sous son site (Penly 3 et 4, Gravelines 7 et 8, Bugey 6 et 7, Creys-Mépieu 1…), avec son statut (projet, préparation du site, chantier avec son avancement, en service), son origine (programme voté ou lancement un par un) et une fiche détaillée avec sa vue en 3D. Les réacteurs neufs en service sont comptés avec les autres (tuile Réacteurs, tableau de bord, puissance du parc). Le journal et la revue de presse annoncent chaque premier béton et chaque raccordement, et alertent quand la France produit plus qu'elle ne peut consommer ou vendre (au plus une fois tous les deux ans). Un retard de chantier ne décale plus que les réacteurs pas encore raccordés.

### Ressources et matières premières (France)

Rubrique « Économie », onglet **Ressources et matières premières** :

- **cours mondiaux** suivis à chaque trimestre : pétrole (Brent), gaz (TTF), uranium, lithium, cuivre, nickel, cobalt et terres rares, à partir des cours de décembre 2026, avec un retour progressif vers l'équilibre, le cycle de la demande chinoise et des aléas propres ; graphiques indexés (base 100) ;
- **fournisseurs** de pétrole, de gaz et d'uranium : parts, volumes, coûts et risque, pays par pays. Trois **stratégies d'achat** pour diversifier : au meilleur prix, plafonner les fournisseurs à risque, acheter chez les alliés (plus cher, plus sûr) ; les contrats se renégocient progressivement ;
- **stocks stratégiques** (pétrole, gaz, uranium, métaux critiques) : niveau visé, coût de constitution et de portage, utilisation en cas de crise ;
- **dix-huit chocs de marché** reliés aux crises géopolitiques du jeu : décision de l'OPEP+, fermeture du détroit d'Ormuz, sabotage d'un gazoduc, quotas chinois sur les terres rares, cobalt congolais, nickel indonésien, uranium kazakh… et l'interdiction du GNL russe en 2027. Ils changent les prix à la consommation, la facture énergétique, la croissance, les exportations et les finances publiques ;
- la **facture** de chaque ressource et la **dépendance de l'Europe** aux métaux critiques (part importée, sécurité d'approvisionnement).

### Commerce extérieur (France)

Rubrique « Économie », onglet **Commerce extérieur**, en cinq vues (Ensemble, Secteurs, Partenaires, Dépendances, Politique commerciale) :

- **13 secteurs et 17 partenaires** : exportations, importations et soldes, reconstruits à partir des totaux de 2025 (Douanes) et de faits publiés ; l'énergie est rattachée aux pays fournisseurs de l'onglet Ressources ;
- **dépendances stratégiques** : aimants et terres rares, gaz, pétrole, uranium, batteries, panneaux solaires, électronique, principes actifs des médicaments, textile ;
- **prix et volumes** échangés, termes de l'échange (base 100 au départ) ;
- **politique commerciale** : défense commerciale européenne (ouverte, ferme ou offensive), à faire accepter par les autres États membres, et deux **marchés prioritaires** au plus pour la diplomatie économique ;
- **neuf crises commerciales** (commandes d'avions, ripostes douanières, voitures chinoises, petits colis, accord avec l'Inde…), reliées aux crises existantes (sécheresse, mer Rouge, Ormuz) sans double compte ;
- **facture énergétique détaillée** : pétrole, gaz, charbon et électricité. L'électricité vendue à l'étranger vient du bilan électrique (volumes et prix de gros du trimestre) : 92,3 TWh vendus 5,5 Md€ en 2025 (SDES). Ses ventes sont plafonnées par les lignes vers les voisins : au-delà, la production supplémentaire ne rapporte rien et fait baisser les prix. La contribution de l'énergie au solde se lit en trois parts (électricité, pétrole et gaz, autres décisions), et le tableau des années ajoute l'électricité vendue ;
- le commerce pèse sur la **croissance** (au trimestre suivant), l'**industrie**, l'**emploi**, le **budget** (droits de douane, aides) et la compétitivité-prix.

### Grands défis : 28 nouvelles réformes (France)

Pour répondre aux défis économiques, technologiques et géopolitiques de 2026, 28 réformes s'ajoutent au catalogue, chacune avec trois options, une fiche d'impact en neuf points, au moins trois sources, le vote prévu de chaque groupe et des événements propres (28 en tout : mine de lithium contestée, échec d'un lanceur, réserves d'eau contestées, surcoût du canal Seine-Nord…) :

- **transition énergétique** (thème Énergie et climat) : plan solaire (haut de la PPE3, toitures, rythme allemand), gaz renouvelables (biométhane, hydrogène), sobriété (État exemplaire, décret tertiaire, bonus-malus), réseaux électriques, adaptation au changement climatique ;
- **souveraineté** : métaux critiques (recyclage, mines, les deux), médicaments essentiels produits en Europe, filière batteries ;
- **secteurs stratégiques** (nouveau thème, avec le plan IA et le plan quantique) : semi-conducteurs, spatial (lanceurs, constellation, défense spatiale), économie de guerre (munitions, drones, stocks), cloud souverain, centres de données ;
- **recherche et innovation** (nouveau thème, avec la R&D financée par les excédents) : crédits de la recherche publique (jusqu'à 1 % du PIB), attirer des chercheurs, agence pour l'innovation de rupture ;
- **éducation et santé** : écrans et enfants, universités, prévention (tabac, alcool, sport), santé mentale, formation des soignants et délégation de tâches ;
- **agriculture et souveraineté alimentaire** : eau (réutilisation, stockage, sobriété), installation des jeunes agriculteurs, revenu agricole (prix planchers, contrôles EGalim, cantines), engrais ;
- **infrastructures et transports** : ponts et routes, ports et canal Seine-Nord, petites lignes ferroviaires.

Ces réformes agissent sur les autres systèmes du jeu, seulement une fois en vigueur :

- les GW de solaire et l'électricité consommée par les électrolyseurs, les centres de données et les usines d'ammoniac s'ajoutent aux trajectoires de l'onglet Énergie ;
- le recyclage, les mines et les stocks réduisent la dépendance aux métaux critiques (onglet Ressources) et amortissent un blocage des aimants chinois ;
- les puces, batteries, médicaments, munitions et engrais produits en France changent le poids des secteurs dans les échanges (onglet Commerce extérieur), à total inchangé ;
- l'adaptation et la gestion de l'eau réduisent le coût des sécheresses et des inondations ;
- les usines de batteries, de puces, de médicaments et de munitions mettent ces secteurs à l'abri des pénuries (onglet Produire en France) ;
- les crédits de recherche, d'éducation et de transports alimentent les stocks de capital du moteur (recherche, capital humain, infrastructures), qui soutiennent la croissance potentielle avec retard : ces réformes n'y ajoutent qu'un petit bonus propre, pour ne pas compter deux fois.

### Allocution du 20 h : choisir son sujet

Dans « Politique et opinion », l'action **Allocution au 20 h** ouvre un panneau de préparation :

- **le sujet** : un message général, ou l'un des dix thèmes du baromètre (pouvoir d'achat, emploi, santé, éducation, sécurité, environnement, finances publiques, retraites, entreprises, international). Les thèmes sont classés selon les **préoccupations** du moment : en France, le pouvoir d'achat arrive en tête au départ, devant la santé et la sécurité (ordre inspiré des enquêtes de 2025-2026). Une préoccupation monte quand l'opinion du thème se dégrade ou que l'actualité s'en mêle (inflation, chômage, taux d'intérêt, canicule ou délestage) ;
- **le titre** de votre intervention, librement (90 caractères au plus), repris dans le journal et par la presse ;
- **un aperçu** avant de valider : gain de popularité estimé (en points et en nombre de personnes), groupes les plus touchés, crédibilité, réformes que vous expliquez, risque de petite phrase.

Ce que le jeu calcule :
- parler de la **première préoccupation** porte davantage qu'un message général, parler d'un sujet secondaire porte moins ;
- la **crédibilité** dépend de votre bilan sur le thème : annoncer la santé comme priorité après avoir coupé dans les hôpitaux affaiblit le message et augmente le risque de petite phrase ;
- l'effet se concentre sur les groupes concernés (les retraités pour les retraites, les entrepreneurs pour les entreprises…) ;
- le **service après-vente** : une allocution sur le thème d'une réforme récente ou proposée ce semestre réduit la colère qu'elle suscite ;
- une allocution réussie fait un peu remonter le thème dans le baromètre ;
- le conseiller suggère le sujet le plus porteur, et la presse commente l'intervention selon votre crédibilité.

### Des chiffres parlants

Les grands nombres sont traduits en équivalents concrets, à côté du chiffre officiel :
- **tableau de bord** : PIB par habitant, nombre de chômeurs, dette par habitant, euros empruntés chaque seconde, intérêts par habitant comparés au budget d'un ministère (en France, au départ, plus que le budget de la Défense), nombre d'adultes qui vous approuvent, émissions par habitant ;
- **bilan du semestre** : « ≈ 40 000 chômeurs de moins », « un panier de 100 € coûte 101,80 € un an plus tard », « ≈ 12 Md€ de déficit en moins par an (≈ 174 € par habitant) » (exemples) ;
- **budget** : dépenses, intérêts, recettes et emprunt par habitant et par an, et chaque ministère en euros par habitant ;
- **réformes** : économie ou coût par habitant, et chômeurs en plus ou en moins ;
- **popularité** : un point de popularité vaut environ 550 000 adultes en France.

Populations : 69,1 millions d'habitants en France au 1er janvier 2026 (Insee), 83,5 millions en Allemagne fin 2025 (Destatis), 341,8 millions aux États-Unis au 1er juillet 2025 (Census Bureau).

### Mes parties : enregistrer, nommer, comparer, reprendre

Chaque partie peut porter un nom et rejoindre la bibliothèque **« 📂 Mes parties »** (à l'accueil ou dans ☰ Menu), pour la reprendre plus tard ou la comparer à d'autres.

- **Enregistrer sous un nom** : bouton **💾** en haut de l'écran, ou ☰ Menu → « Enregistrer la partie… ». Le jeu propose un nom (par exemple « France, Premier ministre (Facile) »), que vous pouvez changer (60 caractères au plus). Ensuite, comme un document, la partie enregistrée **se met à jour toute seule** à chaque trimestre validé (et quand vous annulez un tour).
- **Copie figée** : « 📌 Garder une copie figée de ce moment » photographie la partie à la fin du dernier trimestre joué (« Rigueur 2027 — fin T4 2026 »). Une copie figée ne change jamais : la reprendre, c'est repartir de ce moment sans l'abîmer ; pour garder la suite, on l'enregistre sous un nouveau nom. C'est l'outil du « et si… ? » : figer la partie avant une réforme risquée, puis jouer deux suites différentes et les comparer.
- **La liste** (les parties jouées le plus récemment en tête ; recherche et tri par nom, score ou avancement à partir de quatre parties) montre pour chacune le pays, le rôle, le mode, l'avancement (« jouée jusqu'à la fin du T1 2027 · tour 3 sur 97 »), le score, la popularité, la dette, le déficit et le chômage, la date du dernier enregistrement et la taille. Actions : **Reprendre**, Renommer, Télécharger, Supprimer (avec confirmation). L'accueil affiche aussi les trois dernières parties jouées.
- **Rien ne se perd par mégarde** : si la partie en cours n'est pas enregistrée (au-delà du premier trimestre) et que vous en commencez ou en reprenez une autre, ou que vous la quittez, le jeu propose de l'enregistrer d'abord.

**Comparer** : cochez de deux à quatre parties, puis « ⚖️ Comparer ». Chaque partie reçoit une lettre (A à D) et une couleur, dans l'ordre où vous l'avez cochée.
- **Au même trimestre** (par défaut) : toutes les parties sont prises au dernier trimestre qu'elles ont toutes atteint. C'est la comparaison équitable : même durée au pouvoir, même conjoncture mondiale. **Au dernier trimestre joué** : chacune est prise à son dernier trimestre ; la plus avancée a eu plus de temps pour que ses réformes agissent, ou pour que les crises s'accumulent, et le jeu le signale.
- **15 indicateurs** en quatre groupes (politique et société, économie, finances publiques, climat et monde). Une ★ marque la meilleure valeur sur 13 d'entre eux : la plus haute ou la plus basse selon l'indicateur et, pour l'inflation, la plus proche de 2 % (la cible de la BCE et de la Fed). La dépense et les recettes publiques ne sont pas classées : leur niveau est un choix politique, pas une performance. Avec deux parties, une colonne donne l'écart B − A.
- **Une courbe par partie** pour l'indicateur de votre choix, depuis le départ, avec un repère à 2 % pour l'inflation ; un tableau donne les mêmes chiffres.
- **Les réformes en vigueur** à la date comparée : communes à toutes les parties, propres à l'une d'elles, ou communes mais avec des options différentes.
- **Une note de lecture** dit ce que la comparaison permet de conclure. Avec le même code de partie et les mêmes réglages, les parties partent de la même situation et du même tirage du hasard : les écarts viennent de vos décisions et des événements qu'elles ont déclenchés (le hasard diverge dès que les choix diffèrent). Avec des codes ou des réglages différents (mode de jeu, rôle, effets des réformes, durée de la partie), une partie des écarts vient du hasard ou des règles du jeu. Une copie figée comparée à sa partie d'origine leur est identique jusqu'à la date de la copie : tout écart vient des décisions prises depuis. Le score reste provisoire tant que la partie n'est pas finie.

**Le code de partie ne change plus** : le code affiché (menu, « À propos », écran de fin) est celui du départ. Avant cette version, il changeait à chaque trimestre, ce qui empêchait de rejouer une partie à l'identique. Pour comparer deux stratégies « toutes choses égales par ailleurs », lancez une partie personnalisée avec le même code et les mêmes réglages.

**Où sont les parties ?** Seulement dans le navigateur de l'appareil : rien n'est envoyé nulle part. Le jeu les range dans IndexedDB (base « chef-de-gouvernement ») ; à défaut, dans le stockage local du navigateur (quelques mégaoctets, soit une dizaine de parties) ; à défaut encore, dans la mémoire de l'onglet, avec un avertissement, car tout est alors perdu à la fermeture. Une partie pèse environ 70 Ko au départ et 500 Ko jouée jusqu'en 2050 ; la bibliothèque en garde 60 au plus.

Le navigateur peut effacer ces données : quand on vide les données de navigation, quand l'appareil manque de place, ou, dans Safari, après sept jours d'utilisation du navigateur sans visite du site (une application installée sur l'écran d'accueil a son propre compteur). Le jeu demande au navigateur de conserver ses données (`navigator.storage.persist()`), ce que celui-ci peut refuser. **Téléchargez donc les parties qui comptent** : « Télécharger » (une partie) ou « Tout télécharger » (un seul fichier, `chef-de-gouvernement-mes-parties-AAAA-MM-JJ.json`), puis « Importer un fichier » pour les retrouver, sur le même appareil ou sur un autre. L'import accepte un fichier de bibliothèque (50 Mo au plus) ou une sauvegarde simple ; chaque partie y est contrôlée comme une sauvegarde importée, et une partie illisible est écartée sans bloquer les autres.

### Jouer jusqu'en 2050

- **Élections à leur date** (théorique au-delà du mandat en cours) :
  - France : présidentielles 2027, 2032, 2037, 2042 et 2047, suivies des législatives ; régionales, municipales et européennes ;
  - Allemagne : Bundestag tous les 4 ans, recalé après une élection anticipée ; Länder ; européennes ;
  - États-Unis : présidentielle tous les 4 ans avec renouvellement du Congrès, mi-mandat entre deux.
- **Perdre le pouvoir arrête la partie**, mais l'écran de fin propose de continuer en **bac à sable** (score arrêté à la date de la défaite) pour voir où mènent vos choix.
- **France** : un gouvernement renversé par une censure est remplacé par un autre de votre camp (comme après les chutes de Michel Barnier puis de François Bayrou). Cela coûte de la crédibilité et de la stabilité ; un budget censuré est remplacé par une loi spéciale.
- **Usure du pouvoir** : chaque nouvelle présidentielle française repart d'un duel serré (48/52) ; aux États-Unis, un camp qui brigue un troisième mandat consécutif perd 3 points (modèle « time for change » d'Alan Abramowitz).
- **Long terme** :
  - la hausse du nombre de retraités ralentit après le départ des générations du baby-boom ;
  - à 0 %, la dépense de santé suit les besoins liés au vieillissement (+0,8 % par an en volume en France, +0,9 % en Allemagne, +3,2 % pour Medicare et Medicaid) ;
  - aux États-Unis, l'épuisement du fonds de la Social Security (vers 2034) entraîne la baisse automatique des pensions prévue par la loi.
- **Objectifs** : ceux du mandat en cours sont jugés à sa fin, puis viennent les objectifs 2050 (dette, émissions, dépenses de retraite).
- **Ordres de grandeur, France, à politique inchangée** : la dette dépasse 140 % du PIB et l'écart de taux franchit 300 points vers 2036, ce qui déclenche une crise de la dette. Les réformes lentes montrent ici leurs effets : avec la retraite à 68 ans, la dette repasse sous 100 % avant 2050, surtout grâce à des intérêts plus faibles (effet « boule de neige » inversé).

### Pour rendre le jeu agréable

- un **accueil illustré** (la cour du palais, le matin en thème clair, le soir en thème sombre) avec le pays, le rôle et la difficulté, puis un seul grand bouton, visible sans défiler ; camp, durée, effets et code de partie dans deux fenêtres ; les choix sont mémorisés, et une partie en cours devient le bouton principal ;
- un **chargement en deux temps** : l'accueil s'affiche d'abord (108 Ko de programme compressé, au lieu de 930), le moteur et les écrans arrivent pendant que l'on fait ses choix (voir « Chargement ») ;
- un onglet Entreprises avec les **40 valeurs du CAC 40** (composition inchangée depuis le 22 décembre 2025 selon Euronext et la presse : entrée d'Euronext en septembre 2025, d'Eiffage en décembre 2025), des fleurons non cotés (EDF, Naval Group) et Dassault Aviation, avec un filtre « CAC 40 » ;
- un **code de partie** (celui du départ : il ne change pas en cours de partie) : avec le même code, les mêmes réglages et les mêmes décisions, on vit les mêmes événements, ce qui permet de se lancer des défis ; le résultat final se **partage** en un geste (feuille de partage du téléphone ou copie) ;
- un **menu unique** (☰) : enregistrer la partie sous un nom, Mes parties, sauvegarder, charger, options, visite guidée, partager le jeu, à propos ;
- des **options** enregistrées dans le navigateur : interface essentielle (par défaut) ou complète, thème clair, sombre (bleu nuit, appliqué dès le chargement, contrastes vérifiés, y compris quand le jeu est affiché dans une autre page) ou comme l'appareil, taille du texte, animations réduites, confirmation avant de valider un tour s'il reste des événements à trancher ;
- une page **« À propos »** : ce que le jeu est et n'est pas, vie privée, sources ; sur le site complet, liens vers la politique de confidentialité et la page Contact ;
- une navigation simplifiée en rubriques (Tableau de bord, Gouverner, Régalien, Politique et opinion avec les institutions, Économie avec « Produire en France » et les entreprises, Monde avec la géopolitique, les classements internationaux et les grands rendez-vous, Journal et sources ; les ménages types et les sources détaillées en interface complète), avec des sous-onglets ; le jeu retient le dernier sous-onglet ouvert dans chaque rubrique ;
- un **tableau de bord** dont les indicateurs sont rangés en quatre groupes (économie ; finances publiques, avec le fonds souverain s'il existe ; politique et société ; monde, souveraineté et climat), et des graphiques qui s'adaptent à la largeur de l'écran (textes lisibles sur téléphone) ;
- un **conseiller** signale chaque trimestre les urgences (budget qui ne passe pas, censure, shutdown, plafond de la dette, élection proche, risque social, fleuron en difficulté, marge d'électricité trop faible avant l'hiver) avec un bouton « Agir » qui mène au bon onglet ; il suggère aussi le sujet d'allocution le plus porteur ;
- une **visite guidée** en onze étapes au premier tour du mode Facile (bouton « ? » pour la relancer), dont une sur l'énergie ; elle s'efface sous les fenêtres (confirmation, bilan) au lieu de les recouvrir, laisse de la place en bas de page pour qu'aucun bouton ne reste caché dessous, et se ferme d'elle-même une fois le premier tour joué ;
- des **chiffres animés** qui clignotent en vert ou en rouge selon que la variation est favorable ;
- un **bilan de fin de tour** animé, des **notifications** (votes, élections, réformes, entreprises) et des **confettis** quand vous gagnez une élection, réussissez des Jeux ou débloquez un succès ; les notifications donnent le nom complet de la réforme adoptée et racontent le vote du budget (vote, ou 49.3 suivi d'une motion de censure, avec le nombre de voix nécessaires) ;
- un encadré **« Ce semestre »** qui liste vos décisions en préparation onglet par onglet (réformes, crédits des ministères, impôts, énergie, armées…) : chaque puce mène à son onglet, et les événements à trancher sont signalés en tête ;
- un bouton de validation qui affiche « Le semestre se joue… » pendant le calcul (utile sur les téléphones lents) et ignore un second clic ;
- des libellés qui suivent le rythme de la partie (« ce semestre », « à la validation du tour ») ; la variation de popularité de la solidité du pouvoir couvre tout le dernier tour joué ; les décimales s'écrivent à la française (« 51,4 % ») dans le journal, les résultats d'élection, les objectifs et le conseiller ;
- sur téléphone et tablette, où la colonne de droite passe sous chaque onglet, la liste des objectifs démarre repliée avec un résumé (« 3 sur 15 atteints ou en bonne voie ») : chaque page est plus courte d'environ 1 400 px ;
- 17 **succès** à débloquer (premier budget, sous les 3 %, la dette recule, le peuple a tranché, des Jeux réussis…) ;
- les animations respectent le réglage système « réduire les animations ».

### Moins de répétitions

Sur 12 parties simulées jusqu'en 2050 sans décision du joueur (le cas le plus répétitif), le nombre de cartes à trancher passe de 168 à 122 par partie.
- **Rendez-vous annuels reconduits.** Le sommet Choose France (mai-juin) et le sommet de l'OTAN (juillet) ne reposent plus la même question chaque année : le choix fait une première fois s'applique de nouveau d'année en année (reconduction tacite), et la question revient au bout de cinq ans. On peut en changer à chaque rendez-vous dans l'onglet Événements (encadré « Rendez-vous annuels reconduits ») ; un nouveau choix relance le délai de cinq ans. Le journal note « (choix reconduit) », l'encadré « Ce semestre » liste les rendez-vous reconduits et l'onglet Entreprises rappelle le format de Choose France en vigueur. Choose France passe de 24 questions par partie à 5, l'OTAN de 23 à 4,5.
- **OTAN : un objectif tenu n'est plus redemandé.** Quand les dépenses de défense atteignent 3,5 % du PIB, « s'engager » ne relève plus le budget de 5 % : les alliés saluent l'effort. Un engagement reconduit ne s'empile donc pas sans fin.
- **Probabilités saisonnières corrigées.** La probabilité d'un événement s'entend par trimestre. En rythme semestriel, le jeu la doublait pour tous les événements, même ceux qui ne peuvent arriver qu'en un trimestre précis : le sommet de l'OTAN (60 % par an) était devenu certain, la sécheresse d'été passait de 30 % à 60 % par an. La probabilité n'est désormais doublée que si l'événement peut survenir dans chacun des deux trimestres du tour ; un événement propre au second trimestre (le jugement de Karlsruhe, en Allemagne) peut de nouveau arriver. Sécheresse : 13 cartes par partie, puis 7,6.
- **Notation** : la carte « dégradation » ne revient pas avant un an et nomme l'agence et la note (« Notation : Moody's abaisse la note à A2 ») ; 20 cartes par partie, puis 12.
- **Des titres qui varient** : « Nouvel été de canicule » quand la sécheresse revient ; dans la presse, quatre formulations du sondage stable qui tournent, le 49.3 compté d'une année sur l'autre (« deuxième passage en force d'affilée »), le G7 raconté dossier par dossier (« percée sur le climat, échec sur l'Ukraine »), « Les taux montent encore » quand un chiffre poursuit sa hausse, et des titres de journaux qui évitent ceux des deux éditions précédentes (22 % de reprises sur une partie type, 6 % désormais).
- **Moins d'alertes en double** : une alerte déjà portée par le conseiller (marchés, événements) n'est plus répétée au tableau de bord ; le conseiller ne compte que les événements pas encore tranchés et fait tourner l'objectif en retard qu'il met en avant ; une fois tout tranché, l'encadré « Ce semestre » affiche « ✓ 3 événements tranchés » en vert au lieu de l'appel orange.
- **Mode bac à sable** : une défaite évitée n'est plus réécrite au journal chaque trimestre ; elle est rappelée une fois par an (« La situation dure depuis 2 ans »).

Effet sur l'équilibre (10 parties sans décision du joueur) : en 2050, popularité de 26,7 % à 28,5 %, dette de 238 % à 205 % du PIB, défense de 3,35 % à 2,6 % du PIB. La cause principale : l'engagement OTAN par défaut ne relève plus le budget de défense chaque année, mais six années sur dix environ.

### Jouer les États-Unis ou l'Allemagne

Depuis le 26 décembre 2026, ces deux pays ne sont plus des variantes de la France : situation de départ, Parlement, dossiers, réformes et diplomatie leur sont propres. Mêmes règles pour tous les partis.

**Départ au 25 décembre 2026** : budget voté, chiffres, sondages, indices boursiers et calendrier réels. Après le premier tour, « Et dans la réalité ? » compare vos choix à ce qui s'est passé, avec les sources (`src/data/realite.js`).

**États-Unis**

- **Le Congrès juge chaque texte sur son contenu**, puis selon le camp qui le propose (`voterAuCongres`, dans `src/engine/politique.js`). Un même impôt sur les plus riches est refusé par le Congrès sortant et accepté par le suivant : celui qu'ont élu les Américains le 3 novembre 2026 siège à partir du 3 janvier 2027, avec [260 démocrates à la Chambre et 56 au Sénat](https://www.cookpolitical.com/analysis/national/national-politics/how-far-will-democratic-waters-recede-next-cycle).
- **Les impôts se votent** (revenu, sociétés, cotisations, énergie), sauf les droits de douane, que le président décide seul tant qu'une loi ne l'en prive pas.
- **Un Congrès de l'autre parti envoie ses propres lois** (`src/data/evenementsCongres.js`), une par an au plus : signer, négocier ou refuser. Un veto ne tombe que devant les deux tiers de chaque chambre (290 représentants et 67 sénateurs), mais il se paie : les crédits votés le même semestre peuvent être bloqués, et la prévision l'annonce avant de valider.
- **Trois façons de voter les crédits** : budget complet, compromis avec l'autre parti ou financement provisoire. L'écran « Congrès » donne les voix de chacune à la Chambre et au Sénat. Sans aucune des trois, l'administration ferme.
- **Dix initiatives diplomatiques** propres à la Maison-Blanche (`src/data/diplomatieUS.js`) : Iran, trêve avec la Chine, accord nord-américain, Union européenne, Ukraine, gaz, minerais, traité nucléaire, sommet, aide étrangère.
- **Le G7 vu de Washington** : les dossiers et les concessions changent (`VARIANTES_G7`, dans `src/data/g7.js`). Le désaccord commercial porte sur les surtaxes américaines ; l'accord suppose d'en suspendre une partie.

**Allemagne** (`src/engine/loiAllemande.js`, `src/data/laender.js`)

- **Trois étapes pour une loi** : le comité de coalition (sans l'accord de chaque allié, le texte ne part pas), le Bundestag, puis le Bundesrat pour les impôts partagés avec les Länder et pour la Loi fondamentale.
- **Les réformes d'un même semestre forment un seul paquet** : une mesure qui plaît au SPD peut en faire accepter une autre, comme dans un accord de coalition.
- **Le Bundesrat se compte Land par Land** : 69 voix, majorité à 35, deux tiers à 46. Un Land dont les partis se divisent s'abstient, et cela vaut un refus. La CDU/CSU et le SPD ne tiennent seuls que [24 voix](https://koalitions-rechner.de/bundesrat-mehrheit.html) : il faut convaincre les autres.
- **Un compromis avec les Länder** sauve une réforme fiscale, réduite de moitié. Précédent : en 2024, une loi d'allègements était passée [de 7 à 3,2 Md€ par an](https://www.beck-aktuell.de/heute-im-recht/rechtspolitik-gesetzgebung/vermittlungsausschuss-wachstumschancengesetz-krankenhaustransparenzgesetz-online-klinik-atlas-kfz-versicherungspflicht-2024-02-22).
- **La coalition suit les urnes** (`src/engine/coalition.js`) : après une élection fédérale, la CDU/CSU gouverne avec le SPD, avec les Verts ou avec les deux, selon les sièges ; jamais avec l'AfD ni Die Linke. Chaque allié a ses engagements et peut bloquer un texte, le moins content décide de la survie de l'ensemble, et ses Länder comptent au Bundesrat. Les engagements des Verts sont supposés : aucun accord de ce type n'existe à ce jour.
- Calage sur trois votes réels : retraites (318 voix contre 224), aide minimale (321 contre 268), budget 2027 (316 contre 260).

**Dans les deux pays**, les réformes communes ont leurs propres textes et montants (`src/data/reformesPays.js`), de même que les dossiers (`src/data/dossiersPays.js`) ; les onglets qui n'ont de sens qu'en France sont retirés, et les montants américains s'affichent en dollars. `tests/pays.test.js` relit tous les écrans à la recherche d'un mot français égaré.

### Régimes politiques modélisés

| | France (semi-présidentiel) | Allemagne (coalition) | États-Unis (présidentiel) |
|---|---|---|---|
| Vote du budget | Chaque T4 ; vote, puis 49.3, compromis avec le PS, ordonnances (art. 47) ou loi spéciale | Chaque T4 ; vote de la coalition (défections possibles) | Crédits votés avant le 1er octobre (T3), et une seconde fois si le financement n'est que provisoire (le premier expire le 19 mars 2027) : Chambre puis 60 voix au Sénat ; budget complet, compromis ou financement provisoire (CR) ; sinon **shutdown** |
| Survie | Motion de censure (majorité absolue de 289) après un 49.3 ou spontanée | Satisfaction des alliés (le SPD, et parfois les Verts) ; rupture de la coalition, puis élections | Le président ne peut pas être renversé ; défaite en cas de **défaut** (plafond de la dette non relevé) |
| Autres règles | 49.3 limité à un texte hors budget par session ; dissolution ; référendum ; présidentielle suivie de législatives | Comité de coalition, puis Bundestag ; Bundesrat, Land par Land, pour les impôts partagés (35 voix sur 69) et la Constitution (46 voix) ; conciliation ; question de confiance ; accord de coalition suivi point par point | Obstruction au Sénat (60 voix) ; réconciliation budgétaire à 51 voix une fois par exercice, hors Social Security (règle Byrd) ; impôts votés par le Congrès ; veto, surmonté par deux tiers des deux chambres ; Congrès élu le 3 novembre 2026, installé le 3 janvier 2027 ; présidentielle 2028 sans le président sortant |
| Règles budgétaires | Procédure européenne pour déficit excessif, clause dérogatoire défense | Frein à l'endettement (défense au-delà de 1 % du PIB et fonds spécial exclus) | Plafond légal de la dette brute (41 100 Md$) ; fonds de la Social Security (épuisement projeté en 2034, 2032 pour le seul fonds retraite) |

Les **objectifs** sont générés automatiquement à partir de la situation de départ : 3 à 5 principaux et des secondaires, avec une jauge de progression. Le **score final** pondère soutenabilité, bien-être social, transition écologique, innovation, stabilité politique, influence et objectifs, avec des poids qui dépendent du régime.

## Données : sources, statuts et mise à jour

Les données de chaque pays sont dans `countries/<pays>.json` (dont `etats-unis.json`, périmètre fédéral, en Md$) ; le contexte commun (énergie, BCE, OTAN) est dans `countries/_contexte-mondial.json` et les grands rendez-vous internationaux dans `countries/_grands-evenements.json`. Chaque valeur est stockée avec sa source, son URL, sa date et un **statut** :

| Statut | Signification |
|---|---|
| `officiel` | publication d'un institut statistique, d'une banque centrale, du Parlement |
| `prevision_officielle` | prévision du gouvernement ou d'une institution publique |
| `secondaire` | chiffre officiel relayé par la presse ou un site tiers |
| `derive` | calculé à partir de données sourcées (calcul indiqué) |
| `marche` | donnée de marché approximative |
| `a_verifier` | trouvée mais non recoupée |
| `introuvable` | non trouvée : valeur `null`, jamais inventée |
| `estimation` | estimation de jeu, signalée dans l'interface |

L'onglet **« Données et sources »** du jeu affiche toutes ces valeurs, leur lien et la liste des données manquantes ou estimées. La date de dernière mise à jour est affichée sur l'accueil et le tableau de bord.

Les données de l'électricité (57 réacteurs, mix de 2025, objectifs de la PPE3, calendrier des EPR2) sont dans `src/data/energie.js`, avec leurs sources (RTE, EDF, ASNR, CRE, Agence ORE, SDES, Fraunhofer ISE, EIA, World Nuclear Association), listées dans l'onglet Énergie. Les populations des chiffres parlants sont dans `src/engine/concret.js` (Insee, Destatis, Census Bureau).

### Rafraîchir les données

```bash
npm run update-data                    # tous les pays
npm run update-data -- --pays=france   # un pays
npm run update-data -- --dry-run       # affiche sans écrire
```

Le script interroge trois sources :
- **Eurostat** : déficit, dette, dépenses et recettes, PIB, IPCH, chômage, taux à long terme, R&D, dépenses par fonction (COFOG) ;
- **le FMI** : prévisions de croissance, d'inflation, de dette et de solde ;
- **la Banque mondiale** : R&D.

Il met à jour les valeurs avec la date du jour. Une source qui ne répond pas laisse la valeur existante intacte. Pour l'Allemagne, dès que la ventilation COFOG d'Eurostat est disponible, elle remplace automatiquement les « estimations de jeu ».

Ces API ne couvrent ni la politique (sièges, sondages, gouvernement), ni les budgets nationaux détaillés, ni les données sociales fines (retraites, ménages types). Ces données se mettent à jour à la main dans le fichier JSON du pays, en renseignant `source`, `url`, `date` et `statut`.

### Trajectoire de départ : calée sur les prévisions officielles (25 décembre 2026)

La partie commence toujours le 2 décembre 2026, avant le vote du budget. Les chiffres parus depuis servent à deux choses : corriger le chiffre définitif de l'inflation de novembre (2,8 % et non 2,9 %, inflation sous-jacente à 1,5 %) et **caler les premières années sans décision du joueur sur les prévisions publiées en décembre** par l'[Insee](https://www.insee.fr/fr/statistiques/fichier/9204521/ndc-dec-2026.pdf) et la [Banque de France](https://www.banque-france.fr/fr/actualites/projections-macroeconomiques-decembre-2026).

| Sans décision du joueur (moyenne de 20 parties, France) | Avant | Maintenant | Prévision officielle |
|---|---|---|---|
| Inflation en 2027 | 1,6 % | 2,7 % | 2,9 % (IPCH, Banque de France) ; 2,5 % en juin 2027 (IPC, Insee) |
| Chômage en 2027 | 8,1 % | 8,4 % | 8,4 à 8,5 % au plus haut |
| Croissance en 2027, 2028, 2029 | 1,1 ; 1,4 ; 1,3 % | 0,4 ; 1,0 ; 1,2 % | 0,5 ; 1,0 ; 1,2 % |

Le calage (`CONJONCTURE`, dans `src/model/pays/france.js`) ajoute trois impulsions qui s'effacent en quatre ans et demi au plus : demande faible, effets indirects de l'énergie sur les prix, destructions d'emplois. Les effets sur les prix dépendent de ce qui arrive à l'énergie dans la partie : une désescalade au Moyen-Orient les allège, une escalade les aggrave. Les parties déjà enregistrées gardent l'ancien calcul ; l'Allemagne et les États-Unis ne changent pas. Empreinte des trois parties de contrôle (graine 7, 24 trimestres, défaites traversées) : `96309b4e804de25c` avant, `27838a2af0abf29f` maintenant.

Conséquence : la présidentielle d'avril 2027 est plus difficile, comme dans la réalité. L'incertitude de campagne passe à 3 points pour ce scrutin (2 ensuite) ; sans aucune action, le camp sortant gagne environ une fois sur cinq, et deux fois sur cinq avec une communication régulière.

Le bilan de tour compare la partie à l'actualité (« **Et dans la réalité ?** ») : le vrai vote du budget 2027 et la décision de la BCE du 17 décembre après le premier tour, puis, à la fin de 2027, 2028 et 2029, vos résultats face aux prévisions (`src/data/realite.js`, `src/engine/realite.js`).

### Après une présidentielle perdue : l'alternance

Perdre la présidentielle arrêtait la partie (ou ouvrait un bac à sable sans enjeu). Depuis le 25 décembre 2026, la France et les États-Unis ont une suite, comme dans la réalité : le vainqueur forme son équipe et gouverne avec son bord. L'écran « Passation de pouvoir » propose :

| Choix | Ce qui se passe |
|---|---|
| **Prendre la tête de la nouvelle majorité** | Vous changez de camp : majorité, programme, partenaires et adversaires sont ceux du vainqueur. L'économie, la dette et les réformes déjà votées restent. L'état de grâce dure environ deux ans. |
| **Passer dans l'opposition** | Le gouvernement applique son programme sans vous pendant cinq ans (quatre aux États-Unis), raconté année par année (réformes, budgets, chutes de gouvernement, ce que le pays est devenu), puis les électeurs tranchent. Si votre camp gagne, vous héritez du pays qu'il laisse. |
| **Rester à l'Élysée, à Matignon ou à la Maison-Blanche** (mode Facile) | L'ancien bac à sable, inchangé. |
| **Quitter la vie politique** | Le bilan et la note. |

- **Calcul** (`src/engine/alternance.js`) : il se fait entre deux tours, avec le même moteur et la même graine ; mêmes choix, même histoire. En France, le calcul d'un tour ne change pas (empreinte `27838a2af0abf29f`, identique).
- **Le gouvernement simulé** suit le programme public du camp élu, une mesure par tour. Il reporte celles qui porteraient le déficit au-delà de 6 % du PIB, rabote les dépenses au-dessus de 5 %, n'utilise le 49.3 qu'une fois par an et s'use avec le temps. Les mêmes règles valent pour tous les camps.
- **Législatives** : le camp du président tout juste élu arrive en tête, avec ou sans majorité absolue (275 sièges sur 577 en 1988, environ 250 en 2022). Précédents : [Vie publique](https://www.vie-publique.fr/fiches/23951-quelle-est-la-place-des-elections-legislatives-dans-la-ve-republique), [Public Sénat](https://www.publicsenat.fr/actualites/institutions/dissolution-de-lassemblee-quels-sont-les-cinq-precedents-sous-la-ve-republique).
- **Retour au pouvoir** : sur 32 parties simulées (Renaissance et RN, mode Intermédiaire), le camp du joueur revient après cinq ans dans environ trois cas sur dix.
- **Limites** : un seul adversaire est simulé par élection et le programme appliqué est celui publié en 2026 ; c'est un scénario de jeu, pas une prévision. L'Allemagne n'a pas cette suite : une défaite nationale y arrête la partie (en mode Facile, elle continue). Le joueur américain commence toujours dans le camp du président en place ; il peut ensuite passer dans l'autre.

**Aux États-Unis** (`src/engine/alternanceUS.js`), rien ne se dissout et personne ne cohabite : le président prête serment le 20 janvier ([20e amendement](https://constitutioncenter.org/the-constitution/amendments/amendment-xx)), face au Congrès élu le même jour que lui.

- **Programme** (`PARTIS_AMERICAINS` dans `src/data/camps.js`). Républicains : baisse des impôts, moins d'agents fédéraux, lutte contre la fraude, ventes d'actifs. Démocrates : aides à l'assurance santé, salaire minimum à 15 $, impôts sur les hauts patrimoines, les rachats d'actions et les sociétés (25 %, le compromis de [2021](https://www.axios.com/2021/04/18/senate-democrats-tax-rate-biden)).
- **Le Congrès compte** : créer un impôt, une aide ou vendre un actif demande une loi, donc 60 voix au Sénat, ou une loi de réconciliation par exercice. Une promesse sans majorité est arrêtée, et le récit le dit. Avant le 25 décembre 2026, un président pouvait s'en passer.
- **Fermetures d'administrations** : chaque trimestre de blocage rend un financement provisoire plus facile à voter. Elles durent un ou deux trimestres au lieu de plusieurs années ; la plus longue, en 2026, a duré [76 jours](https://www.cbsnews.com/news/dhs-shutdown-house-vote/).
- **Mêmes règles pour les deux partis** : même état de grâce, même usure, même tirage. Les programmes diffèrent, donc leurs effets aussi : sur 48 parties sans décision (mode Facile), le camp battu revient au bout de quatre ans 13 fois sur 32 face à un président démocrate, 18 fois sur 32 face à un président républicain (sur si peu de parties, cet écart peut venir du hasard). Dans la réalité, un parti arrivé à la Maison-Blanche quatre ans plus tôt l'a gardée [7 fois sur 10 depuis 1952](https://www.presidency.ucsb.edu/statistics/elections) : le jeu en fait un duel plus ouvert, et l'écrit à l'écran.

### Dernière mise à jour des données (France, 2 décembre 2026)

Mise à jour manuelle avec les publications de novembre 2026 : PIB du troisième trimestre révisé à −0,2 % (Insee), inflation de novembre à 2,8 % (chiffre définitif), chômage du troisième trimestre à 8,2 %, OAT à 10 ans vers 4,7 % et écart avec le Bund vers 140 pb, perspective négative de S&P (27 novembre : les trois agences sont désormais en perspective négative), prévisions d'automne de la Commission européenne, état du budget 2027 (rejeté par l'Assemblée le 4 novembre, au Sénat jusqu'au 9 décembre, délai de 70 jours au 17 décembre) et du budget de la Sécurité sociale (échec de la commission mixte paritaire le 26 novembre), SMIC relevé de 1,6 % au 1er décembre, baromètres de popularité et sondages présidentiels de fin novembre. Le contexte mondial suit : Brent vers 95 $, gaz vers 96 €/MWh, inflation de la zone euro à 3,7 %. La popularité de départ est calée sur les baromètres de novembre (environ 21 %) et le second tour de départ sur les sondages de fin novembre (47/53).

## Architecture

```
countries/              données sourcées (un fichier par pays + contexte mondial)
scripts/
  update-data.mjs       mise à jour des données depuis Eurostat, FMI, Banque mondiale
  simuler.mjs           simulation en ligne de commande
  construire-site.mjs   le site complet ; servir-site.mjs l'essaie avec son serveur
  deployer.mjs          mise en ligne, vérification, retour arrière (hebergeur.mjs : réglages de l'hébergeur)
  surveiller.mjs        surveillance horaire ; copier-base.mjs : copies de secours ; depanner.mjs : retours en arrière
  carte-france.mjs      prépare les contours des régions
  compatibilite.mjs     traduit l'écriture récente du code pour les navigateurs depuis fin 2020
site/                   pages de présentation et pages légales, gabarit, référencement, contrôles de construction
serveur/                API (Cloudflare Workers et D1) : sauvegardes chiffrées, statistiques, erreurs, alertes, revenus, Premium
docs/                   guides de mise en ligne, d'exploitation, de coûts, de monétisation, de marque, registre RGPD
src/identite.js         nom, accroche et couleurs du jeu : le seul endroit où les changer
src/plateforme/         ce qui relie le jeu à ces services : configuration, sauvegarde en ligne, statistiques, erreurs, annonces, Premium
src/model/              HYPOTHÈSES DE MODÉLISATION (séparées des données)
  parametres.js         multiplicateurs, élasticités, vitesses d'ajustement, modes
  ministeres.js         postes budgétaires : composition, groupes sensibles, effets de long terme
  impots.js             prélèvements : assiettes, élasticités, multiplicateurs
  pays/<pays>.js        calibrage : données sourcées → état de départ 2026
src/engine/             moteur de simulation en JavaScript pur (sans interface), testé
  index.js              creerPartie, jouerTour, apercuDecisions, chiffrerReforme, previsionPolitique
  macro.js              écart de production, croissance, inflation, chômage, énergie
  fiscalite.js          recettes par prélèvement
  depenses.js           postes budgétaires et inertie
  finances.js           dette, taux moyen, prime de risque, règles budgétaires
  retraites.js          âge légal, effectifs, indexation
  baissePensions.js     baisse des pensions au-dessus de 1 700 € : répartition des pensions, clause de seuil, chiffrage
  travail.js            temps de travail et heures supplémentaires
  menages.js            ménages types (euros par mois)
  social.js             popularité par groupe et ses composantes, griefs, risque de mouvement social
  communication.js      actions de communication : effets, usure de l'opinion, recharge, petites phrases ; allocution au 20 h (sujet, titre, préoccupations, crédibilité)
  pouvoir.js            solidité du pouvoir : popularité, marge électorale, menace parlementaire
  notation.js           agences de notation : notes réelles de départ, revues à dates fixes, effets sur les taux
  constitution.js       contrôle de constitutionnalité des réformes adoptées (censure totale ou partielle)
  defense.js            programmes d'armement, capacités, commandes supplémentaires renouvelables, opérations, exportations, dissuasion
  chantiers.js          chantiers des grands événements : lots, offres, coûts, aléas, qualité
  alternance.js         après une présidentielle perdue : relève, opposition, héritage (alternanceUS.js, passation.js)
  territoires.js        la France des régions : humeur, chômage, dossiers locaux, déplacements, engagements (bilanTerritoires.js : lecture légère pour les trophées)
  geopolitique.js       théâtres, tensions, groupe aéronaval (déploiement, usure, entretien), crises
  institutions.js       Élysée et Matignon (entente, configuration), Sénat (navette, article 89), cohabitation, 49.1, Congrès
  relocalisation.js     « Produire en France » : leviers, chances, usines, résilience, pénuries
  reformes.js           adoption et effets des réformes
  plans.js              plans pluriannuels : annonce, crédits votés en loi de finances, réserve, régulation, exécution
  ciblesPIB.js          cibles de dépense en % du PIB et enveloppes en milliards (tous les postes à curseur), comptes de la R&D
  industrie.js          politique industrielle en % du PIB : effort, capital industriel aidé, part de l'industrie
  souverainete.js       souveraineté et puissance économique : indicateurs, événements, tableau de bord
  international.js      relations, influence, accords
  histoire.js           page d'Histoire de fin de partie : nom d'époque, récit, sujet de réflexion
  politique.js          partis, votes, 49.3, censure, coalition, Congrès, shutdown, plafond de la dette
  loiAllemande.js       comité de coalition, Bundestag, Bundesrat Land par Land, conciliation ; coalition.js : qui gouverne avec la CDU/CSU
  opinion.js            baromètre de satisfaction et intentions de vote
  elections.js          élections du calendrier, législatives, municipales, Länder, mi-mandat, Congrès, référendum
  horizon.js            partie jusqu'en 2050 : scrutins récurrents, recalage après une élection anticipée
  indicateursComparaison.js  indicateurs suivis d'une partie à l'autre (sans dépendance, lu dès l'accueil)
  comparaison.js        comparer des parties : fiche légère de chaque partie, 2 à 4 parties au même trimestre ou au dernier trimestre joué, réformes communes, courbes
  classements.js        classements internationaux : PIB mondial, zone euro, dette et déficit des pays de l'euro, comparatif (chômage, R&D, natalité, dépenses sociales)
  presse.js             revue de presse : médias fictifs, regards sur les réformes et l'actualité (dont l'électricité), Une, baromètre, attitude des titres
  electricite.js        électricité : mix par filière, 57 réacteurs (visites décennales, ASNR, EPR2), échanges, prix, marge d'hiver, aléas, projections à 2050
  nucleaire.js          politique nucléaire : état et coût de chaque réacteur, prolongations, EPR2 lancés un par un, combustible et déchets (nucleaireVue.js : vues de l'onglet)
  matieres.js           ressources : cours mondiaux, fournisseurs, stratégies d'achat, stocks stratégiques, chocs de marché, métaux critiques
  commerceDetail.js     commerce extérieur par secteur et par partenaire, dépendances, politique commerciale, crises commerciales
  camps.js              camp politique choisi au démarrage : coalition, accueil, programme, présidentielle
  calendrier.js         rythme semestriel (deux trimestres par tour), libellés des périodes
  concret.js            chiffres parlants : par habitant, par seconde, en nombre de personnes, en budgets de ministères
  promesses.js          feuille de route : cibles simulées, suivi, ruptures, jugement (parole.js : lectures légères, partagées avec les votes et la presse)
  enjeux.js             effets de chaque choix d'un dossier, lus sur une copie de la partie
  accord.js             accords en nombre, énumérations, nombres dans les textes du moteur
  g7.js                 sommets du G7 : agenda, positions, consensus, concessions, bilatérales, effets
  entreprises.js        Bourse (krachs compris), climat des affaires, souveraineté, fleurons, État stratège
  capitalisation.js     retraite par capitalisation : fonds, rendements, double charge, projection sur 30 ans
  objectifs.js          génération et suivi des objectifs
  evenements.js         tirage et résolution des événements (dont grands rendez-vous)
  conseiller.js         conseils du tour
  succes.js             succès à débloquer
  score.js              score final
src/data/               catalogues : réformes (dont reformesFrance.js, reformesOrientations.js, reformesEtat.js, et reformesDefis.js qui rassemble les 28 réformes des grands défis du dossier defis/ et leurs crochets vers le moteur), ressources (matieres.js), commerce (commerce.js), nucléaire (nucleaire.js), camps (camps.js), risques constitutionnels (constitution.js), défense (defense.js), chantiers (chantiers.js), géopolitique (geopolitique.js), relocalisations (relocalisations.js), institutions (institutions.js, evenementsInstitutions.js), électricité (energie.js : réacteurs, mix de départ, PPE3, sources), actions diplomatiques,
                        événements, partis, entreprises et programmes, grands rendez-vous
src/express/            mode Express : cartes de décision et moteur (déterministe, testé)
src/ui/                 interface React (écrans, composants, sauvegarde, options, partage, installation)
  chargement.js         chargement en deux temps : « Jeu » (complet.js) est rempli après l'affichage de l'accueil
  complet.js            tout ce dont une partie a besoin : moteur, données des pays, écrans
  pays.js               les pays jouables tels que l'accueil les présente (donnees.js : leurs données)
  bureau.js             état du bureau (décor, objets, mot du cabinet) ; composants Bureau.jsx et BureauDecor.jsx
  scenes.js             votes et soirées électorales à mettre en scène ; Scenes.jsx, SceneVote.jsx, SceneElection.jsx, Chambre.jsx
  compteRendu.js        bilan du semestre : temps forts, faits, chiffres marquants, ordre du jour
  feuille.js            présentation de la feuille de route ; FeuilleDeRoute.jsx, SignerFeuille.jsx, ParoleTenue.jsx
  sons.js               sons fabriqués par le navigateur (Web Audio)
  typo/                 typographie française appliquée à tout texte affiché (espaces insécables, guillemets, milliers)
  polices/              Spectral (Production Type), licence libre OFL : trois fichiers de 22 à 23 Ko
  bibliotheque.js       « Mes parties » : parties nommées (IndexedDB, repli sur le stockage local puis la mémoire), copies figées, export et import contrôlés
  parties.js            présentation des parties : lettres et couleurs des comparaisons, avancement, dates
  composants/           dont MesParties.jsx, EnregistrerPartie.jsx et ComparaisonParties.jsx (bibliothèque et comparaison)
src/ui/3d/              modèles 3D (three.js, chargés à la demande par famille : modeles.js, avions.js, aeronefs.js, materiels.js, palais.js, marine.js pour les bâtiments de la Marine) et visionneuse
src/ui/express/         interface du mode Express et image de score à partager
public/                 manifeste de l'application, service worker (hors connexion), icônes, demarrage.js (thème, navigateurs anciens)
tests/                  tests (Vitest) : moteur, interface, serveur (serveur/), site (site/), exploitation
```

### Chargement

L'accueil n'importe ni le moteur, ni les données, ni les écrans (un test le vérifie : `tests/chargement.test.js`). `App.jsx` les utilise à travers l'objet `Jeu` : `Jeu.jouerTour(…)`, `<Jeu.TableauDeBord />`. Pour ajouter un écran, on l'exporte dans `src/ui/complet.js`.

Mesures sur un téléphone moyen simulé (processeur ralenti quatre fois), deux essais par réseau, le moins bon retenu :

| | Réseau lent (1,6 Mbit/s) | 4G correcte (9 Mbit/s) |
|---|---|---|
| Premier affichage | 6,1 s → 0,9 s | 1,8 s → 0,4 s |
| Bouton « Prendre mes fonctions » | 5,9 s → 1,5 s | 1,6 s → 0,5 s |
| Moteur et écrans prêts | 5,9 s → 6,5 s | 1,6 s → 1,9 s |

Un clic plus rapide que le réseau montre « Vos dossiers arrivent… », et un échec propose de recharger. À la fin du chargement, la page donne au service worker la liste des fichiers reçus : le jeu s'ouvre hors connexion dès la première visite. Les modèles 3D et la carte du monde, plus lourds, ne sont gardés qu'une fois affichés.

### Principales équations (pas trimestriel)

Un tour de jeu enchaîne deux pas trimestriels (un seul pour le premier tour, d'octobre à décembre 2026).

- **Dette** : `dette(t+1) = dette(t) + déficit/4 − cessions`. Taux moyen : chaque trimestre, `1/(4 × maturité)` de la dette est refinancée au taux d'émission du moment.
- **Taux à 10 ans** : taux BCE + prime de terme + prime de risque `a·max(0, dette−60)/10 + c·(max(0, dette−100)/10)² + b·max(0, déficit−3) + p·instabilité − crédibilité`, calibrée sur 4,77 % (OAT d'octobre 2026) et 3,55 % (Bund) ; l'OAT de départ est celle de fin novembre 2026 (4,7 %). Au-delà de 300 pb d'écart pendant deux trimestres : crise de la dette.
- **Croissance** : PIB réel = PIB potentiel × (1 + écart de production). L'écart évolue avec l'impulsion budgétaire (variation des dépenses pondérées par leurs multiplicateurs : investissement 1,1, personnel 0,8, fonctionnement 0,7, transferts 0,5 ; amplifiés en bas de cycle ; composante persistante sur environ deux ans), le choc énergétique, la demande mondiale, les taux et la confiance.
- **Effets différés** : stocks de recherche, de capital humain, d'infrastructures et de capital « vert », alimentés par les postes correspondants avec des délais de 1 à 3 ans, qui augmentent le PIB potentiel et réduisent les émissions.
- **Inflation** : courbe de Phillips ancrée sur la cible de 2 %, plus l'énergie (répercussion calée sur la hausse observée) et les hausses de TVA. **Chômage** : loi d'Okun.
- **Recettes** : `rendement = R0 × facteur de taux × (taux/taux de départ)^élasticité × indice d'assiette`.
- **Retraites** : `dépense = retraités × pension moyenne × 12 × coefficient` ; un an d'âge légal en plus retarde environ 400 000 départs en France (estimation), avec des prestations de remplacement pour les seniors sans emploi.

## Étendre le jeu

### Ajouter un pays

1. Créer `countries/<pays>.json` sur le modèle de `france.json` : macroéconomie, finances publiques (dont dépenses par fonction et recettes par prélèvement), retraites, travail, politique (groupes parlementaires et sièges), international, recherche et climat. Chaque valeur doit porter `source`, `url`, `date` et `statut`.
2. Créer `src/model/pays/<pays>.js` sur le modèle de `france.js`. Il construit l'état de départ : montants des 15 postes, rendements des prélèvements, paramètres des retraites, ménages types, groupes sociaux, calendrier (échéances, nombre de tours), règles budgétaires, partenaires.
3. L'enregistrer dans `PROFILS` (`src/engine/etatInitial.js`), dans `PAYS` (`src/ui/donnees.js`) et dans `PAYS_JOUABLES` (`src/ui/pays.js`), et lui donner un cabinet (`src/data/cabinet.js`).
4. Ajouter ses partis dans `src/data/partis.js` (positions sur les 9 axes, posture, seuil de censure) et, si le régime est nouveau (présidentiel, minoritaire), ses règles dans `src/engine/politique.js` et ses pondérations dans `src/engine/score.js`.
5. Ajouter ses fleurons et programmes dans `src/data/entreprises.js`, ses familles politiques et thèmes de départ dans `src/engine/opinion.js`, ses grands rendez-vous dans `countries/_grands-evenements.json` et `src/data/grandsEvenements.js`.
6. Ajouter le pays à `scripts/update-data.mjs` (codes Eurostat et ISO), puis lancer `npm test`.

Les États-Unis montrent comment ajouter un régime présidentiel : devise et banque centrale propres (`devise: '$'`, `banqueCentrale: 'fed'`), Congrès bicaméral et règles budgétaires nationales (`plafond_dette`).

### Ajouter un événement

Ajouter une entrée au tableau `EVENEMENTS` de `src/data/evenements.js` :

```js
{
  id: 'greve_raffineries',
  titre: 'Grève dans les raffineries',
  pays: ['france'],                                    // ou 'tous'
  condition: (e) => e.social.groupes.salaries.risque > 40,
  probabilite: () => 0.2,                               // par trimestre
  description: () => 'Les raffineries sont bloquées, les stations-service à sec.',
  choix: [
    { id: 'requisition', texte: 'Réquisitionner les salariés', effets: () => ({ chocs: { salaries: -5 }, instabilite: 0.05, texte: '…' }) },
    { id: 'negocier', texte: 'Négocier', effets: () => ({ depensesExceptionnelles: 0.5, chocs: { salaries: 3 }, texte: '…' }) },
  ],
}
```

La probabilité s'entend **par trimestre** : en rythme semestriel, elle n'est doublée que si la condition est remplie dans les deux trimestres du tour (un événement de juillet garde sa probabilité annuelle). Autres champs utiles :
- `calendrier: true` pour un rendez-vous daté (sommet, élection) : en rythme semestriel, il est annoncé dès le tour qui couvre sa date et se décide à l'avance ;
- `titre` peut être une fonction de l'état (`(e) => …`), pour un titre qui change quand l'événement revient ;
- `reconduction: { annees: 5, nom: 'sommet' }` pour un rendez-vous annuel : le dernier choix est reconduit sans nouvelle question, le joueur peut en changer dans l'onglet Événements, et la question est reposée au bout de `annees` ans (ou plus tôt si `redemander(e, r)` renvoie vrai). `reconductionDe(partie, id)` donne le choix en vigueur.

Effets disponibles :
- **budget et économie** : `depensesExceptionnelles`, `depensesTemporaires`, `chocPIB`, `chocTaux`, `energie` ;
- **opinion** : `chocs`, `opinion`, `grief`, `reduireGrief`, `retirerReforme` ;
- **politique et international** : `relations`, `influence`, `instabilite`, `credibilite`, `coalition`, `chocAfD`.

### Ajouter une réforme

Ajouter une entrée au tableau `REFORMES` de `src/data/reformes.js`. Une réforme comporte des `options`, un `delai`, et :
- `appliquer(e, option)` pour modifier les règles d'un sous-modèle ;
- `effets(e, option, age)` pour ses effets continus (dépenses, recettes, offre de travail, chômage structurel…) ;
- `reaction(e, option)` pour les chocs de popularité, les opinions durables, les griefs et compensations, la crédibilité ;
- des `axes` politiques (pour les votes) et un texte de `chiffrage`.

Pour éviter les doubles comptes, `remplace` liste les réformes que l'adoption retire, sous la forme `'id'` ou `{ id, options, si }`. `options` limite le remplacement aux options listées de l'autre réforme ; `si` le limite aux options listées de la réforme adoptée. L'interface prévient le joueur avant l'adoption.

Le chiffrage par simulation et la prévision de vote fonctionnent automatiquement.

## Limites connues

- Le modèle macroéconomique est volontairement simple et pédagogique. Ce n'est pas un modèle de prévision. Les multiplicateurs et élasticités sont des hypothèses documentées dans `src/model/parametres.js`.
- Certaines données sont des estimations de jeu, signalées comme telles :
  - Allemagne : ventilation par fonction (en attendant `update-data`) et charge d'intérêts totale ;
  - France : sous-ventilation des affaires économiques, intérêts de 2024, maturité de la dette ;
  - revenus des ménages types autres que le salaire minimum et la pension moyenne.
- En France, la répartition des 50 sièges non ventilés (LIOT, UDR, non-inscrits) est estimée. Allemagne : les gouvernements des seize Länder sont ceux du 25 décembre 2026 ; ce qu'ils voteraient ensuite est une hypothèse de jeu.
- États-Unis : seul le budget fédéral est modélisé (pas les États fédérés) ; la ventilation des dépenses hors Social Security, santé et défense est estimée ; l'effectif du Freedom Caucus est estimé.
- Entreprises : capitalisations et emplois des fleurons sont des ordres de grandeur ; plusieurs parts de l'État sont « à vérifier ». Les indices partent de leur dernière clôture réelle avant Noël 2026 (le 24 décembre à Paris et New York, le 23 à Francfort : CAC 40 [8 382,20](https://www.boursorama.com/bourse/indices/cours/historique/1rPCAC), DAX [26 305,62](https://www.ariva.de/news/roundup-aktien-frankfurt-schluss-weihnachtsrally-treibt-dax-12250792), S&P 500 [7 430,93](https://portfolio-terminal.com/markets/stock-market-close/december-24-2026)) ; la suite est une hypothèse de jeu.
- Baromètre : les niveaux de départ des dix thèmes sont des estimations de jeu ; la clé sièges-voix des législatives françaises et les décalages régionaux des Länder sont des hypothèses.
- Grands rendez-vous : la date et le lieu du G7 2027 ne sont pas confirmés ; l'OTAN [ne tient pas de sommet en 2027](https://www.scmp.com/news/world/europe/article/3374517/nato-skip-leaders-summit-albania-next-year-high-level-meetings-are-scaled-back), et celui de Tirana, en 2028, reste à confirmer ; le G7 2029 en Allemagne est déduit de la rotation, et le « dialogue ciblé » du CIO avec Munich est un scénario de jeu.
- Partie jusqu'en 2050 :
  - les dates des scrutins au-delà du mandat en cours sont théoriques ;
  - la croissance potentielle est constante ;
  - les dépenses autres que les retraites, la santé et les intérêts sont constantes en volume à politique inchangée, ce qui les fait baisser en part du PIB plus vite que dans les projections officielles (CBO, COR) ;
  - le profil démographique des retraités et les besoins de santé liés au vieillissement sont des hypothèses de jeu calées sur des ordres de grandeur.
- G7 : les positions des membres sur chaque dossier sont des hypothèses de jeu fondées sur leurs positions publiques (sommets de Kananaskis en 2025 et d'Évian en 2026) ; le lieu et la date du sommet américain de 2027 n'étaient pas connus à la collecte.
- Classements : taux de change constants ; plusieurs données de départ (PIB hors top 11, dette et déficit de certains pays de l'euro) sont des estimations signalées comme telles dans `countries/_contexte-mondial.json`.
- Notation : les coefficients du modèle des agences et le calendrier des revues (deux par an et par agence) sont des hypothèses de jeu ; les notes de départ de l'Allemagne et des États-Unis sont à revérifier.
- Contrôle de constitutionnalité : les probabilités de censure sont des estimations de jeu ; les précédents cités sont réels.
- Phénix, hélicoptères et disponibilité : le nombre de Phénix en service fin 2026 (12 ou 13 selon les sources), les dates du Tigre standard 3 et du retrait des Puma, l'indice de disponibilité (45 % au départ) et les coûts des options sont des hypothèses de jeu ; la livrée exacte des Caïman des forces spéciales n'a pas été confirmée par une source ; le Tigre est relevé sur des plans et des photos de l'armée de Terre (dimensions d'Airbus Helicopters ; détails simplifiés) ; sur le Caïman Marine, le radôme, les flotteurs et le sonar sont représentés de façon simplifiée (le sonar descend dans le jeu à 6 m, bien moins qu'en réalité).
- Mirage 2000 : la date de retrait du 2000-5F (vers 2030) est indicative, l'étape intermédiaire de 2033 (25 Mirage 2000D retirés) et les coûts des options sont des hypothèses de jeu ; le « tout Rafale » de 2035 suppose de nouvelles commandes de Rafale.
- Armée de Terre : les objectifs (1 437 Griffon et 238 Jaguar en 2030, 160 Leclerc rénovés fin 2030 et 200 fin 2035, 109 Caesar MkII commandés) viennent de la loi de programmation et de la DGA, dans leur version connue en 2023-2024 ; une actualisation de la LPM a pu les modifier.
- Modèles 3D : formes simplifiées. La longueur exacte du Griffon et les formes du Caesar MkII ne sont pas toutes publiées ; le satellite est une silhouette indicative (la forme des satellites CSO n'est pas publique) ; les palais ont des proportions approximatives et des façades simplifiées ; dans les hémicycles, la place des groupes est schématique.
- Défense : les coûts des options et des commandes supplémentaires (prix unitaires arrondis, délais de livraison), et leurs effets, sont des hypothèses de jeu ; les dates de livraison du Rubis, du Casabianca, de l'Émile Bertin et du Gustave Zédé sont indicatives ; la disposition des superstructures des navires en 3D est simplifiée ; le coût de la dissuasion n'est publié qu'en part de la LPM (environ 13 %). Les dessins sont des illustrations stylisées, pas des plans. La force de réassurance en Ukraine et le prospect d'exportation dans le Golfe sont des scénarios de jeu.
- Chantiers : montants, prix, qualités et risques des offres sont des hypothèses de jeu ; la candidature française à la Coupe du monde 2038 est un scénario (aucune candidature déposée à ce jour).
- Entreprises du CAC 40 : capitalisations et effectifs sont des ordres de grandeur 2025 ; la composition de l'indice est révisée chaque trimestre (prochaine revue en décembre 2026).
- Mode Express : les situations et leurs effets sont des scénarios de jeu.
- Géopolitique : niveaux de tension, coûts de présence, usure du groupe aéronaval et effets des crises sont des hypothèses de jeu ; les descriptions des théâtres s'appuient sur des faits publics (opération Aspides, mission Akila…). La carte utilise les frontières simplifiées de Natural Earth (domaine public).
- Produire en France : les contextes sont des faits publics ; investissements, emplois, délais et chances d'accord sont des hypothèses de jeu.
- Institutions : articles de la Constitution, compositions (Sénat d'octobre 2026) et précédents sont sourcés ; l'entente entre l'Élysée et Matignon, les votes du Sénat (calqués sur les groupes proches à l'Assemblée), le renouvellement sénatorial, les effets de la saisine du Conseil constitutionnel et le programme d'un gouvernement de cohabitation sont des hypothèses de jeu. En cohabitation, les événements restent tranchés par le joueur.
- Plafond de dépense publique : la répartition des économies entre postes, leurs effets sur l'offre de travail et sur les ménages types, et le plafond de 45 % de la dépense supprimable sont des hypothèses de jeu ; le jeu applique la trajectoire comme une règle contraignante, alors qu'une loi de programmation des finances publiques ne l'est pas.
- Fonds souverain : les tendances, volatilités et dividendes des marchés (S&P 500 environ 6 % par an hors dividendes, STOXX Europe 600 environ 4 %, émergents environ 5 %), la probabilité de krach mondial (environ 1,2 % par trimestre), les taux de change constants, le rééquilibrage sans frais, les effets sur la demande et la croissance potentielle et la part des économies réinvesties sont des hypothèses de jeu ; les indices partent de la base 100 à la création du fonds (niveaux réels non collectés). Le fonds norvégien (NBIM) et Bpifrance servent de repères.
- Revue de presse : les titres sont fictifs (des archétypes, pas des portraits de médias réels) ; leurs lignes éditoriales, leurs pondérations et leurs titres sont des hypothèses de jeu. Dans le modèle, la presse n'influence pas l'opinion, alors que la mise à l'agenda existe dans la réalité. Les instituts de sondage sont fictifs et leur erreur suit un tirage aléatoire simple, alors que les instituts réels utilisent surtout la méthode des quotas.
- Comparatif international : les autres pays restent à leur dernière valeur connue (le jeu ne simule ni leur chômage, ni leur R&D, ni leurs dépenses sociales) et les années diffèrent d'un pays à l'autre (de 2020 à 2026). Les dépenses sociales viennent de la base SOCX de l'OCDE via une compilation de Wikipédia (2021 à 2024 selon les pays), de la définition européenne Sespros pour Malte, Chypre, la Croatie et la Bulgarie, d'un ordre de grandeur pour la Chine, et manquent pour l'Inde, la Russie, le Brésil, l'Indonésie et l'Arabie saoudite. Plusieurs taux de natalité sont calculés (naissances divisées par la population) ou estimés par les Nations unies (Indonésie, Arabie saoudite) ; plusieurs valeurs sont reprises de sites tiers faute d'accès direct aux bases officielles. La natalité n'est pas modélisée.
- Crédits en milliards : pas d'indexation automatique sur l'inflation (gel en valeur) ; l'enveloppe ne couvre que les crédits ordinaires du poste, hors mesures et hors part conjoncturelle de l'assurance chômage.
- Croissance des pays dans les classements : croissance nominale à taux de change constants ; les écarts entre pays reflètent les hypothèses de croissance et d'inflation calées sur le FMI.
- Deux groupes aéronavals : la date du second porte-avions de nouvelle génération (2042, ou 2036 accéléré) et le surcoût d'exploitation sont des hypothèses de jeu ; aucun second porte-avions n'est décidé à ce jour.
- Porte-avions : les dates de l'arrêt technique majeur du Charles-de-Gaulle viennent de la presse spécialisée, non confirmées officiellement ; le coût du « France Libre » n'est pas publié (10 à 15 Md€ selon la presse) ; le calendrier accéléré à 2032 est un scénario de jeu.
- Programme de LFI : les montants sont ceux du parti pour la première année ; la répartition entre postes, les effets sur l'emploi, la croissance et les émissions, et l'option « prudente » sont des hypothèses de jeu. Des économistes jugent ce contre-budget « peu détaillé » et « optimiste » sur les recettes.
- Programmes des candidats : les programmes pour 2027 sont incomplets et les sources se contredisent parfois (âge de départ chez Édouard Philippe et Gabriel Attal, statut de la candidature de Marine Tondelier) ; Éric Zemmour est surtout représenté par son programme de 2022. Chaque mesure indique son statut.
- Taxe touristique et investissements sans impôt : la part des visiteurs non européens (30 %), les taux de collecte, le coût du guide, le recul de la fréquentation, l'effet d'aubaine (de 45 à 60 %), le nombre d'emplois par milliard investi (1 000), les impôts épargnés par emploi (25 000 €), la part du capital dans la production (0,3) et l'usure du capital (7 % par an) sont des hypothèses de jeu.
- Souveraineté et puissance économique : les capacités d'exécution des plans, la répartition des enveloppes par axe (sauf l'IA, donnée par le programme), les effets sur la croissance, le chômage, l'emploi et les indicateurs, la part de la dépense alimentaire d'origine française (70 %), la répercussion de la baisse de TVA, le calendrier de la procédure européenne, les gains de part industrielle par levier et le plafond des excédents réinvestis sont des hypothèses de jeu. L'indice d'autonomie technologique est une construction du jeu. La part industrielle ne suit que l'effet des politiques, pas la baisse tendancielle observée dans tous les pays riches. Une enveloppe votée n'est pas indexée sur l'inflation. Si un plan est abandonné, les crédits déjà dépensés continuent d'agir par les stocks de recherche et de compétences, mais ses effets propres s'éteignent. Formation : la répartition entre volets, les effets sur les ingénieurs diplômés, le score TIMSS et la capacité des autres plans sont des hypothèses de jeu. Fonds citoyen : collecte, rendements par poche, frais, encours moyen par épargnant et part de l'épargne réellement « additionnelle » (la moitié) sont des hypothèses de jeu ; abandonner la réforme arrête le suivi du fonds, alors que l'épargne déjà placée resterait investie.
- Électricité et commerce extérieur : le plafond des exportations (projets décidés, puis environ 3,5 TWh par an pour chaque GW de lignes nouvelles), la baisse du prix de gros quand la production ne trouve pas preneur et la valeur de l'électricité perdue (estimée au prix moyen, ce qui la surestime : ces heures-là, les prix sont souvent bas ou négatifs) sont des hypothèses de jeu. Les effets des réformes réparation et filière bois (importations évitées, emplois, émissions) sont des ordres de grandeur. Les petits colis du commerce en ligne n'entrent pas dans les statistiques du commerce extérieur : le jeu les mentionne sans les compter.
- Contribution européenne, malbouffe, retraite à 68 ans et heures supplémentaires : plusieurs paramètres sont des hypothèses de jeu.
  - Union européenne : les chances d'obtenir un rabais ou un budget plafonné, la part des fonds perdue par les bénéficiaires français (la moitié), la baisse des aides PAC, le calendrier de la Commission et de la Cour, le montant de l'astreinte et le plafond des intérêts de retard.
  - Malbouffe : l'assiette (25 Md€), la part importée (35 %), la part des groupes étrangers (45 %), le report des achats, la reformulation, les économies de santé et la répercussion sur les prix.
  - Retraites : 8 Md€ par année d'âge, la vitesse à laquelle les pensions par répartition baissent, l'effet du capital sur la croissance potentielle et les frais de gestion.
  - Heures supplémentaires : 16,5 Md€ d'heures sup en 2026, un taux effectif de cotisations patronales de 18 %, l'effet sur les heures travaillées, l'optimisation et les embauches évitées.
  - La position du Rassemblement national sur la contribution européenne est marquée « à vérifier ».
- Électricité : les facteurs de charge, les capacités de fin 2026 (estimées à partir de celles de fin 2025), les rythmes de référence, les probabilités d'autorisation de l'ASNR, les indemnités de fermeture, la marge d'hiver, les coûts des aides à l'électrification et le partage des revenus du nucléaire au-delà de 78 €/MWh (versement nucléaire universel) sont des hypothèses de jeu. Le modèle raisonne par filière et par trimestre (en rythme annuel) : il ne simule ni le réseau heure par heure, ni les interconnexions pays par pays. Les capacités de l'Allemagne et des États-Unis sont des ordres de grandeur (sauf le nucléaire américain) ; le calendrier des EPR2 suit EDF, sans garantie qu'il soit tenu.
- Allocution : le classement de départ des préoccupations s'inspire d'enquêtes (Cofidis/CSA, L'ObSoCo/CEVIPOF), mais les poids, les groupes concernés par chaque thème, la crédibilité et le risque de petite phrase sont des hypothèses de jeu. Les préoccupations de l'Allemagne et des États-Unis sont des estimations.
- Chiffres parlants : les montants par habitant divisent un total national par la population entière, bébés compris ; la dette par habitant n'est pas une facture individuelle, et le déficit couvre toutes les administrations publiques (État, sécurité sociale, collectivités) en France et en Allemagne, mais seulement l'État fédéral aux États-Unis. Le nombre d'adultes par point de popularité s'appuie sur une population adulte arrondie (55 millions en France, 70 en Allemagne, 268 aux États-Unis).
- Mes parties : les parties nommées restent dans le navigateur qui les a créées, et celui-ci peut les effacer. Sur le site complet avec serveur, la partie en cours peut continuer sur un autre appareil grâce à un code ; sinon, il faut la télécharger puis l'importer. Si la même partie enregistrée est ouverte dans deux onglets, chaque trimestre validé écrase la version de l'autre onglet. La ★ ne pondère pas les indicateurs : être « seule en tête sur 4 indicateurs » ne fait pas la meilleure partie ; le score, lui, les pondère. Les sauvegardes antérieures à cette version n'ont pas gardé leur code de départ : le code affiché reste celui du trimestre en cours, et la comparaison ne peut pas dire si elles partent du même tirage.
- Camps politiques : les coalitions de gauche ou d'union des droites avec l'Assemblée de 2024 sont des scénarios de jeu ; les points de départ à la présidentielle sont des estimations tirées des sondages publiés (les camps de gauche partent loin derrière, autour de 35 à 44 % au second tour selon le parti), et le seuil à partir duquel une mesure est jugée contraire à la ligne du parti est une hypothèse de jeu.
- Rythme semestriel : les décisions s'appliquent au premier trimestre du tour ; le second trimestre se joue sans nouvelle décision, sauf les rendez-vous datés.
- Ressources : les cours de départ sont ceux de décembre 2026 ; la vitesse de retour à l'équilibre, l'ampleur des chocs, les coûts de stockage et les primes des stratégies d'achat sont des hypothèses de jeu ; les chocs de marché sont des scénarios.
- Commerce extérieur : le tableau croisé secteurs × partenaires est reconstruit par ajustement biproportionnel (RAS) à partir de totaux publiés ; il ne reproduit pas chaque flux réel. Les élasticités, les effets des crises et des mesures de défense commerciale sont des hypothèses de jeu.
- Nucléaire : l'état de chaque réacteur, les coûts et les durées des prolongations, l'effet de série des EPR2, les probabilités de retard et de surcoût, et les capacités des piscines sont des hypothèses de jeu calées sur les chiffres d'EDF, de la CRE, de l'ASNR et d'Orano. Le prêt de la Caisse des dépôts est compté dans la dette publique du jeu, alors qu'en comptabilité nationale il n'entre pas directement dans la dette « de Maastricht ». Les modèles 3D de l'EPR et de l'EPR2 sont simplifiés : les plans détaillés ne sont pas publics, et la disposition de l'EPR2 reprend celle de l'EPR avec les différences connues (enceinte unique à peau métallique, trois trains de sauvegarde, maintenance des circuits à l'arrêt). L'arrêt de Flamanville 3 pour sa première visite complète (du 26 septembre 2026 à l'automne 2027 environ) est montré dans sa fiche et sa 3D ; le moteur le compte, comme les autres arrêts programmés, dans la disponibilité moyenne du parc, calée sur la production réelle et les prévisions d'EDF.
- Grands défis : montants, délais, montée en charge, effets sur les échanges, la dépendance aux métaux, les émissions et les dégâts climatiques sont des hypothèses de jeu, chiffrées dans chaque fiche. Les crédits de recherche publique passent par le stock de connaissances du moteur : au bout de huit à dix ans, la croissance supplémentaire peut y couvrir la dépense, une hypothèse favorable, car les retombées réelles de la recherche sont lentes et incertaines.
- Rendez-vous reconduits : la reconduction tacite est une simplification de jeu (un gouvernement redécide en réalité chaque année du format d'un sommet). Les effets d'un choix reconduit se répètent à l'identique chaque année, y compris ceux de « ne pas organiser le sommet » (climat des affaires en baisse de 2 points par an), et le délai de cinq ans est une hypothèse de jeu. La carte « dégradation de la note » ne voit que les dégradations du second trimestre d'un tour semestriel ; celles du premier trimestre sont signalées par les notifications et la presse.
- Feuille de route : les points de popularité, l'échéance de deux ans (un mandat réel en dure quatre ou cinq) et la difficulté des cibles sont des choix de jeu ; la part de 67 % vient d'une moyenne d'études aux méthodes différentes. « Lois votées » n'est pas proposée aux États-Unis : après les élections de mi-mandat, presque aucun texte n'y trouve de majorité dans le jeu.
- Pays jouables : France, Allemagne, États-Unis. La Suède, le Danemark, le Royaume-Uni, l'Italie, l'Espagne, les Pays-Bas, le Canada et le Japon sont à ajouter selon la procédure ci-dessus.
