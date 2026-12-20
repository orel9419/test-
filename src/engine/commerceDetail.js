/**
 * Commerce extérieur approfondi (France) : échanges par secteur et par
 * partenaire, dépendances, prix et volumes, politique commerciale, crises.
 *
 * Mécanique (hypothèses de jeu) :
 *  - les totaux (exportations et importations hors énergie) restent ceux du
 *    module commerceExterieur (demande mondiale, prix, activité, réformes) ;
 *    ce module les répartit dans un tableau secteurs × partenaires, dont la
 *    composition dérive lentement (aéronautique et Inde en hausse, vins en
 *    baisse…) sans changer les totaux ;
 *  - les chocs (crises, contrats, ripostes) et la politique commerciale
 *    modifient des cases du tableau, donc les totaux ;
 *  - ce que la politique commerciale et les crises propres au commerce
 *    ajoutent au solde pèse sur l'activité au trimestre suivant, à la même
 *    échelle que les réformes de compétitivité (contenu importé d'environ
 *    30 %) ; les crises qui ont déjà leur effet sur la croissance (guerre
 *    économique, mer Rouge, sécheresse) ne déplacent que la comptabilité ;
 *  - compétitivité-prix : si les prix français montent plus vite que ceux de
 *    la zone euro, les exportations perdent du volume et les importations en
 *    gagnent (élasticités de −0,6 et +0,4) ;
 *  - l'industrie gagne environ 0,3 point de PIB de valeur ajoutée pour
 *    10 points de PIB d'exportations nettes manufacturées en plus.
 */
import {
  SECTEURS, PARTENAIRES, CROISEMENTS, ENERGIE_PARTENAIRE, SECTEURS_DEFENSE, DEFENSE_COMMERCIALE, MARCHES_PRIORITAIRES,
  DEPENDANCES, REPERE_DEPENDANCES_UE, EVENEMENTS_COMMERCE, LIENS_COMMERCE, SOURCES_COMMERCE, EXPORTS_GOLFE_CONFLIT,
} from '../data/commerce.js';
import { APPROVISIONNEMENT, DEPENDANCES_METAUX } from '../data/matieres.js';
import { recompositionDefis } from '../data/reformesDefis.js';
import { creerAleatoire } from './aleatoire.js';
import { borner } from '../model/outils.js';
import { libelleTrimestre, trimestresDuTourPartie, trimestreDuTour } from './calendrier.js';

const NS = SECTEURS.length;
const NP = PARTENAIRES.length;
const IDX_S = Object.fromEntries(SECTEURS.map((s, i) => [s.id, i]));
const IDX_P = Object.fromEntries(PARTENAIRES.map((p, i) => [p.id, i]));
const somme = (t) => t.reduce((a, b) => a + b, 0);
const CHINE = IDX_P.chine;
/** Impulsion sur l'écart de production par Md€ d'exportations nettes en plus (points de PIB, chaque trimestre). */
const IMPULSION_PAR_MD = 0.2 * 0.7;
/** Valeur ajoutée industrielle par euro d'exportations nettes manufacturées. */
const VALEUR_AJOUTEE = 0.3;
/** Emplois par Md€ d'exportations nettes (environ un emploi pour 400 000 € exportés). */
export const EMPLOIS_PAR_MD = 2400;
const ELASTICITE_PRIX = { x: -0.6, m: 0.4 };
/** Trimestres pour qu'un levier atteigne son plein effet. */
const MONTEE = 4;
const DUREE_HISTORIQUE = 120;

/**
 * Ajustement biproportionnel (méthode RAS) : part d'un tableau de départ
 * (produit des marges corrigé par les faits connus) et alterne les
 * corrections par ligne et par colonne jusqu'à respecter les deux totaux.
 */
export function ajusterRAS(lignes, colonnes, multiplicateurs = {}, iterations = 60) {
  const total = somme(lignes);
  const M = lignes.map((l, i) => colonnes.map((c, k) => (l * c) / total * (multiplicateurs[SECTEURS[i].id]?.[PARTENAIRES[k].id] ?? 1)));
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < M.length; i++) {
      const f = lignes[i] / somme(M[i]);
      for (let k = 0; k < colonnes.length; k++) M[i][k] *= f;
    }
    for (let k = 0; k < colonnes.length; k++) {
      let s = 0;
      for (let i = 0; i < M.length; i++) s += M[i][k];
      const f = colonnes[k] / s;
      for (let i = 0; i < M.length; i++) M[i][k] *= f;
    }
  }
  return M;
}

/** Tableaux secteurs × partenaires de 2025 (Md€), calculés une fois. */
export const TABLEAU_2025 = {
  x: ajusterRAS(SECTEURS.map((s) => s.x), PARTENAIRES.map((p) => p.x), CROISEMENTS.x),
  m: ajusterRAS(SECTEURS.map((s) => s.m), PARTENAIRES.map((p) => p.m), CROISEMENTS.m),
};

