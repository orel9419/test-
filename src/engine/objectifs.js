/**
 * Objectifs du mandat, générés automatiquement à partir de la situation de
 * départ et du régime politique.
 *
 * Les objectifs sont stockés dans l'état sous forme de données (sérialisables
 * pour la sauvegarde) ; les fonctions de mesure sont dans le registre MESURES.
 */
import { borner } from '../model/outils.js';
import { campDe, coalitionDe, familleCamp, adversairePresidentielle, mesuresProgrammeEnVigueur, coalitionReelle, partiPresident } from './camps.js';
import { effetParole } from './parole.js';

/** Registre des mesures : fonction qui renvoie la valeur courante d'un indicateur. */
export const MESURES = {
  deficit: (e) => e.finances.historiqueDeficit.reduce((s, x) => s + x, 0) / e.finances.historiqueDeficit.length,
  dette: (e) => e.finances.detteRatio,
  spread: (e) => e.finances.spread,
  defense: (e) => e.budget.defense.montant / e.macro.pibNominal * 100,
  emissions: (e) => e.climat.emissions,
  chomage: (e) => e.macro.chomage,
  effortRD: (e) => e.recherche?.effortPctPIB ?? e.statique.stocksInitiaux.recherche,
  cohesion: (e) => e.social.cohesion,
  popularite: (e) => e.social.popularite,
  influence: (e) => e.international.influence,
  pouvoirAchatModestes: (e) => {
    const m = e.menages.filter((x) => ['smic', 'jeune', 'agriculteur'].includes(x.id));
    return m.reduce((s, x) => s + (x.variationPct ?? 0), 0) / m.length;
  },
  survie: (e) => (e.issue?.cause && e.issue.type === 'defaite' ? 0 : 1),
  censures: (e) => e.politique.gouvernementsRenverses ?? 0,
  retraitesPib: (e) => e.retraites.depenses / e.macro.pibNominal * 100,
  budget2027: (e) => (e.politique.budgetsAdoptes.includes(2027) ? 1 : 0),
  presidentielle: (e) => e.politique.presidentielle?.resultat ?? projectionPresidentielle(e),
  // Mesures du programme de référence de votre camp en vigueur (avec l'option annoncée)
  programme: (e) => mesuresProgrammeEnVigueur(e),
  coalition: (e) => (e.politique.coalition && !e.politique.coalition.rompue ? e.politique.coalition.satisfaction : 0),
  schuldenbremse: (e) => e.finances.depassementsSchuldenbremse ?? 0,
  afd: (e) => e.politique.intentions?.AFD ?? 0,
  // 1 si le chancelier reste en place après le scrutin (ou si une majorité sans l'AfD est possible d'après les sondages)
  // États-Unis
  loisCongres: (e) => e.politique.loisCongresAdverse ?? 0,
  siegesRepublicains: (e) => e.politique.groupes.filter((g) => g.id !== 'DEM').reduce((s, g) => s + g.sieges, 0),
  trimestresShutdown: (e) => (e.politique.shutdowns ?? []).reduce((s, x) => s + x.trimestres, 0) + (e.politique.shutdown?.trimestres ?? 0),
  pasDeDefaut: (e) => (e.issue?.cause === 'defaut' || (e.politique.plafondDette?.trimestresMesuresExceptionnelles ?? 0) >= 3 ? 0 : 1),
  presidentielleEtatsUnis: (e) => e.politique.presidentielle?.resultat ?? projectionPresidentielleEtatsUnis(e),
  epuisementSocialSecurity: (e) => e.retraites.fondsSS?.epuisementProjete ?? 2100,
  election2029: (e) => {
    const pol = e.politique;
    if (pol.dernierScrutin) return pol.dernierScrutin.victoire ? 1 : 0;
    const i = pol.intentions ?? {};
    const representes = ['CDUCSU', 'AFD', 'SPD', 'GRUENE', 'LINKE'].filter((k) => (i[k] ?? 0) >= 5);
    const total = representes.reduce((s, k) => s + i[k], 0) || 1;
    const part = (k) => (representes.includes(k) ? i[k] / total : 0);
    return (part('CDUCSU') + part('SPD') >= 0.5 || part('CDUCSU') + part('SPD') + part('GRUENE') >= 0.5) && part('CDUCSU') >= part('SPD') ? 1 : 0;
  },
};

