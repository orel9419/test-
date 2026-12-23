import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MAX_LIGNES, MAX_PROMESSES, effetsPromesse, feuilleDeRoute, valeurPromesse } from '../../engine/index.js';
import { conseiller } from '../../data/cabinet.js';
import { nomPeriode } from '../../engine/calendrier.js';
import { nombre } from '../format.js';
import { mouvementReduit } from '../options.js';
import { jouerSon } from '../sons.js';
import { HABITANTS, enLettres, pointsParGroupe, valeurCourte } from '../feuille.js';
import Modale from './Modale.jsx';
import Portrait from './Portrait.jsx';

const PRECEDENT = { true: ['✓', 'tenu', 'Tenue dans la réalité'], false: ['✗', 'rompu', 'Non tenue dans la réalité'], null: ['i', 'nuance', 'Dans la réalité'] };

/** Ce que rapporte la promesse tenue, ce que coûte la promesse trahie, groupe par groupe. */
function Balance({ promesse }) {
  const tenue = pointsParGroupe(effetsPromesse(promesse, 'tenue'));
  const trahie = Object.fromEntries(pointsParGroupe(effetsPromesse(promesse, 'trahie')).map((g) => [g.id, g.points]));
  const pts = (x) => `${x > 0 ? '+' : '−'}${nombre(Math.abs(x), Number.isInteger(x) ? 0 : 1)}`;
  return (
    <table className="balance-parole">
      <caption>Qui l'attend, en points de popularité</caption>
      <thead><tr><th scope="col"><span className="visuellement-cache">Groupe</span></th><th scope="col">Tenue</th><th scope="col">Trahie</th></tr></thead>
      <tbody>{tenue.map((g) => <tr key={g.id}><th scope="row">{g.nom}</th><td className="positif">{pts(g.points)}</td><td className="negatif">{pts(trahie[g.id])}</td></tr>)}</tbody>
    </table>
  );
}