const actif = (e) => e.pays === 'france' && !!e.commerce;

/** État initial du module (aussi pour une partie sauvegardée avant lui). */
export function initialiserDetail(e) {
  return {
    competitivite: 1,
    chocs: [],
    politique: { defense: 'souple', depuis: e.tour, marches: [], depuisMarches: {}, demande: null, refus: null },
    graine: ((e.graine ?? 1) ^ 0x5bd1e995) >>> 0,
    dernierEvenement: -99,
    recettesTemporaires: [],
    effets: null,
    flux: null,
    depart: null,
    historique: [],
  };
}

// --- Chocs -------------------------------------------------------------------------------

/** Ajoute des chocs au tableau ({ secteur?, partenaire?, flux, valeur, duree }). */
function ajouterChocs(e, liste, source, macro) {
  const d = e.commerce?.detail;
  if (!d) return;
  for (const c of [].concat(liste ?? [])) {
    if (!c || !c.valeur) continue;
    if (c.secteur && IDX_S[c.secteur] === undefined) continue;
    if (c.partenaire && IDX_P[c.partenaire] === undefined) continue;
    d.chocs.push({ secteur: c.secteur ?? null, partenaire: c.partenaire ?? null, flux: c.flux === 'm' ? 'm' : 'x', valeur: c.valeur, debut: e.tour, fin: e.tour + (c.duree ?? 4), macro, source });
  }
}

/** Clés d'effets traitées par ce module (moteur des événements). */
export const CLES_EFFETS_COMMERCE = ['commerce', 'chocPrix', 'recettesCommerce'];

/** Effets d'un choix d'événement sur les échanges. */
export function appliquerEffetsCommerce(e, eff, source = 'Événement') {
  if (!actif(e)) return;
  const d = e.commerce.detail ??= initialiserDetail(e);
  if (eff.commerce) ajouterChocs(e, eff.commerce, eff.sourceCommerce ?? source, eff.macroCommerce !== false);
  if (eff.chocPrix) {
    const q = e.macro.chocsPrixEnAttente;
    for (let k = 0; k < 4; k++) q[k] = (q[k] ?? 0) + eff.chocPrix / 4;
  }
  if (eff.recettesCommerce) d.recettesTemporaires.push({ valeur: eff.recettesCommerce.valeur, fin: e.tour + eff.recettesCommerce.duree });
}

/** Crises déjà présentes dans le jeu : la comptabilité des échanges bouge aussi (sans effet de plus sur la croissance). */
export function appliquerLiensCommerce(e, idEvenement, idChoix, titre) {
  const lien = LIENS_COMMERCE[idEvenement];
  if (!lien || !actif(e)) return;
  e.commerce.detail ??= initialiserDetail(e);
  const parChoix = lien.choix?.[idChoix];
  ajouterChocs(e, parChoix ?? lien.tous ?? [], titre ?? idEvenement, false);
}

/** Catalogue des crises commerciales (jamais tirées par le moteur des événements : injectées ici). */
export const EVENEMENTS_COMMERCE_CATALOGUE = EVENEMENTS_COMMERCE.map((ev) => ({
  id: ev.id, titre: ev.titre, pays: ['france'], condition: () => false, probabilite: () => 0, unique: !!ev.unique, commerce: true,
  description: ev.description,
  choix: ev.choix.map((c) => ({ id: c.id, texte: c.texte, effets: (e, a) => ({ ...(c.effets(e, a) ?? {}), sourceCommerce: ev.titre }) })),
}));

// --- Politique commerciale ---------------------------------------------------------------

/** Chance que la ligne défendue par la France soit suivie par la Commission et les États membres. */
export function chanceDefense(e, posture) {
  if (posture === 'souple') return 1;
  const r = e.international?.relations ?? {};
  // Les enquêtes antidumping sont courantes ; les États membres ne s'y opposent qu'à la majorité qualifiée
  let p = 0.55 + (r.ue ?? 0) / 200 + (r.allemagne ?? 0) / 300 - 0.1;
  if (posture === 'offensive') p -= 0.25;
  return borner(p, 0.1, 0.9);
}

function aleaCommerce(e, sel) {
  const d = e.commerce.detail;
  return creerAleatoire(((d.graine ^ Math.imul(e.tour + 17, 2654435761)) + 0x9e3779b9 + sel) >>> 0);
}

