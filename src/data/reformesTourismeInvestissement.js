/**
 * Deux réformes proposées par le joueur (décembre 2026) :
 *
 * 1. Une taxe de 15 € par touriste étranger qui entre en France, pendant dix
 *    ans, affectée au désendettement, en échange d'un petit guide des
 *    monuments et des lieux emblématiques qui coûte moins que la taxe.
 * 2. 500 Md€ d'investissements des grandes entreprises en cinq ans, sans
 *    aucun impôt : ni sur les sommes investies et les nouveaux sites, ni sur
 *    les salaires des emplois créés.
 *
 * Les montants de départ sont sourcés ; les comportements (élasticités,
 * effet d'aubaine, emplois par milliard investi) sont des hypothèses de jeu,
 * signalées comme telles dans les fiches.
 */
import { sature } from './reformesSouverainete.js';

const FR = ['france'];
const prix = (e) => e.macro.niveauPrix / 100;
const arrondi = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const entree = (e, id) => e.reformes?.actives?.find((a) => a.id === id && !a.diplomatique) ?? null;

/** Retire une réforme en vigueur (décision prise lors d'un événement). */
function retirer(e, id) {
  const a = entree(e, id);
  if (!a) return;
  const def = REFORMES_TOURISME_INVESTISSEMENT.find((r) => r.id === id);
  if (a.appliquee) def?.annuler?.(e, a.option);
  e.reformes.actives = e.reformes.actives.filter((x) => x !== a);
}
/** Change l'option d'une réforme en vigueur (décision prise lors d'un événement). */
function basculer(e, id, option) {
  const a = entree(e, id);
  if (a) a.option = option;
}

// ======================================================================
// 1. TAXE D'ENTRÉE DES TOURISTES AFFECTÉE AU DÉSENDETTEMENT
// ======================================================================
/** Visiteurs internationaux en 2025 (millions, estimation Atout France), recettes (Md€) et dépense moyenne par séjour (€). */
export const TOURISME_2025 = { visiteurs: 102, recettes: 77.5, depenseMoyenne: 760 };
export const TAXE_TOURISTE = 15;
const DUREE_TAXE = 40; // trimestres : dix ans

/**
 * Paramètres par option (hypothèses de jeu) :
 *  - part : part des visiteurs concernés (les non-Européens, Britanniques et Suisses compris, ≈ 30 %) ;
 *  - collecte : part effectivement collectée (sans contrôle aux frontières intérieures de l'espace
 *    Schengen, la taxe des Européens passe par les hébergements marchands ; sur les billets pour les autres) ;
 *  - guide : coût d'un guide par visiteur (papier traduit et distribué, ou application) ;
 *  - recul : baisse de la fréquentation concernée (15 € sur un séjour de 760 € en moyenne, atténuée par le guide) ;
 *  - partRecettes : part des recettes touristiques venant des visiteurs concernés.
 */
const TAXE = {
  tous: { part: 1, collecte: 0.65, guide: 2, recul: 0.008, partRecettes: 1, gestion: 0.08 },
  hors_ue: { part: 0.3, collecte: 0.95, guide: 2, recul: 0.004, partRecettes: 0.4, gestion: 0.04 },
  hors_ue_numerique: { part: 0.3, collecte: 0.95, guide: 0.3, recul: 0.005, partRecettes: 0.4, gestion: 0.04 },
};

/** Recette nette annuelle (Md€) et dépense touristique perdue, à l'âge donné de la taxe (trimestres). */
export function comptesTaxeTouristes(option, age) {
  const t = TAXE[option] ?? TAXE.hors_ue;
  const croissance = (1.02) ** (Math.max(0, age) / 4); // fréquentation : environ +2 % par an (hypothèse)
  const visiteurs = TOURISME_2025.visiteurs * croissance * t.part * (1 - t.recul); // millions
  const brut = visiteurs * t.collecte * TAXE_TOURISTE / 1000;               // Md€
  const guides = visiteurs * t.collecte * t.guide / 1000;
  const net = brut - guides - t.gestion;
  const depensePerdue = TOURISME_2025.recettes * croissance * t.partRecettes * t.recul;
  return { visiteurs, brut, guides, net, depensePerdue };
}

function effetsTaxeTouristes(e, o, age) {
  if (age >= DUREE_TAXE) return {}; // éteinte au bout de dix ans
  const c = comptesTaxeTouristes(o, age);
  return {
    // Recette affectée au désendettement : elle réduit le déficit, donc la dette, trimestre après trimestre
    recettes: { fixe: c.net },
    // Payée par des visiteurs étrangers : pas d'effet sur la consommation des ménages français (le recul du tourisme est compté ci-dessous)
    recettesNeutres: c.net,
    // Moins de visiteurs : des exportations de services en moins (hôtellerie, restauration, commerces) ;
    // le choc s'estompe en deux ans, le temps que l'offre touristique se réoriente
    chocDemande: -0.2 * c.depensePerdue / e.macro.pibNominal * 100 * Math.max(0, 1 - age / 8),
  };
}

