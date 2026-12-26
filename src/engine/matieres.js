/**
 * Ressources : prix mondiaux de l'énergie et des matières premières,
 * approvisionnement de la France (fournisseurs, stratégies d'achat, stocks
 * stratégiques) et chocs de marché liés aux événements internationaux.
 *
 * Prix (tous les pays) :
 *  - pétrole et gaz : l'indice mondial de l'énergie du jeu (monde.js : 60 %
 *    pétrole, 40 % gaz, 100 = février 2026) est décomposé grâce à un écart
 *    gaz/pétrole qui a sa propre dynamique (état du conflit au Moyen-Orient,
 *    saison, bruit) : Brent = 73 $ × indice pétrole, TTF = 32 €/MWh × indice gaz ;
 *  - uranium et métaux : retour progressif vers un prix d'équilibre qui suit
 *    une tendance de long terme et le cycle de la demande mondiale, avec un
 *    bruit propre et des chocs de marché ;
 *  - les chocs (OPEP+, sanctions, pannes, quotas…) s'appliquent après
 *    l'évolution du monde dans le trimestre : la hausse du pétrole et du gaz
 *    passe ainsi par la croissance (canal de l'énergie de macro.js).
 *
 * Approvisionnement (France) :
 *  - fournisseurs par ressource ; les parts glissent de 25 % par trimestre
 *    vers la cible de la stratégie d'achat (contrats à renégocier) ;
 *  - surcoût des volumes déplacés ; perturbations (un fournisseur livre
 *    moins) couvertes en partie par les stocks ou la diplomatie, le reste
 *    acheté au prix fort et pesant sur l'activité ;
 *  - le surcoût du pétrole et du gaz (et le coût des stocks, payé par les
 *    consommateurs) passe dans les prix à la consommation et la facture
 *    énergétique via le facteur d'énergie ; l'uranium et les métaux passent
 *    par les importations ; le stock public de métaux, par le budget.
 *
 * Le module a son propre générateur aléatoire, avec un nombre fixe de tirages
 * par trimestre : deux parties aux décisions différentes traversent les mêmes
 * marchés (comparaisons à contexte identique).
 */
import {
  RESSOURCES, ORDRE_RESSOURCES, POINTS_ECART_GAZ_PETROLE, IMPORTATIONS_METAUX, POIDS_TRANSITION, FACTURE_BASE, EUR_USD,
  APPROVISIONNEMENT, STRATEGIES, PLAFOND_DIVERSIFICATION, SEUIL_RISQUE, REPORT_ALLIES, PLAFOND_GLOBAL, STOCKS, COUTS_STOCKS,
  LITRES_CARBURANTS, DEPENDANCES_METAUX, CHOCS_MARCHE, INTERDICTION_GNL_RUSSE, LIENS_EVENEMENTS, SOURCES_MATIERES,
} from '../data/matieres.js';
import { dependancesDefis } from '../data/reformesDefis.js';
import { DEPART_ELECTRICITE } from '../data/energie.js';
import { creerAleatoire } from './aleatoire.js';
import { borner } from '../model/outils.js';
import { libelleTrimestre, trimestreSuivant, ecartTrimestres, memeTrimestre, trimestresDuTourPartie } from './calendrier.js';
import { facteurUranium } from './nucleaire.js';

/** Écart gaz/pétrole de départ (fin novembre 2026 : Brent 95 $, TTF 96 €/MWh). */
export const ECART_DEPART = Math.log((96 / 32) / (95 / 73));
/** Ressources dont le prix suit un retour vers l'équilibre (l'uranium et les métaux). */
const METAUX = ['uranium', 'lithium', 'cuivre', 'nickel', 'cobalt', 'terresRares'];
/** Ressources dont on suit les fournisseurs. */
export const ENERGIES_IMPORTEES = ['petrole', 'gaz', 'uranium'];
/** Livres d'U₃O₈ par tonne d'uranium. */
const LIVRES_PAR_TONNE = 2600;
/** Fréquence globale des chocs de marché (les probabilités du catalogue sont multipliées par ce facteur). */
const FREQUENCE_CHOCS = 0.6;
/** Durée des effets « durables » d'un choix (contrats à l'export), en trimestres. */
const DUREE_CONTRATS = 8;
/** Niveaux de référence des stocks pour l'indice de sécurité. */
const REFERENCE_STOCK = { petrole: 105, gaz: 90, uranium: 2 };
/** Poids des ressources dans l'indice global de sécurité d'approvisionnement. */
const POIDS_SECURITE = { petrole: 0.35, gaz: 0.3, uranium: 0.2, metaux: 0.15 };

/** Écart gaz/pétrole visé pour un niveau de l'indice mondial de l'énergie (interpolation linéaire). */
export function ecartVise(energie) {
  const pts = POINTS_ECART_GAZ_PETROLE;
  if (energie <= pts[0][0]) return pts[0][1];
  for (let k = 1; k < pts.length; k++) {
    const [x1, y1] = pts[k];
    const [x0, y0] = pts[k - 1];
    if (energie <= x1) return y0 + (y1 - y0) * (energie - x0) / (x1 - x0);
  }
  return pts.at(-1)[1];
}

const atteint = (q, d) => q.annee > d.annee || (q.annee === d.annee && q.t >= d.t);
const CHOCS_PAR_ID = Object.fromEntries([...CHOCS_MARCHE, INTERDICTION_GNL_RUSSE].map((c) => [c.id, c]));

// --- Prix -----------------------------------------------------------------------

/** Indices du pétrole et du gaz (1 = février 2026), tirés de l'indice mondial de l'énergie et de l'écart gaz/pétrole. */
export function indicesPetroleGaz(e) {
  const E = (e.monde?.energie ?? 100) / 100;
  const s = e.matieres?.ecart ?? ECART_DEPART;
  const petrole = E / (0.6 + 0.4 * Math.exp(s));
  return { petrole, gaz: petrole * Math.exp(s) };
}

