import React from 'react';
import { bilanParole } from '../../engine/index.js';
import { conseiller } from '../../data/cabinet.js';
import { nombre } from '../format.js';
import { PART_REELLE, SOURCE_PART_REELLE, etatPromesse, habiller, promessesJugees, verdictEnsemble } from '../feuille.js';
import { Points } from './FeuilleDeRoute.jsx';
import Portrait from './Portrait.jsx';

/** Une promesse jugée : la phrase signée, le verdict tamponné, la raison. */
function Verdict({ p, rang }) {
  const etat = etatPromesse(p);
  return (
    <li className="parole" style={{ '--rang': rang }}>
      <p className="parole-theme"><span><span aria-hidden="true">{p.icone}</span> {p.theme}</span><span>Signée en {p.signeLe.match(/\d{4}/)?.[0]}</span></p>
      <p className="promesse-slogan">« {p.slogan} »</p>
      <p className={`parole-verdict ${etat.ton}`}>{etat.texte}</p>
      {p.motif && <p className="petit">{p.motif}</p>}
      {p.effets && <Points effets={p.effets} />}
    </li>
  );
}

/** Dans le bilan du tour : les promesses jugées pendant ce tour. Rien s'il n'y en a pas. */
export function ParoleDuTour({ apres }) {
  const jugees = promessesJugees(apres);
  if (!jugees.length) return null;
  const v = verdictEnsemble(jugees);
  const qui = conseiller(apres.pays, 'opinion');
  return (
    <section aria-labelledby="titre-parole">
      <h3 id="titre-parole">Votre parole</h3>
      <div className="rupture-avis paroles-avis"><Portrait personne={qui} taille={56} humeur={v.reussi ? 'sourire' : 'inquiet'} /><p><strong>{v.phrase}</strong> « {v.avis} »</p></div>
      <ul className="paroles">{jugees.map((p, i) => <Verdict key={`${p.id}-${p.signeTour}`} p={p} rang={i} />)}</ul>
    </section>
  );
}

/** En fin de partie : toutes les promesses, et la part tenue comparée à celle des vrais gouvernements. */
export function ParoleDonnee({ partie }) {
  const liste = (partie.promesses?.liste ?? []).filter((p) => p.statut !== 'en_cours' && p.statut !== 'caduque');
  const b = bilanParole(partie);
  if (!b.jugees) return null;
  const part = Math.round(b.part);
  return (
    <div className="carte pile">
      <h2>Votre parole</h2>
      <p className="paroles-bilan"><strong>{part} % de vos promesses tenues</strong>, au moins en partie : {b.tenues + b.partielles} sur {b.jugees}.{partie.score?.parole?.points ? ` Votre score en tient compte : ${partie.score.parole.points > 0 ? '+' : '−'}${nombre(Math.abs(partie.score.parole.points), 0)} ${Math.abs(partie.score.parole.points) > 1 ? 'points' : 'point'}.` : ''}</p>
      <span className="paroles-jauge" role="img" aria-label={`Vous : ${part} %. Gouvernements réels, en moyenne : ${PART_REELLE} %.`}>
        <span style={{ width: `${part}%` }} /><i className="paroles-reel" style={{ left: `${PART_REELLE}%` }} />
        <small className="vous">Vous : {part} %</small><small className="eux" style={{ left: `${PART_REELLE}%` }}>Gouvernements réels : {PART_REELLE} %</small>
      </span>
      <p className="petit muet">Repère : la moyenne des promesses de campagne tenues dans les démocraties étudiées (<a href={SOURCE_PART_REELLE.url} target="_blank" rel="noreferrer">{SOURCE_PART_REELLE.texte}</a>). Les vraies promesses sont bien plus nombreuses, et souvent plus faciles à tenir qu'un chiffre.</p>
      <ul className="paroles">{liste.map((p, i) => <Verdict key={`${p.id}-${p.signeTour}`} p={habiller(p)} rang={Math.min(i, 5)} />)}</ul>
    </div>
  );
}
