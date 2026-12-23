import React, { useId } from 'react';

/**
 * Décor du bureau : la pièce, la fenêtre et ce qu'on y voit. La saison suit le
 * calendrier de la partie, le ciel suit la solidité du pouvoir, la foule
 * apparaît en cas de mouvement social, l'étagère se remplit de maquettes.
 * Dessins vectoriels originaux ; couleurs de jour et de nuit : scenes.css.
 */
const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** Bruit fixe : même dessin à chaque affichage. */
const bruit = (i, k = 1) => { const x = Math.sin(i * 127.1 * k + 311.7) * 43758.5453; return x - Math.floor(x); };

const JOUR = {
  clair: { hiver: ['#7fb0de', '#e8f1f8'], printemps: ['#62b0ea', '#e2f4f6'], ete: ['#3793de', '#c9e9fb'], automne: ['#6fa2d3', '#fcdcab'] },
  eclaircies: { hiver: ['#93b5d3', '#eaf0f4'], printemps: ['#7fb5dc', '#e6f1f1'], ete: ['#64a6d8', '#d8ebf5'], automne: ['#86a9c9', '#f7deb9'] },
  couvert: { hiver: ['#a3b3c4', '#e4e9ed'], printemps: ['#96adc0', '#dde7ea'], ete: ['#86a3bb', '#d9e4ea'], automne: ['#94a4b5', '#ead9bf'] },
  orage: { hiver: ['#56657a', '#a9b5c2'], printemps: ['#4e6077', '#9eadba'], ete: ['#40536d', '#93a3b2'], automne: ['#4c586b', '#ad9f92'] },
};
const NUIT = { clair: ['#0d1a40', '#4a5a9c'], eclaircies: ['#101c3e', '#435186'], couvert: ['#141d34', '#36425f'], orage: ['#0a0f1c', '#2a3347'] };
const FEUILLAGES = { printemps: ['#7fc56a', '#b1e08f'], ete: ['#3c8747', '#64ad5d'], automne: ['#cf7327', '#f0a94a'] };

function Arbre({ x, y, e = 1, saison, fleuri = false, roux = false }) {
  const [c1, c2] = saison === 'printemps' && fleuri ? ['#eda6c4', '#fbd5e4'] : saison === 'automne' && roux ? ['#a9402a', '#d96f3c'] : FEUILLAGES[saison] ?? ['#7a5b45', '#fff'];
  return (
    <g className="b-arbre" transform={`translate(${x} ${y}) scale(${e})`}>
      <path d="M-2.600 0-1.600-28h3.200l1 28Z" fill="#6a4d3a" />
      {saison === 'hiver' ? (
        <>
          <g fill="none" stroke="#6a4d3a" strokeWidth="1.900" strokeLinecap="round"><path d="M0-14-11-34M0-18 11-39M0-27-5-49M0-27 7-51M-6-25-15-29M6-28 15-32M-3-39-9-45M4-41 10-46" /></g>
          <g fill="none" stroke="#fff" strokeWidth="1.400" strokeLinecap="round" opacity=".9"><path d="M-7-28-11-35M7-32 11-40M-3-43-5-50M5-45 7-52" /></g>
        </>
      ) : (
        <>
          <g fill={c1}><circle cx="0" cy="-45" r="14" /><circle cx="-12" cy="-35" r="11.500" /><circle cx="12" cy="-34" r="12" /><circle cx="0" cy="-30" r="12" /></g>
          <g fill={c2} opacity=".75"><circle cx="-4" cy="-50" r="7" /><circle cx="-14" cy="-39" r="5" /><circle cx="9" cy="-40" r="5.500" /></g>
        </>
      )}
    </g>
  );
}

const IMMEUBLES = [[-8, 46, 35], [38, 28, 25], [118, 44, 33], [162, 36, 26], [262, 40, 37], [302, 30, 27]];

/** Immeubles à toits de zinc (France) ou à toits plats (ailleurs). */
function Immeubles({ base = 212, mansarde = true }) {
  return IMMEUBLES.map(([x, l, h], n) => (
    <g key={n}>
      <rect x={x} y={base - h} width={l} height={h} className="b-facade" />
      {mansarde ? <path d={`M${x - 1} ${base - h}l5-12h${l - 8}l5 12Z`} className="b-zinc" /> : <rect x={x - 1} y={base - h - 3} width={l + 2} height="4" className="b-zinc" />}
      {mansarde && <path d={`M${x + 9} ${base - h - 11}v-7h5v7M${x + l - 15} ${base - h - 11}v-9h5v9`} className="b-cheminee" />}
      {suite(Math.floor((h - 6) / 9), (r) => suite(Math.floor((l - 6) / 8), (c) => <rect key={`${r}-${c}`} x={x + 5 + c * 8} y={base - h + 5 + r * 9} width="3.600" height="5.500" className={bruit(n * 31 + r * 7 + c, 3) > 0.42 ? 'b-vitre allumee' : 'b-vitre'} />))}
    </g>
  ));
}

