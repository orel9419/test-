import React, { useEffect, useMemo, useRef, useState } from 'react';
import { nombre, signe, classeVariation, pct, md, devise } from '../format.js';
import Nombre from '../composants/Nombre.jsx';
import Portrait from '../composants/Portrait.jsx';
import Enjeux from '../composants/Enjeux.jsx';
import Scenes from '../composants/Scenes.jsx';
import Confettis from '../composants/Confettis.jsx';
import Vignette from '../composants/Vignette.jsx';
import { useFocusFenetre } from '../composants/focus.js';
import { ParoleDuTour } from '../composants/ParoleTenue.jsx';
import Realite from '../composants/Realite.jsx';
import { noteTrimestre, uneDuTrimestre, serieBonsTrimestres, stature } from '../bilan.js';
import { tempsForts, faitsMarquants, autresNouvelles, chiffresMarquants, ordreDuJour, sceneUne } from '../compteRendu.js';
import { mediasDuPays, variationsParlantes } from '../../engine/index.js';
import { conseiller } from '../../data/cabinet.js';
import { Ton, Climat, regardsContrastes } from '../composants/Presse.jsx';
import { libellePeriodePartie, nomPeriode, dureeTrimestres } from '../../engine/calendrier.js';
import { mot } from '../../engine/accord.js';

/** Étoiles de la note du tour. */
function Etoiles({ n, periode = 'trimestre' }) {
  return (
    <div className="bilan-etoiles" role="img" aria-label={`Note du ${periode} : ${n} étoile${n > 1 ? 's' : ''} sur 5`}>
      {[1, 2, 3, 4, 5].map((k) => <span key={k} className={k <= n ? 'allumee' : ''} style={{ animationDelay: `${0.25 + k * 0.12}s` }} aria-hidden="true">★</span>)}
    </div>
  );
}

/** Valeur qui défile de son niveau précédent à son nouveau niveau à l'ouverture du bilan. */
function NombreDepuis({ depart, valeur, format }) {
  const [v, setV] = useState(depart);
  useEffect(() => { const t = setTimeout(() => setV(valeur), 120); return () => clearTimeout(t); }, [valeur]);
  return <Nombre valeur={v} format={format} duree={900} />;
}

/** Répartition d'un vote : pour, abstentions, contre. */
function BarreVote({ vote }) {
  const total = Math.max(1, vote.pour + vote.contre + vote.abstention);
  return (
    <div className="bilan-vote" role="img" aria-label={`${vote.pour} pour, ${vote.abstention} abstentions, ${vote.contre} contre`}>
      <span className="pour" style={{ flexGrow: vote.pour / total }}>{vote.pour}</span>
      {vote.abstention > 0 && <span className="abstention" style={{ flexGrow: vote.abstention / total }}>{vote.abstention / total > 0.07 ? vote.abstention : ''}</span>}
      <span className="contre" style={{ flexGrow: vote.contre / total }}>{vote.contre}</span>
    </div>
  );
}

/** Un temps fort du tour, raconté par le conseiller concerné. */
function TempsFort({ carte: c, pays, onRevoir }) {
  const personne = conseiller(pays, c.domaine);
  return (
    <li className={`temps-fort domaine-${c.domaine} ${c.sens < 0 ? 'revers' : ''}`}>
      <Portrait personne={personne} taille={56} humeur={c.sens < 0 ? 'inquiet' : c.sens > 0 ? 'sourire' : 'neutre'} />
      <div>
        <p className="temps-fort-etiquette">{c.etiquette}</p>
        <h4>{c.titre}</h4>
        {c.choix && <p className="temps-fort-choix">{c.genre === 'dossier' ? <><span className="visuellement-cache">Votre choix : </span>{c.choix}</> : <strong>{c.choix}</strong>}</p>}
        {c.vote && <BarreVote vote={c.vote} />}
        {c.reformes && (
          <ul className="temps-fort-reformes">
            {c.reformes.map((x) => <li key={x.id} className={x.adoptee ? 'oui' : 'non'}><strong>{x.nom}</strong>{x.option && <> : {x.option.charAt(0).toLowerCase() + x.option.slice(1)}</>}. <span className="muet">{x.note}</span></li>)}
          </ul>
        )}
        {c.suite && <p className="temps-fort-suite">{c.suite}</p>}
        {c.enjeux?.length > 0 && <Enjeux enjeux={c.enjeux} />}
        {c.scene && <button type="button" className="lien-bouton" onClick={() => onRevoir(c.scene)}>{c.scene.type === 'election' ? 'Revoir la soirée' : 'Revoir le vote'}</button>}
      </div>
    </li>
  );
}

