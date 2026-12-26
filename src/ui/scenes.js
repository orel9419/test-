/**
 * Scènes jouées entre la validation du tour et le bilan : les votes au
 * Parlement (hémicycle, 49.3, motion de censure) et les soirées électorales.
 *
 * Module pur : il relit ce que le moteur a déjà décidé et prépare l'ordre dans
 * lequel on le révèle. Aucune scène ne change le résultat, et aucun chiffre
 * n'est inventé pour l'affichage.
 */
import { trimestreDuTour, moisDuTrimestre } from '../engine/calendrier.js';
import { campDe, familleCamp, FAMILLES_COURT, adversairePresidentielle, partiPresident, partiAdverse } from '../engine/camps.js';
import { FAMILLES } from '../engine/opinion.js';
import { mediasDuPays } from '../engine/presse.js';
import { combien, enumeration, mot } from '../engine/accord.js';
import { groupesOrdonnes } from './composants/Hemicycle.jsx';

const NB = '\u00a0';
const pc = (x) => `${x.toFixed(1).replace('.', ',')}${NB}%`;
const voix = (n) => `${n}${NB}voix`;

/** Couleurs des familles et des partis, choisies pour rester lisibles sur le fond sombre des scènes. */
export const COULEURS_SCENE = {
  RN: '#8098f8', centre: '#f2b630', LR: '#4aa5e8', gauche: '#f0609a', LFI: '#c9337a', ecolos: '#57b25c', autres: '#9aa6b8',
  DEM: '#4f8ff0', REP: '#e8544a', CDUCSU: '#d9dee6', AFD: '#3fb0e0', SPD: '#ee4b4b', GRUENE: '#5cb04a', LINKE: '#d2559a',
  oui: '#2fc6a4', non: '#ff7a5c', camp: '#f2b630', adversaire: '#8098f8',
};

// ---------------------------------------------------------------------------
// Votes
// ---------------------------------------------------------------------------

const LIEUX = {
  france: 'Assemblée nationale', allemagne: 'Bundestag', etatsUnis: 'Chambre des représentants',
};

/** Voix pour et contre d'un groupe, défections comprises. */
function voixDuGroupe(pays, d) {
  if (typeof d.vote === 'string' && /^\d+ pour$/.test(d.vote)) { const pour = parseInt(d.vote, 10); return { pour, contre: d.sieges - pour }; }
  const def = d.defections ?? 0;
  if (pays === 'etatsUnis') return d.vote === 'pour' ? { pour: d.sieges - def, contre: def } : { pour: def, contre: d.sieges - def };
  if (d.vote === 'pour') return { pour: d.sieges - def, contre: def };
  if (d.vote === 'contre') return { pour: 0, contre: d.sieges };
  return { pour: 0, contre: 0 };
}

/** Le vote d'un groupe en toutes lettres, défections comprises : « 16 contre », « 79 pour, 136 contre ». */
export function positionDuGroupe(g) {
  const abstentions = g.sieges - g.pour - g.contre;
  return [[g.pour, 'pour'], [g.contre, 'contre'], [abstentions, abstentions > 1 ? 'abstentions' : 'abstention']]
    .filter(([n]) => n > 0).map(([n, nom]) => `${n} ${nom}`).join(', ');
}

/**
 * Groupe sans lequel le résultat aurait été différent : un groupe hors du
 * gouvernement, de préférence celui qu'on ne pouvait pas deviner (les pivots).
 */
export function groupeDecisif(groupes, adopte) {
  const marge = groupes.reduce((s, g) => s + g.pour - g.contre, 0);
  const candidats = groupes.filter((g) => {
    if (g.posture === 'gouvernement' || g.sieges === 0) return false;
    // Adopté : ce groupe s'est abstenu ou a voté pour, et son vote contre (ou son abstention) suffisait à renverser l'issue
    if (adopte) return g.pour > g.contre ? marge - (g.pour - g.contre) <= 0 : g.pour === 0 && g.contre === 0 && marge - g.sieges <= 0;
    // Rejeté : ce groupe a voté contre ou s'est abstenu, et l'inverse aurait suffi
    return g.contre > g.pour ? marge + (g.contre - g.pour) > 0 : g.pour === 0 && g.contre === 0 && marge + g.sieges > 0;
  });
  const rang = { pivot: 0, soutien: 1, opposition: 2 };
  return candidats.sort((a, b) => (rang[a.posture] ?? 3) - (rang[b.posture] ?? 3) || a.sieges - b.sieges)[0] ?? null;
}

