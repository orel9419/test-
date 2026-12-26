/**
 * Communication et rassemblement : une action par trimestre pour regagner
 * l'opinion, sans coût budgétaire (ou presque).
 *
 * Mécaniques :
 *  - l'effet immédiat (choc de popularité) s'estompe, mais une partie laisse
 *    une opinion durable, qui décroît lentement ;
 *  - l'usure : multiplier les prises de parole lasse l'opinion (efficacité
 *    réduite), elle se dissipe d'un trimestre à l'autre ;
 *  - le risque de « petite phrase » malheureuse croît avec l'usure ;
 *  - certaines actions ne sont possibles qu'une fois par an ou tous les deux ans.
 *
 * Paramètres : hypothèses de jeu. Exemples réels : grand débat national
 * (2019), convention citoyenne pour le climat (2019-2020).
 */
import { borner } from '../model/outils.js';
import { appliquerChocs } from './social.js';
import { libelleTrimestre, dureeTrimestres } from './calendrier.js';
import { THEMES } from './opinion.js';
import { trouverReforme } from './reformes.js';
import { visiter, attitudesPossibles, accueilAttendu, etatRegion } from './territoires.js';

export const GROUPES_CIBLES = { salaries: 'Salariés', fonctionnaires: 'Fonctionnaires', retraites: 'Retraités', jeunes: 'Jeunes', entrepreneurs: 'Entrepreneurs', agriculteurs: 'Agriculteurs' };

export const ACTIONS_COMMUNICATION = {
  allocution: {
    nom: 'Allocution télévisée au 20 h',
    court: 'Allocution au 20 h', // dans une phrase : presse, conseiller
    preparation: 'Préparer votre allocution du 20 h',
    icone: '📺',
    description: 'Choisissez le sujet et le titre de votre intervention. Effet large mais fugace, et vite lassant. Un bilan solide sur le sujet rend le message crédible ; parler de ce qui préoccupe le pays porte davantage.',
    usure: 0.35, recharge: 0, sujets: true,
    effets: (e, k) => ({ chocs: tous(2.5 * k), opinion: tous(0.5 * k) }),
  },
  terrain: {
    nom: 'Déplacement de terrain',
    icone: '🚶',
    description: 'Usine, hôpital, exploitation agricole, école : un groupe se sent écouté, l\'effet dure.',
    options: GROUPES_CIBLES, usure: 0.2, recharge: 0,
    effets: (e, k, cible) => ({ chocs: { ...tous(0.5 * k), [cible]: 6 * k }, opinion: { [cible]: 2.5 * k } }),
  },
  elus: {
    nom: 'Rencontre avec les maires et les élus locaux',
    icone: '🏛️',
    description: 'Les territoires ruraux et les retraités y sont sensibles ; apaise aussi les relations avec le Sénat.',
    usure: 0.15, recharge: 0,
    effets: (e, k) => ({ chocs: { agriculteurs: 3 * k, retraites: 2 * k, salaries: 1 * k }, opinion: { agriculteurs: 1.5 * k, retraites: 1 * k } }),
  },
  cap: {
    nom: 'Fixer un cap : feuille de route chiffrée',
    icone: '🧭',
    description: 'Un discours de politique générale avec des objectifs chiffrés : rassure les marchés et les électeurs centraux. Une fois par an.',
    usure: 0.2, recharge: 4,
    effets: (e, k) => ({ chocs: tous(1.5 * k), opinion: { entrepreneurs: 1.5 * k, retraites: 1 * k, salaries: 0.5 * k }, credibilite: 0.05 }),
  },
  grand_debat: {
    nom: 'Grand débat national',
    icone: '🗣️',
    description: 'Comme en 2019 après les « gilets jaunes » : des réunions dans tout le pays. Apaise la colère liée aux réformes (griefs) et améliore la cohésion. Tous les deux ans.',
    usure: 0.3, recharge: 8, cout: 0.15,
    effets: (e, k) => ({ chocs: tous(1 * k), opinion: tous(1.5 * k), apaisement: 0.3 }),
  },
  convention: {
    nom: 'Convention citoyenne',
    icone: '🎲',
    description: 'Des citoyens tirés au sort délibèrent (climat en 2019-2020, fin de vie en 2022-2023). Plaît aux jeunes, mais crée une attente : ses propositions devront être reprises. Tous les deux ans.',
    usure: 0.2, recharge: 8, cout: 0.01,
    effets: (e, k) => ({ chocs: { jeunes: 4 * k, salaries: 1 * k }, opinion: { jeunes: 2 * k, fonctionnaires: 0.5 * k } }),
  },
};

