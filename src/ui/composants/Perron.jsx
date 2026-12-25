import React from 'react';

/**
 * Le perron : la cour du palais où le joueur prend ses fonctions (Matignon,
 * Élysée, Chancellerie, Maison-Blanche). Illustrations vectorielles originales
 * et stylisées ; couleurs du matin et du soir dans accueil.css.
 */
const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const miroir = (xs) => xs.flatMap((x) => (x === 0 ? [0] : [-x, x]));
/** Bruit fixe : même dessin à chaque affichage. */
const bruit = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Fenêtre à petits bois ; certaines sont éclairées. */
function Fenetre({ x, y, l = 22, h = 50, arc = false, fronton = false, n = 0 }) {
  const r = l / 2;
  const forme = arc ? `M${-r} 0V${-h}a${r} ${r} 0 0 1 ${l} 0V0Z` : `M${-r} 0V${-h}H${r}V0Z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="p-clair" d={arc ? `M${-r - 4} 2V${-h}a${r + 4} ${r + 4} 0 0 1 ${l + 8} 0V2Z` : `M${-r - 4} 2V${-h - 5}H${r + 4}V2Z`} />
      {fronton && <path className="p-clair" d={`M${-r - 6} ${-h - 7}h${l + 12}l${-r - 6}-9Z`} />}
      <path className={`p-vitre ${bruit(n + x * 3 + y) > 0.45 ? 'allumee' : ''}`} d={forme} />
      <path className="p-croisee" d={`M0 0V${-h - (arc ? r : 0)}M${-r} ${-h * 0.34}H${r}M${-r} ${-h * 0.68}H${r}`} />
    </g>
  );
}

/** Balustrade : petits piliers réguliers entre deux tablettes. */
const Balustrade = ({ x1, x2, y }) => (
  <>
    <path className="p-balustres" d={`M${x1} ${y + 7}H${x2}`} />
    <path className="p-clair" d={`M${x1 - 3} ${y - 1}H${x2 + 3}v4H${x1 - 3}ZM${x1 - 3} ${y + 12}H${x2 + 3}v4H${x1 - 3}Z`} />
  </>
);
const Colonne = ({ x, h, l = 12 }) => <g transform={`translate(${x} 0)`}><path className="p-clair" d={`M${-l / 2} 0 ${-l / 2 + 1.5} ${-h}H${l / 2 - 1.5}L${l / 2} 0Z`} /><path className="p-ombre" d={`M1.500 0 1 ${-h}H${l / 2 - 1.5}L${l / 2} 0Z`} opacity=".55" /><path className="p-clair" d={`M${-l / 2 - 3} ${-h}h${l + 6}v-6h${-l - 6}ZM${-l / 2 - 3} 0h${l + 6}v-5h${-l - 6}Z`} /></g>;

/** Étoffe de 48 × 30, au vent : bandes verticales ou horizontales, bannière étoilée, drapeau européen. */
const BANDES_V = { france: ['#23439c', '#f8f5ee', '#d2323a'] };
const BANDES_H = { allemagne: ['#26262b', '#c9302c', '#e8b83a'], etatsUnis: ['#c0322f', '#f8f5ee', '#c0322f', '#f8f5ee', '#c0322f', '#f8f5ee', '#c0322f'] };
const PANS = ['M0 0c6-2 11-2 16-1v30c-5-1-10-1-16 1Z', 'M16-1c6 1 10 3 16 3v30c-6 0-10-2-16-3Z', 'M32 2c6 0 10-1 16-2v30c-6 1-10 2-16 2Z'];
function Etoffe({ pays }) {
  if (pays === 'europe') return <><path d="M0 0c16-6 28 6 48 0v30c-20 6-32-6-48 0Z" fill="#1f4aa8" />{suite(12, (i) => <circle key={i} cx={24 + 9 * Math.cos(i * Math.PI / 6)} cy={15 + 9 * Math.sin(i * Math.PI / 6)} r="1.5" fill="#f5cf4b" />)}</>;
  if (BANDES_V[pays]) return BANDES_V[pays].map((c, i) => <path key={c} d={PANS[i]} fill={c} />);
  const bandes = BANDES_H[pays] ?? BANDES_H.allemagne; const e = 30 / bandes.length;
  return (
    <>
      {bandes.map((c, i) => <path key={i} d={`M0 ${i * e}c16-6 28 6 48 0v${e + 0.4}c-20 6-32-6-48 0Z`} fill={c} />)}
      {pays === 'etatsUnis' && <><path d="M0 0c8-3 14-2 21 0v15c-7-2-13-3-21 0Z" fill="#2b3f8c" />{suite(9, (i) => <circle key={i} cx={4 + (i % 3) * 6} cy={3 + Math.floor(i / 3) * 4} r="1" fill="#fff" />)}</>}
    </>
  );
}

/** Drapeau sur son mât. */
const DrapeauMat = ({ x, y, h = 70, pays }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0V${-h}`} stroke="#c9b98f" strokeWidth="3" /><circle cy={-h - 2} r="3.2" fill="#e4bd5a" />
    <g transform={`translate(1 ${-h + 3})`}><g className="p-drapeau"><Etoffe pays={pays} /></g></g>
  </g>
);

