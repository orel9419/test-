import React, { useMemo } from 'react';
import { faitsReels, faceAuxPrevisions } from '../../engine/realite.js';
import { nombre, signe } from '../format.js';

const Lien = ({ source }) => <a href={source.url} target="_blank" rel="noopener noreferrer">{source.nom}</a>;

/** « Et dans la réalité ? » : ce qui s'est vraiment passé pendant ce tour, puis vos résultats face aux prévisions officielles. */
export default function Realite({ avant, apres }) {
  const { faits, previsions } = useMemo(() => ({ faits: faitsReels(avant, apres), previsions: faceAuxPrevisions(avant, apres) }), [avant, apres]);
  if (!faits.length && !previsions) return null;
  return (
    <section className="bilan-realite" aria-labelledby="titre-realite">
      <h3 id="titre-realite">{faits.length ? 'Et dans la réalité ?' : `${previsions.annee} : vous face aux prévisions`}</h3>
      {faits.length > 0 && (
        <ul>
          {faits.map((f) => (
            <li key={f.cle}>
              <span aria-hidden="true">{f.icone}</span>
              <div>
                <strong>{f.titre}</strong>
                <p>{f.texte} <span className="petit muet">Source : <Lien source={f.source} />.</span></p>
                {f.vous && <p className="bilan-realite-vous">{f.vous}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {previsions && (
        <>
          <table>
            <thead><tr><th scope="col"><span className="visuellement-cache">Indicateur</span></th><th scope="col" className="nombre">Prévu</th><th scope="col" className="nombre">Obtenu</th><th scope="col" className="nombre">Écart</th></tr></thead>
            <tbody>
              {previsions.lignes.map((l) => (
                <tr key={l.cle}><th scope="row">{l.nom}</th><td className="nombre">{nombre(l.prevu, 1)} %</td><td className="nombre">{nombre(l.obtenu, 1)} %</td><td className={`nombre ${l.mieux === null ? 'muet' : l.mieux ? 'positif' : 'negatif'}`}>{l.mieux === null ? 'conforme' : `${signe(l.ecart, 1)} pt`}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="petit muet">Prévisions publiées par {previsions.institut} en {previsions.date} (<Lien source={previsions.source} />). L'écart mêle l'effet de vos décisions et celui des événements.</p>
        </>
      )}
    </section>
  );
}