/** Décisions du tour : ligne de défense commerciale, marchés prioritaires. */
function appliquerDecision(e, decision, chinoisesVisees = 0) {
  const d = e.commerce.detail;
  const pol = d.politique;
  const journal = (texte, type = 'politique') => e.journal?.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type, texte });
  if (decision.marches) {
    const liste = [...new Set(decision.marches)].filter((p) => MARCHES_PRIORITAIRES.partenaires.includes(p)).slice(0, MARCHES_PRIORITAIRES.nombreMax);
    for (const p of liste) {
      if (pol.marches.includes(p)) continue;
      pol.depuisMarches[p] = e.tour;
      const rel = PARTENAIRES[IDX_P[p]].relation;
      const r = e.international?.relations;
      if (rel && r?.[rel] !== undefined) r[rel] = borner(r[rel] + MARCHES_PRIORITAIRES.relation, -100, 100);
    }
    pol.marches = liste;
    if (liste.length) journal(`Diplomatie économique : marchés prioritaires, ${liste.map((p) => PARTENAIRES[IDX_P[p]].nom).join(' et ')}.`);
  }
  const posture = decision.defense;
  if (posture && DEFENSE_COMMERCIALE[posture] && posture !== pol.defense) {
    const def = DEFENSE_COMMERCIALE[posture];
    const ancien = DEFENSE_COMMERCIALE[pol.defense];
    const p = chanceDefense(e, posture);
    const suivi = posture === 'souple' || aleaCommerce(e, 5).tirage(p);
    pol.demande = { posture, tour: e.tour, chance: p, suivi };
    if (!suivi) {
      pol.refus = { posture, tour: e.tour };
      const r = e.international?.relations;
      if (r?.allemagne !== undefined) r.allemagne = borner(r.allemagne - 1, -100, 100);
      journal(`Politique commerciale : Paris demande à Bruxelles une ${def.nom.toLowerCase()}, mais les États membres ne suivent pas (chance estimée : ${Math.round(p * 100)} %).`, 'alerte');
      return;
    }
    // On défait les décalages de l'ancienne ligne, puis on applique ceux de la nouvelle
    const r = e.international?.relations;
    for (const [k, v] of Object.entries(ancien.relations ?? {})) if (r?.[k] !== undefined) r[k] = borner(r[k] - v / 2, -100, 100);
    for (const [k, v] of Object.entries(def.relations ?? {})) if (r?.[k] !== undefined) r[k] = borner(r[k] + v, -100, 100);
    // Les droits de douane renchérissent les produits visés : hausse des prix étalée sur la montée en charge
    // (part de ces produits dans la consommation finale, environ 1 600 Md€ dans le PIB de départ)
    const consommation = 0.53 * e.macro.pibNominal;
    const chocPrix = ((def.prix - ancien.prix) / 100) * chinoisesVisees / consommation * 100;
    if (chocPrix) {
      const q = e.macro.chocsPrixEnAttente;
      for (let k = 0; k < MONTEE; k++) q[k] = (q[k] ?? 0) + chocPrix / MONTEE;
    }
    pol.defense = posture;
    pol.depuis = e.tour;
    pol.refus = null;
    journal(posture === 'souple'
      ? 'Politique commerciale : la France renonce à durcir la défense commerciale européenne.'
      : `Politique commerciale : l'Union suit la ligne française (${def.nom.toLowerCase()}) ; ${Math.round(def.baisse * 100)} % d'importations chinoises en moins visés dans les secteurs en surcapacité.`);
  }
}

const rampe = (depuis, tour, n = MONTEE) => borner((tour - depuis + 1) / n, 0, 1);

// --- Mise à jour trimestrielle -----------------------------------------------------------

/** Énergie achetée par partenaire (Md€ par an) : facture nette répartie selon les fournisseurs de pétrole et de gaz. */
function energieParPartenaire(e, facture) {
  const st = e.matieres;
  const res = new Array(NP).fill(0);
  if (facture <= 0) return res;
  const fp = st?.effets?.factures?.petrole ?? 37;
  const fg = st?.effets?.factures?.gaz ?? 13;
  let total = 0;
  for (const [r, f] of [['petrole', fp], ['gaz', fg]]) {
    const parts = st?.parts?.[r] ?? Object.fromEntries(APPROVISIONNEMENT[r].fournisseurs.map((x) => [x.id, x.part]));
    for (const [id, part] of Object.entries(parts)) {
      const k = IDX_P[ENERGIE_PARTENAIRE[id] ?? 'autres'];
      res[k] += f * part;
      total += f * part;
    }
  }
  return res.map((v) => (total > 0 ? v / total * facture : 0));
}

/** Facteur d'une case (secteur i, partenaire k) pour un flux, d'après les chocs actifs. */
function facteursChocs(d, tour, flux) {
  const macro = Array.from({ length: NS }, () => new Array(NP).fill(1));
  const compta = Array.from({ length: NS }, () => new Array(NP).fill(1));
  for (const c of d.chocs) {
    if (c.flux !== flux || tour < c.debut || tour >= c.fin) continue;
    const cible = c.macro ? macro : compta;
    const lignes = c.secteur ? [IDX_S[c.secteur]] : SECTEURS.map((_, i) => i);
    const cols = c.partenaire ? [IDX_P[c.partenaire]] : PARTENAIRES.map((_, k) => k);
    for (const i of lignes) for (const k of cols) cible[i][k] *= Math.max(0.05, 1 + c.valeur);
  }
  return { macro, compta };
}

