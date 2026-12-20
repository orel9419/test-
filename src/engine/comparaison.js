/**
 * Comparer des parties.
 *
 * - resumerPartie : fiche légère d'une partie (pays, rôle, date de jeu, score,
 *   indicateurs trimestre par trimestre, réformes en vigueur). La bibliothèque
 *   « Mes parties » la garde à côté de l'état complet : on liste et on compare
 *   sans relire des centaines de kilo-octets par partie.
 * - comparerParties : deux à quatre parties côte à côte, au même trimestre
 *   (comparaison équitable) ou à leur dernier trimestre joué.
 * - seriesComparees : une courbe par partie, sur un axe des trimestres commun.
 *
 * Module pur : il lit l'état sans le modifier.
 */
import { libelleTrimestre, tourDeJeu, nbToursDeJeu, rythmePartie } from './calendrier.js';
import { CAMPS } from '../data/camps.js';
import { calculerScore } from './score.js';
import { soliditePouvoir } from './pouvoir.js';
import { trouverReforme } from './reformes.js';
import { normaliserMode } from '../model/parametres.js';

const arrondi = (x) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 100) / 100 : null);
const ratio = (x, pib) => (typeof x === 'number' && typeof pib === 'number' && pib > 0 ? x / pib * 100 : null);

/**
 * Indicateurs comparés. « sens » : 1 si plus haut vaut mieux, −1 si plus bas
 * vaut mieux, 0 si aucun niveau n'est meilleur en soi (la dépense publique est
 * un choix politique) ; « cible » : la meilleure valeur est la plus proche.
 */
export const INDICATEURS_COMPARAISON = [
  { id: 'popularite', nom: 'Popularité', unite: '%', decimales: 0, sens: 1, groupe: 'Politique et société', lire: (h) => h.popularite },
  { id: 'cohesion', nom: 'Cohésion sociale', unite: '/100', decimales: 0, sens: 1, groupe: 'Politique et société', lire: (h) => h.cohesion },
  { id: 'croissanceA', nom: 'Croissance sur un an', unite: '%', decimales: 1, sens: 1, groupe: 'Économie', lire: (h) => h.croissanceA },
  { id: 'chomage', nom: 'Chômage', unite: '%', decimales: 1, sens: -1, groupe: 'Économie', lire: (h) => h.chomage },
  { id: 'inflation', nom: 'Inflation', unite: '%', decimales: 1, cible: 2, groupe: 'Économie', lire: (h) => h.inflation },
  { id: 'soldeCommercial', nom: 'Solde commercial', unite: 'Md€', decimales: 0, sens: 1, groupe: 'Économie', lire: (h) => h.soldeCommercial },
  { id: 'deficit', nom: 'Déficit public', unite: '% du PIB', decimales: 1, sens: -1, groupe: 'Finances publiques', lire: (h) => h.deficit },
  { id: 'dette', nom: 'Dette publique', unite: '% du PIB', decimales: 1, sens: -1, groupe: 'Finances publiques', lire: (h) => h.dette },
  { id: 'taux10', nom: 'Taux d\'emprunt à 10 ans', unite: '%', decimales: 2, sens: -1, groupe: 'Finances publiques', lire: (h) => h.taux10 },
  { id: 'interets', nom: 'Charge d\'intérêts', unite: '% du PIB', decimales: 1, sens: -1, groupe: 'Finances publiques', lire: (h) => ratio(h.interets, h.pib) },
  { id: 'depenses', nom: 'Dépense publique', unite: '% du PIB', decimales: 1, sens: 0, groupe: 'Finances publiques', lire: (h) => ratio(h.depenses, h.pib) },
  { id: 'recettes', nom: 'Recettes publiques', unite: '% du PIB', decimales: 1, sens: 0, groupe: 'Finances publiques', lire: (h) => ratio(h.recettes, h.pib) },
  { id: 'emissions', nom: 'Émissions de gaz à effet de serre', unite: 'Mt CO₂e', decimales: 0, sens: -1, groupe: 'Climat et monde', lire: (h) => h.emissions },
  { id: 'basCarbone', nom: 'Électricité bas carbone', unite: '%', decimales: 1, sens: 1, groupe: 'Climat et monde', lire: (h, ctx) => ctx.basCarbone.get(h.trimestre) ?? null },
  { id: 'influence', nom: 'Influence internationale', unite: '/100', decimales: 0, sens: 1, groupe: 'Climat et monde', lire: (h) => h.influence },
];

/** Rang chronologique d'un libellé (« Départ » d'abord, puis « T4 2026 », « T1 2027 »…). */
export function rangTrimestre(libelle) {
  if (libelle === 'Départ') return -1;
  const m = /^T([1-4]) (\d{4})$/.exec(String(libelle ?? ''));
  return m ? Number(m[2]) * 4 + Number(m[1]) - 1 : Number.NaN;
}