/** Prix courants dans leurs unités (Brent en $/baril, TTF en €/MWh, uranium en $/lb, métaux en $/t ou $/kg). */
export function prixCourants(e) {
  const { petrole, gaz } = indicesPetroleGaz(e);
  const p = { petrole: RESSOURCES.petrole.avantGuerre * petrole, gaz: RESSOURCES.gaz.avantGuerre * gaz };
  for (const id of METAUX) p[id] = e.matieres?.prix?.[id] ?? RESSOURCES[id].depart;
  return p;
}

/** Indice des métaux de la transition (1 = décembre 2026), pondéré par leur poids dans les équipements. */
function indiceMetaux(P) {
  return Object.entries(POIDS_TRANSITION).reduce((s, [id, w]) => s + w * P[id] / RESSOURCES[id].depart, 0);
}

function pointHistorique(e, libelle) {
  const P = prixCourants(e);
  return { libelle, tour: e.tour, prix: Object.fromEntries(ORDRE_RESSOURCES.map((id) => [id, Math.round(P[id] * 100) / 100])) };
}

/**
 * Électricité dans la facture énergétique (Md€ par an, négatif : la France exporte) : exportations nettes de la
 * trajectoire de référence (politique en vigueur et réformes adoptées), valorisées au prix de gros comme en 2025
 * (5,5 Md€ pour 92,3 TWh, SDES). L'écart de votre trajectoire (décisions de l'onglet Énergie, aléas) s'y ajoute par
 * la clé « soldeEnergie ». Sans module électrique : valeur de 2025.
 */
export function electriciteFacture(e) {
  const ref = e.pays === 'france' ? e.electricite?.dernier?.ref : null;
  if (!ref || !Number.isFinite(ref.prixGrosAnnuel)) return FACTURE_BASE.electricite;
  return -ref.exportations * DEPART_ELECTRICITE.france.valeurExportations * ref.prixGrosAnnuel / 1000;
}

/**
 * Facture énergétique « marché » par poste (Md€ par an, avant l'effet des volumes de fossiles consommés), avec le
 * facteur d'énergie en vigueur : pétrole, gaz, charbon (fossiles, qui suivent les volumes) et électricité.
 */
export function detailFactureEnergieBrute(e) {
  const { petrole, gaz } = indicesPetroleGaz(e);
  const f = e.international?.facteurEnergie ?? 1;
  const B = FACTURE_BASE;
  return {
    petrole: B.petrole.montant * (1 + B.petrole.repercussion * (petrole * f - 1)),
    gaz: B.gaz.montant * (1 + B.gaz.repercussion * (gaz * f - 1)),
    charbon: B.charbon,
    electricite: electriciteFacture(e),
  };
}

/** Facture énergétique « marché » (Md€ par an, avant l'effet des volumes consommés), avec le facteur d'énergie en vigueur. */
export function factureEnergieBrute(e) {
  const d = detailFactureEnergieBrute(e);
  return d.petrole + d.gaz + d.charbon + d.electricite;
}

/** Volume de fossiles consommés (1 = départ) : il baisse avec les émissions (même règle que le commerce extérieur). */
function volumeFossiles(e) {
  const e0 = e.commerce?.emissions0 ?? e.climat?.emissions ?? 1;
  return Math.max(0.2, (e.climat?.emissions ?? e0) / e0);
}

/** Valeur d'une unité de stock (Md€) : un jour de pétrole, un point de remplissage du gaz, une année d'uranium, un mois de métaux. */
function valeurUniteStock(id, P) {
  const c = COUTS_STOCKS[id];
  if (id === 'petrole') return c.barilsParJour * P.petrole / EUR_USD / 1e9;
  if (id === 'gaz') return c.twhParPoint * P.gaz / 1000;
  if (id === 'uranium') return c.livresParAn * P.uranium / EUR_USD / 1e9;
  return c.mdParMois * indiceMetaux(P);
}

// --- État initial ------------------------------------------------------------------

export function initialiserMatieres(e) {
  const debut = (e.tour ?? 1) <= 1;
  const st = {
    // Partie en cours (sauvegarde antérieure au module) : l'écart part de sa cible du moment
    ecart: debut ? ECART_DEPART : ecartVise(e.monde?.energie ?? 198),
    prix: Object.fromEntries(METAUX.map((id) => [id, RESSOURCES[id].depart])),
    contratUranium: RESSOURCES.uranium.depart,
    graine: ((e.graine ?? 1) ^ 0x6d2b79f5) >>> 0,
    chocsEnAttente: [],
    dernierChoc: -99,
    historique: [],
    faits: [],
  };
  if (e.pays === 'france') {
    st.strategies = Object.fromEntries(ENERGIES_IMPORTEES.map((r) => [r, 'marche']));
    st.stocks = Object.fromEntries(Object.entries(STOCKS).map(([id, s]) => [id, { politique: s.politiqueDepart ?? 'obligation', niveau: s.depart, precedent: s.depart, finance: 0, reduire: false }]));
    st.perturbations = [];
    st.dependances = {};
    st.sobrieteGaz = 0;
    st.factureUranium0 = APPROVISIONNEMENT.uranium.volume * LIVRES_PAR_TONNE * RESSOURCES.uranium.depart / EUR_USD / 1e9;
  }
  const precedent = e.matieres;
  e.matieres = st;
  if (st.strategies) {
    st.parts = Object.fromEntries(ENERGIES_IMPORTEES.map((r) => [r, partsCibles(e, r, 'marche')]));
    st.effets = effetsAffiches(bilanApprovisionnement(e));
  }
  st.historique.push(pointHistorique(e, debut ? 'Départ' : libelleTrimestre(e.trimestre)));
  e.matieres = precedent;
  return st;
}

// --- Fournisseurs et stratégies ---------------------------------------------------------

/** Fournisseurs d'une ressource au trimestre courant (un fournisseur interdit ne livre plus). */
function fournisseursDuTrimestre(e, r) {
  return APPROVISIONNEMENT[r].fournisseurs.map((f) => ({ ...f, interdit: !!(f.interditDepuis && atteint(e.trimestre, f.interditDepuis)) }));
}

