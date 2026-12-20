/**
 * Le nucléaire en 3D (three.js) : l'EPR de Flamanville 3 et une paire d'EPR2.
 *
 * Proportions d'après les chiffres publiés : bâtiment réacteur d'environ 54 m
 * de diamètre et 60 m de haut (Bouygues Construction), double enceinte de
 * béton de 2,6 m au total (Connaissance des énergies), couvercle de cuve
 * d'environ 5,75 m de diamètre (EDF), quatre boucles primaires, récupérateur
 * de corium d'environ 170 m² (IRSN), turbine Arabelle à un corps haute et
 * moyenne pression et trois corps basse pression (rapport de sûreté de
 * Flamanville 3). La disposition des bâtiments autour du réacteur et
 * l'intérieur sont simplifiés. Pour l'EPR2, dont les plans détaillés ne sont
 * pas publics, on reprend l'EPR avec une enceinte à paroi unique doublée d'une
 * peau métallique et trois bâtiments de sauvegarde au lieu de quatre.
 *
 * Unité : le mètre, puis mise à l'échelle de la scène. Repère d'une tranche :
 * bâtiment réacteur au centre, salle des machines vers la mer ou le fleuve
 * (+z), vue en coupe ouverte du côté −x.
 */
import { pieces, tronc } from './modeles.js';
import { tubeEntre } from './formes.js';
import { textureSol } from './rendu.js';

const SOL = -1.6; // niveau du sol dans la scène
const TAU = Math.PI * 2;
const RI = 22.6; // rayon intérieur de l'enceinte, sur la peau métallique
const COTE = 205; // trait de côte ou berge (z), devant la station de pompage
const LEVAGE = 8; // distance du crochet du pont polaire au bas du couvercle (palonnier compris)
const LARGEUR = 5000; // largeur du décor (m) : ses bords se perdent dans la brume
const ECHELLE = 0.05; // 1 unité de scène = 20 m

/** Sites : falaise (granite à Flamanville, craie dans le pays de Caux) et refroidissement par la mer ou un fleuve. */
const LIEUX = {
  flamanville: { nom: 'Flamanville', mer: true, falaise: 'granite' },
  penly: { nom: 'Penly', mer: true, falaise: 'craie' },
  paluel: { nom: 'Paluel', mer: true, falaise: 'craie' },
  gravelines: { nom: 'Gravelines', mer: true },
};
const VOISINS = {
  flamanville: { texte: 'Flamanville 1 et 2 (1 330 MW, 1985 et 1986)', mw: [1330, 1330] },
  penly: { texte: 'Penly 1 et 2 (1 330 MW, 1990 et 1992)', mw: [1330, 1330] },
};

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------

function hasard(graine) {
  let g = Math.abs(Math.floor(graine)) % 2147483646 + 1;
  return () => { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; };
}

function toile(taille = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  return [c, c.getContext('2d')];
}

/** Texture répétée, à poser sur des géométries dont les coordonnées de texture sont en mètres. */
function enTexture(THREE, c, metres) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.repeat.set(1 / metres, 1 / metres);
  return t;
}

/** Béton banché : grain, reprises de bétonnage horizontales, coulures. */
function textureBeton(THREE, { fond = '#dcd8cf', reprises = 10, graine = 3, metres = 30 } = {}) {
  const [c, x] = toile();
  x.fillStyle = fond;
  x.fillRect(0, 0, 256, 256);
  const h = hasard(graine * 7919);
  for (let k = 0; k < 1600; k++) { x.fillStyle = `rgba(${h() > 0.5 ? '255,255,255' : '60,56,48'},${0.03 + h() * 0.05})`; x.fillRect(h() * 256, h() * 256, 1 + h() * 5, 1 + h() * 3); }
  x.fillStyle = 'rgba(70,66,58,0.18)';
  for (let i = 1; i <= reprises; i++) x.fillRect(0, Math.round((i * 256) / reprises) - 1, 256, 1.4);
  for (let k = 0; k < 30; k++) {
    const cx = h() * 256, y0 = h() * 256, l = 25 + h() * 80;
    const g = x.createLinearGradient(0, y0, 0, y0 + l);
    g.addColorStop(0, 'rgba(55,52,46,0.12)');
    g.addColorStop(1, 'rgba(55,52,46,0)');
    x.fillStyle = g;
    x.fillRect(cx, y0, 1.5 + h() * 4, l);
  }
  return enTexture(THREE, c, metres);
}