/**
 * Mêmes actions, mêmes effets dans les trois pays, mais pas les mêmes usages : un président américain parle depuis le
 * Bureau ovale et devant le Congrès, un chancelier devant le Bundestag. Seuls les mots changent.
 *
 * Faits vérifiés en décembre 2026 :
 *  - Oregon, « Citizens' Initiative Review » : 24 électeurs, première fois en 2010, permanent depuis une loi de 2011
 *    (https://participedia.net/method/592) ;
 *  - Bundestag, « Ernährung im Wandel » : 157 personnes, du 29 septembre 2023 au 20 février 2024
 *    (https://www.bundestag.de/dokumente/textarchiv/2024/kw08-buergerrat-buergergutachten-989750) ;
 *  - Allemagne, « Gut leben in Deutschland » : dialogue organisé dans tout le pays en 2015.
 */
const USAGES = {
  etatsUnis: {
    allocution: {
      nom: 'Allocution depuis le Bureau ovale', court: 'Allocution depuis le Bureau ovale', preparation: 'Préparer votre allocution depuis le Bureau ovale',
      description: 'Choisissez le sujet et le titre de votre intervention, diffusée en direct par les grandes chaînes. Effet large mais fugace, et vite lassant. Un bilan solide sur le sujet rend le message crédible ; parler de ce qui préoccupe le pays porte davantage.',
    },
    elus: {
      nom: 'Rencontre avec les gouverneurs et les maires',
      description: 'Écoles, routes, police : une grande partie des politiques passe par les États et les villes. Les régions rurales et les retraités y sont sensibles.',
    },
    cap: {
      nom: 'Discours sur l\'état de l\'Union',
      description: 'Devant les deux chambres du Congrès réunies, vos priorités et des objectifs chiffrés : rassure les marchés et les électeurs centraux. Une fois par an, selon l\'usage.',
    },
    grand_debat: {
      nom: 'Tournée de réunions publiques (« town halls »)',
      description: 'Des réunions ouvertes à tous, d\'un État à l\'autre, où les habitants vous interpellent. Apaise la colère liée aux réformes (griefs) et améliore la cohésion. Tous les deux ans.',
    },
    convention: {
      nom: 'Jury de citoyens tirés au sort',
      description: 'L\'Oregon le fait depuis 2010 : 24 électeurs tirés au sort étudient une mesure soumise au vote, puis publient leur avis. À l\'échelle du pays, ce serait une première. Plaît aux jeunes, mais crée une attente : ses propositions devront être reprises. Tous les deux ans.',
    },
  },
  allemagne: {
    allocution: {
      nom: 'Allocution télévisée', court: 'Allocution télévisée', preparation: 'Préparer votre allocution télévisée',
      description: 'Choisissez le sujet et le titre de votre intervention. En dehors des vœux du Nouvel An, l\'exercice est rare pour un chancelier : l\'effet est large mais fugace, et vite lassant. Un bilan solide sur le sujet rend le message crédible ; parler de ce qui préoccupe le pays porte davantage.',
    },
    elus: {
      nom: 'Rencontre avec les Länder et les communes',
      description: 'Écoles, police, crèches : l\'essentiel de la vie quotidienne dépend des Länder et des communes. Les territoires ruraux et les retraités y sont sensibles.',
    },
    cap: {
      nom: 'Déclaration gouvernementale devant le Bundestag',
      description: 'Une « Regierungserklärung » avec des objectifs chiffrés : rassure les marchés et les électeurs centraux. Une fois par an.',
    },
    grand_debat: {
      nom: 'Dialogue citoyen dans tout le pays',
      description: 'Comme en 2015 avec « Gut leben in Deutschland » (« Bien vivre en Allemagne ») : des rencontres d\'un Land à l\'autre. Apaise la colère liée aux réformes (griefs) et améliore la cohésion. Tous les deux ans.',
    },
    convention: {
      nom: 'Assemblée de citoyens (« Bürgerrat »)',
      description: 'Des citoyens tirés au sort délibèrent. La première du Bundestag, sur l\'alimentation, a réuni 157 personnes de septembre 2023 à février 2024. Plaît aux jeunes, mais crée une attente : ses propositions devront être reprises. Tous les deux ans.',
    },
  },
};

