/**
 * Construit le site complet : pages d'information, jeu (dans jouer/), et, si un serveur
 * est prévu, tableau de bord privé.
 *
 *   npm run site                      aperçu privé : sans serveur, non référencé
 *   SITE_URL=https://… npm run site   site public (voir docs/mise-en-ligne.md)
 *
 * Les réglages se donnent par variables d'environnement, jamais dans le dépôt : adresse,
 * contact, éditeur, services (liste et règles dans site/configuration.mjs). La construction
 * s'arrête si un réglage manque ou se contredit, plutôt que de produire un site bancal.
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { CIBLE, couleursDeRepli } from './compatibilite.mjs';
import { lireConfiguration } from '../site/configuration.mjs';
import { assemblerSite } from '../site/assemblage.mjs';
import { controlerSite } from '../site/controles.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
export const SORTIE = join(RACINE, 'site-construit');
const TEMPORAIRE = join(RACINE, 'node_modules/.site');

function tousLesFichiers(dossier) {
  return readdirSync(dossier, { recursive: true }).map(String).filter((f) => statSync(join(dossier, f)).isFile()).map((f) => f.replaceAll('\\', '/')).sort();
}

/** `encadre` : texte factice à la place de l'encadré de garantie légale, pour les essais locaux seulement (site/premium.mjs). */
export async function construireSite(env = process.env, { sortie = SORTIE, jeuDejaConstruit = false, encadre } = {}) {
  const config = lireConfiguration(env);
  if (config.erreurs.length) throw new Error(`Réglages à corriger :\n${config.erreurs.map((e) => `  - ${e}`).join('\n')}`);

  // Le jeu et les scripts des pages, en parallèle
  const jeu = join(TEMPORAIRE, 'jeu');
  const pages = join(TEMPORAIRE, 'pages');
  await Promise.all([
    jeuDejaConstruit && existsSync(join(jeu, 'index.html')) ? null : build({ root: RACINE, logLevel: 'warn', build: { outDir: jeu, emptyOutDir: true } }),
    build({
      root: RACINE, configFile: false, base: './', publicDir: false, logLevel: 'warn', css: { postcss: { plugins: [couleursDeRepli()] } },
      build: { target: CIBLE, outDir: pages, emptyOutDir: true, manifest: true, modulePreload: { polyfill: false }, rollupOptions: { input: { site: join(RACINE, 'site/script/site.js'), admin: join(RACINE, 'site/script/admin.js') } } },
    }),
  ]);

  const manifeste = JSON.parse(readFileSync(join(pages, '.vite/manifest.json'), 'utf8'));
  const entree = (nom) => { const e = manifeste[`site/script/${nom}.js`]; return { script: e.file, style: e.css[0] }; };
  const pageDuJeu = readFileSync(join(jeu, 'index.html'), 'utf8');
  const actifs = {
    ...entree('site'),
    admin: entree('admin'),
    jeu: { script: pageDuJeu.match(/<script type="module"[^>]*src="\.\/([^"]+)"/)[1], style: pageDuJeu.match(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"/)[1] },
    date: env.DATE_SITE ?? new Date().toISOString(),
    encadre,
  };

  rmSync(sortie, { recursive: true, force: true });
  mkdirSync(sortie, { recursive: true });
  cpSync(join(jeu, 'assets'), join(sortie, 'assets'), { recursive: true });
  // Le tableau de bord n'est livré que si un serveur existe pour lui répondre
  const livres = Object.entries(manifeste).filter(([nom]) => config.serveur || !nom.endsWith('admin.js')).flatMap(([, e]) => [e.file, ...(e.css ?? []), ...(e.assets ?? [])]);
  for (const f of new Set(livres)) cpSync(join(pages, f), join(sortie, f));
  cpSync(join(RACINE, 'public'), sortie, { recursive: true });
  cpSync(join(RACINE, 'site/public'), sortie, { recursive: true });

  const { fichiers, pages: liste } = assemblerSite(config, actifs);
  for (const [chemin, contenu] of fichiers) {
    const cible = join(sortie, chemin);
    mkdirSync(dirname(cible), { recursive: true });
    writeFileSync(cible, contenu);
  }

  // Le cache hors connexion change de nom quand le contenu change, et seulement alors
  const empreinte = createHash('sha256');
  for (const f of tousLesFichiers(sortie)) if (!['version.json', 'sw.js', '.well-known/security.txt'].includes(f)) empreinte.update(f).update(readFileSync(join(sortie, f)));
  const cache = empreinte.digest('hex').slice(0, 12);
  writeFileSync(join(sortie, 'sw.js'), readFileSync(join(RACINE, 'site/sw.js'), 'utf8').replace('__VERSION__', cache));

  const tous = tousLesFichiers(sortie);
  const problemes = controlerSite(sortie, tous, config, (env.MOTIFS_INTERDITS ?? '').split(',').filter(Boolean));
  if (problemes.length) throw new Error(`Le site construit a des défauts :\n${problemes.slice(0, 40).map((p) => `  - ${p}`).join('\n')}`);
  return { config, sortie, fichiers: tous, pages: liste, octets: tous.reduce((n, f) => n + statSync(join(sortie, f)).size, 0) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const debut = Date.now();
    const r = await construireSite();
    const services = [r.config.serveur && 'serveur', r.config.publicite && 'publicité', r.config.premium && 'version sans publicité'].filter(Boolean);
    console.log(`Site construit dans ${relative(process.cwd(), r.sortie) || '.'} : ${r.pages.length} pages, ${r.fichiers.length} fichiers, ${(r.octets / 1e6).toFixed(1)} Mo, en ${((Date.now() - debut) / 1000).toFixed(1)} s.`);
    console.log(r.config.url ? `Adresse publique : ${r.config.url} (${services.join(', ') || 'sans service en ligne'})` : `Aperçu privé, non référencé (${services.join(', ') || 'sans service en ligne'}).`);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
