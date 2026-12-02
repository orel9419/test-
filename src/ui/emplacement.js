/**
 * Où le jeu est servi : seul, à la racine de son dossier, ou dans le site
 * complet, sous jouer/. Dans le site, les fichiers partagés (icônes, service
 * worker) et les pages d'information sont un niveau au-dessus du jeu.
 */
export const dansLeSite = () => typeof window !== 'undefined' && window.location.pathname.includes('/jouer/');

/** Chemin relatif d'un fichier placé à la racine du jeu seul, ou à la racine du site. */
export const fichierRacine = (chemin) => `${dansLeSite() ? '../' : './'}${chemin}`;
