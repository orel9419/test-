import React, { useEffect, useMemo, useRef, useState } from 'react';
import { previsionOpex, enjeuxEvenement, domaineEvenement, niveauIndices } from '../../engine/index.js';
import { OPEX, SOURCES_OPEX } from '../../data/opex.js';
import { conseiller, DOMAINES } from '../../data/cabinet.js';
import Portrait from '../composants/Portrait.jsx';
import Vignette, { sceneDossier } from '../composants/Vignette.jsx';
import { jouerSon } from '../sons.js';
import { mouvementReduit } from '../options.js';
import { md } from '../format.js';
import { nomPeriode, dureeTrimestres, dateDuTour, trimestreDuTour, moisDuTrimestre } from '../../engine/calendrier.js';

/** Opération extérieure : forces demandées par un choix (disponibles ou non), chances de succès et coût. */
function ForcesPrevues({ partie, opex, unites }) {
  const p = previsionOpex(partie, opex, unites);
  if (!p) return null;
  return (
    <span className="forces-prevues tres-petit">
      <span className="ligne" style={{ gap: '0.25rem', flexWrap: 'wrap' }}>
        {p.engageables.map((u) => <span key={u.id} className="etiquette bonne">{u.icone} {u.court}</span>)}
        {p.indisponibles.map((u) => <span key={u.id} className="etiquette critique" title={u.motif}>{u.icone} {u.court} : {u.motif}</span>)}
      </span>
      {p.engageables.length
        ? <span>Chances de succès estimées : <strong>{Math.round(p.chance * 100)} %</strong> · coût : environ {md(p.cout, 2)} sur {dureeTrimestres(p.duree)} · les unités rentrent ensuite en métropole pour se remettre en condition.</span>
        : <span className="negatif">Aucune de ces forces n'est disponible : l'opération ne pourra pas partir.</span>}
    </span>
  );
}

/**
 * Rendez-vous annuels (sommet Choose France, sommet de l'OTAN...) : le dernier choix est
 * reconduit sans nouvelle décision ; on peut en changer ici, ce qui relance le délai de
 * cinq ans avant que la question ne soit reposée.
 */
function Reconduits({ partie, reconduits, decisions, majDecisions }) {
  return (
    <div className="carte pile reconduits">
      <h3>Rendez-vous annuels reconduits</h3>
      <p className="petit muet" style={{ margin: 0 }}>Ces rendez-vous reviennent chaque année. Votre dernier choix s'applique de nouveau, sans nouvelle décision ; vous pouvez en changer ci-dessous.</p>
      {reconduits.map((r) => {
        const choix = decisions.evenements?.[r.id] ?? r.choixReconduit;
        const change = choix !== r.choixReconduit;
        const texte = r.choix.find((c) => c.id === choix)?.texte ?? r.texteReconduit;
        return (
          <details key={r.id} open={change || undefined}>
            <summary>
              <strong>{r.titre}</strong>{' '}
              <span className="tres-petit muet">({moisDuTrimestre(trimestreDuTour(partie, r.tour))} {trimestreDuTour(partie, r.tour).annee})</span>
              <br /><span className="petit choix-reconduit">{change ? 'Nouveau choix' : `Reconduit (choisi en ${r.depuis})`} : {texte}</span>
            </summary>
            <div className="options-reconduction">
              <p className="tres-petit muet" style={{ margin: '0 0 0.3rem' }}>{r.description}</p>
              <div role="radiogroup" aria-label={r.titre}>
                {r.choix.map((c) => (
                  <label key={c.id} className={`option ${choix === c.id ? 'choisie' : ''}`}>
                    <input type="radio" name={`rec-${r.id}`} checked={choix === c.id} onChange={() => majDecisions((d) => {
                      const evenements = { ...d.evenements };
                      if (c.id === r.choixReconduit) delete evenements[r.id]; else evenements[r.id] = c.id;
                      return { evenements };
                    })} />
                    <span>{c.texte}{c.id === r.choixReconduit && <span className="tres-petit muet"> (choix en vigueur)</span>}</span>
                  </label>
                ))}
              </div>
              <p className="tres-petit muet" style={{ margin: '0.3rem 0 0' }}>La question vous sera reposée en {change ? trimestreDuTour(partie, r.tour).annee + (r.revision - r.depuis) : r.revision}{change ? ' (cinq ans après ce nouveau choix)' : ''}.</p>
            </div>
          </details>
        );
      })}
    </div>
  );
}

