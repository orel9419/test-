/**
 * La page d'Histoire : ce qu'un manuel scolaire retiendrait de la partie,
 * une génération plus tard. Lecture seule : rien n'est ajouté à la partie, tous
 * les chiffres viennent d'elle, et les mêmes règles valent pour tous les camps.
 *
 * Le titre d'une époque vient du changement le plus marqué, chacun mesuré par
 * rapport à un seuil (`force` : 1 = net, 2 = très net). Seuils : hypothèses de
 * jeu, élargis pour les longues parties.
 */
import { bilanReformes, effetOpinionReforme, trouverReforme } from './reformes.js';
import { chantiersEPR2 } from './electricite.js';
import { unitesHorsProgramme } from './nucleaire.js';
import { gainIndustrieTotal } from './souverainete.js';
import { calculerScore } from './score.js';
import { bilanParole } from './parole.js';
import { bilanTerritoires } from './bilanTerritoires.js';
import { campNomme } from './alternance.js';
import { trimestreDuTour } from './calendrier.js';
import { combien, enumeration, mot, nombreTexte } from './accord.js';

/** Écart entre la fin de la partie et la parution du manuel : une génération. */
export const RECUL = 25;

const nb = (x, d = 1) => nombreTexte(x, d);
const LE_PAYS = { france: 'la France', allemagne: 'l\'Allemagne', etatsUnis: 'les États-Unis' };
const combienOuAucune = (n, nom) => (n ? combien(n, nom) : `aucune ${nom}`);
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const annee = (libelle) => Number(String(libelle ?? '').match(/\d{4}/)?.[0]) || null;

/**
 * Priorités du joueur : les sujets de ses réformes. Quand rien ne bouge
 * franchement dans les chiffres, c'est le sujet dominant qui donne son nom à
 * la période.
 */
const PRIORITES = [
  { id: 'travail', categories: ['travail', 'croissance'], nom: 'Les années du travail', sujet: 'chomage', serie: 'chomage', de: 'l\'emploi et le travail', a: 'l\'emploi et au travail' },
  { id: 'retraites', categories: ['retraites', 'capitalisation'], nom: 'Les années retraites', sujet: 'retraites', serie: 'dette', de: 'les retraites', a: 'la réforme des retraites' },
  { id: 'impots', categories: ['fiscalite'], nom: 'Les années de l\'impôt', sujet: 'impots', serie: 'deficit', de: 'les impôts', a: 'la réforme des impôts' },
  { id: 'energie', categories: ['energie'], nom: 'Les années de l\'énergie', sujet: 'climat', serie: 'emissions', de: 'l\'énergie et le climat', a: 'l\'énergie et au climat' },
  { id: 'services', categories: ['sante', 'education', 'protection_sociale', 'fonction_publique'], nom: 'Les années des services publics', sujet: 'services', serie: 'popularite', de: 'l\'école, la santé et la protection sociale', a: 'l\'école, à la santé et à la protection sociale' },
  { id: 'securite', categories: ['securite', 'immigration', 'defense'], nom: 'Les années de la sécurité', sujet: 'securite', serie: 'popularite', de: 'la sécurité, la défense et les frontières', a: 'la sécurité, à la défense et aux frontières' },
  { id: 'souverainete', categories: ['souverainete', 'competitivite', 'strategiques', 'recherche'], nom: 'Les années de la souveraineté', sujet: 'industrie', serie: 'chomage', de: 'l\'industrie et la souveraineté', a: 'l\'industrie et à la souveraineté' },
  { id: 'territoires', categories: ['logement', 'infrastructures', 'agriculture', 'outre_mer'], nom: 'Les années des territoires', sujet: 'territoires', serie: 'popularite', de: 'le logement, les transports et les territoires', a: 'la vie des territoires' },
  { id: 'etat', categories: ['institutions', 'depenses', 'dette', 'regles'], nom: 'Les années de la réforme de l\'État', sujet: 'services', serie: 'deficit', de: 'l\'État et ses dépenses', a: 'la réforme de l\'État' },
];

/** Changements entre le début et la fin de la partie. */
export function mesuresHistoire(e) {
  const h = e.historique ?? [];
  const d = h[0], f = h.at(-1), suite = h.slice(1);
  const annees = Math.max(0.25, suite.length / 4);
  const moyenne = (k) => (suite.length ? suite.reduce((s, x) => s + (x[k] ?? 0), 0) / suite.length : d[k] ?? 0);
  const reel = suite.reduce((p, x) => p * (1 + (x.croissanceT ?? 0) / 100), 1);
  const defense0 = e.statique?.budget?.defense ?? null;
  const vraies = (e.reformes?.actives ?? []).filter((a) => !a.diplomatique);
  const parSujet = PRIORITES.map((x) => ({ ...x, n: vraies.filter((a) => x.categories.includes(trouverReforme(a.id, e.pays)?.categorie)).length })).sort((a, b) => b.n - a.n);
  return {
    pays: e.pays, d, f, annees, large: Math.max(1, Math.sqrt(annees / 5)),
    dette: f.dette - d.dette, deficit: d.deficit - f.deficit, chomage: f.chomage - d.chomage, inflation: moyenne('inflation'), popularite: moyenne('popularite'),
    croissance: (reel ** (1 / annees) - 1) * 100, valeur: ((f.pib / d.pib) ** (1 / annees) - 1) * 100,
    emissions: (f.emissions / d.emissions - 1) * 100, influence: f.influence - d.influence,
    depenses: f.depenses / f.pib * 100 - d.depenses / d.pib * 100,
    pouvoirAchat: (e.menages ?? []).reduce((s, x) => s + (x.variationPct ?? 0), 0) / Math.max(1, e.menages?.length ?? 1),
    epr2: e.pays === 'france' && e.electricite ? chantiersEPR2(e).length + unitesHorsProgramme(e.electricite).length : 0,
    industrie: gainIndustrieTotal(e), defense0,
    usines: Object.values(e.relocalisation?.dossiers ?? {}).filter((x) => x?.statut && x.statut !== 'refuse').length,
    reformes: vraies.length, priorite: parSujet[0], dominante: parSujet[0].n > parSujet[1].n,
    renverses: e.politique?.gouvernementsRenverses ?? 0,
    recours493: Object.values(e.politique?.utilisations493 ?? {}).reduce((s, x) => s + (Number(x) || 0), 0) + (e.politique?.motions ?? []).filter((m) => m.article === '49.3' && /Budget|Sécurité sociale/.test(m.texte ?? '')).length,
    mouvements: (e.journal ?? []).filter((j) => j.type === 'social' && /^Mouvement social/.test(j.texte)).length,
    alternances: (e.alternances ?? []).filter((x) => x.type === 'releve' || x.type === 'opposition').length,
    interrompu: e.issue?.type === 'defaite',
  };
}