/**
 * Ordre de révélation : les écarts restent serrés le plus longtemps possible,
 * et le groupe décisif parle en dernier.
 */
export function ordreSuspense(groupes, dernier = null) {
  const reste = groupes.filter((g) => g.sieges > 0 && g.id !== dernier);
  const ordre = [];
  let ecart = 0;
  while (reste.length) {
    // D'abord les groupes dont le vote ne surprend personne (gouvernement, puis opposition), à écart le plus faible
    const niveau = Math.min(...reste.map((g) => (g.posture === 'pivot' || g.posture === 'soutien' ? 1 : 0)));
    const jouables = reste.filter((g) => (g.posture === 'pivot' || g.posture === 'soutien' ? 1 : 0) === niveau);
    jouables.sort((a, b) => Math.abs(ecart + a.pour - a.contre) - Math.abs(ecart + b.pour - b.contre) || b.sieges - a.sieges);
    const g = jouables[0];
    ordre.push(g.id);
    ecart += g.pour - g.contre;
    reste.splice(reste.indexOf(g), 1);
  }
  if (dernier) ordre.push(dernier);
  return ordre;
}

const dateScene = (partie, tour) => {
  const t = trimestreDuTour(partie, tour);
  return `${moisDuTrimestre(t)} ${t.annee}`;
};

function sceneVote(avant, apres, v) {
  const pays = apres.pays;
  const senat = /Sénat/.test(v.texte);
  const congres = /Congrès/.test(v.texte);
  const budget = /^(Budget|Crédits)/.test(v.texte);
  const posture = (id) => avant.politique.groupes.find((g) => g.id === id)?.posture;
  const seuil = senat ? (v.adopte && v.pour < 60 ? 50 : 60) : null;
  let groupes;
  if (v.detail?.length && !congres) {
    const parId = Object.fromEntries(v.detail.map((d) => [d.id, d]));
    const connus = v.detail.map((d) => ({ ...(apres.politique.groupes.find((g) => g.id === d.id) ?? { id: d.id, couleur: '#9aa6b8' }), sieges: d.sieges }));
    groupes = groupesOrdonnes(pays, connus).filter((g) => g.sieges > 0).map((g) => {
      const vote = parId[g.id].vote;
      return { ...g, ...voixDuGroupe(pays, parId[g.id]), vote: ['pour', 'contre', 'abstention'].includes(vote) ? vote : 'partage', posture: posture(g.id) };
    });
  } else {
    // Scrutin dont on ne garde que les totaux (Congrès de Versailles, anciennes sauvegardes)
    groupes = [['pour', 'Pour', v.pour], ['abstention', 'Abstention', v.abstention], ['contre', 'Contre', v.contre]].filter((x) => x[2] > 0)
      .map(([id, nom, n]) => ({ id, nom, sieges: n, couleur: '#9aa6b8', vote: id, pour: id === 'pour' ? n : 0, contre: id === 'contre' ? n : 0, posture: 'opposition' }));
  }
  const motion = (apres.politique.motions ?? []).find((m) => m.tour === v.tour && m.article === '49.3' && m.texte === v.texte) ?? null;
  const decisif = seuil || congres ? null : groupeDecisif(groupes, v.adopte);
  const marge = Math.abs(v.pour - v.contre);
  const b = budget ? apres.resultatsTour?.budget : null;
  const nomTexte = budget ? (pays === 'etatsUnis' ? 'Les crédits fédéraux' : 'Le budget') : congres ? 'La révision' : /confiance/i.test(v.texte) ? 'La confiance' : 'Le texte';
  const feminin = /^La /.test(nomTexte);
  const pluriel = /^Les /.test(nomTexte);
  const accord = (m) => `${pluriel ? 'sont' : 'est'} ${m}${feminin ? 'e' : ''}${pluriel ? 's' : ''}`;
  let conclusion;
  // Crédits fédéraux : la Chambre ne suffit pas, il faut encore 60 sénateurs
  const auSenat = budget && !senat && v.adopte && Number.isFinite(v.senat) ? v.senat : null;
  if (auSenat !== null) conclusion = `La Chambre adopte les crédits, avec ${voix(marge)} d'avance. ${auSenat >= 60 ? `Le Sénat suit : ${voix(auSenat)} sur les 60 nécessaires.` : 'Reste le Sénat, où il en faut 60.'}`;
  else if (v.adopte) conclusion = `${nomTexte} ${accord('adopté')} ${seuil ? `avec ${voix(v.pour)} sur les ${seuil} nécessaires` : marge <= 40 ? `à ${voix(marge)} près` : `avec ${voix(marge)} d'avance`}.`;
  else if (motion) conclusion = `Il manque ${voix(marge + 1)}. Un vote ferait tomber le texte.`;
  else if (seuil) conclusion = `Il fallait ${voix(seuil)} pour clore les débats : il en manque ${seuil - v.pour}.`;
  else conclusion = `${nomTexte} ${accord('rejeté')} : ${marge === 0 ? 'égalité des voix' : `il manque ${voix(marge + 1)}`}.`;
  let suite = null;
  if (!v.adopte && budget && b?.procedure === 'ordonnances' && b.adopte) suite = 'Vous passez outre : le budget est mis en œuvre par ordonnances (article 47). C\'est légal, jamais tenté sous la Ve République, et très contesté.';
  else if (!v.adopte && budget && !motion) suite = pays === 'etatsUnis' ? 'Sans loi de crédits, les services fédéraux non essentiels ferment.' : pays === 'france' ? 'Une loi spéciale reconduit les crédits et les impôts de l\'année précédente.' : 'Le pays passe en gestion budgétaire provisoire, sur la base de l\'année précédente.';
  return {
    type: 'vote', cle: `vote-${v.tour}-${v.texte}`, tour: v.tour, pays,
    lieu: senat ? 'Sénat des États-Unis' : congres ? 'Congrès du Parlement, à Versailles' : LIEUX[pays] ?? 'Parlement',
    date: dateScene(avant, v.tour),
    titre: budget ? v.texte.replace(' (Sénat)', '') : congres ? 'Révision constitutionnelle' : /confiance/i.test(v.texte) ? 'Question de confiance' : 'Votre projet de loi',
    pointage: !!motion,
    groupes, ordre: ordreSuspense(groupes, decisif?.id ?? null), decisif: decisif?.id ?? null,
    pour: v.pour, contre: v.contre, abstention: v.abstention ?? 0, seuil, adopte: v.adopte, conclusion, suite, resteSenat: auSenat !== null && auSenat < 60,
    motion: motion ? sceneMotion(motion, groupes, nomTexte) : null,
  };
}