/** Façade de bâtiment industriel en béton : panneaux, joints et rares baies (bâtiments de sûreté presque aveugles). */
function textureFacade(THREE, { fond = '#d2cec6', graine = 7, metres = 24 } = {}) {
  const [c, x] = toile();
  x.fillStyle = fond;
  x.fillRect(0, 0, 256, 256);
  const h = hasard(graine * 131);
  for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(${h() > 0.5 ? '255,255,255' : '70,66,58'},${0.03 + h() * 0.04})`; x.fillRect(h() * 256, h() * 256, 1 + h() * 4, 1 + h() * 3); }
  x.strokeStyle = 'rgba(80,76,68,0.22)';
  x.lineWidth = 1.2;
  for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
  for (let j = 0; j <= 256; j += 43) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
  for (let k = 0; k < 7; k++) {
    const bx = Math.floor(h() * 8) * 32 + 9, by = Math.floor(h() * 6) * 43 + 14;
    x.fillStyle = '#4a5866';
    x.fillRect(bx, by, 14, 9);
    x.fillStyle = 'rgba(255,255,255,0.25)';
    x.fillRect(bx, by, 14, 2);
  }
  return enTexture(THREE, c, metres);
}

/** Bardage métallique nervuré (salle des machines). */
function textureBardage(THREE, { fond = '#c0c8d0', metres = 12 } = {}) {
  const [c, x] = toile();
  x.fillStyle = fond;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 8) {
    x.fillStyle = 'rgba(70,80,92,0.16)';
    x.fillRect(i, 0, 2, 256);
    x.fillStyle = 'rgba(255,255,255,0.35)';
    x.fillRect(i + 2, 0, 1, 256);
  }
  x.fillStyle = 'rgba(60,70,80,0.18)';
  x.fillRect(0, 126, 256, 3);
  return enTexture(THREE, c, metres);
}

/** Ferraillage du radier, vu de dessus (chantier). */
function textureFerraillage(THREE) {
  const [c, x] = toile();
  x.fillStyle = '#8f8a80';
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#a4552c';
  x.lineWidth = 2;
  for (let i = 0; i <= 256; i += 10) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke();
  }
  return enTexture(THREE, c, 6);
}

/** Tirets lumineux qui défilent le long d'un circuit (sens de l'écoulement). */
function textureFlux(THREE) {
  const [c, x] = toile(64);
  x.fillStyle = 'rgba(255,255,255,0.45)';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(255,255,255,1)';
  x.fillRect(0, 0, 30, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function materiaux(THREE) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
  return {
    beton: std(0xffffff, { map: textureBeton(THREE, { fond: '#c2bdb2', graine: 3 }), roughness: 0.92 }),
    bunker: std(0xffffff, { map: textureBeton(THREE, { fond: '#b3ada2', graine: 5, reprises: 8 }), roughness: 0.92 }),
    facade: std(0xffffff, { map: textureFacade(THREE) }),
    bardage: std(0xffffff, { map: textureBardage(THREE), roughness: 0.6, metalness: 0.15 }),
    bandeau: std(0x2f5f8f, { roughness: 0.5, metalness: 0.2 }),
    toit: std(0x6e7276, { roughness: 0.95 }),
    coupe: std(0xb3a995, { roughness: 0.95, side: THREE.DoubleSide }),
    coupeAcier: std(0x5f656c, { metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }),
    acier: std(0xb4bac1, { metalness: 0.55, roughness: 0.38 }),
    acierSombre: std(0x7d838a, { metalness: 0.6, roughness: 0.42 }),
    peau: std(0xd2d7dc, { metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide }),
    gv: std(0xe6e9ec, { metalness: 0.25, roughness: 0.45 }),
    cuve: std(0x8e959d, { metalness: 0.7, roughness: 0.35 }),
    moteur: std(0x4f6f8f, { metalness: 0.3, roughness: 0.5 }),
    ancien: std(0x6c7178, { metalness: 0.6, roughness: 0.5 }),
    neuf: std(0xc6cfd9, { metalness: 0.8, roughness: 0.22 }),
    combustible: std(0xe0a43a, { roughness: 0.5, metalness: 0.2, emissive: 0x7a3d00, emissiveIntensity: 0 }),
    fonte: std(0x4b4f55, { metalness: 0.4, roughness: 0.6 }),
    sacrificiel: std(0xcdb995, { roughness: 0.95 }),
    eau: std(0x2f86c0, { roughness: 0.1, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    jaune: std(0xe2b12c, { roughness: 0.6, metalness: 0.2 }),
    rouge: std(0xc8392b, { roughness: 0.55, metalness: 0.2 }),
    transfo: std(0x6d7a6e, { roughness: 0.7, metalness: 0.3 }),
    conteneur: std(0xffffff, { roughness: 0.7 }),
    ferraillage: std(0xffffff, { map: textureFerraillage(THREE), roughness: 0.9 }),
    fantome: std(0xe6eef5, { transparent: true, opacity: 0.14, depthWrite: false, roughness: 0.6 }),
    asphalte: std(0x56595d, { roughness: 0.9 }),
    roche: std(0x6f6b64, { roughness: 0.95, flatShading: true }),
    falaise: std(0xffffff, { vertexColors: true, roughness: 0.95, flatShading: true }),
    mer: std(0x3a7393, { roughness: 0.3 }),
    fleuve: std(0x4d7a86, { roughness: 0.15, metalness: 0.05 }),
    ligne: new THREE.LineBasicMaterial({ color: 0x33373b }),
  };
}

/** Matériau de sol (bruit de valeur) dont la texture couvre un plan de l × p mètres par carreaux d'environ 40 m. */
function materiauSol(THREE, teintes, graine, l, p) {
  const t = textureSol(THREE, { teintes, graine, taille: 256, repetition: 1 });
  t.repeat.set(l / 40, p / 40);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.97 });
}

const SOLS = { plateforme: ['#848379', '#908f86', '#9d9b92'], herbe: ['#5d7038', '#6b8044', '#7a8f50'], terre: ['#6d5a42', '#806a4e', '#93805f'] };

/** Géométrie de plan ; au-delà de 1 000 m, copiée en BufferGeometry pour que la visionneuse ne la prenne pas pour la mer. */
function plan(THREE, l, p, sl = 1, sp = 1) {
  const g = new THREE.PlaneGeometry(l, p, sl, sp);
  if (l < 1000) return g;
  const copie = new THREE.BufferGeometry().copy(g);
  g.dispose();
  return copie;
}

/** Plan horizontal (l × p mètres) centré en (x, z), à la hauteur y. */
function dalle(THREE, materiau, [x1, z1, x2, z2], y = 0.05) {
  const m = new THREE.Mesh(plan(THREE, x2 - x1, z2 - z1), materiau);
  m.rotation.x = -Math.PI / 2;
  m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  m.userData.sansOmbrePortee = true;
  return m;
}

/** Coordonnées de texture en mètres sur les six faces d'un pavé (ordre de BoxGeometry : +x, −x, +y, −y, +z, −z). */
function uvMetres(geo, l, h, p) {
  const uv = geo.attributes.uv;
  const dims = [[p, h], [p, h], [l, p], [l, p], [l, h], [l, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  uv.needsUpdate = true;
  return geo;
}

/** Pavé [x1, z1, x2, z2] de hauteur h posé en y0 ; matériau unique ou { mur, toit }. */
function bloc(THREE, mats, [x1, z1, x2, z2], h, y0 = 0) {
  const l = x2 - x1, p = z2 - z1;
  const m = mats.isMaterial ? mats : [mats.mur, mats.mur, mats.toit, mats.toit, mats.mur, mats.mur];
  const mesh = new THREE.Mesh(uvMetres(new THREE.BoxGeometry(l, h, p), l, h, p), m);
  mesh.position.set((x1 + x2) / 2, y0 + h / 2, (z1 + z2) / 2);
  return mesh;
}

/**
 * Bâtiment accolé au bâtiment réacteur : emprise rectangulaire dont la partie
 * comprise dans le cercle de rayon `rayon` (centré sur le réacteur) épouse ce
 * cercle, arêtes hautes arrondies (aspect « bunker » des bâtiments protégés).
 */
function batimentAccole(THREE, mats, [x1, z1, x2, z2], h, { rayon = 0, arrondi = 1.2 } = {}) {
  const pts = [];
  const cotes = [[x1, z1, x2, z1], [x2, z1, x2, z2], [x2, z2, x1, z2], [x1, z2, x1, z1]];
  for (const [a, b, c, d] of cotes) {
    const L = Math.hypot(c - a, d - b), n = Math.max(1, Math.ceil(L / 1.5));
    for (let i = 0; i < n; i++) {
      let x = a + ((c - a) * i) / n, z = b + ((d - b) * i) / n;
      const r = Math.hypot(x, z);
      if (rayon && r < rayon) { x *= rayon / r; z *= rayon / r; }
      const dernier = pts.at(-1);
      if (!dernier || Math.hypot(dernier.x - x, dernier.y + z) > 0.05) pts.push(new THREE.Vector2(x, -z));
    }
  }
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
    depth: Math.max(0.1, h - 2 * arrondi), bevelEnabled: arrondi > 0, bevelThickness: arrondi, bevelSize: arrondi, bevelOffset: -arrondi, bevelSegments: 2, curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, arrondi, 0);
  return new THREE.Mesh(geo, [mats.toit, mats.mur]);
}

// Profils (r, y) des solides de révolution. Les points doublés marquent les arêtes vives.
const profilAnneau = (r1, r2, y1, y2) => [[r1, y1], [r2, y1], [r2, y1], [r2, y2], [r2, y2], [r1, y2], [r1, y2], [r1, y1]];

/** Dôme elliptique de rayon r, de flèche f et d'épaisseur ep, posé en y = 0. */
function profilDome(r, ep, f, n = 14) {
  const ri = r - ep, fi = f - ep;
  const P = [[r, 0]];
  for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI / 2; P.push([i === n ? 0 : r * Math.cos(a), f * Math.sin(a)]); }
  P.push([0, f], [0, fi], [0, fi]);
  for (let i = n - 1; i >= 0; i--) { const a = (i / n) * Math.PI / 2; P.push([ri * Math.cos(a), fi * Math.sin(a)]); }
  P.push([ri, 0], [r, 0]);
  return P;
}

/** Enceinte complète : fût de hauteur h et dôme de flèche f. */
function profilCoque(r, ep, h, f, n = 14) {
  const ri = r - ep, fi = f - ep;
  const P = [[ri, 0], [r, 0], [r, 0], [r, h]];
  for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI / 2; P.push([i === n ? 0 : r * Math.cos(a), h + f * Math.sin(a)]); }
  P.push([0, h + f], [0, h + fi], [0, h + fi]);
  for (let i = n - 1; i >= 0; i--) { const a = (i / n) * Math.PI / 2; P.push([ri * Math.cos(a), h + fi * Math.sin(a)]); }
  P.push([ri, 0]);
  return P;
}

/** Cuve : fond hémisphérique, virole, bride ; épaisseur d'environ 25 cm. */
function profilCuve() {
  const P = [[0, 2.6]];
  for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); P.push([2.75 * Math.cos(a), 5.35 + 2.75 * Math.sin(a)]); }
  P.push([2.75, 15.6], [2.75, 15.6], [3.05, 15.6], [3.05, 15.6], [3.05, 16.6], [3.05, 16.6], [2.5, 16.6], [2.5, 16.6], [2.5, 5.35]);
  for (let i = 7; i >= 0; i--) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); P.push([i === 0 ? 0 : 2.5 * Math.cos(a), 5.35 + 2.5 * Math.sin(a)]); }
  return P;
}

/** Générateur de vapeur : boîte à eau hémisphérique, partie basse (faisceau de tubes), cône, ballon supérieur. */
function profilGV() {
  const P = [[0, 0]];
  for (let i = 1; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); P.push([1.75 * Math.cos(a), 1.75 + 1.75 * Math.sin(a)]); }
  P.push([1.75, 14.5], [2.45, 17.5], [2.45, 21.5]);
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); P.push([i === 6 ? 0 : 2.45 * Math.cos(a), 21.5 + 1.9 * Math.sin(a)]); }
  return P;
}

/** Cylindre à fonds hémisphériques (pressuriseur) de rayon r et de hauteur totale h. */
function profilCapsule(r, h) {
  const P = [[0, 0]];
  for (let i = 1; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); P.push([r * Math.cos(a), r + r * Math.sin(a)]); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); P.push([i === 6 ? 0 : r * Math.cos(a), h - r + r * Math.sin(a)]); }
  return P;
}

/**
 * Solide de révolution autour de l'axe vertical, entier ou ouvert (angle < 2π) ;
 * les faces de coupe sont alors fermées par le profil (matériau `coupe`).
 * Angle φ : x = r sin φ, z = r cos φ ; la moitié φ ∈ [0, π] est du côté x ≥ 0.
 * Coordonnées de texture en mètres (le long des parallèles et du profil).
 */
function revolution(THREE, profil, materiau, { debut = 0, angle = TAU, segments = 64, coupe = null } = {}) {
  const pts = profil.map(([r, y]) => new THREE.Vector2(r, y));
  const n = Math.max(3, Math.round((segments * angle) / TAU));
  const geo = new THREE.LatheGeometry(pts, n, debut, angle);
  const L = [0];
  for (let j = 1; j < pts.length; j++) L.push(L[j - 1] + pts[j].distanceTo(pts[j - 1]));
  const rRef = Math.max(...profil.map(([r]) => r));
  const uv = geo.attributes.uv;
  for (let i = 0; i <= n; i++) for (let j = 0; j < pts.length; j++) uv.setXY(i * pts.length + j, (i / n) * angle * rRef, L[j]);
  uv.needsUpdate = true;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, materiau));
  if (coupe && angle < TAU - 1e-6) {
    const contour = [];
    for (const [r, y] of profil) {
      const d = contour.at(-1);
      if (!d || Math.hypot(d.x - r, d.y - y) > 1e-4) contour.push(new THREE.Vector2(r, y));
    }
    if (contour.length > 2 && contour[0].distanceTo(contour.at(-1)) < 1e-4) contour.pop();
    const forme = new THREE.ShapeGeometry(new THREE.Shape(contour));
    for (const phi of [debut, debut + angle]) {
      const c = new THREE.Mesh(forme, coupe);
      c.rotation.y = phi - Math.PI / 2; // le plan du profil (r, y) tourné à l'angle φ
      g.add(c);
    }
  }
  return g;
}

/** Cylindre unité orienté entre deux points (câbles, élingues), mis à jour à chaque image. */
function orienter(mesh, a, b) {
  const d = b.clone().sub(a);
  const l = Math.max(0.01, d.length());
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.scale.set(1, l, 1);
  mesh.quaternion.setFromUnitVectors(a.clone().set(0, 1, 0), d.normalize());
}

const lisse = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

// ---------------------------------------------------------------------------
// Intérieur du bâtiment réacteur
// ---------------------------------------------------------------------------

/** Couvercle de cuve : bride, calotte (environ 5,75 m de diamètre) et tubes des mécanismes de commande des grappes. */
function couvercle(THREE, materiau, M) {
  const g = new THREE.Group();
  const bride = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.45, 40), materiau);
  bride.position.y = 0.225;
  const calotte = new THREE.Mesh(new THREE.SphereGeometry(2.875, 40, 12, 0, TAU, 0, Math.PI / 2), materiau);
  calotte.scale.y = 0.72;
  calotte.position.y = 0.45;
  g.add(bride, calotte);
  const grille = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) grille.push([i * 0.42, j * 0.42]);
  grille.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const tubes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 8), M.acierSombre, 89);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Vector3();
  grille.slice(0, 89).forEach(([x, z], i) => {
    const rho = Math.hypot(x, z) / 2.875;
    const base = 0.45 + 2.07 * Math.sqrt(Math.max(0, 1 - rho * rho));
    const haut = 6.4 - base;
    tubes.setMatrixAt(i, m.compose(v.set(x, base + haut / 2, z), q, e.set(1, haut, 1)));
  });
  g.add(tubes);
  return g;
}

/**
 * Intérieur (moitié du côté x ≥ 0 pour les planchers, le puits de cuve et la
 * cuve, ouverts sur la coupe) : radier, réservoir d'eau IRWST, récupérateur de
 * corium, cuve et cœur, quatre boucles (générateurs de vapeur, pompes
 * primaires), pressuriseur, pont polaire.
 */
function interieur(THREE, M, { detaille = false } = {}) {
  const g = new THREE.Group();
  const arr = { debut: 0, angle: Math.PI, coupe: M.coupe };
  const res = { groupe: g, ancres: {} };
  // Radier, plancher intermédiaire, plancher de service (25-26 m), puits de cuve et piscine
  g.add(revolution(THREE, profilAnneau(0, RI, -0.4, 0.6), M.beton, arr));
  g.add(revolution(THREE, profilAnneau(6, RI, 4.1, 4.7), M.beton, arr));
  g.add(revolution(THREE, profilAnneau(6, RI, 25, 26), M.beton, arr));
  g.add(revolution(THREE, profilAnneau(3.4, 6, 0.6, 26), M.beton, arr));
  // Réservoir d'eau de sûreté au fond de l'enceinte (IRWST), dans le quart x > 0, z > 0
  g.add(revolution(THREE, profilAnneau(15, 15.6, 0.6, 4.1), M.beton, { debut: 0, angle: Math.PI / 2, coupe: M.coupe }));
  g.add(revolution(THREE, profilAnneau(15.6, RI, 0.6, 3.6), M.eau, { debut: 0, angle: Math.PI / 2, coupe: M.eau }));
  // Récupérateur de corium : chambre d'étalement (fonte refroidie, béton sacrificiel), canal depuis le puits de cuve
  g.add(bloc(THREE, M.fonte, [1, -17.5, 13, -6.4], 0.5, 0.6));
  g.add(bloc(THREE, M.sacrificiel, [1, -17.5, 13, -6.4], 0.35, 1.1));
  g.add(bloc(THREE, M.beton, [13, -18.1, 13.6, -5.8], 3.5, 0.6));
  g.add(bloc(THREE, M.beton, [1, -18.1, 13, -17.5], 3.5, 0.6));
  g.add(bloc(THREE, M.beton, [1, -6.4, 13, -5.8], 3.5, 0.6));
  g.add(bloc(THREE, M.fonte, [1, -6.4, 3.2, -3.6], 1.6, 0.6));
  // Cuve (ouverte sur la coupe), enveloppe et cœur : assemblages de combustible de 4,2 m
  g.add(revolution(THREE, profilCuve(), M.cuve, { debut: 0, angle: Math.PI, coupe: M.coupeAcier }));
  g.add(revolution(THREE, profilAnneau(2.0, 2.08, 5.6, 15.2), M.acier, { debut: 0, angle: Math.PI, coupe: M.coupeAcier }));
  const assemblages = [];
  for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
    const x = i * 0.215, z = j * 0.215;
    if (x > 0.05 && Math.hypot(x, z) < 1.92) assemblages.push([x, 8.4, z, 0.2, 4.2, 0.2]);
  }
  res.coeur = pieces(THREE, M.combustible, assemblages);
  g.add(res.coeur);
  // Quatre boucles : branche chaude vers le générateur de vapeur, branche en U vers la pompe, branche froide vers la cuve
  const GV = [[8, 8], [-8, 8], [-8, -8], [8, -8]];
  const pieds = [];
  res.boucles = [];
  for (const [gx, gz] of GV) {
    const a = Math.atan2(gz, gx), a2 = a + (25 * Math.PI) / 180;
    const d = [Math.cos(a), Math.sin(a)], d2 = [Math.cos(a2), Math.sin(a2)];
    const pompe = [9.5 * d2[0], 9.5 * d2[1]];
    const gv = revolution(THREE, profilGV(), M.gv, { segments: 32 });
    gv.position.set(gx, 12.5, gz);
    g.add(gv);
    g.add(tubeEntre(THREE, [2.6 * d[0], 13.5, 2.6 * d[1]], [9.6 * d[0], 13.5, 9.6 * d[1]], 0.5, M.acier, 14));
    g.add(tubeEntre(THREE, [2.6 * d[0], 13.5, 2.6 * d[1]], [3.5 * d[0], 13.5, 3.5 * d[1]], 0.78, M.cuve, 16));
    g.add(tubeEntre(THREE, [2.6 * d2[0], 13.5, 2.6 * d2[1]], [3.5 * d2[0], 13.5, 3.5 * d2[1]], 0.72, M.cuve, 16));
    g.add(tubeEntre(THREE, [gx, 12.6, gz], [gx, 10.4, gz], 0.45, M.acier));
    g.add(tubeEntre(THREE, [gx, 10.4, gz], [pompe[0], 10.4, pompe[1]], 0.45, M.acier));
    g.add(tubeEntre(THREE, [pompe[0], 11.5, pompe[1]], [3.3 * d2[0], 13.5, 3.3 * d2[1]], 0.45, M.acier));
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 3, 18), M.acier);
    corps.position.set(pompe[0], 10.5, pompe[1]);
    const moteur = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.2, 18), M.moteur);
    moteur.position.set(pompe[0], 13.6, pompe[1]);
    const chapeau = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.5, 18), M.moteur);
    chapeau.position.set(pompe[0], 15.45, pompe[1]);
    g.add(corps, moteur, chapeau);
    for (const [px, pz] of [[1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]]) pieds.push([gx + px, 8.8, gz + pz, 0.5, 8.2, 0.5]);
    for (const [px, pz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) pieds.push([pompe[0] + px, 6.85, pompe[1] + pz, 0.35, 4.3, 0.35]);
    res.boucles.push({ a, a2, gx, gz, pompe });
  }
  g.add(pieces(THREE, M.acierSombre, pieds));
  // Pressuriseur et ligne d'expansion vers une branche chaude
  const pressuriseur = revolution(THREE, profilCapsule(1.4, 16), M.gv, { segments: 28 });
  pressuriseur.position.set(12.5, 13, 2);
  const jupe = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 8.3, 20), M.acierSombre);
  jupe.position.set(12.5, 8.85, 2);
  g.add(pressuriseur, jupe, tubeEntre(THREE, [12.5, 13.2, 2], [6.2, 13.5, 6.2], 0.25, M.acier));
  // Couvercle en place sur la cuve
  res.tete = couvercle(THREE, M.ancien, M);
  res.tete.position.set(0, 16.6, 0);
  g.add(res.tete);
  // Pont polaire : chemin de roulement circulaire, pont tournant, chariot, moufle
  g.add(revolution(THREE, profilAnneau(21.3, 22.3, 38.4, 39.4), M.jaune, { debut: 0, angle: Math.PI, coupe: M.jaune }));
  const pont = new THREE.Group();
  pont.position.y = 39.4;
  pont.add(bloc(THREE, M.jaune, [-21.6, -1.9, 21.6, -1.0], 2.8), bloc(THREE, M.jaune, [-21.6, 1.0, 21.6, 1.9], 2.8));
  const chariot = bloc(THREE, M.jaune, [-2.4, -2.2, 2.4, 2.2], 1.4, 2.8);
  const moufle = bloc(THREE, M.acierSombre, [-0.7, -0.7, 0.7, 0.7], 1.6);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6), M.acierSombre);
  pont.add(chariot, moufle, cable);
  g.add(pont);
  const elingues = [0, 1, 2].map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 5), M.acierSombre));
  elingues.forEach((e) => { e.visible = false; g.add(e); });
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  let angle = 0;
  /** Place le crochet à l'aplomb de (x, z), à la hauteur y ; porte éventuellement un couvercle. */
  res.crochet = (x, y, z, charge = null) => {
    const dist = Math.hypot(x, z);
    if (dist > 0.05) angle = Math.atan2(-z, x);
    pont.rotation.y = angle;
    chariot.position.x = dist;
    moufle.position.set(dist, y - 39.4, 0);
    v1.set(dist, 2.8, 0); v2.set(dist, y - 39.4 + 1.6, 0);
    orienter(cable, v1, v2);
    for (const e of elingues) e.visible = !!charge;
    if (charge) {
      charge.position.set(x, y - LEVAGE, z);
      elingues.forEach((e, i) => {
        const b = (i * TAU) / 3;
        v1.set(x, y, z);
        v3.set(x + 2.9 * Math.cos(b), y - LEVAGE + 0.45, z + 2.9 * Math.sin(b));
        orienter(e, v1, v3);
      });
    }
  };
  res.crochet(0, 38, -14);
  // Remplacement du couvercle (Flamanville 3) : supports de dépose sur le plancher de service, couvercle neuf
  if (detaille) {
    g.add(bloc(THREE, M.acierSombre, [13.5, -8.5, 18.5, -3.5], 0.4, 26), bloc(THREE, M.acierSombre, [13.5, 4.5, 18.5, 9.5], 0.4, 26));
    res.teteNeuve = couvercle(THREE, M.neuf, M);
    res.teteNeuve.position.set(16, 26.4, 7);
    g.add(res.teteNeuve);
  }
  res.ancres = { cuve: [0, 9, 0], couvercle: [0, 22.5, 0], gv: [-8, 34.5, -8], pompe: [GV[1][0] - 1, 15.6, GV[1][1] - 4.5], pressuriseur: [12.5, 21, 3.4], pont: [0, 42.5, -14], corium: [7, 2, -17], irwst: [12, 3.6, 18] };
  return res;
}

// ---------------------------------------------------------------------------
// Salle des machines, poste électrique, station de pompage, lignes
// ---------------------------------------------------------------------------

/** Salle des machines (z de 62 à 168 m) : turbine Arabelle (un corps HP-MP, trois corps BP), alternateur, condenseurs. */
function salleDesMachines(THREE, M, { chantier = false } = {}) {
  const g = new THREE.Group();
  const res = { groupe: g };
  const H = 40;
  res.murGauche = bloc(THREE, M.bardage, [-27, 62, -26, 168], H);
  res.murs = [bloc(THREE, M.bardage, [26, 62, 27, 168], H), bloc(THREE, M.bardage, [-27, 167, 27, 168], H), bloc(THREE, M.bardage, [-27, 62, 27, 63], H)];
  res.toit = bloc(THREE, M.toit, [-27.6, 61.4, 27.6, 168.6], 1.2, H);
  res.bandeauGauche = bloc(THREE, M.bandeau, [-27.3, 62, -27, 168], 3, 33);
  res.bandeaux = [bloc(THREE, M.bandeau, [27, 62, 27.3, 168], 3, 33), bloc(THREE, M.bandeau, [-27.3, 168, 27.3, 168.3], 3, 33), bloc(THREE, M.bandeau, [-27.3, 61.7, 27.3, 62], 3, 33)];
  g.add(res.murGauche, ...res.murs, res.toit, res.bandeauGauche, ...res.bandeaux);
  // Machines : massifs de la ligne d'arbres (environ 70 m), condenseurs sous les corps basse pression
  const m = new THREE.Group();
  m.add(bloc(THREE, M.beton, [-7, 76, 7, 95], 13), bloc(THREE, M.beton, [-7, 136, 7, 157], 13), bloc(THREE, M.beton, [-7, 95, 7, 136], 1.5, 11.5));
  m.add(bloc(THREE, M.acierSombre, [-9.5, 97, 9.5, 134], 10));
  const hp = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 13, 28), M.acier);
  hp.rotation.x = Math.PI / 2;
  hp.position.set(0, 16, 86.5);
  m.add(hp);
  for (const z0 of [96, 110, 124]) {
    m.add(bloc(THREE, M.acier, [-6, z0, 6, z0 + 11], 5.5, 13));
    const voute = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 11, 24), M.acier);
    voute.rotation.x = Math.PI / 2;
    voute.scale.set(1, 1, 0.45);
    voute.position.set(0, 18.5, z0 + 5.5);
    m.add(voute);
  }
  const alternateur = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 14, 28), M.moteur);
  alternateur.rotation.x = Math.PI / 2;
  alternateur.position.set(0, 16.5, 145);
  const excitatrice = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 4, 20), M.moteur);
  excitatrice.rotation.x = Math.PI / 2;
  excitatrice.position.set(0, 15, 154);
  m.add(alternateur, excitatrice);
  // Sécheurs-surchauffeurs de part et d'autre de la ligne d'arbres
  for (const x of [-11.5, 11.5]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 28, 22), M.gv);
    s.rotation.x = Math.PI / 2;
    s.position.set(x, 9, 98);
    m.add(s);
  }
  // Pont roulant
  m.add(bloc(THREE, M.jaune, [-25.5, 118, 25.5, 121], 2.2, 33), bloc(THREE, M.acierSombre, [-26, 62, -25, 168], 1, 32), bloc(THREE, M.acierSombre, [25, 62, 26, 168], 1, 32));
  res.machines = m;
  g.add(m);
  if (chantier) {
    const poteaux = [];
    for (let z = 62; z <= 168; z += 13.25) for (const x of [-26.5, 26.5]) poteaux.push([x, H / 2, z, 1, H, 1]);
    for (let z = 62; z <= 168; z += 13.25) poteaux.push([0, H - 0.5, z, 54, 1, 0.8]);
    res.ossature = pieces(THREE, M.acierSombre, poteaux);
    g.add(res.ossature);
  }
  return res;
}

/** Transformateurs principaux, murs coupe-feu et portique de départ des lignes à 400 kV. */
function posteElectrique(THREE, M) {
  const g = new THREE.Group();
  for (const z of [98, 109, 120]) {
    g.add(bloc(THREE, M.transfo, [33, z, 41, z + 6], 7));
    const ailettes = [];
    for (let k = 0; k < 6; k++) ailettes.push([31.9, 3.5, z + 0.5 + k, 0.5, 5.5, 0.12], [42.1, 3.5, z + 0.5 + k, 0.5, 5.5, 0.12]);
    g.add(pieces(THREE, M.transfo, ailettes));
    for (const dz of [1.5, 3, 4.5]) {
      const borne = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 8), M.acier);
      borne.position.set(37, 8.5, z + dz);
      g.add(borne);
    }
  }
  g.add(bloc(THREE, M.beton, [31, 106.3, 43, 107.7], 10), bloc(THREE, M.beton, [31, 117.3, 43, 118.7], 10));
  const portique = [];
  for (const z of [102, 122]) portique.push([49, 12.5, z, 0.8, 25, 0.8]);
  portique.push([49, 25, 112, 0.8, 0.8, 21]);
  g.add(pieces(THREE, M.acier, portique));
  return g;
}

/** Pylônes à 400 kV et câbles en chaînette, du portique jusqu'au plateau (ou à travers la plaine). */
function lignes(THREE, M, hPlateau) {
  const g = new THREE.Group();
  const pylones = [[75, -185], [96, -275], [120, -365]].map(([x, z]) => [x, hPlateau, z]);
  for (const [x, y, z] of pylones) {
    const fut = tronc(THREE, 9, 46, 9, 1.6, 1.6, M.acier);
    fut.position.set(x, y + 23, z);
    g.add(fut, pieces(THREE, M.acier, [[x, y + 34, z, 22, 0.8, 0.8], [x, y + 40, z, 16, 0.8, 0.8], [x, y + 45, z, 10, 0.8, 0.8]]));
  }
  const attaches = (x, y, z) => [[x - 10, y + 33, z], [x, y + 39.4, z], [x + 7, y + 44.4, z]];
  let depart = [[49, 24.5, 106], [49, 24.5, 112], [49, 24.5, 118]];
  for (const [x, y, z] of pylones) {
    const arrivee = attaches(x, y, z);
    for (let k = 0; k < 3; k++) {
      const a = new THREE.Vector3(...depart[k]), b = new THREE.Vector3(...arrivee[k]);
      const fleche = a.distanceTo(b) * 0.035;
      const pts = [];
      for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(a.clone().lerp(b, t).add(new THREE.Vector3(0, -fleche * 4 * t * (1 - t), 0))); }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), M.ligne));
    }
    depart = arrivee;
  }
  return g;
}

/** Station de pompage de l'eau de refroidissement, sur le rivage, et sa prise d'eau. */
function stationPompage(THREE, M) {
  const g = new THREE.Group();
  g.add(bloc(THREE, { mur: M.facade, toit: M.toit }, [-22, 182, 22, 200], 14));
  g.add(bloc(THREE, M.beton, [-20, 200, 20, 214], 10, -7));
  const grilles = [];
  for (let x = -17; x <= 17; x += 4.25) grilles.push([x, -1.5, 214.2, 2.6, 5, 0.3]);
  g.add(pieces(THREE, M.acierSombre, grilles));
  return g;
}

// ---------------------------------------------------------------------------
// Chantier (EPR2) : grues, engins, fouille
// ---------------------------------------------------------------------------

function grueATour(THREE, M, hauteur) {
  const g = new THREE.Group();
  g.add(bloc(THREE, M.jaune, [-1.2, -1.2, 1.2, 1.2], hauteur));
  const fleche = new THREE.Group();
  fleche.position.y = hauteur;
  fleche.add(bloc(THREE, M.jaune, [0, -1, 60, 1], 2), bloc(THREE, M.jaune, [-18, -1, 0, 1], 1.6), bloc(THREE, M.beton, [-18, -1.4, -13, 1.4], 3, -1));
  fleche.add(bloc(THREE, M.jaune, [-0.6, -0.6, 0.6, 0.6], 8, 1.6), bloc(THREE, M.acier, [1.4, -1.6, 4.2, 1.6], 2.6, -2.6));
  const filin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 26, 5), M.acierSombre);
  filin.position.set(34, -13, 0);
  fleche.add(filin, bloc(THREE, M.acierSombre, [33, -0.8, 35, 0.8], 1.6, -27.6));
  g.add(fleche);
  g.userData.fleche = fleche;
  return g;
}

/** Grue géante sur chenilles (levage du dôme) : tourelle orientable, flèche en treillis de 110 m. */
function grueChenilles(THREE, M) {
  const g = new THREE.Group();
  g.add(bloc(THREE, M.acierSombre, [-11, -7, 11, -3.5], 3), bloc(THREE, M.acierSombre, [-11, 3.5, 11, 7], 3));
  const tourelle = new THREE.Group();
  tourelle.position.y = 3;
  tourelle.add(bloc(THREE, M.rouge, [-8, -4.5, 6, 4.5], 6), bloc(THREE, M.rouge, [-16, -4, -8, 4], 6, 0.5));
  const fleche = new THREE.Mesh(new THREE.BoxGeometry(110, 2.4, 2.4), M.rouge);
  const elev = (53 * Math.PI) / 180;
  fleche.position.set(5 + 55 * Math.cos(elev), 5 + 55 * Math.sin(elev), 0);
  fleche.rotation.z = elev;
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 34, 1.6), M.rouge);
  mat.position.set(-6, 22, 0);
  mat.rotation.z = 0.35;
  tourelle.add(fleche, mat);
  g.add(tourelle);
  g.userData.tourelle = tourelle;
  g.userData.portee = 5 + 110 * Math.cos(elev); // environ 71 m
  g.userData.hauteurPointe = 3 + 5 + 110 * Math.sin(elev);
  return g;
}

// ---------------------------------------------------------------------------
// Une tranche : EPR (Flamanville 3) ou EPR2
// ---------------------------------------------------------------------------

/** Étapes du chantier d'un EPR2 (0 à 5). */
const ETAPES = ['Terrassement', 'Radier', 'Murs', 'Levage du dôme', 'Équipements et essais', 'En service'];

function tranche(THREE, M, { epr2 = false, chantier = false, detaille = false, hPlateau = 0 } = {}) {
  const g = new THREE.Group();
  const u = { groupe: g, epr2, legendes: [] };
  const R = epr2 ? { r: 25, ep: 2.4, h: 42, f: 15 } : { r: 27, ep: 1.3, h: 44, f: 16 };
  const accole = R.r + 0.4;
  const legende = (texte, pos, montrer) => u.legendes.push({ texte, pos, montrer });
  const arr = (coupe) => ({ debut: 0, angle: Math.PI, coupe });
  const av = { debut: Math.PI, angle: Math.PI };

  // Enceinte extérieure (EPR) ou unique (EPR2) : fût et dôme, chacun en deux moitiés (la moitié −x s'efface en coupe)
  const fut = profilAnneau(R.r - R.ep, R.r, 0, R.h), dome = profilDome(R.r, R.ep, R.f);
  u.futs = [revolution(THREE, fut, M.beton, arr(M.coupe)), revolution(THREE, fut, M.beton, av)];
  u.domes = [revolution(THREE, dome, M.beton, arr(M.coupe)), revolution(THREE, dome, M.beton, av)];
  for (const d of u.domes) d.position.y = R.h;
  g.add(...u.futs, ...u.domes);
  // Peau métallique (liner) : fût et calotte ; pour l'EPR, enceinte intérieure en béton précontraint
  const hPeau = epr2 ? R.h : 41, fPeau = epr2 ? R.f - R.ep : 12.7;
  if (!epr2) g.add(revolution(THREE, profilCoque(RI + 1.3, 1.3, 41, 14), M.beton, arr(M.coupe)));
  const futPeau = profilAnneau(RI - 0.08, RI, 0, hPeau), domePeau = profilDome(RI, 0.08, fPeau);
  u.peaux = [revolution(THREE, futPeau, M.peau, arr(M.peau)), revolution(THREE, futPeau, M.peau, av)];
  u.calotte = new THREE.Group();
  u.calotte.add(revolution(THREE, domePeau, M.peau, arr(M.peau)), revolution(THREE, domePeau, M.peau, av));
  u.calotte.position.y = hPeau;
  u.hPeau = hPeau;
  g.add(...u.peaux, u.calotte);
  u.avant = [u.futs[1], u.domes[1], u.peaux[1], u.calotte.children[1]];
  // Intérieur
  u.interieur = interieur(THREE, M, { detaille });
  g.add(u.interieur.groupe);

  // Bâtiments accolés : combustible (piscine d'entreposage) et sauvegarde ; protégés contre la chute d'avion pour les plus massifs
  const bunker = { mur: M.bunker, toit: M.toit }, facade = { mur: M.facade, toit: M.toit };
  u.bk = batimentAccole(THREE, bunker, [-21, -56, 21, -18], 38, { rayon: accole, arrondi: 1.6 });
  u.sbAvant = batimentAccole(THREE, bunker, epr2 ? [-20, 18, 20, 48] : [-26, 18, 26, 50], 36, { rayon: accole, arrondi: 1.6 });
  u.sbDroite = batimentAccole(THREE, facade, [18, -18, 52, 18], 32, { rayon: accole, arrondi: 0.4 });
  u.sbGauche = batimentAccole(THREE, facade, [-52, -18, -18, 18], 32, { rayon: accole, arrondi: 0.4 });
  u.sbGauche.userData.materiau = u.sbGauche.material;
  const annexe = bloc(THREE, facade, [-14, 48, 14, 62], 24);
  const ban = bloc(THREE, facade, [-30, -100, 28, -58], 24);
  const dechets = bloc(THREE, facade, [33, -96, 58, -62], 16);
  const dg = [bloc(THREE, facade, [70, -48, 90, -20], 15), bloc(THREE, facade, [-90, -48, -70, -20], 15)];
  const echappements = [];
  for (const x0 of [74, 86, -86, -74]) for (const z0 of [-41, -27]) echappements.push([x0, 18, z0, 1.2, 6, 1.2]);
  const cheminee = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.6, epr2 ? 70 : 72, 24), M.beton);
  cheminee.position.set(-34, (epr2 ? 70 : 72) / 2, -54);
  const echapMesh = pieces(THREE, M.acierSombre, echappements);
  u.batiments = [u.bk, u.sbAvant, u.sbDroite, u.sbGauche, annexe, ban, dechets, ...dg, cheminee, echapMesh];
  g.add(...u.batiments);

  // Salle des machines, poste, station de pompage, lignes, routes
  u.salle = salleDesMachines(THREE, M, { chantier });
  u.poste = posteElectrique(THREE, M);
  u.pompage = stationPompage(THREE, M);
  u.lignes = lignes(THREE, M, hPlateau);
  g.add(u.salle.groupe, u.poste, u.pompage, u.lignes);
  for (const r of [[-66, -112, -58, 180], [58, -112, 66, 180], [-58, -112, 58, -104], [-58, 172, 58, 180]]) g.add(dalle(THREE, M.asphalte, r, 0.06));

  // Légendes de la tranche (coordonnées locales)
  const exterieur = (api) => !api.coupe;
  const enCoupe = (api) => !!api.coupe;
  const fini = (api) => !chantier || (u.etape ?? 5) >= 4;
  if (!epr2) {
    legende('Bâtiment réacteur : double enceinte de béton', [0, 63, 0], exterieur);
    legende('Bâtiment combustible (piscine d\'entreposage)', [-14, 40, -52], exterieur);
    legende('Sauvegarde : 4 bâtiments, 2 protégés contre la chute d\'avion', [-10, 37, 46], exterieur);
    legende('Bâtiment des auxiliaires nucléaires', [-30, 25, -100], exterieur);
    legende('Cheminée de rejet de la ventilation', [-34, 76, -54], exterieur);
    legende('Diesels de secours', [-86, 16.5, -44], exterieur);
    legende('Salle des machines', [0, 42, 120], exterieur);
    legende('Transformateurs et départ à 400 kV', [37, 12, 112], exterieur);
    legende('Station de pompage (eau de mer)', [0, 15.5, 191], exterieur);
    legende('Cuve et cœur (241 assemblages)', u.interieur.ancres.cuve, enCoupe);
    legende('Couvercle et mécanismes des grappes de commande', u.interieur.ancres.couvercle, enCoupe);
    legende('Générateur de vapeur (×4)', u.interieur.ancres.gv, enCoupe);
    legende('Pompe primaire (×4)', u.interieur.ancres.pompe, enCoupe);
    legende('Pressuriseur', u.interieur.ancres.pressuriseur, enCoupe);
    legende('Pont polaire', u.interieur.ancres.pont, enCoupe);
    legende('Récupérateur de corium (≈ 170 m²)', u.interieur.ancres.corium, enCoupe);
    legende('Réservoir d\'eau de sûreté (IRWST)', u.interieur.ancres.irwst, enCoupe);
    legende('Deux parois, espace maintenu en dépression', [0, 36, 24.8], enCoupe);
    legende('Turbine Arabelle (un corps HP-MP, trois BP) et alternateur', [0, 23, 118], enCoupe);
  } else {
    legende('Enceinte à paroi unique et peau métallique', [0, 30, 23.8], (api) => enCoupe(api) && (u.etape ?? 5) >= 2);
    legende('Cuve, générateurs de vapeur et pressuriseur', u.interieur.ancres.gv, (api) => enCoupe(api) && fini());
    legende('Récupérateur de corium', u.interieur.ancres.corium, (api) => enCoupe(api) && fini());
    legende('Bâtiment combustible', [0, 39.5, -44], (api) => exterieur(api) && (u.etape ?? 5) >= 3);
    legende('Bâtiments de sauvegarde : trois trains au lieu de quatre', [0, 37, 44], (api) => exterieur(api) && (u.etape ?? 5) >= 3);
    legende('Salle des machines (turbine Arabelle)', [0, 42, 120], (api) => (u.etape ?? 5) >= 3);
  }

  // Chantier : fouille, radier, grues, engins
  if (chantier) {
    u.fouille = new THREE.Group();
    u.fouille.add(dalle(THREE, materiauSol(THREE, SOLS.terre, 13, 124, 175), [-62, -110, 62, 65], 0.05));
    const h = hasard(5);
    for (let k = 0; k < 6; k++) {
      const tas = new THREE.Mesh(new THREE.ConeGeometry(9 + h() * 7, 5 + h() * 4, 9), M.roche);
      tas.position.set(-45 + h() * 90, 2.5, -95 + h() * 150);
      u.fouille.add(tas);
    }
    u.radier = bloc(THREE, { mur: M.beton, toit: M.ferraillage }, [-56, -60, 56, 52], 2);
    u.grues = [[-38, 30, 80, 0.2], [38, -32, 84, -0.12], [42, 82, 60, 0.15]].map(([x, z, hauteur, vitesse]) => {
      const c = grueATour(THREE, M, hauteur);
      c.position.set(x, 0, z);
      c.userData.vitesse = vitesse;
      return c;
    });
    u.grueChenilles = grueChenilles(THREE, M);
    u.grueChenilles.position.set(-55, 0, 45);
    u.filin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 5), M.acierSombre);
    const camions = [];
    for (let k = 0; k < 7; k++) {
      const x = -50 + h() * 100, z = -90 + h() * 140;
      camions.push([x, 2, z, 8, 3.2, 3.2], [x + 5, 2.3, z, 2.4, 3.6, 3]);
    }
    u.camions = pieces(THREE, M.jaune, camions);
    g.add(u.fouille, u.radier, ...u.grues, u.grueChenilles, u.filin, u.camions);
    legende('Grue géante : levage du dôme', [-55, 100, 45], () => u.etape === 3);
    legende('Grues à tour', [42, 63, 82], () => u.etape >= 1 && u.etape <= 3);
  }

  /** Vue en coupe : la moitié −x de l'enceinte s'efface, le bâtiment de sauvegarde de ce côté devient transparent, la salle des machines s'ouvre. */
  const visibleSelonEtape = (o) => o.userData.etapeVisible !== false;
  u.couper = (on) => {
    for (const m of [...u.avant, u.salle.murGauche, u.salle.toit, u.salle.bandeauGauche]) m.visible = !on && visibleSelonEtape(m);
    u.sbGauche.material = on ? M.fantome : u.sbGauche.userData.materiau;
    u.sbGauche.castShadow = !on;
    u.coupe = on;
  };

  /** État du chantier (EPR2) : 0 terrassement … 5 en service. */
  u.appliquerEtape = (k) => {
    u.etape = k;
    const regler = (o, oui) => { o.userData.etapeVisible = oui; o.visible = oui; };
    const montrer = (liste, oui) => liste.forEach((o) => regler(o, oui));
    const fut = k <= 0 ? 0 : k === 1 ? 0.08 : k === 2 ? 0.55 : 1;
    for (const m of [...u.futs, ...u.peaux]) { regler(m, fut > 0); m.scale.y = Math.max(0.01, fut); }
    montrer(u.domes, k >= 4);
    regler(u.calotte, k >= 3);
    u.calotte.position.set(0, u.hPeau, 0);
    u.interieur.groupe.visible = k >= 4;
    // Bâtiments : fondations, mi-hauteur, puis hauteur finale (base au sol)
    const sc = k === 1 ? 0.06 : k === 2 ? 0.5 : 1;
    for (const b of u.batiments) { b.userData.y0 ??= b.position.y; b.visible = k >= 1; b.scale.y = sc; b.position.y = b.userData.y0 * sc; }
    u.salle.machines.visible = k >= 4;
    if (u.salle.ossature) u.salle.ossature.visible = k >= 2 && k <= 3;
    for (const m of [u.salle.murGauche, ...u.salle.murs]) { m.userData.y0 ??= m.position.y; regler(m, k >= 3); m.scale.y = k === 3 ? 0.45 : 1; m.position.y = m.userData.y0 * m.scale.y; }
    montrer([u.salle.toit, u.salle.bandeauGauche, ...u.salle.bandeaux], k >= 4);
    u.poste.visible = u.lignes.visible = k >= 4;
    u.pompage.visible = k >= 2;
    if (chantier) {
      u.fouille.visible = k === 0;
      u.radier.visible = k >= 1 && k <= 2;
      u.grues.forEach((c, i) => { c.visible = (k >= 1 && k <= 3) || (k === 4 && i === 2); });
      u.grueChenilles.visible = k === 3;
      u.filin.visible = false;
      u.camions.visible = k <= 2;
      if (k === 3) u.grueChenilles.userData.tourelle.rotation.y = Math.atan2(45, 55);
    }
    u.couper(!!u.coupe);
  };

  /** Levage de la calotte par la grue géante : ramassage au sol, rotation de la tourelle, pose sur le fût. */
  u.leverDome = (t0) => { u.levage = t0; };
  u.animerChantier = (t) => {
    if (!chantier) return;
    for (const c of u.grues) if (c.visible) c.userData.fleche.rotation.y = Math.sin(t * 0.00012 * (1 + c.userData.vitesse) + c.position.x) * 1.2;
    if (u.levage == null || u.etape !== 3) return;
    const d = (t - u.levage) / 1000;
    const C = u.grueChenilles.position, portee = u.grueChenilles.userData.portee;
    const phiSol = Math.atan2(-(115 - C.z), -65 - C.x), phiRB = Math.atan2(-(0 - C.z), 0 - C.x);
    let phi, y;
    if (d < 2.2) { phi = phiSol; y = 50 * lisse(d / 2.2); }
    else if (d < 5.6) { phi = phiSol + (phiRB - phiSol) * lisse((d - 2.2) / 3.4); y = 50; }
    else { phi = phiRB; y = 50 - (50 - u.hPeau) * lisse((d - 5.6) / 1.8); }
    u.grueChenilles.userData.tourelle.rotation.y = phi;
    const pointe = new THREE.Vector3(C.x + portee * Math.cos(phi), u.grueChenilles.userData.hauteurPointe, C.z - portee * Math.sin(phi));
    u.calotte.position.set(pointe.x, y, pointe.z);
    orienter(u.filin, pointe, new THREE.Vector3(pointe.x, y + 12.7, pointe.z));
    u.filin.visible = d < 7.6;
    if (d >= 7.4) { u.calotte.position.set(0, u.hPeau, 0); u.levage = null; u.filin.visible = false; }
  };
  return u;
}

/** Tranche plus ancienne (palier de 900 ou de 1 300 MW), en silhouette. */
function trancheAncienne(THREE, M, mw) {
  const g = new THREE.Group();
  const grand = mw >= 1200;
  const r = grand ? 23.5 : 18.5, h = grand ? 46 : 40, f = grand ? 10 : 8;
  g.add(revolution(THREE, profilCoque(r, 1.2, h, f), M.beton, { segments: 48 }));
  const facade = { mur: M.facade, toit: M.toit };
  g.add(bloc(THREE, facade, [-r - 20, -16, -r + 2, 16], 28), bloc(THREE, facade, [-15, -r - 40, 15, -r + 2], 22));
  const hs = grand ? 36 : 32;
  g.add(bloc(THREE, { mur: M.bardage, toit: M.toit }, [-20, r + 14, 20, r + 104], hs), bloc(THREE, M.bandeau, [-20.25, r + 13.75, 20.25, r + 104.25], 2.4, hs - 6));
  return g;
}

// ---------------------------------------------------------------------------
// Décor : plateforme, falaise, mer ou fleuve, digues
// ---------------------------------------------------------------------------

/** Falaise de granite (Flamanville) ou de craie à lits de silex (pays de Caux), face à la mer. */
function falaise(THREE, M, type, H, pied) {
  const n = 250, m = 10;
  const geo = plan(THREE, LARGEUR, 1, n, m);
  const pos = geo.attributes.position;
  const h = hasard(type === 'craie' ? 41 : 17);
  const c = new THREE.Color(), herbe = new THREE.Color().setRGB(0.42, 0.52, 0.3, THREE.SRGBColorSpace);
  const couleurs = [];
  for (let k = 0; k < pos.count; k++) {
    const t = pos.getY(k) + 0.5, x = pos.getX(k), b = h() - 0.5;
    const milieu = t > 0.01 && t < 0.99;
    const crique = (6 * Math.sin(x / 83) + 4 * Math.sin(x / 31 + 1.3) + 5) * Math.sin(Math.PI * t);
    const y = H * t + (milieu ? b * 3 : 0);
    const z = pied - 28 * t - crique + (milieu ? b * 4 : 0);
    pos.setXYZ(k, x, y, z);
    if (type === 'craie') c.setRGB(...(((y / 3.1) % 1) < 0.14 ? [0.6, 0.58, 0.54] : [0.93 + b * 0.04, 0.91 + b * 0.04, 0.85 + b * 0.04]), THREE.SRGBColorSpace);
    else c.setRGB(0.53 + b * 0.14, 0.49 + b * 0.12, 0.45 + b * 0.12, THREE.SRGBColorSpace);
    if (t > 0.93) c.lerp(herbe, 0.65);
    couleurs.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, M.falaise);
}

function decor(THREE, M, lieu, { digues = [] } = {}) {
  const g = new THREE.Group();
  const H = lieu.falaise ? 55 : 0;
  const fond = lieu.falaise ? -140 : -1500;
  const L = LARGEUR, X = L / 2;
  g.add(dalle(THREE, materiauSol(THREE, SOLS.plateforme, 5, L, COTE - fond), [-X, fond, X, COTE], 0));
  if (lieu.falaise) {
    g.add(falaise(THREE, M, lieu.falaise, H, fond));
    g.add(dalle(THREE, materiauSol(THREE, SOLS.herbe, 9, L, 1500), [-X, fond - 1528, X, fond - 28], H));
  }
  const perre = tronc(THREE, L, 7, 24, L, 7, M.roche);
  perre.position.set(0, -2.5, COTE + 9);
  g.add(perre);
  if (lieu.mer) {
    // Seul plan de plus de 1 000 m de type PlaneGeometry : la visionneuse l'anime (houle, reflets)
    const mer = new THREE.Mesh(new THREE.PlaneGeometry(8000, 5000), M.mer);
    mer.rotation.x = -Math.PI / 2;
    mer.position.set(0, -5, 2500);
    mer.userData.sansOmbrePortee = true;
    g.add(mer);
    const h = hasard(23);
    const blocs = [];
    for (const xd of digues) {
      const sens = Math.sign(xd);
      const jetee = tronc(THREE, 24, 9, 190, 8, 190, M.roche);
      jetee.position.set(xd, -1.5, COTE + 95);
      const musoir = tronc(THREE, 50, 9, 24, 50, 8, M.roche);
      musoir.position.set(xd - sens * 25, -1.5, COTE + 202);
      g.add(jetee, musoir);
      for (let k = 0; k < 70; k++) {
        const sur = k < 55;
        blocs.push(sur ? [xd + (h() - 0.5) * 14, 2 + h() * 1.5, COTE + 10 + h() * 180] : [xd - sens * (5 + h() * 45), 2 + h() * 1.5, COTE + 196 + h() * 12]);
      }
    }
    if (blocs.length) {
      const inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), M.roche, blocs.length);
      const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      blocs.forEach(([x, y, z], i) => { const k = 1.4 + h() * 1.3; inst.setMatrixAt(i, mat.compose(v.set(x, y, z), q.setFromEuler(e.set(h() * 3, h() * 3, h() * 3)), s.set(k, k * 0.8, k))); });
      g.add(inst);
    }
  } else {
    const fleuve = dalle(THREE, M.fleuve, [-X, COTE + 5, X, COTE + 175], -3);
    g.add(fleuve, dalle(THREE, materiauSol(THREE, SOLS.herbe, 11, L, 1500), [-X, COTE + 175, X, COTE + 1675], 0));
    const berge = tronc(THREE, L, 5, 16, L, 6, M.roche);
    berge.position.set(0, -1.5, COTE + 180);
    g.add(berge);
  }
  return { groupe: g, H, fond };
}

// ---------------------------------------------------------------------------
// Circuits (Flamanville 3) : primaire, secondaire, eau de mer
// ---------------------------------------------------------------------------

function circuits(THREE, boucles) {
  const g = new THREE.Group();
  const base = textureFlux(THREE);
  const flux = [];
  const circuit = (points, couleur, rayon, vitesse) => {
    const chemin = new THREE.CurvePath();
    for (let i = 1; i < points.length; i++) chemin.add(new THREE.LineCurve3(new THREE.Vector3(...points[i - 1]), new THREE.Vector3(...points[i])));
    const longueur = chemin.getLength();
    const t = base.clone();
    t.repeat.set(longueur / 7, 1);
    t.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({ color: couleur, map: t, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
    const m = new THREE.Mesh(new THREE.TubeGeometry(chemin, Math.max(24, points.length * 12), rayon, 6, false), mat);
    m.renderOrder = 30;
    m.userData.sansOmbre = true;
    g.add(m);
    flux.push({ t, vitesse: vitesse / 7 });
  };
  // Primaire : cuve → générateur de vapeur (faisceau en U) → pompe → cuve, puis le cœur
  for (const { a, a2, gx, gz, pompe } of boucles) {
    const d = [Math.cos(a), Math.sin(a)], d2 = [Math.cos(a2), Math.sin(a2)], n = [-d[1] * 0.9, d[0] * 0.9];
    circuit([[3 * d2[0], 13.5, 3 * d2[1]], [2.3 * d2[0], 7, 2.3 * d2[1]], [0.4 * d2[0], 6.4, 0.4 * d2[1]], [0, 11, 0], [3 * d[0], 13.5, 3 * d[1]], [gx - 1.2 * d[0], 13.5, gz - 1.2 * d[1]], [gx + n[0], 13.4, gz + n[1]], [gx + n[0], 30, gz + n[1]], [gx - n[0], 30, gz - n[1]], [gx - n[0], 12.8, gz - n[1]], [gx, 10.4, gz], [pompe[0], 10.4, pompe[1]], [pompe[0], 11.5, pompe[1]], [3 * d2[0], 13.5, 3 * d2[1]]], 0xff4a3d, 0.42, 5);
  }
  // Secondaire : vapeur du générateur (8, 8) vers la turbine, eau condensée renvoyée vers lui
  circuit([[8, 36, 8], [8, 38, 22], [8, 38, 46], [4, 30, 58], [0, 20, 72], [0, 16.5, 80], [0, 16.5, 132], [0, 8, 128]], 0xffc83d, 0.55, 8);
  circuit([[-3, 6, 126], [-3, 6, 76], [3, 14, 58], [6, 26, 26], [8, 26, 10.6]], 0x4aa8ff, 0.45, 6);
  // Eau de mer : prise dans le bassin, pompage, condenseur, rejet au large
  circuit([[-8, -3, 300], [-8, 0, 214], [-8, 1, 191], [-8, 1, 150], [-8, 3, 118], [8, 3, 118], [8, 1, 150], [8, 1, 191], [8, 0, 214], [20, -3, 320]], 0x2fd0b5, 0.8, 9);
  return { groupe: g, animer: (dt) => { for (const f of flux) f.t.offset.x -= dt * f.vitesse; } };
}

// ---------------------------------------------------------------------------
// Scènes
// ---------------------------------------------------------------------------

/** Étape de chantier d'après l'avancement d'un EPR2 dans la partie. */
function etapeDepuis(unite) {
  if (!unite) return 5;
  if (unite.statut === 'service') return 5;
  if (unite.statut !== 'chantier') return 0;
  const a = unite.avancement ?? 0;
  return a < 0.15 ? 1 : a < 0.45 ? 2 : a < 0.6 ? 3 : 4;
}

const an = (x) => Math.floor(x);

/**
 * Texte d'une étape du chantier : « 🏗️ Nom · Étape (date) : ce qui se passe ».
 * `dates` (premier béton, mise en service) : celles de la partie ; sans elles,
 * les dates annoncées pour Penly.
 */
function texteEtape(k, nom, penly, dates = null) {
  const b = dates?.beton, sv = dates?.service, D = b && sv ? sv - b : 9;
  const quand = [
    dates ? 'dès la commande' : penly ? 'à Penly depuis 2024' : '',
    b ? `vers ${an(b)}` : penly ? 'prévu en mars 2029 à Penly' : '',
    b ? `vers ${an(b + 0.25 * D)}` : '',
    b ? `vers ${an(b + 0.5 * D)}` : '',
    sv ? `jusque vers ${an(sv - 1)}` : '',
    sv ? `vers ${an(sv)}` : penly ? 'visé en 2038 à Penly' : '',
  ];
  const textes = [
    "travaux préparatoires de la plateforme. Le premier béton nucléaire attend le décret d'autorisation de création.",
    "c'est le premier béton nucléaire, une dalle de béton armé qui porte l'îlot nucléaire.",
    'enceinte du bâtiment réacteur, bâtiments combustible et de sauvegarde ; la peau métallique est posée anneau par anneau.',
    "la calotte métallique de l'enceinte est hissée d'un seul tenant par une grue géante (celle de Flamanville : environ 260 t et 43 m de diamètre, posée en juillet 2013).",
    'montage de la cuve, des générateurs de vapeur et de la turbine, puis essais et premier chargement du combustible.',
    `1 670 MW, environ 11,7 TWh par an.${!dates && penly ? ' Puis un réacteur tous les 12 à 18 mois.' : ''}`,
  ];
  return `🏗️ ${nom} · ${ETAPES[k]}${quand[k] ? ` (${quand[k]})` : ''} : ${textes[k]}`;
}

/**
 * EPR de Flamanville 3 (modele 'epr') ou paire d'EPR2 (modele 'epr2').
 * donnees (facultatif) :
 *  - EPR : { statut: 'arret' | 'service' | 'vd' | 'ferme' } (arrêt pour la première visite complète par défaut) ;
 *  - EPR2 : { site, nomSite, eau, voisins: [{ mw }], texteVoisins, unites: [{ nom, statut, avancement, beton, service }],
 *    focus (rang dans `unites` du réacteur suivi), commande (vrai : chantier joué en accéléré dès l'ouverture) }.
 * @returns {THREE.Group} centré, avec userData.legendes, commandes, animer, hud et brume
 */
export function construireEPR(THREE, { modele = 'epr', donnees = null } = {}) {
  const epr2 = modele === 'epr2';
  const d = donnees ?? {};
  const M = materiaux(THREE);
  const idSite = d.site ?? (epr2 ? 'penly' : 'flamanville');
  const lieu = LIEUX[idSite] ?? { nom: d.nomSite ?? 'le site', mer: /Manche|mer du Nord|Atlantique/i.test(d.eau ?? '') };
  const nomSite = d.nomSite ?? lieu.nom;
  const s = ECHELLE;
  const racine = new THREE.Group();
  const site = new THREE.Group();
  site.scale.setScalar(s);
  site.position.y = SOL;
  racine.add(site);
  const legendes = [];
  const ancre = (parent, texte, [x, y, z], montrer, toujours = false) => { const a = new THREE.Object3D(); a.position.set(x, y, z); parent.add(a); legendes.push({ texte, a, montrer, toujours }); };

  const { groupe: decorGroupe, H, fond } = decor(THREE, M, lieu, { digues: epr2 ? [-150, 150] : [-70, 70] });
  site.add(decorGroupe);
  if (lieu.falaise) ancre(site, lieu.falaise === 'craie' ? 'Falaise de craie' : 'Falaise de granite', [epr2 ? -230 : -200, H * 0.8, fond - 22], (api) => !api.coupe);
  if (lieu.mer) ancre(site, 'Digues du bassin de prise d\'eau', [epr2 ? -150 : -70, 5, 330], (api) => !api.coupe);

  // Tranches voisines, plus anciennes
  const voisins = d.voisins?.map((v) => v.mw ?? v) ?? VOISINS[idSite]?.mw ?? [];
  const texteVoisins = d.texteVoisins ?? VOISINS[idSite]?.texte;
  voisins.slice(0, 4).forEach((mw, i) => {
    const t = trancheAncienne(THREE, M, mw);
    t.position.set((epr2 ? 300 : 215) + i * (mw >= 1200 ? 92 : 72), 0, -24);
    site.add(t);
    if (i === 0 && texteVoisins) ancre(t, texteVoisins, [0, mw >= 1200 ? 58 : 50, 0], (api) => !api.coupe);
  });

  // Tranches EPR ou EPR2
  const tranches = [];
  const statut = d.statut ?? 'arret';
  const unitesPartie = d.unites ?? [];
  if (!epr2) {
    const u = tranche(THREE, M, { epr2: false, detaille: true, hPlateau: H });
    site.add(u.groupe);
    tranches.push(u);
  } else {
    for (const [x, miroir] of [[-105, false], [105, true]]) {
      const u = tranche(THREE, M, { epr2: true, chantier: true, hPlateau: H });
      u.groupe.position.x = x;
      if (miroir) u.groupe.scale.x = -1;
      site.add(u.groupe);
      tranches.push(u);
    }
  }
  const noms = epr2 ? tranches.map((_, i) => unitesPartie[i]?.nom ?? `${nomSite} ${voisins.length + i + 1}`) : ['Flamanville 3'];
  for (const l of tranches[0].legendes) ancre(tranches[0].groupe, l.texte, l.pos, l.montrer);

  // Flamanville 3 : état dans la partie, couvercle neuf en attente, base vie de l'arrêt, circuits
  const fl3 = epr2 ? null : tranches[0];
  let circ = null;
  if (fl3) {
    const I = fl3.interieur;
    const enArret = statut === 'arret';
    I.teteNeuve.visible = enArret;
    if (!enArret) { I.tete.visible = false; I.teteNeuve.position.set(0, 16.6, 0); I.teteNeuve.visible = true; }
    M.combustible.emissiveIntensity = statut === 'service' ? 0.6 : 0;
    // Base vie : bureaux et vestiaires en conteneurs pour les intervenants de l'arrêt
    const h = hasard(31), places = [];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < (h() > 0.55 ? 2 : 1); k++) places.push([-170 + i * 8.5, 1.4 + k * 2.9, 45 + j * 15]);
    const conteneurs = new THREE.InstancedMesh(new THREE.BoxGeometry(7.5, 2.8, 12), M.conteneur, places.length);
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
    const teintes = [0xf2f2ee, 0xdfe6ee, 0x3d6fa8, 0xc9ced3];
    places.forEach((p, i) => { conteneurs.setMatrixAt(i, mat.compose(v.set(...p), q, e)); conteneurs.setColorAt(i, c.set(teintes[Math.floor(h() * teintes.length)])); });
    conteneurs.visible = enArret;
    site.add(conteneurs);
    if (enArret) ancre(site, 'Base vie de l\'arrêt (jusqu\'à 2 500 intervenants)', [-140, 9, 70], (api) => !api.coupe);
    circ = circuits(THREE, I.boucles);
    circ.groupe.visible = false;
    fl3.groupe.add(circ.groupe);
    ancre(fl3.groupe, 'Circuit primaire : eau sous pression, en boucle fermée', [-6.5, 18, 6.5], (api) => !!api.circuits, true);
    ancre(fl3.groupe, 'Circuit secondaire : la vapeur fait tourner la turbine', [0, 30, 96], (api) => !!api.circuits, true);
    ancre(fl3.groupe, 'Eau de mer : refroidit le condenseur sans toucher les autres circuits', [-8, 8, 235], (api) => !!api.circuits, true);
  }

  // EPR2 : étapes du chantier, d'après la partie ou à parcourir
  let cycle = 6;
  const seul = epr2 && unitesPartie.length === 1;
  const suivi = epr2 && unitesPartie.length > 0; // la scène suit les réacteurs de la partie
  const iFocus = seul ? 0 : Math.min(1, Math.max(0, d.focus ?? 0));
  const datesDe = (i) => (unitesPartie[i]?.beton ? { beton: unitesPartie[i].beton, service: unitesPartie[i].service } : null);
  if (epr2) {
    const etapes = tranches.map((_, i) => (unitesPartie.length ? etapeDepuis(unitesPartie[i] ?? unitesPartie[0]) : 5));
    tranches.forEach((u, i) => u.appliquerEtape(etapes[i]));
    cycle = etapes[0] >= 5 && (seul || etapes[1] >= 5) ? 6 : etapes[0];
    if (seul) tranches[1].groupe.visible = false;
    if (d.commande) tranches[iFocus].appliquerEtape(0); // commande : le chantier part du terrain nu
    tranches.forEach((u, i) => { if (!(seul && i === 1)) ancre(u.groupe, noms[i], [0, 66, 0], () => true); });
  }

  // Ombres : les solides portent et reçoivent, l'eau, les circuits et les fantômes ne portent pas
  site.traverse((o) => {
    if (!o.isMesh) return;
    const transparent = (Array.isArray(o.material) ? o.material : [o.material]).some((m) => m.transparent);
    o.castShadow = !transparent && !o.userData.sansOmbre && !o.userData.sansOmbrePortee;
    o.receiveShadow = !o.userData.sansOmbre;
  });
  racine.updateMatrixWorld(true);
  racine.userData.legendes = legendes.map(({ texte, a, montrer, toujours }) => ({ texte, point: a.getWorldPosition(new THREE.Vector3()), montrer, toujours }));
  racine.userData.brume = [0xc9dcec, 40, 130];
  racine.userData.taille = 22;
  racine.userData.tranches = tranches; // pour les tests : état des tranches (étape, coupe, intérieur)
  racine.userData.legendesEtagees = true; // beaucoup de bâtiments proches : la visionneuse évite les chevauchements

  // Commandes
  racine.userData.commandes = epr2
    ? [
      { id: 'coupe', libelle: 'Vue en coupe', actif: 'Refermer les enceintes' },
      { id: 'etape', type: 'action', libelle: '🏗️ Étape suivante du chantier' },
      { id: 'accelere', type: 'action', libelle: '🎬 Chantier en accéléré' },
    ]
    : [
      { id: 'coupe', libelle: 'Vue en coupe', actif: 'Refermer l\'enceinte' },
      { id: 'circuits', libelle: 'Montrer les trois circuits', actif: 'Masquer les circuits' },
      { id: 'couvercle', type: 'action', libelle: statut === 'arret' ? '🔧 Remplacer le couvercle (2026-2027)' : '🔧 Revoir le remplacement du couvercle', requiert: 'coupe', aide: 'Ouvrez d\'abord la vue en coupe' },
    ];

  // Message d'accueil selon l'état dans la partie
  const ACCUEIL = {
    arret: '⏸ Flamanville 3 est à l\'arrêt pour sa première visite complète, depuis le 26 septembre 2026 (environ 350 jours) : ouvrez la vue en coupe pour suivre le remplacement du couvercle de la cuve.',
    service: '⚡ Flamanville 3 produit : environ 1 600 MW nets, plus que tout autre réacteur français.',
    vd: '🔍 Flamanville 3 est en visite décennale : contrôles approfondis et épreuve de l\'enceinte.',
    ferme: 'Flamanville 3 est fermé.',
  };
  let hudFin = 0, accueil = 0;
  const annoncer = (texte, ton = 'info', duree = 9000, t = 0) => { racine.userData.hud = texte ? { texte, ton } : null; hudFin = t + duree; };
  if (!epr2) annoncer(ACCUEIL[statut] ?? null, 'info');
  else if (suivi && d.projet) {
    const dt = datesDe(iFocus);
    annoncer(`📐 Projet : ${noms[iFocus]}, montré terminé${dt ? ` (premier béton vers ${an(dt.beton)}, mise en service visée en ${an(dt.service)})` : ''}. « 🎬 Chantier en accéléré » montre sa construction.`);
  } else if (suivi && !d.commande) annoncer(texteEtape(Math.min(5, tranches[iFocus].etape), noms[iFocus], idSite === 'penly', datesDe(iFocus)));
  if (racine.userData.hud) accueil = 11000;

  // Chantier en accéléré : les six étapes du réacteur suivi (de la paire, sans partie), le levage du dôme compris
  const DUREES = [3.6, 3.6, 3.6, 8.6, 3.6]; // secondes par étape ; le levage du dôme dure environ 7,4 s
  let film = null, filmAuDemarrage = epr2 && !!d.commande;
  const regler = (u, k, t) => { const avant = u.etape; u.appliquerEtape(k); if (k === 3 && avant !== 3) u.leverDome(t); };
  const jouerFilm = (t) => {
    const ecoule = (t - film.t0) / 1000;
    let k = 0, cumul = 0;
    while (k < DUREES.length && ecoule >= cumul + DUREES[k]) { cumul += DUREES[k]; k += 1; }
    if (k === film.k) return;
    film.k = k;
    if (suivi) regler(tranches[iFocus], k, t);
    else tranches.forEach((u, i) => regler(u, i === 0 || k >= 5 ? k : Math.max(0, k - 1), t));
    const i = suivi ? iFocus : 0;
    annoncer(texteEtape(k, noms[i], idSite === 'penly', datesDe(i)), k >= 5 ? 'succes' : 'info', k >= 5 ? 12000 : 60000, t);
    if (k >= 5) { film = null; cycle = 6; }
  };

  // Remplacement du couvercle : trajectoire du crochet du pont polaire (coordonnées de la tranche)
  const ARRIVEE = 16.6 + LEVAGE, HAUT = 38.5, DEPOSE = 26.4 + LEVAGE;
  const SCENARIO = [
    { d: 2.5, vers: [0, HAUT, 0], hud: 'Le pont polaire se place au-dessus de la cuve.' },
    { d: 2.5, vers: [0, ARRIVEE, 0] },
    { d: 0.4, prendre: 'tete' },
    { d: 3, vers: [0, HAUT, 0], hud: 'Il soulève l\'ancien couvercle : son acier contient trop de carbone par endroits (anomalie révélée en 2015).' },
    { d: 2, vers: [9, HAUT, 0] },
    { d: 2.5, vers: [16, HAUT, -6] },
    { d: 2, vers: [16, DEPOSE, -6] },
    { d: 0.4, poser: true },
    { d: 1.5, vers: [16, HAUT, -6], hud: 'Le nouveau couvercle, arrivé sur le site le 16 juin 2026, est pris à son tour.' },
    { d: 2.5, vers: [16, HAUT, 7] },
    { d: 2, vers: [16, DEPOSE, 7] },
    { d: 0.4, prendre: 'teteNeuve' },
    { d: 2, vers: [16, HAUT, 7] },
    { d: 2.5, vers: [9, HAUT, 0] },
    { d: 2, vers: [0, HAUT, 0] },
    { d: 3, vers: [0, ARRIVEE, 0], hud: 'Il est posé sur la cuve ; les mécanismes de commande des grappes seront ensuite raccordés.' },
    { d: 0.4, poser: true },
    { d: 3, vers: [0, 38, -14], hud: '✅ Couvercle remplacé : suivent les essais, puis le redémarrage, prévu après environ 350 jours d\'arrêt.', ton: 'succes' },
  ];
  let scenario = null;
  const jouerScenario = (t) => {
    const I = fl3.interieur;
    const ecoule = (t - scenario.t0) / 1000;
    let debut = 0, pos = [0, 38, -14];
    for (let i = 0; i < SCENARIO.length; i++) {
      const e = SCENARIO[i];
      const fin = debut + e.d;
      // Première image dans cette étape (ou étape sautée, si l'onglet était caché) : ses effets, dans l'ordre
      if (i > scenario.etape) {
        scenario.etape = i;
        if (e.prendre) scenario.charge = I[e.prendre];
        if (e.poser) scenario.charge = null;
        if (e.hud) annoncer(e.hud, e.ton ?? 'info', 60000, t);
      }
      if (ecoule < fin) {
        const k = lisse((ecoule - debut) / e.d);
        const p = e.vers ? pos.map((x, j) => x + (e.vers[j] - x) * k) : pos;
        I.crochet(p[0], p[1], p[2], scenario.charge);
        return;
      }
      if (e.vers) pos = e.vers;
      I.crochet(pos[0], pos[1], pos[2], scenario.charge);
      debut = fin;
    }
    I.crochet(0, 38, -14, null);
    annoncer(SCENARIO.at(-1).hud, 'succes', 7000, t);
    scenario = null;
  };

  let coupe = false, tPrecedent = null;
  racine.userData.animer = (t, api) => {
    const dt = tPrecedent == null ? 0 : Math.min(0.1, (t - tPrecedent) / 1000);
    tPrecedent = t;
    if (!!api.coupe !== coupe) { coupe = !!api.coupe; for (const u of tranches) u.couper(coupe); }
    if (accueil) { hudFin = t + accueil; accueil = 0; } // message d'accueil : sa durée court à partir de la première image
    if (racine.userData.hud && t > hudFin && !scenario && !film) racine.userData.hud = null;
    if (fl3) {
      circ.groupe.visible = !!api.circuits;
      if (api.circuits) circ.animer(dt);
      if (api.couvercle) {
        api.couvercle = false;
        if (!scenario) {
          const I = fl3.interieur;
          I.tete.visible = true;
          I.tete.position.set(0, 16.6, 0);
          I.teteNeuve.visible = true;
          I.teteNeuve.position.set(16, 26.4, 7);
          scenario = { t0: t, depart: [0, 38, -14], etape: -1, charge: null };
          api.vue?.('Intérieur'); // de loin, l'opération est trop petite : la caméra entre dans l'enceinte
        }
      }
      if (scenario) jouerScenario(t);
    } else {
      if (filmAuDemarrage) { filmAuDemarrage = false; film = { t0: t, k: -1 }; }
      if (api.accelere) { api.accelere = false; film = { t0: t, k: -1 }; }
      if (api.etape) {
        api.etape = false;
        film = null;
        if (suivi) {
          // Partie : seul le réacteur suivi avance, l'autre garde l'étape de son chantier
          const u = tranches[iFocus];
          const k = ((u.etape ?? 5) + 1) % 6;
          regler(u, k, t);
          annoncer(texteEtape(k, noms[iFocus], idSite === 'penly', datesDe(iFocus)), k >= 5 ? 'succes' : 'info', 12000, t);
        } else {
          cycle = (cycle + 1) % 7;
          const k = [Math.min(5, cycle), Math.max(0, Math.min(5, cycle - 1))];
          tranches.forEach((u, i) => regler(u, k[i], t));
          annoncer(texteEtape(k[0], noms[0], idSite === 'penly'), k[0] >= 5 ? 'succes' : 'info', 12000, t);
        }
      }
      if (film) jouerFilm(t);
      for (const u of tranches) u.animerChantier(t);
    }
  };
  return racine;
}
