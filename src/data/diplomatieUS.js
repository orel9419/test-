/**
 * Initiatives diplomatiques propres aux États-Unis.
 *
 * Un président américain ne négocie pas la politique agricole commune et ne
 * demande pas de prêt européen : il est partie à la guerre avec l'Iran, garant
 * de l'OTAN, signataire de l'accord nord-américain et rival de la Chine. Ce
 * catalogue remplace pour lui celui des pays européens (diplomatie.js) ; les
 * règles sont les mêmes (points de capital, chances, réussite ou échec).
 *
 * Situation de départ : 25 décembre 2026. Les faits cités dans les descriptions
 * renvoient aux sources de chaque action ; les chances et les effets sont des
 * hypothèses de jeu.
 *
 * Effets propres à ce fichier (en plus de ceux de diplomatie.js) :
 *   modificateurs de type 'chancesTreve' et 'risqueEscalade' : multiplient, pendant
 *   leur durée, les chances de trêve et d'escalade dans le golfe Persique (monde.js) ;
 *   souverainete : points d'indice de souveraineté économique ;
 *   axes : position du président sur les axes politiques, jugée par le Congrès et
 *   les électeurs (la dernière en date de chaque initiative compte, politique.js).
 */
const US = ['etatsUnis'];
const relation = (e, p) => e.international.relations[p] ?? 0;
/** Une initiative réussie il y a moins de `trimestres` n'est pas reproposée tout de suite. */
const recemment = (e, id, trimestres) => e.international.actionsRealisees.some((x) => x.id === id && x.reussite && e.tour - x.tour < trimestres);
/** Un accord obtenu court encore (durée en trimestres selon l'option). */
const enCours = (e, id, durees) => e.international.actionsRealisees.some((x) => x.id === id && x.reussite && e.tour - x.tour < (durees[x.option] ?? 4));
/** Dernière décision prise sur ce sujet, réussie ou non. */
const derniere = (e, id) => e.international.actionsRealisees.filter((x) => x.id === id).at(-1);
/** Une option déjà obtenue. */
const obtenu = (e, id, option) => e.international.actionsRealisees.some((x) => x.id === id && x.option === option && x.reussite);
/** Part des démocrates à la Chambre : ils votent plus volontiers l'aide à l'étranger. */
const partDemocrate = (e) => {
  const groupes = e.politique?.groupes ?? [];
  const total = groupes.reduce((s, g) => s + g.sieges, 0);
  return total ? groupes.filter((g) => g.id === 'DEM').reduce((s, g) => s + g.sieges, 0) / total : 0.5;
};

