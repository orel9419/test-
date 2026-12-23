import React, { useState } from 'react';
import { bilanParole, echeancePromesses, effetsPromesse } from '../../engine/index.js';
import { dureeTrimestres, nomPeriode } from '../../engine/calendrier.js';
import { conseiller } from '../../data/cabinet.js';
import { nombre } from '../format.js';
import { HABITANTS, etatPromesse, enLettres, invitationSignature, placesPiste, pointsParGroupe, sansArticle, valeurCourte } from '../feuille.js';
import Modale from './Modale.jsx';
import Portrait from './Portrait.jsx';

/** Points gagnés ou perdus, groupe par groupe : « salariés +4 ». */
export function Points({ effets }) {
  return (
    <span className="points-parole">
      {pointsParGroupe(effets).map((g) => (
        <span key={g.id} className={`enjeu ${g.points > 0 ? 'bon' : 'mauvais'}`}>{sansArticle(g.nom)} <strong>{g.points > 0 ? '+' : '−'}{nombre(Math.abs(g.points), Number.isInteger(g.points) ? 0 : 1)}</strong></span>
      ))}
    </span>
  );
}

/** Rouleau de parchemin et cachet de cire. */
export const Rouleau = () => (
  <svg viewBox="0 0 150 116" className="rouleau" aria-hidden="true">
    <path d="M22 20h104q-7 8-7 16v58q0 10-9 14H34q-10-3-10-14V38q0-12-2-18Z" fill="#fdf6e3" stroke="#cdb67e" strokeWidth="2" />
    <path d="M22 20q-12 0-12 10t11 10h4q1-14-3-20Z" fill="#e9d7a8" stroke="#cdb67e" strokeWidth="2" /><path d="M110 108q14 0 15-10t-6-10v6q0 10-9 14Z" fill="#e9d7a8" stroke="#cdb67e" strokeWidth="2" />
    <path d="M38 40h66M38 52h58M38 64h64" stroke="#8d86a0" strokeWidth="3.5" strokeLinecap="round" /><path d="M40 86c6-12 12-8 9 0s8 4 12-3 7 2 6 5 7 0 14-5" fill="none" stroke="#26325c" strokeWidth="3" strokeLinecap="round" />
    <path d="m96 90-6 22 10-6 10 6-6-22Z" fill="#8f1822" /><circle cx="100" cy="86" r="15" fill="#b3202c" /><path d="m100 77 2.700 5.600 6.100.8-4.500 4.300 1.100 6.100-5.400-3-5.400 3 1.100-6.100-4.500-4.300 6.100-.8Z" fill="#e9a7a0" />
  </svg>
);

/** Piste d'un cap : du moins bon (à gauche) au mieux (à droite). Les valeurs sont écrites au-dessus. */
function Piste({ p, ton }) {
  const x = placesPiste(p);
  const pc = (v) => `${(v * 100).toFixed(1)}%`;
  return (
    <span className="piste" aria-hidden="true">
      <span className="piste-tenue" style={{ left: pc(x.cible) }} />
      <span className="piste-cible" style={{ left: pc(x.cible) }} />
      <span className="piste-au-jour" style={{ left: pc(x.jour) }} />
      <span className={`piste-au-terme ${ton}`} style={{ left: pc(x.terme) }} />
    </span>
  );
}

/** Ce qui reste à faire quand la promesse se compte : trois lois, deux réacteurs. */
function Unites({ p, tours, periode }) {
  const faits = Math.max(p.valeur, p.projection);
  return (
    <>
      <span className="unites" aria-hidden="true">{Array.from({ length: p.cible }, (_, i) => <span key={i} className={i < p.valeur ? 'fait' : i < faits ? 'prevu' : ''}>{i < p.valeur ? '✓' : ''}</span>)}</span>
      <p className="petit">
        <strong>{Math.round(p.valeur)} sur {p.cible}.</strong>{' '}
        {faits > p.valeur && `${Math.round(faits)} avec vos choix du moment. `}
        {p.manque > 0 && `Il en reste ${enLettres(p.manque)} en ${enLettres(tours).replace(/^une$/, 'un')} ${periode}${tours > 1 ? 's' : ''}.`}
      </p>
    </>
  );
}

