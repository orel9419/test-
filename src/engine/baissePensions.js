/**
 * Baisse des pensions de retraite au-dessus d'un seuil (1 700 € bruts par mois).
 *
 * Qui est concerné ? La pension moyenne (1 705 € bruts fin 2024, DREES) est
 * tirée vers le haut par les fortes pensions : la plupart des retraités
 * touchent moins. Pour chiffrer la part au-dessus du seuil, le jeu utilise une
 * loi log-normale d'écart-type 0,6045 (en logarithme), calée sur la
 * répartition des pensions de droit direct de l'Échantillon interrégimes de
 * retraités 2020 de la DREES : 34 % des retraités à 1 000 € bruts par mois ou
 * moins, 8 % au-dessus de 3 000 €. Contrôles : cette loi redonne la pension
 * moyenne de 2020 (1 540 € contre 1 532 € publiés) et la part au-dessus de
 * 5 150 € (1,1 % contre 1 %). Hypothèse : la forme de la répartition n'a pas
 * changé depuis 2020 ; son niveau suit la pension moyenne de la partie,
 * majorations pour enfants comprises (1 752 € fin 2024, contre 1 705 € sans).
 *
 * Règle : chaque pension au-dessus du seuil baisse du taux choisi, sans
 * descendre sous le seuil (clause anti-effet de seuil : 1 750 € deviennent
 * 1 700 €, pas 1 662 €). Le seuil est revalorisé comme les pensions. Seules
 * les pensions de droit direct, de base et complémentaires, baissent : les
 * pensions de réversion et le minimum vieillesse ne changent pas.
 */

/** Seuil, en euros bruts par mois de décembre 2026. */
export const SEUIL_BAISSE_PENSIONS = 1700;
export const TAUX_BAISSE_PENSIONS = { baisse5: 0.05, baisse7: 0.07, baisse10: 0.1 };
export const SIGMA_PENSIONS = 0.6045;
/** Majorations pour enfants : la répartition DREES les inclut, la pension moyenne du jeu non. */
const MAJORATIONS = 1752 / 1705;
/**
 * Recettes perdues pour chaque euro de pension en moins (hypothèses de jeu) :
 * prélèvements sociaux (CSG à 6,6 ou 8,3 % selon le revenu du foyer, CRDS
 * 0,5 %, Casa 0,3 %, cotisation maladie de 1 % sur les complémentaires) et
 * impôt sur le revenu (taux marginal moyen d'environ 16 % pour les foyers
 * concernés, appliqué après la CSG déductible et l'abattement de 10 %).
 */
export const PERTES_PRELEVEMENTS = { social: 0.09, impot: 0.13 };
/** Prélèvements sociaux d'une pension moyenne (CSG, CRDS et Casa), comme pour le ménage retraité type. */
const PRELEVEMENTS_MENAGE = 0.091;

/** Montant en euros arrondi, avec séparateur des milliers (1 700). */
export const formaterEuros = (x) => Math.round(x).toLocaleString('fr-FR');

/** Fonction de répartition de la loi normale centrée réduite (Abramowitz et Stegun 7.1.26, erreur inférieure à 1,5e-7). */
export function phi(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/** Baisse mensuelle (€) d'une pension donnée, clause anti-effet de seuil comprise. */
export function baisseIndividuelle(pension, taux, seuil = SEUIL_BAISSE_PENSIONS) {
  if (!(pension > seuil)) return 0;
  return pension - Math.max(seuil, pension * (1 - taux));
}

/**
 * Chiffrage à l'état courant de la partie.
 * @param {object} e état
 * @param {string} option 'baisse5' | 'baisse7' | 'baisse10'
 * @returns {{ taux: number, seuil: number, part: number, ramenes: number, concernes: number,
 *   baisseMoyenne: number, masse: number, brute: number, prelevements: number, impot: number, nette: number }}
 *   part et ramenes : parts des retraités touchés et ramenés au seuil ; concernes : millions de personnes ;
 *   baisseMoyenne : € par mois et par retraité touché ; masse, brute, prelevements, impot, nette : Md€ par an.
 */
export function chiffrerBaissePensions(e, option) {
  const taux = TAUX_BAISSE_PENSIONS[option] ?? TAUX_BAISSE_PENSIONS.baisse7;
  const r = e.retraites;
  const moyenne = r.pensionMoyenne * MAJORATIONS;
  const seuil = SEUIL_BAISSE_PENSIONS * (r.indicePensions ?? 1);
  const s = SIGMA_PENSIONS;
  const mu = Math.log(moyenne) - s * s / 2;
  const auDessus = (a) => 1 - phi((Math.log(a) - mu) / s);                   // part des retraités au-dessus de a
  const somme = (a) => moyenne * (1 - phi((Math.log(a) - mu - s * s) / s));  // pensions au-dessus de a, par retraité
  const plein = seuil / (1 - taux);                                           // au-delà, la baisse s'applique en entier
  // Baisse moyenne par retraité : taux plein au-delà de « plein », retour au seuil entre le seuil et « plein »
  const parRetraite = taux * somme(plein) + (somme(seuil) - somme(plein)) - seuil * (auDessus(seuil) - auDessus(plein));
  const part = auDessus(seuil);
  const masse = r.nbRetraites * r.pensionMoyenne * 12 / 1000;                 // pensions de droit direct, Md€ par an
  const brute = masse * parRetraite / moyenne;
  const prelevements = brute * PERTES_PRELEVEMENTS.social;
  const impot = brute * PERTES_PRELEVEMENTS.impot;
  return {
    taux, seuil, part, ramenes: part - auDessus(plein), concernes: part * r.nbRetraites,
    baisseMoyenne: part > 0 ? parRetraite / part : 0, masse, brute, prelevements, impot, nette: brute - prelevements - impot,
  };
}

/**
 * Effets de la réforme pour le trimestre : pensions en moins, recettes perdues,
 * et pension du ménage retraité type (1 705 € au départ, juste au-dessus du seuil).
 */
export function effetsBaissePensions(e, option) {
  const c = chiffrerBaissePensions(e, option);
  const effets = { depenses: { retraites: -c.brute }, recettes: { csg: -c.prelevements, impotRevenu: -c.impot } };
  const menage = e.menages?.find((m) => m.groupe === 'retraites' && m.pensionBrute);
  const baisse = menage ? baisseIndividuelle(menage.pensionBrute * (e.retraites.indicePensions ?? 1), c.taux, c.seuil) : 0;
  if (baisse > 0) {
    effets.menages = { [menage.id]: [{ montant: -baisse * (1 - PRELEVEMENTS_MENAGE), texte: `Pension ramenée au seuil de ${formaterEuros(c.seuil)} € bruts (baisse des pensions au-dessus du seuil)` }] };
  }
  return effets;
}