/** Dépouillement de la motion : les plus gros groupes d'abord, le compteur grimpe vers la majorité absolue. */
function sceneMotion(m, groupes, nomTexte = 'Le texte') {
  const votants = [...m.detail].sort((a, b) => b.sieges - a.sieges);
  const manque = m.majorite - m.voix;
  return {
    article: m.article, voix: m.voix, majorite: m.majorite, adoptee: m.adoptee,
    votants: votants.map((v) => ({ ...v, nom: groupes.find((g) => g.id === v.id)?.nom ?? v.id, couleur: groupes.find((g) => g.id === v.id)?.couleur })),
    conclusion: m.adoptee
      ? `La censure est votée avec ${voix(m.voix)}, il en fallait ${m.majorite}. Le gouvernement est renversé${m.article === '49.3' ? ' et son texte tombe avec lui' : ''}.`
      : `La censure est rejetée : il lui a manqué ${voix(manque)}. ${nomTexte} est considéré comme adopté, sans vote.`,
  };
}

/** Motion de censure déposée par l'opposition elle-même (article 49, alinéa 2). */
function sceneCensureSpontanee(avant, apres, m) {
  const groupes = groupesOrdonnes(apres.pays, avant.politique.groupes).filter((g) => g.sieges > 0).map((g) => ({ ...g, pour: 0, contre: 0, vote: 'abstention', posture: avant.politique.groupes.find((x) => x.id === g.id)?.posture }));
  return {
    type: 'censure', cle: `censure-${m.tour}`, tour: m.tour, pays: apres.pays, lieu: LIEUX[apres.pays], date: dateScene(avant, m.tour),
    titre: 'Motion de censure', groupes, motion: sceneMotion(m, groupes),
  };
}

// ---------------------------------------------------------------------------
// Élections
// ---------------------------------------------------------------------------

/** Nom de la chaîne qui couvre la soirée (médias fictifs du jeu). */
export function chaineInfo(pays) {
  return mediasDuPays(pays).find((m) => m.archetype === 'populaire')?.nom ?? 'En Continu';
}

