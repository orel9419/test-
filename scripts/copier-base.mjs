/**
 * Copie de secours chiffrée de la base, et remise en place.
 *
 *   node scripts/copier-base.mjs                         copie complète, dans copies/
 *   node scripts/copier-base.mjs --legere                sans les parties sauvegardées en ligne
 *   node scripts/copier-base.mjs --lire <fichier>        dit ce que contient une copie
 *   node scripts/copier-base.mjs --restaurer <fichier>   la remet dans la base, sans rien écraser
 *
 * L'hébergeur permet déjà de revenir à n'importe quelle minute des sept derniers jours
 * (docs/exploitation.md). Ces copies-ci protègent d'autre chose : un compte fermé, une base
 * supprimée. Elles sont gardées ailleurs, et illisibles sans le secret CLE_COPIES (à défaut,
 * CLE_ADMIN).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerClient } from './lib/cloudflare.mjs';
import { chiffrer, copier, dechiffrer, lireCopie, restaurer } from './lib/copie.mjs';
import { NOM } from './deployer.mjs';

const DOSSIER = fileURLToPath(new URL('../copies/', import.meta.url));
/** Au-delà, les copies complètes ne tiennent plus dans le stockage gratuit de GitHub (500 Mo en tout). */
export const TAILLE_MAX = 150_000_000;

const resumer = (nombres) => Object.entries(nombres).map(([t, n]) => `${t} ${n}`).join(', ');

export async function copierBase(client, base, secret, { complete = true, maintenant = Date.now() } = {}) {
  let entiere = complete;
  if (complete) {
    const [{ octets }] = await client.requete(base, 'SELECT COALESCE(SUM(taille), 0) AS octets FROM sauvegardes');
    if (octets > TAILLE_MAX) entiere = false;
  }
  const { texte, nombres } = await copier((sql, params) => client.requete(base, sql, params), { complete: entiere, maintenant });
  const fichier = chiffrer(texte, secret);
  // Une copie que l'on ne sait pas relire ne protège de rien : on la relit tout de suite
  const relue = lireCopie(dechiffrer(fichier, secret));
  if (relue.lignes.length !== Object.values(nombres).reduce((a, n) => a + n, 0)) throw new Error('La copie relue ne contient pas toutes les lignes.');
  if (entiere) await client.requete(base, 'INSERT INTO etat (cle, valeur, modifie_le) VALUES (\'copie-de-secours\', ?, ?) ON CONFLICT DO UPDATE SET valeur = excluded.valeur, modifie_le = excluded.modifie_le', [resumer(nombres), maintenant]);
  return { fichier, nombres, entiere, nom: `copie-${new Date(maintenant).toISOString().slice(0, 10)}-${entiere ? 'complete' : 'legere'}.cdg` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [action, chemin] = process.argv.slice(2);
  const secret = process.env.CLE_COPIES || process.env.CLE_ADMIN;
  try {
    const exigerSecret = () => { if (!secret) throw new Error('CLE_COPIES (ou CLE_ADMIN) est absent : une copie ne se fait que chiffrée.'); };
    if (action) exigerSecret();
    if (action === '--lire') {
      const { entete, lignes } = lireCopie(dechiffrer(readFileSync(chemin), secret));
      const n = {};
      for (const [t] of lignes) n[t] = (n[t] ?? 0) + 1;
      console.log(`Copie ${entete.complete ? 'complète' : 'légère'} du ${entete.date.slice(0, 16).replace('T', ' à ')} UTC : ${resumer(n)}.`);
    } else {
      const client = creerClient({ jeton: process.env.CLOUDFLARE_API_TOKEN, compte: process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || null });
      const nom = process.env.NOM_SERVICE?.trim() || NOM;
      const base = await client.trouverBase(nom);
      if (!base) {
        if (action === '--restaurer') throw new Error(`Aucune base « ${nom} » : lancez d'abord « npm run deployer », qui la crée.`);
        // Site pas encore ouvert : rien à copier, donc rien à reprocher, même sans secret
        console.log('Aucune base à copier pour l\'instant.');
      } else if (action === '--restaurer') {
        const n = await restaurer((requetes) => client.lot(base, requetes), lireCopie(dechiffrer(readFileSync(chemin), secret)));
        console.log(`Remis en place (ce qui existait déjà n'a pas été touché) : ${resumer(n)}.`);
      } else {
        exigerSecret();
        const c = await copierBase(client, base, secret, { complete: action !== '--legere' });
        mkdirSync(DOSSIER, { recursive: true });
        writeFileSync(join(DOSSIER, c.nom), c.fichier, { mode: 0o600 });
        console.log(`${c.nom} : ${(c.fichier.length / 1000).toFixed(0)} Ko, relue avec succès (${resumer(c.nombres)}).`);
        if (action !== '--legere' && !c.entiere) console.log('::warning::Trop de parties sauvegardées pour une copie complète sur GitHub : voir « Quand le jeu grandit » dans docs/exploitation.md.');
      }
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
