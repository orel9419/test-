/**
 * La France des régions : humeur, chômage, chantiers et dossiers locaux.
 *
 * Presque tout est déduit de la partie, sans rien y ajouter : la moyenne des
 * régions, pondérée par leur population, redonne toujours le chiffre national.
 *  - Humeur : composition sociale (âge, emploi), affinité politique (vote de
 *    2022), emplois de vos chantiers, dossier local en attente ou oublié,
 *    souvenir de vos visites.
 *  - Chômage : écart de départ (Insee), corrigé des emplois créés sur place.
 *  - Dossiers locaux : trois à la fois, un nouveau par semestre, dans un ordre
 *    propre à chaque partie (aléa séparé).
 *
 * Seules vos visites laissent une trace (`e.territoires`, créé à la première) :
 * une région se souvient, et une promesse faite sur place est jugée deux ans
 * plus tard. Une partie sans déplacement régional n'est donc pas modifiée.
 *
 * Coefficients : hypothèses de jeu, choisies pour des écarts vraisemblables
 * (une dizaine de points entre la région la plus favorable et la plus hostile).
 */
import { REGIONS, DOSSIERS_LOCAUX, LIEUX_RELOCALISATION, NATIONAL } from '../data/regions.js';
import { SITES_NUCLEAIRES } from '../data/energie.js';
import { SITES_EPR2 } from '../data/nucleaire.js';
import { DOSSIERS as DOSSIERS_RELOCALISATION } from '../data/relocalisations.js';
import { MINISTERES } from '../model/ministeres.js';
import { borner } from '../model/outils.js';
import { creerAleatoire } from './aleatoire.js';
import { familleCamp } from './camps.js';
import { chocsImmediats } from './social.js';
import { libelleTrimestre } from './calendrier.js';
import { reacteursFrance, chantiersEPR2 } from './electricite.js';
import { unitesHorsProgramme } from './nucleaire.js';
import { jalonsEffectifs, programmesDuPays } from './defense.js';
import { trouverReforme } from './reformes.js';

export { bilanTerritoires } from './bilanTerritoires.js';

export { REGIONS, DOSSIERS_LOCAUX };

/** Durée d'un dossier local (semestres), délai d'une promesse et mémoire des oublis (trimestres). */
const DUREE_DOSSIER = 3;
export const DELAI_PROMESSE = 8;
const MEMOIRE_OUBLI = 8;
/** Part de la population comptée comme active (France : environ 32 millions d'actifs pour 69 millions d'habitants). */
const PART_ACTIFS = 0.46;
/** Emplois par site (hypothèses de jeu) : chantier d'un EPR2, réacteur en service, réacteur fermé avant l'heure. */
const EMPLOIS = { chantierEPR2: 3500, serviceEPR2: 800, fermeture: -1000, induits: 2 };

/** Les quatre façons de se déplacer dans une région. */
export const ATTITUDES = {
  ecouter: { nom: 'Écouter', icone: '👂', resume: 'Une journée d\'échanges, sans annonce.', memoire: 5, cible: 0, hostilite: 1 },
  valoriser: { nom: 'Présenter votre réforme', icone: '📜', resume: 'Vous venez avec une loi déjà votée qui répond au dossier.', memoire: 9, cible: 1.5, hostilite: 0.7 },
  aide: { nom: 'Débloquer une aide', icone: '💶', resume: 'L\'État signe le chèque : le dossier est réglé.', memoire: 11, cible: 1.5, hostilite: 0.4 },
  promettre: { nom: 'Prendre un engagement', icone: '🤝', resume: 'Rien à payer aujourd\'hui, mais on vous attendra dans deux ans.', memoire: 8, cible: 2, hostilite: 0.6 },
};

/** Accueil réservé au visiteur, et ce qu'il change à l'effet national et au souvenir local. */
export const ACCUEILS = {
  chaleureux: { nom: 'chaleureux', national: 1.25, local: 1.3 },
  poli: { nom: 'poli', national: 1, local: 1 },
  hostile: { nom: 'hostile', national: 0.4, local: 0.4 },
};

