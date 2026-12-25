/**
 * Emplacements publicitaires prévus, sur le site et dans le jeu.
 *
 * Règles suivies (les trois premières viennent de Google : les enfreindre fait fermer un compte) :
 *  - aucune annonce dans l'interface de jeu : ni tableau de bord, ni dossier, ni bilan
 *    (https://support.google.com/adsense/answer/23921) ;
 *  - aucune annonce dans une fenêtre superposée
 *    (https://support.google.com/adsense/answer/1346295) ;
 *  - au moins 150 pixels entre une annonce et la commande de jeu la plus proche, pour
 *    éviter les clics accidentels (https://support.google.com/adsense/answer/2768340) ;
 *  - toujours annoncée par le mot « Publicité » ;
 *  - rien ne s'affiche tant que la publicité n'est pas activée à la construction.
 * Entre deux parties, la pause publicitaire passe par l'interface que Google réserve aux
 * jeux (pauseAvantPartie, dans publicite.js).
 */
export const EMPLACEMENTS = Object.freeze({
  'accueil-haut': { ou: 'site', format: 'auto', description: 'Accueil, sous la présentation du jeu' },
  'accueil-bas': { ou: 'site', format: 'auto', description: 'Accueil, avant les questions fréquentes' },
  'article-milieu': { ou: 'site', format: 'article', description: 'Guides et catalogue, au milieu du texte' },
  'article-fin': { ou: 'site', format: 'auto', description: 'Guides et catalogue, en fin de page' },
  'jeu-accueil': { ou: 'jeu', format: 'auto', description: 'Jeu, page d\'accueil, loin du choix de la partie' },
  'jeu-fin': { ou: 'jeu', format: 'auto', description: 'Jeu, tout en bas du bilan final' },
});
