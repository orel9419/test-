/**
 * Élections : scrutins prévus au calendrier (intermédiaires et nationaux) et
 * scrutins déclenchés par le joueur (dissolution, référendum, question de
 * confiance). Les résultats découlent des intentions de vote du baromètre,
 * donc des décisions prises pendant la partie.
 *
 * Les décalages régionaux (Länder) et les clés de répartition des sièges sont
 * des hypothèses de jeu.
 */
import { borner } from '../model/outils.js';
import { dateEnLettres, libelleTrimestre } from './calendrier.js';
import { intentions as intentionsCourantes, FAMILLES } from './opinion.js';
import { appliquerChocs } from './social.js';
import { projectionPresidentielleEtatsUnis } from './objectifs.js';
import { campDe, familleCamp, FAMILLES_COURT, CAMP_DEFAUT, partiPresident, partiAdverse } from './camps.js';
import { primeRegionales } from './territoires.js';
import { combien, surCent } from './accord.js';
import { allies } from './coalition.js';
import { changerGouvernementRegional, gouvernementEnClair, gouvernementRegional, laenderActuels } from './loiAllemande.js';

/** Le joueur joue-t-il le bloc central (situation réelle) ? Les textes d'origine sont alors conservés. */
const campReel = (e) => (campDe(e)?.id ?? CAMP_DEFAUT) === CAMP_DEFAUT || familleCamp(e) === 'centre';
/** Score de référence d'une famille à un scrutin local (départ + prime locale). */
const reference = (fam, prime) => (FAMILLES.france[fam]?.depart ?? 16) + (prime[fam] ?? 0);

/** Enregistre un résultat d'élection et l'écrit au journal. */
function enregistrer(e, resultat) {
  const r = { tour: e.tour, trimestre: libelleTrimestre(e.trimestre), ...resultat };
  (e.elections ??= { historique: [] }).historique.push(r);
  e.journal.push({ tour: e.tour, trimestre: r.trimestre, type: 'election', texte: `${r.nom} : ${r.resume}` });
  return r;
}

// ---------------------------------------------------------------------------
// France
// ---------------------------------------------------------------------------

/**
 * Sièges à l'Assemblée selon les intentions de vote. Le scrutin majoritaire à
 * deux tours amplifie les blocs en tête : sièges ∝ part^1,6 (hypothèse), la
 * gauche étant supposée unie au second tour comme en 2024, et les reports de
 * voix favorisant le bloc central face au RN.
 */
export function siegesLegislativesFrance(e, intentions) {
  const i = intentions;
  const blocs = {
    RN: i.RN ?? 0, centre: i.centre ?? 0, LR: i.LR ?? 0,
    gauche: (i.gauche ?? 0) + (i.LFI ?? 0) + (i.ecolos ?? 0), autres: i.autres ?? 0,
  };
  // Second tour : le bloc central bénéficie des reports (« front républicain »), le RN en pâtit (hypothèse calée sur 2022 et 2024).
  // Proportionnelle intégrale : sièges proportionnels aux voix (seuil de 5 %) ; système mixte : entre les deux.
  const prop = e.politique?.proportionnelle;
  const reports = prop === 'integrale' ? {} : { centre: 1.6, RN: 0.85 };
  const puissance = prop === 'integrale' ? 1 : prop === 'mixte' ? 1.4 : 1.6;
  const poids = Object.fromEntries(Object.entries(blocs).map(([k, v]) => [k, prop === 'integrale' && v < 5 ? 0 : (reports[k] ?? 1) * Math.pow(Math.max(0.1, v), puissance)]));
  const total = Object.values(poids).reduce((s, x) => s + x, 0);
  const sieges = Object.fromEntries(Object.entries(poids).map(([k, v]) => [k, Math.round(577 * v / total)]));
  const gaucheTotal = (i.gauche ?? 0) + (i.LFI ?? 0) + (i.ecolos ?? 0) || 1;
  const parGroupe = {
    RN: Math.round(sieges.RN * 0.88), UDR: Math.round(sieges.RN * 0.12),
    EPR: Math.round(sieges.centre * 0.57), DEM: Math.round(sieges.centre * 0.22), HOR: Math.round(sieges.centre * 0.21),
    DR: sieges.LR, LIOT: sieges.autres,
    SOC: Math.round(sieges.gauche * (i.gauche ?? 0) / gaucheTotal),
    LFI: Math.round(sieges.gauche * (i.LFI ?? 0) * 0.8 / gaucheTotal),
    GDR: Math.round(sieges.gauche * (i.LFI ?? 0) * 0.2 / gaucheTotal),
    ECOS: Math.round(sieges.gauche * (i.ecolos ?? 0) / gaucheTotal),
  };
  const ecart = 577 - Object.values(parGroupe).reduce((s, x) => s + x, 0);
  parGroupe.LIOT += ecart;
  return { blocs: sieges, parGroupe };
}

