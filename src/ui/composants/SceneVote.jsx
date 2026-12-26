import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chambre from './Chambre.jsx';
import Portrait from './Portrait.jsx';
import { conseiller } from '../../data/cabinet.js';
import { jouerSon, roulement } from '../sons.js';
import { mouvementReduit } from '../options.js';
import { positionDuGroupe } from '../scenes.js';
import { voixEnClair } from '../../engine/accord.js';

const VOTES = {
  pour: { couleur: '#2fc6a4', nom: 'pour', signe: '✓' },
  contre: { couleur: '#ff7058', nom: 'contre', signe: '✕' },
  abstention: { couleur: '#c6cfdd', nom: 'abstention', signe: '–' },
};
const CENSURE = '#ff7058';

/** Déroulé de la scène : chaque étape et sa durée (null : on attend le joueur). */
function derouler(s) {
  const e = [];
  if (s.type === 'vote') {
    e.push({ type: 'entree', ms: 1100 });
    const pas = s.ordre.length > 7 ? 430 : s.ordre.length > 3 ? 560 : 800;
    s.ordre.forEach((id) => {
      if (id === s.decisif) e.push({ type: 'suspense', id, ms: 1700 });
      e.push({ type: 'groupe', id, ms: pas });
    });
    e.push({ type: 'resultat', ms: null });
  }
  if (s.motion) {
    e.push({ type: 'engagement', ms: null });
    const pas = s.motion.votants.length > 4 ? 620 : 850;
    s.motion.votants.forEach((v) => e.push({ type: 'votant', id: v.id, ms: pas }));
    e.push({ type: 'verdict', ms: null });
  }
  return e;
}

/** Barre d'un camp : le compteur monte, le repère montre ce qu'il faut atteindre. */
function Balance({ nom, signe, valeur, max, couleur, repere, legendeRepere }) {
  return (
    <div className="balance">
      <span className="balance-nom"><span aria-hidden="true">{signe}</span> {nom}</span>
      <span className="balance-piste">
        <span className="balance-plein" style={{ width: `${Math.min(100, (valeur / max) * 100)}%`, background: couleur }} />
        {repere > 0 && <span className="balance-repere" style={{ left: `${Math.min(100, (repere / max) * 100)}%` }}><span>{legendeRepere}</span></span>}
      </span>
      <strong className="balance-valeur" key={valeur}>{valeur}</strong>
    </div>
  );
}

/** Phrase de la directrice de cabinet, selon ce qui vient de se passer. */
function commentaire(s, phase) {
  const m = s.motion;
  if (phase === 'verdict') {
    if (m.adoptee) return { humeur: 'inquiet', texte: 'C\'est fini pour cette équipe. Il va falloir tout reconstruire.' };
    const manque = m.majorite - m.voix;
    return manque <= 40
      ? { humeur: 'inquiet', texte: `À ${manque} voix près, nous tombions. Il faut parler aux oppositions avant la prochaine fois.` }
      : { humeur: 'sourire', texte: 'Les oppositions restent trop divisées pour nous renverser.' };
  }
  if (s.resteSenat) return { humeur: 'neutre', texte: 'Le plus dur reste à faire : convaincre soixante sénateurs.' };
  const marge = Math.abs(s.pour - s.contre);
  if (s.adopte) return marge <= 20 ? { humeur: 'neutre', texte: 'On a eu chaud. Chaque voix compte ici.' } : { humeur: 'sourire', texte: 'Une vraie majorité. Profitons-en pour avancer.' };
  if (m) return { humeur: 'inquiet', texte: 'Nous n\'avons pas la majorité. Il reste le 49.3, mais il use votre autorité.' };
  return { humeur: 'inquiet', texte: 'Il faudra revoir la copie, ou trouver des alliés.' };
}

/**
 * Vote au Parlement : l'hémicycle s'allume groupe par groupe, le groupe
 * décisif parle en dernier. Si le gouvernement engage sa responsabilité
 * (49.3), la motion de censure est dépouillée dans la foulée.
 */