const CARTES_VISIBLES = 6;

/** Bilan du tour écoulé (semestre ou trimestre), affiché après validation : la Une, la note, les temps forts, les chiffres, l'ordre du jour. */
export default function BilanTour({ avant, apres, fete = false, onFermer, onAnnuler, onLirePresse }) {
  const fenetre = useRef(null);
  const [scene, setScene] = useState(null); // vote ou soirée électorale que l'on revoit
  const [tout, setTout] = useState(false);
  // Le focus va à la fenêtre, pas au bouton du bas : le bilan s'ouvre sur sa Une. À la fermeture, il ne
  // revient pas à « Valider le semestre » : un second appui sur Entrée jouerait un tour sans le vouloir
  useFocusFenetre(fenetre, { rendre: false });
  const h0 = avant.historique.at(-1), h1 = apres.historique.at(-1);
  const r = apres.resultatsTour ?? {};
  const periode = nomPeriode(avant);
  const libelle = periode === 'semestre' ? libellePeriodePartie(avant) : h1.trimestre;
  const { cartes, faits, aussi, agenda } = useMemo(() => {
    const cartes = tempsForts(avant, apres); const faits = faitsMarquants(avant, apres);
    return { cartes, faits, aussi: autresNouvelles(avant, apres, cartes, faits), agenda: ordreDuJour(apres) };
  }, [avant, apres]);
  const note = noteTrimestre(h0, h1, r, periode, cartes.filter((c) => c.genre === 'election' && c.sens < 0).map((c) => c.scene.genre));
  // La Une est celle de la revue de presse du tour (à défaut : la Une calculée sur les indicateurs)
  const edition = apres.presse?.editions?.at(-1);
  const presse = edition && !edition.depart && edition.tour === avant.tour ? edition : null;
  const une = presse ? { ...presse.une, sousTitre: presse.une.chapo } : uneDuTrimestre(h0, h1, r, apres);
  const medias = Object.fromEntries(mediasDuPays(apres.pays).map((m) => [m.id, m]));
  const commente = presse ? (presse.sujets.find((s) => s.reforme && !s.reforme.rejet && s.regards?.length >= 2) ?? presse.sujets.find((s) => s.regards?.length >= 2)) : null;
  const regards = commente ? regardsContrastes(commente.regards, medias).visibles : [];
  const serie = note.revers ? 0 : serieBonsTrimestres(apres.historique, note.etoiles);
  const avantStature = stature(avant.historique);
  const rang = stature(apres.historique);
  const promotion = rang.rang > avantStature.rang;
  // Chiffres parlants : les variations ramenées à une échelle humaine (chômeurs, euros par habitant…)
  const parlant = variationsParlantes(apres, h0, h1);
  const lignes = [
    { cle: 'croissanceA', nom: 'Croissance sur un an', f: pct, bon: true, unite: ' pt' },
    { cle: 'chomage', nom: 'Chômage', f: pct, bon: false, unite: ' pt' },
    { cle: 'deficit', nom: 'Déficit (% du PIB)', f: pct, bon: false, unite: ' pt' },
    { cle: 'dette', nom: 'Dette (% du PIB)', f: pct, bon: false, unite: ' pt' },
    { cle: 'inflation', nom: 'Inflation', f: pct, bon: false, unite: ' pt' },
    { cle: 'popularite', nom: 'Popularité', f: (x) => pct(x, 0), bon: true, unite: ' pt' },
    { cle: 'taux10', nom: 'Taux à 10 ans', f: (x) => pct(x, 2), bon: false, d: 2, unite: ' pt' },
    { cle: 'interets', nom: 'Charge d\'intérêts', f: (x) => md(x, 1), bon: false, unite: ` Md${devise()}` },
    { cle: 'cohesion', nom: 'Cohésion sociale', f: (x) => nombre(x, 0), bon: true, unite: '' },
  ].map((l) => ({ d: 1, ...l, v: h1[l.cle], ecart: h1[l.cle] - h0[l.cle] }));
  const marquants = chiffresMarquants(h0, h1).map((x) => lignes.find((l) => l.cle === x.cle));
  const autres = lignes.filter((l) => !marquants.includes(l));
  const tuile = (l) => {
    const stable = Math.abs(l.ecart) < 0.5 * 10 ** -l.d;
    return (
      <div key={l.cle} role="row" className={`bilan-tuile ${note.meilleur?.cle === l.cle ? 'meilleur' : ''} ${note.pire?.cle === l.cle ? 'pire' : ''}`}>
        <span role="cell" className="bilan-tuile-nom">{l.nom}</span>
        <span role="cell" className="bilan-tuile-valeur"><NombreDepuis depart={l.v - l.ecart} valeur={l.v} format={l.f} /></span>
        <span role="cell" className="bilan-tuile-variation"><span className={classeVariation(l.ecart, l.bon, l.d)}>{stable ? 'stable' : <><span aria-hidden="true">{l.ecart > 0 ? '▲' : '▼'}</span> {signe(l.ecart, l.d, l.unite)}</>}</span>{!stable && parlant[l.cle] && <span className="bilan-tuile-concret">{parlant[l.cle]}</span>}</span>
      </div>
    );
  };
  const visibles = tout || cartes.length <= CARTES_VISIBLES + 1 ? cartes : cartes.slice(0, CARTES_VISIBLES);
  const touche = (ev) => {
    if (scene) return;
    if (ev.key === 'Escape' || (ev.key === 'Enter' && (ev.target === fenetre.current || ev.ctrlKey || ev.metaKey))) { ev.preventDefault(); onFermer(); }
  };
  return (
    <>
      <div className="voile voile-bilan" role="dialog" aria-modal="true" aria-labelledby="titre-bilan" onKeyDown={touche}>
        {fete && <Confettis declencheur={1} />}
        <div className="modale bilan-tour entree-modale" ref={fenetre} tabIndex={-1}>
          <h2 id="titre-bilan" className="visuellement-cache">Bilan du {periode} : {libelle}</h2>
          <div className="bilan-tete">
            <article className="bilan-une" aria-label={`La Une du ${periode}`}>
              <p className="bilan-une-journal"><span>{presse ? 'La revue de presse' : `La Gazette du ${periode}`}</span><span>{libelle}</span></p>
              <div className="bilan-gravure"><Vignette scene={sceneUne(une)} pays={apres.pays} /></div>
              <h3 className="bilan-une-titre">{une.titre}</h3>
              {une.sousTitre && <p className="bilan-une-sous-titre">{une.sousTitre}</p>}
              {commente && (
                <div className="bilan-presse">
                  {commente.titre !== une.titre && <p className="bilan-presse-sujet">{commente.titre}</p>}
                  <ul>{regards.map((x, i) => <li key={`${x.media}-${i}`}><strong>{medias[x.media]?.nom ?? x.media}</strong> <Ton ton={x.ton} /> « {x.titre} »</li>)}</ul>
                </div>
              )}
              {presse && (
                <div className="ligne espace bilan-une-pied">
                  <Climat c={presse.climat} compact />
                  {onLirePresse && <button type="button" className="bouton petit" onClick={onLirePresse}>Lire toute la presse</button>}
                </div>
              )}
            </article>
            <aside className="bilan-note">
              <Etoiles n={note.etoiles} periode={periode} />
              <p className="bilan-note-libelle">{note.libelle}</p>
              <ul className="bilan-note-points">
                {note.meilleur && <li className="oui">Point fort : {note.meilleur.nom}</li>}
                {note.pire && <li className="non">Point faible : {note.pire.nom}</li>}
              </ul>
              <div className="bilan-stature">
                <p><strong>{rang.titre}</strong>{promotion ? <span className="bilan-promotion">Nouveau titre !</span> : <span className="muet">+{rang.total - avantStature.total} {mot(rang.total - avantStature.total, 'point')}</span>}</p>
                <div className="bilan-barre" aria-hidden="true"><span style={{ width: `${Math.round(rang.progression * 100)}%` }} /></div>
                <p className="tres-petit muet">{rang.suivant ? `Encore ${rang.reste} ${mot(rang.reste, 'point')} pour devenir « ${rang.suivant} »` : 'Rang le plus élevé atteint'}</p>
              </div>
              {serie >= 2 && <p className="bilan-serie">🔥 {periode === 'semestre' ? `Pas un faux pas depuis ${dureeTrimestres(serie)}` : `${serie} trimestres réussis d'affilée`}</p>}
              {(r.succes ?? []).map((x) => <p key={x.id} className="bilan-succes"><span aria-hidden="true">{x.icone}</span><span><strong>Succès : {x.nom}</strong>{x.description && <small>{x.description}</small>}</span></p>)}
            </aside>
          </div>

          <ParoleDuTour apres={apres} />

          {cartes.length > 0 && (
            <section aria-labelledby="titre-temps-forts">
              <h3 id="titre-temps-forts">Vos décisions, leurs suites</h3>
              <ul className="temps-forts">{visibles.map((c) => <TempsFort key={c.cle} carte={c} pays={apres.pays} onRevoir={setScene} />)}</ul>
              {cartes.length > visibles.length && <button type="button" className="bouton" onClick={() => setTout(true)}>Voir les {cartes.length - visibles.length} autres décisions</button>}
            </section>
          )}

          <section aria-labelledby="titre-chiffres">
            <h3 id="titre-chiffres">{apres.tour - avant.tour > 1 ? 'Le pays, six mois plus tard' : 'Le pays, trois mois plus tard'}</h3>
            <div className="bilan-indicateurs marquants" role="table" aria-label={`Indicateurs qui ont le plus bougé ce ${periode}`}>{marquants.map(tuile)}</div>
            <details className="bilan-details">
              <summary>Les autres chiffres</summary>
              <div className="bilan-indicateurs" role="table" aria-label="Autres indicateurs">{autres.map(tuile)}</div>
            </details>
          </section>

          <Realite avant={avant} apres={apres} />

          {(faits.length > 0 || aussi.length > 0) && (
            <section aria-labelledby="titre-faits">
              <h3 id="titre-faits">Pendant ce temps</h3>
              {faits.length > 0 && <ul className="bilan-faits">{faits.map((f) => <li key={f.cle} className={f.sens > 0 ? 'bon' : f.sens < 0 ? 'mauvais' : ''}><span aria-hidden="true">{f.icone}</span><span>{f.texte}</span></li>)}</ul>}
              {aussi.length > 0 && (
                <details className="bilan-details" open={faits.length === 0}>
                  <summary>{faits.length ? 'Et aussi' : 'Dans l\'actualité'} ({aussi.length})</summary>
                  <ul className="petit bilan-aussi">{aussi.map((t, i) => <li key={i}>{t}</li>)}</ul>
                </details>
              )}
            </section>
          )}

          {agenda && (
            <section className="bilan-agenda" aria-labelledby="titre-agenda">
              <h3 id="titre-agenda">Déjà sur votre bureau</h3>
              <ul>{agenda.dossiers.slice(0, 4).map((d) => <li key={d.id}><Portrait personne={conseiller(apres.pays, d.domaine)} taille={36} /><span>{d.titre}</span></li>)}</ul>
              {agenda.nombre > 4 && <p className="petit muet">et {agenda.nombre - 4} {mot(agenda.nombre - 4, 'autre dossier', 'autres dossiers')}</p>}
            </section>
          )}

          <div className="bilan-pied">
            <button type="button" className="bouton principal" onClick={onFermer}>{apres.termine ? 'Voir le bilan de la partie' : periode === 'semestre' ? `Passer au ${libellePeriodePartie(apres).replace(/^./, (c) => c.toLowerCase())}` : 'Continuer'}</button>
            {onAnnuler && !apres.termine && <button type="button" className="bouton" onClick={onAnnuler}>↩ Rejouer<span className="large-seulement"> ce {periode}</span></button>}
          </div>
        </div>
      </div>
      {scene && <Scenes scenes={[scene]} rejouer onFin={() => setScene(null)} />}
    </>
  );
}
