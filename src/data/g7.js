/**
 * G7 : membres, dossiers de négociation, concessions possibles.
 *
 * Le G7 réunit chaque année les dirigeants des États-Unis, de l'Allemagne, du
 * Japon, du Royaume-Uni, de l'Italie, du Canada et de la France, avec l'Union
 * européenne. La présidence tourne dans un ordre fixe (France 2019, États-Unis
 * 2020, Royaume-Uni 2021, Allemagne 2022, Japon 2023, Italie 2024, Canada 2025,
 * France 2026 à Évian…) ; le pays hôte fixe l'agenda. Les décisions se prennent
 * par consensus : il suffit d'un membre très réticent pour bloquer.
 *
 * Positions de départ (−1 opposé, +1 favorable) : hypothèses de jeu fondées sur
 * les positions publiques connues (sommets de Kananaskis 2025 et d'Évian 2026).
 */

export const MEMBRES_G7 = {
  etatsUnis: { nom: 'États-Unis', drapeau: '🇺🇸', poids: 3 },
  allemagne: { nom: 'Allemagne', drapeau: '🇩🇪', poids: 1.5, ue: true },
  france: { nom: 'France', drapeau: '🇫🇷', poids: 1.5, ue: true },
  japon: { nom: 'Japon', drapeau: '🇯🇵', poids: 1.2 },
  royaumeUni: { nom: 'Royaume-Uni', drapeau: '🇬🇧', poids: 1.2 },
  italie: { nom: 'Italie', drapeau: '🇮🇹', poids: 1, ue: true },
  canada: { nom: 'Canada', drapeau: '🇨🇦', poids: 1 },
  ue: { nom: 'Union européenne', drapeau: '🇪🇺', poids: 1 },
};

/** Ordre de rotation de la présidence (2026 : France). */
export const ROTATION_G7 = ['france', 'etatsUnis', 'royaumeUni', 'allemagne', 'japon', 'italie', 'canada'];
export const ANNEE_REFERENCE_G7 = 2026;

/** Dossiers préférés par chaque présidence pour son agenda (hypothèses de jeu). */
export const AGENDA_HOTE = {
  etatsUnis: ['commerce', 'chine', 'energie', 'mineraux'],
  royaumeUni: ['ukraine', 'ia', 'commerce', 'climat'],
  allemagne: ['ukraine', 'commerce', 'climat', 'mineraux'],
  japon: ['chine', 'ia', 'mineraux', 'energie'],
  italie: ['afrique', 'energie', 'ukraine', 'commerce'],
  canada: ['mineraux', 'ukraine', 'climat', 'commerce'],
  france: ['ukraine', 'energie', 'afrique', 'ia'],
};

/**
 * Dossiers. `positions` : position de départ de chaque membre ; `effets(niveau)`
 * renvoie les effets pour le pays joué selon l'issue : 'ambitieux' (accord
 * ambitieux), 'compromis' (déclaration a minima) ou 'echec'.
 * Clés d'effets : relations, influence, credibilite, chocs (opinion),
 * souverainete, modificateurs (exportDurable, facteurEnergie, recettes,
 * potentiel, depense) avec leur durée en trimestres.
 */
