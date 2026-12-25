/**
 * Serveur de la plateforme (Cloudflare Workers).
 *
 * Il ne reçoit que /api/… : les pages, le jeu et les images sont servis directement par
 * l'hébergeur, gratuitement et sans limite. Si ce programme tombait en panne, le jeu
 * continuerait donc de fonctionner ; seuls manqueraient la sauvegarde en ligne et les
 * statistiques. (Avec la publicité, il ajoute aussi un jeton de sécurité aux pages.)
 */
import { ErreurHTTP, json } from './outils.mjs';
import { limiter } from './securite.mjs';
import { traiterSauvegarde } from './sauvegardes.mjs';
import { recevoirMesures } from './mesure.mjs';
import { enregistrerErreur, recevoirErreur } from './erreurs.mjs';
import { administrer } from './admin.mjs';
import { traiterPremium } from './premium.mjs';
import { entretenir, sante } from './entretien.mjs';
import { servirPage } from './pages.mjs';

async function aiguiller(requete, env, ctx, url) {
  const chemin = url.pathname.slice('/api/'.length);
  const { method } = requete;
  if (chemin === 'sante' && method === 'GET') {
    await limiter(requete, env, 'lecture');
    const etat = await sante(env);
    return json(etat, etat.ok ? 200 : 503);
  }
  const sauvegarde = chemin.match(/^sauvegardes\/([0-9a-f]{64})(?:\/(etat))?$/);
  if (sauvegarde) return traiterSauvegarde(requete, env, url, sauvegarde[1], sauvegarde[2]);
  if (chemin === 'mesure' && method === 'POST') return recevoirMesures(requete, env, ctx, url);
  if (chemin === 'erreurs' && method === 'POST') return recevoirErreur(requete, env, ctx, url);
  if (chemin.startsWith('admin/')) return administrer(requete, env, ctx, url, chemin.slice('admin/'.length));
  if (chemin.startsWith('premium/')) return traiterPremium(requete, env, url, chemin.slice('premium/'.length));
  throw new ErreurHTTP(404, 'Adresse inconnue.');
}

export async function traiter(requete, env, ctx) {
  const url = new URL(requete.url);
  try {
    if (!url.pathname.startsWith('/api/')) return await servirPage(requete, env);
    return await aiguiller(requete, env, ctx, url);
  } catch (e) {
    if (e instanceof ErreurHTTP) return json({ erreur: e.message }, e.statut, e.plus);
    console.error(url.pathname.replace(/[0-9a-f]{64}/, ':id'), e);
    ctx.waitUntil(enregistrerErreur(env, { message: e?.message ?? e, pile: e?.stack, contexte: 'serveur', page: 'serveur', version: env.VERSION, navigateur: '' }).catch(() => {}));
    return json({ erreur: 'Erreur du serveur. Réessayez dans un instant.' }, 500);
  }
}

export default {
  fetch: traiter,
  scheduled: (evenement, env, ctx) => { ctx.waitUntil(entretenir(env, evenement.scheduledTime)); },
};
