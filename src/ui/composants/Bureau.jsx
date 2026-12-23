import React, { useMemo } from 'react';
import BureauDecor from './BureauDecor.jsx';
import Portrait from './Portrait.jsx';
import { conseiller } from '../../data/cabinet.js';
import { etatBureau, motDuCabinet } from '../bureau.js';
import { invitationSignature } from '../feuille.js';
import { jouerSon } from '../sons.js';

/**
 * Le bureau : première chose que l'on voit à chaque tour. Les objets posés
 * sur la table sont de vrais boutons (dossiers, journal, téléphone…) et leur
 * aspect dit l'état de la partie ; dessous, un membre du cabinet indique la
 * prochaine chose utile à faire.
 */
function Objet({ id, nom, detail, badge, alerte, plat, son = 'papier', allerA, onglet, aria, children }) {
  return (
    <button type="button" className={`objet objet-${id} ${plat ? 'a-plat' : ''} ${alerte ? 'en-alerte' : ''}`} onClick={() => { jouerSon(son); allerA?.(onglet); }} aria-label={aria ?? (detail ? `${nom} : ${detail}` : nom)}>
      <span className="objet-dessin" aria-hidden="true">{children}</span>
      {badge ? <span className="objet-badge" aria-hidden="true">{badge}</span> : null}
      <span className="objet-nom" aria-hidden="true">{nom}{detail && <small>{detail}</small>}</span>
    </button>
  );
}

