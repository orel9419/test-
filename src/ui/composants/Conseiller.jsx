import React from 'react';
import Portrait from './Portrait.jsx';
import { conseiller } from '../../data/cabinet.js';
import { domaineOnglet } from '../bureau.js';

const HUMEURS = { alerte: 'inquiet', attention: 'neutre', idee: 'sourire' };
const NIVEAUX = { alerte: 'Urgent', attention: 'À surveiller', idee: 'Idée' };

/**
 * Le cabinet : urgences et opportunités du tour, chacune portée par le
 * conseiller du domaine, avec un lien vers l'onglet où agir. Affiché en modes
 * Facile et Intermédiaire.
 */
export default function Conseiller({ conseils, allerA, compact = false, pays = 'france' }) {
  if (!conseils?.length) return null;
  const liste = compact ? conseils.slice(0, 3) : conseils;
  return (
    <section className={`cabinet ${compact ? 'compact' : ''}`} aria-label="Les conseils de votre cabinet">
      <h3>Votre cabinet vous alerte</h3>
      <div className="cabinet-liste">
        {liste.map((c) => {
          const domaine = domaineOnglet(c.onglet);
          const qui = conseiller(pays, domaine);
          return (
            <article key={c.titre} className={`avis-cabinet domaine-${domaine} niveau-${c.niveau}`}>
              <div className="avis-cabinet-qui">
                <Portrait personne={qui} humeur={HUMEURS[c.niveau]} taille={compact ? 38 : 48} />
                <div><strong>{qui.nom}</strong><span className={`avis-niveau ${c.niveau}`}>{NIVEAUX[c.niveau]}</span></div>
              </div>
              <h4>{c.titre}</h4>
              {!compact && <p className="petit">{c.texte}</p>}
              {c.onglet && c.onglet !== 'tableau' && allerA && <button type="button" className="lien" onClick={() => allerA(c.onglet)}>Agir<span className="visuellement-cache"> : {c.titre}</span> ›</button>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
