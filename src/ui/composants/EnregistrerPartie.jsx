import React, { useEffect, useRef, useState } from 'react';
import Modale from './Modale.jsx';
import { nomParDefaut, nomCopie, LONGUEUR_NOM } from '../bibliotheque.js';
import { dateHeure } from '../format.js';
import { etapeCopie } from '../parties.js';
import { CarteEnLigne } from './SauvegardeEnLigne.jsx';

/** Où sont rangées les parties, selon ce que le navigateur permet. */
export function InfoStockage({ type, enLigne = false }) {
  if (type === 'memoire') {
    return (
      <div className="alerte critique petit" role="note">
        <strong>Ce navigateur bloque le stockage</strong> (navigation privée stricte ou page intégrée dans un autre site) : vos parties ne sont gardées que jusqu'à la fermeture de la page. Téléchargez-les pour les conserver.
      </div>
    );
  }
  return (
    <p className="tres-petit muet" style={{ margin: 0 }}>
      🔒 Vos parties restent dans ce navigateur, sur cet appareil{type === 'local' ? ' (stockage local : une dizaine de parties au plus)' : ''} : {enLigne ? 'rien n\'est envoyé sur Internet, sauf si vous demandez un code pour continuer sur un autre appareil. Effacer les données du site les supprime : téléchargez celles qui comptent.' : 'rien n\'est envoyé sur Internet. Effacer les données du site les supprime : téléchargez celles qui comptent, et pour jouer sur un autre appareil.'}
    </p>
  );
}

/**
 * Enregistrer la partie en cours sous un nom. Une fois enregistrée, elle est
 * mise à jour à chaque trimestre ; on peut la renommer, ou en garder une copie
 * figée à ce stade (pour comparer « avant / après » ou repartir de ce moment).
 */