/** Répartit `montant` entre les fournisseurs éligibles, au prorata de leur part d'origine, sans dépasser leur plafond. */
function repartir(parts, liste, montant, eligible, plafond) {
  for (let k = 0; k < 8 && montant > 1e-9; k++) {
    const ouverts = liste.filter((f) => eligible(f) && parts[f.id] < plafond(f) - 1e-9);
    const poids = ouverts.reduce((s, f) => s + Math.max(f.part, 0.01), 0);
    if (!poids) break;
    let reste = 0;
    for (const f of ouverts) {
      const ajout = montant * Math.max(f.part, 0.01) / poids;
      const place = plafond(f) - parts[f.id];
      parts[f.id] += Math.min(ajout, place);
      reste += Math.max(0, ajout - place);
    }
    montant = reste;
  }
  return montant;
}

/** Parts visées par une stratégie d'achat (somme = 1). */
export function partsCibles(e, r, strategie = 'marche') {
  const liste = fournisseursDuTrimestre(e, r);
  const parts = Object.fromEntries(liste.map((f) => [f.id, f.interdit ? 0 : f.part]));
  const capacite = (f) => f.max ?? 1;
  const sansLimite = () => 1;
  // Les volumes d'un fournisseur interdit se reportent sur les autres (dans la limite de leurs capacités)
  const interdits = liste.filter((f) => f.interdit).reduce((s, f) => s + f.part, 0);
  if (interdits > 0) {
    const reste = repartir(parts, liste, interdits, (f) => !f.interdit, capacite);
    repartir(parts, liste, reste, (f) => !f.interdit, sansLimite);
  }
  if (strategie === 'diversifier') {
    const plafond = PLAFOND_DIVERSIFICATION[r];
    let exces = 0;
    for (const f of liste) {
      if (!f.interdit && f.risque > SEUIL_RISQUE && parts[f.id] > plafond) { exces += parts[f.id] - plafond; parts[f.id] = plafond; }
    }
    const reste = repartir(parts, liste, exces, (f) => !f.interdit && f.risque <= SEUIL_RISQUE, (f) => Math.min(capacite(f), PLAFOND_GLOBAL[r]));
    repartir(parts, liste, reste, (f) => !f.interdit, sansLimite);
  } else if (strategie === 'allies') {
    let report = 0;
    for (const f of liste) {
      if (!f.interdit && !f.allie && f.risque > SEUIL_RISQUE) { const d = parts[f.id] * REPORT_ALLIES; parts[f.id] -= d; report += d; }
    }
    // Ce que les alliés ne peuvent pas fournir revient d'abord aux autres fournisseurs sûrs, puis aux autres
    let reste = repartir(parts, liste, report, (f) => f.allie && !f.interdit, capacite);
    reste = repartir(parts, liste, reste, (f) => !f.interdit && !f.allie && f.risque <= SEUIL_RISQUE, capacite);
    repartir(parts, liste, reste, (f) => !f.interdit && !f.allie, sansLimite);
  }
  return parts;
}

/** Les parts glissent vers la cible ; un fournisseur interdit cesse aussitôt de livrer. */
function majParts(e, st, r) {
  const cible = partsCibles(e, r, st.strategies[r]);
  const parts = st.parts[r];
  for (const id of Object.keys(cible)) parts[id] = (parts[id] ?? 0) + 0.25 * (cible[id] - (parts[id] ?? 0));
  const liste = fournisseursDuTrimestre(e, r);
  let libere = 0;
  for (const f of liste) if (f.interdit && parts[f.id] > 0) { libere += parts[f.id]; parts[f.id] = 0; }
  if (libere > 0) {
    const total = liste.filter((f) => !f.interdit).reduce((s, f) => s + cible[f.id], 0) || 1;
    for (const f of liste) if (!f.interdit) parts[f.id] += libere * cible[f.id] / total;
  }
  const somme = Object.values(parts).reduce((s, v) => s + v, 0) || 1;
  for (const id of Object.keys(parts)) parts[id] /= somme;
}

/** Risque d'un fournisseur : risque de base, modulé par l'état des relations diplomatiques, et maximal pendant une perturbation. */
function risqueEffectif(e, r, f) {
  const i = e.international;
  let k = 1;
  if (f.relation && i?.relations?.[f.relation] !== undefined) {
    const ecart = i.relations[f.relation] - (i.relationsInitiales?.[f.relation] ?? i.relations[f.relation]);
    k = borner(1 - 0.006 * ecart, 0.6, 1.6);
  }
  let risque = borner(f.risque * k, 0.01, 1);
  if ((e.matieres?.perturbations ?? []).some((p) => p.ressource === r && p.fournisseur === f.id && e.tour < p.fin)) risque = Math.max(risque, 0.8);
  return risque;
}

/** Sécurité d'approvisionnement d'une ressource (0 à 100) : exposition aux fournisseurs instables, concentration, stocks. */
function securiteRessource(e, r, parts) {
  const st = e.matieres;
  let exposition = 0, concentration = 0;
  for (const f of fournisseursDuTrimestre(e, r)) {
    const s = parts[f.id] ?? 0;
    exposition += s * risqueEffectif(e, r, f);
    concentration += s * s;
  }
  const stock = Math.min(1.5, (st?.stocks?.[r]?.niveau ?? REFERENCE_STOCK[r]) / REFERENCE_STOCK[r]);
  const note = 100 * (1 - 1.6 * exposition) * (1 - 0.5 * concentration) * (0.75 + 0.25 * stock);
  return { exposition, concentration, note: borner(note, 0, 100) };
}

/** Part du choc sur les aimants qui subsiste quand les réformes réduisent la dépendance aux terres rares. */
function attenuationTerresRares(st) {
  const d = st?.dependancesReformes?.terresRares ?? 0;
  if (!d) return 1;
  const part = DEPENDANCES_METAUX.find((x) => x.id === 'terresRares')?.part ?? 0.9;
  return borner((part + d) / part, 0.1, 1);
}

