import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { CIBLE, couleursDeRepli } from './scripts/compatibilite.mjs';

/**
 * Politique de sécurité du contenu (CSP), ajoutée à la page construite
 * seulement : le serveur de développement injecte des scripts en ligne.
 * Le jeu ne charge que ses propres fichiers ; images et partages utilisent
 * des adresses data: et blob: (captures 3D). Pas de cadre, pas de plugin,
 * pas de formulaire envoyé. Le jeu seul se dépose sur n'importe quel serveur de
 * fichiers : la politique passe donc par une balise meta. Le site complet la
 * double d'un en-tête HTTP, avec frame-ancestors (site/assemblage.mjs).
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' data: blob:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  'upgrade-insecure-requests',
].join('; ');

const politiqueDeSecurite = () => ({
  name: 'politique-de-securite',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
});

// Application 100 % front-end : `base: './'` permet d'ouvrir le build depuis n'importe quel dossier.
export default defineConfig({
  // Le JSX passe par src/ui/typo, qui soigne la typographie de tout texte affiché
  plugins: [react({ jsxImportSource: '@typo' }), politiqueDeSecurite()],
  resolve: { alias: { '@typo': fileURLToPath(new URL('./src/ui/typo', import.meta.url)) } },
  css: { postcss: { plugins: [couleursDeRepli()] } },
  build: { sourcemap: false, target: CIBLE },
  base: './',
  // Certains tests jouent des parties entières ou des centaines de tirages : 20 s, pour les ordinateurs lents ou occupés
  test: { include: ['tests/**/*.test.js'], testTimeout: 20_000 },
});