/**
 * Thèmes possibles. `force` : intensité du changement ; `phrase` : le résultat,
 * dans le récit ; `aussi` : la même chose en complément (« marquée aussi par … ») ;
 * `serie` : la courbe qui l'illustre ; `sujet` : la question de réflexion.
 */
const THEMES = [
  { id: 'interrompu', force: (m) => (m.interrompu ? 1.7 : 0), nom: (m) => (m.annees < 1.6 ? 'Un passage éclair' : 'Le mandat interrompu'), phrase: () => 'L\'expérience s\'arrête avant son terme.', aussi: 'une fin prématurée', serie: 'popularite', sujet: 'gouverner' },
  { id: 'atome', force: (m) => m.epr2 / (6 * Math.sqrt(m.large)), nom: () => 'Les années atome', phrase: (m) => `${majuscule(combien(m.epr2, 'réacteur EPR2 est lancé', 'réacteurs EPR2 sont lancés'))}${m.epr2 >= 6 ? ', le plus vaste programme nucléaire depuis le plan Messmer de 1974' : ''}.`, aussi: 'la relance du nucléaire', serie: 'emissions', sujet: 'climat' },
  { id: 'usines', force: (m) => m.industrie / (1.5 * Math.sqrt(m.large)), nom: () => 'Le retour des usines', phrase: (m) => `L'industrie regagne ${nb(m.industrie)} ${mot(m.industrie, 'point')} de PIB, après un demi-siècle de recul.`, aussi: 'le retour d\'usines sur le territoire', serie: 'chomage', sujet: 'industrie' },
  { id: 'emploi', force: (m) => -m.chomage / (1.5 * m.large), nom: (m) => (m.f.chomage < 6 ? 'Les années du plein-emploi' : 'Les années de l\'emploi'), phrase: (m) => `Le chômage recule de ${nb(m.d.chomage)} à ${nb(m.f.chomage)} %.`, aussi: 'un net recul du chômage', serie: 'chomage', sujet: 'chomage' },
  { id: 'crise', force: (m) => m.chomage / (1.6 * m.large), nom: () => 'Les années de crise', phrase: (m) => `Le chômage monte de ${nb(m.d.chomage)} à ${nb(m.f.chomage)} %.`, aussi: 'la montée du chômage', serie: 'chomage', sujet: 'chomage' },
  { id: 'vie_chere', force: (m) => (m.inflation - 2.4) / 1.1, nom: () => 'Les années de la vie chère', phrase: (m) => `Les prix augmentent de ${nb(m.inflation)} % par an en moyenne.`, aussi: 'la hausse des prix', serie: 'inflation', sujet: 'inflation' },
  { id: 'credit', force: (m) => m.dette / (13 * m.large), nom: () => 'Les années à crédit', phrase: (m) => `La dette passe de ${nb(m.d.dette, 0)} à ${nb(m.f.dette, 0)} % du PIB.`, aussi: 'une dette qui s\'alourdit', serie: 'dette', sujet: 'dette' },
  { id: 'comptes', force: (m) => (m.dette < 6 * m.large ? m.deficit / (2.2 * m.large) : 0), nom: (m) => (m.popularite >= 35 ? 'Les années du redressement' : 'Les années de rigueur'), phrase: (m) => (m.f.deficit > 0 ? `Le déficit revient de ${nb(m.d.deficit)} à ${nb(m.f.deficit)} % du PIB.` : `Les comptes publics passent d'un déficit de ${nb(m.d.deficit)} % du PIB à un excédent de ${nb(-m.f.deficit)} %.`), aussi: 'l\'assainissement des comptes', serie: 'deficit', sujet: 'dette' },
  { id: 'climat', force: (m) => -m.emissions / (20 * m.large), nom: () => 'Le grand virage vert', phrase: (m) => `Les émissions de gaz à effet de serre baissent de ${nb(-m.emissions, 0)} %.`, aussi: 'une baisse rapide des émissions', serie: 'emissions', sujet: 'climat' },
  { id: 'colere', force: (m) => m.mouvements / Math.max(2, 0.7 * m.annees), nom: () => 'Les années de colère', phrase: (m) => `${majuscule(combien(m.mouvements, 'grand mouvement social secoue', 'grands mouvements sociaux secouent'))} le pays.`, aussi: 'des grèves et des manifestations répétées', serie: 'popularite', sujet: 'contestation' },
  { id: 'instabilite', force: (m) => m.renverses / (1.4 * m.large), nom: () => 'Les années d\'instabilité', phrase: (m) => `${majuscule(combien(m.renverses, 'gouvernement est renversé', 'gouvernements sont renversés'))}.`, aussi: 'l\'instabilité politique', serie: 'popularite', sujet: 'gouverner' },
  { id: 'alternance', force: (m) => (m.alternances ? 1.25 : 0), nom: () => 'Le temps des alternances', phrase: () => 'Le pouvoir change de mains, pas la dette ni les lois déjà votées.', aussi: 'l\'alternance', serie: 'dette', sujet: (m) => (m.pays === 'etatsUnis' ? 'alternance_etats_unis' : 'alternance') },
  { id: 'priorite', force: (m) => (m.priorite.n >= 2 && m.dominante ? Math.min(1.3, 0.5 + m.priorite.n * 0.2 / Math.sqrt(m.large)) : 0), nom: (m) => m.priorite.nom, phrase: (m) => `Une priorité domine : ${m.priorite.de}, avec ${combien(m.priorite.n, 'réforme')}.`, aussi: (m) => `la priorité donnée à ${m.priorite.a}`, serie: (m) => m.priorite.serie, sujet: (m) => m.priorite.sujet },
  { id: 'reformes', force: (m) => m.reformes / Math.max(8, 3.2 * m.annees), nom: () => 'Les années réforme', phrase: (m) => `${majuscule(combien(m.reformes, 'réforme est votée', 'réformes sont votées'))}, un rythme peu commun.`, aussi: 'un grand nombre de réformes', serie: 'popularite', sujet: 'reformer' },
  { id: 'influence', force: (m) => m.influence / 13, nom: () => 'Les années d\'influence', phrase: () => 'La voix du pays pèse davantage dans le monde.', aussi: 'un regain d\'influence dans le monde', serie: 'influence', sujet: 'influence' },
];
/** Force de chaque thème (pour calibrer les seuils et pour les tests). */
export const forcesHistoire = (m) => Object.fromEntries(THEMES.map((t) => [t.id, t.force(m)]));
const lire = (x, m) => (typeof x === 'function' ? x(m) : x);
/** Au-dessous de cette force, rien ne ressort assez : la période est « de continuité ». */
const SEUIL = 0.9;
const CONTINUITE = { id: 'continuite', force: () => 1, nom: () => 'Les années de continuité', phrase: () => 'Aucun chiffre ne bouge vraiment : la continuité l\'emporte.', aussi: 'la continuité', serie: 'dette', sujet: 'continuite' };

