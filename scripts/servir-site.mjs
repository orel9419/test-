/**
 * Essaie le site et son serveur sur cet ordinateur, dans le même moteur que l'hébergeur.
 *
 *   npm run site:essai            http://localhost:8787  (tableau de bord : /admin/)
 *
 * La base est locale (serveur/.wrangler/) et la clé du tableau de bord est « essai-… » ci-dessous.
 */
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { construireSite } from './construire-site.mjs';
import { ecrireConfiguration, WRANGLER } from './hebergeur.mjs';

export const CLE_ESSAI = 'essai-local-sans-valeur-secrete';
const port = process.env.PORT ?? '8787';
const env = { SERVEUR: 'oui', CONTACT_SITE: 'contact@exemple.fr', ...process.env, WRANGLER_SEND_METRICS: 'false' };
const { config } = await construireSite(env, { jeuDejaConstruit: process.argv.includes('--rapide') });
const fichier = fileURLToPath(ecrireConfiguration(config, { nom: 'essai', idBase: '00000000-0000-0000-0000-000000000000', variables: { CLE_ADMIN: CLE_ESSAI, DELAI_MESURE: '500' } }));
const [commande, ...debut] = process.env.WRANGLER_BIN ? [process.env.WRANGLER_BIN] : ['npx', '--yes', WRANGLER];
spawnSync(commande, [...debut, 'd1', 'migrations', 'apply', 'essai', '--local', '-c', fichier], { env, stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`Site d'essai : http://localhost:${port}/  ·  tableau de bord : http://localhost:${port}/admin/ (clé : ${CLE_ESSAI})`);
const serveur = spawn(commande, [...debut, 'dev', '-c', fichier, '--port', port, '--show-interactive-dev-session=false', '--log-level', process.env.NIVEAU ?? 'warn'], { env, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => serveur.kill(signal));
serveur.on('exit', (code) => process.exit(code ?? 0));