function Paris() {
  return (
    <>
      <path className="b-loin" d="M0 210v-26l22-5 16 4 24-9 20 7 26-4 22 6 30-10 26 9 34-5 24 6 28-8 24 6 24-3v32Z" />
      <g transform="translate(214 54)">
        <path className="b-tour" d="M-1 0h2L2.600 28H5v4H3.600L8 68h4v5H9.500Q12 88 17 101h4v6h-2.500Q23 128 32 146H19C17 126 9 117 0 117S-17 126-19 146h-13Q-23 128-18.500 107H-21v-6h4Q-12 88-9.500 73H-12v-5h4L-3.600 32H-5v-4h2.400Z" />
        <path className="b-tour-trait" d="M-6 72 5 34M6 72-5 34M-14 100 9 74M14 100-9 74" fill="none" strokeWidth="1.100" />
        {suite(12, (i) => <circle key={i} className="b-scintille" style={{ animationDelay: `${i * 0.37}s` }} cx={(bruit(i, 2) - 0.5) * (6 + i * 3)} cy={16 + i * 10} r="1.300" />)}
      </g>
      <g transform="translate(96 206)">
        <path className="b-facade" d="M-26 0v-20h52V0Z" /><path className="b-facade" d="M-15-20v-15h30v15Z" />
        <path className="b-dome" d="M-15-35c-1-17 6-26 15-28 9 2 16 11 15 28Z" /><path className="b-dome-trait" d="M-7-35c-1-13 1-21 5-27M7-35c1-13-1-21-5-27M0-35v-28" fill="none" strokeWidth="1.200" />
        <path className="b-dome" d="M-3.500-62h7v-8h-7ZM-1-70 0-86l1 16Z" />
        {suite(4, (i) => <rect key={i} x={-11 + i * 7} y="-31" width="2.600" height="9" className="b-vitre" />)}
      </g>
      <Immeubles />
    </>
  );
}

function Berlin() {
  return (
    <>
      <path className="b-loin" d="M0 210v-20h26v-8h30v6h44v-14h22v14h40v-9h28v9h36v-16h20v16h74v22Z" />
      <g transform="translate(62 200)"><path className="b-tour" d="M-1.200 0-.6-70h1.200L1.200 0ZM-.5-86v-40h1v40Z" /><circle className="b-tour" cy="-78" r="9" /><path d="M-9-79h18" stroke="#fff" strokeWidth="1.500" opacity=".5" /></g>
      <g transform="translate(206 208)">
        <path className="b-facade" d="M-72 0v-40h16v-10h10v10h26v-8l20-10 20 10v8h26v-10h10v10h16V0Z" />
        {suite(9, (i) => <rect key={i} x={-64 + i * 15} y="-31" width="6" height="14" className={i % 3 ? 'b-vitre' : 'b-vitre allumee'} />)}
        <path className="b-facade" d="M-3-48v30M-11-48v30M5-48v30M13-48v30" stroke="rgba(0,0,0,.18)" strokeWidth="1.500" />
        <path className="b-verre" d="M-22-50c0-18 9-29 22-29s22 11 22 29Z" /><path d="M-22-50c4-10 40-10 44 0M-19-62c6-7 32-7 38 0M0-79v29M-12-75c-5 7-6 16-6 25M12-75c5 7 6 16 6 25" fill="none" stroke="#fff" strokeWidth="1" opacity=".65" />
      </g>
    </>
  );
}

function Washington() {
  return (
    <>
      <path className="b-loin" d="M0 210v-16q30-12 60-4t60-4 70 4 60-6 70 6v20Z" />
      <path className="b-monument" d="M222 206l3-128 5-9 5 9 3 128Z" /><path d="M230 69l5 9 3 128h-8Z" fill="#000" opacity=".12" />
      <g transform="translate(92 206)">
        <path className="b-facade" d="M-40 0v-5h80v5ZM-34-5v-20h68v20Z" /><path d="M-29-24v18M-20-24v18M-11-24v18M-2-24v18M7-24v18M16-24v18M25-24v18" stroke="rgba(0,0,0,.22)" strokeWidth="2" />
        <path className="b-facade" d="M-38-25h76l-5-5h-66ZM-22-30c2-15 11-22 22-22s20 7 22 22Z" />
      </g>
    </>
  );
}