/** Courbes qui peuvent illustrer un thème. */
const SERIES = {
  dette: { titre: 'Dette publique', unite: '% du PIB', decimales: 0 }, deficit: { titre: 'Déficit public', unite: '% du PIB', decimales: 1 },
  chomage: { titre: 'Taux de chômage', unite: '%', decimales: 1 }, inflation: { titre: 'Inflation', unite: '%', decimales: 1 },
  popularite: { titre: 'Popularité', unite: '%', decimales: 0 }, emissions: { titre: 'Émissions de gaz à effet de serre', unite: 'Mt CO₂e', decimales: 0 },
  influence: { titre: 'Influence internationale', unite: '/100', decimales: 0 },
};

/** Sujets de réflexion : une question d'examen, deux pistes générales, une piste tirée de la partie, une source. */
const SUJETS = {
  dette: {
    question: 'Un État peut-il s\'endetter sans limite ?',
    pistes: ['Un État ne rembourse pas sa dette comme un ménage : il la renouvelle. Ce qui compte est sa capacité à payer les intérêts.', 'Quand le taux d\'intérêt dépasse la croissance, la dette grossit d\'elle-même : c\'est « l\'effet boule de neige ». Il faut alors un excédent, intérêts mis à part, pour la stabiliser.'],
    partie: (m) => `Dans votre partie : un taux d'emprunt à dix ans de ${nb(m.f.taux10)} % à la fin, pour une croissance en valeur (prix compris) de ${nb(m.valeur)} % par an en moyenne.`,
    source: { titre: 'FIPECO : la soutenabilité des finances publiques', url: 'https://www.fipeco.fr/fiche/La-soutenabilit%C3%A9-des-finances-publiques' },
  },
  chomage: {
    question: 'Comment une politique peut-elle faire baisser le chômage ?',
    pistes: ['Le chômage a deux visages : conjoncturel, quand l\'activité manque ; structurel, quand les compétences, le coût du travail ou les lieux ne correspondent pas aux emplois.', 'Soutenir la demande agit vite, mais pour un temps. Former et faciliter l\'embauche agit plus lentement, et plus durablement.'],
    partie: (m) => `Dans votre partie : de ${nb(m.d.chomage)} à ${nb(m.f.chomage)} % de chômage, avec une croissance de ${nb(m.croissance)} % par an.`,
    source: { titre: 'Melchior : la diversité des solutions au chômage', url: 'https://www.melchior.fr/cours/question-3-la-diversite-des-solutions-au-chomage' },
  },
  inflation: {
    question: 'Qui doit lutter contre l\'inflation ?',
    pistes: ['Dans la zone euro, la Banque centrale européenne vise 2 % par an à moyen terme. Elle relève ses taux pour freiner le crédit, donc la demande.', 'Contre un choc sur l\'énergie, elle peut peu : les gouvernements amortissent (chèques, boucliers), au prix d\'un déficit plus élevé.'],
    partie: (m) => `Dans votre partie : ${nb(m.inflation)} % d'inflation par an en moyenne, et ${m.pouvoirAchat >= 0 ? 'un gain' : 'une perte'} de pouvoir d'achat de ${nb(Math.abs(m.pouvoirAchat))} % pour les ménages types.`,
    source: { titre: 'Banque centrale européenne : qu\'est-ce que l\'inflation ?', url: 'https://www.ecb.europa.eu/ecb-and-you/explainers/tell-me-more/html/what_is_inflation.fr.html' },
  },
  climat: {
    question: 'Peut-on réduire les émissions sans renoncer à la croissance ?',
    pistes: ['Les émissions dépendent de ce que l\'on produit, mais surtout de l\'énergie utilisée. Remplacer pétrole et gaz par une électricité bas carbone permet de séparer en partie les deux courbes.', 'La France vise la neutralité carbone en 2050 : consommer moins d\'énergie, électrifier, décarboner l\'électricité, préserver les forêts et les sols.'],
    partie: (m) => `Dans votre partie : ${m.emissions <= 0 ? `${nb(-m.emissions, 0)} % d'émissions en moins` : `${nb(m.emissions, 0)} % d'émissions en plus`}, avec une croissance de ${nb(m.croissance)} % par an.`,
    source: { titre: 'RTE : la stratégie nationale bas-carbone', url: 'https://www.rte-france.com/bases-electricite/cadre-regulation/neutralite-carbone-2050-strategie-nationale-bas-carbone' },
  },
  industrie: {
    question: 'Pourquoi l\'industrie a-t-elle reculé en France, et peut-elle revenir ?',
    pistes: ['Trois causes se mêlent : des machines plus productives, des ménages qui achètent plus de services, des usines installées à l\'étranger.', 'Les aides publiques n\'ont pas suffi à relever sa part dans le PIB en dix ans, selon la Cour des comptes : énergie, compétences et délais comptent autant que l\'argent.'],
    partie: (m) => `Dans votre partie : ${nb(m.industrie)} ${mot(m.industrie, 'point')} de PIB regagné${m.industrie >= 2 ? 's' : ''} par l'industrie.`,
    source: { titre: 'Cour des comptes : dix ans de politiques publiques en faveur de l\'industrie', url: 'https://www.ccomptes.fr/fr/publications/10-ans-de-politiques-publiques-en-faveur-de-lindustrie-des-resultats-encore-fragiles' },
  },
  contestation: {
    question: 'Peut-on réformer contre la rue ?',
    pistes: ['Une réforme fait souvent des perdants visibles tout de suite et des gagnants dispersés, plus tard : la contestation s\'organise plus vite que le soutien.', 'En 2019, après les « gilets jaunes », le gouvernement a ouvert un grand débat national, puis baissé l\'impôt sur le revenu.'],
    partie: (m) => `Dans votre partie : ${combien(m.mouvements, 'grand mouvement social', 'grands mouvements sociaux')}, et une popularité moyenne de ${nb(m.popularite, 0)} %.`,
    source: { titre: 'Assemblée nationale : les mesures annoncées après le grand débat national', url: 'https://questions.assemblee-nationale.fr/q15/15-1899QG.htm' },
  },
  gouverner: {
    question: 'Qu\'est-ce qui fait tenir un gouvernement ?',
    pistes: ['En France, une motion de censure doit réunir la majorité absolue des députés : seules les voix pour sont comptées. Depuis 1958, deux gouvernements sont tombés ainsi, en 1962 et en 2024.', 'Sans majorité, un gouvernement tient tant que ses adversaires ne s\'entendent pas pour le renverser.'],
    partie: (m) => `Dans votre partie : ${m.renverses ? combien(m.renverses, 'gouvernement renversé', 'gouvernements renversés') : 'aucun gouvernement renversé'}${m.recours493 ? `, et ${combien(m.recours493, 'recours', 'recours')} au 49.3` : ''}.`,
    source: { titre: 'Assemblée nationale : la mise en cause de la responsabilité du Gouvernement', url: 'https://questions.assemblee-nationale.fr/contenu/telechargement/629167/file/Fiche%2064%20-%20Responsabilit%C3%A9%20du%20Gouvernement_actualis%C3%A9e061224.pdf' },
  },
  alternance: {
    question: 'Une alternance change-t-elle vraiment la politique d\'un pays ?',
    pistes: ['Un nouveau pouvoir hérite de la dette, des lois votées et des engagements européens : tout ne change pas en un jour.', 'En France, les législatives suivent de peu la présidentielle et confirment souvent le président élu, avec ou sans majorité absolue.'],
    partie: (m) => `Dans votre partie : une dette de ${nb(m.d.dette, 0)} % du PIB au départ, ${nb(m.f.dette, 0)} % à l'arrivée, toutes majorités confondues.`,
    source: { titre: 'Vie publique : la place des élections législatives dans la Ve République', url: 'https://www.vie-publique.fr/fiches/23951-quelle-est-la-place-des-elections-legislatives-dans-la-ve-republique' },
  },
  alternance_etats_unis: {
    question: 'Une alternance change-t-elle vraiment la politique d\'un pays ?',
    pistes: ['Un nouveau président hérite de la dette, des lois votées et de juges nommés à vie : tout ne change pas en un jour.', 'Aux États-Unis, il est élu le même jour que la Chambre, mais la plupart de ses textes ont besoin de 60 voix sur 100 au Sénat, et le parti du président perd souvent la Chambre deux ans plus tard.'],
    partie: (m) => `Dans votre partie : une dette de ${nb(m.d.dette, 0)} % du PIB au départ, ${nb(m.f.dette, 0)} % à l'arrivée, tous présidents confondus.`,
    source: { titre: 'The American Presidency Project : sièges gagnés ou perdus à mi-mandat (en anglais)', url: 'https://www.presidency.ucsb.edu/statistics/data/seats-congress-gainedlost-the-presidents-party-mid-term-elections' },
  },
  reformer: {
    question: 'Faut-il réformer vite ?',
    pistes: ['Réformer tôt profite de l\'état de grâce, mais laisse peu de temps pour convaincre.', 'Les effets d\'une réforme de structure (retraites, formation, énergie) se voient souvent après le mandat de ceux qui l\'ont votée.'],
    partie: (m) => `Dans votre partie : ${combienOuAucune(m.reformes, 'réforme')} en ${nb(m.annees, m.annees % 1 ? 1 : 0)} ${mot(m.annees, 'an')}, pour une popularité moyenne de ${nb(m.popularite, 0)} %.`,
    source: { titre: 'ENS de Lyon : réformes structurelles et politiques macroéconomiques', url: 'https://ses.ens-lyon.fr/articles/2001-viii-reformes-structurelles-et-politiques-macroeconomiques-25502' },
  },
  influence: {
    question: 'Qu\'est-ce qui fait la puissance d\'un pays ?',
    pistes: ['L\'armée et l\'économie comptent, mais aussi les alliances, la recherche, la langue et la confiance des partenaires.', 'L\'influence se gagne lentement, sommet après sommet, et se perd vite quand la parole donnée n\'est pas tenue.'],
    partie: (m) => `Dans votre partie : une influence de ${nb(m.d.influence, 0)} sur 100 au départ, ${nb(m.f.influence, 0)} à l'arrivée.`,
    source: { titre: 'Géoconfluences (ENS de Lyon) : la « puissance douce »', url: 'https://geoconfluences.ens-lyon.fr/glossaire/soft-power' },
  },
  retraites: {
    question: 'Comment payer les retraites quand la population vieillit ?',
    pistes: ['En France, les cotisations des actifs paient aussitôt les pensions des retraités. On comptait 2,1 cotisants par retraité en 2002, 1,8 en 2025 ; il en resterait 1,3 en 2070, selon le Conseil d\'orientation des retraites.', 'Trois leviers existent : cotiser davantage, verser des pensions moins élevées par rapport aux salaires, ou partir plus tard. Chaque pays choisit son dosage.'],
    partie: (m) => `Dans votre partie : ${combienOuAucune(m.priorite.id === 'retraites' ? m.priorite.n : 0, 'réforme')} des retraites, et un déficit public de ${nb(m.f.deficit)} % du PIB à la fin.`,
    source: { titre: 'Conseil d\'orientation des retraites : rapport annuel de juin 2026', url: 'https://www.cor-retraites.fr/sites/default/files/2026-06/RA_2026_def.pdf' },
  },
  impots: {
    question: 'Un impôt peut-il être à la fois juste et efficace ?',
    pistes: ['Deux idées de la justice s\'opposent : le même taux pour tous (impôt proportionnel) ou un taux qui monte avec le revenu (impôt progressif).', 'Un impôt trop élevé peut décourager le travail, l\'épargne ou l\'investissement ; un impôt trop faible oblige à emprunter ou à dépenser moins.'],
    partie: (m) => `Dans votre partie : des recettes publiques de ${nb(m.d.recettes / m.d.pib * 100)} % du PIB au départ, ${nb(m.f.recettes / m.f.pib * 100)} % à l'arrivée.`,
    source: { titre: 'Vie publique : l\'égalité fiscale', url: 'https://www.vie-publique.fr/podcast/302122-egalite-fiscale-podcast' },
  },
  services: {
    question: 'Dépenser plus suffit-il à améliorer un service public ?',
    pistes: ['Les moyens comptent, mais la dépense mesure un effort, pas un résultat : il faut aussi regarder ce qu\'obtiennent les élèves, les patients, les usagers.', 'Les comparaisons entre pays aident à voir où l\'argent produit le plus de résultats, à condition de comparer des services semblables.'],
    partie: (m) => `Dans votre partie : une dépense publique de ${nb(m.d.depenses / m.d.pib * 100)} % du PIB au départ, ${nb(m.f.depenses / m.f.pib * 100)} % à l'arrivée.`,
    source: { titre: 'FIPECO : les dépenses publiques sont-elles trop élevées ?', url: 'https://www.fipeco.fr/fiche/Les-d%C3%A9penses-publiques-sont-elles-trop-%C3%A9lev%C3%A9es-%3F' },
  },
  securite: {
    question: 'Comment savoir si l\'insécurité augmente ou recule ?',
    pistes: ['Les faits enregistrés par la police dépendent des plaintes : beaucoup de victimes n\'en déposent pas.', 'Des enquêtes interrogent donc directement la population. Les deux mesures se complètent, sans dire exactement la même chose.'],
    partie: (m) => `Dans votre partie : ${combienOuAucune(m.reformes, 'réforme')} au total, et une popularité moyenne de ${nb(m.popularite, 0)} %.`,
    source: { titre: 'Insee : comment évoluent la délinquance et le sentiment d\'insécurité', url: 'https://www.insee.fr/fr/statistiques/5763625' },
  },
  territoires: {
    question: 'Qui décide de quoi, entre l\'État et les collectivités ?',
    pistes: ['En France, la région s\'occupe surtout des lycées, des trains régionaux et de l\'économie, le département de l\'aide sociale et des collèges, la commune des écoles et de l\'urbanisme.', 'Rapprocher la décision du terrain l\'adapte mieux aux besoins, mais peut creuser les écarts entre territoires riches et pauvres.'],
    partie: (m) => `Dans votre partie : ${combienOuAucune(m.priorite.id === 'territoires' ? m.priorite.n : 0, 'réforme')} pour les territoires.`,
    source: { titre: 'Ministère chargé des collectivités : qui fait quoi (tableau)', url: 'https://www.collectivites-locales.gouv.fr/files/files/3.%20Animer%20les%20territoires/Tableau%20r%C3%A9paratition%20des%20comp%C3%A9tences_actualisation%20au%20220825.pdf' },
  },
  continuite: {
    question: 'Ne rien changer, est-ce aussi un choix ?',
    pistes: ['À règles inchangées, le vieillissement augmente chaque année les dépenses de retraite et de santé : l\'immobilité a un coût.', 'Mais la stabilité des règles rassure ceux qui investissent, embauchent ou épargnent.'],
    partie: (m) => `Dans votre partie : ${combienOuAucune(m.reformes, 'réforme')} en ${nb(m.annees, m.annees % 1 ? 1 : 0)} ${mot(m.annees, 'an')}.`,
  },
};