/**
 * Projection du second tour de la présidentielle (France), avant le scrutin.
 * Elle part du point de départ sourcé (50/50 : Odoxa donnait 52-48 pour le
 * bloc central en mars 2026, d'autres instituts le RN gagnant) et bouge avec
 * l'ÉVOLUTION de la popularité, de la croissance, du chômage, de l'inflation
 * et de la cohésion depuis le début de la partie. Les promesses tenues ou
 * trahies depuis cinq ans s'y ajoutent.
 */
export function projectionPresidentielle(e) {
  const m = e.macro;
  const r = e.politique.presidentielle?.reference ?? { popularite: 26, croissance: 0.5, chomage: 8.3, inflation: 2, cohesion: 70 };
  return (e.politique.presidentielle?.partCamp ?? 50) + 0.6 * (e.social.popularite - r.popularite) + 1.5 * (m.croissanceAnnuelle - r.croissance)
    - 1.5 * (m.chomage - r.chomage) - 1.0 * (Math.max(0, m.inflation - 2) - Math.max(0, r.inflation - 2)) + 0.2 * (e.social.cohesion - r.cohesion) + effetParole(e);
}

/**
 * Points perdus à la présidentielle américaine quand le parti du président lui en
 * veut : ses électeurs se mobilisent moins. Rien tant que ses élus sont plutôt
 * satisfaits, trois points au plus. Hypothèse de jeu, même règle pour les deux
 * partis. L'exemple type : en octobre 1990, George H. W. Bush accepte une hausse
 * d'impôts avec un Congrès démocrate ; 126 des 173 républicains votants de la
 * Chambre la refusent (https://clerk.house.gov/Votes/1990528), et il est battu en 1992.
 */
export function malusCamp(e) {
  const g = e.politique.groupes.find((x) => x.id === partiPresident(e).id);
  return borner(2 * (0.8 - (g?.satisfaction ?? 1)), 0, 3);
}

/**
 * Projection de la présidentielle américaine (part bipartite du candidat de
 * votre camp) : popularité du président, croissance, chômage, inflation, et
 * soutien de son propre parti.
 */
export function projectionPresidentielleEtatsUnis(e) {
  const m = e.macro;
  // Usure du pouvoir : un camp qui brigue un troisième mandat consécutif est pénalisé (modèle « time for change » d'Alan Abramowitz)
  const usure = (e.politique.presidentielle?.mandatsConsecutifs ?? 1) >= 2 ? 3 : 0;
  return 50 + 0.6 * (e.social.popularite - 42) + 1.2 * (m.croissanceAnnuelle - 2) - 1.5 * (m.chomage - 4.2) - 1.0 * Math.max(0, m.inflation - 2.5) - usure - malusCamp(e) + effetParole(e);
}

/** Facteur de difficulté des cibles selon le mode. */
const EXIGENCE = { facile: 0.7, intermediaire: 1, expert: 1.2 };

/**
 * Règles de génération. Chaque règle : condition (sur l'état de départ),
 * priorité (plus elle est élevée, plus l'objectif est principal), et
 * fabrique de l'objectif.
 */
