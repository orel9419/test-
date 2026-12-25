/*
 * Service worker du site : le jeu fonctionne hors connexion après une première visite.
 * - pages : le réseau d'abord (pour recevoir les mises à jour), la copie en cache si l'on
 *   est hors ligne ; à défaut, le jeu, puis l'accueil ;
 * - fichiers du site (noms uniques à chaque version) : le cache d'abord, puis le réseau.
 * Les requêtes vers d'autres sites (publicité) et vers le serveur (/api/, tableau de bord)
 * ne sont jamais interceptées : une sauvegarde en ligne relue doit être la dernière.
 */
const CACHE = 'chef-de-gouvernement-__VERSION__';
const ESSENTIELS = ['./', './jouer/', './theme-initial.js', './manifest.webmanifest', './icones/icone-192.png', './icones/icone-512.png'];
const JAMAIS = /\/(api|admin)\/|\/version\.json$/;

self.addEventListener('install', (ev) => {
  // Navigateurs récents : ces adresses ne réveillent même pas ce programme. Sans cela, un
  // envoi fait au moment de quitter la page se perd parfois (mesuré : jusqu'à 2 sur 7).
  try {
    for (const pathname of ['/api/*', '*/admin/*', '*/version.json']) ev.addRoutes?.({ condition: { urlPattern: new URLPattern({ pathname }) }, source: 'network' })?.catch?.(() => {});
  } catch { /* navigateur sans routage direct : le filtre plus bas suffit */ }
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENTIELS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

/** Clé de cache d'une page : son adresse sans paramètres (?express, ?defi…). */
const clePage = (url) => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };

// Au tout premier passage, la page se charge avant que ce programme ne soit actif :
// elle lui envoie ensuite la liste de ses fichiers, gardés ici pour le jeu hors connexion.
self.addEventListener('message', (ev) => {
  if (ev.data?.type !== 'garder' || !Array.isArray(ev.data.fichiers)) return;
  const fichiers = ev.data.fichiers.filter((u) => typeof u === 'string' && u.startsWith(`${self.location.origin}/`) && !JAMAIS.test(new URL(u).pathname)).slice(0, 200);
  ev.waitUntil(caches.open(CACHE).then((c) => Promise.all(fichiers.map(async (u) => {
    if (!(await c.match(u))) await c.add(u).catch(() => { /* fichier disparu : sans lui, le jeu en ligne marche quand même */ });
  }))));
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || JAMAIS.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    ev.respondWith(
      fetch(req)
        .then((rep) => {
          // Seule une vraie page du site (réponse 200, même origine) remplace la copie hors ligne
          if (rep.ok && rep.type === 'basic') { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(clePage(req.url), copie)); }
          return rep;
        })
        .catch(async () => (await caches.match(clePage(req.url)))
          || (url.pathname.includes('/jouer/') ? await caches.match(new URL('./jouer/', self.registration.scope).href) : null)
          || (await caches.match(new URL('./', self.registration.scope).href))
          || caches.match(new URL('./jouer/', self.registration.scope).href)),
    );
    return;
  }
  ev.respondWith(
    caches.match(req).then((enCache) => enCache || fetch(req).then((rep) => {
      if (rep.ok && rep.type === 'basic') { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return rep;
    })),
  );
});