/** La place faite à votre passage au pouvoir, selon le score. */
export const PLACES = [
  { min: 80, nom: 'Un chapitre entier', texte: 'Peu de gouvernements y ont droit.' },
  { min: 65, nom: 'Une double page', texte: 'Les élèves apprennent ces années par cœur.' },
  { min: 50, nom: 'Une page', texte: 'L\'essentiel est là, sans la photo en couverture.' },
  { min: 35, nom: 'Un encadré', texte: 'En bas de page, avec un graphique.' },
  { min: 0, nom: 'Une note de bas de page', texte: 'Que les professeurs citent quand même : on apprend aussi des échecs.' },
];

/** Nom d'une réforme tel qu'un manuel l'écrirait : sans montant entre parenthèses ni préfixe de budget. */
const nomCourt = (nom) => majuscule(nom.replace(/\s*\([^)]*\)\s*$/, '').replace(/^(Contre-budget|Budget) [^:]{0,24}: /, ''));

/** Réformes de la partie, de la plus marquante à la moins marquante (budget, emploi, climat, opinion). */
function grandesReformes(e) {
  let lignes;
  try { lignes = bilanReformes(e); } catch { lignes = []; }
  const effets = Object.fromEntries(lignes.map((l) => [l.id, l]));
  return (e.reformes?.actives ?? []).filter((a) => !a.diplomatique && a.nom).map((a) => {
    const l = effets[a.id] ?? {};
    let opinion = 0;
    try { opinion = Math.abs(effetOpinionReforme(e, a.id, a.option)); } catch { /* réforme retirée du catalogue */ }
    const poids = Math.abs(l.solde ?? 0) / 8 + Math.abs(l.chomage ?? 0) * 4 + Math.abs(l.emissions ?? 0) / 4 + Math.abs(l.influence ?? 0) / 2 + opinion / 2 + 0.2;
    return { id: a.id, nom: nomCourt(a.nom), tour: a.tourAdoption ?? 0, solde: l.solde ?? 0, poids };
  }).sort((a, b) => b.poids - a.poids);
}

