/**
 * Indicateurs suivis d'une partie à l'autre (fiches de « Mes parties » et
 * comparaisons). Fichier sans dépendance : la bibliothèque relit ses fiches
 * dès l'accueil, avant l'arrivée du moteur.
 */
const ratio = (x, pib) => (typeof x === 'number' && typeof pib === 'number' && pib > 0 ? x / pib * 100 : null);

/**
 * Indicateurs comparés. « sens » : 1 si plus haut vaut mieux, −1 si plus bas
 * vaut mieux, 0 si aucun niveau n'est meilleur en soi (la dépense publique est
 * un choix politique) ; « cible » : la meilleure valeur est la plus proche.
 */
export const INDICATEURS_COMPARAISON = [
  { id: 'popularite', nom: 'Popularité', unite: '%', decimales: 0, sens: 1, groupe: 'Politique et société', lire: (h) => h.popularite },
  { id: 'cohesion', nom: 'Cohésion sociale', unite: '/100', decimales: 0, sens: 1, groupe: 'Politique et société', lire: (h) => h.cohesion },
  { id: 'croissanceA', nom: 'Croissance sur un an', unite: '%', decimales: 1, sens: 1, groupe: 'Économie', lire: (h) => h.croissanceA },
  { id: 'chomage', nom: 'Chômage', unite: '%', decimales: 1, sens: -1, groupe: 'Économie', lire: (h) => h.chomage },
  { id: 'inflation', nom: 'Inflation', unite: '%', decimales: 1, cible: 2, groupe: 'Économie', lire: (h) => h.inflation },
  { id: 'soldeCommercial', nom: 'Solde commercial', unite: 'Md€', decimales: 0, sens: 1, groupe: 'Économie', lire: (h) => h.soldeCommercial },
  { id: 'deficit', nom: 'Déficit public', unite: '% du PIB', decimales: 1, sens: -1, groupe: 'Finances publiques', lire: (h) => h.deficit },
  { id: 'dette', nom: 'Dette publique', unite: '% du PIB', decimales: 1, sens: -1, groupe: 'Finances publiques', lire: (h) => h.dette },
  { id: 'taux10', nom: 'Taux d\'emprunt à 10 ans', unite: '%', decimales: 2, sens: -1, groupe: 'Finances publiques', lire: (h) => h.taux10 },
  { id: 'interets', nom: 'Charge d\'intérêts', unite: '% du PIB', decimales: 1, sens: -1, groupe: 'Finances publiques', lire: (h) => ratio(h.interets, h.pib) },
  { id: 'depenses', nom: 'Dépense publique', unite: '% du PIB', decimales: 1, sens: 0, groupe: 'Finances publiques', lire: (h) => ratio(h.depenses, h.pib) },
  { id: 'recettes', nom: 'Recettes publiques', unite: '% du PIB', decimales: 1, sens: 0, groupe: 'Finances publiques', lire: (h) => ratio(h.recettes, h.pib) },
  { id: 'emissions', nom: 'Émissions de gaz à effet de serre', unite: 'Mt CO₂e', decimales: 0, sens: -1, groupe: 'Climat et monde', lire: (h) => h.emissions },
  { id: 'basCarbone', nom: 'Électricité bas carbone', unite: '%', decimales: 1, sens: 1, groupe: 'Climat et monde', lire: (h, ctx) => ctx.basCarbone.get(h.trimestre) ?? null },
  { id: 'influence', nom: 'Influence internationale', unite: '/100', decimales: 0, sens: 1, groupe: 'Climat et monde', lire: (h) => h.influence },
];
