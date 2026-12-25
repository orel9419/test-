/**
 * Pages produites à partir des données du jeu : catalogue des réformes (une page par
 * thème) et programmes des personnalités. Elles ne peuvent pas se périmer : une réforme
 * ajoutée au jeu apparaît ici à la construction suivante.
 */
import { REFORMES } from '../src/data/reformes.js';
import { PROGRAMMES, STATUTS_MESURE } from '../src/data/programmes.js';
import { appelAuJeu, boutonPartager, dateLongue, echapper as e, filAriane } from './gabarit.mjs';

/** Date de la situation décrite par les fiches de personnalités. À changer avec src/data/programmes.js. */
export const SITUATION_CANDIDATS = '2026-12-02';

/**
 * Thèmes du catalogue, dans l'ordre d'affichage : catégorie du jeu, nom, adresse.
 * `sujets` et `complement` précisent les thèmes dont les réformes ont une fiche d'impact.
 */
export const THEMES = [
  { id: 'retraites', nom: 'Retraites', adresse: 'retraites' },
  { id: 'capitalisation', nom: 'Retraites : capitalisation', adresse: 'capitalisation' },
  { id: 'travail', nom: 'Travail et emploi', adresse: 'travail' },
  { id: 'croissance', nom: 'Croissance et investissement', adresse: 'croissance' },
  {
    id: 'souverainete', nom: 'Souveraineté et puissance économique', adresse: 'souverainete',
    sujets: 'TVA sur les produits agricoles français, autosuffisance alimentaire, industrie, formation, épargne, métaux critiques, médicaments, batteries',
    complement: 'Les plans d\'investissement y distinguent l\'annonce, les crédits votés et la dépense réelle. Les plans pour l\'intelligence artificielle et le quantique sont dans le thème Secteurs stratégiques, la recherche financée par les excédents dans Recherche et innovation.',
  },
  {
    id: 'strategiques', nom: 'Secteurs stratégiques', adresse: 'strategiques',
    sujets: 'intelligence artificielle, technologies quantiques, semi-conducteurs, spatial, économie de guerre, cloud souverain, centres de données',
    complement: 'Les usines de puces et de munitions mettent ces secteurs à l\'abri des pénuries dans l\'onglet « Produire en France » du jeu ; l\'électricité des centres de données s\'ajoute à la trajectoire de l\'onglet Énergie.',
  },
  {
    id: 'recherche', nom: 'Recherche et innovation', adresse: 'recherche',
    sujets: 'crédits de la recherche publique, recherche financée par les excédents, accueil des chercheurs, agence pour l\'innovation de rupture',
    complement: 'Les crédits de recherche alimentent le stock de connaissances du jeu, qui soutient la croissance potentielle avec plusieurs années de retard.',
  },
  {
    id: 'competitivite', nom: 'Compétitivité et exportations', adresse: 'competitivite',
    sujets: 'impôts de production, charges sur les salaires, zones industrielles, banque des exportations, filières exportatrices, pays émergents, délais administratifs',
    complement: 'Leur effet sur la balance commerciale se suit année après année dans l\'onglet « Commerce » du jeu. Les réformes du même ensemble sur les mathématiques et les ingénieurs sont dans le thème Éducation, celles sur le nucléaire et le stockage dans le thème Énergie et climat.',
  },
  { id: 'depenses', nom: 'Baisse des dépenses', adresse: 'depenses' },
  { id: 'fiscalite', nom: 'Fiscalité et entreprises', adresse: 'fiscalite' },
  { id: 'sante', nom: 'Santé', adresse: 'sante' },
  { id: 'protection_sociale', nom: 'Protection sociale', adresse: 'protection-sociale' },
  { id: 'fonction_publique', nom: 'Fonction publique', adresse: 'fonction-publique' },
  { id: 'energie', nom: 'Énergie et climat', adresse: 'energie' },
  { id: 'education', nom: 'Éducation', adresse: 'education' },
  { id: 'securite', nom: 'Sécurité et justice', adresse: 'securite' },
  { id: 'immigration', nom: 'Immigration', adresse: 'immigration' },
  { id: 'logement', nom: 'Logement', adresse: 'logement' },
  { id: 'agriculture', nom: 'Agriculture', adresse: 'agriculture' },
  { id: 'outre_mer', nom: 'Outre-mer', adresse: 'outre-mer' },
  { id: 'institutions', nom: 'Institutions', adresse: 'institutions' },
  { id: 'dette', nom: 'Dette et patrimoine public', adresse: 'dette' },
  { id: 'regles', nom: 'Règles budgétaires', adresse: 'regles' },
  { id: 'defense', nom: 'Défense', adresse: 'defense' },
  { id: 'infrastructures', nom: 'Infrastructures et transports', adresse: 'infrastructures' },
];

