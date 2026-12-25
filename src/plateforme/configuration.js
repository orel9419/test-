/**
 * Services en ligne disponibles pour cette page.
 *
 * Le site public place dans ses pages un bloc JSON (balise « plateforme ») qui dit quels
 * services existent : sauvegarde en ligne, statistiques, rapports d'erreur, publicité,
 * Premium. Sans ce bloc (jeu seul, version hors du site, tests), tout est désactivé et le
 * jeu n'envoie aucune requête : c'est le cas par défaut, et rien d'autre à régler.
 */

export const PLATEFORME_ABSENTE = Object.freeze({
  api: null, version: 'locale', sauvegarde: false, mesure: false, erreurs: false, publicite: null, premium: null,
});

/** Contrôle le bloc : seule une adresse du même site est acceptée pour l'API. */
export function normaliserPlateforme(brut) {
  if (!brut || typeof brut !== 'object') return PLATEFORME_ABSENTE;
  const api = typeof brut.api === 'string' && /^\/(?:[\w-]+\/)+$/.test(brut.api) ? brut.api : null;
  const pub = brut.publicite;
  return Object.freeze({
    api,
    version: String(brut.version ?? 'locale').slice(0, 40),
    sauvegarde: Boolean(api && brut.sauvegarde),
    mesure: Boolean(api && brut.mesure),
    erreurs: Boolean(api && brut.erreurs),
    publicite: pub && /^ca-pub-\d{16}$/.test(pub.client ?? '')
      ? Object.freeze({ client: pub.client, emplacements: Object.freeze({ ...pub.emplacements }), pauseEntreParties: pub.pauseEntreParties === true, essai: pub.essai === true })
      : null,
    premium: api && brut.premium ? Object.freeze({ prix: String(brut.premium.prix ?? '') }) : null,
  });
}

export function lirePlateforme(doc = globalThis.document) {
  const texte = doc?.getElementById?.('plateforme')?.textContent;
  if (!texte) return PLATEFORME_ABSENTE;
  try { return normaliserPlateforme(JSON.parse(texte)); } catch { return PLATEFORME_ABSENTE; }
}

let courante = null;
/** Configuration de la page, lue une seule fois. */
export const plateforme = () => (courante ??= lirePlateforme());
/** Pour les tests : impose une configuration, ou relit la page. */
export const definirPlateforme = (p) => { courante = p ? normaliserPlateforme(p) : null; };
