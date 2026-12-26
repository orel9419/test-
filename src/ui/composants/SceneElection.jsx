import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chambre from './Chambre.jsx';
import Confettis from './Confettis.jsx';
import Portrait from './Portrait.jsx';
import { conseiller } from '../../data/cabinet.js';
import { jouerSon } from '../sons.js';
import { mouvementReduit } from '../options.js';

const COMPTE = ['19:59:57', '19:59:58', '19:59:59', '20:00:00'];
const fr = (x) => x.toFixed(1).replace('.', ',');

/** Pourcentage qui monte jusqu'à sa valeur. */
function Monte({ valeur, actif, duree = 1500, decimales = 1 }) {
  const [v, setV] = useState(actif ? valeur : 0);
  useEffect(() => {
    if (!actif || mouvementReduit()) { setV(valeur); return undefined; }
    let image; const t0 = performance.now();
    const pas = (t) => {
      const x = Math.min(1, (t - t0) / duree);
      setV(valeur * (1 - (1 - x) ** 3));
      if (x < 1) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(image);
  }, [valeur, actif, duree]);
  return <>{v.toFixed(decimales).replace('.', ',')}</>;
}

/** Silhouette d'un candidat, aux couleurs de son camp. */
function Silhouette({ couleur, gagnant }) {
  return (
    <svg className={`silhouette ${gagnant ? 'gagnant' : ''}`} viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r="76" fill={couleur} opacity=".22" /><circle cx="80" cy="80" r="76" fill="none" stroke={couleur} strokeWidth="4" />
      <clipPath id={`sil-${couleur.slice(1)}`}><circle cx="80" cy="80" r="74" /></clipPath>
      <g clipPath={`url(#sil-${couleur.slice(1)})`}><circle cx="80" cy="66" r="26" fill={couleur} /><path d="M26 162c0-42 22-58 54-58s54 16 54 58Z" fill={couleur} /><path d="M64 106l16 24 16-24" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity=".8" /></g>
    </svg>
  );
}

function Duel({ duel }) {
  const [a, b] = duel;
  return (
    <div className="duel">
      {[a, b].map((c, i) => (
        <div key={c.nom} className={`duelliste ${i ? 'droite' : 'gauche'} ${c.part >= 50 ? 'gagnant' : ''}`}>
          <Silhouette couleur={c.couleur} gagnant={c.part >= 50} />
          <strong className="duel-nom">{c.nom}</strong><span className="petit">{c.detail || '\u00a0'}</span>
          <span className="duel-score" style={{ color: c.couleur }}><Monte valeur={c.part} actif duree={2100} /><small>{'\u00a0'}%</small></span>
        </div>
      ))}
      <div className="duel-barre" aria-hidden="true"><span style={{ width: `${a.part}%`, background: a.couleur }} /><span style={{ width: `${b.part}%`, background: b.couleur }} /><i /></div>
    </div>
  );
}

function Barres({ barres, sieges }) {
  const max = Math.max(...barres.map((b) => b.part)) * 1.12;
  return (
    <div className="barres-soiree">
      {barres.map((b, i) => (
        <div key={b.nom} className={`barre-soiree ${b.camp ? 'camp' : ''}`} style={{ '--retard': `${i * 0.12}s` }}>
          <span className="barre-nom">{b.camp && <span className="marque-camp">★ </span>}{b.nom}{b.camp && <span className="visuellement-cache"> (votre camp)</span>}</span>
          <span className="barre-piste"><span style={{ width: `${(b.part / max) * 100}%`, background: b.couleur }} /></span>
          <strong><Monte valeur={b.part} actif />{'\u00a0'}%</strong>
          {sieges && <span className="barre-sieges">{b.sieges ? `${b.sieges} sièges` : ''}</span>}
        </div>
      ))}
    </div>
  );
}

/** Ordre des blocs dans l'hémicycle, de gauche à droite. */
const PLACES = ['Die Linke', 'Gauche (union)', 'Démocrates', 'SPD', 'Verts', 'Divers', 'Bloc central', 'CDU/CSU', 'Droite (LR)', 'Républicains', 'RN et alliés', 'AfD'];

function ChambreElue({ pays, barres, majorite, total }) {
  const groupes = [...barres].filter((b) => b.sieges > 0).sort((a, b) => PLACES.indexOf(a.nom) - PLACES.indexOf(b.nom)).map((b) => ({ id: b.nom, nom: b.nom, sieges: b.sieges, couleur: b.couleur }));
  const [allumes, setAllumes] = useState(() => (mouvementReduit() ? groupes.length : 0));
  useEffect(() => {
    if (allumes >= groupes.length) return undefined;
    const m = setTimeout(() => { setAllumes(allumes + 1); jouerSon('tic'); }, 420);
    return () => clearTimeout(m);
  }, [allumes, groupes.length]);
  // Des ailes vers le centre : la question de la majorité se règle en dernier
  const ordre = groupes.map((g, i) => ({ g, d: Math.min(i, groupes.length - 1 - i) })).sort((a, b) => a.d - b.d).slice(0, allumes).map((x) => x.g);
  return <><Chambre pays={pays} groupes={groupes} couleurs={Object.fromEntries(ordre.map((g) => [g.id, g.couleur]))} etiquette={`Nouvelle assemblée : ${groupes.map((g) => `${g.nom} ${g.sieges}`).join(', ')}`} /><p className="petit soiree-majorite">{total} sièges, majorité absolue à {majorite}</p></>;
}

/** Phrase de la conseillère opinion après les résultats. */
function commentaire(s) {
  if (s.reel) return 'Un président et un Congrès de deux partis : il faudra leur donner un peu pour obtenir beaucoup.';
  if (s.genre === 'referendum') return s.victoire ? 'Les Français vous ont suivi. Un référendum gagné, c\'est rare.' : 'Beaucoup ont répondu à la question « pour ou contre vous ? ».';
  if (s.genre === 'presidentielle') return s.victoire ? 'Savourez : l\'état de grâce ne dure que quelques mois.' : 'Nous n\'avons pas su convaincre. Il faut l\'entendre.';
  if (s.genre === 'legislatives') return s.victoire ? 'Avec cette majorité, vos textes passeront.' : 'Il faudra négocier chaque texte, groupe par groupe.';
  if (s.genre === 'mi_mandat') return s.victoire ? 'La Chambre est de notre côté.' : 'Chaque texte devra convaincre l\'autre camp.';
  return s.victoire === false ? 'Les électeurs ont envoyé un message. À nous d\'y répondre.' : 'Un scrutin intermédiaire qui ne nous affaiblit pas.';
}

/** Soirée électorale : le compte à rebours, puis les résultats à 20 heures. */
export default function SceneElection({ scene: s, onFin, derniere }) {
  const calme = useMemo(() => mouvementReduit(), []);
  const [t, setT] = useState(calme || s.reel ? COMPTE.length : 0); // pas de compte à rebours pour un résultat déjà connu
  const [annonce, setAnnonce] = useState(calme);
  const bouton = useRef(null);
  const resultats = t >= COMPTE.length;
  const attente = s.barres?.some((b) => b.sieges) ? 420 * s.barres.filter((b) => b.sieges).length + 500 : s.duel ? 2200 : 1700;

  useEffect(() => {
    if (resultats) return undefined;
    jouerSon(t === COMPTE.length - 1 ? 'jingle' : 'horloge');
    const m = setTimeout(() => setT(t + 1), t === COMPTE.length - 1 ? 620 : 780);
    return () => clearTimeout(m);
  }, [t, resultats]);
  useEffect(() => {
    if (!resultats || annonce) return undefined;
    const m = setTimeout(() => setAnnonce(true), attente);
    return () => clearTimeout(m);
  }, [resultats, annonce, attente]);
  useEffect(() => {
    if (!annonce) return;
    if (!calme) jouerSon(s.victoire === false ? 'echec' : s.victoire ? 'succes' : 'gong');
    if (s.victoire && !calme) jouerSon('applaudissements');
    bouton.current?.focus({ preventScroll: true });
  }, [annonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const avancer = () => { if (annonce) onFin(); else { setT(COMPTE.length); setAnnonce(true); } };
  const opinion = conseiller(s.pays, 'opinion');
  const avecSieges = s.barres?.some((b) => b.sieges);
  return (
    <div className="soiree" onClick={(ev) => { if (!annonce && !ev.target.closest('button')) avancer(); }}>
      <div className="soiree-faisceaux" aria-hidden="true" />
      <header className="soiree-entete">
        <span className="chaine"><span className="chaine-nom">{s.chaine}</span><span className="chaine-direct">● Direct</span></span>
        <span className="soiree-heure" aria-hidden="true">{resultats ? s.heure ?? '20:00' : COMPTE[t]}</span>
      </header>
      {!resultats ? (
        <div className="compte-rebours">
          <p className="surtitre">Édition spéciale · {s.date}</p>
          <h2>{s.titre}</h2>
          {s.sousTitre && <p className="scene-sous-titre">{s.sousTitre}</p>}
          <strong key={t} className={`compte ${t === COMPTE.length - 1 ? 'heure-pile' : ''}`} aria-hidden="true">{COMPTE[t]}</strong>
          <p>{t === COMPTE.length - 1 ? 'Il est 20 heures. Voici les résultats.' : 'Les bureaux de vote ferment…'}</p>
        </div>
      ) : (
        <div className="soiree-resultats">
          <p className="surtitre">{s.titre}{s.sousTitre ? ` · ${s.sousTitre}` : ''}</p>
          {s.duel && <Duel duel={s.duel} />}
          {s.barres && avecSieges && <div className="soiree-deux"><div className="soiree-chambre"><ChambreElue pays={s.pays} barres={s.barres} majorite={s.majorite} total={s.total} /></div><Barres barres={s.barres} sieges /></div>}
          {s.barres && !avecSieges && <Barres barres={s.barres} />}
          {s.regions && <div className={`soiree-regions ${s.regions.length > 2 ? 'deux-colonnes' : ''}`}>{s.regions.map((r) => <div key={r.nom}><h3>{r.nom} <span className={`etat-land ${r.conserve ? 'bon' : 'mauvais'}`}>{r.conserve ? 'conservé' : 'change de tête'}</span></h3><Barres barres={r.barres} /></div>)}</div>}
          <div className={`bandeau-annonce ${annonce ? 'visible' : ''} ${s.victoire === false ? 'mauvais' : s.victoire ? 'bon' : ''}`} role="status" aria-live="polite">
            {annonce && <><h2>{s.annonce}</h2><p>{s.resume}</p></>}
          </div>
          {annonce && <div className="scene-commentaire"><Portrait personne={opinion} taille={52} humeur={s.victoire === false ? 'inquiet' : 'sourire'} /><p><strong>{opinion.nom}</strong><br />« {commentaire(s)} »</p></div>}
        </div>
      )}
      <div className="scene-actions">
        <button ref={bouton} type="button" className={`bouton-scene ${annonce ? 'principal' : ''}`} onClick={avancer}>{annonce ? (derniere ? 'Voir le bilan' : 'Continuer') : 'Aller au résultat'}</button>
      </div>
      <Confettis declencheur={annonce && s.victoire && ['presidentielle', 'legislatives', 'referendum'].includes(s.genre) ? 1 : 0} />
      <span className="visuellement-cache">{resultats && s.duel ? s.duel.map((d) => `${d.nom} ${fr(d.part)} %`).join(', ') : ''}</span>
    </div>
  );
}