/** Couleur d'une ligne de résultat d'après son nom (les résultats du moteur ne portent que le nom). */
function couleurResultat(pays, nom) {
  const fr = Object.entries(FAMILLES.france).find(([, f]) => f.nom === nom)?.[0];
  if (fr) return COULEURS_SCENE[fr];
  const autres = { 'Droite (LR)': 'LR', 'Gauche (union)': 'gauche', Divers: 'autres', 'CDU/CSU': 'CDUCSU', AfD: 'AFD', SPD: 'SPD', Verts: 'GRUENE', 'Die Linke': 'LINKE', Démocrates: 'DEM', Républicains: 'REP', Oui: 'oui', Non: 'non' };
  return COULEURS_SCENE[autres[nom]] ?? COULEURS_SCENE.autres;
}

const NOMS_ALLEMANDS = { CDUCSU: 'CDU/CSU', AFD: 'AfD', SPD: 'SPD', GRUENE: 'Verts', LINKE: 'Die Linke', FDP: 'FDP', BSW: 'BSW', autres: 'Autres' };

/** Nom, dans les résultats, du camp du joueur. */
function nomDuCamp(partie) {
  if (partie.pays === 'allemagne') return ['CDU/CSU'];
  if (partie.pays === 'etatsUnis') return [partiPresident(partie).court];
  const fam = familleCamp(partie);
  const blocs = { RN: 'RN et alliés', centre: 'Bloc central', LR: 'Droite (LR)', gauche: 'Gauche (union)', LFI: 'Gauche (union)', ecolos: 'Gauche (union)' };
  return [FAMILLES.france[fam]?.nom, blocs[fam]].filter(Boolean);
}

function base(avant, apres, tour) {
  return { type: 'election', tour, pays: apres.pays, chaine: chaineInfo(apres.pays), date: dateScene(avant, tour) };
}

/** Second tour de la présidentielle française : un duel, votre camp face à son adversaire. */
function scenePresidentielle(avant, apres, p) {
  const adv = adversairePresidentielle(avant);
  const camp = campDe(avant);
  const tour = [avant.tour, avant.tour + 1].find((t) => { const x = trimestreDuTour(avant, t); return x.annee === p.annee && x.t === 2; }) ?? avant.tour;
  const famille = familleCamp(avant);
  const adversaire = famille === 'RN' ? 'centre' : 'RN';
  return {
    ...base(avant, apres, tour), genre: 'presidentielle', cle: `presidentielle-${p.annee}`, titre: `Présidentielle ${p.annee}`, sousTitre: 'Second tour',
    duel: [
      { nom: 'Votre camp', detail: camp?.court ?? '', part: p.part, couleur: COULEURS_SCENE[famille] ?? COULEURS_SCENE.camp, camp: true },
      { nom: famille === 'RN' ? 'Front républicain' : 'RN', detail: famille === 'RN' ? 'candidature commune' : 'Rassemblement national', part: 100 - p.part, couleur: COULEURS_SCENE[adversaire], camp: false },
    ],
    victoire: p.victoire,
    annonce: p.victoire ? `Votre camp l'emporte avec ${pc(p.part)}` : `${adv.vainqueur.charAt(0).toUpperCase()}${adv.vainqueur.slice(1)} l'emporte avec ${pc(100 - p.part)}`,
    resume: p.victoire ? 'Place aux législatives, qui diront si votre camp dispose d\'une majorité pour gouverner.' : 'Votre camp perd l\'Élysée. Le nouveau président va former un gouvernement de son bord et demander aux électeurs une Assemblée qui le soutienne.',
  };
}

function sceneFederale(avant, apres, s) {
  const sieges = Object.fromEntries(apres.politique.groupes.map((g) => [g.id, g.sieges]));
  const barres = Object.entries(s.intentions).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({ nom: NOMS_ALLEMANDS[k] ?? k, part: v, sieges: sieges[k] || undefined, couleur: COULEURS_SCENE[k] ?? COULEURS_SCENE.autres, camp: k === 'CDUCSU' }));
  return {
    ...base(avant, apres, s.tour), genre: 'legislatives', cle: `federale-${s.tour}`, titre: 'Élections fédérales', sousTitre: 'Bundestag', barres, majorite: 316, total: 630,
    victoire: s.victoire,
    annonce: s.victoire ? 'Vous restez à la chancellerie' : 'Vous perdez la chancellerie',
    resume: s.victoire ? `Une coalition ${enumeration(s.coalition.map((k) => NOMS_ALLEMANDS[k] ?? k))} dispose de la majorité.`
      : s.coalition ? 'La CDU/CSU n\'est plus le premier parti hors AfD : la chancellerie revient à celui qui la devance.'
        : 'Aucune majorité ne se dessine autour de la CDU/CSU sans l\'AfD.',
  };
}

