/**
 * Revue de presse du mandat.
 *
 * Chaque trimestre, une édition rassemble l'actualité de la partie — réformes,
 * budget, économie, monde, élections, sondages, climat social — et la manière
 * dont des médias aux lignes éditoriales marquées la commentent.
 *
 * - Les médias sont FICTIFS : noms inventés, lignes éditoriales construites sur
 *   des archétypes du paysage médiatique (quotidien de référence, presse
 *   économique, presse de gauche, presse de droite, chaîne d'information,
 *   presse régionale, presse financière internationale). Aucun propos n'est
 *   attribué à un vrai journal.
 * - Les faits rapportés sont ceux de la partie. Le ton d'un titre envers une
 *   réforme découle du contenu de la réforme : ses positions sur les axes
 *   politiques (les mêmes que pour les partis), son accueil par les groupes
 *   sociaux et son effet sur la confiance des marchés.
 * - Le module ne fait que LIRE l'état de la partie (il n'écrit que dans
 *   e.presse) et tire ses variantes de formulation avec son propre générateur
 *   aléatoire : il ne change rien au déroulement de la partie.
 *
 * Les lignes éditoriales, les attitudes de départ envers l'exécutif et les
 * seuils de ton sont des hypothèses de jeu.
 */
import { creerAleatoire } from './aleatoire.js';
import { combien, enMonnaie, enumeration } from './accord.js';
import { exigeVote, trouverReforme } from './reformes.js';
import { intentions as intentionsCourantes, FAMILLES, THEMES } from './opinion.js';
import { projectionPresidentielle, projectionPresidentielleEtatsUnis } from './objectifs.js';
import { borner } from '../model/outils.js';
import { variationsParlantes } from './concret.js';
import { congresElu, dateEnLettres, libellePeriodePartie, dureeTrimestres } from './calendrier.js';
import { decalagePresse, adversairePresidentielle, campDe, CAMP_DEFAUT, partiPresident, partiAdverse } from './camps.js';
import { DOSSIERS_G7 } from '../data/g7.js';

/** Attitude de départ d'un titre envers l'exécutif, selon la coalition (France) ou le parti (États-Unis) au pouvoir. */
function departMedia(e, m) {
  if (e.pays === 'etatsUnis' && partiPresident(e).id === 'DEM') return m.departDEM ?? m.depart ?? 0;
  const d = decalagePresse(e)[m.archetype] ?? 0;
  return d ? borner((m.depart ?? 0) + d, -1, 1) : (m.depart ?? 0);
}

/** Vrai si le trimestre simulé t appartient au tour qui commençait au trimestre `debut` (un tour semestriel en couvre deux). */
const duTour = (t, debut, e) => t >= debut && t < Math.max(debut + 1, e.tour);
/** Instantané du début du tour (état avant le tour), à défaut l'avant-dernier trimestre. */
const debutDuTour = (red) => red.etat?.historique?.at(-1) ?? red.e.historique.at(-2);
/** Durée couverte par le tour qui s'achève : « 6 mois » en rythme semestriel, « 3 mois » pour un tour d'un trimestre. */
const dureeDuTour = (red) => dureeTrimestres(Math.max(1, red.e.tour - (red.etat?.tour ?? red.e.tour - 1)));

/** Éditions complètes gardées dans la sauvegarde ; les Unes sont toutes gardées (format compact). */
export const ARCHIVES_PRESSE = 8;
const UNES_MAX = 200;
const BREVES_MAX = 6;

export const RUBRIQUES_PRESSE = {
  politique: { nom: 'Politique', icone: '🏛️' },
  economie: { nom: 'Économie', icone: '📈' },
  monde: { nom: 'Monde', icone: '🌍' },
  elections: { nom: 'Élections', icone: '🗳️' },
  sondages: { nom: 'Sondages', icone: '📊' },
  societe: { nom: 'Société', icone: '👥' },
};

/** Tons d'un regard envers l'action de l'exécutif ; « info » : sans jugement sur l'exécutif. */
export const TONS = {
  eloge: { nom: 'Enthousiaste', valeur: 1 },
  favorable: { nom: 'Favorable', valeur: 0.5 },
  mitige: { nom: 'Mitigé', valeur: 0 },
  critique: { nom: 'Critique', valeur: -0.5 },
  charge: { nom: 'Très hostile', valeur: -1 },
  info: { nom: 'Information', valeur: null },
};

/** Ton correspondant à une position de −1 (hostile) à +1 (favorable). */
export function tonDe(s) {
  return s >= 0.45 ? 'eloge' : s >= 0.15 ? 'favorable' : s > -0.15 ? 'mitige' : s > -0.45 ? 'critique' : 'charge';
}

// ---------------------------------------------------------------------------
// Médias (fictifs)
// ---------------------------------------------------------------------------

/**
 * Archétypes : positions sur les axes politiques (−1 à +1, mêmes axes que les
 * partis et les réformes), poids de l'accueil populaire (chocs sur les
 * groupes), de la confiance des marchés et de groupes suivis de près.
 */
export const ARCHETYPES = {
  reference: {
    nom: 'Quotidien de référence',
    axes: { social: 0.5, fiscal: 0.4, retraites: -0.1, travail: 0, ecologie: 0.7, europe: 0.9, marche: 0.2, securite: 0, rigueur: 0.3, souverainete: -0.1 },
    poids: { axes: 0.9, opinion: 0.3, marches: 0.3 },
    focus: ['croissanceA', 'chomage', 'inflation', 'deficit'],
  },
  economique: {
    nom: 'Presse économique',
    axes: { social: -0.4, fiscal: -0.8, retraites: 0.8, travail: 0.8, ecologie: 0, europe: 0.7, marche: 1, securite: 0.2, rigueur: 0.9, souverainete: 0 },
    poids: { axes: 0.9, opinion: 0, marches: 0.8 },
    focus: ['deficit', 'dette', 'taux10', 'spread', 'croissanceA'],
  },
  gauche: {
    nom: 'Presse de gauche',
    axes: { social: 1, fiscal: 1, retraites: -1, travail: -0.8, ecologie: 0.6, europe: -0.2, marche: -1, securite: -0.4, rigueur: -0.8, souverainete: 0.3 },
    poids: { axes: 0.9, opinion: 0.2, marches: -0.2 },
    focus: ['chomage', 'inflation'],
  },
  droite: {
    nom: 'Presse de droite',
    axes: { social: -0.3, fiscal: -0.7, retraites: 0.3, travail: 0.5, ecologie: -0.6, europe: -0.8, marche: 0.4, securite: 1, rigueur: 0.5, souverainete: 0.9 },
    poids: { axes: 0.9, opinion: 0.2, marches: 0.1 },
    focus: ['deficit', 'dette', 'chomage', 'inflation'],
  },
  populaire: {
    nom: 'Média populaire',
    axes: { social: 0.3, fiscal: -0.3, retraites: -0.5, travail: 0, ecologie: -0.2, europe: -0.2, marche: 0, securite: 0.6, rigueur: 0, souverainete: 0.3 },
    poids: { axes: 0.35, opinion: 1, marches: 0 },
    focus: ['inflation', 'chomage'],
  },
  regional: {
    nom: 'Presse régionale',
    axes: { social: 0.4, fiscal: 0, retraites: -0.3, travail: 0.1, ecologie: 0, europe: 0.2, marche: 0, securite: 0.4, rigueur: 0.2, souverainete: 0.4 },
    poids: { axes: 0.6, opinion: 0.3, marches: 0, groupes: 0.6 },
    groupes: ['agriculteurs', 'retraites'],
    focus: ['inflation', 'chomage'],
  },
  international: {
    nom: 'Presse financière internationale',
    axes: { social: -0.3, fiscal: -0.4, retraites: 0.8, travail: 0.7, ecologie: 0.1, europe: 0.6, marche: 0.9, securite: 0, rigueur: 1, souverainete: -0.5 },
    poids: { axes: 0.8, opinion: 0, marches: 1.2 },
    focus: ['taux10', 'spread', 'dette', 'deficit'],
  },
};

const BOND = { id: 'bond', nom: 'The Bond Observer', archetype: 'international', support: 'Presse financière internationale', ligne: 'Le regard des investisseurs : dette, déficit, notation, réformes structurelles.' };

/**
 * Titres fictifs par pays. « depart » : attitude de départ envers l'exécutif
 * (−1 hostile, +1 favorable), hypothèse de jeu ; « departDEM » : envers un
 * président démocrate (États-Unis). « attente » : ce que le titre
 * attend de vous en début de mandat.
 */
export const MEDIAS = {
  france: [
    { id: 'meridien', nom: 'Le Méridien', archetype: 'reference', support: 'Quotidien du soir', ligne: 'Centre gauche et pro-européen : le journal de référence, attentif au climat, à l\'Europe et à la cohésion sociale.', depart: 0, attente: 'tenir les engagements européens et climatiques sans sacrifier la cohésion sociale' },
    { id: 'indice', nom: 'L\'Indice', archetype: 'economique', support: 'Quotidien économique', ligne: 'Libéral : compétitivité, baisse des dépenses et des prélèvements, confiance des marchés.', depart: 0.15, attente: 'réduire le déficit par la dépense, sans alourdir les impôts des entreprises' },
    { id: 'tocsin', nom: 'Le Tocsin', archetype: 'gauche', support: 'Quotidien', ligne: 'Gauche de rupture : salaires, services publics, taxation des plus riches.', depart: -0.5, attente: 'augmenter les salaires, défendre les services publics et faire contribuer les plus riches' },
    { id: 'rempart', nom: 'Le Rempart', archetype: 'droite', support: 'Hebdomadaire', ligne: 'Droite conservatrice et souverainiste : sécurité, frontières, baisse des impôts, méfiance envers Bruxelles.', depart: -0.45, attente: 'rétablir l\'ordre, maîtriser l\'immigration et baisser les impôts' },
    { id: 'encontinu', nom: 'En Continu', archetype: 'populaire', support: 'Chaîne d\'information en continu', ligne: 'Pas de ligne politique affichée : l\'actualité à chaud, les sondages, les polémiques et l\'humeur du public.', depart: -0.15, attente: 'des résultats visibles, et vite' },
    { id: 'clocher', nom: 'Le Clocher', archetype: 'regional', support: 'Quotidien régional', ligne: 'Proximité : agriculteurs, retraités, commerces, services publics locaux, prix du carburant.', depart: -0.1, attente: 'ne pas oublier les campagnes, les retraités et les agriculteurs' },
    { ...BOND, depart: -0.05, attente: 'rassurer les créanciers avec une trajectoire de déficit crédible' },
  ],
  allemagne: [
    { id: 'lotse', nom: 'Der Lotse', archetype: 'reference', support: 'Quotidien de référence', ligne: 'Centre gauche et européen : climat, État de droit, cohésion sociale.', depart: -0.05, attente: 'moderniser le pays et tenir le cap climatique sans fracturer la coalition' },
    { id: 'kassenwart', nom: 'Der Kassenwart', archetype: 'economique', support: 'Quotidien économique', ligne: 'Orthodoxie budgétaire et économie de marché : frein à l\'endettement, compétitivité de l\'industrie.', depart: 0.15, attente: 'respecter le frein à l\'endettement et relancer l\'industrie' },
    { id: 'weckruf', nom: 'Der Weckruf', archetype: 'gauche', support: 'Quotidien', ligne: 'Gauche sociale et écologiste : loyers, salaires, retraites, transition juste.', depart: -0.45, attente: 'protéger les retraites et les loyers, investir dans les services publics' },
    { id: 'standpunkt', nom: 'Der Standpunkt', archetype: 'droite', support: 'Hebdomadaire', ligne: 'Droite nationale-conservatrice : immigration, sécurité, baisse des impôts, méfiance envers l\'Union européenne.', depart: -0.4, attente: 'réduire l\'immigration et alléger les impôts des classes moyennes' },
    { id: 'schlagzeile', nom: 'Die Schlagzeile', archetype: 'populaire', support: 'Quotidien populaire', ligne: 'Tabloïd : titres chocs, faits divers, porte-monnaie des ménages et humeur du public.', depart: -0.15, attente: 'faire baisser les prix de l\'énergie, tout de suite' },
    { id: 'provinz', nom: 'Die Provinzzeitung', archetype: 'regional', support: 'Quotidien régional', ligne: 'Proximité : petites villes, agriculteurs, retraités, artisanat, services publics locaux.', depart: -0.05, attente: 'penser aux petites villes et aux campagnes' },
    { ...BOND, depart: 0.15, attente: 'garder la meilleure note du monde et investir sans dérapage' },
  ],
  etatsUnis: [
    { id: 'compass', nom: 'The Evening Compass', archetype: 'reference', support: 'Quotidien de référence', ligne: 'Libéral au sens américain (centre gauche) : institutions, climat, alliances internationales.', depart: -0.45, departDEM: 0.25, attente: 'respecter les institutions et les alliés' },
    { id: 'wallmain', nom: 'Wall & Main', archetype: 'economique', support: 'Quotidien économique', ligne: 'Pro-marché et libre-échangiste : baisse des impôts, déréglementation, méfiance envers les droits de douane.', axes: { ...ARCHETYPES.economique.axes, souverainete: -0.6 }, depart: 0, departDEM: -0.25, attente: 'baisser les impôts sans creuser le déficit, et renoncer aux droits de douane' },
    { id: 'picket', nom: 'The Picket Line', archetype: 'gauche', support: 'Site d\'information progressiste', ligne: 'Gauche progressiste : salaires, syndicats, santé pour tous, taxation des milliardaires.', depart: -0.6, departDEM: 0.2, attente: 'relever le salaire minimum et protéger l\'assurance santé' },
    { id: 'liberty', nom: 'Liberty Network', archetype: 'droite', support: 'Chaîne câblée d\'information', ligne: 'Conservatrice et nationaliste : frontières, baisse des impôts, protectionnisme, défiance envers Washington.', axes: { ...ARCHETYPES.droite.axes, fiscal: -1, rigueur: 0.2, ecologie: -0.9 }, depart: 0.55, departDEM: -0.65, attente: 'sécuriser la frontière et baisser les impôts' },
    { id: 'breaking', nom: 'Breaking Now', archetype: 'populaire', support: 'Chaîne d\'information en continu', ligne: 'L\'info en direct : sondages, polémiques, émotions du public.', depart: -0.05, departDEM: -0.05, attente: 'faire baisser le prix de l\'essence et des courses' },
    { id: 'heartland', nom: 'Heartland Gazette', archetype: 'regional', support: 'Quotidien régional (Midwest)', ligne: 'Petites villes et fermes du Midwest : prix agricoles, usines, retraites, services locaux.', depart: 0.1, departDEM: -0.15, attente: 'défendre les agriculteurs face aux représailles commerciales' },
    { ...BOND, depart: -0.2, attente: 'stabiliser la dette fédérale et respecter l\'indépendance de la Fed' },
  ],
};

export function mediasDuPays(pays) {
  return MEDIAS[pays] ?? MEDIAS.france;
}

const axesMedia = (m) => m.axes ?? ARCHETYPES[m.archetype].axes;

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------

