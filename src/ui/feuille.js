/**
 * Feuille de route, côté affichage : l'état d'une promesse en quelques mots,
 * sa place sur la piste, les points gagnés ou perdus, le verdict d'ensemble.
 * Fonctions pures, testées dans tests/feuille.test.js.
 */
import { blocageSignature, definitionPromesse, rupturesFeuilleDeRoute, valeurPromesse } from '../engine/index.js';
import { NOMS_GROUPES } from '../engine/promesses.js';

/** À qui l'on fait la promesse. */
export const HABITANTS = { france: 'les Français', allemagne: 'les Allemands', etatsUnis: 'les Américains' };

/** « deux promesses » : les nombres d'une feuille de route s'écrivent en lettres. */
const LETTRES = ['aucune', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
export const enLettres = (n) => LETTRES[n] ?? String(n);
export const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Où en est une promesse : une icône, quelques mots et un ton (bon, moyen,
 * mauvais, neutre). La couleur n'est jamais seule à porter l'information.
 */
export function etatPromesse(p) {
  if (p.statut === 'tenue') return { icone: '✓', texte: 'Tenue', ton: 'bon' };
  if (p.statut === 'partielle') return { icone: '◐', texte: 'Tenue en partie', ton: 'moyen' };
  if (p.statut === 'trahie') return { icone: '✗', texte: p.type === 'ligne' ? 'Rompue' : 'Non tenue', ton: 'mauvais' };
  if (p.statut === 'abandonnee') return { icone: '–', texte: 'Abandonnée', ton: 'mauvais' };
  if (p.statut === 'caduque') return { icone: '–', texte: 'Sans objet', ton: 'neutre' };
  if (p.type === 'ligne') {
    if (!p.alerte) return { icone: '✓', texte: 'Respectée', ton: 'bon' };
    return { icone: '!', texte: p.alerte.quand === 'maintenant' ? 'Va être rompue' : 'Menacée', ton: 'mauvais' };
  }
  if (p.allure === 'bonne') return { icone: '✓', texte: p.entier ? 'C\'est fait' : 'En bonne voie', ton: 'bon' };
  if (p.entier && p.allure === 'loin') return { icone: '!', texte: 'Hors de portée', ton: 'mauvais' };
  // Le jour de la signature, rien n'est encore en retard
  if (!p.annoncee && (p.entier ? !p.projection : p.allure === 'loin')) return { icone: '○', texte: 'Tout reste à faire', ton: 'neutre' };
  if (p.entier) return { icone: '◐', texte: 'En cours', ton: 'moyen' };
  return p.allure === 'juste' ? { icone: '◐', texte: 'À mi-chemin', ton: 'moyen' } : { icone: '!', texte: 'En retard', ton: 'mauvais' };
}

/**
 * Places (de 0 à 1) sur la piste d'un cap : à gauche, le moins bon ; à droite,
 * le mieux, quel que soit le sens de la mesure. La piste couvre le départ, la
 * pente sans décision, le jour, la projection et la cible.
 */
export function placesPiste(p) {
  const signe = p.sens === '<=' ? -1 : 1;
  const v = { depart: p.depart, tendance: p.tendance, jour: p.valeur, terme: p.projection, cible: p.cible };
  const utiles = Object.values(v).filter(Number.isFinite).map((x) => x * signe);
  const min = Math.min(...utiles), max = Math.max(...utiles);
  const marge = Math.max((max - min) * 0.1, 1e-6);
  const place = (x) => (Number.isFinite(x) ? (x * signe - min + marge) / (max - min + 2 * marge) : null);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, place(x)]));
}

/** Valeur d'un cap, sans « du PIB » : la promesse le dit déjà. */
export const valeurCourte = (id, x) => valeurPromesse(id, x).replace(/\s+du PIB$/, '');

/** Points par groupe, du plus concerné au moins concerné : [{ id, nom, points }]. */
export function pointsParGroupe(effets) {
  return Object.entries(effets ?? {}).filter(([, x]) => x).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([id, points]) => ({ id, nom: NOMS_GROUPES[id] ?? id, points }));
}