/** Foule derrière la balustrade : pancartes et fumigènes. */
function Foule() {
  return (
    <g>
      <circle className="v-flamme" cx="70" cy="222" r="17" fill="#ff5b3a" opacity=".32" /><circle className="v-flamme" cx="246" cy="224" r="15" fill="#ff5b3a" opacity=".3" />
      <g className="v-fumee" fill="#c9b3ac" opacity=".55"><ellipse cx="76" cy="198" rx="30" ry="11" /><ellipse cx="250" cy="202" rx="26" ry="9" /><ellipse cx="96" cy="184" rx="18" ry="8" /></g>
      {suite(8, (i) => (
        <g key={i} className="v-pancarte" style={{ animationDelay: `${-i * 0.33}s` }}>
          <path d={`M${20 + i * 40} 242v-40`} stroke="#7b5a3c" strokeWidth="2.200" />
          <rect x={7 + i * 40} y={188 + (i % 3) * 5} width="26" height="17" rx="1.500" fill={['#fff', '#e8472f', '#ffd23f', '#fff', '#2f7bd8', '#fff', '#e8472f', '#ffd23f'][i]} />
          <path d={`M${11 + i * 40} ${194 + (i % 3) * 5}h18M${11 + i * 40} ${199 + (i % 3) * 5}h12`} stroke={[1, 4, 6].includes(i) ? '#fff' : '#33291f'} strokeWidth="2" />
        </g>
      ))}
      {suite(27, (i) => <g key={i} transform={`translate(${6 + i * 12} ${234 + (i % 3) * 4})`} fill={['#3b3247', '#54404a', '#2c3a52', '#6b4a3a'][i % 4]}><circle cy="-6" r="4.300" fill={['#e9bf9f', '#c68f67', '#8a5a3e', '#f0cdb0'][(i * 7) % 4]} /><path d="M-7 8v-5c0-5 3-7 7-7s7 2 7 7v5Z" /></g>)}
    </g>
  );
}

