/**
 * Tableau de bord privé : connexion par une clé longue et aléatoire (secret CLE_ADMIN),
 * puis cookie signé valable douze heures. Changer la clé ferme toutes les sessions.
 */
import { ErreurHTTP, decalerJour, hmac, enHexa, jourParis, json, lireJSON, memeTexte, sha256, EN_TETES_API } from './outils.mjs';
import { exigerMemeOrigine, limiter } from './securite.mjs';
import { alerter } from './alertes.mjs';
import { CAPACITE_MO } from './sauvegardes.mjs';
import { ECRITURES_PAR_JOUR } from './mesure.mjs';
import { adsenseConfigure } from './revenus.mjs';

const COOKIE = '__Host-admin';
const DUREE = 12 * 3600;
export const LONGUEUR_CLE = 24;

const cleAdmin = (env) => {
  if (typeof env.CLE_ADMIN !== 'string' || env.CLE_ADMIN.length < LONGUEUR_CLE) throw new ErreurHTTP(503, 'Tableau de bord désactivé : le secret CLE_ADMIN est absent ou trop court.');
  return env.CLE_ADMIN;
};
const signer = async (env, expire) => enHexa(await hmac(`session-admin:${cleAdmin(env)}`, String(expire)));
const poser = (valeur, duree) => `${COOKIE}=${valeur}; Path=/; Max-Age=${duree}; Secure; HttpOnly; SameSite=Strict`;

async function connexion(requete, env) {
  await limiter(requete, env, 'connexion');
  const { cle } = await lireJSON(requete, 1000);
  const [recue, attendue] = await Promise.all([sha256(String(cle ?? '')), sha256(cleAdmin(env))]);
  if (!memeTexte(recue, attendue)) throw new ErreurHTTP(401, 'Clé incorrecte.');
  const expire = Math.floor(Date.now() / 1000) + DUREE;
  return json({ ok: true }, 200, { 'Set-Cookie': poser(`${expire}.${await signer(env, expire)}`, DUREE) });
}

