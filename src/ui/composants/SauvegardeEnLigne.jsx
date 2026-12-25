import React, { useEffect, useState } from 'react';
import Modale from './Modale.jsx';
import { adresseDuJeu, partager } from '../partage.js';
import { lienDuCode } from '../enLigne.js';
import { normaliserCode } from '../../plateforme/sauvegardeEnLigne.js';
import { avancement } from '../parties.js';
import { lireResume } from '../bibliotheque.js';
import { resumerPartie } from '../../engine/comparaison.js';
import { dateHeure } from '../format.js';

/** « France · tour 12 sur 49 » */
function resume(partie) {
  try { const r = lireResume(resumerPartie(partie)); return `${r.nomPays}, ${avancement(r)}`; } catch { return `tour ${partie.tour}`; }
}

/** Où en est la copie en ligne, en une phrase. */
function phraseEtat(etat, e) {
  if (etat === 'envoi') return 'Mise à jour en cours…';
  if (etat === 'attente') return 'Le serveur ne répond pas : nouvel essai automatique. Rien n\'est perdu, votre partie est aussi enregistrée sur cet appareil.';
  if (etat === 'taille') return 'Cette partie est devenue trop volumineuse pour la sauvegarde en ligne : téléchargez-la dans un fichier.';
  if (etat === 'conflit') return 'Cette partie a aussi avancé sur un autre appareil : elle n\'est plus mise à jour en ligne tant que vous n\'avez pas choisi.';
  if (e.enAttente) return 'Le dernier tour sera envoyé dans quelques secondes.';
  return `✓ À jour en ligne${e.tour ? ` (tour ${e.tour})` : ''}${e.misAJour ? `, le ${dateHeure(e.misAJour)}` : ''}. Chaque tour joué est envoyé.`;
}

/** Carré à scanner, dessiné sur l'appareil (aucun service extérieur ne voit le code). */
function CodeAScanner({ texte }) {
  const [dessin, setDessin] = useState(null);
  useEffect(() => {
    let actif = true;
    import('uqr').then(({ encode }) => {
      const { data, size } = encode(texte, { ecc: 'M', border: 3 });
      let trace = '';
      data.forEach((ligne, y) => ligne.forEach((noir, x) => { if (noir) trace += `M${x} ${y}h1v1h-1z`; }));
      if (actif) setDessin({ trace, size });
    }).catch(() => { /* hors connexion : le code écrit suffit */ });
    return () => { actif = false; };
  }, [texte]);
  if (!dessin) return null;
  return <svg className="code-a-scanner" viewBox={`0 0 ${dessin.size} ${dessin.size}`} role="img" aria-label="Code à scanner avec un téléphone" shapeRendering="crispEdges"><rect width={dessin.size} height={dessin.size} fill="#fff" /><path d={dessin.trace} fill="#0d1117" /></svg>;
}

