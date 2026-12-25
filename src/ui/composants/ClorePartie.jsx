import React, { useState } from 'react';
import Modale from './Modale.jsx';
import PageHistoire from './PageHistoire.jsx';

/** En cours de partie : la page d'Histoire telle qu'elle s'écrirait aujourd'hui, et la possibilité de s'arrêter là. */
export default function ClorePartie({ partie, onClore, onFermer }) {
  const [sur, setSur] = useState(false);
  return (
    <Modale titre="Si tout s'arrêtait aujourd'hui" onFermer={onFermer} largeur={980}>
      <PageHistoire partie={partie} provisoire />
      <div className="ligne espace">
        {sur ? (
          <>
            <p className="petit" style={{ margin: 0 }}>Le score sera calculé et cette page deviendra définitive. Vous pourrez encore revenir en arrière depuis l'écran de fin.</p>
            <div className="ligne"><button type="button" className="bouton principal" onClick={onClore}>Clore la partie</button><button type="button" className="bouton" onClick={() => setSur(false)}>Annuler</button></div>
          </>
        ) : (
          <>
            <button type="button" className="bouton principal" onClick={onFermer}>Continuer à gouverner</button>
            <button type="button" className="bouton" onClick={() => setSur(true)}>Quitter le pouvoir et clore la partie…</button>
          </>
        )}
      </div>
    </Modale>
  );
}
