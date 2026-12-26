/**
 * Réformes communes : textes propres aux États-Unis et à l'Allemagne.
 *
 * Quatorze réformes existent dans les trois pays (« pays: 'tous' », et la TVA
 * sociale en France et en Allemagne). Leur mécanique est la même partout, avec
 * des montants par pays dans reformes.js ; seuls les mots changent ici : le nom,
 * le résumé, l'explication, les sources, le chiffrage et le nom des options.
 * Un président américain ne lit donc plus « proposition du PLF 2027 ».
 *
 * Règles :
 * - aucun effet, aucun identifiant : une option absente d'ici garde son nom commun ;
 * - les montants annoncés sont ceux du modèle (« simulation du jeu ») ou d'une
 *   source citée, jamais un mélange des deux sans le dire ;
 * - faits vérifiés en décembre 2026.
 *
 * Utilisé par trouverReforme(id, pays) et reformesDisponibles(e) (src/engine/reformes.js).
 */

export const TEXTES_PAR_PAYS = {
  // ======================================================================
  // ÉTATS-UNIS
  // ======================================================================
  etatsUnis: {
    gel_point_indice: {
      nom: 'Geler les salaires des agents fédéraux',
      resume: 'Aucune hausse du barème « General Schedule » pendant deux ans, pour environ deux millions d\'agents civils.',
      pedagogie: 'Si le Congrès ne fixe pas la hausse annuelle, c\'est le président qui la décide. Pour 2027, un gel est déjà proposé, avec une exception pour les forces de l\'ordre. Le précédent date de 2011 : le Congrès avait gelé les barèmes pour deux ans, à la demande d\'un président démocrate, puis prolongé le gel jusqu\'à la fin de 2013. Pendant que les prix montent, la dépense baisse en termes réels. Mais l\'État fédéral recrute plus difficilement les métiers que le privé paie mieux : ingénieurs, médecins, informaticiens.',
      sources: [
        { texte: 'Plan de rémunération pour 2027 transmis au Congrès', url: 'https://www.govinfo.gov/content/pkg/CDOC-119hdoc189/pdf/CDOC-119hdoc189.pdf' },
        { texte: 'OPM : le gel de 2011-2012', url: 'https://chcoc.gov/sites/default/files/freeze-pay-adjustments-federal-civilian-employees_508.pdf' },
        { texte: 'OPM : le gel prolongé jusqu\'à la fin de 2013', url: 'https://chcoc.gov/sites/default/files/continued-freeze-pay-adjustments-federal-civilian-employees_508.pdf' },
      ],
      chiffrage: 'Environ 0,8 × l\'inflation × la masse salariale fédérale, chaque année de gel : 4 Md$ la première année, 10 à 12 Md$ par an ensuite (simulation du jeu).',
      options: { deux_ans: { nom: 'Gel pendant deux ans' } },
    },
    gel_prestations: {
      nom: 'Geler les aides sociales une année',
      resume: 'Pas de revalorisation pendant un an de l\'aide alimentaire (SNAP), de l\'allocation aux personnes âgées ou handicapées pauvres (SSI) et des crédits d\'impôt familiaux. La Social Security n\'est pas concernée.',
      pedagogie: 'Aux États-Unis, beaucoup de prestations suivent les prix automatiquement : +3,6 % en janvier 2027 pour les pensions de la Social Security et pour le SSI ; chaque automne, l\'aide alimentaire suit le prix d\'un panier de courses type. Il faut donc une loi pour les geler. L\'économie est rapide, mais elle vient entièrement de ménages modestes qui dépensent presque tout leur revenu : la consommation recule aussi.',
      sources: [
        { texte: 'Social Security : revalorisation de janvier 2027', url: 'https://www.ssa.gov/news/en/mip/2026-10-01-f.html' },
      ],
      chiffrage: 'Environ 10 Md$ la première année, 15 à 17 Md$ par an ensuite (simulation du jeu).',
      options: { un_an: { nom: 'Gel pendant un an' } },
    },
    gel_bareme: {
      nom: 'Ne pas indexer le barème de l\'impôt sur le revenu',
      resume: 'Un impôt « invisible » (« bracket creep ») : quand les salaires suivent les prix mais pas les tranches, une plus grande part du revenu est imposée aux taux élevés.',
      pedagogie: 'Le barème fédéral suit les prix depuis 1985. Depuis 2018, il suit l\'indice « chaîné », qui monte d\'environ 0,25 point de moins par an que l\'indice habituel. Ce petit écart suffit à montrer l\'enjeu : en 2016, le Congrès chiffrait ce changement d\'indice à 3 Md$ la première année et à 32 Md$ par an au bout de dix ans, quand l\'écart cumulé atteint 2,5 %. Un gel complet avec 3,7 % d\'inflation va plus loin en une seule fois, et rien ne le rattrape ensuite.',
      sources: [
        { texte: 'CBO, 2016 : indexer le barème sur un autre indice des prix', url: 'https://www.cbo.gov/budget-options/2016/52250' },
        { texte: 'Brookings : l\'indice des prix « chaîné » expliqué', url: 'https://www.brookings.edu/articles/the-hutchins-center-explains-the-chained-cpi' },
      ],
      chiffrage: 'Environ 0,5 × l\'inflation × le rendement de l\'impôt sur le revenu : de l\'ordre de 50 Md$ par an, durablement (calé sur l\'estimation du CBO de 2016).',
      options: { un_an: { nom: 'Barème gelé pendant un an' } },
    },
    non_remplacement: {
      nom: 'Réduire les effectifs fédéraux : un départ sur trois non remplacé',
      resume: 'Moins d\'agents fédéraux d\'année en année, sans licenciement : deux départs à la retraite sur trois seulement sont remplacés.',
      pedagogie: 'L\'administration civile compte environ 2,02 millions d\'agents en octobre 2026, 259 000 de moins qu\'en janvier 2025, après des licenciements, des départs volontaires et un décret limitant les embauches à une pour quatre départs. La règle proposée ici est plus lente et plus prévisible. À retenir : les agents civils ne pèsent qu\'environ 4 % du budget fédéral. L\'essentiel va aux pensions, à la santé, à la défense et aux intérêts de la dette : réduire les effectifs ne suffit pas à réduire le déficit.',
      sources: [
        { texte: 'Effectifs fédéraux, octobre 2026', url: 'https://diyfinance.app/guides/federal-hiring-numbers/' },
        { texte: 'Décret 14210 : une embauche pour quatre départs', url: 'https://www.presidency.ucsb.edu/documents/executive-order-14210-implementing-the-presidents-department-government-efficiency' },
      ],
      chiffrage: 'Environ 0,6 % de la masse salariale fédérale de moins chaque année : 2 Md$ la première année, 7 Md$ par an au bout de trois ans (simulation du jeu).',
      options: { oui: { nom: 'Un départ sur trois non remplacé' } },
    },
    taxe_hauts_patrimoines: {
      nom: 'Impôt minimum sur les très grandes fortunes',
      resume: 'Au moins 25 % d\'impôt sur le revenu, plus-values latentes comprises, pour les ménages qui possèdent plus de 100 M$.',
      pedagogie: 'Quand une action monte, son propriétaire s\'enrichit, mais il n\'est imposé que s\'il la vend. Un milliardaire peut donc payer peu d\'impôt au regard de son enrichissement. D\'où cette proposition du budget 2025 de l\'administration Biden, jamais votée : un minimum calculé sur l\'enrichissement de l\'année. Les démocrates de la commission du budget de la Chambre en attendaient 503 Md$ en dix ans. Deux difficultés : évaluer des entreprises qui ne sont pas cotées en Bourse, et convaincre la Cour suprême qu\'un gain non encaissé est un revenu.',
      sources: [
        { texte: 'Démocrates de la commission du budget : le volet fiscal du budget 2025', url: 'https://democrats-budget.house.gov/resources/fact-sheets/president-bidens-2025-budget-tax-fairness-and-fiscal-responsibility' },
        { texte: 'Tax Foundation : les propositions fiscales du budget 2025', url: 'https://taxfoundation.org/research/all/federal/biden-budget-2025-tax-proposals/' },
        { texte: 'Tax Policy Center : la décision Moore et ses suites', url: 'https://taxpolicycenter.org/taxvox/congress-wins-battle-its-taxing-authority-more-challenges-are-horizon' },
      ],
      chiffrage: 'Fourchette d\'hypothèses du jeu, tirée au sort à l\'adoption : 16 à 64 Md$ par an, en érosion de 3 % par trimestre (optimisation, évaluations contestées).',
      options: { oui: { nom: 'Impôt minimum de 25 % au-delà de 100 M$ de patrimoine' } },
    },
    rabot_niches: {
      nom: 'Limiter les niches fiscales',
      resume: 'Réduire les avantages tirés des déductions, exonérations et crédits d\'impôt fédéraux.',
      pedagogie: 'Ces « tax expenditures » représentent environ 2 300 Md$ en 2026, l\'équivalent de près d\'un tiers des dépenses fédérales. Les plus grosses profitent à beaucoup d\'électeurs : assurance santé payée par l\'employeur, épargne retraite, taux réduit sur les plus-values. Voilà pourquoi les rabots votés restent partiels. Le grand précédent, la réforme de 1986, avait supprimé des niches en échange d\'une forte baisse des taux, avec les voix des deux partis.',
      sources: [
        { texte: 'CRFB : 2 300 Md$ de niches en 2026', url: 'https://www.crfb.org/blogs/jct-projects-tax-expenditures-will-be-23t-2026' },
      ],
      chiffrage: 'Hypothèse de jeu : 60 Md$ par an à partir de la deuxième année, moins de 3 % du total des niches.',
      options: { oui: { nom: 'Plafonner les avantages fiscaux (60 Md$ par an)' } },
    },
    plan_antifraude: {
      nom: 'Redonner des contrôleurs au fisc (IRS)',
      resume: 'Recruter des vérificateurs et croiser les données pour réduire l\'écart entre l\'impôt dû et l\'impôt payé.',
      pedagogie: 'Cet écart (« tax gap ») atteint 606 Md$ par an selon la dernière projection de l\'IRS. En 2022, le Congrès avait accordé 80 Md$ sur dix ans au fisc ; le Bureau du budget du Congrès en attendait environ 180 Md$ de recettes. Une partie de ces crédits a été reprise depuis, et les effectifs sont passés de 103 000 à 74 000 agents. Un contrôleur rapporte plus qu\'il ne coûte, mais lentement : il faut le recruter, le former, puis mener des contrôles qui durent des années.',
      sources: [
        { texte: 'IRS : l\'écart fiscal', url: 'https://www.irs.gov/pub/irs-pdf/p5316.pdf' },
        { texte: 'CBO, 2022 : recettes attendues des crédits de l\'IRS', url: 'https://www.cbo.gov/system/files/2022-08/58390-IRS.pdf' },
        { texte: 'NPR, septembre 2026 : moins d\'agents, plus d\'impôts non recouvrés', url: 'https://www.delawarepublic.org/npr-headlines/2026-09-02/the-irs-slashed-its-staff-one-result-more-taxes-going-uncollected' },
      ],
      chiffrage: 'Hypothèse de jeu : jusqu\'à 24 Md$ par an après deux ans, pour 2,4 Md$ de coût.',
      options: { oui: { nom: 'Recruter des vérificateurs et croiser les fichiers' } },
    },
    privatisations: {
      nom: 'Céder des participations de l\'État fédéral',
      resume: 'Vendre des actions détenues par le Trésor pour rembourser de la dette.',
      pedagogie: 'L\'État fédéral possède peu d\'entreprises. Mais il a pris près de 10 % du fabricant de puces Intel en 2025, et il tient sous tutelle depuis 2008 les deux géants du crédit immobilier, Fannie Mae et Freddie Mac. Vendre fait baisser la dette d\'un coup et prive l\'État des revenus futurs : l\'opération n\'est bonne à long terme que si les actions rapportent moins que ne coûte la dette. L\'ordre de grandeur remet la mesure à sa place : 10 Md$, c\'est environ 0,03 % de la dette fédérale.',
      sources: [
        { texte: 'Participations de l\'État fédéral dans des entreprises (2025)', url: 'https://truthonthemarket.com/2025/09/25/intel-and-us-government-investments-in-american-companies/' },
        { texte: 'Fannie Mae et Freddie Mac : vers une mise en Bourse ?', url: 'https://www.inman.com/2025/10/30/fannie-and-freddie-build-net-worths-for-planned-q2-2025-public-offering/' },
      ],
      chiffrage: '10 Md$ de dette en moins, environ 0,45 Md$ de revenus perdus chaque année (hypothèse).',
      options: { dix: { nom: 'Céder 10 Md$ de participations' } },
    },
    bouclier_energie: {
      nom: 'Protéger les ménages contre la facture d\'énergie',
      resume: 'La guerre en Iran a renchéri l\'essence, le fioul et l\'électricité. Faut-il aider tout le monde, ou les plus modestes ?',
      pedagogie: 'Une aide ciblée existe déjà, le LIHEAP : un peu plus de 4 Md$ en 2026, pour près de six millions de foyers. Le chèque proposé ici la renforce. L\'autre idée qui revient à chaque crise, suspendre la taxe fédérale sur l\'essence (18,4 cents par gallon, inchangée depuis 1993), aide tous les automobilistes, même aisés : environ 17 Md$ pour cinq mois. À savoir : les États-Unis sont le premier producteur mondial de pétrole et de gaz. Quand les prix montent, les ménages perdent à la pompe ce que les producteurs gagnent à l\'exportation : la question est de savoir qui paie, plus que le coût pour le pays.',
      sources: [
        { texte: 'Sénat : 4 Md$ pour le LIHEAP en 2026', url: 'https://www.reed.senate.gov/news/releases/power-to-the-people-rebuking-trump-appropriators-include-over-4-billion-for-liheap' },
        { texte: 'CRS : suspendre la taxe fédérale sur l\'essence', url: 'https://www.congress.gov/crs-product/R48948' },
        { texte: 'Tax Foundation : ce que coûte cette suspension', url: 'https://taxfoundation.org/blog/suspending-gas-tax/' },
      ],
      chiffrage: 'Le coût suit le prix mondial de l\'énergie. Au niveau de décembre 2026 : environ 45 Md$ par an pour l\'aide générale, 11 Md$ pour le chèque ciblé ; deux à trois fois moins si les prix retombent (modèle).',
      options: {
        cheque_cible: { nom: 'Chèque énergie pour les 30 % de ménages les plus modestes', description: 'Un LIHEAP renforcé. Sans effet sur l\'inflation mesurée.' },
        bouclier_general: { nom: 'Prendre en charge la moitié de la hausse pour tous les ménages', description: 'Limite l\'inflation, mais coûte cher et profite aussi aux gros consommateurs.' },
      },
    },
    taxe_superprofits: {
      nom: 'Taxe sur les profits exceptionnels des pétroliers',
      resume: 'Taxer une partie des gains liés à la flambée des prix pour financer l\'aide aux ménages.',
      pedagogie: 'Le Congrès l\'a déjà fait. La taxe de 1980 a duré jusqu\'en 1988 et rapporté 80 Md$, contre 393 Md$ attendus, parce que le prix du pétrole s\'est effondré. C\'est la leçon de ce précédent : la recette disparaît avec la crise, et ne peut donc pas financer une dépense durable. Trois propositions de loi du même type ont été déposées en 2026.',
      sources: [
        { texte: 'CRS : bilan de la taxe de 1980', url: 'https://www.everycrsreport.com/reports/RL33305.html' },
        { texte: 'Les propositions de loi de 2026', url: 'https://mainstreetindependent.com/articles/2026-08-12-three-bills-in-congress-seek-windfall-taxes-on-oil-profits' },
      ],
      chiffrage: 'Rendement lié au prix mondial de l\'énergie : environ 14 Md$ par an au niveau de décembre 2026, presque rien si les prix retombent (hypothèse de jeu).',
      options: { oui: { nom: 'Taxe sur les profits exceptionnels' } },
    },
    surtaxe_grandes_entreprises: {
      nom: 'Surtaxe sur les plus grands groupes',
      resume: 'Une contribution exceptionnelle sur les bénéfices des très grandes entreprises pour réduire le déficit, au prix d\'un climat des affaires dégradé.',
      pedagogie: 'Depuis 2023, les groupes qui annoncent plus d\'un milliard de dollars de bénéfices à leurs actionnaires doivent au moins 15 % d\'impôt. Une surtaxe irait plus loin. Pour comparer avec une hausse du taux : un point d\'impôt sur les sociétés rapporte environ 136 Md$ en dix ans selon le CBO, donc 50 Md$ par an équivalent à près de quatre points. La différence : une surtaxe épargne les petites sociétés, mais elle invite les groupes proches du seuil à rester juste en dessous.',
      sources: [
        { texte: 'L\'impôt minimum de 15 % sur les grands groupes', url: 'https://www.sullcrom.com/insights/memo/2026/February/Notice-2026-7-IRS-Issues-Additional-Interim-Guidance-Corporate-Alternative-Minimum-Tax' },
        { texte: 'CBO : ce que rapporte un point d\'impôt sur les sociétés', url: 'https://www.cbo.gov/publication/60557' },
      ],
      chiffrage: 'Hypothèses de jeu : 30 ou 50 Md$ par an, avant les réactions des entreprises.',
      options: { reduite: { nom: 'Surtaxe réduite (30 Md$ par an)' }, pleine: { nom: 'Surtaxe pleine (50 Md$ par an)' } },
    },
    aides_entreprises: {
      nom: 'Subventions fédérales aux entreprises',
      resume: 'Agriculture, énergie, semi-conducteurs, petites entreprises : environ 181 Md$ par an, selon le décompte du Cato Institute, un centre d\'études favorable au marché.',
      pedagogie: 'Deux voies s\'opposent. Conditionner : la loi de 2022 sur les semi-conducteurs (CHIPS Act) interdit déjà aux entreprises aidées d\'agrandir leurs usines en Chine pendant dix ans, sous peine de rembourser. Réduire : l\'idée réunit des conservateurs, au nom du marché, et des élus de gauche, au nom de l\'équité. Mais chaque subvention a ses défenseurs au Congrès, dans les États où elle fait vivre des usines ou des fermes : le bénéfice est concentré, le coût dilué entre tous les contribuables.',
      sources: [
        { texte: 'Cato Institute : les aides aux entreprises dans le budget fédéral', url: 'https://cato.org/policy-analysis/corporate-welfare-federal-budget-0' },
        { texte: 'NIST : les garde-fous du CHIPS Act', url: 'https://www.nist.gov/chips/frequently-asked-questions-preventing-improper-use-chips-act-funding' },
      ],
      chiffrage: 'Hypothèses de jeu : 2 Md$ par an à terme en conditionnant les aides, 15 Md$ en les réduisant.',
      options: { conditionner: { nom: 'Conditionner les aides (remboursement en cas de délocalisation)' }, reduire: { nom: 'Réduire les aides d\'environ 8 % (15 Md$ par an)' } },
    },
    rachats_actions: {
      nom: 'Quadrupler la taxe sur les rachats d\'actions',
      resume: 'Porter de 1 à 4 % la taxe payée par les grands groupes quand ils rachètent leurs propres actions.',
      pedagogie: 'Une entreprise qui rachète ses actions rend de l\'argent à ses actionnaires : comme il en reste moins, chacune vaut davantage, et l\'impôt est payé plus tard que sur un dividende. Une taxe de 1 % existe depuis 2023 ; la porter à 4 % figurait dans les budgets de l\'administration Biden. L\'effet sur l\'investissement est débattu : l\'argent rendu aux actionnaires peut financer d\'autres entreprises. Une équipe de l\'université de Pennsylvanie chiffre le gain à 246 Md$ sur 2026-2035.',
      sources: [
        { texte: 'Penn Wharton Budget Model, janvier 2025', url: 'https://budgetmodel.wharton.upenn.edu/estimates/2025/1/13/raise-the-excise-tax-rate-on-stock-repurchases' },
      ],
      chiffrage: 'Environ 24 Md$ par an, la moyenne annuelle de l\'estimation de Penn Wharton.',
      options: { oui: { nom: 'Porter la taxe sur les rachats d\'actions de 1 à 4 %' } },
    },
  },

  // ======================================================================
  // ALLEMAGNE
  // ======================================================================
  allemagne: {
    gel_point_indice: {
      nom: 'Geler la rémunération des agents publics (« Nullrunde »)',
      resume: 'Aucune hausse pendant deux ans pour les fonctionnaires et les salariés du public.',
      pedagogie: 'Les agents de l\'État fédéral ont obtenu +3,0 % en avril 2025 et +2,8 % en mai 2026 ; ceux des Länder, 5,8 % en trois étapes. Geler les salaires pendant que les prix montent fait baisser la dépense réelle, mais le pouvoir d\'achat recule et l\'État recrute plus difficilement, alors qu\'il manque déjà d\'enseignants, de policiers et de soignants. À savoir : les salariés du public négocient et peuvent faire grève ; les fonctionnaires (« Beamte ») n\'en ont pas le droit, et leur traitement est fixé par la loi.',
      sources: [
        { texte: 'Cour constitutionnelle, 2018 : pas de droit de grève pour les Beamte', url: 'https://www.bundesverfassungsgericht.de/SharedDocs/Pressemitteilungen/DE/2018/bvg18-046.html' },
        { texte: 'Rémunération des fonctionnaires : État fédéral et Länder', url: 'https://oeffentlicher-dienst-news.de/besoldung/' },
        { texte: 'Les barèmes fédéraux de 2026', url: 'https://oeffentlicher-dienst-news.de/neue-besoldungstabellen-bund-2026/' },
      ],
      chiffrage: 'Environ 0,8 × l\'inflation × la masse salariale publique, chaque année de gel : 6 Md€ la première année, 14 à 18 Md€ par an ensuite (simulation du jeu).',
      options: { deux_ans: { nom: 'Gel pendant deux ans' } },
    },
    gel_prestations: {
      nom: 'Geler les prestations sociales une année',
      resume: 'Pas de revalorisation pendant un an des allocations familiales (Kindergeld), de l\'aide au logement (Wohngeld) et des minima sociaux.',
      pedagogie: 'Le revenu minimum (« Grundsicherungsgeld ») n\'a pas bougé depuis 2024 : 563 € par mois pour une personne seule. Le Bundestag a voté le 27 novembre 2026, et le Bundesrat a accepté le 18 décembre, qu\'il reste à ce niveau jusqu\'à la mi-2028. Cette réforme étend le gel aux autres prestations. Elle rapporte vite, mais elle pèse surtout sur les familles et les ménages modestes, qui touchent le plus de prestations.',
      sources: [
        { texte: 'Le revenu minimum gelé jusqu\'à la mi-2028', url: 'https://www.buergergeld.org/news/nullrunde-nun-beschlossen-grundsicherungsgeld-bleibt-bis-mitte-2028-unveraendert/' },
      ],
      chiffrage: 'Environ 4 Md€ la première année, 7 à 8 Md€ par an ensuite (simulation du jeu).',
      options: { un_an: { nom: 'Gel pendant un an' } },
    },
    gel_bareme: {
      nom: 'Ne pas compenser la « kalte Progression »',
      resume: 'Laisser le barème de l\'impôt sur le revenu inchangé : quand les salaires suivent les prix, une plus grande part passe dans les tranches élevées.',
      pedagogie: 'Le gouvernement publie un rapport régulier sur cette hausse d\'impôt « à froid », que personne ne vote. Celui de décembre 2026 la chiffre à 12,4 Md€ pour 2027, avec 3,0 % d\'inflation : 344 € en moyenne pour 36 millions de contribuables. D\'habitude, le barème est relevé pour l\'effacer. La réforme présentée pour 2027 ne la compense qu\'en partie, et elle n\'était pas votée à la fin de l\'année.',
      sources: [
        { texte: 'Septième rapport sur la progressivité de l\'impôt (Bundestag, décembre 2026)', url: 'https://dserver.bundestag.de/btd/21/095/2109550.pdf' },
        { texte: 'Ce qui s\'applique en janvier 2027', url: 'https://www.nacionale.com/de/articles/lohnsteuer-2027-250-euro-zu-viel-steuerzahlerbund-kalte-progression-was-im-januar-gilt' },
      ],
      chiffrage: 'Environ 1,15 × l\'inflation × le rendement de l\'impôt sur le revenu : 10 à 13 Md€ par an, durablement (calé sur le rapport officiel).',
      vote: false, vehicule: 'aucun', // le barème ne change que si une loi le relève
      options: { un_an: { nom: 'Barème inchangé pendant un an' } },
    },
    non_remplacement: {
      nom: 'Ne pas remplacer un départ à la retraite sur trois dans le public',
      resume: 'Réduire peu à peu les effectifs de l\'État, des Länder et des communes, sans licenciement.',
      pedagogie: 'L\'accord de coalition de 2025 prévoit déjà au moins 8 % de postes en moins dans l\'administration fédérale d\'ici 2029, hors sécurité. Mais on supprime d\'une main et on crée de l\'autre : en 2026, 2 546 postes supprimés, et seulement 449 de moins au total. Surtout, l\'État fédéral emploie peu : l\'école, la police et les crèches dépendent des Länder et des communes, où les départs à la retraite vont s\'accélérer. L\'économie est réelle, le manque de personnel aussi.',
      sources: [
        { texte: 'Suppressions de postes : l\'objectif et le bilan', url: 'https://www.schwaebische.de/politik/rotstift-in-den-behoerden-amthor-will-8-500-stellen-streichen-lassen-4558010' },
        { texte: 'Le solde net de 2026', url: 'https://www.drweb.de/bundesverwaltung-stelleneinsparung-2026-netto-449/' },
      ],
      chiffrage: 'Environ 0,6 % de la masse salariale publique de moins chaque année : 2 Md€ la première année, 8 à 9 Md€ par an au bout de trois ans (simulation du jeu).',
      options: { oui: { nom: 'Un départ sur trois non remplacé' } },
    },
    tva_sociale: {
      nom: 'Deux points de TVA pour baisser les cotisations des employeurs',
      resume: 'Faire financer la protection sociale par la consommation, produits importés compris, plutôt que par le travail.',
      pedagogie: 'L\'Allemagne a un précédent : en 2007, la TVA est passée de 16 à 19 %, et l\'un des trois points a servi à baisser la cotisation chômage, ramenée de 6,5 à 4,2 %. Le coût du travail diminue, ce qui favorise l\'emploi et les exportations. Les prix montent : les retraités et les ménages modestes, qui ne profitent pas de la baisse des cotisations, y perdent.',
      sources: [
        { texte: 'Ce qui a changé en 2007', url: 'https://www.rechtslupe.de/steuerrecht/steuern-das-aendert-sich-2007-31338' },
      ],
      chiffrage: 'Neutre pour le budget à court terme ; environ −0,25 point de chômage structurel à terme (hypothèse).',
      bundesrat: true, // produit partagé entre l'État fédéral, les Länder et les communes
      positionsGroupes: { SPD: -0.5, GRUENE: -0.5, LINKE: -0.9, AFD: -0.5, BSW: -0.6 },
      options: { oui: { nom: '+2 points de TVA (19 % aujourd\'hui), cotisations des employeurs réduites d\'autant' } },
    },
    taxe_hauts_patrimoines: {
      nom: 'Rétablir un impôt sur les très grandes fortunes (Vermögensteuer)',
      resume: 'Un impôt plancher de 2 % sur les patrimoines de plus de 100 M€. L\'ancien impôt sur la fortune n\'est plus prélevé depuis 1997.',
      pedagogie: 'En 1995, la Cour constitutionnelle a jugé inégal de taxer les immeubles sur des valeurs de 1964 et les autres placements à leur valeur réelle. Les partis ne se sont pas accordés sur une nouvelle évaluation, et l\'impôt n\'est plus perçu depuis 1997, sans avoir été aboli. Il rapportait environ 9 milliards de marks en 1996. Le rendement d\'un nouvel impôt est très débattu : il dépend du seuil, de l\'évaluation des entreprises familiales, nombreuses en Allemagne, et des départs à l\'étranger. La Loi fondamentale en attribue le produit aux Länder.',
      sources: [
        { texte: 'DIW : l\'impôt sur la fortune', url: 'https://www.diw.de/de/diw_01.c.412762.de/vermoegensteuer.html' },
        { texte: 'ING : rétablir l\'impôt sur la fortune ?', url: 'https://www.ing.de/wissen/vermoegensteuer/' },
      ],
      chiffrage: 'Fourchette d\'hypothèses du jeu, tirée au sort à l\'adoption : 5 à 21 Md€ par an, en érosion de 3 % par trimestre (départs, optimisation).',
      bundesrat: true, // produit attribué aux Länder (Loi fondamentale, article 106)
      options: { oui: { nom: 'Impôt plancher de 2 % au-delà de 100 M€' } },
    },
    rabot_niches: {
      nom: 'Réduire les niches fiscales',
      resume: 'Revenir sur des avantages comme la TVA à 7 % des restaurants, le forfait des trajets domicile-travail ou le gazole agricole.',
      pedagogie: 'La tendance récente est inverse. Depuis janvier 2026, la TVA des repas au restaurant est revenue de 19 à 7 % (3,6 Md€ par an), et le forfait kilométrique est passé à 38 cents dès le premier kilomètre (1,1 Md€). La Cour fédérale des comptes a pourtant chiffré à 17 Md€ les économies possibles sur les aides et les niches. Chaque niche a des bénéficiaires bien identifiés, alors que son coût est réparti entre tous : voilà pourquoi elles se créent plus facilement qu\'elles ne se suppriment.',
      sources: [
        { texte: 'Gouvernement fédéral : la loi fiscale de décembre 2025', url: 'https://www.bundesregierung.de/breg-de/aktuelles/steueraenderungsgesetz-bundesrat-2383684' },
        { texte: 'Cour fédérale des comptes, novembre 2026', url: 'https://ms-aktuell.de/welt/bundesrechnungshof-subventionen-16-11-2026/' },
      ],
      chiffrage: 'Hypothèse de jeu : 6 Md€ par an, environ un tiers de ce que propose la Cour des comptes.',
      bundesrat: true, // impôt sur le revenu et TVA : produits partagés
      options: { oui: { nom: 'Réduire les niches de 6 Md€ par an' } },
    },
    plan_antifraude: {
      nom: 'Plan contre le travail au noir et la fraude fiscale',
      resume: 'Plus de douaniers et de contrôleurs, et des fichiers croisés : un rendement réel, mais progressif et souvent surestimé.',
      pedagogie: 'En Allemagne, c\'est la douane qui traque le travail au noir. Une loi en vigueur depuis le début de 2026 lui ouvre les données électroniques des entreprises, automatise le croisement des fichiers et vise désormais les salons de coiffure, les instituts de beauté et les livreurs des plateformes. Aller plus loin demande surtout du personnel. Les contrôles fiscaux relèvent des Länder : l\'État fédéral ne peut pas les renforcer seul.',
      sources: [
        { texte: 'Gouvernement fédéral : la loi contre le travail au noir', url: 'https://www.bundesregierung.de/breg-de/service/fragen-und-anworten/gesetz-gegen-schwarzarbeit-2376948' },
        { texte: 'Bundestag : le vote du 13 novembre 2025', url: 'https://bundestag.de/dokumente/textarchiv/2025/kw46-de-schwarzarbeit-1123126' },
      ],
      chiffrage: 'Hypothèse de jeu : jusqu\'à 3 Md€ par an après deux ans, pour 0,3 Md€ de coût.',
      options: { oui: { nom: 'Recruter des contrôleurs et croiser les fichiers' } },
    },
    privatisations: {
      nom: 'Céder des participations de l\'État fédéral',
      resume: 'Vendre des actions détenues par l\'État (Deutsche Telekom, DHL, Commerzbank, Uniper) pour rembourser de la dette.',
      pedagogie: 'L\'État détient environ 27,8 % de Deutsche Telekom et 16,5 % de DHL, soit 47 Md€ à elles deux, 12,7 % de Commerzbank et presque tout l\'énergéticien Uniper, sauvé en 2022 et promis à la revente. La dette baisse d\'un coup, mais l\'État perd les dividendes futurs : si les actions rapportent plus que ne coûte la dette, c\'est une mauvaise affaire à long terme.',
      sources: [
        { texte: 'Les participations de l\'État fédéral', url: 'https://aktiencheck.de/artikel/staat-als-aktionaer-bund-telekom-dhl-commerzbank-intel-wert-beteiligungen' },
        { texte: 'Uniper : la vente prévue', url: 'https://aktiencheck.de/artikel/uniper-verkauf-bund-2028-uniper-aktie-bieter' },
      ],
      chiffrage: '10 Md€ de dette en moins, environ 0,45 Md€ de dividendes perdus chaque année (hypothèse).',
      options: { dix: { nom: 'Céder 10 Md€ de participations' } },
    },
    bouclier_energie: {
      nom: 'Protéger les ménages contre le choc énergétique',
      resume: 'Avec la guerre en Iran, le gaz a triplé par rapport à février 2026. Faut-il protéger tout le monde, ou cibler ?',
      pedagogie: 'En 2023, les freins aux prix du gaz et de l\'électricité ont coûté environ 34 Md€. Ils ne couvraient que 80 % de la consommation habituelle, pour que chacun garde une raison d\'économiser le reste. À l\'automne 2026, le choix a été différent : une baisse de la taxe sur les carburants, de 14 cents par litre, d\'octobre à décembre. Une aide générale limite l\'inflation mais profite aussi aux gros consommateurs ; un chèque ciblé coûte beaucoup moins cher et protège les plus modestes, sans effet sur l\'inflation mesurée.',
      sources: [
        { texte: 'Le coût des freins aux prix de 2023', url: 'https://www.zfk.de/politik/deutschland/energiepreisbremsen-bund-34-milliarden-euro' },
        { texte: 'La baisse de taxe de l\'automne 2026', url: 'https://www.verkehrsrundschau.de/nachrichten/transport-logistik/tankrabatt-2026-beschlossen-bis-zu-17-cent-weniger-pro-liter-3909527' },
      ],
      chiffrage: 'Le coût suit le prix mondial de l\'énergie. Au niveau de décembre 2026 : environ 5 Md€ par an pour le frein aux prix, moins de 2 Md€ pour le chèque ciblé (modèle).',
      options: { cheque_cible: { nom: 'Chèque énergie ciblé sur les 30 % les plus modestes' }, bouclier_general: { nom: 'Frein aux prix : l\'État absorbe la moitié de la hausse' } },
    },
    taxe_superprofits: {
      nom: 'Contribution sur les profits exceptionnels de l\'énergie',
      resume: 'Taxer les gains liés à la flambée des prix pour financer l\'aide aux ménages.',
      pedagogie: 'En 2022 et 2023, l\'Allemagne a prélevé 33 % des profits exceptionnels du pétrole, du gaz, du charbon et du raffinage, en application d\'un règlement européen : environ 2,4 Md€ en tout. En août 2026, six ministres des Finances européens, dont celui de l\'Allemagne, ont demandé une nouvelle taxe commune ; la coalition est divisée. Le rendement dépend des prix : il disparaît quand la crise se calme, et ne peut donc pas financer une dépense durable.',
      sources: [
        { texte: 'Ce qu\'a rapporté la contribution de 2022-2023', url: 'https://www.heidelberg24.de/politik-und-wirtschaft/uebergewinnsteuer-bringt-bund-milliarden-ist-nun-die-ruestung-dran-zr-94080374.html' },
        { texte: 'La demande des six ministres, août 2026', url: 'https://www.boersen-zeitung.de/konjunktur-politik/sechs-finanzminister-plaedieren-fuer-eine-eu-uebergewinnsteuer' },
      ],
      chiffrage: 'Rendement lié au prix mondial de l\'énergie : un peu moins de 3 Md€ par an au niveau de décembre 2026, presque rien si les prix retombent (hypothèse de jeu).',
      options: { oui: { nom: 'Contribution sur les profits exceptionnels' } },
    },
    surtaxe_grandes_entreprises: {
      nom: 'Contribution exceptionnelle des grandes entreprises',
      resume: 'Faire contribuer les plus grands groupes au redressement des comptes, au prix d\'un climat des affaires dégradé.',
      pedagogie: 'L\'Allemagne connaît les surtaxes qui durent : l\'impôt de solidarité, rétabli en 1995 pour financer la réunification, prélève toujours 5,5 % de l\'impôt dû par les sociétés. La Cour constitutionnelle l\'a validé en mars 2025. Une nouvelle contribution irait à contre-courant de la loi de juillet 2025, qui baisse l\'impôt sur les sociétés d\'un point par an de 2028 à 2032 pour relancer l\'investissement.',
      sources: [
        { texte: 'Cour constitutionnelle, 26 mars 2025', url: 'https://www.bundesverfassungsgericht.de/SharedDocs/Pressemitteilungen/DE/2025/bvg25-030.html?nn=68112' },
        { texte: 'La baisse prévue de l\'impôt sur les sociétés', url: 'https://www.bundesregierung.de/breg-de/aktuelles/wachstumsbooster-2351752' },
      ],
      chiffrage: 'Hypothèses de jeu : 3,6 ou 6 Md€ par an, avant les réactions des entreprises.',
      options: { reduite: { nom: 'Contribution réduite (3,6 Md€ par an)' }, pleine: { nom: 'Contribution pleine (6 Md€ par an)' } },
    },
    aides_entreprises: {
      nom: 'Aides publiques aux entreprises',
      resume: 'Aides directes et niches fiscales de l\'État fédéral : 77,8 Md€ en 2026, dont 59,5 Md€ d\'aides et 18,4 Md€ de niches.',
      pedagogie: 'Le gouvernement publie régulièrement un rapport sur ces subventions. Une grande partie accompagne la transition énergétique : rénovation des bâtiments, prix de l\'électricité, industrie propre. Les réduire rapporte gros, mais l\'acier et la chimie, exposés à la concurrence mondiale, en dépendent. Les conditionner coûte peu : l\'aide est remboursée si l\'entreprise délocalise. La Cour fédérale des comptes a chiffré en novembre 2026 à 17 Md€ les économies possibles.',
      sources: [
        { texte: 'Ministère des Finances : 30e rapport sur les subventions', url: 'https://www.bundesfinanzministerium.de/Content/DE/Pressemitteilungen/Finanzpolitik/2025/09/2025-09-10-30-subventionsbericht.html' },
        { texte: 'Cour fédérale des comptes, novembre 2026', url: 'https://ms-aktuell.de/welt/bundesrechnungshof-subventionen-16-11-2026/' },
      ],
      chiffrage: 'Hypothèses de jeu : 0,5 Md€ par an à terme en conditionnant les aides, 5 Md€ en les réduisant.',
      options: { conditionner: { nom: 'Conditionner les aides (remboursement en cas de délocalisation)' }, reduire: { nom: 'Réduire les aides d\'environ 6 % (5 Md€ par an)' } },
    },
    rachats_actions: {
      nom: 'Taxer les rachats d\'actions',
      resume: 'Les grands groupes rachètent leurs propres actions pour rendre de l\'argent à leurs actionnaires : faut-il taxer cette pratique ?',
      pedagogie: 'Quand une entreprise rachète ses actions, il en reste moins et chacune vaut davantage. Les États-Unis taxent ces rachats à 1 % depuis 2023, et la France impose à 8 %, depuis 2025, les réductions de capital des très grands groupes après un rachat. L\'Allemagne n\'a pas d\'équivalent. L\'effet sur l\'investissement est débattu : l\'argent rendu aux actionnaires peut financer d\'autres entreprises.',
      sources: [
        { texte: 'La taxe française de 2025', url: 'https://www.dlapiper.com/fr-fr/insights/publications/2025/02/loi-de-finances-pour-2025' },
      ],
      chiffrage: 'Hypothèse de jeu : environ 0,6 Md€ par an.',
      options: { oui: { nom: 'Taxe de 4 % sur les rachats d\'actions' } },
    },
  },
};