export const DOSSIERS_G7 = {
  commerce: {
    nom: 'Commerce et droits de douane',
    court: 'le commerce', // pour les titres de presse
    description: 'Obtenir une baisse des droits de douane américains sur les exportations européennes et une trêve commerciale.',
    pedagogie: 'Depuis 2025, les États-Unis utilisent les droits de douane comme levier de négociation. L\'Allemagne, très exportatrice, et le Canada y sont les plus exposés. Un accord se paie souvent de concessions : achats d\'énergie et d\'armement américains, ouverture agricole.',
    positions: { etatsUnis: -0.6, allemagne: 0.6, france: 0.4, japon: 0.4, royaumeUni: 0.3, italie: 0.4, canada: 0.6, ue: 0.5 },
    effets: (n) => ({
      ambitieux: { modificateurs: [{ type: 'exportDurable', valeur: 0.12, duree: 8 }], relations: { etatsUnis: 6 }, influence: 2, chocs: { entrepreneurs: 3, agriculteurs: 1 }, texte: 'trêve commerciale et baisse des droits de douane : les exportations repartent' },
      compromis: { modificateurs: [{ type: 'exportDurable', valeur: 0.05, duree: 8 }], relations: { etatsUnis: 2 }, influence: 1, texte: 'gel des nouvelles hausses de droits de douane' },
      echec: { modificateurs: [{ type: 'exportDurable', valeur: -0.04, duree: 4 }], relations: { etatsUnis: -3 }, influence: -1, chocs: { entrepreneurs: -2 }, texte: 'pas d\'accord : les droits de douane restent, les exportateurs s\'inquiètent' },
    }[n]),
  },
  ukraine: {
    nom: 'Ukraine : soutien et avoirs russes gelés',
    court: 'l\'Ukraine', // pour les titres de presse
    description: 'Financer l\'Ukraine en mobilisant les avoirs russes gelés plutôt que les budgets nationaux.',
    pedagogie: 'Environ 210 Md€ d\'avoirs de la banque centrale russe sont gelés dans l\'Union, dont la majorité chez Euroclear en Belgique. En décembre 2025, faute d\'accord sur ces avoirs, l\'Union a prêté 90 Md€ à l\'Ukraine par un emprunt commun. Le Royaume-Uni et le Canada poussent à une mobilisation des avoirs ; Washington oscille.',
    positions: { etatsUnis: -0.2, allemagne: 0.5, france: 0.5, japon: 0.4, royaumeUni: 0.9, italie: 0.3, canada: 0.8, ue: 0.6 },
    effets: (n) => ({
      ambitieux: { relations: { ukraine: 10, ue: 5 }, influence: 3, credibilite: 0.02, modificateurs: [{ type: 'depense', poste: 'defense', valeur: -1.5, duree: 8 }], texte: 'les avoirs russes gelés financeront l\'aide : moins de charge pour votre budget' },
      compromis: { relations: { ukraine: 5 }, influence: 1.5, texte: 'soutien réaffirmé et sanctions renforcées sur le pétrole russe' },
      echec: { relations: { ukraine: -3 }, influence: -1, texte: 'divisions affichées sur l\'Ukraine' },
    }[n]),
  },
  energie: {
    nom: 'Énergie : stocks stratégiques et détroit d\'Ormuz',
    court: 'l\'énergie', // pour les titres de presse
    description: 'Libérer des stocks stratégiques de façon coordonnée et sécuriser le détroit d\'Ormuz pour faire baisser les prix.',
    pedagogie: 'Les pays importateurs (Japon, Europe) ont le plus à gagner d\'une action coordonnée ; les producteurs (États-Unis, Canada) moins. Une libération coordonnée de stocks, comme celles de l\'Agence internationale de l\'énergie en 2022, fait baisser les prix pendant quelques mois.',
    positions: { etatsUnis: 0.3, allemagne: 0.7, france: 0.7, japon: 0.9, royaumeUni: 0.5, italie: 0.7, canada: 0.1, ue: 0.8 },
    effets: (n) => ({
      ambitieux: { modificateurs: [{ type: 'facteurEnergie', valeur: 0.88, duree: 6 }], influence: 2, chocs: { salaries: 1, retraites: 1 }, texte: 'libération coordonnée des stocks et escorte navale : les prix de l\'énergie reculent' },
      compromis: { modificateurs: [{ type: 'facteurEnergie', valeur: 0.94, duree: 4 }], influence: 1, texte: 'engagement à libérer des stocks si nécessaire' },
      echec: { influence: -0.5, texte: 'chacun pour soi sur l\'énergie' },
    }[n]),
  },
  fiscalite: {
    nom: 'Taxation des multinationales et du numérique',
    court: 'la taxation des multinationales', // pour les titres de presse
    description: 'Appliquer l\'impôt minimum mondial de 15 % aux grands groupes, y compris américains, et préserver les taxes sur les services numériques.',
    pedagogie: 'L\'accord de l\'OCDE de 2021 prévoit un impôt minimum de 15 % sur les bénéfices des multinationales. En juin 2025, le G7 a accepté que les groupes américains en soient exemptés en échange de l\'abandon d\'une mesure de rétorsion fiscale américaine. Le Canada a renoncé à sa taxe sur le numérique la même année sous la pression de Washington. La France applique depuis 2019 une taxe de 3 % sur certains services numériques.',
    positions: { etatsUnis: -0.9, allemagne: 0.3, france: 0.7, japon: 0.3, royaumeUni: 0.2, italie: 0.4, canada: 0.1, ue: 0.6 },
    effets: (n, ambition) => ({
      ambitieux: { modificateurs: [{ type: 'recettes', valeur: 2, duree: 12 }], influence: 2, chocs: { salaries: 1 }, texte: 'impôt minimum appliqué aux grands groupes, y compris américains' },
      compromis: { modificateurs: [{ type: 'recettes', valeur: 0.8, duree: 12 }], influence: 1, texte: 'engagement à lutter contre l\'évasion fiscale' },
      echec: ambition === 'ambitieux'
        ? { relations: { etatsUnis: -5 }, modificateurs: [{ type: 'exportDurable', valeur: -0.03, duree: 4 }], texte: 'échec, et Washington menace de représailles commerciales' }
        : { texte: 'pas d\'accord sur la fiscalité' },
    }[n]),
  },
  mineraux: {
    nom: 'Minerais critiques et chaînes d\'approvisionnement',
    court: 'les minerais critiques', // pour les titres de presse
    description: 'Réduire la dépendance à la Chine pour le lithium, les terres rares et le graphite : achats groupés, stocks, projets miniers.',
    pedagogie: 'Au sommet de Kananaskis (2025), le G7 a adopté un plan d\'action sur les minerais critiques ; le sujet est revenu à Évian en 2026. C\'est un dossier consensuel : les gains sont modestes mais faciles à obtenir.',
    positions: { etatsUnis: 0.8, allemagne: 0.7, france: 0.7, japon: 0.9, royaumeUni: 0.6, italie: 0.6, canada: 0.9, ue: 0.8 },
    effets: (n) => ({
      ambitieux: { souverainete: 3, modificateurs: [{ type: 'potentiel', valeur: 0.005, duree: 20 }], influence: 1, texte: 'alliance d\'achats et de stocks de minerais critiques' },
      compromis: { souverainete: 1.5, influence: 0.5, texte: 'déclaration sur la diversification des approvisionnements' },
      echec: { texte: 'pas d\'avancée sur les minerais' },
    }[n]),
  },
  ia: {
    nom: 'Intelligence artificielle et protection des mineurs en ligne',
    court: 'l\'intelligence artificielle', // pour les titres de presse
    description: 'Des règles communes pour l\'IA et la protection des enfants sur les réseaux sociaux.',
    pedagogie: 'L\'Europe a adopté l\'AI Act ; les États-Unis privilégient la déréglementation pour soutenir leurs champions. Le Japon porte le « processus d\'Hiroshima » sur l\'IA depuis 2023. La protection des mineurs en ligne a fait l\'objet d\'une déclaration à Évian.',
    positions: { etatsUnis: -0.3, allemagne: 0.5, france: 0.7, japon: 0.6, royaumeUni: 0.3, italie: 0.4, canada: 0.5, ue: 0.8 },
    effets: (n) => ({
      ambitieux: { influence: 2, souverainete: 1.5, modificateurs: [{ type: 'potentiel', valeur: 0.003, duree: 20 }], chocs: { retraites: 1 }, texte: 'charte commune sur l\'IA et la protection des mineurs' },
      compromis: { influence: 1, texte: 'principes non contraignants sur l\'IA' },
      echec: { texte: 'pas d\'accord sur l\'IA' },
    }[n]),
  },
  climat: {
    nom: 'Climat et financement de la transition',
    court: 'le climat', // pour les titres de presse
    description: 'Réaffirmer la sortie des énergies fossiles et financer la transition des pays du Sud.',
    pedagogie: 'Les États-Unis sont sortis de l\'accord de Paris en 2025 : un texte climat ambitieux au G7 suppose de les isoler ou de les faire céder. Les Européens et le Royaume-Uni y tiennent ; le Japon et l\'Italie sont plus prudents.',
    positions: { etatsUnis: -0.9, allemagne: 0.6, france: 0.8, japon: 0.3, royaumeUni: 0.6, italie: 0.3, canada: 0.4, ue: 0.9 },
    effets: (n) => ({
      ambitieux: { influence: 3, relations: { afrique: 5, ue: 3 }, chocs: { jeunes: 2 }, texte: 'engagement commun sur le climat et la finance verte' },
      compromis: { influence: 1.5, relations: { afrique: 2 }, texte: 'déclaration climat a minima' },
      echec: { influence: -1, chocs: { jeunes: -1 }, texte: 'le climat disparaît du communiqué' },
    }[n]),
  },
  afrique: {
    nom: 'Afrique, dette et santé mondiale',
    court: 'l\'Afrique', // pour les titres de presse
    description: 'Restructurer la dette des pays pauvres et financer la santé mondiale (Ebola, vaccins).',
    pedagogie: 'Les coupes dans l\'aide américaine (démantèlement de l\'USAID en 2025) et britannique ont réduit les financements ; l\'Italie porte un « plan Mattei » pour l\'Afrique. À Évian, le G7 a annoncé plus d\'un milliard de dollars contre Ebola. Le coût budgétaire est faible, le gain d\'influence réel.',
    positions: { etatsUnis: -0.4, allemagne: 0.3, france: 0.7, japon: 0.4, royaumeUni: 0, italie: 0.6, canada: 0.4, ue: 0.6 },
    effets: (n) => ({
      ambitieux: { relations: { afrique: 10 }, influence: 3, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 0.8, duree: 12 }], texte: 'allègement de dette et fonds santé : la France en paie sa part' },
      compromis: { relations: { afrique: 5 }, influence: 1.5, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 0.3, duree: 12 }], texte: 'engagements sur la santé mondiale' },
      echec: { relations: { afrique: -3 }, texte: 'promesses non tenues envers l\'Afrique' },
    }[n]),
  },
  chine: {
    nom: 'Surcapacités chinoises et sécurité économique',
    court: 'les surcapacités chinoises', // pour les titres de presse
    description: 'Une réponse commune aux exportations chinoises subventionnées (voitures électriques, acier) et au contrôle des exportations de technologies.',
    pedagogie: 'Washington pousse à un front commun contre Pékin ; l\'Allemagne, dont l\'industrie automobile dépend du marché chinois, freine. Le sommet d\'Évian n\'a pas adopté de déclaration commune sur la Chine. Pékin répond par des représailles ciblées (cognac, porc, produits laitiers en 2024-2025).',
    positions: { etatsUnis: 0.8, allemagne: -0.3, france: 0.2, japon: 0.5, royaumeUni: 0.1, italie: 0.1, canada: 0.6, ue: 0.4 },
    effets: (n) => ({
      ambitieux: { souverainete: 2.5, relations: { chine: -10, etatsUnis: 4 }, chocs: { agriculteurs: -2 }, modificateurs: [{ type: 'exportDurable', valeur: -0.03, duree: 4 }], texte: 'front commun face à la Chine, qui riposte sur les produits agricoles' },
      compromis: { souverainete: 1, relations: { chine: -4 }, texte: 'déclaration sur la sécurité économique' },
      echec: { influence: -0.5, texte: 'désaccord sur la Chine' },
    }[n]),
  },
};