const actif = (e) => e?.pays === 'france';
const regionDe = (id) => REGIONS.find((r) => r.id === id);
const TOTAL = REGIONS.reduce((s, r) => s + r.population, 0);
const moyenne = (valeur) => REGIONS.reduce((s, r) => s + r.population * valeur(r), 0) / TOTAL;
const empreinte = (t) => [...t].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const reformeActive = (e, id) => e.reformes.actives.find((x) => x.id === id);

// ---------------------------------------------------------------------------
// Dossiers locaux
// ---------------------------------------------------------------------------

function melanger(liste, alea) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(alea.uniforme() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

/** Ordre des dossiers pour un cycle : un même dossier ne revient jamais avant plusieurs années. */
function ordre(graine, cycle) {
  const base = melanger(DOSSIERS_LOCAUX, creerAleatoire((graine ^ 0x5f3759df) >>> 0));
  if (!cycle) return base;
  const alea = creerAleatoire((graine ^ Math.imul(cycle, 0x9e3779b1)) >>> 0);
  const blocs = [];
  for (let i = 0; i < base.length; i += 6) blocs.push(...melanger(base.slice(i, i + 6), alea));
  return blocs;
}
const semestre = (e) => Math.floor((Math.max(1, e.tour) - 1) / 2);
function dossierDuRang(e, rang) {
  const n = DOSSIERS_LOCAUX.length;
  return { ...ordre(e.graineDepart ?? 0, Math.floor(rang / n))[rang % n], rang };
}
const traitement = (e, rang) => e.territoires?.traites?.[rang] ?? null;

/** Les trois dossiers du moment, le plus récent d'abord : { ...dossier, rang, resteSemestres, traite }. */
export function dossiersActifs(e) {
  if (!actif(e)) return [];
  const s = semestre(e);
  return [2, 1, 0].map((k) => {
    const rang = s + k;
    return { ...dossierDuRang(e, rang), resteSemestres: k + 1, nouveau: k === DUREE_DOSSIER - 1 && s > 0, traite: traitement(e, rang)?.type ?? null };
  });
}

/** Dossiers refermés sans réponse depuis moins de deux ans : la région s'en souvient (une nouvelle équipe repart de zéro). */
function oublis(e) {
  const s = semestre(e);
  const arrivee = (e.alternances ?? []).filter((x) => x.type === 'releve').at(-1)?.tour ?? 1;
  const liste = [];
  for (let rang = Math.max(Math.floor((arrivee - 1) / 2), s - MEMOIRE_OUBLI / 2); rang < s; rang++) if (!traitement(e, rang)) liste.push(dossierDuRang(e, rang));
  return liste;
}

// ---------------------------------------------------------------------------
// Sites et chantiers
// ---------------------------------------------------------------------------

const pluriel = (n, s = 's') => (n > 1 ? s : '');
const rangDate = (annee, trimestre) => annee * 4 + trimestre;

/** Les dix-huit centrales du parc, avec les réacteurs que vous avez fermés. */
function centrales(e) {
  const reacteurs = reacteursFrance(e);
  return SITES_NUCLEAIRES.map((s) => {
    const rs = reacteurs.filter((r) => r.site === s.id);
    const fermes = rs.filter((r) => r.statut === 'ferme').length;
    const ouverts = rs.length - fermes;
    const gw = rs.filter((r) => r.statut !== 'ferme').reduce((x, r) => x + r.mw, 0) / 1000;
    return {
      id: `centrale:${s.id}`, type: 'centrale', point: s.id, region: regionParNom(s.region), nom: `Centrale ${avecArticle(s.nom, 'de')}`, icone: '⚛️', onglet: 'energie',
      statut: !ouverts ? 'ferme' : fermes ? 'partiel' : 'service', emplois: fermes * EMPLOIS.fermeture,
      detail: ouverts ? `${ouverts} réacteur${pluriel(ouverts)} en service${fermes ? `, ${fermes} fermé${pluriel(fermes)}` : ''} (${gw.toFixed(1).replace('.', ',')} GW)` : 'Fermée',
    };
  });
}

/** Les EPR2 du programme et ceux lancés un par un, réunis par site. */
function reacteursNeufs(e) {
  const parSite = {};
  const ajouter = (u, statut) => (parSite[u.siteId] ??= []).push({ statut, annee: Math.floor(u.service) });
  for (const u of chantiersEPR2(e)) ajouter(u, u.statut);
  for (const u of unitesHorsProgramme(e.electricite)) ajouter(u, ['service', 'chantier'].includes(u.statut) ? u.statut : 'projet');
  return Object.entries(parSite).flatMap(([siteId, unites]) => {
    const site = SITES_EPR2.find((x) => x.id === siteId);
    if (!site) return [];
    const n = unites.length;
    const [chantier, service] = ['chantier', 'service'].map((s) => unites.filter((u) => u.statut === s).length);
    const annee = Math.min(...unites.filter((u) => u.statut !== 'service').map((u) => u.annee));
    return [{
      id: `epr2:${siteId}`, type: 'epr2', point: siteId, region: regionParNom(site.region), nom: `${n > 1 ? `${n} EPR2` : 'EPR2'} ${avecArticle(site.nom, 'à')}`, icone: '🏗️', onglet: 'energie',
      statut: service === n ? 'service' : chantier + service ? 'chantier' : 'projet', emplois: chantier * EMPLOIS.chantierEPR2 + service * EMPLOIS.serviceEPR2,
      detail: service === n ? 'En service' : `${chantier + service ? 'Chantier en cours' : `Projet${pluriel(n)} lancé${pluriel(n)}`}, mise en service visée ${n > 1 ? 'à partir de' : 'en'} ${annee}`,
    }];
  });
}

/** Les usines obtenues dans « Produire en France ». */
function usines(e) {
  return DOSSIERS_RELOCALISATION.flatMap((d) => {
    const etat = e.relocalisation?.dossiers?.[d.id];
    const lieu = LIEUX_RELOCALISATION[d.id];
    if (!lieu || !etat || etat.statut === 'refuse') return [];
    const ouverte = etat.statut === 'en_service';
    const postes = Math.round(d.emplois * 1000);
    return [{
      id: `usine:${d.id}`, type: 'usine', point: lieu.point, region: lieu.region, nom: d.titre, icone: d.icone, onglet: 'relocalisation', statut: ouverte ? 'service' : 'chantier',
      emplois: ouverte ? postes * EMPLOIS.induits : 0,
      detail: `${ouverte ? `Usine ouverte, environ ${postes} emplois directs` : 'Usine en construction'} : ${lieu.ville}${lieu.fictif ? ' (lieu retenu dans le jeu)' : ''}`,
    }];
  });
}

/** Les grands travaux de l'État : programmes navals, Jeux de 2030, canal et ports si vous les avez fait voter. */
function grandsTravaux(e) {
  const maintenant = rangDate(e.trimestre.annee, e.trimestre.t);
  const travaux = [];
  const ajouter = (id, x) => travaux.push({ id: `travaux:${id}`, type: 'travaux', emplois: 0, statut: 'chantier', ...x });
  const naval = (programme, jalon, x) => {
    const p = e.defense ? programmesDuPays(e.pays).find((y) => y.id === programme) : null;
    const livraison = p ? jalonsEffectifs(e, p).find((j) => j.id === jalon) : null;
    if (livraison && rangDate(livraison.annee, livraison.t) > maintenant) ajouter(programme, { ...x, onglet: x.onglet, detail: `${x.detail}, attendu en ${livraison.annee}` });
  };
  naval('pang', 'pang', { point: 'saint_nazaire', region: 'pays_loire', nom: 'Porte-avions « France Libre »', icone: '⚓', onglet: 'armees', detail: 'En construction à Saint-Nazaire' });
  naval('snle3g', 'snle3g_1', { point: 'cherbourg', region: 'normandie', nom: 'Sous-marin « L\'Invincible »', icone: '🌊', onglet: 'dissuasion', detail: 'En construction à Cherbourg' });
  if (maintenant <= rangDate(2030, 1)) ajouter('jo2030', { point: 'savoie', region: 'aura', nom: 'Jeux d\'hiver de 2030', icone: '⛷️', onglet: 'rendezvous', detail: 'Préparation dans les Alpes françaises, ouverture en février 2030' });
  const ports = reformeActive(e, 'ports_fleuves');
  const chantierPorts = { seine_nord: { duree: 24, point: 'peronne', region: 'hdf', nom: 'Canal Seine-Nord Europe', icone: '🚢', lieu: '107 km entre l\'Oise et l\'Escaut' }, ports: { duree: 8, point: 'le_havre', region: 'normandie', nom: 'Terminaux du Havre', icone: '🚢', lieu: 'Quais, voies ferrées et accès fluviaux' } }[ports?.option];
  if (chantierPorts) {
    const { duree, lieu, ...x } = chantierPorts;
    const fini = e.tour >= ports.tourAdoption + duree;
    ajouter(ports.option, { ...x, onglet: 'reformes', vote: true, statut: fini ? 'service' : 'chantier', detail: `${lieu} : ${fini ? 'en service' : 'travaux en cours'}` });
  }
  return travaux;
}

/**
 * Ce que l'on voit sur la carte : centrales, EPR2, usines relocalisées et
 * grands travaux de l'État. `emplois` : effet sur le chômage local.
 */
export function sitesFrance(e) {
  if (!actif(e)) return [];
  return [...(e.electricite ? [...centrales(e), ...reacteursNeufs(e)] : []), ...usines(e), ...grandsTravaux(e)];
}
/** « du Bugey », « au Blayais », « de Penly » : contraction de l'article des noms de sites. */
function avecArticle(nom, preposition) {
  const masculin = { Bugey: 'Bugey', Tricastin: 'Tricastin', 'Le Blayais': 'Blayais' }[nom];
  if (masculin) return `${preposition === 'de' ? 'du' : 'au'} ${masculin}`;
  return `${preposition} ${nom}`;
}
const regionParNom = (nom) => REGIONS.find((r) => r.nom === nom)?.id ?? null;

// ---------------------------------------------------------------------------
// Humeur, chômage, exécutifs
// ---------------------------------------------------------------------------

/** Poids des groupes sociaux dans une région : ceux du pays, corrigés de l'âge et de l'emploi. */
function compositionSociale(e, r) {
  const g = e.statique.groupes;
  const brut = {
    retraites: g.retraites.poids * r.plus65 / NATIONAL.plus65,
    agriculteurs: g.agriculteurs.poids * (r.emploi.agriculture ?? NATIONAL.emploi.agriculture) / NATIONAL.emploi.agriculture,
    fonctionnaires: g.fonctionnaires.poids * (r.emploi.public ?? NATIONAL.emploi.public) / NATIONAL.emploi.public,
    jeunes: g.jeunes.poids * (100 - r.plus65) / (100 - NATIONAL.plus65),
    entrepreneurs: g.entrepreneurs.poids,
    salaries: g.salaries.poids * (100 - r.plus65) / (100 - NATIONAL.plus65),
  };
  const somme = Object.values(brut).reduce((s, v) => s + v, 0);
  return Object.fromEntries(Object.entries(brut).map(([k, v]) => [k, v / somme]));
}

/**
 * Affinité politique : la moitié de l'écart entre la région et le pays pour le
 * candidat de 2022 le plus proche de votre camp. Pour la droite (LR), qui n'a
 * pas de candidat aussi bien placé : vote central et couleur de la région.
 */
function affinite(e, r) {
  const ecart = (c) => r.vote[c] - NATIONAL.vote[c];
  switch (familleCamp(e)) {
    case 'RN': return 0.5 * ecart('lepen');
    case 'LFI': return 0.4 * ecart('melenchon');
    case 'gauche': case 'ecolos': return 0.25 * ecart('melenchon') + (r.executif.famille === 'gauche' ? 1.5 : 0);
    case 'LR': return 0.25 * ecart('macron') + (r.executif.famille === 'droite' ? 1.5 : 0);
    default: return 0.5 * ecart('macron');
  }
}

/**
 * Couleur politique des régions, après d'éventuelles élections régionales
 * (règle : les plus favorables au RN en 2022 basculent les premières ; la Corse,
 * où les listes autonomistes dominent le scrutin territorial, reste à part).
 */
export function executifsRegionaux(e) {
  const derniere = (e.elections?.historique ?? []).filter((x) => x.type === 'regionales').at(-1);
  const partRN = derniere?.resultats?.find((x) => /rassemblement|\bRN\b/i.test(x.nom))?.part;
  const nombre = partRN === undefined ? 0 : borner(Math.round((partRN - 26) / 2), 0, 10);
  const gagnees = new Set(REGIONS.filter((r) => !r.outremer && r.id !== 'corse').sort((a, b) => b.vote.lepen - a.vote.lepen).slice(0, nombre).map((r) => r.id));
  return Object.fromEntries(REGIONS.map((r) => [r.id, gagnees.has(r.id) ? { famille: 'RN', etiquette: 'RN' } : { ...r.executif }]));
}

/**
 * État des 18 régions, de la plus peuplée à la moins peuplée (métropole puis outre-mer).
 * `facteurs` : ce qui sépare la région de la moyenne nationale, cause par cause
 * (composition sociale, vote de 2022, vos chantiers, dossier en attente ou
 * oublié, souvenir de vos visites) ; leur somme est l'écart affiché.
 * @returns {Array} { ...région, humeur, ecart, facteurs, chomage, chomageDepart, executif, dossier, oubli, promesse, visites, sites, emplois }
 */
export function etatRegions(e) {
  if (!actif(e)) return [];
  const t = e.territoires;
  const sites = sitesFrance(e);
  const actifs = dossiersActifs(e);
  const oublies = oublis(e);
  const executifs = executifsRegionaux(e);
  const U = e.macro.chomage, U0 = e.reference?.chomage ?? U;
  const moyenneDepart = moyenne((r) => r.chomage);
  const lignes = REGIONS.map((r) => {
    const s = sites.filter((x) => x.region === r.id);
    const emplois = s.reduce((x, y) => x + (y.emplois ?? 0), 0);
    // Emplois créés sur place : les trois quarts profitent à des habitants de la région
    const gain = emplois * 0.75 / (r.population * PART_ACTIFS) * 100;
    const industrie = (r.emploi.industrie ?? NATIONAL.emploi.industrie) / NATIONAL.emploi.industrie;
    const chomage = r.chomage / moyenneDepart * U + 0.25 * (industrie - 1) * (U - U0) - gain;
    const poids = compositionSociale(e, r);
    const dossier = actifs.find((d) => d.region === r.id) ?? null;
    const oubli = oublies.find((d) => d.region === r.id) ?? null;
    const projets = s.filter((x) => (x.type === 'epr2' || x.type === 'usine' || x.vote) && x.statut !== 'projet').length;
    const fermetures = s.filter((x) => x.type === 'centrale' && x.statut !== 'service').length;
    const facteurs = {
      social: Object.entries(poids).reduce((x, [g, p]) => x + p * (e.social.groupes[g]?.popularite ?? 0), 0),
      vote: affinite(e, r),
      chantiers: 2 * gain + Math.min(4, 1.2 * projets) - Math.min(4, 2 * fermetures),
      dossier: (dossier && !dossier.traite ? -1.5 : 0) + (oubli ? -2.5 : 0),
      visites: t?.memoire?.[r.id] ?? 0,
    };
    return { r, s, emplois, chomage, facteurs, dossier, oubli, promesse: t?.promesses?.filter((p) => p.region === r.id).at(-1) ?? null };
  });
  const moyenneLignes = (valeur) => lignes.reduce((x, l) => x + l.r.population * valeur(l), 0) / TOTAL;
  const moyennes = Object.fromEntries(Object.keys(lignes[0].facteurs).map((k) => [k, moyenneLignes((l) => l.facteurs[k])]));
  const moyenneChomage = moyenneLignes((l) => l.chomage);
  return lignes.map(({ r, s, emplois, chomage, facteurs: bruts, dossier, oubli, promesse }) => {
    const facteurs = Object.fromEntries(Object.entries(bruts).map(([k, v]) => [k, v - moyennes[k]]));
    const ecart = Object.values(facteurs).reduce((x, v) => x + v, 0);
    return {
      ...r, executif: executifs[r.id], sites: s, emplois, dossier, oubli, promesse, facteurs,
      ecart, humeur: borner(e.social.popularite + ecart, 1, 97),
      chomage: Math.max(1.5, chomage - moyenneChomage + U), chomageDepart: r.chomage,
      visites: (t?.visites ?? []).filter((v) => v.region === r.id),
    };
  });
}

/** État d'une seule région. */
export const etatRegion = (e, id) => etatRegions(e).find((r) => r.id === id) ?? null;

// ---------------------------------------------------------------------------
// Engagements pris sur place
// ---------------------------------------------------------------------------

/** Crédits d'un ministère en volume (prix de départ), hors croissance automatique des besoins. */
const credits = (e, poste) => { const l = e.budget[poste]; return l ? l.montant / ((l.facteurBesoins ?? 1) * e.macro.niveauPrix / 100) : 0; };

/** Réformes du dossier encore à voter, qui peuvent faire l'objet d'un engagement. */
const aVoter = (e, d) => d.reformes.filter((id) => trouverReforme(id, e.pays) && !reformeActive(e, id));

/** Texte d'un engagement, à lire après « promettre » : « de faire voter …, ou d'augmenter les crédits … ». */
export function texteEngagement(e, d) {
  const x = d.engagement;
  const lois = aVoter(e, d).map((id) => `« ${trouverReforme(id, e.pays).nom} »`);
  const autre = x.credits ? `d'augmenter de ${x.hausse} % (hors inflation) les crédits « ${MINISTERES[x.credits].nom} »`
    : x.chomage ? `de faire baisser le chômage de la région de ${String(x.chomage).replace('.', ',')} point`
      : `de ramener l'inflation à ${x.inflation} % ou moins`;
  const suite = lois.length ? `de faire voter ${lois.length > 1 ? `${lois.slice(0, -1).join(', ')} ou ${lois.at(-1)}` : lois[0]}, ou ` : '';
  return `${suite}${autre}`;
}

/** Où en est un engagement : { tenu, attendre?, texte }. L'inflation, qui va et vient, n'est jugée qu'à l'échéance. */
export function suiviEngagement(e, p) {
  const d = DOSSIERS_LOCAUX.find((x) => x.id === p.dossier);
  const votee = p.reformes.map((id) => e.reformes.actives.find((x) => x.id === id && x.tourAdoption >= p.tour)).find(Boolean);
  if (votee) return { tenu: true, texte: `« ${votee.nom} » est votée.` };
  const x = d.engagement;
  const nb = (v, n = 1) => v.toFixed(n).replace('.', ',').replace('-', '−');
  if (x.credits) {
    const hausse = (credits(e, x.credits) / p.depart.credits - 1) * 100;
    return { tenu: hausse >= x.hausse - 0.05, texte: `Crédits « ${MINISTERES[x.credits].nom} » : ${hausse >= 0 ? '+' : ''}${nb(hausse)} % depuis votre visite, pour +${x.hausse} % promis.` };
  }
  if (x.chomage) {
    const u = etatRegion(e, p.region)?.chomage ?? p.depart.chomage;
    return { tenu: u <= p.depart.chomage - x.chomage, texte: `Chômage de la région : ${nb(u)} %, pour ${nb(p.depart.chomage - x.chomage)} % promis.` };
  }
  return { tenu: e.macro.inflation <= x.inflation, attendre: true, texte: `Inflation : ${nb(e.macro.inflation)} %, pour ${x.inflation} % promis.` };
}

// ---------------------------------------------------------------------------
// Déplacements
// ---------------------------------------------------------------------------

/** Risque d'un accueil hostile et chance d'un accueil chaleureux, selon l'humeur locale et l'attitude. */
export function accueilAttendu(e, region, attitude = 'ecouter') {
  const r = etatRegion(e, region);
  if (!r) return { hostile: 0, chaleureux: 0 };
  const rompue = r.promesse?.statut === 'rompue' ? 1.5 : 1;
  const hostile = borner((30 - r.humeur) / 40, 0.02, 0.5) * ATTITUDES[attitude].hostilite * rompue;
  return { hostile: Math.min(0.6, hostile), chaleureux: borner((r.humeur - 30) / 40, 0.03, 0.5) };
}

/** Attitudes possibles dans une région : { id, ...définition, disponible, raison?, texte }. */
export function attitudesPossibles(e, region) {
  const r = etatRegion(e, region);
  if (!r) return [];
  const d = r.dossier && !r.dossier.traite ? r.dossier : null;
  const liste = [{ id: 'ecouter', disponible: true, texte: d ? 'Vous entendez tout le monde. Le dossier, lui, reste ouvert.' : 'Une journée sur le terrain auprès du groupe de votre choix.' }];
  if (d) {
    const votees = d.reformes.map((id) => reformeActive(e, id)).filter(Boolean);
    if (votees.length) liste.push({ id: 'valoriser', disponible: true, texte: `« ${votees[0].nom} » répond au dossier : vous venez l'expliquer. Le dossier est refermé.` });
    liste.push({ id: 'aide', disponible: true, cout: d.aide.cout, texte: `${d.aide.nom} : ${Math.round(d.aide.cout * 1000)} M€ sur un an. Le dossier est réglé.` });
    const enCours = r.promesse?.statut === 'en_cours';
    liste.push({ id: 'promettre', disponible: !enCours, raison: enCours ? 'Un engagement est déjà en cours dans cette région.' : null, texte: `Vous promettez ${texteEngagement(e, d)}, d'ici deux ans.` });
  }
  return liste.map((x) => ({ ...ATTITUDES[x.id], ...x }));
}

/**
 * Déplacement dans une région, appelé par la communication quand l'action
 * « terrain » précise une région. Rend les effets nationaux corrigés de
 * l'accueil, et met à jour le souvenir local.
 * @param {string} groupe groupe rencontré ; quand la région a un dossier ouvert, c'est le groupe concerné par ce dossier
 * @returns {object|null} { facteur, chocCible, cible, texte, region, attitude, accueil }
 */
export function visiter(e, decision, groupe) {
  const def = regionDe(decision.region);
  if (!actif(e) || !def) return null;
  const possible = attitudesPossibles(e, def.id);
  const attitude = possible.find((a) => a.id === decision.attitude && a.disponible) ?? possible[0];
  const d = dossiersActifs(e).find((x) => x.region === def.id && !x.traite) ?? null;
  const alea = creerAleatoire(((e.graineDepart ?? 0) ^ Math.imul(e.tour + 41, 0x9e3779b1) ^ empreinte(def.id)) >>> 0);
  const cible = d?.cible ?? groupe;
  const risque = accueilAttendu(e, def.id, attitude.id);
  const u = alea.uniforme();
  const accueil = u < risque.hostile ? 'hostile' : u > 1 - risque.chaleureux ? 'chaleureux' : 'poli';
  const A = ACCUEILS[accueil];

  const t = (e.territoires ??= { visites: [], memoire: {}, traites: {}, promesses: [] });
  // Revenir dans l'année sans rien annoncer lasse : la visite compte moitié moins
  const lasse = attitude.id === 'ecouter' && t.visites.some((v) => v.region === def.id && e.tour - v.tour <= 4);
  const gain = attitude.memoire * A.local * (lasse ? 0.5 : 1);
  t.memoire[def.id] = borner((t.memoire[def.id] ?? 0) + gain, -25, 25);
  const ambiance = { hostile: 'Sifflets et casseroles : les images de l\'accueil éclipsent le message.', chaleureux: 'Accueil chaleureux : la visite porte plus que prévu.', poli: '' }[accueil];
  let annonce = d ? `« ${d.titre} » : vous écoutez, sans rien annoncer.` : '';
  let depeche = 'Une journée d\'échanges avec les habitants, sans annonce.'; // la même chose, vue par la presse
  if (d && attitude.id === 'aide') {
    e.depensesTemporaires.push({ poste: d.aide.poste, valeur: d.aide.cout, fin: e.tour + 4, source: `territoires:${d.id}` });
    t.traites[d.rang] = { type: 'aide', tour: e.tour };
    annonce = `${d.aide.nom} : ${Math.round(d.aide.cout * 1000)} M€ débloqués.`;
    depeche = `L'État débloque ${Math.round(d.aide.cout * 1000)} M€ : ${d.aide.nom.charAt(0).toLowerCase()}${d.aide.nom.slice(1)}.`;
  } else if (d && attitude.id === 'valoriser') {
    t.traites[d.rang] = { type: 'valoriser', tour: e.tour };
    const { nom } = d.reformes.map((id) => reformeActive(e, id)).find(Boolean);
    annonce = `Vous venez défendre « ${nom} ».`;
    depeche = `{Executif} vient défendre « ${nom} », déjà votée.`;
  } else if (d && attitude.id === 'promettre') {
    t.traites[d.rang] = { type: 'promesse', tour: e.tour };
    const x = d.engagement;
    const engagement = texteEngagement(e, d);
    t.promesses.push({
      region: def.id, dossier: d.id, titre: d.titre, texte: engagement, tour: e.tour, echeance: e.tour + DELAI_PROMESSE, statut: 'en_cours', cible: d.cible, reformes: aVoter(e, d),
      depart: { credits: x.credits ? credits(e, x.credits) : null, chomage: x.chomage ? etatRegion(e, def.id).chomage : null },
    });
    annonce = `Vous promettez ${engagement}, d'ici deux ans.`;
    depeche = `{Executif} promet ${engagement}, d'ici deux ans.`;
  }
  t.visites.push({ tour: e.tour, region: def.id, attitude: attitude.id, accueil, dossier: d?.id ?? null, cible });
  return { region: def.id, nomRegion: def.nom, dans: def.dans, attitude: attitude.id, accueil, cible, dossier: d ? { id: d.id, titre: d.titre, icone: d.icone } : null, facteur: A.national, chocCible: attitude.cible * A.national, annonce, depeche, texte: [ambiance, annonce].filter(Boolean).join(' ') };
}

/** Chaque trimestre : le souvenir s'estompe, les engagements sont jugés. */
export function majTerritoires(e) {
  const t = e.territoires;
  if (!t || !actif(e)) return;
  for (const id of Object.keys(t.memoire)) { t.memoire[id] *= 0.92; if (Math.abs(t.memoire[id]) < 0.2) delete t.memoire[id]; }
  for (const p of t.promesses) {
    if (p.statut !== 'en_cours' || e.tour < p.tour + 1) continue;
    const { tenu, attendre, texte } = suiviEngagement(e, p);
    if ((!tenu || attendre) && e.tour < p.echeance) continue;
    p.statut = tenu ? 'tenue' : 'rompue';
    p.jugeTour = e.tour;
    t.memoire[p.region] = borner((t.memoire[p.region] ?? 0) + (tenu ? 9 : -16), -25, 25);
    chocsImmediats(e, tenu ? { [p.cible]: 1.5 } : { [p.cible]: -3 });
    const r = regionDe(p.region);
    e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: tenu ? 'reforme' : 'alerte', texte: `Engagement ${tenu ? 'tenu' : 'non tenu'} ${r.dans} (« ${p.titre} »). ${texte}` });
    (e.resultatsTour.territoires ??= []).push({ statut: p.statut, region: p.region, nomRegion: r.nom, dans: r.dans, titre: p.titre, texte });
  }
}

/** Nouvelle équipe au pouvoir : les souvenirs et les engagements de la précédente ne sont plus les siens. */
export function oublierVisites(e) {
  if (!e.territoires) return;
  e.territoires.memoire = {};
  for (const p of e.territoires.promesses) if (p.statut === 'en_cours') p.statut = 'caduque';
}

/** Prime de terrain aux élections régionales : souvenir moyen laissé par vos visites (trois points au plus). */
export const primeRegionales = (e) => (e.territoires ? borner(0.35 * moyenne((r) => e.territoires.memoire[r.id] ?? 0), -3, 3) : 0);

/** Où se rendre : le dossier en attente dont le groupe concerné pèse le plus lourd dans votre impopularité. */
export function deplacementConseille(e) {
  const g = e?.social?.groupes ?? {};
  const poids = (d) => (e.statique.groupes[d.cible]?.poids ?? 0) * (60 - (g[d.cible]?.popularite ?? 30));
  return dossiersActifs(e).filter((d) => !d.traite).sort((a, b) => poids(b) - poids(a))[0] ?? null;
}
