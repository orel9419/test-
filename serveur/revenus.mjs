/**
 * Relevé automatique des revenus publicitaires, par l'interface officielle de Google
 * (AdSense Management API v2, méthode accounts.reports.generate, accès en lecture seule).
 * Les ventes de la version sans publicité sont ajoutées par serveur/premium.mjs.
 *
 * Secrets nécessaires : ADSENSE_CLIENT_ID, ADSENSE_CLIENT_SECRET, ADSENSE_REFRESH_TOKEN et
 * ADSENSE_COMPTE (« accounts/pub-… »). La marche à suivre est dans docs/monetisation.md.
 */
export const adsenseConfigure = (env) => Boolean(env.ADSENSE_CLIENT_ID && env.ADSENSE_CLIENT_SECRET && env.ADSENSE_REFRESH_TOKEN && /^accounts\/pub-\d{16}$/.test(env.ADSENSE_COMPTE ?? ''));

/** Transforme le rapport de Google en lignes de la table « revenus ». */
export function lireRapport(rapport) {
  const noms = (rapport.headers ?? []).map((h) => h.name);
  const devise = rapport.headers?.find((h) => h.name === 'ESTIMATED_EARNINGS')?.currencyCode ?? 'EUR';
  return (rapport.rows ?? []).map((ligne) => {
    const v = Object.fromEntries(noms.map((n, i) => [n, ligne.cells[i]?.value]));
    return { jour: v.DATE, centimes: Math.round(Number(v.ESTIMATED_EARNINGS ?? 0) * 100), devise, affichages: Number(v.IMPRESSIONS ?? 0), clics: Number(v.CLICKS ?? 0) };
  }).filter((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.jour ?? '') && Number.isFinite(l.centimes));
}

/** Relit les sept derniers jours : Google corrige ses estimations pendant quelques jours. Rend le nombre de jours relevés. */
export async function releverAdsense(env, maintenant = Date.now()) {
  if (!adsenseConfigure(env)) return null;
  const jeton = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ client_id: env.ADSENSE_CLIENT_ID, client_secret: env.ADSENSE_CLIENT_SECRET, refresh_token: env.ADSENSE_REFRESH_TOKEN, grant_type: 'refresh_token' }),
  });
  if (!jeton.ok) throw new Error(`AdSense : autorisation refusée (${jeton.status}). Le jeton de renouvellement est peut-être expiré.`);
  const { access_token: acces } = await jeton.json();
  const demande = new URLSearchParams([['dateRange', 'LAST_7_DAYS'], ['dimensions', 'DATE'], ['metrics', 'ESTIMATED_EARNINGS'], ['metrics', 'IMPRESSIONS'], ['metrics', 'CLICKS'], ['currencyCode', 'EUR']]);
  const reponse = await fetch(`https://adsense.googleapis.com/v2/${env.ADSENSE_COMPTE}/reports:generate?${demande}`, { headers: { Authorization: `Bearer ${acces}` }, signal: AbortSignal.timeout(10_000) });
  if (!reponse.ok) throw new Error(`AdSense : relevé refusé (${reponse.status}).`);
  const lignes = lireRapport(await reponse.json());
  if (lignes.length) {
    await env.BASE.batch(lignes.map((l) => env.BASE.prepare(`INSERT INTO revenus (jour, source, centimes, devise, affichages, clics, releve_le) VALUES (?, 'publicite', ?, ?, ?, ?, ?)
      ON CONFLICT DO UPDATE SET centimes = excluded.centimes, devise = excluded.devise, affichages = excluded.affichages, clics = excluded.clics, releve_le = excluded.releve_le`)
      .bind(l.jour, l.centimes, l.devise, l.affichages, l.clics, maintenant)));
  }
  return lignes.length;
}
