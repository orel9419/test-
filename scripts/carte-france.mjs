/**
 * Produit `src/data/carteFrance.js` : contours des 18 régions et position des
 * sites. À relancer seulement pour changer la carte (nouveau lieu, contours
 * plus ou moins détaillés). Les outils nécessaires ne sont pas des dépendances
 * du jeu ; les installer à part, dans un dossier temporaire :
 *
 *   mkdir /tmp/carte && cd /tmp/carte && npm init -y
 *   npm install datamaps@0.5.10 topojson-client@3 topojson-server@3 topojson-simplify@3 d3-geo@3
 *   node <dépôt>/scripts/carte-france.mjs /tmp/carte/node_modules
 *
 * Données : paquet « datamaps » (licence MIT, Mark DiMarco), tiré de Natural
 * Earth (domaine public).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const modules = process.argv[2];
if (!modules) { console.error('Usage : node scripts/carte-france.mjs <dossier node_modules des outils> [fra.topo.json] [sortie.js]'); process.exit(1); }
const entree = process.argv[3] ?? path.resolve(modules, 'datamaps/src/js/data/fra.topo.json');
const sortie = process.argv[4] ?? fileURLToPath(new URL('../src/data/carteFrance.js', import.meta.url));
const { merge } = await import(path.resolve(modules, 'topojson-client/src/index.js'));
const { topology } = await import(path.resolve(modules, 'topojson-server/src/index.js'));
const { presimplify, simplify, filter, filterWeight, sphericalTriangleArea } = await import(path.resolve(modules, 'topojson-simplify/src/index.js'));
const { geoConicConformal, geoMercator, geoPath } = await import(path.resolve(modules, 'd3-geo/dist/d3-geo.mjs'));

const REGIONS = {
  hdf: ['AS', 'NO', 'OI', 'PC', 'SO'],
  normandie: ['CV', 'EU', 'MH', 'OR', 'SM'],
  idf: ['ES', 'HD', 'VP', 'SE', 'SS', 'VO', 'VM', 'YV'],
  grand_est: ['AN', 'AB', 'BR', 'HR', 'HM', 'MR', 'MM', 'MS', 'MO', 'VG'],
  bretagne: ['CA', 'FI', 'IV', 'MB'],
  pays_loire: ['LA', 'ML', 'MY', 'ST', 'VD'],
  centre: ['CH', 'EL', 'IN', 'IL', 'LC', 'LT'],
  bfc: ['CO', 'DB', 'HN', 'JU', 'NI', 'SL', 'TB', 'YO'],
  nouvelle_aquitaine: ['CT', 'CM', 'CZ', 'CR', 'DS', 'DD', 'GI', 'HV', 'LD', 'LG', 'PA', 'VN'],
  aura: ['AI', 'AL', 'AH', 'CL', 'DM', 'HL', 'HS', 'IS', 'LR', 'PD', 'RH', 'SV'],
  occitanie: ['AG', 'AD', 'AV', 'GA', 'GE', 'HG', 'HP', 'HE', 'LO', 'LZ', 'PO', 'TA', 'TG'],
  paca: ['AP', 'AM', 'BD', 'HA', 'VR', 'VC'],
  corse: ['CS', 'HC'],
};
const OUTREMER = { guadeloupe: 'GP.', martinique: 'MQ.', guyane: 'GF.', reunion: 'RE.', mayotte: 'YT.' };
const topo = JSON.parse(readFileSync(entree, 'utf8'));
const geoms = topo.objects[Object.keys(topo.objects)[0]].geometries;
const nb = Object.values(REGIONS).flat();
if (nb.length !== 96 || new Set(nb).size !== 96) throw new Error(`Départements : ${nb.length}`);
for (const d of nb) if (!geoms.some((g) => g.id === `FR.${d}`)) throw new Error(`Département absent : ${d}`);

const feature = (id, geometry) => ({ type: 'Feature', id, properties: {}, geometry });
const regions = Object.entries(REGIONS).map(([id, ds]) => feature(id, merge(topo, geoms.filter((g) => ds.some((d) => g.id === `FR.${d}`)))));
const outremer = Object.entries(OUTREMER).map(([id, code]) => feature(id, merge(topo, geoms.filter((g) => g.id === code))));
const fc = (features) => ({ type: 'FeatureCollection', features });

/** Simplifie en gardant les frontières communes (même arc des deux côtés). */
function simplifier(collection, seuil, minIle) {
  let t = topology({ r: collection }, 1e5);
  t = presimplify(t);
  t = simplify(t, seuil);
  t = filter(t, filterWeight(t, minIle));
  return t.objects.r.geometries.map((g) => feature(g.id, merge(t, [g])));
}
/** Chemin SVG compact : premier point absolu, puis déplacements relatifs au dixième. */
function compacter(d) {
  return d.split('M').filter(Boolean).map((s) => {
    const pts = s.replace('Z', '').split('L').map((p) => p.split(',').map((n) => Math.round(Number(n) * 10)));
    let [x, y] = pts[0];
    let r = `M${x / 10} ${y / 10}l`;
    let premier = true;
    for (const [a, b] of pts.slice(1)) {
      const dx = (a - x) / 10, dy = (b - y) / 10;
      if (!dx && !dy) continue;
      const f = (n) => String(n).replace(/^(-?)0\./, '$1.');
      const sx = f(dx), sy = f(dy);
      r += `${premier || sx.startsWith('-') ? '' : ' '}${sx}${sy.startsWith('-') ? '' : ' '}${sy}`;
      premier = false; x = a; y = b;
    }
    return `${r}z`;
  }).join('');
}