const REGLES = [
  {
    id: 'deficit',
    condition: (e) => e.statique.regles.ue && MESURES.deficit(e) > 3,
    priorite: (e) => MESURES.deficit(e) - 3 + 1,
    creer: (e, k) => {
      const depart = MESURES.deficit(e), enPourcent = `Déficit de départ : ${depart.toFixed(1).replace('.', ',')} % du PIB.`;
      if (e.pays === 'allemagne') return { nom: 'Contenir le déficit public', description: `${enPourcent} Défense, santé, retraites et intérêts le creusent : sans décision nouvelle, la Bundesbank attend 5,2 % en 2029.`, mesure: 'deficit', sens: '<=', cible: Math.round((depart + 0.4 - k) * 10) / 10 };
      return {
        nom: e.statique.regles.ue.pde ? 'Ramener le déficit sous 3 % du PIB (règles européennes)' : 'Réduire le déficit public',
        description: `${enPourcent} La procédure européenne pour déficit excessif exige un retour sous 3 %.`,
        mesure: 'deficit', sens: '<=', cible: Math.round((e.statique.regles.ue.pde ? 3 + (1 - k) : Math.max(2, depart - 1.5 * k)) * 10) / 10,
      };
    },
  },
  {
    id: 'deficitFederal',
    condition: (e) => e.statique.regles.nationale?.type === 'plafond_dette',
    priorite: (e) => MESURES.deficit(e) - 3,
    creer: (e, k) => ({
      nom: 'Réduire le déficit fédéral',
      description: `Déficit fédéral de départ : ${MESURES.deficit(e).toFixed(1).replace('.', ',')} % du PIB, avec des intérêts qui dépassent 1 000 Md$ par an, plus que le budget de la défense.`,
      mesure: 'deficit', sens: '<=', cible: Math.round((MESURES.deficit(e) - 1.2 * k) * 10) / 10,
    }),
  },
  {
    id: 'socialSecurity',
    condition: (e) => !!e.retraites.fondsSS,
    priorite: () => 1.2,
    creer: (e, k) => ({
      nom: 'Repousser l\'épuisement du fonds de la Social Security',
      description: `Épuisement projeté du fonds combiné : ${MESURES.epuisementSocialSecurity(e)} (2032 pour le seul fonds retraite). Ensuite, les pensions baisseraient automatiquement d'environ 20 %.`,
      mesure: 'epuisementSocialSecurity', sens: '>=', cible: MESURES.epuisementSocialSecurity(e) + Math.round(3 * k),
    }),
  },
  {
    id: 'dette',
    condition: (e) => MESURES.dette(e) > 90,
    priorite: (e) => (MESURES.dette(e) - 90) / 10,
    creer: (e, k) => ({
      nom: 'Stabiliser la dette publique',
      description: `Dette de départ : ${MESURES.dette(e).toFixed(1).replace('.', ',')} % du PIB. Sans mesure, elle dépasserait 130 % en 2031.`,
      mesure: 'dette', sens: '<=', cible: Math.round(MESURES.dette(e) + 4 / k),
    }),
  },
  {
    id: 'marches',
    condition: (e) => MESURES.spread(e) > 80,
    priorite: (e) => MESURES.spread(e) / 60,
    creer: (e, k) => ({
      nom: 'Regagner la confiance des marchés',
      description: `L'écart de taux avec l'Allemagne est de ${Math.round(MESURES.spread(e))} points de base, au plus haut depuis 2012.`,
      mesure: 'spread', sens: '<=', cible: Math.round(150 / k),
    }),
  },
  {
    id: 'defense',
    condition: (e) => MESURES.defense(e) < 3.5 && !e.statique.programmation?.defense, // Allemagne : la hausse est déjà votée
    priorite: (e) => (3.5 - MESURES.defense(e)) * 0.8,
    creer: (e, k) => ({
      nom: 'Financer le réarmement (objectif OTAN)',
      description: `Défense : ${MESURES.defense(e).toFixed(1).replace('.', ',')} % du PIB. L'OTAN vise 3,5 % d'ici 2035 (sommet de La Haye, juin 2025).`,
      mesure: 'defense', sens: '>=', cible: Math.round((MESURES.defense(e) + 0.5 * k) * 10) / 10,
    }),
  },
  {
    id: 'climat',
    condition: (e) => e.climat.objectif2030 && MESURES.emissions(e) > e.climat.objectif2030 * 1.05,
    priorite: (e) => (MESURES.emissions(e) / e.climat.objectif2030 - 1) * 5,
    creer: (e, k) => {
      const e0 = MESURES.emissions(e), obj = e.climat.objectif2030;
      return {
        nom: 'Tenir la trajectoire climatique',
        description: `Émissions : ${Math.round(e0)} MtCO2e, pour un objectif de ${obj} Mt en 2030.`,
        mesure: 'emissions', sens: '<=', cible: Math.round(e0 - (e0 - obj) * 0.6 * k),
      };
    },
  },
  {
    id: 'schuldenbremse',
    condition: (e) => e.statique.regles.nationale?.type === 'schuldenbremse',
    priorite: () => 2.5,
    creer: () => ({
      nom: 'Respecter le frein à l\'endettement chaque année',
      description: 'Règle constitutionnelle. Le plan financier voté laisse des trous : 22 Md€ à trouver en 2028, 39 en 2029, 48 en 2030. Un dépassement expose à une censure de la Cour constitutionnelle et fâche la CDU/CSU.',
      mesure: 'schuldenbremse', sens: '<=', cible: 0,
    }),
  },
  {
    id: 'chomage',
    condition: (e) => MESURES.chomage(e) > 5,
    priorite: (e) => (MESURES.chomage(e) - 6) / 3,
    creer: (e, k) => ({ nom: 'Faire reculer le chômage', description: `Chômage de départ : ${MESURES.chomage(e).toFixed(1).replace('.', ',')} %.`, mesure: 'chomage', sens: '<=', cible: Math.round((MESURES.chomage(e) - 0.8 * k) * 10) / 10 }),
  },
  {
    id: 'recherche',
    condition: () => true,
    priorite: () => 0.5,
    creer: (e, k) => ({ nom: 'Investir dans la recherche et l\'innovation', description: `Effort de R&D : ${MESURES.effortRD(e).toFixed(2).replace('.', ',')} % du PIB.`, mesure: 'effortRD', sens: '>=', cible: Math.round((MESURES.effortRD(e) + 0.15 * k) * 100) / 100 }),
  },
  {
    id: 'cohesion',
    condition: () => true,
    priorite: () => 0.4,
    creer: (e, k) => ({ nom: 'Préserver la cohésion sociale', description: 'Éviter les fractures : pouvoir d\'achat des plus modestes, mouvements sociaux.', mesure: 'cohesion', sens: '>=', cible: Math.round(65 * k) }),
  },
  {
    id: 'modestes',
    condition: () => true,
    priorite: () => 0.4,
    creer: () => ({ nom: 'Protéger le pouvoir d\'achat des ménages modestes', description: 'Ménages au salaire minimum, jeunes actifs, agriculteurs.', mesure: 'pouvoirAchatModestes', sens: '>=', cible: 0 }),
  },
  {
    id: 'afd',
    condition: (e) => e.pays === 'allemagne',
    priorite: () => 0.6,
    creer: (e, k) => ({ nom: 'Faire reculer l\'AfD', description: `L'AfD est à ${Math.round(MESURES.afd(e))} % dans les sondages (INSA, décembre 2026) et en tête en Saxe-Anhalt et en Mecklembourg-Poméranie-Occidentale.`, mesure: 'afd', sens: '<=', cible: Math.round(MESURES.afd(e) - 4 * k) }),
  },
];