// ======================================================================
// 2. 500 MD€ D'INVESTISSEMENTS SANS IMPÔT EN CINQ ANS
// ======================================================================
export const INVESTISSEMENT_SANS_IMPOT = {
  enveloppe: 500,
  /** Répartition des investissements sur les cinq années (montée en charge). */
  profil: [0.12, 0.18, 0.22, 0.24, 0.24],
  /** Taux de l'impôt sur les sociétés, contribution sociale comprise. */
  tauxIS: 0.258,
  /** Impôts de production épargnés sur les nouveaux sites (CFE, taxe foncière), par an et par euro investi (hypothèse). */
  productionParEuro: 0.01,
  /** Emplois directs par milliard investi (hypothèse : environ 1 M€ par emploi dans l'industrie lourde, les centres de données, l'énergie). */
  emploisParMd: 1000,
  /** Usure annuelle du capital créé. */
  depreciation: 0.07,
  /** Capital productif des entreprises, en années de PIB (ordre de grandeur, hypothèse). */
  capitalEnPIB: 2.5,
  /** Durée des exonérations : cinq ans d'investissements, puis cinq ans pour les sites et les emplois créés. */
  dureeExonerations: 40,
};
const I = INVESTISSEMENT_SANS_IMPOT;

/**
 * Paramètres par option (hypothèses de jeu) :
 *  - realisation : part de l'enveloppe effectivement investie ;
 *  - additionnalite : part des investissements qui n'auraient pas eu lieu sans la mesure (le reste est un effet d'aubaine) ;
 *  - industrie : part industrielle des investissements ;
 *  - salaire : impôts et cotisations épargnés par emploi et par an (€), sur un salaire de l'industrie
 *    d'environ 45 000 € bruts : cotisations, CSG-CRDS et impôt sur le revenu (≈ 25 000 €), ou cotisations
 *    patronales seules jusqu'à 2,5 SMIC (≈ 14 000 €).
 */
const INVEST = {
  cac40: { realisation: 1, additionnalite: 0.4, industrie: 0.5, salaire: 25000, ir: true },
  toutes: { realisation: 1, additionnalite: 0.5, industrie: 0.45, salaire: 25000, ir: true },
  conditionne: { realisation: 0.8, additionnalite: 0.55, industrie: 0.85, salaire: 14000, ir: false },
};
const conf = (o) => INVEST[o] ?? INVEST.cac40;

/** Flux annuel d'investissements éligibles (Md€ par an) à l'âge donné. */
export const fluxInvestissement = (o, age) => (age >= 0 && age < 20 ? I.enveloppe * conf(o).realisation * I.profil[Math.floor(age / 4)] : 0);

/** Pilotage trimestriel : investissements cumulés, capital additionnel (euros constants), coût cumulé. */
function piloterInvestissement(e, a, age) {
  const p = a.pilotage ?? (a.pilotage = { investi: 0, capital: 0, capitalPrecedent: 0, cout: 0, dernierAge: -1 });
  if (p.dernierAge === age) return;
  p.dernierAge = age;
  const flux = fluxInvestissement(a.option, age);
  p.flux = flux;
  p.investi += flux / 4;
  p.capitalPrecedent = p.capital;
  p.capital = p.capital * (1 - I.depreciation / 4) + flux * conf(a.option).additionnalite / prix(e) / 4;
}

/** Points de PIB gagnés par l'industrie grâce aux investissements additionnels (même échelle que la politique industrielle). */
export function gainIndustrieInvestissement(e) {
  const a = entree(e, 'investissement_sans_impot');
  if (!a?.pilotage) return 0;
  return 8 * sature(conf(a.option).industrie * a.pilotage.capital, 700);
}

/** Coût budgétaire annuel (Md€) par nature, à l'âge donné. */
export function coutsInvestissement(e, o, age, p) {
  const c = conf(o);
  const exonere = age < I.dureeExonerations;
  const is = I.tauxIS * fluxInvestissement(o, age);
  const production = exonere ? I.productionParEuro * p.investi : 0;
  const salaires = exonere ? p.investi * I.emploisParMd * c.salaire / 1e9 : 0;
  return { is, production, salaires, total: is + production + salaires, emplois: p.investi * I.emploisParMd };
}

function effetsInvestissement(e, o, age, a) {
  const p = a?.pilotage;
  if (!p) return {};
  const c = conf(o);
  const couts = coutsInvestissement(e, o, age, p);
  p.cout += couts.total / 4;
  const pib = e.macro.pibNominal;
  const capitalTotal = I.capitalEnPIB * e.reference.pibNominal; // euros constants
  const gain = gainIndustrieInvestissement(e);
  // Exonérations sur les salaires : cotisations (60 %), CSG-CRDS (25 %), impôt sur le revenu (15 %) ; cotisations seules sinon
  const recettes = {
    impotSocietes: -couts.is,
    fixe: -couts.production,
    cotisations: -couts.salaires * (c.ir ? 0.6 : 1),
    ...(c.ir ? { csg: -couts.salaires * 0.25, impotRevenu: -couts.salaires * 0.15 } : {}),
  };
  return {
    recettes,
    // L'impôt sur les sociétés et les impôts de production non payés financent les investissements, dont l'effet sur la demande est compté ci-dessous
    recettesNeutres: -(couts.is + couts.production),
    // Demande : la part additionnelle des investissements (une partie des équipements est importée)
    chocDemande: 0.2 * 0.5 * fluxInvestissement(o, age) * c.additionnalite / pib * 100,
    // Offre : le capital additionnel élève le PIB potentiel (part du capital dans la production : 0,3), puis s'use
    potentielBonus: 0.3 * 4 * (p.capital - p.capitalPrecedent) / capitalTotal * 100,
    // Emplois additionnels, en partie pourvus par des personnes qui occupaient déjà un emploi
    chomageStructurel: -0.6 * (p.capital * I.emploisParMd) / (e.macro.populationActive * 1e6) * 100,
    souverainete: 1.2 * gain,
    emissionsEvitees: -3 * gain,
  };
}