/** Élections législatives françaises (après une dissolution ou une présidentielle). */
export function legislativesFrance(e, alea, bonusCamp = 0) {
  const i = intentionsCourantes(e);
  const fam = familleCamp(e);
  i[fam] = (i[fam] ?? 0) + bonusCamp;
  for (const k of Object.keys(i)) i[k] = Math.max(0.5, i[k] + alea.normale(0, 1.2));
  const { blocs, parGroupe } = siegesLegislativesFrance(e, i);
  for (const g of e.politique.groupes) if (parGroupe[g.id] !== undefined) g.sieges = parGroupe[g.id];
  const central = blocs.centre;
  const majorite = e.politique.majorite;
  const camp = campDe(e);
  const siegesCamp = (camp?.blocs ?? ['centre']).reduce((s, b) => s + (blocs[b] ?? 0), 0);
  const scores = surCent(i);
  return enregistrer(e, {
    type: 'legislatives', nom: 'Élections législatives',
    resultats: Object.entries(blocs).map(([k, s]) => ({ nom: { RN: 'RN et alliés', centre: 'Bloc central', LR: 'Droite (LR)', gauche: 'Gauche (union)', autres: 'Divers' }[k], part: k === 'gauche' ? (scores.gauche + scores.LFI + scores.ecolos) : scores[k], sieges: s })),
    victoireCamp: siegesCamp >= majorite,
    resume: `bloc central ${central} sièges, RN et alliés ${blocs.RN}, gauche ${blocs.gauche}, LR ${blocs.LR} (majorité absolue : ${majorite}).${campReel(e) ? '' : ` Votre camp et ses alliés : ${siegesCamp} sièges.`}`,
  });
}

/** Élections régionales et départementales françaises : un test pour le gouvernement. */
function regionalesFrance(e, alea) {
  const i = intentionsCourantes(e);
  // Prime aux sortants locaux (LR et PS dirigent la plupart des régions) : hypothèse
  const loc = { ...i, LR: (i.LR ?? 0) + 4, gauche: (i.gauche ?? 0) + 4, RN: (i.RN ?? 0) - 3 };
  // Prime de terrain : le souvenir laissé par vos déplacements dans les régions
  loc[familleCamp(e)] = (loc[familleCamp(e)] ?? 0) + primeRegionales(e);
  for (const k of Object.keys(loc)) loc[k] = Math.max(0, loc[k] + alea.normale(0, 1.5));
  const regionsRN = borner(Math.round(((loc.RN ?? 0) - 26) / 2), 0, 10);
  const fam = familleCamp(e);
  const ref = reference(fam, { LR: 4, gauche: 4, RN: -3 });
  const centre = loc[fam] ?? 0;
  appliquerChocs(e, centre < ref - 2 ? { salaries: -2, retraites: -2, jeunes: -2 } : { retraites: 1 });
  if (fam !== 'RN') e.politique.chocInstabilite = (e.politique.chocInstabilite ?? 0) + 0.02 * regionsRN;
  const scores = surCent(loc);
  return enregistrer(e, {
    type: 'regionales', nom: 'Élections régionales et départementales',
    resultats: Object.entries(scores).map(([k, v]) => ({ nom: FAMILLES.france[k]?.nom ?? k, part: v })),
    victoireCamp: centre >= ref + 2,
    resume: `RN ${scores.RN.toFixed(0)} %, ${campReel(e) ? 'bloc central' : `votre camp (${FAMILLES_COURT[fam] ?? fam})`} ${(scores[fam] ?? 0).toFixed(0)} %. Le RN remporte ${combien(regionsRN, 'région')} sur 13 en métropole.${centre < ref - 2 ? ' Revers net pour le camp gouvernemental.' : ''}`,
  });
}