/** Guerre économique et accord UE-Mercosur : effets sur la comptabilité des échanges (leur effet sur la croissance est déjà compté ailleurs). */
function facteursExistants(e, fx, fm) {
  const g = e.guerreEconomique;
  const cibles = { etatsUnis: 'etatsUnis', chine: 'chine', russie: 'autres' };
  const visesX = { etatsUnis: ['vins', 'aeronautique', 'cosmetiques', 'textile'], chine: ['vins', 'agroalimentaire', 'aeronautique', 'cosmetiques'], russie: [] };
  for (const [cible, c] of Object.entries(g?.conflits ?? {})) {
    const k = IDX_P[cibles[cible]];
    if (k === undefined) continue;
    for (let i = 0; i < NS; i++) {
      if (c.riposte > 0) fx[i][k] *= 1 - 0.03 * c.riposte - (visesX[cible].includes(SECTEURS[i].id) ? 0.08 * c.riposte : 0);
      if (c.niveau > 0) fm[i][k] *= 1 - 0.05 * c.niveau;
    }
  }
  // Guerre au Moyen-Orient : escalade, cessez-le-feu, paix (leur effet sur la croissance passe par le module Monde)
  const golfe = EXPORTS_GOLFE_CONFLIT[e.monde?.conflit] ?? 1;
  if (golfe !== 1) for (let i = 0; i < NS; i++) fx[i][IDX_P.golfe] *= golfe;
  const mercosur = e.international?.actionsRealisees?.find((a) => a.id === 'mercosur' && a.reussite && a.option === 'soutenir');
  if (mercosur) {
    const k = IDX_P.ameriques;
    const r = rampe(mercosur.tour, e.tour, 8);
    for (const [s, v] of Object.entries({ automobile: 0.12, equipements: 0.1, vins: 0.15, chimie: 0.08 })) fx[IDX_S[s]][k] *= 1 + v * r;
    fm[IDX_S.agroalimentaire][k] *= 1 + 0.15 * r;
  }
}

/** Tableau de base (Md€ par an) : composition qui dérive lentement, totaux inchangés. */
function tableauBase(flux, total, tour) {
  const ans = Math.max(0, tour - 1) / 4;
  const T = TABLEAU_2025[flux];
  const t = flux === 'x' ? 'tx' : 'tm';
  const w = T.map((ligne, i) => ligne.map((v, k) => v * (1 + SECTEURS[i][t]) ** ans * (1 + PARTENAIRES[k][t]) ** ans));
  const s = somme(w.map(somme));
  return w.map((ligne) => ligne.map((v) => (v / s) * total));
}

/** Multiplie les lignes des secteurs visés par (1 + variation), puis remet le tableau à son total de départ. */
function recomposer(B, variations) {
  const total = somme(B.map(somme));
  let touche = false;
  for (const [s, v] of Object.entries(variations ?? {})) {
    const i = IDX_S[s];
    if (i === undefined || !v) continue;
    const f = Math.max(0.2, 1 + v);
    B[i] = B[i].map((x) => x * f);
    touche = true;
  }
  if (!touche) return;
  const apres = somme(B.map(somme));
  if (apres > 0) for (let i = 0; i < B.length; i++) B[i] = B[i].map((x) => (x * total) / apres);
}

/** Flux par secteur et par partenaire (énergie comprise), d'après les tableaux du trimestre. */
function resumerFlux(e, X, M, energieTotale) {
  const energie = energieParPartenaire(e, energieTotale);
  return {
    secteurs: SECTEURS.map((_, i) => ({ x: somme(X[i]), m: somme(M[i]), chine: M[i][CHINE], asie: M[i][IDX_P.asie], inde: M[i][IDX_P.inde] })),
    partenaires: PARTENAIRES.map((_, k) => ({ x: somme(X.map((l) => l[k])), m: somme(M.map((l) => l[k])), energie: energie[k] })),
    premiers: SECTEURS.map((_, i) => {
      const kx = X[i].indexOf(Math.max(...X[i]));
      const km = M[i].indexOf(Math.max(...M[i]));
      return { client: kx, partClient: X[i][kx] / Math.max(1e-9, somme(X[i])), fournisseur: km, partFournisseur: M[i][km] / Math.max(1e-9, somme(M[i])) };
    }),
  };
}

/** Flux de départ, pour afficher l'onglet avant le premier tour (création de la partie). */
export function fixerDepart(e, c) {
  if (!c?.detail) return;
  const X = tableauBase('x', c.exportations, 1);
  const M = tableauBase('m', c.importations, 1);
  c.detail.flux = resumerFlux(e, X, M, c.energie);
  c.detail.depart = structuredClone(c.detail.flux);
}

/** Part des importations d'un secteur fournie par la Chine (prix des produits visés par la défense commerciale). */
function importationsChinoisesVisees(M) {
  return somme(SECTEURS_DEFENSE.map((s) => M[IDX_S[s]][CHINE]));
}

