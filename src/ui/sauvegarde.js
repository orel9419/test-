/**
 * Sauvegarde locale (localStorage) et export / import en JSON.
 * L'état d'une partie est entièrement sérialisable. Toute sauvegarde relue
 * (fichier, texte collé ou stockage du navigateur) passe par les contrôles
 * de src/ui/securite.js avant d'être confiée au moteur.
 */
import { lireJSONNonFiable, validerSauvegarde, SauvegardeInvalide } from './securite.js';

const CLE = 'chef-de-gouvernement:partie';
/** Version du format de sauvegarde (une partie seule, ou chaque partie de « Mes parties »). */
export const VERSION_SAUVEGARDE = 1;
const VERSION = VERSION_SAUVEGARDE;

/**
 * Partie en cours, enregistrée automatiquement à chaque trimestre.
 * @param {object|null} lien partie de « Mes parties » qu'elle met à jour ({ id, nom }), s'il y en a une
 */
export function sauvegarderLocal(partie, decisions, lien = null) {
  try {
    localStorage.setItem(CLE, JSON.stringify({ version: VERSION, date: new Date().toISOString(), partie, decisions, ...(lienValide(lien) ? { lien: lienValide(lien) } : {}) }));
    return true;
  } catch {
    return false; // quota dépassé ou navigation privée
  }
}

export function chargerLocal() {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return null;
    const s = validerSauvegarde(lireJSONNonFiable(brut), VERSION);
    s.lien = lienValide(s.lien);
    return s;
  } catch {
    return null;
  }
}

/** Lien vers une partie de « Mes parties » : identifiant et nom contrôlés, sinon null. */
export function lienValide(lien) {
  if (!lien || typeof lien !== 'object') return null;
  const id = typeof lien.id === 'string' && /^[a-z0-9-]{8,64}$/i.test(lien.id) ? lien.id : null;
  if (!id) return null;
  const nom = typeof lien.nom === 'string' ? lien.nom.replace(/[\u0000-\u001f\u007f<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  return { id, nom };
}

export function effacerLocal() {
  try { localStorage.removeItem(CLE); } catch { /* stockage indisponible */ }
}

/**
 * Préférences de l'interface (thème, visite guidée déjà vue). Le stockage
 * local peut être indisponible (navigation privée, page intégrée dans un
 * cadre sécurisé) : le jeu fonctionne alors sans mémoriser ces réglages.
 */
export function lirePreference(cle) {
  try { return localStorage.getItem(cle); } catch { return null; }
}
export function ecrirePreference(cle, valeur) {
  try { localStorage.setItem(cle, valeur); } catch { /* stockage indisponible */ }
}

/** Texte JSON d'une sauvegarde (pour la copier ou la télécharger), avec le nom de la partie s'il y en a un. */
export function texteSauvegarde(partie, decisions, { nom = null } = {}) {
  return JSON.stringify({ version: VERSION, date: new Date().toISOString(), ...(nom ? { nom } : {}), partie, decisions });
}

/** Nom de fichier lisible : « chef-de-gouvernement-strategie-rigueur-tour-12.json ». */
export function nomFichier(partie, nom = null) {
  const base = String(nom ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return `chef-de-gouvernement-${base || partie.pays}-tour-${partie.tour}.json`;
}

/** Lit une sauvegarde collée sous forme de texte (taille, structure et liens contrôlés). */
export function lireSauvegardeTexte(texte) {
  return validerSauvegarde(lireJSONNonFiable(texte), VERSION);
}

/** Télécharge un texte sous forme de fichier JSON. */
export function telechargerTexte(contenu, nom) {
  const blob = new Blob([contenu], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Télécharge la partie au format JSON (avec son nom, s'il y en a un). */
export function exporterJSON(partie, decisions, nom = null) {
  telechargerTexte(texteSauvegarde(partie, decisions, { nom }), nomFichier(partie, nom));
}

/** Lit un fichier JSON exporté. Rejette les fichiers incompatibles, trop gros ou malformés. */
export async function importerJSON(fichier) {
  if (!fichier || fichier.size > 5_000_000) throw new SauvegardeInvalide('Fichier trop volumineux (5 Mo au plus).');
  return lireSauvegardeTexte(await fichier.text());
}