/**
 * Élections municipales (partie longue) : scrutin local où les maires
 * sortants, souvent LR ou de gauche, résistent ; le RN y reste plus faible
 * qu'aux scrutins nationaux (hypothèses de jeu).
 */
function municipalesFrance(e, alea) {
  const i = intentionsCourantes(e);
  const loc = { ...i, LR: (i.LR ?? 0) + 6, gauche: (i.gauche ?? 0) + 5, ecolos: (i.ecolos ?? 0) + 2, RN: (i.RN ?? 0) - 6 };
  for (const k of Object.keys(loc)) loc[k] = Math.max(0, loc[k] + alea.normale(0, 1.5));
  const ref = reference(familleCamp(e), { LR: 6, gauche: 5, ecolos: 2, RN: -6 });
  const centre = loc[familleCamp(e)] ?? 0;
  appliquerChocs(e, centre < ref - 4 ? { salaries: -1, retraites: -2 } : { retraites: 1 });
  const scores = surCent(loc);
  return enregistrer(e, {
    type: 'municipales', nom: 'Élections municipales',
    resultats: Object.entries(scores).map(([k, v]) => ({ nom: FAMILLES.france[k]?.nom ?? k, part: v })),
    victoireCamp: centre >= ref - 1,
    resume: `Les maires sortants résistent : droite ${scores.LR.toFixed(0)} %, gauche ${(scores.gauche + (scores.ecolos ?? 0)).toFixed(0)} %, RN ${scores.RN.toFixed(0)} %, votre camp ${(scores[familleCamp(e)] ?? 0).toFixed(0)} %.${centre < ref - 4 ? ' Revers pour le camp gouvernemental, faute d\'implantation locale.' : ''}`,
  });
}

// ---------------------------------------------------------------------------
// Allemagne
// ---------------------------------------------------------------------------

/** Voix d'un Land : les intentions nationales, décalées selon son histoire. FW et BSW sont surtout des partis régionaux. */
function partsDuLand(nat, L, ecart = () => 0) {
  const r = {};
  for (const p of ['CDUCSU', 'SPD', 'GRUENE', 'AFD', 'LINKE']) r[p] = Math.max(1, (nat[p] ?? 0) + (L.decalage[p] ?? 0) + ecart());
  for (const p of ['FW', 'BSW']) if (L.decalage[p]) r[p] = Math.max(1, L.decalage[p] + ecart());
  return r;
}

/** Ce que donneraient des élections régionales aujourd'hui, hors aléa : [{ nom, premier, part }]. */
export function projectionRegionale(e, ech) {
  const nat = intentionsCourantes(e);
  return laenderActuels(e).filter((L) => (ech.laender ?? []).includes(L.nom)).map((L) => {
    const [premier, part] = Object.entries(partsDuLand(nat, L)).sort((a, b) => b[1] - a[1])[0];
    return { nom: L.nom, premier: gouvernementEnClair({ nom: L.nom, partis: [premier] }), part };
  });
}

/**
 * Élections régionales : les intentions nationales, décalées selon l'histoire de chaque Land (src/data/laender.js).
 * Le gouvernement qui se forme vote ensuite au Bundesrat.
 */
function landtag(e, ech, alea) {
  const nat = intentionsCourantes(e);
  const resume = [];
  const laender = [];
  const actuels = laenderActuels(e);
  for (const nom of ech.laender ?? []) {
    const L = actuels.find((x) => x.nom === nom);
    if (!L) continue;
    const r = partsDuLand(nat, L, () => alea.normale(0, 1.5));
    const premier = Object.entries(r).sort((a, b) => b[1] - a[1])[0][0];
    const conserve = premier === L.premier;
    if (!conserve && e.politique.coalition && allies(e).includes(L.premier)) e.politique.coalition.choc = (e.politique.coalition.choc ?? 0) - 8;
    const partis = gouvernementRegional(r, L.partis);
    const change = changerGouvernementRegional(e, nom, { partis, premier });
    const gouvernement = gouvernementEnClair({ nom, partis });
    laender.push({ nom, parts: r, premier, conserve, gouvernement, change });
    if (r.AFD > 20) e.politique.chocAfD = (e.politique.chocAfD ?? 0) + 0.5;
    const podium = Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, v]) => `${gouvernementEnClair({ nom, partis: [p] })} ${v.toFixed(0)} %`);
    resume.push(`${nom} : ${podium.join(', ')} (${change ? 'nouveau gouvernement' : 'gouvernement inchangé'} : ${gouvernement})`);
  }
  const { soutien, majorite } = e.politique.bundesrat;
  return enregistrer(e, { type: 'landtag', nom: `Élections régionales (${(ech.laender ?? []).join(', ')})`, resultats: [], laender, bundesrat: soutien, victoireCamp: null, resume: `${resume.join(' ; ')}. Votre coalition dispose de ${soutien} voix sûres au Bundesrat, sur ${majorite} nécessaires.` });
}