/**
 * Les mêmes dossiers vus de Washington et de Berlin : un président américain ne
 * demande pas la baisse de ses propres droits de douane, il la négocie ; un
 * chancelier craint d'abord pour ses constructeurs automobiles. Seuls les champs
 * qui changent sont écrits (positions des autres membres comprises).
 *
 * Sources : impôt minimum mondial et groupes américains (accord du G7 du 28 juin
 * 2025, confirmé à l'OCDE le 5 janvier 2026)
 * https://www.cfodive.com/news/us-multinationals-get-global-minimum-tax-relief-deal/808801/ ;
 * qui paie les droits de douane américains (Institut de Kiel, janvier 2026 : 96 %
 * à la charge des acheteurs américains) https://idw-online.de/en/news864518 ;
 * réserves sur l'usage des avoirs russes (décembre 2025)
 * https://www.kyivpost.com/post/65874
 */
const VARIANTES_G7 = {
  etatsUnis: {
    commerce: {
      description: 'Proposer une trêve : vos partenaires lèvent leurs représailles, vous renoncez à de nouvelles surtaxes.',
      pedagogie: 'Depuis 2025, Washington se sert des droits de douane comme d\'un levier. Selon l\'Institut de Kiel, les acheteurs américains en paient 96 %, et les agriculteurs subissent les représailles. Une trêve coûte des recettes au Trésor, mais rouvre des marchés à vos exportateurs. Ottawa et Bruxelles, qui gardent des contre-mesures, demandent un geste en échange.',
      positions: { allemagne: 0.35, france: -0.1, japon: 0.3, royaumeUni: 0.3, italie: 0.25, canada: -0.2, ue: 0 },
      effets: (n) => ({
        ambitieux: { modificateurs: [{ type: 'exportDurable', valeur: 0.12, duree: 8 }, { type: 'recettes', valeur: -10, duree: 8 }], relations: { ue: 6, canada: 8, japon: 4, royaumeUni: 3 }, influence: 2, chocs: { entrepreneurs: 3, agriculteurs: 3 }, texte: 'trêve commerciale : vos alliés lèvent leurs représailles, vos exportations repartent et le Trésor perd un peu de droits de douane' },
        compromis: { modificateurs: [{ type: 'exportDurable', valeur: 0.05, duree: 8 }], relations: { ue: 2, canada: 3, japon: 1 }, influence: 1, texte: 'gel des surtaxes et des représailles' },
        echec: { modificateurs: [{ type: 'exportDurable', valeur: -0.04, duree: 4 }], relations: { ue: -3, canada: -4 }, influence: -1, chocs: { agriculteurs: -2 }, texte: 'pas d\'accord : les représailles restent, les agriculteurs s\'inquiètent' },
      }[n]),
    },
    ukraine: {
      description: 'Décider avec vos alliés qui paie la défense de l\'Ukraine : les avoirs russes gelés, presque tous en Europe, ou les budgets nationaux.',
      pedagogie: 'Environ 210 Md€ d\'avoirs de la banque centrale russe sont gelés dans l\'Union européenne, dont la majorité chez Euroclear en Belgique. En décembre 2025, faute d\'accord sur ces avoirs, l\'Union a prêté 90 Md€ à l\'Ukraine par un emprunt commun. Londres et Ottawa poussent à les mobiliser ; Tokyo hésite, Paris et Rome redoutent les suites juridiques, et tous attendent de savoir jusqu\'où Washington reste engagé.',
      positions: { allemagne: 0.5, france: 0.05, japon: -0.1, royaumeUni: 0.7, italie: -0.2, canada: 0.6, ue: 0.1 },
    },
    energie: {
      description: 'Libérer des stocks stratégiques de façon coordonnée et sécuriser le détroit d\'Ormuz pour faire baisser les prix à la pompe.',
      pedagogie: 'Le pétrole a un prix mondial : même premier producteur, votre pays paie son essence plus cher quand Ormuz se ferme. Une libération coordonnée de stocks, comme celles de l\'Agence internationale de l\'énergie en 2022, fait baisser les prix pendant quelques mois. La réserve stratégique américaine est toutefois au plus bas depuis 1982.',
    },
    fiscalite: {
      description: 'Protéger vos groupes : confirmer leur exemption de l\'impôt minimum mondial et obtenir l\'abandon des taxes étrangères sur les services numériques.',
      pedagogie: 'L\'accord de l\'OCDE de 2021 prévoit un impôt minimum de 15 % sur les bénéfices des multinationales. En juin 2025, le G7 a accepté que les groupes américains en soient exemptés, en échange de l\'abandon d\'une mesure de rétorsion fiscale ; plus de 140 pays l\'ont confirmé en janvier 2026. Le Canada a renoncé à sa taxe sur le numérique ; d\'autres alliés, dont la France, gardent la leur.',
      positions: { allemagne: 0, france: -0.5, japon: 0.3, royaumeUni: 0.1, italie: -0.2, canada: 0.1, ue: -0.4 },
      effets: (n, ambition) => ({
        ambitieux: { modificateurs: [{ type: 'recettes', valeur: 4, duree: 12 }], relations: { ue: -2 }, chocs: { entrepreneurs: 2 }, texte: 'les taxes sur le numérique qui visaient vos groupes seront abandonnées' },
        compromis: { modificateurs: [{ type: 'recettes', valeur: 1.5, duree: 12 }], chocs: { entrepreneurs: 1 }, texte: 'l\'exemption des groupes américains est confirmée' },
        echec: ambition === 'ambitieux'
          ? { relations: { ue: -5 }, influence: -0.5, texte: 'échec : les Européens gardent leurs taxes sur le numérique' }
          : { texte: 'pas d\'accord sur la fiscalité' },
      }[n]),
    },
    ia: {
      effets: (n) => ({
        ambitieux: { influence: 2, chocs: { retraites: 1, jeunes: 1, entrepreneurs: -2 }, texte: 'charte commune sur l\'IA et la protection des mineurs, au grand dam de vos géants du numérique' },
        compromis: { influence: 1, texte: 'principes non contraignants sur l\'IA' },
        echec: { texte: 'pas d\'accord sur l\'IA' },
      }[n]),
    },
    climat: {
      description: 'Revenir dans les discussions sur le climat et financer la transition des pays du Sud.',
      pedagogie: 'Les États-Unis ont quitté l\'accord de Paris en janvier 2026. Un engagement commun surprendrait vos alliés, qui l\'espèrent, et une partie de vos électeurs, qui n\'en veulent pas. Les Européens et le Royaume-Uni y tiennent ; le Japon et l\'Italie sont plus prudents.',
      effets: (n) => ({
        ambitieux: { influence: 4, relations: { ue: 6, royaumeUni: 3, afrique: 5 }, chocs: { jeunes: 3, agriculteurs: -2, entrepreneurs: -1 }, texte: 'engagement commun sur le climat : vos alliés saluent le retour de Washington' },
        compromis: { influence: 1.5, relations: { ue: 2, afrique: 2 }, texte: 'déclaration climat a minima' },
        echec: { influence: -1, chocs: { jeunes: -1 }, texte: 'le climat disparaît du communiqué' },
      }[n]),
    },
    afrique: {
      pedagogie: 'Les coupes dans votre aide extérieure (démantèlement de l\'USAID en 2025) et dans celle du Royaume-Uni ont réduit les financements ; l\'Italie porte un « plan Mattei » pour l\'Afrique. À Évian, en 2026, le G7 a annoncé plus d\'un milliard de dollars contre Ebola. Le coût budgétaire est faible, le gain d\'influence réel.',
      effets: (n) => ({
        ambitieux: { relations: { afrique: 10 }, influence: 3, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 4, duree: 12 }], texte: 'allègement de dette et fonds santé : les États-Unis en paient leur part' },
        compromis: { relations: { afrique: 5 }, influence: 1.5, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 1.5, duree: 12 }], texte: 'engagements sur la santé mondiale' },
        echec: { relations: { afrique: -3 }, texte: 'promesses non tenues envers l\'Afrique' },
      }[n]),
    },
    chine: {
      pedagogie: 'Vous cherchez un front commun contre Pékin ; l\'Allemagne, dont l\'industrie automobile dépend du marché chinois, freine. Le sommet d\'Évian n\'a pas adopté de déclaration commune sur la Chine. Pékin répond par des représailles ciblées, sur le soja ou les terres rares.',
      effets: (n) => ({
        ambitieux: { souverainete: 2.5, relations: { chine: -10, japon: 4, canada: 3 }, chocs: { agriculteurs: -2 }, modificateurs: [{ type: 'exportDurable', valeur: -0.03, duree: 4 }], texte: 'front commun face à la Chine, qui riposte sur le soja et les terres rares' },
        compromis: { souverainete: 1, relations: { chine: -4 }, texte: 'déclaration sur la sécurité économique' },
        echec: { influence: -0.5, texte: 'désaccord sur la Chine' },
      }[n]),
    },
  },
  allemagne: {
    afrique: {
      effets: (n) => ({
        ambitieux: { relations: { afrique: 10 }, influence: 3, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 0.8, duree: 12 }], texte: 'allègement de dette et fonds santé : l\'Allemagne en paie sa part' },
        compromis: { relations: { afrique: 5 }, influence: 1.5, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 0.3, duree: 12 }], texte: 'engagements sur la santé mondiale' },
        echec: { relations: { afrique: -3 }, texte: 'promesses non tenues envers l\'Afrique' },
      }[n]),
    },
    chine: {
      pedagogie: 'Washington pousse à un front commun contre Pékin ; vos constructeurs automobiles, qui dépendent du marché chinois, vous demandent de freiner. Le sommet d\'Évian n\'a pas adopté de déclaration commune sur la Chine. Pékin répond par des représailles ciblées (cognac, porc, produits laitiers en 2024-2025).',
      effets: (n) => ({
        ambitieux: { souverainete: 2.5, relations: { chine: -10, etatsUnis: 4 }, chocs: { entrepreneurs: -2 }, modificateurs: [{ type: 'exportDurable', valeur: -0.05, duree: 4 }], texte: 'front commun face à la Chine, qui riposte sur les voitures allemandes' },
        compromis: { souverainete: 1, relations: { chine: -4 }, texte: 'déclaration sur la sécurité économique' },
        echec: { influence: -0.5, texte: 'désaccord sur la Chine' },
      }[n]),
    },
  },
};

