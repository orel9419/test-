/**
 * Compétitivité, exportations, compétences et énergie (réformes proposées
 * par le joueur, décembre 2026) :
 *
 *  1. fiscalité avantageuse pour les zones industrielles stratégiques ;
 *  2. baisse significative des impôts de production ;
 *  3. baisse des charges sociales sur les salaires ;
 *  4. banque publique de développement des exportations ;
 *  5. exportations : armement, aéronautique, nucléaire, luxe, agroalimentaire, technologies ;
 *  6. partenariats industriels avec les pays émergents ;
 *  7. délais maximaux pour les décisions administratives sur les investissements stratégiques ;
 *  8. mathématiques, sciences et informatique à l'école ;
 *  9. capacités des formations d'ingénieurs ;
 * 10. prolongation des réacteurs nucléaires quand la sûreté le permet ;
 * 11. 100 Md€ pour rester une puissance nucléaire (plan pluriannuel) ;
 * 12. stockage de l'énergie.
 *
 * Les effets sur le commerce extérieur passent par les clés « exportations »
 * et « importations » (en %) et « soldeEnergie » (Md€ par an), ou par le
 * poids de l'industrie (gainIndustrieCompetitivite). Les montants de départ
 * sont sourcés ; les comportements (élasticités, effets d'aubaine, délais)
 * sont des hypothèses de jeu, signalées comme telles dans les fiches.
 *
 * Pas de double comptage : une baisse d'impôt déjà votée par une autre
 * réforme (CVAE, C3S, CFE) n'est pas comptée deux fois ; les compétences
 * (score en mathématiques, ingénieurs diplômés) sont plafonnées avec celles
 * du plan « métiers de demain ».
 */
import { sature, multiplicateurTalents, pointsMathsDuPlan, ingenieursDuPlan, PLAFOND_MATHS, PLAFOND_INGENIEURS, INGENIEURS_DEPART } from './reformesSouverainete.js';
import { initialiserPlan, arreterPlan, piloterPlan, depensesPlan, etatPlan } from '../engine/plans.js';

const FR = ['france'];
const prix = (e) => e.macro.niveauPrix / 100;
const rampe = (age, n) => Math.min(1, Math.max(0, (age + 1) / n));
const arrondi = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const entree = (e, id) => e.reformes?.actives?.find((a) => a.id === id && !a.diplomatique) ?? null;
const enVigueur = (e, id, options) => { const a = entree(e, id); return a?.appliquee && (!options || options.includes(a.option)) ? a : null; };
const ageDe = (e, a) => e.tour - (a.tourEffet ?? e.tour);
/** Exportations de biens actuelles (Md€ par an). */
const exportations = (e) => e.commerce?.exportations ?? 600 * prix(e);
/** Choc de demande (points de PIB) d'un surcroît d'exportations (Md€ par an) ; environ 30 % de contenu importé. */
const demandeExport = (e, md) => 0.2 * 0.7 * md / e.macro.pibNominal * 100;
/** Effets d'un gain pour l'industrie (points de PIB), à la même échelle que la réindustrialisation. */
const effetsIndustriels = (g) => ({ potentielBonus: 0.015 * g, chomageStructurel: -0.08 * g, souverainete: 1.2 * g, emissionsEvitees: -3 * g });
function ajouter(cible, source) {
  for (const [k, v] of Object.entries(source)) {
    if (typeof v === 'number') cible[k] = (cible[k] ?? 0) + v;
    else cible[k] = ajouter({ ...(cible[k] ?? {}) }, v);
  }
  return cible;
}
/**
 * Décale des relations (partenaires suivis par le pays seulement). Avec
 * « durable », la moitié du décalage déplace aussi le niveau vers lequel les
 * relations reviennent avec le temps (un partenariat de long terme).
 */
function decalerRelations(e, decalage, sens = 1, durable = false) {
  const i = e.international;
  const r = i?.relations;
  if (!r) return;
  for (const [p, v] of Object.entries(decalage)) {
    if (r[p] === undefined) continue;
    r[p] = Math.max(-100, Math.min(100, r[p] + sens * v));
    if (durable && i.relationsInitiales?.[p] !== undefined) i.relationsInitiales[p] += sens * v / 2;
  }
}
/** Retire une réforme en vigueur (décision prise lors d'un événement). */
function retirer(e, id) {
  const a = entree(e, id);
  if (!a) return;
  const def = REFORMES_COMPETITIVITE.find((r) => r.id === id);
  if (a.appliquee) def?.annuler?.(e, a.option);
  e.reformes.actives = e.reformes.actives.filter((x) => x !== a);
}
/** Change l'option d'une réforme en vigueur (décision prise lors d'un événement). */
function basculer(e, id, option) {
  const a = entree(e, id);
  if (a) a.option = option;
}
/** Décision prise lors d'un événement, mémorisée dans le pilotage de la réforme. */
function drapeau(e, id, cle, valeur = true) {
  const a = entree(e, id);
  if (!a) return;
  a.pilotage ??= {};
  a.pilotage[cle] = valeur;
}
/** Pose un choc temporaire (trimestres) sur une réforme en vigueur : exportations (%), soldeEnergie (Md€ par an), chocDemande. */
function poserChoc(e, id, duree, effets) {
  const a = entree(e, id);
  if (!a) return;
  a.pilotage ??= {};
  a.pilotage.choc = { fin: e.tour + duree, ...effets };
}
/** Choc temporaire mémorisé sur une réforme (droits de douane, arrêt de réacteurs...) : { fin, ...effets }. */
function chocTemporaire(e, a) {
  const c = a?.pilotage?.choc;
  return c && e.tour < c.fin ? c : null;
}

// ======================================================================
// 1. ZONES INDUSTRIELLES STRATÉGIQUES
// ======================================================================
/**
 * Paramètres par option (hypothèses de jeu) : coût annuel (Md€) à pleine
 * charge, nature du coût, gain maximal pour l'industrie (points de PIB, net
 * des effets d'aubaine et du déplacement d'usines entre régions), délai de
 * montée en charge (trimestres).
 */
const ZONES = {
  zones_franches: { cout: 3.5, depart: 0.4, montee: 24, gain: 0.5, duree: 36 },
  credit_impot: { cout: 2, depart: 0, montee: 8, gain: 0.35, duree: 28 },
  cles_en_main: { cout: 1.3, depart: 0, montee: 8, gain: 0.25, duree: 24 },
};
const zones = (o) => ZONES[o] ?? ZONES.zones_franches;
export const coutZones = (o, age) => { const z = zones(o); return z.depart + (z.cout - z.depart) * rampe(age, z.montee); };
const gainZones = (o, age) => zones(o).gain * rampe(age - 2, zones(o).duree);
/**
 * Gain effectif : réduit si les zones sont limitées aux régions aidées, et de
 * moitié pour les sites « clés en main » si le plan « industrie » finance déjà
 * du foncier industriel (même levier : pas de double comptage).
 */
export function gainZonesEffectif(e, a, age) {
  const recoupement = a.option === 'cles_en_main' && etatPlan(e, 'industrie_22')?.actif ? 0.5 : 1;
  return gainZones(a.option, age) * (a.pilotage?.limite ? 0.7 : 1) * recoupement;
}

/** Ajustements décidés lors d'événements : zones limitées aux régions aidées, transferts d'usines interdits ou tolérés. */
function ajustementZones(a) {
  const p = a?.pilotage ?? {};
  return {
    cout: (p.limite ? 0.6 : 1) * (p.antiTransfert ? 0.85 : 1) * (p.aubaine ? 1.1 : 1),
    gain: p.limite ? 0.7 : 1,
  };
}

function effetsZones(e, o, age, a) {
  const k = ajustementZones(a);
  const cout = coutZones(o, age) * prix(e) * k.cout;
  const g = a ? gainZonesEffectif(e, a, age) : gainZones(o, age) * k.gain;
  const r = o === 'zones_franches' ? { recettes: { impotSocietes: -0.7 * cout, fixe: -0.3 * cout } }
    : o === 'credit_impot' ? { recettes: { impotSocietes: -cout } }
      // Terrains dépollués, raccordements, voirie : dépenses ; impôts locaux réduits de moitié et compensés aux collectivités
      : { depenses: { ecologieEnergie: 0.6 * cout, transports: 0.17 * cout }, recettes: { fixe: -0.23 * cout } };
  return { ...r, ...effetsIndustriels(g) };
}

// ======================================================================
// 2. IMPÔTS DE PRODUCTION
// ======================================================================
/**
 * Composantes de la baisse (Md€ par an, hypothèses de jeu à partir des
 * rendements : CVAE ≈ 4,5 Md€ (FIPECO), C3S ≈ 4,3 Md€, CFE ≈ 6,3 Md€ (IFRAP)).
 * « local » : moitié de la CFE et des taxes foncières des sites industriels ;
 * « mobilite » : baisse du versement mobilité et des petites taxes sectorielles.
 */
const COMPOSANTES_PRODUCTION = {
  cvae_c3s: { cvae: 4.5, c3s: 4.3 },
  vingt: { cvae: 4.5, c3s: 4.3, local: 6.5, mobilite: 4.7 },
  vingt_finance: { cvae: 4.5, c3s: 4.3, local: 6.5, mobilite: 4.7 },
};
/** Baisses déjà votées par d'autres réformes, par composante (Md€) : elles ne sont pas comptées deux fois. */
export function baissesDejaVotees(e) {
  const ifrap = enVigueur(e, 'ifrap_impots_production');
  const ind = enVigueur(e, 'industrie_22', ['complet', 'competitivite']);
  return {
    cvae: enVigueur(e, 'cvae') ? 4.5 : 0,
    c3s: ifrap || ind ? 4.3 : 0,
    local: Math.max(ifrap?.option === 'cfe_c3s' ? 6.3 : 0, ind ? 3.7 : 0),
    mobilite: 0,
  };
}
/** Baisse nette apportée par la réforme (Md€ par an, aux prix de départ). */
export function baisseNetteProduction(e, o) {
  const deja = baissesDejaVotees(e);
  return Object.entries(COMPOSANTES_PRODUCTION[o] ?? COMPOSANTES_PRODUCTION.vingt).reduce((s, [k, v]) => s + Math.max(0, v - (deja[k] ?? 0)), 0);
}
const finance = (o) => o === 'vingt_finance';
/** Points de PIB gagnés par l'industrie (rendements décroissants ; la moitié financée par des niches supprimées porte moins). */
export const gainProduction = (e, o, age) => 2 * sature(baisseNetteProduction(e, o), 16) * rampe(age - 4, 40) * (finance(o) ? 0.8 : 1);

function effetsProduction(e, o, age) {
  const net = baisseNetteProduction(e, o);
  const r = rampe(age, o === 'cvae_c3s' ? 4 : 12);
  const g = gainProduction(e, o, age);
  return {
    // Suppression de niches fiscales des entreprises : la moitié de la baisse est financée
    recettes: { fixe: -net * r * prix(e) * (finance(o) ? 0.5 : 1) },
    ...effetsIndustriels(g),
    potentielBonus: 0.005 * net * r * (finance(o) ? 0.8 : 1) + 0.015 * g,
  };
}

// ======================================================================
// 3. CHARGES SOCIALES SUR LES SALAIRES
// ======================================================================
const CHARGES = {
  competitivite: { cout: 12, montee: 4 },
  smic: { cout: 10, montee: 4 },
  salariales: { cout: 15, montee: 2 },
};
const gainCharges = (o, age) => (o === 'competitivite' ? 0.2 * rampe(age - 4, 32) : 0);

function effetsCharges(e, o, age) {
  const c = CHARGES[o] ?? CHARGES.competitivite;
  const cout = c.cout * rampe(age, c.montee) * prix(e);
  if (o === 'smic') {
    // Emploi peu qualifié : l'effet le mieux établi, mais décroissant (75 Md€ d'allègements déjà en place)
    return { recettes: { cotisations: -cout }, chomageStructurel: -0.22 * rampe(age, 12), potentielBonus: 0.01 };
  }
  if (o === 'salariales') {
    // Salaire net : + 2 % du brut, soit environ 2,5 % du net (€ par mois)
    const r = rampe(age, c.montee);
    const menages = Object.fromEntries([['smic', 36], ['couple', 108], ['jeune', 42]].map(([id, m]) => [id, [{ montant: m * r * prix(e), texte: 'Cotisations salariales en baisse' }]]));
    return { recettes: { cotisations: -cout }, offreTravail: 0.05 * r, menages };
  }
  // Compétitivité : salaires de l'industrie et des exportateurs ; effets faibles et lents sur les exportations
  const ex = 0.3 * rampe(age - 2, 16);
  const g = gainCharges(o, age);
  return {
    recettes: { cotisations: -cout },
    exportations: ex,
    chocDemande: demandeExport(e, ex / 100 * exportations(e)),
    chocPrix: age === 0 ? -0.05 : 0,
    chomageStructurel: -0.06 * rampe(age, 12) - 0.08 * g,
    potentielBonus: 0.02 + 0.015 * g,
    souverainete: 1.2 * g,
    emissionsEvitees: -3 * g,
  };
}

// ======================================================================
// 4. BANQUE PUBLIQUE D'EXPORTATION
// ======================================================================
/** Entreprises exportatrices résidentes en 2025 (Douanes) ; garanties publiques promises en 2025 (Trésor). */
export const EXPORT_DEPART = { entreprises: 124200, garanties: 30 };
const BANQUE = {
  // Capital de 10 Md€ apporté en deux ans ; fonctionnement ; pertes attendues sur les prêts ; effet maximal sur les exportations (%)
  banque: { capital: 10, ansCapital: 2, fonctionnement: 0.15, pertes: 0.1, gain: 1, delai: 2, montee: 20, levier: 8 },
  renforcer: { capital: 0, ansCapital: 0, fonctionnement: 0.4, pertes: 0, gain: 0.4, delai: 1, montee: 12, levier: 0 },
  europeenne: { capital: 3, ansCapital: 3, fonctionnement: 0.05, pertes: 0.05, gain: 0.6, delai: 6, montee: 20, levier: 8, debutCapital: 4 },
};
const banque = (o) => BANQUE[o] ?? BANQUE.banque;
export const gainExportBanque = (o, age) => banque(o).gain * rampe(age - banque(o).delai, banque(o).montee);

/** Capital versé ce trimestre (Md€ aux prix de départ) : un actif financier (la dette augmente, pas le déficit). */
export function apportBanque(o, age) {
  const b = banque(o);
  const debut = b.debutCapital ?? 0;
  return b.capital > 0 && age >= debut && age < debut + 4 * b.ansCapital ? b.capital / (4 * b.ansCapital) : 0;
}

function effetsBanque(e, o, age, a) {
  const b = banque(o);
  const apport = apportBanque(o, age);
  const prudente = a?.pilotage?.prudente;
  const choc = chocTemporaire(e, a);
  const ex = gainExportBanque(o, age) * (o === 'europeenne' && a?.pilotage?.refus ? 0 : 1) * (prudente ? 0.85 : 1) + (choc?.exportations ?? 0);
  return {
    cessions: -apport * prix(e),
    depenses: { economieFinances: (b.fonctionnement + (age >= 8 ? b.pertes * (prudente ? 0.5 : 1) : 0)) * prix(e) },
    exportations: ex,
    chocDemande: demandeExport(e, ex / 100 * exportations(e)),
    influence: 0.3 * rampe(age, 8),
    souverainete: 0.3 * rampe(age, 8),
  };
}

// ======================================================================
// 5. EXPORTATIONS PAR FILIÈRE
// ======================================================================
/**
 * Six filières. Repères : aéronautique et spatial, 68 Md€ d'exportations et
 * un excédent record de 32,6 Md€ en 2025 (Trésor) ; armement, 21,2 Md€ de
 * prises de commandes en 2025 (rapport au Parlement 2026) ; parfums et
 * cosmétiques, 22,4 Md€ d'exportations (FEBEA) ; vins et spiritueux,
 * 14,3 Md€ (FEVS) ; agroalimentaire : excédent quasi nul en 2025 (+5,1 Md€
 * en 2024, Insee). Gain : hausse maximale des exportations totales de biens
 * (en %), au bout de la montée en charge (hypothèses de jeu, limitées par
 * les capacités de production).
 */
export const FILIERES_EXPORT = {
  armement: { nom: 'Armement', icone: '🛡️', gain: 0.45, delai: 4, montee: 24, cout: 0.5, poste: 'defense', leviers: 'Contrats d\'État à État, cadences des usines et stocks (économie de guerre), formation des clients', limite: 'capacités de production, contrôle des exportations et respect des droits humains' },
  aeronautique: { nom: 'Aéronautique et spatial', icone: '✈️', gain: 0.4, delai: 4, montee: 20, cout: 0.3, poste: 'economieFinances', leviers: 'Sous-traitants (fonderies, moteurs, composites), recrutement et formation, prêts aux compagnies clientes', limite: 'chaîne d\'approvisionnement : les carnets de commandes d\'Airbus sont pleins pour dix ans' },
  nucleaire: { nom: 'Nucléaire civil', icone: '⚛️', gain: 0.2, delai: 8, montee: 32, cout: 0.2, poste: 'ecologieEnergie', leviers: 'Offres d\'EPR et de petits réacteurs, combustible, services ; financement des projets', limite: 'chantiers longs, concurrence coréenne et américaine (la République tchèque a préféré la Corée du Sud à EDF en 2024)' },
  luxe: { nom: 'Luxe, parfums et cosmétiques', icone: '💎', gain: 0.3, delai: 2, montee: 12, cout: 0.15, poste: 'economieFinances', leviers: 'Lutte contre la contrefaçon, défense commerciale face aux droits de douane, nouveaux marchés (Inde, Golfe)', limite: 'droits de douane américains et chinois (cognac, cosmétiques)' },
  agroalimentaire: { nom: 'Agroalimentaire, vins et spiritueux', icone: '🍷', gain: 0.3, delai: 2, montee: 16, cout: 0.25, poste: 'agriculture', leviers: 'Certifications sanitaires, promotion des appellations, fonds de soutien aux PME exportatrices', limite: 'importations en forte hausse, droits de douane sur les vins et spiritueux' },
  technologies: { nom: 'Technologies et numérique', icone: '💻', gain: 0.25, delai: 4, montee: 20, cout: 0.2, poste: 'economieFinances', leviers: 'Jeunes pousses à l\'export, cybersécurité, logiciels industriels, composants', limite: 'taille des entreprises françaises face aux géants américains et chinois' },
};
const FILIERES_OPTION = {
  six: Object.keys(FILIERES_EXPORT),
  souverainete: ['armement', 'aeronautique', 'nucleaire'],
  savoir_faire: ['luxe', 'agroalimentaire', 'technologies'],
};
export const filieresExport = (o) => FILIERES_OPTION[o] ?? FILIERES_OPTION.six;
/** Gain d'exportations (en %) par filière à l'âge donné. */
export function gainsFilieres(o, age) {
  return Object.fromEntries(filieresExport(o).map((id) => { const f = FILIERES_EXPORT[id]; return [id, f.gain * rampe(age - f.delai, f.montee)]; }));
}