// ---------------------------------------------------------------------------
// Élections européennes (France, Allemagne)
// ---------------------------------------------------------------------------

function europeennes(e, alea) {
  const i = intentionsCourantes(e);
  for (const k of Object.keys(i)) i[k] = Math.max(0, i[k] + alea.normale(0, 1.5));
  const scores = surCent(i);
  const tri = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const extremeDroite = e.pays === 'france' ? 'RN' : 'AFD';
  const enTete = tri[0][0];
  const fam = e.pays === 'france' ? familleCamp(e) : 'CDUCSU';
  const camp = i[fam] ?? 0;
  const auPouvoir = fam === extremeDroite; // le RN au gouvernement : sa victoire n'est pas un désaveu
  if (enTete === extremeDroite) {
    e.international.relations.ue -= 5;
    if (!auPouvoir) e.politique.chocInstabilite = (e.politique.chocInstabilite ?? 0) + 0.05;
  }
  appliquerChocs(e, camp < (e.pays === 'france' ? (FAMILLES.france[fam]?.depart ?? 16) - 1 : 20) ? { retraites: -2, salaries: -1 } : { retraites: 1 });
  const nom = (k) => (e.pays === 'france' ? FAMILLES.france[k]?.nom : { CDUCSU: 'CDU/CSU', AFD: 'AfD', SPD: 'SPD', GRUENE: 'Verts', LINKE: 'Die Linke', autres: 'Autres' }[k]) ?? k;
  return enregistrer(e, {
    type: 'europeennes', nom: 'Élections européennes',
    resultats: tri.map(([k, v]) => ({ nom: nom(k), part: v })),
    victoireCamp: auPouvoir ? enTete === fam : enTete !== extremeDroite,
    resume: `${nom(enTete)} en tête avec ${tri[0][1].toFixed(1).replace('.', ',')} %. Votre camp : ${(scores[fam] ?? 0).toFixed(1).replace('.', ',')} %.`,
  });
}

// ---------------------------------------------------------------------------
// États-Unis
// ---------------------------------------------------------------------------

/** Sénat démocrate : 51 sièges, ou 50 quand la vice-présidence, qui départage les égalités, est démocrate. */
const senatDemocrate = (sieges, president) => sieges >= (president === 'DEM' ? 50 : 51);

/** Qui tient chaque chambre, et ce que le vote change : « Les démocrates prennent la Chambre et gardent le Sénat. » */
function controleDuCongres(avant, apres) {
  const issue = (dem, tenaient) => ({ camp: dem ? 'démocrates' : 'républicains', verbe: dem === tenaient ? 'gardent' : 'prennent' });
  const c = issue(apres.chambre, avant.chambre), s = issue(apres.senat, avant.senat);
  if (c.camp !== s.camp) return `Les ${c.camp} ${c.verbe} la Chambre, les ${s.camp} ${s.verbe} le Sénat.`;
  return `Les ${c.camp} ${c.verbe} la Chambre et ${c.verbe === s.verbe ? '' : `${s.verbe} `}le Sénat.`;
}

/**
 * Élections de mi-mandat : toute la Chambre et un tiers du Sénat. Sièges
 * démocrates à la Chambre ≈ 214 + 7 × (part démocrate − 50,5) ; au Sénat
 * ≈ 47 + 1,4 × (part − 51). Calage : le 3 novembre 2026, avec 57,1 % du vote
 * des deux grands partis, les démocrates ont obtenu 260 sièges et 56 sénateurs.
 * @param {string} president parti qui occupera la Maison-Blanche en janvier
 * @param {object} resultat résultat réel, quand le scrutin a eu lieu avant la prise de fonctions du joueur
 */
