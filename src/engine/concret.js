/**
 * Chiffres parlants : ramène les grandeurs macroéconomiques à des ordres de
 * grandeur du quotidien (par habitant, par seconde, en nombre de personnes,
 * en prix d'un panier de courses, en budgets de ministères).
 *
 * Populations :
 *  - France : 69,1 millions d'habitants au 1er janvier 2026 (Insee, Bilan
 *    démographique 2025, Insee Première n° 2087) ;
 *  - Allemagne : 83,5 millions fin 2025 (Destatis, communiqué de janvier 2026) ;
 *  - États-Unis : 341,8 millions au 1er juillet 2025 (Census Bureau, Vintage 2025).
 * Adultes (18 ans ou plus) : estimations arrondies à partir de la structure
 * par âge (environ 80 % de la population en France, 84 % en Allemagne, 78 %
 * aux États-Unis). Ce sont des ordres de grandeur, pas des comptages.
 */
import { dureeTrimestres } from './calendrier.js';

export const POPULATIONS = {
  france: { habitants: 69.1, adultes: 55, gentile: 'Français' },
  allemagne: { habitants: 83.5, adultes: 70, gentile: 'Allemands' },
  etatsUnis: { habitants: 341.8, adultes: 268, gentile: 'Américains' },
};

const SECONDES_PAR_AN = 365.25 * 24 * 3600;

/** Postes budgétaires qui servent de points de comparaison (les plus parlants d'abord). */
const POSTES_REPERES = [
  ['education', 'de l\'Éducation'],
  ['defense', 'de la Défense'],
  ['interieurJustice', 'de l\'Intérieur et de la Justice'],
  ['recherche', 'de la Recherche et de l\'Enseignement supérieur'],
  ['ecologieEnergie', 'de la Transition écologique'],
  ['transports', 'des Transports'],
  ['culture', 'de la Culture'],
];

export function population(e) {
  return POPULATIONS[e?.pays] ?? POPULATIONS.france;
}

const nf = {};
/** Nombre au format français (espaces fines insécables, virgule décimale). */
function fr(x, d = 0) {
  nf[d] ??= new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  return nf[d].format(x).replace('-', '−');
}

/** Montant en unités monétaires, arrondi de façon lisible (« 52 600 € », « 5 200 € »). */
export function montant(x, devise = '€') {
  const a = Math.abs(x);
  const arrondi = a >= 10000 ? Math.round(a / 100) * 100 : a >= 1000 ? Math.round(a / 10) * 10 : a >= 10 ? Math.round(a) : Math.round(a * 10) / 10;
  return `${x < 0 ? '−' : ''}${fr(arrondi, arrondi < 10 && arrondi % 1 ? 1 : 0)}\u00a0${devise}`;
}

/** Effectif lisible à partir d'un nombre en millions (« 2,7 millions », « 530 000 », « 45 000 »). */
export function effectif(millions) {
  const n = Math.abs(millions) * 1e6;
  if (n >= 995000) {
    const m = n / 1e6;
    return `${fr(m, m >= 9.95 ? 0 : 1)}\u00a0million${m >= 1.95 ? 's' : ''}`;
  }
  const arrondi = n >= 100000 ? Math.round(n / 10000) * 10000 : n >= 10000 ? Math.round(n / 1000) * 1000 : Math.max(0, Math.round(n / 100) * 100);
  return fr(arrondi, 0);
}

/** Effectif suivi d'un nom : « 2,7 millions de chômeurs », « 14 millions d'Allemands », « 530 000 chômeurs ». */
const deNom = (texte, nom) => (/million/.test(texte) ? `${texte} ${/^[aeiouyéèêàâîôûAEIOUYÉÈÊÀÂÎÔÛ]/.test(nom) ? 'd\'' : 'de '}${nom}` : `${texte} ${nom}`);

/** Milliards par an → unités monétaires par habitant (et par an). */
export function parHabitant(e, milliards) {
  return milliards * 1000 / population(e).habitants;
}

/** Milliards par an → unités monétaires par seconde. */
export function parSeconde(milliards) {
  return milliards * 1e9 / SECONDES_PAR_AN;
}

/** Points de popularité → nombre d'adultes (en millions). */
export function personnesPourPoints(e, points) {
  const p = population(e);
  return { millions: Math.abs(points) / 100 * p.adultes, gentile: p.gentile };
}

/** Nombre de chômeurs (millions) pour un taux donné (par défaut, le taux courant). */
export function chomeurs(e, taux = e.macro.chomage) {
  return (e.macro.populationActive ?? 0) * taux / 100;
}

/** Plus gros budget de ministère qu'un montant dépasse (« plus que le budget de la Défense »). */
export function comparaisonBudget(e, milliards) {
  const reperes = POSTES_REPERES.filter(([id]) => e.budget?.[id]?.montant > 0).map(([id, nom]) => ({ id, nom, montant: e.budget[id].montant }));
  if (!reperes.length) return null;
  const depasse = reperes.filter((r) => milliards >= r.montant).sort((a, b) => b.montant - a.montant)[0];
  if (depasse) {
    const ratio = milliards / depasse.montant;
    return ratio >= 1.9 ? `≈ ${fr(ratio, 1)} fois le budget ${depasse.nom}` : `plus que le budget ${depasse.nom}`;
  }
  return null;
}

/**
 * Équivalences concrètes des grands indicateurs, pour les tuiles du tableau
 * de bord et les infobulles (textes courts, commençant par « ≈ » quand c'est
 * une approximation).
 */
