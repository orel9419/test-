/**
 * Sauvegardes en ligne : le serveur garde un contenu chiffré qu'il ne sait pas lire.
 * Le protocole est décrit dans src/plateforme/sauvegardeEnLigne.js.
 *
 *   GET    /api/sauvegardes/:id        contenu (base64), version dans l'en-tête X-Version
 *   GET    /api/sauvegardes/:id/etat   version, date et taille, sans le contenu
 *   PUT    /api/sauvegardes/:id        X-Version: nouvelle  crée ; X-Version: 12  remplace la version 12 ;
 *                                      X-Version: toutes  remplace quelle que soit la version
 *   DELETE /api/sauvegardes/:id
 *
 * L'en-tête est propre au jeu : If-Match et If-None-Match, prévus pour cela par HTTP, peuvent
 * être interprétés en chemin par le réseau de l'hébergeur.
 */
import { ErreurHTTP, json, lireTexte, sha256, jourParis, EN_TETES_API, JOUR } from './outils.mjs';
import { exigerMemeOrigine, limiter } from './securite.mjs';

/** Base64 de 600 000 octets chiffrés. */
export const TAILLE_MAX = 800_000;
/** Place réservée aux sauvegardes : la base gratuite s'arrête à 500 Mo. Réglable par CAPACITE_MO. */
export const CAPACITE_MO = 420;
/** Volume de nouvelles sauvegardes accepté par jour : une attaque ne remplit pas la base en une nuit. */
export const NOUVEAUX_MO_PAR_JOUR = 80;
export const CONSERVATION = 365 * JOUR;

const MO = 1_000_000;
const absente = () => new ErreurHTTP(404, 'Aucune sauvegarde pour ce code.');

async function creer(env, empreinte, contenu, maintenant) {
  const jour = jourParis(maintenant);
  const { results, meta } = await env.BASE.prepare('SELECT valeur FROM compteurs WHERE jour = ? AND mesure = ? AND detail = ?').bind(jour, 'interne', 'octets-crees').all();
  const plein = (meta?.size_after ?? 0) > (Number(env.CAPACITE_MO) || CAPACITE_MO) * MO;
  if (plein || (results[0]?.valeur ?? 0) + contenu.length > NOUVEAUX_MO_PAR_JOUR * MO) {
    throw new ErreurHTTP(507, 'Le service de sauvegarde est complet pour le moment.');
  }
  const [insertion] = await env.BASE.batch([
    env.BASE.prepare('INSERT INTO sauvegardes (empreinte, version, taille, cree_le, mis_a_jour_le, utilise_le, contenu) VALUES (?1, 1, ?2, ?3, ?3, ?3, ?4) ON CONFLICT (empreinte) DO NOTHING RETURNING version')
      .bind(empreinte, contenu.length, maintenant, contenu),
    env.BASE.prepare('INSERT INTO compteurs (jour, mesure, detail, valeur) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET valeur = valeur + excluded.valeur')
      .bind(jour, 'interne', 'octets-crees', contenu.length),
  ]);
  if (!insertion.results.length) throw new ErreurHTTP(412, 'Une sauvegarde existe déjà pour ce code.');
  return 1;
}

async function remplacer(env, empreinte, connue, contenu, maintenant) {
  const version = connue === 'toutes' ? null : Number(connue);
  const r = await env.BASE.prepare('UPDATE sauvegardes SET contenu = ?1, taille = ?2, version = version + 1, mis_a_jour_le = ?3, utilise_le = ?3 WHERE empreinte = ?4 AND (?5 IS NULL OR version = ?5) RETURNING version')
    .bind(contenu, contenu.length, maintenant, empreinte, version).first();
  if (r) return r.version;
  const actuelle = await env.BASE.prepare('SELECT version, mis_a_jour_le FROM sauvegardes WHERE empreinte = ?').bind(empreinte).first();
  if (!actuelle) throw absente();
  throw new ErreurHTTP(409, 'Une version plus récente existe en ligne.');
}

export async function traiterSauvegarde(requete, env, url, id, suite) {
  const maintenant = Date.now();
  const empreinte = await sha256(id);
  const { method } = requete;

  if (method === 'GET') {
    await limiter(requete, env, 'lecture');
    const colonnes = suite === 'etat' ? 'version, mis_a_jour_le, utilise_le, taille' : 'version, mis_a_jour_le, utilise_le, contenu';
    const s = await env.BASE.prepare(`SELECT ${colonnes} FROM sauvegardes WHERE empreinte = ?`).bind(empreinte).first();
    if (!s) throw absente();
    const misAJour = new Date(s.mis_a_jour_le).toISOString();
    if (suite === 'etat') return json({ version: s.version, misAJour, taille: s.taille });
    // L'usage prolonge la conservation ; une écriture par mois suffit pour le savoir
    if (maintenant - s.utilise_le > 30 * JOUR) await env.BASE.prepare('UPDATE sauvegardes SET utilise_le = ? WHERE empreinte = ?').bind(maintenant, empreinte).run();
    return new Response(s.contenu, { headers: { ...EN_TETES_API, 'Content-Type': 'text/plain; charset=utf-8', 'X-Version': `${s.version}`, 'X-Mis-A-Jour': misAJour } });
  }

  exigerMemeOrigine(requete, url);
  if (method === 'DELETE' && !suite) {
    await limiter(requete, env, 'ecriture');
    await env.BASE.prepare('DELETE FROM sauvegardes WHERE empreinte = ?').bind(empreinte).run();
    return json({ supprimee: true });
  }
  if (method === 'PUT' && !suite) {
    const connue = requete.headers.get('X-Version') ?? '';
    if (!/^(nouvelle|toutes|\d{1,9})$/.test(connue)) throw new ErreurHTTP(428, 'Précisez la version à remplacer.');
    const creation = connue === 'nouvelle';
    await limiter(requete, env, creation ? 'creation' : 'ecriture');
    const contenu = await lireTexte(requete, TAILLE_MAX);
    if (contenu.length < 40 || !/^[A-Za-z0-9+/]+={0,2}$/.test(contenu)) throw new ErreurHTTP(400, 'Contenu illisible.');
    const version = creation ? await creer(env, empreinte, contenu, maintenant) : await remplacer(env, empreinte, connue, contenu, maintenant);
    return json({ version, misAJour: new Date(maintenant).toISOString() }, creation ? 201 : 200);
  }
  throw new ErreurHTTP(405, 'Méthode non permise.', { Allow: 'GET, PUT, DELETE' });
}
