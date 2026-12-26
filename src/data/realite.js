/**
 * « Et dans la réalité ? » : ce qui s'est vraiment passé pendant le premier tour de jeu, et ce que les instituts
 * prévoyaient pour la suite. Faits datés et sourcés ; à compléter quand l'actualité avance.
 */

/** Le G20 des 14 et 15 décembre 2026 : le même fait pour les trois pays, qui ont tous à y tenir une position. */
const G20 = {
  cle: 'g20', icone: '🌐', titre: 'Le G20 de Miami',
  texte: 'La déclaration finale, publiée le 15 décembre 2026, parle de dérégulation, d\'énergie, d\'intelligence artificielle et de minerais critiques. Elle ne dit rien de la guerre en Ukraine ni du climat ; le Brésil a refusé de la soutenir.',
  source: { nom: 'E3G', url: 'https://www.e3g.org/news/g20-summit-concludes-in-miami/' },
};
/** La décision de la BCE du 17 décembre 2026, commune à la zone euro. */
const BCE = {
  cle: 'bce', icone: '🏦', titre: 'La Banque centrale européenne',
  texte: 'Le 17 décembre 2026, la BCE a relevé son taux de dépôt à 2,75 %, sa troisième hausse de l\'année, pour éviter que la hausse de l\'énergie ne gagne tous les prix.',
  source: { nom: 'Banque de France', url: 'https://www.banque-france.fr/fr/communiques-de-presse/decisions-de-politique-monetaire-29' },
};

/** Faits réels, par pays et par trimestre joué (« T4 2026 »). « cle » relie un fait à la décision du joueur. */
export const FAITS_REELS = {
  france: {
    'T4 2026': [
      {
        cle: 'budget', icone: '🏛️', titre: 'Le budget 2027',
        texte: 'Rejeté à l\'unanimité en première lecture à l\'Assemblée, le budget a été adopté définitivement le 18 décembre 2026, après plusieurs recours au 49.3 et le rejet des dernières motions de censure. Objectif affiché : 5 % de déficit.',
        source: { nom: 'Ouest-France', url: 'https://www.ouest-france.fr/elections/presidentielle/direct-budget-2027-sebastien-lecornu-survit-aux-ultimes-motions-de-censure-rejetees-par-lassemblee-les-textes-definitivement-adoptes-4cddbe4a-1755-4e1c-977a-b703602b34c5' },
      },
      BCE, G20,
    ],
  },
  allemagne: {
    'T4 2026': [
      {
        cle: 'budget', icone: '🏛️', titre: 'Le budget 2027',
        texte: 'Le Bundestag l\'a voté le 27 novembre 2026, avec les voix de la coalition : 556 milliards d\'euros de dépenses et environ 123 milliards d\'emprunt. La défense au-delà de 1 % du PIB échappe au frein à l\'endettement.',
        source: { nom: 'Bundestag', url: 'https://www.bundestag.de/dokumente/textarchiv/2026/kw48-de-haushaltsgesetz-2027-dritte-lesung-1232350' },
      },
      BCE, G20,
    ],
  },
  etatsUnis: {
    'T4 2026': [
      {
        cle: 'budget', icone: '🏛️', titre: 'Le financement de l\'État fédéral',
        texte: 'Le Congrès a évité le shutdown par une loi provisoire, signée le 12 décembre 2026 : 344 voix contre 74 à la Chambre, 82 contre 14 au Sénat. Elle ne court que jusqu\'au 19 mars 2027 ; le nouveau Congrès devra trancher.',
        source: { nom: 'International Economic Development Council', url: 'https://www.iedconline.org/news/2026/12/22/federal-policy-updates/congress-passes-fy2027-continuing-resolution-extends-government-funding-through-march-19/' },
      },
      {
        cle: 'fed', icone: '🏦', titre: 'La Réserve fédérale',
        texte: 'Le 9 décembre 2026, la Fed a relevé son taux d\'un quart de point, entre 4 et 4,25 %, à l\'unanimité. Ses membres s\'attendent à d\'autres hausses en 2027, avant un reflux.',
        source: { nom: 'TD Economics', url: 'https://economics.td.com/us-fomc-statement' },
      },
      G20,
    ],
  },
};

/**
 * Prévisions de décembre 2026, comparées aux résultats du joueur à la fin de chaque année.
 * « trimestresConnus » : croissance déjà publiée des trimestres d'avant le jeu (% d'un trimestre à l'autre, Insee et
 * Destatis). « finAnnee » : la Fed prévoit la croissance du quatrième trimestre sur un an et le chômage du quatrième
 * trimestre, pas des moyennes annuelles. Son inflation (indice PCE) et les déficits du CBO (par exercice) ne se
 * comparent pas aux chiffres du jeu : ils n'y figurent pas.
 */
export const PREVISIONS_REELLES = {
  france: {
    institut: 'la Banque de France', date: 'décembre 2026',
    source: { nom: 'Banque de France, projections de décembre 2026', url: 'https://www.banque-france.fr/fr/actualites/projections-macroeconomiques-decembre-2026' },
    trimestresConnus: { annee: 2026, valeurs: [-0.2, 0, -0.2] },
    annees: {
      2027: { croissance: 0.5, chomage: 8.4, deficit: 5.4 },
      2028: { croissance: 1.0 },
      2029: { croissance: 1.2 },
    },
  },
  allemagne: {
    institut: 'la Bundesbank', date: 'décembre 2026',
    source: { nom: 'Bundesbank, prévisions de décembre 2026', url: 'https://www.bundesbank.de/de/presse/pressemitteilungen/deutschland-prognose-der-bundesbank-deutsche-wirtschaft-im-aufschwung-1019294' },
    trimestresConnus: { annee: 2026, valeurs: [0.4, 0.3, 0.1] },
    annees: {
      2027: { croissance: 1.1, chomage: 6.3 },
      2028: { croissance: 1.0, chomage: 6.0 },
      2029: { croissance: 0.9, chomage: 5.6, deficit: 5.2 },
    },
  },
  etatsUnis: {
    institut: 'la Réserve fédérale', date: 'décembre 2026', finAnnee: true,
    source: { nom: 'Fed, projections de décembre 2026', url: 'https://fred.stlouisfed.org/blog/2026/12/fomc-summary-of-economic-projections-december-2026' },
    annees: {
      2027: { croissance: 2.5, chomage: 4.2 },
      2028: { croissance: 2.2, chomage: 4.2 },
      2029: { croissance: 2.3, chomage: 4.2 },
    },
  },
};
