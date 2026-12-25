/**
 * Liste fermée de ce qui peut être compté. Le navigateur envoie des paires
 * [mesure, détail] ; le serveur refuse tout ce qui n'est pas décrit ici.
 * Aucun texte libre ne peut donc entrer dans les statistiques par erreur.
 */

export const RUBRIQUES_SITE = ['accueil', 'jouer', 'guides', 'reformes', 'candidats-2027', 'nouveautes', 'enseignants', 'presse', 'premium', 'informations'];
export const SOURCES_CONNUES = ['direct', 'google', 'bing', 'qwant', 'ecosia', 'duckduckgo', 'yahoo', 'brave', 'x', 'facebook', 'instagram', 'tiktok', 'youtube', 'twitch', 'reddit', 'linkedin', 'bluesky', 'mastodon', 'whatsapp', 'telegram', 'discord', 'assistant'];
/** Tours où l'on compte les parties encore en vie : la courbe d'abandon. */
export const PALIERS_TOURS = [1, 3, 5, 10, 20, 30, 40];

export const MESURES = {
  // Fréquentation
  page: RUBRIQUES_SITE,
  visite: RUBRIQUES_SITE,
  source: SOURCES_CONNUES,
  campagne: /^[a-z0-9-]{1,30}$/,
  site: /^[a-z0-9][a-z0-9.-]{0,59}$/,
  visiteur: ['jour', 'mois', 'nouveau'],
  appareil: ['telephone', 'tablette', 'ordinateur'],
  duree: ['1', '5', '15', '30', '60'],
  // Jeu
  partie: ['commencee', 'reprise', 'terminee', 'defaite', 'releve', 'opposition'],
  formule: ['classique', 'express', 'defi'],
  'pays-joue': ['france', 'allemagne', 'etatsUnis'],
  difficulte: ['facile', 'intermediaire', 'expert'],
  avancee: PALIERS_TOURS.map(String),
  express: ['terminee', 'defi-termine'],
  partage: ['jeu', 'resultat', 'defi', 'image'],
  'en-ligne': ['creee', 'recuperee', 'supprimee', 'conflit'],
  installation: ['acceptee'],
  // Publicité et version sans publicité
  publicite: ['emplacement', 'pause', 'bloquee'],
  premium: ['page', 'activee'],
};

/** Mesures dont le détail est libre : le serveur en limite le nombre par jour. */
export const DETAILS_LIBRES = ['campagne', 'site'];

export function mesureValide(mesure, detail) {
  const permis = Object.hasOwn(MESURES, mesure) ? MESURES[mesure] : null;
  if (!permis || typeof detail !== 'string') return false;
  return Array.isArray(permis) ? permis.includes(detail) : permis.test(detail);
}
