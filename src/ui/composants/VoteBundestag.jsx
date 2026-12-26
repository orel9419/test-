import React, { useMemo } from 'react';
import { contreparties } from '../../engine/loiAllemande.js';
import { combien, enumeration } from '../../engine/accord.js';
import { accordAllies, nomAllies } from '../../engine/coalition.js';
import { NOMS_PARTIS_ALLEMANDS } from '../../data/laender.js';

/** Ce que vote chaque Land, en mots : au Bundesrat, une abstention ne compte pas comme un oui. */
const VOTES = { pour: ['pour', 'positif'], contre: ['contre', 'negatif'], abstention: ['s\'abstient', 'muet'] };

/** Les seize Länder, leurs voix, leur gouvernement et, si un texte est en jeu, leur vote. */
export function ListeLaender({ laender }) {
  return (
    <ul className="liste-laender">
      {laender.map((L) => (
        <li key={L.nom}>
          <span className="chiffres">{L.voix}</span>
          <span><strong>{L.nom}</strong> <span className="muet">{L.gouvernement}</span></span>
          {L.vote && <span className={VOTES[L.vote][1]}>{VOTES[L.vote][0]}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Une étape du parcours : son verdict, puis l'explication. */
function Etape({ nom, etat, verdict, children }) {
  return (
    <li>
      <span className="ligne" style={{ gap: '0.4rem' }}><strong>{nom}</strong><span className={`pronostic ${etat}`}>{verdict}</span></span>
      {children && <span>{children}</span>}
    </li>
  );
}

/** Les partis qui voient des élus voter contre la consigne. */
const frondeurs = (vote) => enumeration(vote.detail.filter((d) => d.defections).map((d) => `${d.defections} ${NOMS_PARTIS_ALLEMANDS[d.id]}`));

function Bundesrat({ vote, constitution }) {
  return (
    <>
      <span className="chiffres">{vote.pour} voix sur les {vote.requis} nécessaires.</span> {constitution ? 'La Loi fondamentale ne change qu\'avec deux tiers des voix ici aussi.' : 'Cet impôt est partagé avec les Länder : leur accord est obligatoire.'} Un Land dont le gouvernement est divisé s'abstient, ce qui équivaut à un refus.
      <details><summary>Le vote des seize Länder</summary><ListeLaender laender={vote.detail} /></details>
    </>
  );
}

/**
 * Allemagne : les réformes d'un même tour forment un seul texte. Son parcours étape par
 * étape, le compromis possible avec les Länder et les contreparties qui le feraient passer.
 */
export default function VoteBundestag({ partie, decisions, majDecisions, prevision, liste }) {
  const loi = prevision?.texte?.loi;
  const aides = useMemo(() => {
    const votees = decisions.reformes.filter((p) => liste.find((r) => r.id === p.id)?.vote);
    return loi && !loi.adopte ? contreparties(partie, votees, decisions.procedureReformes) : [];
  }, [partie, decisions.reformes, decisions.procedureReformes, loi, liste]);
  if (!loi) return null;
  const { coalition, bundestag: v, revision, bundesrat } = loi;
  const a = prevision.incertitude ? '≈ ' : '';
  const fronde = frondeurs(v);
  const saisi = coalition.accord && v.adopte;
  const compromis = decisions.procedureReformes === 'conciliation';
  const ajouter = (c) => majDecisions((d) => ({ reformes: [...d.reformes.filter((r) => r.id !== c.id), { id: c.id, option: c.option }] }));
  return (
    <div className="vote-congres petit" role="group" aria-label="Le parcours de votre loi">
      <strong>Le parcours de votre loi{prevision.incertitude ? ` (pointage à ± ${prevision.incertitude} voix)` : ''}</strong>
      <ol className="parcours-loi">
        <Etape nom="Comité de coalition" etat={coalition.accord ? 'bon' : 'mauvais'} verdict={coalition.avis === null ? 'Plus de coalition' : coalition.accord ? `Accord ${nomAllies(partie, 'du')}` : `Refus ${nomAllies(partie, 'du', [coalition.parti])}`}>
          {coalition.accord ? null : <>Le texte ne sera pas déposé{coalition.sujet && ` : ${nomAllies(partie, 'le', [coalition.parti])} ${accordAllies([coalition.parti], 'refuse', 'refusent')} ce qu'il prévoit sur ${coalition.sujet}`}.</>}
        </Etape>
        <Etape nom="Bundestag" etat={!coalition.accord ? 'neutre' : v.adopte && (!revision || v.pour >= revision.requis) ? 'bon' : 'mauvais'}
          verdict={!coalition.accord ? 'Pas de vote' : !v.adopte ? 'Rejet probable' : revision && v.pour < revision.requis ? 'Deux tiers non atteints' : 'Adoption probable'}>
          {coalition.accord && <><span className="chiffres">{a}{v.pour} pour, {a}{v.contre} contre{v.abstention ? `, ${combien(v.abstention, 'abstention')}` : ''}.</span>{revision && ` Il faut ${revision.requis} voix pour réviser la Loi fondamentale.`}{fronde && ` Élus qui voteraient contre leur propre camp : ${fronde}.`}</>}
        </Etape>
        {saisi && revision && v.pour >= revision.requis && (
          <Etape nom="Bundesrat" etat={revision.bundesrat.adopte ? 'bon' : 'mauvais'} verdict={revision.bundesrat.adopte ? 'Deux tiers atteints' : 'Deux tiers non atteints'}><Bundesrat vote={revision.bundesrat} constitution /></Etape>
        )}
        {saisi && bundesrat && (
          <Etape nom={revision ? 'Bundesrat, partie fiscale' : 'Bundesrat'} etat={bundesrat.adopte ? 'bon' : loi.compromis.length ? 'moyen' : 'mauvais'} verdict={bundesrat.adopte ? 'Accord des Länder' : loi.compromis.length ? 'Compromis probable' : 'Refus des Länder'}><Bundesrat vote={bundesrat} /></Etape>
        )}
      </ol>
      {saisi && bundesrat && !bundesrat.adopte && (
        <label className="ligne">
          <input type="checkbox" checked={compromis} onChange={(ev) => majDecisions({ procedureReformes: ev.target.checked ? 'conciliation' : 'vote' })} />
          <span>Accepter un compromis en commission de conciliation : {bundesrat.conciliable ? 'la mesure passerait, réduite de moitié.' : 'trop de Länder y sont opposés, cela ne suffirait pas.'}</span>
        </label>
      )}
      {aides.length > 0 && (
        <div>
          <strong>Ce qui ferait passer le texte</strong> <span className="muet">: une contrepartie dans la même loi.</span>
          <div className="ligne" style={{ marginTop: '0.3rem' }}>{aides.map((c) => <button key={c.id} type="button" className="bouton petit" onClick={() => ajouter(c)}>+ {c.nom}</button>)}</div>
        </div>
      )}
    </div>
  );
}