/** Une promesse de la feuille de route : où elle en est, comment agir, comment y renoncer. */
function Promesse({ p, tours, annee, periode, allerA, onRenoncer }) {
  const [renonce, setRenonce] = useState(false);
  const etat = etatPromesse(p);
  const enCours = p.statut === 'en_cours';
  return (
    <li className={`promesse domaine-${p.domaine} ${enCours ? '' : `jugee ${etat.ton}`}`}>
      <p className="promesse-tete"><span><span aria-hidden="true">{p.icone}</span> {p.theme}</span><span className={`etat-promesse ${etat.ton}`}><span aria-hidden="true">{etat.icone}</span> {etat.texte}</span></p>
      <p className="promesse-slogan">« {p.slogan} »</p>
      {!enCours && <p className="petit promesse-motif">{p.motif}</p>}
      {enCours && p.type === 'cap' && !p.entier && (
        <>
          <dl className="promesse-chiffres">
            <div><dt><i className="marque au-jour" aria-hidden="true" />Aujourd'hui</dt><dd>{valeurCourte(p.id, p.valeur)}</dd></div>
            <div><dt><i className={`marque au-terme ${etat.ton}`} aria-hidden="true" />À ce rythme</dt><dd>{valeurCourte(p.id, p.projection)}</dd></div>
            <div><dt><i className="marque promis" aria-hidden="true" />Promis<span className="visuellement-cache"> pour fin {annee}</span></dt><dd>{valeurCourte(p.id, p.cible)}</dd></div>
          </dl>
          <Piste p={p} ton={etat.ton} />
        </>
      )}
      {enCours && p.type === 'cap' && p.entier && <Unites p={p} tours={tours} periode={periode} />}
      {enCours && p.type === 'ligne' && (p.alerte
        ? <p className="petit promesse-alerte"><strong>{p.alerte.quand === 'maintenant' ? 'Avec vos choix du moment' : `Si rien ne change, en ${p.alerte.quand}`} :</strong> {p.alerte.texte}</p>
        : <p className="petit promesse-motif">{p.interdit}</p>)}
      {enCours && !renonce && (
        <p className="promesse-actions">
          {p.leviers.map((l) => <button key={l.onglet} type="button" className="lien-bouton" onClick={() => allerA(l.onglet)}>{l.texte}</button>)}
          {p.renoncable && <button type="button" className="lien-bouton renoncer" onClick={() => setRenonce(true)}>Y renoncer…</button>}
        </p>
      )}
      {renonce && (
        <div className="promesse-renoncer">
          <p className="petit">Le dire vous-même coûte deux fois moins que d'être pris en défaut : <Points effets={effetsPromesse(p, 'abandonnee')} /></p>
          <p className="ligne"><button type="button" className="bouton petit danger" onClick={() => { setRenonce(false); onRenoncer(p.id); }}>Renoncer</button><button type="button" className="bouton petit" onClick={() => setRenonce(false)}>Garder la promesse</button></p>
        </div>
      )}
    </li>
  );
}

