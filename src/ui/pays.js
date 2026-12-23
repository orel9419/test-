/**
 * Les pays jouables tels que l'accueil les présente. Fichier léger : les
 * données chiffrées (countries/*.json) arrivent ensuite, avec le moteur
 * (voir donnees.js et chargement.js).
 */
export const PAYS_JOUABLES = {
  france: { nom: 'France', drapeau: '🇫🇷', role: 'Premier ministre' },
  allemagne: { nom: 'Allemagne', drapeau: '🇩🇪', role: 'Chancelier' },
  etatsUnis: { nom: 'États-Unis', drapeau: '🇺🇸', role: 'Président' },
};

export const PAYS_A_VENIR = [
  { nom: 'Suède', drapeau: '🇸🇪', regime: 'Minoritaire à consensus' },
  { nom: 'Danemark', drapeau: '🇩🇰', regime: 'Minoritaire à consensus' },
  { nom: 'Royaume-Uni', drapeau: '🇬🇧', regime: 'Parlementaire majoritaire' },
  { nom: 'Italie', drapeau: '🇮🇹', regime: 'Parlementaire de coalition' },
  { nom: 'Espagne', drapeau: '🇪🇸', regime: 'Parlementaire minoritaire' },
  { nom: 'Pays-Bas', drapeau: '🇳🇱', regime: 'Parlementaire de coalition' },
  { nom: 'Canada', drapeau: '🇨🇦', regime: 'Parlementaire majoritaire' },
  { nom: 'Japon', drapeau: '🇯🇵', regime: 'Parlementaire' },
];
