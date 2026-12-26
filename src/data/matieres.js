/**
 * Énergie importée et matières premières : prix mondiaux de départ (décembre
 * 2026), fournisseurs de la France, stratégies d'achat, stocks stratégiques et
 * chocs de marché.
 *
 * Les chiffres sourcés renvoient à SOURCES_MATIERES. Les autres (parts de
 * certains fournisseurs, primes, sensibilités) sont des estimations ou des
 * hypothèses de jeu, signalées comme telles à l'écran.
 */

/** Sources (consultées en décembre 2026). `pays` : à qui elles sont montrées (tous, si absent). */
const FR = ['france'];
const UE = ['france', 'allemagne'];
export const SOURCES_MATIERES = {
  sdes_petrole: { pays: FR, titre: 'SDES, Chiffres clés de l\'énergie 2026 : pétrole (46,9 Mtep de brut importées en 2025)', url: 'https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-energie/12-petrole.php' },
  insee_brut: { pays: FR, titre: 'Insee, provenance du pétrole brut importé en France (2011-2025)', url: 'https://www.insee.fr/fr/statistiques/2119697' },
  sdes_gaz: { pays: FR, titre: 'SDES, Chiffres clés de l\'énergie 2026 : gaz naturel (518 TWh importés en 2025)', url: 'https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-energie/13-gaz-naturel.php' },
  ue_gaz_russe: { pays: UE, titre: 'Conseil de l\'UE : feu vert final à l\'interdiction progressive du gaz russe (26 janvier 2026)', url: 'https://www.eeas.europa.eu/delegations/ukraine/russian-gas-imports-council-gives-final-greenlight-stepwise-ban_en' },
  sp_gaz_russe: { pays: UE, titre: 'S&P Global : l\'UE interdit le GNL russe d\'ici 2027', url: 'https://www.spglobal.com/energy/en/news-research/latest-news/lng/012626-eu-finalizes-ban-on-russian-gas-lng-by-2027' },
  ttf_decembre: { titre: 'GMK Center : le gaz européen sous 75 €/MWh en décembre 2026, stockages à 61 %', url: 'https://gmk.center/en/news/european-gas-prices-fall-below-e75-mwh-in-december/' },
  ttf_octobre: { titre: 'S&P Global : le TTF dépasse 100 €/MWh le 28 octobre 2026', url: 'https://www.spglobal.com/energy/en/news-research/latest-news/natural-gas/102826-european-gas-price-tops-100mwh-intraday-ice' },
  brent_2027: { titre: 'ING (FXStreet) : un large surplus pèsera sur le Brent en 2027', url: 'https://www.fxstreet.com/news/brent-large-surplus-to-weigh-on-prices-in-2027-ing-202612141414' },
  stocks_petrole: { pays: FR, titre: 'Selectra : les stocks stratégiques de pétrole, la SAGESS et les 90 jours', url: 'https://selectra.info/energie/actualites/marche/stocks-strategiques-petrole-sagess-90-jours' },
  stocks_jours: { pays: FR, titre: 'Eco3min : quelles réserves stratégiques de pétrole la France détient-elle ?', url: 'https://eco3min.fr/qr/stocks-strategiques-petrole-france/' },
  gazole_2026: { pays: FR, titre: 'Connaissance des énergies (AFP) : libération de gazole des stocks stratégiques, octobre 2026', url: 'https://www.connaissancedesenergies.org/afp/liberation-de-gazole-ce-quil-faut-savoir-261008' },
  uranium_origine: { pays: FR, titre: 'Connaissance des énergies : d\'où vient l\'uranium naturel importé en France ?', url: 'https://www.connaissancedesenergies.org/questions-et-reponses-energies/dou-vient-luranium-naturel-importe-en-france' },
  uranium_debat: { pays: FR, titre: 'Débat public : uranium et souveraineté énergétique (Kazakhstan et Ouzbékistan : 41 % en 2023)', url: 'https://debatpublic.fr/sites/default/files/2024-10/Synthese-Uranium-et-souverainete-energetique.pdf' },
  uranium_besoins: { pays: FR, titre: 'Sénat, question écrite de 2022 : environ 9 000 tonnes d\'uranium par an', url: 'https://www.senat.fr/questions/base/2022/qSEQ220126257.html' },
  uranium_niger: { pays: FR, titre: 'Connaissance des énergies (AFP) : retrait du permis d\'Orano au Niger (2024)', url: 'https://www.connaissancedesenergies.org/afp/permis-dexploiter-dorano-au-niger-des-consequences-limitees-pour-la-filiere-nucleaire-francaise-240621' },
  uranium_prix: { titre: 'MeltValue : prix de l\'uranium (environ 90 $ la livre en décembre 2026)', url: 'https://meltvalue.com/uranium-price.md' },
  lithium_prix: { titre: 'MeltValue : carbonate de lithium en Chine le 17 décembre 2026', url: 'https://meltvalue.com/lithium-price-on/2026-12-17' },
  lme_prix: { titre: 'MeltValue : cours du LME le 17 décembre 2026 (cuivre 11 892 $, nickel 14 925 $ la tonne)', url: 'https://meltvalue.com/lme-prices-on/2026-12-17' },
  terres_rares_prix: { titre: 'MeltValue : oxyde de NdPr en Chine le 16 décembre 2026 (environ 97 $ le kg)', url: 'https://meltvalue.com/rare-earth-prices-on/2026-12-16' },
  terres_rares_hors_chine: { titre: 'Benchmark : le NdPr hors de Chine passe sous le prix plancher de 110 $ le kg', url: 'https://source.benchmarkminerals.com/article/ex-china-ndpr-prices-slip-below-110-kg-price-floor-as-oversupply-builds' },
  cobalt_quotas: { titre: 'Mining.com : la RDC peut-elle dompter le marché du cobalt ? (quotas de 96 600 t par an en 2026-2027)', url: 'https://www.mining.com/web/column-can-the-congo-tame-the-wild-cobalt-market' },
  cobalt_reduction: { titre: 'Fastmarkets : la RDC pourrait réduire encore ses quotas de cobalt (août 2026)', url: 'https://www.fastmarkets.com/insights/drc-may-reduce-cobalt-quota-if-market-needs-rebalancing-arecoms-says-exclusive/' },
  nickel_quotas: { titre: 'The Star : l\'Indonésie veut ramener son quota de minerai de nickel à 250 Mt en 2027', url: 'https://www.thestar.com.my/aseanplus/aseanplus-news/2026/12/02/indonesia-to-slash-nickel-ore-quota-to-250-million-tonnes-next-year' },
  nickel_2026: { titre: 'Argus : l\'Indonésie réduit son quota de nickel en 2026 (un tiers sous les 379 Mt de 2025)', url: 'https://www.argusmedia.com/en/news-and-insights/latest-market-news/2787275-indonesia-to-cut-nickel-mining-quota-in-2026' },
  bmwe_importations: { pays: ['allemagne'], titre: 'Ministère fédéral de l\'Économie : 98 % du pétrole et 95 % du gaz importés (2024)', url: 'https://www.bundeswirtschaftsministerium.de/Redaktion/DE/Dossier/energieversorgungssicherheit.html' },
  ageb_2025: { pays: ['allemagne'], titre: 'AG Energiebilanzen : dépendance de l\'Allemagne aux importations d\'énergie en 2025', url: 'https://ag-energiebilanzen.de/wp-content/uploads/AGEB_Infografik_04_2026_Importabhaengigkeit_2025.pdf' },
  eia_echanges: { pays: ['etatsUnis'], titre: 'EIA : importations et exportations d\'énergie des États-Unis', url: 'https://www.eia.gov/energyexplained/us-energy-facts/imports-and-exports.php' },
  eia_uranium: { pays: ['etatsUnis'], titre: 'EIA : origine de l\'uranium acheté par les centrales américaines en 2025', url: 'https://www.eia.gov/uranium/marketing/pdf/umar.pdf' },
  usgs_terres_rares: { pays: ['etatsUnis'], titre: 'USGS : terres rares, environ deux tiers importés en 2025', url: 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf' },
  usgs_minerais: { pays: ['etatsUnis'], titre: 'USGS : bilan des matières premières minérales en 2026 (lithium : plus de la moitié importée)', url: 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026.pdf' },
  reserve_petrole: { pays: ['etatsUnis'], titre: 'Middle East Monitor : la réserve stratégique de pétrole au plus bas depuis 1982 (22 décembre 2026)', url: 'https://middleeastmonitor.com/20261222-us-strategic-oil-reserves-fall-to-lowest-level-in-44-years' },
};

/**
 * Ressources suivies. Pétrole et gaz : leurs prix découlent de l'indice
 * mondial de l'énergie du jeu (60 % pétrole, 40 % gaz, 100 = février 2026)
 * et d'un écart gaz/pétrole qui a sa propre dynamique. Uranium et métaux :
 * retour progressif vers un prix d'équilibre qui suit une tendance de long
 * terme (hypothèses de jeu), avec des chocs de marché.
 */
export const RESSOURCES = {
  petrole: {
    nom: 'Pétrole brut (Brent)', court: 'Pétrole', icone: '🛢️', unite: '$/baril', depart: 95, avantGuerre: 73, decimales: 0, famille: 'energie',
    texte: 'Environ 95 $ fin novembre 2026, le point de départ du jeu (117 $ fin octobre, 91 $ la veille de Noël), contre 73 $ avant la guerre en Iran ; les banques anticipent un surplus mondial en 2027.',
    sources: ['brent_2027', 'sdes_petrole'],
  },
  gaz: {
    nom: 'Gaz naturel (TTF, Pays-Bas)', court: 'Gaz', icone: '🔥', unite: '€/MWh', depart: 96, avantGuerre: 32, decimales: 0, famille: 'energie',
    texte: 'Plus de 100 €/MWh fin octobre 2026, 96 €/MWh fin novembre (le point de départ du jeu), environ 69 €/MWh avant Noël ; environ 32 €/MWh avant la guerre. Les stockages européens n\'étaient remplis qu\'à 61 % début décembre.',
    texteParPays: { etatsUnis: 'Prix européen, celui que paient vos alliés : 96 €/MWh fin novembre 2026 (le point de départ du jeu), environ 69 €/MWh avant Noël. Aux États-Unis, le gaz coûte alors six à sept fois moins cher : il est produit sur place, et les terminaux d\'exportation tournent déjà à plein.' },
    sources: ['ttf_octobre', 'ttf_decembre'],
  },
  uranium: {
    nom: 'Uranium (U₃O₈, marché spot)', court: 'Uranium', icone: '☢️', unite: '$/lb', depart: 90, decimales: 0, famille: 'energie',
    equilibre: 90, tendance: 0.015, retour: 0.10, volatilite: 0.06,
    texte: 'Environ 90 $ la livre en décembre 2026. La relance du nucléaire dans le monde soutient les prix ; EDF achète surtout par contrats de long terme, ce qui lisse les variations.',
    texteParPays: {
      etatsUnis: 'Environ 90 $ la livre en décembre 2026. En 2025, 7 % seulement de l\'uranium acheté par les centrales américaines venait des États-Unis : le Canada en fournissait 32 %, le Kazakhstan 28 %, l\'Australie 15 %.',
      allemagne: 'Environ 90 $ la livre en décembre 2026. L\'Allemagne n\'en achète plus pour produire son électricité : ses trois dernières centrales nucléaires ont fermé le 15 avril 2023.',
    },
    sources: ['uranium_prix', 'uranium_origine'],
  },
  lithium: {
    nom: 'Lithium (carbonate, Chine)', court: 'Lithium', icone: '🔋', unite: '$/t', depart: 13500, decimales: 0, famille: 'metal',
    equilibre: 15000, tendance: 0.03, retour: 0.10, volatilite: 0.10,
    texte: 'Environ 13 500 $ la tonne (90 600 yuans) le 17 décembre 2026, loin du pic de 2022 (plus de 80 000 $). Indispensable aux batteries.',
    sources: ['lithium_prix'],
  },
  cuivre: {
    nom: 'Cuivre (LME)', court: 'Cuivre', icone: '🟠', unite: '$/t', depart: 11900, decimales: 0, famille: 'metal',
    equilibre: 11500, tendance: 0.025, retour: 0.15, volatilite: 0.05,
    texte: '11 892 $ la tonne le 17 décembre 2026. Le métal de l\'électrification (réseaux, moteurs, éoliennes) : la demande progresse plus vite que les nouvelles mines.',
    sources: ['lme_prix'],
  },
  nickel: {
    nom: 'Nickel (LME)', court: 'Nickel', icone: '⚙️', unite: '$/t', depart: 14900, decimales: 0, famille: 'metal',
    equilibre: 16000, tendance: 0.01, retour: 0.12, volatilite: 0.07,
    texte: '14 925 $ la tonne le 17 décembre 2026. L\'Indonésie, premier producteur mondial, réduit ses quotas d\'extraction pour soutenir les prix.',
    sources: ['lme_prix', 'nickel_2026', 'nickel_quotas'],
  },
  cobalt: {
    nom: 'Cobalt', court: 'Cobalt', icone: '🔷', unite: '$/t', depart: 57000, decimales: 0, famille: 'metal',
    equilibre: 52000, tendance: 0, retour: 0.10, volatilite: 0.08,
    texte: 'Environ 26 $ la livre (57 000 $ la tonne) mi-2026, ordre de grandeur : la RDC, qui fournit l\'essentiel du cobalt mondial, plafonne ses exportations à 96 600 tonnes par an en 2026 et 2027.',
    sources: ['cobalt_quotas', 'cobalt_reduction'],
  },
  terresRares: {
    nom: 'Terres rares (oxyde de NdPr, Chine)', court: 'Terres rares', icone: '🧲', unite: '$/kg', depart: 97, decimales: 0, famille: 'metal',
    equilibre: 95, tendance: 0.02, retour: 0.12, volatilite: 0.08,
    texte: 'Environ 97 $ le kg en Chine mi-décembre 2026. Le néodyme-praséodyme sert aux aimants des moteurs électriques, des éoliennes et des missiles ; la Chine raffine l\'essentiel de la production mondiale.',
    sources: ['terres_rares_prix', 'terres_rares_hors_chine'],
  },
};

/** Ordre d'affichage. */
export const ORDRE_RESSOURCES = ['petrole', 'gaz', 'uranium', 'lithium', 'cuivre', 'nickel', 'cobalt', 'terresRares'];

/**
 * Écart de prix gaz/pétrole visé selon le niveau de l'indice mondial de
 * l'énergie (logarithme du rapport des indices gaz et pétrole, base février
 * 2026) : interpolation linéaire entre ces points. Repères : avant la guerre
 * (indice 100) les deux indices valent 1 ; fin novembre 2026 (≈ 198), Brent
 * 95 $ et TTF 96 € ; apaisement (≈ 120), Brent ≈ 74 $ et TTF ≈ 48 € (le gaz
 * européen reste plus tendu que le pétrole depuis 2022) ; escalade (≈ 270),
 * Brent ≈ 125 $ et TTF ≈ 130 €. Hypothèses de jeu.
 */
export const POINTS_ECART_GAZ_PETROLE = [[70, -0.1], [100, 0], [120, 0.39], [198, 0.835], [270, 0.87], [400, 0.9]];

/** Valeur annuelle des importations françaises de métaux (Md€ aux prix de départ ; ordres de grandeur, estimations du jeu). */
export const IMPORTATIONS_METAUX = { cuivre: 7, nickel: 1.5, lithium: 0.6, cobalt: 0.4, terresRares: 0.5 };

/** Poids des métaux dans le coût des équipements de la transition (réseaux, batteries, éoliennes ; hypothèse de jeu). */
export const POIDS_TRANSITION = { cuivre: 0.4, lithium: 0.2, nickel: 0.15, cobalt: 0.1, terresRares: 0.15 };

/**
 * Facture énergétique avant la guerre (Md€ par an, base 2025) et répercussion des prix mondiaux (hypothèses de jeu
 * calées sur 45,8 Md€ en 2025). L'électricité n'est plus une constante : le jeu valorise chaque trimestre les
 * exportations nettes de la trajectoire de référence au prix de gros (5,5 Md€ en 2025, SDES) ; ce montant ne sert
 * plus que de repli pour une partie sans module électrique.
 */
export const FACTURE_BASE = {
  petrole: { montant: 37, repercussion: 0.9 },  // brut et produits raffinés
  gaz: { montant: 13, repercussion: 0.6 },      // contrats indexés en partie sur le pétrole, gaz réexporté
  charbon: 1.3,                                  // charbon, coke et autres produits : 37 + 13 + 1,3 − 5,5 = 45,8 Md€ (2025)
  electricite: -5.5,                            // solde exportateur d'électricité de 2025 (SDES), valeur de repli
};

/** Taux de change pour convertir les prix en dollars (hypothèse : constant). */
export const EUR_USD = 1.16;

/**
 * Approvisionnement de la France : volumes et fournisseurs.
 * risque : 0 (sûr) à 1 (interdit ou très instable) ; relation : partenaire
 * diplomatique du jeu dont l'état des relations module le risque.
 */
export const APPROVISIONNEMENT = {
  petrole: {
    nom: 'Pétrole brut', volume: 46.9, uniteVolume: 'Mtep par an', note: 'Pétrole brut importé en 2025 (SDES), auquel s\'ajoutent des produits raffinés (gazole, kérosène). L\'Amérique du Nord fournit 23 %, l\'Afrique subsaharienne 18 % ; la Russie ne livre plus de brut depuis 2023. Parts par pays : estimations du jeu à partir de l\'Insee.',
    sources: ['sdes_petrole', 'insee_brut'],
    primeDeplacement: 0.04, primeSpot: 0.25, sensibilitePIB: 1.0,
    fournisseurs: [
      { id: 'etats_unis', nom: 'États-Unis', drapeau: '🇺🇸', part: 0.21, risque: 0.08, relation: 'etatsUnis', allie: true, max: 0.35 },
      { id: 'kazakhstan', nom: 'Kazakhstan', drapeau: '🇰🇿', part: 0.12, risque: 0.32, note: 'Exporté par l\'oléoduc CPC, qui traverse la Russie jusqu\'à Novorossiisk.' },
      { id: 'nigeria', nom: 'Nigeria', drapeau: '🇳🇬', part: 0.11, risque: 0.3, relation: 'afrique' },
      { id: 'libye', nom: 'Libye', drapeau: '🇱🇾', part: 0.08, risque: 0.45, note: 'Production souvent interrompue par les blocages de terminaux.' },
      { id: 'arabie_saoudite', nom: 'Arabie saoudite', drapeau: '🇸🇦', part: 0.07, risque: 0.3, relation: 'golfe', ormuz: true },
      { id: 'algerie', nom: 'Algérie', drapeau: '🇩🇿', part: 0.06, risque: 0.25 },
      { id: 'norvege', nom: 'Norvège', drapeau: '🇳🇴', part: 0.06, risque: 0.04, relation: 'norvege', allie: true, max: 0.12 },
      { id: 'angola', nom: 'Angola', drapeau: '🇦🇴', part: 0.05, risque: 0.25, relation: 'afrique' },
      { id: 'bresil_guyana', nom: 'Brésil et Guyana', drapeau: '🇧🇷', part: 0.05, risque: 0.1, relation: 'mercosur', allie: true, max: 0.12 },
      { id: 'irak', nom: 'Irak', drapeau: '🇮🇶', part: 0.04, risque: 0.5, relation: 'golfe', ormuz: true },
      { id: 'azerbaidjan', nom: 'Azerbaïdjan', drapeau: '🇦🇿', part: 0.04, risque: 0.3 },
      { id: 'autres', nom: 'Autres pays', drapeau: '🌐', part: 0.11, risque: 0.25 },
    ],
  },
  gaz: {
    nom: 'Gaz naturel', volume: 518, uniteVolume: 'TWh par an', note: 'Gaz importé en 2025 (SDES), dont 64 % sous forme liquéfiée (GNL) ; une partie est réexportée vers les pays voisins. L\'Union interdit le GNL russe : contrats de court terme depuis le 25 avril 2026, contrats de long terme au 1er janvier 2027, gazoducs à l\'automne 2027.',
    sources: ['sdes_gaz', 'ue_gaz_russe', 'sp_gaz_russe'],
    primeDeplacement: 0.06, primeSpot: 0.6, sensibilitePIB: 1.5,
    fournisseurs: [
      { id: 'norvege', nom: 'Norvège', drapeau: '🇳🇴', part: 0.36, risque: 0.04, relation: 'norvege', allie: true, max: 0.4, note: 'Gazoducs de la mer du Nord, déjà proches de leur capacité maximale.' },
      { id: 'etats_unis', nom: 'États-Unis (GNL)', drapeau: '🇺🇸', part: 0.31, risque: 0.1, relation: 'etatsUnis', allie: true, max: 0.6 },
      { id: 'russie', nom: 'Russie (GNL)', drapeau: '🇷🇺', part: 0.17, risque: 0.9, interditDepuis: { annee: 2027, t: 1 }, primeRemplacement: 0.2, trimestresRemplacement: 4, note: 'GNL de Yamal, interdit dans l\'Union au 1er janvier 2027.' },
      { id: 'algerie', nom: 'Algérie', drapeau: '🇩🇿', part: 0.07, risque: 0.3 },
      { id: 'qatar', nom: 'Qatar (GNL)', drapeau: '🇶🇦', part: 0.03, risque: 0.4, relation: 'golfe', ormuz: true },
      { id: 'autres', nom: 'Autres (Nigeria, Égypte…)', drapeau: '🌐', part: 0.06, risque: 0.25 },
    ],
  },
  uranium: {
    nom: 'Uranium naturel', volume: 8500, uniteVolume: 't d\'uranium par an', note: 'Ordre de grandeur des besoins du parc d\'EDF (environ 9 000 tonnes selon le Sénat en 2022). Le Kazakhstan et l\'Ouzbékistan fournissaient 41 % des importations en 2023 ; le Niger, longtemps premier fournisseur, est perdu depuis le retrait du permis d\'Orano en 2024. Parts par pays : estimations du jeu.',
    sources: ['uranium_besoins', 'uranium_debat', 'uranium_origine', 'uranium_niger'],
    primeDeplacement: 0.05, primeSpot: 0.3, sensibilitePIB: 0,
    fournisseurs: [
      { id: 'kazakhstan', nom: 'Kazakhstan', drapeau: '🇰🇿', part: 0.27, risque: 0.35, note: 'Transit par la Russie ; Rosatom détient des parts dans plusieurs mines.' },
      { id: 'canada', nom: 'Canada', drapeau: '🇨🇦', part: 0.2, risque: 0.04, allie: true, max: 0.4 },
      { id: 'ouzbekistan', nom: 'Ouzbékistan', drapeau: '🇺🇿', part: 0.14, risque: 0.3 },
      { id: 'australie', nom: 'Australie', drapeau: '🇦🇺', part: 0.14, risque: 0.04, allie: true, max: 0.3 },
      { id: 'namibie', nom: 'Namibie', drapeau: '🇳🇦', part: 0.13, risque: 0.15, relation: 'afrique' },
      { id: 'autres', nom: 'Autres (Mongolie, marché)', drapeau: '🌐', part: 0.12, risque: 0.25 },
    ],
  },
};

/**
 * Stratégies d'achat, par ressource. L'État ne fait pas les achats lui-même
 * (raffineurs, Engie et TotalEnergies, EDF et Orano) : il les oriente par la
 * réglementation, les garanties publiques et la diplomatie. Le surcoût porte
 * sur les volumes déplacés (prime par point de part déplacé, multipliée par
 * le coefficient de la stratégie ; hypothèses de jeu).
 */
export const STRATEGIES = {
  marche: { nom: 'Au meilleur prix', court: 'Marché', coefficient: 0, description: 'Les opérateurs achètent là où c\'est le moins cher : aucun surcoût, mais une dépendance aux fournisseurs les plus instables.' },
  diversifier: { nom: 'Plafonner les fournisseurs à risque', court: 'Diversifier', coefficient: 1, description: 'Aucun fournisseur instable au-delà d\'un plafond ; le reste est réparti entre des fournisseurs sûrs. Surcoût modéré (transport plus long, contrats), meilleure résistance aux crises.' },
  allies: { nom: 'Acheter chez les alliés', court: 'Alliés', coefficient: 1.4, description: 'Basculer une grande partie des achats vers les États-Unis, la Norvège, le Brésil, le Canada ou l\'Australie : le plus sûr politiquement, le plus cher, et une nouvelle dépendance envers quelques pays.' },
};

/** Plafond des fournisseurs à risque (risque supérieur à SEUIL_RISQUE) avec la stratégie « diversifier ». */
export const PLAFOND_DIVERSIFICATION = { petrole: 0.08, gaz: 0.1, uranium: 0.15 };
/** Au-delà de ce risque, un fournisseur est jugé instable. */
export const SEUIL_RISQUE = 0.2;
/** Avec la stratégie « alliés », part des achats aux fournisseurs instables reportée vers les alliés (dans la limite de leurs capacités). */
export const REPORT_ALLIES = 0.6;
/** Plafond global par fournisseur avec la stratégie « diversifier » (ne pas recréer une dépendance). */
export const PLAFOND_GLOBAL = { petrole: 0.3, gaz: 0.45, uranium: 0.35 };

/**
 * Stocks stratégiques. Pétrole : jours de consommation (obligation légale :
 * 29,5 % des ventes de l'année précédente, soit un peu plus de 100 jours ;
 * la SAGESS les gère, financée par une contribution sur les carburants).
 * Gaz : remplissage des stockages au 1er novembre (capacité d'environ
 * 130 TWh, ordre de grandeur). Uranium : années de consommation détenues
 * par EDF et Orano (estimation). Métaux critiques : mois de besoins des
 * industries les plus exposées (aimants, batteries) ; la France n'a pas de
 * stock public de métaux en 2026.
 */
export const STOCKS = {
  petrole: {
    nom: 'Stocks pétroliers', unite: 'jours', depart: 105, vitesse: 5, payeur: 'consommateurs', politiqueDepart: 'obligation', plancher: 70,
    niveaux: { obligation: { nom: 'Obligation légale', valeur: 105 }, renforce: { nom: 'Renforcés', valeur: 120 }, maximal: { nom: 'Très élevés', valeur: 150 } },
    sources: ['stocks_petrole', 'stocks_jours', 'gazole_2026'],
  },
  gaz: {
    nom: 'Stockages de gaz', unite: '% visé au 1er novembre', depart: 80, vitesse: 10, payeur: 'consommateurs', politiqueDepart: 'minimal', plancher: 30,
    niveaux: { minimal: { nom: 'Souplesse européenne', valeur: 80 }, obligation: { nom: 'Objectif européen', valeur: 90 }, maximal: { nom: 'Remplissage complet', valeur: 100 } },
    sources: ['ttf_decembre'],
  },
  uranium: {
    nom: 'Réserves d\'uranium', unite: 'années', depart: 2, vitesse: 0.25, payeur: 'consommateurs', politiqueDepart: 'obligation', plancher: 0.5,
    niveaux: { obligation: { nom: 'Niveau actuel', valeur: 2 }, renforce: { nom: 'Renforcées', valeur: 3 }, maximal: { nom: 'Très élevées', valeur: 4 } },
    sources: ['uranium_origine'],
  },
  metaux: {
    nom: 'Stock de métaux critiques', unite: 'mois', depart: 0, vitesse: 2, payeur: 'Etat', politiqueDepart: 'obligation', plancher: 0,
    niveaux: { obligation: { nom: 'Aucun stock public', valeur: 0 }, renforce: { nom: 'Six mois', valeur: 6 }, maximal: { nom: 'Un an', valeur: 12 } },
    sources: [],
  },
};

/**
 * Coûts des stocks (hypothèses de jeu, ordres de grandeur) :
 *  - pétrole : un jour de consommation ≈ 1,5 million de barils ;
 *    stockage et portage ≈ 6 % de la valeur par an ;
 *  - gaz : 10 points de remplissage ≈ 13 TWh ; portage ≈ 8 % par an ;
 *  - uranium : une année ≈ 22 millions de livres d'U₃O₈ ; portage ≈ 5 % par an ;
 *  - métaux : un mois ≈ 0,1 Md€ de métaux stratégiques ; portage ≈ 6 % par an.
 */
export const COUTS_STOCKS = {
  petrole: { barilsParJour: 1.5e6, portage: 0.06 },
  gaz: { twhParPoint: 1.3, portage: 0.08 },
  uranium: { livresParAn: 22e6, portage: 0.05 },
  metaux: { mdParMois: 0.1, portage: 0.06 },
};

/** Consommation de carburants (milliards de litres par an, ordre de grandeur) : pour traduire un coût en centimes par litre. */
export const LITRES_CARBURANTS = 50;

/**
 * Dépendances stratégiques de l'Europe pour les matières de la transition
 * (part du premier pays dans le raffinage ou la production mondiale ; ordres
 * de grandeur souvent cités, à vérifier).
 */
export const DEPENDANCES_METAUX = [
  { id: 'terresRares', nom: 'Terres rares (aimants)', principal: 'Chine', part: 0.9, usage: 'Moteurs électriques, éoliennes en mer, missiles, disques durs' },
  { id: 'cobalt', nom: 'Cobalt', principal: 'RDC (mines), Chine (raffinage)', part: 0.75, usage: 'Batteries, superalliages des réacteurs d\'avion' },
  { id: 'lithium', nom: 'Lithium (raffinage)', principal: 'Chine', part: 0.65, usage: 'Batteries des voitures électriques et du stockage' },
  { id: 'nickel', nom: 'Nickel', principal: 'Indonésie', part: 0.55, usage: 'Batteries, aciers inoxydables' },
  { id: 'cuivre', nom: 'Cuivre (raffinage)', principal: 'Chine', part: 0.45, usage: 'Réseaux électriques, moteurs, bâtiment' },
];

/**
 * Chocs de marché : événements internationaux qui font bouger les prix
 * mondiaux, présentés au joueur avec des réponses possibles. Tirés avec leur
 * propre aléa (probabilités par trimestre, hypothèses de jeu).
 *  - choc : variation des prix mondiaux (en logarithme : 0,12 ≈ +13 %) ;
 *  - perturbation : un fournisseur de la France livre moins pendant quelques trimestres.
 * Les effets des choix (stocks, relations, aides) s'ajoutent.
 */
export const CHOCS_MARCHE = [
  {
    id: 'opep_baisse', titre: 'L\'OPEP+ réduit sa production', ressources: ['petrole'], probabilite: 0.035,
    condition: (e, prix) => prix.petrole < 105,
    choc: { petrole: 0.12 },
    description: () => 'Riyad et Moscou annoncent une baisse de la production de l\'OPEP+ pour soutenir les cours. Les marchés anticipent un Brent en hausse d\'environ 13 %.',
    choix: [
      { id: 'laisser', texte: 'Laisser jouer le marché', effets: () => ({ texte: 'Les prix à la pompe montent de quelques centimes.' }) },
      { id: 'stocks', texte: 'Puiser dans les stocks stratégiques, avec l\'Agence internationale de l\'énergie (10 jours)', effets: () => ({ stocksMatieres: { petrole: -10 }, amortissement: { valeur: 0.97, duree: 2 }, relations: { golfe: -1, etatsUnis: 1 }, texte: 'Les pays de l\'AIE libèrent des stocks de façon coordonnée : la hausse est amortie, les stocks devront être reconstitués.' }) },
      { id: 'diplomatie', texte: 'Plaider auprès de Riyad pour des livraisons supplémentaires', effets: () => ({ relations: { golfe: 2 }, influence: 1, amortissement: { valeur: 0.99, duree: 2 }, texte: 'L\'Arabie saoudite promet des cargaisons à la France, sans changer la politique de l\'OPEP+.' }) },
    ],
  },
  {
    id: 'opep_hausse', titre: 'L\'OPEP+ ouvre les vannes', ressources: ['petrole'], probabilite: 0.03,
    condition: (e, prix) => prix.petrole > 70,
    choc: { petrole: -0.15 },
    description: () => 'Pour regagner des parts de marché, l\'OPEP+ augmente fortement sa production. Les marchés anticipent un Brent en baisse d\'environ 14 %.',
    choix: [
      { id: 'profiter', texte: 'En profiter pour reconstituer les stocks stratégiques (10 jours)', effets: () => ({ stocksMatieres: { petrole: 10 }, texte: 'La SAGESS achète à bon prix ; la contribution sur les carburants finance l\'opération.' }) },
      { id: 'laisser', texte: 'Laisser la baisse profiter aux consommateurs', effets: () => ({ chocs: { salaries: 0.5, retraites: 0.5 }, texte: 'Les prix à la pompe baissent.' }) },
    ],
  },
  {
    id: 'flotte_fantome', titre: 'Nouvelles sanctions contre la flotte fantôme russe', ressources: ['petrole', 'gaz'], probabilite: 0.025,
    choc: { petrole: 0.05, gaz: 0.03 },
    description: () => 'Les Européens et les États-Unis proposent de sanctionner les pétroliers vétustes qui contournent l\'embargo sur le pétrole russe. Les cours devraient monter d\'environ 5 %.',
    choix: [
      { id: 'soutenir', texte: 'Soutenir les sanctions et inspecter les navires dans la Manche', effets: () => ({ relations: { ue: 2, ukraine: 2, etatsUnis: 1 }, influence: 1, texte: 'La Marine nationale contrôle des pétroliers suspects ; Moscou proteste.' }) },
      { id: 'moderer', texte: 'Demander des sanctions plus modérées, par crainte des prix', effets: () => ({ relations: { ue: -2, ukraine: -2 }, matieres: { petrole: -0.02 }, texte: 'Paris obtient un texte édulcoré ; Kiev regrette la frilosité française.' }) },
    ],
  },
  {
    id: 'gnl_panne', titre: 'Panne dans un grand terminal de GNL américain', ressources: ['gaz'], probabilite: 0.03,
    choc: { gaz: 0.15 },
    perturbation: { ressource: 'gaz', fournisseur: 'etats_unis', perte: 0.25, duree: 1 },
    description: () => 'Un incendie arrête pour plusieurs semaines un terminal d\'exportation de gaz naturel liquéfié au Texas. Le TTF devrait gagner environ 16 %.',
    choix: [
      { id: 'stockages', texte: 'Puiser dans les stockages de gaz', effets: () => ({ stocksMatieres: { gaz: -8 }, couverture: { gaz: 0.7 }, texte: 'Les stockages compensent les cargaisons manquantes.' }) },
      { id: 'spot', texte: 'Acheter des cargaisons au prix fort sur le marché', effets: () => ({ texte: 'Des méthaniers sont détournés vers l\'Europe, à prix d\'or.' }) },
    ],
  },
  {
    id: 'gazoduc_sabotage', titre: 'Sabotage d\'un gazoduc en mer du Nord', ressources: ['gaz'], probabilite: 0.012,
    choc: { gaz: 0.25 },
    perturbation: { ressource: 'gaz', fournisseur: 'norvege', perte: 0.3, duree: 2 },
    description: () => 'Une explosion endommage un gazoduc norvégien vers le continent. Les livraisons de la Norvège, premier fournisseur de la France, baissent d\'environ 30 % pour plusieurs mois. Le TTF s\'envole.',
    choix: [
      { id: 'stockages', texte: 'Puiser dans les stockages et appeler à la sobriété', effets: () => ({ stocksMatieres: { gaz: -15 }, couverture: { gaz: 0.7 }, chocs: { entrepreneurs: -0.5 }, texte: 'Les stockages et une baisse de la consommation compensent l\'essentiel du manque.' }) },
      { id: 'marine', texte: 'Déployer la Marine pour protéger les infrastructures sous-marines avec les alliés', effets: () => ({ depensesTemporaires: [{ poste: 'defense', valeur: 0.3, duree: 4 }], relations: { norvege: 3, royaumeUni: 2 }, influence: 1, couverture: { gaz: 0.3 }, texte: 'Patrouilles et drones sous-marins renforcent la surveillance des câbles et gazoducs.' }) },
      { id: 'spot', texte: 'Acheter du GNL au prix fort', effets: () => ({ texte: 'L\'Europe surenchérit face à l\'Asie pour attirer les méthaniers.' }) },
    ],
  },
  {
    id: 'hiver_asie', titre: 'Hiver glacial en Asie : course mondiale au GNL', ressources: ['gaz'], probabilite: 0.05, saison: [4, 1],
    choc: { gaz: 0.18 },
    description: () => 'Une vague de froid au Japon, en Corée et en Chine fait bondir la demande de gaz liquéfié : les méthaniers partent vers l\'Asie. Le TTF devrait gagner environ 20 %.',
    choix: [
      { id: 'stockages', texte: 'Puiser davantage dans les stockages', effets: () => ({ stocksMatieres: { gaz: -6 }, amortissement: { valeur: 0.98, duree: 1 }, texte: 'Les stockages amortissent la hausse ; il faudra les remplir l\'été prochain.' }) },
      { id: 'sobriete', texte: 'Campagne nationale de sobriété (chauffage à 19 °C)', effets: () => ({ amortissement: { valeur: 0.985, duree: 1 }, chocs: { retraites: -0.5, jeunes: 0.5 }, texte: 'La consommation baisse de quelques pour cent.' }) },
      { id: 'laisser', texte: 'Laisser jouer le marché', effets: () => ({ texte: 'Les factures de gaz montent.' }) },
    ],
  },
  {
    id: 'libye_blocage', titre: 'Libye : les terminaux pétroliers bloqués', ressources: ['petrole'], probabilite: 0.03,
    choc: { petrole: 0.04 },
    perturbation: { ressource: 'petrole', fournisseur: 'libye', perte: 0.8, duree: 2 },
    description: () => 'Des milices bloquent les ports pétroliers de l\'est libyen. La Libye, qui fournit environ 8 % du brut importé par la France, n\'exporte presque plus.',
    choix: [
      { id: 'stocks', texte: 'Puiser dans les stocks stratégiques (8 jours)', effets: () => ({ stocksMatieres: { petrole: -8 }, couverture: { petrole: 0.8 }, texte: 'Les raffineries puisent dans les stocks le temps de trouver d\'autres cargaisons.' }) },
      { id: 'mediation', texte: 'Proposer une médiation entre les factions libyennes', effets: (e) => ({ influence: 1, relations: { ue: 1, italie: 1 }, couverture: { petrole: 0.3 }, texte: 'Paris et Rome réunissent les parties ; les exportations reprennent en partie.' }) },
      { id: 'spot', texte: 'Acheter d\'autres cargaisons sur le marché', effets: () => ({ texte: 'Les raffineurs paient une prime pour des bruts de substitution.' }) },
    ],
  },
  {
    id: 'cpc_kazakhstan', titre: 'Le terminal du CPC attaqué : le pétrole kazakh bloqué', ressources: ['petrole'], probabilite: 0.02,
    choc: { petrole: 0.05 },
    perturbation: { ressource: 'petrole', fournisseur: 'kazakhstan', perte: 0.6, duree: 1 },
    description: () => 'Des drones frappent le terminal de Novorossiisk, par où transite le pétrole du Kazakhstan, deuxième fournisseur de brut de la France. Les chargements sont suspendus.',
    choix: [
      { id: 'stocks', texte: 'Puiser dans les stocks stratégiques (6 jours)', effets: () => ({ stocksMatieres: { petrole: -6 }, couverture: { petrole: 0.8 }, texte: 'Les stocks comblent le manque le temps de la réparation.' }) },
      { id: 'spot', texte: 'Acheter d\'autres cargaisons sur le marché', effets: () => ({ texte: 'Les raffineurs se tournent vers le brut américain et africain.' }) },
    ],
  },
  {
    id: 'ormuz_fermeture', titre: 'Escalade : le détroit d\'Ormuz fermé à la navigation', ressources: ['petrole', 'gaz'], probabilite: 0.3,
    condition: (e) => e.monde?.conflit === 'escalade',
    choc: { petrole: 0.15, gaz: 0.12 },
    perturbation: [{ ressource: 'petrole', fournisseur: 'arabie_saoudite', perte: 0.7, duree: 2 }, { ressource: 'petrole', fournisseur: 'irak', perte: 0.9, duree: 2 }, { ressource: 'gaz', fournisseur: 'qatar', perte: 0.9, duree: 2 }],
    description: () => 'L\'escalade au Moyen-Orient ferme le détroit par lequel passe un cinquième du pétrole mondial et l\'essentiel du GNL qatari. Le Brent et le TTF bondissent.',
    choix: [
      { id: 'stocks', texte: 'Libération coordonnée des stocks avec l\'AIE (15 jours)', effets: () => ({ stocksMatieres: { petrole: -15 }, couverture: { petrole: 0.7 }, amortissement: { valeur: 0.96, duree: 2 }, relations: { etatsUnis: 1 }, texte: 'Les pays de l\'AIE libèrent des millions de barils.' }) },
      { id: 'escorte', texte: 'Escorter les pétroliers avec la Marine nationale', effets: () => ({ depensesTemporaires: [{ poste: 'defense', valeur: 0.5, duree: 2 }], relations: { golfe: 3, etatsUnis: 2 }, influence: 2, couverture: { petrole: 0.3, gaz: 0.3 }, texte: 'Les frégates françaises escortent des convois ; quelques cargaisons passent.' }) },
      { id: 'bouclier', texte: 'Bouclier tarifaire temporaire sur les carburants (4 Md€ sur six mois)', effets: () => ({ depensesTemporaires: [{ poste: 'ecologieEnergie', valeur: 8, duree: 2 }], amortissement: { valeur: 0.95, duree: 2 }, chocs: { salaries: 1, retraites: 1, jeunes: 0.5 }, texte: 'Une remise à la pompe limite la hausse pour les ménages, aux frais du budget.' }) },
    ],
  },
  {
    id: 'uranium_kazakhstan', titre: 'Le Kazakhstan réoriente son uranium vers la Chine et la Russie', ressources: ['uranium'], probabilite: 0.015,
    choc: { uranium: 0.2 },
    perturbation: { ressource: 'uranium', fournisseur: 'kazakhstan', perte: 0.4, duree: 4 },
    description: () => 'Astana privilégie ses clients chinois et russes : les livraisons vers l\'Europe baissent. L\'uranium devrait gagner environ 20 %. EDF dispose de réserves, mais les contrats futurs coûteront plus cher.',
    choix: [
      { id: 'canada', texte: 'Signer des contrats de long terme au Canada et en Australie', effets: () => ({ appro: { uranium: 'allies' }, texte: 'EDF et Orano signent de nouveaux contrats, plus chers mais sûrs.' }) },
      { id: 'reserves', texte: 'Puiser dans les réserves d\'EDF le temps de renégocier', effets: () => ({ stocksMatieres: { uranium: -0.5 }, couverture: { uranium: 0.9 }, texte: 'Les réserves couvrent les besoins des prochains rechargements.' }) },
    ],
  },
  {
    id: 'uranium_enrichissement', titre: 'Washington interdit l\'uranium enrichi russe : tension sur le combustible', ressources: ['uranium'], probabilite: 0.012,
    choc: { uranium: 0.12 },
    description: () => 'Les États-Unis ferment leur marché à l\'uranium enrichi russe ; les électriciens occidentaux se tournent vers Orano et Urenco. Les prix de l\'uranium et de l\'enrichissement montent.',
    choix: [
      { id: 'orano', texte: 'Accélérer l\'extension de l\'usine d\'enrichissement d\'Orano au Tricastin', effets: () => ({ depensesExceptionnelles: 0.3, souverainete: 1.5, exportations: 0.1, texte: 'Orano gagne des contrats américains ; l\'État apporte une garantie.' }) },
      { id: 'attendre', texte: 'Ne rien changer', effets: () => ({ texte: 'Le combustible d\'EDF renchérit un peu.' }) },
    ],
  },
  {
    id: 'aimants_chine', titre: 'Pékin suspend des licences d\'exportation d\'aimants', ressources: ['terresRares'], probabilite: 0.015,
    choc: { terresRares: 0.35 },
    chocIndustrie: 0.12,
    description: () => 'La Chine bloque des licences d\'exportation d\'aimants permanents : des chaînes automobiles européennes risquent l\'arrêt faute de moteurs et de capteurs. Le NdPr devrait gagner environ 40 %.',
    choix: [
      { id: 'stocks', texte: 'Mobiliser le stock de métaux critiques (s\'il existe)', effets: () => ({ stocksMatieres: { metaux: -2 }, couverture: { metaux: 0.8 }, texte: 'Les industriels prioritaires reçoivent des aimants du stock public, s\'il existe.' }) },
      { id: 'europe', texte: 'Demander à la Commission des achats communs et un plan de recyclage', effets: () => ({ relations: { ue: 2, chine: -1 }, depensesExceptionnelles: 0.2, dependanceMetaux: { terresRares: -0.03 }, texte: 'Bruxelles lance une plateforme d\'achats communs ; les effets prendront du temps.' }) },
      { id: 'negocier', texte: 'Négocier des licences pour l\'industrie française', effets: () => ({ relations: { chine: 2, ue: -1 }, couverture: { metaux: 0.4 }, texte: 'Pékin accorde des licences au compte-gouttes.' }) },
    ],
  },
  {
    id: 'cobalt_rdc', titre: 'La RDC durcit ses quotas d\'exportation de cobalt', ressources: ['cobalt'], probabilite: 0.025,
    choc: { cobalt: 0.3 },
    description: () => 'Kinshasa réduit encore les quotas d\'exportation de cobalt pour faire monter les prix. Les fabricants de batteries et l\'aéronautique s\'inquiètent : le cobalt devrait gagner environ 35 %.',
    choix: [
      { id: 'partenariat', texte: 'Proposer un partenariat minier et de raffinage à la RDC', effets: () => ({ relations: { afrique: 2 }, influence: 1, depensesExceptionnelles: 0.15, texte: 'Un accord de coopération est signé ; la traçabilité devient une condition.' }) },
      { id: 'sans_cobalt', texte: 'Soutenir les batteries sans cobalt (LFP) et le recyclage', effets: () => ({ depensesExceptionnelles: 0.2, souverainete: 1, dependanceMetaux: { cobalt: -0.05 }, texte: 'L\'État cofinance une ligne de batteries LFP et une usine de recyclage.' }) },
      { id: 'laisser', texte: 'Laisser les industriels s\'adapter', effets: () => ({ texte: 'Les fabricants répercutent la hausse.' }) },
    ],
  },
  {
    id: 'nickel_indonesie', titre: 'L\'Indonésie réduit ses quotas de nickel', ressources: ['nickel'], probabilite: 0.025,
    choc: { nickel: 0.18 },
    description: () => 'Jakarta abaisse encore les quotas d\'extraction de minerai de nickel pour soutenir les cours. Le nickel devrait gagner environ 20 %.',
    choix: [
      { id: 'nouvelle_caledonie', texte: 'Soutenir la relance des usines de nickel de Nouvelle-Calédonie', effets: () => ({ depensesTemporaires: [{ poste: 'economieFinances', valeur: 0.3, duree: 4 }], souverainete: 1, dependanceMetaux: { nickel: -0.05 }, texte: 'Un plan de soutien à la filière calédonienne est signé.' }) },
      { id: 'laisser', texte: 'Laisser jouer le marché', effets: () => ({ texte: 'Les aciéristes et les fabricants de batteries paient plus cher.' }) },
    ],
  },
  {
    id: 'cuivre_mine', titre: 'Glissement de terrain dans une mine géante de cuivre', ressources: ['cuivre'], probabilite: 0.03,
    choc: { cuivre: 0.12 },
    description: () => 'Un accident arrête pour des mois l\'une des plus grandes mines de cuivre du monde. Le cuivre, métal des réseaux électriques, devrait gagner environ 13 %.',
    choix: [
      { id: 'recyclage', texte: 'Aider le recyclage du cuivre en France', effets: () => ({ depensesExceptionnelles: 0.1, souverainete: 0.5, dependanceMetaux: { cuivre: -0.03 }, texte: 'Des aides à la collecte et à l\'affinage du cuivre recyclé sont lancées.' }) },
      { id: 'laisser', texte: 'Laisser jouer le marché', effets: () => ({ texte: 'Les chantiers de réseaux électriques renchérissent.' }) },
    ],
  },
  {
    id: 'relance_chine', titre: 'Pékin lance un plan de relance massif', ressources: ['cuivre', 'nickel', 'lithium', 'petrole'], probabilite: 0.02,
    choc: { cuivre: 0.1, nickel: 0.06, lithium: 0.08, petrole: 0.05 },
    chocExport: 0.1,
    description: () => 'La Chine annonce des milliers de milliards de yuans d\'investissements : les métaux et le pétrole montent, mais les exportateurs européens (luxe, aéronautique, cognac) espèrent des commandes.',
    choix: [
      { id: 'mission', texte: 'Envoyer une mission d\'entreprises françaises à Pékin', effets: () => ({ relations: { chine: 2 }, exportations: 0.3, texte: 'Des contrats sont signés dans l\'aéronautique et le luxe.' }) },
      { id: 'prudence', texte: 'Rester prudent face à la surcapacité chinoise', effets: () => ({ relations: { ue: 1 }, texte: 'Paris appelle à surveiller les exportations chinoises à bas prix.' }) },
    ],
  },
  {
    id: 'ralentissement_chine', titre: 'La Chine ralentit plus que prévu', ressources: ['cuivre', 'nickel', 'lithium', 'petrole', 'gaz'], probabilite: 0.025,
    choc: { cuivre: -0.1, nickel: -0.08, lithium: -0.12, petrole: -0.06, gaz: -0.05 },
    chocExport: -0.1,
    description: () => 'La croissance chinoise déçoit : les matières premières baissent, ce qui allège la facture de la France, mais la demande chinoise de produits européens recule.',
    choix: [
      { id: 'stocks', texte: 'Constituer un stock de métaux critiques à bas prix (2 mois)', effets: () => ({ stocksMatieres: { metaux: 2 }, texte: 'L\'État achète des métaux critiques pendant que les prix sont bas.' }) },
      { id: 'laisser', texte: 'Ne rien changer', effets: () => ({ texte: 'Les industriels profitent de la baisse des prix.' }) },
    ],
  },
  {
    id: 'lithium_surproduction', titre: 'Surproduction de lithium : les prix chutent', ressources: ['lithium'], probabilite: 0.02,
    choc: { lithium: -0.25 },
    description: () => 'De nouvelles mines en Australie, en Argentine et en Afrique inondent le marché : le lithium recule d\'environ 22 %. Bonne nouvelle pour les batteries, mauvaise pour les projets miniers européens.',
    choix: [
      { id: 'soutenir', texte: 'Garantir un prix plancher au projet de mine de lithium dans l\'Allier', effets: () => ({ depensesTemporaires: [{ poste: 'economieFinances', valeur: 0.1, duree: 8 }], souverainete: 1, dependanceMetaux: { lithium: -0.05 }, texte: 'Le projet est sécurisé ; l\'État couvre le risque de prix.' }) },
      { id: 'laisser', texte: 'Laisser jouer le marché', effets: () => ({ texte: 'Les fabricants de batteries achètent moins cher.' }) },
    ],
  },
];

/** Interdiction du GNL russe au 1er janvier 2027 : rendez-vous à date fixe. */
export const INTERDICTION_GNL_RUSSE = {
  id: 'fin_gnl_russe', titre: 'Fin du GNL russe : l\'interdiction européenne entre en vigueur', ressources: ['gaz'],
  date: { annee: 2027, t: 1 },
  description: () => 'Au 1er janvier 2027, les contrats de long terme de GNL russe sont interdits dans l\'Union. La Russie fournissait encore 17 % du gaz importé par la France en 2025 : il faut remplacer ces volumes.',
  choix: [
    { id: 'gnl_us', texte: 'Signer des contrats de GNL américain et qatari', effets: () => ({ appro: { gaz: 'allies' }, relations: { etatsUnis: 2 }, texte: 'TotalEnergies et Engie signent des contrats de long terme : plus cher, mais sûr.' }) },
    { id: 'diversifier', texte: 'Diversifier : Norvège, Algérie, Afrique de l\'Ouest', effets: () => ({ appro: { gaz: 'diversifier' }, relations: { norvege: 1 }, texte: 'Les volumes sont répartis entre plusieurs fournisseurs.' }) },
    { id: 'sobriete', texte: 'Miser sur la sobriété et le biométhane (aides de 0,5 Md€ par an pendant deux ans)', effets: () => ({ depensesTemporaires: [{ poste: 'ecologieEnergie', valeur: 0.5, duree: 8 }], sobrieteGaz: 0.04, couverture: { gaz: 0.3 }, texte: 'Les aides à la méthanisation et à l\'efficacité énergétique sont renforcées.' }) },
  ],
};

/**
 * Crises déjà présentes dans le jeu qui font bouger les marchés : leur
 * résolution déclenche aussi un choc de prix (en logarithme) et, pour
 * certains choix, mobilise les stocks stratégiques.
 */
export const LIENS_EVENEMENTS = {
  crise_ormuz: { choc: { petrole: 0.08, gaz: 0.05 }, choix: { stocks: { stocksMatieres: { petrole: -8 } } } },
  crise_mer_rouge: { choc: { petrole: 0.02, gaz: 0.04 } },
  terres_rares: { choc: { terresRares: 0.3 }, choix: { stocks: { stocksMatieres: { metaux: 2 } } } },
};