/** Objectifs propres au régime (toujours principaux). */
function objectifsRegime(e) {
  const reel = e.calendrierChoisi !== 'mandat_complet';
  if (e.pays === 'france') {
    const arbitres = coalitionDe(e)?.arbitres ?? 'Le PS (69 sièges) est le groupe pivot.';
    const menace = coalitionReelle(e) ? 'Le RN et le PS n\'excluent pas la censure.' : arbitres;
    const enTete = familleCamp(e) === 'RN'
      ? 'Votre camp est en tête des intentions de vote ; votre bilan décidera s\'il confirme au second tour (T2 2027).'
      : 'Le RN est en tête des intentions de vote. Votre bilan pèsera sur les chances de votre camp au second tour (T2 2027).';
    return [
      e.horizon || e.role === 'president'
        ? { id: 'censures', nom: `Limiter les gouvernements renversés (2 au plus d'ici ${e.horizon ?? 'la fin du mandat'})`, description: 'Sans majorité, le gouvernement peut tomber sur une motion de censure (289 voix). Un gouvernement renversé est remplacé par un autre, au prix de la crédibilité et de la stabilité.', mesure: 'censures', sens: '<=', cible: 2 }
        : { id: 'survie', nom: 'Gouverner sans être renversé', description: `Sans majorité, le gouvernement peut tomber sur une motion de censure (289 voix). ${arbitres}`, mesure: 'survie', sens: '>=', cible: 1 },
      { id: 'budget2027', nom: 'Faire adopter le budget 2027', description: `L'Assemblée a rejeté le PLF 2027 en première lecture (458 voix contre 0 sur les recettes, le 4 novembre). Le Sénat vote l'ensemble le 9 décembre, puis vient la commission mixte paritaire ; le délai de 70 jours expire le 17 décembre. ${menace}`, mesure: 'budget2027', sens: '>=', cible: 1, echeanceTour: 1 },
      reel
        ? { id: 'presidentielle', nom: 'Préparer la présidentielle d\'avril 2027', description: enTete, mesure: 'presidentielle', sens: '>=', cible: 50, echeanceTour: 3 }
        : { id: 'presidentielle', nom: 'Laisser à votre camp une chance de gagner la prochaine présidentielle', description: `Projection du second tour face ${adversairePresidentielle(e).face} en fin de mandat, selon votre bilan.`, mesure: 'presidentielle', sens: '>=', cible: 50 },
    ];
  }
  if (e.pays === 'etatsUnis') {
    const lois = { facile: 1, expert: 3 }[e.mode] ?? 2;
    return [
      { id: 'loisCongres', nom: `Faire voter ${lois} loi${lois > 1 ? 's' : ''} par un Congrès démocrate`, description: 'Les démocrates ont gagné la Chambre (260 sièges sur 435) et le Sénat (56 sur 100) le 3 novembre 2026 ; ils siègent à partir du 3 janvier 2027. Proposez des textes qu\'ils peuvent accepter, ou signez les leurs. Mais n\'oubliez pas votre camp : ses électeurs décideront de votre succession.', mesure: 'loisCongres', sens: '>=', cible: lois, echeanceTour: 9 },
      { id: 'shutdown', nom: 'Éviter les shutdowns', description: 'Le financement provisoire expire le 11 décembre 2026 ; une nouvelle loi provisoire vous mènerait au 19 mars 2027. Ensuite, chaque exercice commence le 1er octobre. Il faut 60 sénateurs : les démocrates ont la main.', mesure: 'trimestresShutdown', sens: '<=', cible: 0 },
      { id: 'defaut', nom: 'Éviter un défaut sur la dette', description: 'La dette brute approche le plafond légal de 41 100 Md$, qui serait atteint en février ou mars 2027. Le Trésor peut alors tenir quelques mois avec des mesures exceptionnelles : à vous de le relever avec le Congrès d\'ici là.', mesure: 'pasDeDefaut', sens: '>=', cible: 1 },
      reel
        ? { id: 'successeur', nom: 'Faire élire un successeur de votre camp en 2028', description: 'Le président ne peut pas se représenter (22e amendement). Votre bilan portera ou plombera le candidat républicain.', mesure: 'presidentielleEtatsUnis', sens: '>=', cible: 50, echeanceTour: 9 }
        : { id: 'successeur', nom: 'Laisser à votre camp une chance de garder la Maison-Blanche', description: 'Projection de la présidentielle selon votre bilan.', mesure: 'presidentielleEtatsUnis', sens: '>=', cible: 50 },
    ];
  }
  return [
    { id: 'coalition', nom: 'Garder la coalition unie', description: 'Sans allié, pas de majorité. Au départ, la CDU/CSU et le SPD ont 328 sièges sur 630, soit 12 d\'avance. Les engagements de l\'accord de coalition sont suivis.', mesure: 'coalition', sens: '>=', cible: 20 },
    { id: 'budget2027', nom: 'Faire adopter le budget fédéral 2027', description: 'Environ 556 Md€ de dépenses, dont 123 Md€ empruntés. Dans la réalité, le Bundestag l\'a adopté le 27 novembre 2026, par 316 ou 317 voix selon les sources contre 260.', mesure: 'budget2027', sens: '>=', cible: 1, echeanceTour: 1 },
    { id: 'election2029', nom: reel ? 'Rester chancelier après les élections de 2029' : 'Rester en position de gagner les prochaines élections', description: 'Garder la CDU/CSU devant ses partenaires et une majorité possible sans l\'AfD.', mesure: 'election2029', sens: '>=', cible: 1, ...(reel ? { echeanceTour: 10 } : {}) },
  ];
}

