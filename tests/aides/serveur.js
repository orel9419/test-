/** Serveur d'essai : la vraie base SQLite de Node, présentée comme celle de l'hébergeur (Cloudflare D1). */
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { traiter } from '../../serveur/index.mjs';
import { oublierLimites } from '../../serveur/securite.mjs';
import { oublierMesures } from '../../serveur/mesure.mjs';

const MIGRATIONS = new URL('../../serveur/migrations/', import.meta.url);

export function baseDEssai() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(MIGRATIONS).sort()) db.exec(readFileSync(new URL(f, MIGRATIONS), 'utf8'));
  const base = { db, tailleForcee: null, enPanne: false };
  const executer = (sql, valeurs) => {
    if (base.enPanne) throw new Error('D1_ERROR: base indisponible');
    if (valeurs.some((v) => v === undefined)) throw new Error('D1_TYPE_ERROR: undefined');
    const st = db.prepare(sql);
    // « ?1 » est un paramètre nommé pour Node, un rang pour D1
    const args = /\?\d/.test(sql) ? [Object.fromEntries(valeurs.map((v, i) => [`?${i + 1}`, v]).filter(([k]) => sql.includes(k)))] : valeurs;
    const lecture = /^\s*(SELECT|WITH|PRAGMA)/i.test(sql);
    let results = [];
    let changes = 0;
    if (lecture) results = st.all(...args);
    else if (/RETURNING/i.test(sql)) { results = st.all(...args); changes = Number(db.prepare('SELECT changes() AS n').get().n); } else changes = Number(st.run(...args).changes);
    const size = base.tailleForcee ?? Number(db.prepare('PRAGMA page_count').get().page_count) * 4096;
    return { success: true, results: results.map((l) => ({ ...l })), meta: { changes, size_after: size } };
  };
  const preparer = (sql, valeurs = []) => ({
    sql, valeurs,
    bind: (...v) => preparer(sql, v),
    all: async () => executer(sql, valeurs),
    run: async () => executer(sql, valeurs),
    first: async (colonne) => { const l = executer(sql, valeurs).results[0] ?? null; return colonne && l ? l[colonne] : l; },
  });
  base.prepare = preparer;
  base.batch = async (requetes) => {
    db.exec('BEGIN');
    try { const r = requetes.map((q) => executer(q.sql, q.valeurs)); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
  };
  base.lignes = (sql, ...v) => executer(sql, v).results;
  return base;
}

export const ORIGINE = 'https://jeu.exemple';

/** @returns un serveur prêt à recevoir des requêtes : `await s.demander('PUT', '/api/…', corps, enTetes)`. */
export function serveurDEssai(env = {}) {
  oublierLimites();
  oublierMesures();
  const base = baseDEssai();
  const taches = [];
  const complet = { BASE: base, VERSION: 'essai', DELAI_MESURE: '0', FICHIERS: { fetch: async () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }) }, ...env };
  const ctx = { waitUntil: (p) => { taches.push(p); } };
  return {
    base, env: complet, ctx,
    demander: (methode, chemin, corps, enTetes = {}) => traiter(new Request(`${ORIGINE}${chemin}`, {
      method: methode, body: corps === undefined ? undefined : typeof corps === 'string' ? corps : JSON.stringify(corps),
      headers: { 'CF-Connecting-IP': '192.0.2.1', 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', ...(methode === 'GET' ? {} : { Origin: ORIGINE, 'Sec-Fetch-Site': 'same-origin' }), ...enTetes },
    }), complet, ctx),
    /** Attend les tâches laissées pour après la réponse. */
    finir: async () => { while (taches.length) await Promise.all(taches.splice(0)); },
  };
}
