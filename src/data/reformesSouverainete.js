/**
 * Programme « Souveraineté et puissance économique » (France) : huit réformes.
 *
 * 1. Réinvestir les excédents budgétaires dans la recherche (règle).
 * 2. Plan de 300 Md€ pour l'intelligence artificielle (enveloppe pluriannuelle).
 * 3. Plan de 150 Md€ pour les technologies quantiques (enveloppe pluriannuelle).
 * 4. TVA réduite de moitié sur les produits de l'agriculture française.
 * 5. Plan national d'autosuffisance alimentaire (enveloppe pluriannuelle).
 * 6. Réindustrialisation : porter l'industrie de 11 % à 22 % du PIB.
 * 7. Plan national de formation aux métiers de demain (enveloppe pluriannuelle).
 * 8. Fonds souverain citoyen : l'épargne des Français au service de l'économie.
 *
 * Les plans d'investissement passent par le moteur des plans pluriannuels
 * (src/engine/plans.js) : l'annonce (loi de programmation), les crédits votés
 * chaque année en loi de finances et l'exécution réelle y sont distincts, et
 * seule l'exécution creuse le déficit. Les enveloppes de 300 et 150 Md€ ne
 * sont donc jamais des dépenses annuelles automatiques.
 *
 * Conventions : Md€ courants pour les plans (une enveloppe votée n'est pas
 * indexée sur l'inflation), Md€ aux prix de départ × indice des prix pour les
 * mesures fiscales, chômage structurel en points, croissance potentielle en
 * points par an. Les faits et montants observés sont sourcés ; les effets et
 * les répartitions sont des hypothèses de jeu, signalées comme telles.
 */
import { initialiserPlan, piloterPlan, depensesPlan, etatPlan, arreterPlan, ajouterCredits } from '../engine/plans.js';
import { mot } from '../engine/accord.js';

const FR = ['france'];
const prix = (e) => e.macro.niveauPrix / 100;
const rampe = (age, n) => Math.min(1, Math.max(0, (age + 1) / n));
const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const arrondi = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
/** Rendements décroissants : 0 au départ, 63 % de l'effet maximal quand x atteint l'échelle, 95 % à trois fois l'échelle. */
export const sature = (x, echelle) => 1 - Math.exp(-Math.max(0, x) / echelle);
const decalerRelations = (e, d, signe = 1) => {
  const r = e.international?.relations;
  if (!r) return;
  for (const [p, v] of Object.entries(d)) if (r[p] !== undefined) r[p] = borne(r[p] + signe * v, -100, 100);
};
/** Entrée active d'une réforme (ou null). */
export const entreeReforme = (e, id) => e.reformes?.actives?.find((a) => a.id === id && !a.diplomatique) ?? null;
/** Taux de réalisation des investissements privés attendus (0 à 1) : climat des affaires, crédibilité, exécution publique. */
function realisationPrivee(e, p, base) {
  const climat = e.entreprises?.climatAffaires ?? 100;
  const credibilite = e.finances?.credibilite ?? 0;
  const execution = p && p.vote > 0 ? p.execute / p.vote : 0.7;
  return borne(base + 0.004 * (climat - 100) + 0.25 * credibilite + 0.2 * (execution - 0.7), 0.1, 0.9);
}
/** Choc de demande (points de PIB) d'un investissement privé réalisé ce trimestre ; une partie du matériel est importée. */
const demandePrivee = (e, p, multiplicateur = 0.5) => (p ? 0.2 * multiplicateur * (4 * p.priveTrimestre) / e.macro.pibNominal * 100 : 0);

// ======================================================================
// VALEURS DE DÉPART (indicateurs de souveraineté)
// ======================================================================
export const DEPART_SOUVERAINETE = {
  /** Part du marché européen du cloud détenue par des fournisseurs européens (Synergy Research, 2025). */
  cloudEuropeen: 15,
  /** Indice d'autonomie technologique (0 à 100) : estimation de jeu. */
  autonomieTechnologique: 40,
  /** Moyenne des taux d'auto-approvisionnement des filières en recul : fruits tempérés 83 %, légumes frais 86 % (FranceAgriMer, 2022-2024), volaille 75 % (2021-2023). */
  alimentaire: 81.3,
  /** Solde des échanges agricoles et agroalimentaires en 2025, Md€ (Douanes, février 2026). */
  balanceAgricole: 0.2,
  /** Part de l'industrie manufacturière dans la valeur ajoutée, % (Trésor, premier trimestre 2025). */
  industrie: 10.8,
};

// ======================================================================
// 1. RECHERCHE : EXCÉDENTS RÉINVESTIS
// ======================================================================
export const CONFIG_RD = {
  nom: 'Recherche : excédents réinvestis', enveloppe: 0, publique: 0, privee: 0, annees: 0,
  axes: [{ id: 'recherche', nom: 'Recherche et développement', part: 1, postes: { recherche: 1 }, depreciation: 0.1 }],
  // Capacité d'absorption de la recherche publique et des appels à projets (hypothèse de jeu)
  capaciteParAnnee: [6, 9, 12],
};

/**
 * Montant (Md€) à réinvestir après le bilan d'une année.
 * - « excedents » : seulement un solde public positif ;
 * - « surprises » : tout déficit inférieur à l'objectif de l'année (trajectoire annoncée ou européenne) ;
 * - « moitie » : la moitié des « surprises », l'autre moitié réduit la dette.
 */
export function montantExcedents(option, bilan) {
  if (!bilan) return 0;
  const pib = bilan.pib ?? 0;
  const excedent = Math.max(0, -bilan.deficit);
  if (option === 'excedents') return excedent * pib / 100;
  const regle = (bilan.regles ?? []).find((r) => r.id === 'trajectoire') ?? (bilan.regles ?? []).find((r) => r.id === 'pde');
  const ecart = regle ? Math.max(0, regle.cible - bilan.deficit) : excedent;
  return (option === 'moitie' ? 0.5 : 1) * Math.max(ecart, excedent) * pib / 100;
}

// ======================================================================
// 2. INTELLIGENCE ARTIFICIELLE : 300 Md€
// ======================================================================
export const AXES_IA = [
  { id: 'calcul', nom: 'Infrastructures, centres de données et supercalculateurs', montant: 100, part: 100 / 300, partPrive: 0.6, postes: { recherche: 0.3, economieFinances: 0.7 }, depreciation: 0.2 },
  { id: 'modeles', nom: 'Recherche fondamentale et modèles d\'IA', montant: 70, part: 70 / 300, partPrive: 0.05, postes: { recherche: 1 }, depreciation: 0.12 },
  { id: 'entreprises', nom: 'Entreprises et start-up françaises', montant: 50, part: 50 / 300, partPrive: 0.3, postes: { economieFinances: 1 }, depreciation: 0.15 },
  { id: 'competences', nom: 'Formation et compétences', montant: 40, part: 40 / 300, partPrive: 0, postes: { education: 1 }, depreciation: 0.04 },
  { id: 'deploiement', nom: 'IA dans les services publics, la défense et l\'industrie', montant: 40, part: 40 / 300, partPrive: 0.05, postes: { economieFinances: 0.6, defense: 0.4 }, depreciation: 0.15 },
];
const FINANCEMENT_IA = {
  emprunt: { enveloppe: 300, publique: 300, privee: 0 },
  levier: { enveloppe: 300, publique: 100, privee: 200 },
  redeploiement: { enveloppe: 300, publique: 300, privee: 0, economies: 0.7 },
};
/** Économies du redéploiement : aides, fonctionnement de l'État, logement, transports, culture (hypothèse de jeu). */
const REDEPLOIEMENT = { economieFinances: 0.5, logement: 0.2, transports: 0.15, culture: 0.15 };
export const configIA = (o) => ({
  nom: 'Intelligence artificielle', annees: 10, axes: AXES_IA,
  // Capacité d'exécution, Md€ par an : appels à projets, sites, raccordements, cartes graphiques, recrutements (hypothèse de jeu)
  capaciteParAnnee: [9, 16, 24, 30, 34, 36],
  ...(FINANCEMENT_IA[o] ?? FINANCEMENT_IA.emprunt),
});
/** Capital « diffusion de l'IA » (Md€ pondérés) : ce qui transforme la productivité de toute l'économie. */
export const diffusionIA = (s) => 0.5 * (s.calcul ?? 0) + 0.8 * (s.modeles ?? 0) + (s.entreprises ?? 0) + 0.6 * (s.competences ?? 0) + 1.2 * (s.deploiement ?? 0);
/** Capital « souveraineté numérique » (Md€ pondérés). */
export const souveraineteIA = (s) => 0.7 * (s.calcul ?? 0) + (s.modeles ?? 0) + 0.5 * (s.entreprises ?? 0);

function effetsIA(e, o) {
  const cfg = configIA(o);
  const p = etatPlan(e, 'plan_ia');
  if (!p) return {};
  const s = p.stocks;
  const depenses = depensesPlan(e, 'plan_ia', cfg);
  // Fonctionnement des centres de calcul publics (énergie, maintenance, personnel) : environ 6 % du parc par an
  const partPublique = p.execute / Math.max(1, p.execute + p.priveRealise);
  depenses.economieFinances = (depenses.economieFinances ?? 0) + 0.06 * (s.calcul ?? 0) * partPublique;
  // Redéploiement : économies réalisées sur d'autres postes (70 % de ce qui est dépensé)
  if (cfg.economies) {
    const eco = cfg.economies * 4 * p.executeTrimestre;
    for (const [poste, part] of Object.entries(REDEPLOIEMENT)) depenses[poste] = (depenses[poste] ?? 0) - eco * part;
  }
  const k = diffusionIA(s);
  return {
    depenses,
    potentielBonus: 0.08 * sature(k, 80),
    chomageStructurel: -0.08 * sature((s.competences ?? 0) + 0.5 * (s.entreprises ?? 0), 30),
    offreTravail: 0.05 * sature(s.modeles ?? 0, 40), // chercheurs et ingénieurs attirés de l'étranger
    souverainete: 8 * sature(souveraineteIA(s), 60),
    influence: 1.5 * sature(k, 100),
    chocDemande: demandePrivee(e, p, 0.5),
  };
}

// ======================================================================
// 3. TECHNOLOGIES QUANTIQUES : 150 Md€
// ======================================================================
export const AXES_QUANTIQUE = [
  { id: 'ordinateurs', nom: 'Ordinateurs quantiques', part: 0.3, postes: { recherche: 0.6, economieFinances: 0.4 }, depreciation: 0.12 },
  { id: 'crypto', nom: 'Cryptographie et cybersécurité quantiques', part: 0.15, postes: { defense: 0.5, interieurJustice: 0.2, economieFinances: 0.3 }, depreciation: 0.1 },
  { id: 'fondamental', nom: 'Recherche fondamentale', part: 0.2, postes: { recherche: 1 }, depreciation: 0.08 },
  { id: 'defense', nom: 'Applications militaires et industrielles', part: 0.15, postes: { defense: 0.6, economieFinances: 0.4 }, depreciation: 0.12 },
  { id: 'formation', nom: 'Formation de chercheurs et d\'ingénieurs', part: 0.1, postes: { education: 0.5, recherche: 0.5 }, depreciation: 0.04 },
  { id: 'filiere', nom: 'Écosystème industriel français', part: 0.1, postes: { economieFinances: 1 }, depreciation: 0.12 },
];
const FINANCEMENT_QUANTIQUE = {
  emprunt: { enveloppe: 150, publique: 150, privee: 0 },
  levier: { enveloppe: 150, publique: 50, privee: 100 },
  // Programme européen de 150 Md€ : 30 Md€ français ; environ 42 Md€ de fonds européens et partenaires attendus pour des projets en France
  europeen: { enveloppe: 150, publique: 30, privee: 42 },
};
export const configQuantique = (o) => ({
  nom: 'Technologies quantiques', annees: 15, axes: AXES_QUANTIQUE,
  // La filière dépense aujourd'hui quelques centaines de millions par an : elle ne peut absorber que progressivement (hypothèse de jeu)
  capaciteParAnnee: [0.8, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 10, 11, 12],
  ...(FINANCEMENT_QUANTIQUE[o] ?? FINANCEMENT_QUANTIQUE.emprunt),
});
/** Capital scientifique quantique (Md€ pondérés) : il fait monter les chances de percée. */
export const capitalQuantique = (s) => (s.ordinateurs ?? 0) + (s.fondamental ?? 0) + 0.5 * (s.filiere ?? 0) + 0.3 * (s.formation ?? 0);
/** Probabilité trimestrielle d'une percée scientifique majeure (hypothèse de jeu). */
export const probabilitePercee = (p) => (p ? 0.004 + 0.03 * sature(capitalQuantique(p.stocks), 40) : 0);

function effetsQuantique(e, o) {
  const cfg = configQuantique(o);
  const p = etatPlan(e, 'plan_quantique');
  if (!p) return {};
  const s = p.stocks;
  const k = capitalQuantique(s);
  return {
    depenses: depensesPlan(e, 'plan_quantique', cfg),
    potentielBonus: 0.03 * sature(k, 60) + (p.bonusPercee ?? 0),
    chomageStructurel: -0.03 * sature((s.formation ?? 0) + (s.filiere ?? 0), 15),
    souverainete: 6 * sature((s.crypto ?? 0) + (s.defense ?? 0) + 0.5 * (s.ordinateurs ?? 0), 40),
    influence: sature(k, 50),
    chocDemande: demandePrivee(e, p, 0.6),
  };
}

