import React, { useEffect, useRef } from 'react';
import { monterAnnonce, publiciteActive } from '../../plateforme/publicite.js';

/** Emplacement publicitaire du jeu. Rien, pas même un espace vide, si la publicité n'est pas active. */
export default function Annonce({ id }) {
  const cadre = useRef(null);
  useEffect(() => monterAnnonce(cadre.current, id), [id]);
  return publiciteActive() ? <aside className="annonce-jeu" ref={cadre} aria-label="Publicité" /> : null;
}