const L = 600, H = 560;
const metropole = simplifier(fc(regions), 7e-4, 4e-3);
const projection = geoConicConformal().parallels([44, 49]).rotate([-3, 0]).fitExtent([[8, 8], [L - 8, H - 8]], fc(metropole));
const trace = geoPath(projection);
const TRACES = {};
for (const f of metropole) TRACES[f.id] = compacter(trace(f));
/** Encarts d'outre-mer : chacun à sa propre échelle, dans un carré. */
const ENCART = 96;
for (const f of simplifier(fc(outremer), 3e-5, 1e-4)) {
  const p = geoMercator().fitExtent([[6, 6], [ENCART - 6, ENCART - 6]], f);
  TRACES[f.id] = compacter(geoPath(p)(f));
}

/** Centre visuel : le point intérieur le plus éloigné des bords du plus grand polygone. */
function centreVisuel(f, proj) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const anneaux = polys.map((p) => p[0].map((c) => proj(c)));
  const aire = (a) => Math.abs(a.reduce((s, [x, y], i) => { const [u, v] = a[(i + 1) % a.length]; return s + x * v - u * y; }, 0) / 2);
  const a = anneaux.sort((u, v) => aire(v) - aire(u))[0];
  const dedans = (x, y) => { let r = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const [xi, yi] = a[i], [xj, yj] = a[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; };
  const dist = (x, y) => { let m = Infinity; for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const [x1, y1] = a[j], [x2, y2] = a[i]; const l = (x2 - x1) ** 2 + (y2 - y1) ** 2; const t = l ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / l)) : 0; m = Math.min(m, Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1))); } return m; };
  const xs = a.map((p) => p[0]), ys = a.map((p) => p[1]);
  let meilleur = [0, 0, -1];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 2) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 2) if (dedans(x, y)) { const d = dist(x, y); if (d > meilleur[2]) meilleur = [x, y, d]; }
  return meilleur.slice(0, 2).map((n) => Math.round(n));
}
const CENTRES = Object.fromEntries(metropole.map((f) => [f.id, centreVisuel(f, projection)]));

/** Lieux : latitude, longitude (coordonnées géographiques usuelles, arrondies au centième). */
const LIEUX = {
  bugey: [45.80, 5.27], tricastin: [44.33, 4.73], gravelines: [51.01, 2.14], dampierre: [47.73, 2.52], blayais: [45.26, -0.69],
  saint_laurent: [47.72, 1.58], chinon: [47.23, 0.17], cruas: [44.63, 4.76], paluel: [49.86, 0.63], saint_alban: [45.40, 4.75],
  flamanville: [49.54, -1.88], cattenom: [49.42, 6.22], belleville: [47.51, 2.87], nogent: [48.52, 3.52], penly: [49.98, 1.21],
  golfech: [44.11, 0.84], chooz: [50.09, 4.79], civaux: [46.46, 0.65], creys: [45.76, 5.47],
  roussillon: [45.37, 4.81], elbeuf: [49.30, 1.01], douai: [50.37, 3.08], billy_berclau: [50.52, 2.87], crolles: [45.28, 5.88],
  metz: [49.21, 6.16], la_ferte: [47.72, 1.94], villaroche: [48.61, 2.66], belfort: [47.64, 6.86], saint_cloud: [48.84, 2.21],
  ardennes: [49.80, 4.64], fos: [43.44, 4.94], cholet: [47.06, -0.88],
  saint_nazaire: [47.27, -2.20], cherbourg: [49.64, -1.62], merignac: [44.83, -0.69], bure: [48.50, 5.36],
  savoie: [45.42, 6.63], saint_denis: [48.92, 2.36], peronne: [49.93, 2.93], le_havre: [49.49, 0.11],
  paris: [48.86, 2.35],
};
const POINTS = Object.fromEntries(Object.entries(LIEUX).map(([id, [lat, lon]]) => [id, projection([lon, lat]).map((n) => Math.round(n * 10) / 10)]));

const ligne = (o) => Object.entries(o).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replaceAll('"', "'")},`).join('\n');
const texte = `/**
 * Tracés des 18 régions françaises (SVG), produits par \`scripts/carte-france.mjs\`
 * à partir du paquet « datamaps » (licence MIT), lui-même tiré des données du
 * domaine public Natural Earth : départements fusionnés en régions, contours
 * simplifiés, projection conique conforme pour la métropole et la Corse.
 * Chaque région d'outre-mer a sa propre échelle, dans un carré de ${ENCART} unités.
 * Fichier généré : ne pas modifier à la main.
 */
export const LARGEUR = ${L};
export const HAUTEUR = ${H};
export const ENCART = ${ENCART};

/** Contours, par identifiant de région (voir \`regions.js\`). */
export const TRACES = {
${ligne(TRACES)}
};

/** Centre visuel des régions de métropole (étiquettes et épingles). */
export const CENTRES = {
${ligne(CENTRES)}
};

/** Lieux des sites et des chantiers, dans le même repère que les tracés. */
export const POINTS = {
${ligne(POINTS)}
};
`;
writeFileSync(sortie, texte);
console.log('octets', texte.length, Object.entries(TRACES).map(([k, v]) => `${k}:${v.length}`).join(' '));
console.log(JSON.stringify(CENTRES));