function Matignon() {
  return (
    <>
      <path className="p-toit" d="M-366-226l26-40h680l26 40Z" />
      {miroir([128, 268]).map((x) => <path key={x} className="p-cheminee" d={`M${x - 14}-262v-34h28v34ZM${x - 17}-296h34v-6h-34Z`} />)}
      <path className="p-pierre" d="M-392 0V-222H392V0Z" />
      {suite(8, (i) => <path key={i} className="p-joint" d={`M-392 ${-8 - i * 12}H392`} />)}
      <path className="p-clair" d="M-398-104H398v-9H-398ZM-400-214H400v-11H-400Z" />
      <Balustrade x1={-392} x2={392} y={-242} />
      {miroir([160, 235, 310, 385]).map((x) => <path key={x} className="p-clair" d={`M${x - 6}-242h12l-2-7c6-5 6-13-4-16-10 3-10 11-4 16Z`} />)}
      {miroir([150, 206, 262, 318, 368]).map((x, i) => <React.Fragment key={x}><Fenetre x={x} y={-6} h={66} arc n={i} /><Fenetre x={x} y={-122} h={66} n={i + 20} /></React.Fragment>)}
      <path className="p-pierre-2" d="M-108 0V-226H108V0Z" /><path className="p-ombre" d="M108 0V-222h9V0ZM-108-104H108v5H-108Z" opacity=".6" />
      {miroir([100, 42]).map((x) => <path key={x} className="p-clair" d={`M${x - 6}-104v-114h12v114ZM${x - 8} 0V-100h16V0Z`} />)}
      <path className="p-clair" d="M-122-222H122v-10H-122Z" /><path className="p-clair" d="M-122-232 0-286 122-232Z" /><path className="p-pierre" d="M-94-237 0-279 94-237Z" />
      <circle className="p-clair" cy="-251" r="13" /><path className="p-or" d="M0-262l3 7 8 .6-6 5 2 8-7-4.200-7 4.200 2-8-6-5 8-.6Z" /><path className="p-ornement" d="M-20-245c-12 5-24 5-36 4M20-245c12 5 24 5 36 4" />
      {miroir([71]).map((x) => <React.Fragment key={x}><Fenetre x={x} y={-6} h={66} arc n={3} /><Fenetre x={x} y={-122} h={66} n={5} /></React.Fragment>)}
      <Fenetre x={0} y={-118} l={34} h={72} arc n={7} />
      <Balustrade x1={-56} x2={56} y={-120} /><path className="p-ombre" d="M-62-103H62v6H-62Z" />
      <path className="p-clair" d="M-37 0V-68a37 37 0 0 1 74 0V0Z" /><path className="p-porte" d="M-29 0V-68a29 29 0 0 1 58 0V0Z" /><path className="p-croisee" d="M0 0V-97M-29-64H29" />
      <DrapeauMat x={-52} y={-250} h={66} pays="france" /><DrapeauMat x={8} y={-280} h={62} pays="europe" />
    </>
  );
}