/** Dépendance de l'Europe pour un métal critique, après les efforts de recyclage, de mines et de substitution. */
function dependanceMetal(st, d) {
  return borner(d.part + (st?.dependances?.[d.id] ?? 0) + (st?.dependancesReformes?.[d.id] ?? 0), 0.1, 1);
}

function securiteMetaux(st) {
  const moyenne = DEPENDANCES_METAUX.reduce((s, d) => s + dependanceMetal(st, d), 0) / DEPENDANCES_METAUX.length;
  const mois = st?.stocks?.metaux?.niveau ?? 0;
  return borner(100 * (1 - 0.6 * moyenne) * (0.75 + 0.25 * Math.min(1.2, mois / 6)), 0, 100);
}

/** Surcoût annuel durable d'une répartition (Md€) : volumes déplacés hors de la répartition du marché. */
function primeDeplacement(r, parts, base, strategie, facture) {
  const deplace = Object.keys(parts).reduce((s, id) => s + Math.max(0, parts[id] - (base[id] ?? 0)), 0);
  const coef = Math.max(1, STRATEGIES[strategie]?.coefficient ?? 1);
  return { deplace, prime: facture * deplace * APPROVISIONNEMENT[r].primeDeplacement * coef };
}

// --- Mise à jour trimestrielle ---------------------------------------------------------------

/**
 * Prix du trimestre (après l'évolution du monde) : écart gaz/pétrole, uranium
 * et métaux, puis chocs de marché des événements résolus en début de trimestre.
 */
export function majPrixMatieres(e) {
  if (e.matieres === undefined) e.matieres = initialiserMatieres(e);
  const st = e.matieres;
  const m = e.monde;
  const alea = creerAleatoire(st.graine);
  // Écart gaz/pétrole : il suit le niveau des prix de l'énergie (le gaz européen réagit plus fort
  // aux crises que le pétrole), la saison (le gaz est plus cher en hiver) et un bruit propre
  const saison = [4, 1].includes(e.trimestre.t) ? 0.03 : -0.03;
  const cible = ecartVise(m.energie) + saison;
  st.ecart = borner(st.ecart + 0.4 * (cible - st.ecart) + alea.normale(0, 0.05), -0.6, 1.6);
  // Uranium et métaux : retour vers un équilibre qui suit une tendance de long terme et le cycle mondial
  const annees = Math.max(0, e.tour - 1) / 4;
  const cycle = (m.croissanceDemandeMondiale ?? 2.8) - 2.8;
  for (const id of METAUX) {
    const def = RESSOURCES[id];
    const ancre = def.equilibre * (1 + def.tendance) ** annees;
    const sensibiliteCycle = id === 'uranium' ? 0 : id === 'cuivre' ? 0.02 : 0.015;
    let lp = Math.log(st.prix[id]);
    lp += def.retour * (Math.log(ancre) - lp) + sensibiliteCycle * cycle + alea.normale(0, def.volatilite);
    st.prix[id] = borner(Math.exp(lp), 0.3 * def.depart, 4 * def.depart);
  }
  st.graine = alea.etat();
  // Chocs de marché des événements résolus ce trimestre
  for (const c of st.chocsEnAttente) appliquerChoc(e, st, c.ressource, c.valeur);
  st.chocsEnAttente = [];
  // EDF achète l'uranium surtout par contrats de long terme : le prix payé suit le marché avec retard
  st.contratUranium += 0.1 * (st.prix.uranium - st.contratUranium);
  // Faits marquants : forte variation d'un prix dans le trimestre
  const avant = st.historique.at(-1)?.prix ?? {};
  st.historique.push(pointHistorique(e, libelleTrimestre(e.trimestre)));
  const apres = st.historique.at(-1).prix;
  st.faits = ORDRE_RESSOURCES
    .filter((id) => avant[id] && Math.abs(apres[id] / avant[id] - 1) >= (RESSOURCES[id].famille === 'metal' ? 0.2 : 0.15))
    .map((id) => ({ id, nom: RESSOURCES[id].court, variation: apres[id] / avant[id] - 1, prix: apres[id], unite: RESSOURCES[id].unite }));
}

/** Choc de prix (en logarithme) : le pétrole et le gaz modifient l'indice mondial de l'énergie et leur écart. */
function appliquerChoc(e, st, r, x) {
  if (!x) return;
  if (r === 'petrole' || r === 'gaz') {
    const { petrole, gaz } = indicesPetroleGaz(e);
    const p = r === 'petrole' ? petrole * Math.exp(x) : petrole;
    const g = r === 'gaz' ? gaz * Math.exp(x) : gaz;
    e.monde.energie = borner(100 * (0.6 * p + 0.4 * g), 70, 400);
    st.ecart = borner(Math.log(g / p), -0.6, 1.6);
  } else if (st.prix[r] !== undefined) {
    const def = RESSOURCES[r];
    st.prix[r] = borner(st.prix[r] * Math.exp(x), 0.3 * def.depart, 4 * def.depart);
  }
}

/** Décisions de l'onglet Ressources : stratégies d'achat et niveaux visés des stocks. */
function appliquerDecision(st, d) {
  for (const [r, s] of Object.entries(d.strategies ?? {})) if (st.strategies[r] !== undefined && STRATEGIES[s]) st.strategies[r] = s;
  for (const [id, pol] of Object.entries(d.stocks ?? {})) {
    const s = st.stocks[id];
    const niveau = STOCKS[id]?.niveaux[pol];
    if (!s || !niveau) continue;
    s.politique = pol;
    s.reduire = niveau.valeur < s.niveau;
  }
}