export function chiffresParlants(e) {
  const m = e.macro, f = e.finances, p = population(e);
  const dev = e.statique?.devise ?? '€';
  const pibHab = parHabitant(e, m.pibNominal);
  const gain = m.pibNominal * (m.croissanceAnnuelle ?? 0) / 100;
  const nbChomeurs = chomeurs(e);
  const panier = 100 * (1 + (m.inflation ?? 0) / 100);
  const approbateurs = personnesPourPoints(e, e.social?.popularite ?? 0);
  const tonnes = e.climat?.emissions ? e.climat.emissions / p.habitants : null;
  return {
    pib: `≈ ${montant(pibHab, dev)} par habitant et par an`,
    croissance: Math.abs(parHabitant(e, gain)) >= 1 ? `${gain >= 0 ? '≈ +' : '≈ −'}${montant(Math.abs(parHabitant(e, gain)), dev)} de richesse produite par habitant en un an` : null,
    inflation: `un panier de 100\u00a0${dev} coûte ${fr(panier, 2)}\u00a0${dev} un an plus tard`,
    chomage: `≈ ${deNom(effectif(nbChomeurs), 'chômeurs')}`,
    dette: `≈ ${montant(parHabitant(e, f.dette), dev)} par habitant`,
    deficit: f.deficit >= 0 ? `≈ ${montant(parSeconde(f.deficit), dev)} empruntés chaque seconde` : `≈ ${montant(parSeconde(-f.deficit), dev)} d'excédent chaque seconde`,
    interets: [`≈ ${montant(parHabitant(e, f.interets), dev)} par habitant et par an`, comparaisonBudget(e, f.interets)].filter(Boolean).join(', '),
    popularite: `≈ ${deNom(effectif(approbateurs.millions), approbateurs.gentile)} adultes vous approuvent`,
    emissions: tonnes !== null ? `≈ ${fr(tonnes, 1)}\u00a0t de CO₂e par habitant et par an` : null,
  };
}

/**
 * Variations concrètes d'un trimestre à l'autre, pour le bilan du trimestre
 * et la presse : « ≈ 65 000 chômeurs de plus », « ≈ +1 200 € de dette par
 * habitant »… h0 et h1 sont deux instantanés de l'historique.
 */
export function variationsParlantes(e, h0, h1) {
  if (!h0 || !h1) return {};
  const dev = e.statique?.devise ?? '€';
  const pib = e.macro.pibNominal;
  const res = {};
  const actifs = e.macro.populationActive ?? 0;
  const dChom = actifs * (h1.chomage - h0.chomage) / 100;
  if (Math.abs(dChom) >= 0.0005) res.chomage = `≈ ${deNom(effectif(dChom), 'chômeurs')} ${dChom > 0 ? 'de plus' : 'de moins'}`;
  if (Number.isFinite(h1.inflation)) res.inflation = `un panier de 100\u00a0${dev} coûte ${fr(100 + h1.inflation, 2)}\u00a0${dev} un an plus tard`;
  const dDeficit = pib * (h1.deficit - h0.deficit) / 100;
  if (Math.abs(dDeficit) >= 0.5) res.deficit = `≈ ${fr(Math.abs(dDeficit), 0)}\u00a0Md${dev} de déficit ${dDeficit > 0 ? 'en plus' : 'en moins'} par an (≈ ${montant(Math.abs(parHabitant(e, dDeficit)), dev)} par habitant)`;
  if ([h0.dette, h0.pib, h1.dette, h1.pib].every(Number.isFinite)) {
    const dDette = (h1.dette * h1.pib - h0.dette * h0.pib) / 100;
    if (Math.abs(dDette) >= 1) res.dette = `${dDette > 0 ? '+' : '−'}${fr(Math.abs(dDette), 0)}\u00a0Md${dev} en ${dureeTrimestres(Math.max(1, (h1.tour ?? 0) - (h0.tour ?? 0)))}, ≈ ${dDette > 0 ? '+' : '−'}${montant(Math.abs(parHabitant(e, dDette)), dev)} par habitant`;
  }
  const dInterets = (h1.interets ?? 0) - (h0.interets ?? 0);
  if (Math.abs(dInterets) >= 0.1) res.interets = `≈ ${dInterets > 0 ? '+' : '−'}${montant(Math.abs(parHabitant(e, dInterets)), dev)} par habitant et par an`;
  const dPop = (h1.popularite ?? 0) - (h0.popularite ?? 0);
  if (Math.abs(dPop) >= 0.5) {
    const p = personnesPourPoints(e, dPop);
    res.popularite = `≈ ${deNom(effectif(p.millions), p.gentile)} ${dPop > 0 ? 'de plus' : 'de moins'} vous approuvent`;
  }
  const dCroiss = (h1.croissanceA ?? 0);
  if (Number.isFinite(h1.croissanceA) && Math.abs(parHabitant(e, pib * dCroiss / 100)) >= 1) res.croissanceA = `≈ ${dCroiss >= 0 ? '+' : '−'}${montant(Math.abs(parHabitant(e, pib * dCroiss / 100)), dev)} de richesse par habitant sur un an`;
  return res;
}

/** Coût annuel (milliards) exprimé par habitant : « ≈ 145 € par habitant et par an ». */
export function coutParHabitant(e, milliards) {
  const dev = e.statique?.devise ?? '€';
  return `≈ ${montant(Math.abs(parHabitant(e, milliards)), dev)} par habitant et par an`;
}
