// Premier script de chaque page, lu avant tout le reste. Écrit en JavaScript de 2009, volontairement :
// un navigateur trop vieux pour le jeu doit pouvoir le lire, et l'expliquer au joueur.
// Fichier séparé plutôt que script en ligne : la politique de sécurité du contenu n'autorise que les scripts du site.
(function () {
  // 1. Thème, avant le premier affichage : pas d'éclair blanc en mode sombre
  try {
    var o = JSON.parse(localStorage.getItem('cdg:options') || '{}') || {};
    var t = o.theme === 'sombre' ? 'dark' : o.theme === 'clair' ? 'light' : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = t;
  } catch (e) { /* stockage indisponible : le jeu appliquera le thème au démarrage */ }

  // 2. Fonctions que les navigateurs de 2020 et 2021 n'ont pas encore. Ici, et non dans le jeu : elles doivent
  // exister avant que le premier module ne s'exécute. Un navigateur à jour garde les siennes.
  function definir(objet, nom, valeur) {
    if (!objet || objet[nom]) return;
    try { Object.defineProperty(objet, nom, { value: valeur, writable: true, configurable: true }); } catch (e) { /* trop ancien : voir plus bas */ }
  }
  var possede = Object.prototype.hasOwnProperty;
  function at(i) { i = Math.trunc(i) || 0; return this[i < 0 ? i + this.length : i]; }
  definir(Array.prototype, 'at', at);
  definir(String.prototype, 'at', at);
  definir(Object, 'hasOwn', function (objet, cle) { return possede.call(objet, cle); });
  // Rectangle aux coins arrondis, pour les images à partager
  definir(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, 'roundRect', function (x, y, l, h, rayon) {
    var r = Math.max(0, Math.min(rayon || 0, l / 2, h / 2));
    this.moveTo(x + r, y);
    this.arcTo(x + l, y, x + l, y + h, r); this.arcTo(x + l, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + l, y, r);
    this.closePath();
  });
  // Copie en profondeur des données du jeu : valeurs simples, dates, tableaux, objets, Map et Set, références partagées comprises
  definir(window, 'structuredClone', function (origine) {
    var vus = new Map();
    function copier(v) {
      if (v === null || typeof v !== 'object') {
        if (typeof v === 'function') throw new Error('Une fonction ne se copie pas.');
        return v;
      }
      if (vus.has(v)) return vus.get(v);
      var copie = Array.isArray(v) ? new Array(v.length) : v instanceof Date ? new Date(v.getTime()) : v instanceof Map ? new Map() : v instanceof Set ? new Set() : {};
      vus.set(v, copie);
      if (v instanceof Map) v.forEach(function (x, cle) { copie.set(copier(cle), copier(x)); });
      else if (v instanceof Set) v.forEach(function (x) { copie.add(copier(x)); });
      else for (var cle in v) if (possede.call(v, cle)) copie[cle] = copier(v[cle]);
      return copie;
    }
    return copier(origine);
  });

  // 3. Le jeu n'a rien affiché : un message clair vaut mieux qu'une page vide
  function prevenir() {
    var racine = document.getElementById('racine');
    if (!racine || racine.firstChild) return;
    racine.innerHTML = '<div style="max-width:36em;margin:3em auto;padding:0 1em;font:18px/1.6 sans-serif">'
      + '<h1 style="font-size:1.4em">Le jeu ne démarre pas dans ce navigateur</h1>'
      + '<p>Rechargez la page. Si rien ne change, le navigateur est sans doute trop ancien : mettez-le à jour, ou ouvrez cette page '
      + 'avec une version récente de Firefox, Chrome, Edge ou Safari. Sur un iPhone ou un iPad, le jeu demande iOS 15 ou plus récent.</p>'
      + '<p>Une partie déjà commencée reste gardée dans le navigateur où vous l\'avez jouée.</p></div>';
  }
  if (!('noModule' in document.createElement('script'))) { // le jeu ne s'exécutera pas : inutile d'attendre
    if (document.addEventListener) document.addEventListener('DOMContentLoaded', prevenir); else window.onload = prevenir;
  } else window.addEventListener('load', function () { setTimeout(prevenir, 5000); });
}());
