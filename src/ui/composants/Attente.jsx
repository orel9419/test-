import React from 'react';
import { IDENTITE } from '../../identite.js';

/** Écran d'attente : une partie doit s'ouvrir et le moteur n'est pas encore arrivé (réseau lent), ou n'arrivera pas. */
export default function Attente({ echec = false, onFermer }) {
  return (
    <div className="attente" role={echec ? 'alertdialog' : 'status'} aria-label="Chargement du jeu">
      <p className="attente-titre">{IDENTITE.nom}</p>
      {echec ? (
        <>
          <p>Vos dossiers ne sont pas arrivés jusqu'ici. Vérifiez votre connexion, puis rechargez la page : votre partie enregistrée n'est pas touchée.</p>
          <div className="ligne">
            <button type="button" className="bouton principal" onClick={() => window.location.reload()}>Recharger la page</button>
            {onFermer && <button type="button" className="bouton" onClick={onFermer}>Revenir à l'accueil</button>}
          </div>
        </>
      ) : <p><span className="sablier" aria-hidden="true" /> Vos dossiers arrivent…</p>}
    </div>
  );
}
