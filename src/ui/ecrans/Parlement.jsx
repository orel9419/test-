import React from 'react';
import Hemicycle from '../composants/Hemicycle.jsx';
import Info from '../composants/Info.jsx';
import { ListeLaender } from '../composants/VoteBundestag.jsx';
import { nombre, pct } from '../format.js';
import { exerciceBudgetaire, profilsPremierMinistre } from '../../engine/politique.js';
import { resumeInstitutions, promessesEnCours, partiPresident, partiAdverse, laenderActuels, gouvernementEnClair, voixAcquises } from '../../engine/index.js';
import { congresElu, dateDuTour, dateEnLettres, voteBudgetPendantLeTour, nomPeriode, trimestresCouverts } from '../../engine/calendrier.js';
import { combien, enumeration, voixEnClair } from '../../engine/accord.js';
import { accordAllies, allieMecontent, allies, nomAllies } from '../../engine/coalition.js';

const POSTURES = { gouvernement: 'Gouvernement', soutien: 'Soutien', pivot: 'Pivot', opposition: 'Opposition' };

/** Barre de satisfaction divergente (−3 à +3), neutre au centre. */
function Satisfaction({ valeur }) {
  const v = Math.max(-3, Math.min(3, valeur));
  const largeur = (Math.abs(v) / 3) * 50;
  return (
    <div className="barre-fond jauge-groupe" aria-label={`Satisfaction ${nombre(valeur, 1)}`}>
      <div style={{ left: v >= 0 ? '50%' : `${50 - largeur}%`, width: `${largeur}%`, background: v >= 0 ? 'var(--divergent-pos)' : 'var(--divergent-neg)' }} />
      <div style={{ left: '50%', width: 1, background: 'var(--encre-attenuee)' }} />
    </div>
  );
}

/** Issue d'un scrutin du Congrès : un texte voté par la Chambre peut encore être arrêté au Sénat. */
function issueAuCongres(v) {
  const senat = v.texte.endsWith('(Sénat)');
  const texte = v.texte.replace(/ \((Chambre|Sénat)\)$/, '');
  const s = texte.startsWith('Crédits') ? 's' : '';
  const issue = !v.adopte ? `${senat ? 'bloqué' : 'rejeté'}${s}` : v.senat < 60 ? `voté${s} par la Chambre seulement` : `adopté${s}`;
  return `${texte} : ${v.pour} pour et ${v.contre} contre ${senat ? 'au Sénat' : 'à la Chambre'}${v.senat >= 60 ? `, ${v.senat} voix au Sénat` : ''} — ${issue}`;
}

/** Crédits fédéraux : ce que donnerait chacune des trois voies, et ce qui en découle. */
function PrevisionCredits({ b, titre, incertain, autre }) {
  const env = incertain ? '≈ ' : '';
  const voies = [
    ['Budget complet', { ...b, adopte: b.adopte && (b.senat ?? 0) >= 60 }],
    ...(b.compromis ? [[`Compromis avec les ${autre.pluriel}`, b.compromis]] : []),
    ...(b.provisoire ? [['Financement provisoire (CR)', b.provisoire]] : []),
  ];
  const [complet, compromis, provisoire] = [voies[0][1].adopte, b.compromis?.adopte, b.provisoire?.adopte];
  const conclusion = complet ? 'Votre budget complet passerait.'
    : provisoire ? (compromis ? 'Sans compromis, vos arbitrages attendront.' : 'Vos arbitrages attendront un Congrès mieux disposé.')
      : compromis ? 'Sans compromis, les administrations fédérales fermeraient (shutdown).'
        : `Les administrations fédérales fermeraient (shutdown).${b.prixDuVeto ? ' C\'est le prix de votre veto : en négociant la loi du Congrès, un financement provisoire passerait.' : ''}`;
  return (
    <div className={`alerte ${complet ? 'bonne' : provisoire ? '' : 'critique'}`}>
      <strong>{titre}</strong>{incertain ? ' (pointage incertain, ± 25 voix)' : ''}
      <table className="petit table-credits">
        <thead><tr><th>Voie</th><th className="nombre">Chambre<br />pour – contre</th><th className="nombre">Sénat<br />(60 voix)</th><th>Issue</th></tr></thead>
        <tbody>{voies.map(([nom, v]) => (
          <tr key={nom}>
            <td>{nom}</td>
            <td className="nombre">{env}{v.pour} – {v.contre}</td>
            <td className="nombre">{env}{v.senat}</td>
            <td className={v.adopte ? 'positif' : 'negatif'}><span role="img" aria-label={v.adopte ? 'passe' : 'échoue'} title={v.adopte ? 'Passe' : 'Échoue'}>{v.adopte ? '✓' : '✕'}</span></td>
          </tr>
        ))}</tbody>
      </table>
      {conclusion}
    </div>
  );
}

