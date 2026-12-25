/** Rapports d'erreur du jeu et du serveur : regroupés, sans donnée personnelle, supprimés après 90 jours. */
import { nettoyer } from '../src/plateforme/erreurs.js';
import { RUBRIQUES_SITE } from '../src/plateforme/evenements.js';
import { ErreurHTTP, familleNavigateur, lireJSON, sha256 } from './outils.mjs';
import { exigerMemeOrigine, limiter } from './securite.mjs';

/** Erreurs différentes conservées en même temps : un flot d'erreurs inventées ne remplit pas la base. */
export const ERREURS_CONSERVEES = 400;

/** Même message au même endroit du même programme : même erreur. Les numéros de ligne ne comptent pas. */
const signature = (r) => sha256([r.contexte, r.message.replace(/\d+/g, '#'), r.pile.split('\n').slice(1, 3).join('|').replace(/[-\w]*\.js|:\d+/g, '')].join('\n'));

export async function enregistrerErreur(env, rapport, maintenant = Date.now()) {
  const r = {
    message: nettoyer(rapport.message, 300).trim(), pile: nettoyer(rapport.pile, 1500), contexte: nettoyer(rapport.contexte, 60),
    page: RUBRIQUES_SITE.includes(rapport.page) || rapport.page === 'serveur' ? rapport.page : '', version: nettoyer(rapport.version, 40).replace(/[^\w.-]/g, ''), navigateur: rapport.navigateur ?? '',
  };
  if (!r.message) return false;
  const empreinte = (await signature(r)).slice(0, 32);
  // Une erreur marquée comme réglée qui revient se rouvre d'elle-même
  const { meta } = await env.BASE.prepare(`INSERT INTO erreurs (empreinte, message, pile, contexte, page, version, navigateur, premiere_le, derniere_le)
      SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8
      WHERE EXISTS (SELECT 1 FROM erreurs WHERE empreinte = ?1) OR (SELECT COUNT(*) FROM erreurs) < ?9
      ON CONFLICT DO UPDATE SET nombre = nombre + 1, derniere_le = excluded.derniere_le, version = excluded.version, navigateur = excluded.navigateur, resolue_le = NULL`)
    .bind(empreinte, r.message, r.pile, r.contexte, r.page, r.version, r.navigateur, maintenant, ERREURS_CONSERVEES).run();
  return (meta?.changes ?? 0) > 0;
}

export async function recevoirErreur(requete, env, ctx, url) {
  exigerMemeOrigine(requete, url);
  await limiter(requete, env, 'ecriture');
  const rapport = await lireJSON(requete, 6000);
  const navigateur = familleNavigateur(requete.headers.get('User-Agent') ?? '');
  if (!rapport || typeof rapport.message !== 'string') throw new ErreurHTTP(400, 'Contenu illisible.');
  if (navigateur !== 'robot') ctx.waitUntil(enregistrerErreur(env, { ...rapport, page: rapport.page === 'serveur' ? '' : rapport.page, navigateur }));
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