/** Ce que l'on retient et ce que l'on discute, chacun du plus au moins marquant. */
function bilan(e, m, reformes) {
  const retenu = [], debat = [];
  const noter = (liste, poids, texte) => { if (poids > 0) liste.push({ poids, texte }); };
  const { d, f } = m;
  const parole = bilanParole(e), regions = bilanTerritoires(e);
  if (m.chomage <= -0.4) noter(retenu, -m.chomage * 2, `Le chômage recule de ${nb(d.chomage)} à ${nb(f.chomage)} % de la population active.`);
  if (m.chomage >= 0.4) noter(debat, m.chomage * 2, `Le chômage passe de ${nb(d.chomage)} à ${nb(f.chomage)} % de la population active.`);
  if (m.dette <= -2) noter(retenu, -m.dette / 4, `La dette revient de ${nb(d.dette, 0)} à ${nb(f.dette, 0)} % du PIB.`);
  if (m.dette >= 3) noter(debat, m.dette / 4, `La dette passe de ${nb(d.dette, 0)} à ${nb(f.dette, 0)} % du PIB.`);
  if (f.deficit <= 3 && d.deficit > 3.2) noter(retenu, 1.5 + m.deficit / 2, f.deficit > 0 ? `Le déficit repasse sous 3 % du PIB (${nb(f.deficit)} %).` : 'Les comptes publics sont en excédent.');
  if (m.deficit <= -1) noter(debat, -m.deficit, `Le déficit se creuse, de ${nb(d.deficit)} à ${nb(f.deficit)} % du PIB.`);
  if (m.pouvoirAchat >= 1.5) noter(retenu, m.pouvoirAchat / 1.5, `Le pouvoir d'achat des ménages types progresse de ${nb(m.pouvoirAchat)} %.`);
  if (m.pouvoirAchat <= -1.5) noter(debat, -m.pouvoirAchat / 1.5, `Le pouvoir d'achat des ménages types recule de ${nb(-m.pouvoirAchat)} %.`);
  if (m.annees >= 2 && m.inflation >= 1.4 && m.inflation <= 2.3) noter(retenu, 1, `L'inflation reste contenue, à ${nb(m.inflation)} % par an.`);
  if (m.inflation >= 3) noter(debat, (m.inflation - 2) * 1.5, `Les prix augmentent de ${nb(m.inflation)} % par an en moyenne.`);
  if (m.emissions <= -6) noter(retenu, -m.emissions / 8, `Les émissions de gaz à effet de serre baissent de ${nb(-m.emissions, 0)} %.`);
  if (m.emissions >= 1) noter(debat, 0.8 + m.emissions / 5, `Les émissions de gaz à effet de serre augmentent de ${nb(m.emissions, 0)} %.`);
  if (m.epr2) noter(retenu, 0.8 + m.epr2 / 4, `${majuscule(combien(m.epr2, 'réacteur EPR2 est lancé', 'réacteurs EPR2 sont lancés'))}.`);
  if (m.usines) noter(retenu, 0.7 + m.usines / 3, `${majuscule(combien(m.usines, 'usine ouvre ou revient', 'usines ouvrent ou reviennent'))} sur le territoire.`);
  if (parole.tenues && parole.tenues >= parole.trahies) noter(retenu, 0.8 + parole.tenues / 2, `${majuscule(combien(parole.tenues, 'promesse signée est tenue', 'promesses signées sont tenues'))}, sur ${parole.jugees}.`);
  if (parole.trahies) noter(debat, 0.9 + parole.trahies / 1.5, `${majuscule(combien(parole.trahies, 'promesse signée est trahie', 'promesses signées sont trahies'))}, sur ${parole.jugees}.`);
  if (regions.regions >= 4) noter(retenu, 0.4 + regions.regions / 8, `${regions.regions} régions sur ${regions.total} reçoivent une visite${regions.tenues ? `, et ${combien(regions.tenues, 'engagement local est tenu', 'engagements locaux sont tenus')}` : ''}.`);
  if (m.recours493 >= 4) noter(debat, m.recours493 / Math.max(3, m.annees), `Le gouvernement recourt ${m.recours493} fois au 49.3 pour faire passer ses textes.`);
  if (m.renverses) noter(debat, 1 + m.renverses, `${majuscule(combien(m.renverses, 'gouvernement est renversé', 'gouvernements sont renversés'))} par l'Assemblée.`);
  if (m.mouvements >= 2) noter(debat, m.mouvements / Math.max(1.5, m.annees / 2), `Le pays connaît ${combien(m.mouvements, 'grand mouvement social', 'grands mouvements sociaux')}.`);
  if (m.influence >= 9) noter(retenu, m.influence / 9, 'La voix du pays pèse davantage dans le monde.');
  if (m.influence <= -5) noter(debat, -m.influence / 5, 'Le pays perd de l\'influence dans le monde.');
  if (f.popularite >= 45) noter(retenu, (f.popularite - 38) / 6, `Le pouvoir garde ${nb(f.popularite, 0)} % d'opinions favorables.`);
  if (f.popularite <= 28) noter(debat, (32 - f.popularite) / 6, `Il ne reste que ${nb(f.popularite, 0)} % d'opinions favorables à la fin.`);
  const [gain, cout] = [reformes.reduce((x, r) => (r.solde > (x?.solde ?? 5) ? r : x), null), reformes.reduce((x, r) => (r.solde < (x?.solde ?? -10) ? r : x), null)];
  const argent = e.statique?.devise ?? '€';
  if (gain) noter(retenu, 0.6 + gain.solde / 20, `« ${gain.nom} » rapporte ${nb(gain.solde, 0)} Md${argent} par an aux comptes publics.`);
  if (cout) noter(debat, 0.6 - cout.solde / 25, `« ${cout.nom} » coûte ${nb(-cout.solde, 0)} Md${argent} par an.`);
  const trois = (l) => l.sort((a, b) => b.poids - a.poids).slice(0, 3).map((x) => x.texte);
  return {
    retenu: retenu.length ? trois(retenu) : ['Peu de progrès mesurables : les historiens cherchent encore.'],
    debat: debat.length ? trois(debat) : ['Rien de grave : les critiques portent surtout sur le manque d\'audace.'],
  };
}

