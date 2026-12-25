import React, { useMemo, useState } from 'react';
import { pageHistoire } from '../../engine/histoire.js';
import { IDENTITE } from '../../identite.js';
import { adresseDuJeu, partagerImage } from '../partage.js';
import { imageHistoire } from '../imageHistoire.js';
import GraphiqueLignes from './GraphiqueLignes.jsx';

/**
 * La page d'Histoire : ce qu'un manuel scolaire dirait de votre passage au
 * pouvoir, une génération plus tard. En cours de partie, elle est provisoire.
 */
export default function PageHistoire({ partie, provisoire = false }) {
  const p = useMemo(() => pageHistoire(partie), [partie]);
  const [message, setMessage] = useState(null);
  const [enCours, setEnCours] = useState(false);
  if (!p) return null;
  const partager = async () => {
    setEnCours(true);
    try {
      const url = await imageHistoire(p, { adresse: adresseDuJeu() ?? '' });
      setMessage(await partagerImage(url, `page-histoire-${p.periode}.png`, `« ${p.titre} » (${p.periode}) : voilà ce que les manuels d'histoire retiendront de mon passage au pouvoir. Et vous ?`, adresseDuJeu(), 'resultat'));
    } catch { setMessage('L\'image n\'a pas pu être créée sur cet appareil.'); }
    setEnCours(false);
  };
  const annees = p.periode.split('-');
  const [debut, fin] = annees.length > 1 ? annees : ['Au départ', 'À la fin'];
  return (
    <article className="manuel" aria-labelledby="manuel-titre">
      <header className="manuel-tete">
        <p className="manuel-periode" aria-hidden="true">{annees.map((a) => <span key={a}>{a}</span>)}</p>
        <div>
          <p className="manuel-edition">Extrait d'un manuel d'histoire, édition {p.edition}{provisoire ? ' (page provisoire)' : ''}</p>
          <h2 id="manuel-titre">{p.titre}</h2>
          <p className="manuel-pays">{p.pays.charAt(0).toUpperCase() + p.pays.slice(1)}, {annees.length > 1 ? `de ${annees[0]} à ${annees[1]}` : `en ${annees[0]}`}</p>
        </div>
      </header>
      <div className="manuel-corps">
        <div>
          <p className="manuel-recit">{p.recit}</p>
          <div className="manuel-bilan">
            <section><h3>Ce que l'on retient</h3><ul>{p.retenu.map((x) => <li key={x}>{x}</li>)}</ul></section>
            <section><h3>Ce qui fait débat</h3><ul>{p.debat.map((x) => <li key={x}>{x}</li>)}</ul></section>
          </div>
        </div>
        <aside className="manuel-dates" aria-label="Dates clés">
          <h3>Dates clés</h3>
          <ol>{p.chronologie.map((x, i) => <li key={i}><strong>{x.annee !== p.chronologie[i - 1]?.annee ? x.annee : <span className="visuellement-cache">{x.annee}</span>}</strong><span>{x.texte}</span></li>)}</ol>
        </aside>
      </div>
      <div className="manuel-documents">
        <div className="manuel-document">
          <p className="manuel-numero">Document 1</p>
          <GraphiqueLignes titre={p.courbe.titre} unite={p.courbe.unite} decimales={p.courbe.decimales} hauteur={230} series={[{ id: p.courbe.cle, nom: p.courbe.titre, valeurs: p.courbe.valeurs }]} etiquettes={p.courbe.etiquettes} />
        </div>
        <div className="manuel-colonne">
          <div className="manuel-document">
            <p className="manuel-numero">Document 2</p>
            <table className="manuel-reperes">
              <caption>Avant, après</caption>
              <thead><tr><th scope="col"><span className="visuellement-cache">Indicateur</span></th><th scope="col">{debut}</th><th scope="col">{fin}</th></tr></thead>
              <tbody>{p.reperes.map((x) => <tr key={x.nom}><th scope="row">{x.nom}{x.unite && <span className="muet"> ({x.unite})</span>}</th><td>{x.avant}</td><td>{x.apres}</td></tr>)}</tbody>
            </table>
          </div>
          {p.une && (
            <figure className="manuel-document">
              <figcaption className="manuel-numero">Document 3</figcaption>
              <blockquote className="manuel-une"><span>À la une, {p.une.annee}</span><strong>{p.une.titre}</strong></blockquote>
            </figure>
          )}
        </div>
      </div>
      <section className="manuel-sujet">
        <h3>Sujet de réflexion</h3>
        <p className="manuel-question">{p.sujet.question}</p>
        <details>
          <summary>Éléments de réponse</summary>
          <ul>{p.sujet.pistes.map((x) => <li key={x}>{x}</li>)}</ul>
          {p.sujet.source && <p className="petit">Pour aller plus loin : <a href={p.sujet.source.url} target="_blank" rel="noreferrer">{p.sujet.source.titre}</a></p>}
        </details>
      </section>
      <footer className="manuel-pied">
        <p><strong>Votre place dans le manuel : {p.place.nom.charAt(0).toLowerCase() + p.place.nom.slice(1)}.</strong> {p.place.texte} <span className="muet">Page imaginaire, écrite à partir de votre partie dans {IDENTITE.nom}.</span></p>
        <button type="button" className="bouton principal" disabled={enCours} onClick={partager}>{enCours ? 'Création de l\'image…' : 'Partager cette page'}</button>
      </footer>
      {message && <p className="petit manuel-message" role="status">{message}</p>}
    </article>
  );
}
