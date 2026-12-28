/**
 * Alertes : un message quand quelque chose demande une intervention, jamais deux fois le
 * même dans la journée. Le secret ALERTE_URL choisit le canal : un sujet ntfy
 * (https://ntfy.sh/mon-sujet, application gratuite), un salon Discord ou Slack. Sans lui,
 * l'alerte reste visible dans le tableau de bord, et la surveillance GitHub la relève par
 * l'adresse /api/sante.
 */
const HEURE = 3_600_000;
/**
 * Temps pendant lequel une alerte reste signalée à la surveillance extérieure. GitHub, prié
 * de passer toutes les heures, passe en pratique toutes les 4 à 9 heures : plus court, des
 * alertes se perdraient. Plus long que le repos (20 heures), pour qu'un souci qui dure garde
 * un seul ticket ouvert au lieu de le fermer et de le rouvrir.
 */
export const DUREE_SIGNALEMENT = 26 * HEURE;

/** Met le message au format attendu par le canal. */
export function preparerEnvoi(adresse, titre, texte) {
  let u;
  try { u = new URL(adresse); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const envoi = (url, corps) => ({ url, options: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), signal: AbortSignal.timeout(8000) } });
  if (/(^|\.)discord(app)?\.com$/.test(u.hostname)) return envoi(u.href, { content: `**${titre}**\n${texte}`.slice(0, 1900), allowed_mentions: { parse: [] } });
  if (/(^|\.)slack\.com$/.test(u.hostname)) return envoi(u.href, { text: `*${titre}*\n${texte}`.slice(0, 3000) });
  const sujet = u.pathname.slice(1);
  return /^[\w-]{1,64}$/.test(sujet) ? envoi(u.origin, { topic: sujet, title: titre, message: texte.slice(0, 3000), priority: 4, tags: ['warning'] }) : null;
}

/** Rend vrai si un message est parti. */
export async function alerter(env, sujet, titre, texte, { repos = 20 * HEURE, maintenant = Date.now() } = {}) {
  const cle = `alerte:${sujet}`;
  const avant = await env.BASE.prepare('SELECT modifie_le FROM etat WHERE cle = ?').bind(cle).first();
  if (avant && maintenant - avant.modifie_le < repos) return false;
  await noter(env, cle, `${titre} — ${texte}`.slice(0, 500), maintenant);
  const envoi = env.ALERTE_URL ? preparerEnvoi(env.ALERTE_URL, titre, texte) : null;
  if (!envoi) return false;
  try { return (await fetch(envoi.url, envoi.options)).ok; } catch { return false; }
}

export const noter = (env, cle, valeur, maintenant = Date.now()) => env.BASE.prepare('INSERT INTO etat (cle, valeur, modifie_le) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET valeur = excluded.valeur, modifie_le = excluded.modifie_le')
  .bind(cle, String(valeur), maintenant).run();
