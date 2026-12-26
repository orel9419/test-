/**
 * Met le site en ligne chez Cloudflare, ou met à jour celui qui existe.
 *
 *   npm run deployer               construit, envoie, vérifie
 *   npm run deployer -- --essai    s'arrête avant l'envoi et dit ce qui serait fait
 *
 * L'opération se relance sans risque : la base et l'adresse sont retrouvées, pas recréées.
 * Si la nouvelle version ne répond pas correctement, la précédente est remise en place.
 * La première ouverture demande toujours un geste volontaire (« Run workflow », ou cette
 * commande) : une simple modification du code ne peut pas rendre le site public.
 *
 * Variables : CLOUDFLARE_API_TOKEN (obligatoire), CLOUDFLARE_ACCOUNT_ID, NOM_SERVICE, les
 * réglages du site (site/configuration.mjs) et les secrets du serveur (SECRETS ci-dessous).
 * Les réglages du site ne se donnent qu'une fois : ils sont gardés dans la base, où les
 * déploiements suivants les relisent. Écrire « aucun » en efface un.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerClient } from './lib/cloudflare.mjs';
import { controlerEnLigne } from './lib/controles-en-ligne.mjs';
import { ecrireConfiguration, commandeWrangler } from './hebergeur.mjs';
import { lireConfiguration } from '../site/configuration.mjs';
import { IDENTITE } from '../src/identite.js';

/** Nom du service et de sa base. L'adresse gratuite devient « jeu.chef-de-gouvernement.workers.dev ». */
export const NOM = 'jeu';
/**
 * Adresses gratuites essayées quand le compte n'en a pas : tirées du nom du jeu. L'hébergeur,
 * lui, en propose une d'après l'adresse e-mail du compte, ce qui peut trahir son propriétaire.
 */
export function adressesGratuites(nom = IDENTITE.nom) {
  const s = nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  return [s, s.replaceAll('-', ''), `jeu-${s}`, `${s}-jeu`];
}
/** Réglages du site gardés d'un déploiement à l'autre. */
export const REGLAGES = ['SITE_URL', 'CONTACT_SITE', 'EDITEUR_JSON', 'PUBLICITE_JSON', 'PREMIUM_JSON', 'VERIFICATION_GOOGLE', 'VERIFICATION_BING'];
/** Secrets du serveur : envoyés à l'hébergeur s'ils sont donnés, sinon laissés comme ils sont. */
export const SECRETS = ['CLE_ADMIN', 'ALERTE_URL', 'ADSENSE_CLIENT_ID', 'ADSENSE_CLIENT_SECRET', 'ADSENSE_REFRESH_TOKEN', 'ADSENSE_COMPTE', 'STRIPE_SECRET_WEBHOOK', 'CLE_PREMIUM'];

/** Réglages de ce déploiement : ceux que l'on donne l'emportent sur ceux de la base. */
export function fusionnerReglages(gardes, env) {
  const r = {};
  for (const nom of REGLAGES) {
    const v = env[nom]?.trim() || gardes?.[nom];
    if (v && v !== 'aucun') r[nom] = v;
  }
  return r;
}

/** Version affichée : une date, jamais l'empreinte du commit (elle mènerait au dépôt, donc à son propriétaire). */
export const versionDuJour = (d = new Date()) => d.toISOString().slice(0, 16).replace('T', '.').replace(':', '');

const lirePlan = (xml) => new Map([...String(xml ?? '').matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(([, u, d]) => [u, d ?? '']));
/** Pages nouvelles ou modifiées depuis la version précédente, d'après les deux plans du site. */
export function pagesChangees(avant, apres) {
  const anciennes = lirePlan(avant);
  return [...lirePlan(apres)].filter(([u, d]) => anciennes.get(u) !== d).map(([u]) => u);
}

const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });
const dansGitHub = Boolean(process.env.GITHUB_ACTIONS);
/** Le journal des actions GitHub d'un dépôt public se lit par tous : ce qui relie le site à son auteur y est masqué. */
const masquer = (v) => { if (dansGitHub && v) console.log(`::add-mask::${v}`); return v; };
const dire = (texte) => console.log(texte);

