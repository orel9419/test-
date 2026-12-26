/**
 * Le bureau : traduit l'état de la partie en décor (saison, météo politique,
 * pile de dossiers, téléphone qui sonne, maquettes sur l'étagère) et choisit
 * le mot du cabinet, c'est-à-dire la prochaine chose utile à faire.
 * Fonctions pures, sans effet sur la partie (testées dans tests/bureau.test.js).
 */
import { soliditePouvoir, enjeuxEvenement } from '../engine/index.js';
import { GROUPES } from '../model/ministeres.js';
import { dureeTrimestres, nomPeriode, trimestresCouverts, voteBudgetPendantLeTour } from '../engine/calendrier.js';

const SAISONS = ['hiver', 'printemps', 'ete', 'automne'];
export const NOMS_SAISONS = { hiver: 'hiver', printemps: 'printemps', ete: 'été', automne: 'automne' };

/** Le ciel suit la solidité du pouvoir (de 0 à 100) : dégagé, éclaircies, couvert ou orageux. */
export const cielDuPouvoir = (score) => (score >= 58 ? 'clair' : score >= 38 ? 'eclaircies' : score >= 18 ? 'couvert' : 'orage');
const NOMS_CIELS = { clair: 'ciel dégagé', eclaircies: 'éclaircies', couvert: 'ciel couvert', orage: 'orage' };

/** Conseiller qui porte un sujet, d'après l'onglet où l'on agit. */
const DOMAINE_ONGLET = {
  parlement: 'direction', evenements: 'direction', tableau: 'direction', institutions: 'direction', reformes: 'direction',
  budget: 'economie', fiscalite: 'economie', entreprises: 'economie', fonds: 'economie', commerce: 'economie', classements: 'economie',
  opinion: 'opinion', communication: 'opinion', presse: 'opinion', rendezvous: 'opinion',
  diplomatie: 'diplomatie', geopolitique: 'diplomatie', armees: 'securite', securite: 'securite', gan: 'securite', dissuasion: 'securite',
  menages: 'social', energie: 'industrie', ressources: 'industrie', relocalisation: 'industrie',
};
export const domaineOnglet = (onglet) => DOMAINE_ONGLET[onglet] ?? 'direction';

/** Maquettes posées sur l'étagère : une par grand chantier engagé, dans l'ordre d'affichage. */
export const MAQUETTES = [
  { id: 'reacteur', nom: 'Programme nucléaire', reformes: ['nucleaire_epr2', 'puissance_nucleaire', 'smr', 'prolongation_nucleaire'] },
  { id: 'avion', nom: 'Aviation de combat', reformes: ['avion_combat', 'effort_defense'] },
  { id: 'navire', nom: 'Porte-avions', reformes: ['porte_avions', 'porte_avions_2032'] },
  { id: 'usine', nom: 'Réindustrialisation', reformes: ['industrie_22', 'zones_industrielles_strategiques', 'credit_impot_industrie', 'france_2030_bis', 'filiere_batteries', 'investissement_sans_impot'] },
  { id: 'puce', nom: 'Technologies d\'avenir', reformes: ['plan_ia', 'plan_quantique', 'semi_conducteurs', 'cloud_souverain', 'centres_donnees'] },
  { id: 'fusee', nom: 'Espace', reformes: ['spatial_souverain'] },
  { id: 'train', nom: 'Transports', reformes: ['plan_ferroviaire', 'petites_lignes', 'shift_fret', 'ports_fleuves', 'ponts_routes'] },
  { id: 'sante', nom: 'Santé', reformes: ['plan_hopital', 'former_soignants', 'deserts_medicaux', 'sante_mentale', 'prevention_sante', 'medicaments_souverains'] },
  { id: 'livre', nom: 'Éducation et recherche', reformes: ['enseignants', 'maths_sciences_informatique', 'universites', 'education_metiers_demain', 'recherche_publique', 'attirer_chercheurs', 'agence_rupture', 'ecoles_ingenieurs'] },
  { id: 'eolienne', nom: 'Énergies renouvelables', reformes: ['eolien_mer', 'plan_solaire', 'gaz_renouvelables', 'stockage_energie', 'reseaux_electriques'] },
  { id: 'lingots', nom: 'Fonds souverain', reformes: ['fonds_souverain', 'fonds_souverain_citoyen', 'capi_fonds_souverain'] },
  { id: 'epi', nom: 'Agriculture', reformes: ['autosuffisance_alimentaire', 'revenu_agricole', 'installation_agriculteurs', 'eau_agriculture', 'engrais_souverainete', 'tva_agriculture_francaise'] },
  { id: 'maison', nom: 'Logement', reformes: ['logement_relance', 'logement_social', 'maprimerenov', 'shift_pompes_chaleur'] },
];