/** Ce que l'on voit par la fenêtre (repère de 320 × 276). */
function Vue({ pays, saison, ciel, manifestation, id }) {
  const [j1, j2] = JOUR[ciel][saison];
  const [n1, n2] = NUIT[ciel];
  const gris = ciel === 'orage' ? '#5d6878' : ciel === 'couvert' ? '#aab6c2' : '#ffffff';
  const nuages = { clair: [[60, 40, 0.8], [250, 26, 0.6]], eclaircies: [[40, 34, 1], [150, 22, 0.9], [262, 44, 1.1]], couvert: [[30, 28, 1.3], [120, 18, 1.4], [205, 34, 1.3], [290, 22, 1.4]], orage: [[20, 22, 1.6], [105, 14, 1.7], [190, 26, 1.7], [285, 16, 1.7], [150, 44, 1.2]] }[ciel];
  const Ville = { france: Paris, allemagne: Berlin, etatsUnis: Washington }[pays] ?? Paris;
  const neige = saison === 'hiver' && ciel !== 'clair';
  const pluie = ciel === 'orage' && saison !== 'hiver';
  return (
    <g className="b-vue" style={{ '--j1': j1, '--j2': j2, '--n1': n1, '--n2': n2 }}>
      <defs><linearGradient id={`ciel-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="b-ciel-1" /><stop offset=".78" className="b-ciel-2" /></linearGradient></defs>
      <rect width="320" height="276" fill={`url(#ciel-${id})`} />
      {ciel !== 'orage' && <g className="b-etoiles" fill="#fff">{suite(26, (i) => <circle key={i} cx={bruit(i, 5) * 320} cy={bruit(i, 9) * 120} r={0.6 + bruit(i, 4) * 0.9} opacity={0.4 + bruit(i, 7) * 0.6} />)}</g>}
      {ciel !== 'couvert' && ciel !== 'orage' && <g className="v-soleil"><circle className="b-halo" cx="128" cy="58" r="34" /><circle className="b-astre" cx="128" cy="58" r="16" /></g>}
      {ciel === 'orage' && <path className="v-eclair" d="M136 34 118 84h13l-11 40 32-54h-14l12-36Z" fill="#fff3b8" />}
      <Ville />
      <g className="v-fumee">{nuages.map(([x, y, e], i) => <g key={i} transform={`translate(${x} ${y}) scale(${e})`} fill={gris} opacity={ciel === 'clair' ? 0.75 : 0.88} className="b-nuage"><ellipse rx="34" ry="11" /><ellipse cx="-12" cy="-8" rx="16" ry="12" /><ellipse cx="11" cy="-11" rx="19" ry="14" /></g>)}</g>
      {['printemps', 'ete'].includes(saison) && !pluie && <g className="b-oiseaux" fill="none" stroke="#33405a" strokeWidth="1.600" strokeLinecap="round"><path d="M0 0q4-4 7 0q4-4 7 0M22 9q3-3 6 0q3-3 6 0M12-10q3-3 6 0q3-3 6 0" /></g>}
      <path className={`b-pelouse ${saison}`} d="M0 212q160-14 320 0v64H0Z" />
      <path className="b-allee" d="M142 276q6-46 14-69h8q8 23 14 69Z" />
      <path className={`b-haie ${saison}`} d="M0 226q34-9 74-5v13H0ZM246 221q40-4 74 5v8h-74Z" />
      <Arbre x={24} y={226} e={1.15} saison={saison} fleuri /><Arbre x={68} y={219} e={0.86} saison={saison} roux /><Arbre x={262} y={220} e={0.9} saison={saison} fleuri /><Arbre x={302} y={227} e={1.2} saison={saison} roux />
      {manifestation && <Foule />}
      <g className="b-pierre">
        <rect y="238" width="320" height="6" />
        {suite(21, (i) => <path key={i} d={`M${3 + i * 16} 244c-4 7-4 11 0 16v8h6v-8c4-5 4-9 0-16Z`} />)}
        <rect y="266" width="320" height="10" />
      </g>
      {saison === 'hiver' && <path d="M0 238q10-6 24-4t30-1 30 2 34-3 30 3 36-2 32 1 38-1 34 2 32-1v4H0Z" fill="#fff" />}
      {pluie && <g className="v-pluie" stroke="#dbe6f2" strokeWidth="1.300" opacity=".6">{suite(46, (i) => <path key={i} d={`M${bruit(i, 3) * 330} ${bruit(i, 8) * 280 - 12}l-5 15`} />)}</g>}
      {neige && <g className="b-neige" fill="#fff">{suite(44, (i) => [0, -276].map((d) => <circle key={d} cx={bruit(i, 3) * 320} cy={bruit(i, 8) * 276 + d} r={1.100 + bruit(i, 6) * 1.500} opacity=".9" />))}</g>}
      {saison === 'automne' && <g className="b-feuilles">{suite(9, (i) => <path key={i} style={{ animationDelay: `${-i * 1.3}s`, animationDuration: `${7 + (i % 4) * 1.6}s` }} d={`M${12 + i * 36} -8c5-3 9 0 10 4-5 2-9 1-10-4Z`} fill={['#d9822b', '#b5482a', '#f0ad4e'][i % 3]} />)}</g>}
      <path d="M12 0h50L-30 210v-96ZM196 0h30L96 276H52Z" fill="#fff" opacity=".07" />
    </g>
  );
}

/** Panneau de boiserie à moulures dorées. */
const Panneau = ({ x, y, l, h }) => <g className="b-moulure"><path d={`M${x + 9} ${y}h${l - 18}q0 9 9 9v${h - 18}q-9 0-9 9h${18 - l}q0-9-9-9v${18 - h}q9 0 9-9Z`} strokeWidth="2.200" /><path d={`M${x + 14} ${y + 6}h${l - 28}v0q1 8 8 8v${h - 28}q-7 1-8 8h${28 - l}q-1-7-8-8v${28 - h}q7-1 8-8Z`} strokeWidth=".9" /></g>;

const Rideau = () => (
  <g>
    <path className="b-rideau" d="M392 10h92c-2 62-16 128-54 172 9 42 10 84 5 122h-43c-7-92-7-200 0-294Z" />
    <path className="b-rideau-pli" d="M408 12c-6 60-8 120-6 168M428 12c-4 62-12 116-24 164M448 12c-6 62-18 116-36 164M466 12c-8 58-22 112-42 162M402 190c4 36 4 76 1 112M412 190c6 36 6 76 4 112M421 188c7 36 8 76 6 112" fill="none" strokeWidth="2" />
    <path className="b-or" d="M388 178q22 14 46 3v7q-24 12-46-3Z" /><path className="b-or" d="M396 188l-4 26h10Z" />
  </g>
);

const ETOILE = 'M0-5 1.5-1.5 5-1.5 2.2 1 3.2 5 0 2.5-3.200 5-2.200 1-5-1.500-1.500-1.500Z';
const DRAPS = { france: ['#23439c', '#f6f4ef', '#d2323a'], allemagne: ['#26262b', '#c9302c', '#e8b83a'] };
const Hampe = () => <><path d="M0-20V254" className="b-hampe" strokeWidth="4.500" /><path d="M0-36l5 10-5 8-5-8Z" className="b-or" /></>;

/** Drapeau américain au repos : canton étoilé en haut de la hampe, bandes qui tombent. */
const Banniere = () => (
  <>
    <path d="M2-6c22 5 39 26 42 66l3 112q-7 11-15 4-8 10-16 3-7 8-14 1Z" fill="#f6f4ef" />
    <path d="M9 74 7 176M24 70l-2 108M38 60l2 112M31 34l0 30" stroke="#c0322f" strokeWidth="6.500" fill="none" />
    <path d="M2-6c17 4 30 17 37 38l-2 34q-17 9-35 6Z" fill="#2b3f8c" />
    <g fill="#fff">{[[9, 10], [20, 17], [9, 28], [21, 36], [31, 33], [10, 47], [22, 54], [33, 51], [10, 64]].map(([x, y]) => <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(.72)`} d={ETOILE} />)}</g>
    <path d="M16 2 14 178M31 22l0 152" stroke="#000" strokeWidth="2.500" opacity=".13" fill="none" />
  </>
);

const DrapeauNational = ({ pays }) => {
  const [a, b, c] = DRAPS[pays] ?? DRAPS.france;
  return (
    <g transform="translate(338 84)">
      <Hampe />
      {pays === 'etatsUnis' ? <Banniere /> : (
        <>
          <path d="M2-6c9 2 15 6 19 14l-4 172q-8 9-15 2Z" fill={a} /><path d="M21 8c8 6 11 15 12 28l-1 140q-7 11-15 4Z" fill={b} /><path d="M33 36c8 10 11 24 12 40l2 94q-7 12-15 6Z" fill={c} />
          <path d="M10-2 9 180M26 16l-1 162M39 50l1 122" stroke="#000" strokeWidth="2.500" opacity=".13" fill="none" />
        </>
      )}
    </g>
  );
};
/** Second drapeau : l'Europe, ou l'étendard bleu frangé d'or de la présidence américaine. */
const DrapeauSecond = ({ pays }) => (
  <g transform="translate(862 84)">
    <Hampe />
    <path d="M-2-6c-24 6-38 30-42 66l-3 110q10 12 20 3 12 11 25 3Z" fill={pays === 'etatsUnis' ? '#1e2f6e' : '#1f4aa8'} stroke={pays === 'etatsUnis' ? '#d9b25f' : 'none'} strokeWidth="3.500" />
    {pays === 'etatsUnis'
      ? <g fill="#f3efe2"><path d="M-23 74c-9 2-14 9-15 16 6-3 10-3 13 0-3 5-3 11 2 17 5-6 5-12 2-17 3-3 7-3 13 0-1-7-6-14-15-16Z" /><circle cx="-23" cy="70" r="4" />{[[-34, 58], [-24, 53], [-14, 58], [-37, 108], [-23, 116], [-9, 108]].map(([x, y]) => <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(.6)`} d={ETOILE} />)}</g>
      : <g fill="#f5cf4b">{[[-14, 36], [-25, 45], [-32, 60], [-33, 77], [-28, 93], [-17, 103]].map(([x, y]) => <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(.95)`} d={ETOILE} />)}</g>}
    <path d="M-12 0-13 172M-29 24-31 172" stroke="#000" strokeWidth="2.500" opacity=".16" fill="none" />
  </g>
);

const Fauteuil = ({ x }) => (
  <g transform={`translate(${x} 344)`}>
    <path d="M-44 0c-2-30-4-52-2-66 2-34 20-52 46-52s44 18 46 52c2 14 0 36-2 66Z" className="b-or" />
    <path d="M-36 0c-2-28-4-50-2-64 2-28 16-44 38-44s36 16 38 44c2 14 0 36-2 64Z" className="b-velours" />
    <path d="M-24-92c10-10 38-10 48 0" fill="none" stroke="#fff" strokeWidth="2" opacity=".18" />
  </g>
);

function Cheminee({ feu, heure }) {
  const h = ((heure.getHours() % 12) + heure.getMinutes() / 60) * 30, m = heure.getMinutes() * 6;
  return (
    <g transform="translate(62 0)">
      <rect x="22" y="36" width="142" height="132" rx="5" className="b-or" /><rect x="30" y="44" width="126" height="116" rx="3" className="b-miroir" /><path d="M40 150 98 44h26L66 150ZM112 150l40-72v44l-16 28Z" fill="#fff" opacity=".22" />
      <path d="M74 36q19-20 38 0" className="b-or" />
      <path className="b-marbre" d="M0 190h186v13H0ZM12 203h30v97H12ZM144 203h30v97h-30ZM42 203h102v22H42Z" /><path d="M58 209h70v9H58Z" fill="#000" opacity=".07" />
      <path d="M42 300v-54q0-21 21-21h60q21 0 21 21v54Z" fill="#241a18" />
      {feu && <g><ellipse className="v-flamme" cx="93" cy="286" rx="44" ry="26" fill="#ff8a3a" opacity=".28" /><path d="M62 292h62v7H62ZM70 286h48v6H70Z" fill="#5a3726" /><path className="v-flamme" d="M78 290c-10-14 4-20 2-36 14 10 10 20 16 22 0-8 4-12 8-16 0 12 12 18 2 30Z" fill="#ff8a2a" /><path className="v-flamme" style={{ animationDelay: '-.3s' }} d="M86 291c-5-9 3-13 4-22 7 7 10 14 4 22Z" fill="#ffd76a" /></g>}
      <g transform="translate(93 174)"><path className="b-or" d="M-18 16h36l-5-9H-13ZM-12 7c-4-22 28-22 24 0Z" /><circle r="10.500" cy="-3" className="b-or" /><circle r="8.200" cy="-3" fill="#fffdf4" /><g transform="translate(0 -3)" stroke="#2a2220" strokeLinecap="round"><path d="M0 0V-4.200" strokeWidth="1.700" transform={`rotate(${h})`} /><path d="M0 0V-6.300" strokeWidth="1.100" transform={`rotate(${m})`} /></g></g>
      <g className="b-or"><path d="M10 190v-30h3v30ZM173 190v-30h3v30Z" /><path d="M4 190h15v-3H4ZM167 190h15v-3h-15Z" /></g><path d="M8 160h7v-14H8ZM171 160h7v-14h-7Z" fill="#fffaf0" />
    </g>
  );
}

/** Maquettes : socle en bas (y = 0), largeur d'environ 52. */
const DESSINS_MAQUETTES = {
  coupe: <><path d="M-13-46h26c0 17-5 25-13 27-8-2-13-10-13-27Z" fill="#e7b93f" /><path d="M-13-42c-11 0-9 15 3 16M13-42c11 0 9 15-3 16" fill="none" stroke="#e7b93f" strokeWidth="3.500" /><path d="M-3-20h6v9h-6ZM-10-11h20v7h-20Z" fill="#b98a2f" /><path d="M-8-43c0 9 2 15 5 19" stroke="#fff3c4" strokeWidth="2.500" fill="none" /></>,
  reacteur: <><path d="M-17-3v-24a17 15 0 0 1 34 0v24Z" fill="#e6eaee" /><path d="M-17-14h34M-17-27h34" stroke="#a7b2be" strokeWidth="2" /><path d="M5-3v-24a17 15 0 0 0-5-15 17 15 0 0 1 17 15v24Z" fill="#000" opacity=".09" /><path d="M-26-3v-17h9v17ZM17-3v-13h9v13Z" fill="#9fb0c0" /><circle cy="-42" r="2" fill="#e8472f" className="v-diode" /></>,
  avion: <><path d="M0-3v-14" stroke="#b98a2f" strokeWidth="3" /><path d="M-28-25-8-29 2-39h7l-3 11 18 2 7 4-23 3-14 9h-8l6-9-20-3Z" fill="#8a97a8" /><path d="M10-27c2-4 8-4 11 0Z" fill="#bfe0f5" /></>,
  navire: <><path d="M-29-15h58l-7 12h-44Z" fill="#6d7a8a" /><path d="M-31-18h62v4h-62Z" fill="#4c5868" /><path d="M4-18v-11h13v11ZM8-29v-8h5v8Z" fill="#93a1b1" /><path d="M-21-18l6-4 7 4ZM-12-18l6-4 7 4Z" fill="#c9d3dd" /></>,
  usine: <><path d="M-25-3v-22l12-8v8l12-8v8l12-8v30Z" fill="#c8674a" /><path d="M13-3v-41h8V-3Z" fill="#8a4a38" /><path d="M-20-15h6v5h-6ZM-9-15h6v5h-6ZM2-15h6v5H2Z" fill="#ffe08a" /></>,
  puce: <><path d="M-17-39h34v34h-34Z" fill="#1f5f57" /><path d="M-10-32h20v20h-20Z" fill="#0f2f2c" /><path d="M-22-34h5M-22-26h5M-22-18h5M-22-10h5M17-34h5M17-26h5M17-18h5M17-10h5" stroke="#e7c25c" strokeWidth="2.500" /><path d="M-6-26h4v9M2-26h5M4.500-26v9" stroke="#7de3cf" strokeWidth="2" fill="none" /></>,
  fusee: <><path d="M-6-3v-34q6-16 12 0v34Z" fill="#f4f6f8" /><path d="M-13-3v-22q3.500-7 7 0v22ZM6-3v-22q3.500-7 7 0v22Z" fill="#c3ccd6" /><path d="M-6-31h12v4H-6Z" fill="#2f7bd8" /></>,
  train: <><path d="M-29-3v-8c5-11 14-13 27-13h31v21Z" fill="#dfe5ea" /><path d="M-29-9c14-3 34-3 58-3v5h-58Z" fill="#b3202c" /><path d="M-13-20c4-2 7-2 12-2v5h-14ZM4-22h8v5H4ZM16-22h8v5h-8Z" fill="#2c3a4c" /></>,
  sante: <><path d="M-19-3v-31h38v31Z" fill="#f4f6f8" /><path d="M-4-29h8v7h7v8H4v7h-8v-7h-7v-8h7Z" fill="#d5342f" /></>,
  livre: <><path d="M-22-9h40v6h-40Z" fill="#2f5f8a" /><path d="M-18-16h38v7h-38Z" fill="#b3472f" /><path d="M-20-23h36v7h-36Z" fill="#3b7a55" /><path d="M0-43 24-34 0-26-24-34Z" fill="#20242f" /><path d="M20-34v9" stroke="#e7c25c" strokeWidth="1.800" /></>,
  eolienne: <><path d="M-1.500-3-.8-33h1.600L1.500-3Z" fill="#e8edf2" /><g className="b-pales" fill="#fff"><path d="M-1-34-2-54 1-34ZM.5-33 19-24 0-31ZM0-33-18-23-1-31Z" stroke="#c4ced8" strokeWidth=".6" /></g></>,
  lingots: <><path d="M-26-3l4-12h18l4 12ZM2-3l4-12h18l4 12Z" fill="#dba93a" /><path d="M-13-15l4-12H9l4 12Z" fill="#f0c65c" /><path d="M-22-15h18M6-15h18M-9-27H9" stroke="#fbe7a8" strokeWidth="1.800" /></>,
  epi: <><path d="M0-3v-36M-9-3c0-14-2-22-6-30M9-3c0-14 2-22 6-30" stroke="#c89a2f" strokeWidth="2.200" fill="none" />{[[0, -40, 0], [-15, -34, -14], [15, -34, 14]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r})`} fill="#e8b93e"><ellipse cy="-6" rx="3" ry="5.500" /><ellipse cx="-3.500" cy="1" rx="2.600" ry="5" /><ellipse cx="3.500" cy="1" rx="2.600" ry="5" /><ellipse cx="-3.500" cy="9" rx="2.600" ry="5" /><ellipse cx="3.500" cy="9" rx="2.600" ry="5" /></g>)}<path d="M-12-14h24v5h-24Z" fill="#b3472f" /></>,
  maison: <><path d="M-18-3v-20h36v20Z" fill="#f2e3c8" /><path d="M-23-22 0-42l23 20Z" fill="#b3472f" /><path d="M-5-3v-13H4v13Z" fill="#6d4b32" /><path d="M8-18h6v6H8ZM-14-18h6v6h-6Z" fill="#8fc1e3" /></>,
};
export const NOMS_MAQUETTES = Object.keys(DESSINS_MAQUETTES);
export const Maquette = ({ id }) => <g>{DESSINS_MAQUETTES[id]}<rect x="-24" y="-3.500" width="48" height="3.500" fill="#4a3226" /></g>;

