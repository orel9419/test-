/**
 * Version sans publicité.
 *
 * Stripe encaisse et prévient le serveur par un message signé (webhook). Le code remis à
 * l'acheteur se recalcule à partir de la référence du paiement et d'un secret du serveur :
 * la page de remerciement peut donc le réafficher, sans qu'il soit écrit dans la base.
 * Secrets : STRIPE_SECRET_WEBHOOK (whsec_…) et CLE_PREMIUM (longue chaîne aléatoire).
 */
import { ErreurHTTP, hmac, enHexa, jourParis, json, lireJSON, lireTexte, memeTexte, sha256 } from './outils.mjs';
import { exigerMemeOrigine, limiter } from './securite.mjs';
import { normaliserCode } from '../src/plateforme/sauvegardeEnLigne.js';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const TOLERANCE = 300; // secondes

export const premiumConfigure = (env) => Boolean(env.STRIPE_SECRET_WEBHOOK && (env.CLE_PREMIUM ?? '').length >= 24);

export async function codeDe(env, session) {
  const signes = [...(await hmac(env.CLE_PREMIUM, `licence:${session}`)).slice(0, 16)].map((o) => ALPHABET[o & 31]).join('');
  return signes.match(/.{4}/g).join('-');
}

/** Vérifie la signature d'un message de Stripe (en-tête « Stripe-Signature: t=…,v1=… »). */
export async function signatureValide(corps, enTete, secret, maintenant = Date.now()) {
  const champs = (enTete ?? '').split(',').map((x) => x.split('='));
  const t = Number(champs.find(([k]) => k === 't')?.[1]);
  if (!Number.isFinite(t) || Math.abs(maintenant / 1000 - t) > TOLERANCE) return false;
  const attendue = enHexa(await hmac(secret, `${t}.${corps}`));
  return champs.some(([k, v]) => k === 'v1' && memeTexte(v, attendue));
}

const AJOUTER_REVENU = `INSERT INTO revenus (jour, source, centimes, devise, releve_le) SELECT ?, 'premium', ?, ?, ? WHERE changes() > 0
  ON CONFLICT DO UPDATE SET centimes = centimes + excluded.centimes, releve_le = excluded.releve_le`;

/** Un même message peut arriver plusieurs fois : la seconde fois ne change rien. */
export async function traiterMessageStripe(env, evenement, maintenant = Date.now()) {
  const o = evenement?.data?.object ?? {};
  const jour = jourParis(maintenant);
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(evenement.type) && o.payment_status === 'paid' && /^cs_[\w]{10,200}$/.test(o.id ?? '')) {
    const devise = String(o.currency ?? 'eur').toUpperCase();
    await env.BASE.batch([
      env.BASE.prepare('INSERT INTO licences (empreinte, session, paiement, centimes, devise, etat, cree_le, modifie_le) VALUES (?1, ?2, ?3, ?4, ?5, \'payee\', ?6, ?6) ON CONFLICT DO NOTHING')
        .bind(await sha256(await codeDe(env, o.id)), o.id, typeof o.payment_intent === 'string' ? o.payment_intent : null, o.amount_total ?? 0, devise, maintenant),
      env.BASE.prepare(AJOUTER_REVENU).bind(jour, o.amount_total ?? 0, devise, maintenant),
    ]);
    return 'payee';
  }
  if (evenement.type === 'charge.refunded' && o.refunded === true && typeof o.payment_intent === 'string') {
    await env.BASE.batch([
      env.BASE.prepare('UPDATE licences SET etat = \'remboursee\', modifie_le = ? WHERE paiement = ? AND etat = \'payee\'').bind(maintenant, o.payment_intent),
      env.BASE.prepare(AJOUTER_REVENU).bind(jour, -(o.amount_refunded ?? 0), String(o.currency ?? 'eur').toUpperCase(), maintenant),
    ]);
    return 'remboursee';
  }
  return 'ignore';
}

export async function traiterPremium(requete, env, url, chemin) {
  if (!premiumConfigure(env)) throw new ErreurHTTP(404, 'Adresse inconnue.');
  if (chemin === 'stripe' && requete.method === 'POST') {
    const corps = await lireTexte(requete, 200_000);
    if (!await signatureValide(corps, requete.headers.get('Stripe-Signature'), env.STRIPE_SECRET_WEBHOOK)) throw new ErreurHTTP(400, 'Signature refusée.');
    return json({ recu: await traiterMessageStripe(env, JSON.parse(corps)) });
  }
  if (chemin === 'commande' && requete.method === 'GET') {
    await limiter(requete, env, 'lecture');
    const session = url.searchParams.get('session') ?? '';
    if (!/^cs_[\w]{10,200}$/.test(session)) throw new ErreurHTTP(400, 'Référence de paiement illisible.');
    const l = await env.BASE.prepare('SELECT etat FROM licences WHERE session = ?').bind(session).first();
    return json(l?.etat === 'payee' ? { etat: 'payee', code: await codeDe(env, session) } : { etat: l?.etat ?? 'attente' });
  }
  if (chemin === 'verifier' && requete.method === 'POST') {
    exigerMemeOrigine(requete, url);
    await limiter(requete, env, 'ecriture');
    const code = normaliserCode((await lireJSON(requete, 300)).code);
    const l = code ? await env.BASE.prepare('SELECT etat FROM licences WHERE empreinte = ?').bind(await sha256(code)).first() : null;
    return json({ valide: l?.etat === 'payee' });
  }
  throw new ErreurHTTP(404, 'Adresse inconnue.');
}