/** Dates clés, dans l'ordre : au plus huit, les plus marquantes. */
function chronologie(e, reformes) {
  const h = e.historique ?? [];
  const anneeDuTour = (t) => trimestreDuTour(e, t).annee;
  const dates = [];
  const noter = (an, tour, poids, texte, type) => { if (an) dates.push({ annee: an, tour, poids, texte, type }); };
  noter(annee(h[1]?.trimestre) ?? 2026, 0, 9, 'Prise de fonctions.', 'debut');
  // Présidentielles suivies d'une alternance : la défaite, puis le retour (ou non) au pouvoir, chacun à sa date
  const alternances = new Map();
  for (const a of e.alternances ?? []) {
    const camp = campNomme(e, a.vers ?? a.gouvernement);
    const dejaBattu = alternances.has(a.depuis ?? a.annee);
    if (a.type === 'opposition') {
      alternances.set(a.depuis, { part: a.part, tour: a.etapes[0].tour - 1, suite: dejaBattu ? 'l\'opposition continue' : 'passage dans l\'opposition' });
      alternances.set(a.annee, { part: a.partRetour, tour: a.tour - 1, suite: a.retour ? 'retour au pouvoir' : null });
    } else {
      const suite = e.pays === 'etatsUnis' ? (dejaBattu ? `ralliement aux ${camp.pluriel}` : `les ${camp.pluriel} à la Maison-Blanche`) : dejaBattu ? `ralliement à la majorité (${camp.court})` : `une nouvelle majorité gouverne (${camp.court})`;
      alternances.set(a.annee, { part: a.part, tour: a.tour - 1, suite });
    }
  }
  const presidentielle = (an, tour, part, suite) => noter(an, tour, suite ? 7 : part >= 50 ? 5.2 : 6.5, `Présidentielle ${part >= 50 ? 'gagnée' : 'perdue'} (${nb(part)} %)${suite ? ` : ${suite}` : ''}.`, 'election');
  for (const [an, x] of alternances) presidentielle(an, x.tour, x.part, x.suite);
  for (const p of e.politique?.presidentielles ?? []) if (!alternances.has(p.annee)) presidentielle(p.annee, 3 + (p.annee - 2027) * 4 - 0.5, p.part);
  let chambreDem = false; // États-Unis : les républicains tiennent la Chambre au départ
  for (const x of e.elections?.historique ?? []) {
    const sieges = x.resume?.match(/Votre camp[^:]*: (\d+) sièges/)?.[1];
    if (x.type === 'legislatives') noter(annee(x.trimestre), x.tour, 3.5, sieges ? `Législatives : ${sieges} sièges sur 577 pour votre camp et ses alliés.` : 'Élections législatives.', 'election');
    if (x.type === 'europeennes') noter(annee(x.trimestre), x.tour, 1.5, `Européennes. ${x.resume?.split('. ')[0] ?? 'Le Parlement européen est renouvelé'}.`, 'election');
    if (x.type === 'presidentielle' && !alternances.has(annee(x.trimestre))) presidentielle(annee(x.trimestre), x.tour, x.resultats[0].part);
    if (x.type === 'mi_mandat') {
      const dem = x.resultats?.find((r) => r.nom === 'Démocrates')?.sieges >= 218;
      noter(annee(x.trimestre), x.tour, dem === chambreDem ? 1.5 : 6, `${/en même temps/.test(x.nom) ? 'Congrès' : 'Mi-mandat'}. ${x.resume?.match(/Les (?:démocrates|républicains) [^.]*\./)?.[0] ?? 'La Chambre est renouvelée.'}`, 'election');
      chambreDem = dem;
    }
  }
  // Gouvernements renversés : une ligne par année, sans ceux des années d'opposition
  const absent = (tour) => (e.alternances ?? []).some((a) => a.type === 'opposition' && tour >= a.etapes[0].tour && tour < a.tour);
  const chutes = new Map();
  for (const m of e.politique?.motions ?? []) if (m.adoptee && !absent(m.tour)) chutes.set(anneeDuTour(m.tour), [...(chutes.get(anneeDuTour(m.tour)) ?? []), m.tour]);
  [...chutes].forEach(([an, tours], i) => noter(an, tours[0], 6 - i * 0.8, tours.length > 1 ? 'Deux motions de censure renversent le gouvernement.' : 'Une motion de censure renverse le gouvernement.', 'crise'));
  // États-Unis : vetos du joueur à une loi du Congrès
  for (const v of e.politique?.vetos ?? []) noter(anneeDuTour(v.tour), v.tour, v.tient ? 4 : 6, `Veto contre ${v.nom}${v.tient ? '' : ' : le Congrès passe outre'}.`, 'crise');
  for (const x of e.defaites ?? []) noter(annee(x.trimestre) ?? anneeDuTour(x.tour), x.tour ?? 0, 6.5, x.texte, 'crise');
  reformes.slice(0, 6).forEach((r, i) => noter(anneeDuTour(r.tour), r.tour, 6 - i * 0.6, `Réforme votée : « ${r.nom} ».`, 'reforme'));
  const fin = annee(h.at(-1)?.trimestre);
  if (e.termine) noter(fin, 1e6, 9, e.issue?.type === 'defaite' ? e.issue.texte : e.issue?.type === 'retrait' ? 'Départ volontaire.' : e.horizon ? 'Le chapitre se referme.' : 'Passation de pouvoir.', 'fin');
  return dates.sort((a, b) => b.poids - a.poids).slice(0, 8).sort((a, b) => a.annee - b.annee || a.tour - b.tour).map(({ annee: an, texte, type }) => ({ annee: an, texte, type }));
}

