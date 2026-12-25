// Lu seulement par les navigateurs qui ne connaissent pas les modules JavaScript (attribut « nomodule ») :
// ils n'exécuteront pas le jeu. Un message clair vaut mieux qu'une page vide.
// Écrit en JavaScript de 2009, volontairement.
(function () {
  function prevenir() {
    var racine = document.getElementById('racine');
    if (!racine) return;
    racine.innerHTML = '<div style="max-width:36em;margin:3em auto;padding:0 1em;font:18px/1.6 sans-serif">'
      + '<h1 style="font-size:1.4em">Votre navigateur est trop ancien pour ce jeu</h1>'
      + '<p>Mettez-le à jour, ou ouvrez cette page avec une version récente de Firefox, Chrome, Edge ou Safari. '
      + 'Sur un iPhone ou un iPad, le jeu demande iOS 15 ou plus récent.</p></div>';
  }
  if (document.addEventListener) document.addEventListener('DOMContentLoaded', prevenir);
  else window.onload = prevenir;
}());