// ======================================================================
// CATALOGUE
// ======================================================================
export const REFORMES_TOURISME_INVESTISSEMENT = [
  {
    id: 'taxe_entree_touristes',
    nom: 'Taxe de 15 € par touriste étranger, affectée au désendettement pendant dix ans, contre un guide des monuments',
    categorie: 'dette', pays: FR, vehicule: 'PLF',
    resume: 'Chaque touriste étranger qui entre en France paie 15 € pendant dix ans ; tout le produit va au remboursement de la dette. En échange, il reçoit un petit guide des monuments et des lieux emblématiques, qui coûte à l\'État bien moins que la taxe.',
    pedagogie: 'La France a accueilli environ 102 millions de visiteurs internationaux en 2025, pour 77,5 Md€ de recettes, soit 760 € par séjour en moyenne (Atout France, Bercy). 15 € pèsent donc environ 2 % du séjour : la fréquentation baisse peu. Le rendement dépend surtout de la collecte. Dans l\'espace Schengen, il n\'y a plus de contrôle aux frontières intérieures : on ne peut pas taxer à l\'entrée un Belge ou un Allemand qui arrive en voiture, et taxer les citoyens européens au seul motif qu\'ils entrent en France heurte la libre circulation. D\'où deux voies : tous les étrangers, en passant par les hébergements, au risque d\'une procédure européenne ; ou les seuls visiteurs non européens, sur leurs billets, comme la taxe de départ du Japon. Enfin, « affecter » une recette à la dette est d\'abord un engagement politique : les règles budgétaires françaises interdisent en principe d\'affecter une recette de l\'État à une dépense (universalité budgétaire), sauf par un fonds dédié, comme la Caisse d\'amortissement de la dette sociale. Comptablement, chaque euro de taxe réduit le déficit, donc la dette.',
    pour: ['Une recette payée surtout par des non-résidents', 'Un geste visible de désendettement, limité à dix ans', 'Le guide valorise le patrimoine et fait découvrir des sites moins connus'],
    contre: ['Recette modeste face à une dette de plus de 3 500 Md€ (de 0,4 à 1 Md€ par an)', 'Collecte difficile sans frontières intérieures ; conflit avec le droit européen si les Européens paient', 'Image d\'un pays qui fait payer l\'entrée, réaction des professionnels du tourisme'],
    exemples: ['Japon : taxe de départ de 1 000 yens (environ 6 €) depuis 2019', 'Nouvelle-Zélande : taxe des visiteurs internationaux portée de 35 à 100 dollars néo-zélandais en 2024', 'Bali : 150 000 roupies (environ 9 €) par visiteur depuis 2024', 'Venise : droit d\'accès de 5 à 10 € les jours d\'affluence depuis 2024', 'Union européenne : autorisation de voyage ETIAS à 20 € pour les visiteurs dispensés de visa (mise en service attendue fin 2026 ou en 2027)'],
    sources: [
      { texte: 'Direction générale des entreprises : bilan touristique 2025, la France première destination mondiale', url: 'https://www.entreprises.gouv.fr/la-dge/actualites/bilan-touristique-2025-la-france-confirme-sa-place-de-premiere-destination' },
      { texte: 'Banque des Territoires : 2025, année record pour les recettes touristiques (77,5 Md€, 760 € par séjour)', url: 'https://www.banquedesterritoires.fr/2025-annee-record-pour-les-recettes-touristiques-en-france' },
      { texte: 'Euronews : les pays où il faut payer pour entrer', url: 'https://fr.euronews.com/2023/06/06/quels-sont-les-pays-ou-vous-devez-payer-pour-entrer' },
      { texte: 'OCDE : fiscalité et tourisme', url: 'https://oecd-ilibrary.org/fiscalite-et-tourisme_5jz13x2c3w31.pdf' },
      { texte: 'EUR-Lex : traité sur le fonctionnement de l\'Union européenne, article 21 (libre circulation des citoyens)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:12016E021' },
    ],
    options: [
      { id: 'tous', nom: 'Tous les touristes étrangers, guide papier', description: 'Collecte aux arrivées par avion et par les hébergements (environ 65 % des visiteurs) ; Européens compris, d\'où une procédure européenne probable. Environ 0,8 Md€ net par an.' },
      { id: 'hors_ue', nom: 'Visiteurs non européens, sur les billets, guide papier', description: 'Britanniques, Suisses, Américains, Asiatiques… (environ 30 % des visiteurs), comme la taxe de départ japonaise. Environ 0,4 Md€ net par an, sans conflit européen.' },
      { id: 'hors_ue_numerique', nom: 'Visiteurs non européens, guide numérique', description: 'Même collecte ; le guide devient une application traduite avec carte et billets coupe-file : il coûte presque rien. Environ 0,45 Md€ net par an.' },
    ],
    delai: 1,
    piloter(e, a, age) {
      const p = a.pilotage ?? (a.pilotage = { desendettement: 0, dernierAge: -1 });
      if (p.dernierAge === age || age >= DUREE_TAXE) return;
      p.dernierAge = age;
      p.desendettement += comptesTaxeTouristes(a.option, age).net / 4;
    },
    effets: (e, o, age) => effetsTaxeTouristes(e, o, age),
    note(e, a) {
      const age = e.tour - (a.tourEffet ?? e.tour);
      const cumul = a.pilotage?.desendettement ?? 0;
      if (age >= DUREE_TAXE) return `taxe éteinte après dix ans · ${arrondi(cumul, 1)} Md€ affectés au désendettement`;
      return `${arrondi(cumul, 1)} Md€ affectés au désendettement · ${arrondi(comptesTaxeTouristes(a.option, age).net, 2)} Md€ par an · fin dans ${arrondi((DUREE_TAXE - age) / 4, 1)} ans`;
    },
    reaction: (e, o) => ({
      tous: { chocs: { salaries: 1, retraites: 1, entrepreneurs: -3 }, credibilite: 0.02 },
      hors_ue: { chocs: { salaries: 1, retraites: 1, entrepreneurs: -1 }, credibilite: 0.02 },
      hors_ue_numerique: { chocs: { salaries: 1, retraites: 1, entrepreneurs: -1, jeunes: 1 }, credibilite: 0.02 },
    }[o] ?? {}),
    appliquer(e, o) {
      // Partenaires concernés : l'Europe si les Européens paient, sinon les grands pays d'origine hors Union
      const r = e.international?.relations;
      if (!r) return;
      const decalage = o === 'tous' ? { ue: -4, allemagne: -2, espagne: -1, italie: -1, royaumeUni: -2 } : { royaumeUni: -2, etatsUnis: -1, chine: -1 };
      for (const [p, v] of Object.entries(decalage)) if (r[p] !== undefined) r[p] = Math.max(-100, r[p] + v);
    },
    axes: { rigueur: 0.5, fiscal: 0.1, marche: -0.1 },
    axesParOption: { tous: { rigueur: 0.5, europe: -0.5, marche: -0.2 } },
    positionsGroupesParOption: {
      tous: { RN: 0.7, UDR: 0.5, DR: 0.3, LIOT: 0.1, EPR: -0.4, DEM: -0.3, HOR: -0.2, SOC: -0.2, ECOS: 0.1, LFI: -0.1, GDR: 0 },
      hors_ue: { RN: 0.6, UDR: 0.4, DR: 0.5, LIOT: 0.3, EPR: 0.1, DEM: 0.2, HOR: 0.2, SOC: 0.1, ECOS: 0.2, LFI: 0, GDR: 0.1 },
      hors_ue_numerique: { RN: 0.6, UDR: 0.4, DR: 0.5, LIOT: 0.3, EPR: 0.2, DEM: 0.2, HOR: 0.3, SOC: 0.1, ECOS: 0.3, LFI: 0, GDR: 0.1 },
    },
    chiffrage: 'Visiteurs internationaux : 102 millions en 2025 (estimation Atout France), +2 % par an ensuite (hypothèse de jeu). Hypothèses de jeu : collecte de 65 % pour tous les étrangers (hébergements, avion), de 95 % pour les non-Européens (billets) ; non-Européens, Britanniques et Suisses compris : 30 % des visiteurs et 40 % des recettes ; guide papier à 2 €, numérique à 0,30 € ; gestion de 40 à 80 M€ par an ; fréquentation en baisse de 0,4 à 0,8 %. Recette nette : environ 0,8 Md€ par an (tous) ou 0,4 Md€ (non-Européens), soit 4 à 9 Md€ en dix ans, entièrement comptés en moins de déficit et de dette.',
    fiche: [
      ['Coût initial', 'Système de collecte (billets, hébergements), impression et traduction du guide : quelques dizaines de millions d\'euros.'],
      ['Coût annuel', 'Guides et gestion : de 0,05 à 0,25 Md€ par an, déduits de la recette.'],
      ['Financement', 'La taxe se finance elle-même : 15 € par visiteur concerné, dont 0,30 € à 2 € reviennent au visiteur sous forme de guide.'],
      ['Déficit et dette', 'Environ 0,8 Md€ par an de déficit en moins si tous les étrangers paient (0,4 Md€ pour les non-Européens) : de 4 à 9 Md€ de dette en moins en dix ans, soit 0,1 à 0,3 point de PIB.'],
      ['PIB et croissance', 'Léger recul de la fréquentation (de 0,4 à 0,8 %) : quelques centaines de millions d\'euros de dépenses touristiques en moins par an, sur 77,5 Md€.'],
      ['Emploi', 'Effet très faible ; quelques emplois pour la collecte et la diffusion du guide.'],
      ['Court, moyen, long terme', 'Court terme : mise en place de la collecte, premières recettes. Moyen terme : une recette stable, un guide qui peut faire découvrir des sites moins fréquentés. Long terme : la taxe s\'éteint au bout de dix ans ; son effet sur la dette reste.'],
      ['Réactions', 'Plutôt populaire chez les résidents ; hôteliers et voyagistes hostiles ; Commission européenne et voisins hostiles si les Européens paient ; protestations diplomatiques modérées sinon.'],
      ['Risques', 'Collecte incomplète, contournement par les visiteurs logés chez des proches, procédure européenne (libre circulation), représailles d\'autres pays sur les touristes français, guide coûteux s\'il est imprimé dans trop de langues.'],
    ],
  },

  {
    id: 'investissement_sans_impot',
    nom: '500 Md€ d\'investissements sans aucun impôt en cinq ans, pour réindustrialiser',
    categorie: 'croissance', pays: FR, vehicule: 'PLF',
    resume: 'Les grandes entreprises qui investissent en France ne paient aucun impôt sur ces investissements, dans la limite de 500 Md€ en cinq ans : les sommes investies sont exonérées d\'impôt sur les sociétés, les nouveaux sites ne paient pas d\'impôts de production, et les salaires des emplois créés ne supportent ni cotisations ni impôt pendant dix ans.',
    pedagogie: 'Les entreprises non financières investissent environ 365 Md€ par an en France (Insee, 2025) : 500 Md€ en cinq ans, c\'est 100 Md€ par an, plus d\'un quart de l\'investissement actuel. Trois questions décident du résultat. L\'effet d\'aubaine : une partie de ces investissements aurait eu lieu de toute façon, et l\'État paie alors sans rien obtenir de plus. Le coût : sans impôt sur les sociétés (25,8 %), sans impôts de production et sans prélèvements sur les salaires (environ 25 000 € par an pour un salaire industriel de 45 000 € bruts), la facture approche 40 Md€ par an au plus fort. Le droit : réserver l\'avantage aux quarante sociétés du CAC 40 en fait une aide d\'État sélective, que la Commission européenne peut faire rembourser (article 107 du traité) ; et exonérer d\'impôt sur le revenu certains salariés selon leur employeur pose une question d\'égalité devant l\'impôt (article 13 de la Déclaration de 1789). Les cotisations exonérées doivent être compensées à la Sécurité sociale par l\'État, sinon les salariés perdraient des droits à la retraite et au chômage.',
    pour: ['Un choc d\'investissement rapide, concentré sur l\'industrie et les technologies', 'Des emplois industriels mieux payés nets d\'impôts', 'Un signal fort d\'attractivité face aux aides américaines et chinoises'],
    contre: ['Un coût de 150 à 180 Md€ en dix ans, dont une bonne part pour des investissements qui auraient eu lieu de toute façon', 'Aide d\'État sélective si elle est réservée au CAC 40 ; inégalité entre salariés devant l\'impôt', 'Les cotisations exonérées doivent être compensées, sinon la Sécurité sociale perd des recettes'],
    exemples: ['France : suramortissement de 2015 (biens amortis à 140 %), environ 5 Md€ d\'aide fiscale sur six ans', 'États-Unis : crédits d\'impôt de l\'Inflation Reduction Act (2022) pour les usines de batteries et d\'énergie', 'France : jeunes entreprises innovantes, exonérées de cotisations patronales sur les chercheurs'],
    sources: [
      { texte: 'Insee : investissement des entreprises non financières en 2025 (364,8 Md€)', url: 'https://www.insee.fr/fr/statistiques/8996855' },
      { texte: 'Assemblée nationale : le suramortissement de 2015 (amortissement à 140 %, environ 5 Md€ sur six ans)', url: 'https://questions.assemblee-nationale.fr/dyn/14/questions/QANR5L14QE84670.pdf' },
      { texte: 'DGE : évaluation du suramortissement numérique et robotique (document de travail, 2026)', url: 'https://www.entreprises.gouv.fr/files/files/Publications/2026/themas/thema-40-suramortissement-document-travail.pdf' },
      { texte: 'EUR-Lex : traité sur le fonctionnement de l\'Union européenne, article 107 (aides d\'État)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:12016E107' },
      { texte: 'Conseil constitutionnel : Déclaration des droits de l\'homme et du citoyen de 1789 (article 13, égalité devant les charges publiques)', url: 'https://www.conseil-constitutionnel.fr/le-bloc-de-constitutionnalite/declaration-des-droits-de-l-homme-et-du-citoyen-de-1789' },
      { texte: 'Journal des libertés : les groupes du CAC 40 paient-ils trop peu d\'impôt sur les bénéfices ? (taux de 25,83 %)', url: 'https://journaldeslibertes.fr/article/les-groupes-du-cac-40-paient-ils-trop-peu-dimpot-sur-les-benefices/' },
    ],
    options: [
      { id: 'cac40', nom: 'Réservé aux entreprises du CAC 40, sans aucun impôt (proposition initiale)', description: 'Sommes investies exonérées d\'impôt sur les sociétés, nouveaux sites sans impôts de production, salaires des emplois créés sans cotisations, CSG ni impôt sur le revenu pendant dix ans. Aide d\'État sélective : enquête européenne très probable.' },
      { id: 'toutes', nom: 'Ouvert à toutes les entreprises, sans aucun impôt', description: 'Mêmes exonérations pour toute entreprise qui investit en France, dans la même limite de 500 Md€ : mesure générale, compatible avec le droit européen ; PME et ETI y gagnent.' },
      { id: 'conditionne', nom: 'Ouvert à tous, conditionné à l\'industrie et à l\'emploi', description: 'Investissements industriels et technologiques en France seulement ; exonération d\'impôt sur les sociétés et de cotisations patronales jusqu\'à 2,5 SMIC ; emplois maintenus dix ans, sinon remboursement. Moins d\'aubaine, moins de risques juridiques.' },
    ],
    delai: 1,
    piloter: (e, a, age) => piloterInvestissement(e, a, age),
    effets: (e, o, age, a) => effetsInvestissement(e, o, age, a),
    note(e, a) {
      const p = a.pilotage;
      if (!p) return null;
      const age = e.tour - (a.tourEffet ?? e.tour);
      const c = coutsInvestissement(e, a.option, age, p);
      return `${arrondi(p.investi, 0)} Md€ investis sur 500 · coût ${arrondi(c.total, 1)} Md€ par an (${arrondi(p.cout, 0)} Md€ cumulés) · ${arrondi(c.emplois / 1000, 0)} 000 emplois exonérés · industrie +${arrondi(gainIndustrieInvestissement(e), 1)} point`;
    },
    reaction: (e, o) => ({
      cac40: { chocs: { entrepreneurs: 2, salaries: -3, fonctionnaires: -3, retraites: -2, jeunes: -1 }, credibilite: -0.15 },
      toutes: { chocs: { entrepreneurs: 6, salaries: -1, fonctionnaires: -2, retraites: -1 }, credibilite: -0.15 },
      conditionne: { chocs: { entrepreneurs: 4, salaries: 1, fonctionnaires: -1 }, credibilite: -0.08 },
    }[o] ?? {}),
    axes: { marche: 0.8, fiscal: -0.8, rigueur: -0.8, social: -0.3 },
    axesParOption: { conditionne: { marche: 0.5, fiscal: -0.5, rigueur: -0.5, social: 0 } },
    positionsGroupesParOption: {
      cac40: { EPR: 0.2, DEM: 0, HOR: 0.4, DR: 0.5, UDR: 0.6, RN: -0.2, LIOT: -0.1, SOC: -0.8, ECOS: -0.9, LFI: -1, GDR: -1 },
      toutes: { EPR: 0.5, DEM: 0.3, HOR: 0.6, DR: 0.7, UDR: 0.7, RN: 0.2, LIOT: 0.2, SOC: -0.6, ECOS: -0.7, LFI: -1, GDR: -0.9 },
      conditionne: { EPR: 0.6, DEM: 0.5, HOR: 0.4, DR: 0.5, UDR: 0.3, RN: 0.4, LIOT: 0.4, SOC: 0, ECOS: -0.3, LFI: -0.6, GDR: -0.4 },
    },
    chiffrage: 'Investissement des entreprises non financières : 364,8 Md€ en 2025 (Insee). Hypothèses de jeu : 500 Md€ investis en cinq ans (400 Md€ si conditionné), montée en charge de 12 % à 24 % par an ; effet d\'aubaine de 60 % (CAC 40), 50 % (toutes entreprises), 45 % (conditionné) ; 1 000 emplois directs par milliard investi ; 25 000 € d\'impôts et de cotisations épargnés par emploi et par an (14 000 € pour les seules cotisations patronales) ; impôts de production épargnés : 1 % des sommes investies par an ; exonérations pendant dix ans. Coût : environ 26 Md€ par an d\'impôt sur les sociétés pendant les investissements, jusqu\'à 18 Md€ par an d\'exonérations sur les sites et les salaires ensuite, soit 150 à 180 Md€ en dix ans (moins si conditionné).',
    fiche: [
      ['Coût initial', 'Faible : un dispositif fiscal, pas une dépense ; la perte de recettes commence dès la première année (environ 15 Md€).'],
      ['Coût annuel', 'Au plus fort, environ 45 Md€ par an : 26 Md€ d\'impôt sur les sociétés, 5 Md€ d\'impôts de production, 12 Md€ d\'impôts et de cotisations sur les salaires ; puis 17 Md€ par an jusqu\'à la fin des exonérations (environ 10 Md€ si conditionné).'],
      ['Financement', 'Aucun prévu : la mesure creuse le déficit ; les cotisations exonérées sont compensées à la Sécurité sociale par l\'État. Une partie revient par la croissance (impôts sur l\'activité supplémentaire).'],
      ['Déficit et dette', 'Plus 1 à 1,3 point de PIB de déficit au plus fort ; 150 à 180 Md€ de dette en plus en dix ans, moins les recettes de la croissance créée.'],
      ['PIB et croissance', 'Hausse de l\'investissement de 10 à 15 % : plus de demande tout de suite, plus de capital productif ensuite ; le gain de PIB potentiel s\'efface à mesure que les équipements s\'usent s\'ils ne sont pas renouvelés.'],
      ['Emploi', 'Jusqu\'à 500 000 emplois exonérés, dont environ la moitié réellement créés (le reste aurait existé sans la mesure) ; une partie est pourvue par des salariés venus d\'autres entreprises.'],
      ['Court, moyen, long terme', 'Court terme : annonces et chantiers, recettes en forte baisse. Moyen terme : nouvelles usines et emplois, part de l\'industrie en hausse d\'environ 1 point. Long terme : fin des exonérations au bout de dix ans ; le capital reste s\'il est entretenu.'],
      ['Réactions', 'Patronat très favorable ; syndicats et gauche dénoncent un cadeau aux grands groupes ; agences de notation et Commission européenne inquiètes du coût ; Bruxelles conteste un avantage réservé au CAC 40.'],
      ['Risques', 'Effet d\'aubaine massif, investissements requalifiés pour profiter de l\'exonération, procédure pour aide d\'État et remboursement exigé, censure de l\'exonération d\'impôt sur le revenu, dérive du déficit et réaction des marchés.'],
    ],
  },
];