async function exigerSession(requete, env) {
  const [expire, signature] = (requete.headers.get('Cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d{1,12}\\.[0-9a-f]{64})(?:;|$)`))?.[1].split('.') ?? [];
  if (!expire || Number(expire) * 1000 < Date.now() || !memeTexte(signature, await signer(env, expire))) throw new ErreurHTTP(401, 'Connexion nécessaire.');
}

const borner = (texte) => Math.min(760, Math.max(1, Math.round(Number(texte)) || 30));

/** Tout ce qu'affiche le tableau de bord, en un seul aller-retour avec la base. */
export async function tableau(env, jours, maintenant = Date.now()) {
  const fin = jourParis(maintenant);
  const debut = decalerJour(fin, 1 - jours);
  const finAvant = decalerJour(debut, -1);
  const debutAvant = decalerJour(debut, -jours);
  const hier = maintenant - 86_400_000;
  const q = (sql, ...v) => env.BASE.prepare(sql).bind(...v);
  const r = await env.BASE.batch([
    q(`SELECT jour, mesure, detail, valeur FROM compteurs WHERE jour BETWEEN ? AND ? AND (mesure IN ('partie') OR (mesure = 'visiteur' AND detail IN ('jour', 'nouveau')))`, debut, fin),
    q(`SELECT jour, mesure, SUM(valeur) AS valeur FROM compteurs WHERE jour BETWEEN ? AND ? AND mesure IN ('page', 'visite') GROUP BY jour, mesure`, debut, fin),
    q(`SELECT mesure, detail, SUM(valeur) AS valeur FROM compteurs WHERE jour BETWEEN ? AND ? AND mesure <> 'interne' GROUP BY mesure, detail ORDER BY valeur DESC LIMIT 600`, debut, fin),
    q(`SELECT mesure, detail, SUM(valeur) AS valeur FROM compteurs WHERE jour BETWEEN ? AND ? AND mesure IN ('page', 'visite', 'visiteur', 'partie') GROUP BY mesure, detail`, debutAvant, finAvant),
    q(`SELECT COUNT(*) AS nombre, COALESCE(SUM(taille), 0) AS octets, COALESCE(SUM(cree_le > ?1), 0) AS nouvelles, COALESCE(SUM(mis_a_jour_le > ?1), 0) AS actives FROM sauvegardes`, hier),
    q(`SELECT empreinte, message, pile, contexte, page, version, navigateur, nombre, premiere_le, derniere_le, resolue_le FROM erreurs ORDER BY resolue_le IS NOT NULL, derniere_le DESC LIMIT 50`),
    q(`SELECT jour, source, centimes, devise, affichages, clics FROM revenus WHERE jour BETWEEN ? AND ? ORDER BY jour`, debut, fin),
    q(`SELECT source, SUM(centimes) AS centimes FROM revenus WHERE jour BETWEEN ? AND ? GROUP BY source`, debutAvant, finAvant),
    q(`SELECT cle, valeur, modifie_le FROM etat WHERE cle <> 'reglages'`), // les réglages du site peuvent nommer l'éditeur : inutiles ici
    q(`SELECT detail, valeur FROM compteurs WHERE jour = ? AND mesure = 'interne'`, fin),
  ]);
  const [parties, frequentation, details, avant, sauvegardes, erreurs, revenus, revenusAvant, etat, interne] = r.map((x) => x.results);
  const internes = Object.fromEntries(interne.map((l) => [l.detail, l.valeur]));
  return {
    periode: { jours, debut, fin, debutAvant, finAvant },
    series: [...parties, ...frequentation],
    details,
    avant,
    sauvegardes: sauvegardes[0],
    erreurs,
    revenus,
    revenusAvant,
    etat: Object.fromEntries(etat.map((l) => [l.cle, { valeur: l.valeur, le: l.modifie_le }])),
    technique: {
      version: env.VERSION ?? 'locale',
      base: { octets: r[0].meta?.size_after ?? null, capacite: (Number(env.CAPACITE_MO) || CAPACITE_MO) * 1_000_000 },
      ecritures: { nombre: internes.ecritures ?? 0, plafond: Number(env.ECRITURES_PAR_JOUR) || ECRITURES_PAR_JOUR },
      services: { alertes: Boolean(env.ALERTE_URL), adsense: adsenseConfigure(env), premium: Boolean(env.STRIPE_SECRET_WEBHOOK && env.CLE_PREMIUM), limiteur: Boolean(env.LIMITE_LECTURE) },
    },
  };
}

const enCSV = (lignes) => `\uFEFF${lignes.map((l) => l.map((x) => (/[";\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x)).join(';')).join('\r\n')}\r\n`;

async function exporter(env, jours) {
  const debut = decalerJour(jourParis(), 1 - jours);
  const [compteurs, revenus] = await env.BASE.batch([
    env.BASE.prepare('SELECT jour, mesure, detail, valeur FROM compteurs WHERE jour >= ? AND mesure <> \'interne\' ORDER BY jour, mesure, detail LIMIT 50000').bind(debut),
    env.BASE.prepare('SELECT jour, source, centimes, devise FROM revenus WHERE jour >= ? ORDER BY jour, source').bind(debut),
  ]);
  const lignes = [['jour', 'mesure', 'detail', 'valeur'], ...compteurs.results.map((l) => [l.jour, l.mesure, l.detail, l.valeur]),
    ...revenus.results.map((l) => [l.jour, `revenu (${l.devise})`, l.source, (l.centimes / 100).toFixed(2).replace('.', ',')])];
  return new Response(enCSV(lignes), { headers: { ...EN_TETES_API, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="statistiques-${jourParis()}.csv"` } });
}

export async function administrer(requete, env, ctx, url, chemin) {
  const { method } = requete;
  if (method !== 'GET') exigerMemeOrigine(requete, url);
  if (method === 'POST' && chemin === 'connexion') return connexion(requete, env);
  if (method === 'POST' && chemin === 'deconnexion') return json({ ok: true }, 200, { 'Set-Cookie': poser('', 0) });
  await exigerSession(requete, env);
  await limiter(requete, env, 'lecture');
  const jours = borner(url.searchParams.get('jours'));
  if (method === 'GET' && chemin === 'tableau') return json(await tableau(env, jours));
  if (method === 'GET' && chemin === 'export.csv') return exporter(env, jours);
  const erreur = chemin.match(/^erreurs\/([0-9a-f]{32})$/)?.[1];
  if (method === 'POST' && erreur) {
    const { resolue } = await lireJSON(requete, 200);
    await env.BASE.prepare('UPDATE erreurs SET resolue_le = ? WHERE empreinte = ?').bind(resolue ? Date.now() : null, erreur).run();
    return json({ ok: true });
  }
  if (method === 'POST' && chemin === 'essai-alerte') {
    return json({ envoyee: await alerter(env, 'essai', 'Essai d\'alerte', 'Si vous lisez ce message, les alertes du jeu vous parviennent.', { repos: 0 }) });
  }
  throw new ErreurHTTP(404, 'Adresse inconnue.');
}