export default function EnregistrerPartie({ partie, lien, fiche, stockage, onEnregistrer, onRenommer, onFiger, onMesParties, onTelecharger, onCopierTexte, enLigne = null, decisions = null, onChoisirVersion = null, onFermer }) {
  const derniere = partie.historique?.at(-1)?.trimestre ?? 'Départ';
  const [nom, setNom] = useState(() => lien?.nom ?? nomParDefaut(partie));
  const [nomFige, setNomFige] = useState(() => nomCopie(lien?.nom ?? nomParDefaut(partie), etapeCopie(derniere)));
  const [etat, setEtat] = useState(null);
  const [occupe, setOccupe] = useState(false);
  const champ = useRef(null);
  useEffect(() => {
    const id = setTimeout(() => { champ.current?.focus(); champ.current?.select(); }, 60);
    return () => clearTimeout(id);
  }, [!!lien]); // eslint-disable-line react-hooks/exhaustive-deps
  // Juste après le premier enregistrement : la copie figée reprend le nom choisi
  useEffect(() => { if (lien?.nom) setNomFige(nomCopie(lien.nom, etapeCopie(derniere))); }, [lien?.nom]); // eslint-disable-line react-hooks/exhaustive-deps

  const agir = async (ev, action, succes) => {
    ev.preventDefault();
    if (occupe) return;
    setOccupe(true);
    try {
      const f = await action();
      setEtat({ ok: true, texte: succes(f) });
      if (f?.nom && !f.fige) setNom(f.nom);
    } catch (err) {
      setEtat({ ok: false, texte: err?.message || 'Enregistrement impossible.' });
    }
    setOccupe(false);
  };
  const maj = fiche?.modifie ? dateHeure(fiche.modifie) : null;

  return (
    <Modale titre={lien ? 'Partie enregistrée' : 'Enregistrer la partie'} onFermer={onFermer} largeur={560}>
      {!lien ? (
        <form className="pile" onSubmit={(ev) => agir(ev, () => onEnregistrer(nom), (f) => `Partie enregistrée sous « ${f.nom} ». Elle sera mise à jour à chaque tour.`)}>
          <p className="petit" style={{ margin: 0 }}>Donnez-lui un nom : vous la retrouverez dans « Mes parties » pour la <strong>reprendre plus tard</strong> ou la <strong>comparer</strong> à d'autres. Elle sera ensuite mise à jour automatiquement à chaque trimestre.</p>
          <label className="pile petit" style={{ gap: 0 }}>
            <span>Nom de la partie</span>
            <input ref={champ} type="text" className="champ-texte" value={nom} maxLength={LONGUEUR_NOM} onChange={(ev) => setNom(ev.target.value)} autoComplete="off" required />
          </label>
          <p className="tres-petit muet" style={{ margin: 0 }}>Nommez-la d'après votre stratégie, pour vous y retrouver : « Rigueur 2027 », « Relance et nucléaire », « Essai référendum »…</p>
          <div className="ligne">
            <button type="submit" className="bouton principal" disabled={occupe || !nom.trim()}>💾 Enregistrer</button>
          </div>
        </form>
      ) : (
        <>
          <p className="petit" style={{ margin: 0 }}>Cette partie est enregistrée sous <strong>« {lien.nom} »</strong>. Elle est <strong>mise à jour automatiquement</strong> à chaque tour{maj ? ` (dernier enregistrement : ${maj})` : ''}.</p>
          <form className="ligne" onSubmit={(ev) => agir(ev, () => onRenommer(nom), (f) => `Partie renommée : « ${f.nom} ».`)}>
            <label className="visuellement-cache" htmlFor="nom-partie">Nouveau nom</label>
            <input id="nom-partie" ref={champ} type="text" className="champ-texte" style={{ flex: '1 1 14rem', width: 'auto' }} value={nom} maxLength={LONGUEUR_NOM} onChange={(ev) => setNom(ev.target.value)} autoComplete="off" required />
            <button type="submit" className="bouton" disabled={occupe || !nom.trim() || nom.trim() === lien.nom}>✏️ Renommer</button>
          </form>
          <div className="carte compacte pile" style={{ boxShadow: 'none' }}>
            <strong className="petit">📌 Garder une copie figée de ce moment</strong>
            <p className="tres-petit muet" style={{ margin: 0 }}>Une copie de la partie telle qu'elle est maintenant ({derniere === 'Départ' ? 'au départ' : `fin du ${derniere}`}), qui ne bougera plus. Pour comparer plus tard « avant / après » vos prochaines décisions, ou repartir de ce moment et essayer une autre stratégie.</p>
            <form className="ligne" onSubmit={(ev) => agir(ev, () => onFiger(nomFige), (f) => `Copie figée « ${f.nom} » créée. La partie en cours continue sous « ${lien.nom} ».`)}>
              <label className="visuellement-cache" htmlFor="nom-copie">Nom de la copie</label>
              <input id="nom-copie" type="text" className="champ-texte" style={{ flex: '1 1 14rem', width: 'auto' }} value={nomFige} maxLength={LONGUEUR_NOM} onChange={(ev) => setNomFige(ev.target.value)} autoComplete="off" required />
              <button type="submit" className="bouton" disabled={occupe || !nomFige.trim()}>Créer la copie</button>
            </form>
          </div>
        </>
      )}
      {etat && <div className={`alerte ${etat.ok ? 'bonne' : 'critique'} petit`} role="status">{etat.texte}</div>}
      <CarteEnLigne enLigne={enLigne} partie={partie} decisions={decisions} lien={lien} onChoisir={onChoisirVersion} />
      <div className="ligne">
        <button type="button" className="bouton" onClick={onMesParties}>📂 Mes parties</button>
        <button type="button" className="bouton" onClick={onTelecharger}>⬇️ Télécharger (fichier)</button>
        <button type="button" className="bouton" onClick={onCopierTexte}>📋 Copier le texte</button>
      </div>
      <InfoStockage type={stockage} enLigne={enLigne?.disponible} />
    </Modale>
  );
}