function Elysee() {
  return (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path className="p-pierre" d="M210 0V-124H440V0Z" /><path className="p-clair" d="M206-120H446v-9H206Z" /><Balustrade x1={214} x2={438} y={-146} />
          {suite(5, (i) => <React.Fragment key={i}><path className="p-clair" d={`M${222 + i * 44} 0V-62a18 18 0 0 1 36 0V0Z`} /><path className={`p-vitre ${i % 2 ? 'allumee' : ''}`} d={`M${227 + i * 44} 0V-62a13 13 0 0 1 26 0V0Z`} /><path className="p-croisee" d={`M${240 + i * 44} 0V-75M${227 + i * 44}-40h26`} /></React.Fragment>)}
        </g>
      ))}
      <path className="p-toit" d="M-222-224l20-56h404l20 56Z" />
      {suite(5, (i) => <g key={i} transform={`translate(${-152 + i * 76} -232)`}><path className="p-clair" d="M-13 0v-22a13 13 0 0 1 26 0V0Z" /><path className={`p-vitre ${i % 2 ? '' : 'allumee'}`} d="M-8-2v-19a8 8 0 0 1 16 0v19Z" /></g>)}
      {miroir([180]).map((x) => <path key={x} className="p-cheminee" d={`M${x - 14}-276v-30h28v30ZM${x - 17}-306h34v-6h-34Z`} />)}
      <path className="p-pierre" d="M-234 0V-220H234V0Z" />{suite(8, (i) => <path key={i} className="p-joint" d={`M-234 ${-8 - i * 12}H234`} />)}
      <path className="p-clair" d="M-240-104H240v-9H-240ZM-242-214H242v-12H-242Z" />
      {miroir([142, 198]).map((x, i) => <React.Fragment key={x}><Fenetre x={x} y={-6} h={66} arc n={i + 1} /><Fenetre x={x} y={-122} h={66} fronton n={i + 9} /></React.Fragment>)}
      <path className="p-pierre-2" d="M-112 0V-222H112V0Z" />
      {miroir([0, 62]).map((x, i) => <React.Fragment key={x}><Fenetre x={x} y={-122} l={26} h={68} arc n={i + 5} />{x !== 0 && <><path className="p-clair" d={`M${x - 20} 0V-66a20 20 0 0 1 40 0V0Z`} /><path className="p-porte" d={`M${x - 15} 0V-66a15 15 0 0 1 30 0V0Z`} /><path className="p-croisee" d={`M${x} 0V-81M${x - 15}-60h30`} /></>}</React.Fragment>)}
      <path className="p-clair" d="M-30 0V-66a30 30 0 0 1 60 0V0Z" /><path className="p-porte" d="M-24 0V-66a24 24 0 0 1 48 0V0Z" /><path className="p-croisee" d="M0 0V-90M-24-62H24" />
      {miroir([32, 98]).map((x) => <Colonne key={x} x={x} h={100} l={13} />)}<path className="p-clair" d="M-116-106H116v-12H-116Z" />
      {miroir([32, 98]).map((x) => <g key={x} transform="translate(0 -118)"><Colonne x={x} h={96} l={11} /></g>)}
      <path className="p-clair" d="M-126-218H126v-12H-126ZM-126-230 0-288 126-230Z" /><path className="p-pierre" d="M-98-235 0-280 98-235Z" />
      <circle className="p-clair" cy="-250" r="13" /><path className="p-or" d="M0-261l3 7 8 .6-6 5 2 8-7-4.200-7 4.200 2-8-6-5 8-.6Z" /><path className="p-ornement" d="M-20-244c-12 5-24 5-36 4M20-244c12 5 24 5 36 4" />
      <DrapeauMat x={0} y={-286} h={76} pays="france" /><DrapeauMat x={-196} y={-252} h={58} pays="europe" />
    </>
  );
}