/** Stocks : reconstitution vers le niveau visé, achats (ou reventes) du trimestre (Md€). */
function majStocksStrategiques(st, P) {
  const r = { importationsEnergie: 0, importationsAutres: 0, achatsEtat: 0 };
  for (const [id, s] of Object.entries(st.stocks)) {
    const def = STOCKS[id];
    const cible = def.niveaux[s.politique]?.valeur ?? def.depart;
    // Reconstitution progressive ; on ne revend que si le niveau visé a été abaissé
    if (s.niveau < cible) s.niveau = Math.min(cible, s.niveau + def.vitesse);
    else if (s.niveau > cible && s.reduire) s.niveau = Math.max(cible, s.niveau - def.vitesse);
    if (s.niveau <= cible) s.reduire = false;
    // Achats nets du trimestre (négatif : stocks libérés ou revendus), hors stocks déjà payés par un événement
    const achats = (s.niveau - s.precedent - (s.finance ?? 0)) * valeurUniteStock(id, P);
    s.finance = 0;
    s.precedent = s.niveau;
    if (id === 'petrole' || id === 'gaz') r.importationsEnergie += achats;
    else r.importationsAutres += achats;
    if (id === 'metaux') r.achatsEtat += achats;
  }
  return r;
}

/**
 * Bilan de l'approvisionnement à l'instant (sans rien modifier) : factures,
 * surcoûts, perturbations, coûts de portage des stocks, sécurité.
 */
function bilanApprovisionnement(e) {
  const st = e.matieres;
  const P = prixCourants(e);
  const { petrole: rO, gaz: rG } = indicesPetroleGaz(e);
  const vol = volumeFossiles(e);
  const f = e.international?.facteurEnergie ?? 1;
  const B = FACTURE_BASE;
  const factures = {
    petrole: B.petrole.montant * (1 + B.petrole.repercussion * (rO * f - 1)) * vol,
    gaz: B.gaz.montant * (1 + B.gaz.repercussion * (rG * f - 1)) * vol,
    // Besoin d'uranium : recyclage (MOX, uranium de traitement) et production nucléaire réelle (module nucléaire)
    uranium: APPROVISIONNEMENT.uranium.volume * facteurUranium(e) * LIVRES_PAR_TONNE * st.contratUranium / EUR_USD / 1e9,
  };
  const detail = {};
  let primeEnergie = 0, primeUranium = 0, chocPIB = 0;
  const actives = (st.perturbations ?? []).filter((p) => e.tour < p.fin);
  for (const r of ENERGIES_IMPORTEES) {
    const def = APPROVISIONNEMENT[r];
    const parts = st.parts[r];
    const base = partsCibles(e, r, 'marche');
    const facture = factures[r];
    const dep = primeDeplacement(r, parts, base, st.strategies[r], facture);
    // Remplacement d'un fournisseur interdit : surcoût le temps de signer de nouveaux contrats
    let remplacement = 0;
    for (const fr of def.fournisseurs) {
      if (!fr.interditDepuis || !fr.primeRemplacement) continue;
      const age = ecartTrimestres(fr.interditDepuis, e.trimestre);
      if (age >= 0 && age < fr.trimestresRemplacement) remplacement += facture * fr.part * fr.primeRemplacement;
    }
    // Perturbations : ce qui n'est couvert ni par les stocks ni par la diplomatie est acheté au prix fort
    let manque = 0, nonCouvert = 0;
    for (const p of actives.filter((x) => x.ressource === r)) {
      const m = (parts[p.fournisseur] ?? 0) * p.perte;
      manque += m;
      nonCouvert += m * (1 - (p.couverture ?? 0));
    }
    const spot = facture * nonCouvert * def.primeSpot;
    chocPIB -= nonCouvert * def.sensibilitePIB;
    const prime = dep.prime + remplacement + spot;
    if (r === 'uranium') primeUranium += prime; else primeEnergie += prime;
    detail[r] = { facture, deplace: dep.deplace, manque, nonCouvert, primes: { deplacement: dep.prime, remplacement, spot }, prime, ...securiteRessource(e, r, parts) };
  }
  // Coût de portage des stocks au-delà du niveau de départ (Md€ par an)
  const stocks = { consommateurs: 0, uranium: 0, etat: 0, detail: {} };
  for (const [id, s] of Object.entries(st.stocks)) {
    const def = STOCKS[id];
    const unite = valeurUniteStock(id, P);
    const portage = Math.max(0, s.niveau - def.depart) * unite * COUTS_STOCKS[id].portage;
    if (id === 'petrole' || id === 'gaz') stocks.consommateurs += portage;
    else if (id === 'uranium') stocks.uranium += portage;
    else stocks.etat += portage;
    stocks.detail[id] = { portage, unite };
  }
  // Sobriété gazière (campagnes, biométhane) : volumes de gaz importés en moins
  const sobriete = (st.sobrieteGaz ?? 0) * factures.gaz;
  const surcout = primeEnergie + stocks.consommateurs - sobriete;
  const sensibiliteFacture = vol * f * (B.petrole.montant * B.petrole.repercussion * rO + B.gaz.montant * B.gaz.repercussion * rG);
  const factureUranium = factures.uranium + primeUranium + stocks.uranium;
  const factureMetaux = Object.entries(IMPORTATIONS_METAUX).reduce((t, [id, v]) => t + v * P[id] / RESSOURCES[id].depart, 0);
  const securite = { petrole: detail.petrole.note, gaz: detail.gaz.note, uranium: detail.uranium.note, metaux: securiteMetaux(st) };
  securite.globale = Object.entries(POIDS_SECURITE).reduce((t, [id, w]) => t + w * securite[id], 0);
  return {
    // Charbon : suit les volumes de fossiles ; électricité : exportations nettes de la trajectoire de référence
    P, factures: { petrole: factures.petrole, gaz: factures.gaz, autres: B.charbon * vol + electriciteFacture(e), charbon: B.charbon * vol, electricite: electriciteFacture(e), uranium: factureUranium, metaux: factureMetaux },
    primes: { energie: primeEnergie, uranium: primeUranium, stocksConsommateurs: stocks.consommateurs, sobriete },
    stocks, detail, securite, chocPIB, surcout, sensibiliteFacture,
    factureEnergie: factures.petrole + factures.gaz + B.charbon * vol + electriciteFacture(e) + surcout,
    centimesLitre: (stocks.consommateurs + (detail.petrole.prime ?? 0)) / LITRES_CARBURANTS * 100,
  };
}