// ======================================================================
// 4. TVA RÉDUITE DE MOITIÉ SUR LES PRODUITS DE L'AGRICULTURE FRANÇAISE
// ======================================================================
/** TVA à 5,5 % sur l'alimentation et les boissons non alcoolisées : 192,8 Md€ de dépenses en 2025 (Insee), soit environ 10 Md€ de TVA. */
export const TVA_ALIMENTATION = 10;
/** Part de la dépense alimentaire issue de l'agriculture française (hypothèse de jeu). */
export const PART_ORIGINE_FRANCE = 0.7;
/** Après extension aux produits de toute l'Union : origine France plus importations européennes (hypothèse de jeu). */
export const PART_FRANCE_ET_UE = 0.9;
/** Baisse de prix si la TVA passe de 5,5 % à 2,75 % et si elle est entièrement répercutée : 2,6 %. */
export const BAISSE_PRIX_TTC = (5.5 - 2.75) / 105.5 * 100;
/** Poids de l'alimentation dans l'indice des prix (environ 15 %). */
const POIDS_ALIMENTATION_IPC = 0.155;
/** Dépense alimentaire mensuelle des ménages types, € (hypothèse de jeu). */
const DEPENSE_ALIMENTAIRE = { smic: 320, couple: 850, retraite: 380, jeune: 280, fonctionnaire: 450, artisan: 520, agriculteur: 420 };
/** Répercussion de la baisse sur les prix : au départ, puis à terme (hypothèse de jeu calée sur les études citées). */
export const REPERCUSSION = { sansControle: { depart: 0.6, terme: 0.45 }, avecControle: { depart: 0.85, terme: 0.8 } };

/** État de la mesure : répercussion, assiette, contrôle, procédure européenne. */
function etatTVA(entree) {
  const o = entree.option;
  return (entree.pilotage ??= {
    part: o === 'toute' ? 1 : PART_ORIGINE_FRANCE,
    controle: o !== 'origine',
    rep: 0, effetPrix: 0, chocTrimestre: 0, age: -1,
    procedure: o === 'toute' ? 'sans_objet' : null, tourProcedure: null, alerte: false,
  });
}
/** Coût annuel pour l'État (Md€ aux prix de départ). */
export const coutTVA = (t) => 0.5 * TVA_ALIMENTATION * t.part + (t.controle ? 0.05 : 0);

function piloterTVA(e, entree, age) {
  const t = etatTVA(entree);
  if (t.age === age) return;
  t.age = age;
  const r = t.controle ? REPERCUSSION.avecControle : REPERCUSSION.sansControle;
  // La répercussion démarre fort puis s'érode : les marges se reconstituent si personne ne mesure
  t.rep = age === 0 ? r.depart : t.rep + 0.15 * (r.terme - t.rep);
  const effet = t.part * t.rep;
  t.chocTrimestre = -BAISSE_PRIX_TTC * POIDS_ALIMENTATION_IPC * (effet - t.effetPrix);
  t.effetPrix = effet;
}

function effetsTVA(e, o, age, entree) {
  const t = entree?.pilotage;
  if (!t) return {};
  const gain = (id) => Math.round(DEPENSE_ALIMENTAIRE[id] * BAISSE_PRIX_TTC / 100 * t.effetPrix * prix(e));
  const menages = {};
  for (const id of Object.keys(DEPENSE_ALIMENTAIRE)) menages[id] = [{ montant: gain(id), texte: 'TVA réduite sur l\'alimentation (part répercutée sur les prix)' }];
  // Les producteurs français vendent davantage : seulement si la mesure distingue l'origine française
  if (t.part < 1) menages.agriculteur.push({ montant: 20, texte: 'Ventes de produits français en hausse (estimation)' });
  return {
    recettes: { tva: -coutTVA(t) * prix(e) },
    chocPrix: t.chocTrimestre,
    souverainete: t.part < 1 ? 1 : 0,
    menages,
  };
}

/** Annulation : les prix remontent (au moins de ce qui avait été répercuté). */
function annulerTVA(e) {
  const t = entreeReforme(e, 'tva_agriculture_francaise')?.pilotage;
  if (!t || !t.effetPrix) return;
  const q = e.macro.chocsPrixEnAttente;
  q[0] = (q[0] ?? 0) + BAISSE_PRIX_TTC * POIDS_ALIMENTATION_IPC * t.effetPrix;
}

// ======================================================================
// 5. AUTOSUFFISANCE ALIMENTAIRE
// ======================================================================
export const AXES_ALIMENTATION = [
  { id: 'soutien', nom: 'Soutien financier aux agriculteurs', part: 0.25, postes: { agriculture: 1 }, depreciation: 0.3 },
  { id: 'modernisation', nom: 'Modernisation des exploitations', part: 0.2, postes: { agriculture: 1 }, depreciation: 0.07 },
  { id: 'stockage', nom: 'Infrastructures de stockage', part: 0.1, postes: { agriculture: 0.7, transports: 0.3 }, depreciation: 0.04 },
  { id: 'agroalimentaire', nom: 'Industrie agroalimentaire', part: 0.15, postes: { economieFinances: 1 }, depreciation: 0.08 },
  { id: 'relocalisation', nom: 'Relocalisation de productions stratégiques (protéines végétales, fruits et légumes, engrais)', part: 0.15, postes: { agriculture: 0.6, economieFinances: 0.4 }, depreciation: 0.06 },
  { id: 'transmission', nom: 'Transmission des exploitations et installation des jeunes', part: 0.1, postes: { agriculture: 1 }, depreciation: 0.05 },
  { id: 'recherche', nom: 'Recherche agronomique', part: 0.05, postes: { recherche: 1 }, depreciation: 0.08 },
];
const ENVELOPPES_ALIMENTATION = { ambitieux: { enveloppe: 30, publique: 30, privee: 0 }, cible: { enveloppe: 12, publique: 12, privee: 0 } };
export const configAlimentation = (o) => ({
  nom: 'Autosuffisance alimentaire', annees: 10, axes: AXES_ALIMENTATION,
  rampe: [0.6, 0.9, 1.05, 1.1],
  ...(ENVELOPPES_ALIMENTATION[o] ?? ENVELOPPES_ALIMENTATION.ambitieux),
});
/** Capital productif agricole et agroalimentaire (Md€ pondérés). */
export const capitalAlimentaire = (s) => (s.modernisation ?? 0) + 1.5 * (s.relocalisation ?? 0) + 0.5 * (s.stockage ?? 0) + 0.7 * (s.agroalimentaire ?? 0) + 0.8 * (s.transmission ?? 0) + (s.recherche ?? 0);
/** Points d'auto-approvisionnement gagnés (au plus une dizaine : vergers, élevages et usines mettent des années à produire). */
export const gainAlimentaire = (p) => (p ? 10 * sature(capitalAlimentaire(p.stocks), 12) : 0);

function effetsAlimentation(e, o) {
  const cfg = configAlimentation(o);
  const p = etatPlan(e, 'autosuffisance_alimentaire');
  if (!p) return {};
  const k = sature(capitalAlimentaire(p.stocks), 12);
  // Moins de dépendance : une hausse mondiale de l'énergie (engrais, transport) se transmet moins aux prix alimentaires
  const m = e.monde;
  const varEnergie = m?.energiePrecedente ? m.energie / m.energiePrecedente - 1 : 0;
  const attenuation = varEnergie > 0 ? -POIDS_ALIMENTATION_IPC * 0.1 * varEnergie * 100 * (gainAlimentaire(p) / (100 - DEPART_SOUVERAINETE.alimentaire)) : 0;
  // Soutien au revenu : environ 390 000 exploitations (Agreste) ; plus de production à terme
  const soutienMensuel = (4 * p.executeTrimestre * 0.25) * 1e9 / 390000 / 12;
  return {
    depenses: depensesPlan(e, 'autosuffisance_alimentaire', cfg),
    chomageStructurel: -0.04 * k,
    potentielBonus: 0.01 * k,
    souverainete: 3 * k,
    chocPrix: attenuation,
    menages: { agriculteur: [{ montant: Math.round(soutienMensuel + 40 * k), texte: 'Plan d\'autosuffisance : soutien et production en hausse (moyenne)' }] },
  };
}

// ======================================================================
// 6. RÉINDUSTRIALISATION : DE 11 % À 22 % DU PIB
// ======================================================================
export const AXES_INDUSTRIE = [
  { id: 'usines', nom: 'Aides à l\'investissement : usines, robots, modernisation', part: 0.4, postes: { economieFinances: 1 }, depreciation: 0.07 },
  { id: 'foncier', nom: 'Foncier et sites industriels « clés en main »', part: 0.1, postes: { economieFinances: 0.5, transports: 0.5 }, depreciation: 0.03 },
  { id: 'competences', nom: 'Formation aux métiers de l\'industrie', part: 0.15, postes: { education: 1 }, depreciation: 0.04 },
  { id: 'innovation', nom: 'Innovation industrielle', part: 0.15, postes: { recherche: 1 }, depreciation: 0.1 },
  { id: 'energie', nom: 'Raccordements électriques et décarbonation des procédés', part: 0.1, postes: { ecologieEnergie: 1 }, depreciation: 0.04 },
  { id: 'fondsPropres', nom: 'Fonds propres des PME et ETI industrielles', part: 0.1, postes: { economieFinances: 1 }, depreciation: 0.08 },
];
const LEVIERS_INDUSTRIE = {
  // Tous les leviers : plan de 150 Md€ sur quinze ans, impôts de production, électricité à prix coûtant
  complet: { enveloppe: 150, publique: 150, privee: 0, impots: 8, energie: 1.5, preference: false },
  // Compétitivité seule : pas de subventions
  competitivite: { enveloppe: 0, publique: 0, privee: 0, impots: 8, energie: 1.5, preference: false },
  // Préférence européenne et plan de 60 Md€ sur dix ans
  preference: { enveloppe: 60, publique: 60, privee: 0, impots: 0, energie: 0, preference: true },
};
export const leviersIndustrie = (o) => LEVIERS_INDUSTRIE[o] ?? LEVIERS_INDUSTRIE.complet;
export const configIndustrie = (o) => ({
  nom: 'Réindustrialisation', annees: o === 'preference' ? 10 : 15, axes: AXES_INDUSTRIE,
  rampe: [0.5, 0.8, 1, 1.1],
  ...leviersIndustrie(o),
});
/**
 * Effet maximal de chaque levier, en points de PIB pour l'industrie (hypothèse
 * de jeu). Repère : aucun grand pays riche n'a relevé durablement sa part
 * industrielle de plus de quelques points en une décennie.
 */
export const GAIN_INDUSTRIE = { plan: 2, impots: 1, energie: 0.5, preference: 0.8 };
/** Emplois industriels par point de PIB : environ 3 millions d'emplois manufacturiers pour 10,8 % du PIB. */
export const EMPLOIS_PAR_POINT_INDUSTRIE = 280000;
/** Capital industriel aidé (Md€ pondérés). */
export const capitalIndustriel = (s) => (s.usines ?? 0) + 0.8 * (s.foncier ?? 0) + 0.7 * (s.competences ?? 0) + 0.8 * (s.innovation ?? 0) + 0.6 * (s.energie ?? 0) + (s.fondsPropres ?? 0);
/**
 * Points de PIB gagnés par l'industrie (hypothèse de jeu). Il faut des années
 * pour bâtir une usine, former, raccorder : chaque levier agit avec retard et
 * des rendements décroissants. La part de l'industrie baisse aussi d'elle-même
 * dans tous les pays riches (ses prix augmentent moins vite que ceux des
 * services) : le jeu ne modélise que l'effet des politiques.
 */
export function gainIndustrie(e, option, age) {
  const l = leviersIndustrie(option);
  const p = etatPlan(e, 'industrie_22');
  const plan = p ? GAIN_INDUSTRIE.plan * sature(capitalIndustriel(p.stocks), 80) : 0;
  const fiscal = l.impots ? GAIN_INDUSTRIE.impots * rampe(age - 4, 40) : 0;
  const energie = l.energie ? GAIN_INDUSTRIE.energie * rampe(age - 4, 24) : 0;
  const preference = l.preference ? GAIN_INDUSTRIE.preference * rampe(age - 8, 32) : 0;
  return plan + fiscal + energie + preference;
}

function effetsIndustrie(e, o, age) {
  const l = leviersIndustrie(o);
  const p = etatPlan(e, 'industrie_22');
  const gain = gainIndustrie(e, o, age);
  return {
    depenses: p ? depensesPlan(e, 'industrie_22', configIndustrie(o)) : {},
    // Suppression de la C3S, baisse de la CFE ; électricité nucléaire à prix coûtant (moindres dividendes d'EDF)
    recettes: { fixe: -(l.impots * rampe(age, 4) + l.energie) * prix(e) },
    potentielBonus: 0.015 * gain,
    // Une partie des emplois industriels vient d'autres secteurs : l'effet net sur le chômage est plus faible
    chomageStructurel: -0.08 * gain,
    souverainete: 1.2 * gain,
    // Plus d'usines en France : plus d'émissions sur le territoire, même avec une électricité décarbonée (moins d'émissions importées, non comptées)
    emissionsEvitees: -3 * gain,
  };
}