function Chancellerie() {
  return (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path className="p-pierre" d="M176 0V-112H470V0Z" />{suite(13, (i) => <path key={i} className={`p-vitre ${bruit(i + 40) > 0.5 ? 'allumee' : ''}`} d={`M${186 + i * 22} -8v-96h16v96Z`} />)}<path className="p-clair" d="M176-112H474v-8H176ZM176-60H470v5H176Z" />
        </g>
      ))}
      <path className="p-clair" d="M-196 0V-292H196V0Z" /><path className="p-pierre" d="M-196-292H196v12H-196Z" />
      <clipPath id="p-cube"><path d="M-184 0V-272H184V0Z" /></clipPath>
      <g clipPath="url(#p-cube)"><circle cx="-128" cy="-166" r="92" className="p-vitre" /><circle cx="128" cy="-166" r="92" className="p-vitre" /><path className="p-croisee" d="M-200-120H200M-200-166H200M-200-212H200" /></g>
      <path className="p-vitre allumee" d="M-104 0V-268H104V0Z" /><path className="p-vitre" d="M-104-150H104v44H-104ZM-104-238H104v30H-104Z" opacity=".55" />
      {suite(9, (i) => <path key={i} className="p-croisee" d={`M${-104 + i * 26} 0V-268`} />)}{suite(6, (i) => <path key={i} className="p-croisee" d={`M-104 ${-44 * (i + 1)}H104`} />)}
      {miroir([118, 152, 214, 250]).map((x, i) => <g key={x} transform={`translate(${x} 0)`}><path className="p-clair" d={`M-9 0c4-40-6-80 0-${i % 2 ? 150 : 190}h18c-6 60 4 110 0 ${i % 2 ? 150 : 190}Z`} /><g className="p-feuillage-2" transform={`translate(0 ${i % 2 ? -156 : -196})`}><circle r="13" /><circle cx="-9" cy="5" r="8" /><circle cx="9" cy="5" r="8" /></g></g>)}
      <path className="p-clair" d="M-64-58H64v-9H-64Z" /><path className="p-porte" d="M-40 0v-56h80V0Z" /><path className="p-croisee" d="M0 0v-56M-20 0v-56M20 0v-56" />
      <DrapeauMat x={-70} y={-292} h={74} pays="allemagne" /><DrapeauMat x={30} y={-292} h={74} pays="europe" />
    </>
  );
}

function MaisonBlanche() {
  return (
    <>
      <path className="p-pierre" d="M-346 0V-206H346V0Z" /><path className="p-clair" d="M-352-196H352v-11H-352ZM-350-104H350v-6H-350Z" /><Balustrade x1={-346} x2={346} y={-224} />
      {miroir([110, 230]).map((x) => <path key={x} className="p-cheminee clair" d={`M${x - 18}-222v-32h36v32ZM${x - 21}-254h42v-6h-42Z`} />)}
      {miroir([138, 188, 238, 288, 330]).map((x, i) => <React.Fragment key={x}><Fenetre x={x} y={-14} h={62} l={21} fronton n={i} /><Fenetre x={x} y={-122} h={52} l={21} n={i + 30} /></React.Fragment>)}
      <path className="p-ombre" d="M-112 0V-200H112V0Z" opacity=".5" />{miroir([72]).map((x) => <React.Fragment key={x}><Fenetre x={x} y={-14} h={62} n={2} /><Fenetre x={x} y={-122} h={52} n={4} /></React.Fragment>)}
      <path className="p-clair" d="M-34 0v-84a34 26 0 0 1 68 0V0Z" /><path className="p-porte" d="M-26 0v-82a26 20 0 0 1 52 0V0Z" /><path className="p-croisee" d="M0 0v-100M-26-76h52" />
      <path className="p-lanterne" d="M-7-128h14l3 20h-20Z" /><path className="p-croisee" d="M0-196v68" />
      {miroir([38, 104]).map((x) => <Colonne key={x} x={x} h={188} l={17} />)}
      <path className="p-clair" d="M-124-194H124v-14H-124ZM-124-208 0-266 124-208Z" /><path className="p-pierre" d="M-94-213 0-257 94-213Z" />
      <DrapeauMat x={0} y={-262} h={84} pays="etatsUnis" />
    </>
  );
}

/** Façades éclairées la nuit : le halo s'arrête au contour de chaque bâtiment. */
const ECLAIRAGE = {
  matignon: 'M-400 0V-230H400V0Z', elysee: 'M-446 0V-133H-222V-224H222V-133H446V0Z',
  allemagne: 'M-474 0V-120H-196V-292H196V-120H474V0Z', etatsUnis: 'M-352 0V-207H352V0Z',
};
const PALAIS = { matignon: Matignon, elysee: Elysee, allemagne: Chancellerie, etatsUnis: MaisonBlanche };

