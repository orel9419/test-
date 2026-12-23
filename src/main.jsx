import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './ui/App.jsx';
import LimiteErreur from './ui/composants/LimiteErreur.jsx';
import { fichierRacine } from './ui/emplacement.js';
import './ui/styles.css';
import './ui/scenes.css';
import './ui/bureau.css';
import './ui/accueil.css';
import './ui/bilan.css';
import './ui/feuille.css';

createRoot(document.getElementById('racine')).render(
  <React.StrictMode>
    <LimiteErreur>
      <App />
    </LimiteErreur>
  </React.StrictMode>,
);

// Application installable : le service worker permet de jouer hors connexion.
// Il n'est pas enregistré quand le jeu est affiché dans un cadre (page intégrée).
if ('serviceWorker' in navigator && window.isSecureContext && window.self === window.top && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    // Sur le site complet, le jeu est dans jouer/ et le service worker du site est à la racine
    navigator.serviceWorker.register(new URL(fichierRacine('sw.js'), window.location.href)).catch(() => { /* navigateur ou cadre qui refuse : le jeu fonctionne quand même */ });
  });
}