/** Libellé du trimestre d'un tour donné de la partie. */
function trimestreDuTour(e, tour) {
  const k = e.trimestre.annee * 4 + (e.trimestre.t - 1) + (tour - e.tour);
  return libelleTrimestre({ annee: Math.floor(k / 4), t: (k % 4) + 1 });
}

/**
 * Fiche légère d'une partie, pour la bibliothèque et les comparaisons.
 * Résiste aux sauvegardes anciennes ou incomplètes (champs absents : null).
 */
export function resumerPartie(e) {
  const h = Array.isArray(e.historique) ? e.historique : [];
  const ctx = { basCarbone: new Map((e.electricite?.trimestres ?? []).map((x) => [x.trimestre, x.partBasCarbone])) };
  const series = { trimestres: h.map((x) => String(x.trimestre)) };
  for (const ind of INDICATEURS_COMPARAISON) {
    const v = h.map((x) => { try { return arrondi(ind.lire(x, ctx)); } catch { return null; } });
    if (v.some((y) => y !== null)) series[ind.id] = v;
  }
  let score = null;
  try {
    const s = e.termine && e.score ? e.score : calculerScore(e);
    score = { total: s.total, mention: s.mention, provisoire: !e.termine };
  } catch { /* sauvegarde trop ancienne pour le score */ }
  let solidite = null;
  if (!e.termine) {
    try { const s = soliditePouvoir(e); solidite = { score: s.score, libelle: s.libelle }; } catch { /* idem */ }
  }
  const reformes = (e.reformes?.actives ?? [])
    .filter((a) => !a.diplomatique)
    .map((a) => ({
      id: a.id,
      nom: a.nom ?? trouverReforme(a.id)?.nom ?? a.id,
      option: a.libelleOption ?? null,
      tour: a.tourAdoption ?? null,
      trimestre: Number.isInteger(a.tourAdoption) && e.trimestre ? trimestreDuTour(e, a.tourAdoption) : null,
      appliquee: !!a.appliquee,
    }))
    .sort((a, b) => (a.tour ?? 0) - (b.tour ?? 0));
  return {
    version: 1,
    pays: e.pays,
    nomPays: e.statique?.nom ?? e.pays,
    drapeau: e.statique?.drapeau ?? '',
    devise: e.statique?.devise ?? '€',
    role: e.role ?? 'chef_gouvernement',
    // Camp politique (France) : les anciennes parties, sans camp, jouaient le bloc central
    camp: e.pays === 'france' ? (e.politique?.camp ?? 'EPR') : null,
    campNom: e.pays === 'france' ? (CAMPS[e.politique?.camp ?? 'EPR']?.court ?? null) : null,
    titre: e.statique?.chefGouvernement?.titre ?? null,
    mode: e.mode ? normaliserMode(e.mode) : null,
    intensite: e.intensiteReformes === 2 ? 'accentuee' : 'realiste',
    horizon: e.horizon ?? null,
    bacASable: !!e.bacASable,
    // Tours de jeu (un tour = un semestre pour les nouvelles parties, un trimestre pour les anciennes)
    tour: tourDeJeu(e),
    nbTours: nbToursDeJeu(e),
    rythme: rythmePartie(e),
    trimestre: e.trimestre ? libelleTrimestre(e.trimestre) : null,
    dernierTrimestre: series.trimestres.at(-1) ?? null,
    termine: !!e.termine,
    issue: e.issue ? { type: String(e.issue.type ?? ''), texte: String(e.issue.texte ?? '') } : null,
    graineDepart: Number.isInteger(e.graineDepart) ? e.graineDepart : null,
    score,
    solidite,
    reformes,
    series,
  };
}

/** Indices des meilleures valeurs d'une ligne (aucun si personne ne se détache). */
function meilleurs(ind, valeurs) {
  const pres = valeurs.map((v, i) => [v, i]).filter(([v]) => typeof v === 'number');
  if (pres.length < 2 || (!ind.sens && ind.cible === undefined)) return [];
  const note = (v) => (ind.cible !== undefined ? -Math.abs(v - ind.cible) : ind.sens * v);
  const tolerance = 0.5 * 10 ** -ind.decimales;
  const max = Math.max(...pres.map(([v]) => note(v)));
  const min = Math.min(...pres.map(([v]) => note(v)));
  if (max - min < tolerance) return []; // toutes égales à l'arrondi près
  return pres.filter(([v]) => max - note(v) < tolerance).map(([, i]) => i);
}

/** Dernier trimestre présent dans toutes les parties. */
function trimestreCommun(resumes) {
  const listes = resumes.map((r) => new Set(r.series?.trimestres ?? []));
  const communs = [...listes[0] ?? []].filter((t) => listes.every((l) => l.has(t)));
  return communs.sort((a, b) => rangTrimestre(a) - rangTrimestre(b)).at(-1) ?? null;
}

/**
 * Compare deux à quatre parties.
 * @param {Array} resumes fiches produites par resumerPartie
 * @param {object} options { quand: 'commune' (même trimestre, par défaut) ou 'derniere' (dernier trimestre de chacune) }
 */
