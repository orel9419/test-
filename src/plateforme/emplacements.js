/**
 * Emplacements publicitaires prévus, sur le site et dans le jeu.
 *
 * Règles suivies :
 *  - jamais sur un écran de décision, ni à côté d'un bouton de validation (un clic
 *    accidentel est un clic frauduleux pour les régies, et une mauvaise partie pour
 *    le joueur) ;
 *  - toujours annoncés par le mot « Publicité » ;
 *  - aucun ne s'affiche tant que la publicité n'est pas activée à la construction.
 */
export const EMPLACEMENTS = Object.freeze({
  'accueil-haut': { ou: 'site', format: 'auto', description: 'Accueil, sous la présentation du jeu' },
  'accueil-bas': { ou: 'site', format: 'auto', description: 'Accueil, avant les questions fréquentes' },
  'article-milieu': { ou: 'site', format: 'article', description: 'Guides et catalogue, au milieu du texte' },
  'article-fin': { ou: 'site', format: 'auto', description: 'Guides et catalogue, en fin de page' },
  'jeu-accueil': { ou: 'jeu', format: 'auto', description: 'Jeu, sous le choix de la partie' },
  'jeu-bilan': { ou: 'jeu', format: 'auto', media: '(min-width: 761px)', description: 'Jeu, sous le bilan d\'un tour (pas sur téléphone)' },
  'jeu-fin': { ou: 'jeu', format: 'auto', description: 'Jeu, écran de fin de partie' },
});
