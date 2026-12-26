import React from 'react';
import { soliditePouvoir, partiAdverse } from '../../engine/index.js';
import { nombre, pct } from '../format.js';
import { dureeTrimestres, nomPeriode, trimestresCouverts } from '../../engine/calendrier.js';
import { enumeration } from '../../engine/accord.js';
import { nomAllies } from '../../engine/coalition.js';

const ALLIES = { SPD: 'le SPD', GRUENE: 'les Verts' };

/** Bundestag : ce que vaut la part de sièges affichée. */
function noteCoalition({ partis, part, devant }) {
  if (devant) return `des sièges, mais ${ALLIES[devant]} vous ${devant === 'SPD' ? 'devance' : 'devancent'}`;
  return `des sièges${part > 50 ? '' : ' au mieux'}, avec ${enumeration(partis.slice(1).map((p) => ALLIES[p]))}`;
}

/**
 * Les quatre cadrans du pouvoir : solidité, popularité, prochaine élection
 * décisive et Parlement. Chacun mène à l'onglet où l'on peut agir.
 */
const polaire = (r, angle) => [60 + r * Math.cos(angle), 58 + r * Math.sin(angle)];
const arc = (r, de, a) => { const [x1, y1] = polaire(r, Math.PI * (1 + de)), [x2, y2] = polaire(r, Math.PI * (1 + a)); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };

function Compteur({ score }) {
  return (
    <svg viewBox="0 0 120 66" className="compteur-solidite" aria-hidden="true">
      <path d={arc(48, 0, 0.29)} className="arc critique" /><path d={arc(48, 0.31, 0.59)} className="arc attention" /><path d={arc(48, 0.61, 1)} className="arc bon" />
      <g className="aiguille" style={{ transform: `rotate(${(score / 100) * 180 - 90}deg)` }}><path d="M56.800 58 60 18l3.200 40Z" /><circle cx="60" cy="58" r="6" /></g>
    </svg>
  );
}

/** Courbe de popularité, sur les douze derniers trimestres. */
function Courbe({ valeurs }) {
  const v = valeurs.slice(-12);
  if (v.length < 2) return null;
  const min = Math.min(...v) - 1, max = Math.max(...v) + 1;
  const pts = v.map((y, i) => [2 + (i / (v.length - 1)) * 106, 30 - ((y - min) / (max - min)) * 26]);
  return (
    <svg viewBox="0 0 112 34" className="courbe-popularite" aria-hidden="true">
      <path className="aire" d={`M${pts[0][0]} 34${pts.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join('')}L108 34Z`} /><polyline points={pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} />
      <circle cx={pts.at(-1)[0]} cy={pts.at(-1)[1]} r="3" />
    </svg>
  );
}

/** Barre avec un repère à franchir (la moitié des voix, la majorité des sièges). */
function Barre({ part, repere, bon, legende }) {
  return (
    <span className="cadran-barre" aria-hidden="true"><span className={bon ? 'bon' : 'mauvais'} style={{ width: `${Math.min(100, Math.max(0, part * 100))}%` }} /><i style={{ left: `${repere * 100}%` }} /><em style={{ left: `${repere * 100}%` }}>{legende}</em></span>
  );
}

function Cadran({ titre, onClick, children, classe = '' }) {
  return <button type="button" className={`cadran ${classe}`} onClick={onClick}><span className="cadran-titre">{titre}</span>{children}</button>;
}

export default function SoliditePouvoir({ partie, allerA }) {
  const s = soliditePouvoir(partie);
  const e = s.election;
  // Bundestag : la part des sièges de l'alliance qui garderait la chancellerie ; ailleurs, la part des voix du camp
  const part = e?.coalition?.part ?? e?.projection;
  const pol = partie.politique;
  const quand = e && (e.dans < trimestresCouverts(partie).length ? `ce ${nomPeriode(partie)}` : `dans ${dureeTrimestres(e.dans)}`);
  const nomElection = e?.nom.replace(/\s*[(,].*$/, '').replace(/^Élections? (de |d')?/, '').replace(/^./, (c) => c.toUpperCase());
  const parlement = partie.pays === 'france' ? { valeur: `${pol.siegesCenseurs ?? 0} voix`, texte: 'prêtes à vous censurer', part: (pol.siegesCenseurs ?? 0) / (pol.majorite * 1.35), repere: 1 / 1.35, legende: `${pol.majorite} : chute`, bon: (pol.siegesCenseurs ?? 0) < pol.majorite - 40 }
    : pol.coalition ? { valeur: `${nombre(pol.coalition.satisfaction, 0)}/100`, texte: `satisfaction ${nomAllies(partie, 'du')}`, part: pol.coalition.satisfaction / 100, repere: 0.2, legende: '20 : rupture', bon: pol.coalition.satisfaction >= 35 }
      : { valeur: pol.gouvernementDivise ? 'Divisé' : 'Majorité', texte: pol.gouvernementDivise ? `il faut l'accord des ${partiAdverse(partie).pluriel}` : 'votre camp contrôle le Congrès', part: null };
  return (
    <div className="cadrans">
      <Cadran titre="Solidité du pouvoir" classe={s.classe} onClick={() => allerA?.('communication')}>
        <Compteur score={s.score} />
        <span className="cadran-valeur chiffres">{s.score}<small>/100</small></span>
        <span className="cadran-note">{s.icone} {s.libelle}</span>
      </Cadran>
      <Cadran titre="Popularité" onClick={() => allerA?.('opinion')}>
        <span className="cadran-valeur chiffres">{pct(s.popularite, 0)}</span>
        <Courbe valeurs={partie.historique.map((x) => x.popularite)} />
        {partie.historique.length >= 2
          ? <span className={`cadran-note ${s.variation > 0.05 ? 'positif' : s.variation < -0.05 ? 'negatif' : ''}`}>{s.variation > 0.05 ? '▲ +' : s.variation < -0.05 ? '▼ −' : '= '}{nombre(Math.abs(s.variation), 1)} pt ce dernier {nomPeriode(partie)}</span>
          : <span className="cadran-note">au départ du mandat</span>}
      </Cadran>
      {e && (
        <Cadran titre={`${nomElection} ${quand}`} onClick={() => allerA?.('opinion')}>
          <span className="cadran-valeur chiffres">{pct(part, 1)}</span>
          <Barre part={(part - 30) / 40} repere={0.5} bon={part > 50 && !e.coalition?.devant} legende="50 %" />
          {e.coalition
            ? <span className={`cadran-note ${part > 50 && !e.coalition.devant ? 'positif' : 'negatif'}`}>{noteCoalition(e.coalition)}</span>
            : <span className={`cadran-note ${e.marge >= 0 ? 'positif' : 'negatif'}`}>{e.marge >= 0 ? `${nombre(e.marge, 1)} pt d'avance` : `${nombre(-e.marge, 1)} pt de retard`}</span>}
        </Cadran>
      )}
      <Cadran titre={partie.pays === 'etatsUnis' ? 'Congrès' : partie.pays === 'allemagne' ? 'Coalition' : 'Assemblée nationale'} onClick={() => allerA?.('parlement')}>
        <span className="cadran-valeur chiffres">{parlement.valeur}</span>
        {parlement.part !== null && <Barre part={parlement.part} repere={parlement.repere} bon={parlement.bon} legende={parlement.legende} />}
        <span className="cadran-note">{parlement.texte}</span>
      </Cadran>
    </div>
  );
}