/** Étiquettes d'un choix : chiffrées en Facile, le seul sens des effets en Intermédiaire. */
function Enjeux({ enjeux, niveau, incertain }) {
  if (niveau === 'aucun') return null;
  const liste = niveau === 'partiel' ? enjeux.slice(0, 3) : enjeux.slice(0, 6);
  return (
    <span className="enjeux">
      {liste.length === 0 && <span className="enjeu neutre">Peu d'effet immédiat</span>}
      {liste.map((x) => (
        <span key={x.cle} className={`enjeu ${x.sens > 0 ? 'bon' : x.sens < 0 ? 'mauvais' : 'neutre'} force-${x.force}`} title={x.sens > 0 ? 'Effet favorable' : x.sens < 0 ? 'Effet défavorable' : 'À vous de juger'}>
          <span aria-hidden="true">{x.icone}</span> {x.libelle}{' '}
          <strong>{niveau === 'complet' ? x.valeur : x.sens ? (x.sens > 0 ? '+' : '−').repeat(x.force) : ''}</strong>
          <span className="visuellement-cache">{x.sens > 0 ? ' (favorable)' : x.sens < 0 ? ' (défavorable)' : ''}</span>
        </span>
      ))}
      {incertain && niveau === 'complet' && <span className="enjeu neutre" title="L'issue dépend en partie du hasard : les chiffres sont des moyennes">🎲 Issue incertaine</span>}
    </span>
  );
}

/** Un dossier : le conseiller qui le présente, les choix, leurs enjeux et l'avis du cabinet. */
function Dossier({ partie, ev, choix, decide, ouvert, numero, total, onOuvrir, onChoisir, reference }) {
  const pays = partie.pays;
  const niveau = niveauIndices(partie);
  const domaine = domaineEvenement(ev.id);
  const analyse = useMemo(() => (ouvert ? enjeuxEvenement(partie, ev) : null), [ouvert, partie, ev]);
  const presentateur = conseiller(pays, analyse?.domaine ?? domaine ?? 'direction');
  const plusTard = (ev.tour ?? partie.tour) > partie.tour;
  const flash = ev.menace || ev.guerreEconomique;
  const grave = ev.id === 'attentat';
  if (!ouvert) {
    const texte = ev.choix.find((c) => c.id === choix)?.texte;
    return (
      <button ref={reference} type="button" className={`dossier-ferme domaine-${presentateur.domaine} ${decide ? 'decide' : ''}`} onClick={onOuvrir}>
        <Portrait personne={presentateur} taille={44} humeur={decide ? 'sourire' : 'neutre'} />
        <span className="dossier-ferme-texte"><strong>{ev.titre}</strong><span className="petit">{decide ? <>✓ {texte}</> : 'À trancher'}</span></span>
        <span className="petit lien-dossier">{decide ? 'Revoir' : 'Ouvrir'}</span>
      </button>
    );
  }
  const avisDe = (id) => (niveau === 'aucun' ? [] : analyse.avis.filter((a) => a.choix === id));
  const partages = niveau === 'aucun' ? [] : analyse.avis.filter((a) => !a.choix);
  const divise = new Set(analyse.avis.filter((a) => a.choix).map((a) => a.choix)).size > 1;
  return (
    <article ref={reference} className={`dossier domaine-${presentateur.domaine} ${flash ? 'evenement-flash' : ''} ${grave ? 'grave' : ''}`} aria-labelledby={`dossier-${ev.id}`}>
      <div className="dossier-bandeau">
        <Vignette scene={sceneDossier(ev.id, presentateur.domaine)} pays={pays} />
        <span className="dossier-onglet">{DOMAINES[presentateur.domaine].icone} {DOMAINES[presentateur.domaine].nom}{total > 1 && <span className="dossier-numero">Dossier {numero} sur {total}</span>}</span>
        {flash && <span className="bandeau-flash">{grave ? '🔴 FLASH INFO · Attentat' : ev.menace ? '🟠 FLASH INFO · Sécurité intérieure' : '🟠 FLASH INFO · Guerre commerciale'}</span>}
      </div>
      <div className="dossier-corps">
        <div className="dossier-presentation">
          <Portrait personne={presentateur} taille={84} humeur={grave || ev.menace || ev.opex ? 'inquiet' : 'neutre'} />
          <div className="bulle">
            <span className="bulle-nom"><strong>{presentateur.nom}</strong><span className="bulle-point"> · </span>{presentateur.fonction}</span>
            <h3 id={`dossier-${ev.id}`}>{ev.titre}</h3>
            <p>{ev.description}</p>
            {plusTard && <span className="etiquette">📅 {moisDuTrimestre(trimestreDuTour(partie, ev.tour))} : décidez maintenant, votre choix s'appliquera à cette date</span>}
          </div>
        </div>
        <div role="radiogroup" aria-label={ev.titre} className={`choix-dossier-liste n${ev.choix.length}`}>
          {ev.choix.map((c, i) => {
            const actif = decide && choix === c.id;
            const effet = analyse.choix.find((x) => x.id === c.id);
            return (
              <label key={c.id} className={`choix-dossier ${actif ? 'choisi' : ''} ${decide && !actif ? 'ecarte' : ''}`}>
                <input type="radio" className="visuellement-cache" name={`ev-${ev.id}`} checked={actif} onChange={() => onChoisir(c.id)} />
                <span className="choix-dossier-titre">{c.texte}</span>
                {c.unites && ev.opex && <ForcesPrevues partie={partie} opex={ev.opex} unites={c.unites} />}
                <Enjeux enjeux={effet?.enjeux ?? []} niveau={niveau} incertain={effet?.incertain} />
                {avisDe(c.id).map((a) => {
                  const p = conseiller(pays, a.domaine);
                  return <span key={a.domaine} className="avis-conseiller"><Portrait personne={p} taille={34} humeur="sourire" /><span><strong>{p.nom}</strong> <span className="muet">({DOMAINES[a.domaine].nom.toLowerCase()})</span><br />« {a.phrase} »</span></span>;
                })}
                {i === 0 && !decide && <span className="tres-petit muet choix-defaut">S'applique si vous ne tranchez pas</span>}
                {actif && <span className="tampon" aria-hidden="true">Décidé</span>}
              </label>
            );
          })}
        </div>
        {(analyse.unanime || divise || partages.length > 0) && niveau !== 'aucun' && (
          <p className="petit cabinet-synthese">
            🗂️ {analyse.unanime ? 'Le cabinet est unanime.' : divise ? 'Le cabinet est partagé : à vous de trancher.' : ''}
            {partages.map((a) => <span key={a.domaine}> {conseiller(pays, a.domaine).nom} hésite entre deux options.</span>)}
          </p>
        )}
        {niveau === 'aucun' && <p className="petit cabinet-synthese">🗂️ Mode Expert : le cabinet vous laisse juge. Lisez bien le dossier.</p>}
        {ev.menace && <p className="tres-petit muet">Sécurité intérieure : niveau de menace, Vigipirate et Sentinelle dans l'onglet Sécurité ; frapper une filière à l'étranger lance une opération antiterroriste (forces projetables, chances et coûts dans l'onglet Géopolitique). Probabilités et effets : hypothèses de jeu.</p>}
        {ev.guerreEconomique && <p className="tres-petit muet">Guerre économique : la politique commerciale relève de l'Union européenne ; une riposte demande l'accord des partenaires. Suivi des mesures et des représailles dans l'onglet Géopolitique. Effets : hypothèses de jeu.</p>}
        {ev.opex && <p className="tres-petit muet">Opération extérieure : décision du président, chef des armées. Les forces engagées partent pour plusieurs trimestres, coûtent et s'usent ; l'issue (succès ou échec) est connue à la fin. Chances, coûts et effets : hypothèses de jeu.</p>}
        {ev.opex && OPEX[ev.opex] && <p className="tres-petit muet">Sources : {OPEX[ev.opex].sources.map((s, i) => <span key={s}>{i > 0 && ' · '}<a href={SOURCES_OPEX[s].url} target="_blank" rel="noreferrer">{SOURCES_OPEX[s].titre}</a></span>)}</p>}
      </div>
    </article>
  );
}

/**
 * Dossiers à trancher ce tour, présentés par le cabinet. Sans choix explicite, la première
 * option s'applique. Un tour semestriel couvre deux trimestres : les rendez-vous du second
 * trimestre se décident maintenant et s'appliquent à leur date. Un dossier tranché se referme
 * et le suivant s'ouvre.
 */
export default function Evenements({ partie, decisions, majDecisions, allerA, onValider }) {
  const dossiers = partie.evenements.enAttente;
  const reconduits = partie.evenements.reconduits ?? [];
  const historique = partie.evenements.historique;
  const estDecide = (id) => decisions.evenements?.[id] !== undefined;
  const [ouvert, setOuvert] = useState(() => dossiers.find((e) => !estDecide(e.id))?.id ?? null);
  const refs = useRef({});
  const minuterie = useRef(null);
  useEffect(() => () => clearTimeout(minuterie.current), []);
  useEffect(() => { setOuvert(dossiers.find((e) => !estDecide(e.id))?.id ?? null); }, [partie.tour]); // eslint-disable-line
  const restants = dossiers.filter((e) => !estDecide(e.id)).length;
  const montrer = (id) => {
    setOuvert(id);
    if (id) requestAnimationFrame(() => refs.current[id]?.scrollIntoView({ behavior: mouvementReduit() ? 'auto' : 'smooth', block: 'start' }));
  };
  const choisir = (ev, id) => {
    const nouveau = !estDecide(ev.id);
    majDecisions((d) => ({ evenements: { ...d.evenements, [ev.id]: id } }));
    jouerSon('tampon');
    clearTimeout(minuterie.current);
    // Première décision : le tampon tombe, puis le dossier suivant s'ouvre tout seul
    if (nouveau) {
      const suivant = dossiers.find((e) => e.id !== ev.id && !estDecide(e.id));
      if (suivant) minuterie.current = setTimeout(() => { jouerSon('papier'); montrer(suivant.id); }, mouvementReduit() ? 250 : 1150);
    }
  };
  return (
    <div className="pile">
      <div className="ligne espace">
        <h2>Vos dossiers</h2>
        {dossiers.length > 0 && <span className="petit muet" role="status">{restants === 0 ? `✓ ${dossiers.length > 1 ? `Les ${dossiers.length} dossiers sont tranchés` : 'Le dossier est tranché'}` : `${restants} dossier${restants > 1 ? 's' : ''} à trancher`}</span>}
      </div>
      {dossiers.length === 0 && (
        <div className="carte dossier-vide">
          <Portrait personne={conseiller(partie.pays, 'direction')} taille={64} humeur="sourire" />
          <div><strong>Aucun dossier urgent ce {nomPeriode(partie)}.</strong><p className="petit" style={{ margin: '0.2rem 0 0' }}>« C'est le bon moment pour lancer une réforme ou parler au pays. »</p></div>
          {allerA && <button type="button" className="bouton principal" onClick={() => allerA('reformes')}>📜 Voir les réformes</button>}
        </div>
      )}
      {dossiers.map((ev, i) => (
        <Dossier key={ev.id} partie={partie} ev={ev} choix={decisions.evenements?.[ev.id] ?? ev.choix[0].id} decide={estDecide(ev.id)} ouvert={ouvert === ev.id} numero={i + 1} total={dossiers.length}
          reference={(el) => { refs.current[ev.id] = el; }} onOuvrir={() => { jouerSon('papier'); montrer(ev.id); }} onChoisir={(id) => choisir(ev, id)} />
      ))}
      {dossiers.length > 0 && restants === 0 && (
        <div className="carte dossier-vide">
          <Portrait personne={conseiller(partie.pays, 'direction')} taille={64} humeur="sourire" />
          <div><strong>Tout est tranché.</strong><p className="petit" style={{ margin: '0.2rem 0 0' }}>« Une réforme à présenter avant de clore le {nomPeriode(partie)} ? »</p></div>
          <span className="ligne">
            {allerA && <button type="button" className="bouton" onClick={() => allerA('reformes')}>📜 Réformes</button>}
            {onValider && <button type="button" className="bouton principal" onClick={onValider}>Valider le {nomPeriode(partie)}</button>}
          </span>
        </div>
      )}
      {reconduits.length > 0 && <Reconduits partie={partie} reconduits={reconduits} decisions={decisions} majDecisions={majDecisions} />}
      {historique.length > 0 && (
        <details className="carte">
          <summary><strong>Dossiers passés</strong> <span className="tres-petit muet">({historique.length})</span></summary>
          <ul className="petit" style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
            {historique.slice().reverse().map((h, i) => <li key={i}>{dateDuTour(partie, h.tour)} · {h.titre} — {h.texteChoix}{h.reconduit && <span className="muet"> (reconduit)</span>}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