/** Pas de feuille de route en cours : l'occasion d'en signer une. */
function Invitation({ partie, genre, onSigner }) {
  const annee = echeancePromesses(partie).annee;
  const b = bilanParole(partie);
  return (
    <section className="feuille invitation" aria-labelledby="titre-feuille">
      <Rouleau />
      <div>
        <h3 id="titre-feuille">{genre === 'suite' ? 'Que promettez-vous pour la suite ?' : `Que promettez-vous ${HABITANTS[partie.pays].replace(/^les /, 'aux ')} ?`}</h3>
        <p>
          {genre === 'suite' && b.jugees > 0 && <><strong>{b.tenues + b.partielles} promesse{b.tenues + b.partielles > 1 ? 's' : ''} sur {b.jugees} tenue{b.tenues + b.partielles > 1 ? 's' : ''}, au moins en partie, jusqu'ici.</strong> </>}
          Signez jusqu'à trois promesses : elles seront jugées fin {annee}. Tenue, une promesse vous grandit. Trahie, elle vous suit jusqu'aux urnes.
        </p>
      </div>
      <button type="button" className="bouton-feuille" onClick={onSigner}>Choisir mes promesses</button>
    </section>
  );
}

/**
 * La feuille de route, sous le bureau : les promesses signées et où elles en
 * sont, ou l'invitation à en signer. Rien si l'on ne peut pas promettre
 * (cohabitation, fin de partie).
 */
export default function FeuilleDeRoute({ partie, suivi, allerA, onSigner, onDechirer, onRenoncer }) {
  const genre = invitationSignature(partie);
  if (genre) return <Invitation partie={partie} genre={genre} onSigner={onSigner} />;
  if (!suivi) return null;
  const periode = nomPeriode(partie);
  // Une promesse sur le point d'être rompue passe en tête : au téléphone, on ne voit que la première carte
  const enDanger = (p) => (p.alerte?.quand === 'maintenant' ? 1 : 0);
  const promesses = [...suivi.promesses].sort((a, b) => enDanger(b) - enDanger(a));
  return (
    <section className="feuille en-cours" aria-labelledby="titre-feuille">
      <div className="feuille-entete">
        <h3 id="titre-feuille">Votre feuille de route</h3>
        <p className="petit">Jugée fin {suivi.echeanceAnnee}{suivi.dechirable ? '' : suivi.trimestres > 1 ? `, dans ${dureeTrimestres(suivi.trimestres)}` : ', ce trimestre'}</p>
        {suivi.dechirable && <p className="petit feuille-dechirer">Publique dès que vous validerez le {periode}. <button type="button" className="lien-bouton" onClick={onDechirer}>La déchirer</button></p>}
      </div>
      <ul className={`promesses n${promesses.length}`}>
        {promesses.map((p) => <Promesse key={`${p.id}-${p.signeTour}`} p={p} tours={suivi.tours} annee={suivi.echeanceAnnee} periode={periode} allerA={allerA} onRenoncer={onRenoncer} />)}
      </ul>
    </section>
  );
}

/** Rappel en tête d'un onglet : les décisions en préparation vont rompre une promesse. */
export function RappelParole({ ruptures, allerA }) {
  if (!ruptures?.length) return null;
  return (
    <div className="rappel-parole" role="status">
      <span aria-hidden="true">✋</span>
      <p className="petit">{ruptures.map((r) => <span key={r.id}><strong>Vous avez promis : « {r.slogan} »</strong> {r.motif} </span>)}</p>
      <button type="button" className="lien-bouton" onClick={() => allerA('tableau')}>Ma feuille de route</button>
    </div>
  );
}

/** Avant de valider : une ligne rouge va être franchie. Revenir, renoncer publiquement, ou rompre sa parole. */
export function RuptureParole({ partie, ruptures, onRevenir, onRenoncer, onRompre }) {
  const periode = nomPeriode(partie);
  const certaine = ruptures.some((r) => r.certaine);
  const renoncables = ruptures.filter((r) => r.renoncable);
  const qui = conseiller(partie.pays, 'opinion');
  return (
    <Modale titre={certaine ? 'Vous allez manquer à votre parole' : 'Une promesse est en danger'} onFermer={onRevenir} largeur={560}>
      <div className="rupture-avis"><Portrait personne={qui} taille={64} humeur="inquiet" /><p><strong>{qui.nom}</strong><br />« {certaine ? 'On ressortira cette phrase, mot pour mot. C\'est vraiment votre choix ?' : 'Si cela tourne mal, on vous rappellera cette phrase.'} »</p></div>
      <ul className="ruptures">
        {ruptures.map((r) => (
          <li key={r.id}>
            <p className="promesse-slogan">« {r.slogan} »</p>
            <p className="petit">{r.motif}</p>
            <p className="petit">Une parole trahie coûte, en popularité : <Points effets={r.effets} /></p>
          </li>
        ))}
      </ul>
      <div className="ligne">
        <button type="button" className="bouton principal" onClick={onRevenir}>Revoir mes décisions</button>
        <button type="button" className="bouton danger" onClick={onRompre}>{certaine ? `Rompre et valider le ${periode}` : 'Valider quand même'}</button>
        {renoncables.length > 0 && <button type="button" className="bouton" onClick={() => onRenoncer(renoncables.map((r) => r.id))}>Y renoncer d'abord (deux fois moins cher)</button>}
      </div>
    </Modale>
  );
}