/**
 * Répartit les flux du trimestre et calcule ce que la politique commerciale
 * et les crises y changent.
 * @param {object} agg { exportations, importations } totaux du module commerceExterieur (Md€ par an, hors énergie)
 * @param {object} decision décision du tour (ou null)
 * @returns {object} { exportations, importations, prixImportations } totaux corrigés
 */
export function majDetail(e, agg, decision = null) {
  if (!actif(e)) return agg;
  const c = e.commerce;
  const d = c.detail ??= initialiserDetail(e);
  const tour = e.tour;
  const BX = tableauBase('x', agg.exportations, tour);
  const BM = tableauBase('m', agg.importations, tour);
  // Réformes des grands défis : puces, batteries, médicaments, engrais... changent le poids des secteurs, à total inchangé
  const rec = recompositionDefis(e);
  if (rec) { recomposer(BX, rec.x); recomposer(BM, rec.m); }
  if (decision) appliquerDecision(e, decision, importationsChinoisesVisees(BM));
  d.chocs = d.chocs.filter((x) => tour < x.fin);
  d.recettesTemporaires = d.recettesTemporaires.filter((x) => tour < x.fin);

  // Compétitivité-prix face à la zone euro (indice de prix relatif, 1 au départ)
  const ecartInflation = (e.macro.inflationSousJacente ?? 2) - (e.monde?.inflationSousJacenteZE ?? 2);
  d.competitivite = borner(d.competitivite * (1 + ecartInflation / 400), 0.8, 1.25);
  const effetPrixX = d.competitivite ** ELASTICITE_PRIX.x;
  const effetPrixM = d.competitivite ** ELASTICITE_PRIX.m;

  const fx = facteursChocs(d, tour, 'x');
  const fm = facteursChocs(d, tour, 'm');
  facteursExistants(e, fx.compta, fm.compta);

  // Marchés prioritaires de la diplomatie économique
  for (const p of d.politique.marches) {
    const k = IDX_P[p];
    const r = rampe(d.politique.depuisMarches[p] ?? tour, tour);
    for (let i = 0; i < NS; i++) fx.macro[i][k] *= 1 + MARCHES_PRIORITAIRES.gain * r;
  }

  // Ce qui pèse sur l'activité : chocs propres au commerce, marchés prioritaires, compétitivité-prix
  // (pas les crises dont l'effet sur la croissance est déjà compté ailleurs, qui ne jouent que sur la comptabilité)
  const gain = (B, f, eff, filtre) => somme(B.map((ligne, i) => (filtre(i) ? somme(ligne.map((v, k) => v * (f.macro[i][k] * eff - 1) * f.compta[i][k])) : 0)));
  const tous = () => true;
  const manuf = (i) => SECTEURS[i].industrie;
  const X = BX.map((ligne, i) => ligne.map((v, k) => v * fx.macro[i][k] * effetPrixX * fx.compta[i][k]));
  const M = BM.map((ligne, i) => ligne.map((v, k) => v * fm.macro[i][k] * effetPrixM * fm.compta[i][k]));
  const gainX = gain(BX, fx, effetPrixX, tous);
  const gainXManuf = gain(BX, fx, effetPrixX, manuf);
  let gainM = gain(BM, fm, effetPrixM, tous);
  let gainMManuf = gain(BM, fm, effetPrixM, manuf);

  // Défense commerciale : importations chinoises évitées dans les secteurs en surcapacité, en partie produites en France
  const def = DEFENSE_COMMERCIALE[d.politique.defense] ?? DEFENSE_COMMERCIALE.souple;
  const rDef = def.baisse > 0 ? rampe(d.politique.depuis, tour) : 0;
  let evites = 0;
  let prixDefense = 0;
  if (rDef > 0) {
    for (const s of SECTEURS_DEFENSE) {
      const i = IDX_S[s];
      const evite = M[i][CHINE] * def.baisse * rDef;
      M[i][CHINE] -= evite;
      evites += evite;
      // Le reste des achats évités se reporte sur d'autres fournisseurs étrangers (Europe, Asie, Turquie…)
      const autres = somme(M[i]) - M[i][CHINE];
      for (let k = 0; k < NP; k++) if (k !== CHINE && autres > 0) M[i][k] += (evite * (1 - def.substitution)) * M[i][k] / autres;
    }
    gainM -= evites * def.substitution;
    gainMManuf -= evites * def.substitution;
    prixDefense = (def.prix / 100) * rDef * importationsChinoisesVisees(BM) / Math.max(1, agg.importations);
  }

  const totalX = somme(X.map(somme));
  const totalM = somme(M.map(somme));
  const gainNet = gainX - gainM;
  const gainManuf = gainXManuf - gainMManuf;

  // Effets sur l'économie : activité (au trimestre suivant), industrie, emplois, budget (au trimestre suivant)
  const pib = e.macro.pibNominal;
  const chocExport = IMPULSION_PAR_MD * gainNet / pib * 100;
  e.international.chocExport = (e.international.chocExport ?? 0) + chocExport;
  const marches = d.politique.marches.length;
  const effetCompetitivite = somme(BX.map(somme)) * (effetPrixX - 1) - somme(BM.map(somme)) * (effetPrixM - 1);
  d.effets = {
    gainNet, gainX, gainM, gainManuf, evites, substitution: evites * def.substitution,
    chocExport,
    // Effet sur le niveau du PIB d'un gain maintenu (la persistance de l'écart de production multiplie l'impulsion par cinq)
    effetPIB: 5 * chocExport,
    emplois: Math.round(EMPLOIS_PAR_MD * gainNet),
    gainIndustrie: VALEUR_AJOUTEE * gainManuf / pib * 100,
    competitivite: d.competitivite,
    effetCompetitivite,
    prixDefense,
    budget: {
      depenses: {
        ...(marches ? { affairesEtrangeres: marches * MARCHES_PRIORITAIRES.cout } : {}),
        ...(def.cout && rDef > 0 ? { economieFinances: def.cout * rDef } : {}),
      },
      recettes: def.recettes * rDef + somme(d.recettesTemporaires.map((x) => x.valeur)),
    },
  };

  d.flux = resumerFlux(e, X, M, c.energie ?? 0);
  if (!d.depart) d.depart = structuredClone(d.flux);
  return { exportations: totalX, importations: totalM, prixImportations: prixDefense };
}