// ======================================================================
// 7. FORMATION AUX MÉTIERS DE DEMAIN
// ======================================================================
export const AXES_EDUCATION = [
  { id: 'superieur', nom: 'Doubler les formations scientifiques et technologiques (écoles d\'ingénieurs, universités, IUT)', part: 0.4, postes: { recherche: 1 }, depreciation: 0.03 },
  { id: 'secondaire', nom: 'Mathématiques, sciences et informatique au collège et au lycée', part: 0.15, postes: { education: 1 }, depreciation: 0.03 },
  { id: 'apprentissage', nom: 'Apprentissage industriel', part: 0.2, postes: { travailEmploi: 1 }, depreciation: 0.06 },
  { id: 'ecoles', nom: 'Dix grandes écoles nationales des technologies stratégiques', part: 0.15, postes: { recherche: 1 }, depreciation: 0.03 },
  { id: 'chercheurs', nom: 'Attirer les meilleurs chercheurs internationaux', part: 0.1, postes: { recherche: 1 }, depreciation: 0.08 },
];
const ENVELOPPES_EDUCATION = {
  complet: { enveloppe: 50, publique: 50, privee: 0 },
  cible: { enveloppe: 20, publique: 20, privee: 0 },
  // Même plan, financé en partie en recentrant les aides à l'apprentissage sur les premiers niveaux et l'industrie
  recentrage: { enveloppe: 50, publique: 50, privee: 0, economies: 3 },
};
export const configEducation = (o) => ({
  nom: 'Formation aux métiers de demain', annees: 10, axes: AXES_EDUCATION,
  // Écoles à construire, professeurs à recruter : la montée en charge prend trois ans (hypothèse de jeu)
  rampe: [0.4, 0.7, 0.95, 1.1, 1.15],
  ...(ENVELOPPES_EDUCATION[o] ?? ENVELOPPES_EDUCATION.complet),
});
/** Capital de compétences scientifiques et techniques (Md€ pondérés). */
export const capitalCompetences = (s) => (s.superieur ?? 0) + 0.8 * (s.ecoles ?? 0) + (s.chercheurs ?? 0);
/**
 * Talents formés : jusqu'à +25 % de capacité de dépense pour les plans IA,
 * quantique, industrie et nucléaire grâce au plan « métiers de demain », et
 * jusqu'à +10 % grâce à la réforme des formations d'ingénieurs ; +30 % au plus
 * (hypothèses de jeu).
 */
export function multiplicateurTalents(e) {
  const p = etatPlan(e, 'education_metiers_demain');
  const plan = p ? 0.25 * sature(capitalCompetences(p.stocks), 20) : 0;
  const ecoles = 0.1 * Math.min(1, (e.competences?.ingenieurs ?? 0) / 15000);
  return 1 + Math.min(0.3, plan + ecoles);
}
/** Diplômes d'ingénieur délivrés en 2023 (SIES). */
export const INGENIEURS_DEPART = 48200;
/** Hausse maximale des diplômés, tous leviers confondus (+60 %, hypothèse de jeu : vivier de bacheliers scientifiques). */
export const PLAFOND_INGENIEURS = 0.6;
/** Ingénieurs diplômés en plus par an grâce au plan « métiers de demain ». */
export function ingenieursDuPlan(e) {
  const p = etatPlan(e, 'education_metiers_demain');
  return p ? INGENIEURS_DEPART * sature((p.stocks.superieur ?? 0) + 0.8 * (p.stocks.ecoles ?? 0), 30) : 0;
}
/**
 * Ingénieurs diplômés par an : les places créées produisent des diplômés au
 * fil des promotions (plan « métiers de demain » et réforme des formations
 * d'ingénieurs, dans une limite commune).
 */
export function ingenieursParAn(e) {
  const enPlus = ingenieursDuPlan(e) + (e.competences?.ingenieurs ?? 0);
  return INGENIEURS_DEPART + Math.min(PLAFOND_INGENIEURS * INGENIEURS_DEPART, enPlus);
}
/** Score des élèves de 4e en mathématiques (TIMSS 2023 : 479 ; moyenne de l'Union et de l'OCDE : 507). */
export const TIMSS_DEPART = 479;
/** Progrès maximal, tous leviers confondus (hypothèse de jeu). */
export const PLAFOND_MATHS = 35;
/** Points gagnés grâce au volet « collège et lycée » du plan « métiers de demain ». */
export function pointsMathsDuPlan(e) {
  const p = etatPlan(e, 'education_metiers_demain');
  return p ? 25 * sature(p.stocks.secondaire ?? 0, 6) : 0;
}
export function scoreMaths(e) {
  return TIMSS_DEPART + Math.min(PLAFOND_MATHS, pointsMathsDuPlan(e) + (e.competences?.maths ?? 0));
}

function effetsEducation(e, o, age) {
  const cfg = configEducation(o);
  const p = etatPlan(e, 'education_metiers_demain');
  if (!p) return {};
  const s = p.stocks;
  const depenses = depensesPlan(e, 'education_metiers_demain', cfg);
  // Recentrage : moins d'aides pour les contrats de niveau bac+3 et plus (où l'effet d'aubaine est le plus fort)
  if (cfg.economies) depenses.travailEmploi = (depenses.travailEmploi ?? 0) - cfg.economies * rampe(age, 4) * prix(e);
  const k = capitalCompetences(s) + 1.5 * (s.secondaire ?? 0);
  return {
    depenses,
    potentielBonus: 0.05 * sature(k, 40),
    offreTravail: 0.15 * sature((s.apprentissage ?? 0) + 0.5 * (s.superieur ?? 0) + (s.chercheurs ?? 0), 15),
    chomageStructurel: -0.1 * sature(s.apprentissage ?? 0, 6) + (cfg.economies ? 0.02 * rampe(age, 4) : 0),
    souverainete: 3 * sature(k, 40),
  };
}

// ======================================================================
// 8. FONDS SOUVERAIN CITOYEN : L'ÉPARGNE DES FRANÇAIS
// ======================================================================
/** Poches du fonds, avec leur rendement annuel attendu avant frais (hypothèses de jeu). */
export const POCHES_FONDS = [
  { id: 'pme', nom: 'PME industrielles', part: 0.3, rendement: 0.05 },
  { id: 'startup', nom: 'Start-up technologiques', part: 0.2, rendement: 0.06 },
  // Entreprises stratégiques : dividendes, plus l'évolution de la Bourse de la partie
  { id: 'strategiques', nom: 'Entreprises stratégiques', part: 0.2, rendement: 0.025 },
  { id: 'infrastructures', nom: 'Infrastructures', part: 0.2, rendement: 0.04 },
  { id: 'recherche', nom: 'Projets de recherche à long terme', part: 0.1, rendement: 0.005 },
];
/**
 * Formules : collecte annuelle attendue (Md€), garantie, taux servi, réduction
 * d'impôt, encours moyen par épargnant (€). Hypothèses de jeu.
 */
export const FORMULES_FONDS = {
  livret: { collecte: 15, garanti: true, tauxServi: 2.2, reduction: 0, encoursMoyen: 6000 },
  parts: { collecte: 4, garanti: false, tauxServi: 0, reduction: 0.25, encoursMoyen: 5000 },
  assurance_vie: { collecte: 8.6, garanti: false, tauxServi: 0, reduction: 0, encoursMoyen: 0, trimestres: 20 },
};
/** Frais de gestion annuels. */
export const FRAIS_FONDS = 0.01;
const sommePoches = (poches) => Object.values(poches).reduce((t, x) => t + x, 0);

function etatFonds(entree) {
  return (entree.pilotage ??= {
    poches: Object.fromEntries(POCHES_FONDS.map((x) => [x.id, 0])),
    encours: 0, collecte: 0, collecteTrimestre: 0, parts: 0, valeur: 100, droits: 0,
    garantie: 0, garantieTrimestre: 0, reductionImpot: 0, rendements: [], rendementAnnuel: 0,
    indicePrec: null, age: -1,
  });
}

/** Trimestre : collecte, rendement de chaque poche, frais, valeur de la part ou garantie de l'État. */
function piloterFonds(e, entree, age) {
  const o = entree.option;
  const F = FORMULES_FONDS[o] ?? FORMULES_FONDS.livret;
  const f = etatFonds(entree);
  if (f.age === age) return;
  f.age = age;
  // Collecte : montée en charge en un an ; pour l'assurance-vie, 2 % des encours en cinq ans, puis un filet
  const fin = F.trimestres && age >= F.trimestres ? 0.1 : 1;
  const c = (F.collecte / 4) * rampe(age, 4) * fin * prix(e);
  // Rendements trimestriels : PME selon la conjoncture, entreprises stratégiques selon la Bourse de la partie
  const indice = e.entreprises?.indice?.valeur ?? 100;
  const varIndice = f.indicePrec ? indice / f.indicePrec - 1 : 0;
  f.indicePrec = indice;
  const R = Object.fromEntries(POCHES_FONDS.map((x) => [x.id, x.rendement]));
  const r = {
    pme: (R.pme + 0.01 * (e.macro.ecartProduction ?? 0)) / 4,
    startup: R.startup / 4,
    strategiques: varIndice + R.strategiques / 4,
    infrastructures: (R.infrastructures + 0.003 * ((e.macro.inflation ?? 2) - 2)) / 4,
    recherche: R.recherche / 4,
  };
  const avant = sommePoches(f.poches);
  for (const x of POCHES_FONDS) f.poches[x.id] = Math.max(0, f.poches[x.id] * (1 + r[x.id] - FRAIS_FONDS / 4) + c * x.part);
  let apres = sommePoches(f.poches);
  const rendement = avant > 0 ? (apres - c) / avant - 1 : 0;
  f.rendements.push(rendement);
  if (f.rendements.length > 4) f.rendements.shift();
  f.rendementAnnuel = f.rendements.reduce((t, x) => t * (1 + x), 1) - 1;
  f.collecteTrimestre = c;
  f.collecte += c;
  if (F.garanti) {
    // Livret : l'État garantit le capital et le taux servi ; il comble l'écart si les placements ne suffisent pas
    f.droits = f.droits * (1 + F.tauxServi / 100 / 4) + c;
    const manque = Math.max(0, f.droits - apres);
    if (manque > 0) {
      for (const x of POCHES_FONDS) f.poches[x.id] += manque * x.part;
      apres += manque;
    }
    f.garantieTrimestre = manque;
    f.garantie += manque;
    f.valeur = 100;
  } else {
    // Parts : émises au prix du jour ; l'épargnant porte le risque
    f.parts += c / (f.valeur / 100);
    f.valeur = f.parts > 0 ? (100 * apres) / f.parts : 100;
    f.garantieTrimestre = 0;
  }
  f.reductionImpot += F.reduction * c;
  f.encours = apres;
}

function effetsFonds(e, o, age, entree) {
  const f = entree?.pilotage;
  if (!f) return {};
  const F = FORMULES_FONDS[o] ?? FORMULES_FONDS.livret;
  const pib = e.macro.pibNominal;
  // Une partie de l'épargne aurait de toute façon financé des entreprises (hypothèse : la moitié)
  const additionnel = 0.5;
  return {
    depenses: f.garantieTrimestre > 0 ? { economieFinances: 4 * f.garantieTrimestre } : {},
    recettes: F.reduction ? { impotRevenu: -F.reduction * 4 * f.collecteTrimestre } : {},
    chocDemande: 0.2 * 0.6 * additionnel * (4 * f.collecteTrimestre) / pib * 100,
    potentielBonus: 0.05 * sature((additionnel * f.encours) / pib * 100, 3),
    souverainete: 3 * sature(f.poches.strategiques + f.poches.startup, 20),
  };
}

// ======================================================================
// LES HUIT RÉFORMES
// ======================================================================
const fichePlan = (lignes) => lignes;

