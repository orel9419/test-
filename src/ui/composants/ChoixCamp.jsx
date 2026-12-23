import React, { useMemo } from 'react';
import { CAMPS, CAMP_DEFAUT, ORIENTATIONS } from '../../data/camps.js';
import { PARTIS } from '../../data/partis.js';
import { Jeu, useJeuPret } from '../chargement.js';

const COULEURS = Object.fromEntries(PARTIS.france.map((p) => [p.id, p.couleur]));
const ENTENTE = (x) => (x >= 65 ? 'bonne' : x >= 50 ? 'correcte' : x >= 40 ? 'fraîche' : 'tendue');
const liste = (groupes) => groupes.map((g) => `${CAMPS[g.id]?.court ?? g.id} (${g.sieges})`).join(', ');

/**
 * Choix du camp politique (France) : une orientation (gauche, centre, droite)
 * ou directement un parti, puis l'aperçu des rapports de force qui en découlent.
 */
export default function ChoixCamp({ camp, onChoisir, role = 'chef_gouvernement' }) {
  const c = CAMPS[camp] ?? CAMPS[CAMP_DEFAUT];
  // Les rapports de force viennent du moteur : ils s'affichent dès qu'il est arrivé
  const pret = useJeuPret();
  const a = useMemo(() => (pret ? Jeu.apercuCamp(c.id, Jeu.PAYS.france.donnees) : null), [c.id, pret]);
  const president = role === 'president';
  const programme = a?.programmes[0];
  return (
    <div className="choix-camp">
      <div className="choix-orientations" role="radiogroup" aria-label="Orientation politique et parti">
        {ORIENTATIONS.map((o) => (
          <div key={o.id} className={`colonne-orientation orientation-${o.id}`}>
            <button type="button" role="radio" aria-checked={o.id === c.orientation} className={`pastille-mode ${o.id === c.orientation ? 'choisie' : ''}`} onClick={() => onChoisir(o.id === c.orientation ? c.id : o.defaut)} title={o.texte}>
              <span aria-hidden="true">{o.pastille}</span> {o.nom}
            </button>
            <div className="puces-partis">
              {o.partis.map((id) => (
                <button key={id} type="button" className={`puce-parti ${id === c.id ? 'choisie' : ''}`} aria-pressed={id === c.id} onClick={() => onChoisir(id)} title={CAMPS[id].nom}>
                  <span className="puce-couleur" style={{ background: COULEURS[id] }} aria-hidden="true" />{CAMPS[id].court}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="apercu-camp">
        <p className="apercu-camp-titre">
          <strong>{c.nom}</strong> <span className={`etiquette ${c.reel ? 'etiquette-reel' : ''}`}>{c.reel ? 'situation réelle' : c.coalition === 'centrale' ? 'même coalition que la réalité' : 'scénario fictif'}</span>
        </p>
        <p className="apercu-camp-texte">{c.texte}</p>
        {!a && <p className="petit muet" role="status"><span className="sablier" aria-hidden="true" /> Le décompte des voix arrive…</p>}
        {a && <div className="apercu-camp-chiffres">
          <div><strong>{a.gouvernement.sieges}<span> / {a.total}</span></strong><span>députés au gouvernement</span></div>
          <div><strong>{a.censure}<span> / {a.majorite}</span></strong><span>voix de censure au départ</span></div>
          <div><strong>{a.partDepart} %</strong><span>au 2ᵈ tour 2027, contre {a.adversaire.court}</span></div>
        </div>}
        {a && <details className="apercu-camp-details">
          <summary>Soutiens, arbitres de la censure, entente, programme</summary>
          <ul className="apercu-camp-liste">
            <li><span aria-hidden="true">🏛️</span> {president ? 'Votre gouvernement' : 'Gouvernement'} : {liste(a.gouvernement.groupes)}{a.soutien.sieges ? ` ; soutien sans participer : ${liste(a.soutien.groupes)}` : ''}.</li>
            <li><span aria-hidden="true">⚖️</span> Il manque {a.manque} voix à la censure{a.basculeurs.length === 1 ? ` ; un seul groupe peut la faire basculer : ${liste(a.basculeurs)}` : a.basculeurs.length ? ` ; chacun de ces groupes peut la faire basculer : ${liste(a.basculeurs)}` : ''}.</li>
            <li><span aria-hidden="true">🗳️</span> Présidentielle : point de départ estimé d'après les sondages publiés, puis modulé par votre bilan (popularité, croissance, chômage).</li>
            {!president && <li><span aria-hidden="true">🤝</span> Entente avec l'Élysée (Emmanuel Macron) : {ENTENTE(c.entente)} ({c.entente}/100).</li>}
            {programme && <li><span aria-hidden="true">📜</span> Programme de référence : celui de {programme.nom}, avec un objectif « tenir vos engagements ».</li>}
          </ul>
          {!c.reel && <p className="tres-petit muet">L'Assemblée reste celle élue en 2024 ; seuls les soutiens changent. {a.coalition.arbitres}</p>}
        </details>}
      </div>
    </div>
  );
}