/** Espaces insécables : ni « % » ni guillemet seul en début de ligne. */
const insecables = (x) => {
  if (typeof x === 'string') return x.replace(/ ([%:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (Md|Mt|ans?\b|sièges?|points?|fois)/g, '$1\u00a0$2');
  if (Array.isArray(x)) return x.map(insecables);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'url' ? v : insecables(v)]));
  return x;
};

/**
 * La page du manuel.
 * @returns {object} { theme, titre, periode, edition, pays, recit, retenu, debat, chronologie, courbe, reperes, une, sujet, place, score }
 */
export function pageHistoire(e) {
  if (!e?.historique?.length) return null;
  const m = mesuresHistoire(e);
  const h = e.historique;
  const [debut, fin] = [annee(h[1]?.trimestre) ?? 2026, annee(h.at(-1).trimestre) ?? 2026];
  const classes = THEMES.map((t) => ({ t, force: t.force(m) })).filter((x) => Number.isFinite(x.force)).sort((a, b) => b.force - a.force);
  const premier = classes[0]?.force >= SEUIL ? classes[0].t : CONTINUITE;
  const second = classes.find((x) => x.t !== premier && x.t.id !== 'interrompu' && x.force >= 0.7)?.t ?? null;
  const cleSerie = lire(premier.serie, m);
  const reformes = grandesReformes(e);
  const pays = LE_PAYS[e.pays] ?? e.statique?.nom ?? 'le pays';
  const trois = reformes.slice(0, 3).sort((a, b) => a.tour - b.tour).map((r) => `« ${r.nom} »`);
  const score = e.score ?? calculerScore(e);
  const place = PLACES.find((p) => score.total >= p.min) ?? PLACES.at(-1);
  const recit = [
    `Fin 2026, ${pays} ${e.pays === 'etatsUnis' ? 'portent' : 'porte'} une dette de ${nb(m.d.dette, 0)} % du PIB, avec ${nb(m.d.chomage)} % de chômage et un déficit de ${nb(m.d.deficit)} %.`,
    trois.length ? `Le gouvernement mise sur ${trois.length > 1 ? 'des réformes qui marqueront la période' : 'une réforme'} : ${enumeration(trois)}.` : 'Le gouvernement ne fait voter aucune grande réforme et gère au jour le jour.',
    premier.phrase(m),
    second ? `La période est aussi marquée par ${lire(second.aussi, m)}.` : null,
    e.termine && !m.interrompu ? `En ${fin}, le pouvoir s'achève avec ${nb(m.f.popularite, 0)} % d'opinions favorables.` : null,
  ].filter(Boolean).join(' ');
  const s = SUJETS[lire(premier.sujet, m)];
  // La Une d'époque : celle du tour le plus proche du plus grand changement (à défaut, la dernière)
  const unes = (e.presse?.unes ?? []).filter((u) => u.tour > 0);
  const une = unes.filter((u) => !/fin de mandat|heure du bilan/i.test(u.titre)).find((u) => /présidentielle|législatives|dissolution|censure|chanceli|mi-mandat|démission/i.test(u.titre)) ?? unes.find((u) => u.tour === reformes[0]?.tour) ?? unes.at(-1) ?? null;
  return insecables({
    theme: premier.id, titre: premier.nom(m), pays, periode: debut === fin ? String(debut) : `${debut}-${fin}`, edition: fin + RECUL,
    recit, ...bilan(e, m, reformes), chronologie: chronologie(e, reformes),
    courbe: { cle: cleSerie, ...SERIES[cleSerie], valeurs: h.map((x) => x[cleSerie] ?? null), etiquettes: h.map((x) => x.trimestre) },
    une: une ? { titre: une.titre, annee: annee(une.trimestre) } : null,
    sujet: { question: s.question, pistes: [...s.pistes, s.partie(m)], source: s.source ?? null },
    reperes: [
      { nom: 'Dette publique', avant: `${nb(m.d.dette, 0)} %`, apres: `${nb(m.f.dette, 0)} %`, unite: 'du PIB' },
      { nom: 'Déficit public', avant: `${nb(m.d.deficit)} %`, apres: `${nb(m.f.deficit)} %`, unite: 'du PIB' },
      { nom: 'Chômage', avant: `${nb(m.d.chomage)} %`, apres: `${nb(m.f.chomage)} %`, unite: '' },
      { nom: 'Émissions', avant: nb(m.d.emissions, 0), apres: nb(m.f.emissions, 0), unite: 'Mt CO₂e' },
      { nom: 'Popularité', avant: `${nb(m.d.popularite, 0)} %`, apres: `${nb(m.f.popularite, 0)} %`, unite: '' },
    ],
    place: { nom: place.nom, texte: place.texte }, score: score.total,
  });
}
