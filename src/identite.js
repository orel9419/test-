/**
 * Identité publique du jeu et du site.
 *
 * Le nom se change ici, et nulle part ailleurs : le jeu, les pages du site, les
 * données pour les moteurs de recherche et les pages légales le reprennent.
 * (Deux fichiers statiques le recopient, public/manifest.webmanifest et
 * index.html : un test vérifie qu'ils disent la même chose.)
 *
 * Les clés de stockage du navigateur (« chef-de-gouvernement:… », « cdg:… »)
 * n'en dépendent pas : renommer le jeu ne fait perdre aucune partie.
 *
 * Aucune information personnelle ici : ce fichier est versionné.
 */
export const IDENTITE = Object.freeze({
  nom: 'Chef de gouvernement',
  /** Sous l'icône d'un téléphone : une douzaine de caractères au plus. */
  nomCourt: 'Chef de gouv.',
  accroche: 'gouvernez un pays réel jusqu\'en 2050',
  description: 'Gouvernez la France, l\'Allemagne ou les États-Unis à partir de leur situation réelle : budget, réformes, Parlement, opinion, diplomatie.',
  couleur: '#1f5aa6',
  couleurSombre: '#0f1319',
});