/**
 * Après le calcul du solde : indices de prix et de volume du trimestre
 * (base 100 au départ) et termes de l'échange.
 */
export function enregistrerPrixVolumes(e, valeurs) {
  if (!actif(e) || !e.commerce.detail) return;
  const c = e.commerce;
  const d = c.detail;
  const px = e.macro.niveauPrix / c.prix0;
  const pm = px * (1 + (valeurs.prixImportations ?? 0));
  const pe = valeurs.prixEnergie ?? 1;
  const ve = valeurs.volumeEnergie ?? 1;
  // Base 100 : premier trimestre joué
  d.reference ??= { x: c.exportations, m: c.importations, e: c.energie, px, pm, pe, ve };
  const R = d.reference;
  const Px = px / R.px;
  const Pm = pm / R.pm;
  const Vx = c.exportations / (R.x * Px);
  const Vm = c.importations / (R.m * Pm);
  const Ve = ve / R.ve;
  // Prix des importations, énergie comprise : valeur courante rapportée à la valeur aux prix de la base
  const Pimp = (c.importations + c.energie) / Math.max(1e-9, R.m * Vm + R.e * Ve);
  const point = {
    libelle: libelleTrimestre(e.trimestre), tour: e.tour,
    x: c.exportations, m: c.importations, energie: c.energie, solde: c.solde,
    px: 100 * Px, vx: 100 * Vx, pm: 100 * Pm, vm: 100 * Vm, pe: 100 * pe / R.pe, ve: 100 * Ve,
    tdc: 100 * Px / Pimp,
  };
  const dernier = d.historique.at(-1);
  if (dernier && dernier.tour === point.tour) d.historique[d.historique.length - 1] = point;
  else d.historique.push(point);
  if (d.historique.length > DUREE_HISTORIQUE) d.historique.shift();
}

// --- Crises du commerce (fin de tour) ------------------------------------------------------

/** Au plus une crise commerciale par tour, deux tours d'écart au moins ; aléa propre. */
export function injecterEvenementsCommerce(e, max = 3, frequence = 1) {
  if (!actif(e) || !e.commerce.detail) return;
  const d = e.commerce.detail;
  // Le commerce passe avant les autres dossiers (un de plus que la limite) ; une riposte à la politique du joueur passe toujours
  const plein = e.evenements.enAttente.length >= max + 2;
  if (e.tour - d.dernierEvenement < 2) return;
  const deja = new Set(e.evenements.historique.map((h) => h.id));
  const presents = new Set(e.evenements.enAttente.map((x) => x.id));
  const n = trimestresDuTourPartie(e);
  const alea = aleaCommerce(e, 11);
  const def = DEFENSE_COMMERCIALE[d.politique.defense] ?? DEFENSE_COMMERCIALE.souple;
  const recent = (id, tours) => e.evenements.historique.some((h) => h.id === id && e.tour - (h.tour ?? -99) < tours);
  const candidats = EVENEMENTS_COMMERCE.filter((ev) => {
    if (presents.has(ev.id) || (ev.unique && deja.has(ev.id)) || recent(ev.id, 6) || (plein && !ev.riposte)) return false;
    let p = ev.probabilite;
    // Plus la défense commerciale est dure, plus Pékin risque de riposter ; plus elle est ouverte, plus les voitures chinoises affluent
    if (ev.id === 'riposte_chinoise') p += def.riposte;
    if (ev.id === 'vehicules_chinois' && d.politique.defense === 'souple') p += 0.01;
    if (ev.id === 'surtaxe_vins_us' && (e.international?.relations?.etatsUnis ?? 0) < 0) p += 0.015;
    return alea.tirage(1 - (1 - Math.min(1, p * frequence)) ** n);
  });
  if (!candidats.length) return;
  const ev = candidats[Math.floor(alea.uniforme() * candidats.length)];
  d.dernierEvenement = e.tour;
  e.evenements.enAttente.push({ id: ev.id, titre: ev.titre, description: ev.description(e), choix: ev.choix.map((x) => ({ id: x.id, texte: x.texte })), tour: e.tour, commerce: true });
}

