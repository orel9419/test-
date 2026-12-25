/**
 * Pages HTML. Sans publicité, l'hébergeur les sert directement, sans passer par ici.
 * Avec la publicité, chaque page reçoit un jeton à usage unique : seuls les scripts qui le
 * portent s'exécutent. C'est la politique de sécurité que Google demande pour AdSense
 * (https://support.google.com/adsense/answer/16283098).
 */
import { MARQUE_JETON } from '../site/marque.mjs';

export const politiquePublicite = (jeton) => `object-src 'none'; script-src 'nonce-${jeton}' 'unsafe-inline' 'unsafe-eval' 'strict-dynamic' https: http:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;

export async function servirPage(requete, env) {
  const reponse = await env.FICHIERS.fetch(requete);
  if (!(reponse.headers.get('Content-Type') ?? '').startsWith('text/html') || !reponse.body) return reponse;
  const page = await reponse.text();
  if (!page.includes(MARQUE_JETON)) return new Response(page, reponse);
  const jeton = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const enTetes = new Headers(reponse.headers);
  enTetes.set('Content-Security-Policy', politiquePublicite(jeton));
  enTetes.set('Cache-Control', 'private, no-cache');
  enTetes.delete('ETag');
  return new Response(page.replaceAll(MARQUE_JETON, jeton), { status: reponse.status, headers: enTetes });
}