const TITRES = {
  legislatives: 'Élections législatives', regionales: 'Régionales et départementales', municipales: 'Élections municipales', europeennes: 'Élections européennes',
  mi_mandat: 'Élections de mi-mandat', presidentielle: 'Élection présidentielle', referendum: 'Référendum', landtag: 'Élections régionales',
};

function sceneScrutin(avant, apres, r) {
  const camp = nomDuCamp(avant);
  const s = { ...base(avant, apres, r.tour), genre: r.type, cle: `${r.type}-${r.tour}-${r.nom}`, titre: TITRES[r.type] ?? r.nom, victoire: r.victoireCamp, resume: r.resume.charAt(0).toUpperCase() + r.resume.slice(1) };
  if (r.type === 'landtag') {
    if (!r.laender?.length) return null;
    const perdus = r.laender.filter((l) => !l.conserve).length;
    return {
      ...s, victoire: perdus === 0, sousTitre: r.laender.length > 2 ? `${r.laender.length} Länder` : r.laender.map((l) => l.nom).join(' et '), resume: `Les Länder siègent au Bundesrat : ${r.resume.match(/Bundesrat : (\d+) voix/)?.[1] ?? '?'} voix y soutiennent votre politique (estimation).`,
      regions: r.laender.map((l) => ({ nom: l.nom, conserve: l.conserve, barres: Object.entries(l.parts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => ({ nom: NOMS_ALLEMANDS[k] ?? k, part: v, couleur: COULEURS_SCENE[k], camp: k === 'CDUCSU' })) })),
      annonce: perdus === 0 ? 'Les gouvernements sortants gardent la tête' : perdus === r.laender.length && perdus === 1 ? 'Le parti sortant perd la tête' : `${combien(perdus, 'Land', 'Länder')} sur ${r.laender.length} ${mot(perdus, 'change', 'changent')} de tête`,
    };
  }
  const barres = [...r.resultats].filter((x) => x.part >= 0.5).sort((a, b) => (b.sieges ?? b.part) - (a.sieges ?? a.part)).map((x) => ({ ...x, couleur: couleurResultat(apres.pays, x.nom), camp: camp.includes(x.nom) || /votre camp/.test(x.nom) }));
  const premier = barres[0];
  if (r.type === 'referendum') {
    const oui = r.resultats.find((x) => x.nom === 'Oui').part;
    return { ...s, sousTitre: r.nom.replace(/^Référendum : /, ''), duel: [{ nom: 'Oui', detail: '', part: oui, couleur: COULEURS_SCENE.oui, camp: true }, { nom: 'Non', detail: '', part: 100 - oui, couleur: COULEURS_SCENE.non, camp: false }], annonce: `Le ${oui >= 50 ? 'oui' : 'non'} l'emporte avec ${pc(Math.max(oui, 100 - oui))}`, resume: r.victoireCamp ? 'La réforme est adoptée sans passer par le Parlement.' : 'La réforme est abandonnée ; le gouvernement sort affaibli.' };
  }
  if (r.type === 'presidentielle') { // États-Unis
    const part = r.resultats[0].part, parti = partiPresident(avant), autre = partiAdverse(avant);
    return { ...s, titre: `Présidentielle ${trimestreDuTour(avant, r.tour).annee}`, duel: [{ nom: 'Votre camp', detail: parti.court, part, couleur: COULEURS_SCENE[parti.id], camp: true }, { nom: autre.court, detail: '', part: 100 - part, couleur: COULEURS_SCENE[autre.id], camp: false }], annonce: r.victoireCamp ? `Votre camp l'emporte avec ${pc(part)}` : `Les ${autre.pluriel} l'emportent avec ${pc(100 - part)}` };
  }
  if (r.type === 'legislatives') {
    return { ...s, barres, majorite: apres.politique.majorite, total: 577, annonce: r.victoireCamp ? 'Majorité absolue pour votre camp' : 'Aucune majorité absolue pour votre camp' };
  }
  if (r.type === 'mi_mandat') {
    const autre = partiAdverse(avant);
    // Congrès élu avant l'arrivée du joueur : il s'installe, sans soirée électorale ni défaite à lui reprocher
    if (r.reel) {
      return { ...s, reel: true, heure: 'Midi', victoire: null, titre: 'Le nouveau Congrès s\'installe', sousTitre: 'Élu le 3 novembre 2026 (résultat réel)', barres, majorite: 218, total: 435, annonce: `Les ${autre.pluriel} tiennent les deux chambres`,
        resume: `Sénat : ${apres.politique.senat[autre.id]} ${autre.pluriel} sur 100. Vos textes devront obtenir leur accord, et ils vous enverront les leurs : à vous de signer, de négocier ou de mettre votre veto.` };
    }
    const adverse = avant.politique.groupes.filter((g) => autre.groupesMajorite.includes(g.id)).reduce((n, g) => n + g.sieges, 0) >= 218; // qui tenait la Chambre
    return { ...s, sousTitre: /en même temps/.test(r.nom) ? 'Chambre et Sénat, le même jour que la présidentielle' : 'Chambre des représentants et Sénat', titre: /en même temps/.test(r.nom) ? 'Élections au Congrès' : s.titre, barres, majorite: 218, total: 435, annonce: r.victoireCamp ? `Votre camp ${adverse ? 'reprend' : 'garde'} la Chambre` : `Les ${autre.pluriel} ${adverse ? 'gardent' : 'prennent'} la Chambre` };
  }
  const votre = barres.find((x) => x.camp);
  const nomCamp = FAMILLES_COURT[familleCamp(avant)] ?? 'votre camp';
  const rang = votre ? barres.indexOf(votre) + 1 : 0;
  if (r.type === 'europeennes') return { ...s, barres, resume: premier.camp ? `${barres[1].nom} suit avec ${pc(barres[1].part)}.` : votre ? `Votre camp arrive ${rang === 2 ? 'deuxième' : `en ${rang}e position`} avec ${pc(votre.part)}.` : s.resume, annonce: premier.camp ? `Votre camp arrive en tête avec ${pc(premier.part)}` : `${premier.nom} en tête avec ${pc(premier.part)}` };
  return { ...s, barres, sousTitre: r.type === 'municipales' ? 'Total national des listes' : 'Total national', annonce: r.victoireCamp ? `Votre camp résiste${votre ? ` : ${pc(votre.part)}` : ''}` : `Un scrutin difficile pour votre camp (${nomCamp})` };
}

