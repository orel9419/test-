/**
 * Essaie le site et son serveur sur cet ordinateur, dans le même moteur que l'hébergeur.
 *
 *   npm run site:essai            http://localhost:8787  (tableau de bord : /admin/)
 *   HTTPS=oui npm run site:essai  https://localhost:8787 : comme en ligne ; Safari l'exige (certificat local à accepter)
 *
 * La base est locale (serveur/.wrangler/). La clé du tableau de bord et les secrets du paiement
 * valent tous CLE_ESSAI, ci-dessous : aucun service réel ne les connaît.
 */
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { construireSite } from './construire-site.mjs';
import { commandeWrangler, ecrireConfiguration } from './hebergeur.mjs';

export const CLE_ESSAI = 'essai-local-sans-valeur-secrete';
const port = process.env.PORT ?? '8787';
const protocole = process.env.HTTPS === 'oui' ? 'https' : 'http';
const env = { SERVEUR: 'oui', CONTACT_SITE: 'contact@exemple.fr', ...process.env, WRANGLER_SEND_METRICS: 'false' };
const { config } = await construireSite(env, { jeuDejaConstruit: process.argv.includes('--rapide'), encadre: '<p>Encadré de garantie : texte factice de l\'essai local.</p>' });
const fichier = fileURLToPath(ecrireConfiguration(config, { nom: 'essai', idBase: '00000000-0000-0000-0000-000000000000', variables: { CLE_ADMIN: CLE_ESSAI, DELAI_MESURE: '500', ...(config.premium ? { CLE_PREMIUM: CLE_ESSAI, STRIPE_SECRET_WEBHOOK: CLE_ESSAI } : {}) } }));
const [commande, ...debut] = commandeWrangler();
spawnSync(commande, [...debut, 'd1', 'migrations', 'apply', 'essai', '--local', '-c', fichier], { env, stdio: ['ignore', 'ignore', 'inherit'] });
console.log(`Site d'essai : ${protocole}://localhost:${port}/  ·  tableau de bord : ${protocole}://localhost:${port}/admin/ (clé : ${CLE_ESSAI})`);
const serveur = spawn(commande, [...debut, 'dev', '-c', fichier, '--port', port, '--local-protocol', protocole, '--show-interactive-dev-session=false', '--log-level', process.env.NIVEAU ?? 'warn'], { env, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => serveur.kill(signal));
serveur.on('exit', (code) => process.exit(code ?? 0));