/** Dans « Enregistrer la partie » : obtenir un code, le copier, l'envoyer, ou tout effacer. */
export function CarteEnLigne({ enLigne, partie, decisions, lien, titre = true, onChoisir = null }) {
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState(null);
  const [confirmer, setConfirmer] = useState(false);
  if (!enLigne?.disponible) return null;
  const { entree, etat } = enLigne;
  const agir = async (action, succes = null) => {
    if (occupe) return;
    setOccupe(true);
    setMessage(null);
    try { await action(); setMessage(succes ? { ok: true, texte: succes } : null); } catch (err) { setMessage({ ok: false, texte: err.message }); }
    setOccupe(false);
  };
  const adresse = entree && lienDuCode(adresseDuJeu(), entree.code);
  const copier = () => agir(async () => {
    try { await navigator.clipboard.writeText(entree.code); } catch { throw new Error('Copie refusée par le navigateur : sélectionnez le code et copiez-le.'); }
  }, 'Code copié. Gardez-le : c\'est la seule clé de cette sauvegarde.');
  return (
    <section className={`pile en-ligne ${titre ? 'carte compacte' : ''}`} aria-label="Continuer sur un autre appareil">
      {titre && <strong className="petit">📱 Continuer sur un autre appareil</strong>}
      {!entree ? (
        <>
          {etat === 'absente' && <p className="alerte petit" style={{ margin: 0 }}>La copie en ligne de cette partie a été effacée. La partie, elle, est toujours sur cet appareil.</p>}
          <p className="tres-petit muet" style={{ margin: 0 }}>Obtenez un code : tapez-le sur votre téléphone ou un autre ordinateur, et la partie vous y attend, au dernier tour joué. Ni compte, ni adresse e-mail. La partie est chiffrée avant l'envoi : nous ne pouvons pas la lire.</p>
          <div className="ligne"><button type="button" className="bouton principal" disabled={occupe} onClick={() => agir(() => enLigne.creer(partie, decisions, { nom: lien?.nom ?? null, ficheId: lien?.id ?? null }))}>{occupe ? 'Envoi…' : 'Obtenir un code'}</button></div>
        </>
      ) : (
        <>
          <div className="en-ligne-code">
            {adresse && <CodeAScanner texte={adresse} />}
            <div className="pile" style={{ gap: '0.5rem' }}>
              <output className="code-partie">{entree.code}</output>
              <p className="tres-petit muet" style={{ margin: 0 }}>Sur l'autre appareil, scannez l'image ou ouvrez le jeu puis « J'ai un code ». <strong>Notez-le</strong> : nous ne le connaissons pas et ne pourrons pas vous le redonner. Quiconque l'a peut reprendre la partie.</p>
              <div className="ligne">
                <button type="button" className="bouton petit" onClick={copier} disabled={occupe}>📋 Copier le code</button>
                {adresse && <button type="button" className="bouton petit" onClick={async () => { const r = await partager({ titre: 'Ma partie', texte: 'Ma partie, à reprendre ici :', url: adresse, genre: null }); if (r) setMessage({ ok: true, texte: r }); }}>✉️ M'envoyer le lien</button>}
              </div>
            </div>
          </div>
          <p className="tres-petit en-ligne-etat" role="status">{phraseEtat(etat, entree)}{etat === 'conflit' && onChoisir && <> <button type="button" className="lien tres-petit" onClick={onChoisir}>Choisir la version à continuer</button></>}</p>
          {confirmer ? (
            <div className="alerte critique petit ligne" role="alert">
              <span>Effacer la copie en ligne ? Le code ne fonctionnera plus nulle part. La partie reste sur cet appareil.</span>
              <button type="button" className="bouton petit danger" disabled={occupe} onClick={() => agir(async () => { await enLigne.supprimer(entree.code); setConfirmer(false); }, 'Copie en ligne effacée.')}>Effacer</button>
              <button type="button" className="bouton petit" onClick={() => setConfirmer(false)}>Annuler</button>
            </div>
          ) : <div><button type="button" className="lien tres-petit" onClick={() => setConfirmer(true)}>Effacer la copie en ligne</button></div>}
        </>
      )}
      {message && <div className={`alerte ${message.ok ? 'bonne' : 'critique'} petit`} role="status">{message.texte}</div>}
    </section>
  );
}

/** « J'ai un code » : saisie, et codes déjà utilisés sur cet appareil. */
export function RecupererEnLigne({ enLigne, codeInitial = '', onReprendre, onFermer }) {
  const [saisie, setSaisie] = useState(codeInitial);
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState(null);
  const [aEffacer, setAEffacer] = useState(null);
  const chercher = async (code) => {
    if (occupe) return;
    setOccupe(true);
    setMessage(null);
    try { onReprendre(await enLigne.lire(code)); } catch (err) { setMessage(err.message); setOccupe(false); }
  };
  const effacer = async (code) => {
    setOccupe(true);
    try { await enLigne.supprimer(code); setMessage(null); } catch (err) { setMessage(err.message); }
    setAEffacer(null);
    setOccupe(false);
  };
  const complet = normaliserCode(saisie);
  return (
    <Modale titre="Reprendre avec un code" onFermer={onFermer} largeur={520}>
      <form className="pile" onSubmit={(ev) => { ev.preventDefault(); chercher(saisie); }}>
        <p className="petit" style={{ margin: 0 }}>Le code s'obtient sur l'appareil où la partie a commencé : bouton 💾, puis « Continuer sur un autre appareil ».</p>
        <label className="pile petit" style={{ gap: 0 }}>
          <span>Votre code</span>
          <input type="text" className="champ-texte champ-code" value={saisie} onChange={(ev) => setSaisie(ev.target.value.toUpperCase())} placeholder="ABCD-EFGH-JKLM-NPQR" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={30} autoFocus={!codeInitial} required />
        </label>
        <div className="ligne"><button type="submit" className="bouton principal" disabled={occupe || !complet}>{occupe ? 'Recherche…' : '▶ Reprendre la partie'}</button></div>
      </form>
      {message && <div className="alerte critique petit" role="alert">{message}</div>}
      {enLigne.codes.length > 0 && (
        <div className="pile" style={{ gap: '0.4rem' }}>
          <h3 className="petit" style={{ margin: 0 }}>Codes connus de cet appareil</h3>
          <ul className="liste-codes">
            {enLigne.codes.map((e) => (
              <li key={e.code}>
                <div><strong>{e.nom || 'Partie sans nom'}</strong>{e.code === enLigne.courant && <span className="etiquette bonne"> dernière partie jouée</span>}<div className="tres-petit muet">{e.code}{e.tour ? ` · tour ${e.tour}` : ''}{e.misAJour ? ` · ${dateHeure(e.misAJour)}` : ''}</div></div>
                {aEffacer === e.code ? (
                  <div className="ligne"><button type="button" className="bouton petit danger" disabled={occupe} onClick={() => effacer(e.code)}>Effacer en ligne</button><button type="button" className="bouton petit" onClick={() => setAEffacer(null)}>Annuler</button></div>
                ) : (
                  <div className="ligne"><button type="button" className="bouton petit" disabled={occupe} onClick={() => chercher(e.code)}>▶ Reprendre</button><button type="button" className="bouton petit" onClick={() => setAEffacer(e.code)} aria-label={`Effacer la copie en ligne ${e.nom || e.code}`}>🗑️</button></div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="tres-petit muet" style={{ margin: 0 }}>Une sauvegarde qui n'a pas servi pendant un an est effacée.</p>
    </Modale>
  );
}

/** Deux versions de la même partie : le joueur choisit, avec les tours sous les yeux. */
export function ConflitEnLigne({ enLigne, partie, onPrendre, onGarder, onFermer }) {
  const [enCours, setEnCours] = useState(null); // la version en ligne, une fois lue
  const [erreur, setErreur] = useState(null);
  const [occupe, setOccupe] = useState(false);
  useEffect(() => {
    let actif = true;
    enLigne.lire(enLigne.courant).then((r) => { if (actif) setEnCours(r); }, (err) => { if (actif) setErreur(err.message); });
    return () => { actif = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const garder = async () => {
    setOccupe(true);
    try { await onGarder(); } catch (err) { setErreur(err.message); setOccupe(false); }
  };
  return (
    <Modale titre="Cette partie a continué ailleurs" onFermer={onFermer} largeur={540}>
      <p className="petit" style={{ margin: 0 }}>Vous avez joué sur un autre appareil avec le même code. Quelle version voulez-vous continuer ?</p>
      <div className="deux-versions">
        <article className="carte compacte">
          <h3>En ligne</h3>
          <p className="petit">{enCours ? resume(enCours.sauvegarde.partie) : erreur ? '…' : 'Lecture…'}</p>
          <p className="tres-petit muet">{enCours?.misAJour ? `Envoyée le ${dateHeure(enCours.misAJour)}.` : ''}</p>
          <button type="button" className="bouton principal" disabled={!enCours || occupe} onClick={() => onPrendre(enCours)}>Continuer celle-ci</button>
        </article>
        <article className="carte compacte">
          <h3>Sur cet appareil</h3>
          <p className="petit">{resume(partie)}</p>
          <p className="tres-petit muet">Elle remplacera la version en ligne.</p>
          <button type="button" className="bouton" disabled={occupe} onClick={garder}>Garder celle-ci</button>
        </article>
      </div>
      {erreur && <div className="alerte critique petit" role="alert">{erreur}</div>}
    </Modale>
  );
}
