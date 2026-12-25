/**
 * Dépannage sans terminal, lancé depuis GitHub (.github/workflows/depannage.yml) :
 *
 *   node scripts/depanner.mjs site                        remet la version précédente du site
 *   node scripts/depanner.mjs base 2027-01-15T08:00:00Z   ramène la base à cette heure
 *   node scripts/depanner.mjs base <repère>               annule un retour, avec le repère qu'il a affiché
 */
import { fileURLToPath } from 'node:url';
import { creerClient } from './lib/cloudflare.mjs';
import { lancer, NOM } from './deployer.mjs';

const REPERE = /^[0-9a-f]{8}(-[0-9a-f]{4,64})+$/i;
/** Lit ce qui est demandé pour la base : une date universelle passée, ou un repère. */
export function lireMoment(texte, maintenant = Date.now()) {
  const t = String(texte ?? '').trim();
  if (REPERE.test(t)) return { repere: t };
  const date = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z$/.test(t) ? new Date(t) : null;
  if (!date || Number.isNaN(date.getTime())) throw new Error('Heure attendue sous la forme 2027-01-15T08:00Z (heure universelle : une heure de moins qu\'à Paris en hiver, deux en été).');
  if (date.getTime() > maintenant) throw new Error('Cette heure est dans le futur.');
  if (maintenant - date.getTime() > 30 * 86_400_000) throw new Error('L\'hébergeur ne garde que les sept derniers jours (trente avec l\'offre payante). Au-delà : une copie de secours (docs/exploitation.md, « Restaurer »).');
  return { date: date.toISOString() };
}

export async function ramenerBase(client, base, texte, maintenant = Date.now()) {
  const { repere, date } = lireMoment(texte, maintenant);
  return client.revenir(base, repere ?? await client.repere(base, date));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [quoi, moment] = process.argv.slice(2);
  const nom = process.env.NOM_SERVICE?.trim() || NOM;
  try {
    const client = creerClient({ jeton: process.env.CLOUDFLARE_API_TOKEN, compte: process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || null });
    if (quoi === 'site') {
      lancer(['rollback', '--name', nom, '--yes', '--message', 'Retour demandé à la main'], { CLOUDFLARE_ACCOUNT_ID: await client.lireCompte() });
      console.log('La version précédente du site est remise en place. La prochaine mise en ligne la remplacera.');
    } else if (quoi === 'base') {
      const base = await client.trouverBase(nom);
      if (!base) throw new Error(`Aucune base « ${nom} ».`);
      const avant = await ramenerBase(client, base, moment);
      console.log(`La base est revenue au moment demandé. Pour annuler, recommencez en donnant ce repère à la place de l'heure :\n${avant}`);
    } else throw new Error('Préciser « site » ou « base ».');
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