const LIVRES = ['#8e2f2a', '#2f4f7a', '#3d6b4c', '#b98a2f', '#5a3f6b', '#8e2f2a', '#46525f', '#a8552f'];
/** Étagère : codes et livres au départ, remplacés un à un par les maquettes des grands chantiers. */
function Etagere({ objets }) {
  return (
    <g transform="translate(934 30)">
      <rect x="-6" y="-8" width="226" height="282" rx="4" className="b-meuble" /><rect x="4" y="4" width="206" height="260" className="b-meuble-fond" />
      {suite(9, (i) => {
        const x = 38 + (i % 3) * 69, y = 86 + Math.floor(i / 3) * 86, o = objets[i];
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {o ? <g className="b-maquette" transform="scale(1.180)"><title>{o.nom}</title><Maquette id={o.id} /></g>
              : <g>{suite(7, (k) => { const h = 38 + bruit(i * 9 + k, 2) * 20; return <g key={k}><rect x={-29 + k * 8.300} y={-h} width="7.400" height={h} fill={LIVRES[(i * 3 + k) % 8]} /><path d={`M${-28 + k * 8.300} ${-h + 7}h5.400`} stroke="#e9cf92" strokeWidth="1.200" /></g>; })}</g>}
          </g>
        );
      })}
      <path className="b-meuble-trait" d="M4 89h206M4 175h206M4 261h206M72 4v258M141 4v258" strokeWidth="6" />
    </g>
  );
}

