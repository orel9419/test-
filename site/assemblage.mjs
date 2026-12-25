/**
 * Assemble le site en mémoire : { chemin du fichier → contenu }.
 * Aucune écriture ici, ce qui permet de tester toutes les variantes (aperçu, site public,
 * publicité, Premium) sans construire le jeu. scripts/construire-site.mjs écrit le résultat.
 */
import { creerGabarit, CSP_SITE, echapper } from './gabarit.mjs';
import { pagesDuCatalogue } from './catalogue.mjs';
import { pagesEcrites } from './pages.mjs';
import { pagesLegales } from './legal.mjs';
import { pagesPremium } from './premium.mjs';

/** Ce que les pages disent au navigateur des services disponibles (src/plateforme/configuration.js). */
export function plateformeDe(config) {
  if (!config.serveur) return null;
  return {
    api: '/api/',
    version: config.version,
    sauvegarde: true,
    mesure: true,
    erreurs: true,
    ...(config.publicite ? { publicite: config.publicite } : {}),
    ...(config.premium ? { premium: { prix: config.premium.prix } } : {}),
  };
}

const enXml = (s) => echapper(s).replace(/'/g, '&apos;');

function planDuSite(pages, url) {
  const adresses = pages.filter((p) => !p.horsPlan && !p.robots?.startsWith('noindex'))
    .map((p) => `  <url><loc>${enXml(`${url}/${p.chemin}`)}</loc>${p.maj ? `<lastmod>${p.maj}</lastmod>` : ''}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${adresses.join('\n')}\n</urlset>\n`;
}

/**
 * Application installable : l'icône de l'écran d'accueil ouvre le jeu, pas la page de présentation ;
 * un appui long propose les deux modes courts. Le jeu seul (npm run build) garde public/manifest.webmanifest.
 */
function manifeste({ identite, adressesPropres }) {
  const jouer = adressesPropres ? './jouer/' : './jouer/index.html';
  const icone = (fichier, taille, usage = 'any') => ({ src: `./icones/${fichier}`, sizes: taille, type: 'image/png', purpose: usage });
  const vue = (fichier, label) => ({ src: `./images/${fichier}`, sizes: '1440x900', type: 'image/webp', form_factor: 'wide', label });
  const raccourci = (name, short_name, parametre) => ({ name, short_name, url: `${jouer}?${parametre}`, icons: [icone('icone-192.png', '192x192')] });
  return {
    id: './jouer/',
    name: identite.nom,
    short_name: identite.nomCourt,
    description: identite.description,
    lang: 'fr',
    dir: 'ltr',
    start_url: jouer,
    scope: './',
    display: 'standalone',
    orientation: 'any',
    background_color: '#f9f9f7',
    theme_color: identite.couleur,
    categories: ['games', 'education'],
    icons: [icone('icone-192.png', '192x192'), icone('icone-512.png', '512x512'), icone('icone-maskable-512.png', '512x512', 'maskable')],
    shortcuts: [raccourci('Mode Express (3 minutes)', 'Express', 'express'), raccourci('Défi du jour', 'Défi du jour', 'defi')],
    screenshots: [vue('jeu-tableau.webp', 'Le tableau de bord'), vue('jeu-bilan.webp', 'Le bilan d\'un tour'), vue('jeu-3d.webp', 'Les matériels en 3D')],
  };
}

/** En-têtes HTTP des fichiers servis directement par l'hébergeur (format « _headers » de Cloudflare). */
function enTetes(config) {
  // Avec la publicité, le serveur calcule lui-même la politique de chaque page HTML : ne pas en ajouter une seconde, plus stricte
  const csp = config.publicite ? '' : `  Content-Security-Policy: ${CSP_SITE}; frame-ancestors 'none'\n`;
  return `# En-têtes HTTP (Cloudflare)
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
${csp}  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin

# Fichiers du jeu et du site : nom unique à chaque version, mis en cache un an
/assets/*
  Cache-Control: public, max-age=31536000, immutable

# Images du site, icônes : une journée, puis revérification
/images/*
  Cache-Control: public, max-age=86400

# Service worker et version : toujours vérifiés, pour que les joueurs reçoivent les mises à jour
/sw.js
  Cache-Control: no-cache
/version.json
  Cache-Control: no-store
${config.serveur ? `
# Tableau de bord privé : ni moteurs de recherche, ni copie en cache
/admin/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
` : ''}`;
}

/**
 * @param config configuration (site/configuration.mjs)
 * @param {{ style, script, jeu: { script, style }, admin?: { script, style }, imagePartage?: string, date?: string, encadre?: string }} actifs
 *   fichiers construits ; `encadre` remplace l'encadré de garantie légale pendant les essais
 */
export function assemblerSite(config, actifs) {
  const complets = { imagePartage: 'apercu-partage.jpg', plateforme: plateformeDe(config), ...actifs };
  const gabarit = creerGabarit(config, complets);
  const espace = (id) => (config.publicite?.emplacements[id] ? `<div class="emplacement-pub" data-emplacement-pub="${id}"></div>` : '');
  const outils = { espace, organisation: gabarit.organisation, absolue: gabarit.absolue };
  const { nom, accroche } = config.identite;

  const pages = [...pagesEcrites(config, outils), ...pagesDuCatalogue(outils), ...pagesLegales(config), ...pagesPremium(config, { encadre: actifs.encadre })];
  // Un aperçu (sans adresse publique) ne doit pas entrer dans les moteurs de recherche
  if (!config.url) for (const p of pages) p.robots = 'noindex, nofollow';

  const fichiers = new Map();
  const deposer = (chemin, contenu) => {
    if (fichiers.has(chemin)) throw new Error(`deux pages à la même adresse : ${chemin}`);
    fichiers.set(chemin, contenu);
  };
  const fichierDe = (chemin) => (chemin === '' || chemin.endsWith('/') ? `${chemin}index.html` : chemin);
  for (const p of pages) deposer(fichierDe(p.chemin), gabarit.page(p));

  const jeu = {
    chemin: 'jouer/',
    titre: 'Jouer',
    titrePartage: `Jouer à ${nom} : ${accroche}`,
    description: 'Jeu gratuit et pédagogique : gouvernez la France, l\'Allemagne ou les États-Unis jusqu\'en 2050 à partir de leur situation réelle. Budget, réformes, Parlement, opinion, marchés.',
    robots: config.url ? 'index, follow' : 'noindex, nofollow',
    complement: [
      '<meta name="apple-mobile-web-app-capable" content="yes" />', '<meta name="mobile-web-app-capable" content="yes" />',
      '<meta name="apple-mobile-web-app-status-bar-style" content="default" />', `<meta name="apple-mobile-web-app-title" content="${echapper(config.identite.nomCourt)}" />`,
    ].join('\n    '),
    ...actifs.jeu,
  };
  deposer('jouer/index.html', gabarit.pageDuJeu(jeu));
  if (config.serveur && actifs.admin) deposer('admin/index.html', gabarit.pageAdmin(actifs.admin));

  deposer('manifest.webmanifest', `${JSON.stringify(manifeste(config), null, 2)}\n`);
  deposer('_headers', enTetes(config));
  deposer('robots.txt', config.url
    ? `User-agent: *\nAllow: /\n${config.serveur ? 'Disallow: /api/\nDisallow: /admin/\n' : ''}\nSitemap: ${config.url}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n');
  if (config.url) deposer('sitemap.xml', planDuSite([...pages, jeu], config.url));
  deposer('version.json', `${JSON.stringify({ version: config.version, construit: actifs.date ?? null })}\n`);
  if (config.url && config.contact) {
    const expire = new Date(Date.parse(actifs.date ?? Date.now()) + 360 * 86_400_000).toISOString();
    deposer('.well-known/security.txt', `Contact: mailto:${config.contact}\nExpires: ${expire}\nPreferred-Languages: fr, en\nCanonical: ${config.url}/.well-known/security.txt\n`);
  }
  if (config.publicite) deposer('ads.txt', `google.com, ${config.publicite.client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
  if (config.indexNow) deposer(`${config.indexNow}.txt`, config.indexNow);
  return { fichiers, pages: [...pages, jeu] };
}