/** Repères de dette pour 2050, selon le pays (cible du mode intermédiaire). */
const DETTE_2050 = {
  france: { cible: 100, texte: 'Sans changement de politique, le jeu la projette vers 150 % du PIB en 2050, avec des taux qui montent.' },
  allemagne: { cible: 80, texte: 'Sans changement de politique, le jeu la projette au-delà de 150 % du PIB en 2050 : défense, vieillissement, intérêts. Le critère de Maastricht est de 60 %.' },
  etatsUnis: { cible: 100, texte: 'À politique inchangée, le CBO projetait en février 2026 une dette de 120 % du PIB en 2036.' },
};

/** Objectifs de long terme d'une partie jusqu'en 2050 (évalués au dernier trimestre). */
function objectifsLongTerme(e, k) {
  const fin = e.nbTours;
  const l = [];
  const d = DETTE_2050[e.pays];
  if (d) {
    const cible = Math.round(d.cible + 15 * (1 - k) / 0.3);
    l.push({ id: 'dette2050', nom: `Ramener la dette sous ${cible} % du PIB d'ici ${e.horizon}`, description: `Dette de départ : ${MESURES.dette(e).toFixed(0)} % du PIB. ${d.texte}`, mesure: 'dette', sens: '<=', cible, echeanceTour: fin });
  }
  const obj = e.climat.objectifLongTerme ?? e.statique.climat?.objectifLongTerme;
  if (obj) {
    const cible = Math.round(obj.cible * (2 - k));
    l.push({ id: 'climat2050', nom: `Réduire les émissions à ${cible} Mt d'ici ${e.horizon}`, description: `${obj.nom}. Émissions de départ : ${Math.round(MESURES.emissions(e))} MtCO2e. Les investissements verts et le prix du carbone mettent des années à produire leurs effets.`, mesure: 'emissions', sens: '<=', cible, echeanceTour: fin });
  }
  if (e.pays !== 'etatsUnis') {
    const depart = MESURES.retraitesPib(e);
    const cible = Math.round((depart + 0.5 * (1 - k) / 0.3) * 10) / 10;
    l.push({ id: 'retraites2050', nom: `Contenir les dépenses de retraite sous ${cible.toFixed(1).replace('.', ',')} % du PIB en ${e.horizon}`, description: `Départ : ${depart.toFixed(1).replace('.', ',')} % du PIB. Le nombre de retraités augmente jusqu'au départ des dernières générations du baby-boom : sans réforme, la part des retraites dans le PIB monte.`, mesure: 'retraitesPib', sens: '<=', cible, echeanceTour: fin });
  }
  return l.map((o) => ({ ...o, type: 'principal', categorie: 'long_terme' }));
}