/** Nom d'un groupe sans article : « salariés ». */
export const sansArticle = (nom) => nom.replace(/^les /, '');

/** Une promesse avec son thème et son icône, pour l'afficher après son jugement. */
export function habiller(p) {
  const d = definitionPromesse(p.id);
  return { ...p, domaine: d.domaine, icone: d.icone, theme: d.theme };
}

/** Promesses jugées pendant le tour qui vient d'être joué, avec les points gagnés ou perdus. */
export function promessesJugees(apres) {
  return (apres.resultatsTour?.promesses ?? []).filter((r) => r.statut !== 'signee')
    .map((r) => ({ ...habiller(apres.promesses.liste.find((p) => p.id === r.id && p.signeTour === r.signeTour)), effets: r.effets }));
}

/**
 * Promesse que chaque choix d'un dossier romprait : { [choix]: slogan }. Une
 * simulation par choix. Si tous la rompent, ce n'est pas ce dossier qui est en cause.
 */
export function promessesEnJeu(partie, ev) {
  const parChoix = ev.choix.map((c) => ({ id: c.id, ruptures: rupturesFeuilleDeRoute(partie, { evenements: { [ev.id]: c.id } }).filter((r) => r.certaine) }));
  const enJeu = {};
  for (const x of parChoix) {
    const r = x.ruptures.find((a) => parChoix.some((y) => !y.ruptures.some((b) => b.id === a.id)));
    if (r) enJeu[x.id] = r.slogan;
  }
  return enJeu;
}

/** Verdict sur des promesses jugées ensemble, en une phrase, et l'avis du cabinet. */
export function verdictEnsemble(jugees) {
  const promesses = jugees.filter((p) => p.statut !== 'caduque');
  const n = promesses.length;
  if (!n) return { phrase: jugees.length > 1 ? 'Vos promesses n\'ont plus d\'objet.' : 'Votre promesse n\'a plus d\'objet.', avis: 'Le Gouvernement a changé de mains : on ne pourra pas vous le reprocher.', tenues: 0, partielles: 0, total: 0, reussi: true };
  const oui = promesses.filter((p) => p.statut === 'tenue').length;
  const demi = promesses.filter((p) => p.statut === 'partielle').length;
  const parole = (k) => `${majuscule(enLettres(k))} ${k > 1 ? 'promesses tenues' : 'promesse tenue'}`;
  let phrase;
  if (oui === n) phrase = n === 1 ? 'Promesse tenue.' : `${n === 2 ? 'Vos deux' : `Vos ${enLettres(n)}`} promesses sont tenues.`;
  else if (oui) phrase = `${parole(oui)} sur ${enLettres(n)}${demi ? `, ${enLettres(demi)} en partie` : ''}.`;
  else if (demi) phrase = n === 1 ? 'Promesse tenue en partie.' : `Aucune promesse entièrement tenue ; ${demi === n ? 'toutes le sont' : `${enLettres(demi)} ${demi > 1 ? 'le sont' : 'l\'est'}`} en partie.`;
  else phrase = n === 1 ? 'La promesse n\'est pas tenue.' : 'Aucune promesse tenue.';
  const reussi = oui + demi >= n * 2 / 3;
  const avis = oui === n ? 'Peu de gouvernements peuvent en dire autant. On s\'en souviendra dans l\'isoloir.' : reussi ? 'On retiendra surtout ce que vous avez tenu.' : 'Il faut l\'expliquer, et vite : c\'est la parole trahie que l\'on retient.';
  return { phrase, avis, tenues: oui, partielles: demi, total: n, reussi };
}

/** Part moyenne des promesses de campagne tenues dans les démocraties étudiées (Pétry et Collette, 2009). */
export const PART_REELLE = 67;
export const SOURCE_PART_REELLE = { texte: 'Pétry et Collette, 2009', url: 'https://link.springer.com/chapter/10.1007%2F978-0-387-89672-4_5' };

/** Faut-il proposer de signer ? 'premiere' (jamais signé), 'suite' (la précédente est jugée) ou null. */
export function invitationSignature(partie) {
  if (!partie || partie.termine || blocageSignature(partie)) return null;
  return partie.promesses ? 'suite' : 'premiere';
}