/** Pile de chemises : une par dossier, à la couleur du conseiller qui le porte. */
function Dossiers({ dossiers }) {
  const pile = dossiers.length ? dossiers.slice(0, 5) : [];
  const ANGLES = [-2.5, 3, -4, 2, -1];
  const tout = pile.length > 0 && pile.every((d) => d.decide);
  return (
    <svg viewBox="0 0 220 176">
      <rect x="14" y="26" width="196" height="144" rx="8" fill="#000" opacity=".2" />
      <rect x="10" y="20" width="200" height="148" rx="7" fill="#5a3a26" /><rect x="17" y="27" width="186" height="134" rx="4" fill="#3d2718" />
      {pile.map((_, k) => pile[pile.length - 1 - k]).map((d, k) => (
        <g key={d.id} className={`domaine-${d.domaine}`} transform={`translate(0 ${-k * 9}) rotate(${ANGLES[k % 5]} 110 90)`}>
          <path d="M24 38h58l8 9h106q4 0 4 4v104q0 4-4 4H24q-4 0-4-4V42q0-4 4-4Z" fill="var(--dossier, #c9973f)" className="chemise" />
          <path d="M20 58h180" stroke="#000" strokeWidth="1.500" opacity=".14" />
          <rect x="56" y="76" width="108" height="46" rx="3" fill="#fffdf6" /><path d="M66 88h88M66 98h70M66 108h80" stroke="#b9b2a2" strokeWidth="3.500" strokeLinecap="round" />
          <path d="M186 47v112" stroke="#000" strokeWidth="5" opacity=".16" />
        </g>
      ))}
      {pile.length > 0 && <g transform={`translate(112 ${100 - (pile.length - 1) * 9}) rotate(-9)`}><rect x="-62" y="-18" width="124" height="36" rx="5" fill={tout ? '#eaf6ee' : '#fff1ee'} stroke={tout ? '#1c7a48' : '#c22f2f'} strokeWidth="4" /><text textAnchor="middle" y="7" fontSize="19" fontWeight="800" textLength={tout ? 78 : 106} lengthAdjust="spacingAndGlyphs" fill={tout ? '#1c7a48' : '#c22f2f'} fontFamily="system-ui, sans-serif">{tout ? 'DÉCIDÉ' : 'À DÉCIDER'}</text></g>}
      {!pile.length && <path d="M52 94h116" stroke="#7a573c" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}

const Telephone = ({ sonne }) => (
  <svg viewBox="0 0 150 124">
    <ellipse cx="75" cy="112" rx="62" ry="9" fill="#000" opacity=".25" />
    <path d="M18 104q-6 0-4-8l12-40q2-8 10-8h78q8 0 10 8l12 40q2 8-4 8Z" className="tel-corps" /><path d="M36 48h78q8 0 10 8l2 7H24l2-7q2-8 10-8Z" fill="#fff" opacity=".12" />
    <rect x="62" y="58" width="50" height="11" rx="2" fill="#9fd4c4" className={sonne ? 'v-diode' : ''} />
    <g fill="#fff" opacity=".85">{[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={62 - r * 1.500 + c * (13 + r * 0.8)} y={75 + r * 9} width={9 + r} height="6" rx="1.500" />))}</g>
    <g className="tel-combine"><path d="M14 46C10 26 22 16 40 16h70c18 0 30 10 26 30-2 9-12 11-22 9-6-1-8-6-8-11 0-4-2-5-6-5H50c-4 0-6 1-6 5 0 5-2 10-8 11-10 2-20 0-22-9Z" className="tel-corps" /><path d="M30 24q8-5 20-4h50q12-1 20 4" fill="none" stroke="#fff" strokeWidth="3" opacity=".3" strokeLinecap="round" /></g>
    {sonne && <g className="tel-ondes" fill="none" stroke="#ff5b45" strokeWidth="5" strokeLinecap="round"><path d="M8 14Q0 24 2 36M142 14q8 10 6 22" /><path d="M22 4Q12 8 8 14M128 4q10 4 14 10" /></g>}
  </svg>
);

const ProjetDeLoi = ({ n }) => (
  <svg viewBox="0 0 190 170">
    <rect x="16" y="14" width="164" height="150" rx="4" fill="#000" opacity=".18" />
    <rect x="22" y="12" width="150" height="146" rx="3" fill="#efe8d6" transform="rotate(4 95 85)" /><rect x="16" y="8" width="154" height="150" rx="3" fill="#fffdf6" />
    <path d="M16 8h34L16 42Z" className="loi-a" /><path d="M50 8h14L16 56V42Z" fill="#fff" /><path d="M64 8h14L16 70V56Z" className="loi-c" />
    <text x="100" y="57" textAnchor="middle" fontSize="17" textLength="132" lengthAdjust="spacingAndGlyphs" fontWeight="700" fill="#1d2a4a" fontFamily="var(--titre)">PROJET DE LOI</text>
    <path d="M36 80h114M36 94h104M36 108h112M36 122h72" stroke="#c8c1b0" strokeWidth="4" strokeLinecap="round" />
    {n > 0 && <g transform="translate(134 128)"><circle r="17" fill="#b3202c" /><path d="M-9 14l-5 18 14-8 14 8-5-18Z" fill="#8f1822" /><circle r="11" fill="none" stroke="#e58a8f" strokeWidth="2" /><path d="M-5 0l4 4 7-8" fill="none" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" /></g>}
    <g transform="translate(120 104) rotate(-38)"><path d="M-6 0h12v58l-6 14-6-14Z" fill="#16233f" /><path d="M-6 44h12v6H-6Z" fill="#e4c47c" /><path d="M-3 62h6l-3 10Z" fill="#e4c47c" /><path d="M-6 0h12v-5q-6-5-12 0Z" fill="#e4c47c" /></g>
  </svg>
);

const Maroquin = ({ annee, vote, passe }) => (
  <svg viewBox="0 0 170 150">
    <rect x="12" y="24" width="152" height="120" rx="9" fill="#000" opacity=".2" /><path d="M58 22v-8q0-6 6-6h40q6 0 6 6v8" fill="none" stroke="#5e1018" strokeWidth="7" />
    <rect x="6" y="18" width="152" height="122" rx="9" fill="#9c1f2b" /><path d="M6 27q0-9 9-9h134q9 0 9 9v36H6Z" fill="#b32734" />
    <rect x="14" y="26" width="136" height="106" rx="5" fill="none" stroke="#e4c47c" strokeWidth="2" /><path d="M6 63h64M94 63h64" stroke="#6d131d" strokeWidth="2.500" /><rect x="70" y="54" width="24" height="18" rx="3" fill="#e4c47c" /><circle cx="82" cy="63" r="3" fill="#6d131d" />
    <text x="82" y="101" textAnchor="middle" fontSize="27" fontWeight="700" letterSpacing="1.5" fill="#f3dca2" fontFamily="var(--titre)">BUDGET</text><text x="82" y="125" textAnchor="middle" fontSize="20" fontWeight="700" fill="#f3dca2" fontFamily="var(--titre)">{annee}</text>
    {vote && <g transform="translate(140 34)"><circle r="15" fill={passe ? '#1c7a48' : '#ffb01f'} stroke="#fff" strokeWidth="3" />{passe ? <path d="M-6 0l4 5 8-9" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" /> : <path d="M0-7v8M0 6v.5" stroke="#3a2300" strokeWidth="4.500" strokeLinecap="round" />}</g>}
  </svg>
);

const Micros = () => (
  <svg viewBox="0 0 110 150">
    <ellipse cx="55" cy="142" rx="36" ry="7" fill="#000" opacity=".24" /><path d="M22 140q0-9 33-9t33 9Z" fill="#2b2f3a" />
    <path d="M50 134C48 96 40 78 34 62M60 134c2-38 10-56 16-72" fill="none" stroke="#3a3f4c" strokeWidth="5" />
    <g transform="translate(31 44) rotate(-18)"><rect x="-13" y="-32" width="26" height="42" rx="13" fill="#3d4352" /><path d="M-13-16h26M-13-6h26M-6-30v38M6-30v38" stroke="#6a7285" strokeWidth="1.500" /><rect x="-14" y="8" width="28" height="15" rx="3" fill="#c22f2f" /></g>
    <g transform="translate(79 44) rotate(18)"><rect x="-13" y="-32" width="26" height="42" rx="13" fill="#3d4352" /><path d="M-13-16h26M-13-6h26M-6-30v38M6-30v38" stroke="#6a7285" strokeWidth="1.500" /><rect x="-14" y="8" width="28" height="15" rx="3" fill="#2f7bd8" /></g>
  </svg>
);

const Globe = () => (
  <svg viewBox="0 0 130 156">
    <ellipse cx="65" cy="148" rx="38" ry="7" fill="#000" opacity=".24" /><path d="M36 146q2-12 29-12t29 12Z" fill="#8a5a2c" /><path d="M60 134v-14h10v14Z" fill="#b98a2f" />
    <circle cx="65" cy="64" r="50" fill="#2f78b4" /><clipPath id="globe-rond"><circle cx="65" cy="64" r="50" /></clipPath>
    <g clipPath="url(#globe-rond)"><g className="globe-terres" fill="#7fb56a">{[0, 150].map((d) => <g key={d} transform={`translate(${d} 0)`}><path d="M10 34c14-12 30-10 34 0 3 8-8 10-10 18-2 9 6 12 2 22-6 12-14 4-16-8-2-10-14-18-10-32ZM52 82c8-4 16 0 14 10s-8 20-13 16-7-22-1-26Z" /><path d="M84 28c16-8 40-6 48 4 6 10-6 14-14 18-6 4-2 10-10 12-9 1-10-8-16-12-8-5-16-16-8-22ZM88 62c10-2 18 4 16 14s-6 22-13 20-12-30-3-34ZM124 86c8-3 14 2 12 8s-14 6-16 0 0-7 4-8Z" /></g>)}</g><path d="M65 14a50 50 0 0 1 0 100 62 62 0 0 0 0-100Z" fill="#000" opacity=".14" /><ellipse cx="46" cy="40" rx="17" ry="11" fill="#fff" opacity=".22" transform="rotate(-32 46 40)" /></g>
    <path d="M36 16A58 58 0 1 0 116 90" fill="none" stroke="#b98a2f" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

const HUMEURS = { sourire: 'sourire', inquiet: 'inquiet', neutre: 'neutre' };

export default function Bureau({ partie, decisions, conseils, prevision, editionLue, allerA, onValider, onSigner, children }) {
  const e = useMemo(() => etatBureau(partie, { decisions, conseils, prevision, editionLue }), [partie, decisions, conseils, prevision, editionLue]);
  const mot = useMemo(() => motDuCabinet(partie, { decisions, conseils, prevision, promettre: invitationSignature(partie) }), [partie, decisions, conseils, prevision]);
  const qui = conseiller(partie.pays, mot.domaine);
  const palais = partie.pays === 'france' ? (partie.role === 'president' ? 'elysee' : 'matignon') : partie.pays;
  const nbReformes = e.prepares.reformes;
  return (
    <section className="bureau" aria-label="Votre bureau">
      <div className={`bureau-scene ciel-${e.ciel}`} role="group" aria-label={e.description}>
        <BureauDecor pays={partie.pays} palais={palais} saison={e.saison} ciel={e.ciel} manifestation={e.manifestation} vitrine={e.vitrine} />
        <Objet id="telephone" nom="Téléphone" detail={e.telephone.sonne ? 'on vous appelle' : null} alerte={e.telephone.sonne} son="telephone" allerA={allerA} onglet={e.telephone.onglet} aria={e.telephone.sonne ? `Le téléphone sonne : ${e.telephone.titre}` : 'Téléphone : appeler un partenaire (diplomatie)'}><Telephone sonne={e.telephone.sonne} /></Objet>
        {e.echeance && (
          <Objet id="calendrier" nom="Échéance" son="clic" allerA={allerA} onglet="opinion" aria={`Prochaine échéance : ${e.echeance.nom}, ${e.echeance.texte.toLowerCase()}`}>
            <span className={`chevalet ${e.echeance.proche ? 'proche' : ''}`}><span className="chevalet-nom">{e.echeance.nom}</span><strong>{e.echeance.texte}</strong></span>
          </Objet>
        )}
        <Objet id="micros" nom="Allocution" badge={e.prepares.communication ? '✓' : null} son="clic" allerA={allerA} onglet="communication" aria={e.prepares.communication ? 'Allocution : prête' : 'Prendre la parole'}><Micros /></Objet>
        <Objet id="globe" nom="Monde" badge={e.prepares.diplomatie || null} allerA={allerA} onglet="diplomatie" son="clic" aria="Diplomatie"><Globe /></Objet>
        <Objet id="budget" nom="Budget" detail={e.budget.vote ? 'vote ce tour' : null} badge={e.prepares.budget || null} allerA={allerA} onglet="budget" aria={`Budget ${e.budget.annee}${e.budget.vote ? `, voté pendant ce tour${e.budget.passe === false ? ', sans majorité pour l\'instant' : ''}` : ''}`}><Maroquin annee={e.budget.annee} vote={e.budget.vote} passe={e.budget.passe} /></Objet>
        {e.journal && (
          <Objet id="journal" nom="Journal" badge={e.journal.nouveau ? '!' : null} plat allerA={allerA} onglet="presse" aria={`Revue de presse : ${e.journal.titre}`}>
            <span className="gazette"><span className="gazette-tete">La Une</span><span className="gazette-titre">{e.journal.titre}</span><span className="gazette-photo" /><span className="gazette-lignes" /></span>
          </Objet>
        )}
        <Objet id="dossiers" nom="Dossiers" detail={!e.restants && !e.dossiers.length ? 'aucun' : null} badge={e.restants || null} alerte={e.restants > 0} plat allerA={allerA} onglet="evenements" aria={e.restants ? `Dossiers : ${e.restants} à trancher` : e.dossiers.length ? 'Dossiers : tout est tranché' : 'Dossiers : aucun ce tour'}><Dossiers dossiers={e.dossiers} /></Objet>
        <Objet id="reformes" nom="Réformes" detail={nbReformes ? `${nbReformes} en préparation` : null} badge={nbReformes || null} plat allerA={allerA} onglet="reformes"><ProjetDeLoi n={nbReformes} /></Objet>
      </div>
      <div key={mot.texte} className={`dialogue domaine-${mot.domaine}`} role="status">
        <Portrait personne={qui} humeur={HUMEURS[mot.humeur]} taille={92} />
        <p className="dialogue-nom"><strong>{qui.nom}</strong><span>{qui.fonction}</span></p>
        <p className="dialogue-mot">{mot.texte}</p>
        <div className="dialogue-actions">
          {mot.actions.map((a, i) => <button key={a.texte} type="button" className={`bouton-dialogue ${i === 0 ? 'principal' : ''}`} onClick={() => (a.valider ? onValider?.() : a.feuille ? onSigner?.() : allerA?.(a.onglet))}>{a.texte}</button>)}
        </div>
      </div>
      {children}
    </section>
  );
}
