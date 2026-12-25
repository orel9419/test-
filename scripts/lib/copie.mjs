/**
 * Copie de secours de la base : lecture table par table, compression, chiffrement, et
 * l'inverse. Le format est le nôtre plutôt qu'un fichier SQL : l'hébergeur refuse les
 * instructions de plus de 100 Ko, qu'une seule partie sauvegardée peut dépasser.
 *
 * Contenu : une première ligne d'en-tête, puis une ligne JSON par enregistrement,
 * compressées (gzip), puis chiffrées (AES-256-GCM, clé tirée du secret par scrypt).
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';

/** Tables et colonnes, dans l'ordre où elles se relisent ; `cle` sert à avancer page par page. */
export const TABLES = {
  compteurs: { colonnes: ['jour', 'mesure', 'detail', 'valeur'], cle: ['jour', 'mesure', 'detail'], page: 2000 },
  erreurs: { colonnes: ['empreinte', 'message', 'pile', 'contexte', 'page', 'version', 'navigateur', 'nombre', 'premiere_le', 'derniere_le', 'resolue_le'], cle: ['empreinte'], page: 200 },
  licences: { colonnes: ['empreinte', 'session', 'paiement', 'centimes', 'devise', 'etat', 'cree_le', 'modifie_le'], cle: ['empreinte'], page: 1000 },
  revenus: { colonnes: ['jour', 'source', 'centimes', 'devise', 'affichages', 'clics', 'releve_le'], cle: ['jour', 'source'], page: 1000 },
  etat: { colonnes: ['cle', 'valeur', 'modifie_le'], cle: ['cle'], page: 200 },
  sauvegardes: { colonnes: ['empreinte', 'version', 'taille', 'cree_le', 'mis_a_jour_le', 'utilise_le', 'contenu'], cle: ['empreinte'], page: 40, volumineuse: true },
};
const PARAMETRES_MAX = 100;
const ENTETE = 'copie-chef-de-gouvernement';
const VERSION = 1;

/**
 * @param lire (sql, params) → lignes
 * @param {{ complete?: boolean, maintenant?: number }} options une copie « légère » laisse les parties de côté
 */
export async function copier(lire, { complete = true, maintenant = Date.now() } = {}) {
  const lignes = [JSON.stringify({ format: ENTETE, version: VERSION, date: new Date(maintenant).toISOString(), complete })];
  const nombres = {};
  for (const [table, { colonnes, cle, page, volumineuse }] of Object.entries(TABLES)) {
    if (volumineuse && !complete) continue;
    nombres[table] = 0;
    let apres = null;
    for (;;) {
      // Reprise après la dernière ligne lue : une table qui change pendant la copie ne décale rien
      const ou = apres ? ` WHERE (${cle.join(', ')}) > (${cle.map(() => '?').join(', ')})` : '';
      const lues = await lire(`SELECT ${colonnes.join(', ')} FROM ${table}${ou} ORDER BY ${cle.join(', ')} LIMIT ${page}`, apres ?? []);
      for (const l of lues) lignes.push(JSON.stringify([table, ...colonnes.map((c) => l[c])]));
      nombres[table] += lues.length;
      if (lues.length < page) break;
      apres = cle.map((c) => lues.at(-1)[c]);
    }
  }
  return { texte: `${lignes.join('\n')}\n`, nombres };
}

const cleDe = (secret, sel) => scryptSync(secret, sel, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });

/** Fichier : « CDG1 », sel (16 octets), vecteur (12), sceau (16), contenu. */
export function chiffrer(texte, secret) {
  if (typeof secret !== 'string' || secret.length < 24) throw new Error('Le secret de la copie doit compter au moins 24 caractères.');
  const sel = randomBytes(16);
  const vecteur = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', cleDe(secret, sel), vecteur);
  const corps = Buffer.concat([c.update(gzipSync(texte, { level: 9 })), c.final()]);
  return Buffer.concat([Buffer.from('CDG1'), sel, vecteur, c.getAuthTag(), corps]);
}

export function dechiffrer(fichier, secret) {
  if (fichier.length < 49 || fichier.subarray(0, 4).toString() !== 'CDG1') throw new Error('Ce fichier n\'est pas une copie de secours.');
  const d = createDecipheriv('aes-256-gcm', cleDe(secret, fichier.subarray(4, 20)), fichier.subarray(20, 32));
  d.setAuthTag(fichier.subarray(32, 48));
  try { return gunzipSync(Buffer.concat([d.update(fichier.subarray(48)), d.final()])).toString('utf8'); } catch { throw new Error('Copie illisible : mauvais secret, ou fichier abîmé.'); }
}

/** Relit une copie : { entete, lignes: [table, valeurs][] }. Tables et colonnes inconnues refusées. */
export function lireCopie(texte) {
  const [premiere, ...suite] = texte.split('\n').filter(Boolean);
  const entete = JSON.parse(premiere ?? 'null');
  if (entete?.format !== ENTETE || entete.version !== VERSION) throw new Error('Format de copie inconnu.');
  const lignes = suite.map((l) => {
    const [table, ...valeurs] = JSON.parse(l);
    if (!Object.hasOwn(TABLES, table) || valeurs.length !== TABLES[table].colonnes.length) throw new Error(`Ligne inattendue dans la copie (${String(table).slice(0, 20)}).`);
    return [table, valeurs];
  });
  return { entete, lignes };
}

/**
 * Remet une copie en place. Ce qui existe déjà dans la base n'est pas remplacé : la base
 * peut donc avoir continué de servir, et l'opération se relance sans dommage.
 * @param ecrire (requetes: { sql, params }[]) → rien ; appelé par groupes de 40 au plus
 */
export async function restaurer(ecrire, { lignes }) {
  const nombres = {};
  for (const [table, { colonnes, volumineuse }] of Object.entries(TABLES)) {
    const siennes = lignes.filter(([t]) => t === table).map(([, v]) => v);
    const parRequete = Math.floor(PARAMETRES_MAX / colonnes.length);
    const requetes = [];
    for (let i = 0; i < siennes.length; i += parRequete) {
      const lot = siennes.slice(i, i + parRequete);
      requetes.push({ sql: `INSERT INTO ${table} (${colonnes.join(', ')}) VALUES ${lot.map(() => `(${colonnes.map(() => '?').join(', ')})`).join(', ')} ON CONFLICT DO NOTHING`, params: lot.flat() });
    }
    const parEnvoi = volumineuse ? 3 : 40;
    for (let i = 0; i < requetes.length; i += parEnvoi) await ecrire(requetes.slice(i, i + parEnvoi));
    if (siennes.length) nombres[table] = siennes.length;
  }
  return nombres;
}
