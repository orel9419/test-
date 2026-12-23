/*
 * Service worker de l'application : le jeu fonctionne hors connexion après
 * une première visite.
 * - pages : le réseau d'abord (pour recevoir les mises à jour), la copie en
 *   cache si l'on est hors ligne ;
 * - fichiers de l'application (noms uniques à chaque version) : le cache
 *   d'abord, puis le réseau.
 */
const CACHE = 'chef-de-gouvernement-v68';
const ESSENTIELS = ['./', './index.html', './theme-initial.js', './manifest.webmanifest', './icones/icone-192.png', './icones/icone-512.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENTIELS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// Au tout premier passage, la page se charge avant que ce programme ne soit actif :
// elle lui envoie ensuite la liste de ses fichiers, gardés ici pour le jeu hors connexion.
self.addEventListener('message', (ev) => {
  if (ev.data?.type !== 'garder' || !Array.isArray(ev.data.fichiers)) return;
  const fichiers = ev.data.fichiers.filter((u) => typeof u === 'string' && u.startsWith(`${self.location.origin}/`)).slice(0, 200);
  ev.waitUntil(caches.open(CACHE).then((c) => Promise.all(fichiers.map(async (u) => {
    if (!(await c.match(u))) await c.add(u).catch(() => { /* fichier disparu : sans lui, le jeu en ligne marche quand même */ });
  }))));
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    ev.respondWith(
      fetch(req)
        .then((rep) => {
          // Seule une vraie page du site (réponse 200, même origine) remplace la copie hors ligne
          if (rep.ok && rep.type === 'basic') { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copie)); }
          return rep;
        })
        .catch(() => caches.match('./index.html')),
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