export const ACTIONS_AMERICAINES = [
  {
    id: 'iran',
    pays: US,
    nom: 'Peser sur la guerre avec l\'Iran',
    cout: 2,
    condition: (e) => ['actif', 'escalade'].includes(e.monde.conflit) && !recemment(e, 'iran', 4),
    description: 'Depuis la fin de février 2026, la guerre étrangle le détroit d\'Ormuz et fait flamber l\'essence. Les pourparlers menés par l\'intermédiaire d\'Oman ont échoué plusieurs fois : Téhéran exige la levée des sanctions et le retour de ses avoirs gelés. Aucune option ne garantit la paix ; chacune change les chances d\'une trêve ou d\'une escalade.',
    options: [
      { id: 'treve', nom: 'Proposer une trêve par l\'intermédiaire d\'Oman, contre un allègement des sanctions' },
      { id: 'convois', nom: 'Escorter les pétroliers avec les alliés (8 Md$ sur un an)' },
      { id: 'pression', nom: 'Durcir les sanctions et menacer de reprendre les frappes' },
    ],
    probabilite: (e, o) => {
      const escalade = e.monde.conflit === 'escalade' ? 0.15 : 0;
      if (o === 'convois') return 0.5 + (relation(e, 'royaumeUni') + relation(e, 'ue') + relation(e, 'japon')) / 300;
      if (o === 'pression') return 0.35 - escalade;
      return 0.45 + relation(e, 'golfe') / 400 - escalade;
    },
    succes: (e, o) => {
      if (o === 'convois') {
        return {
          relations: { golfe: 5, japon: 4, royaumeUni: 3, ue: 2 }, influence: 1, axes: { securite: 0.1 },
          modificateurs: [{ type: 'depense', poste: 'defense', valeur: 8, duree: 4 }, { type: 'facteurEnergie', valeur: 0.95, duree: 4 }, { type: 'risqueEscalade', valeur: 1.3, duree: 4 }],
          texte: 'Les pétroliers repassent le détroit sous escorte : l\'énergie coûte environ 5 % de moins pendant un an. Un accrochage reste possible.',
        };
      }
      if (o === 'pression') {
        return {
          relations: { golfe: 2, ue: -2, chine: -3 }, influence: 1, axes: { securite: 0.15 },
          modificateurs: [{ type: 'chancesTreve', valeur: 3, duree: 3 }],
          texte: 'Étranglé, Téhéran revient à la table des négociations : une trêve devient trois fois plus probable dans les mois qui viennent.',
        };
      }
      return {
        relations: { golfe: 4, ue: 4, chine: 2 }, influence: 2, axes: { europe: 0.1 },
        modificateurs: [{ type: 'chancesTreve', valeur: 2.5, duree: 4 }, { type: 'risqueEscalade', valeur: 0.5, duree: 4 }],
        texte: 'Les deux camps acceptent de se parler. Rien n\'est signé, mais une trêve devient bien plus probable dans l\'année, et l\'escalade recule.',
      };
    },
    echec: (e, o) => {
      if (o === 'convois') return { relations: { ue: -2, japon: -1 }, modificateurs: [{ type: 'depense', poste: 'defense', valeur: 8, duree: 4 }], texte: 'Les alliés gardent leurs frégates au port. L\'escorte, trop réduite, ne rassure pas les assureurs.' };
      if (o === 'pression') return { relations: { ue: -4, chine: -4 }, influence: -2, modificateurs: [{ type: 'risqueEscalade', valeur: 3, duree: 3 }], texte: 'L\'Iran réplique contre les navires et les terminaux voisins : le risque d\'escalade triple.' };
      return { relations: { golfe: -2 }, influence: -1, texte: 'Les attaques contre les navires reprennent avant la fin des discussions, comme à l\'été 2026.' };
    },
    sources: [
      { texte: 'Al Jazeera : la route temporaire négociée par l\'Iran et Oman (août 2026)', url: 'https://www.aljazeera.com/news/2026/8/26/iran-oman-agree-on-temporary-hormuz-route-what-we-know' },
      { texte: 'Dawn : les efforts de médiation entre Washington et Téhéran', url: 'https://www.dawn.com/news/2025343' },
    ],
  },
  {
    id: 'treve_chine',
    pays: US,
    nom: 'Préparer l\'après-trêve commerciale avec la Chine',
    cout: 1,
    condition: (e) => e.trimestre.annee >= 2027 && !enCours(e, 'treve_chine', { accord: 12, prolonger: 4, durcir: 8 }),
    description: (e) => {
      const rompue = derniere(e, 'treve_chine')?.option === 'durcir';
      const etat = rompue
        ? 'Depuis la rupture, chaque camp taxe les produits de l\'autre et les terres rares arrivent au compte-gouttes.'
        : `La trêve ${e.trimestre.annee === 2027 ? 'prolongée à Noël court jusqu\'au 10 juillet 2027' : 'se renouvelle d\'une année sur l\'autre'} : droits de douane plafonnés d'un côté, terres rares livrées de l'autre${e.trimestre.annee <= 2028 ? ', et 25 millions de tonnes de soja américain achetées chaque année' : ''}.`;
      return `${etat} Plus la relation est mauvaise, moins Pékin cède : une visite d'État peut préparer le terrain.`;
    },
    options: [
      { id: 'accord', nom: 'Négocier un accord durable : soja, terres rares, droits plafonnés' },
      { id: 'prolonger', nom: 'Se contenter d\'une trêve d\'un an, sans rien trancher' },
      { id: 'durcir', nom: 'Choisir la rupture : fermer le marché aux voitures et aux logiciels chinois' },
    ],
    probabilite: (e, o) => (o === 'prolonger' ? 0.9 : o === 'durcir' ? 0.4 : 0.55 + relation(e, 'chine') / 200),
    succes: (e, o) => {
      if (o === 'prolonger') return { relations: { chine: 4 }, texte: 'Un an de plus. Les entreprises respirent, sans oser investir : elles ne savent toujours pas ce qui viendra après.' };
      if (o === 'durcir') return { relations: { chine: -18, japon: 2 }, axes: { europe: -0.2, securite: 0.1 }, modificateurs: [{ type: 'export', valeur: -0.05 }], opinion: { salaries: 3, agriculteurs: -5 }, souverainete: 2, texte: 'Pékin encaisse et se contente de geler ses achats de soja. Les constructeurs américains sont protégés, les agriculteurs paient.' };
      return { relations: { chine: 14, japon: -2 }, influence: 2, axes: { europe: 0.1 }, modificateurs: [{ type: 'export', valeur: 0.08 }], opinion: { agriculteurs: 5, entrepreneurs: 2 }, texte: 'Accord signé pour trois ans : le soja part, les terres rares arrivent. Les faucons du Congrès dénoncent une reculade.' };
    },
    echec: (e, o) => {
      if (o === 'durcir') return { relations: { chine: -25 }, influence: -1, axes: { europe: -0.2 }, modificateurs: [{ type: 'export', valeur: -0.1 }, { type: 'potentiel', valeur: -0.03, duree: 8 }], opinion: { agriculteurs: -5, entrepreneurs: -4, salaries: 1 }, texte: 'Pékin coupe les terres rares : des chaînes de montage s\'arrêtent, comme au printemps 2025.' };
      return { relations: { chine: -3 }, texte: 'Pékin veut d\'abord la fin des restrictions sur les puces. La trêve tient, faute de mieux.' };
    },
    sources: [
      { texte: 'NPR : la trêve commerciale prolongée (24 décembre 2026)', url: 'https://www.npr.org/2026/12/24/nx-s1-6091110/u-s-china-extend-trade-truce' },
      { texte: 'Asia Times : la trêve et les terres rares', url: 'https://asiatimes.com/2026/12/us-china-trade-truce-extension-dispels-fears-of-rare-earth-ban/' },
    ],
  },
  {
    id: 'aeumc',
    pays: US,
    nom: 'Décider du sort de l\'accord avec le Mexique et le Canada',
    cout: 1,
    unique: true,
    condition: (e) => e.trimestre.annee >= 2027 && e.trimestre.annee <= 2035,
    description: 'Le 1er juillet 2026, Washington a refusé de prolonger l\'accord de libre-échange nord-américain (AEUMC). Il reste en vigueur jusqu\'en 2036, avec un réexamen chaque année. Les discussions avancent avec Mexico et piétinent avec Ottawa. Une pièce d\'automobile peut passer la frontière plusieurs fois avant le montage : tout changement se paie en usine.',
    options: [
      { id: 'prolonger', nom: 'Le prolonger de seize ans, avec des règles automobiles plus strictes' },
      { id: 'separes', nom: 'Le remplacer par deux accords séparés, plus exigeants' },
      { id: 'quitter', nom: 'Annoncer le retrait : préavis de six mois' },
    ],
    probabilite: (e, o) => (o === 'quitter' ? 0.35 : o === 'separes' ? 0.5 + relation(e, 'mexique') / 300 : 0.6 + (relation(e, 'mexique') + relation(e, 'canada')) / 250),
    succes: (e, o) => {
      if (o === 'separes') return { relations: { mexique: 4, canada: -8 }, axes: { europe: -0.1 }, modificateurs: [{ type: 'export', valeur: 0.02 }], opinion: { salaries: 2, entrepreneurs: -1 }, texte: 'Mexico signe le premier, avec des salaires plus élevés dans l\'automobile. Ottawa suit à reculons.' };
      if (o === 'quitter') return { relations: { mexique: -12, canada: -15 }, axes: { europe: -0.3 }, modificateurs: [{ type: 'export', valeur: 0.03 }], opinion: { salaries: 3, entrepreneurs: -2 }, texte: 'Sous la menace, les deux voisins acceptent des quotas d\'acier et d\'automobiles avant la fin du préavis. L\'accord survit, la confiance non.' };
      return { relations: { mexique: 10, canada: 12 }, influence: 1, axes: { europe: 0.2, marche: 0.1 }, modificateurs: [{ type: 'export', valeur: 0.05 }, { type: 'potentiel', valeur: 0.02, duree: 99, delai: 4 }], opinion: { entrepreneurs: 3, agriculteurs: 2 }, texte: `L'accord court jusqu'en ${e.trimestre.annee + 16}. Les constructeurs savent enfin où investir.` };
    },
    echec: (e, o) => {
      if (o === 'quitter') return { relations: { mexique: -22, canada: -25, ue: -4 }, influence: -3, axes: { europe: -0.4 }, modificateurs: [{ type: 'export', valeur: -0.2 }, { type: 'potentiel', valeur: -0.04, duree: 99 }], opinion: { entrepreneurs: -5, agriculteurs: -5, salaries: -2 }, texte: 'Personne ne cède et le préavis expire : des usines s\'arrêtent des deux côtés de la frontière.' };
      return { relations: { mexique: -2, canada: -4 }, texte: 'Ottawa refuse d\'ouvrir son marché du lait, et tout se bloque. L\'accord actuel continue, avec un réexamen l\'an prochain.' };
    },
    sources: [
      { texte: 'Congressional Research Service : le réexamen de l\'AEUMC', url: 'https://www.congress.gov/crs_external_products/R/PDF/R48787/R48787.5.pdf' },
      { texte: 'Baker Donelson : les États-Unis refusent la prolongation (juillet 2026)', url: 'https://www.bakerdonelson.com/us-declines-to-renew-usmca-at-six-year-joint-review-what-it-means-for-companies-now-and-going-forward' },
    ],
  },
  {
    id: 'accord_ue',
    pays: US,
    nom: 'Fixer la ligne commerciale avec l\'Union européenne',
    cout: 1,
    condition: (e) => !recemment(e, 'accord_ue', 8),
    description: (e) => `${e.trimestre.annee <= 2029
      ? 'L\'accord de Turnberry, appliqué depuis le 1er juillet 2026, plafonne à 15 % les droits de douane sur la plupart des produits européens. Les concessions de Bruxelles expirent fin 2029, et 93 Md€ de contre-mesures restent en réserve.'
      : 'Les concessions européennes de l\'accord de Turnberry ont expiré fin 2029 : chaque camp cherche à réécrire les règles à son avantage.'}${e.trimestre.annee <= 2027 ? ' Les Européens craignent surtout les surtaxes que Washington prépare contre les « surcapacités ».' : ''} Les taux eux-mêmes se règlent dans l'onglet Impôts et dette.`,
    options: [
      { id: 'tenir', nom: 'Tenir l\'accord, produits en acier compris' },
      { id: 'exiger', nom: 'Exiger plus d\'achats de gaz et d\'armes, sous peine de surtaxes' },
      { id: 'numerique', nom: 'Accepter les règles européennes du numérique contre un marché agricole ouvert' },
    ],
    probabilite: (e, o) => (o === 'tenir' ? 0.9 : o === 'exiger' ? 0.45 + relation(e, 'ue') / 300 : 0.35 + relation(e, 'ue') / 300),
    succes: (e, o) => {
      if (o === 'exiger') return { relations: { ue: -6 }, axes: { europe: -0.1 }, modificateurs: [{ type: 'export', valeur: 0.06 }], opinion: { salaries: 1, entrepreneurs: 1 }, texte: 'Les Européens signent des contrats de gaz et d\'armement, en promettant tout bas de moins dépendre de Washington.' };
      if (o === 'numerique') return { relations: { ue: 8 }, axes: { europe: 0.2 }, modificateurs: [{ type: 'export', valeur: 0.04 }], opinion: { agriculteurs: 4, entrepreneurs: -1 }, texte: 'Le maïs et le bœuf américains entrent plus facilement en Europe. Les géants du numérique dénoncent un sacrifice.' };
      return { relations: { ue: 10, royaumeUni: 2 }, influence: 1, axes: { europe: 0.2 }, modificateurs: [{ type: 'export', valeur: 0.03 }], opinion: { entrepreneurs: 1, salaries: -0.5 }, texte: 'L\'Europe range ses contre-mesures. Les sidérurgistes américains protestent.' };
    },
    echec: (e, o) => {
      if (o === 'exiger') return { relations: { ue: -12 }, axes: { europe: -0.1 }, modificateurs: [{ type: 'export', valeur: -0.05 }], opinion: { agriculteurs: -2 }, texte: 'Bruxelles suspend ses concessions : whiskey, motos et soja américains sont surtaxés.' };
      if (o === 'numerique') return { relations: { ue: -2 }, texte: 'Les Vingt-Sept ne veulent ni du bœuf aux hormones, ni du poulet lavé au chlore. La discussion s\'arrête là.' };
      return { relations: { ue: 2 }, texte: 'Un nouveau différend sur l\'acier transformé empêche la signature. L\'accord continue de s\'appliquer.' };
    },
    sources: [
      { texte: 'The Next Web : le Parlement européen approuve l\'accord de Turnberry', url: 'https://thenextweb.com/news/eu-parliament-turnberry-trade-deal-tech' },
      { texte: 'Wiley : nouveaux droits proposés contre les surcapacités (novembre 2026)', url: 'https://www.wiley.law/alert-USTR-Announces-Affirmative-Section-301-Determinations-and-Proposes-New-Tariffs-on-14-Trading-Partners-to-Address-Structural-Excess-Capacity' },
    ],
  },
  {
    id: 'ukraine_us',
    pays: US,
    nom: 'Choisir l\'engagement américain en Ukraine',
    cout: 1,
    condition: (e) => e.trimestre.annee <= 2032 && !recemment(e, 'ukraine_us', 4) && !obtenu(e, 'ukraine_us', 'garanties'),
    description: (e) => `${obtenu(e, 'ukraine_us', 'aide') ? 'Le Congrès a accepté une fois de rouvrir le portefeuille.' : 'Le Congrès n\'a pas voté de nouvelle aide depuis 2024.'} Les alliés paient les armes américaines livrées à Kiev (programme PURL, environ 10 Md$ à l'automne 2026), pendant que des négociateurs rédigent des garanties de sécurité.`,
    options: [
      { id: 'purl', nom: 'Vendre plus d\'armes, payées par les alliés' },
      { id: 'aide', nom: 'Demander au Congrès une aide directe (20 Md$ par an pendant deux ans)' },
      { id: 'garanties', nom: 'Offrir des garanties de sécurité en échange d\'un cessez-le-feu' },
    ],
    probabilite: (e, o) => (o === 'purl' ? 0.8 + relation(e, 'ue') / 400 : o === 'aide' ? 0.2 + 0.8 * partDemocrate(e) : 0.25 + (relation(e, 'ukraine') + relation(e, 'ue')) / 400),
    succes: (e, o) => {
      if (o === 'aide') return { relations: { ukraine: 20, ue: 6, royaumeUni: 5 }, influence: 4, axes: { securite: 0.2, europe: 0.2 }, modificateurs: [{ type: 'depense', poste: 'defense', valeur: 20, duree: 8 }], opinion: { retraites: -1, agriculteurs: -1.5, jeunes: 0.5 }, texte: 'La Chambre et le Sénat votent l\'enveloppe. L\'essentiel est dépensé dans les usines d\'armement américaines.' };
      if (o === 'garanties') return { relations: { ukraine: 10, ue: 8, royaumeUni: 4 }, influence: 5, axes: { europe: 0.1 }, opinion: { retraites: 1, salaries: 0.5 }, texte: 'Kiev et les Européens acceptent un cadre : l\'Amérique garantira un cessez-le-feu s\'il est signé. Moscou n\'a encore rien promis.' };
      return { relations: { ukraine: 7, ue: 3 }, influence: 1, modificateurs: [{ type: 'export', valeur: 0.03 }], opinion: { salaries: 0.5 }, texte: 'Les commandes affluent dans les usines d\'armement, sans un dollar du contribuable américain.' };
    },
    echec: (e, o) => {
      if (o === 'aide') return { relations: { ukraine: -4 }, influence: -1, texte: 'Le Congrès refuse de rouvrir le portefeuille.' };
      if (o === 'garanties') return { relations: { ukraine: -5, ue: -3 }, influence: -1, texte: 'Moscou refuse de geler le front, Kiev de céder des territoires : les pourparlers s\'arrêtent.' };
      return { relations: { ue: -2 }, texte: 'Les alliés n\'ont plus de budget pour de nouveaux achats cette année.' };
    },
    sources: [
      { texte: 'CrossGov : les armes américaines payées par les alliés', url: 'https://crossgov.com/no-new-us-aid-for-ukraine-since-2024-weapons-now-flow-through-nato-funded-purl-sales/' },
      { texte: 'The Spokesman-Review : les négociateurs parlent de garanties de sécurité (9 décembre 2026)', url: 'https://www.spokesman.com/stories/2026/dec/09/ukraine-us-and-european-negotiators-discuss-furthe/' },
    ],
  },
  {
    id: 'gnl_allies',
    pays: US,
    nom: 'Promettre du gaz américain aux alliés',
    cout: 1,
    condition: (e) => !recemment(e, 'gnl_allies', 8),
    description: (e) => `Les États-Unis sont le premier exportateur mondial de gaz naturel liquéfié.${e.trimestre.annee <= 2027 ? ' En novembre 2026, 77 % de leurs cargaisons sont parties pour l\'Europe, où le gaz coûte six à sept fois plus cher qu\'aux États-Unis.' : ''}${['actif', 'escalade'].includes(e.monde.conflit) ? ' Tant que le Golfe livre peu, les alliés cherchent des contrats longs.' : ' Les alliés cherchent des contrats longs, à un prix stable.'}`,
    options: [
      { id: 'europe', nom: 'à l\'Europe' },
      { id: 'asie', nom: 'au Japon et à l\'Asie' },
    ],
    probabilite: (e, o) => 0.75 + relation(e, o === 'asie' ? 'japon' : 'ue') / 300,
    succes: (e, o) => ({
      relations: { [o === 'asie' ? 'japon' : 'ue']: 8 }, influence: 1,
      modificateurs: [{ type: 'export', valeur: 0.05 }, { type: 'potentiel', valeur: 0.01, duree: 99, delai: 8 }, { type: 'facteurEnergie', valeur: 1.01, duree: 12 }],
      opinion: { entrepreneurs: 1, jeunes: -0.5 },
      texte: 'De nouveaux terminaux sortent de terre en Louisiane et au Texas. En contrepartie, l\'énergie coûte environ 1 % de plus aux Américains.',
    }),
    echec: () => ({ texte: 'Les acheteurs hésitent à s\'engager pour vingt ans : ils craignent d\'échanger une dépendance contre une autre.' }),
    sources: [
      { texte: 'Département de l\'Énergie : les États-Unis, premier exportateur de GNL', url: 'https://www.energy.gov/node/4856547' },
      { texte: 'Energy News Beat : pourquoi le gaz reste bon marché malgré les exportations', url: 'https://energynewsbeat.co/lng/why-u-s-gas-stays-cheap-even-as-lng-exports-hit-a-record/' },
      { texte: 'TradingPedia : le gaz européen au plus bas depuis seize semaines (21 décembre 2026)', url: 'https://www.tradingpedia.com/2026/12/21/ttf-gas-hits-16-week-low-on-milder-holiday-forecasts/' },
    ],
  },
  {
    id: 'minerais',
    pays: US,
    nom: 'Sortir de la dépendance aux minerais chinois',
    cout: 1,
    condition: (e) => !recemment(e, 'minerais', 8),
    description: 'En 2025, environ deux tiers des terres rares utilisées aux États-Unis étaient importées, et la Chine domine leur raffinage. Depuis février 2026, Washington réunit ses partenaires dans le forum FORGE autour d\'une idée : un prix plancher, pour que les mines hors de Chine deviennent rentables.',
    options: [
      { id: 'prix', nom: 'Instaurer un prix plancher commun avec l\'Europe, le Japon et le Canada' },
      { id: 'reserve', nom: 'Grossir la réserve de minerais (3 Md$ par an pendant deux ans)' },
    ],
    probabilite: (e, o) => (o === 'reserve' ? 0.95 : 0.5 + (relation(e, 'ue') + relation(e, 'japon') + relation(e, 'canada')) / 400),
    succes: (e, o) => (o === 'reserve'
      ? { relations: { chine: -1 }, souverainete: 3, modificateurs: [{ type: 'depense', poste: 'economieFinances', valeur: 3, duree: 8 }], texte: 'De quoi tenir plus longtemps en cas de coupure. Les industriels de la défense applaudissent.' }
      : { relations: { ue: 4, japon: 4, canada: 4, chine: -5 }, influence: 2, souverainete: 4, modificateurs: [{ type: 'depense', poste: 'economieFinances', valeur: 2, duree: 12 }, { type: 'potentiel', valeur: 0.02, duree: 99, delai: 8 }], texte: 'Des mines rouvrent en Californie et au Québec. Les aimants coûteront un peu plus cher, mais leur livraison ne dépendra plus d\'un seul pays.' }),
    echec: () => ({ relations: { ue: -1 }, texte: 'Personne ne veut payer ses aimants plus cher que le voisin : pas de prix plancher commun.' }),
    sources: [
      { texte: 'Département d\'État : la réunion ministérielle sur les minerais critiques (février 2026)', url: 'https://www.state.gov/releases/office-of-the-spokesman/2026/02/2026-critical-minerals-ministerial' },
      { texte: 'USGS : les terres rares en 2026', url: 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf' },
    ],
  },
  {
    id: 'traite_nucleaire',
    pays: US,
    nom: 'Négocier un nouveau traité sur les armes nucléaires',
    cout: 2,
    unique: true,
    description: 'Le dernier traité qui limitait les arsenaux américain et russe, New START, a expiré le 5 février 2026. Pékin, dont l\'arsenal grandit, refuse pour l\'instant de négocier. Un traité doit ensuite être approuvé par les deux tiers du Sénat.',
    options: [
      { id: 'moscou', nom: 'avec Moscou' },
      { id: 'pekin', nom: 'avec Moscou et Pékin' },
    ],
    probabilite: (e, o) => (o === 'pekin' ? 0.2 + relation(e, 'chine') / 400 : 0.3) - (e.monde.conflit === 'escalade' ? 0.1 : 0),
    succes: (e, o) => ({
      relations: { ue: 5, royaumeUni: 3, japon: 3, ...(o === 'pekin' ? { chine: 8 } : {}) }, influence: o === 'pekin' ? 10 : 6, axes: { europe: 0.1 },
      modificateurs: [{ type: 'depense', poste: 'defense', valeur: o === 'pekin' ? -6 : -4, duree: 99, delai: 8 }],
      opinion: { retraites: 0.5, jeunes: 0.5 },
      texte: `${o === 'pekin' ? 'Pour la première fois, trois puissances' : 'Les deux puissances'} plafonnent leurs arsenaux, et le Sénat approuve le traité. La modernisation des armes nucléaires coûtera un peu moins cher.`,
    }),
    echec: (e, o) => ({ influence: -1, texte: o === 'pekin' ? 'Pékin répond qu\'il négociera quand son arsenal vaudra celui des deux autres.' : 'Moscou lie la discussion à l\'Ukraine : les négociateurs se séparent sans date.' }),
    sources: [
      { texte: 'Arms Control Association : New START expire (mars 2026)', url: 'https://www.armscontrol.org/act/2026-03/news/new-start-expires-us-urges-modernized-treaty' },
      { texte: 'Chatham House : ce que change la fin du traité', url: 'https://www.chathamhouse.org/2026/01/us-and-russias-nuclear-weapons-treaty-set-expire-heres-whats-stake' },
    ],
  },
  {
    id: 'sommet_us',
    pays: US,
    nom: 'Recevoir un partenaire à la Maison-Blanche',
    cout: 1,
    description: 'Une visite d\'État améliore la relation avec un pays, et donc vos chances dans la négociation suivante.',
    options: [
      { id: 'chine', nom: 'la Chine' },
      { id: 'ue', nom: 'l\'Union européenne' },
      { id: 'canada', nom: 'le Canada' },
      { id: 'mexique', nom: 'le Mexique' },
      { id: 'japon', nom: 'le Japon' },
      { id: 'golfe', nom: 'les pays du Golfe' },
      { id: 'afrique', nom: 'l\'Union africaine' },
    ],
    probabilite: () => 0.85,
    succes: (e, o) => ({ relations: { [o]: 9, ...(o === 'chine' ? { japon: -2 } : {}) }, influence: 1, texte: 'Poignée de main, dîner d\'État et déclaration commune : la relation se réchauffe.' }),
    echec: (e, o) => ({ relations: { [o]: -4 }, influence: -1, texte: 'L\'entretien tourne à l\'affrontement devant les caméras.' }),
  },
  {
    id: 'aide_etrangere',
    pays: US,
    nom: 'Fixer le niveau de l\'aide étrangère',
    cout: 1,
    unique: true,
    condition: (e) => e.trimestre.annee >= 2027,
    description: (e) => `${e.trimestre.annee === 2027 ? 'Pour 2027, l\'administration demandait 35,5 Md$, soit 29 % de moins que l\'année précédente ; la Chambre en propose 47,4 et le Sénat 50,1. ' : ''}C'est le Congrès qui vote les crédits. Une partie de l'aide alimentaire est achetée aux agriculteurs américains, et là où l'Amérique se retire, la Chine propose souvent de prendre la place.`,
    options: [
      { id: 'relever', nom: 'Relever l\'aide (10 Md$ de plus par an)' },
      { id: 'couper', nom: 'Couper encore (10 Md$ de moins par an)' },
    ],
    probabilite: (e, o) => (o === 'couper' ? 0.95 - partDemocrate(e) : 0.3 + 0.8 * partDemocrate(e)),
    succes: (e, o) => (o === 'couper'
      ? { relations: { afrique: -12, ue: -2 }, influence: -5, axes: { europe: -0.15 }, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: -10, duree: 99 }], opinion: { retraites: 0.5, salaries: 0.5, jeunes: -1 }, texte: 'Des programmes contre le paludisme et le sida s\'arrêtent. Pékin propose aussitôt de prendre la suite.' }
      : { relations: { afrique: 12, ue: 2 }, influence: 4, axes: { europe: 0.15 }, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 10, duree: 99 }], opinion: { agriculteurs: 1, jeunes: 0.5, retraites: -0.5 }, texte: 'Les programmes de santé et l\'aide alimentaire reprennent. L\'Amérique redevient le premier donateur de plusieurs pays.' }),
    echec: (e, o) => ({ texte: o === 'couper' ? 'Le Congrès refuse et maintient les crédits.' : 'Le Congrès s\'en tient aux crédits de l\'an dernier.' }),
    sources: [
      { texte: 'Congressional Research Service : les crédits de l\'aide étrangère pour 2027', url: 'https://www.congress.gov/crs-product/R48956' },
      { texte: 'WOLA : à savoir sur le budget de l\'aide étrangère 2027', url: 'https://www.wola.org/analysis/key-things-to-know-about-the-proposed-foreign-aid-budget-for-fy2027/' },
    ],
  },
];