function miMandat(e, alea, { nom = 'Élections de mi-mandat', president = partiPresident(e).id, resultat = null } = {}) {
  const pol = e.politique;
  const sortant = partiPresident(e).id;
  const avant = { chambre: (pol.groupes.find((g) => g.id === 'DEM')?.sieges ?? 0) >= 218, senat: senatDemocrate(pol.senat.DEM, sortant) };
  const ecart = alea.normale(0, 1.5);
  const partD = resultat ? resultat.voix.DEM / (resultat.voix.DEM + resultat.voix.REP) * 100 : e.opinion.intentions.DEM + ecart;
  const dem = resultat ? resultat.chambre.DEM : borner(Math.round(214 + 7 * (partD - 50.5)), 150, 290);
  const rep = 435 - dem;
  const senatD = resultat ? resultat.senat.DEM : borner(Math.round(47 + 1.4 * (partD - 51)), 40, 60);
  const freedom = Math.round(rep * 0.14);
  for (const g of pol.groupes) {
    if (g.id === 'DEM') g.sieges = dem;
    if (g.id === 'REP') g.sieges = rep - freedom;
    if (g.id === 'FREEDOM') g.sieges = freedom;
  }
  pol.sieges = 435;
  pol.majorite = 218;
  pol.senat.DEM = senatD;
  pol.senat.REP = 100 - senatD;
  const chambreDem = dem >= 218, senatDem = senatDemocrate(senatD, president);
  // Un parti « a la majorité » quand il tient les deux chambres
  const majorite = (parti) => (parti === 'DEM' ? chambreDem && senatDem : !chambreDem && !senatDem);
  pol.gouvernementDivise = !majorite(sortant);
  const suite = president !== sortant ? `Le nouveau président ${majorite(president) ? 'aura la majorité dans les deux chambres' : majorite(sortant) ? 'devra composer avec un Congrès de l\'autre parti' : 'devra composer avec un Congrès partagé'}.`
    : pol.gouvernementDivise ? `${resultat ? `Le nouveau Congrès siège à partir du ${dateEnLettres(resultat.entree)}` : 'Gouvernement divisé'} : vos textes devront obtenir l'accord des ${partiAdverse(e).pluriel}.` : '';
  return enregistrer(e, {
    type: 'mi_mandat', nom, ...(resultat ? { reel: true } : {}),
    resultats: [{ nom: 'Démocrates', part: partD, sieges: dem }, { nom: 'Républicains', part: 100 - partD, sieges: rep }],
    victoireCamp: chambreDem === (sortant === 'DEM'),
    resume: `${resultat ? 'Résultat réel du 3 novembre 2026, acquis avant votre arrivée. ' : ''}Chambre : ${dem} démocrates, ${rep} républicains ; Sénat : ${senatD} démocrates, ${100 - senatD} républicains. ${controleDuCongres(avant, { chambre: chambreDem, senat: senatDem })} ${suite}`,
  });
}

function presidentielleEtatsUnis(e, alea) {
  const parti = partiPresident(e), autre = partiAdverse(e);
  const part = projectionPresidentielleEtatsUnis(e) + alea.normale(0, 2);
  const victoire = part >= 50;
  const p = e.politique.presidentielle ?? {};
  // Mandats consécutifs du camp à la Maison-Blanche (usure du pouvoir, modèle « time for change »)
  const mandats = victoire ? (p.mandatsConsecutifs ?? 1) + 1 : 0;
  e.politique.presidentielle = { ...p, tenue: true, resultat: part, mandatsConsecutifs: mandats };
  enregistrer(e, {
    type: 'presidentielle', nom: 'Élection présidentielle',
    resultats: [{ nom: `Candidat ${parti.singulier} (votre camp)`, part }, { nom: `Candidat ${autre.singulier}`, part: 100 - part }],
    victoireCamp: victoire,
    resume: `Le candidat ${victoire ? 'de votre camp' : autre.singulier} l'emporte avec ${Math.max(part, 100 - part).toFixed(1).replace('.', ',')} % du vote bipartite.${victoire && e.horizon ? ' Vous incarnez la nouvelle administration, qui prend ses fonctions le 20 janvier.' : ''}`,
  });
  // Toute la Chambre et un tiers du Sénat sont renouvelés le même jour
  miMandat(e, alea, { nom: 'Élections au Congrès (en même temps que la présidentielle)', president: (victoire ? parti : autre).id });
  return { victoire, part };
}