// --- Résumé pour l'interface ---------------------------------------------------------------

/** Aperçu des lignes de défense commerciale, aux flux actuels (plein effet). */
function apercuDefense(e) {
  const d = e.commerce.detail;
  const flux = d.flux;
  const chine = flux ? somme(SECTEURS_DEFENSE.map((s) => flux.secteurs[IDX_S[s]].chine)) : 0;
  return Object.fromEntries(Object.entries(DEFENSE_COMMERCIALE).map(([id, def]) => {
    const evites = chine * def.baisse;
    const gain = evites * def.substitution;
    return [id, {
      id, nom: def.nom, texte: def.texte, chance: chanceDefense(e, id),
      evites, produitEnFrance: gain, emplois: Math.round(EMPLOIS_PAR_MD * gain), prix: def.prix, riposte: def.riposte,
      recettes: def.recettes, cout: def.cout, solde: def.recettes - def.cout,
    }];
  }));
}

/** Part des importations d'un secteur venue de Chine et d'Asie (ou de Chine et d'Inde), calculée par le jeu. */
function partAsie(flux, i, avecInde) {
  const v = flux.secteurs[i];
  return (v.chine + (avecInde ? v.inde : v.asie)) / Math.max(1e-9, v.m);
}

/** Noms courts des partenaires (tableaux). */
const COURTS = { autresUE: 'Reste de l\'Union', asie: 'Japon, Corée, Asie du S.-E.', golfe: 'Golfe, Proche-Orient', afrique: 'Afrique', ameriques: 'Amériques (hors É.-U.)', autres: 'Autres pays', royaumeUni: 'Royaume-Uni', etatsUnis: 'États-Unis', paysBas: 'Pays-Bas' };

