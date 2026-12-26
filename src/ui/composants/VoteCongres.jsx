import React from 'react';
import { exerciceBudgetaire } from '../../engine/politique.js';
import { enumeration } from '../../engine/accord.js';

/** Une procédure : ses règles, les voix attendues dans chaque chambre, et ce qu'elle laisserait de côté. */
function Voie({ valeur, nom, regle, vote, seuil, choisie, onChoisir, empechement, note, a }) {
  const passe = !empechement && !!vote?.adopte && vote.senat >= seuil;
  return (
    <label className={`voie-congres ${choisie ? 'choisie' : ''}`}>
      <input type="radio" name="procedure-congres" value={valeur} checked={choisie} onChange={() => onChoisir(valeur)} />
      <span className="voie-congres-texte">
        <span className="ligne" style={{ gap: '0.4rem' }}><strong>{nom}</strong><span className={`pronostic ${passe ? 'bon' : 'mauvais'}`}>{empechement ?? (passe ? 'Adoption probable' : 'Rejet probable')}</span></span>
        {!empechement && <span className="chiffres">Chambre : {a}{vote.pour} pour, {a}{vote.contre} contre. {vote.adopte ? <>Sénat : {a}{vote.senat} voix, {seuil === 50 ? '50 suffisent, car le vice-président départage' : `il en faut ${seuil}`}.</> : 'Le Sénat ne serait pas saisi.'}</span>}
        <span className="tres-petit muet">{regle}{note && ` ${note}`}</span>
      </span>
    </label>
  );
}

/**
 * États-Unis : les réformes et les changements d'impôts d'un même tour forment une
 * seule loi. Pronostic du vote pour chacune des deux procédures, et choix de la procédure.
 */
export default function VoteCongres({ partie, decisions, majDecisions, prevision }) {
  const t = prevision?.texte;
  if (!t?.senat) return null;
  const choisir = (procedureReformes) => majDecisions({ procedureReformes });
  const a = prevision.incertitude ? '≈ ' : '';
  const reconciliation = decisions.procedureReformes === 'reconciliation';
  const ecartees = t.horsReconciliation ?? [];
  return (
    <fieldset className="vote-congres petit">
      <legend>Comment faire voter cette loi ?{prevision.incertitude ? ` (pointage à ± ${prevision.incertitude} voix)` : ''}</legend>
      <Voie valeur="vote" nom="Procédure ordinaire" choisie={!reconciliation} onChoisir={choisir} a={a} seuil={t.senat.obstruction}
        vote={{ adopte: t.adopte, pour: t.pour, contre: t.contre, senat: t.senat.pour }}
        regle="Tout est permis, mais il faut 60 sénateurs pour clore les débats, donc des élus des deux partis." />
      <Voie valeur="reconciliation" nom="Réconciliation budgétaire" choisie={reconciliation} onChoisir={choisir} a={a} seuil={50} vote={t.reconciliation}
        empechement={!t.reconciliationDisponible ? `Déjà utilisée pour ${exerciceBudgetaire(partie)}` : !t.reconciliation ? 'Impossible pour ce texte' : null}
        regle="La majorité simple suffit au Sénat, une fois par exercice, pour des impôts et des dépenses seulement."
        note={ecartees.length ? `Resterai${ecartees.length > 1 ? 'en' : ''}t de côté : ${enumeration(ecartees)}.` : null} />
    </fieldset>
  );
}