// ---------------------------------------------------------------------------
// Scrutins du calendrier
// ---------------------------------------------------------------------------

/**
 * Organise les élections prévues ce trimestre (hors présidentielle française
 * et élection fédérale allemande, gérées par le module politique).
 * @returns {object|null} défaite éventuelle
 */
export function electionsDuTrimestre(e, alea) {
  let defaite = null;
  for (const ech of (e.statique.calendrier.echeances || [])) {
    if (ech.annee !== e.trimestre.annee || ech.t !== e.trimestre.t) continue;
    if (ech.type === 'regionales') regionalesFrance(e, alea);
    if (ech.type === 'municipales') municipalesFrance(e, alea);
    if (ech.type === 'landtag') landtag(e, ech, alea);
    if (ech.type === 'europeennes') europeennes(e, alea);
    if (ech.type === 'mi_mandat') miMandat(e, alea, { resultat: ech.resultat });
    // Le président sortant ne se représente pas : le scrutin juge son bilan (objectif), sans « défaite » en cours de mandat.
    // En partie longue, perdre la Maison-Blanche met fin à la partie.
    if (ech.type === 'presidentielle' && e.pays === 'etatsUnis') {
      const r = presidentielleEtatsUnis(e, alea);
      if (!r.victoire && e.horizon) defaite = { cause: 'presidentielle', texte: `Le candidat ${partiAdverse(e).singulier} a remporté la présidentielle : votre camp quitte la Maison-Blanche.` };
    }
  }
  return defaite;
}

// ---------------------------------------------------------------------------
// Scrutins déclenchés par le joueur
// ---------------------------------------------------------------------------

/**
 * Référendum (France, article 11) sur une réforme. Le « oui » dépend de
 * l'accueil de la réforme par chaque groupe ET de la popularité du
 * gouvernement : un référendum devient vite un plébiscite (1969, 2005).
 * @returns {object} { oui (%), adopte }
 */
export function referendum(e, entreeReforme, reaction, alea) {
  let soutien = 0;
  for (const [g, def] of Object.entries(e.statique.groupes)) {
    const avis = (reaction?.chocs?.[g] ?? 0) + (reaction?.opinion?.[g] ?? 0) - 1.2 * (reaction?.grief?.[g] ?? 0) + 0.8 * (reaction?.compensation?.[g] ?? 0);
    soutien += def.poids * avis;
  }
  const oui = borner(50 + 1.2 * soutien + 0.35 * (e.social.popularite - 35) + alea.normale(0, 3), 15, 85);
  const adopte = oui >= 50;
  e.politique.dernierReferendum = { annee: e.trimestre.annee, oui };
  if (adopte) {
    appliquerChocs(e, { salaries: 2, retraites: 2, jeunes: 2 });
    e.politique.chocInstabilite = (e.politique.chocInstabilite ?? 0) - 0.05;
  } else {
    appliquerChocs(e, { salaries: -4, retraites: -4, jeunes: -4, fonctionnaires: -4, entrepreneurs: -3 });
    e.politique.chocInstabilite = (e.politique.chocInstabilite ?? 0) + 0.15;
  }
  enregistrer(e, {
    type: 'referendum', nom: `Référendum : ${entreeReforme.nom}`,
    resultats: [{ nom: 'Oui', part: oui }, { nom: 'Non', part: 100 - oui }],
    victoireCamp: adopte,
    resume: `${adopte ? 'Le oui l\'emporte' : 'Le non l\'emporte'} avec ${Math.max(oui, 100 - oui).toFixed(1).replace('.', ',')} %. ${adopte ? 'La réforme est adoptée sans passer par le Parlement.' : 'La réforme est abandonnée ; le gouvernement sort affaibli.'}`,
  });
  return { oui, adopte };
}
