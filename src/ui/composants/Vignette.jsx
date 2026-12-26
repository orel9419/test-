import React, { useId } from 'react';

/**
 * Vignettes des dossiers : petites scènes vectorielles originales (sommet,
 * usine, port, tempête, manifestation…) affichées en bandeau. Le choix de la
 * scène se fait d'après l'identifiant de l'événement, sinon d'après le domaine
 * du conseiller qui le présente.
 */
const Ciel = ({ id, haut, bas }) => <><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={haut} /><stop offset="1" stopColor={bas} /></linearGradient></defs><rect width="480" height="140" fill={`url(#${id})`} /></>;
const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const Mer = ({ y = 104, c1 = '#2b5f86', c2 = '#1f4a6d', c3 = '#17395a' }) => (
  <>
    <rect y={y} width="480" height={140 - y} fill={c1} />
    <path className="v-vague" d={`M-40 ${y + 10}${suite(14, () => 'q10-7 20 0t20 0').join('')}V140H-40Z`} fill={c2} />
    <path className="v-vague lente" d={`M-40 ${y + 22}${suite(14, () => 'q10-6 20 0t20 0').join('')}V140H-40Z`} fill={c3} />
  </>
);
const Nuage = ({ x, y, e = 1, o = 0.7, c = '#fff' }) => <g transform={`translate(${x} ${y}) scale(${e})`} fill={c} opacity={o}><ellipse cx="0" cy="0" rx="26" ry="9" /><ellipse cx="-10" cy="-6" rx="12" ry="9" /><ellipse cx="8" cy="-9" rx="15" ry="11" /></g>;
const Toits = ({ y = 100, c = '#33405a', c2 = '#f5d58a', nuit = true }) => (
  <g>
    <path d={`M0 140V${y}h22v-14h26v14h14v-30h22v30h18v-20l14-10 14 10v20h12v-40h20v40h16v-24h30v24h10v-34h24v34h18v-16l16-10 16 10v16h12v-28h26v28h14v-42h20v42h20v-22h28v22h16v-32h22v32h20v40Z`} fill={c} />
    {nuit && suite(34, (i) => <rect key={i} x={8 + (i * 53) % 466} y={y + 5 + (i * 17) % 26} width="3" height="4.500" fill={c2} opacity={0.35 + (i % 4) * 0.18} />)}
  </g>
);
const Silhouette = ({ x, y, e = 1, c = '#1c2536' }) => <g transform={`translate(${x} ${y}) scale(${e})`} fill={c}><circle cx="0" cy="-15" r="5" /><path d="M-9 0v-3c0-5 4-7 9-7s9 2 9 7v3Z" /></g>;

/** Petit drapeau au sommet du fronton (bandes verticales en France, horizontales ailleurs). */
const DRAPEAUX = { france: ['#1f4fa3', '#ffffff', '#d5342f'], allemagne: ['#1a1a1a', '#c9302c', '#e8b83a'], etatsUnis: ['#2b3f8c', '#ffffff', '#c0322f'] };