const duTheme = (id) => REFORMES.filter((r) => r.categorie === id);
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const minuscule = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Au-delà, les moteurs de recherche coupent : l'essentiel d'abord. */
const DESCRIPTION_MAX = 160;

/** Coupe au dernier mot entier : une description de moteur de recherche ne finit pas au milieu d'un mot. */
export function couper(texte, max) {
  if (texte.length <= max) return texte;
  const court = texte.slice(0, max - 1);
  return `${court.slice(0, Math.max(court.lastIndexOf(' '), max / 2)).replace(/[\s,;:(«]+$/, '')}…`;
}

/** Thèmes du jeu absents du site : la construction s'arrête plutôt que d'oublier des réformes. */
export function themesOublies() {
  return [...new Set(REFORMES.map((r) => r.categorie))].filter((c) => !THEMES.some((t) => t.id === c));
}

const PAYS = { france: '🇫🇷 France', allemagne: '🇩🇪 Allemagne', etatsUnis: '🇺🇸 États-Unis' };
const paysDe = (r) => (r.pays === 'tous' ? '🇫🇷 🇩🇪 🇺🇸 Tous les pays' : r.pays.map((p) => PAYS[p]).join(' · '));
const lienExterieur = (s) => `<a href="${e(s.url)}" rel="noopener noreferrer" target="_blank">${e(s.texte)}</a>`;

/** Ancre d'une réforme. Deux pays peuvent partager un identifiant (le service militaire) : le second porte son pays. */
const ancreDe = (r) => (REFORMES.find((x) => x.id === r.id) === r ? r.id : `${r.id}-${[r.pays].flat().join('-')}`);

function fiche(r) {
  return [
    `<article class="fiche-reforme" id="${ancreDe(r)}">`,
    `<h2>${e(r.nom)}</h2><p class="fiche-pays">${paysDe(r)}</p>`,
    `<p class="fiche-resume">${e(r.resume)}</p>`,
    r.pedagogie ? `<p>${e(r.pedagogie)}</p>` : '',
    `<details><summary>Options proposées dans le jeu (${r.options.length})</summary><ul>${r.options.map((o) => `<li>${e(o.nom)}</li>`).join('')}</ul></details>`,
    r.fiche ? `<details><summary>Fiche d'impact (${r.fiche.length} points)</summary><dl class="fiche-impact-site">${r.fiche.map(([t, x]) => `<dt>${e(t)}</dt><dd>${e(x)}</dd>`).join('')}</dl></details>` : '',
    r.sources?.length ? `<div class="fiche-sources"><p>Sources</p><ul>${r.sources.map((s) => `<li>${lienExterieur(s)}</li>`).join('')}</ul></div>` : '',
    '</article>',
  ].filter(Boolean).join('\n');
}

const carteTheme = (t, avecMot) => `<a class="carte-theme" href="@/reformes/${t.adresse}/"><strong>${e(t.nom)}</strong><span>${avecMot ? pluriel(duTheme(t.id).length, 'réforme') : duTheme(t.id).length}</span></a>`;

export const NOMBRE_REFORMES = REFORMES.length;
export const NOMBRE_SOURCEES = REFORMES.filter((r) => r.sources?.length).length;

function pageTheme(t, { espace }) {
  const liste = duTheme(t.id);
  const avecImpact = Boolean(t.sujets);
  const description = `${t.nom} : ${pluriel(liste.length, 'réforme')} à tester dans le jeu, avec options${avecImpact ? ', fiche d\'impact' : ''} et sources. ${avecImpact ? `${majuscule(t.sujets)}.` : liste.map((r) => r.nom).join(' · ')}`;
  const chapo = `${liste.length > 1 ? `${liste.length} réformes de ce thème, telles qu'elles se présentent` : 'Une réforme de ce thème, telle qu\'elle se présente'} dans le jeu${avecImpact ? `, avec leur fiche d'impact : coûts, financement, déficit, croissance, emploi, réactions et risques. ${t.complement}` : '.'}`;
  const titre = `Réformes : ${minuscule(t.nom)} (${liste.length})`;
  const milieu = Math.max(3, Math.floor(liste.length / 2));
  const fiches = liste.map((r, i) => fiche(r) + (i === milieu - 1 && liste.length > 6 ? espace('article-milieu') : '')).join('');
  return {
    chemin: `reformes/${t.adresse}/`,
    titre,
    description: couper(description, DESCRIPTION_MAX),
    etapes: [['reformes/', 'Réformes'], [null, t.nom]],
    corps: `<div class="site-largeur page-contenu article">${filAriane([['reformes/', 'Réformes'], [null, t.nom]])}<header class="page-titre"><p class="surtitre">Réformes</p><h1>${e(t.nom)}</h1><p class="chapo">${e(chapo)}</p>${boutonPartager}</header>