function effetsFilieres(e, o, age, a) {
  const gains = gainsFilieres(o, age);
  const choc = chocTemporaire(e, a);
  const ex = Object.values(gains).reduce((s, v) => s + v, 0) + (choc?.exportations ?? 0);
  const depenses = {};
  for (const id of filieresExport(o)) depenses[FILIERES_EXPORT[id].poste] = (depenses[FILIERES_EXPORT[id].poste] ?? 0) + FILIERES_EXPORT[id].cout * rampe(age, 4) * prix(e);
  return {
    depenses,
    exportations: ex,
    chocDemande: demandeExport(e, ex / 100 * exportations(e)),
    influence: (o === 'savoir_faire' ? 0.4 : 0.8) * rampe(age, 8),
    souverainete: o === 'savoir_faire' ? 0 : 1 * rampe(age, 12),
    potentielBonus: 0.005,
  };
}

// ======================================================================
// 6. PARTENARIATS INDUSTRIELS AVEC LES PAYS ÉMERGENTS
// ======================================================================
const PARTENARIATS = {
  inde: { gain: 0.5, montee: 24, industrie: -0.03, cout: 0.2, influence: 1, relations: { inde: 8, chine: -1 } },
  cinq: { gain: 0.9, montee: 28, industrie: -0.05, cout: 0.4, influence: 1.5, relations: { inde: 5, mercosur: 4, afrique: 3, golfe: 1, chine: -2 } },
  afrique_mediterranee: { gain: 0.4, montee: 20, industrie: -0.05, cout: 0.3, influence: 1, relations: { afrique: 6 }, resilience: true },
};
const partenariat = (o) => PARTENARIATS[o] ?? PARTENARIATS.cinq;
/** Une partie de l'assemblage part chez les partenaires : léger recul de l'industrie en France (points de PIB). */
const gainPartenariats = (o, age) => partenariat(o).industrie * rampe(age - 4, 24);

function effetsPartenariats(e, o, age, a) {
  const p = partenariat(o);
  const choc = chocTemporaire(e, a);
  const ex = p.gain * rampe(age - 4, p.montee) * (a?.pilotage?.protege ? 0.8 : 1) + (choc?.exportations ?? 0);
  return {
    depenses: { affairesEtrangeres: p.cout * rampe(age, 4) * prix(e) },
    exportations: ex,
    chocDemande: demandeExport(e, ex / 100 * exportations(e)),
    influence: p.influence * rampe(age, 8),
    // Colocalisation : des approvisionnements plus proches et plus sûrs qu'en Asie
    souverainete: p.resilience ? 1 * rampe(age, 12) : 0,
  };
}

// ======================================================================
// 7. DÉLAIS ADMINISTRATIFS
// ======================================================================
/**
 * Accélération des projets (part de capacité de dépense en plus pour les
 * plans d'investissement), gain pour l'industrie (implantations plus
 * rapides) et coût (instructeurs, juges), hypothèses de jeu.
 */
const DELAIS = {
  six_mois: { acceleration: 0.1, gain: 0.1, cout: 0.15 },
  silence_accord: { acceleration: 0.15, gain: 0.12, cout: 0.05 },
  contentieux: { acceleration: 0.15, gain: 0.15, cout: 0.25 },
};
const delais = (o) => DELAIS[o] ?? DELAIS.six_mois;
const gainDelais = (o, age) => delais(o).gain * rampe(age - 2, 24);

function effetsDelais(e, o, age) {
  const d = delais(o);
  return {
    depenses: { interieurJustice: (o === 'contentieux' ? 0.12 : 0) * prix(e), economieFinances: (d.cout - (o === 'contentieux' ? 0.12 : 0)) * prix(e) },
    ...effetsIndustriels(gainDelais(o, age)),
    potentielBonus: 0.01 * rampe(age, 8) + 0.015 * gainDelais(o, age),
  };
}

/** Accélération des projets d'investissement (plans) : lue par le moteur des plans. */
export function accelerationProjets(e) {
  return enVigueur(e, 'delais_investissements') ? e.accelerationProjets ?? 0 : 0;
}

// ======================================================================
// 8. MATHÉMATIQUES, SCIENCES ET INFORMATIQUE
// ======================================================================
/** Coût annuel (Md€) et points gagnés au score TIMSS des élèves de 4e au bout de dix ans (hypothèses de jeu). */
const MATHS = {
  plan_maths: { cout: 1.2, points: 15 },
  professeurs: { cout: 0.8, points: 8 },
  complet: { cout: 2.3, points: 22 },
};
const maths = (o) => MATHS[o] ?? MATHS.complet;
/** Points gagnés : les effets apparaissent après un an et montent sur dix ans, au fil des cohortes. */
export const pointsMaths = (o, age) => maths(o).points * rampe(age - 4, 40);

function effetsMaths(e, o, age, a) {
  // Dans la limite commune avec le plan « métiers de demain » : pas de double comptage des progrès
  const pts = Math.min(pointsMaths(o, age) * (a?.pilotage?.facteur ?? 1), Math.max(0, PLAFOND_MATHS - pointsMathsDuPlan(e)));
  return {
    depenses: { education: maths(o).cout * rampe(age, 4) * prix(e) },
    // Les élèves mieux formés entrent dans la vie active des années plus tard : effet de très long terme
    potentielBonus: 0.002 * pts * rampe(age - 16, 40),
  };
}

// ======================================================================
// 9. FORMATIONS D'INGÉNIEURS
// ======================================================================
/** Coût annuel (Md€), locaux à construire (Md€ sur cinq ans), diplômés en plus par an à terme, délai et montée en charge (trimestres). */
const INGENIEURS = {
  plus_10000: { cout: 0.6, locaux: 1.5, diplomes: 10000, delai: 8, montee: 24 },
  montaigne: { cout: 1, locaux: 3, diplomes: 15000, delai: 8, montee: 28 },
  apprentissage: { cout: 0.4, locaux: 0.3, diplomes: 10000, delai: 4, montee: 20 },
};
const ingenieurs = (o) => INGENIEURS[o] ?? INGENIEURS.plus_10000;
/** Ingénieurs diplômés en plus chaque année : il faut d'abord ouvrir les places, puis attendre la fin du cycle. */
export const diplomesEnPlus = (o, age) => ingenieurs(o).diplomes * rampe(age - ingenieurs(o).delai, ingenieurs(o).montee);

function effetsIngenieurs(e, o, age, a) {
  const c = ingenieurs(o);
  // Dans la limite commune avec le plan « métiers de demain » (vivier de bacheliers scientifiques)
  const d = Math.min(diplomesEnPlus(o, age) * (a?.pilotage?.facteur ?? 1), Math.max(0, PLAFOND_INGENIEURS * INGENIEURS_DEPART - ingenieursDuPlan(e)));
  return {
    depenses: { recherche: (c.cout * rampe(age, 8) + (age < 20 ? c.locaux / 5 : 0)) * prix(e) },
    potentielBonus: 0.012 * d / 10000,
    chomageStructurel: -0.01 * d / 10000,
  };
}

/** Met à jour les compétences acquises (elles restent acquises si la réforme est abrogée). */
function memoriserCompetences(e, cle, valeur) {
  e.competences ??= {};
  e.competences[cle] = Math.max(e.competences[cle] ?? 0, valeur);
}

// ======================================================================
// 10. PROLONGATION DES RÉACTEURS
// ======================================================================
/**
 * Effets dans la durée de jeu (hypothèses) : la prolongation au-delà de
 * 60 ans ne change la production qu'après 2037 ; elle donne en revanche de la
 * visibilité aux contrats d'électricité de long terme avec l'industrie. Le
 * programme de disponibilité vise environ 400 TWh vers 2030 : une trentaine
 * de TWh de plus, que le bilan électrique du jeu place lui-même (exportations
 * tant que les interconnexions le permettent, gaz évité, sinon production
 * modulée) : il n'y a donc plus de solde forfaitaire pour cette option.
 */
const PROLONGATION = {
  soixante: { solde: 0, industrie: 0.05, recherche: 0, souverainete: 1, investissement: 0 },
  quatre_vingts: { solde: 0.3, industrie: 0.1, recherche: 0.1, souverainete: 1.5, investissement: 0 },
  production_400: { solde: 0, industrie: 0.15, recherche: 0.05, souverainete: 2, investissement: 1.5 },
};
const prolongation = (o) => PROLONGATION[o] ?? PROLONGATION.soixante;
const gainProlongation = (e, o, age, a) => prolongation(o).industrie * rampe(age - 4, 24) * (a?.pilotage?.avis === 'reserve' ? 0.5 : 1);

function effetsProlongation(e, o, age, a) {
  const c = prolongation(o);
  const choc = chocTemporaire(e, a);
  const g = gainProlongation(e, o, age, a);
  const solde = c.solde * rampe(age - 4, 16) * (a?.pilotage?.avis === 'reserve' ? 0.6 : 1);
  return {
    depenses: { recherche: c.recherche * prix(e) },
    soldeEnergie: solde + (choc?.soldeEnergie ?? 0),
    // Investissements d'EDF (maintenance, hausse de puissance) : financés par ses recettes, pas par le budget
    chocDemande: 0.2 * 0.8 * c.investissement * rampe(age, 4) / e.macro.pibNominal * 100 + (choc?.chocDemande ?? 0),
    chocPrix: o === 'production_400' && age === 8 ? -0.03 : 0,
    emissionsEvitees: o === 'production_400' ? 1 * rampe(age - 4, 16) : 0,
    ...effetsIndustriels(g),
    souverainete: c.souverainete * rampe(age, 8) + 1.2 * g,
  };
}

// ======================================================================
// 11. PUISSANCE NUCLÉAIRE : 100 MD€ (plan pluriannuel)
// ======================================================================
/** Axes du plan ; « financier » : prêts et capital apportés à EDF et Orano (la dette augmente, pas le déficit). */
export const AXES_NUCLEAIRE = [
  { id: 'reacteurs', nom: 'Huit EPR2 de plus, au-delà des six prévus (prêts et capital apportés à EDF)', part: 0.35, postes: {}, depreciation: 0.01, financier: true },
  { id: 'parc', nom: 'Parc existant : disponibilité, hausse de puissance, prolongation', part: 0.15, postes: { ecologieEnergie: 1 }, depreciation: 0.04 },
  { id: 'smr', nom: 'Petits réacteurs modulaires (SMR) et quatrième génération', part: 0.15, postes: { recherche: 1 }, depreciation: 0.04 },
  { id: 'cycle', nom: 'Combustible : uranium, enrichissement, recyclage (Orano)', part: 0.15, postes: {}, depreciation: 0.02, financier: true },
  { id: 'competences', nom: 'Compétences et sous-traitants : soudeurs, forges, ingénieurs', part: 0.12, postes: { travailEmploi: 0.5, recherche: 0.5 }, depreciation: 0.06 },
  { id: 'export', nom: 'Offres à l\'export : financement et garanties des projets à l\'étranger', part: 0.08, postes: { economieFinances: 1 }, depreciation: 0.08 },
];
const AXE_DISSUASION = { id: 'dissuasion', nom: 'Dissuasion : sous-marins de troisième génération, missiles, simulation', part: 0.3, postes: { defense: 1 }, depreciation: 0.03 };
/** Configuration du plan selon l'option (déclaration de fonction : utilisable partout sans ordre d'import). */
export function configNucleaire(o) {
  const militaire = o === 'civil_militaire';
  return {
    nom: 'Puissance nucléaire', annees: 10,
    axes: militaire ? [...AXES_NUCLEAIRE.map((a) => ({ ...a, part: a.part * 0.7 })), AXE_DISSUASION] : AXES_NUCLEAIRE,
    // La filière doit recruter et former : montée en charge sur trois ans, puis rattrapage (hypothèse de jeu)
    rampe: [0.4, 0.7, 0.9, 1.1, 1.2],
    enveloppe: 100, publique: o === 'partage' ? 50 : 100, privee: o === 'partage' ? 50 : 0,
  };
}
/** Réacteurs supplémentaires en service grâce au plan (sauf si la réforme EPR2 en prévoit déjà quatorze). */
export function reacteursDuPlan(e) {
  const p = etatPlan(e, 'puissance_nucleaire');
  if (!p || entree(e, 'nucleaire_epr2')?.option === 'quatorze') return 0;
  const an = e.trimestre.annee;
  return Math.max(0, Math.min(8, (an - 2040) / 1.2)) * Math.min(1, (p.stocks.reacteurs ?? 0) / 25);
}

function effetsNucleaire(e, o, age, a) {
  const p = etatPlan(e, 'puissance_nucleaire');
  if (!p) return {};
  const choc = chocTemporaire(e, a);
  const cfg = configNucleaire(o);
  const s = p.stocks;
  const partFinanciere = cfg.axes.filter((x) => x.financier).reduce((t, x) => t + x.part, 0);
  const financier = p.executeTrimestre * partFinanciere; // Md€ prêtés ou apportés ce trimestre
  const n = reacteursDuPlan(e);
  const dissuasion = s.dissuasion ? sature(s.dissuasion, 20) : 0;
  return {
    depenses: depensesPlan(e, 'puissance_nucleaire', cfg),
    cessions: -financier,
    // Chantiers financés par les prêts et par EDF, Orano, la Banque européenne d'investissement : de l'investissement (20 % importé)
    chocDemande: 0.2 * 0.8 * (4 * financier + 4 * p.priveTrimestre) / e.macro.pibNominal * 100,
    // Parc existant plus disponible et réacteurs du plan : leur électricité passe par le bilan électrique du jeu
    // (exportations dans la limite des interconnexions, gaz évité) ; reste ici l'uranium économisé par le cycle
    soldeEnergie: 0.3 * sature(s.cycle ?? 0, 12),
    exportations: 0.3 * sature(s.export ?? 0, 5) + 0.15 * sature(s.smr ?? 0, 15) + (choc?.exportations ?? 0),
    potentielBonus: 0.01 * sature(s.smr ?? 0, 10) + 0.005 * sature(s.competences ?? 0, 8),
    chomageStructurel: -0.03 * sature(s.competences ?? 0, 8),
    souverainete: 2 * sature((s.cycle ?? 0) + (s.reacteurs ?? 0) / 3, 15) + 0.4 * n + dissuasion,
    emissionsEvitees: 1 * sature(s.parc ?? 0, 10) + 2 * n,
    influence: 0.5 * rampe(age, 8) + 1.5 * dissuasion,
  };
}

// ======================================================================
// 12. STOCKAGE DE L'ÉNERGIE
// ======================================================================
/** Batteries en 1 à 2 ans ; STEP en 6 à 10 ans (hypothèses de jeu). Solde : Md€ par an de gaz évité et d'électricité exportée aux heures chères. */
const STOCKAGE = {
  batteries: [{ solde: 1, delai: 2, montee: 16, emissions: 1.5 }],
  step: [{ solde: 0.6, delai: 24, montee: 16, emissions: 1 }],
  complet: [{ solde: 1, delai: 2, montee: 16, emissions: 1.5 }, { solde: 0.6, delai: 24, montee: 16, emissions: 1 }, { solde: 0.3, delai: 4, montee: 16, emissions: 0.5 }],
};
const COUT_STOCKAGE = { batteries: 0.5, step: 0.25, complet: 1.2 };

function effetsStockage(e, o, age, a) {
  const briques = STOCKAGE[o] ?? STOCKAGE.batteries;
  // Après un incendie : normes renforcées (plus cher) ou moratoire sur les nouveaux sites de batteries (première brique)
  const p = a?.pilotage ?? {};
  const facteur = (i) => (i === 0 && o !== 'step' ? (p.moratoire ? 0.5 : 1) : 1);
  const solde = briques.reduce((t, b, i) => t + b.solde * rampe(age - b.delai, b.montee) * facteur(i), 0);
  const emissions = briques.reduce((t, b, i) => t + b.emissions * rampe(age - b.delai, b.montee) * facteur(i), 0);
  const batteries = o !== 'step';
  return {
    depenses: { ecologieEnergie: (COUT_STOCKAGE[o] ?? 0.5) * rampe(age, 4) * prix(e) * (p.normes ? 1.1 : 1) * (p.moratoire ? 0.8 : 1) },
    soldeEnergie: solde,
    // Les cellules de batteries sont surtout fabriquées en Chine
    importations: batteries ? 0.1 * rampe(age, 12) * (age < 24 ? 1 : 0.5) : 0,
    emissionsEvitees: emissions,
    chocPrix: batteries && age === 6 ? -0.02 : 0,
    souverainete: o === 'batteries' ? 0 : 1 * rampe(age, 12),
  };
}

// ======================================================================
// LIENS AVEC LE MOTEUR
// ======================================================================
/**
 * Points de PIB gagnés par l'industrie grâce aux réformes de ce fichier
 * (zones, impôts de production, charges, délais, prolongation, partenariats) :
 * ajoutés à la réindustrialisation dans le poids de l'industrie et le commerce extérieur.
 */
export function gainIndustrieCompetitivite(e) {
  if (e.pays !== 'france') return 0;
  let g = 0;
  const z = enVigueur(e, 'zones_industrielles_strategiques');
  if (z) g += gainZonesEffectif(e, z, ageDe(e, z));
  const p = enVigueur(e, 'baisse_impots_production');
  if (p) g += gainProduction(e, p.option, ageDe(e, p));
  const c = enVigueur(e, 'baisse_charges_salaires');
  if (c) g += gainCharges(c.option, ageDe(e, c));
  const d = enVigueur(e, 'delais_investissements');
  if (d) g += gainDelais(d.option, ageDe(e, d));
  const n = enVigueur(e, 'prolongation_nucleaire');
  if (n) g += gainProlongation(e, n.option, ageDe(e, n), n);
  const m = enVigueur(e, 'partenariats_emergents');
  if (m) g += gainPartenariats(m.option, ageDe(e, m));
  return g;
}

/** Plans pluriannuels de ce fichier (pour le tableau des plans). */
export const CONFIGS_PLANS_COMPETITIVITE = { puissance_nucleaire: configNucleaire };

// ======================================================================
// SOURCES COMMUNES
// ======================================================================
const S = {
  tresor2026: { texte: 'Trésor : rapport 2026 sur le commerce extérieur de la France (déficit de 69,2 Md€ en 2025, excédent aéronautique record de 32,6 Md€)', url: 'https://www.tresor.economie.gouv.fr/Articles/2026/02/06/rapport-2026-sur-le-commerce-exterieur-de-la-france' },
  douanes2025: { texte: 'Douanes : résultats du commerce extérieur pour l\'année 2025', url: 'https://www.douane.gouv.fr/actualites/resultats-du-commerce-exterieur-de-la-france-pour-le-mois-de-decembre-et-pour-lannee' },
  operateurs: { texte: 'Douanes : les opérateurs du commerce extérieur en 2025 (124 200 exportateurs résidents)', url: 'https://lekiosque.finances.gouv.fr/fichiers/etudes/thematiques/A2025_operateurs.pdf' },
  montaigne: { texte: 'Institut Montaigne : baromètre européen des impôts de production 2026 (3,57 % du PIB en 2024)', url: 'https://institutmontaigne.org/communiques-de-presse/barometre-europeen-des-impots-de-production-2026' },
  dgfip: { texte: 'DGFiP : les impôts de production en 2023', url: 'https://www.impots.gouv.fr/dgfip-statistiques-les-impots-de-production-en-2023-une-nouvelle-baisse-de-leur-poids-dans' },
  industrieVerte: { texte: 'Vie publique : loi « industrie verte » du 23 octobre 2023', url: 'https://www.vie-publique.fr/loi/289323-loi-industrie-verte-du-23-octobre-2023' },
  aidesEtat: { texte: 'EUR-Lex : traité sur le fonctionnement de l\'Union européenne, article 107 (aides d\'État)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:12016E107' },
  charte: { texte: 'Conseil constitutionnel : la Charte de l\'environnement (article 7, participation du public)', url: 'https://www.conseil-constitutionnel.fr/le-bloc-de-constitutionnalite/charte-de-l-environnement-de-2004' },
};

