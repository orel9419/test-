import React, { useEffect, useRef } from 'react';
import { nombre, signe, classeVariation, pct, md } from '../format.js';
import Nombre from '../composants/Nombre.jsx';
import { noteTrimestre, uneDuTrimestre, serieBonsTrimestres, stature } from '../bilan.js';
import { mediasDuPays, variationsParlantes } from '../../engine/index.js';
import { Ton, Climat, regardsContrastes } from '../composants/Presse.jsx';
import { libellePeriodePartie, nomPeriode, dureeTrimestres } from '../../engine/calendrier.js';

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
  const [v, setV] = React.useState(depart);
  useEffect(() => { const t = setTimeout(() => setV(valeur), 120); return () => clearTimeout(t); }, [valeur]);
  return <Nombre valeur={v} format={format} duree={900} />;
}

/** Bilan du tour écoulé (semestre ou trimestre), affiché après validation : la Une, la note, la stature, les chiffres. */
export default function BilanTour({ avant, apres, onFermer, onAnnuler, onLirePresse }) {
  const bouton = useRef(null);
  useEffect(() => { bouton.current?.focus(); }, []);
  const h0 = avant.historique.at(-1), h1 = apres.historique.at(-1);
  const r = apres.resultatsTour ?? {};
  // Les décisions des agences et du juge constitutionnel sont affichées à part
  // Réponses des entreprises (« Produire en France ») : mises en avant, donc retirées de la liste
  const relocalisations = (r.relocalisations ?? []).filter((x) => x.texte);
  const misEnAvant = [r.cohabitation?.texte, r.navette && r.navette.issue !== 'accord' ? `Navette — ${r.navette.texte}` : null].filter(Boolean);
  // Un tour semestriel couvre deux trimestres simulés : le journal des deux
  const duTour = (t) => t >= avant.tour && t < Math.max(avant.tour + 1, apres.tour);
  const periode = nomPeriode(avant);
  const libelle = libellePeriodePartie(avant);
  const entrees = apres.journal.filter((j) => duTour(j.tour) && !j.texte.startsWith('Notation — ') && !j.texte.startsWith('Institutions — Article 49') && !misEnAvant.includes(j.texte) && !(apres.resultatsTour?.constitution ?? []).some((c) => c.texte === j.texte) && !relocalisations.some((x) => j.texte === `Produire en France — ${x.texte}`));
  const note = noteTrimestre(h0, h1, r);
  // La Une est celle de la revue de presse du tour (à défaut : la Une calculée sur les indicateurs)
  const edition = apres.presse?.editions?.at(-1);
  const presse = edition && !edition.depart && edition.tour === avant.tour ? edition : null;
  const une = presse ? { titre: presse.une.titre, sousTitre: presse.une.chapo } : uneDuTrimestre(h0, h1, r, apres);
  const medias = Object.fromEntries(mediasDuPays(apres.pays).map((m) => [m.id, m]));
  const commente = presse ? (presse.sujets.find((s) => s.reforme && !s.reforme.rejet && s.regards?.length >= 2) ?? presse.sujets.find((s) => s.regards?.length >= 2)) : null;
  const regards = commente ? regardsContrastes(commente.regards, medias).visibles : [];
  const serie = serieBonsTrimestres(apres.historique, note.etoiles);
  const statureAvant = stature(avant.historique);
  const statureApres = stature(apres.historique);
  const gain = statureApres.total - statureAvant.total;
  const promotion = statureApres.rang > statureAvant.rang;
  // Chiffres parlants : les variations ramenées à une échelle humaine (chômeurs, euros par habitant…)
  const parlant = variationsParlantes(apres, h0, h1);
  const lignes = [
    ['Croissance sur un an', h1.croissanceA, h1.croissanceA - h0.croissanceA, pct, true, 'croissanceA'],
    ['Inflation', h1.inflation, h1.inflation - h0.inflation, pct, false, 'inflation'],
    ['Chômage', h1.chomage, h1.chomage - h0.chomage, pct, false, 'chomage'],
    ['Déficit (% du PIB)', h1.deficit, h1.deficit - h0.deficit, pct, false, 'deficit'],
    ['Dette (% du PIB)', h1.dette, h1.dette - h0.dette, pct, false, 'dette'],
    ['Charge d\'intérêts', h1.interets, h1.interets - h0.interets, (x) => md(x, 1), false, 'interets'],
    ['Taux à 10 ans', h1.taux10, h1.taux10 - h0.taux10, (x) => pct(x, 2), false, 'taux10'],
    ['Popularité', h1.popularite, h1.popularite - h0.popularite, (x) => pct(x, 0), true, 'popularite'],
    ['Cohésion sociale', h1.cohesion, h1.cohesion - h0.cohesion, (x) => nombre(x, 0), true, 'cohesion'],
  ];
  return (
    <div className="voile" role="dialog" aria-modal="true" aria-labelledby="titre-bilan" onKeyDown={(ev) => ev.key === 'Escape' && onFermer()}>
      <div className="modale pile entree-modale">
        <div className="calendrier-transition" aria-hidden="true">
          <span className="ancien">{periode === 'semestre' ? libelle : (h0.trimestre === 'Départ' ? 'Départ' : h0.trimestre)}</span>
          <span className="fleche">→</span>
          <span className="nouveau">{apres.termine ? (apres.horizon ? 'Fin de la partie' : 'Fin du mandat') : periode === 'semestre' ? libellePeriodePartie(apres) : `${h1.trimestre} terminé`}</span>
        </div>
        <h2 id="titre-bilan" className="visuellement-cache">Bilan du {periode} : {periode === 'semestre' ? libelle : h1.trimestre}</h2>
        <article className={`bilan-une ton-${note.etoiles >= 4 ? 'bon' : note.etoiles <= 2 ? 'mauvais' : 'neutre'}`} aria-label={`La Une du ${periode}`}>
          <p className="bilan-une-journal"><span>{presse ? 'La revue de presse' : `La Gazette du ${periode}`}</span><span>{periode === 'semestre' ? libelle : h1.trimestre}</span></p>
          <p className="bilan-une-titre">{une.titre}</p>
          {une.sousTitre && <p className="bilan-une-sous-titre">{une.sousTitre}</p>}
          {presse && (
            <div className="bilan-presse">
              {commente && (
                <>
                  <p className="tres-petit bilan-presse-sujet">Ce qu'en dit la presse{commente.titre !== une.titre ? ` — ${commente.titre}` : ''}</p>
                  <ul className="bilan-presse-regards">
                    {regards.map((x, i) => <li key={`${x.media}-${i}`}><strong>{medias[x.media]?.nom ?? x.media}</strong> <Ton ton={x.ton} /> « {x.titre} »</li>)}
                  </ul>
                </>
              )}
              <div className="ligne espace">
                <Climat c={presse.climat} compact />
                {onLirePresse && <button type="button" className="bouton petit" onClick={onLirePresse}>📰 Lire la revue de presse</button>}
              </div>
            </div>
          )}
        </article>
        <div className="bilan-recompense">
          <div className="bilan-note">
            <Etoiles n={note.etoiles} periode={periode} />
            <strong>{periode === 'semestre' ? note.libelle.replace('Trimestre', 'Semestre').replace('trimestre', 'semestre') : note.libelle}</strong>
            <span className="petit muet">{note.meilleur ? `Point fort : ${note.meilleur.nom}` : ''}{note.meilleur && note.pire ? ' · ' : ''}{note.pire ? `Point faible : ${note.pire.nom}` : ''}</span>
          </div>
          <div className="bilan-progression">
            {serie >= 2 && <span className="bilan-serie">🔥 {periode === 'semestre' ? `Bons résultats depuis ${dureeTrimestres(serie)}` : `${serie} trimestres réussis d'affilée`}</span>}
            <div className="bilan-stature">
              <div className="ligne espace petit">
                <span>Stature : <strong>{statureApres.titre}</strong>{promotion && <span className="bilan-promotion"> · nouveau titre !</span>}</span>
                <span className="muet">+{gain} point{gain > 1 ? 's' : ''}</span>
              </div>
              <div className="bilan-barre" aria-hidden="true"><span style={{ width: `${Math.round(statureApres.progression * 100)}%` }} /></div>
              <span className="tres-petit muet">{statureApres.suivant ? `Encore ${statureApres.reste} point${statureApres.reste > 1 ? 's' : ''} pour devenir « ${statureApres.suivant} »` : 'Rang le plus élevé atteint'}</span>
            </div>
          </div>
        </div>
        {(r.succes ?? []).length > 0 && (
          <div className="ligne">{r.succes.map((x) => <span key={x.id} className="succes-badge" title={x.description}>{x.icone} {x.nom}</span>)}</div>
        )}
        {apres.termine && <div className={`alerte ${apres.issue?.type === 'defaite' ? 'critique' : 'bonne'}`}><strong>{apres.issue?.texte}</strong></div>}
        {r.budget && (
          <div className={`alerte ${r.budget.adopte ? 'bonne' : 'critique'}`}>
            <strong>Budget :</strong> {r.budget.pour} pour, {r.budget.contre} contre{r.budget.abstention ? `, ${r.budget.abstention} abstentions` : ''}{r.budget.senat !== null && r.budget.senat !== undefined ? ` ; Sénat : ${r.budget.senat} voix (60 nécessaires)` : ''}{r.budget.procedure === '49.3' ? ', adopté par le 49.3' : ''} — {r.budget.adopte ? 'adopté' : 'rejeté'}.
            {r.budget.censure && <> Censure : {r.budget.censure.voix} voix sur {r.budget.censure.majorite} — {r.budget.censure.adoptee ? 'adoptée' : 'rejetée'}.</>}
          </div>
        )}
        {(r.constitution ?? []).map((c) => (
          <div key={c.id} className={`alerte ${c.decision === 'totale' ? 'critique' : c.decision === 'conforme' ? 'bonne' : ''}`}><strong>⚖️ Contrôle de constitutionnalité :</strong> {c.texte}</div>
        ))}
        {(r.notation ?? []).filter((d) => d.action !== 'maintien').map((d) => (
          <div key={d.agence} className={`alerte ${d.action === 'degradation' ? 'critique' : d.action === 'relevement' ? 'bonne' : ''}`}><strong>📉 Notation :</strong> {d.texte}</div>
        ))}
        {(r.notation ?? []).some((d) => d.action === 'maintien') && (
          <p className="petit muet" style={{ margin: 0 }}>Notation : {r.notation.filter((d) => d.action === 'maintien').map((d) => `${d.nom} maintient ${d.note}`).join(' ; ')}.</p>
        )}
        {r.institutions?.confiance && !r.institutions.confiance.erreur && (
          <div className={`alerte ${r.institutions.confiance.accordee ? 'bonne' : 'critique'}`}><strong>⚖️ Question de confiance (49.1) :</strong> {r.institutions.confiance.pour} pour, {r.institutions.confiance.contre} contre — {r.institutions.confiance.accordee ? 'confiance accordée.' : 'confiance refusée, le Gouvernement démissionne (article 50).'}</div>
        )}
        {r.cohabitation && <div className={`alerte ${r.cohabitation.type === 'adoption' ? '' : 'bonne'}`}><strong>⚖️ Cohabitation :</strong> {r.cohabitation.texte.replace(/^Cohabitation — /, '')}</div>}
        {r.navette && r.navette.issue !== 'accord' && <div className="alerte"><strong>🏛️ Sénat :</strong> {r.navette.texte}</div>}
        {relocalisations.map((x) => (
          <div key={x.id} className={`alerte ${x.accepte ? 'bonne' : ''}`}><strong>🇫🇷 Produire en France :</strong> {x.texte}</div>
        ))}
        {(r.alertes ?? []).map((a, i) => <div key={i} className="alerte">{a.texte ?? (a.type === 'mobilisation' ? 'Un mouvement social a éclaté.' : a.type)}</div>)}
        <div className="bilan-indicateurs" role="table" aria-label={`Indicateurs du ${periode}`}>
          <div role="row" className="visuellement-cache"><span role="columnheader">Indicateur</span><span role="columnheader">Niveau</span><span role="columnheader">Variation</span></div>
          {lignes.map(([nom, v, d, f, fav, cle]) => (
            <div key={nom} role="row" className={`bilan-tuile ${note.meilleur?.cle === cle ? 'meilleur' : ''} ${note.pire?.cle === cle ? 'pire' : ''}`}>
              <span role="cell" className="bilan-tuile-nom">{nom}</span>
              <span role="cell" className="bilan-tuile-valeur"><NombreDepuis depart={v - d} valeur={v} format={f} /></span>
              <span role="cell" className={`bilan-tuile-variation ${classeVariation(d, fav)}`}>{signe(d, nom.includes('Taux') ? 2 : 1)} {Math.abs(d) >= (nom.includes('Taux') ? 0.005 : 0.05) && <span aria-hidden="true">{d > 0 ? '▲' : '▼'}</span>}{parlant[cle] && <span className="bilan-tuile-concret">{parlant[cle]}</span>}</span>
            </div>
          ))}
        </div>
        {entrees.length > 0 && (
          <div>
            <h3>Ce qui s'est passé</h3>
            <ul className="petit" style={{ paddingLeft: '1.1rem' }}>{entrees.map((j, i) => <li key={i}>{j.texte}</li>)}</ul>
          </div>
        )}
        {apres.evenements.enAttente.length > 0 && !apres.termine && <p className="petit"><strong>{apres.evenements.enAttente.length} nouvel(s) événement(s)</strong> vous attendent pour le prochain {periode}.</p>}
        <div className="ligne">
          <button ref={bouton} type="button" className="bouton principal" onClick={onFermer}>Continuer</button>
          {onAnnuler && !apres.termine && <button type="button" className="bouton" onClick={onAnnuler}>↩ Annuler ce {periode} (mode Facile)</button>}
        </div>
      </div>
    </div>
  );
}
