import React, { useEffect, useRef, useState } from 'react';
import SceneVote from './SceneVote.jsx';
import SceneElection from './SceneElection.jsx';
import { useFocusFenetre } from './focus.js';

/**
 * Joue les scènes du tour l'une après l'autre (votes, soirées électorales),
 * puis rend la main au bilan. Échap ou « Passer » : on va droit au bilan.
 */
export default function Scenes({ scenes, onFin, rejouer = false }) {
  const [i, setI] = useState(0);
  const cadre = useRef(null);
  useFocusFenetre(cadre, { rendre: rejouer }); // sans quoi Entrée appuierait encore sur « Valider le semestre », derrière
  const s = scenes[i];
  const suivante = () => (i + 1 < scenes.length ? setI(i + 1) : onFin());
  useEffect(() => {
    // La page derrière ne défile plus pendant la scène
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const touche = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); onFin(); } };
    window.addEventListener('keydown', touche);
    return () => { document.body.style.overflow = avant; window.removeEventListener('keydown', touche); };
  }, [onFin]);
  const Scene = s.type === 'election' ? SceneElection : SceneVote;
  return (
    <div ref={cadre} tabIndex={-1} className={`scene scene-${s.type}`} role="dialog" aria-modal="true" aria-label={`${s.titre}, ${s.date}`}>
      <button type="button" className="scene-passer" onClick={onFin}>{rejouer ? 'Fermer' : scenes.length > 1 ? `Tout passer (${i + 1}/${scenes.length})` : 'Passer'} ✕</button>
      <Scene key={s.cle} scene={s} onFin={suivante} derniere={!rejouer && i === scenes.length - 1} />
    </div>
  );
}