export const REFORMES_SOUVERAINETE = [
  // ---------------------------------------------------------------------
  {
    id: 'rd_excedents',
    nom: 'Réinvestir tous les excédents budgétaires dans la recherche',
    categorie: 'recherche', pays: FR, vehicule: 'PLF',
    resume: 'Chaque fois que l\'État dégage un excédent, il est automatiquement versé à la recherche et développement (laboratoires, universités, entreprises innovantes), dans la limite de ce que la recherche peut absorber chaque année.',
    pedagogie: 'La loi organique relative aux lois de finances (article 34) oblige chaque loi de finances à dire à quoi serviront les éventuels surplus de recettes ; jusqu\'ici, ils vont à la réduction du déficit. La France consacre 2,18 % de son PIB à la recherche (64,1 Md€ en 2024, dont 1,44 point par les entreprises), loin de l\'objectif européen de 3 %. Mais le dernier excédent budgétaire date de 1974 : avec la règle stricte, il ne se passerait rien tant que le déficit n\'a pas disparu. D\'où deux variantes : réinvestir aussi les « bonnes surprises » (un déficit meilleur que prévu), ou partager entre recherche et désendettement. Une règle de ce type est procyclique : elle dépense davantage quand l\'économie va bien. Enfin, la recherche ne peut pas absorber des sommes soudaines : un excédent de 3 % du PIB représenterait plus de 90 Md€, davantage que toute la dépense de recherche du pays. Dans le jeu, la dotation de l\'année est plafonnée à ce que la recherche sait dépenser (6 Md€ la première année, 12 Md€ ensuite) ; au-delà, l\'excédent réduit la dette.',
    pour: ['Rattraper l\'objectif de 3 % du PIB consacré à la recherche', 'Donner à la recherche des moyens stables, à l\'abri des arbitrages de chaque année', 'Récompenser la bonne gestion par un investissement d\'avenir'],
    contre: ['Les excédents serviraient aussi à rembourser une dette de plus de 115 % du PIB', 'Règle procyclique : on dépense plus quand tout va bien', 'Des crédits soudains se dépensent mal : la recherche ne peut absorber que quelques milliards de plus par an'],
    exemples: ['Union européenne : objectif de 3 % du PIB pour la recherche depuis la stratégie de Lisbonne (2000)', 'Suède et Allemagne : plus de 3 % du PIB consacrés à la recherche'],
    sources: [
      { texte: 'SIES : la dépense de recherche et développement en 2024 (2,18 % du PIB)', url: 'https://www.enseignementsup-recherche.gouv.fr/fr/la-depense-de-recherche-et-developpement-experimental-en-2024-103227' },
      { texte: 'Loi organique relative aux lois de finances (LOLF), article 34 : utilisation des surplus de recettes', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000394028' },
      { texte: 'IFRAP : retour sur 50 ans de déficit public (dernier excédent en 1974)', url: 'https://www.ifrap.org/data/retour-sur-50-ans-de-deficit-public' },
    ],
    options: [
      { id: 'excedents', nom: 'Les excédents effectifs seulement (solde public positif)', description: 'Fidèle à la lettre : rien ne se passe tant que le budget reste en déficit.' },
      { id: 'surprises', nom: 'Les excédents et les « bonnes surprises » (déficit meilleur que l\'objectif de l\'année)', description: 'La règle agit plus tôt, mais dépense ce qui aurait réduit la dette.' },
      { id: 'moitie', nom: 'Moitié pour la recherche, moitié pour le désendettement', description: 'Partage des excédents et des bonnes surprises.' },
    ],
    delai: 1,
    appliquer(e) { if (!etatPlan(e, 'rd_excedents')) initialiserPlan(e, 'rd_excedents', CONFIG_RD); else e.plans.rd_excedents.actif = true; },
    annuler(e) { arreterPlan(e, 'rd_excedents'); },
    /** Chaque début d'année : bilan de l'année écoulée, puis exécution des crédits de recherche. */
    piloter(e, entree) {
      const r = (entree.pilotage ??= { allocations: [], derniereAnnee: null });
      if (!etatPlan(e, 'rd_excedents')) initialiserPlan(e, 'rd_excedents', CONFIG_RD);
      const b = e.finances.dernierBilan;
      if (e.trimestre.t === 1 && r.derniereAnnee !== e.trimestre.annee && b?.annee === e.trimestre.annee - 1) {
        r.derniereAnnee = e.trimestre.annee;
        const montant = montantExcedents(entree.option, b);
        // La recherche ne peut pas absorber des dizaines de milliards d'un coup : au-delà de sa capacité de l'année, l'excédent réduit la dette
        const p = etatPlan(e, 'rd_excedents');
        const capacite = CONFIG_RD.capaciteParAnnee[Math.min(p.anneesCredits, CONFIG_RD.capaciteParAnnee.length - 1)];
        const alloue = Math.min(montant, Math.max(0, capacite - p.disponible));
        r.allocations.push({ annee: b.annee, deficit: b.deficit, montant, alloue, auDela: montant - alloue });
        if (r.allocations.length > 40) r.allocations.shift();
        if (alloue > 0.05) {
          ajouterCredits(e, 'rd_excedents', alloue);
          const reste = montant - alloue > 0.05 ? ` ; ${arrondi(montant - alloue, 1)} Md€ de plus, au-delà de ce que la recherche peut absorber, réduisent la dette` : '';
          e.journal.push({ tour: e.tour, trimestre: `T1 ${e.trimestre.annee}`, type: 'budget', texte: `Règle d'or de la recherche : ${arrondi(alloue, 1)} Md€ ${b.deficit < 0 ? 'd\'excédent' : 'de « bonne surprise » budgétaire'} de ${b.annee} sont réinvestis dans la recherche${reste}.` });
        }
      }
      piloterPlan(e, 'rd_excedents', CONFIG_RD);
    },
    effets(e) {
      const p = etatPlan(e, 'rd_excedents');
      if (!p) return {};
      const k = sature(p.stocks.recherche ?? 0, 40);
      return { depenses: depensesPlan(e, 'rd_excedents', CONFIG_RD), souverainete: 3 * k, chomageStructurel: -0.02 * k };
    },
    note(e, entree) {
      const p = etatPlan(e, 'rd_excedents');
      const total = (entree.pilotage?.allocations ?? []).reduce((s, a) => s + (a.alloue ?? a.montant), 0);
      const dette = (entree.pilotage?.allocations ?? []).reduce((s, a) => s + (a.auDela ?? 0), 0);
      return total > 0 ? `${arrondi(total, 1)} Md€ réaffectés, ${arrondi(p?.execute ?? 0, 1)} Md€ dépensés${dette > 0.05 ? `, ${arrondi(dette, 1)} Md€ au-delà affectés à la dette` : ''}` : 'aucun excédent à réinvestir pour l\'instant';
    },
    reaction: (e, o) => ({ chocs: { jeunes: 1, fonctionnaires: 1, entrepreneurs: 1 }, credibilite: { excedents: 0, surprises: -0.05, moitie: -0.02 }[o] ?? 0 }),
    axes: { rigueur: 0, marche: 0.1 },
    axesParOption: { excedents: { rigueur: 0.1 }, surprises: { rigueur: -0.3 }, moitie: { rigueur: 0 } },
    positionsGroupes: { EPR: 0.3, DEM: 0.4, HOR: 0.1, DR: 0.1, UDR: 0, RN: 0.1, LIOT: 0.3, SOC: 0.4, ECOS: 0.3, LFI: 0.2, GDR: 0.3 },
    positionsGroupesParOption: { surprises: { DR: -0.2, HOR: -0.3, UDR: -0.1 } },
    chiffrage: 'Aucun coût tant que le budget est en déficit (option stricte). Option « bonnes surprises » : tout point de déficit en dessous de l\'objectif (environ 30 Md€) part à la recherche. Dotation plafonnée à la capacité d\'absorption de la recherche : 6 Md€ la première année, 9 Md€ la deuxième, 12 Md€ ensuite (hypothèse de jeu) ; au-delà, l\'excédent réduit la dette.',
    fiche: fichePlan([
      ['Coût initial', 'Nul : la règle ne coûte que s\'il y a un excédent, ou une « bonne surprise » avec les variantes.'],
      ['Coût annuel', 'Égal aux excédents réaffectés, dans la limite de ce que la recherche peut absorber (6 Md€ la première année, 12 Md€ par an à terme) ; au-delà, l\'excédent réduit la dette.'],
      ['Financement', 'Les excédents eux-mêmes : c\'est autant de dette qui n\'est pas remboursée.'],
      ['Déficit et dette', 'Pas de déficit nouveau, mais la dette baisse moins vite ; la variante « bonnes surprises » dépense ce qui aurait réduit le déficit.'],
      ['PIB et croissance', 'Les crédits alimentent le stock de connaissances du jeu : effet sur le PIB potentiel au bout de deux à cinq ans.'],
      ['Emploi', 'Chercheurs, ingénieurs, doctorants, techniciens : des emplois qualifiés.'],
      ['Court, moyen, long terme', 'Court terme : rien tant que le budget reste en déficit. Moyen terme : appels à projets, recrutements. Long terme : productivité, effort de recherche vers 3 % du PIB.'],
      ['Réactions', 'Consensus pour la recherche ; les partisans du désendettement et les agences de notation préfèrent que les surplus réduisent la dette.'],
      ['Risques', 'Règle procyclique, saupoudrage de crédits soudains, contournement de l\'objectif de désendettement.'],
    ]),
  },

  // ---------------------------------------------------------------------
  {
    id: 'plan_ia',
    nom: 'Plan national de 300 Md€ pour l\'intelligence artificielle',
    categorie: 'strategiques', pays: FR, vehicule: 'loi',
    resume: 'Une loi de programmation sur dix ans : 100 Md€ pour le calcul (centres de données, supercalculateurs), 70 Md€ pour la recherche et des modèles d\'IA souverains, 50 Md€ pour les entreprises, 40 Md€ pour la formation, 40 Md€ pour l\'IA dans les services publics, la défense et l\'industrie.',
    pedagogie: 'En 2024, l\'investissement privé dans l\'IA a atteint 109 Md$ aux États-Unis, 9,3 Md$ en Chine et 4,5 Md$ au Royaume-Uni (Stanford, AI Index 2025). En mars 2024, la Commission de l\'IA recommandait un effort public de 27 Md€ sur cinq ans ; en février 2025, au sommet de Paris, la France a annoncé 109 Md€ d\'investissements privés (fonds émiratis et canadiens notamment), et l\'Union l\'initiative InvestAI (200 Md€). 300 Md€ sur dix ans, c\'est environ 1 % du PIB chaque année, onze fois ce que recommandait la Commission. Une loi de programmation ne fait qu\'annoncer : chaque tranche doit être votée en loi de finances, puis dépensée, au rythme des projets, des raccordements électriques et des recrutements. Les gains de productivité viennent surtout de l\'adoption de l\'IA par les entreprises et les administrations ; les modèles et les centres de calcul « souverains » achètent surtout de l\'indépendance. Le matériel (cartes graphiques) est importé et s\'use en quatre à cinq ans.',
    pour: ['Rattraper le retard sur les États-Unis et la Chine', 'Des modèles et un calcul souverains : moins de dépendance aux géants américains', 'Productivité et emplois qualifiés, attractivité pour les chercheurs'],
    contre: ['Environ 1 % du PIB par an : un déficit plus lourd en pleine procédure européenne', 'On annonce plus qu\'on ne sait dépenser : sous-exécution, saupoudrage', 'Matériel importé (Nvidia), obsolète en quatre à cinq ans ; électricité et eau des centres de données'],
    exemples: ['États-Unis : projet privé Stargate (500 Md$ annoncés en 2025)', 'Union européenne : InvestAI, 200 Md€ dont 20 Md€ pour des « gigafabriques » d\'IA (2025)', 'France : supercalculateur Jean Zay et Alice Recoque, premier supercalculateur exaflopique français annoncé'],
    sources: [
      { texte: 'Stanford HAI : AI Index 2025, économie (investissement privé dans l\'IA par pays)', url: 'https://hai.stanford.edu/ai-index/2025-ai-index-report/economy' },
      { texte: 'Gouvernement : les 25 recommandations de la Commission de l\'IA (mars 2024)', url: 'https://www.info.gouv.fr/actualite/25-recommandations-pour-lia-en-France' },
      { texte: 'Gouvernement : Paris accueille le sommet pour l\'action sur l\'IA (février 2025)', url: 'https://www.info.gouv.fr/actualite/paris-accueille-le-sommet-pour-laction-sur-lia' },
      { texte: 'Synergy Research : les fournisseurs européens détiennent 15 % du cloud en Europe', url: 'https://www.srgresearch.com/articles/european-cloud-providers-local-market-share-now-holds-steady-at-15' },
    ],
    options: [
      { id: 'emprunt', nom: '300 Md€ de crédits publics sur dix ans, financés par l\'emprunt', description: 'Environ 30 Md€ par an une fois la montée en charge faite : un point de PIB de déficit en plus.' },
      { id: 'levier', nom: 'Effet de levier : 100 Md€ publics, 200 Md€ attendus du privé et de l\'Union (InvestAI)', description: 'Le privé ne vient qu\'en partie, selon le climat des affaires et la crédibilité de l\'État.' },
      { id: 'redeploiement', nom: '300 Md€ financés par redéploiement : économies sur d\'autres dépenses', description: 'Aides, fonctionnement de l\'État, logement, transports, culture ; 70 % des économies se concrétisent.' },
    ],
    delai: 1,
    appliquer(e, o) {
      initialiserPlan(e, 'plan_ia', configIA(o));
      decalerRelations(e, RELATIONS_IA[o] ?? {});
    },
    annuler(e, o) {
      arreterPlan(e, 'plan_ia');
      decalerRelations(e, RELATIONS_IA[o] ?? {}, -1);
    },
    piloter(e, entree) {
      const p = etatPlan(e, 'plan_ia');
      piloterPlan(e, 'plan_ia', configIA(entree.option), { realisationPrivee: realisationPrivee(e, p, 0.5), multiplicateurCapacite: multiplicateurTalents(e) });
    },
    effets: (e, o) => effetsIA(e, o),
    note: (e) => notePlan(e, 'plan_ia'),
    reaction: (e, o) => ({
      emprunt: { chocs: { entrepreneurs: 3, jeunes: 2, salaries: -1, fonctionnaires: -1, retraites: -2 }, credibilite: -0.25, instabilite: 0.02 },
      levier: { chocs: { entrepreneurs: 4, jeunes: 2, retraites: -1 }, credibilite: -0.06 },
      redeploiement: { chocs: { entrepreneurs: 2, jeunes: 1, fonctionnaires: -4, salaries: -2, retraites: -1 }, grief: { fonctionnaires: 3 } },
    }[o] ?? {}),
    axes: { rigueur: -0.6, marche: 0.3, ecologie: -0.3 },
    axesParOption: { levier: { rigueur: -0.3, marche: 0.5, europe: 0.4 }, redeploiement: { rigueur: 0.3, marche: 0.4, social: -0.3 } },
    positionsGroupesParOption: {
      emprunt: { EPR: 0.3, DEM: 0.2, HOR: -0.3, DR: -0.4, UDR: -0.2, RN: 0.1, LIOT: 0, SOC: 0.1, ECOS: -0.4, LFI: -0.3, GDR: -0.2 },
      levier: { EPR: 0.5, DEM: 0.4, HOR: 0.3, DR: 0.2, UDR: 0.1, RN: 0, LIOT: 0.2, SOC: 0, ECOS: -0.4, LFI: -0.5, GDR: -0.4 },
      redeploiement: { EPR: 0.3, DEM: 0.1, HOR: 0.4, DR: 0.4, UDR: 0.3, RN: -0.1, LIOT: -0.1, SOC: -0.4, ECOS: -0.6, LFI: -0.7, GDR: -0.6 },
    },
    chiffrage: 'Hypothèses de jeu : premiers crédits dans la loi de finances suivante ; exécution plafonnée à 9 Md€ la première année, 24 Md€ la troisième, 30 à 36 Md€ ensuite. Fonctionnement des centres de calcul publics : environ 6 % du parc par an. Effets à terme, avec des rendements décroissants : jusqu\'à +0,08 point de croissance potentielle par an (plus l\'effet du stock de recherche), −0,08 point de chômage structurel, souveraineté économique jusqu\'à +8.',
    fiche: fichePlan([
      ['Coût initial', 'Aucun à l\'annonce : les premiers crédits arrivent avec la loi de finances suivante, puis montent en charge (9 Md€ dépensés la première année au plus, environ 30 Md€ par an au bout de quatre ans avec l\'option « emprunt »).'],
      ['Coût annuel de fonctionnement', 'Énergie, maintenance et personnel des centres de calcul publics : environ 6 % du parc installé par an (de l\'ordre de 3 Md€ par an à terme). Pour garder la même puissance, il faut aussi renouveler le matériel tous les quatre à cinq ans.'],
      ['Financement', 'Emprunt ; effet de levier (100 Md€ publics, 200 Md€ attendus du privé et d\'InvestAI, dont une partie seulement viendra) ; ou redéploiement d\'autres dépenses (70 % des économies se concrétisent).'],
      ['Déficit et dette', 'Seul ce qui est dépensé creuse le déficit. Avec l\'emprunt, environ un point de PIB par an et près de dix points de dette en dix ans ; les marchés le voient dès le vote.'],
      ['PIB et croissance', 'À court terme, un soutien à l\'activité, atténué car le matériel est importé. À long terme, la diffusion de l\'IA et la recherche relèvent la croissance potentielle, avec des rendements décroissants.'],
      ['Emploi', 'Chercheurs, ingénieurs, techniciens, formateurs ; 40 Md€ pour former. L\'IA automatise aussi des tâches : des emplois changent ou disparaissent.'],
      ['Court, moyen, long terme', 'Court terme : déficit, chantiers, raccordements, recrutements. Moyen terme : modèles, start-up, adoption dans les administrations. Long terme : productivité, souveraineté numérique.'],
      ['Réactions', 'Entrepreneurs et jeunes favorables ; salariés et fonctionnaires inquiets de l\'automatisation ; écologistes réservés (électricité, eau) ; pays « frugaux » et Allemagne inquiets pour la dette ; Washington méfiant envers la souveraineté numérique.'],
      ['Risques', 'Sous-exécution, files d\'attente pour les raccordements, débauchage des chercheurs, dépendance aux puces américaines, aides d\'État contestées à Bruxelles, obsolescence du matériel, saupoudrage.'],
    ]),
  },

  // ---------------------------------------------------------------------
  {
    id: 'plan_quantique',
    nom: 'Plan national de 150 Md€ pour les technologies quantiques',
    categorie: 'strategiques', pays: FR, vehicule: 'loi',
    resume: 'Une loi de programmation sur quinze ans : ordinateurs quantiques, cryptographie et cybersécurité quantiques, recherche fondamentale, applications militaires et industrielles, formation, filière industrielle française.',
    pedagogie: 'La stratégie nationale lancée en 2021 a mobilisé 1,8 Md€ sur cinq ans, dont environ 1,5 Md€ d\'argent public ; une nouvelle phase ajoute 1 Md€ pour 2026-2030. La France compte des start-up remarquées (calcul quantique à atomes neutres, à photons, qubits « chats »), et le programme PROQCIMA vise un ordinateur quantique tolérant aux fautes pour l\'État. 150 Md€, c\'est près de cent fois l\'effort actuel, et plus que toutes les annonces publiques mondiales réunies : au début de 2025, les gouvernements avaient annoncé de l\'ordre de 10 Md$ en quelques mois, dont 7,4 Md$ pour le Japon (McKinsey). La filière ne peut pas dépenser une telle somme vite : dans le jeu, l\'exécution part de moins de 1 Md€ par an. Les retombées économiques sont lointaines et incertaines ; les applications de défense et de chiffrement post-quantique sont plus proches.',
    pour: ['Prendre une avance dans une technologie de rupture', 'Chiffrement, renseignement, défense : une question de souveraineté', 'Une filière industrielle française déjà reconnue'],
    contre: ['Coût sans commune mesure avec la capacité de la filière', 'Retombées lointaines : pas d\'ordinateur quantique utile avant longtemps', 'Risque de bulle financière autour des start-up'],
    exemples: ['Japon : environ 7,4 Md$ annoncés au début de 2025', 'États-Unis : National Quantum Initiative (2018)', 'Union européenne : Quantum Flagship (1 Md€ sur dix ans)'],
    sources: [
      { texte: 'Gouvernement : 1,8 Md€ en faveur des technologies quantiques (2021)', url: 'https://www.info.gouv.fr/actualite/18-m-eu-en-faveur-des-technologies-quantiques' },
      { texte: 'Gouvernement : 1 Md€ supplémentaire pour la stratégie nationale quantique (2026-2030)', url: 'https://www.info.gouv.fr/actualite/souverainete-technologique-la-france-investit-1-milliard-d-euros-supplementaire-dans-la-strategie-nationale-quantique' },
      { texte: 'McKinsey : Quantum Technology Monitor 2025', url: 'https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-year-of-quantum-from-concept-to-reality-in-2025' },
    ],
    options: [
      { id: 'emprunt', nom: '150 Md€ de crédits publics sur quinze ans, financés par l\'emprunt', description: '10 Md€ par an inscrits ; la filière ne pourra en dépenser qu\'une partie pendant des années.' },
      { id: 'levier', nom: '50 Md€ publics, 100 Md€ attendus du privé et de l\'Europe', description: 'Le privé suit selon le climat des affaires et les premiers résultats.' },
      { id: 'europeen', nom: 'Porter un programme européen de 150 Md€, dont 30 Md€ français', description: 'Projet important d\'intérêt européen commun : la part qui revient à des projets en France dépend des relations avec les partenaires.' },
    ],
    delai: 1,
    appliquer(e, o) {
      initialiserPlan(e, 'plan_quantique', configQuantique(o));
      if (o === 'europeen') decalerRelations(e, RELATIONS_QUANTIQUE_EUROPE);
    },
    annuler(e, o) {
      arreterPlan(e, 'plan_quantique');
      if (o === 'europeen') decalerRelations(e, RELATIONS_QUANTIQUE_EUROPE, -1);
    },
    piloter(e, entree) {
      const p = etatPlan(e, 'plan_quantique');
      const r = e.international?.relations ?? {};
      const realisation = entree.option === 'europeen'
        ? borne(0.25 + 0.006 * (r.ue ?? 0) + 0.004 * (r.allemagne ?? 0), 0.1, 0.85)
        : realisationPrivee(e, p, 0.35) * (0.7 + 0.3 * sature(capitalQuantique(p?.stocks ?? {}), 20));
      piloterPlan(e, 'plan_quantique', configQuantique(entree.option), { realisationPrivee: realisation, multiplicateurCapacite: multiplicateurTalents(e) });
    },
    effets: (e, o) => effetsQuantique(e, o),
    note: (e) => notePlan(e, 'plan_quantique'),
    reaction: (e, o) => ({
      emprunt: { chocs: { entrepreneurs: 2, jeunes: 1, retraites: -1 }, credibilite: -0.12 },
      levier: { chocs: { entrepreneurs: 2, jeunes: 1 }, credibilite: -0.03 },
      europeen: { chocs: { entrepreneurs: 1, jeunes: 1 }, credibilite: -0.01 },
    }[o] ?? {}),
    axes: { rigueur: -0.5, marche: 0.2, securite: 0.3 },
    axesParOption: { levier: { rigueur: -0.2, marche: 0.4, securite: 0.3 }, europeen: { europe: 0.7, rigueur: -0.1, securite: 0.2 } },
    positionsGroupesParOption: {
      emprunt: { EPR: 0.3, DEM: 0.3, HOR: -0.1, DR: -0.2, UDR: -0.1, RN: 0.1, LIOT: 0.1, SOC: 0.1, ECOS: -0.1, LFI: -0.1, GDR: 0 },
      levier: { EPR: 0.4, DEM: 0.3, HOR: 0.2, DR: 0.2, UDR: 0.1, RN: 0, LIOT: 0.1, SOC: 0, ECOS: -0.1, LFI: -0.3, GDR: -0.2 },
      europeen: { EPR: 0.5, DEM: 0.5, HOR: 0.3, DR: 0, UDR: -0.5, RN: -0.6, LIOT: 0.2, SOC: 0.4, ECOS: 0.2, LFI: -0.2, GDR: -0.1 },
    },
    chiffrage: 'Hypothèses de jeu : exécution plafonnée à 0,8 Md€ la première année, 4,5 Md€ la cinquième, 10 Md€ la dixième. Une percée scientifique devient possible après trois ans (de 0,4 % à 3,4 % de chances par trimestre selon le capital scientifique accumulé). À terme : jusqu\'à +0,03 point de croissance potentielle par an (plus d\'éventuelles percées), souveraineté économique jusqu\'à +6.',
    fiche: fichePlan([
      ['Coût initial', 'Aucun à l\'annonce ; la loi de finances suivante ouvre 10 Md€ (option « emprunt »), mais moins de 1 Md€ peut être dépensé la première année.'],
      ['Coût annuel de fonctionnement', 'Laboratoires, salles blanches, cryogénie, ingénieurs : il faut les entretenir après le plan, sinon le capital scientifique s\'use (8 à 12 % par an dans le jeu).'],
      ['Financement', 'Emprunt ; effet de levier (50 Md€ publics, 100 Md€ attendus du privé et de l\'Europe) ; ou programme européen (30 Md€ français, le reste apporté par l\'Union et les partenaires).'],
      ['Déficit et dette', 'Le déficit ne suit que l\'exécution, lente au début : l\'écart entre crédits votés et dépensés grandit si l\'on vote toute la tranche chaque année.'],
      ['PIB et croissance', 'Peu d\'effet à court terme ; à moyen et long terme, recherche et filière relèvent la croissance potentielle, surtout en cas de percée.'],
      ['Emploi', 'Quelques milliers de chercheurs et d\'ingénieurs très qualifiés : la formation est le premier goulet.'],
      ['Court, moyen, long terme', 'Court terme : recrutements, laboratoires. Moyen terme : chiffrement post-quantique, capteurs, premières machines. Long terme : ordinateur tolérant aux fautes, applications industrielles.'],
      ['Réactions', 'Peu visible pour l\'opinion ; entrepreneurs et chercheurs favorables ; les partisans de la rigueur jugent le montant démesuré ; l\'option européenne rapproche de l\'Allemagne et divise les souverainistes.'],
      ['Risques', 'Sommes impossibles à dépenser utilement, bulle financière, technologie qui tarde, fuite des talents ; en face, une possibilité de percée majeure.'],
    ]),
  },

  // ---------------------------------------------------------------------
  {
    id: 'tva_agriculture_francaise',
    nom: 'TVA réduite de moitié sur les produits de l\'agriculture française',
    categorie: 'souverainete', pays: FR, vehicule: 'PLF',
    resume: 'Passer de 5,5 % à 2,75 % la TVA sur les produits alimentaires issus de l\'agriculture française, pour soutenir les producteurs, les circuits courts et le pouvoir d\'achat.',
    pedagogie: 'Les produits alimentaires sont déjà au taux réduit de 5,5 % : sur 192,8 Md€ de dépenses alimentaires (Insee, 2025), la TVA rapporte environ 10 Md€. La diviser par deux ferait baisser les prix d\'au plus 2,6 %, si tout est répercuté. Or c\'est rarement le cas : la baisse de TVA dans la restauration en 2009 n\'a fait baisser les prix que d\'environ 2 % au lieu de 14 % (Benzarti et Carloni) ; à l\'inverse, l\'Espagne a répercuté presque entièrement sa baisse de TVA sur les aliments de base en 2023, sous la surveillance de l\'autorité de la concurrence. D\'où l\'importance d\'un contrôle. Autre obstacle : le droit européen. Le traité (article 110) interdit de taxer davantage les produits des autres pays de l\'Union que les produits nationaux ; une TVA réservée à l\'origine française exposerait à une procédure d\'infraction, et les règles du commerce mondial posent le même principe. La directive de 2022 permet en revanche un taux inférieur à 5 % sur toute l\'alimentation.',
    pour: ['Pouvoir d\'achat sur un poste contraint', 'Soutien aux producteurs français et aux circuits courts', 'Un signal fort de préférence pour les produits français'],
    contre: ['3,5 à 5 Md€ de recettes en moins par an', 'Répercussion incertaine sur les prix sans contrôle', 'Réserver la baisse aux produits français est contraire au droit européen'],
    exemples: ['Espagne : TVA à 0 % sur les aliments de base en 2023 et 2024, largement répercutée', 'France : TVA de la restauration ramenée à 5,5 % en 2009, peu répercutée', 'Pologne : TVA à 0 % sur l\'alimentation en 2022 et 2023'],
    sources: [
      { texte: 'Insee Première n° 2110 : la consommation des ménages en 2025 (192,8 Md€ pour l\'alimentation et les boissons non alcoolisées)', url: 'https://www.insee.fr/fr/statistiques/9006503' },
      { texte: 'Benzarti et Carloni : « Who Really Benefits from Consumption Tax Cuts? » (American Economic Journal, 2019)', url: 'https://www.aeaweb.org/doi/10.1257/pol.20170504' },
      { texte: 'VoxEU (CEPR) : l\'incidence des hausses et des baisses de TVA en Europe', url: 'https://cepr.org/voxeu/columns/assessing-incidence-value-added-taxes' },
      { texte: 'CNMC (autorité espagnole de la concurrence) : étude sur la baisse de TVA des aliments (2023)', url: 'https://cnmc.es/prensa/estudio-iva-alimentos-20230810' },
      { texte: 'EUR-Lex : directive (UE) 2022/542 sur les taux réduits de TVA', url: 'https://eur-lex.europa.eu/eli/dir/2022/542/oj' },
      { texte: 'EUR-Lex : traité sur le fonctionnement de l\'Union européenne, article 110', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:12016E110' },
    ],
    options: [
      { id: 'origine', nom: 'Produits d\'origine française, sans dispositif de contrôle', description: 'Environ 3,5 Md€ par an. Personne ne vérifie la baisse des prix ; procédure européenne probable.' },
      { id: 'origine_controle', nom: 'Produits d\'origine française, avec contrôle de la répercussion', description: 'Observatoire des prix et des marges, contrôles de la répression des fraudes, affichage du prix avant et après. Procédure européenne probable.' },
      { id: 'toute', nom: 'Toute l\'alimentation, quelle que soit son origine, avec contrôle', description: 'Environ 5 Md€ par an, compatible avec le droit européen ; ne favorise pas les produits français.' },
    ],
    delai: 1,
    annuler: (e) => annulerTVA(e),
    piloter: (e, entree, age) => piloterTVA(e, entree, age),
    effets: (e, o, age, entree) => effetsTVA(e, o, age, entree),
    note(e, entree) {
      const t = entree.pilotage;
      if (!t) return null;
      const proc = { null: '', mise_en_demeure: ' · mise en demeure de la Commission', defendue: ' · procédure européenne en cours', astreinte: ' · condamnée, astreinte', close: '', sans_objet: '' }[String(t.procedure)] ?? '';
      return `répercussion sur les prix ${t.controle ? 'mesurée' : 'estimée'} à ${Math.round(100 * t.rep)} %${t.part > PART_ORIGINE_FRANCE && t.part < 1 ? ' · étendue aux produits européens' : ''}${proc}`;
    },
    reaction: (e, o) => ({
      origine: { chocs: { agriculteurs: 6, salaries: 2, retraites: 2, jeunes: 1 }, credibilite: -0.04 },
      origine_controle: { chocs: { agriculteurs: 6, salaries: 2, retraites: 2, jeunes: 1, entrepreneurs: -1 }, credibilite: -0.04 },
      toute: { chocs: { agriculteurs: 3, salaries: 3, retraites: 3, jeunes: 2 }, credibilite: -0.06 },
    }[o] ?? {}),
    axes: { fiscal: -0.3, social: 0.3, rigueur: -0.3, europe: -0.6 },
    axesParOption: { toute: { fiscal: -0.3, social: 0.5, rigueur: -0.4, europe: 0 } },
    positionsGroupesParOption: {
      origine: { RN: 0.7, UDR: 0.5, DR: 0.3, LIOT: 0.2, EPR: -0.4, DEM: -0.4, HOR: -0.4, SOC: -0.2, ECOS: -0.2, LFI: -0.1, GDR: 0 },
      origine_controle: { RN: 0.7, UDR: 0.4, DR: 0.3, LIOT: 0.3, EPR: -0.3, DEM: -0.3, HOR: -0.4, SOC: 0, ECOS: -0.1, LFI: 0, GDR: 0.1 },
      toute: { RN: 0.5, UDR: 0.2, DR: 0, LIOT: 0.3, EPR: -0.3, DEM: -0.2, HOR: -0.5, SOC: 0.3, ECOS: 0.1, LFI: 0.5, GDR: 0.5 },
    },
    chiffrage: 'TVA sur l\'alimentation : environ 10 Md€ par an. Coût : 3,5 Md€ par an pour l\'origine française (70 % de la dépense, hypothèse de jeu), 5 Md€ pour toute l\'alimentation, plus 50 M€ pour le contrôle. Répercussion (hypothèse de jeu) : 60 % au départ puis 45 % sans contrôle, 85 % puis 80 % avec contrôle ; prix à la consommation de −0,15 à −0,35 %. Gain pour une famille de deux enfants : environ 8 à 20 € par mois.',
    fiche: fichePlan([
      ['Coût initial', 'Mise en place de l\'étiquetage de l\'origine et du contrôle : quelques dizaines de millions d\'euros.'],
      ['Coût annuel', 'Environ 3,5 Md€ de TVA en moins pour les produits français (5 Md€ pour toute l\'alimentation), plus 50 M€ par an pour le contrôle.'],
      ['Financement', 'Aucun prévu : la mesure creuse le déficit, sauf économies ou hausse d\'un autre impôt décidées dans l\'onglet Impôts ou Budget.'],
      ['Déficit et dette', 'Un peu plus de 0,1 point de PIB de déficit chaque année, et la dette qui va avec.'],
      ['PIB et croissance', 'Léger soutien à la consommation ; les ventes de produits français augmentent un peu si la baisse leur est réservée.'],
      ['Emploi', 'Effet faible : quelques emplois dans les filières agricoles et agroalimentaires.'],
      ['Court, moyen, long terme', 'Court terme : baisse des prix si elle est répercutée. Moyen terme : les marges se reconstituent sans contrôle ; procédure européenne. Long terme : coût durable pour un effet modeste sur la souveraineté.'],
      ['Réactions', 'Populaire, surtout chez les agriculteurs ; la grande distribution n\'aime pas être contrôlée ; Commission européenne, Espagne et Italie hostiles à une préférence d\'origine.'],
      ['Risques', 'Répercussion incomplète (les marges absorbent la baisse), condamnation par la Cour de justice de l\'Union, représailles commerciales, fraude sur l\'origine.'],
    ]),
  },

  // ---------------------------------------------------------------------
  {
    id: 'autosuffisance_alimentaire',
    nom: 'Plan national d\'autosuffisance alimentaire',
    categorie: 'souverainete', pays: FR, vehicule: 'loi',
    resume: 'Un plan sur dix ans pour que la France couvre d\'abord ses besoins alimentaires : soutien aux agriculteurs, modernisation, stockage, industrie agroalimentaire, relocalisation de productions stratégiques, transmission des exploitations, recherche agronomique.',
    pedagogie: 'En 2025, l\'excédent agricole et agroalimentaire de la France est tombé à 200 M€, son plus bas niveau historique (3,9 Md€ en 2024, 5,3 Md€ en 2023) ; en comptant les produits de la mer, il devient déficitaire pour la première fois depuis 1978 (Sénat). La France exporte des céréales, des vins et des produits laitiers, mais importe une grande partie de ses fruits, de sa volaille et des protéines pour nourrir le bétail. FranceAgriMer mesure des taux d\'auto-approvisionnement de 83 % pour les fruits tempérés, 86 % pour les légumes frais et 75 % pour la volaille (contre 104 % au début des années 2010). L\'autosuffisance dépend aussi des engrais, de l\'énergie et de l\'eau, souvent importés ou rares. La loi d\'orientation agricole de 2025 fait de la souveraineté alimentaire un intérêt général majeur ; les aides doivent respecter les règles européennes sur les aides d\'État et la politique agricole commune.',
    pour: ['Sécurité alimentaire face aux crises internationales et climatiques', 'Emplois agricoles et industriels dans les territoires', 'Renouvellement des générations d\'agriculteurs'],
    contre: ['Produire tout chez soi coûte plus cher que d\'échanger', 'Dépense publique durable', 'Dépendance qui demeure pour les engrais, l\'énergie et l\'eau'],
    exemples: ['France : plan de souveraineté pour les fruits et légumes (2023) et plan protéines végétales', 'Suisse : sécurité alimentaire inscrite dans la Constitution (2017)', 'Japon : objectif officiel d\'autosuffisance calorique'],
    sources: [
      { texte: 'FranceAgriMer : souveraineté alimentaire, mise à jour 2022-2024', url: 'https://www.franceagrimer.fr/sites/default/files/2026-06/DIA-MUL-Souverainete_alimentaire-MAJ_2022-2024.pdf' },
      { texte: 'FranceAgriMer : souveraineté alimentaire, mise à jour 2021-2023 (volaille)', url: 'https://www.franceagrimer.fr/sites/default/files/2025-06/DIA-MUL-Souverainte_alimentaire-MAJ_2021-2023.pdf' },
      { texte: 'Insee : commerce extérieur de produits agroalimentaires, 2000 à 2025', url: 'https://www.insee.fr/fr/statistiques/2015402' },
      { texte: 'Réussir : le solde agricole et agroalimentaire tombe à 200 M€ en 2025', url: 'https://www.reussir.fr/moins-5-milliards-deuros-le-solde-agricole-et-agroalimentaire-francais-seffondre-200-millions' },
      { texte: 'Sénat : rapport sur la souveraineté alimentaire (premier déficit depuis 1978, produits de la mer compris)', url: 'https://www.senat.fr/rap/r25-317/r25-317-syn.pdf' },
    ],
    options: [
      { id: 'ambitieux', nom: 'Plan de 30 Md€ sur dix ans', description: 'Environ 3 Md€ par an, plus d\'un cinquième des aides nationales actuelles à l\'agriculture.' },
      { id: 'cible', nom: 'Plan ciblé de 12 Md€ sur dix ans', description: 'Les filières en recul : fruits et légumes, volaille, protéines végétales.' },
    ],
    delai: 1,
    appliquer(e, o) { initialiserPlan(e, 'autosuffisance_alimentaire', configAlimentation(o)); },
    annuler(e) { arreterPlan(e, 'autosuffisance_alimentaire'); },
    piloter(e, entree) { piloterPlan(e, 'autosuffisance_alimentaire', configAlimentation(entree.option)); },
    effets: (e, o) => effetsAlimentation(e, o),
    note(e) {
      const p = etatPlan(e, 'autosuffisance_alimentaire');
      return p ? `${notePlan(e, 'autosuffisance_alimentaire')} · auto-approvisionnement +${arrondi(gainAlimentaire(p), 1)} ${mot(gainAlimentaire(p), 'point')}` : null;
    },
    reaction: (e, o) => (o === 'cible'
      ? { chocs: { agriculteurs: 5, salaries: 1 }, compensation: { agriculteurs: 2 }, credibilite: -0.01 }
      : { chocs: { agriculteurs: 8, salaries: 1, retraites: 1, entrepreneurs: 1 }, compensation: { agriculteurs: 4 }, credibilite: -0.03 }),
    axes: { social: 0.2, marche: -0.2, rigueur: -0.3, europe: -0.1 },
    axesParOption: { cible: { social: 0.2, marche: -0.1, rigueur: -0.1, europe: -0.1 } },
    positionsGroupes: { RN: 0.6, UDR: 0.4, DR: 0.5, LIOT: 0.4, EPR: 0.3, DEM: 0.4, HOR: 0.1, SOC: 0.3, ECOS: 0.1, LFI: 0.3, GDR: 0.4 },
    chiffrage: 'Hypothèses de jeu : 30 Md€ (ou 12 Md€) sur dix ans, montée en charge en deux ans ; jusqu\'à +10 points d\'auto-approvisionnement dans les filières en recul, environ +7 points au bout de dix ans pour le plan de 30 Md€ ; +0,25 Md€ de solde agroalimentaire par point gagné ; −0,04 point de chômage structurel à terme.',
    fiche: fichePlan([
      ['Coût initial', 'Les premiers crédits arrivent avec la loi de finances suivante ; environ 1,8 Md€ dépensés la première année pour le plan de 30 Md€.'],
      ['Coût annuel', 'Environ 3 Md€ par an pendant dix ans (1,2 Md€ pour le plan ciblé), dont un quart en soutien direct au revenu des agriculteurs.'],
      ['Financement', 'Budget de l\'État, donc déficit, sauf redéploiement d\'autres aides ; la politique agricole commune n\'est pas modifiée.'],
      ['Déficit et dette', 'Environ 0,1 point de PIB par an pour le plan de 30 Md€ ; à terme, moins d\'importations alimentaires.'],
      ['PIB et croissance', 'Effet faible sur la croissance (l\'agriculture pèse moins de 2 % du PIB), réel dans les territoires ruraux.'],
      ['Emploi', 'Emplois agricoles et agroalimentaires, installations de jeunes agriculteurs ; environ 3 500 emplois par point d\'auto-approvisionnement gagné (estimation de jeu).'],
      ['Court, moyen, long terme', 'Court terme : soutien au revenu. Moyen terme : vergers, bâtiments d\'élevage et usines entrent en production (trois à cinq ans). Long terme : moins de dépendance, meilleur solde commercial.'],
      ['Réactions', 'Agriculteurs et élus ruraux très favorables ; écologistes attentifs au modèle (agroécologie ou intensification) ; partenaires européens vigilants sur les aides d\'État.'],
      ['Risques', 'Produire plus cher qu\'à l\'importation, aides captées par les plus grandes exploitations, pression sur l\'eau et les sols, dépendance persistante aux engrais et à l\'énergie.'],
    ]),
  },

  // ---------------------------------------------------------------------
  {
    id: 'industrie_22',
    nom: 'Réindustrialisation : porter l\'industrie de 11 % à 22 % du PIB',
    categorie: 'souverainete', pays: FR, vehicule: 'loi',
    resume: 'Une loi de programmation industrielle avec un objectif : doubler le poids de l\'industrie manufacturière dans l\'économie. Leviers au choix : investissement public, impôts de production, électricité à prix coûtant, préférence européenne.',
    pedagogie: 'L\'industrie manufacturière représente 10,8 % de la valeur ajoutée en France, contre 16,0 % en Italie et 19,8 % en Allemagne (Trésor, début 2025 ; l\'écart avec l\'Allemagne est en partie dû à des méthodes de mesure différentes). Sa part recule dans presque tous les pays riches depuis trente ans, car les prix des biens industriels augmentent moins vite que ceux des services, et parce qu\'une partie des usines est partie en Europe de l\'Est et en Asie. Les impôts de production pèsent 3,6 % du PIB en France (Institut Montaigne, 2024), bien plus qu\'en Allemagne. Viser 22 %, c\'est dépasser l\'Allemagne : il faudrait plus de 300 Md€ de valeur ajoutée industrielle en plus, de l\'ordre de trois millions d\'emplois. Dans le jeu, tous les leviers réunis ajoutent environ 2 à 3 points en dix à quinze ans, ce qui serait déjà sans précédent récent dans un grand pays riche : 22 % est un cap politique, pas une trajectoire assurée.',
    pour: ['Emplois qualifiés dans les territoires, productivité plus forte que dans les services', 'Moins de dépendance aux importations (médicaments, composants, énergie)', 'Industrie de défense et technologies stratégiques'],
    contre: ['Objectif hors d\'atteinte avant des décennies : 22 %, c\'est plus que l\'Allemagne', 'Coût élevé pour les finances publiques (subventions, impôts en moins)', 'Plus d\'émissions sur le territoire, foncier, électricité, main-d\'œuvre à trouver'],
    exemples: ['États-Unis : Inflation Reduction Act et CHIPS Act (2022)', 'Allemagne : industrie autour de 20 % de la valeur ajoutée', 'France : loi « industrie verte » de 2023 (délais d\'autorisation réduits)'],
    sources: [
      { texte: 'Trésor : perspectives dans l\'industrie manufacturière en 2025 (10,8 % de la valeur ajoutée en France, 16,0 % en Italie, 19,8 % en Allemagne)', url: 'https://www.tresor.economie.gouv.fr/Articles/2025/09/05/flash-conjoncture-france-perspectives-dans-l-industrie-manufacturiere-en-2025' },
      { texte: 'Insee : valeur ajoutée de l\'industrie manufacturière dans l\'Union européenne', url: 'https://www.insee.fr/fr/statistiques/2045089' },
      { texte: 'Institut Montaigne : baromètre européen des impôts de production 2026 (3,57 % du PIB en 2024)', url: 'https://institutmontaigne.org/communiques-de-presse/barometre-europeen-des-impots-de-production-2026' },
      { texte: 'DGFiP : les impôts de production en 2023 (92,7 Md€)', url: 'https://www.impots.gouv.fr/dgfip-statistiques-les-impots-de-production-en-2023-une-nouvelle-baisse-de-leur-poids-dans' },
    ],
    options: [
      { id: 'complet', nom: 'Tous les leviers : plan de 150 Md€ sur quinze ans, impôts de production, électricité à prix coûtant', description: 'Suppression de la C3S et baisse de la CFE (environ 8 Md€ par an), électricité nucléaire vendue à prix coûtant aux industriels.' },
      { id: 'competitivite', nom: 'Compétitivité sans subventions : impôts de production et électricité à prix coûtant', description: 'Environ 9,5 Md€ par an de recettes en moins, pas de plan d\'investissement.' },
      { id: 'preference', nom: 'Préférence européenne et plan de 60 Md€ sur dix ans', description: 'Commande publique et aides réservées aux produits européens, défense commerciale renforcée : tensions avec la Chine et les États-Unis.' },
    ],
    delai: 1,
    appliquer(e, o) {
      if (leviersIndustrie(o).publique > 0) initialiserPlan(e, 'industrie_22', configIndustrie(o));
      if (o === 'preference') decalerRelations(e, RELATIONS_PREFERENCE);
    },
    annuler(e, o) {
      arreterPlan(e, 'industrie_22');
      if (o === 'preference') decalerRelations(e, RELATIONS_PREFERENCE, -1);
    },
    piloter(e, entree) {
      if (leviersIndustrie(entree.option).publique > 0 && etatPlan(e, 'industrie_22')) piloterPlan(e, 'industrie_22', configIndustrie(entree.option), { multiplicateurCapacite: multiplicateurTalents(e) });
    },
    effets: (e, o, age) => effetsIndustrie(e, o, age),
    note(e, entree) {
      const gain = gainIndustrie(e, entree.option, e.tour - (entree.tourEffet ?? e.tour));
      const p = etatPlan(e, 'industrie_22');
      return `industrie ${arrondi(DEPART_SOUVERAINETE.industrie + gain, 1)} % du PIB (objectif 22 %)${p ? ` · ${notePlan(e, 'industrie_22')}` : ''}`;
    },
    reaction: (e, o) => ({
      complet: { chocs: { salaries: 3, entrepreneurs: 5, jeunes: 1 }, credibilite: -0.12 },
      competitivite: { chocs: { entrepreneurs: 5, salaries: 1 }, credibilite: -0.06 },
      preference: { chocs: { salaries: 3, entrepreneurs: 2, agriculteurs: 1 }, credibilite: -0.03 },
    }[o] ?? {}),
    axes: { marche: 0.2, rigueur: -0.5, fiscal: -0.2 },
    axesParOption: { competitivite: { fiscal: -0.6, marche: 0.6, rigueur: -0.3 }, preference: { marche: -0.3, europe: 0.3, rigueur: -0.2 } },
    positionsGroupesParOption: {
      complet: { EPR: 0.4, DEM: 0.4, HOR: 0.2, DR: 0.3, UDR: 0.4, RN: 0.5, LIOT: 0.3, SOC: 0.2, ECOS: 0, LFI: -0.1, GDR: 0.1 },
      competitivite: { EPR: 0.5, DEM: 0.3, HOR: 0.5, DR: 0.6, UDR: 0.6, RN: 0.3, LIOT: 0.2, SOC: -0.4, ECOS: -0.6, LFI: -0.8, GDR: -0.7 },
      preference: { EPR: 0.2, DEM: 0.3, HOR: -0.2, DR: 0.2, UDR: 0.4, RN: 0.6, LIOT: 0.3, SOC: 0.4, ECOS: 0.3, LFI: 0.4, GDR: 0.5 },
    },
    chiffrage: 'Hypothèses de jeu. Plan : 150 Md€ sur quinze ans (60 Md€ sur dix ans pour la préférence européenne). Impôts de production : environ 8 Md€ par an ; électricité à prix coûtant : environ 1,5 Md€ par an de dividendes d\'EDF en moins. Effet maximal de chaque levier : plan +2 points de PIB pour l\'industrie, impôts de production +1, électricité +0,5, préférence européenne +0,8, avec plusieurs années de retard (environ +2 points en 2035 avec tous les leviers). Par point gagné : environ 280 000 emplois industriels (en partie venus d\'autres secteurs), +0,015 point de croissance potentielle, −0,08 point de chômage structurel, +3 Mt de CO2 sur le territoire.',
    fiche: fichePlan([
      ['Coût initial', 'Faible à l\'annonce ; les baisses d\'impôts montent en charge en un an ; le plan démarre avec la loi de finances suivante.'],
      ['Coût annuel', 'Option complète : environ 10 Md€ par an de plan, 8 Md€ d\'impôts de production en moins, 1,5 Md€ de dividendes d\'EDF en moins.'],
      ['Financement', 'Emprunt, sauf économies décidées par ailleurs ; une partie revient par les impôts des nouvelles usines et de leurs salariés.'],
      ['Déficit et dette', 'De l\'ordre de 0,5 à 0,7 point de PIB de déficit en plus par an pour l\'option complète, au début.'],
      ['PIB et croissance', 'Les gains viennent lentement : bâtir une usine, former, raccorder prend des années. L\'industrie tire la productivité et les exportations.'],
      ['Emploi', 'Environ 280 000 emplois industriels par point de PIB gagné, dont une partie quitte d\'autres secteurs ; des emplois bien payés pour des salariés peu diplômés, dans les territoires.'],
      ['Court, moyen, long terme', 'Court terme : coût budgétaire, annonces d\'investissement. Moyen terme : nouvelles usines, emplois (environ +2 points vers 2035 avec tous les leviers). Long terme : deux à trois points de PIB de plus pour l\'industrie, loin des 22 %.'],
      ['Réactions', 'Large accord sur le principe ; la gauche refuse les baisses d\'impôts sans contreparties ; la préférence européenne irrite Pékin et Washington et divise les Européens.'],
      ['Risques', 'Effets d\'aubaine, usines subventionnées qui ferment, guerre des subventions avec les États-Unis, représailles chinoises, manque d\'électricité, de foncier et de main-d\'œuvre.'],
    ]),
  },

  // ---------------------------------------------------------------------
  {
    id: 'education_metiers_demain',
    nom: 'Plan national de formation aux métiers de demain',
    categorie: 'souverainete', pays: FR, vehicule: 'loi',
    resume: 'Faire du capital humain un avantage concurrentiel : doubler les formations scientifiques et technologiques, renforcer les mathématiques, les sciences et l\'informatique dès le collège, développer massivement l\'apprentissage industriel, créer dix grandes écoles nationales des technologies stratégiques, attirer les meilleurs chercheurs du monde.',
    pedagogie: 'En 2023, les élèves français de 4e ont obtenu 479 points en mathématiques à l\'enquête internationale TIMSS, contre 507 en moyenne dans l\'Union européenne et l\'OCDE ; en CM1, 484 contre 524. La France délivre environ 48 000 diplômes d\'ingénieur par an (SIES, 2023) et ses industriels peinent à recruter. L\'apprentissage a explosé (879 000 contrats en 2024 contre 306 000 en 2017), pour un coût public de 24 Md€ en 2024 (OFCE) ; mais les contrats ont surtout augmenté dans le supérieur et les services, où l\'effet d\'aubaine est fort : la Cour des comptes recommande de recentrer les aides sur les premiers niveaux de qualification. En 2025, la plateforme « Choose France for Science » (100 M€) a commencé à accueillir des chercheurs, notamment venus des États-Unis. Former prend du temps : un collégien d\'aujourd\'hui sera ingénieur dans dix ans. C\'est la réforme dont les effets sont les plus lents, et parmi les plus durables.',
    pour: ['Des compétences pour l\'IA, le quantique, l\'industrie et la défense', 'Égalité des chances : les sciences restent très inégalitaires selon l\'origine sociale', 'Apprentissage industriel : de l\'emploi pour les jeunes peu diplômés'],
    contre: ['Effets très lents : dix ans et plus', 'Manque de professeurs de mathématiques et de sciences : difficile de recruter vite', 'Dix nouvelles écoles risquent de concurrencer les écoles existantes plutôt que d\'ajouter des places'],
    exemples: ['Singapour et la Corée du Sud : mathématiques et sciences au cœur du système scolaire, en tête des classements', 'Allemagne et Suisse : apprentissage industriel de haut niveau', 'États-Unis : universités qui attirent les chercheurs du monde entier'],
    sources: [
      { texte: 'DEPP : TIMSS 2023, résultats en mathématiques et en sciences (CM1 et 4e)', url: 'https://www.education.gouv.fr/timss-2023-resultats-en-mathematiques-et-en-sciences-des-eleves-de-cm1-et-4eme-462435' },
      { texte: 'SIES : les diplômes d\'ingénieur (48 200 en 2023)', url: 'https://www.enseignementsup-recherche.gouv.fr/sites/default/files/2024-12/nf-sies-2024-36-35650.pdf' },
      { texte: 'Trésor : l\'apprentissage en France, quel bilan pour quels objectifs ? (2025)', url: 'https://www.tresor.economie.gouv.fr/Articles/2025/11/25/l-apprentissage-en-france-quel-bilan-pour-quels-objectifs' },
      { texte: 'Centre Inffo : la Cour des comptes appelle à recentrer les aides à l\'apprentissage', url: 'https://www.centre-inffo.fr/site-centre-inffo/actualites-centre-inffo/le-quotidien-de-la-formation-actualite-formation-professionnelle-apprentissage/articles-2025/apprentissage-la-cour-des-comptes-estime-indispensable-dengager-la-baisse-du-soutien-de-letat' },
      { texte: 'Gouvernement : « Choose France for Science », plateforme pour attirer les chercheurs (2025)', url: 'https://www.info.gouv.fr/actualite/choose-france-for-science-la-nouvelle-plateforme-pour-attirer-les-chercheurs-du-monde-entier' },
    ],
    options: [
      { id: 'complet', nom: 'Plan complet : 50 Md€ sur dix ans', description: 'Les cinq volets : formations scientifiques doublées, sciences au collège et au lycée, apprentissage industriel, dix écoles, chercheurs internationaux.' },
      { id: 'cible', nom: 'Plan ciblé : 20 Md€ sur dix ans', description: 'Les mêmes volets, en moins grand.' },
      { id: 'recentrage', nom: 'Plan complet financé en partie par le recentrage des aides à l\'apprentissage', description: 'Moins d\'aides pour les contrats de niveau bac+3 et plus : environ 3 Md€ d\'économies par an, comme le recommande la Cour des comptes.' },
    ],
    delai: 1,
    appliquer(e, o) { initialiserPlan(e, 'education_metiers_demain', configEducation(o)); },
    annuler(e) { arreterPlan(e, 'education_metiers_demain'); },
    piloter(e, entree) { piloterPlan(e, 'education_metiers_demain', configEducation(entree.option)); },
    effets: (e, o, age) => effetsEducation(e, o, age),
    note(e) {
      const p = etatPlan(e, 'education_metiers_demain');
      return p ? `${notePlan(e, 'education_metiers_demain')} · ${arrondi(ingenieursParAn(e) / 1000, 1)} ${mot(ingenieursParAn(e) / 1000, 'millier')} d'ingénieurs par an` : null;
    },
    reaction: (e, o) => ({
      complet: { chocs: { jeunes: 4, fonctionnaires: 2, salaries: 1, entrepreneurs: 2 }, credibilite: -0.04 },
      cible: { chocs: { jeunes: 2, fonctionnaires: 1, entrepreneurs: 1 }, credibilite: -0.01 },
      recentrage: { chocs: { jeunes: 1, fonctionnaires: 2, entrepreneurs: -2 }, credibilite: 0.01 },
    }[o] ?? {}),
    axes: { social: 0.3, rigueur: -0.3, marche: 0.1 },
    axesParOption: { cible: { social: 0.2, rigueur: -0.1, marche: 0.1 }, recentrage: { social: 0.2, rigueur: 0.1, marche: 0 } },
    positionsGroupesParOption: {
      complet: { EPR: 0.4, DEM: 0.5, HOR: 0.2, DR: 0.2, UDR: 0.1, RN: 0.3, LIOT: 0.4, SOC: 0.5, ECOS: 0.3, LFI: 0.2, GDR: 0.3 },
      cible: { EPR: 0.4, DEM: 0.5, HOR: 0.4, DR: 0.4, UDR: 0.2, RN: 0.3, LIOT: 0.4, SOC: 0.4, ECOS: 0.2, LFI: 0.1, GDR: 0.2 },
      recentrage: { EPR: 0.3, DEM: 0.4, HOR: 0.5, DR: 0.4, UDR: 0.3, RN: 0.2, LIOT: 0.3, SOC: 0.2, ECOS: 0.1, LFI: -0.1, GDR: 0 },
    },
    chiffrage: 'Hypothèses de jeu : 50 Md€ (ou 20 Md€) sur dix ans, montée en charge en trois ans ; répartition : 40 % formations scientifiques, 15 % collège et lycée, 20 % apprentissage industriel, 15 % dix grandes écoles, 10 % chercheurs internationaux. À terme : jusqu\'à +0,05 point de croissance potentielle par an (plus les effets des stocks de recherche et de capital humain), −0,1 point de chômage structurel, ingénieurs diplômés jusqu\'à près du double (environ 70 000 par an au bout de dix ans), score TIMSS jusqu\'à +25 points. Les talents formés font dépenser plus vite les plans IA, quantique et industrie (jusqu\'à +25 % de capacité).',
    fiche: fichePlan([
      ['Coût initial', 'Les premiers crédits arrivent avec la loi de finances suivante ; environ 2 Md€ la première année (construction des écoles, recrutements).'],
      ['Coût annuel', 'Environ 5 Md€ par an à plein régime pour le plan complet (2 Md€ pour le plan ciblé), dont les salaires des professeurs et le fonctionnement des écoles, qui durent après le plan.'],
      ['Financement', 'Emprunt ; ou, en partie, recentrage des aides à l\'apprentissage sur les premiers niveaux de qualification et l\'industrie (environ 3 Md€ par an).'],
      ['Déficit et dette', 'De l\'ordre de 0,15 point de PIB par an pour le plan complet, moins avec le recentrage.'],
      ['PIB et croissance', 'Presque rien à court terme ; à long terme, une main-d\'œuvre plus qualifiée relève la productivité et la croissance potentielle.'],
      ['Emploi', 'Professeurs, formateurs, chercheurs ; surtout, des jeunes mieux formés et des apprentis de l\'industrie qui trouvent un emploi.'],
      ['Court, moyen, long terme', 'Court terme : recrutements, chantiers des écoles. Moyen terme : premières promotions, apprentis en entreprise. Long terme : génération mieux formée en mathématiques et en sciences, deux fois plus d\'ingénieurs.'],
      ['Réactions', 'Large accord ; enseignants favorables aux moyens mais attentifs aux programmes ; écoles de commerce et employeurs du tertiaire hostiles au recentrage des aides à l\'apprentissage.'],
      ['Risques', 'Pénurie de professeurs, effets trop lents pour être vus avant l\'élection, écoles nouvelles sans réputation, chercheurs étrangers qui repartent faute de moyens durables.'],
    ]),
  },

  // ---------------------------------------------------------------------
  {
    id: 'fonds_souverain_citoyen',
    nom: 'Fonds souverain citoyen : l\'épargne des Français au service de l\'économie',
    categorie: 'souverainete', pays: FR, vehicule: 'loi',
    resume: 'Un fonds national ouvert aux particuliers, qui investit en France dans les PME industrielles, les start-up technologiques, les entreprises stratégiques, les infrastructures et la recherche de long terme : les citoyens deviennent actionnaires du développement du pays.',
    pedagogie: 'Les ménages français détiennent environ 6 600 Md€ d\'actifs financiers, dont près de 2 150 Md€ d\'assurance-vie et d\'épargne retraite et environ 950 Md€ d\'épargne réglementée, dont 440 Md€ sur le livret A (Banque de France, 2025). Une grande partie finance la dette publique ou des entreprises étrangères ; les PME et les start-up manquent de fonds propres. Des précédents existent : le fonds Bpifrance Défense, ouvert aux particuliers en octobre 2025 dès 500 €, a collecté environ 150 M€ auprès de plus de 10 000 épargnants en un an. Tout dépend de la formule. Un livret garanti attire beaucoup d\'épargne, mais c\'est l\'État qui porte le risque. Des parts non garanties font porter le risque aux épargnants, et il faut un avantage fiscal pour les attirer. Orienter une partie de l\'assurance-vie ne coûte rien au budget, mais heurte les assureurs et les épargnants. Distinct du fonds souverain placé en Bourse (thème « Baisse des dépenses »), celui-ci investit en France, dans des entreprises non cotées : plus utile à l\'économie, moins liquide et plus risqué.',
    pour: ['Des fonds propres pour les PME, les start-up et l\'industrie', 'Les citoyens profitent du rendement de l\'économie française', 'Moins de dépendance aux investisseurs étrangers pour les entreprises stratégiques'],
    contre: ['Risque de pertes : start-up et PME échouent souvent', 'Argent peu disponible : on ne revend pas facilement des parts de PME', 'Risque de choix politiques plutôt qu\'économiques (sauver des entreprises condamnées)'],
    exemples: ['France : livret A, dont l\'épargne centralisée à la Caisse des dépôts finance le logement social', 'France : fonds Bpifrance Défense ouvert aux particuliers (2025)', 'Norvège et Singapour : fonds souverains publics, mais alimentés par l\'État, pas par l\'épargne des particuliers'],
    sources: [
      { texte: 'Banque de France : rapport sur l\'épargne réglementée 2025 (patrimoine financier, assurance-vie, livret A)', url: 'https://www.banque-france.fr/system/files/2026-07/ER2025_Rapport-web.pdf' },
      { texte: 'La finance pour tous : le patrimoine financier des ménages progresse en 2025', url: 'https://www.lafinancepourtous.com/2026/07/21/placements-le-patrimoine-financier-des-menages-progresse-en-2025/' },
      { texte: 'Gouvernement : le renforcement du financement de l\'industrie de défense (fonds Bpifrance Défense)', url: 'https://www.info.gouv.fr/actualite/le-gouvernement-renforce-le-financement-de-lindustrie-de-defense' },
      { texte: 'Option Finance : en un an, le fonds Bpifrance Défense a collecté 150 M€', url: 'https://www.optionfinance.fr/actualites/en-un-an-le-fonds-bpifrance-defense-a-collecte-150-millions-deuros.html' },
    ],
    options: [
      { id: 'livret', nom: 'Un livret souverain garanti par l\'État, rémunéré 0,5 point au-dessus du livret A', description: 'Environ 15 Md€ collectés par an (hypothèse de jeu) ; l\'État garantit le capital et le taux, et paie si les placements ne suffisent pas.' },
      { id: 'parts', nom: 'Des parts de fonds dès 100 €, avec une réduction d\'impôt de 25 %', description: 'Environ 4 Md€ par an ; les épargnants portent le risque ; la réduction d\'impôt coûte environ 1 Md€ par an.' },
      { id: 'assurance_vie', nom: 'Orienter 2 % des encours d\'assurance-vie vers le fonds en cinq ans', description: 'Environ 43 Md€ sans coût budgétaire ; les assureurs et une partie des épargnants s\'y opposent.' },
    ],
    delai: 2,
    piloter: (e, entree, age) => piloterFonds(e, entree, age),
    effets: (e, o, age, entree) => effetsFonds(e, o, age, entree),
    note(e, entree) {
      const f = entree.pilotage;
      if (!f) return null;
      const F = FORMULES_FONDS[entree.option] ?? FORMULES_FONDS.livret;
      const cout = F.garanti ? `garanties payées par l'État ${arrondi(f.garantie, 1)} Md€` : F.reduction ? `réduction d'impôt ${arrondi(f.reductionImpot, 1)} Md€` : 'sans coût budgétaire';
      return `encours ${arrondi(f.encours, 1)} Md€ · ${F.garanti ? 'capital garanti' : `valeur de la part ${arrondi(f.valeur, 1)}`} · rendement sur un an ${arrondi(100 * f.rendementAnnuel, 1)} % · ${cout}`;
    },
    reaction: (e, o) => ({
      livret: { chocs: { retraites: 2, salaries: 2, jeunes: 1, entrepreneurs: 2 }, credibilite: -0.02 },
      parts: { chocs: { entrepreneurs: 3, salaries: 1 }, credibilite: -0.01 },
      assurance_vie: { chocs: { retraites: -3, entrepreneurs: 3, salaries: -1 }, grief: { retraites: 2 } },
    }[o] ?? {}),
    axes: { marche: 0.2, europe: -0.1 },
    axesParOption: { parts: { marche: 0.4, fiscal: -0.2 }, assurance_vie: { marche: -0.3 } },
    positionsGroupesParOption: {
      livret: { EPR: 0.4, DEM: 0.4, HOR: 0.2, DR: 0.3, UDR: 0.4, RN: 0.5, LIOT: 0.3, SOC: 0.3, ECOS: 0.2, LFI: 0.1, GDR: 0.1 },
      parts: { EPR: 0.5, DEM: 0.4, HOR: 0.5, DR: 0.5, UDR: 0.5, RN: 0.2, LIOT: 0.2, SOC: -0.2, ECOS: -0.2, LFI: -0.5, GDR: -0.4 },
      assurance_vie: { EPR: 0.1, DEM: 0.1, HOR: -0.2, DR: -0.3, UDR: -0.1, RN: 0, LIOT: 0, SOC: 0.2, ECOS: 0.2, LFI: 0.3, GDR: 0.3 },
    },
    chiffrage: 'Hypothèses de jeu. Collecte : 15 Md€ par an (livret), 4 Md€ (parts), 43 Md€ en cinq ans (assurance-vie). Placements : PME industrielles 30 %, start-up 20 %, entreprises stratégiques 20 %, infrastructures 20 %, recherche 10 % ; rendements attendus avant frais de 0,5 % (recherche) à 6 % (start-up, hors krach), frais de 1 % par an ; la poche des entreprises stratégiques suit la Bourse de la partie, en plus de ses dividendes. Livret servi à 2,2 % : l\'État paie l\'écart si les placements rapportent moins. Effets : la moitié de la collecte finance des investissements qui n\'auraient pas eu lieu ; jusqu\'à +0,05 point de croissance potentielle par an.',
    fiche: fichePlan([
      ['Coût initial', 'Création du fonds et agrément : faible. Le fonds démarre six mois après le vote.'],
      ['Coût annuel', 'Livret : garanties payées seulement si les placements rapportent moins que le taux promis. Parts : environ 1 Md€ de réduction d\'impôt par an. Assurance-vie : aucun coût budgétaire.'],
      ['Financement', 'L\'épargne des particuliers ; l\'État ne verse rien, sauf la garantie du livret ou l\'avantage fiscal des parts.'],
      ['Déficit et dette', 'Pas d\'effet tant que tout va bien ; en cas de krach, la garantie du livret se paie et creuse le déficit.'],
      ['PIB et croissance', 'Plus d\'investissement dans les PME, les start-up et les infrastructures : un peu plus d\'activité tout de suite, de croissance potentielle ensuite.'],
      ['Emploi', 'Emplois dans les entreprises financées, surtout industrielles et technologiques.'],
      ['Court, moyen, long terme', 'Court terme : collecte et premiers investissements. Moyen terme : rendement des PME et des infrastructures, échecs de start-up. Long terme : des entreprises françaises plus grandes, détenues par des Français.'],
      ['Réactions', 'Populaire sous forme de livret ; les assureurs et les épargnants refusent qu\'on oriente leur assurance-vie ; la gauche refuse l\'avantage fiscal des parts.'],
      ['Risques', 'Pertes en cas de krach, argent bloqué, pression politique pour sauver des entreprises condamnées, moins d\'épargne pour le logement social si le livret A se vide.'],
    ]),
  },
];

/** Relations diplomatiques déplacées à l'application. */
const RELATIONS_IA = { emprunt: { frugaux: -4, allemagne: -2, ue: -1, etatsUnis: -1 }, levier: { ue: 3, allemagne: 1, etatsUnis: -1 }, redeploiement: { etatsUnis: -1 } };
const RELATIONS_QUANTIQUE_EUROPE = { ue: 4, allemagne: 3, italie: 2, frugaux: -2 };
const RELATIONS_PREFERENCE = { chine: -6, etatsUnis: -2, frugaux: -3, allemagne: -1, ue: 1 };

/** Note du tableau « Impact de vos réformes » : annoncé, voté, exécuté. */
export function notePlan(e, id) {
  const p = etatPlan(e, id);
  if (!p) return null;
  const prive = p.privee > 0 ? ` · ${arrondi(p.priveRealise, 0)} Md€ privés ou européens sur ${arrondi(p.privee, 0)} attendus` : '';
  return `${arrondi(p.enveloppe, 0)} Md€ annoncés · ${arrondi(p.vote, 1)} votés · ${arrondi(p.execute, 1)} dépensés${prive}`;
}

/** Configuration d'un plan selon son identifiant et l'option en vigueur. */
export const CONFIGS_PLANS = {
  rd_excedents: () => CONFIG_RD,
  plan_ia: configIA,
  plan_quantique: configQuantique,
  autosuffisance_alimentaire: configAlimentation,
  industrie_22: configIndustrie,
  education_metiers_demain: configEducation,
};

/** Le programme complet, avec les options proposées par défaut. */
export const PROGRAMME_SOUVERAINETE = [
  { id: 'rd_excedents', option: 'surprises' },
  { id: 'plan_ia', option: 'levier' },
  { id: 'plan_quantique', option: 'europeen' },
  { id: 'tva_agriculture_francaise', option: 'origine_controle' },
  { id: 'autosuffisance_alimentaire', option: 'ambitieux' },
  { id: 'industrie_22', option: 'complet' },
  { id: 'education_metiers_demain', option: 'complet' },
  { id: 'fonds_souverain_citoyen', option: 'livret' },
];