/** Lance l'outil de l'hébergeur ; en cas d'échec, montre la fin de ses messages. */
export function lancer(args, env) {
  const [commande, ...debut] = commandeWrangler();
  const r = spawnSync(commande, [...debut, ...args], { env: { ...process.env, ...env, WRANGLER_SEND_METRICS: 'false', CI: 'true' }, encoding: 'utf8', maxBuffer: 20e6 });
  if (r.status !== 0) throw new Error(`« wrangler ${args.slice(0, 3).join(' ')} » a échoué :\n${`${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim().split('\n').slice(-25).join('\n')}`);
  return r.stdout;
}

export async function deployer(env = process.env, { essai = false } = {}) {
  const nom = env.NOM_SERVICE?.trim() || NOM;
  const client = creerClient({ jeton: env.CLOUDFLARE_API_TOKEN, compte: env.CLOUDFLARE_ACCOUNT_ID?.trim() || null });
  const acces = { CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: await client.lireCompte() };

  // 1. Les réglages : ceux qui sont donnés, puis ceux du déploiement précédent. Contrôlés avant de rien créer.
  let base = await client.trouverBase(nom);
  const premiere = !base;
  const lus = premiere ? [] : await client.requete(base, 'SELECT valeur FROM etat WHERE cle = \'reglages\'').catch(() => []);
  if (!lus.length && env.GITHUB_EVENT_NAME === 'push') {
    dire('::notice::Le site n\'est pas encore ouvert. Pour l\'ouvrir : Actions → Vérifier et mettre en ligne → Run workflow (docs/mise-en-ligne.md, étape 4).');
    return { url: null, envoye: false };
  }
  const reglages = fusionnerReglages(lus.length ? JSON.parse(lus[0].valeur) : null, env);
  let adresseLibre = null;
  if (!reglages.SITE_URL) {
    const gratuite = await client.sousDomaine();
    if (!gratuite) adresseLibre = adressesGratuites();
    reglages.SITE_URL = `https://${nom}.${gratuite ?? `${adresseLibre[0]}.workers.dev`}`;
  }
  const { erreurs } = lireConfiguration({ ...reglages, SERVEUR: 'oui' });
  if (erreurs.length) throw new Error(`Réglages à corriger :\n${erreurs.map((e) => `  - ${e}`).join('\n')}`);

  // 2. L'adresse gratuite, si le compte n'en a pas, et la base, dans l'Union européenne
  if (adresseLibre && !essai) {
    const gratuite = await client.reserverSousDomaine(adresseLibre);
    if (!gratuite) throw new Error('Aucune adresse gratuite libre au nom du jeu : choisissez-en une, neutre, sur dash.cloudflare.com, rubrique « Workers & Pages ».');
    reglages.SITE_URL = `https://${nom}.${gratuite}`;
    dire('Adresse gratuite réservée.');
  }
  const url = reglages.SITE_URL;
  masquer(url); masquer(url.replace('https://', '')); masquer(reglages.CONTACT_SITE); masquer(reglages.EDITEUR_JSON);
  if (premiere && !essai) { base = await client.creerBase(nom); dire('Base créée, dans l\'Union européenne.'); }

  // 3. Le site, avec les contrôles de construction
  const version = versionDuJour();
  const { construireSite } = await import('./construire-site.mjs');
  const { config, pages, fichiers, octets } = await construireSite({
    ...env, ...reglages, SERVEUR: 'oui', VERSION_SITE: version,
    INDEXNOW_CLE: env.INDEXNOW_CLE || createHash('sha256').update(`indexnow:${base ?? nom}`).digest('hex').slice(0, 32),
  });
  dire(`Site construit : ${pages.length} pages, ${fichiers.length} fichiers, ${(octets / 1e6).toFixed(1)} Mo, version ${version}.`);

  // 4. Les secrets du serveur, dans un fichier que seul ce programme peut lire, effacé aussitôt
  const secrets = Object.fromEntries(SECRETS.filter((s) => env[s]?.trim()).map((s) => [s, env[s].trim()]));
  if (secrets.CLE_ADMIN && secrets.CLE_ADMIN.length < 24) throw new Error('CLE_ADMIN : 24 caractères au moins.');
  const fichier = fileURLToPath(ecrireConfiguration(config, { nom, idBase: base ?? '00000000-0000-0000-0000-000000000000' }));
  if (essai) {
    dire(`Essai terminé : rien n'a été envoyé. ${adresseLibre ? 'L\'adresse gratuite serait réservée. ' : ''}${premiere ? 'La base serait créée. ' : ''}Secrets qui seraient envoyés : ${Object.keys(secrets).join(', ') || 'aucun'}.`);
    lancer(['deploy', '-c', fichier, '--dry-run'], acces);
    return { url, version, envoye: false };
  }

  // 5. La base d'abord, puis le programme : une version plus ancienne doit accepter la nouvelle base (serveur/migrations)
  lancer(['d1', 'migrations', 'apply', nom, '--remote', '-c', fichier], acces);
  const planAvant = await fetch(`${url}/sitemap.xml`, { signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null);
  const dossier = mkdtempSync(join(tmpdir(), 'site-'));
  try {
    const args = ['deploy', '-c', fichier, '--message', `Version ${version}`];
    if (Object.keys(secrets).length) {
      const f = join(dossier, 'secrets.json');
      writeFileSync(f, JSON.stringify(secrets), { mode: 0o600 });
      args.push('--secrets-file', f);
    }
    lancer(args, acces);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
  const garder = () => client.requete(base, 'INSERT INTO etat (cle, valeur, modifie_le) VALUES (\'reglages\', ?, ?) ON CONFLICT DO UPDATE SET valeur = excluded.valeur, modifie_le = excluded.modifie_le', [JSON.stringify(reglages), Date.now()]);
  // Première ouverture : aucune version à remettre en place, le site est ouvert. La surveillance doit déjà le savoir.
  if (!lus.length) await garder();
  dire('Envoyé. Vérification de la version en ligne…');

  // 6. Vérification ; sans réponse correcte, retour à la version précédente.
  // Une adresse neuve met parfois quelques minutes à répondre (annuaire d'internet, certificat).
  let etat;
  for (let i = 0; i < (planAvant ? 12 : 36); i++) {
    etat = await controlerEnLigne(url, { version });
    if (!etat.problemes.length) break;
    await attendre(i < 3 ? 5_000 : 10_000);
  }
  if (etat.injoignable) {
    dire('Le site ne répond pas encore d\'ici. Une première mise en ligne ou un nouveau nom de domaine demande parfois quelques minutes ; la surveillance prendra le relais.');
  } else if (etat.problemes.length) {
    const liste = etat.problemes.map((p) => `  - ${p}`).join('\n');
    if (planAvant) {
      lancer(['rollback', '--name', nom, '--yes', '--message', `Retour automatique : la version ${version} répondait mal`], acces);
      throw new Error(`La version ${version} répondait mal, la précédente a été remise en place :\n${liste}`);
    }
    throw new Error(`Le site est en ligne mais répond mal :\n${liste}`);
  } else dire(`Version ${version} en ligne et vérifiée (accueil en ${etat.ms} ms).`);

  // 7. Ce qui servira la prochaine fois, et les moteurs de recherche prévenus des seules pages changées
  await garder();
  if (!etat.injoignable) {
    const planApres = await fetch(`${url}/sitemap.xml`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.text()).catch(() => null);
    const changees = pagesChangees(planAvant, planApres).slice(0, 1000);
    if (changees.length && config.indexNow) {
      const r = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ host: new URL(url).hostname, key: config.indexNow, keyLocation: `${url}/${config.indexNow}.txt`, urlList: changees }),
      }).catch(() => null);
      dire(r?.ok ? `Moteurs de recherche prévenus (IndexNow) : ${changees.length} page${changees.length > 1 ? 's' : ''}.` : 'IndexNow n\'a pas répondu : les moteurs passeront d\'eux-mêmes.');
    }
  }
  return { url, version, envoye: true };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(new URL('../node_modules', import.meta.url))) { console.error('Lancez d\'abord : npm ci'); process.exit(1); }
  try {
    const { url } = await deployer(process.env, { essai: process.argv.includes('--essai') });
    if (url) dire(`Adresse : ${url}`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