// ======================================================================
// CATALOGUE
// ======================================================================
export const REFORMES_COMPETITIVITE = [
  {
    id: 'zones_industrielles_strategiques',
    nom: 'Fiscalité avantageuse pour les zones industrielles stratégiques',
    categorie: 'competitivite', pays: FR, vehicule: 'PLF',
    resume: 'Une vingtaine de zones (grands ports, bassins industriels, sites « clés en main ») où les nouvelles usines paient moins d\'impôts, avec des terrains prêts et un raccordement électrique prioritaire.',
    pedagogie: 'Beaucoup de pays attirent les usines avec des zones à fiscalité réduite : zones économiques spéciales en Pologne (exonération d\'impôt sur les sociétés dans la limite des aides régionales autorisées par l\'Union), en Chine depuis 1980, au Maroc. En France, la loi « industrie verte » (2023) a créé un crédit d\'impôt pour les industries vertes et réduit les délais d\'implantation ; les grands projets se concentrent autour de Dunkerque, Fos-sur-Mer ou Le Havre. Trois limites. Le droit européen plafonne les aides selon la richesse des régions (aides à finalité régionale). Une partie des usines se serait installée de toute façon, ou quitte simplement une autre région française (effet de déplacement). Et les industriels citent d\'abord le foncier, l\'électricité, les délais et la main-d\'œuvre, avant l\'impôt : c\'est pourquoi l\'option « clés en main » vise ces freins plutôt que la fiscalité.',
    pour: ['Attirer des usines dans des sites déjà équipés (ports, réseaux, énergie)', 'Un signal clair face aux aides américaines et asiatiques', 'Des emplois industriels dans des bassins en reconversion'],
    contre: ['Effets d\'aubaine et déplacement d\'usines entre régions françaises', 'Plafonds européens des aides régionales', 'Coût croissant à mesure que les usines deviennent rentables'],
    exemples: ['Pologne : zones économiques spéciales depuis 1994, devenues en 2018 une « zone d\'investissement » couvrant tout le pays', 'Chine : zones économiques spéciales (Shenzhen, 1980)', 'France : zones franches urbaines (1996) pour les quartiers en difficulté'],
    sources: [
      S.industrieVerte,
      { texte: 'PAIH : la zone d\'investissement polonaise (exonérations d\'impôt sur les sociétés)', url: 'https://www.paih.gov.pl/en/polish-investment-zone' },
      { texte: 'EUR-Lex : règlement général d\'exemption par catégorie (aides à finalité régionale)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32014R0651' },
      S.aidesEtat,
    ],
    options: [
      { id: 'zones_franches', nom: 'Zones franches : dix ans sans impôt sur les sociétés ni impôts locaux pour les nouvelles usines', description: 'Une vingtaine de zones. Coût croissant, jusqu\'à 3,5 Md€ par an après six ans : les bénéfices des nouvelles usines arrivent des années après leur ouverture. À caler sur les plafonds européens d\'aides régionales.' },
      { id: 'credit_impot', nom: 'Crédit d\'impôt de 30 % sur les investissements industriels dans ces zones', description: 'L\'aide va à l\'investissement, pas aux bénéfices : plus rapide, moins d\'aubaine. Environ 2 Md€ par an.' },
      { id: 'cles_en_main', nom: 'Zones « clés en main » : terrains prêts, raccordement prioritaire, impôts locaux réduits de moitié', description: 'Environ 1 Md€ par an de dépollution, de réseaux et de voirie, 0,3 Md€ d\'impôts locaux compensés aux collectivités. Lève les freins que les industriels citent en premier.' },
    ],
    delai: 2,
    effets: (e, o, age, a) => effetsZones(e, o, age, a),
    note(e, a) {
      const age = ageDe(e, a);
      return `coût ${arrondi(coutZones(a.option, age) * ajustementZones(a).cout, 1)} Md€ par an · industrie +${arrondi(gainZonesEffectif(e, a, age), 2)} point de PIB`;
    },
    reaction: (e, o) => ({
      zones_franches: { chocs: { entrepreneurs: 4, salaries: 1 }, credibilite: -0.04 },
      credit_impot: { chocs: { entrepreneurs: 3, salaries: 1 }, credibilite: -0.02 },
      cles_en_main: { chocs: { entrepreneurs: 2, salaries: 1, agriculteurs: -1 }, credibilite: -0.01 },
    }[o] ?? {}),
    axes: { marche: 0.5, fiscal: -0.4, rigueur: -0.2 },
    axesParOption: { cles_en_main: { marche: 0.2, fiscal: -0.1, rigueur: -0.2 } },
    positionsGroupesParOption: {
      zones_franches: { EPR: 0.5, DEM: 0.4, HOR: 0.6, DR: 0.7, UDR: 0.7, RN: 0.5, LIOT: 0.4, SOC: -0.3, ECOS: -0.5, LFI: -0.8, GDR: -0.6 },
      credit_impot: { EPR: 0.6, DEM: 0.5, HOR: 0.6, DR: 0.6, UDR: 0.5, RN: 0.4, LIOT: 0.4, SOC: 0, ECOS: -0.2, LFI: -0.6, GDR: -0.4 },
      cles_en_main: { EPR: 0.6, DEM: 0.6, HOR: 0.5, DR: 0.5, UDR: 0.4, RN: 0.5, LIOT: 0.5, SOC: 0.3, ECOS: 0, LFI: -0.2, GDR: 0.1 },
    },
    chiffrage: 'Hypothèses de jeu : zones franches jusqu\'à 3,5 Md€ par an (70 % d\'impôt sur les sociétés, 30 % d\'impôts locaux compensés), crédit d\'impôt 2 Md€, zones clés en main 1,3 Md€ ; gain pour l\'industrie de 0,25 à 0,5 point de PIB en sept à neuf ans, net des effets d\'aubaine et des déplacements entre régions (moitié moins pour les sites clés en main si le plan « industrie » finance déjà du foncier industriel).',
    fiche: [
      ['Coût initial', 'Faible : désigner les zones, préparer les terrains (option clés en main : chantiers dès la première année).'],
      ['Coût annuel', 'De 1,3 à 3,5 Md€ par an selon l\'option ; le coût des zones franches monte avec les bénéfices des usines installées.'],
      ['Financement', 'Aucun prévu : la mesure creuse le déficit ; les impôts locaux exonérés sont compensés aux collectivités par l\'État.'],
      ['Déficit et dette', 'Plus 0,05 à 0,12 point de PIB de déficit par an, en partie compensé à long terme par les impôts des salariés et des fournisseurs.'],
      ['PIB et croissance', 'L\'industrie gagne 0,25 à 0,5 point de PIB en sept à neuf ans ; plus d\'exportations, moins d\'importations.'],
      ['Emploi', 'Environ 70 000 à 140 000 emplois industriels à terme, dont une partie aurait existé ailleurs en France.'],
      ['Court, moyen, long terme', 'Court terme : annonces, premiers chantiers. Moyen terme : usines en service, exportations. Long terme : des bassins industriels spécialisés, si l\'électricité et la main-d\'œuvre suivent.'],
      ['Réactions', 'Industriels et élus des zones favorables ; élus des autres territoires inquiets ; gauche critique sur les cadeaux fiscaux ; Commission européenne vigilante.'],
      ['Risques', 'Aubaine, « chasse aux primes » d\'entreprises qui partent à la fin de l\'exonération, contentieux européen, concurrence entre territoires.'],
    ],
  },

  {
    id: 'baisse_impots_production',
    nom: 'Baisse significative des impôts de production',
    categorie: 'competitivite', pays: FR, vehicule: 'PLF',
    resume: 'Les impôts payés avant tout bénéfice (CVAE, CFE, C3S, taxes foncières, versement mobilité…) pèsent 3,57 % du PIB en France en 2024, l\'un des niveaux les plus élevés d\'Europe. Les baisser de 9 à 20 Md€.',
    pedagogie: 'Un impôt de production frappe le chiffre d\'affaires, la valeur ajoutée, la masse salariale ou les bâtiments, que l\'entreprise gagne de l\'argent ou non. Il pèse surtout sur l\'industrie, qui a besoin de terrains, de bâtiments et de machines pour des marges souvent faibles, et il se répercute sur le prix des produits exportés. La France a baissé ces impôts de 10 Md€ par an en 2021 (plan de relance), puis supprimé une partie de la CVAE, dont la disparition complète a été repoussée à 2030 faute de moyens. L\'obstacle est budgétaire : 20 Md€, c\'est 0,7 point de PIB à trouver ailleurs, et une partie de ces impôts finance les collectivités (CFE, taxe foncière, versement mobilité) ou la Sécurité sociale (C3S). Si vous avez déjà voté la suppression de la CVAE, de la C3S ou de la CFE par une autre réforme, le jeu ne compte pas deux fois la même baisse.',
    pour: ['Compétitivité de l\'industrie et des exportations', 'Attractivité pour les usines, souvent installées dans des territoires fragiles', 'Rapproche la France de ses voisins'],
    contre: ['Coût de 9 à 20 Md€ par an, sans financement prévu (sauf l\'option financée)', 'Ressources des collectivités et de la Sécurité sociale à compenser', 'Profite aussi aux entreprises non exposées à la concurrence internationale'],
    exemples: ['France : baisse de 10 Md€ par an en 2021 (CVAE divisée par deux, impôts locaux des sites industriels réduits de moitié)', 'Allemagne : ni C3S ni CVAE ; l\'impôt local sur les entreprises porte sur les bénéfices'],
    sources: [
      S.montaigne, S.dgfip,
      { texte: 'FIPECO : la suppression de la CVAE (environ 4,5 Md€ par an)', url: 'https://www.fipeco.fr/commentaire/La%20suppression%20de%20la%20cotisation%20sur%20la%20valeur%20ajout%C3%A9e' },
      { texte: 'Légifiscal : budget 2026, pas de nouvelle baisse de la CVAE', url: 'https://www.legifiscal.fr/actualites-fiscales/4401-plf-2026-49-3-baisse-cvae-2026.html' },
    ],
    options: [
      { id: 'cvae_c3s', nom: 'Supprimer dès 2027 la CVAE et la C3S (environ 9 Md€)', description: 'Les deux impôts assis sur la valeur ajoutée et le chiffre d\'affaires, les plus pénalisants pour l\'industrie.' },
      { id: 'vingt', nom: 'Baisser de 20 Md€ en trois ans', description: 'CVAE et C3S supprimées, CFE et taxes foncières des sites industriels divisées par deux, baisse du versement mobilité et de petites taxes sectorielles. Environ 0,7 point de PIB.' },
      { id: 'vingt_finance', nom: 'Baisser de 20 Md€, financés pour moitié par la suppression de niches fiscales des entreprises', description: 'Même baisse ; 10 Md€ repris en supprimant des taux réduits et des exonérations sectorielles jugés peu efficaces. Moins coûteux, un peu moins efficace.' },
    ],
    delai: 2,
    effets: (e, o, age) => effetsProduction(e, o, age),
    note(e, a) {
      const net = baisseNetteProduction(e, a.option);
      const deja = Object.values(baissesDejaVotees(e)).reduce((s, v) => s + v, 0);
      return `baisse nette ${arrondi(net, 1)} Md€ par an${deja > 0 ? ` (déjà votée par ailleurs : ${arrondi(deja, 1)} Md€, non comptée deux fois)` : ''} · industrie +${arrondi(gainProduction(e, a.option, ageDe(e, a)), 2)} point`;
    },
    reaction: (e, o) => ({
      cvae_c3s: { chocs: { entrepreneurs: 4, salaries: -1 }, credibilite: -0.05 },
      vingt: { chocs: { entrepreneurs: 7, salaries: -1, fonctionnaires: -1 }, credibilite: -0.12 },
      vingt_finance: { chocs: { entrepreneurs: 4 }, credibilite: -0.03 },
    }[o] ?? {}),
    axes: { marche: 0.7, fiscal: -0.6, rigueur: -0.4 },
    axesParOption: { vingt_finance: { marche: 0.6, fiscal: -0.3, rigueur: 0 } },
    positionsGroupesParOption: {
      cvae_c3s: { EPR: 0.6, DEM: 0.4, HOR: 0.7, DR: 0.8, UDR: 0.8, RN: 0.4, LIOT: 0.2, SOC: -0.5, ECOS: -0.6, LFI: -1, GDR: -0.9 },
      vingt: { EPR: 0.4, DEM: 0.2, HOR: 0.6, DR: 0.8, UDR: 0.9, RN: 0.4, LIOT: 0, SOC: -0.7, ECOS: -0.8, LFI: -1, GDR: -1 },
      vingt_finance: { EPR: 0.6, DEM: 0.5, HOR: 0.6, DR: 0.5, UDR: 0.4, RN: 0.3, LIOT: 0.3, SOC: -0.3, ECOS: -0.4, LFI: -0.8, GDR: -0.7 },
    },
    chiffrage: 'Rendements : CVAE ≈ 4,5 Md€ (FIPECO), C3S ≈ 4,3 Md€ et CFE ≈ 6,3 Md€ (IFRAP). Hypothèses de jeu : moitié de la CFE et des taxes foncières industrielles ≈ 6,5 Md€, versement mobilité et petites taxes ≈ 4,7 Md€ ; gain pour l\'industrie jusqu\'à 1,4 point de PIB en dix ans pour 20 Md€ (rendements décroissants) ; baisses déjà votées par les réformes CVAE, IFRAP ou réindustrialisation déduites.',
    fiche: [
      ['Coût initial', 'La baisse s\'applique en un an (CVAE et C3S) ou en trois ans (20 Md€).'],
      ['Coût annuel', '9 Md€ (CVAE et C3S) ou 20 Md€ par an ; 10 Md€ nets si la moitié est financée par des niches supprimées.'],
      ['Financement', 'Emprunt, sauf l\'option financée ; l\'État doit compenser les collectivités et la Sécurité sociale.'],
      ['Déficit et dette', 'Plus 0,3 à 0,7 point de PIB de déficit (0,35 point pour l\'option financée), en partie compensé à long terme par la croissance.'],
      ['PIB et croissance', 'Les gains viennent lentement : marges reconstituées, investissements, puis usines et exportations. Jusqu\'à 1,4 point de PIB pour l\'industrie en dix ans.'],
      ['Emploi', 'Jusqu\'à 400 000 emplois industriels à terme, dont une partie vient d\'autres secteurs.'],
      ['Court, moyen, long terme', 'Court terme : coût budgétaire, marges des entreprises. Moyen terme : investissements et implantations. Long terme : une industrie plus compétitive, si l\'électricité et les compétences suivent.'],
      ['Réactions', 'Patronat et droite très favorables ; gauche et syndicats dénoncent un cadeau sans contreparties ; élus locaux inquiets pour leurs ressources ; agences de notation attentives au financement.'],
      ['Risques', 'Dérive du déficit, baisse captée par les marges et les dividendes plutôt que par l\'investissement, compensation des collectivités mal calibrée.'],
    ],
  },

  {
    id: 'baisse_charges_salaires',
    nom: 'Baisse des charges sociales sur les salaires',
    categorie: 'competitivite', pays: FR, vehicule: 'PLFSS',
    resume: 'Baisser les cotisations sociales : près du SMIC pour l\'emploi peu qualifié, sur les salaires intermédiaires pour la compétitivité de l\'industrie et des exportateurs, ou côté salarié pour augmenter le salaire net.',
    pedagogie: 'Les allègements généraux de cotisations patronales coûtent déjà plus de 70 Md€ par an (71,5 Md€ prévus en 2026 par l\'annexe 4 du PLFSS) ; depuis janvier 2026, une réduction dégressive unique les remplace. Les évaluations convergent : près du SMIC, baisser le coût du travail crée des emplois, surtout peu qualifiés, mais peut freiner la progression des salaires (« trappe à bas salaires »). Au-delà de 1,6 SMIC, l\'effet sur l\'emploi est faible ; ce sont pourtant les salaires de l\'industrie et des exportateurs : c\'est le pari « compétitivité » du rapport Gallois (2012) puis du CICE, dont les effets mesurés sur les exportations ont été faibles, l\'argent étant surtout passé par les marges. Baisser les cotisations des salariés augmente le salaire net : c\'est du pouvoir d\'achat, pas de la compétitivité. Dans tous les cas, il faut compenser la Sécurité sociale.',
    pour: ['Coût du travail plus bas : emploi (près du SMIC) ou compétitivité (salaires intermédiaires)', 'Salaire net en hausse sans coût pour l\'employeur (option salariale)', 'Rapproche le coût du travail de celui des voisins'],
    contre: ['Coût de 10 à 15 Md€ par an, à compenser à la Sécurité sociale', 'Effets faibles sur les exportations, mesurés lors du CICE', 'Trappe à bas salaires si les allègements se concentrent près du SMIC'],
    exemples: ['France : CICE (2013-2018), transformé en 2019 en baisse pérenne de cotisations', 'Allemagne : réformes Hartz et modération salariale des années 2000', 'Option « TVA sociale » (autre réforme du jeu) : financer la baisse par la TVA'],
    sources: [
      { texte: 'PLFSS 2026, annexe 4 : allègements généraux (71,5 Md€ en 2026)', url: 'https://www.securite-sociale.fr/files/live/sites/SSFR/files/medias/PLFSS/2026/PLFSS2026-Annexe4-20251014-183718-59-11_avec%20couverture.pdf' },
      { texte: 'Sénat : poids des prélèvements obligatoires et compétitivité (2025)', url: 'https://www.senat.fr/rap/r25-942/r25-94223.html' },
    ],
    options: [
      { id: 'competitivite', nom: 'Moins 4 points de cotisations patronales entre 1,6 et 3,5 SMIC (12 Md€)', description: 'Les salaires de l\'industrie et des exportateurs, comme le préconisait le rapport Gallois. Effets lents et modestes sur les exportations.' },
      { id: 'smic', nom: 'Renforcer les allègements près du SMIC (10 Md€)', description: 'L\'effet le mieux établi sur l\'emploi peu qualifié ; s\'ajoute à la réforme « allègements de cotisations patronales » si elle est votée.' },
      { id: 'salariales', nom: 'Moins 2 points de cotisations salariales : environ 2,5 % de salaire net en plus (15 Md€)', description: 'Environ 36 € par mois au SMIC. Pouvoir d\'achat, consommation ; aucun gain de compétitivité.' },
    ],
    delai: 2,
    effets: (e, o, age) => effetsCharges(e, o, age),
    note(e, a) {
      const c = CHARGES[a.option] ?? CHARGES.competitivite;
      return `${arrondi(c.cout * rampe(ageDe(e, a), c.montee), 1)} Md€ de cotisations en moins par an`;
    },
    reaction: (e, o) => ({
      competitivite: { chocs: { entrepreneurs: 5, salaries: -1 }, credibilite: -0.08 },
      smic: { chocs: { entrepreneurs: 4, salaries: 1 }, credibilite: -0.06 },
      salariales: { chocs: { salaries: 5, jeunes: 3, fonctionnaires: -1, retraites: -2 }, credibilite: -0.1 },
    }[o] ?? {}),
    axes: { marche: 0.5, fiscal: -0.5, rigueur: -0.5 },
    axesParOption: { salariales: { social: 0.3, fiscal: -0.5, rigueur: -0.6, marche: 0.1 } },
    positionsGroupesParOption: {
      competitivite: { EPR: 0.6, DEM: 0.5, HOR: 0.7, DR: 0.8, UDR: 0.7, RN: 0.3, LIOT: 0.3, SOC: -0.4, ECOS: -0.5, LFI: -0.9, GDR: -0.8 },
      smic: { EPR: 0.6, DEM: 0.6, HOR: 0.6, DR: 0.6, UDR: 0.5, RN: 0.3, LIOT: 0.4, SOC: -0.2, ECOS: -0.3, LFI: -0.8, GDR: -0.6 },
      salariales: { EPR: 0.2, DEM: 0.2, HOR: 0.3, DR: 0.4, UDR: 0.7, RN: 0.8, LIOT: 0.4, SOC: -0.2, ECOS: -0.3, LFI: -0.5, GDR: -0.4 },
    },
    chiffrage: 'Allègements généraux : 71,5 Md€ en 2026 (PLFSS, annexe 4). Hypothèses de jeu : environ 3 Md€ par point de cotisation patronale entre 1,6 et 3,5 SMIC ; exportations +0,3 % en quatre ans (+0,5 % avec l\'effet sur l\'industrie) ; près du SMIC, 0,22 point de chômage en moins en trois ans ; option salariale : environ 2,5 % de salaire net.',
    fiche: [
      ['Coût initial', 'Faible : un changement de barème, effectif en un an.'],
      ['Coût annuel', '12 Md€ (compétitivité), 10 Md€ (SMIC) ou 15 Md€ (cotisations salariales) par an.'],
      ['Financement', 'Aucun prévu : l\'État compense la Sécurité sociale par emprunt. Une TVA sociale (autre réforme) peut la financer.'],
      ['Déficit et dette', 'Plus 0,35 à 0,5 point de PIB de déficit par an, moins les recettes des emplois créés.'],
      ['PIB et croissance', 'Compétitivité : petit gain d\'exportations, lent. SMIC : plus d\'emplois peu qualifiés. Salariales : plus de consommation, donc aussi plus d\'importations.'],
      ['Emploi', 'SMIC : de l\'ordre de 70 000 emplois en trois ans ; compétitivité : quelques dizaines de milliers ; salariales : effet faible.'],
      ['Court, moyen, long terme', 'Court terme : coût budgétaire immédiat. Moyen terme : emplois ou marges selon l\'option. Long terme : effets durables seulement si la baisse est financée.'],
      ['Réactions', 'Patronat favorable aux options patronales ; syndicats favorables au salaire net, hostiles aux exonérations sans contrepartie ; Sécurité sociale inquiète de sa compensation.'],
      ['Risques', 'Dérive du déficit, trappe à bas salaires, gains captés par les marges, compensation incomplète de la Sécurité sociale.'],
    ],
  },

  {
    id: 'banque_export',
    nom: 'Créer une banque publique de développement des exportations',
    categorie: 'competitivite', pays: FR, vehicule: 'loi',
    resume: 'Une banque publique dédiée à l\'export : prêts aux clients étrangers, garanties et fonds propres pour les PME et les entreprises de taille intermédiaire qui se lancent à l\'international. Le solde commercial se suit année après année dans l\'onglet « Commerce extérieur ».',
    pedagogie: 'L\'État soutient déjà l\'export : Bpifrance Assurance Export gère pour son compte les garanties publiques (plus de 30 Md€ de promesses de garantie et 1 500 entreprises accompagnées en 2025, un niveau inédit), et la SFIL refinance les grands crédits à l\'exportation. Mais aucune banque publique française ne prête directement aux clients étrangers, comme l\'Export-Import Bank des États-Unis, la Korea Eximbank ou UK Export Finance. Surtout, la France compte relativement peu d\'exportateurs : environ 124 000 entreprises résidentes en 2025 (Douanes), un nombre en recul depuis trois ans. Une banque d\'export aide les grands contrats (avions, navires, centrales, trains), où le financement fait souvent la différence, et les entreprises moyennes qui manquent de fonds pour prospecter. Elle ne remplace ni la qualité des produits, ni les prix, ni un réseau commercial à l\'étranger. Son capital est un actif : il augmente la dette, pas le déficit, sauf pertes sur les prêts.',
    pour: ['Des offres de financement aussi complètes que celles des concurrents américains, coréens ou britanniques', 'Plus d\'entreprises moyennes à l\'export', 'Un levier pour les grands contrats stratégiques'],
    contre: ['10 Md€ de capital à emprunter, des pertes possibles sur les prêts', 'Risque de doublon avec Bpifrance et la SFIL', 'Les règles de l\'OCDE encadrent les conditions des crédits à l\'exportation : pas de prêts « cadeaux »'],
    exemples: ['États-Unis : Export-Import Bank (EXIM)', 'Corée du Sud : Korea Eximbank, au cœur des contrats nucléaires et navals', 'Royaume-Uni : UK Export Finance, qui prête directement aux acheteurs'],
    sources: [
      { texte: 'Trésor : 80 ans des garanties publiques à l\'export (plus de 30 Md€ de promesses de garantie en 2025)', url: 'https://www.tresor.economie.gouv.fr/Articles/2026/10/02/80-ans-des-garanties-publiques-a-l-export-un-outil-de-l-etat-au-service-des-entreprises-francaises' },
      { texte: 'Bercy : l\'assurance-crédit export', url: 'https://www.economie.gouv.fr/entreprises/developper-son-entreprise/importer-et-exporter-linternational/assurance-credit-export-pour-exporter-en-toute-serenite' },
      S.operateurs, S.tresor2026,
    ],
    options: [
      { id: 'banque', nom: 'Créer la banque, dotée de 10 Md€ de capital (filiale de Bpifrance et de la Caisse des dépôts)', description: 'Prêts directs aux acheteurs étrangers, garanties et fonds propres pour les PME et ETI. Capacité de prêt d\'environ 80 Md€. Exportations +1 % en cinq ans environ (hypothèse de jeu).' },
      { id: 'renforcer', nom: 'Renforcer Bpifrance Assurance Export et Team France Export, sans nouvelle banque', description: 'Plus de garanties et de conseillers à l\'export : 0,4 Md€ par an, effet plus modeste (+0,4 %).' },
      { id: 'europeenne', nom: 'Proposer une banque européenne d\'export, avec l\'Allemagne et l\'Italie', description: 'Une force de frappe plus grande et partagée (3 Md€ de part française) ; il faut convaincre les partenaires, et le démarrage est plus lent.' },
    ],
    delai: 2,
    piloter(e, a, age) {
      a.pilotage ??= { capital: 0 };
      a.pilotage.capital += apportBanque(a.option, age) * prix(e);
    },
    effets: (e, o, age, a) => effetsBanque(e, o, age, a),
    note(e, a) {
      const age = ageDe(e, a);
      const ex = gainExportBanque(a.option, age) * (a.pilotage?.refus ? 0 : 1);
      const capital = a.pilotage?.capital ?? 0;
      if (a.option === 'europeenne' && a.pilotage?.refus) return 'les partenaires ont refusé : pas de banque européenne';
      return `${capital > 0 ? `${arrondi(capital, 1)} Md€ de capital versés · ` : ''}exportations +${arrondi(ex, 2)} % (${arrondi(ex / 100 * exportations(e), 1)} Md€ par an)`;
    },
    reaction: (e, o) => ({
      banque: { chocs: { entrepreneurs: 3, salaries: 1 }, credibilite: -0.03 },
      renforcer: { chocs: { entrepreneurs: 2 }, credibilite: 0 },
      europeenne: { chocs: { entrepreneurs: 1 }, credibilite: 0.01 },
    }[o] ?? {}),
    appliquer(e, o) { if (o === 'europeenne') decalerRelations(e, { ue: 2, allemagne: 1, italie: 1 }); },
    axes: { marche: -0.1, rigueur: -0.2 },
    axesParOption: { europeenne: { europe: 0.6, rigueur: -0.1 }, renforcer: { rigueur: -0.1 } },
    positionsGroupesParOption: {
      banque: { EPR: 0.4, DEM: 0.5, HOR: 0.3, DR: 0.4, UDR: 0.4, RN: 0.6, LIOT: 0.5, SOC: 0.5, ECOS: 0.2, LFI: 0.3, GDR: 0.5 },
      renforcer: { EPR: 0.7, DEM: 0.6, HOR: 0.6, DR: 0.5, UDR: 0.4, RN: 0.4, LIOT: 0.5, SOC: 0.3, ECOS: 0.1, LFI: 0, GDR: 0.2 },
      europeenne: { EPR: 0.7, DEM: 0.7, HOR: 0.5, DR: 0.2, UDR: -0.4, RN: -0.5, LIOT: 0.3, SOC: 0.6, ECOS: 0.5, LFI: -0.2, GDR: 0 },
    },
    chiffrage: 'Garanties publiques à l\'export : plus de 30 Md€ de promesses en 2025 (Trésor) ; 124 200 exportateurs résidents (Douanes, 2025). Hypothèses de jeu : capital de 10 Md€ en deux ans, effet de levier de 8, fonctionnement 0,15 Md€ et pertes 0,1 Md€ par an ; exportations +1 % en cinq ans (+0,4 % pour le renforcement, +0,6 % pour la banque européenne si les partenaires acceptent).',
    fiche: [
      ['Coût initial', '10 Md€ de capital en deux ans (3 Md€ pour la part française d\'une banque européenne) : de la dette en plus, mais un actif de l\'État.'],
      ['Coût annuel', '0,15 à 0,4 Md€ par an de fonctionnement, plus d\'éventuelles pertes sur les prêts (0,1 Md€ par an en moyenne, davantage en cas de crise d\'un pays client).'],
      ['Financement', 'Emprunt pour le capital ; la banque se finance ensuite sur les marchés, avec la garantie de l\'État.'],
      ['Déficit et dette', 'Dette : +10 Md€ (0,3 point de PIB) ; déficit : quasi inchangé, sauf pertes.'],
      ['PIB et croissance', 'Exportations +0,4 à +1 % en quelques années, soit 2 à 6 Md€ par an : un petit soutien à la croissance et au solde commercial.'],
      ['Emploi', 'Quelques dizaines de milliers d\'emplois dans les entreprises exportatrices et leurs fournisseurs.'],
      ['Court, moyen, long terme', 'Court terme : création de la banque, premiers financements. Moyen terme : plus de PME et d\'ETI à l\'export, quelques grands contrats. Long terme : une base exportatrice plus large, si les produits sont compétitifs.'],
      ['Réactions', 'Entreprises et chambres de commerce favorables ; Bercy attentif aux risques ; partenaires européens divisés sur une banque commune.'],
      ['Risques', 'Défaut d\'un pays acheteur, prêts trop risqués sous pression politique, concurrence avec les banques privées, effets faibles si l\'offre française ne suit pas.'],
    ],
  },

  {
    id: 'plan_export_filieres',
    vote: false, // diplomatie économique et crédits budgétaires : pas de loi spécifique
    nom: 'Développer les exportations : armement, aéronautique, nucléaire, luxe, agroalimentaire, technologies',
    categorie: 'competitivite', pays: FR,
    resume: 'Une stratégie d\'exportation par filière : diplomatie économique, financement des contrats, défense face aux droits de douane, capacités de production et formation, là où la France est déjà forte.',
    pedagogie: 'Les exportations françaises reposent sur quelques points forts. Aéronautique et spatial : 68 Md€ d\'exportations et un excédent record de 32,6 Md€ en 2025 (Trésor). Armement : 21,2 Md€ de prises de commandes en 2025, plus de 20 Md€ pour la deuxième année de suite, portées par le Rafale. Parfums et cosmétiques : 22,4 Md€ d\'exportations, un excédent de près de 17 Md€, mais un premier recul en vingt ans à cause des droits de douane américains (FEBEA). Vins et spiritueux : 14,3 Md€, en baisse de 8 % (droits américains, taxes chinoises sur le cognac). L\'agroalimentaire, longtemps troisième excédent, est tombé à l\'équilibre en 2025. Le nucléaire civil vend réacteurs, combustible et services, et la France exporte de l\'électricité (5,5 Md€ de solde en 2025, SDES). Soutenir ces filières, c\'est surtout lever leurs limites : cadences des usines (armement, avions), concurrence (nucléaire), droits de douane (luxe, vins), et taille des entreprises (technologies).',
    pour: ['Miser sur les filières où la France est compétitive', 'Grands contrats : emplois industriels et influence', 'Défendre le luxe et l\'agroalimentaire face aux droits de douane'],
    contre: ['Les exportations d\'armes posent des questions éthiques et de contrôle (Yémen, droits humains)', 'Les carnets de commandes sont limités par les capacités de production', 'Effet modeste sur un déficit de 70 à 90 Md€ dû surtout à l\'énergie et aux biens de consommation'],
    exemples: ['Rafale : Inde, Égypte, Qatar, Émirats arabes unis, Indonésie, Grèce, Croatie, Serbie', 'Allemagne : une base exportatrice de PME industrielles (le « Mittelstand »)', 'Italie : excédent commercial porté par les machines, la mode et l\'agroalimentaire'],
    sources: [
      S.tresor2026,
      { texte: 'Rapport au Parlement 2026 sur les exportations d\'armement de la France (21,2 Md€ de prises de commandes en 2025)', url: 'https://www.vie-publique.fr/files/rapport/pdf/304339_0.pdf' },
      { texte: 'FEBEA : exportations de cosmétiques en 2025 (22,4 Md€)', url: 'https://www.febea.fr/sites/default/files/2026-02/CP%20FEBEA%20Export%202025.pdf' },
      { texte: 'Pleinchamp : exportations de vins et spiritueux en 2025 (14,3 Md€, FEVS)', url: 'https://www.pleinchamp.com/actualite/en-2025-les-exportations-de-vins-et-spiritueux-en-recul-de-7-9-a-14-3-milliards-d-euros' },
      { texte: 'Réussir : le solde agricole et agroalimentaire s\'effondre en 2025', url: 'https://www.reussir.fr/moins-5-milliards-deuros-le-solde-agricole-et-agroalimentaire-francais-seffondre-200-millions' },
      { texte: 'SDES : bilan énergétique de la France en 2025 (solde exportateur d\'électricité de 5,5 Md€)', url: 'https://www.statistiques.developpement-durable.gouv.fr/bilan-energetique-de-la-france-en-2025-donnees-provisoires' },
    ],
    options: [
      { id: 'six', nom: 'Les six filières (environ 1,6 Md€ par an)', description: 'Armement, aéronautique, nucléaire, luxe, agroalimentaire et technologies. Exportations +1,9 % à terme (hypothèse de jeu).' },
      { id: 'souverainete', nom: 'Filières de souveraineté : armement, aéronautique, nucléaire (1 Md€ par an)', description: 'Grands contrats d\'État à État, cadences de production, formation des clients. Exportations +1 % à terme.' },
      { id: 'savoir_faire', nom: 'Savoir-faire : luxe, agroalimentaire, technologies (0,6 Md€ par an)', description: 'Défense commerciale, contrefaçon, appellations, jeunes pousses. Exportations +0,85 % à terme, effets plus rapides.' },
    ],
    delai: 1,
    piloter(e, a) { a.pilotage ??= {}; },
    effets: (e, o, age, a) => effetsFilieres(e, o, age, a),
    note(e, a) {
      const g = gainsFilieres(a.option, ageDe(e, a));
      const x = exportations(e);
      return Object.entries(g).map(([id, v]) => `${FILIERES_EXPORT[id].nom.split(',')[0]} +${arrondi(v / 100 * x, 1)} Md€`).join(' · ');
    },
    reaction: (e, o) => ({
      six: { chocs: { entrepreneurs: 3, salaries: 1, agriculteurs: 1 }, credibilite: -0.01 },
      souverainete: { chocs: { entrepreneurs: 2, salaries: 1, jeunes: -1 } },
      savoir_faire: { chocs: { entrepreneurs: 2, agriculteurs: 2 } },
    }[o] ?? {}),
    appliquer(e, o) {
      if (o !== 'savoir_faire') decalerRelations(e, { golfe: 2, inde: 2 });
      if (o !== 'souverainete') decalerRelations(e, { etatsUnis: -1, chine: -1 });
    },
    axes: { marche: 0.3, rigueur: -0.1, securite: 0.2 },
    axesParOption: { savoir_faire: { marche: 0.3, rigueur: -0.1 } },
    positionsGroupesParOption: {
      six: { EPR: 0.7, DEM: 0.6, HOR: 0.6, DR: 0.6, UDR: 0.6, RN: 0.6, LIOT: 0.5, SOC: 0.2, ECOS: -0.3, LFI: -0.4, GDR: 0 },
      souverainete: { EPR: 0.6, DEM: 0.5, HOR: 0.6, DR: 0.6, UDR: 0.7, RN: 0.7, LIOT: 0.4, SOC: 0, ECOS: -0.6, LFI: -0.7, GDR: -0.2 },
      savoir_faire: { EPR: 0.6, DEM: 0.6, HOR: 0.5, DR: 0.5, UDR: 0.4, RN: 0.5, LIOT: 0.6, SOC: 0.4, ECOS: 0.1, LFI: -0.1, GDR: 0.2 },
    },
    chiffrage: 'Repères 2025 : aéronautique 68 Md€ d\'exportations (Trésor), armement 21,2 Md€ de commandes (rapport au Parlement), cosmétiques 22,4 Md€ (FEBEA), vins et spiritueux 14,3 Md€ (FEVS). Hypothèses de jeu : gains à terme en % des exportations totales de biens — armement 0,45, aéronautique 0,4, nucléaire 0,2, luxe 0,3, agroalimentaire 0,3, technologies 0,25 — atteints en trois à huit ans selon les capacités de production ; coût de 0,15 à 0,5 Md€ par an et par filière.',
    fiche: [
      ['Coût initial', 'Faible : une stratégie, des équipes, des moyens pour les salons et les négociations.'],
      ['Coût annuel', '0,6 à 1,6 Md€ par an : avances aux industriels de l\'armement, soutien aux sous-traitants, promotion, défense commerciale.'],
      ['Financement', 'Budget de l\'État ; une partie revient par les impôts des entreprises exportatrices.'],
      ['Déficit et dette', 'Plus 0,02 à 0,05 point de PIB de déficit par an, en partie compensé par la croissance.'],
      ['PIB et croissance', 'Exportations +0,85 à +1,9 % à terme, soit 5 à 12 Md€ par an : un peu plus de croissance et un solde commercial amélioré d\'autant.'],
      ['Emploi', 'Environ 30 000 à 80 000 emplois dans les filières et chez leurs sous-traitants.'],
      ['Court, moyen, long terme', 'Court terme : luxe et agroalimentaire réagissent vite. Moyen terme : armement et aéronautique, au rythme des usines. Long terme : nucléaire, dont les contrats se signent sur des années.'],
      ['Réactions', 'Filières et régions industrielles favorables ; ONG critiques sur les ventes d\'armes ; Washington et Pékin réagissent à la défense commerciale du luxe et des vins.'],
      ['Risques', 'Contrats perdus face aux concurrents, droits de douane en représailles, scandale sur l\'usage d\'armes vendues, goulets de production.'],
    ],
  },

  {
    id: 'partenariats_emergents',
    vote: false, // accords entre États et contrats industriels : pas de loi spécifique
    nom: 'Partenariats industriels avec les pays émergents',
    categorie: 'competitivite', pays: FR,
    resume: 'Produire avec l\'Inde, le Brésil, l\'Indonésie, le Vietnam ou le Maroc : coproduction, transferts de technologie encadrés, contrats d\'État à État, en échange de commandes et d\'un accès à des marchés en forte croissance.',
    pedagogie: 'Les pays émergents achètent de plus en plus d\'avions, de centrales, de trains et d\'armements, mais exigent qu\'une partie soit fabriquée chez eux. La France l\'a déjà fait : sous-marins Scorpène construits au Brésil et en Inde, assemblage d\'avions de transport C295 d\'Airbus avec Tata en Inde, Rafale vendus à l\'Inde et à l\'Indonésie, usines automobiles au Maroc. Le pari : des commandes pour les usines françaises (moteurs, systèmes, composants à forte valeur) et de l\'influence. Le risque : former de futurs concurrents et déplacer une partie de la production hors de France ; les transferts de technologie ferroviaire vers la Chine dans les années 2000 ont aidé à faire naître un concurrent mondial. La « colocalisation » avec le Maghreb et l\'Afrique vise autre chose : produire près de l\'Europe ce qui est aujourd\'hui fabriqué en Asie.',
    pour: ['Accès à des marchés en forte croissance', 'Des commandes pour les usines françaises et de l\'influence', 'Des chaînes d\'approvisionnement plus sûres (colocalisation)'],
    contre: ['Former de futurs concurrents', 'Une partie de l\'assemblage quitte la France', 'Dépendance à des partenaires parfois instables'],
    exemples: ['Inde : sous-marins Scorpène construits à Bombay, avions C295 assemblés par Tata', 'Brésil : programme de sous-marins avec Naval Group', 'Maroc : usines automobiles de Renault à Tanger et de Stellantis à Kénitra'],
    sources: [
      S.tresor2026,
      { texte: 'Rapport au Parlement 2026 sur les exportations d\'armement (commande de 26 Rafale par l\'Inde)', url: 'https://www.vie-publique.fr/files/rapport/pdf/304339_0.pdf' },
    ],
    options: [
      { id: 'inde', nom: 'Partenariat stratégique avec l\'Inde : défense, nucléaire civil, aéronautique, espace', description: 'Le premier partenaire émergent de la France ; exportations +0,5 % à terme (hypothèse de jeu).' },
      { id: 'cinq', nom: 'Cinq partenariats : Inde, Brésil, Indonésie, Vietnam, Maroc', description: 'Exportations +0,9 % à terme ; un peu plus d\'assemblage hors de France ; Pékin s\'en agace.' },
      { id: 'afrique_mediterranee', nom: 'Colocalisation avec le Maghreb et l\'Afrique', description: 'Produire près de l\'Europe ce qui vient d\'Asie : approvisionnements plus sûrs, exportations de composants, influence en Afrique.' },
    ],
    delai: 1,
    piloter(e, a) { a.pilotage ??= {}; },
    effets: (e, o, age, a) => effetsPartenariats(e, o, age, a),
    note(e, a) {
      const age = ageDe(e, a);
      const p = partenariat(a.option);
      const ex = p.gain * rampe(age - 4, p.montee);
      return `exportations +${arrondi(ex, 2)} % (${arrondi(ex / 100 * exportations(e), 1)} Md€ par an) · industrie ${arrondi(gainPartenariats(a.option, age), 2)} point`;
    },
    appliquer(e, o) {
      const i = e.international;
      // Parties commencées avant l'ajout de l'Inde parmi les partenaires suivis
      if (i?.relations && e.pays === 'france') { i.relations.inde ??= 35; if (i.relationsInitiales) i.relationsInitiales.inde ??= 35; }
      decalerRelations(e, partenariat(o).relations, 1, true);
    },
    annuler(e, o) { decalerRelations(e, partenariat(o).relations, -1, true); },
    reaction: (e, o) => ({
      inde: { chocs: { entrepreneurs: 2 }, credibilite: 0.01 },
      cinq: { chocs: { entrepreneurs: 2, salaries: -1 } },
      afrique_mediterranee: { chocs: { entrepreneurs: 1, salaries: -1 } },
    }[o] ?? {}),
    axes: { marche: 0.3 },
    positionsGroupesParOption: {
      inde: { EPR: 0.7, DEM: 0.6, HOR: 0.6, DR: 0.6, UDR: 0.5, RN: 0.4, LIOT: 0.5, SOC: 0.4, ECOS: 0, LFI: -0.2, GDR: 0.1 },
      cinq: { EPR: 0.6, DEM: 0.6, HOR: 0.6, DR: 0.5, UDR: 0.3, RN: 0.1, LIOT: 0.4, SOC: 0.3, ECOS: 0, LFI: -0.3, GDR: -0.1 },
      afrique_mediterranee: { EPR: 0.5, DEM: 0.6, HOR: 0.4, DR: 0.2, UDR: -0.2, RN: -0.4, LIOT: 0.3, SOC: 0.5, ECOS: 0.3, LFI: 0.1, GDR: 0.2 },
    },
    chiffrage: 'Hypothèses de jeu : exportations +0,5 % (Inde), +0,9 % (cinq partenaires) ou +0,4 % (colocalisation) en cinq à sept ans ; 0,03 à 0,05 point de PIB d\'industrie en moins (assemblage chez les partenaires) ; 0,2 à 0,4 Md€ par an de financements de projets.',
    fiche: [
      ['Coût initial', 'Faible : accords intergouvernementaux, missions, financements de projets.'],
      ['Coût annuel', '0,2 à 0,4 Md€ par an (prêts de l\'Agence française de développement, études, formation).'],
      ['Financement', 'Budget de l\'État ; les contrats sont payés par les pays partenaires.'],
      ['Déficit et dette', 'Effet négligeable (moins de 0,02 point de PIB).'],
      ['PIB et croissance', 'Exportations +0,4 à +0,9 % à terme ; un peu d\'assemblage part à l\'étranger, la valeur (conception, moteurs, systèmes) reste en France.'],
      ['Emploi', 'Gains dans les bureaux d\'études et les usines de composants ; pertes possibles sur les lignes d\'assemblage.'],
      ['Court, moyen, long terme', 'Court terme : accords et premières commandes. Moyen terme : coproductions en service. Long terme : les partenaires montent en gamme, parfois jusqu\'à concurrencer la France.'],
      ['Réactions', 'Industriels favorables ; syndicats inquiets des transferts d\'assemblage ; la Chine voit d\'un mauvais œil le rapprochement avec l\'Inde et le Vietnam.'],
      ['Risques', 'Transferts de technologie mal protégés, instabilité politique d\'un partenaire, contrats remis en cause après une élection.'],
    ],
  },

  {
    id: 'delais_investissements',
    nom: 'Délais maximaux pour les décisions administratives sur les investissements stratégiques',
    categorie: 'competitivite', pays: FR, vehicule: 'loi',
    resume: 'Fixer par la loi des délais maximaux pour autoriser une usine, une centrale, une ligne électrique ou un raccordement, et juger vite les recours. Les plans d\'investissement de l\'État s\'exécutent alors plus vite.',
    pedagogie: 'Ouvrir une usine en France demandait 17 à 18 mois d\'autorisations ; la loi « industrie verte » (2023) visait à diviser ce délai par deux, et le Gouvernement annonce environ 9 mois, la moyenne européenne (chiffre officiel, pas encore évalué de façon indépendante). Les plus grands projets peuvent être reconnus « d\'intérêt national majeur ». Restent les recours en justice, qui peuvent ajouter des années, et les raccordements électriques. Aller plus loin pose deux questions. Le « silence vaut accord » est déjà la règle depuis 2014, avec de nombreuses exceptions, notamment en matière d\'environnement : le droit européen exige une décision explicite après évaluation environnementale. Et la participation du public aux décisions qui touchent l\'environnement est un droit constitutionnel (Charte de l\'environnement, article 7). Accélérer, c\'est donc surtout donner des moyens aux services instructeurs et juger plus vite.',
    pour: ['Des usines, des centrales et des réseaux construits plus vite', 'Plus de visibilité pour les investisseurs', 'Les plans d\'investissement publics s\'exécutent mieux'],
    contre: ['Moins de temps pour étudier les risques et écouter les riverains', 'Risque de censure constitutionnelle et de contentieux européen (option « silence vaut accord »)', 'Des services instructeurs déjà débordés'],
    exemples: ['France : loi « industrie verte » (2023), projets d\'intérêt national majeur', 'France : depuis 2018, les recours contre les éoliennes terrestres sont jugés directement par les cours administratives d\'appel', 'Union européenne : règlement sur l\'industrie « zéro net » (2024), délais d\'autorisation plafonnés pour les projets stratégiques'],
    sources: [
      S.industrieVerte,
      { texte: 'DREAL Occitanie : la loi « industrie verte » en 2026, premiers retours', url: 'https://www.occitanie.developpement-durable.gouv.fr/IMG/pdf/presentation_liv_2026_vf_17_03.pdf' },
      S.charte,
    ],
    options: [
      { id: 'six_mois', nom: 'Six mois au plus pour les autorisations des projets stratégiques, avec des moyens pour les services instructeurs', description: 'Instruction en parallèle, un interlocuteur unique, 1 000 à 1 500 instructeurs de plus. Plans d\'investissement +10 % plus rapides.' },
      { id: 'silence_accord', nom: 'Neuf mois, puis la décision est réputée favorable, y compris pour l\'environnement', description: 'Le plus rapide (+15 %) et le moins coûteux, mais fragile juridiquement : le droit européen exige une décision explicite après évaluation environnementale.' },
      { id: 'contentieux', nom: 'Six mois, et des recours jugés en dix mois au plus par une seule juridiction', description: 'Les recours abusifs freinent moins les projets ; il faut des juges en plus. Plans +15 % plus rapides.' },
    ],
    delai: 2,
    piloter(e, a, age) {
      a.pilotage ??= {};
      // Un contentieux européen sur la décision tacite rend les autorisations fragiles : l'accélération est divisée par deux
      e.accelerationProjets = delais(a.option).acceleration * rampe(age, 4) * (a.pilotage.contentieux ? 0.5 : 1);
    },
    annuler(e) { e.accelerationProjets = 0; },
    effets: (e, o, age) => effetsDelais(e, o, age),
    note(e, a) {
      const age = ageDe(e, a);
      return `projets d'investissement ${arrondi(100 * accelerationProjets(e), 0)} % plus rapides · industrie +${arrondi(gainDelais(a.option, age), 2)} point`;
    },
    reaction: (e, o) => ({
      six_mois: { chocs: { entrepreneurs: 3 }, credibilite: 0.02 },
      silence_accord: { chocs: { entrepreneurs: 4, jeunes: -2, agriculteurs: -1 }, credibilite: 0 },
      contentieux: { chocs: { entrepreneurs: 3, jeunes: -1 }, credibilite: 0.02 },
    }[o] ?? {}),
    axes: { marche: 0.4, ecologie: -0.3 },
    axesParOption: { silence_accord: { marche: 0.6, ecologie: -0.7 }, six_mois: { marche: 0.4, ecologie: -0.1 } },
    positionsGroupesParOption: {
      six_mois: { EPR: 0.8, DEM: 0.7, HOR: 0.7, DR: 0.7, UDR: 0.6, RN: 0.5, LIOT: 0.5, SOC: 0.2, ECOS: -0.3, LFI: -0.4, GDR: 0 },
      silence_accord: { EPR: 0.4, DEM: 0.3, HOR: 0.6, DR: 0.8, UDR: 0.8, RN: 0.6, LIOT: 0.2, SOC: -0.5, ECOS: -1, LFI: -0.9, GDR: -0.6 },
      contentieux: { EPR: 0.7, DEM: 0.6, HOR: 0.7, DR: 0.7, UDR: 0.7, RN: 0.5, LIOT: 0.3, SOC: -0.1, ECOS: -0.7, LFI: -0.7, GDR: -0.3 },
    },
    chiffrage: 'Délais : de 17-18 mois à environ 9 mois après la loi « industrie verte » (chiffre officiel). Hypothèses de jeu : plans d\'investissement 10 à 15 % plus rapides ; industrie +0,1 à +0,15 point de PIB en six ans (des délais plus courts avancent surtout les projets dans le temps) ; coût de 0,05 à 0,25 Md€ par an (instructeurs, juges).',
    fiche: [
      ['Coût initial', 'Faible : une loi, des recrutements dans les services de l\'État et les juridictions.'],
      ['Coût annuel', '0,05 à 0,25 Md€ par an selon l\'option.'],
      ['Financement', 'Budget de l\'État.'],
      ['Déficit et dette', 'Effet négligeable ; les plans d\'investissement dépensent plus tôt les crédits votés.'],
      ['PIB et croissance', 'Projets plus rapides : un peu plus d\'investissement et d\'industrie (+0,1 à +0,15 point de PIB en six ans).'],
      ['Emploi', 'Des chantiers et des usines qui ouvrent plus tôt.'],
      ['Court, moyen, long terme', 'Court terme : recrutements, nouvelles procédures. Moyen terme : projets accélérés. Long terme : une France plus attractive, si les décisions tiennent devant les juges.'],
      ['Réactions', 'Industriels et élus des bassins industriels favorables ; associations environnementales hostiles, surtout au « silence vaut accord » ; magistrats inquiets des délais de jugement.'],
      ['Risques', 'Censure constitutionnelle (participation du public, droit au recours), contentieux européen, accident sur un site autorisé trop vite.'],
    ],
  },

  {
    id: 'maths_sciences_informatique',
    nom: 'Renforcer l\'apprentissage des mathématiques, des sciences et de l\'informatique',
    categorie: 'education', pays: FR, vehicule: 'PLF',
    resume: 'Plus d\'heures et de meilleures méthodes en mathématiques dès l\'école primaire, des professeurs de sciences mieux formés et mieux payés, l\'informatique enseignée à tous. Le score des élèves se suit dans l\'onglet « Souveraineté ».',
    pedagogie: 'Les élèves français de 4e ont obtenu 479 points en mathématiques à l\'enquête internationale TIMSS 2023, contre 507 en moyenne dans l\'Union européenne et l\'OCDE ; en CM1, la France est dernière de l\'Union. En 2025, environ un quart des postes du concours de professeur de mathématiques (CAPES externe) n\'ont pas été pourvus. Le rapport Villani-Torossian (2018) recommandait de former les professeurs des écoles, rarement scientifiques, de manipuler avant d\'abstraire (la méthode dite « de Singapour ») et de travailler en petits groupes. Ces politiques payent lentement : un élève de CM1 aujourd\'hui entre dans la vie active dans dix à quinze ans. Mais les comparaisons internationales relient étroitement le niveau en mathématiques d\'un pays à sa croissance de long terme. Ce plan s\'ajoute au volet « collège et lycée » du plan « métiers de demain » s\'il est voté, dans une limite commune de 35 points.',
    pour: ['Le niveau en mathématiques prépare l\'industrie, le numérique et la recherche de demain', 'Réduire les inégalités : les sciences restent très liées à l\'origine sociale', 'Attirer des professeurs dans les disciplines en pénurie'],
    contre: ['Effets lents : plusieurs années pour les élèves, dix à quinze pour l\'économie', 'Recruter des professeurs de mathématiques reste difficile, même mieux payés', 'Des heures en plus sont prises sur d\'autres disciplines ou sur le temps des élèves'],
    exemples: ['Singapour : méthode d\'enseignement des mathématiques reprise dans le monde entier', 'Portugal : forte progression en mathématiques entre 2000 et 2015 grâce à la formation des professeurs', 'Angleterre : « maths hubs » et méthode de Singapour depuis 2016'],
    sources: [
      { texte: 'DEPP : TIMSS 2023, résultats en mathématiques et en sciences (CM1 et 4e)', url: 'https://www.education.gouv.fr/timss-2023-resultats-en-mathematiques-et-en-sciences-des-eleves-de-cm1-et-4eme-462435' },
      { texte: 'SNES-FSU : concours 2025, des centaines de postes perdus (253 postes non pourvus en mathématiques)', url: 'https://www.snes.edu/article/concours-2025-des-centaines-de-postes-perdus/' },
    ],
    options: [
      { id: 'plan_maths', nom: 'Plan mathématiques : formation des professeurs des écoles, une heure de plus par semaine en primaire, groupes réduits (1,2 Md€ par an)', description: 'Agit sur les bases, là où la France décroche dès le CM1. Environ +15 points en dix ans (hypothèse de jeu).' },
      { id: 'professeurs', nom: 'Attirer des professeurs de sciences : +400 € nets par mois en mathématiques, physique et informatique, concours ouverts aux ingénieurs en reconversion (0,8 Md€ par an)', description: 'Pourvoir les postes vacants ; effet plus limité sur les élèves (+8 points).' },
      { id: 'complet', nom: 'Les deux, plus l\'informatique enseignée à tous du collège au lycée (2,3 Md€ par an)', description: 'Environ +22 points en dix ans ; le plus coûteux.' },
    ],
    delai: 2,
    piloter(e, a, age) { memoriserCompetences(e, 'maths', pointsMaths(a.option, age) * (a.pilotage?.facteur ?? 1)); },
    effets: (e, o, age, a) => effetsMaths(e, o, age, a),
    note: (e, a) => `mathématiques +${arrondi(pointsMaths(a.option, ageDe(e, a)) * (a.pilotage?.facteur ?? 1), 1)} points au score TIMSS (départ : 479)`,
    reaction: (e, o) => ({
      plan_maths: { chocs: { fonctionnaires: 2, jeunes: 1, salaries: 1 }, credibilite: -0.01 },
      professeurs: { chocs: { fonctionnaires: 3, jeunes: 1 }, credibilite: -0.01 },
      complet: { chocs: { fonctionnaires: 4, jeunes: 2, salaries: 1 }, credibilite: -0.03 },
    }[o] ?? {}),
    axes: { social: 0.3, rigueur: -0.2 },
    positionsGroupes: { EPR: 0.7, DEM: 0.8, HOR: 0.6, DR: 0.5, UDR: 0.4, RN: 0.5, LIOT: 0.6, SOC: 0.6, ECOS: 0.4, LFI: 0.3, GDR: 0.5 },
    chiffrage: 'TIMSS 2023 : 479 points en 4e (moyenne de l\'Union et de l\'OCDE : 507). Hypothèses de jeu : +15, +8 ou +22 points en dix ans, plafonnés à +35 avec le plan « métiers de demain » ; 1,2, 0,8 ou 2,3 Md€ par an ; effet sur la croissance potentielle après quatre ans, très progressif.',
    fiche: [
      ['Coût initial', 'Formation des professeurs et nouveaux programmes : dès la première année.'],
      ['Coût annuel', '0,8 à 2,3 Md€ par an.'],
      ['Financement', 'Budget de l\'Éducation nationale.'],
      ['Déficit et dette', 'Plus 0,03 à 0,08 point de PIB de déficit par an.'],
      ['PIB et croissance', 'Rien de visible à court terme ; à long terme, une main-d\'œuvre plus qualifiée, plus d\'ingénieurs et de techniciens.'],
      ['Emploi', 'Quelques milliers de postes d\'enseignants pourvus ; à long terme, des jeunes mieux armés pour les métiers techniques.'],
      ['Court, moyen, long terme', 'Court terme : formation des professeurs. Moyen terme : premiers progrès aux évaluations (CM1, 4e). Long terme : effets sur les compétences de la population active et sur la croissance.'],
      ['Réactions', 'Large accord sur le constat ; syndicats d\'enseignants favorables à la revalorisation, réservés sur les méthodes imposées ; parents attentifs aux heures en plus.'],
      ['Risques', 'Postes toujours vacants, effets plus faibles que prévu, réforme abandonnée avant de produire ses effets.'],
    ],
  },

  {
    id: 'ecoles_ingenieurs',
    nom: 'Augmenter les capacités des formations d\'ingénieurs',
    categorie: 'education', pays: FR, vehicule: 'PLF',
    resume: 'Former 10 000 à 15 000 ingénieurs de plus par an d\'ici dix ans : places nouvelles dans les écoles et les universités, apprentissage, passerelles pour les techniciens et les reconversions.',
    pedagogie: 'Environ 47 000 à 49 000 ingénieurs sont diplômés chaque année en France (47 400 en 2024 selon l\'enquête IESF ; plus de 48 700 diplômes reconnus par la Commission des titres d\'ingénieur en 2023). L\'Institut Montaigne estime qu\'il en faudrait plus de 40 % de plus, environ 60 000 par an, pour réussir la réindustrialisation d\'ici 2035 : nucléaire, défense, numérique, énergie et industrie recrutent en même temps. Créer des places coûte cher (locaux, laboratoires, enseignants-chercheurs) et prend du temps : un cycle d\'ingénieur dure trois ans. Le vivier est l\'autre limite : il faut assez de bacheliers solides en mathématiques, et plus de jeunes femmes, encore moins d\'un tiers des diplômés. Les ingénieurs formés en plus accélèrent aussi l\'exécution des grands plans d\'investissement (industrie, nucléaire, intelligence artificielle).',
    pour: ['Répondre aux pénuries de l\'industrie, du nucléaire, de la défense et du numérique', 'Des emplois qualifiés et bien payés pour les jeunes', 'Les grands plans d\'investissement s\'exécutent plus vite'],
    contre: ['Coût élevé et effets lents (trois à cinq ans avant les premiers diplômés)', 'Vivier limité de bacheliers scientifiques', 'Une partie des diplômés part à l\'étranger ou dans la finance'],
    exemples: ['Allemagne : un réseau dense d\'universités de sciences appliquées', 'Inde et Chine : des centaines de milliers d\'ingénieurs formés chaque année', 'France : apprentissage en école d\'ingénieurs en forte hausse depuis 2018'],
    sources: [
      { texte: 'Institut Montaigne : métiers de l\'ingénieur, démultiplier nos ambitions (environ 60 000 diplômés par an nécessaires)', url: 'https://institutmontaigne.org/communiques-de-presse/cp-metiers-de-lingenieur-demultiplier-nos-ambitions' },
      { texte: 'Enseignement supérieur et recherche : note sur les formations d\'ingénieurs (2026)', url: 'https://www.enseignementsup-recherche.gouv.fr/sites/default/files/2026-06/NF_2026_Ingenieurs.pdf' },
      { texte: 'IESF : enquête 2025 sur les ingénieurs (47 400 diplômés en 2024)', url: 'https://www.iesf.fr/offres/doc_inline_src/752/Brochure+Enquete+IESF+2025-Repondants.pdf' },
    ],
    options: [
      { id: 'plus_10000', nom: '+10 000 diplômés par an en dix ans (0,6 Md€ par an et 1,5 Md€ de locaux)', description: 'Nouvelles places dans les écoles et les universités, en priorité dans l\'énergie, l\'industrie et le numérique.' },
      { id: 'montaigne', nom: '+15 000 diplômés par an : l\'objectif de l\'Institut Montaigne, environ 60 000 (1 Md€ par an et 3 Md€ de locaux)', description: 'Le plus ambitieux ; suppose plus de bacheliers scientifiques et d\'enseignants-chercheurs.' },
      { id: 'apprentissage', nom: '+10 000 par l\'apprentissage et les passerelles depuis les BUT et les BTS (0,4 Md€ par an)', description: 'Moins cher, plus rapide, plus proche des besoins des entreprises ; diplômés plus souvent issus de milieux modestes.' },
    ],
    delai: 2,
    piloter(e, a, age) { memoriserCompetences(e, 'ingenieurs', diplomesEnPlus(a.option, age) * (a.pilotage?.facteur ?? 1)); },
    effets: (e, o, age, a) => effetsIngenieurs(e, o, age, a),
    note: (e, a) => `${arrondi(diplomesEnPlus(a.option, ageDe(e, a)) * (a.pilotage?.facteur ?? 1), 0)} ingénieurs diplômés en plus par an (départ : 48 200)`,
    reaction: (e, o) => ({
      plus_10000: { chocs: { jeunes: 2, entrepreneurs: 2 }, credibilite: -0.01 },
      montaigne: { chocs: { jeunes: 3, entrepreneurs: 3 }, credibilite: -0.02 },
      apprentissage: { chocs: { jeunes: 2, entrepreneurs: 3, salaries: 1 } },
    }[o] ?? {}),
    axes: { social: 0.1, rigueur: -0.1, marche: 0.1 },
    positionsGroupes: { EPR: 0.8, DEM: 0.8, HOR: 0.7, DR: 0.6, UDR: 0.5, RN: 0.5, LIOT: 0.6, SOC: 0.5, ECOS: 0.3, LFI: 0.2, GDR: 0.4 },
    chiffrage: 'Diplômés : 48 200 en 2023 (SIES), 47 400 en 2024 (IESF) ; besoin estimé à environ 60 000 par an (Institut Montaigne). Hypothèses de jeu : premiers diplômés en plus après deux ans (un an par l\'apprentissage), objectif atteint en huit à neuf ans ; total plafonné à +60 % avec le plan « métiers de demain » ; capacité d\'exécution des plans jusqu\'à +10 %.',
    fiche: [
      ['Coût initial', '0,3 à 3 Md€ de locaux et de laboratoires sur cinq ans.'],
      ['Coût annuel', '0,4 à 1 Md€ par an en régime de croisière (enseignants, fonctionnement, aides aux apprentis).'],
      ['Financement', 'Budget de l\'enseignement supérieur ; les entreprises financent une partie de l\'apprentissage.'],
      ['Déficit et dette', 'Plus 0,02 à 0,05 point de PIB de déficit par an.'],
      ['PIB et croissance', 'À moyen terme, des projets industriels moins freinés par les pénuries ; à long terme, plus d\'innovation.'],
      ['Emploi', '10 000 à 15 000 ingénieurs de plus par an sur le marché du travail, très demandés.'],
      ['Court, moyen, long terme', 'Court terme : ouverture des places. Moyen terme : premières promotions. Long terme : une base d\'ingénieurs comparable à celle de l\'Allemagne.'],
      ['Réactions', 'Industriels, écoles et régions favorables ; universités demandent des moyens équivalents pour les autres filières.'],
      ['Risques', 'Places non pourvues faute de candidats, baisse du niveau, fuite des diplômés vers l\'étranger.'],
    ],
  },

  {
    id: 'prolongation_nucleaire',
    vote: false, // programmation de l'énergie par décret ; l'autorisation relève de l'ASNR, réacteur par réacteur
    nom: 'Prolonger les réacteurs nucléaires existants quand la sûreté le permet',
    categorie: 'energie', pays: FR,
    resume: 'Faire fonctionner les 57 réacteurs au-delà de 60 ans, réacteur par réacteur, quand l\'Autorité de sûreté nucléaire et de radioprotection (ASNR) le juge possible ; en attendant, augmenter leur production. La construction de nouveaux EPR2 est une autre réforme (« Nouveaux réacteurs nucléaires EPR2 »).',
    pedagogie: 'La plupart des 57 réacteurs français ont été mis en service entre 1977 et 1999 ; les plus anciens atteindront 60 ans à la fin des années 2030. Chaque réacteur passe tous les dix ans un réexamen de sûreté ; l\'autorité de sûreté a autorisé en 2021 la poursuite de fonctionnement des réacteurs de 900 MW au-delà de 40 ans, sous conditions. En octobre 2026, le président de l\'ASNR a indiqué n\'avoir pas identifié, en l\'état des connaissances, d\'obstacle au-delà de 60 ans pour lequel EDF n\'aurait pas de solution, tout en rappelant que ce n\'est pas une autorisation : chaque réacteur sera examiné, et un avis général est attendu début 2027. Aux États-Unis, plusieurs réacteurs ont obtenu une licence jusqu\'à 80 ans. Prolonger coûte bien moins cher que construire (le « grand carénage » se chiffre en dizaines de milliards d\'euros, contre 72,8 Md€ pour six EPR2), mais toutes les cuves et enceintes ne le permettront pas, et un défaut générique peut arrêter plusieurs réacteurs à la fois : la corrosion sous contrainte a fait tomber la production à son plus bas niveau depuis plus de trente ans en 2022. L\'effet sur la production vient surtout après 2037 ; d\'ici là, c\'est le programme de disponibilité qui joue.',
    pour: ['L\'électricité la moins chère à produire : des réacteurs déjà amortis', 'Gagner du temps avant l\'arrivée des EPR2 (pas avant 2038)', 'Visibilité pour les contrats d\'électricité de long terme avec l\'industrie'],
    contre: ['Risques liés au vieillissement (cuves, enceintes), sous le contrôle de l\'ASNR', 'Défaut générique : plusieurs réacteurs arrêtés en même temps', 'Les associations antinucléaires y voient un pari sur la sûreté'],
    exemples: ['États-Unis : licences d\'exploitation portées à 80 ans pour plusieurs réacteurs', 'Belgique : prolongation de Doel 4 et Tihange 3 jusqu\'en 2035, décidée en 2022', 'France : corrosion sous contrainte en 2022, production nucléaire au plus bas'],
    sources: [
      { texte: 'ASNR : perspectives de fonctionnement des réacteurs d\'EDF au-delà de 60 ans (consultation, novembre 2026)', url: 'https://reglementation-controle.asnr.fr/reglementation/consultations-du-public/perspectives-de-poursuite-du-fonctionnement-des-reacteurs-d-edf-au-dela-de-60-ans' },
      { texte: 'Franceinfo : pas d\'obstacle au prolongement des réacteurs au-delà de 60 ans, selon le régulateur (octobre 2026)', url: 'https://www.franceinfo.fr/environnement/energie/nucleaire/pas-d-obstacle-au-prolongement-des-reacteurs-d-edf-au-dela-de-60-ans-assure-le-regulateur_8249716.html' },
      { texte: 'EDF : coût estimé du programme EPR2 (72,8 Md€)', url: 'https://www.edf.fr/en/the-edf-group/dedicated-sections/journalists/all-press-releases/edf-shares-its-forecasted-cost-estimate-of-the-epr2-programme-for-eu728bn' },
      { texte: 'SDES : bilan énergétique de la France en 2025', url: 'https://www.statistiques.developpement-durable.gouv.fr/bilan-energetique-de-la-france-en-2025-donnees-provisoires' },
    ],
    options: [
      { id: 'soixante', nom: 'Aller jusqu\'à 60 ans partout où c\'est sûr, sans s\'engager au-delà', description: 'La trajectoire actuelle, confirmée ; peu d\'effet avant la fin des années 2030.' },
      { id: 'quatre_vingts', nom: 'Préparer 80 ans là où l\'ASNR l\'autorisera, avec un programme de recherche sur le vieillissement', description: 'Comme aux États-Unis : de la visibilité pour EDF et pour les industriels qui signent des contrats de long terme.' },
      { id: 'production_400', nom: '60 ans et plus selon l\'ASNR, et un programme de disponibilité : environ 400 TWh par an vers 2030', description: 'Maintenance mieux organisée, hausse de puissance de certains réacteurs : une trentaine de TWh de plus, exportés ou substitués au gaz (environ 2 Md€ par an).' },
    ],
    delai: 1,
    piloter(e, a) { a.pilotage ??= {}; },
    effets: (e, o, age, a) => effetsProlongation(e, o, age, a),
    note(e, a) {
      const age = ageDe(e, a);
      const c = prolongation(a.option);
      const avis = a.pilotage?.avis === 'favorable' ? ' · avis favorable de l\'ASNR' : a.pilotage?.avis === 'reserve' ? ' · avis réservé de l\'ASNR' : '';
      return `facture énergétique allégée de ${arrondi(c.solde * rampe(age - 4, 16) * (a.pilotage?.avis === 'reserve' ? 0.6 : 1), 1)} Md€ par an${avis}`;
    },
    reaction: (e, o) => ({
      soixante: { chocs: { entrepreneurs: 1 } },
      quatre_vingts: { chocs: { entrepreneurs: 2, jeunes: -1 } },
      production_400: { chocs: { entrepreneurs: 3, salaries: 1 }, credibilite: 0.01 },
    }[o] ?? {}),
    axes: { ecologie: 0.1, marche: 0.1 },
    positionsGroupes: { EPR: 0.7, DEM: 0.6, HOR: 0.7, DR: 0.8, UDR: 0.9, RN: 0.9, LIOT: 0.5, SOC: 0.2, ECOS: -0.9, LFI: -0.7, GDR: 0.5 },
    chiffrage: 'ASNR : pas d\'obstacle identifié au-delà de 60 ans « en l\'état des connaissances », avis général attendu début 2027. Hypothèses de jeu : programme de disponibilité, une trentaine de TWh de plus vers 2030, que le bilan électrique place lui-même : exportations (environ 60 € par MWh) tant que les interconnexions le permettent, sinon production modulée ; contrats de long terme avec l\'industrie : 0,05 à 0,15 point de PIB pour l\'industrie ; investissements d\'EDF (1,5 Md€ par an), sans dépense budgétaire.',
    fiche: [
      ['Coût initial', 'Aucun pour l\'État : les travaux sont financés par EDF, entreprise publique, sur ses recettes.'],
      ['Coût annuel', 'Recherche sur le vieillissement : jusqu\'à 0,1 Md€ par an. Investissements d\'EDF : environ 1,5 Md€ par an pour le programme de disponibilité.'],
      ['Financement', 'Prix de l\'électricité (EDF) ; pas de dépense budgétaire, mais des dividendes d\'EDF moins élevés pendant les travaux.'],
      ['Déficit et dette', 'Effet direct négligeable ; plus d\'électricité exportée améliore le solde commercial, pas le budget.'],
      ['PIB et croissance', 'Électricité abondante et moins chère que les alternatives : un atout pour l\'industrie et l\'électrification.'],
      ['Emploi', 'Maintien de dizaines de milliers d\'emplois sur les sites et chez les sous-traitants.'],
      ['Court, moyen, long terme', 'Court terme : avis de l\'ASNR, programmes de travaux. Moyen terme : production en hausse (option 400 TWh). Long terme : pas de « falaise » de fermetures à partir de 2037.'],
      ['Réactions', 'Industriels et majorité de l\'opinion favorables ; écologistes et associations antinucléaires opposés ; l\'ASNR rappelle qu\'elle décidera réacteur par réacteur.'],
      ['Risques', 'Avis défavorable pour certains réacteurs, défaut générique, accident, coûts de travaux plus élevés que prévu.'],
    ],
  },

  {
    id: 'puissance_nucleaire',
    nom: 'Rester une puissance nucléaire : 100 Md€ d\'investissements en dix ans',
    categorie: 'energie', pays: FR, vehicule: 'loi',
    remplace: ['smr'],
    resume: 'Une loi de programmation de 100 Md€ sur dix ans pour toute la filière : huit EPR2 de plus, parc existant, petits réacteurs, combustible, compétences, exportations. En option, une part pour la dissuasion. Les crédits votés et dépensés se suivent dans le tableau des plans.',
    pedagogie: 'La France est le pays le plus nucléarisé au monde : 57 réacteurs, environ deux tiers de son électricité, la maîtrise de tout le cycle du combustible (Orano) et un grand constructeur (Framatome). C\'est aussi une puissance nucléaire militaire, avec la dissuasion. Mais la filière sort d\'une longue période sans construire, et le chantier de Flamanville 3 a montré ce que coûtent la perte de compétences et de savoir-faire : douze ans de retard. Rester une puissance nucléaire, c\'est financer en même temps des réacteurs (72,8 Md€ estimés par EDF pour les six premiers EPR2), le combustible, la recherche sur les petits réacteurs et la quatrième génération, et surtout des compétences : soudeurs, chaudronniers, ingénieurs. Comme tout plan pluriannuel, une loi de programmation annonce une enveloppe : les crédits sont votés chaque année et dépensés au rythme des chantiers. Les prêts et le capital apportés à EDF et Orano augmentent la dette, pas le déficit. Ce plan inclut le soutien aux petits réacteurs (il remplace la réforme « SMR ») ; il finance les huit EPR2 « en option » de la réforme EPR2 sans les compter deux fois.',
    pour: ['Électricité bas carbone et pilotable pour électrifier l\'économie', 'Souveraineté : réacteurs, combustible et compétences en France', 'Exportations et influence (réacteurs, combustible, services)'],
    contre: ['100 Md€ en dix ans : un effort budgétaire et une dette en hausse', 'Dérives de coûts et de délais (Flamanville 3, Hinkley Point C)', 'Peu d\'effet sur la production avant 2038 ; déchets et sûreté'],
    exemples: ['France : plan Messmer (1974), une cinquantaine de réacteurs en quinze ans', 'Corée du Sud : un programme continu qui garde les coûts sous contrôle', 'Chine : la plus grande flotte en construction au monde'],
    sources: [
      { texte: 'EDF : coût estimé du programme EPR2 (72,8 Md€ pour six réacteurs)', url: 'https://www.edf.fr/en/the-edf-group/dedicated-sections/journalists/all-press-releases/edf-shares-its-forecasted-cost-estimate-of-the-epr2-programme-for-eu728bn' },
      { texte: 'SFEN : programme EPR2, un plafond de 72,8 Md€ pour les six premiers réacteurs', url: 'https://www.sfen.org/rgn/programme-epr2-un-plafond-a-728-milliards-deuros-pour-les-six-premiers-reacteurs/' },
      { texte: 'SDES : bilan énergétique de la France en 2025', url: 'https://www.statistiques.developpement-durable.gouv.fr/bilan-energetique-de-la-france-en-2025-donnees-provisoires' },
    ],
    options: [
      { id: 'public', nom: '100 Md€ d\'argent public en dix ans', description: 'Dont la moitié en prêts et en capital pour EDF et Orano (dette, pas déficit). Le plus rapide et le plus sûr ; le plus lourd pour les finances publiques.' },
      { id: 'partage', nom: '100 Md€ : 50 de l\'État, 50 d\'EDF, d\'Orano et de prêts européens', description: 'Moins de dette publique ; la part privée dépend de la confiance des investisseurs et du prix de l\'électricité.' },
      { id: 'civil_militaire', nom: '100 Md€ : 70 pour la filière civile, 30 pour la dissuasion', description: 'Sous-marins de troisième génération, missiles, simulation : la « puissance nucléaire » au sens militaire aussi.' },
    ],
    delai: 1,
    appliquer(e, o) { initialiserPlan(e, 'puissance_nucleaire', configNucleaire(o)); },
    annuler(e) { arreterPlan(e, 'puissance_nucleaire'); },
    piloter(e, a) {
      const p = etatPlan(e, 'puissance_nucleaire');
      if (!p) return;
      piloterPlan(e, 'puissance_nucleaire', configNucleaire(a.option), {
        // Les compétences financées par le plan et les ingénieurs formés accélèrent les chantiers
        multiplicateurCapacite: multiplicateurTalents(e) * (1 + 0.15 * sature(p.stocks.competences ?? 0, 8)),
        realisationPrivee: Math.min(0.9, Math.max(0.3, 0.7 + 0.25 * (e.finances?.credibilite ?? 0))),
      });
    },
    effets: (e, o, age, a) => effetsNucleaire(e, o, age, a),
    note(e) {
      const p = etatPlan(e, 'puissance_nucleaire');
      if (!p) return null;
      const prive = p.privee > 0 ? ` · ${arrondi(p.priveRealise, 0)} Md€ d'EDF, d'Orano et de prêts européens sur ${arrondi(p.privee, 0)}` : '';
      return `${arrondi(p.enveloppe, 0)} Md€ annoncés · ${arrondi(p.vote, 1)} votés · ${arrondi(p.execute, 1)} dépensés${prive}`;
    },
    reaction: (e, o) => ({
      public: { chocs: { entrepreneurs: 3, salaries: 2, jeunes: -1 }, credibilite: -0.08 },
      partage: { chocs: { entrepreneurs: 3, salaries: 1, jeunes: -1 }, credibilite: -0.03 },
      civil_militaire: { chocs: { entrepreneurs: 2, salaries: 1, jeunes: -2 }, credibilite: -0.07 },
    }[o] ?? {}),
    axes: { rigueur: -0.5, ecologie: 0, securite: 0.3, marche: -0.1 },
    axesParOption: { civil_militaire: { rigueur: -0.5, securite: 0.7, marche: -0.1 }, partage: { rigueur: -0.2, securite: 0.3 } },
    positionsGroupesParOption: {
      public: { EPR: 0.4, DEM: 0.4, HOR: 0.4, DR: 0.6, UDR: 0.8, RN: 0.9, LIOT: 0.3, SOC: 0, ECOS: -1, LFI: -0.8, GDR: 0.5 },
      partage: { EPR: 0.7, DEM: 0.6, HOR: 0.7, DR: 0.7, UDR: 0.7, RN: 0.7, LIOT: 0.4, SOC: 0.1, ECOS: -1, LFI: -0.9, GDR: 0.3 },
      civil_militaire: { EPR: 0.5, DEM: 0.4, HOR: 0.5, DR: 0.7, UDR: 0.8, RN: 0.9, LIOT: 0.3, SOC: -0.1, ECOS: -1, LFI: -1, GDR: 0 },
    },
    chiffrage: 'Six EPR2 : 72,8 Md€ (EDF, décembre 2025). Hypothèses de jeu : 100 Md€ sur dix ans, répartis entre huit EPR2 de plus (35 %), parc existant (15 %), SMR et quatrième génération (15 %), combustible (15 %), compétences (12 %) et exportations (8 %) ; 30 % pour la dissuasion dans l\'option civile et militaire ; montée en charge sur trois ans ; l\'électricité en plus (parc existant plus disponible, nouveaux réacteurs) passe par le bilan électrique : elle n\'enrichit la balance commerciale que si elle trouve preneur (interconnexions, électrification) ; huit réacteurs de plus en service de 2041 à 2050 environ.',
    fiche: [
      ['Coût initial', 'Faible à l\'annonce : la loi de programmation fixe l\'enveloppe ; les crédits sont ouverts chaque année.'],
      ['Coût annuel', 'Environ 10 Md€ par an d\'argent public à plein régime (5 Md€ si la moitié vient d\'EDF, d\'Orano et de l\'Europe), dont près de la moitié en prêts et en capital.'],
      ['Financement', 'Emprunt ; les prêts à EDF et à Orano seront remboursés sur la vente d\'électricité et de combustible.'],
      ['Déficit et dette', 'Déficit : +0,1 à +0,2 point de PIB par an (les dépenses hors prêts) ; dette : jusqu\'à +100 Md€ en dix ans, dont la moitié est un actif (prêts et capital).'],
      ['PIB et croissance', 'Chantiers et commandes à l\'industrie tout de suite ; électricité supplémentaire (parc existant) dans quelques années ; nouveaux réacteurs après 2040.'],
      ['Emploi', 'Plusieurs dizaines de milliers d\'emplois dans la filière, qui doit recruter massivement (soudeurs, ingénieurs, techniciens).'],
      ['Court, moyen, long terme', 'Court terme : formation, commandes, combustible. Moyen terme : parc existant plus productif, premiers petits réacteurs, contrats à l\'export. Long terme : huit EPR2 de plus, souveraineté énergétique pour la seconde moitié du siècle.'],
      ['Réactions', 'Droite, RN et industriels très favorables ; écologistes opposés ; Commission européenne attentive aux aides d\'État ; partenaires intéressés par l\'offre française.'],
      ['Risques', 'Dérive des coûts et des délais, pénurie de compétences, défaut générique, contentieux européen sur les aides, crédits gelés si la trajectoire budgétaire dérape.'],
    ],
  },

  {
    id: 'stockage_energie',
    nom: 'Investir dans le stockage de l\'énergie',
    categorie: 'energie', pays: FR, vehicule: 'PLF',
    resume: 'Batteries, stations de pompage (STEP), stockage de chaleur : garder l\'électricité produite à bas prix pour les heures de pointe, au lieu de brûler du gaz ou d\'importer.',
    pedagogie: 'Fin 2025, la France disposait d\'environ 1,5 GW de batteries raccordées (ADEME) et de 5 GW de stations de transfert d\'énergie par pompage (STEP), surtout dans les Alpes. Avec plus de solaire, les prix de l\'électricité deviennent nuls ou négatifs en milieu de journée et grimpent le soir : stocker permet d\'exporter ou de consommer aux bonnes heures, et d\'allumer moins de centrales à gaz. Le projet de PPE3 prévoit environ 1,7 GW de STEP en plus d\'ici 2035 mais pas d\'objectif chiffré pour les batteries ; la filière en demande 10 GW en 2030 et 15 GW en 2035. Les batteries se construisent en un ou deux ans, mais leurs cellules viennent surtout de Chine ; une STEP demande près de dix ans et des sites rares. Le stockage de chaleur sert l\'industrie, qui consomme beaucoup de gaz pour chauffer.',
    pour: ['Moins de gaz importé et plus d\'électricité exportée aux heures chères', 'Moins de gaspillage d\'électricité solaire', 'Un réseau plus stable'],
    contre: ['Cellules de batteries surtout chinoises', 'STEP longues à construire, peu de sites', 'Coût public des contrats de soutien'],
    exemples: ['Royaume-Uni et Californie : plusieurs gigawatts de batteries en quelques années', 'Suisse : STEP de Nant de Drance (900 MW), mise en service en 2022', 'Allemagne : appels d\'offres pour coupler solaire et batteries'],
    sources: [
      { texte: 'Data-ENR : stockage par batteries en France, les grands chiffres', url: 'https://data-enr.fr/stockage' },
      { texte: 'France Renouvelables : stockage et flexibilités', url: 'https://www.france-renouvelables.fr/stockage-et-flexibiltes/' },
      { texte: 'Projet de programmation pluriannuelle de l\'énergie (PPE3)', url: 'https://www.consultations-publiques.developpement-durable.gouv.fr/IMG/pdf/02__projet_de_ppe_3.pdf' },
    ],
    options: [
      { id: 'batteries', nom: '10 GW de batteries en 2030 par appels d\'offres (environ 0,5 Md€ par an de soutien)', description: 'Rapide : environ 1 Md€ par an de gaz évité et d\'électricité mieux vendue au bout de quatre ans ; cellules importées.' },
      { id: 'step', nom: '2 GW de STEP en plus avec EDF (environ 0,25 Md€ par an de l\'État pendant dix ans)', description: 'Technologie française, durable (80 ans), mais rien avant six ou sept ans.' },
      { id: 'complet', nom: 'Batteries, STEP et stockage de chaleur pour l\'industrie (environ 1,2 Md€ par an)', description: 'Le plus complet : jusqu\'à 1,9 Md€ par an de solde énergétique à terme.' },
    ],
    delai: 2,
    effets: (e, o, age, a) => effetsStockage(e, o, age, a),
    note(e, a) {
      const r = effetsStockage(e, a.option, ageDe(e, a), a);
      return `facture énergétique allégée de ${arrondi(r.soldeEnergie, 2)} Md€ par an · ${arrondi(r.emissionsEvitees, 1)} Mt de CO2 évitées`;
    },
    reaction: (e, o) => ({
      batteries: { chocs: { entrepreneurs: 2, jeunes: 1 } },
      step: { chocs: { entrepreneurs: 1, jeunes: 1, agriculteurs: -1 } },
      complet: { chocs: { entrepreneurs: 2, jeunes: 2 }, credibilite: -0.01 },
    }[o] ?? {}),
    axes: { ecologie: 0.5, rigueur: -0.2 },
    positionsGroupes: { EPR: 0.7, DEM: 0.6, HOR: 0.6, DR: 0.4, UDR: 0.3, RN: 0.3, LIOT: 0.5, SOC: 0.6, ECOS: 0.9, LFI: 0.6, GDR: 0.6 },
    chiffrage: 'Batteries raccordées : environ 1,5 GW fin 2025 (ADEME) ; STEP : environ 5 GW ; demande de la filière : 10 GW de batteries en 2030. Hypothèses de jeu : 0,5 à 1,2 Md€ par an de soutien public ; solde énergétique amélioré de 1 Md€ par an (batteries, en quatre ans), 0,6 Md€ (STEP, après six ans), 0,3 Md€ (chaleur) ; cellules importées les premières années (+0,1 % d\'importations).',
    fiche: [
      ['Coût initial', 'Appels d\'offres et études : premières batteries en service en un ou deux ans ; STEP en six à dix ans.'],
      ['Coût annuel', '0,25 à 1,2 Md€ par an de soutien public (contrats de capacité, part de l\'État dans les STEP).'],
      ['Financement', 'Budget de l\'État ; les opérateurs (EDF, développeurs) financent le reste et se rémunèrent sur le marché.'],
      ['Déficit et dette', 'Plus 0,01 à 0,04 point de PIB de déficit par an.'],
      ['PIB et croissance', 'Moins de gaz importé, de l\'électricité mieux valorisée : un gain pour le solde commercial plus que pour la croissance.'],
      ['Emploi', 'Quelques milliers d\'emplois de chantier et d\'exploitation.'],
      ['Court, moyen, long terme', 'Court terme : batteries. Moyen terme : stockage de chaleur dans l\'industrie. Long terme : STEP, durables plusieurs générations.'],
      ['Réactions', 'Filière, écologistes et gestionnaire du réseau favorables ; riverains parfois opposés aux STEP et aux sites de batteries.'],
      ['Risques', 'Dépendance aux cellules chinoises, incendie de batteries, STEP bloquées par les recours, prix de l\'électricité qui rend les projets moins rentables.'],
    ],
  },
];

