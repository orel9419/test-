/**
 * Gabarit commun à toutes les pages du site : en-tête HTML (référencement, partage,
 * politique de sécurité), navigation, pied de page.
 *
 * Dans les contenus, une adresse interne s'écrit depuis la racine, avec « @/ » :
 * href="@/guides/glossaire/". `resoudreLiens` la rend relative à la page : le même
 * site fonctionne à la racine d'un domaine, dans un sous-dossier ou ouvert tel quel.
 */
import { MARQUE_JETON } from './marque.mjs';

export const echapper = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON placé dans une balise <script> : aucun « < » ne peut refermer la balise. */
export const jsonEnLigne = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** « 2026-12-23 » → « 23 décembre 2026 » (« 1er » pour le premier du mois). */
export function dateLongue(iso) {
  const [a, m, j] = iso.split('-').map(Number);
  return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`;
}
export const baliseDate = (iso) => `<time datetime="${iso}">${dateLongue(iso)}</time>`;

/** Un moteur de recherche coupe un titre vers 60 caractères : le nom du jeu ne s'y ajoute que s'il tient (il reste dans les données de partage). */
export const titreDePage = (titre, nom) => (titre.length + nom.length + 3 <= 65 ? `${titre} · ${nom}` : titre);

/** Chemin relatif de la racine du site, depuis une page (« guides/glossaire/ » → « ../../ »). */
export const racineDe = (chemin) => '../'.repeat(chemin.split('/').length - 1) || './';

/**
 * Rend relatives les adresses « @/… ».
 * @param {string} html
 * @param {string} racine chemin de la racine vu de la page (« ./ », « ../ », ou « / »)
 * @param {boolean} propres true : « guides/ » ; false : « guides/index.html » (dossier ouvert sans serveur)
 */
export function resoudreLiens(html, racine, propres) {
  return html.replace(/(href|src|content|action)="@\/([^"]*)"/g, (_, attribut, cible) => {
    const [, chemin, suite] = cible.match(/^([^?#]*)(.*)$/);
    const page = !propres && (chemin === '' || chemin.endsWith('/')) ? `${chemin}index.html` : chemin;
    return `${attribut}="${racine}${page}${suite}"`;
  });
}

const NAVIGATION = [
  ['jouer/', 'Jouer'], ['guides/', 'Guides'], ['reformes/', 'Réformes'], ['candidats-2027/', 'Candidats 2027'], ['nouveautes/', 'Nouveautés'], ['a-propos/', 'À propos'],
];

/** Règles de la politique de sécurité du contenu, quand aucune régie publicitaire n'intervient. */
export const CSP_SITE = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'",
  "connect-src 'self' data: blob:", "worker-src 'self'", "manifest-src 'self'", "media-src 'self' blob:", "object-src 'none'",
  "base-uri 'self'", "form-action 'none'", 'upgrade-insecure-requests',
].join('; ');

export { MARQUE_JETON };

/** Fil d'Ariane visible : [[« guides/ », « Guides »], [null, « Glossaire »]] */
export const filAriane = (etapes) => `<nav class="fil-ariane" aria-label="Fil d'Ariane"><ol><li><a href="@/">Accueil</a></li>${etapes
  .map(([chemin, nom]) => (chemin === null ? `<li aria-current="page">${echapper(nom)}</li>` : `<li><a href="@/${chemin}">${echapper(nom)}</a></li>`)).join('')}</ol></nav>`;

/** Caché tant que le script du site n'est pas chargé : sans lui, le bouton ne ferait rien. */
export const boutonPartager = '<button type="button" class="site-lien-bouton partager" data-partager hidden>Partager cette page</button>';

export const appelAuJeu = (titre, texte) => `<aside class="appel-encart"><div><h2>${echapper(titre)}</h2><p>${echapper(texte)}</p></div><a class="site-bouton site-bouton-principal" href="@/jouer/" data-cta-principal>▶ Jouer maintenant</a></aside>`;

/**
 * @param {ReturnType<import('./configuration.mjs').lireConfiguration>} config
 * @param {{ style: string, script: string, plateforme: object|null, imagePartage: string }} actifs fichiers construits
 */
export function creerGabarit(config, actifs) {
  const { identite, url } = config;
  const absolue = (chemin) => (url ? `${url}/${chemin}` : null);
  const jeton = config.publicite ? ` nonce="${MARQUE_JETON}"` : '';

  const organisation = { '@type': 'Organization', name: identite.nom, ...(url ? { url: `${url}/`, logo: absolue('icones/icone-512.png') } : {}) };

  /** Données structurées du fil d'Ariane : elles exigent des adresses complètes. */
  const filStructure = (etapes, chemin) => (url && etapes ? [{
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['', 'Accueil'], ...etapes].map(([c, nom], i) => ({ '@type': 'ListItem', position: i + 1, name: nom, item: absolue(c ?? chemin) })),
  }] : []);

  /** Balises <head> communes au site et à la page du jeu. */
  function tete({ chemin, titre, titrePartage = titre, titreComplet, description, type = 'website', robots = 'index, follow, max-image-preview:large', donnees = [], etapes = null, complement = '' }) {
    const canonique = robots.startsWith('noindex') ? null : absolue(chemin);
    const image = absolue(actifs.imagePartage);
    const structurees = [...donnees, ...filStructure(etapes, chemin)];
    return [
      '<meta charset="UTF-8" />',
      // Avec la publicité, la politique est envoyée par le serveur (jeton unique par page) : une balise ne le permet pas
      config.publicite ? '' : `<meta http-equiv="Content-Security-Policy" content="${CSP_SITE.replace(/'/g, '&#39;')}" />`,
      '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />',
      `<title>${echapper(titreComplet ?? titreDePage(titre, identite.nom))}</title>`,
      `<meta name="description" content="${echapper(description)}" />`,
      `<meta name="robots" content="${robots}" />`,
      canonique ? `<link rel="canonical" href="${canonique}" />` : '',
      '<meta property="og:locale" content="fr_FR" />',
      `<meta property="og:type" content="${type}" />`,
      `<meta property="og:site_name" content="${echapper(identite.nom)}" />`,
      `<meta property="og:title" content="${echapper(titrePartage)}" />`,
      `<meta property="og:description" content="${echapper(description)}" />`,
      canonique ? `<meta property="og:url" content="${canonique}" />` : '',
      image ? `<meta property="og:image" content="${image}" />` : '',
      image ? '<meta property="og:image:width" content="1200" />' : '',
      image ? '<meta property="og:image:height" content="630" />' : '',
      image ? `<meta property="og:image:alt" content="${echapper(`${identite.nom} : ${identite.accroche}`)}" />` : '',
      '<meta name="twitter:card" content="summary_large_image" />',
      chemin === '' && config.verifications.google ? `<meta name="google-site-verification" content="${echapper(config.verifications.google)}" />` : '',
      chemin === '' && config.verifications.bing ? `<meta name="msvalidate.01" content="${echapper(config.verifications.bing)}" />` : '',
      `<meta name="theme-color" content="${identite.couleur}" media="(prefers-color-scheme: light)" />`,
      `<meta name="theme-color" content="${identite.couleurSombre}" media="(prefers-color-scheme: dark)" />`,
      '<meta name="color-scheme" content="light dark" />',
      '<meta name="referrer" content="strict-origin-when-cross-origin" />',
      config.publicite ? `<meta property="csp-nonce" nonce="${MARQUE_JETON}" />` : '',
      complement,
      `<script${jeton} src="@/demarrage.js"></script>`,
      '<link rel="manifest" href="@/manifest.webmanifest" />',
      '<link rel="icon" type="image/png" sizes="32x32" href="@/icones/favicon-32.png" />',
      '<link rel="icon" type="image/svg+xml" href="@/icones/icone.svg" />',
      '<link rel="apple-touch-icon" href="@/icones/apple-touch-icon.png" />',
      actifs.plateforme ? `<script type="application/json" id="plateforme">${jsonEnLigne(actifs.plateforme)}</script>` : '',
      ...structurees.map((d) => `<script type="application/ld+json">${jsonEnLigne(d)}</script>`),
    ].filter(Boolean).map((l) => `    ${l}`).join('\n');
  }

  const finaliser = (html, chemin, racine = racineDe(chemin)) => resoudreLiens(html, racine, config.adressesPropres);

  /** Une page du site. `corps` est placé dans <main>. */
  function page({ chemin, corps, classe = '', racine, ...entete }) {
    const base = racine ?? racineDe(chemin);
    const menu = NAVIGATION.map(([c, nom]) => `<li><a href="@/${c}"${chemin.startsWith(c) ? ' aria-current="page"' : ''}>${nom}</a></li>`).join('');
    const html = `<!doctype html>
<html lang="fr">
  <head>
${tete({ chemin, ...entete })}
    <link rel="stylesheet" href="@/${actifs.style}" />
  </head>
  <body class="site${classe ? ` ${classe}` : ''}" data-racine="${base}">
<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="site-entete">
  <div class="site-largeur site-entete-ligne">
    <a class="site-marque" href="@/" aria-label="${echapper(identite.nom)}, accueil">
      <img src="@/icones/icone.svg" alt="" width="34" height="34" />
      <span>${echapper(identite.nom)}</span>
    </a>
    <nav class="site-nav" aria-label="Navigation principale">
      <details class="site-menu">
        <summary aria-label="Ouvrir le menu"><span aria-hidden="true">☰</span> Menu</summary>
        <ul>${menu}</ul>
      </details>
      <ul class="site-nav-large">${menu}</ul>
    </nav>
    <a class="site-bouton site-bouton-principal site-entete-jouer" href="@/jouer/" data-lien-jouer>Jouer gratuitement</a>
  </div>
</header>

<main id="contenu" tabindex="-1">
${corps}
</main>

<footer class="site-pied">
  <div class="site-largeur site-pied-colonnes">
    <div>
      <p class="site-pied-marque"><img src="@/icones/icone.svg" alt="" width="28" height="28" /> ${echapper(identite.nom)}</p>
      <p class="site-pied-texte">Un jeu gratuit et pédagogique, sans compte ni téléchargement. Situation de départ réelle et sourcée ; évolution simulée par un modèle simplifié, qui n'est pas une prévision.</p>
    </div>
    <nav aria-label="Le jeu"><h2>Le jeu</h2><ul>
      <li><a href="@/jouer/">Jouer</a></li>
      <li><a href="@/jouer/?express">Mode Express (3 min)</a></li>
      <li><a href="@/jouer/?defi">Défi du jour</a></li>
      <li><a href="@/nouveautes/">Nouveautés</a></li>${config.premium ? '\n      <li><a href="@/premium/">Version sans publicité</a></li>' : ''}
    </ul></nav>
    <nav aria-label="Comprendre"><h2>Comprendre</h2><ul>
      <li><a href="@/guides/">Guides</a></li>
      <li><a href="@/reformes/">Catalogue des réformes</a></li>
      <li><a href="@/candidats-2027/">Candidats 2027</a></li>
      <li><a href="@/guides/glossaire/">Glossaire</a></li>
      <li><a href="@/enseignants/">Enseignants</a></li>
    </ul></nav>
    <nav aria-label="Informations légales"><h2>Le site</h2><ul>
      <li><a href="@/a-propos/">À propos</a></li>
      <li><a href="@/presse/">Presse et vidéastes</a></li>
      <li><a href="@/contact/">Contact</a></li>
      <li><a href="@/conditions/">Conditions d'utilisation</a></li>
      <li><a href="@/mentions-legales/">Mentions légales</a></li>
      <li><a href="@/confidentialite/">Confidentialité</a></li>
      <li><a href="@/cookies/">Cookies et traceurs</a></li>${config.publicite ? '\n      <li><button type="button" class="site-lien-bouton" data-gerer-consentement>Gérer mes choix publicitaires</button></li>' : ''}
    </ul></nav>
  </div>
  <div class="site-largeur site-pied-bas"><span>© 2026 ${echapper(identite.nom)}</span><span>Indépendant de tout parti, institution ou administration.</span></div>
</footer>
    <script${jeton} type="module" src="@/${actifs.script}"></script>
  </body>
</html>
`;
    return finaliser(html, chemin, base);
  }

  /** La page du jeu : même en-tête, corps laissé à l'application. */
  function pageDuJeu({ chemin, script, style, ...entete }) {
    const html = `<!doctype html>
<html lang="fr">
  <head>
${tete({ chemin, ...entete })}
    <script${jeton} type="module" crossorigin src="@/${script}"></script>
    <link rel="stylesheet" crossorigin href="@/${style}">
  </head>
  <body>
    <div id="racine"></div>
    <noscript><p style="max-width:38rem;margin:3rem auto;padding:0 1rem;font:1.1rem/1.6 system-ui,sans-serif">${echapper(identite.nom)} a besoin de JavaScript : le jeu calcule tout dans votre navigateur. Activez-le dans ses réglages, puis rechargez la page.</p></noscript>
  </body>
</html>
`;
    return finaliser(html, chemin);
  }

  /** Tableau de bord privé : page minimale, jamais référencée. */
  function pageAdmin({ script, style }) {
    return finaliser(`<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${CSP_SITE.replace(/'/g, '&#39;')}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <meta name="referrer" content="no-referrer" />
    <meta name="color-scheme" content="light dark" />
    <title>Tableau de bord</title>
    <script src="@/demarrage.js"></script>
    <link rel="icon" type="image/svg+xml" href="@/icones/icone.svg" />
    <link rel="stylesheet" href="@/${style}" />
  </head>
  <body>
    <div id="admin"></div>
    <script type="module" src="@/${script}"></script>
  </body>
</html>
`, 'admin/');
  }

  return { page, pageDuJeu, pageAdmin, organisation, absolue };
}