/** Sénat américain : 100 sièges, seuils de 51 (majorité, réconciliation) et 60 (fin de l'obstruction). */
function Senat({ senat, pourPrevu }) {
  const d = senat.DEM, r = senat.REP;
  return (
    <div>
      <div className="senat" role="img" aria-label={`Sénat : ${d} démocrates, ${r} républicains`}>
        <div style={{ width: `${d}%`, background: '#1565c0' }} />
        <div style={{ width: `${r}%`, background: '#c62828' }} />
        <span className="seuil" style={{ left: '51%' }} title="Majorité simple (réconciliation) : 51, ou 50 + le vice-président" />
        <span className="seuil fort" style={{ left: '60%' }} title="Fin de l'obstruction : 60 voix" />
      </div>
      <div className="legende"><span>Démocrates {d}</span><span>Républicains {r}</span><span>│ 51 : majorité · ┃ 60 : fin de l'obstruction</span></div>
      {pourPrevu !== null && pourPrevu !== undefined && <p className="petit">Sénateurs favorables au budget (prévision) : <strong>{pourPrevu}</strong> / 60 nécessaires.</p>}
    </div>
  );
}

function ParlementEtatsUnis({ partie, decisions, majDecisions, prevision }) {
  const pol = partie.politique;
  const f = partie.finances;
  const tr = partie.trimestre;
  const trimestreBudget = voteBudgetPendantLeTour(partie);
  const septembre = trimestresCouverts(partie).some((q) => q.t === 3);
  const vb = prevision?.budget;
  const incertitude = prevision?.incertitude ?? 0;
  const fy = exerciceBudgetaire(partie);
  const groupes = (prevision?.satisfactions ?? pol.groupes).filter((g) => g.sieges > 0);
  const parti = partiPresident(partie), autre = partiAdverse(partie);
  const elu = congresElu(partie)?.resultat;
  const vetos = pol.vetos ?? [];
  return (
    <div className="pile">
      <h2>Congrès des États-Unis</h2>
      {elu && (
        <div className="alerte">
          <strong>Ce Congrès vit ses dernières semaines.</strong> Celui qu'ont élu les Américains le 3 novembre 2026 siège à partir du {dateEnLettres(elu.entree)} : {elu.chambre.DEM} démocrates et {elu.chambre.REP} républicains à la Chambre, {elu.senat.DEM} démocrates et {elu.senat.REP} républicains au Sénat. D'ici là, votre parti garde la majorité dans les deux chambres.
        </div>
      )}
      <div className="grille-2">
        <div className="carte">
          <h3>Chambre des représentants</h3>
          <Hemicycle pays="etatsUnis" groupes={pol.groupes} majorite={pol.majorite} />
          <h3 style={{ marginTop: '0.6rem' }}>Sénat</h3>
          <Senat senat={pol.senat} pourPrevu={trimestreBudget ? vb?.senat : null} />
        </div>
        <div className="carte pile">
          <h3>Rapport de force <Info texte="Pour devenir loi, un texte doit passer la Chambre (majorité simple) puis le Sénat, où 60 voix sont nécessaires pour clore les débats (obstruction ou « filibuster »). Exception : la réconciliation budgétaire, à la majorité simple, une fois par exercice, pour des mesures de recettes et de dépenses (règle Byrd), jamais pour la Social Security." /></h3>
          <p className="petit">{pol.gouvernementDivise ? <strong className="negatif">Gouvernement divisé : les {autre.pluriel} contrôlent au moins une chambre.</strong> : 'Votre camp contrôle la Chambre et le Sénat.'}</p>
          <p className="petit">Réconciliation pour l'exercice {fy} : {pol.reconciliations.includes(fy) ? <strong>déjà utilisée</strong> : <strong className="positif">disponible</strong>}.</p>
          {pol.shutdown && <div className="alerte critique"><strong>Shutdown en cours</strong> depuis {combien(pol.shutdown.trimestres, 'trimestre')} : environ 750 000 agents fédéraux au chômage technique.</div>}
          <div className={`alerte ${f.margePlafond < 0 ? 'critique' : f.margePlafond < 900 ? '' : 'bonne'}`}>
            <strong>Plafond de la dette :</strong> {nombre(partie.statique.regles.nationale.plafond, 0)} Md$ ; dette brute {nombre(f.detteBrute ?? 0, 0)} Md$ ; marge {nombre(f.margePlafond ?? 0, 0)} Md$.
            {f.margePlafond < 900 && (
              <label className="petit" style={{ display: 'block', marginTop: 6 }}>Stratégie :
                <select value={decisions.plafondDette ?? 'negocier'} onChange={(ev) => majDecisions({ plafondDette: ev.target.value })} style={{ display: 'block', width: '100%', marginTop: 4 }}>
                  <option value="negocier">Négocier un relèvement bipartisan (concessions sur les dépenses)</option>
                  <option value="reconciliation">Le relever par réconciliation, avec les seuls {parti.pluriel}</option>
                  <option value="bras_de_fer">Bras de fer : refuser toute concession</option>
                </select>
              </label>
            )}
          </div>
          {trimestreBudget && vb && (
            <PrevisionCredits b={vb} incertain={incertitude > 0} autre={autre}
              titre={`Crédits de l'exercice ${septembre ? fy + 1 : fy} ${nomPeriode(partie) === 'semestre' ? (septembre ? 'en septembre' : 'ce semestre') : 'ce trimestre'}`} />
          )}
          {trimestreBudget && (
            <label className="petit">Procédure budgétaire :
              <select value={decisions.procedureBudget} onChange={(ev) => majDecisions({ procedureBudget: ev.target.value })} style={{ display: 'block', width: '100%', marginTop: 4 }}>
                <option value="auto">Budget complet s'il passe, sinon financement provisoire</option>
                <option value="complet">Budget complet uniquement (risque de shutdown)</option>
                <option value="cr">Financement provisoire : reconduire les crédits de l'an passé</option>
                <option value="compromis">Compromis avec les {autre.pluriel} ({autre.id === 'DEM' ? 'santé, solidarités, éducation' : 'défense, justice, agriculture'})</option>
              </select>
            </label>
          )}
        </div>
      </div>
      <div className="carte" style={{ overflowX: 'auto' }}>
        <h3>Groupes à la Chambre</h3>
        <table className="petit table-groupes">
          <thead><tr><th>Groupe</th><th className="nombre">Sièges</th><th>Position</th><th>Satisfaction</th></tr></thead>
          <tbody>{groupes.map((g) => (
            <tr key={g.id}>
              <td><span className="carre-groupe" style={{ background: g.couleur, marginRight: 6 }} />{g.nom}</td>
              <td className="nombre">{g.sieges}</td><td>{POSTURES[g.posture]}</td>
              <td><div className="ligne satisfaction"><Satisfaction valeur={g.satisfaction} /><span className="chiffres">{nombre(g.satisfaction, 1)}</span></div></td>
            </tr>
          ))}</tbody>
        </table>
        <p className="tres-petit muet">Chaque élu juge d'abord le contenu d'un texte, puis le camp qui le propose : un Congrès de l'autre parti peut voter vos lois, à condition d'y trouver son compte. Le Freedom Caucus, l'aile droite des républicains, ne publie pas la liste de ses membres (estimation).</p>
      </div>
      {vetos.length > 0 && (
        <div className="carte">
          <h3>Vos vetos</h3>
          <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {vetos.slice().reverse().map((v) => <li key={v.tour}>{v.trimestre} : {v.nom} — {v.tient ? 'le veto tient' : 'le Congrès passe outre'}</li>)}
          </ul>
        </div>
      )}
      {pol.votes.length > 0 && (
        <div className="carte">
          <h3>Derniers votes</h3>
          <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {pol.votes.slice(-6).reverse().map((v, i) => <li key={i}>{dateDuTour(partie, v.tour)} · {issueAuCongres(v)}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Parlement(props) {
  if (props.partie.pays === 'etatsUnis') return <ParlementEtatsUnis {...props} />;
  const { partie, decisions, majDecisions, prevision } = props;
  const pol = partie.politique;
  const fr = partie.pays === 'france';
  const groupes = (prevision?.satisfactions ?? pol.groupes).filter((g) => g.sieges > 0);
  const voteBudget = prevision?.budget;
  const t4 = voteBudgetPendantLeTour(partie);
  const parole493 = fr && promessesEnCours(partie).some((p) => p.id === 'sans493'); // « Pas de 49.3 » signé dans la feuille de route
  const institutions = fr ? resumeInstitutions(partie) : null;
  const senatPrevu = prevision?.texte?.senatFrance;
  return (
    <div className="pile">
      <h2>{fr ? 'Parlement : Assemblée nationale et Sénat' : 'Bundestag et coalition'}</h2>
      <div className="grille-2">
        <div className="carte">
          <Hemicycle pays={partie.pays} groupes={pol.groupes} majorite={pol.majorite} />
        </div>
        <div className="carte pile">
          <h3>Rapport de force <Info texte={fr
            ? 'La satisfaction de chaque groupe dépend de la proximité entre votre politique et ses positions (dépenses sociales, impôts, retraites, temps de travail, écologie, Europe, entreprises, sécurité, rigueur), de votre popularité et des concessions obtenues. Un groupe vote la censure si sa satisfaction passe sous son seuil.'
            : `La CDU/CSU gouverne avec ${nomAllies(partie)}. Ces partis votent ensemble, mais des députés peuvent faire défection si le leur est mécontent. Un allié peut aussi bloquer un texte au comité de coalition.`} /></h3>
          {fr ? (
            <>
              <p className="petit">Députés susceptibles de voter une censure : <strong>{pol.siegesCenseurs}</strong> sur <strong>{pol.majorite}</strong> nécessaires.</p>
              {prevision?.censure && <p className="petit muet">Avec vos décisions en cours : {prevision.censure.voix} voix de censure en cas de 49.3.</p>}
              <p className="petit muet">Le PS (69 sièges) est le pivot : en janvier 2026, la censure contre le budget 2026 n'a recueilli que 269 voix parce que les socialistes ne l'ont pas votée.</p>
            </>
          ) : (
            <>
              <p className="petit">Satisfaction {nomAllies(partie, 'du')} : <strong>{nombre(pol.coalition.satisfaction, 0)}/100</strong>{allies(partie).length > 1 && ` (${nomAllies(partie, 'le', [allieMecontent(partie)])} ${accordAllies([allieMecontent(partie)], 'est le plus réservé', 'sont les plus réservés')})`}{pol.coalition.rompue && <strong className="negatif"> — coalition rompue</strong>}</p>
              <p className="petit">Majorité : {pol.groupes.filter((g) => g.posture === 'gouvernement').reduce((s, g) => s + g.sieges, 0)} sièges pour {pol.majorite} nécessaires · deux tiers : {Math.ceil(pol.sieges * 2 / 3)}.</p>
              <p className="petit">Bundesrat : <strong>{voixAcquises(partie)} voix</strong> acquises (Länder gouvernés par {enumeration(['la CDU/CSU', ...allies(partie).map((p) => nomAllies(partie, 'le', [p]))])} seuls), {pol.bundesrat.majorite} nécessaires sur {pol.bundesrat.voix}. {voixAcquises(partie) >= pol.bundesrat.majorite ? 'C\'est assez pour un impôt partagé avec les Länder, sauf si l\'un d\'eux juge le texte inacceptable.' : 'Pour un impôt partagé avec les Länder, il faut donc convaincre d\'autres partis.'}</p>
              <details className="petit"><summary>Qui gouverne les seize Länder</summary><ListeLaender laender={laenderActuels(partie).map((L) => ({ ...L, gouvernement: gouvernementEnClair(L) }))} /></details>
            </>
          )}
          {voteBudget && (
            <div className={`alerte ${voteBudget.adopte ? 'bonne' : ''}`}>
              <strong>{t4 ? `Vote du budget ${partie.trimestre.annee + 1} ${nomPeriode(partie) === 'semestre' ? 'en décembre' : 'ce trimestre'}` : 'Si le budget était voté maintenant'}{prevision?.incertitude ? ' (pointage incertain, ± 25 voix)' : ''} :</strong> {prevision?.incertitude ? '≈ ' : ''}{voixEnClair(voteBudget)} → {voteBudget.adopte ? 'adopté' : 'rejeté'}.
            </div>
          )}
          {t4 && (
            <label className="petit">Procédure pour le budget :
              <select value={decisions.procedureBudget} onChange={(ev) => majDecisions({ procedureBudget: ev.target.value })} style={{ display: 'block', width: '100%', marginTop: 4 }}>
                <option value="auto">{!fr ? 'Vote au Bundestag' : parole493 ? 'Vote, sans 49.3 : vous l\'avez promis' : 'Vote, puis 49.3 si nécessaire'}</option>
                <option value="compromis">{fr ? `Compromis avec le PS (concessions sociales et fiscales)${parole493 ? '' : ', puis 49.3'}` : `Compromis avec ${nomAllies(partie)} (concessions sociales)`}</option>
                {fr && !parole493 && <option value="vote">Vote sans 49.3 (loi spéciale si rejet)</option>}
                {parole493 && <option value="49.3">Vote, puis 49.3 si nécessaire : promesse rompue</option>}
                {fr && <option value="ordonnances">Ordonnances (article 47){parole493 ? ' : promesse rompue' : ''}</option>}
              </select>
            </label>
          )}
          {fr && partie.role === 'president' && institutions?.cohabitation && (
            <p className="alerte petit" style={{ margin: 0 }}>Cohabitation : la majorité de l'Assemblée impose son Premier ministre ({institutions.cohabitation.premierMinistre}). Vous ne pouvez pas le renvoyer ; seule une dissolution gagnée y mettrait fin.</p>
          )}
          {fr && partie.role === 'president' && !institutions?.cohabitation && (() => {
            const profils = profilsPremierMinistre(partie);
            return (
            <div className="carte pile" style={{ background: 'var(--surface-2)' }}>
              <strong className="petit">Matignon : nommer le Premier ministre <Info texte="Prérogative du président (article 8 de la Constitution). Le profil du Premier ministre change la position des groupes : qui entre au gouvernement, qui le soutient sans y participer, qui arbitre la censure. Chaque changement ajoute de l'instabilité ; le nouveau gouvernement bénéficie d'un semestre de répit avant une censure." /></strong>
              <span className="tres-petit muet">Actuellement : {profils[partie.politique.premierMinistre?.profil ?? 'camp']?.nom}{partie.politique.nominations ? ` · ${combien(partie.politique.nominations, 'nomination')} depuis le début` : ''}{partie.politique.gouvernementsRenverses ? ` · ${combien(partie.politique.gouvernementsRenverses, 'gouvernement renversé', 'gouvernements renversés')}` : ''}</span>
              <select value={decisions.nominationPM ?? ''} onChange={(ev) => majDecisions({ nominationPM: ev.target.value || null })} aria-label="Profil du prochain Premier ministre">
                <option value="">Garder le Premier ministre actuel</option>
                {Object.entries(profils).filter(([id]) => id !== (partie.politique.premierMinistre?.profil ?? 'camp')).map(([id, p]) => <option key={id} value={id}>Nommer un Premier ministre {p.nom.charAt(0).toLowerCase() + p.nom.slice(1)}</option>)}
              </select>
              {decisions.nominationPM && profils[decisions.nominationPM] && <span className="tres-petit">{profils[decisions.nominationPM].description}</span>}
            </div>
            );
          })()}
          {fr && (
            <label className="petit" style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}><input type="checkbox" checked={!!decisions.dissolution} onChange={(ev) => majDecisions({ dissolution: ev.target.checked })} />
              <span>{partie.role === 'president' ? 'Dissoudre l\'Assemblée (article 12)' : 'Demander au président de dissoudre l\'Assemblée (il décide seul, selon votre entente)'} (législatives anticipées, possible un an après la précédente dissolution){institutions?.disponibles && !institutions.disponibles.dissolution ? ` — pas avant ${institutions.disponibles.moisAvantDissolution} mois` : ''}</span>
            </label>
          )}
        </div>
      </div>

      {institutions && (
        <div className="grille-2">
          <div className="carte">
            <h3>Sénat <span className="tres-petit muet">(président : {institutions.senat.president})</span></h3>
            <Hemicycle pays="senat" groupes={institutions.senat.groupes} majorite={175} />
          </div>
          <div className="carte pile">
            <h3 style={{ margin: 0 }}>Navette et dernier mot <Info texte="Chaque projet de loi adopté par l'Assemblée passe au Sénat. Le Gouvernement engage la procédure accélérée : en cas de désaccord, une commission mixte paritaire (7 députés, 7 sénateurs) cherche un texte commun ; si elle échoue, l'Assemblée statue définitivement (article 45). Exceptions : une révision de la Constitution (article 89) et une loi organique relative au Sénat (article 46) exigent son accord." /></h3>
            <p className="petit" style={{ margin: 0 }}>La droite et le centre (LR, Union centriste) détiennent <strong>{institutions.senat.majoriteDroiteCentre}</strong> sièges sur 348 : le Sénat ne peut ni renverser le Gouvernement ni être dissous, mais il peut ralentir les textes et bloquer les révisions de la Constitution.</p>
            {senatPrevu
              ? <div className={`alerte petit ${senatPrevu.adopte ? 'bonne' : ''}`}>Vos réformes au Sénat : {voixEnClair(senatPrevu)} → {senatPrevu.adopte ? 'accord probable' : 'désaccord : l\'Assemblée aurait le dernier mot'}.</div>
              : <p className="petit muet" style={{ margin: 0 }}>Proposez des réformes pour voir le pronostic du Sénat.</p>}
            <p className="tres-petit muet" style={{ margin: 0 }}>Prochain renouvellement de la moitié des sièges : septembre {institutions.senat.prochainRenouvellement}. Composition d'octobre 2026 (Sénat, Public Sénat).</p>
          </div>
        </div>
      )}

      <div className="carte" style={{ overflowX: 'auto' }}>
        <h3>Groupes</h3>
        <table className="petit table-groupes">
          <thead><tr><th>Groupe</th><th className="nombre">Sièges</th><th>Position</th><th>Satisfaction</th></tr></thead>
          <tbody>
            {groupes.map((g) => (
              <tr key={g.id}>
                <td><span className="carre-groupe" style={{ background: g.couleur, marginRight: 6 }} />{g.nom}</td>
                <td className="nombre">{g.sieges}</td>
                <td>{POSTURES[g.posture]}</td>
                <td><div className="ligne satisfaction"><Satisfaction valeur={g.satisfaction} /><span className="chiffres">{nombre(g.satisfaction, 1)}</span></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!fr && (
        <div className="carte">
          <h3>Accord de coalition</h3>
          <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {pol.coalition.engagements.map((x) => <li key={x.id} className={x.respecte ? '' : 'negatif'}>{x.respecte ? '✓' : '✗'} {x.nom} <span className="muet">(priorité {x.porteur === 'CDUCSU' ? 'de la CDU/CSU' : nomAllies(partie, 'du', [x.porteur])})</span></li>)}
          </ul>
          <p className="tres-petit muet">Formulations simplifiées de l'accord « Verantwortung für Deutschland » (2025).{allies(partie).includes('GRUENE') && ' Les priorités des Verts sont supposées : aucun accord de ce type n\'existe à ce jour.'}</p>
          <h3 style={{ marginTop: '0.8rem' }}>Intentions de vote</h3>
          <p className="petit">{Object.entries(pol.intentions).map(([p, v]) => `${p === 'CDUCSU' ? 'CDU/CSU' : p === 'AFD' ? 'AfD' : p === 'GRUENE' ? 'Verts' : p === 'LINKE' ? 'Die Linke' : p} ${pct(v, 0)}`).join(' · ')}</p>
        </div>
      )}

      {pol.votes.length > 0 && (
        <div className="carte">
          <h3>Derniers votes</h3>
          <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {pol.votes.slice(-6).reverse().map((v, i) => <li key={i}>{dateDuTour(partie, v.tour)} · {v.texte} : {voixEnClair(v)} — {v.adopte ? 'adopté' : 'rejeté'}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
