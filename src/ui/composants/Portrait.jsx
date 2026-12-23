import React, { useId } from 'react';

/**
 * Portraits des conseillers : dessins vectoriels originaux, composés à partir
 * de paramètres (peau, coiffure, tenue, lunettes…). Personnages fictifs, qui
 * ne représentent aucune personne réelle. Ils clignent des yeux et changent
 * d'expression selon l'humeur (sourire, neutre, inquiet).
 */
const PEAUX = {
  1: ['#f7d6c1', '#e2ae92', '#d98f7c'], 2: ['#eec3a3', '#d39c78', '#c97f66'], 3: ['#d6a27b', '#b47d58', '#b06a4f'],
  4: ['#b88058', '#94603f', '#94513a'], 5: ['#80523a', '#603a28', '#6d3529'],
};
const CHEVEUX = {
  argent: ['#c3c6ce', '#969ba7'], noir: ['#2d262b', '#141013'], brun: ['#4d3528', '#2f1f17'],
  chatain: ['#80573a', '#593a25'], roux: ['#bd5a2e', '#8c3d1b'], blond: ['#dcb871', '#b08c47'],
};

/** Masse de cheveux derrière la tête. */
function ArriereCheveux({ style, c, o }) {
  if (style === 'carre') return <path d="M57 122C49 70 64 33 100 33s51 37 43 89c-5 8-15 7-18-1l2-40H73l2 40c-3 8-13 9-18 1Z" fill={c} />;
  if (style === 'long') return <path d="M50 164C46 104 46 32 100 31s54 73 50 133c-8 8-20 6-25-4l4-76H71l4 76c-5 10-17 12-25 4Z" fill={c} />;
  if (style === 'chignon') return <><circle cx="100" cy="28" r="15" fill={c} /><path d="M89 27c4-7 17-8 22-1" fill="none" stroke={o} strokeWidth="2" strokeLinecap="round" /></>;
  if (style === 'tresses') return (
    <g fill={c}>
      <path d="M60 104C52 62 66 34 100 34s48 28 40 70Z" />
      {[0, 1, 2, 3, 4, 5].map((k) => <g key={k}><ellipse cx={61 - k * 1.6} cy={98 + k * 12} rx="8.5" ry="7.6" /><ellipse cx={139 + k * 1.6} cy={98 + k * 12} rx="8.5" ry="7.6" /></g>)}
      <g stroke={o} strokeWidth="1.6">{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${54 - k * 1.6} ${104 + k * 12}h12M${134 + k * 1.6} ${104 + k * 12}h12`} />)}</g>
      <circle cx="53" cy="170" r="4" fill="#e7b84a" /><circle cx="147" cy="170" r="4" fill="#e7b84a" />
    </g>
  );
  return null;
}

/** Cheveux devant le visage : frange, raie, boucles. */
function AvantCheveux({ style, c, o }) {
  switch (style) {
    case 'court': return <><path d="M65 84c-6-38 12-55 40-54 27 1 38 21 31 55-2-12-6-20-13-25-15 5-34 4-46 1-7 5-10 13-12 23Z" fill={c} /><path d="M80 44c10-7 26-8 37-2" fill="none" stroke={o} strokeWidth="2" strokeLinecap="round" opacity=".6" /></>;
    case 'ras': return <path d="M66 80c-2-27 14-42 34-42s36 15 34 42c-3-15-9-23-15-25-12-4-26-4-38 0-6 2-12 10-15 25Z" fill={c} opacity=".94" />;
    case 'degarni': return <><path d="M66 94c-8-13-6-31 5-39 1 10-1 20 0 30-1 4-3 6-5 9ZM134 94c8-13 6-31-5-39-1 10 1 20 0 30 1 4 3 6 5 9Z" fill={c} /><path d="M80 46c12-6 28-6 40 0" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" opacity=".5" /></>;
    case 'boucle': return <g fill={c}>{[[68, 72, 9], [67, 60, 10], [74, 48, 11], [86, 40, 12], [100, 37, 12], [114, 40, 12], [126, 48, 11], [133, 60, 10], [132, 72, 9], [84, 52, 9], [98, 49, 9], [112, 51, 9], [122, 58, 7], [77, 59, 7]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}<path d="M84 41c4-3 8-3 11 0M106 42c4-3 9-2 11 1M73 57c2-4 6-6 9-5" fill="none" stroke={o} strokeWidth="1.8" strokeLinecap="round" opacity=".6" /></g>;
    case 'carre': return <><path d="M66 86c-1-29 14-43 38-42 21 1 31 16 30 42-6-9-20-17-39-22-7 9-19 13-29 22Z" fill={c} /><path d="M95 64c4-6 6-11 7-18" fill="none" stroke={o} strokeWidth="1.8" strokeLinecap="round" opacity=".6" /></>;
    case 'court_f': return <><path d="M64 94c-7-39 11-62 42-61 27 1 38 24 31 61-2-13-6-21-14-29-15 6-32 4-44-1-8 7-12 16-15 30Z" fill={c} /><path d="M79 62c12-3 24-10 30-20" fill="none" stroke={o} strokeWidth="2" strokeLinecap="round" opacity=".55" /></>;
    case 'long': return <><path d="M65 96c-4-36 12-55 37-54-3 14-10 22-20 29-8 6-14 14-17 25ZM100 42c25-2 40 17 35 54-3-11-8-18-16-24-9-7-16-16-19-30Z" fill={c} /><path d="M100 44c-4 12-11 19-20 25M103 45c4 11 10 18 18 24" fill="none" stroke={o} strokeWidth="1.6" strokeLinecap="round" opacity=".5" /></>;
    case 'chignon': return <><path d="M65 88c-3-34 13-51 35-51s38 17 35 51c-4-20-15-33-35-34-20 1-31 14-35 34Z" fill={c} /><path d="M78 52c6-7 13-11 22-13M122 52c-6-7-13-11-22-13" fill="none" stroke={o} strokeWidth="1.6" strokeLinecap="round" opacity=".5" /></>;
    case 'tresses': return <><path d="M65 88c-3-34 13-52 35-52s38 18 35 52c-4-18-15-31-35-32-20 1-31 14-35 32Z" fill={c} /><path d="M100 36v19M88 39l-4 19M112 39l4 19M77 46l-6 18M123 46l6 18" fill="none" stroke={o} strokeWidth="1.8" strokeLinecap="round" /></>;
    default: return null;
  }
}

function Tenue({ p, peau, ombre }) {
  const accent = p.accent ?? '#ffffff';
  return (
    <>
      <path d="M85 116v28c0 12 30 12 30 0v-28Z" fill={ombre} />
      <path d="M22 200c1-36 30-49 62-55l16 14 16-14c32 6 61 19 62 55Z" fill={p.tenue} />
      {p.haut === 'cravate' && <><path d="M83 144l17 34 17-34c-6 9-28 9-34 0Z" fill="#fbfcfd" /><path d="M95 160h10l2 8-7 5-7-5Z" fill={accent} /><path d="M95 171l5-3 5 3 4 29H91Z" fill={accent} /></>}
      {p.haut === 'ouvert' && <><path d="M82 144l18 46 18-46c-7 8-29 8-36 0Z" fill={accent} /><path d="M88 148l12 24 12-24c-5 5-19 5-24 0Z" fill={peau} /></>}
      {p.haut === 'chemisier' && <><path d="M82 144l18 48 18-48c-7 8-29 8-36 0Z" fill="#fdfbf7" /><path d="M89 148l11 19 11-19c-5 4-17 4-22 0Z" fill={peau} /></>}
      {p.haut === 'col' && <path d="M83 134c0-5 34-5 34 0l3 14c-4 14-36 14-40 0Z" fill={accent} />}
      {/* Revers de la veste */}
      <path d="M83 145c-6 5-11 10-14 17l27 38 4-22c-7-11-13-22-17-33ZM117 145c6 5 11 10 14 17l-27 38-4-22c7-11 13-22 17-33Z" fill={p.tenue} />
      <path d="M83 145c-6 5-11 10-14 17l27 38M117 145c6 5 11 10 14 17l-27 38" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth="1.6" strokeLinejoin="round" />
    </>
  );
}

const BOUCHES = {
  sourire: <><path d="M87 113c5 10 21 10 26 0-8 3-18 3-26 0Z" fill="#fff" /><path d="M87 113c5 10 21 10 26 0" /></>,
  neutre: <path d="M89 115c6 4 16 4 22 0" />,
  inquiet: <path d="M90 118c5-5 15-5 20 0" />,
};
const SOURCILS = {
  sourire: ['M76 76c5-6 13-7 19-3', 'M124 76c-5-6-13-7-19-3'],
  neutre: ['M77 76c5-4 12-5 18-2', 'M123 76c-5-4-12-5-18-2'],
  inquiet: ['M77 79c5-3 11-6 17-8', 'M123 79c-5-3-11-6-17-8'],
};

/** Portrait d'un conseiller. `humeur` : 'sourire' | 'neutre' | 'inquiet'. */
export default function Portrait({ personne, humeur = 'neutre', taille = 64, decoratif = true, className = '' }) {
  const id = useId().replace(/:/g, '');
  const p = personne?.portrait ?? {};
  const [peau, ombre, levre] = PEAUX[p.peau] ?? PEAUX[1];
  const [c, o] = CHEVEUX[p.teinte] ?? CHEVEUX.brun;
  const sourcils = SOURCILS[humeur] ?? SOURCILS.neutre;
  const fonce = p.peau >= 4;
  return (
    <svg className={`portrait ${className}`} viewBox="0 0 200 200" width={taille} height={taille} role={decoratif ? undefined : 'img'} aria-hidden={decoratif || undefined} aria-label={decoratif ? undefined : personne?.nom}>
      <defs>
        <linearGradient id={`f-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.fond?.[0] ?? '#dfe6ef'} /><stop offset="1" stopColor={p.fond?.[1] ?? '#b3c2d6'} /></linearGradient>
        <clipPath id={`c-${id}`}><circle cx="100" cy="100" r="98" /></clipPath>
      </defs>
      <g clipPath={`url(#c-${id})`}>
        <rect width="200" height="200" fill={`url(#f-${id})`} />
        <circle cx="152" cy="42" r="58" fill="#fff" opacity=".16" />
        <ArriereCheveux style={p.cheveux} c={c} o={o} />
        <Tenue p={p} peau={peau} ombre={ombre} />
        <ellipse cx="66.5" cy="91" rx="6" ry="9.5" fill={ombre} /><ellipse cx="133.5" cy="91" rx="6" ry="9.5" fill={ombre} />
        {p.boucles && <><circle cx="65" cy="104" r="3.6" fill={p.boucles} /><circle cx="135" cy="104" r="3.6" fill={p.boucles} /></>}
        <path d="M67 82c0-29 14-41 33-41s33 12 33 41c0 27-15 49-33 49S67 109 67 82Z" fill={peau} />
        <ellipse cx="79" cy="103" rx="7.5" ry="5" fill={levre} opacity={fonce ? 0.25 : 0.2} /><ellipse cx="121" cy="103" rx="7.5" ry="5" fill={levre} opacity={fonce ? 0.25 : 0.2} />
        {p.barbe === 'courte' && <path d="M68 90c-1 28 15 43 32 43s33-15 32-43c-2 13-8 19-17 17-8-4-22-4-30 0-9 2-15-4-17-17Z" fill={c} opacity=".78" />}
        {p.barbe === 'pleine' && <path d="M67 86c-3 37 14 57 33 57s36-20 33-57c-1 17-8 23-18 20-8-4-22-4-30 0-10 3-17-3-18-20Z" fill={c} />}
        {/* Regard */}
        {[86, 114].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="89" rx="6.6" ry="5" fill="#fff" />
            <circle cx={x} cy="89.3" r="3.5" fill={p.yeux ?? '#4a3b2a'} /><circle cx={x} cy="89.3" r="1.7" fill="#15100e" /><circle cx={x + 1.3} cy="87.8" r="1" fill="#fff" />
            <path d={`M${x - 7} 87.5c3-5 11-5 14 0`} fill="none" stroke={o} strokeWidth="1.9" strokeLinecap="round" />
            <ellipse className="paupiere" cx={x} cy="89" rx="7" ry="5.5" fill={peau} />
          </g>
        ))}
        <g fill="none" stroke={p.teinte === 'argent' ? o : c} strokeWidth="3.2" strokeLinecap="round"><path d={sourcils[0]} /><path d={sourcils[1]} /></g>
        <path d="M101 90c-1 7-5 11-4 14 1 2 5 3 8 1" fill="none" stroke={ombre} strokeWidth="2.2" strokeLinecap="round" />
        {p.age >= 1 && <path d="M75 98c2 2 5 3 8 3M125 98c-2 2-5 3-8 3" fill="none" stroke={ombre} strokeWidth="1.3" strokeLinecap="round" opacity=".7" />}
        {p.age >= 2 && <path d="M83 106c-2 3-3 6-3 9M117 106c2 3 3 6 3 9M88 60c7-2 17-2 24 0" fill="none" stroke={ombre} strokeWidth="1.3" strokeLinecap="round" opacity=".7" />}
        {(p.barbe === 'courte' || p.barbe === 'pleine' || p.barbe === 'moustache') && <path d="M86 111c4-6 11-6 14-3 3-3 10-3 14 3-5 1-10 1-14-1-4 2-9 2-14 1Z" fill={c} />}
        <g fill="none" stroke={fonce ? '#4a2018' : levre} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" transform={p.barbe ? 'translate(0 2)' : undefined}>{BOUCHES[humeur] ?? BOUCHES.neutre}</g>
        <AvantCheveux style={p.cheveux} c={c} o={o} />
        {p.lunettes === 'rondes' && <g fill="rgba(255,255,255,.14)" stroke="#2b2b30" strokeWidth="2.2"><circle cx="86" cy="89.5" r="11" /><circle cx="114" cy="89.5" r="11" /><path d="M97 88c2-2 4-2 6 0M75 87l-8-2M125 87l8-2" fill="none" /></g>}
        {p.lunettes === 'fines' && <g fill="rgba(255,255,255,.14)" stroke="#5b3a2e" strokeWidth="1.9"><rect x="75" y="82" width="22" height="14.5" rx="6" /><rect x="103" y="82" width="22" height="14.5" rx="6" /><path d="M97 88c2-2 4-2 6 0M75 87l-8-2M125 87l8-2" fill="none" /></g>}
      </g>
    </svg>
  );
}