/** Valeur de départ et statut d'un objectif qui commence. */
function demarrer(e, o) {
  const depart = MESURES[o.mesure](e);
  return Object.assign(o, { depart, debutTour: e.tour, valeur: depart, progression: 0, statut: 'en_cours' });
}

/** Part du temps déjà écoulée pour cet objectif : 0 le premier jour, puis 1 s'il n'a pas d'échéance. */
const tempsEcoule = (e, o) => {
  const debut = o.debutTour ?? 1;
  if (e.tour <= debut) return 0;
  return o.echeanceTour ? borner((e.tour - debut) / Math.max(1, o.echeanceTour - debut), 0, 1) : 1;
};

/** Objectifs principaux dont le chemin parcouru est loin derrière le temps écoulé (un objectif de 2050 a le temps). */
export function objectifsEnRetard(e) {
  return (e.objectifs ?? []).filter((o) => o.type === 'principal' && o.statut === 'en_cours')
    .map((o) => ({ objectif: o, ecoule: tempsEcoule(e, o) }))
    .filter(({ objectif: o, ecoule }) => ecoule >= 0.25 && o.progression < 0.5 * ecoule);
}

/** Objectif « tenir vos engagements » du camp au pouvoir (France), à remplir avant la fin du tour `echeanceTour`. */
export function objectifProgramme(e, echeanceTour) {
  const eng = e.pays === 'france' ? e.politique?.engagements : null;
  if (!eng?.mesures?.length) return null;
  const cible = Math.min(eng.mesures.length, Math.max(2, Math.round(4 * (EXIGENCE[e.mode] ?? 1))));
  return demarrer(e, {
    id: 'programme', type: 'secondaire', categorie: 'politique',
    nom: `Tenir vos engagements : ${cible} mesures du programme de ${eng.nom}`,
    description: `Votre camp (${campDe(e)?.nom ?? 'votre parti'}) attend que vous appliquiez son programme : ${eng.mesures.length} mesures existent dans le jeu (onglet Réformes, « Programmes des personnalités »). Chacune doit être en vigueur avec l'option annoncée.`,
    mesure: 'programme', sens: '>=', cible,
    ...(echeanceTour ? { echeanceTour } : {}),
  });
}

