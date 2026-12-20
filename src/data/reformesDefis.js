/**
 * Réformes des grands défis (décembre 2026) : transition écologique et
 * énergétique, réindustrialisation et souveraineté, secteurs stratégiques (IA,
 * puces, spatial, défense, cloud), recherche et innovation, éducation, santé,
 * agriculture et souveraineté alimentaire, infrastructures et transports.
 *
 * Ce module rassemble les réformes, leurs événements et les crochets que lit le
 * moteur :
 *  - rythmesDefis : GW et TWh ajoutés chaque année à la trajectoire de
 *    référence de l'onglet Énergie (solaire, électrolyseurs, centres de données) ;
 *  - dependancesDefis : dépendance de l'Europe aux métaux critiques (recyclage,
 *    mines, stocks), qui entre dans la sécurité des métaux et amortit les chocs
 *    sur les aimants ;
 *  - recompositionDefis : poids des secteurs dans les échanges (puces,
 *    batteries, médicaments, engrais...), à total inchangé ;
 *  - attenuationClimat : part des dégâts des sécheresses et des inondations
 *    évitée par les investissements d'adaptation.
 * Chaque crochet n'agit que si la réforme est en vigueur : une partie sans ces
 * réformes se déroule exactement comme avant.
 */
import { REFORMES_TRANSITION, EVENEMENTS_TRANSITION, RYTHMES_TRANSITION, CLIMAT_TRANSITION } from './defis/transition.js';
import { REFORMES_INDUSTRIE, EVENEMENTS_INDUSTRIE, DEPENDANCES_INDUSTRIE, RECOMPOSITION_INDUSTRIE, RYTHMES_INDUSTRIE } from './defis/industrie.js';
import { REFORMES_SAVOIRS, EVENEMENTS_SAVOIRS } from './defis/savoirs.js';
import { REFORMES_TERRITOIRES, EVENEMENTS_TERRITOIRES, CLIMAT_TERRITOIRES, RECOMPOSITION_TERRITOIRES, RYTHMES_TERRITOIRES } from './defis/territoires.js';
import { enVigueur, ageDe, progression } from './defis/outils.js';

export const REFORMES_DEFIS = [...REFORMES_TRANSITION, ...REFORMES_INDUSTRIE, ...REFORMES_SAVOIRS, ...REFORMES_TERRITOIRES];
export const EVENEMENTS_DEFIS = [...EVENEMENTS_TRANSITION, ...EVENEMENTS_INDUSTRIE, ...EVENEMENTS_SAVOIRS, ...EVENEMENTS_TERRITOIRES];

const PAR_ID = Object.fromEntries(REFORMES_DEFIS.map((r) => [r.id, r]));
const RYTHMES = { ...RYTHMES_TRANSITION, ...RYTHMES_INDUSTRIE, ...RYTHMES_TERRITOIRES };
const DEPENDANCES = { ...DEPENDANCES_INDUSTRIE };
const RECOMPOSITION = { ...RECOMPOSITION_INDUSTRIE, ...RECOMPOSITION_TERRITOIRES };
const CLIMAT = { ...CLIMAT_TRANSITION, ...CLIMAT_TERRITOIRES };
/** Clés de calendrier des entrées (les autres clés sont des filières, des métaux ou des secteurs). */
const CALENDRIER = new Set(['delai', 'montee', 'duree']);

/** Entrées d'une table dont la réforme est en vigueur : [réforme active, entrée, paramètres de l'option]. */
function* enVigueurDans(e, table) {
  for (const [id, parOption] of Object.entries(table)) {
    const a = enVigueur(e, id);
    const h = a && parOption[a.option];
    if (!h) continue;
    for (const x of [].concat(h)) yield [a, x, PAR_ID[id]?.parametres?.[a.option] ?? {}];
  }
}

const dateDe = ({ annee, t }) => annee + (t - 1) / 4 + 0.125;

/**
 * Rythme ajouté par les réformes à une filière de l'onglet Énergie (GW par an ;
 * électrification : TWh par an), pour la date `an` (année décimale, comme dans
 * le moteur électrique) : l'âge de la réforme à cette date décide si le
 * programme a commencé ou s'il est terminé (projections comprises).
 */
export function rythmesDefis(e, k, an) {
  let r = 0;
  for (const [a, h] of enVigueurDans(e, RYTHMES)) {
    if (!h[k]) continue;
    const decalage = an === undefined || !e.trimestre ? 0 : Math.round(4 * (an - dateDe(e.trimestre)));
    const age = ageDe(e, a) + decalage;
    const debut = h.delai ?? 0;
    if (age < debut || (h.duree !== undefined && age >= debut + 4 * h.duree)) continue;
    r += h[k] * (a.pilotage?.gain ?? 1);
  }
  return r;
}

/** Variation de la dépendance de l'Europe par métal critique (parts, négatives quand elle baisse). */
export function dependancesDefis(e) {
  const r = {};
  for (const [a, h, p] of enVigueurDans(e, DEPENDANCES)) {
    const k = progression(e, a, p, h);
    for (const [m, v] of Object.entries(h)) if (!CALENDRIER.has(m)) r[m] = (r[m] ?? 0) + v * k;
  }
  return r;
}

/**
 * Recomposition des échanges par secteur : { x: { secteur: variation relative }, m: {...} },
 * ou null si aucune réforme ne joue. Le moteur du commerce conserve les totaux.
 */
export function recompositionDefis(e) {
  let r = null;
  for (const [a, h, p] of enVigueurDans(e, RECOMPOSITION)) {
    const k = progression(e, a, p, h);
    if (k <= 0) continue;
    r ??= { x: {}, m: {} };
    for (const f of ['x', 'm']) for (const [s, v] of Object.entries(h[f] ?? {})) r[f][s] = (r[f][s] ?? 0) + v * k;
  }
  return r;
}

/** Facteur appliqué aux dégâts d'une catastrophe (« secheresse », « inondations ») : 1 sans réforme, 0,4 au plus bas. */
export function attenuationClimat(e, type) {
  let k = 1;
  for (const [a, h, p] of enVigueurDans(e, CLIMAT)) if (h[type]) k *= 1 - h[type] * progression(e, a, p, h);
  return Math.max(0.4, k);
}

/**
 * Effets d'un choix de catastrophe climatique, réduits par l'adaptation :
 * dépenses exceptionnelles et choc sur l'activité. Sans réforme, l'objet est
 * rendu tel quel.
 */
export function attenuerCatastrophe(e, type, eff) {
  const k = attenuationClimat(e, type);
  if (k > 0.999) return eff;
  const r = { ...eff };
  if (r.depensesExceptionnelles) r.depensesExceptionnelles *= k;
  if (r.chocPIB) r.chocPIB *= k;
  r.texte = `${eff.texte ?? ''} Les investissements d'adaptation limitent les dégâts (−${Math.round(100 * (1 - k))} %).`.trim();
  return r;
}