// ======================================================================
// ÉVÉNEMENTS
// ======================================================================
const age = (a, e) => e.tour - (a.tourEffet ?? e.tour);
const active = (e, id, options) => { const a = entree(e, id); return a?.appliquee && (!options || options.includes(a.option)) ? a : null; };

export const EVENEMENTS_TOURISME_INVESTISSEMENT = [
  {
    id: 'touristes_procedure_ue', titre: 'Taxe d\'entrée : la Commission européenne ouvre une procédure', pays: FR, unique: true,
    condition: (e) => { const a = active(e, 'taxe_entree_touristes', ['tous']); return !!a && age(a, e) >= 1; },
    probabilite: () => 0.5,
    description: () => 'Bruxelles estime qu\'une taxe exigée des citoyens européens au seul motif qu\'ils entrent en France entrave la libre circulation. L\'Allemagne, la Belgique et l\'Espagne protestent ; une mise en demeure est envoyée.',
    choix: [
      { id: 'exempter', texte: 'Exempter les Européens : la taxe ne vise plus que les visiteurs non européens', effets: (e) => { basculer(e, 'taxe_entree_touristes', 'hors_ue'); return { relations: { ue: 3, allemagne: 2 }, texte: 'La procédure est close ; la recette est divisée par deux environ.' }; } },
      { id: 'defendre', texte: 'Défendre la taxe devant la Cour de justice', effets: () => ({ relations: { ue: -3 }, influence: -1, credibilite: -0.02, texte: 'Le contentieux durera des années ; la France est isolée sur ce dossier.' }) },
      { id: 'supprimer', texte: 'Supprimer la taxe', effets: (e) => { retirer(e, 'taxe_entree_touristes'); return { relations: { ue: 2 }, chocs: { entrepreneurs: 1 }, texte: 'Les sommes déjà affectées au désendettement restent acquises.' }; } },
    ],
  },
  {
    id: 'touristes_guide_succes', titre: 'Le guide offert aux touristes devient un succès', pays: FR, unique: true,
    condition: (e) => { const a = active(e, 'taxe_entree_touristes'); return !!a && age(a, e) >= 4; },
    probabilite: () => 0.08,
    description: () => 'Le petit guide des monuments, offert aux visiteurs, circule sur les réseaux sociaux : des sites peu connus voient leur fréquentation bondir. Les régions demandent leur page.',
    choix: [
      { id: 'regions', texte: 'Ajouter une page par région et des circuits hors des grandes villes', effets: () => ({ influence: 1, chocs: { entrepreneurs: 1, agriculteurs: 1 }, depensesExceptionnelles: 0.02, texte: 'Le tourisme se diffuse un peu hors de Paris et des sites saturés.' }) },
      { id: 'tel_quel', texte: 'Garder le guide tel quel', effets: () => ({ influence: 0.5, texte: 'Le guide reste un souvenir apprécié.' }) },
    ],
  },
  {
    id: 'investissement_aide_etat', titre: 'Exonérations du CAC 40 : Bruxelles ouvre une enquête pour aide d\'État', pays: FR, unique: true,
    condition: (e) => { const a = active(e, 'investissement_sans_impot', ['cac40']); return !!a && age(a, e) >= 1; },
    probabilite: () => 0.6,
    description: () => 'Pour la Commission européenne, un avantage fiscal réservé aux quarante plus grandes sociétés cotées est une aide d\'État sélective. Si elle est jugée illégale, les entreprises devront rembourser l\'impôt dont elles ont été exonérées.',
    choix: [
      { id: 'ouvrir', texte: 'Ouvrir le dispositif à toutes les entreprises', effets: (e) => { basculer(e, 'investissement_sans_impot', 'toutes'); return { relations: { ue: 2 }, chocs: { entrepreneurs: 3 }, texte: 'L\'enquête est close ; PME et ETI peuvent en profiter, dans la même limite de 500 Md€.' }; } },
      { id: 'defendre', texte: 'Défendre le dispositif', effets: (e) => { const a = entree(e, 'investissement_sans_impot'); if (a?.pilotage) a.pilotage.contentieux = true; return { relations: { ue: -3 }, credibilite: -0.03, texte: 'L\'enquête approfondie est lancée ; les entreprises hésitent à investir tant que le risque de remboursement plane.' }; } },
      { id: 'abandonner', texte: 'Abandonner le dispositif', effets: (e) => { retirer(e, 'investissement_sans_impot'); return { chocs: { entrepreneurs: -4 }, credibilite: 0.02, texte: 'Les projets en cours sont maintenus ; le reste est annulé.' }; } },
    ],
  },
  {
    id: 'investissement_remboursement', titre: 'Aide d\'État illégale : les entreprises doivent rembourser', pays: FR, unique: true,
    condition: (e) => { const a = active(e, 'investissement_sans_impot', ['cac40']); return !!a?.pilotage?.contentieux && age(a, e) >= 8; },
    probabilite: () => 0.2,
    description: (e) => { const a = entree(e, 'investissement_sans_impot'); return `La Commission déclare l'exonération illégale et exige la récupération de l'impôt sur les sociétés non payé, environ ${arrondi(INVESTISSEMENT_SANS_IMPOT.tauxIS * (a?.pilotage?.investi ?? 0), 0)} Md€.`; },
    choix: [
      { id: 'recuperer', texte: 'Récupérer les sommes et arrêter le dispositif', effets: (e) => { const a = entree(e, 'investissement_sans_impot'); const montant = INVESTISSEMENT_SANS_IMPOT.tauxIS * (a?.pilotage?.investi ?? 0); retirer(e, 'investissement_sans_impot'); return { cession: montant, chocs: { entrepreneurs: -6 }, chocPIB: -0.2, texte: 'Les entreprises remboursent ; plusieurs projets sont gelés.' }; } },
      { id: 'cour', texte: 'Faire appel devant la Cour de justice', effets: () => ({ relations: { ue: -4 }, influence: -1, credibilite: -0.04, texte: 'L\'appel n\'est pas suspensif : la tension monte avec Bruxelles.' }) },
    ],
  },
  {
    id: 'investissement_aubaine', titre: 'Cour des comptes : la moitié des investissements aidés auraient eu lieu sans aide', pays: FR, unique: true,
    condition: (e) => { const a = active(e, 'investissement_sans_impot', ['cac40', 'toutes']); return !!a && age(a, e) >= 8; },
    probabilite: () => 0.12,
    description: () => 'Un rapport chiffre l\'effet d\'aubaine : de nombreux projets étaient décidés avant la mesure et ont simplement été requalifiés pour échapper à l\'impôt. L\'opposition réclame des contreparties.',
    choix: [
      { id: 'conditionner', texte: 'Conditionner le dispositif à l\'industrie et à l\'emploi', effets: (e) => { basculer(e, 'investissement_sans_impot', 'conditionne'); return { chocs: { salaries: 1, entrepreneurs: -2 }, credibilite: 0.04, texte: 'Les exonérations sont recentrées ; le coût baisse.' }; } },
      { id: 'maintenir', texte: 'Maintenir : la confiance des investisseurs prime', effets: () => ({ chocs: { salaries: -2, fonctionnaires: -1, entrepreneurs: 1 }, texte: 'Le rapport alimente le procès en « cadeau fiscal ».' }) },
    ],
  },
  {
    id: 'investissement_gigausine', titre: 'Une gigausine annoncée grâce au dispositif', pays: FR, unique: true,
    condition: (e) => { const a = active(e, 'investissement_sans_impot'); return !!a && age(a, e) >= 3 && (a.pilotage?.investi ?? 0) >= 60; },
    probabilite: () => 0.15,
    description: () => 'Un groupe annonce une usine de 4 Md€ et 3 000 emplois dans le Nord : batteries, acier bas carbone ou semi-conducteurs. Il demande un raccordement électrique rapide.',
    choix: [
      { id: 'accelerer', texte: 'Accélérer le raccordement et les autorisations (0,4 Md€)', effets: () => ({ depensesExceptionnelles: 0.4, chocs: { salaries: 2, entrepreneurs: 1 }, influence: 0.5, texte: 'Les travaux commencent dans l\'année.' }) },
      { id: 'normal', texte: 'Suivre les délais habituels', effets: () => ({ chocs: { salaries: 1 }, texte: 'L\'usine ouvrira dans quatre ou cinq ans.' }) },
    ],
  },
];