/** Une action de communication, dans les mots du pays. */
export function actionDe(e, id) {
  const a = ACTIONS_COMMUNICATION[id];
  return a && { ...a, ...USAGES[e.pays]?.[id] };
}

const tous = (v) => Object.fromEntries(Object.keys(GROUPES_CIBLES).map((g) => [g, v]));

/**
 * Sujets d'une allocution : le message général, ou l'un des dix thèmes du
 * baromètre d'opinion. Pour chaque thème : groupes les plus attentifs (poids
 * relatifs, renormalisés selon le poids électoral des groupes, si bien que
 * l'effet moyen reste celui d'un message général), catégories de réformes que
 * l'allocution peut « expliquer », et un exemple de titre.
 * Hypothèses de jeu.
 */
export const SUJETS_ALLOCUTION = {
  general: { nom: 'Message général', consacree: 'à un message général', groupes: {}, categories: [], exemple: 'Le cap que nous tenons' },
  pouvoirAchat: { consacree: 'au pouvoir d\'achat', groupes: { salaries: 1.25, retraites: 1.2, jeunes: 1.1, fonctionnaires: 1, agriculteurs: 0.9, entrepreneurs: 0.5 }, categories: ['fiscalite', 'protection_sociale', 'logement'], exemple: 'Vos fins de mois, ma priorité' },
  emploi: { consacree: 'à l\'emploi', groupes: { jeunes: 1.4, salaries: 1.2, entrepreneurs: 1.1, agriculteurs: 0.8, retraites: 0.6, fonctionnaires: 0.6 }, categories: ['travail'], exemple: 'Un emploi pour chacun' },
  sante: { consacree: 'à la santé', groupes: { retraites: 1.4, fonctionnaires: 1.2, agriculteurs: 1, salaries: 0.9, jeunes: 0.7, entrepreneurs: 0.6 }, categories: ['sante'], exemple: 'Sauver l\'hôpital public' },
  education: { consacree: 'à l\'éducation', groupes: { jeunes: 1.5, fonctionnaires: 1.4, salaries: 1, agriculteurs: 0.7, entrepreneurs: 0.7, retraites: 0.6 }, categories: ['education', 'recherche'], exemple: 'L\'école, notre première richesse' },
  securite: { consacree: 'à la sécurité et à la justice', groupes: { retraites: 1.4, agriculteurs: 1.2, entrepreneurs: 1, salaries: 1, fonctionnaires: 0.8, jeunes: 0.6 }, categories: ['securite', 'immigration'], exemple: 'L\'ordre et la justice, partout' },
  environnement: { consacree: 'à l\'environnement et à l\'énergie', groupes: { jeunes: 1.6, fonctionnaires: 1.1, salaries: 0.9, retraites: 0.7, entrepreneurs: 0.6, agriculteurs: 0.4 }, categories: ['energie', 'agriculture'], exemple: 'Notre électricité, notre climat' },
  financesPubliques: { consacree: 'aux finances publiques', groupes: { entrepreneurs: 1.5, retraites: 1.25, agriculteurs: 0.9, salaries: 0.9, jeunes: 0.6, fonctionnaires: 0.5 }, categories: ['depenses', 'dette', 'regles', 'fonction_publique'], exemple: 'Ne pas laisser la dette à nos enfants' },
  retraites: { consacree: 'aux retraites', groupes: { retraites: 1.6, salaries: 1.1, fonctionnaires: 1, agriculteurs: 1, entrepreneurs: 0.7, jeunes: 0.5 }, categories: ['retraites', 'capitalisation'], exemple: 'Des retraites justes et financées' },
  entreprises: { consacree: 'à l\'industrie et aux entreprises', groupes: { entrepreneurs: 1.7, agriculteurs: 1.2, salaries: 1, jeunes: 0.8, retraites: 0.7, fonctionnaires: 0.5 }, categories: ['competitivite', 'souverainete', 'strategiques', 'recherche', 'infrastructures', 'croissance'], exemple: 'Produire chez nous' },
  international: { consacree: 'à la place du pays dans le monde', groupes: { retraites: 1.3, fonctionnaires: 1, entrepreneurs: 1, salaries: 0.9, agriculteurs: 0.8, jeunes: 0.8 }, categories: ['defense', 'strategiques'], exemple: 'Notre voix dans le monde' },
};
for (const [id, s] of Object.entries(SUJETS_ALLOCUTION)) if (!s.nom) s.nom = THEMES[id]?.nom ?? id;