/** Ce que l'étagère montre : élections gagnées, puis chantiers engagés (neuf objets au plus, les plus récents d'abord s'il y en a trop). */
export function vitrine(partie, max = 9) {
  const actives = new Map((partie.reformes?.actives ?? []).map((r) => [r.id, r]));
  const objets = [];
  const victoires = (partie.politique?.presidentielles ?? []).filter((x) => x.victoire && !x.alternance).length + (partie.politique?.dernierScrutin?.victoire ? 1 : 0)
    + (partie.elections?.historique ?? []).filter((x) => x.type === 'legislatives' && x.victoireCamp).length;
  if (victoires) objets.push({ id: 'coupe', nom: victoires > 1 ? `${victoires} élections gagnées` : 'Élection gagnée', tour: Infinity });
  for (const m of MAQUETTES) {
    const siennes = m.reformes.map((id) => actives.get(id)).filter(Boolean);
    if (siennes.length) objets.push({ id: m.id, nom: m.nom, tour: Math.max(...siennes.map((r) => r.tour ?? r.debut ?? 0)) });
  }
  const garde = objets.length > max ? [...objets].sort((a, b) => b.tour - a.tour).slice(0, max) : objets;
  return objets.filter((o) => garde.includes(o));
}

/** Nom court d'une élection, pour le calendrier de bureau. */
const nomCourt = (nom) => nom.replace(/\s*[(,].*$/, '').replace(/^Élections? (de |d')?/, '').replace(/^./, (c) => c.toUpperCase());

/** Vrai si le budget soumis ce tour réunirait une majorité (60 sénateurs aux États-Unis). */
export function budgetPasse(partie, prevision) {
  const b = prevision?.budget;
  if (!b) return null;
  return partie.pays === 'etatsUnis' ? !!b.adopte && (b.senat ?? 0) >= 60 : !!b.adopte;
}

/** Dossiers encore sans réponse du joueur. */
const sansReponse = (partie, decisions) => (partie.evenements?.enAttente ?? []).filter((ev) => !decisions?.evenements?.[ev.id]);

/** Nombre de décisions en préparation, hors dossiers. */
export function decisionsPreparees(partie, decisions) {
  const d = decisions ?? {};
  const budget = Object.entries(d.budget ?? {}).filter(([id, v]) => partie.budget?.[id] && Math.abs(v - (partie.budget[id].variationVolume ?? 0)) > 1e-9).length
    + Object.entries(d.ciblesPIB ?? {}).filter(([id, v]) => v !== (partie.ciblesPIB?.[id] ?? null)).length
    + Object.entries(d.ciblesMd ?? {}).filter(([id, v]) => v !== (partie.ciblesMd?.[id] ?? null)).length;
  const impots = Object.entries(d.impots ?? {}).filter(([id, t]) => partie.impots?.[id] && partie.impots[id].taux !== null && Math.abs(t - partie.impots[id].taux) > 1e-9).length;
  return { reformes: (d.reformes?.length ?? 0) + (d.referendum ? 1 : 0), budget: budget + impots, communication: d.communication ? 1 : 0, diplomatie: (d.diplomatie?.length ?? 0) + (d.g7?.priorites?.length ? 1 : 0) };
}

/**
 * Exercice inscrit sur la mallette du budget : celui qui se vote ce tour, sinon
 * le budget en cours. L'exercice fédéral américain commence le 1er octobre et
 * porte l'année où il se termine.
 */
export function exerciceDeLaMallette(partie) {
  const { annee, t } = partie.trimestre;
  const prochain = partie.pays === 'etatsUnis' ? trimestresCouverts(partie).some((q) => q.t >= 3) : t >= 3 || voteBudgetPendantLeTour(partie);
  return annee + (prochain ? 1 : 0);
}

/** Tout ce que le décor montre. */
export function etatBureau(partie, { decisions = null, conseils = [], prevision = null, editionLue = undefined } = {}) {
  const solidite = soliditePouvoir(partie);
  const attente = partie.evenements?.enAttente ?? [];
  const restants = sansReponse(partie, decisions);
  const presse = partie.presse?.editions?.at(-1) ?? null;
  const alerte = (conseils ?? []).find((c) => c.niveau === 'alerte' && c.cle !== 'evenements') ?? null;
  const flash = restants.find((ev) => ev.flash) ?? null;
  const e = solidite.election;
  const saison = SAISONS[(partie.trimestre?.t ?? 1) - 1];
  const ciel = cielDuPouvoir(solidite.score);
  const dossiers = attente.map((ev) => ({ id: ev.id, titre: ev.titre, domaine: enjeuxEvenement(partie, ev).domaine ?? 'direction', decide: !!decisions?.evenements?.[ev.id] }));
  const vote = voteBudgetPendantLeTour(partie);
  return {
    solidite, saison, ciel,
    manifestation: !!partie.social?.mobilisation || Math.max(0, ...Object.values(partie.social?.groupes ?? {}).map((g) => g.risque ?? 0)) > 55,
    dossiers, restants: restants.length,
    telephone: flash ? { sonne: true, titre: flash.titre, onglet: 'evenements' } : alerte ? { sonne: true, titre: alerte.titre, onglet: alerte.onglet ?? 'parlement' } : { sonne: false, titre: 'Appeler un partenaire', onglet: 'diplomatie' },
    journal: presse ? { titre: presse.une.titre, periode: presse.depart ? 'Prise de fonctions' : presse.trimestre, nouveau: editionLue !== undefined && presse.tour !== editionLue } : null,
    echeance: e ? { nom: nomCourt(e.nom), dans: e.dans, texte: e.dans < trimestresCouverts(partie).length ? `Ce ${nomPeriode(partie)}` : `Dans ${dureeTrimestres(e.dans)}`, proche: e.dans <= 2 } : null,
    budget: { vote, passe: vote ? budgetPasse(partie, prevision) : null, annee: exerciceDeLaMallette(partie) },
    prepares: decisionsPreparees(partie, decisions),
    vitrine: vitrine(partie),
    description: `Votre bureau, ${NOMS_SAISONS[saison]}, ${NOMS_CIELS[ciel]}${partie.social?.mobilisation ? ', manifestation sous vos fenêtres' : ''}.`,
  };
}

const choisir = (liste, n) => liste[Math.abs(n) % liste.length];
const guillemets = (t) => `« ${t} »`;
const pluriel = (n, mot, fin = 's') => `${n} ${mot}${n > 1 ? fin : ''}`;
const EN_LETTRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
const lettres = (n) => EN_LETTRES[n] ?? String(n);
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const LIEUX = { france: (p) => (p.role === 'president' ? 'à l\'Élysée' : 'à Matignon'), allemagne: () => 'à la Chancellerie', etatsUnis: () => 'à la Maison-Blanche' };

/**
 * Le mot du cabinet : qui parle, ce qu'il dit et ce que l'on peut faire tout
 * de suite. Il suit l'ordre naturel d'un tour : trancher les dossiers, écarter
 * le danger le plus pressant, agir, puis valider.
 * `sujet` : titre du conseil dont il parle, pour ne pas le répéter ailleurs.
 * `promettre` : 'premiere' ou 'suite' si une feuille de route est à signer (voir feuille.js).
 * @returns {{ domaine: string, texte: string, humeur: string, sujet?: string, actions: Array<{ texte: string, onglet?: string, valider?: boolean, feuille?: boolean }> }}
 */
export function motDuCabinet(partie, { decisions = null, conseils = [], prevision = null, promettre = null } = {}) {
  const restants = sansReponse(partie, decisions);
  const n = restants.length;
  const periode = nomPeriode(partie);
  const tour = partie.tourJeu ?? partie.tour ?? 1;
  const premier = tour <= 1;
  const ouvrir = { texte: n > 1 ? 'Ouvrir les dossiers' : 'Ouvrir le dossier', onglet: 'evenements' };
  if (n > 0) {
    const titre = guillemets(restants[0].titre);
    if (premier) {
      return { domaine: 'direction', humeur: 'sourire', actions: [ouvrir],
        texte: `Bienvenue ${(LIEUX[partie.pays] ?? LIEUX.france)(partie)}. ${n > 1 ? `${majuscule(lettres(n))} dossiers vous attendent déjà. Le premier` : 'Un premier dossier vous attend déjà'} : ${titre}. Tranchez, puis lancez votre première réforme.` };
    }
    const texte = n === 1
      ? choisir([`Un dossier attend votre décision : ${titre}.`, `Il nous faut une réponse : ${titre}.`, `Une seule décision manque avant de valider : ${titre}.`], tour)
      : choisir([`${majuscule(lettres(n))} dossiers vous attendent. Le premier : ${titre}.`, `La pile a grandi : ${lettres(n)} dossiers à trancher. Commençons par ${titre}.`, `${majuscule(lettres(n))} décisions à prendre ce ${periode}. D'abord : ${titre}.`], tour);
    return { domaine: 'direction', humeur: n > 2 ? 'inquiet' : 'neutre', texte, actions: [ouvrir] };
  }
  const p = decisionsPreparees(partie, decisions);
  const total = p.reformes + p.budget + p.communication + p.diplomatie;
  const valider = { texte: `Valider le ${periode}`, valider: true };
  if (promettre && total === 0) {
    return { domaine: 'opinion', humeur: 'sourire', actions: [{ texte: 'Choisir mes promesses', feuille: true }, { texte: 'Choisir une réforme', onglet: 'reformes' }],
      texte: promettre === 'suite' ? 'Le pays a jugé votre parole. Il attend maintenant la suite : que promettez-vous ?' : 'Avant de réformer, dites où vous allez. Trois promesses, pas une de plus : les gens s\'en souviendront.' };
  }
  const alerte = (conseils ?? []).find((c) => c.niveau === 'alerte' && !['evenements', 'rendezvous'].includes(c.cle));
  if (alerte && total === 0) {
    return { domaine: domaineOnglet(alerte.onglet), humeur: 'inquiet', sujet: alerte.titre, texte: `${alerte.titre}. ${alerte.texte}`, actions: [{ texte: 'Agir', onglet: alerte.onglet }, { texte: 'Choisir une réforme', onglet: 'reformes' }] };
  }
  const colere = partie.social?.mobilisation?.groupe;
  if (colere && total === 0) {
    return { domaine: 'social', humeur: 'inquiet', texte: `Mouvement social sous vos fenêtres : ${(GROUPES[colere]?.nom ?? 'les manifestants').replace(/ \(.*\)/, '').toLowerCase()} en tête de cortège. Une prise de parole peut calmer le jeu ; une réforme impopulaire l'envenimerait.`, actions: [{ texte: 'Prendre la parole', onglet: 'communication' }, valider] };
  }
  const tranches = (partie.evenements?.enAttente ?? []).length;
  if (total === 0) {
    const debut = tranches ? choisir(['Les dossiers sont tranchés.', 'Votre bureau est rangé.', 'Tout est décidé de ce côté.'], tour) : `Aucune urgence ce ${periode}.`;
    return { domaine: 'direction', humeur: 'neutre', actions: [{ texte: 'Choisir une réforme', onglet: 'reformes' }, valider],
      texte: `${debut} ${choisir(['À vous de donner le cap : une réforme, un choix budgétaire, une allocution ?', 'C\'est le moment de prendre l\'initiative : quelle réforme voulez-vous porter ?', 'Vous pouvez avancer sur votre programme, ou laisser le temps aux mesures déjà votées.'], tour)}` };
  }
  const resume = [
    p.reformes && pluriel(p.reformes, 'réforme'),
    p.budget && (p.budget > 1 ? `${p.budget} choix budgétaires` : 'un choix budgétaire'),
    p.communication && 'une prise de parole',
    p.diplomatie && (p.diplomatie > 1 ? `${p.diplomatie} initiatives diplomatiques` : 'une initiative diplomatique'),
  ].filter(Boolean);
  const liste = resume.length > 1 ? `${resume.slice(0, -1).join(', ')} et ${resume.at(-1)}` : resume[0];
  const passe = voteBudgetPendantLeTour(partie) ? budgetPasse(partie, prevision) : null;
  const vote = passe === false ? ' Attention : le budget n\'a pas encore de majorité.' : passe ? ' Et le budget devrait passer.' : '';
  return { domaine: 'direction', humeur: passe === false ? 'inquiet' : 'sourire', texte: `Tout est prêt : ${liste}.${vote}`, actions: passe === false ? [{ texte: 'Chercher une majorité', onglet: 'parlement' }, valider] : [valider, { texte: 'Continuer à préparer', onglet: 'reformes' }] };
}
