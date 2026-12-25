/**
 * Réglages de l'hébergeur (Cloudflare Workers), écrits d'après la configuration du site.
 * Le fichier produit, serveur/wrangler.json, n'est pas versionné : il contient l'identifiant
 * de la base, propre au compte.
 */
import { writeFileSync } from 'node:fs';
import { LIMITES } from '../serveur/securite.mjs';

export const FICHIER = new URL('../serveur/wrangler.json', import.meta.url);
/** Version de l'outil de déploiement, téléchargé à la demande. */
export const WRANGLER = 'wrangler@4.177.0';
/** Date du comportement attendu de l'hébergeur : à relever une ou deux fois par an, après essai. */
const COMPATIBILITE = '2026-12-01';

/** @param {{ nom: string, idBase: string, variables?: object }} compte */
export function configurationHebergeur(config, { nom, idBase, variables = {} }) {
  const domaine = config.url && !config.url.endsWith('.workers.dev') ? new URL(config.url).hostname : null;
  return {
    name: nom,
    main: './index.mjs',
    compatibility_date: COMPATIBILITE,
    // Sans nom de domaine, le site répond à l'adresse gratuite en .workers.dev
    workers_dev: !domaine,
    preview_urls: false,
    ...(domaine ? { routes: [{ pattern: domaine, custom_domain: true }] } : {}),
    assets: {
      directory: '../site-construit',
      binding: 'FICHIERS',
      html_handling: 'auto-trailing-slash',
      not_found_handling: '404-page',
      // Les pages sont servies sans passer par le programme, donc gratuitement et sans limite ;
      // avec la publicité, il faut y ajouter un jeton de sécurité (serveur/pages.mjs)
      run_worker_first: config.publicite ? ['/*', '!/assets/*', '!/images/*', '!/icones/*', '!/*.js', '!/*.txt', '!/*.xml', '!/*.jpg', '!/*.json', '!/*.webmanifest'] : ['/api/*'],
    },
    d1_databases: [{ binding: 'BASE', database_name: nom, database_id: idBase, migrations_dir: './migrations' }],
    ratelimits: Object.values(LIMITES).map(({ nombre, liaison }, i) => ({ name: liaison, namespace_id: String(4201 + i), simple: { limit: nombre, period: 60 } })),
    triggers: { crons: ['17 * * * *'] },
    // Journaux techniques : utiles au dépannage, gardés quelques jours par l'hébergeur
    observability: { enabled: true, head_sampling_rate: 0.1 },
    vars: { VERSION: config.version, SITE_URL: config.url ?? '', ...variables },
  };
}

export function ecrireConfiguration(config, compte) {
  writeFileSync(FICHIER, `${JSON.stringify(configurationHebergeur(config, compte), null, 2)}\n`);
  return FICHIER;
}