/** Exemples de titres quand celui de la liste ne parle qu'à des Français. */
const EXEMPLES = { etatsUnis: { sante: 'Des soins que chacun peut payer' }, allemagne: { sante: 'Un hôpital près de chez vous' } };
export const exempleTitre = (e, sujet) => EXEMPLES[e.pays]?.[sujet] ?? SUJETS_ALLOCUTION[sujet]?.exemple ?? '';

/**
 * Préoccupations de départ (poids relatifs). Estimation de jeu : dans les
 * baromètres, le pouvoir d'achat arrive en tête des préoccupations, devant la
 * santé et la sécurité.
 */
const PREOCCUPATIONS = {
  france: { pouvoirAchat: 1, sante: 0.7, securite: 0.7, environnement: 0.5, retraites: 0.5, emploi: 0.45, financesPubliques: 0.45, education: 0.4, international: 0.35, entreprises: 0.3 },
  allemagne: { pouvoirAchat: 0.85, securite: 0.8, entreprises: 0.7, emploi: 0.6, retraites: 0.55, environnement: 0.5, sante: 0.5, international: 0.5, education: 0.4, financesPubliques: 0.35 },
  etatsUnis: { pouvoirAchat: 1, sante: 0.65, emploi: 0.6, securite: 0.6, international: 0.45, entreprises: 0.45, financesPubliques: 0.4, retraites: 0.4, environnement: 0.35, education: 0.35 },
};
/** Effet du rang du sujet parmi les préoccupations (1er à 10e). */
const EFFET_RANG = [1.3, 1.2, 1.1, 1, 1, 1, 0.9, 0.85, 0.8, 0.8];

/**
 * Préoccupations du moment, de la plus forte à la plus faible : poids de
 * départ, renforcés par le recul de la satisfaction sur le thème et par la
 * conjoncture (inflation, chômage, taux d'intérêt, prix de l'électricité).
 */
export function preoccupations(e) {
  const base = PREOCCUPATIONS[e.pays] ?? PREOCCUPATIONS.france;
  const o = e.opinion, m = e.macro ?? {}, r = e.reference ?? {}, f = e.finances ?? {};
  const h0 = e.historique?.[0] ?? {};
  const s = {};
  for (const k of Object.keys(THEMES)) s[k] = (base[k] ?? 0.4) * (1 + Math.max(0, (o?.themes0?.[k] ?? 0) - (o?.themes?.[k] ?? 0)) / 12);
  s.pouvoirAchat += 0.12 * Math.max(0, (m.inflation ?? 2) - 2.5) + 0.8 * Math.max(0, (e.electricite?.effets?.facteurPrix ?? 1) - 1);
  s.emploi += 0.25 * Math.max(0, (m.chomage ?? 0) - (r.chomage ?? m.chomage ?? 0));
  s.financesPubliques += 0.004 * Math.max(0, (f.spread ?? 0) - (h0.spread ?? f.spread ?? 0));
  if ((e.electricite?.evenements ?? []).some((x) => ['canicule', 'secheresse', 'delestage', 'alerte_froid'].includes(x.type))) s.environnement += 0.15;
  return Object.entries(s).sort((a, b) => b[1] - a[1]).map(([id, poids], i) => ({ id, nom: THEMES[id].nom, poids, rang: i + 1 }));
}