export default function SceneVote({ scene: s, onFin, derniere }) {
  const etapes = useMemo(() => derouler(s), [s]);
  const calme = useMemo(() => mouvementReduit(), []);
  const [k, setK] = useState(() => (calme ? Math.max(0, etapes.findIndex((e) => e.type === 'resultat' || e.type === 'engagement')) : 0));
  const etape = etapes[k];
  const bouton = useRef(null);
  const tambour = useRef(() => {});
  const fini = etape.type === 'verdict' || (etape.type === 'resultat' && !s.motion);
  const arret = etape.ms === null;

  // Horloge de la scène et sons de chaque étape
  useEffect(() => {
    const suivants = etapes.slice(k);
    if (etape.type === 'entree') jouerSon('marteau');
    if (etape.type === 'groupe' && etapes[k - 1]?.type === 'entree') tambour.current = roulement(suivants.filter((e) => e.type === 'groupe' || e.type === 'suspense').reduce((t, e) => t + e.ms, 0) / 1000);
    if (etape.type === 'votant' && etapes[k - 1]?.type === 'engagement') tambour.current = roulement(suivants.filter((e) => e.type === 'votant').reduce((t, e) => t + e.ms, 0) / 1000);
    if (etape.type === 'groupe' || etape.type === 'votant') jouerSon('tic');
    if (etape.type === 'resultat') { tambour.current(); jouerSon('marteau'); setTimeout(() => jouerSon(s.adopte ? 'applaudissements' : 'protestations'), 500); }
    if (etape.type === 'engagement') jouerSon('gong');
    if (etape.type === 'verdict') { tambour.current(); jouerSon('marteau'); setTimeout(() => jouerSon(s.motion.adoptee ? 'echec' : 'succes'), 520); }
    if (arret) { bouton.current?.focus({ preventScroll: true }); return undefined; }
    const m = setTimeout(() => setK((x) => x + 1), etape.ms);
    return () => clearTimeout(m);
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tambour.current(), []);

  /** Un clic ou une touche : on file au prochain résultat ; sur un résultat, on continue. */
  const avancer = () => {
    if (fini) { onFin(); return; }
    if (calme && etape.type === 'engagement') { setK(etapes.length - 1); return; }
    if (arret) { setK(k + 1); return; }
    const j = etapes.findIndex((e, i) => i > k && e.ms === null);
    setK(j < 0 ? etapes.length - 1 : j);
  };

  const phaseMotion = ['engagement', 'votant', 'verdict'].includes(etape.type);
  const reveles = new Set(etapes.slice(0, k + 1).filter((e) => e.type === 'groupe').map((e) => e.id));
  const censeurs = new Set(etapes.slice(0, k + 1).filter((e) => e.type === 'votant').map((e) => e.id));
  const somme = (cle) => s.groupes.filter((g) => reveles.has(g.id)).reduce((t, g) => t + g[cle], 0);
  const pour = somme('pour'), contre = somme('contre');
  const voixCensure = (s.motion?.votants ?? []).filter((v) => censeurs.has(v.id)).reduce((t, v) => t + v.sieges, 0);
  const total = s.groupes.reduce((t, g) => t + g.sieges, 0);

  const couleurs = {};
  for (const g of s.groupes) {
    if (phaseMotion) { if (censeurs.has(g.id)) couleurs[g.id] = CENSURE; continue; }
    if (!reveles.has(g.id)) continue;
    const abst = g.sieges - g.pour - g.contre;
    couleurs[g.id] = [[VOTES.pour.couleur, g.pour], [VOTES.abstention.couleur, abst], [VOTES.contre.couleur, g.contre]].filter((x) => x[1] > 0);
  }
  const g = s.groupes.find((x) => x.id === etape.id);
  const v = s.motion?.votants.find((x) => x.id === etape.id);
  const max = Math.max(s.pour ?? 0, s.contre ?? 0, s.seuil ?? 0) * 1.08;
  const com = arret && etape.type !== 'engagement' ? commentaire(s, etape.type) : null;
  const direct = conseiller(s.pays, 'direction');
  const gagne = etape.type === 'verdict' ? !s.motion.adoptee : s.adopte;

  return (
    <div className={`scene-vote phase-${etape.type}`} onClick={(ev) => { if (!arret && !ev.target.closest('button')) avancer(); }}>
      <header className="scene-titre">
        <p className="surtitre">{s.lieu} · {s.date}</p>
        <h2>{phaseMotion ? 'Motion de censure' : s.titre}</h2>
        <p className="scene-sous-titre">{phaseMotion ? `Article ${s.motion.article === '49.3' ? '49, alinéa 3' : '49, alinéa 2'} : il faut ${s.motion.majorite} voix pour renverser le gouvernement` : s.pointage ? 'Le pointage, groupe par groupe' : s.seuil ? `${s.seuil} voix nécessaires` : 'Le vote, groupe par groupe'}</p>
      </header>

      <div className="scene-salle">
        <Chambre pays={s.pays} groupes={s.groupes} couleurs={couleurs} actif={etape.id ?? null} sourdine={etape.type === 'engagement'}
          etiquette={phaseMotion ? `Motion de censure : ${s.motion.voix} voix, ${s.motion.majorite} nécessaires` : `${s.titre} : ${voixEnClair(s)}`} />
        {etape.type === 'engagement' && (
          <div className="scene-article"><strong>{s.motion.article}</strong><span>{s.motion.article === '49.3' ? 'Vous engagez la responsabilité du gouvernement' : 'Les oppositions veulent vous renverser'}</span></div>
        )}
        {arret && etape.type !== 'engagement' && (
          <div className={`scene-tampon ${gagne ? 'bon' : 'mauvais'}`} aria-hidden="true">{etape.type === 'verdict' ? (s.motion.adoptee ? 'Renversé' : s.type === 'vote' ? 'Adopté' : 'Sauvé') : s.adopte ? 'Adopté' : s.motion ? 'Minoritaire' : 'Rejeté'}</div>
        )}
      </div>

      <div className="scene-compteurs">
        {phaseMotion ? (
          <Balance nom="Censure" signe="✕" valeur={voixCensure} max={s.motion.majorite * 1.16} couleur={CENSURE} repere={s.motion.majorite} legendeRepere={`${s.motion.majorite}`} />
        ) : (
          <>
            <Balance nom="Pour" signe="✓" valeur={pour} max={max} couleur={VOTES.pour.couleur} repere={s.seuil ?? 0} legendeRepere={s.seuil} />
            <Balance nom="Contre" signe="✕" valeur={contre} max={max} couleur={VOTES.contre.couleur} />
          </>
        )}
      </div>

      <div className="scene-annonce" role="status" aria-live="polite">
        {etape.type === 'entree' && <p>Les députés rejoignent leur place…</p>}
        {etape.type === 'suspense' && <p className="suspense">Tout repose sur <strong>{g.nom}</strong> ({g.sieges} sièges)…</p>}
        {etape.type === 'groupe' && <p><span className="pastille-groupe" style={{ background: g.couleur }} /> <strong>{g.nom}</strong> : {positionDuGroupe(g)}{etape.id === s.decisif && <span className="mention-decisive">vote décisif</span>}</p>}
        {etape.type === 'votant' && <p><span className="pastille-groupe" style={{ background: v.couleur }} /> <strong>{v.nom}</strong> : {v.sieges} voix pour la censure</p>}
        {etape.type === 'engagement' && <p>{s.motion.article === '49.3' ? <>Le texte est adopté <strong>sans vote</strong>, sauf si une motion de censure réunit la majorité absolue des députés, soit {s.motion.majorite} voix.</> : <>L'opposition dépose une motion sans que vous ayez engagé votre responsabilité : elle doit réunir {s.motion.majorite} voix.</>}</p>}
        {etape.type === 'resultat' && <><p className="scene-conclusion">{s.conclusion}</p>{s.suite && <p className="petit">{s.suite}</p>}</>}
        {etape.type === 'verdict' && <p className="scene-conclusion">{s.motion.conclusion}</p>}
      </div>
      {com ? (
        <div className="scene-commentaire"><Portrait personne={direct} taille={52} humeur={com.humeur} /><p><strong>{direct.nom}</strong><br />« {com.texte} »</p></div>
      ) : (
        <ul className="scene-groupes">
          {s.groupes.map((x) => {
            const vu = phaseMotion ? censeurs.has(x.id) : reveles.has(x.id);
            const vote = phaseMotion ? 'contre' : x.vote === 'partage' ? (x.pour >= x.contre ? 'pour' : 'contre') : x.vote;
            return <li key={x.id} className={vu ? `vu ${vote}` : ''}><span className="pastille-groupe" style={{ background: x.couleur }} />{x.nom} {x.sieges}</li>;
          })}
        </ul>
      )}
      <div className="scene-actions">
        <button ref={bouton} type="button" className={`bouton-scene ${arret ? 'principal' : ''}`} onClick={avancer}>
          {fini ? (derniere ? 'Voir le bilan' : 'Continuer') : etape.type === 'resultat' ? 'Engager le 49.3' : etape.type === 'engagement' ? 'Dépouiller la motion' : 'Aller au résultat'}
        </button>
      </div>
    </div>
  );
}
