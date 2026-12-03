/**
 * Politique industrielle pilotée en % du PIB (France).
 *
 * Le joueur fixe l'effort public consacré à l'industrie : aides à
 * l'investissement (usines, robots), foncier et sites « clés en main »,
 * formation aux métiers de l'industrie, innovation industrielle, raccordements
 * électriques, fonds propres des PME et ETI. Au départ, cet effort vaut
 * environ 0,2 % du PIB (ordre de grandeur de France 2030) et figure déjà dans
 * le budget : seul le supplément coûte.
 *
 * - L'effort monte progressivement (0,1 point de PIB par trimestre au plus en
 *   mode intermédiaire) : monter des dispositifs, instruire des dossiers,
 *   construire des usines prend du temps.
 * - Le supplément est réparti entre les postes du budget comme dans la
 *   réforme « Réindustrialisation » (AXES_INDUSTRIE).
 * - Il alimente un capital industriel aidé, qui s'use (6 % par an). La part de
 *   l'industrie dans le PIB gagne jusqu'à 8 points avec des rendements
 *   fortement décroissants (hypothèse de jeu : aucun pays riche n'a relevé sa
 *   part industrielle de plus de quelques points en une décennie).
 */
import { PARAMETRES } from '../model/parametres.js';
import { CIBLE_INDUSTRIE, INDUSTRIE_DEPART, INDUSTRIE_MAX } from './ciblesPIB.js';
import { AXES_INDUSTRIE, sature } from '../data/reformesSouverainete.js';

export const POLITIQUE_INDUSTRIELLE = {
  depart: INDUSTRIE_DEPART,
  max: INDUSTRIE_MAX,
  /** Hausse maximale de l'effort par trimestre, en points de PIB (mode intermédiaire). */
  rythme: 0.1,
  /** Usure annuelle du capital industriel aidé. */
  depreciation: 0.06,
  /** Gain maximal (points de PIB pour l'industrie) et échelle de saturation du capital (Md€ constants). */
  gainMax: 8,
  echelle: 700,
  reperes: [
    { valeur: 0.2, texte: 'France 2030 : 54 Md€ sur huit ans, environ 0,2 % du PIB par an' },
  ],
};
const P = POLITIQUE_INDUSTRIELLE;

/** Répartition du supplément entre les postes du budget (parts des axes de la réforme « Réindustrialisation »). */
export const REPARTITION_INDUSTRIE = (() => {
  const r = {};
  for (const a of AXES_INDUSTRIE) for (const [poste, k] of Object.entries(a.postes)) r[poste] = (r[poste] ?? 0) + a.part * k;
  return r;
})();

/** État initial (France uniquement). */
export function etatIndustrieInitial(pays) {
  return pays === 'france' ? { effort: P.depart, stock: 0 } : null;
}

/** Cible en vigueur (% du PIB), ou l'effort de départ s'il n'y en a pas. */
export const cibleIndustrie = (e) => e.ciblesPIB?.[CIBLE_INDUSTRIE] ?? P.depart;

/** Points de PIB gagnés par l'industrie grâce au capital industriel aidé. */
export function gainPolitiqueIndustrielle(e) {
  const x = e.politiqueIndustrielle;
  return x ? P.gainMax * sature(x.stock, P.echelle) : 0;
}

/** Supplément de dépense par rapport au départ, Md€ par an. */
export function supplementIndustrie(e) {
  const x = e.politiqueIndustrielle;
  return x ? Math.max(0, x.effort - P.depart) / 100 * e.macro.pibNominal : 0;
}

/** Trimestres nécessaires pour atteindre une cible au rythme maximal du mode de jeu. */
export function delaiIndustrie(e, cible = cibleIndustrie(e)) {
  const x = e.politiqueIndustrielle;
  if (!x) return 0;
  const rythme = P.rythme * (PARAMETRES.inertieParMode[e.mode] ?? 1);
  return Math.ceil(Math.abs(cible - x.effort) / rythme - 1e-9);
}

/**
 * Mise à jour trimestrielle : l'effort rejoint la cible, le capital s'accumule.
 * @returns {object} effets à ajouter à ceux des réformes (dépenses par poste, effets structurels)
 */
export function majPolitiqueIndustrielle(e) {
  const x = e.politiqueIndustrielle;
  const vide = { depenses: {}, potentielBonus: 0, chomageStructurel: 0, souverainete: 0, emissionsEvitees: 0 };
  if (!x) return vide;
  const cible = cibleIndustrie(e);
  const rythme = P.rythme * (PARAMETRES.inertieParMode[e.mode] ?? 1);
  x.effort += Math.max(-rythme, Math.min(rythme, cible - x.effort));
  const supplement = supplementIndustrie(e);
  // Capital aidé en euros constants ; au-delà de 1 % du PIB par an, chaque euro produit moins (dossiers, foncier, main-d'œuvre)
  const prix = e.macro.niveauPrix / 100;
  const seuil = 0.01 * e.reference.pibNominal;
  const utile = supplement / prix <= seuil ? supplement / prix : seuil * Math.sqrt(supplement / prix / seuil);
  x.stock = x.stock * (1 - P.depreciation / 4) + utile / 4;
  const gain = gainPolitiqueIndustrielle(e);
  const k = e.intensiteReformes ?? 1;
  const depenses = {};
  for (const [poste, part] of Object.entries(REPARTITION_INDUSTRIE)) if (e.budget[poste]) depenses[poste] = supplement * part;
  return {
    depenses,
    // Mêmes effets par point d'industrie gagné que la réforme « Réindustrialisation »
    potentielBonus: 0.015 * gain * k,
    chomageStructurel: -0.08 * gain * k,
    souverainete: 1.2 * gain * k,
    emissionsEvitees: -3 * gain * k,
  };
}