<div class="prose fiches">${fiches}</div>
${espace('article-fin')}${appelAuJeu('À vous de trancher', 'Choisissez une option, trouvez une majorité, assumez le coût : la réforme est dans le jeu.')}
<nav class="themes-voisins" aria-label="Autres thèmes"><h2>Autres thèmes</h2><div class="grille-themes">${THEMES.filter((x) => x.id !== t.id).map((x) => carteTheme(x, false)).join('')}</div></nav></div>`,
  };
}

function pageCatalogue() {
  const titre = `Catalogue des ${NOMBRE_REFORMES} réformes du jeu`;
  return {
    chemin: 'reformes/',
    titre,
    description: `Retraites, travail, fiscalité, énergie, santé, défense… Les ${NOMBRE_REFORMES} réformes que vous pouvez proposer dans le jeu, expliquées, avec leurs options et leurs sources.`,
    etapes: [[null, 'Réformes']],
    corps: `<div class="site-largeur page-contenu">${filAriane([[null, 'Réformes']])}<header class="page-titre"><p class="surtitre">Catalogue</p><h1>Les ${NOMBRE_REFORMES} réformes du jeu</h1><p class="chapo">Chaque réforme est présentée telle qu'elle apparaît dans le jeu : l'enjeu, l'explication et les options possibles. ${NOMBRE_SOURCEES} d'entre elles renvoient directement à leurs sources (rapports publics, études, programmes). Les effets chiffrés dans le jeu sont des hypothèses de modélisation, documentées.</p></header>
<div class="grille-themes">${THEMES.map((t) => carteTheme(t, true)).join('')}</div>
${appelAuJeu('Faites-les voter', 'Proposer une réforme ne suffit pas : il faut une majorité, un budget et l\'opinion. Essayez dans le jeu.')}
</div>`,
  };
}

// --- Programmes des personnalités -------------------------------------------------

/** Ordre alphabétique du nom de famille (« de Villepin » se classe à V). */
const nomDeFamille = (p) => p.nom.replace(/^\S+\s/, '').replace(/^de\s/, '');
export const CANDIDATS = [...PROGRAMMES].sort((a, b) => nomDeFamille(a).localeCompare(nomDeFamille(b), 'fr'));
const adresseCandidat = (p) => p.id.replace(/_/g, '-');
/** Réforme citée par un programme : la version française quand plusieurs pays partagent l'identifiant. */
const parId = (id) => REFORMES.find((r) => r.id === id && (r.pays === 'tous' || r.pays.includes('france'))) ?? REFORMES.find((r) => r.id === id);
const themeDe = (r) => THEMES.find((t) => t.id === r.categorie);

const NOTICE_LECTURE = `<aside class="note-neutre"><strong>Comment lire ces fiches.</strong> Chaque fiche résume quelques mesures emblématiques à partir des sources citées, sans citation inventée. Le jeu relie chaque mesure à la réforme la plus proche de son catalogue, ce qui simplifie parfois la proposition : le texte le précise alors. Les personnalités sont présentées dans l'ordre alphabétique et de la même manière ; ces fiches ne constituent ni un soutien ni une critique. Situation au ${dateLongue(SITUATION_CANDIDATS)}.</aside>`;

const carteCandidat = (p, avecMesures) => `<a class="carte-candidat" style="--couleur:${p.couleur}" href="@/candidats-2027/${adresseCandidat(p)}/"><strong>${e(p.nom)}</strong><span class="carte-candidat-mouvement">${e(p.mouvement)}</span>${avecMesures ? `<span class="carte-candidat-mesures">${pluriel(p.mesures.length, 'mesure')}</span>` : ''}</a>`;