/** Garde d'honneur, casque à crinière (palais français). */
const Garde = ({ x, y, e = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${e})`}>
    <ellipse rx="13" ry="3.500" fill="#000" opacity=".22" /><path d="M-7 0-6-30H6L7 0H2L0-24-2 0Z" fill="#f3efe4" /><path d="M-8 0v-12h7V0ZM1 0v-12h7V0Z" fill="#15161c" />
    <path d="M-10-28-9-54q9-6 18 0l1 26Z" fill="#1d2b5c" /><path d="M-4-54h8l-1 22h-6Z" fill="#c0322f" /><path d="M-9-53 8-30M9-53-8-30" stroke="#f3efe4" strokeWidth="2" /><path d="M-10-32h20v4h-20Z" fill="#f3efe4" />
    <circle cy="-61" r="5.500" fill="#e2b48e" /><path d="M-7-61q-1-12 7-12t7 12l-2-1h-10Z" fill="#d3a63c" /><path d="M0-73v-6q7-2 6 9 1 9 5 16-7 3-8-7-1-8-3-12Z" fill="#b3202c" /><path d="M11-34 13-74" stroke="#e8edf2" strokeWidth="2" /><path d="M9-36h6" stroke="#d3a63c" strokeWidth="3" />
  </g>
);

/** Presse derrière son cordon : silhouettes, caméras et flashs. */
const Presse = ({ x, y, sens = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${sens} 1)`}>
    {[[0, 0, '#2c3650'], [30, 6, '#48324a'], [62, 1, '#24474d'], [94, 7, '#4d4034'], [124, 2, '#2b2f45'], [152, 8, '#513140']].map(([dx, dy, c], i) => (
      <g key={i} transform={`translate(${dx} ${dy})`}><path d="M-13 34v-22q0-15 13-15t13 15v22Z" fill={c} /><circle cy="-11" r="8" fill={['#d9a47c', '#8b5a3c', '#e4b792', '#6d4630', '#d2a07a', '#b57a55'][i]} /><path d={['M-8-12q0-9 8-9t8 9q-8-5-16 0Z', 'M-9-8q-1-13 9-13t9 13l-3-6h-12Z', 'M-8-13q1-8 8-8t8 8Z'][i % 3]} fill={['#33241c', '#17130f', '#7a4b26'][i % 3]} />
        {i % 2 === 0 ? <><path d="M-22-15h15v11h-15Z" fill="#14171f" /><circle cx="-23" cy="-9.500" r="4" fill="#5b6780" /><circle className="p-flash" style={{ animationDelay: `${i * 0.9 + 0.4}s` }} cx="-24" cy="-10" r="17" fill="#fff" /></> : <><path d="M-9 4-24-10" stroke={c} strokeWidth="6" strokeLinecap="round" /><path d="M-24-10-31-17" stroke="#c22f2f" strokeWidth="6" strokeLinecap="round" /></>}
      </g>
    ))}
    <path d="M-34 22v26M24 24v26M82 24v26M140 24v26M180 24v26" stroke="#c99a3b" strokeWidth="4" strokeLinecap="round" /><path d="M-34 26q29 14 58 0 29 14 58 0 29 14 58 0 20 10 40 0" fill="none" stroke="#a5232d" strokeWidth="4.500" />
  </g>
);

const Voiture = ({ x, y, pays }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="p-voiture">
      <ellipse cx="92" cy="45" rx="104" ry="7" fill="#000" opacity=".26" />
      <path d="M2 38c-4-14 2-22 20-24 16-2 20-4 34-12C68-4 82-6 102-6c22 0 32 8 46 20 20 2 34 6 36 16l1 8Z" fill="#171b26" /><path d="M46 12C60 2 70-1 84-1v14ZM90-1h13c16 0 25 6 35 14H90Z" fill="#5b7391" /><path d="M46 12C60 2 70-1 84-1L66 12Z" fill="#8fa9c4" opacity=".6" /><path d="M8 24h170" stroke="#39425a" strokeWidth="2" /><path d="M2 28h11v6H1ZM178 26h7l1 7h-8Z" fill="#ffe3a0" /><path d="M98 18h12" stroke="#7d879d" strokeWidth="2.500" strokeLinecap="round" />
      {[42, 146].map((cx) => <g key={cx} transform={`translate(${cx} 38)`}><circle r="13" fill="#0c0e14" /><circle r="7" fill="#a3adbd" /><circle r="2.500" fill="#39425a" /></g>)}
      <path d="M22 14V-12" stroke="#c9b98f" strokeWidth="1.8" /><g transform="translate(22 -12) scale(.34)"><Etoffe pays={pays} /></g>
    </g>
  </g>
);