/** Effets affichés par l'interface (sans les flux d'achats du trimestre). */
function effetsAffiches(b, flux = {}) {
  return {
    factures: b.factures, primes: b.primes, stocks: b.stocks.detail, detail: b.detail, securite: b.securite, chocPIB: b.chocPIB,
    importationsMd: flux.importationsMd ?? 0, energieMd: flux.energieMd ?? 0, centimesLitre: b.centimesLitre, factureEnergie: b.factureEnergie,
  };
}

/**
 * Approvisionnement de la France pour le trimestre (après majInternational,
 * qui recalcule le facteur d'énergie) : parts des fournisseurs, surcoûts,
 * perturbations, stocks, factures.
 * @returns {object} { depenses: { poste: Md€/an }, depensesExceptionnelles (Md€), chocPIB (points), importationsMd, energieMd (Md€/an), faits }
 */
export function majApprovisionnement(e, decision = null) {
  const vide = { depenses: {}, depensesExceptionnelles: 0, chocPIB: 0, importationsMd: 0, energieMd: 0, faits: [] };
  const st = e.matieres;
  if (!st?.parts) return { ...vide, faits: st?.faits ?? [] };
  if (decision) appliquerDecision(st, decision);
  // Recyclage, mines et stocks décidés par les réformes (métaux critiques, économie de guerre)
  const dr = dependancesDefis(e);
  if (Object.keys(dr).length || st.dependancesReformes) st.dependancesReformes = dr;
  st.perturbations = st.perturbations.filter((p) => e.tour < p.fin);
  for (const r of ENERGIES_IMPORTEES) majParts(e, st, r);
  // Acheter chez les alliés resserre un peu les liens avec eux
  const rel = e.international.relations;
  for (const r of ENERGIES_IMPORTEES) {
    if (st.strategies[r] !== 'allies') continue;
    if (rel.etatsUnis !== undefined && r !== 'uranium') rel.etatsUnis = borner(rel.etatsUnis + 0.1, -100, 100);
    if (rel.norvege !== undefined && r === 'gaz') rel.norvege = borner(rel.norvege + 0.1, -100, 100);
  }
  // Stocks : reconstitution, achats et reventes du trimestre
  const achats = majStocksStrategiques(st, prixCourants(e));
  const b = bilanApprovisionnement(e);
  st.sobrieteGaz = (st.sobrieteGaz ?? 0) * 0.97;
  // Le surcoût du pétrole et du gaz passe dans les prix à la consommation et la facture énergétique
  const k = b.sensibiliteFacture > 0 ? borner(b.surcout / b.sensibiliteFacture, -0.3, 0.5) : 0;
  e.international.facteurEnergie = (e.international.facteurEnergie ?? 1) * (1 + k);
  // Uranium et métaux : écart à la facture de départ, dans les importations de biens ; stocks achetés dans le trimestre
  const factureMetaux0 = Object.values(IMPORTATIONS_METAUX).reduce((t, v) => t + v, 0);
  const importationsMd = (b.factures.uranium - st.factureUranium0) + (b.factures.metaux - factureMetaux0) + 4 * achats.importationsAutres;
  const energieMd = 4 * achats.importationsEnergie;
  st.effets = effetsAffiches(b, { importationsMd, energieMd });
  const point = st.historique.at(-1);
  if (point) {
    point.facture = Math.round(b.factureEnergie * 10) / 10;
    point.securite = Math.round(b.securite.globale);
  }
  return {
    depenses: b.stocks.etat ? { economieFinances: b.stocks.etat } : {},
    depensesExceptionnelles: achats.achatsEtat,
    chocPIB: b.chocPIB, importationsMd, energieMd, faits: st.faits,
  };
}

// --- Événements ---------------------------------------------------------------------------

/**
 * Chocs de marché pour le catalogue des événements : jamais tirés par le
 * moteur des événements (injectés par injecterChocsMatieres). Chaque choix
 * porte l'identifiant du choc, appliqué avec ses effets.
 */
export const EVENEMENTS_MATIERES = [...CHOCS_MARCHE, INTERDICTION_GNL_RUSSE].map((c) => ({
  id: c.id, titre: c.titre, pays: ['france'], condition: () => false, probabilite: () => 0, matieres: true,
  description: c.description,
  choix: c.choix.map((ch) => ({ id: ch.id, texte: ch.texte, effets: (e, alea) => ({ ...(ch.effets(e, alea) ?? {}), marche: c.id }) })),
}));

/** Clés d'effets traitées par ce module. */
export const CLES_EFFETS_MATIERES = ['marche', 'stocksMatieres', 'couverture', 'amortissement', 'appro', 'matieres', 'exportations', 'dependanceMetaux', 'sobrieteGaz'];

/**
 * Effets d'un choix sur les marchés et l'approvisionnement (appelé par le
 * moteur des événements, en début de trimestre).
 * @returns {object} { depensesExceptionnelles, chocPIB }
 */
