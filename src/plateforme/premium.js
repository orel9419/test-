/**
 * Version sans publicité, côté navigateur : un code, vérifié auprès du serveur puis
 * gardé sur l'appareil. Hors connexion, le dernier contrôle vaut trente jours : un
 * acheteur dans le train ne doit pas revoir d'annonces.
 */
import { plateforme } from './configuration.js';

export const CLE_PREMIUM = 'cdg:premium';
const JOUR = 86_400_000;

function lire(f) {
  try {
    const p = JSON.parse(f.localStorage.getItem(CLE_PREMIUM));
    return p && typeof p.code === 'string' && Number.isFinite(p.verifie) ? p : null;
  } catch { return null; }
}
function ecrire(f, p) {
  try { if (p) f.localStorage.setItem(CLE_PREMIUM, JSON.stringify(p)); else f.localStorage.removeItem(CLE_PREMIUM); } catch { /* stockage refusé */ }
}

export function premiumActif(f = globalThis.window, maintenant = Date.now()) {
  if (!plateforme().premium || !f) return false;
  const p = lire(f);
  return Boolean(p && maintenant - p.verifie < 30 * JOUR);
}

async function demander(f, code) {
  const r = await f.fetch(`${plateforme().api}premium/verifier`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
  if (!r.ok) throw new Error(r.status === 429 ? 'Trop d\'essais. Réessayez dans une minute.' : 'Le serveur ne répond pas. Réessayez dans un instant.');
  return (await r.json()).valide === true;
}

/** Active le code sur cet appareil. Rend vrai s'il est valide. */
export async function activerPremium(code, f = globalThis.window) {
  const valide = await demander(f, code);
  if (valide) ecrire(f, { code: String(code).trim().toUpperCase(), verifie: Date.now() });
  return valide;
}

/** Une fois par jour, discrètement : un code remboursé cesse de fonctionner. */
export async function entretenirPremium(f = globalThis.window) {
  const p = plateforme().premium && lire(f);
  if (!p || Date.now() - p.verifie < JOUR) return;
  try {
    if (await demander(f, p.code)) ecrire(f, { ...p, verifie: Date.now() });
    else ecrire(f, null);
  } catch { /* hors connexion : nouvel essai à la prochaine visite */ }
}