const fini = (x) => typeof x === 'number' && Number.isFinite(x);
/** Nombre au format français (virgule décimale, signe moins typographique). */
export function nombrePresse(x, d = 1) {
  if (!fini(x)) return '—';
  const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x;
  return v.toFixed(d).replace('.', ',').replace('-', '−');
}
const majuscule = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const point = (s) => (/[.!?…»]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
/** Coupe un texte long à la fin d'un mot. */
function couper(s, n = 240) {
  if (!s || s.length <= n) return s;
  const c = s.slice(0, n);
  return `${c.slice(0, Math.max(c.lastIndexOf(' '), n - 30)).replace(/[,;:\s]+$/, '')}…`;
}
const choisir = (alea, liste) => liste[Math.min(liste.length - 1, Math.floor(alea.uniforme() * liste.length))];
function remplir(modele, ctx) {
  return modele.replace(/\{(\w+)\}/g, (_, k) => (ctx[k] ?? `{${k}}`));
}

const PAYS = {
  france: { pays: 'la France', Pays: 'La France', duPays: 'de la France', habitants: 'Français', parlement: 'l\'Assemblée', leParlement: 'le Parlement', duParlement: 'du Parlement', capitale: 'Paris' },
  allemagne: { pays: 'l\'Allemagne', Pays: 'L\'Allemagne', duPays: 'de l\'Allemagne', habitants: 'Allemands', parlement: 'le Bundestag', leParlement: 'le Bundestag', duParlement: 'du Bundestag', capitale: 'Berlin' },
  etatsUnis: { pays: 'les États-Unis', Pays: 'Les États-Unis', duPays: 'des États-Unis', habitants: 'Américains', parlement: 'le Congrès', leParlement: 'le Congrès', duParlement: 'du Congrès', capitale: 'Washington' },
};

/** Mots du pays pour les modèles de titres. */
function contexte(e) {
  const p = PAYS[e.pays] ?? PAYS.france;
  const executif = e.pays === 'etatsUnis' ? 'la Maison-Blanche' : e.pays === 'allemagne' ? 'la Chancellerie' : e.role === 'president' ? 'l\'Élysée' : 'Matignon';
  const banque = e.statique?.banqueCentrale === 'fed' ? 'la Fed' : 'la BCE';
  return { ...p, executif, Executif: majuscule(executif), banque, Banque: majuscule(banque), zoneEuro: e.statique?.zoneEuro !== false };
}

const NOMS_GROUPES = { jeunes: 'les jeunes', salaries: 'les salariés', fonctionnaires: 'les fonctionnaires', entrepreneurs: 'les entrepreneurs', agriculteurs: 'les agriculteurs', retraites: 'les retraités' };

// ---------------------------------------------------------------------------
// Position d'un média sur une réforme
// ---------------------------------------------------------------------------

function reactionReforme(e, def, option) {
  try { return def.reaction?.(e, option) ?? {}; } catch { return {}; }
}

/**
 * Position d'un média sur une réforme, de −1 (très hostile) à +1 (enthousiaste) :
 * proximité de sa ligne éditoriale avec les axes de la réforme, accueil
 * populaire (chocs sur les groupes sociaux, pondérés par leur poids électoral),
 * effet sur la confiance des marchés et, pour la presse régionale, sort des
 * agriculteurs et des retraités.
 */
export function positionMedia(e, media, id, option) {
  const def = trouverReforme(id, e.pays);
  if (!def) return 0;
  const a = ARCHETYPES[media.archetype];
  const axes = { ...(def.axes ?? {}), ...(def.axesParOption?.[option] ?? {}) };
  const am = axesMedia(media);
  let sAxes = 0;
  for (const [k, v] of Object.entries(axes)) sAxes += v * (am[k] ?? 0);
  const r = reactionReforme(e, def, option);
  let sOpinion = 0;
  for (const [g, d] of Object.entries(e.statique?.groupes ?? {})) sOpinion += (d.poids ?? 0) * ((r.chocs?.[g] ?? 0) + (r.opinion?.[g] ?? 0));
  let sGroupes = 0;
  for (const g of a.groupes ?? []) sGroupes += (r.chocs?.[g] ?? 0) + (r.opinion?.[g] ?? 0);
  const p = a.poids;
  return borner(p.axes * sAxes + p.opinion * sOpinion / 6 + p.marches * 2.5 * (r.credibilite ?? 0) + (p.groupes ?? 0) * sGroupes / 10, -1, 1);
}

/** Argument d'un regard : « pour » ou « contre » de la fiche, à défaut tiré de la réaction des groupes. */
function argumentReforme(e, def, option, s, alea, archetype) {
  const pour = def.pour ?? [], contre = def.contre ?? [];
  if (s >= 0.15 && pour.length) return point(choisir(alea, pour));
  if (s <= -0.15 && contre.length) return point(choisir(alea, contre));
  if (s > -0.15 && s < 0.15 && pour.length && contre.length) return `Pour : ${point(choisir(alea, pour))} Contre : ${point(choisir(alea, contre))}`;
  return argumentDeRepli(reactionReforme(e, def, option), s, archetype);
}

/** Argument tiré de la réaction des groupes et des marchés, dans la voix de chaque archétype. */
function argumentDeRepli(r, s, archetype) {
  const chocs = Object.entries(r.chocs ?? {}).filter(([g]) => NOMS_GROUPES[g]).sort((x, y) => x[1] - y[1]);
  const cred = r.credibilite ?? 0;
  const gagnant = chocs.at(-1)?.[1] > 0 ? NOMS_GROUPES[chocs.at(-1)[0]] : null;
  const perdant = chocs[0]?.[1] < 0 ? NOMS_GROUPES[chocs[0][0]] : null;
  if (s >= 0.15) {
    if (archetype === 'economique') return cred > 0 ? 'Un signal de sérieux budgétaire, enfin.' : 'Une bouffée d\'air pour ceux qui produisent.';
    if (archetype === 'international') return cred > 0 ? 'Un signal de sérieux pour les créanciers.' : 'Une réforme de structure bienvenue.';
    if (archetype === 'droite') return cred > 0 ? 'L\'État commence à tenir ses comptes.' : 'Une mesure de bon sens pour ceux qui travaillent.';
    if (!gagnant) return 'Une mesure qui va dans le bon sens.';
    if (archetype === 'gauche') return `Enfin un geste pour ${gagnant}.`;
    if (archetype === 'populaire') return `${majuscule(gagnant)} applaudissent.`;
    if (archetype === 'regional') return `Bonne nouvelle pour ${gagnant} de nos territoires.`;
    return `Une mesure attendue par ${gagnant}.`;
  }
  if (s <= -0.15) {
    if (archetype === 'economique') return cred < 0 ? 'Un coût de plus pour des finances publiques à la dérive.' : 'Un mauvais signal pour l\'activité et l\'emploi.';
    if (archetype === 'international') return cred < 0 ? 'Les créanciers s\'interrogent sur le financement.' : 'Les investisseurs restent sceptiques.';
    if (archetype === 'droite') return cred < 0 ? 'Encore une dépense que paiera le contribuable.' : 'Une mesure de plus, et toujours pas de cap.';
    if (!perdant) return cred < 0 ? 'Une mesure coûteuse pour des finances publiques déjà fragiles.' : 'Un effet incertain, pour un coût bien réel.';
    if (archetype === 'gauche') return `Ce sont encore ${perdant} qui paient.`;
    if (archetype === 'populaire') return `Sur le terrain, ${perdant} ne décolèrent pas.`;
    if (archetype === 'regional') return `Dans nos territoires, ${perdant} s'inquiètent.`;
    return `${majuscule(perdant)} en paieront le prix, pour un gain incertain.`;
  }
  return 'Des effets à juger sur pièces.';
}

// ---------------------------------------------------------------------------
// Modèles de titres
// ---------------------------------------------------------------------------

/** Titres des regards sur une réforme, par archétype et par ton. */
const TITRES_REFORME = {
  reference: {
    eloge: ['Un choix courageux', 'La bonne réforme, au bon moment', '{Executif} prend ses responsabilités'],
    favorable: ['Un pas dans la bonne direction', 'Une réforme utile, à confirmer', 'Un pari raisonnable'],
    mitige: ['Des intentions louables, des zones d\'ombre', 'Un pari risqué', 'La réforme qui divise'],
    critique: ['Une erreur de méthode', 'Le mauvais calendrier', 'Une réforme mal calibrée'],
    charge: ['Une faute politique', '{Executif} fait fausse route', 'Un contresens'],
  },
  economique: {
    eloge: ['Enfin une réforme qui libère l\'économie', 'Le signal que les entreprises attendaient', 'Le courage de réformer'],
    favorable: ['Bon pour la compétitivité', 'Un premier pas, il faudra aller plus loin', 'Les milieux d\'affaires saluent un geste'],
    mitige: ['Le compte n\'y est pas encore', 'Les entreprises attendent les décrets', 'Des intentions, peu de chiffres'],
    critique: ['Un mauvais signal pour l\'investissement', 'La facture s\'alourdit pour les entreprises', 'Encore une dépense mal financée'],
    charge: ['Le coup de massue', 'L\'économie {duPays} n\'avait pas besoin de ça', 'Le risque d\'une fuite des capitaux'],
  },
  gauche: {
    eloge: ['Une victoire sociale', 'La rue a été entendue', 'Enfin une mesure de justice'],
    favorable: ['Un geste, il faudra aller plus loin', 'Une brèche dans le dogme libéral', 'Un premier pas, sous surveillance'],
    mitige: ['Des miettes ?', 'L\'arbre qui cache la forêt', 'Beaucoup de bruit, peu de justice'],
    critique: ['Toujours les mêmes qui paient', 'Un cadeau de plus aux puissants', 'Le social sacrifié'],
    charge: ['La casse sociale continue', 'Une déclaration de guerre aux salariés', 'La colère gronde'],
  },
  droite: {
    eloge: ['Enfin du bon sens', '{Executif} reprend la main', 'Une réforme d\'ordre et de responsabilité'],
    favorable: ['Dans le bon sens, mais trop timide', 'Un virage bienvenu', 'Une mesure de bon sens'],
    mitige: ['Beaucoup de communication, peu d\'effets', 'Le flou, encore', 'Une demi-mesure'],
    critique: ['Le contribuable paiera', 'Encore une usine à gaz', '{Executif} cède à la facilité'],
    charge: ['Un renoncement de plus', 'Les {habitants} trahis', 'La faute'],
  },
  populaire: {
    eloge: ['Les {habitants} disent oui', 'Le coup gagnant de {executif} ?', 'Une mesure qui plaît'],
    favorable: ['Ce qui va changer pour vous', 'Plutôt bien accueillie', 'Premières réactions positives'],
    mitige: ['Le pays partagé', 'Vrai progrès ou coup de com\' ?', 'On vous explique tout'],
    critique: ['La grogne monte', 'Le malaise', 'Les réseaux sociaux s\'enflamment'],
    charge: ['La colère explose', 'La fronde', 'Tollé général'],
  },
  regional: {
    eloge: ['Une bonne nouvelle pour nos territoires', 'Dans nos campagnes, on applaudit', 'Enfin, on pense à nous'],
    favorable: ['Ce que ça change près de chez vous', 'Accueil plutôt favorable dans nos villages', 'Les élus locaux saluent un geste'],
    mitige: ['Les élus locaux restent prudents', 'À {capitale}, on décide ; ici, on attend de voir', 'Les maires s\'interrogent'],
    critique: ['Les territoires oubliés, encore', 'Inquiétude dans nos villages', 'Les élus locaux montent au créneau'],
    charge: ['La colère des campagnes', '{capitale} décide, les territoires paient', 'Les territoires sacrifiés'],
  },
  international: {
    eloge: ['Les investisseurs applaudissent', '{Pays} retrouve du crédit', 'Une réforme qui rassure les créanciers'],
    favorable: ['Un signal positif pour les créanciers', 'Vu des marchés, la bonne direction', 'Les investisseurs prennent note'],
    mitige: ['Les marchés attendent de voir', 'Un effet incertain sur la dette', 'Les agences de notation restent prudentes'],
    critique: ['Les investisseurs froncent les sourcils', 'Inquiétude pour les comptes publics', 'La prime de risque guette'],
    charge: ['Les marchés s\'alarment', 'Un pas de plus vers une dégradation', '{Pays} joue avec le feu'],
  },
};

/** Posture d'un média envers l'exécutif, selon son attitude du moment. */
const posture = (t) => (t >= 0.15 ? 'ami' : t <= -0.15 ? 'hostile' : 'neutre');

// Certains angles n'ont de sens que pour une famille de titres : on les réserve (3e élément).
const GAUCHE_POP = ['gauche', 'populaire', 'regional'];
const ORTHODOXES = ['economique', 'international', 'droite', 'reference'];

/** Regards « selon la posture » (élections, budget, sondages, notation, crises) : [titre, ton, archétypes ?]. */
const TITRES_POSTURE = {
  election_victoire: { ami: [['Une victoire méritée', 'eloge'], ['Le cap validé par les électeurs', 'favorable']], neutre: [['Un sursis pour {executif}', 'favorable'], ['Une victoire qui oblige', 'favorable']], hostile: [['Une victoire par défaut', 'critique'], ['Un répit qui ne règle rien', 'critique']] },
  election_resiste: { ami: [['Un scrutin encourageant', 'favorable'], ['Une assise qui tient', 'favorable']], neutre: [['Un résultat honorable', 'favorable'], ['Une résistance, pas un élan', 'mitige']], hostile: [['Un répit qui ne règle rien', 'critique'], ['On ne gagne pas en résistant', 'critique']] },
  election_defaite: { ami: [['Un avertissement à entendre', 'mitige'], ['Une défaite, pas une déroute', 'mitige']], neutre: [['Un désaveu dans les urnes', 'critique'], ['Le message des urnes', 'critique']], hostile: [['Le pays a dit stop', 'charge'], ['Le vent tourne', 'charge']] },
  election_neutre: { ami: [['Pas de quoi changer de cap', 'favorable'], ['Rien n\'est perdu', 'mitige']], neutre: [['Un scrutin à méditer', 'mitige'], ['Le paysage se recompose', 'mitige']], hostile: [['L\'abstention, premier parti', 'critique'], ['Le divorce avec les électeurs', 'critique']] },
  congres_adverse: { ami: [['Le président garde la main', 'favorable'], ['Place à la négociation', 'mitige']], neutre: [['Washington coupé en deux', 'mitige'], ['Rien ne passera sans compromis', 'mitige']], hostile: [['La fin du pouvoir sans partage', 'critique'], ['Le Congrès reprend la main', 'critique']] },
  alternance: { ami: [['Une page se tourne', 'favorable'], ['L\'heure du changement', 'favorable']], neutre: [['Cent jours pour convaincre', 'mitige'], ['Tout reste à prouver', 'mitige']], hostile: [['Une victoire qui divise le pays', 'critique'], ['Les contre-pouvoirs en première ligne', 'critique']] },
  budget_493: { ami: [['L\'essentiel : le pays a un budget', 'favorable'], ['La stabilité d\'abord', 'favorable'], ['Un budget, enfin', 'favorable'], ['La continuité de l\'État assurée', 'favorable']], neutre: [['Un budget adopté, une majorité introuvable', 'mitige'], ['Un budget sans vote', 'mitige'], ['Le 49.3, faute de mieux', 'mitige'], ['Une adoption sans majorité', 'mitige'], ['L\'Assemblée contournée, une fois de plus', 'mitige']], hostile: [['Un passage en force', 'charge'], ['Un déni de démocratie', 'charge'], ['Le Parlement bâillonné', 'charge'], ['Le 49.3 comme méthode', 'charge'], ['Gouverner sans majorité', 'charge']] },
  budget_provisoire: { ami: [['L\'essentiel : l\'État reste ouvert', 'favorable'], ['Une loi pour laisser le temps de négocier', 'favorable']], neutre: [['Un sursis, pas un budget', 'mitige'], ['Le vrai débat est remis à plus tard', 'mitige']], hostile: [['Gouverner au jour le jour', 'critique'], ['Rien n\'est réglé', 'critique'], ['Des crédits gelés, faute de choix', 'critique']] },
  budget_adopte: { ami: [['Un budget responsable', 'favorable'], ['Le pays tient son cap', 'favorable']], neutre: [['Un compromis qui tient', 'mitige'], ['Un budget de compromis', 'mitige']], hostile: [['Un budget sans souffle', 'critique'], ['Rien pour le pouvoir d\'achat', 'critique', GAUCHE_POP], ['Toujours pas d\'économies sérieuses', 'critique', ORTHODOXES], ['Un budget de renoncements', 'critique']] },
  budget_rejete: { ami: [['Une crise dont le pays se serait passé', 'mitige'], ['L\'irresponsabilité des oppositions', 'mitige']], neutre: [['Le pays sans budget', 'critique'], ['L\'impasse', 'critique']], hostile: [['Le désaveu', 'charge'], ['Une majorité introuvable', 'critique']] },
  budget_censure: { ami: [['Un gâchis politique', 'mitige'], ['Le saut dans l\'inconnu', 'mitige']], neutre: [['Le gouvernement tombe', 'critique'], ['La crise politique', 'critique']], hostile: [['La sanction', 'charge'], ['La fin d\'un gouvernement', 'charge']] },
  loi_fiscale_votee: { ami: [['Promesse tenue', 'favorable'], ['Un compromis utile au pays', 'favorable']], neutre: [['Qui gagne, qui paie', 'mitige'], ['Une loi fiscale, et après ?', 'mitige']], hostile: [['L\'addition viendra plus tard', 'critique'], ['Une loi pour quelques-uns', 'critique']] },
  loi_fiscale_rejetee: { ami: [['Une occasion manquée', 'mitige'], ['Le Congrès dit non, le problème reste', 'mitige']], neutre: [['Une loi sans majorité', 'critique'], ['Le mur du Congrès', 'critique']], hostile: [['Le Congrès a fait son travail', 'critique'], ['Un camouflet', 'charge']] },
  sondage_hausse: { ami: [['{Executif} reprend des couleurs', 'favorable'], ['Les efforts commencent à payer', 'favorable'], ['L\'opinion se remet à écouter', 'favorable']], neutre: [['Une embellie dans les sondages', 'favorable'], ['Un frémissement dans l\'opinion', 'favorable'], ['Une éclaircie à confirmer', 'favorable']], hostile: [['Une embellie sans lendemain', 'critique'], ['Un sursaut en trompe-l\'œil', 'critique'], ['Un rebond qui ne trompe personne', 'critique']] },
  sondage_baisse: { ami: [['Un trou d\'air passager ?', 'mitige'], ['Le prix des réformes', 'mitige'], ['Le temps des réformes n\'est pas celui des sondages', 'mitige']], neutre: [['La popularité s\'effrite', 'critique'], ['L\'opinion décroche', 'critique'], ['La défiance gagne du terrain', 'critique']], hostile: [['La chute', 'charge'], ['Le désamour', 'charge'], ['Le divorce', 'charge']] },
  sondage_stable: { ami: [['La confiance tient', 'favorable'], ['Un socle solide', 'favorable'], ['Le socle résiste', 'favorable'], ['Pas de décrochage', 'favorable']], neutre: [['L\'opinion attend des résultats', 'mitige'], ['L\'opinion reste sur sa réserve', 'mitige'], ['Une opinion figée', 'mitige'], ['Le statu quo dans l\'opinion', 'mitige']], hostile: [['L\'impopularité s\'installe', 'critique'], ['Le pays ne suit pas', 'critique'], ['Le plafond de verre', 'critique'], ['Toujours pas d\'état de grâce', 'critique'], ['Un pouvoir qui ne convainc pas', 'critique']] },
  notation_degradation: { ami: [['Une sanction excessive', 'mitige'], ['Un coup dur, pas un drame', 'mitige'], ['Une décision sévère', 'mitige'], ['Une note, pas une fatalité', 'mitige'], ['Les agences regardent dans le rétroviseur', 'mitige']], neutre: [['Un avertissement à prendre au sérieux', 'critique'], ['La sanction des marchés', 'critique'], ['Une note de plus en moins', 'critique'], ['Le coût de la défiance', 'critique'], ['Ce que la dégradation va coûter', 'critique'], ['Une signature qui pâlit', 'critique'], ['Le triple A n\'est plus qu\'un souvenir', 'critique']], hostile: [['Le prix de l\'impéritie', 'charge'], ['Le déclassement', 'charge'], ['Une signature rétrogradée', 'charge'], ['Encore un cran de moins', 'charge'], ['La facture de l\'immobilisme', 'charge'], ['Le bulletin de la honte', 'charge'], ['Personne ne pourra dire qu\'il ne savait pas', 'charge']] },
  notation_relevement: { ami: [['La crédibilité retrouvée', 'eloge'], ['Le sérieux récompensé', 'eloge']], neutre: [['Un satisfecit bienvenu', 'favorable'], ['Une bonne nouvelle pour la dette', 'favorable']], hostile: [['Une bonne note qui ne change rien au quotidien', 'mitige', GAUCHE_POP], ['Les agences applaudissent, les ménages attendent', 'mitige', GAUCHE_POP], ['Un répit à ne pas gâcher', 'mitige', ORTHODOXES], ['Une bonne note, des réformes qui attendent', 'mitige', ORTHODOXES]] },
  notation_perspective_negative: { ami: [['Un simple avertissement', 'mitige'], ['Rien d\'irréversible', 'mitige'], ['Un signal à prendre au mot', 'mitige'], ['Six mois pour convaincre', 'mitige']], neutre: [['Sous surveillance', 'critique'], ['Un carton jaune', 'critique'], ['Sous la menace d\'une dégradation', 'critique'], ['Les agences perdent patience', 'critique'], ['Dernière sommation', 'critique']], hostile: [['La dégradation se prépare', 'charge'], ['Le compte à rebours', 'charge'], ['L\'épée de Damoclès', 'charge'], ['À un pas du déclassement', 'charge'], ['On ne pourra pas dire qu\'on n\'a pas été prévenus', 'charge']] },
  notation_perspective_positive: { ami: [['Les efforts paient', 'favorable'], ['La confiance revient', 'favorable']], neutre: [['L\'horizon s\'éclaircit', 'favorable'], ['Un signal encourageant', 'favorable']], hostile: [['Un satisfecit trompeur', 'mitige'], ['Des notes, pas des salaires', 'mitige', GAUCHE_POP], ['Le plus dur reste à faire', 'mitige', ORTHODOXES]] },
  crise: { ami: [['Une réponse à la hauteur', 'favorable'], ['Sang-froid', 'favorable'], ['L\'État tient la barre', 'favorable'], ['Une décision assumée', 'favorable'], ['Le calme dans la tempête', 'favorable'], ['Une réponse rapide', 'favorable']], neutre: [['Une réponse prudente', 'mitige'], ['Un choix sous contrainte', 'mitige'], ['Une décision attendue', 'mitige'], ['Un arbitrage délicat', 'mitige'], ['Gérer l\'urgence, penser la suite', 'mitige'], ['L\'exécutif avance à vue', 'mitige']], hostile: [['Trop peu, trop tard', 'critique'], ['L\'improvisation', 'critique'], ['Un pari risqué', 'critique'], ['Une réponse à contretemps', 'critique'], ['Des annonces, pas de plan', 'critique'], ['Le service minimum', 'critique'], ['On colmate', 'critique']] },
  communication: { ami: [['Le ton juste', 'favorable'], ['Un exercice réussi', 'favorable']], neutre: [['Un exercice de pédagogie', 'mitige'], ['Des mots, il faudra des actes', 'mitige']], hostile: [['Du vent', 'critique'], ['Opération séduction', 'critique']] },
  deplacement_chaleureux: { ami: [['Un bain de foule', 'eloge'], ['Le contact retrouvé', 'favorable'], ['Quand le pays dit merci', 'eloge']], neutre: [['Un accueil chaleureux', 'favorable'], ['Une visite réussie', 'favorable'], ['Une journée sans fausse note', 'favorable']], hostile: [['Des sourires, et après ?', 'mitige'], ['Une visite bien préparée', 'mitige'], ['Un public choisi ?', 'mitige']] },
  deplacement_poli: { ami: [['À l\'écoute du terrain', 'favorable'], ['Loin des dorures', 'favorable'], ['Le terrain plutôt que les plateaux', 'favorable'], ['Des réponses concrètes', 'favorable'], ['Au plus près des habitants', 'favorable']], neutre: [['Les habitants attendent la suite', 'mitige'], ['Poignées de main et questions', 'mitige'], ['Une visite, des attentes', 'mitige'], ['« On jugera sur pièces »', 'mitige'], ['Les élus locaux posent leurs conditions', 'mitige'], ['Ce que les habitants ont demandé', 'mitige']], hostile: [['Une visite, peu de réponses', 'critique'], ['Une journée de photos', 'critique'], ['Trois petits tours, et puis s\'en va', 'critique'], ['Le terrain comme décor', 'critique'], ['Des questions sans réponse', 'critique']] },
  deplacement_hostile: { ami: [['Le courage d\'y aller', 'mitige'], ['Un dialogue difficile, mais nécessaire', 'mitige'], ['Venir, malgré tout', 'mitige']], neutre: [['Un accueil au son des casseroles', 'critique'], ['La colère en face', 'critique'], ['Une visite sous tension', 'critique']], hostile: [['Chassé par les sifflets', 'charge'], ['Le pays réel a répondu', 'charge'], ['La visite de trop', 'charge']] },
  engagement_tenu: { ami: [['La parole tenue', 'eloge'], ['Dit sur place, fait ensuite', 'favorable']], neutre: [['Promesse tenue sur le terrain', 'favorable'], ['Les travaux ont suivi la visite', 'favorable']], hostile: [['Une promesse sur combien ?', 'mitige'], ['Il aura fallu insister', 'mitige']] },
  engagement_rompu: { ami: [['Le compte n\'y est pas', 'critique'], ['Une promesse trop vite faite', 'mitige']], neutre: [['Deux ans après, rien', 'critique'], ['La promesse oubliée', 'critique']], hostile: [['Ils étaient venus pour la photo', 'charge'], ['Le mépris des territoires', 'charge']] },
  decision_energie: { ami: [['Un choix d\'avenir', 'favorable'], ['Le bon cap énergétique', 'favorable']], neutre: [['Un pari sur l\'avenir', 'mitige'], ['Une décision qui engage pour des décennies', 'mitige']], hostile: [['Un choix idéologique', 'critique'], ['La facture viendra plus tard', 'critique']] },
  allocution_bilan: { ami: [['Le bilan comme argument', 'eloge'], ['Des résultats à faire valoir', 'favorable']], neutre: [['Un message appuyé sur des résultats', 'favorable'], ['Le bon sujet, au bon moment', 'favorable']], hostile: [['L\'autosatisfaction', 'critique'], ['Un satisfecit un peu rapide', 'mitige']] },
  allocution_decalage: { ami: [['Un exercice difficile', 'mitige'], ['Le courage d\'affronter le sujet', 'mitige']], neutre: [['Le décalage', 'critique'], ['Un discours qui bute sur les faits', 'critique']], hostile: [['Hors-sol', 'charge'], ['Le déni', 'charge']] },
  g7: { ami: [['Un succès diplomatique', 'favorable'], ['La voix du pays a porté', 'favorable']], neutre: [['La diplomatie des petits pas', 'mitige'], ['Des compromis, peu de percées', 'mitige']], hostile: [['Des sommets pour rien', 'critique'], ['Beaucoup de photos, peu de résultats', 'critique']] },
  comptes_respectes: { ami: [['La parole tenue', 'eloge'], ['Le cap est tenu', 'favorable'], ['Le sérieux paie', 'favorable']], neutre: [['Le cap budgétaire est tenu', 'favorable'], ['Un objectif atteint', 'favorable'], ['La trajectoire respectée', 'favorable']], hostile: [['Des comptes tenus, un pays à l\'os', 'critique', GAUCHE_POP], ['L\'austérité comptable', 'critique', GAUCHE_POP], ['Un effort encore timide', 'critique', ORTHODOXES], ['Le plus dur reste à faire', 'critique', ORTHODOXES]] },
  comptes_rates: { ami: [['Un écart à corriger vite', 'mitige'], ['Un dérapage sous contrôle ?', 'mitige'], ['Un retard à rattraper', 'mitige']], neutre: [['La trajectoire dérape', 'critique'], ['L\'objectif manqué', 'critique'], ['L\'objectif s\'éloigne', 'critique'], ['Les comptes ne suivent pas', 'critique']], hostile: [['La parole non tenue', 'charge'], ['Le dérapage', 'charge'], ['L\'aveu d\'échec', 'charge'], ['Des engagements envolés', 'charge']] },
  promesse_signee: { ami: [['Un cap clair', 'favorable'], ['La politique, c\'est promettre et tenir', 'favorable']], neutre: [['Des promesses, un calendrier', 'mitige'], ['{Executif} joue sa crédibilité', 'mitige']], hostile: [['Nous garderons la coupure', 'critique'], ['Encore des promesses', 'critique']] },
  promesse_tenue: { ami: [['La parole tenue', 'eloge'], ['Dit, et fait', 'eloge']], neutre: [['Une promesse tenue, le fait est assez rare pour être noté', 'favorable'], ['Contrat rempli', 'favorable']], hostile: [['Une promesse tenue, combien d\'autres oubliées ?', 'mitige'], ['La moindre des choses', 'mitige']] },
  promesse_trahie: { ami: [['Un revirement difficile à expliquer', 'critique'], ['Le prix du réel', 'mitige']], neutre: [['La promesse rompue', 'critique'], ['La parole publique abîmée', 'critique']], hostile: [['Le mensonge', 'charge'], ['On vous avait prévenus', 'charge']] },
  promesse_manquee: { ami: [['Un objectif trop ambitieux', 'mitige'], ['Le compte n\'y est pas, l\'effort si', 'mitige']], neutre: [['L\'objectif manqué', 'critique'], ['Loin du compte', 'critique']], hostile: [['Des promesses, des promesses', 'charge'], ['L\'échec', 'charge']] },
  promesse_abandonnee: { ami: [['Le courage de le dire', 'mitige'], ['Un renoncement assumé', 'mitige']], neutre: [['{Executif} fait marche arrière', 'critique'], ['Le renoncement', 'critique']], hostile: [['Ils n\'ont même pas essayé', 'charge'], ['La promesse n\'aura pas tenu longtemps', 'charge']] },
  fin_mandat: { ami: [['Un bilan solide', 'favorable'], ['Le pays a changé', 'favorable']], neutre: [['Un bilan contrasté', 'mitige'], ['L\'heure des comptes', 'mitige']], hostile: [['Un mandat pour rien', 'charge'], ['Des promesses non tenues', 'charge']] },
  fin_defaite: { ami: [['Un immense gâchis', 'mitige'], ['La fin d\'une ambition', 'mitige']], neutre: [['La chute', 'critique'], ['Un exécutif à terre', 'critique']], hostile: [['La sanction', 'charge'], ['La fin de l\'aventure', 'charge']] },
};

/** Cadrage d'une nouvelle économique : bonne nouvelle saluée ou nuancée, mauvaise nouvelle déplorée ou imputée à l'exécutif. */
const CADRAGES = {
  salue: { ton: 'favorable', titres: ['Le cap est le bon', 'La preuve par les chiffres', '{Executif} peut souffler'],
    familles: {
      finances: ['Les comptes se redressent', 'Le sérieux budgétaire paie', 'Les marchés reprennent confiance', 'Une trajectoire enfin tenue'],
      activite: ['L\'économie reprend des couleurs', 'La reprise se confirme', 'Les entreprises reprennent confiance', 'Le pays se remet en marche'],
      prix: ['Le pouvoir d\'achat respire', 'Les prix se calment enfin', 'Les ménages soufflent', 'La vie chère recule'],
    } },
  nuance: { ton: 'mitige', titres: ['Rien n\'est réglé', 'Une embellie en trompe-l\'œil ?', 'Le quotidien ne change pas'],
    familles: {
      finances: ['Une éclaircie fragile', 'Le plus dur reste à faire', 'Un répit, pas une victoire', 'Des économies, mais à quel prix ?'],
      activite: ['Une reprise qui ne profite pas à tous', 'Des chiffres flatteurs, une réalité contrastée', 'Une embellie à confirmer', 'Les territoires oubliés de la reprise'],
      prix: ['La hausse ralentit, les fins de mois restent dures', 'Une accalmie qui ne rattrape rien', 'Les salaires toujours à la traîne', 'Le rattrapage n\'est pas pour demain'],
    } },
  inquiet: { ton: 'mitige', titres: ['Un signal d\'alerte', 'Un trou d\'air à surveiller', 'L\'inquiétude monte'],
    familles: {
      finances: ['La facture s\'alourdit', 'Les marges de manœuvre fondent', 'Un coup de semonce', 'Le chantier des comptes s\'impose'],
      activite: ['L\'économie marque le pas', 'Le moteur tousse', 'Un ralentissement à prendre au sérieux', 'Les carnets de commandes se vident'],
      prix: ['Le pouvoir d\'achat sous pression', 'Un regain d\'inflation à surveiller', 'Les prix repartent : prudence', 'Le panier de courses s\'alourdit'],
    } },
  accuse: { ton: 'critique', titres: ['L\'échec de {executif}', 'Le bilan s\'assombrit', 'À qui la faute ?'],
    familles: {
      finances: ['La dérive des comptes', 'L\'impasse budgétaire', 'La dette, angle mort du pouvoir', 'Les comptes dans le rouge'],
      activite: ['La panne', 'Le pays décroche', 'Les promesses envolées', 'L\'activité en berne'],
      prix: ['Les ménages paient l\'addition', 'Le pouvoir d\'achat sacrifié', 'La vie chère s\'installe', 'L\'inflation, l\'autre échec'],
    } },
};

/** Angle de chaque archétype sur les grandes familles d'indicateurs. */
const ANGLES = {
  reference: { finances: 'Le journal rappelle que la trajectoire compte plus qu\'un chiffre isolé.', activite: 'Un indicateur à lire sur la durée, prévient l\'éditorialiste.', prix: '{Banque} surveille de près cette évolution.' },
  economique: { finances: 'Pour la rédaction, l\'effort doit porter sur la dépense publique, pas sur les impôts.', activite: 'Les chefs d\'entreprise réclament de la stabilité fiscale.', prix: 'La priorité reste la maîtrise des coûts de production.' },
  gauche: { finances: 'Le journal dénonce une obsession comptable payée par les services publics.', activite: 'Derrière les chiffres, la précarité progresse, souligne le journal.', prix: 'Les salaires ne suivent pas les prix, rappelle la rédaction.' },
  droite: { finances: 'Le contribuable paie toujours la note, déplore l\'hebdomadaire.', activite: 'Le travail doit mieux payer que l\'assistance, plaide la rédaction.', prix: 'Les classes moyennes sont les premières touchées.' },
  populaire: { finances: 'Sur le plateau, les invités s\'écharpent sur la dette.', activite: 'Reportage : des familles racontent leur recherche d\'emploi.', prix: 'Au supermarché, les clients comparent les étiquettes.' },
  regional: { finances: 'Les maires craignent pour les dotations des communes.', activite: 'Les petites entreprises du territoire restent prudentes.', prix: 'Dans les campagnes, le plein de carburant pèse lourd.' },
  international: { finances: 'Les investisseurs scrutent la trajectoire de la dette.', activite: 'Une croissance faible complique le désendettement.', prix: 'Les marchés anticipent la réaction de {banque}.' },
};

/** Indicateurs économiques suivis : seuil de variation notable (sur un trimestre), sens favorable, famille. */
const INDICATEURS = {
  croissanceA: { nom: 'La croissance sur un an', unite: '%', d: 1, seuil: 0.3, sens: 1, poids: 1, famille: 'activite', notion: 'croissance', hausse: 'La croissance accélère à {v} % sur un an', baisse: 'La croissance ralentit à {v} % sur un an',
    hausseEncore: ['La croissance accélère encore : {v} % sur un an', 'Croissance : nouvelle accélération, à {v} % sur un an'], baisseEncore: ['La croissance ralentit encore : {v} % sur un an', 'Croissance : le ralentissement se poursuit, à {v} % sur un an'] },
  chomage: { nom: 'Le taux de chômage', unite: '%', d: 1, seuil: 0.15, sens: -1, poids: 1.2, famille: 'activite', notion: 'chomage', hausse: 'Le chômage grimpe à {v} %', baisse: 'Le chômage recule à {v} %',
    hausseEncore: ['Le chômage poursuit sa hausse : {v} %', 'Chômage : nouvelle hausse, à {v} %'], baisseEncore: ['Le chômage recule encore : {v} %', 'Chômage : la décrue se poursuit, à {v} %'] },
  inflation: { nom: 'L\'inflation', unite: '%', d: 1, seuil: 0.3, sens: -1, poids: 0.8, famille: 'prix', notion: 'inflation', hausse: 'L\'inflation repart à {v} %', baisse: 'L\'inflation reflue à {v} %',
    hausseEncore: ['L\'inflation accélère encore : {v} %', 'Prix : la hausse s\'accélère, à {v} %'], baisseEncore: ['L\'inflation continue de refluer : {v} %', 'Prix : la détente se poursuit, à {v} %'] },
  deficit: { nom: 'Le déficit public', unite: '% du PIB', d: 1, seuil: 0.25, sens: -1, poids: 1, famille: 'finances', notion: 'deficit', hausse: 'Le déficit se creuse à {v} % du PIB', baisse: 'Le déficit se réduit à {v} % du PIB',
    hausseEncore: ['Le déficit se creuse encore : {v} % du PIB', 'Déficit : nouveau dérapage, à {v} % du PIB'], baisseEncore: ['Le déficit continue de se réduire : {v} % du PIB', 'Déficit : la décrue se poursuit, à {v} % du PIB'] },
  dette: { nom: 'La dette publique', unite: '% du PIB', d: 1, seuil: 1.2, sens: -1, poids: 0.6, famille: 'finances', notion: 'dette', hausse: 'La dette atteint {v} % du PIB', baisse: 'La dette reflue à {v} % du PIB',
    hausseEncore: ['La dette poursuit sa hausse : {v} % du PIB', 'Dette publique : la hausse continue, à {v} % du PIB'], baisseEncore: ['La dette continue de refluer : {v} % du PIB', 'Dette publique : la décrue se poursuit, à {v} % du PIB'] },
  taux10: { nom: 'Le taux d\'emprunt à 10 ans', unite: '%', d: 2, seuil: 0.15, sens: -1, poids: 0.8, famille: 'finances', notion: 'taux', hausse: 'L\'État emprunte plus cher : {v} % à 10 ans', baisse: 'Détente sur les taux : {v} % à 10 ans',
    hausseEncore: ['Les taux montent encore : {v} % à 10 ans', 'Emprunt d\'État : nouvelle hausse, à {v} % à 10 ans'], baisseEncore: ['Les taux continuent de baisser : {v} % à 10 ans', 'Emprunt d\'État : la détente se poursuit, à {v} % à 10 ans'] },
  spread: { nom: 'L\'écart de taux avec l\'Allemagne', unite: 'points de base', d: 0, seuil: 15, sens: -1, poids: 0.7, famille: 'finances', notion: 'spread', zoneEuroSeulement: true, hausse: 'L\'écart de taux avec l\'Allemagne grimpe à {v} points', baisse: 'L\'écart de taux avec l\'Allemagne se resserre à {v} points',
    hausseEncore: ['L\'écart de taux avec l\'Allemagne se creuse encore : {v} points', 'Prime de risque : nouvelle hausse face à l\'Allemagne, à {v} points'], baisseEncore: ['L\'écart de taux avec l\'Allemagne continue de se resserrer : {v} points', 'Prime de risque : la détente se poursuit, à {v} points'] },
};

// ---------------------------------------------------------------------------
// Construction d'une édition
// ---------------------------------------------------------------------------

/** Données d'une édition en cours de rédaction. */
function nouvelleRedaction(e, alea) {
  const medias = mediasDuPays(e.pays);
  const ton = (m) => e.presse?.tonalites?.[m.id] ?? departMedia(e, m);
  // Les deux éditions précédentes : les titres des médias qu'elles ont déjà utilisés sont évités
  const precedentes = (e.presse?.editions ?? []).slice(-2);
  const recents = new Set(precedentes.flatMap((ed) => (ed.sujets ?? []).flatMap((x) => (x.regards ?? []).map((r) => r.titre))));
  return { e, alea, ctx: contexte(e), medias, ton, sujets: [], positions: {}, titresPris: new Set(), mediasCrises: new Set(), precedente: precedentes.at(-1) ?? null, recents };
}

/** Forme d'un titre, chiffres mis à part : « La dette atteint # % du PIB ». */
const formeTitre = (t) => String(t ?? '').replace(/[−-]?\d+(?:[.,]\d+)?/g, '#');

/**
 * Titre d'un sujet qui revient d'une édition à l'autre : la formule suivante de la liste
 * si l'édition précédente a déjà employé l'une d'elles (les chiffres changent, pas les mots).
 */
function titreVarie(red, id, variantes) {
  const liste = variantes.filter(Boolean);
  const precedent = red.precedente?.sujets?.find((x) => x.id === id)?.titre;
  if (!precedent || liste.length < 2) return liste[0];
  const i = liste.findIndex((t) => formeTitre(remplir(t, red.ctx)) === formeTitre(precedent));
  return liste[(i + 1) % liste.length];
}

/** Choix au hasard en évitant, si possible, les titres des deux éditions précédentes. */
function choisirFrais(red, liste) {
  const frais = liste.filter((t) => !red.recents.has(remplir(t, red.ctx)) && !red.titresPris.has(t));
  return choisir(red.alea, frais.length ? frais : liste);
}

function regard(red, media, titre, ton, texte = null, position = null) {
  const valeur = position ?? TONS[ton]?.valeur ?? null;
  if (valeur !== null) (red.positions[media.id] ??= []).push(valeur);
  return { media: media.id, ton, titre: remplir(titre, red.ctx), ...(texte ? { texte: remplir(texte, red.ctx) } : {}) };
}

/** Regard « selon la posture » du média envers l'exécutif ; « deja » : titres déjà pris dans le sujet. */
function regardPosture(red, media, cle, texte = null, deja = null) {
  const toutes = TITRES_POSTURE[cle][posture(red.ton(media))];
  const adaptees = toutes.filter(([, , pour]) => !pour || pour.includes(media.archetype));
  const liste = adaptees.length ? adaptees : toutes;
  // Pas deux fois le même titre dans un article, et si possible ni dans toute l'édition ni dans les deux précédentes
  const inedits = liste.filter(([t]) => !deja?.has(t) && !red.titresPris.has(t));
  const neufs = inedits.filter(([t]) => !red.recents.has(remplir(t, red.ctx)));
  const libres = neufs.length ? neufs : inedits.length ? inedits : liste.filter(([t]) => !deja?.has(t));
  const [titre, ton] = choisir(red.alea, libres.length ? libres : liste);
  deja?.add(titre);
  red.titresPris.add(titre);
  return regard(red, media, titre, ton, texte);
}

/** Regards de plusieurs médias sur un même sujet, sans titre répété. */
function regardsPosture(red, medias, cle) {
  const deja = new Set();
  return medias.map((m) => regardPosture(red, m, cle, null, deja));
}

/** Médias triés du plus favorable au plus hostile envers l'exécutif. */
function parAttitude(red, liste = red.medias) {
  return [...liste].sort((a, b) => red.ton(b) - red.ton(a) || a.id.localeCompare(b.id));
}

/** Choix de trois médias contrastés : le plus favorable, le plus hostile et la chaîne populaire (ou le titre de référence). */
function troisContrastes(red) {
  const tries = parAttitude(red);
  const choix = [tries[0], tries.at(-1)];
  const troisieme = red.medias.find((m) => m.archetype === 'populaire' && !choix.includes(m)) ?? red.medias.find((m) => m.archetype === 'reference' && !choix.includes(m));
  if (troisieme) choix.push(troisieme);
  return choix;
}

function ajouter(red, sujet) {
  red.sujets.push({ ...sujet, titre: remplir(sujet.titre, red.ctx), chapo: sujet.chapo ? remplir(sujet.chapo, red.ctx) : null, regards: sujet.regards ?? [] });
}

/** Réformes du trimestre : adoptions (avec les regards de tous les titres), rejets et censures. */
function sujetsReformes(red, decisions) {
  const { e, ctx } = red;
  const r = e.resultatsTour ?? {};
  for (const res of r.reformes ?? []) {
    const def = trouverReforme(res.id, e.pays);
    if (!def) continue;
    const option = def.options.some((o) => o.id === res.option) ? res.option : def.options[0].id;
    const libelleOption = def.options.find((o) => o.id === option)?.nom;
    if (!res.erreur) {
      const positions = red.medias.map((m) => ({ m, s: borner(positionMedia(e, m, res.id, option) + red.alea.normale(0, 0.04), -1, 1) }));
      const regards = positions.map(({ m, s }) => {
        const ton = tonDe(s);
        return regard(red, m, choisir(red.alea, TITRES_REFORME[m.archetype][ton]), ton, argumentReforme(e, def, option, s, red.alea, m.archetype), s);
      });
      const fav = positions.filter((x) => x.s >= 0.15).length;
      const crit = positions.filter((x) => x.s <= -0.15).length;
      const voie = res.referendum
        ? `Adoptée par référendum (${nombrePresse(r.referendum?.oui ?? 50, 1)} % de oui)`
        : !exigeVote(e, def)
          ? `${{ france: `Par ${def.vehicule ?? 'décret'}`, allemagne: 'Par décision du gouvernement fédéral', etatsUnis: 'Par décret présidentiel' }[e.pays]}, sans vote ${ctx.duParlement}`
          : decisions?.procedureReformes === '49.3' ? 'Adoptée sans vote grâce à l\'article 49.3'
            : decisions?.procedureReformes === 'reconciliation' ? 'Adoptée par la procédure de réconciliation budgétaire'
              : r.vote ? `Votée par ${ctx.leParlement} (${r.vote.pour} pour, ${r.vote.contre} contre)` : `Adoptée par ${ctx.leParlement}`;
      const delai = def.delai ? `dans ${def.delai} trimestre${def.delai > 1 ? 's' : ''}` : 'immédiate';
      // Importance : ampleur de l'effet sur les groupes sociaux (une réforme qui touche beaucoup de monde fait la Une)
      const rr = reactionReforme(e, def, option);
      let impact = 0;
      for (const [g, d] of Object.entries(e.statique?.groupes ?? {})) impact += (d.poids ?? 0) * Math.abs((rr.chocs?.[g] ?? 0) + (rr.opinion?.[g] ?? 0));
      ajouter(red, {
        id: `reforme-${res.id}`, rubrique: 'politique', importance: 6 + Math.min(3, impact / 2) + (res.referendum ? 1 : 0), notion: 'cadrage',
        titre: res.referendum ? `Référendum : le oui l'emporte, « ${def.nom} » adoptée` : `Réforme adoptée : « ${def.nom} »`,
        chapo: `Option retenue : ${libelleOption}. ${voie}. Entrée en vigueur ${delai}.${res.censurePartielle ? ' Le juge constitutionnel en a censuré une partie.' : ''}${res.compromis ? ' Un compromis avec les Länder en a réduit la portée de moitié.' : ''} ${fav + crit ? `Accueil de la presse : ${enumeration([fav && `${fav} titre${fav > 1 ? 's' : ''} favorable${fav > 1 ? 's' : ''}`, crit && `${crit} ${fav ? '' : crit > 1 ? 'titres ' : 'titre '}critique${crit > 1 ? 's' : ''}`].filter(Boolean))}.` : 'La presse attend de voir.'}`,
        regards, reforme: { id: res.id, option, accueil: positions.reduce((t, x) => t + x.s, 0) / positions.length },
      });
      continue;
    }
    // Erreurs techniques (mesure déjà en vigueur...) : pas d'article
    if (/déjà|inconnue|non disponible/i.test(res.erreur)) continue;
    const censure = /censur/i.test(res.erreur);
    const positions = red.medias.map((m) => ({ m, s: positionMedia(e, m, res.id, option) })).sort((a, b) => b.s - a.s);
    const pour = positions[0], contre = positions.at(-1);
    const regards = [];
    if (contre.s < 0) regards.push(regard(red, contre.m, censure ? 'Le droit a parlé' : 'Une mauvaise réforme de moins', 'critique', point(def.contre?.[0] ?? 'Le texte ne réglait rien')));
    if (pour.s > 0) regards.push(regard(red, pour.m, 'Une occasion manquée', 'favorable', point(def.pour?.[0] ?? 'Le pays avait besoin de cette réforme')));
    ajouter(red, {
      id: `rejet-${res.id}`, rubrique: 'politique', importance: censure ? 7 : 6, notion: censure ? 'constitution' : 'parlement',
      titre: censure ? `Censure : « ${def.nom} » ne verra pas le jour` : `Revers : « ${def.nom} » rejetée`, reforme: { id: res.id, option, rejet: true },
      chapo: res.erreur === 'Rejetée'
        ? (e.issue?.cause === 'censure' || (e.resultatsTour?.alertes ?? []).some((a) => a.type === 'remaniement') ? 'Le texte tombe avec le gouvernement, renversé par une motion de censure.' : 'Le texte n\'a pas trouvé de majorité.')
        : point(res.erreur),
      regards,
    });
  }
  if (r.referendum && !r.referendum.adopte) {
    ajouter(red, {
      id: 'referendum-non', rubrique: 'politique', importance: 9, notion: 'referendum',
      titre: `Référendum : le non l'emporte (${nombrePresse(100 - r.referendum.oui, 1)} %)`,
      chapo: `« ${r.referendum.nom} » est abandonnée ; {executif} sort affaibli du scrutin.`,
      regards: regardsPosture(red, troisContrastes(red), 'election_defaite'),
    });
  }
}

/** Budget, censure, institutions, communication. */
function sujetsParlement(red) {
  const { e } = red;
  const r = e.resultatsTour ?? {};
  const b = r.budget;
  if (b) {
    const annee = e.pays === 'etatsUnis' ? `de l'exercice ${(e.trimestre?.annee ?? 2027) + (e.trimestre?.t >= 4 ? 1 : 0)}` : `${(e.trimestre?.annee ?? 2027) + (e.trimestre?.t === 1 ? 0 : 1)}`;
    let cle; let titre; let importance;
    if (b.censure?.adoptee) { cle = 'budget_censure'; titre = 'Le gouvernement renversé par une motion de censure'; importance = 10; }
    else if (!b.adopte) {
      cle = 'budget_rejete'; importance = 9;
      titre = e.pays === 'etatsUnis' && e.politique?.shutdown ? 'Shutdown : l\'État fédéral à l\'arrêt' : 'Coup de tonnerre : le budget rejeté';
    } else if (b.procedure === '49.3') {
      cle = 'budget_493'; importance = 7;
      // Budgets successifs au 49.3 : la série se compte (le premier fait la Une, les suivants s'installent)
      const serie = e.presse.serie493;
      const n = serie && Number(annee) - serie.annee === 1 ? serie.n + 1 : 1;
      if (Number.isFinite(Number(annee))) e.presse.serie493 = { annee: Number(annee), n };
      titre = n === 1 ? `Budget ${annee} : {executif} passe en force avec le 49.3` : n === 2 ? `Budget ${annee} : nouveau 49.3, deuxième passage en force d'affilée` : `Budget ${annee} : le 49.3, pour la ${n}e année de suite`;
      if (n >= 3) importance = 6;
    }
    else if (b.procedure === 'ordonnances') { cle = 'budget_493'; titre = 'Budget par ordonnances : une première sous la Ve République'; importance = 8; }
    else if (b.procedure === 'cr' || b.procedure === 'auto_cr') { cle = 'budget_provisoire'; titre = 'Financement provisoire : le shutdown évité, pour l\'instant'; importance = 6; }
    else { cle = 'budget_adopte'; titre = e.pays === 'etatsUnis' ? 'Les crédits fédéraux adoptés' : `Le budget ${annee} adopté`; importance = 6; }
    const votes = `${b.pour} voix pour, ${b.contre} contre${b.abstention ? `, ${combien(b.abstention, 'abstention')}` : ''}${b.senat !== null && b.senat !== undefined ? ` ; Sénat : ${b.senat} voix (60 nécessaires)` : ''}.`;
    const censure = b.censure ? ` Motion de censure : ${b.censure.voix} voix sur ${b.censure.majorite} nécessaires, ${b.censure.adoptee ? 'adoptée' : 'rejetée'}.` : '';
    ajouter(red, {
      id: 'budget', rubrique: 'politique', importance, notion: b.procedure === '49.3' ? '493' : 'budget', titre,
      chapo: `${votes}${censure}`, regards: regardsPosture(red, troisContrastes(red), cle),
    });
  }
  // États-Unis : la loi fiscale du tour, votée ou rejetée par le Congrès
  if (r.impots?.length) {
    const votes = r.impots.filter((x) => x.adopte);
    ajouter(red, {
      id: 'loi-fiscale', rubrique: 'politique', importance: 7, notion: 'parlement',
      titre: votes.length ? `Impôts : le Congrès dit oui à {executif}` : 'Impôts : le Congrès dit non à {executif}',
      chapo: `${(votes.length ? votes : r.impots).map((x) => x.texte).join('. ')}.${r.vote ? ` Vote de la Chambre : ${r.vote.pour} voix pour, ${r.vote.contre} contre.` : ''}`,
      regards: regardsPosture(red, troisContrastes(red), votes.length ? 'loi_fiscale_votee' : 'loi_fiscale_rejetee'),
    });
  }
  // Question de confiance, cohabitation, remaniement : faits sans commentaire
  if (r.institutions?.confiance && !r.institutions.confiance.erreur) {
    const c = r.institutions.confiance;
    ajouter(red, { id: 'confiance', rubrique: 'politique', importance: c.accordee ? 6 : 9, notion: 'parlement', titre: c.accordee ? 'Question de confiance : le gouvernement l\'emporte' : 'Question de confiance perdue : le gouvernement démissionne', chapo: `${c.pour} voix pour, ${c.contre} contre.` });
  }
  for (const a of r.alertes ?? []) {
    if (a.type === 'remaniement' && a.texte) ajouter(red, { id: 'remaniement', rubrique: 'politique', importance: 8, notion: 'parlement', titre: 'Remaniement : une nouvelle équipe au gouvernement', chapo: couper(a.texte, 260) });
  }
  if (r.cohabitation?.texte) ajouter(red, { id: 'cohabitation', rubrique: 'politique', importance: 6, notion: 'cohabitation', titre: 'Cohabitation : l\'Élysée et Matignon s\'affrontent', chapo: couper(r.cohabitation.texte.replace(/^Cohabitation — /, ''), 260) });
  // Communication : la chaîne d'information couvre l'action, la polémique si la petite phrase fait mouche
  const com = r.communication;
  if (com && !com.erreur) {
    const pop = red.medias.find((m) => m.archetype === 'populaire') ?? red.medias[0];
    const titreCite = com.titre ? ` « ${com.titre} »` : '';
    if (com.gaffe) {
      const gauche = red.medias.find((m) => m.archetype === 'gauche');
      ajouter(red, {
        id: 'gaffe', rubrique: 'politique', importance: 5, notion: 'agenda', titre: 'Une petite phrase met le feu aux poudres',
        chapo: `${com.nom}${titreCite}${com.consacree ? `, consacrée ${com.consacree}` : ''} : la séquence devait rassurer, une formule malheureuse fait polémique.`,
        regards: [regard(red, pop, 'La phrase qui fait polémique', 'critique', 'Reprise en boucle sur les réseaux sociaux.'), ...(gauche ? [regard(red, gauche, 'Le mépris', 'charge', 'Le journal y voit le symptôme d\'un pouvoir déconnecté.')] : [])],
      });
    } else if (com.sujet) {
      // Allocution sur un sujet choisi : le titre de l'intervention, le rang du sujet parmi les préoccupations, le bilan
      const phrases = [`${com.court ?? com.nom} consacrée ${com.consacree}.`];
      if (com.rang === 1) phrases.push('C\'est la première préoccupation des {habitants}.');
      else if (com.rang === 2) phrases.push('L\'une des toutes premières préoccupations des {habitants}.');
      else if (com.rang >= 8) phrases.push('Un choix qui surprend : ce n\'est pas la préoccupation du moment.');
      if (com.bilan >= 2) phrases.push(`Sur ce thème, la satisfaction a progressé de ${nombrePresse(com.bilan, 0)} points depuis la prise de fonctions.`);
      else if (com.bilan <= -2) phrases.push(`Problème : sur ce thème, la satisfaction a reculé de ${nombrePresse(-com.bilan, 0)} points depuis la prise de fonctions.`);
      if (com.reformesExpliquees?.length) phrases.push(`Au menu, le service après-vente : ${com.reformesExpliquees.join(', ')}.`);
      const cle = com.credibilite <= -0.35 ? 'allocution_decalage' : com.credibilite >= 0.35 ? 'allocution_bilan' : 'communication';
      ajouter(red, {
        id: 'communication', rubrique: 'politique', importance: com.rang <= 2 ? 5 : 4, notion: 'agenda',
        titre: com.titre ? `«\u00a0${com.titre}\u00a0» : {executif} s'adresse aux {habitants}` : `${com.nomSujet} : {executif} s'adresse aux {habitants}`,
        chapo: couper(phrases.join(' '), 300),
        regards: regardsPosture(red, troisContrastes(red), cle),
      });
    } else if (com.visite) {
      // Déplacement dans une région : l'accueil fait le titre, le quotidien régional est toujours là
      const v = com.visite;
      const regional = red.medias.find((m) => m.archetype === 'regional');
      const titres = {
        chaleureux: `{Executif} ${v.dans} : l'accueil est chaleureux`,
        poli: v.attitude === 'aide' ? `{Executif} ${v.dans}, un chèque à la main` : v.attitude === 'promettre' ? `{Executif} s'engage ${v.dans}` : `{Executif} en déplacement ${v.dans}`,
        hostile: `Sifflets et casseroles : {executif} bousculé ${v.dans}`,
      };
      ajouter(red, {
        id: 'communication', rubrique: 'politique', importance: v.accueil === 'hostile' ? 5 : 4, notion: null, titre: titres[v.accueil],
        chapo: couper([v.dossier ? `Au cœur de la visite : « ${v.dossier.titre} ».` : null, v.depeche].filter(Boolean).join(' '), 300),
        regards: regardsPosture(red, [regional, pop, parAttitude(red).at(-1)].filter((m, i, l) => m && l.indexOf(m) === i), `deplacement_${v.accueil}`),
      });
    } else {
      const efficacite = e.communication?.historique?.at(-1)?.efficacite ?? 1;
      ajouter(red, {
        id: 'communication', rubrique: 'politique', importance: 3, notion: 'agenda', titre: com.titre ? `«\u00a0${com.titre}\u00a0» : {executif} occupe le terrain` : `${com.nom} : {executif} occupe le terrain`,
        chapo: efficacite >= 0.8 ? 'Objectif : reprendre la main dans l\'opinion. Le message porte.' : 'Objectif : reprendre la main dans l\'opinion. Mais à force de prises de parole, le message s\'use.',
        regards: regardsPosture(red, [pop, parAttitude(red).at(-1)].filter((m, i, l) => m && l.indexOf(m) === i), 'communication'),
      });
    }
  }
}

/** Feuille de route : promesses signées, tenues, rompues ou abandonnées pendant le tour. */
function sujetsPromesses(red) {
  const { e } = red;
  const issues = e.resultatsTour?.promesses ?? [];
  if (!issues.length) return;
  const promesse = (x) => e.promesses.liste.find((p) => p.id === x.id && p.signeTour === x.signeTour);
  const cite = (p) => `« ${p.slogan} »`;
  const parTrois = regardsPosture.bind(null, red, troisContrastes(red));
  const signees = issues.filter((x) => x.statut === 'signee').map(promesse);
  if (signees.length) {
    ajouter(red, {
      id: 'promesses-signees', rubrique: 'politique', importance: 6, notion: 'promesse',
      titre: `{Executif} signe ${['une promesse', 'deux promesses', 'trois promesses'][signees.length - 1] ?? `${signees.length} promesses`}`,
      chapo: couper(`${signees.map(cite).join(' ')} Rendez-vous fin ${signees[0].echeanceAnnee}.`, 300), regards: parTrois('promesse_signee'),
    });
  }
  const verdicts = {
    trahie: { importance: 8.5, cle: (p) => (p.type === 'ligne' ? 'promesse_trahie' : 'promesse_manquee'), titre: (p) => (p.type === 'ligne' ? `Promesse rompue : ${cite(p)}` : `Promesse manquée : ${cite(p)}`) },
    abandonnee: { importance: 7, cle: () => 'promesse_abandonnee', titre: (p) => `{Executif} renonce : ${cite(p)}` },
    tenue: { importance: 7, cle: () => 'promesse_tenue', titre: (p) => `Promesse tenue : ${cite(p)}` },
    partielle: { importance: 5, cle: () => 'promesse_manquee', titre: (p) => `Promesse tenue en partie : ${cite(p)}` },
  };
  for (const [statut, v] of Object.entries(verdicts)) {
    const liste = issues.filter((x) => x.statut === statut).map(promesse);
    if (!liste.length) continue;
    // Plusieurs verdicts de même nature le même jour : la promesse la plus lourde fait le titre, les autres suivent dans l'article
    const [premiere, ...autres] = liste.sort((a, b) => b.poids - a.poids);
    ajouter(red, {
      id: `promesse-${statut}`, rubrique: 'politique', importance: v.importance, notion: 'promesse', titre: v.titre(premiere),
      chapo: couper([premiere.motif, autres.length ? `Même verdict pour ${autres.map(cite).join(' et ')}` : null].filter(Boolean).join(' '), 300) || null,
      regards: parTrois(v.cle(premiere)),
    });
  }
}

/** Engagements pris dans les régions : la presse revient sur place quand ils sont jugés. */
function sujetsRegions(red) {
  for (const x of red.e.resultatsTour?.territoires ?? []) {
    const tenu = x.statut === 'tenue';
    ajouter(red, {
      id: `region-${x.region}`, rubrique: 'politique', importance: tenu ? 4 : 6, notion: 'promesse',
      titre: tenu ? `« ${x.titre} » : la promesse faite ${x.dans} est tenue` : `« ${x.titre} » : ${x.dans}, la promesse n'est pas tenue`,
      chapo: couper(x.texte, 260), regards: regardsPosture(red, troisContrastes(red), tenu ? 'engagement_tenu' : 'engagement_rompu'),
    });
  }
}

/** Économie : indicateurs qui ont bougé (deux cadrages opposés), notation, banque centrale, comptes annuels. */
function sujetsEconomie(red, etat) {
  const { e, ctx } = red;
  // Du début à la fin du tour (un tour semestriel couvre deux trimestres)
  const h0 = debutDuTour(red), h1 = e.historique.at(-1);
  if (h0 && h1) {
    const candidats = [];
    for (const [cle, d] of Object.entries(INDICATEURS)) {
      if (d.zoneEuroSeulement && (!ctx.zoneEuro || e.pays === 'allemagne')) continue;
      const v0 = h0[cle], v1 = h1[cle];
      if (!fini(v0) || !fini(v1)) continue;
      const delta = v1 - v0;
      candidats.push({ cle, d, v0, v1, delta, force: Math.abs(delta) / d.seuil, bon: d.sens * delta > 0 });
    }
    candidats.sort((a, b) => b.force * b.d.poids - a.force * a.d.poids);
    // Chiffres parlants : la variation ramenée à une échelle humaine (chômeurs, euros par habitant…)
    const parlant = variationsParlantes(e, h0, h1);
    const retenus = candidats.filter((c, i) => i < 3 && c.force >= 1);
    if (!retenus.length && candidats[0]?.force >= 0.5) retenus.push(candidats[0]);
    for (const c of retenus) {
      // Même indicateur, même sens qu'à l'édition précédente : « la hausse continue » plutôt que le même titre
      const sens = c.delta > 0 ? 'hausse' : 'baisse';
      const avant = red.precedente?.sujets?.find((x) => x.id === `eco-${c.cle}`);
      const formules = avant?.sens === sens ? c.d[`${sens}Encore`] : [c.d[sens]];
      const fait = remplir(titreVarie(red, `eco-${c.cle}`, formules.map((f) => remplir(f, { v: nombrePresse(c.v1, c.d.d) }))), {});
      // Deux titres, deux cadrages : le plus favorable à l'exécutif et le plus hostile parmi ceux qui suivent l'indicateur
      const suiveurs = red.medias.filter((m) => ARCHETYPES[m.archetype].focus.includes(c.cle));
      const liste = parAttitude(red, suiveurs.length >= 2 ? suiveurs : red.medias);
      const ami = liste[0], hostile = liste.at(-1);
      const cadres = c.bon ? [['salue', ami], ['nuance', hostile]] : [['inquiet', ami], ['accuse', hostile]];
      const regards = cadres.filter(([, m], i) => i === 0 || m !== ami).map(([k, m]) => { const t = choisirFrais(red, [...CADRAGES[k].titres, ...(CADRAGES[k].familles?.[c.d.famille] ?? [])]); red.titresPris.add(t); return regard(red, m, t, CADRAGES[k].ton, ANGLES[m.archetype][c.d.famille]); });
      ajouter(red, {
        id: `eco-${c.cle}`, rubrique: 'economie', importance: 3 + Math.min(4, c.force * c.d.poids), notion: c.d.notion, cadrage: true, sens,
        titre: fait, chapo: `${c.d.nom} passe de ${nombrePresse(c.v0, c.d.d)} à ${nombrePresse(c.v1, c.d.d)} ${c.d.unite} en ${dureeDuTour(red)}.${parlant[c.cle] ? ` Concrètement : ${parlant[c.cle]}.` : ''}`, regards,
      });
    }
  }
  // Agences de notation
  const intl = red.medias.find((m) => m.archetype === 'international');
  for (const n of e.resultatsTour?.notation ?? []) {
    if (n.action === 'maintien') continue;
    let cle; let titre; let importance;
    if (n.action === 'degradation') { cle = 'notation_degradation'; titre = `${n.nom} dégrade la note {duPays} à ${n.note}`; importance = 8; }
    else if (n.action === 'relevement') { cle = 'notation_relevement'; titre = `${n.nom} relève la note {duPays} à ${n.note}`; importance = 7; }
    else { cle = n.perspective === 'positive' || n.perspective === 'stable' ? 'notation_perspective_positive' : 'notation_perspective_negative'; titre = `${n.nom} ${n.perspective === 'negative' ? 'place la note sous surveillance' : 'améliore la perspective de la note'}`; importance = 5; }
    const tries = parAttitude(red);
    const choix = [...new Set([intl, tries.at(-1), tries[0]].filter(Boolean))].slice(0, 3);
    ajouter(red, { id: `notation-${n.agence}`, rubrique: 'economie', importance, notion: 'notation', titre, chapo: couper(n.texte, 280), regards: regardsPosture(red, choix, cle) });
  }
  // Banque centrale
  const champ = e.statique?.banqueCentrale === 'fed' ? 'tauxFed' : 'tauxBCE';
  const t0 = etat.monde?.[champ], t1 = e.monde?.[champ];
  if (fini(t0) && fini(t1) && Math.abs(t1 - t0) >= 0.2) {
    const hausse = t1 > t0;
    const eco = red.medias.find((m) => m.archetype === 'economique');
    const reg = red.medias.find((m) => m.archetype === 'regional');
    ajouter(red, {
      id: 'banque-centrale', rubrique: 'economie', importance: 5, notion: 'banque',
      titre: `${ctx.Banque} ${hausse ? 'relève' : 'abaisse'} son taux directeur à ${nombrePresse(t1, 2)} %`,
      chapo: hausse ? 'Objectif : freiner l\'inflation. Le crédit va coûter plus cher aux ménages, aux entreprises et, à terme, à l\'État.' : 'Le loyer de l\'argent baisse : bonne nouvelle pour l\'investissement et le crédit immobilier.',
      regards: [eco && regard(red, eco, hausse ? 'Le crédit se renchérit' : 'Une bouffée d\'oxygène pour l\'investissement', 'info'), reg && regard(red, reg, hausse ? 'Les emprunteurs inquiets' : 'Les projets immobiliers repartent ?', 'info')].filter(Boolean),
    });
  }
  // Comptes de l'année écoulée
  const db = e.finances?.dernierBilan;
  if (db && db.annee !== etat.finances?.dernierBilan?.annee) {
    const regles = db.regles ?? [];
    // Sans règle chiffrée (États-Unis) : comparaison avec l'année précédente, à défaut avec le départ
    const prec = etat.finances?.dernierBilan ?? (e.historique?.[0] ? { deficit: e.historique[0].deficit, dette: e.historique[0].dette } : null);
    const respectees = regles.length ? regles.every((x) => x.respect) : !prec || db.deficit <= prec.deficit;
    const detail = regles.length
      ? regles.map((x) => `${x.nom} : ${nombrePresse(x.realise, 1)} % pour un objectif de ${nombrePresse(x.cible, 1)} % (${x.respect ? 'respectée' : 'non respectée'})`).join(' ; ')
      : prec ? `${etat.finances?.dernierBilan ? 'Un an plus tôt' : 'Au départ'} : déficit de ${nombrePresse(prec.deficit, 1)} %, dette de ${nombrePresse(prec.dette, 1)} %` : '';
    const tries = parAttitude(red);
    const choix = [...new Set([intl, tries.at(-1), tries[0]].filter(Boolean))].slice(0, 3);
    ajouter(red, {
      id: `comptes-${db.annee}`, rubrique: 'economie', importance: 6, notion: 'deficit',
      titre: `Comptes ${db.annee} : déficit de ${nombrePresse(db.deficit, 1)} % du PIB, dette de ${nombrePresse(db.dette, 1)} %`,
      chapo: detail ? point(detail) : null, regards: regardsPosture(red, choix, respectees ? 'comptes_respectes' : 'comptes_rates'),
    });
  }
}

/** Monde : énergie et conflit, G7, crises tranchées, crises qui arrivent. */
function sujetsMonde(red, etat) {
  const { e, ctx } = red;
  const m0 = etat.monde ?? {}, m1 = e.monde ?? {};
  const intl = red.medias.find((m) => m.archetype === 'international');
  const ref = red.medias.find((m) => m.archetype === 'reference');
  const reg = red.medias.find((m) => m.archetype === 'regional');
  const eco = red.medias.find((m) => m.archetype === 'economique');
  const pop = red.medias.find((m) => m.archetype === 'populaire');
  const energie = `L'indice des prix de l'énergie passe de ${nombrePresse(m0.energie, 0)} à ${nombrePresse(m1.energie, 0)} (100 = avant la guerre en Iran).`;
  if (m1.conflit && m0.conflit && m1.conflit !== m0.conflit) {
    if (m1.conflit === 'escalade') {
      ajouter(red, { id: 'conflit', rubrique: 'monde', importance: 8, notion: 'energie', titre: 'Golfe : l\'escalade fait flamber l\'énergie', chapo: `Le conflit autour de l'Iran s'aggrave et menace le trafic dans le détroit d'Ormuz. ${energie}`, regards: [intl && regard(red, intl, 'Le pétrole s\'affole', 'info'), ref && regard(red, ref, ctx.zoneEuro ? 'L\'Europe démunie face à la crise' : 'Le monde retient son souffle', 'info'), pop && regard(red, pop, 'À la pompe, la facture grimpe', 'info')].filter(Boolean) });
    } else if (m1.conflit === 'desescalade') {
      ajouter(red, { id: 'conflit', rubrique: 'monde', importance: 6, notion: 'energie', titre: 'Golfe : premiers signes de désescalade', chapo: `Les belligérants acceptent une trêve fragile ; le trafic reprend peu à peu dans le détroit d'Ormuz. ${energie}`, regards: [eco && regard(red, eco, 'Une bouffée d\'oxygène pour l\'industrie', 'info'), reg && regard(red, reg, 'Le plein va-t-il enfin baisser ?', 'info')].filter(Boolean) });
    } else if (m1.conflit === 'apaise') {
      ajouter(red, { id: 'conflit', rubrique: 'monde', importance: 5, notion: 'energie', titre: 'Golfe : l\'apaisement se confirme', chapo: `Un an après le début de la désescalade, les prix de l'énergie se rapprochent de leur niveau d'avant-guerre. ${energie}`, regards: [eco && regard(red, eco, 'La fin du choc énergétique ?', 'info')].filter(Boolean) });
    }
  } else if (fini(m0.energie) && fini(m1.energie) && Math.abs(m1.energie / m0.energie - 1) >= 0.12) {
    const hausse = m1.energie > m0.energie;
    ajouter(red, { id: 'energie', rubrique: 'monde', importance: 5, notion: 'energie', titre: hausse ? 'Énergie : les prix flambent' : 'Énergie : les prix reculent nettement', chapo: energie, regards: [reg && regard(red, reg, hausse ? 'Le carburant plombe les budgets' : 'Un peu d\'air pour les ménages', 'info')].filter(Boolean) });
  }
  // Sommet du G7
  const g7 = e.resultatsTour?.g7;
  if (g7?.resultats?.length) {
    const court = (x) => DOSSIERS_G7[x.id]?.court ?? x.nom;
    const liste = (xs) => (xs.length <= 1 ? xs.map(court).join('') : `${xs.slice(0, -1).map(court).join(', ')} et ${court(xs.at(-1))}`);
    const amb = g7.resultats.filter((x) => x.niveau === 'ambitieux');
    const comp = g7.resultats.filter((x) => x.niveau === 'compromis');
    const ech = g7.resultats.filter((x) => x.niveau === 'echec');
    const titre = amb.length
      ? `G7 ${g7.annee} : percée${amb.length > 1 ? 's' : ''} sur ${liste(amb)}${ech.length ? `, échec sur ${liste(ech)}` : ''}`
      : !comp.length ? `G7 ${g7.annee} : un sommet pour rien`
        : ech.length ? `G7 ${g7.annee} : compromis sur ${liste(comp)}, échec sur ${liste(ech)}` : `G7 ${g7.annee} : des compromis a minima sur ${liste(comp)}`;
    ajouter(red, {
      id: 'g7', rubrique: 'monde', importance: 5, notion: 'g7', titre,
      chapo: point(`${g7.presidence ? 'Sous votre présidence' : `Présidence : ${g7.hoteNom}`}. ${g7.resultats.map((x) => `${x.nom} : ${{ ambitieux: 'accord ambitieux', compromis: 'compromis', echec: 'échec' }[x.niveau] ?? x.niveau}`).join(' ; ')}`),
      regards: regardsPosture(red, [ref, parAttitude(red).at(-1)].filter((m, i, l) => m && l.indexOf(m) === i), 'g7'),
    });
  }
  // Crises tranchées ce trimestre (géopolitique, menaces, opérations, guerre économique)
  const PERTINENCE_CRISE = {
    menace: ['droite', 'populaire', 'reference', 'gauche'],
    opex: ['droite', 'reference', 'international', 'gauche'],
    guerreEconomique: ['economique', 'international', 'gauche', 'regional'],
    geopolitique: ['international', 'reference', 'economique', 'regional', 'populaire', 'gauche', 'droite'],
  };
  const tour = etat.tour;
  for (const ev of etat.evenements?.enAttente ?? []) {
    if (!(ev.geopolitique || ev.menace || ev.opex || ev.guerreEconomique)) continue;
    const h = (e.evenements?.historique ?? []).find((x) => x.id === ev.id && duTour(x.tour, tour, e));
    if (!h) continue;
    // Les titres les plus concernés par ce type de crise, en variant d'une crise à l'autre
    const type = ev.menace ? 'menace' : ev.opex ? 'opex' : ev.guerreEconomique ? 'guerreEconomique' : 'geopolitique';
    const pertinents = red.medias.filter((m) => PERTINENCE_CRISE[type].includes(m.archetype));
    const frais = pertinents.filter((m) => !red.mediasCrises.has(m.id));
    const tries = parAttitude(red, frais.length >= 2 ? frais : pertinents);
    for (const m of [tries[0], tries.at(-1)]) red.mediasCrises.add(m.id);
    ajouter(red, {
      id: `crise-${ev.id}`, rubrique: ev.guerreEconomique ? 'economie' : 'monde', importance: 5, notion: ev.menace ? 'securite' : 'crise', journal: ev.titre,
      titre: `${ev.titre} — {executif} tranche`, chapo: point(`Décision : ${h.texteChoix.charAt(0).toLowerCase()}${h.texteChoix.slice(1)}`),
      regards: regardsPosture(red, [tries[0], tries.at(-1)], 'crise'),
    });
  }
  // Crises qui arrivent : à trancher au prochain trimestre
  if (!e.termine) {
    for (const ev of e.evenements?.enAttente ?? []) {
      if ((ev.id === 'degradation_note' || /notation/i.test(ev.titre)) && red.sujets.some((x) => x.id.startsWith('notation-'))) continue;
      const rubrique = ev.guerreEconomique ? 'economie' : ev.institutionnel ? 'politique' : (ev.geopolitique || ev.menace || ev.opex) ? 'monde' : classerTexte(`${ev.titre} ${ev.description ?? ''}`);
      ajouter(red, {
        id: `alerte-${ev.id}`, rubrique, importance: (ev.geopolitique || ev.menace || ev.opex) ? 5 : ev.grandRendezVous ? 3 : 4, notion: null, aTrancher: true,
        titre: prefixer(ev.grandRendezVous ? 'À l\'agenda' : 'Dernière minute', ev.titre), chapo: couper(ev.description ?? '', 260),
      });
    }
  }
}

/** Classe un texte libre (événement, brève) dans une rubrique. */
export function classerTexte(t = '') {
  if (/élection|scrutin|législatives|présidentielle|référendum|sondage/i.test(t)) return 'elections';
  if (/OTAN|G7|G20|sommet|guerre|Russie|Chine|Ukraine|Iran|Ormuz|mer Rouge|Sahel|diplomat|frontière|ONU|COP|Commission européenne|Bruxelles|armée|militaire|missile|otage|Défense|Opération|Géopolitique|Déploiement|porte-avions|terror|attentat|djihad/i.test(t)) return 'monde';
  if (/usine|industri|entreprise|bourse|banque|énergie|prix|inflation|emploi|chômage|commerce|douane|EDF|investissement|Choose France|notation|budget|dette|déficit|impôt|fiscal|marché|krach|Produire en France|fonds/i.test(t)) return 'economie';
  if (/grève|manifest|hôpital|école|canicule|sécheresse|inondation|santé|agricult|logement|incendie|tempête|social|jeunes|retraités/i.test(t)) return 'societe';
  return 'politique';
}

/** Élections : scrutins du trimestre et rendez-vous qui approchent. */
function sujetsElections(red, etat) {
  const { e } = red;
  const tour = etat.tour;
  const tenues = (e.elections?.historique ?? []).filter((x) => duTour(x.tour, tour, e) && x.type !== 'referendum');
  const textes = new Set(tenues.map((x) => `${x.nom} : ${x.resume}`));
  for (const x of tenues) {
    // États-Unis : le Congrès élu avant l'arrivée du joueur prend ses fonctions. Ce n'est pas une défaite de plus
    if (x.reel) {
      ajouter(red, { id: `election-congres-${tour}`, rubrique: 'elections', importance: 8, notion: 'election', titre: `Le Congrès change de camp : place aux ${partiAdverse(e).pluriel}`, chapo: couper(majuscule(x.resume.replace(/^Résultat réel[^.]*\. /, '')), 300), regards: regardsPosture(red, troisContrastes(red), 'congres_adverse') });
      continue;
    }
    const issue = x.victoireCamp === true ? 'victoire' : x.victoireCamp === false ? 'defaite' : 'neutre';
    const nationale = ['legislatives', 'presidentielle', 'mi_mandat', 'bundestag', 'federales'].includes(x.type);
    ajouter(red, {
      id: `election-${x.type}-${tour}`, rubrique: 'elections', importance: nationale ? 9 : 6, notion: 'election',
      titre: `${x.nom} : ${issue === 'victoire' ? (nationale ? 'votre camp l\'emporte' : 'votre camp résiste') : issue === 'defaite' ? 'revers pour votre camp' : 'les résultats'}`,
      chapo: couper(majuscule(x.resume), 300), regards: regardsPosture(red, troisContrastes(red), issue === 'victoire' && !nationale ? 'election_resiste' : `election_${issue}`),
    });
  }
  // Scrutins écrits seulement au journal (présidentielle française, élections fédérales allemandes)
  for (const j of e.journal.filter((x) => duTour(x.tour, tour, e) && x.type === 'election' && !textes.has(x.texte))) {
    const [avant, ...reste] = j.texte.split(' : ');
    const texte = reste.join(' : ') || j.texte;
    const victoire = /votre camp l'emporte|vous restez|reste en tête|conserve/i.test(texte);
    const defaite = /perd|national l'emporte|revers|défaite/i.test(texte) && !victoire;
    const issue = victoire ? 'victoire' : defaite ? 'defaite' : 'neutre';
    ajouter(red, {
      id: `election-journal-${tour}-${avant.slice(0, 20)}`, rubrique: 'elections', importance: /Présidentielle|fédérales/i.test(avant) ? 10 : 7, notion: 'election', journal: j.texte,
      titre: /Présidentielle/i.test(avant) ? (issue === 'victoire' ? 'Présidentielle : votre camp garde l\'Élysée' : issue === 'defaite' ? 'Séisme : votre camp perd la présidentielle' : 'Présidentielle : les résultats') : `${avant} : ${issue === 'victoire' ? 'votre camp l\'emporte' : issue === 'defaite' ? 'revers pour votre camp' : 'les résultats'}`,
      chapo: couper(majuscule(texte), 300), regards: regardsPosture(red, troisContrastes(red), `election_${issue}`),
    });
  }
  // Prochain rendez-vous électoral
  const prochain = prochaineElection(e);
  if (prochain && prochain.dans <= 2 && !e.termine) {
    const proj = projectionSecondTour(e);
    ajouter(red, {
      id: `agenda-${prochain.id ?? prochain.type}`, rubrique: 'elections', importance: prochain.dans === 0 ? 5 : 3, notion: 'sondage',
      titre: prefixer('Prochain scrutin', prochain.nom),
      chapo: proj && ['presidentielle'].includes(prochain.type) ? `${e.pays === 'etatsUnis' ? 'Projection du vote populaire' : 'Projection du second tour'} : votre camp à ${nombrePresse(proj.camp, 0)} %, ${proj.adversaire} à ${nombrePresse(100 - proj.camp, 0)} %.` : 'Les partis entrent en campagne : chaque décision sera scrutée.',
    });
  }
}

const TYPES_ELECTIONS = ['presidentielle', 'legislatives', 'mi_mandat', 'bundestag', 'europeennes', 'regionales', 'municipales', 'landtag'];

/** Prochain scrutin du calendrier : { nom, type, dans (trimestres) }. */
export function prochaineElection(e) {
  const tr = e.trimestre;
  if (!tr) return null;
  const x = (e.statique?.calendrier?.echeances ?? [])
    .filter((c) => TYPES_ELECTIONS.includes(c.type) && !c.resultat && (c.annee > tr.annee || (c.annee === tr.annee && c.t >= tr.t)))
    .sort((a, b) => a.annee - b.annee || a.t - b.t)[0];
  return x ? { ...x, dans: (x.annee - tr.annee) * 4 + (x.t - tr.t) } : null;
}

/** Projection du second tour (France) ou de la présidentielle (États-Unis), tant qu'elle n'a pas eu lieu. */
function projectionSecondTour(e) {
  const p = e.politique?.presidentielle;
  if (!p || p.tenue) return null;
  try {
    if (e.pays === 'france') return { camp: borner(projectionPresidentielle(e), 1, 99), adversaire: adversairePresidentielle(e).court, libelle: 'Second tour de la présidentielle (projection)' };
    if (e.pays === 'etatsUnis') return { camp: borner(projectionPresidentielleEtatsUnis(e), 1, 99), adversaire: `le camp ${partiAdverse(e).singulier}`, libelle: 'Présidentielle (vote des deux grands partis, projection)' };
  } catch { return null; }
  return null;
}

const NOMS_ALLEMAGNE = { CDUCSU: 'CDU/CSU', AFD: 'AfD', SPD: 'SPD', GRUENE: 'Verts', LINKE: 'Die Linke', autres: 'Autres' };

function nomFamille(e, id) {
  if (e.pays === 'allemagne') return NOMS_ALLEMAGNE[id] ?? id;
  return FAMILLES[e.pays]?.[id]?.nom ?? id;
}

/** Encadré « sondage » : popularité, deux instituts fictifs (marge d'erreur), intentions de vote, thèmes. */
function sondage(e, alea, etat = null) {
  const pop = e.social?.popularite;
  if (!fini(pop)) return null;
  const avant = (etat?.historique?.at(-1) ?? e.historique.at(-2))?.popularite ?? pop;
  // Deux instituts interrogent chacun 1 000 personnes : leurs chiffres s'écartent de la « vraie » valeur
  // du baromètre selon l'erreur d'échantillonnage (écart-type √(p(1−p)/n))
  const n = 1000;
  const p = borner(pop / 100, 0.01, 0.99);
  const sigma = Math.sqrt(p * (1 - p) / n) * 100;
  const instituts = ['Institut Quartile', 'Panel Sigma'].map((nom) => ({ nom, valeur: Math.round(borner(pop + alea.normale(0, sigma), 0, 100)) }));
  const actuelles = intentionsCourantes(e);
  const precedentes = e.opinion?.historique?.at(-2)?.intentions ?? actuelles;
  const intentions = Object.entries(actuelles).filter(([, v]) => fini(v))
    .map(([id, v]) => ({ id, nom: nomFamille(e, id), valeur: v, variation: v - (precedentes[id] ?? v) }))
    .sort((a, b) => b.valeur - a.valeur).slice(0, 6);
  const themes = Object.entries(e.opinion?.themes ?? {}).map(([id, v]) => ({ id, nom: THEMES[id]?.nom ?? id, valeur: v, variation: v - (e.opinion?.themes0?.[id] ?? v) }));
  themes.sort((a, b) => b.variation - a.variation);
  return {
    popularite: pop, variation: pop - avant, instituts, echantillon: n, marge: 1.96 * sigma,
    intentions, secondTour: projectionSecondTour(e),
    themes: themes.length ? { meilleur: themes[0], pire: themes.at(-1) } : null,
  };
}

function sujetsSondages(red, s) {
  if (!s) return;
  const pop = red.medias.find((m) => m.archetype === 'populaire') ?? red.medias[0];
  const ref = red.medias.find((m) => m.archetype === 'reference');
  const sens = s.variation >= 1.5 ? 'hausse' : s.variation <= -1.5 ? 'baisse' : 'stable';
  const tete = s.intentions[0];
  const p = nombrePresse(s.popularite, 0);
  const titre = sens === 'hausse' ? `Sondage : la popularité de l'exécutif remonte à ${p} %` : sens === 'baisse' ? `Sondage : la popularité de l'exécutif ${s.variation <= -4 ? 'chute' : 'recule'} à ${p} %`
    : titreVarie(red, 'sondage', [
      `Sondage : la popularité de l'exécutif stable à ${p} %`,
      `Baromètre : l'exécutif toujours à ${p} % d'opinions favorables`,
      tete ? `Sondage : ${tete.nom} en tête des intentions de vote, l'exécutif à ${p} %` : null,
      s.themes?.pire && s.themes.pire.variation <= -2 ? `Sondage : l'exécutif à ${p} %, en recul sur « ${s.themes.pire.nom} »` : null,
    ]);
  ajouter(red, {
    id: 'sondage', rubrique: 'sondages', importance: Math.abs(s.variation) >= 3 ? 6 : Math.abs(s.variation) >= 1.5 ? 4 : 2, notion: 'sondage', titre,
    chapo: `${Math.abs(s.variation) < 0.05 ? `Stable sur ${dureeDuTour(red)}.` : `${s.variation > 0 ? '+' : '−'}${nombrePresse(Math.abs(s.variation), 1)} point${Math.abs(s.variation) >= 1.95 ? 's' : ''} en ${dureeDuTour(red)}.`} ${tete ? `Intentions de vote : ${tete.nom} en tête (${nombrePresse(tete.valeur, 0)} %).` : ''}${s.secondTour ? ` ${s.secondTour.libelle} : votre camp à ${nombrePresse(s.secondTour.camp, 0)} %.` : ''}`,
    regards: [regardPosture(red, pop, `sondage_${sens}`), ...(ref && Math.abs(s.variation) >= 1 && Math.abs(s.variation) < 3 ? [regard(red, ref, choisirFrais(red, ['Prudence : une variation dans la marge d\'erreur', 'Dans la marge d\'erreur', 'Un mouvement à confirmer', 'Gare aux petites variations']), 'info', `Avec ${s.echantillon === 1000 ? '1\u00a0000' : s.echantillon} personnes interrogées, la marge d'erreur est d'environ ± ${nombrePresse(s.marge, 1)} points.`)] : [])],
  });
}

/** Société : mouvements sociaux, climat social. */
function sujetsSociete(red) {
  const { e } = red;
  const mob = (e.resultatsTour?.alertes ?? []).find((a) => a.type === 'mobilisation');
  if (mob) {
    const groupe = NOMS_GROUPES[mob.groupe] ?? 'les salariés';
    const angles = {
      gauche: ['La colère est légitime', 'charge'], economique: ['Le coût des grèves', 'mitige'], droite: ['Le désordre s\'installe', 'critique'],
      populaire: ['Blocages : la galère des usagers', 'critique'], reference: ['Le dialogue social en panne', 'critique'], regional: ['Nos villes au ralenti', 'mitige'], international: ['Le risque social pèse sur les réformes', 'critique'],
    };
    const choix = ['gauche', 'economique', 'populaire'].map((a) => red.medias.find((m) => m.archetype === a)).filter(Boolean);
    ajouter(red, {
      id: 'mobilisation', rubrique: 'societe', importance: 7, notion: 'greve', titre: `Grèves et manifestations : ${groupe} dans la rue`,
      chapo: 'Le mouvement pèse sur l\'activité et sur le climat politique ; les syndicats promettent de nouvelles journées d\'action.',
      regards: choix.map((m) => regard(red, m, angles[m.archetype][0], angles[m.archetype][1])),
    });
  }
  const h0 = debutDuTour(red), h1 = e.historique.at(-1);
  if (h0 && h1 && fini(h0.cohesion) && fini(h1.cohesion) && Math.abs(h1.cohesion - h0.cohesion) >= 3 && !mob) {
    const hausse = h1.cohesion > h0.cohesion;
    ajouter(red, { id: 'cohesion', rubrique: 'societe', importance: 4, notion: 'cohesion', titre: hausse ? 'Le climat social s\'apaise' : 'Le pays se crispe', chapo: `L'indice de cohésion sociale passe de ${nombrePresse(h0.cohesion, 0)} à ${nombrePresse(h1.cohesion, 0)} sur 100.` });
  }
}

/**
 * Énergie et électricité : délestages, alertes, canicule, sécheresse,
 * décisions de l'autorité de sûreté, chantiers EPR2, et décisions du
 * gouvernement (fermeture anticipée, rythmes, sécurité d'approvisionnement,
 * charbon et gaz en Allemagne, nucléaire et crédits d'impôt aux États-Unis).
 */
function sujetsEnergie(red) {
  const { e } = red;
  const r = e.resultatsTour?.energie;
  if (!r) return;
  const media = (a) => red.medias.find((m) => m.archetype === a);
  // Un titre, ou plusieurs quand l'événement revient souvent : on prend alors un titre pas encore lu récemment
  const regardsDe = (liste) => liste.map(([a, titre, ton, texte]) => { const m = media(a); return m ? regard(red, m, Array.isArray(titre) ? choisirFrais(red, titre) : titre, ton, texte ?? null) : null; }).filter(Boolean);
  const fr = e.pays === 'france';
  for (const ev of (r.evenements ?? []).filter((x) => !x.discret)) {
    // Le titre dit déjà « Canicule » ou « Grand froid » : le chapô commence par ce qui se passe
    const texte = ['canicule', 'alerte_froid'].includes(ev.type) ? majuscule(ev.texte.replace(/^[^:]+ : /, '')) : ev.texte;
    const base = { rubrique: 'societe', notion: 'electricite', chapo: couper(texte, 300) };
    if (ev.type === 'delestage') ajouter(red, { ...base, id: 'energie-delestage', importance: 9, titre: 'Coupures d\'électricité : le pays en délestage', regards: regardsPosture(red, troisContrastes(red), 'crise') });
    else if (ev.type === 'alerte_froid') ajouter(red, { ...base, id: 'energie-froid', importance: 6, titre: 'Grand froid : alerte rouge sur le réseau électrique', regards: regardsDe([['populaire', 'Chauffage, lave-linge : les gestes qui comptent', 'info'], ['economique', 'L\'industrie priée de s\'effacer aux heures de pointe', 'info']]) });
    else if (ev.type === 'canicule') ajouter(red, { ...base, id: 'energie-canicule', importance: 5, titre: fr ? 'Canicule : des réacteurs nucléaires au ralenti' : 'Canicule : la consommation d\'électricité bat des records', regards: regardsDe([['regional', fr ? ['Le Rhône et la Garonne trop chauds pour les centrales', 'Au bord du fleuve, on surveille le thermomètre', 'Quand l\'eau du fleuve manque au réacteur', 'L\'été où la centrale a levé le pied'] : ['Les climatiseurs à plein régime', 'La ruée sur les ventilateurs', 'Les nuits sans fraîcheur'], 'info'], ['reference', ['Le climat, nouvelle contrainte du système électrique', 'Adapter le réseau à un pays plus chaud', 'Produire de l\'électricité par 40 degrés', 'Ce que les étés à venir demanderont au réseau'], 'info']]) });
    else if (ev.type === 'secheresse') ajouter(red, { ...base, rubrique: 'economie', id: 'energie-secheresse', importance: 4, titre: 'Barrages à sec : moins d\'hydroélectricité cette année', regards: regardsDe([['regional', 'Dans les vallées, les lacs de retenue au plus bas', 'info']]) });
    else if (ev.type === 'defaut') ajouter(red, { ...base, rubrique: 'economie', id: 'energie-defaut', importance: 8, titre: 'Nucléaire : un défaut générique immobilise des réacteurs', regards: regardsPosture(red, troisContrastes(red), 'crise') });
    else if (ev.type === 'fin_defaut') ajouter(red, { ...base, rubrique: 'economie', id: 'energie-fin-defaut', importance: 4, titre: 'Nucléaire : les réacteurs contrôlés redémarrent' });
    else if (ev.type === 'asn_refus') ajouter(red, { ...base, rubrique: 'economie', id: 'energie-asn', importance: 7, titre: `Sûreté nucléaire : l'ASNR met fin à l'exploitation de ${ev.reacteur}`, regards: regardsDe([['regional', ['Autour de la centrale, l\'inquiétude pour les emplois', 'Que deviendra la commune sans son réacteur ?', 'Une page se tourne au bord du fleuve', 'Les sous-traitants comptent les contrats perdus'], 'critique'], ['economique', ['Un réacteur de moins, une facture de plus ?', 'Moins de mégawatts, des prix plus nerveux', 'EDF perd un actif amorti depuis longtemps', 'Qui remplacera ces térawattheures ?'], 'mitige'], ['reference', ['L\'autorité de sûreté a le dernier mot', 'Le parc nucléaire vieillit, la relève se fait attendre', 'Prolonger ou remplacer : le choix différé revient', 'Une décision technique, une question politique'], 'info']]) });
    else if (ev.type === 'asn_prescriptions') ajouter(red, { ...base, rubrique: 'economie', id: `energie-asn-${ev.reacteur}`, importance: 3, titre: `${ev.reacteur} : feu vert de l'ASNR, sous conditions` });
    else if (ev.type === 'retard_epr2') ajouter(red, { ...base, rubrique: 'economie', id: 'energie-epr2', importance: 6, titre: 'EPR2 : le chantier prend du retard', regards: regardsDe([['economique', 'La filière nucléaire face au mur des compétences', 'critique'], ['droite', 'Un retard qui coûtera cher', 'critique'], ['gauche', 'Le nucléaire, toujours plus long et plus cher', 'charge']]) });
    else if (ev.type === 'premier_beton') ajouter(red, { ...base, rubrique: 'economie', id: `energie-beton-${ev.site ?? 'epr2'}`, importance: 4, titre: `${ev.site ?? 'EPR2'} : premier béton pour un nouveau réacteur`, regards: regardsDe([['regional', 'Le grand chantier commence : soudeurs, grutiers et hôtels affichent complet', 'favorable']]) });
    else if (ev.type === 'mise_en_service' || ev.type === 'mise_en_service_epr2') ajouter(red, { ...base, rubrique: 'economie', id: `energie-service-${ev.site ?? 'epr2'}`, importance: 7, titre: `${ev.site ? `${ev.site} : ` : ''}un nouvel EPR2 raccordé au réseau`, regards: regardsDe([['regional', 'Une fierté locale et des centaines d\'emplois pour soixante ans', 'favorable'], ['economique', ev.sature ? 'Encore faut-il vendre ces mégawatts' : 'Des mégawatts bas carbone pour des décennies', ev.sature ? 'mitige' : 'favorable'], ['gauche', 'Combien coûtera vraiment chaque kilowattheure ?', 'critique']]) });
    else if (ev.type === 'ecretement') ajouter(red, { ...base, rubrique: 'economie', id: 'energie-ecretement', importance: 5, titre: 'Électricité : la France produit plus qu\'elle ne peut consommer ou vendre', regards: regardsDe([['economique', 'Prix négatifs : le casse-tête d\'EDF', 'critique'], ['reference', 'Électrifier les usages, le chaînon manquant', 'info'], ['regional', 'Des éoliennes à l\'arrêt les jours de grand vent', 'info']]) });
  }
  const faits = r.faits ?? [];
  // Fermetures anticipées : décision politique, commentée par tous les bords
  const fermetures = faits.filter((f) => f.type === 'fermeture');
  if (fermetures.length) {
    const noms = fermetures.map((f) => f.reacteur);
    ajouter(red, {
      id: 'energie-fermeture', rubrique: 'economie', importance: 7, notion: 'electricite',
      titre: noms.length > 1 ? `Nucléaire : ${noms.length} réacteurs fermés par anticipation` : `Nucléaire : ${noms[0]} fermé par anticipation`,
      chapo: couper(fermetures.map((f) => f.texte).join(' '), 320),
      regards: regardsDe([['economique', 'Un gâchis industriel', 'critique', 'Le journal chiffre la production perdue et l\'indemnité à verser à EDF.'], ['droite', 'Le sabotage d\'un atout national', 'charge'], ['gauche', 'Un choix qui ouvre le débat sur l\'après-nucléaire', 'mitige'], ['regional', 'Autour de la centrale, l\'inquiétude pour les emplois', 'critique']]),
    });
  }
  const hausses = faits.filter((f) => f.type === 'hausse');
  if (hausses.length) ajouter(red, { id: 'energie-hausse', rubrique: 'economie', importance: 3, notion: 'electricite', titre: 'Nucléaire : plus de puissance pour les réacteurs existants', chapo: couper(hausses.map((f) => f.texte).join(' '), 300), regards: regardsDe([['economique', 'Des mégawatts à bon prix', 'favorable']]) });
  // Rythmes de déploiement : un sujet par trimestre, accélération ou coup de frein
  const rythmes = faits.filter((f) => f.type === 'rythme');
  if (rythmes.length) {
    const plus = rythmes.filter((f) => f.hausse).length, moins = rythmes.length - plus;
    const titre = plus && !moins ? 'Transition énergétique : le gouvernement accélère' : moins && !plus ? 'Transition énergétique : coup de frein' : 'Transition énergétique : le gouvernement rebat les cartes';
    ajouter(red, {
      id: 'energie-rythmes', rubrique: 'economie', importance: 4, notion: 'electricite', titre,
      chapo: couper(rythmes.map((f) => f.texte).join(' '), 300),
      regards: regardsDe(plus >= moins
        ? [['reference', 'Un cap pour l\'électricité de demain', 'favorable'], ['droite', 'Qui paiera les subventions ?', 'critique']]
        : [['gauche', 'Le climat attendra', 'critique'], ['economique', 'Une pause qui soulage les finances publiques', 'favorable']]),
    });
  }
  const securite = faits.filter((f) => f.type === 'securite' && f.actif);
  if (securite.length) ajouter(red, { id: 'energie-securite', rubrique: 'economie', importance: 3, notion: 'electricite', titre: 'Hiver : le gouvernement muscle la sécurité électrique', chapo: couper(securite.map((f) => f.texte).join(' '), 300) });
  for (const f of faits.filter((x) => ['charbon', 'gaz', 'nucleaire', 'credits'].includes(x.type))) {
    const titres = {
      charbon: f.choix === 'accelerer' ? 'Charbon : la sortie s\'accélère' : f.choix === 'reporter' ? 'Charbon : la sortie repoussée' : 'Charbon : le calendrier de sortie maintenu',
      gaz: 'Centrales à gaz : le gouvernement tranche',
      nucleaire: 'Nucléaire : un programme fédéral de dix grands réacteurs',
      credits: f.actif ? 'Éolien et solaire : les crédits d\'impôt rétablis' : 'Éolien et solaire : fin des crédits d\'impôt',
    };
    ajouter(red, { id: `energie-${f.type}`, rubrique: 'economie', importance: f.type === 'nucleaire' || f.type === 'charbon' ? 6 : 4, notion: 'electricite', titre: titres[f.type], chapo: couper(f.texte, 300), regards: regardsPosture(red, troisContrastes(red), 'decision_energie') });
  }
}

/** Fin de partie : l'heure des bilans. */
function sujetsFin(red) {
  const { e } = red;
  if (!e.termine || !e.issue) return;
  const defaite = e.issue.type === 'defaite';
  ajouter(red, {
    id: 'fin', rubrique: 'politique', importance: 11, notion: null,
    titre: defaite ? 'Coup de tonnerre : la fin d\'un exécutif' : 'Fin de mandat : l\'heure du bilan', chapo: e.issue.texte ?? null,
    regards: regardsPosture(red, troisContrastes(red), defaite ? 'fin_defaite' : 'fin_mandat'),
  });
}

/** Brèves : le reste de l'actualité du trimestre (journal), hors sujets déjà traités. */
function breves(e, tour, sujets) {
  const deja = new Set(sujets.map((s) => s.journal).filter(Boolean));
  const exclus = /^(Réforme adoptée|Texte rejeté|Budget \d|Crédits de l'exercice|Notation — |Communication — |Mouvement social|Prise de fonctions|Bilan \d|Sommet du G7|Cohabitation — |Révision constitutionnelle)/;
  const titresCrises = sujets.filter((s) => s.id?.startsWith('crise-')).map((s) => s.journal);
  return e.journal
    // Les rendez-vous annuels reconduits (Choose France, OTAN) restent au journal, sans brève chaque année
    .filter((j) => duTour(j.tour, tour, e) && !['election', 'promesse'].includes(j.type) && !exclus.test(j.texte) && !deja.has(j.texte) && !titresCrises.some((t) => t && j.texte.startsWith(t)) && !/^[^—]*\(choix reconduit\) — /.test(j.texte))
    .map((j) => ({ rubrique: rubriqueBreve(j), texte: couper(j.texte, 220) }))
    .slice(0, BREVES_MAX);
}

function rubriqueBreve(j) {
  if (j.type === 'diplomatie') return 'monde';
  if (j.type === 'social') return 'societe';
  if (['bilan', 'finances', 'budget', 'marches', 'entreprises'].includes(j.type)) return 'economie';
  if (/^(Défense|Opération|Déploiements|Géopolitique|Sécurité intérieure|Guerre économique)/.test(j.texte)) return 'monde';
  if (/^(Produire en France|Commerce extérieur|État stratège|Fonds souverain)/.test(j.texte)) return 'economie';
  if (j.type === 'evenement') return classerTexte(j.texte);
  return 'politique';
}

/** « Préfixe : titre », ou « Préfixe — titre » si le titre contient déjà deux-points. */
const prefixer = (prefixe, titre) => `${prefixe}${/ : /.test(titre) ? ' —' : ' :'} ${titre}`;

/** Une compacte (gardée pour tout le mandat). */
const uneCompacte = (ed) => ({ tour: ed.tour, trimestre: ed.trimestre, titre: ed.une?.titre ?? '', rubrique: ed.une?.rubrique ?? null });

/** Climat médiatique de l'édition : nombre de regards favorables, mitigés, critiques. */
function climat(sujets) {
  const c = { favorables: 0, mitiges: 0, critiques: 0, moyenne: 0, n: 0 };
  for (const s of sujets) for (const r of s.regards ?? []) {
    const v = TONS[r.ton]?.valeur;
    if (v === null || v === undefined) continue;
    if (v > 0) c.favorables += 1; else if (v < 0) c.critiques += 1; else c.mitiges += 1;
    c.moyenne += v; c.n += 1;
  }
  c.moyenne = c.n ? c.moyenne / c.n : 0;
  return c;
}

function boucler(red, base) {
  const sujets = red.sujets.sort((a, b) => b.importance - a.importance);
  const une = sujets[0] ? { titre: sujets[0].titre, chapo: sujets[0].chapo, rubrique: sujets[0].rubrique, id: sujets[0].id } : { titre: 'Un trimestre sans secousse', chapo: null, rubrique: 'politique', id: null };
  return enMonnaie(red.e, { ...base, une, sujets, climat: climat(sujets) });
}

/** Attitude des titres envers l'exécutif : se rapproche des positions exprimées dans le trimestre. */
function majTonalites(e, red) {
  const t = e.presse.tonalites;
  for (const m of red.medias) {
    const vals = red.positions[m.id] ?? [];
    const actuel = t[m.id] ?? departMedia(e, m);
    t[m.id] = vals.length
      ? borner(0.8 * actuel + 0.2 * vals.reduce((s, x) => s + x, 0) / vals.length, -1, 1)
      : 0.95 * actuel + 0.05 * departMedia(e, m);
  }
}

function graineInitiale(e) {
  return (((e.graine ?? 1) ^ 0x27d4eb2f) >>> 0) || 1;
}

function structure(e) {
  return { graine: graineInitiale(e), editions: [], unes: [], tonalites: Object.fromEntries(mediasDuPays(e.pays).map((m) => [m.id, departMedia(e, m)])) };
}

/**
 * Édition de prise de fonctions : la situation de départ et ce que chaque
 * titre attend du nouvel exécutif.
 */
export function initialiserPresse(e) {
  e.presse = structure(e);
  const alea = creerAleatoire(e.presse.graine);
  const red = nouvelleRedaction(e, alea);
  const { ctx } = red;
  const f = e.finances ?? {}, m = e.macro ?? {};
  const titre = e.statique?.chefGouvernement?.titre ?? 'Chef du gouvernement';
  ajouter(red, {
    id: 'prise-de-fonctions', rubrique: 'politique', importance: 10, notion: 'cadrage',
    titre: 'Prise de fonctions : la presse vous attend au tournant',
    chapo: `Vous prenez vos fonctions de ${titre === 'Premier ministre' ? titre : titre.toLowerCase()}${campDe(e) && campDe(e).id !== CAMP_DEFAUT ? ` (${campDe(e).nom}, scénario fictif)` : ''} avec un déficit de ${nombrePresse(f.deficitRatio, 1)} % du PIB, une dette de ${nombrePresse(f.detteRatio, 0)} %, ${nombrePresse(m.chomage, 1)} % de chômage et une popularité de ${nombrePresse(e.social?.popularite, 0)} %.`,
  });
  ajouter(red, {
    id: 'depart-finances', rubrique: 'economie', importance: 6, notion: 'deficit',
    titre: `Finances publiques : un déficit de ${nombrePresse(f.deficitRatio, 1)} % du PIB à réduire`,
    chapo: `L'État emprunte à ${nombrePresse(f.taux10, 2)} % à 10 ans ; ${ctx.banque} fixe son taux directeur à ${nombrePresse(e.statique?.banqueCentrale === 'fed' ? e.monde?.tauxFed : e.monde?.tauxBCE, 2)} %.`,
  });
  ajouter(red, {
    id: 'depart-energie', rubrique: 'monde', importance: 5, notion: 'energie',
    titre: 'Énergie : le conflit dans le Golfe pèse toujours',
    chapo: `L'indice des prix de l'énergie est à ${nombrePresse(e.monde?.energie, 0)} (100 = avant la guerre en Iran) ; l'inflation atteint ${nombrePresse(m.inflation, 1)} %.`,
  });
  const elu = e.pays === 'etatsUnis' ? congresElu(e)?.resultat : null;
  if (elu) {
    ajouter(red, {
      id: 'depart-congres', rubrique: 'elections', importance: 7, notion: 'parlement',
      titre: 'Les démocrates ont gagné le Congrès : que peut encore faire {executif} ?',
      chapo: `Élu le 3 novembre 2026, le nouveau Congrès siège à partir du ${dateEnLettres(elu.entree)} : ${elu.chambre.DEM} démocrates sur 435 à la Chambre, ${elu.senat.DEM} sur 100 au Sénat. Ils ont obtenu ${nombrePresse(elu.voix.DEM, 1)} % des voix, contre ${nombrePresse(elu.voix.REP, 1)} % aux républicains.`,
    });
  }
  const prochain = prochaineElection(e);
  if (prochain) {
    const proj = projectionSecondTour(e);
    ajouter(red, {
      id: 'depart-election', rubrique: 'elections', importance: 4, notion: 'sondage',
      titre: prefixer('Prochain rendez-vous électoral', prochain.nom),
      chapo: `${prochain.dans === 0 ? 'Ce trimestre' : `Dans ${prochain.dans} trimestre${prochain.dans > 1 ? 's' : ''}`}.${proj ? ` Projection : votre camp à ${nombrePresse(proj.camp, 0)} %, ${proj.adversaire} à ${nombrePresse(100 - proj.camp, 0)} %.` : ''}`,
    });
  }
  const s = sondage(e, alea);
  if (s) { s.variation = 0; }
  const edition = boucler(red, {
    tour: 0, trimestre: 'Prise de fonctions', depart: true, sondage: s, breves: [],
    attentes: red.medias.map((x) => ({ media: x.id, texte: `${majuscule(x.attente ?? 'des résultats')}.` })),
    chiffres: chiffresCles(e),
  });
  e.presse.editions.push(edition);
  e.presse.unes.push(uneCompacte(edition));
  e.presse.graine = alea.etat();
  return e.presse;
}

function chiffresCles(e) {
  const h = e.historique?.at(-1) ?? {};
  return { croissanceA: h.croissanceA ?? e.macro?.croissanceAnnuelle, chomage: h.chomage ?? e.macro?.chomage, inflation: h.inflation ?? e.macro?.inflation, deficit: h.deficit ?? e.finances?.deficitRatio, dette: h.dette ?? e.finances?.detteRatio, taux10: h.taux10 ?? e.finances?.taux10, popularite: h.popularite ?? e.social?.popularite };
}

/**
 * Rédige l'édition du trimestre qui vient d'être joué.
 * @param {object} e      état après le tour (modifié : seul e.presse change)
 * @param {object} etat   état avant le tour (non modifié)
 * @param {object} decisions décisions du joueur pour ce trimestre
 */
export function majPresse(e, etat, decisions = {}) {
  // Sauvegardes antérieures au module : la presse commence maintenant
  if (!e.presse) e.presse = structure(e);
  const alea = creerAleatoire(e.presse.graine);
  const red = nouvelleRedaction(e, alea);
  red.etat = etat;
  sujetsFin(red);
  sujetsReformes(red, decisions);
  sujetsParlement(red);
  sujetsPromesses(red);
  sujetsRegions(red);
  sujetsEconomie(red, etat);
  sujetsMonde(red, etat);
  sujetsElections(red, etat);
  const s = sondage(e, alea, etat);
  sujetsSondages(red, s);
  sujetsSociete(red);
  sujetsEnergie(red);
  const tour = etat.tour;
  const edition = boucler(red, {
    tour, trimestre: etat.trimestre ? libellePeriodePartie(etat) : (e.historique.at(-1)?.trimestre ?? `Tour ${tour}`), sondage: s, chiffres: chiffresCles(e),
  });
  edition.breves = breves(e, tour, edition.sujets);
  for (const x of edition.sujets) delete x.journal;
  majTonalites(e, red);
  e.presse.editions.push(edition);
  if (e.presse.editions.length > ARCHIVES_PRESSE) e.presse.editions.splice(0, e.presse.editions.length - ARCHIVES_PRESSE);
  e.presse.unes.push(uneCompacte(edition));
  if (e.presse.unes.length > UNES_MAX) e.presse.unes.splice(0, e.presse.unes.length - UNES_MAX);
  e.presse.graine = alea.etat();
  return edition;
}

/**
 * Édition spéciale d'une alternance : le nouveau pouvoir, l'Assemblée (ou le Congrès) qui sort des urnes, ce qu'il
 * trouve en arrivant. L'attitude des titres repart de leur ligne éditoriale face au nouveau camp.
 */
export function editionPassation(e, { camp, part, legislatives, groupes }) {
  if (!e.presse) e.presse = structure(e);
  const alea = creerAleatoire(e.presse.graine);
  for (const m of mediasDuPays(e.pays)) e.presse.tonalites[m.id] = departMedia(e, m);
  const red = nouvelleRedaction(e, alea);
  const f = e.finances, m = e.macro, pol = e.politique;
  const us = e.pays === 'etatsUnis';
  const manque = pol.majorite - groupes;
  ajouter(red, {
    id: 'alternance', rubrique: 'politique', importance: 11, notion: 'election',
    titre: us ? `Alternance : un président ${camp.singulier} à la Maison-Blanche` : `Alternance : un gouvernement issu ${camp.issu}`,
    chapo: us ? `Élu avec ${nombrePresse(part, 1)} % du vote des deux grands partis, il prête serment le 20 janvier.`
      : `Le nouveau président, élu avec ${nombrePresse(part, 1)} % des voix, s'installe à l'Élysée. ${legislatives ? 'Il dissout aussitôt l\'Assemblée nationale.' : 'Il gouvernera avec l\'Assemblée en place, qui ne peut pas être dissoute deux fois en un an.'}`,
    regards: regardsPosture(red, troisContrastes(red), 'alternance'),
  });
  if (us) {
    ajouter(red, {
      id: 'alternance-congres', rubrique: 'elections', importance: 9, notion: 'election',
      titre: pol.gouvernementDivise ? `Congrès : le président devra convaincre les ${partiAdverse(e).pluriel}` : `Congrès : les ${camp.pluriel} tiennent les deux chambres`,
      chapo: `${groupes} sièges sur ${pol.sieges} à la Chambre, ${pol.senat[camp.id]} sur 100 au Sénat. ${pol.gouvernementDivise ? 'Aucune loi ne passera sans accord entre les deux partis.' : 'Mais il faut 60 voix au Sénat pour la plupart des lois, sauf les lois budgétaires de réconciliation.'}`,
    });
  } else if (legislatives) {
    ajouter(red, {
      id: 'alternance-legislatives', rubrique: 'elections', importance: 9, notion: 'election',
      titre: manque <= 0 ? `Législatives : ${groupes} sièges, une majorité absolue pour le président` : `Législatives : ${groupes} sièges, une majorité relative pour le président`,
      chapo: manque <= 0 ? `La majorité absolue est de ${pol.majorite} sièges : le nouveau gouvernement peut faire voter ses textes seul.` : `Il en manque ${manque} pour la majorité absolue (${pol.majorite}) : le nouveau gouvernement devra trouver des alliés, texte par texte.`,
    });
  }
  ajouter(red, {
    id: 'alternance-heritage', rubrique: 'economie', importance: 6, notion: 'deficit',
    titre: `Ce que trouve la nouvelle équipe : un déficit de ${nombrePresse(f.deficitRatio, 1)} % du PIB`,
    chapo: `Dette publique : ${nombrePresse(f.detteRatio, 0)} % du PIB. Chômage : ${nombrePresse(m.chomage, 1)} %. Inflation : ${nombrePresse(m.inflation, 1)} %. L'État ${us ? 'fédéral ' : ''}emprunte à ${nombrePresse(f.taux10, 2)} % à dix ans.`,
  });
  const edition = boucler(red, { tour: e.tour, trimestre: 'Passation de pouvoir', sondage: null, breves: [], chiffres: chiffresCles(e) });
  e.presse.editions.push(edition);
  if (e.presse.editions.length > ARCHIVES_PRESSE) e.presse.editions.splice(0, e.presse.editions.length - ARCHIVES_PRESSE);
  e.presse.unes.push(uneCompacte(edition));
  e.presse.graine = alea.etat();
  return edition;
}

/** Résumé pour l'interface : dernière édition, archives, titres et leur attitude envers l'exécutif. */
export function resumePresse(e) {
  if (!e?.presse) return null;
  const medias = mediasDuPays(e.pays).map((m) => ({ ...m, archetypeNom: ARCHETYPES[m.archetype].nom, attitude: e.presse.tonalites?.[m.id] ?? departMedia(e, m) }));
  return { editions: e.presse.editions, derniere: e.presse.editions.at(-1) ?? null, unes: e.presse.unes, medias };
}