/** La pièce entière, vue depuis votre fauteuil. */
export default function BureauDecor({ pays = 'france', palais = 'matignon', saison = 'automne', ciel = 'couvert', manifestation = false, vitrine = [], heure = new Date() }) {
  const id = useId().replace(/:/g, '');
  const moderne = pays === 'allemagne';
  return (
    <svg className={`bureau-decor decor-${pays} palais-${palais}`} viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <clipPath id={`vitre-${id}`}><rect width="320" height="276" /></clipPath>
        <linearGradient id={`rai-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <radialGradient id={`lampe-${id}`}><stop offset="0" stopColor="#ffd98c" stopOpacity=".62" /><stop offset="1" stopColor="#ffd98c" stopOpacity="0" /></radialGradient>
        <linearGradient id={`cuir-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="b-cuir-1" /><stop offset="1" className="b-cuir-2" /></linearGradient>
      </defs>
      {/* Murs */}
      <rect width="1200" height="302" className="b-mur" /><rect y="232" width="1200" height="70" className="b-lambris" />
      <path className="b-moulure" d="M0 12h1200M0 18h1200M0 232h1200M0 238h1200" strokeWidth="2" /><path className="b-plinthe" d="M0 292h1200v12H0Z" />
      {!moderne && <><Panneau x={268} y={34} l={106} h={186} /><Panneau x={826} y={34} l={92} h={186} /><Panneau x={8} y={34} l={44} h={186} /><Panneau x={1160} y={34} l={44} h={186} /></>}
      {moderne
        ? <g transform="translate(70 40)"><rect width="196" height="150" fill="#fff" className="b-cadre" /><rect x="8" y="8" width="180" height="134" fill="#e9dfc9" /><circle cx="66" cy="72" r="38" fill="#c9502f" /><path d="M96 18h70v96H96Z" fill="#22405f" opacity=".9" /><path d="M20 118 178 86v18L20 136Z" fill="#e0a82e" /></g>
        : <Cheminee feu={['hiver', 'automne'].includes(saison)} heure={heure} />}
      <Etagere objets={vitrine} />
      {/* Fenêtre */}
      <rect x="428" y="12" width="344" height="292" className="b-boiserie" />
      <g transform="translate(440 24)"><g clipPath={`url(#vitre-${id})`}><Vue pays={pays} saison={saison} ciel={ciel} manifestation={manifestation} id={id} /></g>
        <path className="b-boiserie" d="M154 0h12v276h-12Z" />{!moderne && <path className="b-boiserie" d="M0 58h320v6H0Z" />}
        <path d="M160 84v138" className="b-moulure" strokeWidth="2.500" /><ellipse cx="160" cy="152" rx="4" ry="8" className="b-or" />
      </g>
      {!moderne && <><Rideau /><g transform="translate(1200 0) scale(-1 1)"><Rideau /></g><path className="b-rideau" d="M384 4h432v20q-54 34-108 0q-54 34-108 0q-54 34-108 0q-54 34-108 0Z" /><path className="b-frange" d="M384 24q54 34 108 0q54 34 108 0q54 34 108 0q54 34 108 0" fill="none" strokeWidth="5" /></>}
      <DrapeauNational pays={pays} /><DrapeauSecond pays={pays} />
      {/* Sol, tapis, sièges */}
      <path className="b-parquet" d="M0 302h1200v80H0Z" /><path className="b-tapis" d="M372 304h456l70 60H302Z" /><path className="b-tapis-bord" d="M384 309h432l54 48H330Z" fill="none" strokeWidth="3" />
      <Fauteuil x={286} /><Fauteuil x={914} />
      {/* Lumière du jour */}
      <path className="b-rai" d="M440 300h320l150 260H290Z" fill={`url(#rai-${id})`} style={{ opacity: { clair: 1, eclaircies: 0.75, couvert: 0.4, orage: 0.15 }[ciel] }} />
      {/* Votre table */}
      <path className="b-bois-ombre" d="M126 344h948l326 216H-200Z" /><path className="b-bois" d="M132 340h936L1390 560H-190Z" /><path className="b-table-filet" d="M132 340h936" strokeWidth="4" fill="none" />
      <path fill={`url(#cuir-${id})`} d="M202 354h796l250 206H-48Z" /><path className="b-table-filet" d="M216 361h768l238 199M216 361-22 560" fill="none" strokeWidth="2.500" />
      <ellipse className="b-reflet" cx="600" cy="400" rx="330" ry="70" />
      {/* Lampe et café */}
      <g transform="translate(926 408)">
        <ellipse className="b-lueur" cy="-60" rx="250" ry="170" fill={`url(#lampe-${id})`} />
        <ellipse rx="40" ry="10" fill="#000" opacity=".25" cy="2" /><path className="b-or" d="M-32 0c0-8 14-12 32-12s32 4 32 12c0 6-64 6-64 0ZM-4-12h8v-78h-8Z" /><path className="b-abat-jour" d="M-52-84c4-34 24-44 52-44s48 10 52 44Z" /><path d="M-36-92c3-20 14-28 30-30" stroke="#fff" strokeWidth="4" opacity=".28" fill="none" strokeLinecap="round" /><path className="b-or" d="M-52-86h104v5H-52Z" />
      </g>
      <g transform="translate(118 524)"><ellipse rx="42" ry="13" cy="4" fill="#000" opacity=".2" /><ellipse rx="38" ry="11" fill="#fbfaf6" /><path d="M-19-26h38c0 18-7 27-19 27s-19-9-19-27Z" fill="#fff" /><ellipse cy="-26" rx="19" ry="5.500" fill="#f0ece2" /><ellipse cy="-25.500" rx="15" ry="4" fill="#4a2a1c" /><path d="M19-22c12-1 11 14-3 14" fill="none" stroke="#fff" strokeWidth="4" /><path d="M-19-14h37" stroke="#c9a55a" strokeWidth="1.600" /><g className="b-vapeur" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round"><path d="M-6-36c-5-8 5-12 0-22" /><path d="M6-36c-5-8 5-12 0-22" /></g></g>
    </svg>
  );
}