function mesure(m) {
  const r = parId(m.reforme);
  if (!r) throw new Error(`mesure sans réforme : ${m.reforme}`);
  const option = r.options.find((o) => o.id === m.option);
  return `<li class="mesure"><p>${e(m.texte)}</p><p class="mesure-meta"><span class="statut-mesure statut-${m.statut}">${e(STATUTS_MESURE[m.statut])}</span> · Dans le jeu : <a href="@/reformes/${themeDe(r).adresse}/#${ancreDe(r)}">${e(r.nom)}</a>${option ? ` (${e(option.nom)})` : ''}</p></li>`;
}

function pageCandidat(p, { espace }) {
  const titre = `${p.nom} : programme pour la présidentielle 2027`;
  return {
    chemin: `candidats-2027/${adresseCandidat(p)}/`,
    titre,
    type: 'article',
    description: `${p.nom} (${p.mouvement}) : ses ${p.mesures.length} principales mesures pour la présidentielle 2027, résumées et sourcées, à tester dans le jeu.`,
    etapes: [['candidats-2027/', 'Candidats 2027'], [null, p.nom]],
    corps: `<article class="site-largeur page-contenu article">${filAriane([['candidats-2027/', 'Candidats 2027'], [null, p.nom]])}
<header class="page-titre fiche-candidat" style="--couleur:${p.couleur}"><p class="surtitre">Présidentielle 2027 · ${e(p.mouvement)}</p><h1>${e(p.nom)}</h1><p class="chapo">${e(p.resume)}</p><p class="article-meta">Situation au ${dateLongue(SITUATION_CANDIDATS)} : ${e(p.statut)}${boutonPartager}</p></header>
<div class="prose"><h2>Mesures emblématiques</h2><ul class="liste-mesures">${p.mesures.map(mesure).join('')}</ul><h2>Sources</h2><ul>${p.sources.map((s) => `<li>${lienExterieur(s)}</li>`).join('')}</ul></div>
${NOTICE_LECTURE}
${espace('article-fin')}${appelAuJeu('Faites voter ce programme', 'Dans le jeu, proposez ce programme entier au Parlement : le jeu estime ses chances de vote, son coût et ses effets sur deux ans.')}
<nav class="themes-voisins" aria-label="Autres personnalités"><h2>Les autres programmes</h2><div class="grille-candidats">${CANDIDATS.filter((x) => x !== p).map((x) => carteCandidat(x, false)).join('')}</div></nav>
</article>`,
  };
}

function pageCandidats() {
  const n = CANDIDATS.length;
  return {
    chemin: 'candidats-2027/',
    titre: `Présidentielle 2027 : les programmes de ${n} personnalités`,
    description: `Les principales mesures de ${n} personnalités candidates à la présidentielle 2027, résumées et sourcées, à tester dans le jeu.`,
    etapes: [[null, 'Candidats 2027']],
    corps: `<div class="site-largeur page-contenu">${filAriane([[null, 'Candidats 2027']])}<header class="page-titre"><p class="surtitre">Présidentielle 2027</p><h1>Les programmes de ${n} personnalités</h1><p class="chapo">Les mesures emblématiques de chaque personnalité, telles qu'elles figurent dans le jeu, avec leurs sources. Dans le jeu, proposez un programme entier au Parlement et voyez ce qu'il produit.</p></header>
${NOTICE_LECTURE}
<div class="grille-candidats">${CANDIDATS.map((p) => carteCandidat(p, true)).join('')}</div>
<p class="petit muet">Plus de trente personnalités se sont déclarées candidates. Le jeu retient celles dont les propositions sont documentées par des sources publiques précises ; la liste officielle ne sera connue qu'après la validation des parrainages par le Conseil constitutionnel.</p>
${appelAuJeu('Testez-les dans le jeu', 'Rubrique Gouverner, onglet Réformes : proposez un programme entier au Parlement et mesurez ses effets.')}
</div>`,
  };
}

/** Toutes les pages tirées des données du jeu. `outils.espace(id)` place un emplacement publicitaire (vide s'il est inactif). */
export function pagesDuCatalogue(outils) {
  const oublies = themesOublies();
  if (oublies.length) throw new Error(`thèmes du jeu absents du site : ${oublies.join(', ')} (site/catalogue.mjs)`);
  return [
    pageCatalogue(), ...THEMES.map((t) => pageTheme(t, outils)),
    pageCandidats(), ...CANDIDATS.map((p) => pageCandidat(p, outils)),
  ];
}