// ======================================================================
// ÉVÉNEMENTS
// ======================================================================
const enCours = (e, id, options, ageMin = 0) => { const a = enVigueur(e, id, options); return !!a && ageDe(e, a) >= ageMin; };

export const EVENEMENTS_COMPETITIVITE = [
  {
    id: 'zones_aides_regionales', titre: 'Zones franches industrielles : la Commission européenne met en garde', pays: FR, unique: true,
    condition: (e) => enCours(e, 'zones_industrielles_strategiques', ['zones_franches'], 1),
    probabilite: () => 0.45,
    description: () => 'Pour Bruxelles, dix ans sans impôt pour les nouvelles usines dépassent les plafonds d\'aides à finalité régionale, sauf dans les régions en difficulté prévues par la carte française des aides. Les aides aux technologies propres restent possibles dans le cadre du pacte pour une industrie propre (CISAF, 2025), sous conditions.',
    choix: [
      { id: 'credit', texte: 'Transformer l\'exonération en crédit d\'impôt à l\'investissement, plafonné', effets: (e) => { basculer(e, 'zones_industrielles_strategiques', 'credit_impot'); return { relations: { ue: 2 }, chocs: { entrepreneurs: -1 }, texte: 'L\'aide porte désormais sur les investissements, dans les plafonds européens. Moins d\'aubaine, mais moins attractif pour les très grands projets.' }; } },
      { id: 'limiter', texte: 'Limiter les zones aux régions éligibles aux aides régionales', effets: (e) => { drapeau(e, 'zones_industrielles_strategiques', 'limite'); return { relations: { ue: 1 }, chocs: { entrepreneurs: -1, salaries: 1 }, texte: 'Les zones se concentrent dans les régions industrielles en difficulté : coût réduit de 40 %, effet réduit de 30 %.' }; } },
      { id: 'maintenir', texte: 'Maintenir le dispositif et le défendre', effets: () => ({ relations: { ue: -4, allemagne: -1 }, credibilite: -0.03, influence: -0.5, texte: 'Une enquête approfondie est ouverte. Les entreprises savent qu\'elles pourraient devoir rembourser.' }) },
    ],
  },
  {
    id: 'zones_transferts_usines', titre: 'Des usines déménagent de quelques kilomètres pour entrer dans une zone', pays: FR, unique: true,
    condition: (e) => enCours(e, 'zones_industrielles_strategiques', ['zones_franches', 'credit_impot'], 4),
    probabilite: () => 0.15,
    description: () => 'Un sous-traitant automobile ferme son site pour rouvrir à 30 km, dans une zone avantagée, et le compte comme une « implantation nouvelle ». Les élus des communes voisines dénoncent une concurrence entre territoires payée par l\'État.',
    choix: [
      { id: 'interdire', texte: 'Exclure les transferts d\'activité : seuls les emplois nouveaux sont aidés', effets: (e) => { drapeau(e, 'zones_industrielles_strategiques', 'antiTransfert'); return { chocs: { salaries: 1, entrepreneurs: -1 }, credibilite: 0.01, texte: 'Le coût baisse de 15 % : il ne finance plus que de vraies implantations.' }; } },
      { id: 'tolerer', texte: 'Laisser faire : l\'usine reste en France', effets: (e) => { drapeau(e, 'zones_industrielles_strategiques', 'aubaine'); return { chocs: { salaries: -1, fonctionnaires: -1 }, texte: 'D\'autres entreprises suivent l\'exemple : le coût augmente de 10 % sans emploi en plus.' }; } },
    ],
  },
  {
    id: 'impots_production_maires', titre: 'Impôts de production : les maires réclament une compensation garantie', pays: FR, unique: true,
    condition: (e) => enCours(e, 'baisse_impots_production', ['vingt', 'vingt_finance'], 1),
    probabilite: () => 0.4,
    description: () => 'La baisse de la CFE et des taxes foncières des sites industriels prive les communes et les intercommunalités d\'une partie de leurs ressources. L\'Association des maires de France réclame une compensation intégrale et dynamique. À noter : pour le déficit public, compenser une collectivité ne coûte rien de plus, l\'État et les collectivités faisant partie des mêmes administrations publiques ; c\'est l\'autonomie des communes et le lien avec les entreprises de leur territoire qui sont en jeu.',
    choix: [
      { id: 'tva', texte: 'Compenser par une part de TVA, qui évolue avec l\'économie', effets: () => ({ chocs: { fonctionnaires: 1, retraites: 1 }, credibilite: -0.01, texte: 'Les maires sont rassurés, mais perdent l\'intérêt fiscal à accueillir des usines.' }) },
      { id: 'figee', texte: 'Compensation figée au niveau de 2026', effets: () => ({ chocs: { fonctionnaires: -2, retraites: -1 }, opinion: { retraites: -1 }, texte: 'Les communes industrielles voient leurs ressources s\'éroder avec l\'inflation ; certaines augmentent la taxe foncière des ménages.' }) },
      { id: 'recentrer', texte: 'Revenir à la seule suppression de la CVAE et de la C3S', effets: (e) => { basculer(e, 'baisse_impots_production', 'cvae_c3s'); return { chocs: { entrepreneurs: -3, fonctionnaires: 1 }, credibilite: -0.02, texte: 'La baisse passe de 20 à environ 9 Md€ ; les industriels dénoncent un engagement non tenu.' }; } },
    ],
  },
  {
    id: 'charges_trappe_bas_salaires', titre: 'Allègements près du SMIC : la « trappe à bas salaires » en débat', pays: FR, unique: true,
    condition: (e) => enCours(e, 'baisse_charges_salaires', ['smic'], 6),
    probabilite: () => 0.15,
    description: () => 'Plus les allègements sont concentrés au niveau du SMIC, plus une augmentation coûte cher à l\'employeur : un salaire qui passe de 1 à 1,2 SMIC peut faire perdre une large part de l\'allègement. Des économistes estiment que cela freine les augmentations ; les syndicats dénoncent des carrières bloquées.',
    choix: [
      { id: 'lisser', texte: 'Étaler la sortie des allègements jusqu\'à 2 SMIC (1 Md€ de plus par an)', effets: () => ({ depensesTemporaires: [{ poste: 'travailEmploi', valeur: 1, duree: 40 }], chocs: { salaries: 2, entrepreneurs: 1 }, texte: 'Les augmentations coûtent moins cher aux employeurs ; le dispositif coûte un peu plus.' }) },
      { id: 'maintenir', texte: 'Maintenir : l\'emploi peu qualifié d\'abord', effets: () => ({ chocs: { salaries: -1 }, texte: 'Le débat revient à chaque revalorisation du SMIC.' }) },
    ],
  },
  {
    id: 'banque_export_grand_contrat', titre: 'Un grand contrat à l\'export dépend du financement', pays: FR, unique: true,
    condition: (e) => enCours(e, 'banque_export', ['banque', 'europeenne'], 4) && !entree(e, 'banque_export')?.pilotage?.refus,
    probabilite: () => 0.12,
    description: () => 'Un pays d\'Asie du Sud-Est veut acheter une ligne de métro automatique et des trains à un consortium français, mais un concurrent coréen propose un prêt sur quinze ans à taux bas. Le contrat, environ 4 Md€, se jouera sur le financement.',
    choix: [
      { id: 'financer', texte: 'La banque d\'export prête 3 Md€ à l\'acheteur', effets: (e) => { poserChoc(e, 'banque_export', 12, { exportations: 0.25 }); return { acquisition: 3, influence: 0.5, chocs: { salaries: 1, entrepreneurs: 1 }, texte: 'Le contrat est signé : environ 1,5 Md€ d\'exportations par an pendant trois ans. Le prêt sera remboursé si l\'acheteur paie.' }; } },
      { id: 'garantie', texte: 'Seulement une garantie publique : aux banques privées de prêter', effets: (e) => { poserChoc(e, 'banque_export', 8, { exportations: 0.1 }); return { texte: 'Le consortium n\'obtient qu\'une partie du marché, le reste part en Corée.' }; } },
    ],
  },
  {
    id: 'banque_export_defaut', titre: 'Un pays acheteur ne rembourse plus ses crédits à l\'export', pays: FR, unique: true,
    condition: (e) => enCours(e, 'banque_export', ['banque', 'europeenne'], 10),
    probabilite: () => 0.05,
    description: () => 'Frappé par une crise de change, un pays client suspend le remboursement de ses dettes extérieures, dont 2 Md€ prêtés ou garantis par la banque d\'export française.',
    choix: [
      { id: 'restructurer', texte: 'Restructurer la dette avec le Club de Paris', effets: () => ({ depensesExceptionnelles: 1.2, relations: { afrique: 2 }, influence: 0.5, texte: 'Une perte de 1,2 Md€, mais le pays redevient solvable et reste un client.' }) },
      { id: 'exiger', texte: 'Exiger le remboursement intégral', effets: () => ({ depensesExceptionnelles: 0.6, relations: { afrique: -3, chine: 1 }, influence: -1, texte: 'Le pays se tourne vers des prêteurs chinois ; la France récupère une partie de sa créance.' }) },
      { id: 'prudence', texte: 'Durcir les règles de prêt de la banque', effets: (e) => { drapeau(e, 'banque_export', 'prudente'); return { depensesExceptionnelles: 1, chocs: { entrepreneurs: -1 }, credibilite: 0.01, texte: 'Pertes futures divisées par deux, mais 15 % de contrats en moins.' }; } },
    ],
  },
  {
    id: 'banque_europeenne_siege', titre: 'Banque européenne d\'export : Berlin et Rome posent leurs conditions', pays: FR, unique: true,
    condition: (e) => enCours(e, 'banque_export', ['europeenne'], 2),
    probabilite: () => 0.5,
    description: () => 'L\'Allemagne et l\'Italie acceptent d\'étudier une banque européenne d\'export, mais l\'Allemagne veut son siège à Francfort et des règles de prêt strictes ; les pays « frugaux » refusent tout capital européen nouveau.',
    choix: [
      { id: 'compromis', texte: 'Accepter Francfort et des règles strictes', effets: () => ({ relations: { allemagne: 3, ue: 2, italie: 1 }, influence: -0.3, texte: 'L\'accord est signé à trois, ouvert aux autres pays volontaires.' }) },
      { id: 'paris', texte: 'Exiger le siège à Paris', effets: (e) => { drapeau(e, 'banque_export', 'refus'); return { relations: { allemagne: -2, italie: -1 }, influence: -0.5, texte: 'Les négociations échouent : pas de banque européenne.' }; } },
      { id: 'national', texte: 'Renoncer et renforcer Bpifrance Assurance Export', effets: (e) => { basculer(e, 'banque_export', 'renforcer'); return { relations: { allemagne: -1 }, texte: 'Plus de garanties et de conseillers, sans nouvelle banque.' }; } },
    ],
  },
  {
    id: 'export_avions_combat', titre: 'Un pays du Golfe veut des avions de combat, avec des contreparties', pays: FR, unique: true,
    condition: (e) => enCours(e, 'plan_export_filieres', ['six', 'souverainete'], 3),
    probabilite: () => 0.1,
    description: () => 'Un pays du Golfe négocie une commande d\'une quarantaine d\'avions de combat, environ 8 Md€. Il demande un assemblage partiel sur son sol et des transferts de technologie. Des ONG dénoncent son rôle dans un conflit régional.',
    choix: [
      { id: 'accepter', texte: 'Signer, avec assemblage partiel sur place', effets: (e) => { poserChoc(e, 'plan_export_filieres', 16, { exportations: 0.3 }); return { relations: { golfe: 4 }, influence: 1, chocs: { salaries: 1, jeunes: -1 }, texte: 'Le contrat est signé : des livraisons pendant quatre ans, une partie de la valeur ajoutée sur place.' }; } },
      { id: 'france', texte: 'Signer, sans transfert de technologie ni assemblage sur place', effets: (e) => { poserChoc(e, 'plan_export_filieres', 16, { exportations: 0.15 }); return { relations: { golfe: 1 }, texte: 'L\'acheteur réduit sa commande de moitié et se tourne vers un concurrent pour le reste.' }; } },
      { id: 'refuser', texte: 'Refuser tant que le conflit dure', effets: () => ({ relations: { golfe: -5 }, influence: -0.5, chocs: { jeunes: 1, entrepreneurs: -1 }, texte: 'Les ONG saluent la décision ; les industriels perdent un contrat important.' }) },
    ],
  },
  {
    id: 'export_droits_douane', titre: 'Droits de douane sur le cognac, le vin et les cosmétiques', pays: FR, unique: true,
    condition: (e) => enCours(e, 'plan_export_filieres', ['six', 'savoir_faire'], 2),
    probabilite: () => 0.12,
    description: () => 'Un grand partenaire relève ses droits de douane sur les vins, les spiritueux et les cosmétiques européens, en représailles à une décision de Bruxelles. Comme la Chine sur le cognac en 2024 et 2025, il vise des produits français très exposés.',
    choix: [
      { id: 'riposte', texte: 'Demander une riposte européenne', effets: (e) => { poserChoc(e, 'plan_export_filieres', 8, { exportations: -0.3 }); return { relations: { ue: 2, etatsUnis: -3, chine: -3 }, chocs: { agriculteurs: -1 }, texte: 'L\'escalade dure deux ans ; les exportations de la filière reculent.' }; } },
      { id: 'negocier', texte: 'Négocier des exemptions produit par produit', effets: (e) => { poserChoc(e, 'plan_export_filieres', 8, { exportations: -0.15 }); return { relations: { ue: -1 }, chocs: { agriculteurs: -1, entrepreneurs: 1 }, texte: 'Le cognac obtient un prix minimum en échange de la levée des droits ; les vins restent taxés.' }; } },
      { id: 'diversifier', texte: 'Aider les exportateurs à se tourner vers l\'Inde, le Golfe et l\'Afrique (0,3 Md€)', effets: (e) => { poserChoc(e, 'plan_export_filieres', 6, { exportations: -0.2 }); return { depensesExceptionnelles: 0.3, relations: { golfe: 1 }, texte: 'Les pertes sont en partie compensées par de nouveaux marchés au bout de dix-huit mois.' }; } },
    ],
  },
  {
    id: 'partenariat_moteur_inde', titre: 'Inde : un moteur d\'avion de combat développé avec un industriel français', pays: FR, unique: true,
    condition: (e) => enCours(e, 'partenariats_emergents', ['inde', 'cinq'], 4),
    probabilite: () => 0.12,
    description: () => 'New Delhi veut développer avec un motoriste français le moteur de son futur avion de combat, et exige la propriété intellectuelle et la fabrication en Inde. C\'est le prix d\'un partenariat de long terme avec la première population du monde.',
    choix: [
      { id: 'transferer', texte: 'Accepter les transferts de technologie', effets: (e) => { poserChoc(e, 'partenariats_emergents', 20, { exportations: 0.3 }); return { relations: { inde: 6, chine: -1 }, influence: 1, texte: 'Un contrat de plusieurs milliards sur vingt ans ; l\'Inde pourra un jour concurrencer le motoriste français.' }; } },
      { id: 'proteger', texte: 'Partager la fabrication, garder la propriété intellectuelle', effets: (e) => { drapeau(e, 'partenariats_emergents', 'protege'); return { relations: { inde: -2 }, texte: 'Les négociations s\'enlisent ; le partenariat perd un peu de son élan.' }; } },
    ],
  },
  {
    id: 'partenariat_transferts_cles', titre: 'Partenariats : les industriels s\'inquiètent des transferts de technologie', pays: FR, unique: true,
    condition: (e) => enCours(e, 'partenariats_emergents', ['cinq', 'afrique_mediterranee'], 6),
    probabilite: () => 0.1,
    description: () => 'Les partenaires exigent de plus en plus de production locale et de transferts de savoir-faire. Les syndicats de la métallurgie craignent que des sous-traitants français perdent leurs marchés au profit des nouvelles usines.',
    choix: [
      { id: 'liste', texte: 'Établir une liste de technologies protégées', effets: (e) => { drapeau(e, 'partenariats_emergents', 'protege'); return { chocs: { salaries: 1 }, relations: { inde: -1, mercosur: -1 }, texte: 'Les exportations attendues baissent de 20 % ; les savoir-faire clés restent en France.' }; } },
      { id: 'ouvrir', texte: 'Accepter : la croissance est chez eux', effets: () => ({ chocs: { salaries: -2, entrepreneurs: 1 }, influence: 0.5, texte: 'Les grands groupes gagnent des marchés ; quelques sous-traitants souffrent.' }) },
    ],
  },
  {
    id: 'delais_decision_tacite', titre: 'Décision tacite : le Conseil d\'État interroge la Cour de justice de l\'Union', pays: FR, unique: true,
    condition: (e) => enCours(e, 'delais_investissements', ['silence_accord'], 2),
    probabilite: () => 0.4,
    description: () => 'Saisi par des associations, le Conseil d\'État demande à la Cour de justice de l\'Union si une autorisation réputée accordée faute de réponse est compatible avec la directive sur l\'évaluation environnementale, qui exige une décision motivée. En attendant, les autorisations tacites sont fragiles.',
    choix: [
      { id: 'explicite', texte: 'Revenir à une décision explicite en six mois au plus', effets: (e) => { basculer(e, 'delais_investissements', 'six_mois'); return { relations: { ue: 1 }, credibilite: 0.01, texte: 'La sécurité juridique revient ; il faudra des instructeurs en plus pour tenir les délais.' }; } },
      { id: 'attendre', texte: 'Maintenir le dispositif en attendant la Cour', effets: (e) => { drapeau(e, 'delais_investissements', 'contentieux'); return { chocs: { entrepreneurs: -1, jeunes: -1 }, texte: 'Les investisseurs attendent la décision : l\'accélération des projets est divisée par deux.' }; } },
    ],
  },
  {
    id: 'asnr_avis_60_ans', titre: 'L\'ASNR rend son avis sur les réacteurs au-delà de 60 ans', pays: FR, unique: true,
    condition: (e) => enCours(e, 'prolongation_nucleaire', null, 1),
    probabilite: () => 0.4,
    description: () => 'L\'Autorité de sûreté nucléaire et de radioprotection ne voit pas d\'obstacle de principe au fonctionnement au-delà de 60 ans, mais demande de nouveaux travaux (tenue aux canicules et aux inondations, contrôles des cuves), réacteur par réacteur. Il faut choisir le rythme.',
    choix: [
      { id: 'tout', texte: 'Appliquer toutes les prescriptions rapidement, quitte à arrêter des réacteurs plus longtemps', effets: (e) => { drapeau(e, 'prolongation_nucleaire', 'avis', 'favorable'); poserChoc(e, 'prolongation_nucleaire', 8, { soldeEnergie: -1.5 }); return { credibilite: 0.01, chocs: { jeunes: 1 }, texte: 'Deux ans de production en baisse (environ 1,5 Md€ par an d\'importations en plus), puis une prolongation sécurisée.' }; } },
      { id: 'etaler', texte: 'Étaler les travaux sur dix ans', effets: (e) => { drapeau(e, 'prolongation_nucleaire', 'avis', 'reserve'); return { chocs: { jeunes: -1, entrepreneurs: 1 }, texte: 'Pas d\'arrêts supplémentaires, mais l\'ASNR n\'autorisera pas tous les réacteurs : moins de production à long terme.' }; } },
    ],
  },
  {
    id: 'nucleaire_defaut_generique', titre: 'Un défaut découvert sur plusieurs réacteurs', pays: FR, unique: true,
    condition: (e) => enCours(e, 'prolongation_nucleaire', null, 4),
    probabilite: () => 0.03,
    description: () => 'Comme la corrosion sous contrainte en 2022, un défaut est découvert sur un réacteur et pourrait concerner tous ceux de la même série. L\'ASNR demande des contrôles.',
    choix: [
      { id: 'arreter', texte: 'Arrêter tous les réacteurs concernés pour contrôle', effets: (e) => { poserChoc(e, 'prolongation_nucleaire', 4, { soldeEnergie: -5 }); return { energie: 1.04, chocPIB: -0.1, credibilite: 0.01, texte: 'Un an de production en forte baisse : environ 5 Md€ d\'importations d\'électricité et de gaz en plus.' }; } },
      { id: 'etaler', texte: 'Contrôler au fil des arrêts programmés', effets: (e) => { poserChoc(e, 'prolongation_nucleaire', 8, { soldeEnergie: -1.5 }); return { chocs: { jeunes: -2, retraites: -1 }, opinion: { jeunes: -1 }, texte: 'Moins de pertes de production, mais l\'opinion doute de la sûreté.' }; } },
    ],
  },
  {
    id: 'nucleaire_appel_offres', titre: 'Un pays européen choisit son fournisseur de réacteurs', pays: FR, unique: true,
    condition: (e) => { const p = etatPlan(e, 'puissance_nucleaire'); return !!p?.actif && enCours(e, 'puissance_nucleaire', null, 8) && (p.stocks.export ?? 0) > 1; },
    probabilite: () => 0.08,
    description: () => 'Un pays européen hésite entre EDF, l\'américain Westinghouse et le coréen KHNP pour deux grands réacteurs. KHNP, qui a remporté le contrat tchèque en 2024, promet un prix bas et un calendrier serré.',
    choix: [
      { id: 'financement', texte: 'Offre avec un prêt public de 5 Md€', effets: (e) => { poserChoc(e, 'puissance_nucleaire', 24, { exportations: 0.3 }); return { acquisition: 5, relations: { ue: 1 }, influence: 1, texte: 'EDF l\'emporte : six ans de commandes pour la filière, un prêt à rembourser sur la vente d\'électricité.' }; } },
      { id: 'consortium', texte: 'Consortium européen avec les industriels du pays', effets: (e) => { poserChoc(e, 'puissance_nucleaire', 24, { exportations: 0.15 }); return { relations: { ue: 2 }, influence: 0.5, texte: 'EDF gagne en partageant le contrat : moins de commandes pour la France, mais un allié industriel.' }; } },
    ],
  },
  {
    id: 'maths_postes_vacants', titre: 'Concours : des postes de professeurs de mathématiques toujours vacants', pays: FR, unique: true,
    condition: (e) => enCours(e, 'maths_sciences_informatique', ['plan_maths', 'complet'], 2),
    probabilite: () => 0.35,
    description: () => 'Malgré le plan, près d\'un quart des postes du concours de mathématiques restent non pourvus, comme en 2025. Les heures en plus prévues au collège risquent de ne pas être assurées.',
    choix: [
      { id: 'primes', texte: 'Prime de 300 € par mois pour les professeurs de sciences (0,4 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'education', valeur: 0.4, duree: 40 }], chocs: { fonctionnaires: 1 }, texte: 'Les candidats reviennent peu à peu ; le plan garde son ambition.' }) },
      { id: 'reconversion', texte: 'Ouvrir les postes aux ingénieurs en reconversion et aux contractuels', effets: (e) => { drapeau(e, 'maths_sciences_informatique', 'facteur', 0.9); return { chocs: { fonctionnaires: -1 }, texte: 'Les postes sont pourvus, mais tous les nouveaux professeurs ne sont pas formés à enseigner : effets un peu plus faibles.' }; } },
      { id: 'reduire', texte: 'Réduire les heures supplémentaires prévues', effets: (e) => { drapeau(e, 'maths_sciences_informatique', 'facteur', 0.7); return { chocs: { jeunes: -1 }, texte: 'Le plan est moins ambitieux : progrès des élèves réduits de 30 %.' }; } },
    ],
  },
  {
    id: 'maths_premiers_resultats', titre: 'Évaluations : les élèves progressent en mathématiques', pays: FR, unique: true,
    condition: (e) => enCours(e, 'maths_sciences_informatique', null, 16),
    probabilite: () => 0.2,
    description: () => 'Pour la première fois depuis vingt ans, les élèves de CM1 et de 4e progressent aux évaluations nationales de mathématiques. La France reste sous la moyenne européenne.',
    choix: [
      { id: 'lycee', texte: 'Étendre le plan au lycée (0,5 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'education', valeur: 0.5, duree: 40 }], chocs: { jeunes: 1, fonctionnaires: 1 }, opinion: { jeunes: 1 }, texte: 'Plus de mathématiques pour tous les lycéens, y compris dans les filières technologiques.' }) },
      { id: 'saluer', texte: 'Saluer les résultats et poursuivre', effets: () => ({ opinion: { fonctionnaires: 1 }, texte: 'Les professeurs voient leur travail reconnu.' }) },
    ],
  },
  {
    id: 'ingenieurs_depart_etranger', titre: 'Jeunes ingénieurs : départs à l\'étranger et vers la finance', pays: FR, unique: true,
    condition: (e) => enCours(e, 'ecoles_ingenieurs', null, 12),
    probabilite: () => 0.12,
    description: () => 'Une enquête montre qu\'une part croissante des nouveaux diplômés part travailler à l\'étranger, où les salaires sont plus élevés, ou dans la finance et le conseil. L\'industrie peine toujours à recruter.',
    choix: [
      { id: 'prime', texte: 'Prime aux jeunes ingénieurs qui rejoignent l\'industrie (0,3 Md€ par an pendant cinq ans)', effets: () => ({ depensesTemporaires: [{ poste: 'travailEmploi', valeur: 0.3, duree: 20 }], chocs: { jeunes: 1, entrepreneurs: 1 }, texte: 'L\'industrie attire un peu plus de jeunes diplômés.' }) },
      { id: 'laisser', texte: 'Laisser faire : la mobilité fait partie du métier', effets: (e) => { drapeau(e, 'ecoles_ingenieurs', 'facteur', 0.85); return { texte: '15 % des diplômés en plus ne travaillent pas pour l\'économie française.' }; } },
    ],
  },
  {
    id: 'stockage_incendie', titre: 'Incendie dans un site de batteries', pays: FR, unique: true,
    condition: (e) => enCours(e, 'stockage_energie', ['batteries', 'complet'], 4),
    probabilite: () => 0.06,
    description: () => 'Un incendie se déclare dans un site de stockage par batteries ; les riverains sont confinés pendant deux jours. L\'accident rappelle celui de Moss Landing, en Californie, en janvier 2025. Des élus demandent un moratoire.',
    choix: [
      { id: 'normes', texte: 'Renforcer les normes : distances, détection, compartiments', effets: (e) => { drapeau(e, 'stockage_energie', 'normes'); return { chocs: { jeunes: 1 }, credibilite: 0.01, texte: 'Les projets coûtent 10 % de plus mais se poursuivent.' }; } },
      { id: 'moratoire', texte: 'Moratoire sur les nouveaux sites de batteries', effets: (e) => { drapeau(e, 'stockage_energie', 'moratoire'); return { chocs: { retraites: 1, entrepreneurs: -2 }, texte: 'Les batteries prévues ne seront construites qu\'à moitié.' }; } },
      { id: 'maintenir', texte: 'Maintenir le rythme', effets: () => ({ chocs: { retraites: -1, jeunes: -1 }, opinion: { retraites: -1 }, texte: 'Les recours des riverains se multiplient.' }) },
    ],
  },
];