/** Génère les objectifs de départ (3 à 5 principaux, le reste secondaires). */
export function genererObjectifs(e) {
  const k = EXIGENCE[e.mode] ?? 1;
  const regime = objectifsRegime(e).map((o) => ({ ...o, type: 'principal', categorie: 'politique' }));
  const candidats = REGLES.filter((r) => r.condition(e))
    .map((r) => ({ regle: r, priorite: r.priorite(e) }))
    .sort((a, b) => b.priorite - a.priorite);
  const nbPrincipauxEco = e.horizon ? 1 : Math.max(1, 5 - regime.length + 1); // 2 à 3 objectifs économiques principaux
  const objectifs = [...regime];
  candidats.forEach((c, i) => {
    const o = c.regle.creer(e, k);
    objectifs.push({ id: c.regle.id, ...o, type: i < nbPrincipauxEco ? 'principal' : 'secondaire', categorie: 'politique_publique' });
  });
  if (e.horizon) {
    // Partie longue : les objectifs du mandat en cours sont jugés à sa fin, puis viennent ceux de 2050
    const finMandat = e.nbToursMandat ?? e.nbTours;
    for (const o of objectifs) if (!o.echeanceTour && !['survie', 'censures', 'defaut'].includes(o.id)) o.echeanceTour = finMandat;
    objectifs.push(...objectifsLongTerme(e, k));
  }
  const retenus = objectifs.filter((o, i) => o.type === 'principal' || i < 11);
  // Engagements de votre camp : faire adopter des mesures de son programme de référence
  const programme = objectifProgramme(e, e.horizon ? e.nbToursMandat ?? e.nbTours : undefined);
  if (programme) retenus.push(programme);
  return retenus.map((o) => demarrer(e, o));
}

/** Met à jour la valeur, la progression et le statut des objectifs. */
export function majObjectifs(e) {
  for (const o of e.objectifs) {
    if (o.statut === 'atteint' && o.echeanceTour) continue;
    if (o.statut === 'echoue') continue;
    o.valeur = MESURES[o.mesure](e);
    const atteint = o.sens === '<=' ? o.valeur <= o.cible : o.valeur >= o.cible;
    // Progression : chemin parcouru entre le départ et la cible
    if (o.depart === o.cible) o.progression = atteint ? 1 : 0;
    else o.progression = borner((o.valeur - o.depart) / (o.cible - o.depart), 0, 1);
    if (atteint) o.progression = 1;
    if (o.echeanceTour && e.tour >= o.echeanceTour) o.statut = atteint ? 'atteint' : 'echoue';
    else o.statut = atteint ? 'en_voie' : 'en_cours';
    if (o.mesure === 'survie' && !atteint) o.statut = 'echoue';
  }
}

/** Bilan final : un objectif « en voie » à la fin du mandat est atteint. */
export function cloturerObjectifs(e) {
  majObjectifs(e);
  for (const o of e.objectifs) if (o.statut === 'en_voie') o.statut = 'atteint'; else if (o.statut === 'en_cours') o.statut = 'echoue';
}