/** Vous, de dos, au bas du tapis rouge. */
const Joueur = ({ x, y, e = 1 }) => (
  <g className="p-joueur" transform={`translate(${x} ${y}) scale(${e})`}>
    <ellipse rx="20" ry="5" fill="#000" opacity=".28" /><path d="M-9 0-8-40h16L9 0H2L0-30-2 0Z" fill="#141a2e" /><path d="M-19-34c-2-30 4-44 19-46 15 2 21 16 19 46l-6 2-3-22 3 32h-26l3-32-3 22Z" fill="#1d2747" /><path d="M0-78v54" stroke="#121830" strokeWidth="1.800" />
    <path d="M-6-78h12v-8H-6Z" fill="#c99a78" /><circle cy="-92" r="10" fill="#c99a78" /><path d="M-11-90c-2-16 24-16 22 0-1 8-5 10-11 10s-10-2-11-10Z" fill="#3a2a20" /><path d="M15-38h17v14H15Z" fill="#6b4426" /><path d="M20-38v-4h7v4" fill="none" stroke="#4a2d17" strokeWidth="2" />
  </g>
);

const Oranger = ({ x, y, e = 1 }) => <g transform={`translate(${x} ${y}) scale(${e})`}><ellipse rx="24" ry="5" fill="#000" opacity=".16" /><path className="p-clair" d="M-17 0v-26h34V0Z" /><path className="p-ombre" d="M-17-26h34v5h-34ZM-13-17h26v13h-26Z" opacity=".5" /><path d="M-2.500-24v-20h5v20Z" fill="#6a4d3a" /><g className="p-feuillage-1"><circle cy="-60" r="25" /></g><g className="p-feuillage-2"><circle cx="-7" cy="-67" r="13" /></g></g>;
const Arbre = ({ x, y, e = 1, roux = false }) => <g transform={`translate(${x} ${y}) scale(${e})`}><path d="M-5 0-3-46h6l2 46Z" fill="#5f4534" /><g className={`p-arbre-1 ${roux ? 'roux' : ''}`}><circle cy="-92" r="30" /><circle cx="-25" cy="-70" r="24" /><circle cx="25" cy="-68" r="25" /><circle cy="-60" r="25" /></g><g className={`p-arbre-2 ${roux ? 'roux' : ''}`}><circle cx="-9" cy="-101" r="15" /><circle cx="-29" cy="-78" r="11" /><circle cx="17" cy="-80" r="12" /></g></g>;
const Nuage = ({ x, y, e }) => <g transform={`translate(${x} ${y}) scale(${e})`}><ellipse rx="58" ry="17" /><ellipse cx="-22" cy="-13" rx="27" ry="18" /><ellipse cx="17" cy="-19" rx="33" ry="24" /></g>;

/** Silhouette de la ville, au loin. */
const Horizon = ({ pays }) => (
  <g className="p-loin">
    <path d="M0 470v-44l60-10 40 8 70-22 60 16 80-10 60 14 90-24 70 20 110-12 70 14 90-20 80 18 110-12 80 14 100-24 80 18 90-10 80 16 90-14v74Z" />
    {pays === 'france' && <path transform="translate(640 432)" d="M-48 26C-24-8-9-90-4-196h8C9-90 24-8 48 26H28C22 8 12-2 0-2S-22 8-28 26ZM-20-40h40v6h-40ZM-11-104h22v5h-22Z" />}
    {pays === 'allemagne' && <path transform="translate(640 432)" d="M-6 20-2.500-130h5L6 20ZM0-148a17 17 0 1 1 .1 0ZM-2-164 0-240 2-164Z" />}
    {pays === 'etatsUnis' && <path transform="translate(560 432)" d="M-10 20-6-190 0-206 6-190 10 20Z" />}
  </g>
);

/** Cadrage : large sur ordinateur (le palais à droite du panneau), serré sur téléphone. */
export const CADRAGES = { large: '0 0 1600 760', serre: '536 50 1048 694' };
/** Le soleil ou la lune : sur téléphone, plus bas, pour ne pas passer derrière les boutons du son et des réglages. */
const ASTRE = { large: { cx: 1392, cy: 152 }, serre: { cx: 1508, cy: 270 } };