/** Résumé pour l'onglet Commerce extérieur. */
export function resumeDetail(e) {
  if (!actif(e) || !e.commerce.detail?.flux) return null;
  const c = e.commerce;
  const d = c.detail;
  const f = d.flux;
  const dep = d.depart ?? f;
  const totX = somme(f.secteurs.map((s) => s.x));
  const totM = somme(f.secteurs.map((s) => s.m));
  const relations = e.international?.relations ?? {};
  const conflits = e.guerreEconomique?.conflits ?? {};
  const chocsActifs = d.chocs.filter((x) => e.tour >= x.debut && e.tour < x.fin);
  const secteurs = SECTEURS.map((s, i) => {
    const v = f.secteurs[i];
    const v0 = dep.secteurs[i];
    const p = f.premiers[i];
    return {
      id: s.id, nom: s.nom, court: s.court, icone: s.icone, texte: s.texte, sourcé: s.sourcé, sources: s.sources.map((id) => SOURCES_COMMERCE[id]).filter(Boolean),
      x: v.x, m: v.m, solde: v.x - v.m, x0: v0.x, m0: v0.m, solde0: v0.x - v0.m, partX: v.x / totX, partM: v.m / totM,
      partChine: v.chine / Math.max(1e-9, v.m), couverture: v.x / Math.max(1e-9, v.m),
      client: { nom: PARTENAIRES[p.client].nom, part: p.partClient }, fournisseur: { nom: PARTENAIRES[p.fournisseur].nom, part: p.partFournisseur },
      chocs: chocsActifs.filter((x) => x.secteur === s.id).map((x) => ({ source: x.source, flux: x.flux, valeur: x.valeur, partenaire: x.partenaire ? PARTENAIRES[IDX_P[x.partenaire]].nom : null })),
    };
  });
  const partenaires = PARTENAIRES.map((p, k) => {
    const v = f.partenaires[k];
    const v0 = dep.partenaires[k];
    const conflit = Object.entries({ etatsUnis: 'etatsUnis', chine: 'chine', russie: 'autres' }).find(([cible, id]) => id === p.id && (conflits[cible]?.niveau > 0 || conflits[cible]?.riposte > 0));
    return {
      id: p.id, nom: p.nom, court: COURTS[p.id] ?? p.nom, drapeau: p.drapeau, ue: p.ue, note: p.note ?? null, sourcé: !!p.sourcé,
      x: v.x, m: v.m, energie: v.energie, solde: v.x - v.m - v.energie, soldeHorsEnergie: v.x - v.m,
      solde0: v0.x - v0.m - v0.energie, partX: v.x / totX, partM: (v.m + v.energie) / (totM + (c.energie ?? 0)),
      relation: p.relation && relations[p.relation] !== undefined ? relations[p.relation] : null,
      prioritaire: d.politique.marches.includes(p.id),
      conflit: conflit ? { niveau: conflits[conflit[0]].niveau, riposte: conflits[conflit[0]].riposte } : null,
      chocs: chocsActifs.filter((x) => x.partenaire === p.id).map((x) => ({ source: x.source, flux: x.flux, valeur: x.valeur, secteur: x.secteur ? SECTEURS[IDX_S[x.secteur]].court : null })),
    };
  });
  const somUE = (cle) => somme(partenaires.filter((p) => p.ue).map((p) => p[cle]));
  const somHors = (cle) => somme(partenaires.filter((p) => !p.ue).map((p) => p[cle]));
  // Dépendances : produits critiques (onglet Ressources, faits publiés, ou calcul du jeu)
  const st = e.matieres;
  const fournisseurPrincipal = (r) => {
    const parts = st?.parts?.[r];
    if (!parts) return null;
    const [id, part] = Object.entries(parts).sort((a, b) => b[1] - a[1])[0];
    const nom = APPROVISIONNEMENT[r].fournisseurs.find((x) => x.id === id)?.nom ?? id;
    return { nom, part };
  };
  const dependances = DEPENDANCES.map((x) => {
    let fournisseur = x.fournisseur ?? null;
    let part = x.part ?? null;
    let calcule = false;
    if (x.ressource && ['gaz', 'petrole', 'uranium'].includes(x.ressource)) {
      const fp = fournisseurPrincipal(x.ressource);
      if (fp) { fournisseur = fp.nom; part = fp.part; calcule = true; }
    } else if (x.ressource) {
      // Métaux critiques : dépendance de l'Europe, réduite par le recyclage, les mines et la substitution (onglet Ressources)
      const m = DEPENDANCES_METAUX.find((y) => y.id === x.ressource);
      fournisseur = fournisseur ?? m?.principal ?? null;
      part = borner((part ?? m?.part ?? 0) + (st?.dependances?.[x.ressource] ?? 0), 0.1, 1);
    } else if (x.secteur && !part) {
      const avecInde = (x.fournisseur ?? '').includes('Inde');
      part = partAsie(f, IDX_S[x.secteur], avecInde);
      fournisseur = fournisseur ?? 'Chine et Asie';
      calcule = true;
    }
    return { ...x, fournisseur, part, calcule };
  });
  const pol = d.politique;
  const nomPosture = (id) => DEFENSE_COMMERCIALE[id]?.nom ?? id;
  return {
    secteurs, partenaires,
    energie: { petrole: fournisseurPrincipal('petrole'), gaz: fournisseurPrincipal('gaz') },
    matieres: c.importationsMatieres ?? 0,
    ue: { x: somUE('x'), m: somUE('m'), energie: somUE('energie'), solde: somUE('solde') },
    horsUE: { x: somHors('x'), m: somHors('m'), energie: somHors('energie'), solde: somHors('solde') },
    dependances, repereUE: REPERE_DEPENDANCES_UE,
    historique: d.historique,
    politique: {
      defense: pol.defense, depuis: pol.depuis, demande: pol.demande,
      refus: pol.refus ? { ...pol.refus, nom: nomPosture(pol.refus.posture), quand: libelleTrimestre(trimestreDuTour(e, pol.refus.tour)) } : null,
      montee: DEFENSE_COMMERCIALE[pol.defense].baisse > 0 ? rampe(pol.depuis, e.tour) : 0,
      apercu: apercuDefense(e),
      marches: pol.marches, marchesPossibles: MARCHES_PRIORITAIRES.partenaires.map((id) => ({ id, nom: PARTENAIRES[IDX_P[id]].nom, drapeau: PARTENAIRES[IDX_P[id]].drapeau, montee: pol.marches.includes(id) ? rampe(pol.depuisMarches[id] ?? e.tour, e.tour) : 0 })),
      parametresMarches: { ...MARCHES_PRIORITAIRES },
    },
    effets: d.effets,
    competitivite: d.competitivite,
    chocs: chocsActifs.map((x) => ({ ...x, secteurNom: x.secteur ? SECTEURS[IDX_S[x.secteur]].court : null, partenaireNom: x.partenaire ? PARTENAIRES[IDX_P[x.partenaire]].nom : null, restants: x.fin - e.tour })),
    sources: Object.values(SOURCES_COMMERCE),
  };
}

/** Nombre de décisions commerciales en préparation (badge de l'onglet). */
export function nombreDecisionsCommerce(dec) {
  if (!dec) return 0;
  return (dec.defense ? 1 : 0) + (dec.marches ? 1 : 0);
}