/** Titre libre d'une allocution : texte simple, une ligne, 90 caractères au plus. */
export function nettoyerTitre(t) {
  return String(t ?? '').replace(/[\u0000-\u001f\u007f<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90).trim();
}

/** Réformes récentes (un an) que l'allocution permet d'expliquer, ou que le joueur propose ce trimestre. */
function reformesDuSujet(e, sujet, proposees = []) {
  const cats = SUJETS_ALLOCUTION[sujet]?.categories ?? [];
  if (!cats.length) return [];
  const recentes = e.reformes.actives.filter((r) => !r.diplomatique && r.tourAdoption >= e.tour - 3 && cats.includes(trouverReforme(r.id, e.pays)?.categorie));
  const nouvelles = proposees.filter((p) => !recentes.some((r) => r.id === p.id) && cats.includes(trouverReforme(p.id, e.pays)?.categorie)).map((p) => ({ id: p.id, nom: trouverReforme(p.id, e.pays).nom, proposee: true }));
  return [...recentes.map((r) => ({ id: r.id, nom: r.nom, entree: r })), ...nouvelles];
}

/**
 * Anatomie d'une allocution sur un sujet : rang parmi les préoccupations,
 * crédibilité (évolution de la satisfaction sur le thème depuis la prise de
 * fonctions), multiplicateur, groupes touchés, effet estimé et réformes
 * expliquées. Sert au moteur et à l'aperçu de l'écran Communication.
 */
export function apercuAllocution(e, sujet = 'general', proposees = []) {
  const def = SUJETS_ALLOCUTION[sujet] ?? SUJETS_ALLOCUTION.general;
  const id = SUJETS_ALLOCUTION[sujet] ? sujet : 'general';
  const k = efficacite(e);
  const usure = e.communication?.usure ?? 0;
  const groupes = Object.keys(GROUPES_CIBLES).filter((g) => e.social?.groupes?.[g]);
  const poidsElectoral = (g) => e.statique?.groupes?.[g]?.poids ?? 1 / groupes.length;
  if (id === 'general') {
    const effet = groupes.reduce((s, g) => s + poidsElectoral(g) * 2.5 * k, 0);
    return { sujet: id, nom: def.nom, rang: null, bilan: 0, credibilite: 0, multiplicateur: 1, efficacite: k, poids: Object.fromEntries(groupes.map((g) => [g, 1])), groupes: [], effetImmediat: effet, effetDurable: effet / 5, reformes: [], risqueGaffe: 0.04 + 0.15 * usure };
  }
  const rang = preoccupations(e).find((p) => p.id === id)?.rang ?? 5;
  const bilan = e.opinion ? e.opinion.themes[id] - e.opinion.themes0[id] : 0;
  const credibilite = borner(bilan / 6, -1, 1);
  const multiplicateur = EFFET_RANG[rang - 1] * (credibilite >= 0 ? 1 + 0.3 * credibilite : 1 + 0.75 * credibilite);
  // Poids relatifs renormalisés : en moyenne pondérée, un thème touche autant qu'un message général
  const moyenne = groupes.reduce((s, g) => s + poidsElectoral(g) * (def.groupes[g] ?? 1), 0) || 1;
  const poids = Object.fromEntries(groupes.map((g) => [g, (def.groupes[g] ?? 1) / moyenne]));
  const effet = groupes.reduce((s, g) => s + poidsElectoral(g) * 2.5 * k * multiplicateur * poids[g], 0);
  const principaux = [...groupes].sort((a, b) => poids[b] - poids[a]).slice(0, 2);
  return {
    sujet: id, nom: def.nom, rang, bilan, credibilite, multiplicateur, efficacite: k, poids, groupes: principaux,
    effetImmediat: effet, effetDurable: effet / 5, reformes: reformesDuSujet(e, id, proposees).map(({ id: rid, nom, proposee }) => ({ id: rid, nom, proposee: !!proposee })),
    risqueGaffe: 0.04 + 0.15 * usure + 0.06 * Math.max(0, -credibilite),
  };
}

export function etatCommunicationInitial() {
  return { usure: 0, historique: [], derniersTours: {} };
}

/** Actions possibles ce trimestre, avec leur efficacité attendue et leur disponibilité. */
export function actionsCommunication(e) {
  const c = e.communication ?? etatCommunicationInitial();
  return Object.keys(ACTIONS_COMMUNICATION).map((id) => {
    const a = actionDe(e, id);
    const dernier = c.derniersTours[id];
    const disponibleDans = a.recharge && dernier !== undefined ? Math.max(0, dernier + a.recharge - e.tour) : 0;
    return { id, nom: a.nom, court: a.court ?? a.nom, preparation: a.preparation ?? null, icone: a.icone, description: a.description, options: a.options ?? null, sujets: !!a.sujets, disponible: disponibleDans === 0, disponibleDans, efficacite: efficacite(e) };
  });
}

/** Efficacité d'une prise de parole : baisse avec l'usure (40 % au moins quand l'opinion est saturée). */
export function efficacite(e) {
  const u = e.communication?.usure ?? 0;
  return borner(1 - 0.6 * u, 0.4, 1);
}

/**
 * Déplacements possibles dans une région : pour chaque attitude, l'accueil
 * probable et l'effet attendu si l'accueil est simplement poli (écran Territoires).
 * @returns {Array} { ...attitude, risque: { hostile, chaleureux }, cible, effetCible, effetDurable, effetLocal }
 */
export function deplacementsPossibles(e, region, groupe = 'salaries') {
  const r = etatRegion(e, region);
  if (!r) return [];
  const k = efficacite(e);
  const cible = r.dossier && !r.dossier.traite ? r.dossier.cible : groupe;
  const { chocs, opinion } = ACTIONS_COMMUNICATION.terrain.effets(e, k, cible);
  return attitudesPossibles(e, region).map((a) => ({ ...a, risque: accueilAttendu(e, region, a.id), cible, effetCible: chocs[cible] + a.cible * k, effetDurable: opinion[cible], effetLocal: a.memoire }));
}

/**
 * Exécute l'action de communication du trimestre.
 * @returns {object|null} { id, nom, texte, gaffe }
 */
export function communiquer(e, decision, alea) {
  if (!decision?.id || !ACTIONS_COMMUNICATION[decision.id]) return null;
  const c = (e.communication ??= etatCommunicationInitial());
  const a = actionDe(e, decision.id);
  const dispo = actionsCommunication(e).find((x) => x.id === decision.id);
  if (!dispo?.disponible) return { erreur: `${a.nom} : pas encore possible (encore ${dureeTrimestres(dispo?.disponibleDans ?? 0)}).` };
  const sujet = a.sujets && SUJETS_ALLOCUTION[decision.sujet] && decision.sujet !== 'general' ? decision.sujet : null;
  if (sujet) return allocutionSurSujet(e, decision, sujet, alea);
  let cible = a.options ? (a.options[decision.option] ? decision.option : Object.keys(a.options)[0]) : null;
  const titre = a.sujets ? nettoyerTitre(decision.titre) : '';
  const k = efficacite(e);
  // Déplacement dans une région précise : dossier local, accueil, souvenir laissé (data/regions.js)
  const visite = decision.id === 'terrain' && decision.region ? visiter(e, decision, cible) : null;
  if (visite) cible = visite.cible;
  const eff = a.effets(e, k, cible);
  if (visite) {
    for (const effet of [eff.chocs, eff.opinion]) for (const g of Object.keys(effet)) effet[g] *= visite.facteur;
    eff.chocs[cible] += visite.chocCible * k;
  }
  const nomAction = visite ? `Déplacement ${visite.dans}` : a.nom;
  appliquerChocs(e, eff.chocs);
  if (eff.opinion) e.reformes.actives.push({ id: `communication:${decision.id}:${e.tour}`, nom: nomAction, diplomatique: true, opinion: { ...eff.opinion }, grief: {}, appliquee: true, tourAdoption: e.tour });
  if (eff.credibilite) e.finances.credibilite = borner(e.finances.credibilite + eff.credibilite, -1, 1);
  if (eff.apaisement) for (const r of e.reformes.actives) for (const g of Object.keys(r.grief ?? {})) r.grief[g] *= 1 - eff.apaisement;
  if (a.cout) e.depensesTemporaires.push({ poste: 'economieFinances', valeur: a.cout * 4, fin: e.tour + 1 });
  // Petite phrase malheureuse : plus probable quand on parle trop
  const gaffe = alea.tirage(0.04 + 0.15 * c.usure);
  if (gaffe) appliquerChocs(e, tous(-2));
  c.usure = borner(c.usure + a.usure, 0, 1.5);
  c.derniersTours[decision.id] = e.tour;
  const texte = `${nomAction}${titre ? ` « ${titre} »` : ''}${cible ? ` (${GROUPES_CIBLES[cible].toLowerCase()})` : ''} : efficacité ${Math.round(k * 100)} %.${visite ? ` ${visite.texte}` : ''}${gaffe ? ' Une petite phrase malheureuse fait polémique et gâche une partie de l\'effet.' : ''}`;
  c.historique.push({ tour: e.tour, id: decision.id, cible, efficacite: k, gaffe, ...(titre ? { titre } : {}), ...(visite ? { region: visite.region } : {}) });
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique', texte: `Communication — ${texte}` });
  return { id: decision.id, nom: nomAction, texte, gaffe, ...(titre ? { titre } : {}), ...(visite ? { visite } : {}) };
}

/**
 * Allocution sur un sujet choisi : effet concentré sur les groupes attentifs
 * au thème, modulé par le rang du sujet parmi les préoccupations et par la
 * crédibilité (bilan sur le thème). Elle infléchit un temps la satisfaction
 * sur le thème et apaise la colère liée aux réformes récentes du même domaine
 * (« service après-vente »). Un mauvais bilan expose au procès en décalage.
 */
function allocutionSurSujet(e, decision, sujet, alea) {
  const c = e.communication;
  const a = actionDe(e, 'allocution');
  const ap = apercuAllocution(e, sujet);
  const k = ap.efficacite, M = ap.multiplicateur;
  const titre = nettoyerTitre(decision.titre);
  const chocs = {}, opinion = {};
  for (const [g, w] of Object.entries(ap.poids)) { chocs[g] = 2.5 * k * M * w; opinion[g] = 0.5 * k * M * w; }
  appliquerChocs(e, chocs);
  const def = SUJETS_ALLOCUTION[sujet];
  e.reformes.actives.push({ id: `communication:allocution:${e.tour}`, nom: `${a.nom} (${def.nom.toLowerCase()})`, diplomatique: true, opinion, grief: {}, appliquee: true, tourAdoption: e.tour });
  // Service après-vente : les réformes récentes du domaine sont mieux comprises
  const expliquees = reformesDuSujet(e, sujet).filter((r) => r.entree);
  const apaisement = 0.25 * k * Math.min(1, M);
  for (const { entree } of expliquees) for (const g of Object.keys(entree.grief ?? {})) entree.grief[g] *= 1 - apaisement;
  // Petite phrase malheureuse : plus probable quand on parle trop, ou d'un sujet où le bilan est mauvais
  const gaffe = alea.tirage(ap.risqueGaffe);
  if (gaffe) appliquerChocs(e, tous(-2));
  // La parole infléchit un temps la satisfaction sur le thème ; les faits reprennent ensuite le dessus
  if (e.opinion && !gaffe) e.opinion.themes[sujet] = borner(e.opinion.themes[sujet] + 2 * k * Math.max(0, M - 0.4), 0, 100);
  c.usure = borner(c.usure + a.usure, 0, 1.5);
  c.derniersTours.allocution = e.tour;
  const pts = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(0)} pt${Math.abs(x) >= 2 ? 's' : ''}`;
  const morceaux = [`${a.nom}${titre ? ` « ${titre} »` : ''}, consacrée ${def.consacree} (préoccupation n° ${ap.rang}) : efficacité ${Math.round(k * 100)} %, portée ×${M.toFixed(2).replace('.', ',')}.`];
  if (ap.credibilite >= 0.35) morceaux.push(`Votre bilan sur ce thème (${pts(ap.bilan)} de satisfaction) rend le message crédible.`);
  else if (ap.credibilite <= -0.35) morceaux.push(`Votre bilan sur ce thème (${pts(ap.bilan)} de satisfaction) affaiblit le message.`);
  if (expliquees.length) morceaux.push(`Vous expliquez : ${expliquees.map((r) => r.nom).join(', ')}.`);
  if (gaffe) morceaux.push(ap.credibilite <= -0.35 ? 'Une petite phrase sur un sujet où le bilan est mauvais fait polémique : l\'opinion y voit un pouvoir déconnecté.' : 'Une petite phrase malheureuse fait polémique et gâche une partie de l\'effet.');
  const texte = morceaux.join(' ');
  c.historique.push({ tour: e.tour, id: 'allocution', cible: null, efficacite: k, gaffe, sujet, ...(titre ? { titre } : {}) });
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique', texte: `Communication — ${texte}` });
  return {
    id: 'allocution', nom: a.nom, court: a.court, texte, gaffe, sujet, nomSujet: def.nom, consacree: def.consacree, ...(titre ? { titre } : {}),
    rang: ap.rang, bilan: ap.bilan, credibilite: ap.credibilite, multiplicateur: M, reformesExpliquees: expliquees.map((r) => r.nom),
  };
}

/** L'usure se dissipe d'un trimestre à l'autre. */
export function majCommunication(e) {
  if (e.communication) e.communication.usure = Math.max(0, e.communication.usure - 0.2);
}