export function appliquerEffetsMatieres(e, eff) {
  const r = { depensesExceptionnelles: 0, chocPIB: 0 };
  const st = e.matieres;
  if (!st) return r;
  const def = eff.marche ? CHOCS_PAR_ID[eff.marche] : null;
  const nouvelles = [];
  if (def) {
    for (const [res, x] of Object.entries(def.choc ?? {})) st.chocsEnAttente.push({ ressource: res, valeur: x });
    if (st.perturbations) {
      for (const p of [].concat(def.perturbation ?? [])) {
        const pert = { id: def.id, ressource: p.ressource, fournisseur: p.fournisseur, perte: p.perte, fin: e.tour + p.duree, couverture: 0, source: def.titre };
        st.perturbations.push(pert);
        nouvelles.push(pert);
      }
    }
    if (def.chocExport) e.international.chocExport = (e.international.chocExport ?? 0) + def.chocExport;
  }
  // Effet direct d'un choix sur les prix (sanctions édulcorées…)
  for (const [res, x] of Object.entries(eff.matieres ?? {})) st.chocsEnAttente.push({ ressource: res, valeur: x });
  // Stocks mobilisés (au-dessus du plancher seulement) ou reconstitués
  const disponibilite = {};
  for (const [id, delta] of Object.entries(eff.stocksMatieres ?? {})) {
    const s = st.stocks?.[id];
    if (!s) { disponibilite[id] = 0; continue; }
    if (delta < 0) {
      const pris = Math.min(Math.max(0, s.niveau - (STOCKS[id].plancher ?? 0)), -delta);
      s.niveau -= pris;
      disponibilite[id] = pris / -delta;
    } else {
      s.niveau += delta;
      if (eff.stocksFinances) s.finance = (s.finance ?? 0) + delta;
      disponibilite[id] = 1;
    }
  }
  const facteurStock = (res) => ((eff.stocksMatieres?.[res] ?? 0) < 0 ? (disponibilite[res] ?? 0) : 1);
  // Couverture des perturbations du choc (stocks, diplomatie, escorte)
  let couvertureMetaux = 0;
  for (const [res, c] of Object.entries(eff.couverture ?? {})) {
    const valeur = c * facteurStock(res);
    if (res === 'metaux') couvertureMetaux += valeur;
    for (const p of nouvelles.filter((x) => x.ressource === res)) p.couverture = Math.min(0.95, p.couverture + valeur);
  }
  // Choc industriel (aimants bloqués) : amorti par le stock de métaux ou des licences négociées
  // et d'autant moins grave que l'Europe dépend moins des terres rares importées (recyclage, stocks des réformes)
  if (def?.chocIndustrie) r.chocPIB -= def.chocIndustrie * (1 - Math.min(1, couvertureMetaux)) * attenuationTerresRares(st);
  // Prix à la consommation amortis (stocks libérés, sobriété) : d'autant moins que les stocks sont bas
  if (eff.amortissement) {
    const utilise = Object.entries(eff.stocksMatieres ?? {}).find(([, d]) => d < 0);
    const k = utilise ? facteurStock(utilise[0]) : 1;
    const valeur = 1 - (1 - eff.amortissement.valeur) * k;
    if (valeur < 1) e.international.modificateurs.push({ type: 'facteurEnergie', valeur, source: 'Marchés de l\'énergie', debut: e.tour, fin: e.tour + eff.amortissement.duree });
  }
  // Contrats de long terme imposés par un choix (GNL américain, uranium canadien…)
  for (const [res, s] of Object.entries(eff.appro ?? {})) if (st.strategies?.[res] !== undefined && STRATEGIES[s]) st.strategies[res] = s;
  // Contrats à l'export : exportations de biens en plus (en %), pendant deux ans
  if (eff.exportations) e.international.modificateurs.push({ type: 'partExport', valeur: eff.exportations, source: 'Contrats à l\'export', debut: e.tour, fin: e.tour + DUREE_CONTRATS });
  for (const [id, v] of Object.entries(eff.dependanceMetaux ?? {})) if (st.dependances) st.dependances[id] = (st.dependances[id] ?? 0) + v;
  if (eff.sobrieteGaz && st.parts) st.sobrieteGaz = Math.min(0.15, (st.sobrieteGaz ?? 0) + eff.sobrieteGaz);
  return r;
}

/** Crises déjà présentes dans le jeu (Ormuz, mer Rouge, terres rares) : leur résolution fait aussi bouger les marchés. */
export function appliquerLiensMatieres(e, idEvenement, idChoix) {
  const lien = LIENS_EVENEMENTS[idEvenement];
  const st = e.matieres;
  if (!lien || !st) return { depensesExceptionnelles: 0, chocPIB: 0 };
  for (const [r, x] of Object.entries(lien.choc ?? {})) st.chocsEnAttente.push({ ressource: r, valeur: x });
  const ch = lien.choix?.[idChoix];
  return ch ? appliquerEffetsMatieres(e, { ...ch, stocksFinances: true }) : { depensesExceptionnelles: 0, chocPIB: 0 };
}

/**
 * En fin de tour : rendez-vous à date fixe (interdiction du GNL russe) et
 * chocs de marché aléatoires (au plus un par tour, deux trimestres d'écart au
 * moins), tirés avec un aléa propre. France uniquement.
 */
export function injecterChocsMatieres(e, max = 3, frequence = 1) {
  const st = e.matieres;
  if (!st?.parts) return;
  const deja = new Set(e.evenements.historique.map((h) => h.id));
  const presents = new Set(e.evenements.enAttente.map((x) => x.id));
  const pousser = (c, tour) => e.evenements.enAttente.push({
    id: c.id, titre: c.titre, description: c.description(e), choix: c.choix.map((x) => ({ id: x.id, texte: x.texte })),
    tour, matieres: true, grandRendezVous: !!c.date,
  });
  const n = trimestresDuTourPartie(e);
  // Interdiction du GNL russe : dans le tour qui couvre la date
  const g = INTERDICTION_GNL_RUSSE;
  let q = e.trimestre;
  for (let k = 0; k < n; k++) {
    if (memeTrimestre(q, g.date) && !deja.has(g.id) && !presents.has(g.id)) pousser(g, e.tour + k);
    q = trimestreSuivant(q);
  }
  if (e.evenements.enAttente.length >= max + 1 || e.tour - st.dernierChoc < 2) return;
  const alea = creerAleatoire(((st.graine ^ Math.imul(e.tour + 7, 2654435761)) + 0x165667b1) >>> 0);
  const prix = prixCourants(e);
  const reussis = CHOCS_MARCHE.filter((c) => {
    if (presents.has(c.id) || st.perturbations.some((p) => p.id === c.id && e.tour < p.fin)) return false;
    if (c.saison && !c.saison.includes(e.trimestre.t)) return false;
    let ok = true;
    try { ok = !c.condition || c.condition(e, prix); } catch { ok = false; }
    if (!ok) return false;
    return alea.tirage(1 - (1 - Math.min(1, c.probabilite * FREQUENCE_CHOCS * frequence)) ** n);
  });
  if (!reussis.length) return;
  const choc = reussis[Math.floor(alea.uniforme() * reussis.length)];
  st.dernierChoc = e.tour;
  pousser(choc, e.tour);
}

