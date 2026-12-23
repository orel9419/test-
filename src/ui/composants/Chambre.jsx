import React, { useMemo } from 'react';
import { positionsSieges } from './Hemicycle.jsx';

/** Décor de la salle selon le pays : velours des sièges, colonnes, drapeaux. */
const SALLES = {
  france: { siege: '#6b2534', sol: ['#3a1722', '#1c0d15'], colonne: '#d9c9a6', drapeaux: [['v', '#1f4fa3', '#ffffff', '#d5342f'], ['ue']] },
  allemagne: { siege: '#3d4a92', sol: ['#1d2547', '#0f1530'], colonne: '#aab4c6', drapeaux: [['h', '#1a1a1a', '#c9302c', '#e8b83a'], ['ue']] },
  etatsUnis: { siege: '#6a4a33', sol: ['#33241d', '#1a120f'], colonne: '#d6c8ae', drapeaux: [['us'], ['us']] },
};

function Drapeau({ x, y, motif, sens = 1 }) {
  const [genre, ...c] = motif;
  return (
    <g transform={`translate(${x} ${y}) scale(${sens} 1)`}>
      <path d="M0 0v-52" stroke="#cdb06a" strokeWidth="2.200" /><circle cy="-53" r="2.600" fill="#e7c879" />
      {genre === 'v' && c.map((k, i) => <path key={k} d={`M${1 + i * 5} ${-50 + i * 1.500}q3 12 0 ${34 - i * 2}h5q3-16 0-${32 - i * 1.500}Z`} fill={k} />)}
      {genre === 'h' && c.map((k, i) => <path key={k} d={`M1 ${-50 + i * 10}q8 4 16 1v10q-8 3-16-1Z`} fill={k} />)}
      {genre === 'ue' && <><path d="M1-50q8 4 16 1v30q-8 3-16-1Z" fill="#23429a" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={9 + 5 * Math.cos(i * Math.PI / 6)} cy={-34 + 6 * Math.sin(i * Math.PI / 6)} r=".9" fill="#ffd84a" />)}</>}
      {genre === 'us' && <><path d="M1-50q8 4 16 1v30q-8 3-16-1Z" fill="#f4f1ea" />{[0, 1, 2, 3].map((i) => <path key={i} d={`M1 ${-48 + i * 8}q8 4 16 1v3.600q-8 3-16-1Z`} fill="#c0322f" />)}<path d="M1-50q5 2.600 9 2v13q-4 1-9-1Z" fill="#2b3f8c" /></>}
    </g>
  );
}

/**
 * L'hémicycle vu des tribunes : un siège par élu, éteint au départ, qui
 * s'allume quand son groupe vote. `couleurs[id]` donne la couleur du groupe
 * (undefined : pas encore voté) ; un tableau de couleurs [ [couleur, nombre] ]
 * répartit les sièges d'un groupe divisé.
 */
export default function Chambre({ pays, groupes, couleurs, actif = null, sourdine = false, etiquette }) {
  const salle = SALLES[pays] ?? SALLES.france;
  const total = groupes.reduce((s, g) => s + g.sieges, 0);
  const pts = useMemo(() => positionsSieges(total), [total]);
  const rayon = total > 500 ? 6 : total > 300 ? 6.6 : total > 150 ? 8 : 10;
  let k = 0;
  return (
    <svg className={`chambre ${sourdine ? 'en-sourdine' : ''}`} viewBox="0 0 640 352" role="img" aria-label={etiquette}>
      <defs>
        <radialGradient id="sol-chambre" cx="50%" cy="92%" r="92%"><stop offset="0" stopColor={salle.sol[0]} /><stop offset="1" stopColor={salle.sol[1]} /></radialGradient>
        <radialGradient id="halo-chambre" cx="50%" cy="100%" r="80%"><stop offset="0" stopColor="#ffe9bd" stopOpacity=".34" /><stop offset="1" stopColor="#ffe9bd" stopOpacity="0" /></radialGradient>
      </defs>
      {/* Tribunes et colonnes du pourtour */}
      <path d="M8 312A312 312 0 0 1 632 312Z" fill={salle.sol[1]} />
      {Array.from({ length: 23 }, (_, i) => {
        const a = Math.PI * (0.02 + (0.96 * i) / 22);
        const c = Math.cos(a), n = Math.sin(a);
        return <path key={i} d={`M${320 + 290 * c} ${312 - 290 * n}L${320 + 309 * c} ${312 - 309 * n}`} stroke={salle.colonne} strokeWidth="7" strokeLinecap="round" opacity=".32" />;
      })}
      <path d="M14 312A306 306 0 0 1 626 312" fill="none" stroke={salle.colonne} strokeWidth="1.500" opacity=".4" />
      <path d="M32 312A288 288 0 0 1 608 312Z" fill="url(#sol-chambre)" /><path d="M32 312A288 288 0 0 1 608 312Z" fill="url(#halo-chambre)" />
      {groupes.map((g) => {
        const c = couleurs[g.id];
        const tranches = Array.isArray(c) ? c : [[c, g.sieges]];
        let reste = 0, t = -1;
        return (
          <g key={g.id} className={`banc ${c ? 'allume' : ''} ${actif === g.id ? 'actif' : ''}`}>
            {Array.from({ length: g.sieges }, (_, i) => {
              if (reste === 0) { t += 1; reste = tranches[t]?.[1] ?? 1e9; }
              reste -= 1;
              const p = pts[k++];
              if (!p) return null;
              return <rect key={i} x={p.x * 2 - rayon * 0.92} y={p.y * 2 + 2 - rayon * 0.8} width={rayon * 1.84} height={rayon * 1.6} rx={rayon * 0.55} transform={`rotate(${90 - (p.a * 180) / Math.PI} ${p.x * 2} ${p.y * 2 + 2})`} fill={tranches[t]?.[0] ?? salle.siege} style={{ transitionDelay: `${(i % 9) * 22}ms` }} />;
            })}
          </g>
        );
      })}
      {/* Perchoir et drapeaux */}
      <Drapeau x={262} y={322} motif={salle.drapeaux[0]} /><Drapeau x={378} y={322} motif={salle.drapeaux[1]} sens={-1} />
      <path d="M286 334v-26h68v26Z" fill="#7a5233" /><path d="M280 303h80v7h-80Z" fill="#a0713f" /><path d="M296 316h48v12h-48Z" fill="none" stroke="#c99a5c" strokeWidth="1.500" />
      <circle cx="320" cy="287" r="7" fill="#f0c9a4" /><path d="M306 304c0-10 6-13 14-13s14 3 14 13Z" fill="#20283a" />
      <path d="M262 334h116l10 12H252Z" fill="#5b3a24" />
    </svg>
  );
}