/** D'où l'on part et où l'on arriverait sans rien décider ; pour une ligne rouge, ce qu'elle interdit. */
function Reperes({ o, annee }) {
  if (o.type === 'ligne') return <p className="detail-reperes petit">{o.interdit}</p>;
  if (o.depart === 0 && o.tendance === 0) return <p className="detail-reperes petit">{o.nomMesure} : on part de zéro.</p>;
  return (
    <p className="detail-reperes petit">
      {o.nomMesure} : {o.depart !== 0 && <><strong>{valeurPromesse(o.id, o.depart)}</strong> aujourd'hui, </>}<strong>{valeurPromesse(o.id, o.tendance)}</strong> fin {annee} si vous ne décidez rien.
    </p>
  );
}

/** Le détail d'une promesse : l'avis du cabinet, les niveaux, l'enjeu, un précédent réel. */
function Detail({ o, pays, annee, niveau, refus, onChoisir, onRetirer }) {
  const qui = conseiller(pays, o.domaine);
  const [signe, classe, libelle] = PRECEDENT[String(o.precedent.tenue)];
  const options = o.type === 'cap' ? o.niveaux : [{ niveau: 0, nom: 'Ligne rouge', slogan: o.slogan, poids: o.poids }];
  return (
    <div className="detail-promesse">
      <div className="detail-avis"><Portrait personne={qui} taille={60} humeur="neutre" /><p><strong>{qui.nom}</strong><br />« {o.savoir ?? o.contrepartie} »</p></div>
      <div className="detail-niveaux" role="radiogroup" aria-label={`Votre engagement : ${o.theme}`}>
        {options.map((n) => (
          <label key={n.niveau} className={`niveau-promesse ${niveau === n.niveau ? 'choisi' : ''} ${refus && niveau === null ? 'refuse' : ''}`}>
            <input type="radio" className="visuellement-cache" name={`promesse-${o.id}`} checked={niveau === n.niveau} disabled={!!refus && niveau === null} onChange={() => onChoisir(n.niveau)} />
            <span className="niveau-nom">{n.nom}</span><span className="niveau-slogan">« {n.slogan} »</span>
          </label>
        ))}
        {refus && niveau === null && <p className="petit detail-refus">{refus}</p>}
        {niveau !== null && <button type="button" className="lien-bouton" onClick={onRetirer}>Retirer de la feuille</button>}
      </div>
      <Reperes o={o} annee={annee} />
      <div className="detail-bas">
        <Balance promesse={{ id: o.id, type: o.type, poids: options.find((n) => n.niveau === niveau)?.poids ?? options[0].poids }} />
        <aside className={`precedent ${classe}`}>
          <p className="precedent-titre"><span aria-hidden="true">{signe}</span> {libelle}</p>
          <p className="petit">{o.precedent.texte} <a href={o.precedent.url} target="_blank" rel="noreferrer">{o.precedent.source}</a></p>
        </aside>
      </div>
    </div>
  );
}

/** La feuille elle-même : ce que l'on s'apprête à signer, et la signature. */
function Parchemin({ pays, annee, periode, retenues, signature, onRetirer, onOuvrir, onSigner }) {
  const n = retenues.length;
  return (
    <aside className={`parchemin ${signature ? 'signe' : ''}`} aria-label="Votre feuille de route">
      <p className="parchemin-titre">Feuille de route</p>
      <p className="parchemin-entete">Je m'engage devant {HABITANTS[pays]}, d'ici la fin de {annee}.</p>
      <ol>
        {Array.from({ length: MAX_PROMESSES }, (_, i) => retenues[i]).map((r, i) => (
          <li key={r?.id ?? `vide-${i}`} className={r ? 'ecrite' : 'vide'}>
            {r ? <><button type="button" className="parchemin-slogan" onClick={() => onOuvrir(r.id)}>{r.slogan}</button><button type="button" className="parchemin-retirer" onClick={() => onRetirer(r.id)} aria-label={`Retirer : ${r.slogan}`} disabled={signature}>✕</button></> : <span className="muet-parchemin">{i === 0 ? 'Choisissez une première promesse' : 'Encore une place'}</span>}
          </li>
        ))}
      </ol>
      <div className="parchemin-bas" aria-hidden="true">
        <svg viewBox="0 0 170 62" className="paraphe"><path pathLength="1" d="M8 44C20 10 34 4 37 20S20 56 32 53 55 20 64 23 54 48 65 45 84 18 95 21 88 45 101 42 128 20 162 34M20 57q60-9 124-4" /></svg>
        <svg viewBox="0 0 70 78" className="cachet"><path d="m24 42-8 34 13-9 6 11 4-34Zm22 0 8 34-13-9-6 11-4-34Z" fill="#8f1822" /><path d="M35 3c6 0 8 4 13 5s9 1 11 7 0 8 2 13-1 9-6 12-6 8-12 9-8-2-13-1-10-1-13-6-7-6-8-12 3-8 4-13 3-9 9-9 7-5 13-5Z" fill="#b3202c" /><circle cx="35" cy="26" r="15.500" fill="none" stroke="#7d141d" strokeWidth="2" /><path d="m35 14.500 3.500 7.300 8 1-5.900 5.500 1.500 7.900-7.100-3.900-7.100 3.900 1.500-7.900-5.900-5.500 8-1Z" fill="#e6a39c" /></svg>
      </div>
      <button type="button" className="bouton-feuille" onClick={onSigner} disabled={!n || signature}>{signature ? 'Signé' : n ? `Signer ${n === 1 ? 'ma promesse' : `mes ${enLettres(n)} promesses`}` : 'Signer'}</button>
      <p className="tres-petit parchemin-note">Vous pourrez la déchirer sans frais tant que le {periode} n'est pas validé.</p>
    </aside>
  );
}

/**
 * Signer sa feuille de route : jusqu'à trois promesses, des caps chiffrés ou
 * des lignes rouges. Un clic sur une promesse l'ouvre ; choisir un niveau
 * l'écrit sur le parchemin.
 */
export default function SignerFeuille({ partie, onSigner, onFermer }) {
  const offre = useMemo(() => feuilleDeRoute(partie), [partie]);
  const [choix, setChoix] = useState([]);
  const [ouverte, setOuverte] = useState(null);
  const [signature, setSignature] = useState(false);
  const minuteries = useRef([]);
  const cartes = useRef({});
  useEffect(() => { jouerSon('papier'); return () => minuteries.current.forEach(clearTimeout); }, []);
  if (!offre.possible) {
    return <Modale titre="Votre feuille de route" onFermer={onFermer} largeur={460}><p>{offre.raison}</p><button type="button" className="bouton principal" onClick={onFermer}>D'accord</button></Modale>;
  }
  const pays = partie.pays;
  const annee = offre.echeance.annee;
  const de = (id) => offre.propositions.find((o) => o.id === id);
  const retenues = choix.map((c) => { const o = de(c.id); return { ...c, slogan: o.type === 'cap' ? o.niveaux[c.niveau].slogan : o.slogan }; });
  const lignes = choix.filter((c) => de(c.id).type === 'ligne').length;
  /** Pourquoi l'on ne peut plus ajouter cette promesse. */
  const refus = (o) => (choix.length >= MAX_PROMESSES ? 'Trois promesses au plus : retirez-en une d\'abord.' : o.type === 'ligne' && lignes >= MAX_LIGNES ? 'Deux lignes rouges au plus : il faut aussi promettre un résultat.' : null);
  const choisir = (id, niveau) => { jouerSon('plume'); setChoix((l) => (l.some((c) => c.id === id) ? l.map((c) => (c.id === id ? { id, niveau } : c)) : [...l, { id, niveau }])); };
  const retirer = (id) => { jouerSon('clic'); setChoix((l) => l.filter((c) => c.id !== id)); };
  const ouvrir = (id) => {
    setOuverte(id);
    if (id) requestAnimationFrame(() => cartes.current[id]?.scrollIntoView({ behavior: mouvementReduit() ? 'auto' : 'smooth', block: 'nearest' }));
  };
  const signer = () => {
    if (!choix.length || signature) return;
    setSignature(true);
    const plusTard = (f, ms) => minuteries.current.push(setTimeout(f, ms));
    if (mouvementReduit()) { jouerSon('tampon'); plusTard(() => onSigner(choix), 700); return; }
    jouerSon('plume');
    plusTard(() => jouerSon('tampon'), 1050);
    plusTard(() => onSigner(choix), 2000);
  };
  const famille = (type, titre, aide) => (
    <section aria-label={titre}>
      <h3>{titre}</h3>
      <p className="petit famille-aide">{aide}</p>
      <ul className="cartes-promesses">
        {offre.propositions.filter((o) => o.type === type).map((o) => {
          const c = choix.find((x) => x.id === o.id);
          const active = ouverte === o.id;
          const repere = o.type === 'cap' && o.depart !== 0 ? valeurCourte(o.id, o.depart) : null;
          return (
            <li key={o.id} ref={(el) => { cartes.current[o.id] = el; }} className={`carte-promesse domaine-${o.domaine} ${active ? 'ouverte' : ''} ${c ? 'retenue' : ''}`}>
              <button type="button" className="carte-promesse-tete" aria-expanded={active} onClick={() => { jouerSon('clic'); ouvrir(active ? null : o.id); }}>
                <span className="promesse-icone" aria-hidden="true">{o.icone}</span>
                <span className="carte-promesse-nom">{o.type === 'cap' ? o.theme : o.titre}</span>
                {repere && !c && <span className="carte-promesse-repere">{repere}</span>}
                {c && <span className="carte-promesse-repere retenu">✓ {o.type === 'cap' ? o.niveaux[c.niveau].titre.replace(/^.* : /, '') : 'Promis'}</span>}
              </button>
              {active && <Detail o={o} pays={pays} annee={annee} niveau={c ? c.niveau : null} refus={refus(o)} onChoisir={(n) => choisir(o.id, n)} onRetirer={() => retirer(o.id)} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
  return (
    <Modale titre="Que promettez-vous ?" onFermer={signature ? () => {} : onFermer} largeur={1120}>
      <div className="signer-feuille">
        <div className="signer-choix">
          {famille('cap', 'Un cap : un résultat chiffré', `Jugé sur les chiffres, fin ${annee}. La cible part de ce qui arriverait sans vous.`)}
          {famille('ligne', 'Une ligne rouge : ce que vous ne ferez jamais', 'Rompue au premier écart, même forcé.')}
        </div>
        <Parchemin pays={pays} annee={annee} periode={nomPeriode(partie)} retenues={retenues} signature={signature} onRetirer={retirer} onOuvrir={ouvrir} onSigner={signer} />
      </div>
    </Modale>
  );
}