const SCENES = {
  sommet: (id) => <>
    <Ciel id={id} haut="#28366b" bas="#a58fc7" />
    <circle cx="396" cy="40" r="60" fill="#fff" opacity=".07" /><circle cx="396" cy="40" r="34" fill="#fff" opacity=".08" />
    {[['#1f4fa3', '#fff', '#d5342f'], ['#1a1a1a', '#c9302c', '#e8b83a'], ['#1c8a4c', '#fff', '#cf2f36'], ['#23429a', '#23429a', '#23429a'], ['#c9302c', '#e8b83a', '#c9302c'], ['#2a5caa', '#e8c53a', '#2a5caa'], ['#fff', '#d5342f', '#fff'], ['#1f4fa3', '#fff', '#1f4fa3']].map((d, i) => (
      <g key={i} transform={`translate(${46 + i * 55} 26)`}><path d="M0 0v88" stroke="#e8e3d6" strokeWidth="2.500" /><circle cy="-1" r="3" fill="#e7c25c" />{d.map((c, k) => <path key={k} d={`M1 ${2 + k * 9}c10-4 18 4 32 0v9c-14 4-22-4-32 0Z`} fill={c} />)}{i === 3 && suite(8, (k) => <circle key={k} cx={17 + 8 * Math.cos(k * Math.PI / 4)} cy={15 + 8 * Math.sin(k * Math.PI / 4)} r="1.200" fill="#ffd84a" />)}</g>
    ))}
    <path d="M0 116c80-16 400-16 480 0v24H0Z" fill="#1d2747" /><path d="M40 122c70-10 330-10 400 0l-14 18H54Z" fill="#6d4b32" /><path d="M40 122c70-10 330-10 400 0" fill="none" stroke="#a87a52" strokeWidth="2" />
    {suite(7, (i) => <Silhouette key={i} x={78 + i * 54} y={121 - Math.sin((i + 0.5) / 7 * Math.PI) * 5} c="#141b33" />)}
  </>,
  usine: (id) => <>
    <Ciel id={id} haut="#f2a65a" bas="#fbe3c0" />
    <circle cx="92" cy="76" r="26" fill="#fff3d6" opacity=".9" />
    <g className="v-fumee"><Nuage x={300} y={26} e={1.1} o={0.55} /><Nuage x={352} y={18} e={0.9} o={0.45} /></g>
    <path d="M0 140v-26h480v26Z" fill="#7b4a33" />
    <path d="M150 116V76l26-16v16l26-16v16l26-16v16l26-16v56Z" fill="#4a3a45" /><path d="M262 116V48h14v68ZM290 116V40h14v76Z" fill="#5d4853" /><path d="M262 58h14v7h-14ZM290 52h14v7h-14Z" fill="#d9d2cf" />
    <path d="M318 116V82h86v34Z" fill="#3a2f3a" />{suite(6, (i) => <rect key={i} x={326 + i * 13} y="90" width="8" height="10" fill="#ffcf70" opacity={0.5 + (i % 3) * 0.2} />)}
    {suite(5, (i) => <rect key={i} x={160 + i * 20} y="92" width="11" height="8" fill="#ffcf70" opacity={0.5 + (i % 2) * 0.35} />)}
    <g stroke="#3f3140" strokeWidth="3" fill="none"><path d="M432 116V34M408 40h62M432 34l-20 6M432 34l30 6" /><path d="M462 40v22" strokeWidth="1.500" /></g><rect x="456" y="62" width="12" height="8" fill="#c0552e" />
  </>,
  energie: (id) => <>
    <Ciel id={id} haut="#f0b27a" bas="#fde8c9" />
    <circle cx="376" cy="70" r="30" fill="#fff" opacity=".85" /><Nuage x={120} y={34} o={0.6} /><Nuage x={214} y={22} e={0.7} o={0.5} />
    <Mer y={102} c1="#2d7a86" c2="#22616f" c3="#184a58" />
    <g transform="translate(120 68)"><path d="M0 28h196l-14 22H16Z" fill="#8d2f2a" /><path d="M0 28h196l-4 7H4Z" fill="#23303c" /><path d="M150 28V6h30v22Z" fill="#f4f1ea" /><path d="M156 11h18v4h-18Z" fill="#3a5162" /><path d="M160 6v-12h7V6Z" fill="#c9692e" />{suite(4, (i) => <path key={i} d={`M${20 + i * 31} 28v-5c0-12 24-12 24 0v5Z`} fill="#dfe6e6" />)}<path d="M14 20h134" stroke="#6d7e86" strokeWidth="2" /></g>
    <g stroke="#3b3a44" strokeWidth="2.500" fill="none"><path d="M420 110l12-66 12 66M425 84h14M422 98h20" /></g><path className="v-flamme" d="M432 44c-7-9 4-12 0-22 9 6 9 16 0 22Z" fill="#f26a2e" />
  </>,
  nucleaire: (id) => <>
    <Ciel id={id} haut="#7fb2d9" bas="#dcecf5" />
    <g className="v-fumee"><Nuage x={150} y={26} e={1.500} o={0.9} /><Nuage x={236} y={18} e={1.300} o={0.8} /><Nuage x={196} y={12} e={1} o={0.6} /></g>
    <path d="M0 112c70-14 150-6 240-8s170-10 240 2v34H0Z" fill="#6f9a5e" /><path d="M0 126c100-10 300-10 480 0v14H0Z" fill="#567f49" />
    {[128, 214].map((x) => <g key={x}><path d={`M${x} 116c10-26 10-44 6-74h38c-4 30-4 48 6 74Z`} fill="#eef1f3" /><path d={`M${x + 28} 42h16c-4 30-4 48 6 74h-18c-2-26-6-48-4-74Z`} fill="#cfd6dc" /><ellipse cx={x + 25} cy="42" rx="19" ry="4" fill="#b7c1c9" /></g>)}
    <path d="M312 116V84c0-24 44-24 44 0v32Z" fill="#dfe4e8" /><path d="M334 66c14 0 22 8 22 18v32h-16V84c0-8-2-14-6-18Z" fill="#c2cbd2" /><path d="M356 116V92h52v24Z" fill="#a9b6c0" />
    <g stroke="#55636e" strokeWidth="1.800" fill="none"><path d="M438 118l8-58 8 58M436 74h20M439 88h14M446 60v-6M456 74q12 8 24 6M436 74q-14 10-28 8" /></g>
  </>,
  tempete: (id) => <>
    <Ciel id={id} haut="#2d3a4d" bas="#7c8da0" />
    <Nuage x={110} y={26} e={2.200} o={0.8} c="#4a586b" /><Nuage x={260} y={20} e={2.600} o={0.85} c="#3f4c5e" /><Nuage x={400} y={30} e={2} o={0.8} c="#4a586b" />
    <path className="v-eclair" d="M300 34l-16 28h12l-10 26 26-34h-13l12-20Z" fill="#ffe27a" />
    <g className="v-pluie" stroke="#c9d8e6" strokeWidth="1.500" opacity=".6">{suite(46, (i) => <path key={i} d={`M${(i * 47) % 490} ${38 + (i * 29) % 70}l-5 14`} />)}</g>
    <g><path d="M70 112V84l20-14 20 14v28Z" fill="#d8c4a4" /><path d="M64 86l26-19 26 19" fill="none" stroke="#7b3f30" strokeWidth="6" /><path d="M170 112V78l24-16 24 16v34Z" fill="#c9b08a" /><path d="M163 81l31-22 31 22" fill="none" stroke="#8b4a38" strokeWidth="6" /><path d="M366 112V86l18-13 18 13v26Z" fill="#d8c4a4" /><path d="M360 88l24-18 24 18" fill="none" stroke="#7b3f30" strokeWidth="6" /></g>
    <Mer y={102} c1="#6a5f49" c2="#584f3e" c3="#463f33" />
  </>,
  canicule: (id) => <>
    <Ciel id={id} haut="#ef7a3a" bas="#fbd38a" />
    <g className="v-soleil"><circle cx="360" cy="50" r="46" fill="#fff" opacity=".16" /><circle cx="360" cy="50" r="30" fill="#fff4cf" /></g>
    <path d="M0 104c90-14 180-2 270-8s150-10 210-2v46H0Z" fill="#c98a45" /><path d="M0 118c120-10 360-8 480 0v22H0Z" fill="#a86c33" />
    <g stroke="#7a4a22" strokeWidth="1.600" fill="none"><path d="M40 140l14-14 26 4 12-12M150 140l10-16 30 2 18-10 22 8M270 140l-6-14 24-10 30 8 14-10M370 140l12-18 28 2 16-10 30 6M92 118l20 10 38-4M316 124l20 16M208 116l-8-8M426 114l6-10" /></g>
    <g stroke="#5a3a22" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M110 118c4-18 0-30 2-44M112 92l-18-16M112 84l20-18M94 76l-10 0M132 66l2-12" /></g>
  </>,
  champs: (id) => <>
    <Ciel id={id} haut="#8cc4e8" bas="#e8f4f2" />
    <circle cx="72" cy="34" r="16" fill="#ffe9a3" /><Nuage x={200} y={30} o={0.85} /><Nuage x={356} y={22} e={1.200} o={0.8} />
    <path d="M0 88c80-18 160-14 240-4s170 0 240-10v66H0Z" fill="#9cbf63" /><path d="M0 108c120-16 240-6 480-14v46H0Z" fill="#d7b659" /><g stroke="#b8953c" strokeWidth="1.800" fill="none">{suite(9, (i) => <path key={i} d={`M${240 + (i - 4) * 10} 100L${(i - 4) * 78 + 240} 140`} />)}</g>
    <g transform="translate(286 66)"><rect x="0" y="16" width="46" height="18" rx="3" fill="#c23b2b" /><path d="M8 16V-2h24l6 18Z" fill="#8a2a20" /><path d="M12 2h16l4 12H12Z" fill="#cfe5ee" /><circle cx="10" cy="36" r="15" fill="#2b2b30" /><circle cx="10" cy="36" r="6" fill="#d9b13b" /><circle cx="44" cy="42" r="9" fill="#2b2b30" /><circle cx="44" cy="42" r="3.500" fill="#d9b13b" /><path d="M40 16V4" stroke="#333" strokeWidth="3" /></g>
    {[[96, 106], [138, 112], [420, 108]].map(([x, y]) => <g key={x}><ellipse cx={x} cy={y} rx="16" ry="13" fill="#e6c868" /><ellipse cx={x + 3} cy={y} rx="9" ry="8" fill="none" stroke="#b8953c" strokeWidth="1.800" /></g>)}
  </>,
  rue: (id) => <>
    <Ciel id={id} haut="#b7c3d6" bas="#eef0f2" />
    <Toits y={76} c="#93a0b5" nuit={false} />
    {suite(18, (i) => <Silhouette key={i} x={14 + i * 27} y={122 - (i % 3) * 3} e={1.350} c={['#3d4a63', '#56637c', '#2f3a50'][i % 3]} />)}
    {[[58, '#d9483b', 'STOP'], [148, '#f3f3ef', '…'], [236, '#e8a92c', 'NON'], [330, '#f3f3ef', '!'], [418, '#2f7fc4', 'JUSTE']].map(([x, c, t], i) => <g key={x} className="v-pancarte" style={{ animationDelay: `${i * 0.35}s` }}><path d={`M${x} 104V62`} stroke="#6b4b32" strokeWidth="3" /><rect x={x - 27} y="38" width="54" height="27" rx="3" fill={c} stroke="rgba(0,0,0,.18)" /><text x={x} y="56.500" textAnchor="middle" fontSize="13" fontWeight="800" fill={c === '#f3f3ef' ? '#2b2b30' : '#fff'} fontFamily="system-ui, sans-serif">{t}</text></g>)}
    <path d="M0 126h480v14H0Z" fill="#2b3650" />{suite(15, (i) => <Silhouette key={i} x={-2 + i * 35} y={142} e={1.800} c={['#1f2839', '#2b3650'][i % 2]} />)}
  </>,
  hopital: (id) => <>
    <Ciel id={id} haut="#9ad0dd" bas="#e9f6f6" />
    <Nuage x={80} y={30} o={0.8} /><Nuage x={410} y={26} o={0.8} />
    <rect y="116" width="480" height="24" fill="#8a97a3" /><path d="M0 128h480" stroke="#fff" strokeWidth="2" strokeDasharray="18 14" opacity=".7" />
    <path d="M150 116V46h170v70Z" fill="#fdfefe" /><path d="M120 116V70h30v46ZM320 116V70h34v46Z" fill="#e2ecef" />{suite(3, (l) => suite(7, (i) => <rect key={`${l}${i}`} x={160 + i * 22} y={56 + l * 18} width="13" height="10" fill={(i + l) % 4 ? '#a9cbd8' : '#ffd987'} />))}
    <rect x="218" y="30" width="34" height="34" rx="5" fill="#d8413a" /><path d="M235 37v20M225 47h20" stroke="#fff" strokeWidth="6" />
    <path d="M222 116v-14h26v14Z" fill="#7fa9b8" />
    <g transform="translate(360 92)"><path d="M0 26V4h46l16 12v10Z" fill="#fff" /><path d="M46 7h4l9 9H46Z" fill="#9cc6d6" /><path d="M0 14h62" stroke="#d8413a" strokeWidth="4" /><circle cx="14" cy="27" r="6" fill="#23303c" /><circle cx="48" cy="27" r="6" fill="#23303c" /><rect className="v-gyro" x="22" y="-1" width="10" height="5" rx="1" fill="#2f8fe8" /></g>
  </>,
  ecole: (id) => <>
    <Ciel id={id} haut="#a9d3ef" bas="#fdf3dc" />
    <Nuage x={100} y={26} o={0.85} /><Nuage x={382} y={32} o={0.8} />
    <path d="M0 114h480v26H0Z" fill="#c9b68d" /><path d="M96 116V66h288v50Z" fill="#f1dcb4" /><path d="M88 66l24-18h256l24 18Z" fill="#7d8ea3" /><path d="M202 116V46l38-22 38 22v70Z" fill="#f8e8c8" /><path d="M194 48l46-28 46 28" fill="none" stroke="#66788f" strokeWidth="6" />
    <circle cx="240" cy="58" r="11" fill="#fff" stroke="#66788f" strokeWidth="2.500" /><path d="M240 51v7l5 3" stroke="#23303c" strokeWidth="2" fill="none" strokeLinecap="round" />
    {[108, 134, 160, 296, 322, 348].map((x) => <rect key={x} x={x} y="76" width="17" height="24" fill="#86b3cf" stroke="#fff" strokeWidth="2" />)}
    <path d="M228 116V88c0-10 24-10 24 0v28Z" fill="#9b5b38" />
    {[[52, 100], [430, 98]].map(([x, y]) => <g key={x}><path d={`M${x} ${y + 18}V${y - 10}`} stroke="#6b4b32" strokeWidth="5" /><circle cx={x} cy={y - 20} r="21" fill="#7daa58" /><circle cx={x - 12} cy={y - 10} r="13" fill="#6d9a4a" /></g>)}
    {[[186, 128], [270, 130], [300, 127], [164, 131]].map(([x, y], i) => <Silhouette key={x} x={x} y={y + 6} e={1} c={['#c0552e', '#2f6f9f', '#7a4aa0', '#2f7d5b'][i]} />)}
  </>,
  marches: (id) => <>
    <Ciel id={id} haut="#0d1a33" bas="#1f3a63" />
    <g stroke="#fff" opacity=".08">{suite(6, (i) => <path key={i} d={`M0 ${20 + i * 20}h480`} />)}{suite(12, (i) => <path key={`v${i}`} d={`M${20 + i * 40} 0v140`} />)}</g>
    {suite(23, (i) => { const y = 72 - Math.sin(i * 0.55) * 18 - i * 0.6 + (i % 5) * 3; const h = 10 + (i * 7) % 20; const bon = (i * 7) % 3 !== 0; return <g key={i} fill={bon ? '#3fbf7f' : '#ef6a5b'} stroke={bon ? '#3fbf7f' : '#ef6a5b'}><path d={`M${24 + i * 19} ${y - 7}v${h + 14}`} strokeWidth="1.500" /><rect x={19.5 + i * 19} y={y} width="9" height={h} rx="1.500" stroke="none" /></g>; })}
    <path className="v-courbe" d="M0 104c40-6 60-26 100-20s60 16 100-2 70-28 110-16 70 10 170-34" fill="none" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" />
  </>,
  numerique: (id) => <>
    <Ciel id={id} haut="#141a3a" bas="#2b2f6b" />
    {suite(7, (i) => <g key={i} transform={`translate(${26 + i * 62} 24)`}><rect width="46" height="96" rx="4" fill="#0c1230" stroke="#4d58a8" strokeWidth="1.500" />{suite(8, (l) => <g key={l}><rect x="6" y={8 + l * 11} width="34" height="6.500" rx="1.500" fill="#1d2658" /><circle className="v-diode" style={{ animationDelay: `${((i * 3 + l) % 7) * 0.3}s` }} cx={34} cy={11.3 + l * 11} r="1.900" fill={['#4fe0c0', '#5aa2ff', '#ffcf5a'][(i + l) % 3]} /><path d={`M10 ${11.3 + l * 11}h14`} stroke="#5a66c0" strokeWidth="1.500" /></g>)}</g>)}
    <path d="M0 126h480v14H0Z" fill="#0a0f28" /><path d="M0 126h480" stroke="#5a66c0" strokeWidth="1.500" opacity=".6" />
  </>,
  marine: (id) => <>
    <Ciel id={id} haut="#5b7d9c" bas="#cfdbe2" />
    <circle cx="96" cy="58" r="20" fill="#fff" opacity=".55" /><Nuage x={330} y={24} e={1.300} o={0.6} /><path d="M330 102l44-26 30 14 34-20 42 24v12Z" fill="#8295a3" opacity=".7" />
    <Mer y={100} c1="#33607c" c2="#274d66" c3="#1c3b52" />
    <g transform="translate(150 54)"><path d="M0 40h176l-22 20H22Z" fill="#56636f" /><path d="M0 40h176l-5 5H5Z" fill="#707e8a" /><path d="M52 40V24h70l8 16Z" fill="#8995a0" /><path d="M70 24V10h28v14Z" fill="#98a4ae" /><path d="M84 10v-18M76-2h16" stroke="#5b6873" strokeWidth="2.500" /><path d="M24 40v-7h14l3 7ZM12 34h20" stroke="#56636f" strokeWidth="3" fill="#6b7883" /><path d="M76 14h16v4H76Z" fill="#2d3a45" /></g>
    <g fill="none" stroke="#fff" strokeWidth="1.500" opacity=".55" className="v-radar"><path d="M226 38a16 16 0 0 1 16 0M219 32a26 26 0 0 1 30 0M212 26a37 37 0 0 1 44 0" /></g>
  </>,
  aviation: (id) => <>
    <Ciel id={id} haut="#6a86a8" bas="#f3d9b1" />
    <path d="M0 112l70-34 50 24 60-40 64 44 60-26 54 26 60-32 62 34v32H0Z" fill="#c49a68" /><path d="M0 126l90-16 110 12 120-14 160 16v16H0Z" fill="#a87c4d" />
    {[[250, 42, 1.250], [168, 66, 0.850], [340, 70, 0.850]].map(([x, y, e]) => <g key={x} transform={`translate(${x} ${y}) rotate(-8) scale(${e})`} className="v-avion"><path d="M40 0C26-4 8-5-14-4l-20-4-8 0 6 8-6 8h8l20-4C8 5 26 4 40 0Z" fill="#3a4757" /><path d="M6-4L-22-26h-9l5 22ZM6 4l-28 22h-9l5-22Z" fill="#46566a" /><path d="M22-3l-9-9h-5l4 9ZM22 3l-9 9h-5l4-9Z" fill="#46566a" /></g>)}
    {[[206, 48], [134, 71], [306, 75]].map(([x, y]) => <path key={x} d={`M${x} ${y + 3}l-90 14`} stroke="#fff" strokeWidth="2.500" opacity=".45" />)}
  </>,
  securite: (id) => <>
    <Ciel id={id} haut="#0e1a33" bas="#3a4a74" />
    <circle cx="410" cy="30" r="13" fill="#f4eccf" /><Toits y={82} c="#1a2542" />
    <rect y="116" width="480" height="24" fill="#0f1830" /><path d="M0 128h480" stroke="#e8e2c8" strokeWidth="2" strokeDasharray="16 14" opacity=".35" />
    <ellipse className="v-gyro" cx="216" cy="92" rx="90" ry="34" fill="#2f7bff" opacity=".35" />
    <g transform="translate(170 88)"><path d="M0 30V20c0-4 4-6 10-7l10-11c2-2 4-2 6-2h30c3 0 5 1 7 3l9 10c12 1 16 4 16 10v7Z" fill="#eef2f7" /><path d="M24 4h15v9H16ZM43 4h12l9 9H43Z" fill="#33476b" /><path d="M0 20h88v4H0Z" fill="#2457b8" /><circle cx="18" cy="31" r="7.500" fill="#11182b" /><circle cx="70" cy="31" r="7.500" fill="#11182b" /><circle cx="18" cy="31" r="3" fill="#7c8aa5" /><circle cx="70" cy="31" r="3" fill="#7c8aa5" /><rect className="v-gyro" x="32" y="-6" width="16" height="6" rx="2" fill="#4aa3ff" /></g>
  </>,
  stade: (id) => <>
    <Ciel id={id} haut="#16264f" bas="#5b7fc0" />
    <path d="M0 86V44C90 24 390 24 480 44v42Z" fill="#2b3557" />
    {suite(4, (r) => suite(34, (i) => <circle key={`${r}-${i}`} cx={6 + i * 14.200 + (r % 2) * 7} cy={50 + r * 9 - Math.sin((i + 0.5) / 34 * Math.PI) * 13} r="2.600" fill={['#e8a92c', '#e9edf6', '#d8413a', '#7fa8ea', '#46548a'][(i * 3 + r * 2) % 5]} />))}
    <path d="M0 40C90 18 390 18 480 40v-9C390 8 90 8 0 31Z" fill="#cfd6e6" /><path d="M0 40C90 18 390 18 480 40" fill="none" stroke="#8f9bb8" strokeWidth="2" />
    {[70, 180, 300, 410].map((x, i) => <g key={x}><path d={`M${x - 12} ${27 - (i % 3 ? 7 : 0)}h24v6h-24Z`} fill="#fff8d8" /><path d={`M${x - 10} ${33 - (i % 3 ? 7 : 0)}l-26 66h72l-26-66Z`} fill="#fff8d8" opacity=".1" /></g>)}
    <path d="M0 82h480v58H0Z" fill="#3c9149" />{[0, 2, 4, 6].map((i) => <path key={i} d={`M${240 + (i - 4) * 70} 82h70l${(i - 3) * 14 + 8} 58h${-92}Z`} fill="#46a254" />)}
    <g fill="none" stroke="#fff" strokeWidth="2" opacity=".85"><path d="M0 86h480M206 86l-16 54" /><ellipse cx="198" cy="112" rx="50" ry="14" /></g>
    <g transform="translate(0 -9)"><path d="M374 122V70h84v52" fill="#fff" opacity=".12" /><path d="M374 122V70h84v52" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" /><path d="M388 70v48M402 70v48M416 70v48M430 70v48M444 70v48M376 82h80M376 94h80M376 106h80" stroke="#fff" strokeWidth=".8" opacity=".6" /></g>
    <g transform="translate(262 111)" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="2" cy="-37" r="5" fill="#8a5a3a" /><path d="M0-30l-3 14" stroke="#e9edf6" strokeWidth="9" /><path d="M-3-26l-11 6M2-27l10 5" stroke="#e9edf6" strokeWidth="4" /><path d="M-4-14l-7 13-8 4" stroke="#23345f" strokeWidth="5" /><path d="M-1-14l12 8 9-2" stroke="#23345f" strokeWidth="5" /></g>
    <g transform="translate(304 102)"><circle r="7" fill="#fff" /><path d="M0-3.500l3.300 2.400-1.300 3.900h-4l-1.300-3.900Z" fill="#23303c" /><path d="M0-3.500v-3M3.300-1.100l3-1M2 2.800l2 2.800M-2 2.800l-2 2.800M-3.300-1.100l-3-1" stroke="#23303c" strokeWidth="1" /></g>
    {suite(18, (i) => <rect key={i} className="v-confetti" style={{ animationDelay: `${(i % 8) * 0.4}s` }} x={(i * 97) % 470} y={8 + (i * 23) % 50} width="5" height="3" fill={['#e8a92c', '#d8413a', '#fff', '#2f9e63'][i % 4]} transform={`rotate(${i * 40} ${(i * 97) % 470} ${8 + (i * 23) % 50})`} />)}
  </>,
  athletisme: (id, pays) => <>
    <Ciel id={id} haut="#2f7fc4" bas="#ffe6b8" />
    <circle className="v-soleil" cx="404" cy="34" r="17" fill="#ffd76a" /><circle cx="404" cy="34" r="30" fill="#ffd76a" opacity=".25" /><Nuage x={96} y={28} o={0.85} />
    <path d="M0 96c70-34 120-30 170-18 80-26 150-22 200-6 40-14 80-12 110-2v30H0Z" fill={pays === 'etatsUnis' ? '#cbb27f' : '#8db67a'} />
    <path d="M66 104V68c0-9 80-17 174-17s174 8 174 17v36Z" fill="#efe3cb" /><path d="M66 68c0-9 80-17 174-17s174 8 174 17c0 6-80-6-174-6S66 74 66 68Z" fill="#d9c7a2" />
    {suite(17, (i) => <path key={i} d={`M${82 + i * 19} 104V${82 - Math.sin((i + 0.5) / 17 * Math.PI) * 5}a5.500 5.500 0 0 1 11 0V104Z`} fill="#b58f62" />)}
    <path d="M229 72l5-22h12l5 22Z" fill="#efe3cb" stroke="#d9c7a2" strokeWidth="1.500" /><path d="M224 44h32l-6 8h-20Z" fill="#b5863a" /><g className="v-flamme" style={{ transformBox: 'fill-box', transformOrigin: 'bottom' }}><path d="M240 24c9 8 10 13 7 20h-14c-4-7 2-11 7-20Z" fill="#ff8b2b" /><path d="M240 32c5 4 5 8 3 12h-7c-2-4 2-7 4-12Z" fill="#ffd84a" /></g>
    <path d="M0 102h480v38H0Z" fill="#c4553c" /><path d="M0 98c120-4 360-4 480 0v7H0Z" fill="#6fa04e" /><g fill="none" stroke="#fff" strokeWidth="1.600" opacity=".85"><path d="M0 107h480M0 114h480M0 123h480M0 134h480" /></g>
    {[[250, 109, 0.8, '#e8a92c', '#5e3b26'], [310, 112, 0.85, '#2f6fe0', '#e0ac7d'], [372, 115, 0.9, '#2f9e63', '#8a5a3a']].map(([x, y, e, c, peau]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${e})`} fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="5" cy="-33" r="4.500" fill={peau} /><path d="M3-26L0-14" stroke={c} strokeWidth="8" /><path d="M2-25l-9 4-4-6M4-24l8 5 6-5" stroke={peau} strokeWidth="3.200" /><path d="M-1-12l-8 6-9-3M2-12l9 5-2 9" stroke={peau} strokeWidth="4" /></g>
    ))}
    {[26, 452].map((x, i) => (pays === 'etatsUnis'
      ? <g key={x} transform={`translate(${x} 112)`}><path d={`M0 0c${i ? 3 : -3}-24 ${i ? 3 : -3}-46 0-70`} fill="none" stroke="#7a5836" strokeWidth="5" strokeLinecap="round" /><g fill="none" stroke="#2f7d4a" strokeWidth="5" strokeLinecap="round"><path d="M0-70c-8-9-18-9-26-1M0-70c8-9 18-9 26-1M0-70c-6-2-15 2-19 13M0-70c6-2 15 2 19 13M0-70c-3-9-9-14-16-15M0-70c3-9 9-14 16-15" /></g></g>
      : <g key={x} transform={`translate(${x} 112)`}><path d="M0 0v-26" stroke="#6b4d31" strokeWidth="5" /><circle cy="-38" r="17" fill="#4d8f4f" /><circle cx="-9" cy="-30" r="11" fill="#5b9e5c" /><circle cx="10" cy="-31" r="10" fill="#437f47" /></g>))}
    {suite(16, (i) => <rect key={i} className="v-confetti" style={{ animationDelay: `${(i % 8) * 0.4}s` }} x={(i * 89) % 470} y={6 + (i * 29) % 52} width="5" height="3" fill={['#e8a92c', '#d8413a', '#2f6fe0', '#2f9e63'][i % 4]} transform={`rotate(${i * 40} ${(i * 89) % 470} ${6 + (i * 29) % 52})`} />)}
  </>,
  neige: (id) => <>
    <Ciel id={id} haut="#274a8c" bas="#b8d6f0" />
    <path d="M0 100l70-58 44 36 62-62 66 68 48-36 64 50 50-40 76 56v26H0Z" fill="#dfeaf5" /><path d="M176 16l24 25-14-3-12 10-10-12-16 8ZM70 42l18 15-12-2-9 8-9-9ZM404 58l20 15-12-1-8 7-8-8Z" fill="#fff" /><path d="M176 16l66 68 20-15-6 41h-90l30-40Z" fill="#b9cde2" opacity=".6" />
    <path d="M0 114c120-18 320-12 480-2v28H0Z" fill="#f7fbff" />
    <g stroke="#d8413a" strokeWidth="2.500" fill="none"><path d="M132 118v-20M196 112V92M266 112V92M338 116V96" /></g>{[[132, 98, '#d8413a'], [196, 92, '#2f6fe0'], [266, 92, '#d8413a'], [338, 96, '#2f6fe0']].map(([x, y, c]) => <path key={x} d={`M${x} ${y}h16v9h-16Z`} fill={c} />)}
    <g transform="translate(222 91) rotate(12)"><circle cx="8" cy="-12" r="5" fill="#f1c27b" /><path d="M-4 6l10-14 8 6-6 8 6 8" fill="none" stroke="#c0342c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><path d="M-10 16h40" stroke="#23303c" strokeWidth="3" strokeLinecap="round" /></g>
    {suite(26, (i) => <rect key={i} className="v-confetti" style={{ animationDelay: `${(i % 8) * 0.4}s` }} x={(i * 73) % 470} y={6 + (i * 31) % 60} width="5" height="3" fill={['#e8a92c', '#d8413a', '#2f6fe0', '#2f9e63'][i % 4]} transform={`rotate(${i * 40} ${(i * 73) % 470} ${6 + (i * 31) % 60})`} />)}
  </>,
  port: (id) => <>
    <Ciel id={id} haut="#6fb0d6" bas="#e9f3f4" />
    <Nuage x={90} y={26} o={0.85} /><Nuage x={250} y={18} e={0.8} o={0.7} />
    <Mer y={106} c1="#2e7399" c2="#245d7f" c3="#1b4966" />
    <g transform="translate(70 56)"><path d="M0 46h230l-18 22H18Z" fill="#23344a" /><path d="M0 46h230l-4 6H4Z" fill="#c23b2b" />{suite(3, (l) => suite(9, (i) => <rect key={`${l}${i}`} x={14 + i * 19} y={34 - l * 11} width="18" height="10" fill={['#d9702e', '#2f7fc4', '#3f9b6a', '#e0b33a', '#b8423a', '#6a7c91'][(i * 2 + l * 3) % 6]} />))}<path d="M192 46V8h22v38Z" fill="#f4f1ea" /><path d="M195 13h16v5h-16Z" fill="#33506a" /></g>
    <g stroke="#c4502e" strokeWidth="4" fill="none"><path d="M350 116V32M392 116V32M350 60h42M350 32h42M310 32h140M371 32V14l-60 18M371 14l78 18" /></g><path d="M330 32v22" stroke="#444" strokeWidth="1.500" /><rect x="320" y="54" width="20" height="11" fill="#2f7fc4" /><path d="M340 116h140v24H340Z" fill="#6a7079" />
  </>,
  justice: (id, pays) => <>
    <Ciel id={id} haut="#6f7fa3" bas="#e9e1d2" />
    <path d="M96 118V58h288v60Z" fill="#efe6d3" /><path d="M82 58L240 14l158 44Z" fill="#e2d6bd" /><path d="M118 54L240 21l122 33Z" fill="#f6efe0" />
    {suite(8, (i) => <g key={i}><rect x={108 + i * 36} y="62" width="14" height="52" fill="#fbf7ee" /><path d={`M${117 + i * 36} 62h5v52h-5Z`} fill="#d8ccb2" /></g>)}
    <path d="M78 118h324v6H78ZM66 124h348v6H66ZM54 130h372v10H54Z" fill="#d8ccb2" />
    <g stroke="#b8892f" strokeWidth="2.500" fill="none"><path d="M240 28v20M226 33h28" /><path d="M226 33l-5 9h10ZM254 33l-5 9h10Z" fill="#b8892f" /></g>
    <g transform="translate(240 14)"><path d="M0 0v-12" stroke="#5b5b60" strokeWidth="1.800" />{(DRAPEAUX[pays] ?? DRAPEAUX.france).map((c, i) => (pays === 'france' || !pays ? <path key={i} d={`M${i * 5}-12h5v8h-5Z`} fill={c} /> : <path key={i} d={`M0 ${-12 + i * 2.700}h15v2.700H0Z`} fill={c} />))}</g>
  </>,
  transports: (id) => <>
    <Ciel id={id} haut="#8fbfe0" bas="#eef5ee" />
    <Nuage x={380} y={24} o={0.85} /><path d="M0 98c100-22 220-14 480-20v62H0Z" fill="#8fb36b" />
    <path d="M0 112h480v12H0Z" fill="#8d8f96" /><g stroke="#5b5d66" strokeWidth="2"><path d="M0 114h480M0 121h480" /></g>
    <g transform="translate(60 70)" className="v-train"><path d="M0 40V12c0-4 2-6 6-6h214c26 0 46 18 60 34Z" fill="#f3f5f8" /><path d="M0 26h262c8 5 13 9 18 14H0Z" fill="#2457b8" /><path d="M236 10c12 3 22 9 31 17h-28Z" fill="#23303c" />{suite(9, (i) => <rect key={i} x={12 + i * 23} y="12" width="15" height="9" rx="2" fill="#33476b" />)}</g>
    <path d="M0 130h480v10H0Z" fill="#6f8f4e" />
    <g transform="translate(400 84)"><path d="M0 30L12 0l12 30Z" fill="#e8742c" /><path d="M7 14h10l3 7H4Z" fill="#fff" /><path d="M-4 30h32v4H-4Z" fill="#e8742c" /></g>
  </>,
  presse: (id) => <>
    <Ciel id={id} haut="#43324f" bas="#a86a7c" />
    {suite(9, (i) => <Silhouette key={i} x={20 + i * 56} y={140} e={1.900} c={['#241a2e', '#33243d'][i % 2]} />)}
    {[[120, 70], [250, 60], [372, 74]].map(([x, y]) => <g key={x} className="v-flash" style={{ animationDelay: `${x % 7 * 0.4}s` }}><circle cx={x} cy={y} r="20" fill="#fff" opacity=".35" /><path d={`M${x} ${y - 15}l4 11 11 4-11 4-4 11-4-11-11-4 11-4Z`} fill="#fff" /></g>)}
    <path d="M206 140V96h68v44Z" fill="#6d4b32" /><path d="M200 92h80v7h-80Z" fill="#8a6242" /><g stroke="#1d1d22" strokeWidth="3" strokeLinecap="round"><path d="M226 92l-6-18M240 92V70M254 92l6-18" /></g>{[[219, 71], [240, 66], [261, 71]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="5" ry="7" fill="#33333b" />)}
  </>,
};

/** Scène d'après l'identifiant de l'événement (premier motif reconnu). */
const MOTIFS = [
  [/ormuz|mer_rouge|golfe_guinee|baltique|ocean_indien|indo_pacifique|mediterranee/, 'marine'],
  [/opep|cpc_|libye_blocage|flotte_fantome|gnl|gazoduc|hiver_asie|cessez_le_feu|petrole/, 'energie'],
  [/epr|nucleaire|asnr|uranium/, 'nucleaire'],
  [/inondation|crue|ouragan/, 'tempete'], [/secheresse|cop31|canicule/, 'canicule'],
  [/agricol|bassine|engrais|terres_investisseurs|malbouffe|methaniseur|distributeurs/, 'champs'],
  [/^opex|avions_combat|obus|armement|moteur_inde|lanceur/, 'aviation'],
  [/attentat|menace_alerte|article16/, 'securite'],
  [/jo2030/, 'neige'], [/la28|^munich/, 'athletisme'], [/cdm/, 'stade'],
  [/mouvement|greve|emeutes|contestation|riverains|universites_blocages/, 'rue'],
  [/epidemie|medicament|medicaid|hopitaux|psychologues|medecins|facultes|tabac/, 'hopital'],
  [/education|maths|ingenieurs|chercheurs|ecrans/, 'ecole'],
  [/cyber|^ia_|quantique|puces|cloud|donnees|agence_echec/, 'numerique'],
  [/degradation|bancaire|krach|^fonds|total_new|unicredit|^banque|mixte68|^investissement|remboursement|^impots|charges_|retraite/, 'marches'],
  [/travaux|canal|ligne_rouverte|transports/, 'transports'],
  [/choose_france|usine|arcelor|thyssen|rachat|industrie|zones_|batteries|lithium|cobalt|nickel|cuivre|aimants|terres_rares|solaire|stockage|reseaux|partenariat|heures_sup/, 'usine'],
  [/export|tarifs|colis|douane|vehicules|vins|treve|accord_inde|relance|ralentissement|recession|commande_avions|penurie_moteurs|riposte/, 'port'],
  [/conseil|cour|commission|^tva|touristes|delais|grace|ue_retenue/, 'justice'],
  [/scandale/, 'presse'], [/g7|g20|otan|sommet|^ue_/, 'sommet'],
];
const PAR_DOMAINE = { economie: 'marches', social: 'rue', diplomatie: 'sommet', securite: 'securite', industrie: 'usine', opinion: 'presse', direction: 'justice' };

export function sceneDossier(id, domaine) {
  return MOTIFS.find(([m]) => m.test(id))?.[1] ?? PAR_DOMAINE[domaine] ?? 'justice';
}
export const NOMS_SCENES = Object.keys(SCENES);

export default function Vignette({ scene, pays = 'france', className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={`vignette ${className}`} viewBox="0 0 480 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {(SCENES[scene] ?? SCENES.justice)(`v${id}`, pays)}
    </svg>
  );
}
