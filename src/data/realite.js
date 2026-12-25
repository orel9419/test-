/**
 * « Et dans la réalité ? » : ce qui s'est vraiment passé pendant le premier tour de jeu, et ce que les instituts
 * prévoyaient pour la suite. Faits datés et sourcés ; à compléter quand l'actualité avance.
 */

/** Faits réels, par pays et par trimestre joué (« T4 2026 »). « cle » relie un fait à la décision du joueur. */
export const FAITS_REELS = {
  france: {
    'T4 2026': [
      {
        cle: 'budget', icone: '🏛️', titre: 'Le budget 2027',
        texte: 'Rejeté à l\'unanimité en première lecture à l\'Assemblée, le budget a été adopté définitivement le 18 décembre 2026, après plusieurs recours au 49.3 et le rejet des dernières motions de censure. Objectif affiché : 5 % de déficit.',
        source: { nom: 'Ouest-France', url: 'https://www.ouest-france.fr/elections/presidentielle/direct-budget-2027-sebastien-lecornu-survit-aux-ultimes-motions-de-censure-rejetees-par-lassemblee-les-textes-definitivement-adoptes-4cddbe4a-1755-4e1c-977a-b703602b34c5' },
      },
      {
        cle: 'bce', icone: '🏦', titre: 'La Banque centrale européenne',
        texte: 'Le 17 décembre 2026, la BCE a relevé son taux de dépôt à 2,75 %, sa troisième hausse de l\'année, pour éviter que la hausse de l\'énergie ne gagne tous les prix.',
        source: { nom: 'Banque de France', url: 'https://www.banque-france.fr/fr/communiques-de-presse/decisions-de-politique-monetaire-29' },
      },
    ],
  },
};

/**
 * Prévisions de décembre 2026, comparées aux résultats du joueur à la fin de chaque année.
 * « trimestresConnus » : croissance déjà publiée des trimestres d'avant le jeu (% d'un trimestre à l'autre, Insee).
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
};
