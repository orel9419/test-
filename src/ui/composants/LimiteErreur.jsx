import React from 'react';
import { effacerLocal } from '../sauvegarde.js';
import { fichierManquant, signalerErreur } from '../../plateforme/erreurs.js';

/**
 * Filet de sécurité : si un écran plante, le joueur garde la main (recharger,
 * revenir à l'accueil) au lieu d'une page blanche. La sauvegarde est conservée,
 * sauf s'il choisit explicitement de l'effacer.
 */
export default class LimiteErreur extends React.Component {
  constructor(props) {
    super(props);
    this.state = { erreur: null };
  }

  static getDerivedStateFromError(erreur) {
    return { erreur };
  }

  componentDidCatch(erreur, info) {
    console.error(erreur, info?.componentStack);
    signalerErreur(erreur, `écran ${info?.componentStack?.match(/\bat (\w+)/)?.[1] ?? ''}`.trim());
  }

  render() {
    const { erreur } = this.state;
    if (!erreur) return this.props.children;
    // Un fichier du jeu n'a pas pu être téléchargé : mise à jour du site pendant la partie, ou réseau coupé
    if (fichierManquant(erreur)) {
      const coupe = navigator.onLine === false;
      return (
        <div className="page-seule message pile" role="alert">
          <h1>{coupe ? 'La connexion est coupée' : 'Le jeu vient d\'être mis à jour'}</h1>
          <p>{coupe ? 'Cet écran n\'a pas encore été téléchargé. Reconnectez-vous, puis rechargez la page.' : 'Rechargez la page pour continuer avec la nouvelle version.'} Votre partie et le tour en préparation sont gardés dans ce navigateur.</p>
          <div className="ligne"><button type="button" className="bouton principal" onClick={() => window.location.reload()}>Recharger la page</button></div>
        </div>
      );
    }
    return (
      <div className="page-seule message pile" role="alert">
        <h1>Oups, un écran a rencontré une erreur</h1>
        <p>Votre partie est gardée dans ce navigateur. Rechargez la page pour la reprendre.</p>
        <div className="ligne">
          <button type="button" className="bouton principal" onClick={() => window.location.reload()}>Recharger la page</button>
          <button type="button" className="bouton" onClick={() => { if (window.confirm('Effacer la partie sauvegardée et recommencer ?')) { effacerLocal(); window.location.reload(); } }}>Effacer la sauvegarde et recommencer</button>
        </div>
        <details className="petit muet"><summary>Détail technique (à joindre si vous signalez le problème)</summary><pre style={{ whiteSpace: 'pre-wrap' }}>{String(erreur?.stack ?? erreur)}</pre></details>
      </div>
    );
  }
}
