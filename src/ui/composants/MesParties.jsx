import React, { useMemo, useState } from 'react';
import Modale from './Modale.jsx';
import ComparaisonParties from './ComparaisonParties.jsx';
import { InfoStockage } from './EnregistrerPartie.jsx';
import { resumerPartie } from '../../engine/comparaison.js';
import { lireResume, LONGUEUR_NOM, MAX_PARTIES } from '../bibliotheque.js';
import { nombre, pct, dateHeure, taille } from '../format.js';
import { LETTRES, couleurPartie, valeurFinale, descriptionPartie, avancement, sansAccents, aLaDate } from '../parties.js';

const TRIS = {
  recent: { nom: 'Jouées récemment', comparer: (a, b) => (b.modifie ?? '').localeCompare(a.modifie ?? '') },
  nom: { nom: 'Nom', comparer: (a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base', numeric: true }) },
  score: { nom: 'Score', comparer: (a, b) => (b.resume.score?.total ?? -1) - (a.resume.score?.total ?? -1) },
  avancement: { nom: 'Avancement', comparer: (a, b) => (b.resume.tour ?? 0) - (a.resume.tour ?? 0) },
};
const CLE_EN_COURS = 'en-cours';

/** Quelques chiffres de la partie à son dernier trimestre joué. */
function Chiffres({ resume }) {
  const r = resume;
  const morceaux = [
    r.score && `Score ${nombre(r.score.total, 0)}/100${r.score.provisoire ? ' (provisoire)' : ''}`,
    valeurFinale(r, 'popularite') !== null && `popularité ${pct(valeurFinale(r, 'popularite'), 0)}`,
    valeurFinale(r, 'dette') !== null && `dette ${pct(valeurFinale(r, 'dette'))} du PIB`,
    valeurFinale(r, 'deficit') !== null && `déficit ${pct(valeurFinale(r, 'deficit'))}`,
    valeurFinale(r, 'chomage') !== null && `chômage ${pct(valeurFinale(r, 'chomage'))}`,
  ].filter(Boolean);
  return morceaux.length ? <div className="petit chiffres">{morceaux.join(' · ')}</div> : null;
}

/**
 * « Mes parties » : les parties enregistrées sous un nom, pour les reprendre,
 * les renommer, les télécharger, les supprimer ou en comparer deux à quatre.
 * @param {object} props
 *   enCours : { partie, lien, accueil } la partie en cours (ou, à l'accueil, la dernière partie jouée), ou null
 */
export default function MesParties({ fiches, stockage, enCours, onReprendre, onReprendreEnCours, onEnregistrerEnCours, onRenommer, onSupprimer, onTelecharger, onToutTelecharger, onImporterFichier, onColler, onCode = null, codeDeFiche = null, onFermer }) {
  const [vue, setVue] = useState('liste');
  const [choix, setChoix] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [tri, setTri] = useState('recent');
  const [renommage, setRenommage] = useState(null); // { id, nom }
  const [suppression, setSuppression] = useState(null); // id
  const [etat, setEtat] = useState(null); // { ok, texte }
  const [occupe, setOccupe] = useState(false);

  // La partie en cours, si elle n'est pas enregistrée sous un nom, peut quand même être comparée
  const enCoursLibre = enCours && !(enCours.lien && fiches.some((f) => f.id === enCours.lien.id)) ? enCours : null;
  const resumeEnCours = useMemo(() => {
    if (!enCoursLibre) return null;
    try { return lireResume(resumerPartie(enCoursLibre.partie)); } catch { return null; }
  }, [enCoursLibre?.partie]); // eslint-disable-line react-hooks/exhaustive-deps

  const visibles = useMemo(() => {
    const q = sansAccents(recherche.trim());
    return fiches.filter((f) => !q || sansAccents(f.nom).includes(q) || sansAccents(f.resume.nomPays).includes(q)).sort(TRIS[tri].comparer);
  }, [fiches, recherche, tri]);

  const entree = (cle) => {
    if (cle === CLE_EN_COURS) return resumeEnCours ? { cle, nom: enCoursLibre.accueil ? 'Dernière partie jouée' : 'Partie en cours', resume: resumeEnCours, fige: false, origine: null } : null;
    const f = fiches.find((x) => x.id === cle);
    return f ? { cle, nom: f.nom, resume: f.resume, fige: f.fige, origine: f.origine, fiche: f } : null;
  };
  const choisies = choix.map(entree).filter(Boolean);
  const basculer = (cle) => {
    if (choix.includes(cle)) { setChoix(choix.filter((x) => x !== cle)); setEtat(null); return; }
    if (choix.length >= 4) { setEtat({ ok: false, texte: 'Quatre parties au plus : décochez-en une.' }); return; }
    setChoix([...choix, cle]);
    setEtat(null);
  };
  const agir = async (action, succes) => {
    if (occupe) return;
    setOccupe(true);
    try { const r = await action(); setEtat(succes ? { ok: true, texte: succes(r) } : null); } catch (err) { setEtat({ ok: false, texte: err?.message || 'Action impossible.' }); }
    setOccupe(false);
  };
  const enCoursId = enCours?.lien?.id ?? null;

  if (vue === 'comparer' && choisies.length >= 2) {
    return (
      <Modale titre="Comparer mes parties" onFermer={onFermer} largeur={1000}>
        <div className="ligne"><button type="button" className="bouton" onClick={() => setVue('liste')}>← Retour à mes parties</button></div>
        <ComparaisonParties entrees={choisies} onReprendre={(e) => onReprendre(e.fiche)} />
      </Modale>
    );
  }

  return (
    <Modale titre={`Mes parties${fiches.length ? ` (${fiches.length})` : ''}`} onFermer={onFermer} largeur={1000}>
      <p className="petit" style={{ margin: 0 }}>Reprenez une partie là où vous l'aviez laissée, ou cochez-en deux à quatre pour les <strong>comparer</strong> : indicateurs à la même date, courbes et réformes.</p>

      {fiches.length >= 4 && (
        <div className="ligne">
          <input type="search" className="champ-texte" style={{ flex: '1 1 12rem', width: 'auto' }} placeholder="Rechercher une partie…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} aria-label="Rechercher une partie" />
          <label className="ligne petit" style={{ gap: '0.35rem' }}>
            <span className="muet">Trier :</span>
            <select value={tri} onChange={(ev) => setTri(ev.target.value)}>
              {Object.entries(TRIS).map(([id, t]) => <option key={id} value={id}>{t.nom}</option>)}
            </select>
          </label>
        </div>
      )}

      {etat && <div className={`alerte ${etat.ok ? 'bonne' : 'critique'} petit`} role="status">{etat.texte}</div>}

      <ul className="liste-parties">
        {enCoursLibre && resumeEnCours && (
          <li className={`carte compacte carte-partie en-cours ${choix.includes(CLE_EN_COURS) ? 'cochee' : ''}`}>
            <div className="ligne espace" style={{ alignItems: 'flex-start' }}>
              <label className="case-comparer"><input type="checkbox" checked={choix.includes(CLE_EN_COURS)} onChange={() => basculer(CLE_EN_COURS)} /><span className="visuellement-cache">Comparer cette partie</span></label>
              <div className="carte-partie-texte">
                <div className="ligne" style={{ gap: '0.4rem' }}>
                  <strong>{enCoursLibre.accueil ? 'Dernière partie jouée' : 'Partie en cours'}</strong>
                  <span className="etiquette critique">non enregistrée sous un nom</span>
                </div>
                <div className="tres-petit muet">{descriptionPartie(resumeEnCours)} · {avancement(resumeEnCours)}</div>
                <Chiffres resume={resumeEnCours} />
              </div>
            </div>
            <div className="ligne actions-partie">
              <button type="button" className="bouton principal petit" onClick={onEnregistrerEnCours}>💾 Enregistrer sous un nom</button>
              {enCoursLibre.accueil && onReprendreEnCours && <button type="button" className="bouton petit" onClick={onReprendreEnCours}>▶ Reprendre</button>}
            </div>
          </li>
        )}
        {visibles.map((f) => {
          const r = f.resume;
          const k = choix.indexOf(f.id);
          const courante = f.id === enCoursId;
          return (
            <li key={f.id} className={`carte compacte carte-partie ${k >= 0 ? 'cochee' : ''}`} style={k >= 0 ? { '--couleur-partie': couleurPartie(k) } : undefined}>
              <div className="ligne espace" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <label className="case-comparer">
                  <input type="checkbox" checked={k >= 0} onChange={() => basculer(f.id)} />
                  <span className="visuellement-cache">Comparer « {f.nom} »</span>
                  {k >= 0 && <span className="lettre-partie petite" style={{ '--couleur-partie': couleurPartie(k) }} aria-hidden="true">{LETTRES[k]}</span>}
                </label>
                <div className="carte-partie-texte">
                  {renommage?.id === f.id ? (
                    <form className="ligne" onSubmit={(ev) => { ev.preventDefault(); agir(() => onRenommer(f.id, renommage.nom), (x) => { setRenommage(null); return `Partie renommée : « ${x.nom} ».`; }); }}>
                      <label className="visuellement-cache" htmlFor={`renommer-${f.id}`}>Nouveau nom</label>
                      <input id={`renommer-${f.id}`} type="text" className="champ-texte" style={{ flex: '1 1 12rem', width: 'auto' }} value={renommage.nom} maxLength={LONGUEUR_NOM} onChange={(ev) => setRenommage({ id: f.id, nom: ev.target.value })} autoFocus autoComplete="off" required />
                      <button type="submit" className="bouton petit principal" disabled={occupe || !renommage.nom.trim()}>OK</button>
                      <button type="button" className="bouton petit" onClick={() => setRenommage(null)}>Annuler</button>
                    </form>
                  ) : (
                    <div className="ligne" style={{ gap: '0.4rem' }}>
                      <strong className="nom-partie">{f.nom}</strong>
                      {courante && <span className="etiquette bonne">{enCours?.accueil ? '↻ dernière partie jouée' : '▶ en cours'}</span>}
                      {f.fige && <span className="etiquette" title="Copie qui ne change plus : reprendre la crée une nouvelle partie à partir de ce moment">📌 copie figée</span>}
                      {r.termine && <span className="etiquette">{r.issue?.type === 'defaite' ? 'perdue' : 'terminée'}</span>}
                      {r.bacASable && <span className="etiquette">bac à sable</span>}
                      {codeDeFiche?.(f.id) && <span className="etiquette" title={`Reprenable sur un autre appareil avec le code ${codeDeFiche(f.id)}`}>📱 en ligne</span>}
                    </div>
                  )}
                  <div className="tres-petit muet">{descriptionPartie(r)} · {avancement(r)}</div>
                  <Chiffres resume={r} />
                  <div className="tres-petit muet">
                    {f.modifie ? `Enregistrée le ${dateHeure(f.modifie)}` : 'Date inconnue'}{f.taille ? ` · ${taille(f.taille)}` : ''}
                    {f.fige && f.origine && <> · copie de « {f.origine.nom ?? 'une autre partie'} » {aLaDate(f.origine.trimestre)}</>}
                  </div>
                </div>
              </div>
              {suppression === f.id ? (
                <div className="alerte critique petit ligne" role="alert">
                  <span>Supprimer « {f.nom} » définitivement ?{courante ? ' La partie en cours continue, mais ne sera plus enregistrée sous ce nom.' : ''}</span>
                  <button type="button" className="bouton petit danger" disabled={occupe} onClick={() => agir(async () => { const note = await onSupprimer(f.id); setSuppression(null); setChoix((c) => c.filter((x) => x !== f.id)); return note ?? ''; }, (note) => `« ${f.nom} » supprimée.${note}`)}>Supprimer</button>
                  <button type="button" className="bouton petit" onClick={() => setSuppression(null)}>Annuler</button>
                </div>
              ) : (
                <div className="ligne actions-partie">
                  {!courante && <button type="button" className="bouton principal petit" onClick={() => onReprendre(f)}>{f.fige ? '▶ Repartir de cette copie' : '▶ Reprendre'}</button>}
                  <button type="button" className="bouton petit" onClick={() => { setSuppression(null); setRenommage({ id: f.id, nom: f.nom }); }}>✏️ Renommer</button>
                  <button type="button" className="bouton petit" onClick={() => agir(() => onTelecharger(f.id))}>⬇️ Télécharger</button>
                  <button type="button" className="bouton petit danger" onClick={() => { setRenommage(null); setSuppression(f.id); }}>🗑️ Supprimer</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {!fiches.length && !enCoursLibre && (
        <div className="carte compacte petit">
          Aucune partie enregistrée pour l'instant. Pendant une partie, touchez <strong>💾</strong> en haut de l'écran (ou Menu → « Enregistrer la partie… ») et donnez-lui un nom.
        </div>
      )}
      {fiches.length > 0 && recherche && !visibles.length && <p className="petit muet" style={{ margin: 0 }}>Aucune partie ne correspond à « {recherche} ».</p>}

      <div className="barre-comparer ligne espace">
        <span className="petit">{choisies.length < 2 ? 'Cochez 2 à 4 parties pour les comparer.' : `${choisies.length} parties cochées : ${choisies.map((e, i) => `${LETTRES[i]} « ${e.nom} »`).join(', ')}.`}</span>
        <button type="button" className="bouton principal" disabled={choisies.length < 2} onClick={() => setVue('comparer')}>⚖️ Comparer{choisies.length >= 2 ? ` (${choisies.length})` : ''}</button>
      </div>

      <div className="ligne">
        {fiches.length > 0 && <button type="button" className="bouton petit" onClick={() => agir(onToutTelecharger, (n) => `${n} partie${n > 1 ? 's' : ''} téléchargée${n > 1 ? 's' : ''} dans un seul fichier.`)}>⬇️ Tout télécharger (un fichier)</button>}
        <label className="bouton petit">📂 Importer un fichier<input type="file" accept="application/json,.json" onChange={onImporterFichier} hidden /></label>
        {onColler && <button type="button" className="bouton petit" onClick={onColler}>📋 Coller un texte de sauvegarde</button>}
        {onCode && <button type="button" className="bouton petit" onClick={onCode}>📱 J'ai un code</button>}
      </div>
      {fiches.length >= MAX_PARTIES - 5 && <p className="tres-petit muet" style={{ margin: 0 }}>{fiches.length} parties sur {MAX_PARTIES} possibles : téléchargez puis supprimez les plus anciennes pour faire de la place.</p>}
      <InfoStockage type={stockage} enLigne={!!onCode} />
    </Modale>
  );
}