export function comparerParties(resumes, { quand = 'commune' } = {}) {
  const n = resumes.length;
  const dateCommune = n ? trimestreCommun(resumes) : null;
  const memeDate = quand === 'commune' && dateCommune !== null;
  const indices = resumes.map((r) => {
    const t = r.series?.trimestres ?? [];
    return memeDate ? t.indexOf(dateCommune) : t.length - 1;
  });
  const dates = resumes.map((r, i) => r.series?.trimestres?.[indices[i]] ?? null);

  const lignes = INDICATEURS_COMPARAISON.map((ind) => {
    const valeurs = resumes.map((r, i) => (indices[i] >= 0 ? r.series?.[ind.id]?.[indices[i]] ?? null : null));
    if (valeurs.every((v) => v === null)) return null;
    return {
      id: ind.id, nom: ind.nom, unite: ind.unite, decimales: ind.decimales, sens: ind.sens ?? 0, cible: ind.cible ?? null, groupe: ind.groupe,
      valeurs,
      depart: resumes.map((r) => r.series?.[ind.id]?.[0] ?? null),
      meilleurs: meilleurs(ind, valeurs),
    };
  }).filter(Boolean);
  // Nombre d'indicateurs où chaque partie fait seule mieux que les autres
  const victoires = resumes.map((_, i) => lignes.filter((l) => l.meilleurs.length === 1 && l.meilleurs[0] === i).length);

  // Réformes en vigueur à la date comparée (adoptées au plus tard ce trimestre-là)
  const limite = resumes.map((_, i) => rangTrimestre(dates[i]));
  const parId = new Map();
  resumes.forEach((r, i) => {
    for (const x of r.reformes ?? []) {
      if (x.trimestre && Number.isFinite(limite[i]) && rangTrimestre(x.trimestre) > limite[i]) continue;
      const l = parId.get(x.id) ?? { id: x.id, nom: x.nom, parPartie: Array(n).fill(null) };
      l.parPartie[i] = { option: x.option, trimestre: x.trimestre };
      parId.set(x.id, l);
    }
  });
  const premier = (l) => Math.min(...l.parPartie.filter(Boolean).map((p) => rangTrimestre(p.trimestre)).filter(Number.isFinite), Infinity);
  const reformes = [...parId.values()]
    .map((l) => {
      const presentes = l.parPartie.filter(Boolean);
      return { ...l, nb: presentes.length, commune: presentes.length === n, memeOption: presentes.every((p) => p.option === presentes[0].option) };
    })
    .sort((a, b) => b.nb - a.nb || premier(a) - premier(b) || a.nom.localeCompare(b.nom, 'fr'));

  const graines = resumes.map((r) => r.graineDepart);
  // Réglages qui changent les règles du jeu : à code égal, ils expliquent une partie des écarts.
  // Une valeur inconnue (fiche ancienne) n'est pas comptée comme une différence.
  const lireReglage = {
    mode: (r) => (r.mode ? normaliserMode(r.mode) : null),
    role: (r) => r.role ?? null,
    camp: (r) => r.camp ?? null,
    intensite: (r) => r.intensite ?? null,
    horizon: (r) => r.horizon ?? 'mandat', // sans horizon : un seul mandat
  };
  const differe = (cle) => {
    const connues = resumes.map(lireReglage[cle]).filter((v) => v !== null);
    return connues.length > 1 && connues.some((v) => v !== connues[0]);
  };
  const reglagesDifferents = ['mode', 'role', 'camp', 'intensite', 'horizon'].filter(differe);
  return {
    quand: memeDate ? 'commune' : 'derniere',
    dateCommune,
    dates,
    lignes,
    victoires,
    reformes,
    reformesCommunes: reformes.filter((l) => l.commune).length,
    reformesPropres: resumes.map((_, i) => reformes.filter((l) => l.nb === 1 && l.parPartie[i]).length),
    memePays: resumes.every((r) => r.pays === resumes[0]?.pays),
    reglagesDifferents,
    memeDepart: n > 1 && graines.every((g) => g !== null && g === graines[0]) && resumes.every((r) => r.pays === resumes[0].pays),
  };
}

/**
 * Courbes d'un indicateur, une par partie, sur l'axe commun des trimestres
 * (une partie plus courte s'arrête plus tôt : valeurs nulles ensuite).
 */
export function seriesComparees(resumes, id) {
  const etiquettes = [...new Set(resumes.flatMap((r) => r.series?.trimestres ?? []))]
    .filter((t) => Number.isFinite(rangTrimestre(t)))
    .sort((a, b) => rangTrimestre(a) - rangTrimestre(b));
  const series = resumes.map((r) => {
    const t = r.series?.trimestres ?? [];
    const v = r.series?.[id] ?? [];
    const m = new Map(t.map((x, k) => [x, v[k] ?? null]));
    return etiquettes.map((x) => m.get(x) ?? null);
  });
  return { etiquettes, series };
}