/** Dossier tel que le voit le pays joué. */
export const dossierG7 = (id, pays) => (VARIANTES_G7[pays]?.[id] ? { ...DOSSIERS_G7[id], ...VARIANTES_G7[pays][id] } : DOSSIERS_G7[id]);

/** Concessions ouvertes au pays joué. */
export const concessionsG7 = (pays) => Object.entries(CONCESSIONS_G7).filter(([, c]) => !c.pays || c.pays.includes(pays));

const EUROPE = ['france', 'allemagne'], US = ['etatsUnis'];

/**
 * Concessions que le pays joué peut mettre sur la table : elles rapprochent
 * certains membres (bonus d'acceptation sur tous les dossiers) contre un coût.
 */
export const CONCESSIONS_G7 = {
  gnl: {
    nom: 'Acheter du GNL et des armes américains',
    description: 'Contrats d\'achat de gaz naturel liquéfié et d\'équipements militaires américains.',
    pays: EUROPE,
    bonus: { etatsUnis: 0.45 },
    cout: { relations: { ue: -3 }, souverainete: -1.5, emissionsTexte: true },
    texte: 'achats de GNL et d\'armement américains (souveraineté et relations européennes en baisse)',
  },
  numerique: {
    nom: 'Suspendre la taxe sur les services numériques',
    description: 'La taxe française de 3 % sur certains services numériques, qui vise surtout les géants américains (de l\'ordre de 0,8 Md€ par an, à vérifier).',
    bonus: { etatsUnis: 0.55 },
    pays: ['france'],
    cout: { modificateurs: [{ type: 'recettes', valeur: -0.8, duree: 12 }], chocs: { salaries: -1 } },
    texte: 'taxe sur les services numériques suspendue (−0,8 Md€ par an)',
  },
  ukraine: {
    nom: 'Augmenter l\'aide militaire à l\'Ukraine (+3 Md€)',
    description: 'Un geste attendu à Londres, à Ottawa et à Bruxelles.',
    pays: EUROPE,
    bonus: { royaumeUni: 0.35, canada: 0.35, allemagne: 0.25, ue: 0.3 },
    cout: { modificateurs: [{ type: 'depense', poste: 'defense', valeur: 3, duree: 4 }], relations: { ukraine: 5 } },
    texte: 'aide militaire supplémentaire de 3 Md€ à l\'Ukraine',
  },
  chine: {
    nom: 'S\'aligner sur la fermeté américaine face à la Chine',
    description: 'Contrôles des exportations de technologies et filtrage des investissements chinois.',
    pays: EUROPE,
    bonus: { etatsUnis: 0.35, japon: 0.3, allemagne: -0.15 },
    cout: { relations: { chine: -10 }, chocs: { agriculteurs: -1 } },
    texte: 'alignement sur Washington face à Pékin (relations avec la Chine dégradées)',
  },
  agriculture: {
    nom: 'Ouvrir le marché agricole (bœuf, éthanol)',
    description: 'Des quotas d\'importation supplémentaires pour les produits agricoles américains et canadiens.',
    pays: EUROPE,
    bonus: { etatsUnis: 0.35, canada: 0.35 },
    cout: { chocs: { agriculteurs: -6 }, grief: { agriculteurs: 4 } },
    texte: 'quotas agricoles ouverts aux Américains et aux Canadiens (colère des agriculteurs)',
  },
  // --- Ce que seul un président américain peut offrir (montants : hypothèses de jeu) ---
  surtaxes: {
    nom: 'Suspendre un an les surtaxes sur l\'acier et les voitures des alliés',
    description: 'Le geste que Tokyo, Berlin et Ottawa attendent le plus. Le Trésor y perd environ 20 Md$, et les sidérurgistes protestent.',
    bonus: { allemagne: 0.45, japon: 0.45, canada: 0.45, italie: 0.3, royaumeUni: 0.2, france: 0.2, ue: 0.4 },
    pays: US,
    cout: { modificateurs: [{ type: 'recettes', valeur: -20, duree: 4 }], relations: { ue: 4, canada: 5, japon: 4 }, chocs: { salaries: -2 } },
    texte: 'surtaxes sur l\'acier et les voitures des alliés suspendues un an (−20 Md$ de recettes)',
  },
  armes_ukraine: {
    nom: 'Donner de nouveau des armes à l\'Ukraine (10 Md$)',
    description: 'Depuis l\'été 2025, Washington vend ses armes aux Européens, qui les livrent à Kiev. Le retour aux dons rassurerait tous les alliés.',
    bonus: { royaumeUni: 0.35, canada: 0.3, allemagne: 0.35, france: 0.3, italie: 0.15, ue: 0.35 },
    pays: US,
    cout: { modificateurs: [{ type: 'depense', poste: 'defense', valeur: 10, duree: 4 }], relations: { ukraine: 8 }, chocs: { agriculteurs: -1 } },
    texte: 'dons d\'armes à l\'Ukraine pour 10 Md$',
  },
  troupes_europe: {
    nom: 'Garantir la présence militaire américaine en Europe',
    description: 'S\'engager à ne pas retirer de soldats avant trois ans et réaffirmer l\'article 5 du traité de l\'Atlantique nord.',
    bonus: { allemagne: 0.35, italie: 0.25, royaumeUni: 0.25, canada: 0.2, france: 0.15, ue: 0.3 },
    pays: US,
    cout: { modificateurs: [{ type: 'depense', poste: 'defense', valeur: 4, duree: 12 }], relations: { ue: 3, royaumeUni: 2 } },
    texte: 'présence militaire en Europe garantie trois ans (4 Md$ par an)',
  },
  gaz_allies: {
    nom: 'Réserver du gaz naturel liquéfié aux alliés',
    description: 'Des volumes garantis, à prix stable, même en cas de pénurie. Plus le pays exporte, plus le gaz y renchérit un peu.',
    bonus: { japon: 0.35, italie: 0.35, allemagne: 0.3, ue: 0.25, france: 0.15, royaumeUni: 0.15 },
    pays: US,
    cout: { modificateurs: [{ type: 'facteurEnergie', valeur: 1.01, duree: 8 }], chocs: { salaries: -1, entrepreneurs: 1 } },
    texte: 'gaz naturel liquéfié réservé aux alliés à prix stable',
  },
};
