import React, { useEffect, useRef } from 'react';

/** Fenêtres ouvertes, la plus récente en dernier. */
const ouvertes = [];

/** Fenêtre modale accessible : titre, fermeture par Échap ou par le bouton, focus initial. */
export default function Modale({ titre, onFermer, children, largeur = 560 }) {
  const ref = useRef(null);
  const id = useRef(`modale-${Math.random().toString(36).slice(2)}`).current;
  const fermer = useRef(onFermer);
  fermer.current = onFermer;
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus(); // un champ en « autoFocus » garde le focus
    const moi = {};
    ouvertes.push(moi);
    // Un bouton cliqué qui disparaît emporte le focus : Échap doit encore fermer la fenêtre du dessus
    const echap = (ev) => { if (ev.key === 'Escape' && document.activeElement === document.body && ouvertes.at(-1) === moi) fermer.current(); };
    document.addEventListener('keydown', echap);
    return () => { ouvertes.splice(ouvertes.indexOf(moi), 1); document.removeEventListener('keydown', echap); };
  }, []);
  return (
    <div className="voile" role="dialog" aria-modal="true" aria-labelledby={id} onKeyDown={(ev) => ev.key === 'Escape' && onFermer()} onClick={(ev) => ev.target === ev.currentTarget && onFermer()}>
      <div className="modale pile entree-modale" style={{ maxWidth: largeur }} ref={ref} tabIndex={-1}>
        <div className="ligne espace" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <h2 id={id} style={{ margin: 0 }}>{titre}</h2>
          <button type="button" className="bouton" onClick={onFermer} aria-label="Fermer">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