export default function Perron({ pays = 'france', palais = 'matignon', cadrage = 'large' }) {
  const Palais = PALAIS[palais] ?? Matignon;
  return (
    <svg className={`perron perron-${palais}`} viewBox={CADRAGES[cadrage]} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="p-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="p-ciel-1" /><stop offset=".62" className="p-ciel-2" /><stop offset=".8" className="p-ciel-3" /></linearGradient>
        <linearGradient id="p-tapis" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d1722" /><stop offset="1" stopColor="#cc2f38" /></linearGradient>
        <linearGradient id="p-projecteurs" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffcf7a" stopOpacity=".62" /><stop offset="1" stopColor="#ffcf7a" stopOpacity="0" /></linearGradient>
        <radialGradient id="p-lueur"><stop offset="0" className="p-lueur-1" /><stop offset="1" className="p-lueur-2" /></radialGradient>
      </defs>
      <rect width="1600" height="760" fill="url(#p-ciel)" />
      <g className="p-etoiles" fill="#fff">{suite(70, (i) => <circle key={i} cx={bruit(i) * 1600} cy={bruit(i + 99) * 330} r={0.8 + bruit(i + 7) * 1.4} opacity={0.35 + bruit(i + 3) * 0.6} />)}</g>
      <ellipse cx="1060" cy="430" rx="720" ry="330" fill="url(#p-lueur)" /><circle className="p-astre" {...ASTRE[cadrage]} r="42" />
      <g className="p-nuages"><Nuage x={300} y={120} e={1.300} /><Nuage x={780} y={86} e={0.9} /><Nuage x={1240} y={112} e={1.150} /><Nuage x={1500} y={196} e={0.8} /><Nuage x={560} y={200} e={0.7} /></g>
      <g className="p-oiseaux" fill="none" strokeWidth="3" strokeLinecap="round"><path d="M0 0q7-8 12 0 6-8 12 0M42 18q6-7 10 0 5-7 10 0M70-8q6-7 10 0 5-7 10 0" /></g>
      <Horizon pays={pays} />
      {[[70, 1.250], [190, 1.050], [300, 1.200], [420, 1], [530, 1.150], [636, 1.050], [1474, 1.150], [1562, 1.300]].map(([x, e], i) => <Arbre key={x} x={x} y={540} e={e} roux={i % 3 === 1} />)}
      <path className="p-haie" d="M0 548v-30q400-14 800-6h800v36Z" />
      <path className="p-cour" d="M0 546H1600V760H0Z" /><path className="p-herbe" d="M0 556H640L380 760H0Z" />
      <path className="p-gravier" d="M1060 560 420 760M1060 560 720 760M1060 560 1400 760M1060 560 1700 760M0 604h1600M0 664h1600" />
      <g transform="translate(1060 544)"><Palais /><path className="p-projecteurs" d={ECLAIRAGE[palais] ?? ECLAIRAGE.matignon} fill="url(#p-projecteurs)" /></g>
      <path className="p-clair" d="M906 544h308v9H906ZM894 553h332v10H894ZM882 563h356v11H882Z" /><path className="p-ombre" d="M906 550h308v3H906ZM894 560h332v3H894ZM882 571h356v3H882Z" opacity=".6" />
      <path d="M1032 544h56l4 30 92 186H936l92-186Z" fill="url(#p-tapis)" /><path d="M1032 544h56l1 9h-58ZM1030 562h60l1 9h-62Z" fill="#000" opacity=".12" /><path d="M1037 544 1033 574 948 760M1083 544 1087 574 1172 760" fill="none" stroke="#e4bd5a" strokeWidth="3.500" opacity=".85" />
      {palais === 'matignon' || palais === 'elysee' ? <><Garde x={1008} y={598} e={1.050} /><Garde x={1112} y={598} e={1.050} /><Garde x={972} y={664} e={1.300} /><Garde x={1148} y={664} e={1.300} /></> : null}
      <Oranger x={870} y={590} e={1.050} /><Oranger x={1250} y={590} e={1.050} /><Oranger x={796} y={584} e={0.95} /><Oranger x={1324} y={584} e={0.95} />
      <Voiture x={1236} y={640} pays={pays} /><Presse x={738} y={652} />
      <Joueur x={1060} y={716} e={1.150} />
    </svg>
  );
}