// ---------------------------------------------------------------------------
// File des scènes
// ---------------------------------------------------------------------------

/**
 * Scènes d'un tour, dans l'ordre où les choses se sont passées.
 * @param {object} avant partie avant la validation
 * @param {object} apres partie après le calcul du tour
 * @returns {Array<object>} scènes à jouer (liste vide si rien ne s'est voté)
 */
export function scenesDuTour(avant, apres) {
  const scenes = [];
  const pol = apres.politique ?? {};
  const duTour = (x) => x.tour >= avant.tour && x.tour < Math.max(apres.tour, avant.tour + 1);
  (pol.votes ?? []).filter(duTour).forEach((v, i) => scenes.push({ ...sceneVote(avant, apres, v), rang: i }));
  (pol.motions ?? []).filter((m) => duTour(m) && m.article === '49.2').forEach((m) => scenes.push({ ...sceneCensureSpontanee(avant, apres, m), rang: 50 }));
  (pol.presidentielles ?? []).slice((avant.politique?.presidentielles ?? []).length).forEach((p) => scenes.push({ ...scenePresidentielle(avant, apres, p), rang: 60 }));
  const deja = avant.elections?.historique?.length ?? 0;
  (apres.elections?.historique ?? []).slice(deja).forEach((r, i) => { const s = sceneScrutin(avant, apres, r); if (s) scenes.push({ ...s, rang: 70 + i }); });
  if (pol.dernierScrutin && duTour(pol.dernierScrutin) && pol.dernierScrutin.tour !== avant.politique?.dernierScrutin?.tour) scenes.push({ ...sceneFederale(avant, apres, pol.dernierScrutin), rang: 60 });
  return scenes.sort((a, b) => a.tour - b.tour || a.rang - b.rang);
}