// --- Résumé pour l'interface ---------------------------------------------------------------

/** Coût annuel de portage (Md€) et coût de constitution (Md€) d'un niveau de stock, aux prix du moment. */
function coutNiveau(id, valeur, P) {
  const def = STOCKS[id];
  const unite = valeurUniteStock(id, P);
  return { portage: Math.max(0, valeur - def.depart) * unite * COUTS_STOCKS[id].portage, constitution: Math.max(0, valeur - def.depart) * unite };
}

/** Résumé pour l'onglet Ressources. */
export function resumeMatieres(e) {
  const st = e.matieres;
  if (!st) return null;
  const pourPays = (s) => !s.pays || s.pays.includes(e.pays);
  const P = prixCourants(e);
  const h = st.historique;
  const n = Math.max(1, e.resultatsTour?.trimestres ?? 1);
  // Pas de variation tant qu'aucun tour n'a été joué ; sur un an : dès qu'il y a quatre trimestres d'historique
  const debutTour = h.length > 1 ? (h.at(-1 - n) ?? h[0]) : null;
  const ilYaUnAn = h.length > 4 ? h.at(-5) : null;
  const prix = ORDRE_RESSOURCES.map((id) => {
    const def = RESSOURCES[id];
    return {
      id, nom: def.nom, court: def.court, icone: def.icone, unite: def.unite, famille: def.famille, texte: def.texteParPays?.[e.pays] ?? def.texte,
      valeur: P[id], depart: def.depart, avantGuerre: def.avantGuerre ?? null,
      variationTour: debutTour?.prix?.[id] ? P[id] / debutTour.prix[id] - 1 : null,
      variationAn: ilYaUnAn?.prix?.[id] ? P[id] / ilYaUnAn.prix[id] - 1 : null,
      indice: P[id] / def.depart * 100,
      sources: (def.sources ?? []).map((s) => SOURCES_MATIERES[s]).filter((s) => s && pourPays(s)),
    };
  });
  const resume = {
    prix, historique: h, france: !!st.parts, conflit: e.monde?.conflit,
    sources: Object.values(SOURCES_MATIERES).filter(pourPays),
  };
  if (!st.parts) return resume;
  const ef = st.effets;
  resume.approvisionnement = ENERGIES_IMPORTEES.map((r) => {
    const def = APPROVISIONNEMENT[r];
    const base = partsCibles(e, r, 'marche');
    const cible = partsCibles(e, r, st.strategies[r]);
    const facture = ef?.detail?.[r]?.facture ?? 0;
    const perturbations = st.perturbations.filter((p) => p.ressource === r && e.tour < p.fin);
    const fournisseurs = fournisseursDuTrimestre(e, r).map((fr) => {
      const p = perturbations.find((x) => x.fournisseur === fr.id);
      return {
        id: fr.id, nom: fr.nom, drapeau: fr.drapeau, note: fr.note ?? null, allie: !!fr.allie, interdit: fr.interdit,
        partDepart: fr.part, part: st.parts[r][fr.id] ?? 0, cible: cible[fr.id] ?? 0, base: base[fr.id] ?? 0,
        risque: risqueEffectif(e, r, fr), risqueBase: fr.risque,
        perturbation: p ? { perte: p.perte, couverture: p.couverture, trimestresRestants: p.fin - e.tour, source: p.source } : null,
      };
    }).sort((a, b) => b.part - a.part);
    const apercu = Object.fromEntries(Object.keys(STRATEGIES).map((s) => {
      const c = partsCibles(e, r, s);
      return [s, { prime: primeDeplacement(r, c, base, s, facture).prime, securite: securiteRessource(e, r, c).note, deplace: primeDeplacement(r, c, base, s, facture).deplace }];
    }));
    return {
      id: r, nom: def.nom, volume: def.volume, uniteVolume: def.uniteVolume, note: def.note,
      sources: (def.sources ?? []).map((s) => SOURCES_MATIERES[s]).filter(Boolean),
      strategie: st.strategies[r], facture, detail: ef?.detail?.[r] ?? null, fournisseurs, apercu,
      perturbations: perturbations.map((p) => ({ ...p, nom: def.fournisseurs.find((x) => x.id === p.fournisseur)?.nom ?? p.fournisseur, trimestresRestants: p.fin - e.tour })),
    };
  });
  resume.stocks = Object.entries(st.stocks).map(([id, s]) => {
    const def = STOCKS[id];
    return {
      id, nom: def.nom, unite: def.unite, niveau: s.niveau, politique: s.politique, payeur: def.payeur,
      cible: def.niveaux[s.politique]?.valeur ?? def.depart, depart: def.depart,
      niveaux: Object.entries(def.niveaux).map(([pid, nv]) => ({ id: pid, nom: nv.nom, valeur: nv.valeur, ...coutNiveau(id, nv.valeur, P) })),
      portage: ef?.stocks?.[id]?.portage ?? 0,
      sources: (def.sources ?? []).map((x) => SOURCES_MATIERES[x]).filter(Boolean),
    };
  });
  resume.metaux = DEPENDANCES_METAUX.map((d) => ({
    ...d, dependance: dependanceMetal(st, d), prix: P[d.id], indice: P[d.id] / RESSOURCES[d.id].depart * 100,
    importations: IMPORTATIONS_METAUX[d.id] * P[d.id] / RESSOURCES[d.id].depart, unite: RESSOURCES[d.id].unite,
  }));
  resume.factures = ef?.factures ?? null;
  resume.primes = ef?.primes ?? null;
  resume.securite = ef?.securite ?? null;
  resume.centimesLitre = ef?.centimesLitre ?? 0;
  resume.chocPIB = ef?.chocPIB ?? 0;
  resume.importationsMd = ef?.importationsMd ?? 0;
  resume.strategies = STRATEGIES;
  resume.sobrieteGaz = st.sobrieteGaz ?? 0;
  return resume;
}
