/**
 * Contrôle de constitutionnalité des réformes.
 *
 * En France, une loi contestée est presque toujours déférée au Conseil
 * constitutionnel (60 députés ou 60 sénateurs suffisent), qui peut la censurer
 * en tout ou en partie avant sa promulgation. Une loi adoptée par référendum
 * échappe à ce contrôle (décision n° 62-20 DC du 6 novembre 1962), de même
 * qu'une révision de la Constitution.
 *
 * `risque` : probabilité de censure dans le jeu (hypothèse), selon la
 * jurisprudence connue. `type` : 'totale' (la réforme ne s'applique pas) ou
 * 'partielle' (des dispositions tombent : effets réduits d'environ 40 %).
 * Les précédents cités sont réels ; les probabilités sont des estimations de jeu.
 */

export const JURIDICTIONS = {
  france: 'Conseil constitutionnel',
  allemagne: 'Cour constitutionnelle fédérale (Karlsruhe)',
  etatsUnis: 'Cour suprême',
};

export const RISQUES_CONSTITUTIONNELS = {
  taxe_hauts_patrimoines: {
    france: {
      risque: 0.4, type: 'totale',
      motif: 'Caractère confiscatoire et égalité devant les charges publiques (article 13 de la Déclaration de 1789), surtout si les biens professionnels sont taxés.',
      precedent: 'En décembre 2012, le Conseil a censuré la taxe à 75 % sur les très hauts revenus (décision n° 2012-662 DC).',
    },
    allemagne: {
      risque: 0.35, type: 'totale',
      motif: 'Égalité devant l\'impôt : les biens doivent être évalués de façon homogène (immobilier, entreprises, placements).',
      precedent: 'En 1995, la Cour constitutionnelle fédérale a jugé l\'impôt sur la fortune contraire à la Loi fondamentale tel qu\'il était appliqué ; il n\'est plus prélevé depuis 1997.',
    },
    etatsUnis: {
      risque: 0.5, type: 'totale',
      motif: 'Un impôt fédéral « direct » doit être réparti entre les États selon leur population (article I de la Constitution), sauf s\'il porte sur un revenu (16e amendement). Une plus-value que l\'on n\'a pas encaissée est-elle un revenu ?',
      precedent: 'En 2024 (Moore v. United States), la Cour suprême a validé un impôt voisin sans répondre à la question ; à lire leurs opinions, quatre juges y sont hostiles.',
    },
  },
  ifi: {
    france: {
      options: { isf: 0.15 }, type: 'partielle',
      motif: 'Sans plafonnement en fonction des revenus, un impôt sur la fortune peut devenir confiscatoire.',
      precedent: 'Le Conseil a plusieurs fois rappelé cette exigence de plafonnement lors des réformes de l\'ISF (notamment en 2012).',
    },
  },
  oqtf: {
    france: {
      options: { retention: 0.35 }, type: 'partielle',
      motif: 'Liberté individuelle (article 66 de la Constitution) : la privation de liberté doit rester strictement nécessaire et proportionnée.',
      precedent: 'Le 7 août 2025, le Conseil a censuré l\'allongement à 180 ou 210 jours de la rétention de certains étrangers jugés dangereux (décision n° 2025-895 DC). Une nouvelle loi, mieux encadrée, a ensuite été validée sous réserves.',
    },
  },
  immigration_travail: {
    france: {
      options: { durcir: 0.35 }, type: 'partielle',
      motif: 'Droit de mener une vie familiale normale, égalité, et « cavaliers » (articles sans lien avec le texte initial).',
      precedent: 'En janvier 2024, le Conseil a censuré 35 des 86 articles de la loi immigration, dont 32 comme cavaliers législatifs.',
    },
  },
  polices_municipales: {
    france: {
      risque: 0.35, type: 'partielle',
      motif: 'Les missions de police judiciaire doivent rester sous la direction et le contrôle de l\'autorité judiciaire (article 66).',
      precedent: 'Le 20 mai 2021, le Conseil a censuré l\'élargissement expérimental des pouvoirs de police judiciaire des polices municipales prévu par la loi « sécurité globale » (décision n° 2021-817 DC).',
    },
  },
  peines_planchers: {
    france: {
      risque: 0.2, type: 'partielle',
      motif: 'Individualisation des peines (article 8 de la Déclaration de 1789) : le juge doit pouvoir y déroger.',
      precedent: 'En 2007, le Conseil a validé les peines planchers parce que le juge pouvait y déroger par une décision motivée (décision n° 2007-554 DC).',
    },
  },
  narcotrafic: {
    france: {
      options: { offensive: 0.3 }, type: 'partielle',
      motif: 'Droits de la défense et respect de la vie privée (techniques d\'enquête, régimes de détention).',
      precedent: 'Les lois pénales et de procédure pénale sont fréquemment censurées en partie.',
    },
  },
  lfi_ultra_riches: {
    france: {
      options: { annonce: 0.35, prudent: 0.35 }, type: 'partielle',
      motif: 'Taxe Zucman : caractère confiscatoire et égalité devant les charges publiques (article 13 de la Déclaration de 1789), surtout si les biens professionnels sont taxés ; la réforme des successions est moins exposée.',
      precedent: 'En décembre 2012, le Conseil a censuré la taxe à 75 % sur les très hauts revenus (décision n° 2012-662 DC).',
    },
  },
  lfi_fiscalite_2017: {
    france: {
      options: { annonce: 0.15, prudent: 0.15 }, type: 'partielle',
      motif: 'Un impôt sur la fortune renforcé, sans plafonnement en fonction des revenus, peut devenir confiscatoire.',
      precedent: 'Le Conseil a plusieurs fois rappelé cette exigence de plafonnement lors des réformes de l\'ISF (notamment en 2012).',
    },
  },
  lfi_grandes_entreprises: {
    france: {
      options: { annonce: 0.2, prudent: 0.2 }, type: 'partielle',
      motif: 'Égalité devant l\'impôt : une taxe sur les multinationales assise sur leur activité mondiale doit reposer sur des critères objectifs et rationnels.',
      precedent: 'En octobre 2017, le Conseil a censuré la contribution de 3 % sur les dividendes (décision n° 2017-660 QPC) : son remboursement a coûté environ 10 Md€ à l\'État.',
    },
  },
  investissement_sans_impot: {
    france: {
      options: { cac40: 0.5, toutes: 0.3, conditionne: 0.05 }, type: 'partielle',
      motif: 'Égalité devant l\'impôt (article 13 de la Déclaration de 1789) : exonérer d\'impôt sur le revenu certains salariés selon leur employeur, ou réserver un avantage fiscal aux quarante plus grandes sociétés cotées, doit reposer sur des critères objectifs et rationnels en rapport avec le but poursuivi.',
      precedent: 'Le Conseil admet des avantages fiscaux ciblés au service de l\'investissement ou de l\'emploi s\'ils reposent sur des critères objectifs ; il a censuré des dispositifs jugés disproportionnés ou créant une rupture d\'égalité, comme la contribution de 3 % sur les dividendes (2017).',
    },
  },
  taxe_entree_touristes: {
    france: {
      options: { tous: 0.1, hors_ue: 0.05, hors_ue_numerique: 0.05 }, type: 'partielle',
      motif: 'Égalité devant l\'impôt : une taxe réservée aux visiteurs étrangers doit être justifiée par une différence de situation (coût de l\'accueil, usage des services publics) ; la libre circulation relève, elle, du droit européen.',
      precedent: 'Les taxes de séjour et les taxes sur les billets d\'avion (taxe de solidarité, depuis 2006) ont été admises.',
    },
  },
  blocage_prix: {
    france: {
      options: { blocage: 0.3, carburant: 0.15 }, type: 'partielle',
      motif: 'Liberté d\'entreprendre (article 4 de la Déclaration de 1789) : un blocage général et durable des prix serait disproportionné.',
      precedent: 'Le Conseil admet des encadrements de prix limités et justifiés par l\'intérêt général ; un blocage général n\'a jamais été jugé.',
    },
  },
  encadrement_loyers: {
    france: {
      risque: 0.15, type: 'partielle',
      motif: 'Droit de propriété et liberté contractuelle des bailleurs.',
      precedent: 'En 2014, le Conseil a validé l\'encadrement des loyers de la loi ALUR, en censurant certaines de ses modalités.',
    },
  },
  ame: {
    france: {
      options: { urgence: 0.15 }, type: 'partielle',
      motif: 'Droit à la protection de la santé (alinéa 11 du Préambule de 1946) : les soins urgents doivent rester garantis.',
      precedent: 'Jamais tranché à ce jour.',
    },
  },
  autoroutes: {
    france: {
      options: { racheter: 0.25 }, type: 'partielle',
      motif: 'Droit de propriété (article 17 de la Déclaration de 1789) : l\'indemnisation des sociétés concessionnaires doit être juste.',
      precedent: 'En janvier 1982, le Conseil a validé le principe des nationalisations mais censuré le mode d\'indemnisation des actionnaires (décision n° 81-132 DC).',
    },
  },
  zones_industrielles_strategiques: {
    france: {
      options: { zones_franches: 0.1, credit_impot: 0.05, cles_en_main: 0.02 }, type: 'partielle',
      motif: 'Égalité devant l\'impôt (article 13 de la Déclaration de 1789) : exonérer les seules usines nouvelles de certaines zones doit reposer sur des critères objectifs et rationnels en rapport avec l\'objectif (industrie, aménagement du territoire).',
      precedent: 'Le Conseil admet des avantages fiscaux liés au territoire (zones franches urbaines, zones de revitalisation rurale) lorsque leurs critères sont objectifs ; il censure les avantages disproportionnés.',
    },
  },
  baisse_charges_salaires: {
    france: {
      options: { salariales: 0.05 }, type: 'partielle',
      motif: 'Égalité entre assurés sociaux : des cotisations salariales réduites pour certains seulement, qui ouvrent les mêmes droits à la retraite, créent une différence de traitement. Une baisse uniforme pour tous les salariés pose peu de difficulté.',
      precedent: 'En août 2014, le Conseil a censuré la baisse des cotisations salariales réservée aux bas salaires du pacte de responsabilité (décision n° 2014-698 DC).',
    },
  },
  delais_investissements: {
    france: {
      options: { silence_accord: 0.45, contentieux: 0.15, six_mois: 0.05 }, type: 'partielle',
      motif: 'Charte de l\'environnement (article 7 : droit de participer aux décisions ayant une incidence sur l\'environnement) pour une autorisation réputée accordée sans décision ; droit à un recours effectif (article 16 de la Déclaration de 1789) pour des recours raccourcis.',
      precedent: 'En octobre 2011, le Conseil a censuré des procédures d\'autorisation qui ne garantissaient pas la participation du public (décisions n° 2011-183/184 QPC) ; en revanche, le double degré de juridiction n\'a pas en lui-même valeur constitutionnelle, et des recours en premier et dernier ressort existent déjà pour l\'éolien en mer.',
    },
  },
  contribution_ue: {
    france: {
      options: { retenue: 0.2 }, type: 'partielle',
      motif: 'Sincérité de la loi de finances (article 32 de la loi organique de 2001) : inscrire une contribution européenne inférieure à ce que la France doit en vertu de la décision sur les ressources propres, qu\'elle a ratifiée, revient à sous-évaluer sciemment une charge de l\'État. La participation à l\'Union est en outre une exigence constitutionnelle (article 88-1).',
      precedent: 'Le Conseil ne censure une loi de finances pour insincérité qu\'en cas d\'intention de fausser les grandes lignes de l\'équilibre ; en juin 2004, il a jugé que respecter les obligations européennes découle de l\'article 88-1 (décision n° 2004-496 DC).',
    },
  },
  taxe_malbouffe: {
    france: {
      options: { origine: 0.55, marques: 0.7, nutriments: 0.05 }, type: 'totale',
      motif: 'Égalité devant l\'impôt (articles 6 et 13 de la Déclaration de 1789) : le critère de taxation doit être objectif et rationnel au regard du but poursuivi. Pour une taxe de santé publique, l\'origine des produits ou la nationalité des actionnaires du fabricant n\'a pas de rapport avec la nocivité des aliments.',
      precedent: 'En septembre 2014, le Conseil a censuré la taxe réservée aux boissons « dites énergisantes », parce que des boissons contenant autant de caféine n\'étaient pas taxées (décision n° 2014-417 QPC).',
    },
  },
  retraite_mixte_68: {
    france: {
      options: { rapide: 0.12, autofinance: 0.1, jeunes: 0.1 }, type: 'partielle',
      motif: 'Le onzième alinéa du Préambule de 1946 garantit à tous la sécurité matérielle dans la vieillesse : le législateur peut modifier l\'âge et le financement des retraites, mais doit préserver les droits en cours d\'acquisition et l\'égalité entre assurés. Les mesures annexes sans lien direct avec le texte sont souvent censurées.',
      precedent: 'Le Conseil a validé le report de l\'âge à 62 ans (décision n° 2010-617 DC) puis à 64 ans (décision n° 2023-849 DC du 14 avril 2023), en censurant six dispositions, dont l\'index et le contrat de travail des seniors.',
    },
  },
  baisse_pensions_1700: {
    france: {
      options: { baisse5: 0.15, baisse7: 0.2, baisse10: 0.28 }, type: 'partielle',
      motif: 'Le onzième alinéa du Préambule de 1946 garantit aux personnes âgées des « moyens convenables d\'existence », et l\'article 16 de la Déclaration de 1789 protège les situations légalement acquises : une baisse durable de pensions déjà versées doit répondre à un motif d\'intérêt général suffisant et rester proportionnée. Les pensions complémentaires Agirc-Arrco relèvent des partenaires sociaux et sortent du champ d\'une loi de financement de la Sécurité sociale, limitée aux régimes de base : cette partie de la baisse est la plus exposée. Le seuil de 1 700 € et la clause anti-effet de seuil limitent le risque d\'atteinte à l\'égalité.',
      precedent: 'Le Conseil n\'a jamais eu à juger une baisse des pensions en euros. La loi de financement rectificative de 2014, qui gelait pendant un an les pensions de base au-dessus de 1 200 €, a été promulguée après la décision n° 2014-698 DC, qui en censurait d\'autres articles ; en décembre 2017, le Conseil a validé la hausse de la CSG des retraités (décision n° 2017-756 DC). À l\'étranger, des baisses de pensions ont été censurées en Lettonie (2009), en Roumanie (2010), au Portugal (2013) et en Grèce (2015).',
    },
  },
  heures_sup_100: {
    france: {
      options: { net_total: 0.1, zero_charges: 0.08 }, type: 'partielle',
      motif: 'Égalité devant les charges publiques (article 13 de la Déclaration de 1789) : la CSG frappe tous les revenus d\'activité ; en exonérer les seules heures supplémentaires, quel que soit le revenu du foyer, crée une différence de traitement entre salariés qui gagnent autant.',
      precedent: 'En décembre 2000, le Conseil a censuré une réduction de CSG sur les bas salaires qui ignorait les autres revenus du foyer (décision n° 2000-437 DC) ; en août 2007, il a en revanche validé l\'exonération d\'impôt et de cotisations des heures supplémentaires de la loi TEPA (décision n° 2007-555 DC).',
    },
  },
};
