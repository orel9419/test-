/**
 * Point d'entrée du moteur de simulation.
 *
 * - creerPartie(options)       : nouvelle partie à partir des données sourcées
 * - jouerTour(etat, decisions) : simule un trimestre et renvoie un NOUVEL état
 * - apercuDecisions(...)       : impact immédiat et à un an de décisions (curseurs en temps réel)
 * - chiffrerReforme(...)       : chiffrage d'une réforme par simulation (avec / sans)
 *
 * Format des décisions :
 * {
 *   budget:     { [poste]: variation en volume en % par rapport au départ },
 *   impots:     { [impot]: nouveau taux ou indice },
 *   reformes:   [{ id, option }],
 *   diplomatie: [{ id, option }],
 *   partCourtTerme: 0.05 à 0.5 (part des émissions de dette à moins d'un an),
 *   trajectoire: { [annee]: déficit annoncé en % du PIB },
 *   procedureReformes: 'vote' | '49.3' (France) | 'reconciliation' (États-Unis),
 *   procedureBudget: 'auto' | '49.3' | 'ordonnances' | 'compromis' | 'complet' | 'cr' (États-Unis),
 *   referendum: { id, option } (France, une fois par an),
 *   dissolution: true (France), questionConfiance: true (Allemagne),
 *   plafondDette: 'negocier' | 'reconciliation' | 'bras_de_fer' (États-Unis),
 *   entreprises: [{ id, action }] (rencontre, participation, nationaliser, ceder, action_specifique),
 *   programmes:  [{ id, commande: 'lancer' | 'arreter' }] (État stratège),
 * }
 */
import { creerEtatInitial } from './etatInitial.js';
import { creerAleatoire } from './aleatoire.js';
import { enMonnaie, nombreTexte } from './accord.js';
import { libelleTrimestre, trimestreSuivant, rythmePartie, trimestresDuTourPartie, dureeTrimestres, voteBudgetPendantLeTour, creditsAuCongres } from './calendrier.js';
import { majMonde, tauxDirecteur } from './monde.js';
import { majReformes, adopterReforme, exigeVote, reformesDisponibles } from './reformes.js';
import { majTempsTravail } from './travail.js';
import { majRetraites } from './retraites.js';
import { majInternational, executerAction, actionsDisponibles, pressionsSurLeConflit } from './international.js';
import { majDepenses, depensesPondereesMultiplicateur, totalDepensesPrimaires } from './depenses.js';
import { appliquerCiblesPIB, effortRD } from './ciblesPIB.js';
import { etatIndustrieInitial, majPolitiqueIndustrielle } from './industrie.js';
import { appliquerTaux, calculerRecettes, changerTauxLegal } from './fiscalite.js';
import { majMacro } from './macro.js';
import { majFinances, bilanAnnuel } from './finances.js';
import { majMenages } from './menages.js';
import { majSocial } from './social.js';
import { PART_CONCILIATION, voixAcquises } from './loiAllemande.js';
import { installerCoalition, nomAllies } from './coalition.js';
import { impotsAuCongres, noterImpotsAuCongres, initialiserPolitique, validerReformes, voterBudget, majPolitique, prevoirVotes, remaniement, nommerPremierMinistre, calculerPositions, majSatisfactions } from './politique.js';
import { appliquerCamp, ententeDepart } from './camps.js';
import { genererObjectifs, majObjectifs, cloturerObjectifs } from './objectifs.js';
import { genererEvenements, resoudreEvenements, prevoirReactionsDuCongres, depensesTemporairesActives } from './evenements.js';
import { calculerScore } from './score.js';
import { initialiserOpinion, majOpinion } from './opinion.js';
import { majSucces, SUCCES, succesDuPays } from './succes.js';
import { etatCapitalisationInitial, majCapitalisation, ALLOCATIONS } from './capitalisation.js';
import { ANNEE_FIN, calendrierJusqua2050, nbToursJusqua } from './horizon.js';
import { initialiserClassements, majClassements } from './classements.js';
import { choisirAllocation } from './fondsSouverain.js';
import { initialiserG7, tenirSommet, preparerSommet } from './g7.js';
import { initialiserNotation, notesDepuisDonnees, majNotation } from './notation.js';
import { controleConstitutionnel } from './constitution.js';
import { initialiserDefense, deciderDefense, majDefense } from './defense.js';
import { attribuerLot, majChantiers } from './chantiers.js';
import { initialiserGeopolitique, majGeopolitique, deplacerGroupe, injecterCrises } from './geopolitique.js';
import { deployerUnite, majDeploiements } from './deploiements.js';
import { majOpex, injecterOpex } from './opex.js';
import { majTerrorisme, injecterMenaces, deciderSecurite, lancerOperationAntiterroriste } from './terrorisme.js';
import { majGuerreEconomique, injecterCrisesCommerciales, deciderGuerreEconomique } from './guerreEconomique.js';
import { initialiserRelocalisation, demanderProduction, majRelocalisation, injecterPenuries } from './relocalisation.js';
import { choisirRythme } from './plans.js';
import { majSouverainete, gainIndustrieTotal } from './souverainete.js';
import { initialiserCommerce, majCommerce } from './commerceExterieur.js';
import { fixerDepart as fixerDepartCommerce, injecterEvenementsCommerce } from './commerceDetail.js';
import { initialiserInstitutions, majInstitutions, gouvernementCohabitation, neutraliserDecisions, reactionAuxReformes, propositionGouvernement, accordPresident, injecterEvenementsInstitutions } from './institutions.js';
import { etatCommunicationInitial, communiquer, majCommunication } from './communication.js';
import { conseils } from './conseiller.js';
import { prendreLaReleve as releve, passerDansLOpposition as opposition } from './alternance.js';
import { annoncerPromesses, compterLoi, jugerPromesses, surveillerLignes, proposerPromesses, signerPromesses, suivrePromesses, rupturesPrevues } from './promesses.js';
import { initialiserEntreprises, effetsEntreprises, majEntreprises, executerActionEntreprise, piloterProgramme, ACTIONS_PAR_TRIMESTRE } from './entreprises.js';
import { referendum } from './elections.js';
import { initialiserPresse, majPresse } from './presse.js';
import { majTerritoires } from './territoires.js';
import { initialiserElectricite, majElectricite } from './electricite.js';
import { initialiserMatieres, majPrixMatieres, majApprovisionnement, injecterChocsMatieres } from './matieres.js';
import { trouverReforme } from './reformes.js';
import { MINISTERES } from '../model/ministeres.js';
import { IMPOTS } from '../model/impots.js';
import { PARAMETRES, MODES, normaliserMode } from '../model/parametres.js';
import { borner } from '../model/outils.js';

export { reformesDisponibles, actionsDisponibles, calculerScore, conseils, SUCCES, succesDuPays };
export { programmesDisponibles, valeurPortefeuille, fleuron } from './entreprises.js';
export { siegesLegislativesFrance, projectionRegionale } from './elections.js';
export { ALLOCATIONS, fluxAnnuels, doubleCharge, projeterCapitalisation, parametresProjection, concentrationGains, CIBLE_MIXTE, SCENARIOS_MIXTE } from './capitalisation.js';
export { voterTexte, voieProbable, impotsVotes, texteFinancier, PROFILS_PREMIER_MINISTRE, profilsPremierMinistre } from './politique.js';
export { parcoursLoi, contreparties, laenderActuels, voixAcquises, gouvernementEnClair } from './loiAllemande.js';
export { campDe, apercuCamp, programmesCamp, programmeCamp, coalitionDe, mesuresProgrammeEnVigueur, CAMPS, CAMP_DEFAUT, COALITIONS, ORIENTATIONS, PARTIS_AMERICAINS, partiPresident, partiAdverse } from './camps.js';
export { SOURCES_CAMPS } from '../data/camps.js';
export { classementsTries, rangs as rangsClassements, ID_PAYS, comparatifTries, rangsComparatif, partSocialeJeu, INDICATEURS_COMPARATIF } from './classements.js';
export { bilanReformes, effetOpinionReforme } from './reformes.js';
export { tableauSouverainete, indicateursSouverainete } from './souverainete.js';
export { RYTHMES } from './plans.js';
export { suggestionsReformes, suggestionProgramme } from './suggestions.js';
export { resumeDeploiements, accesBase } from './deploiements.js';
export { resumeOpex, previsionOpex, declencherOpex } from './opex.js';
export { resumeTerrorisme, niveauMenace } from './terrorisme.js';
export { resumeGuerreEconomique, chanceAccordUE } from './guerreEconomique.js';
export { soliditePouvoir } from './pouvoir.js';
export { resumeNotation, libelleNote, revuesDuTrimestre } from './notation.js';
export { risqueConstitutionnel } from './constitution.js';
export { resumeDefense, domaineReserve } from './defense.js';
export { resumeGeopolitique, porteAvions, flotte, compositionGroupes } from './geopolitique.js';
export { resumeFonds, choisirAllocation, MARCHES_FONDS, ALLOCATIONS_FONDS } from './fondsSouverain.js';
export { resumeRelocalisation } from './relocalisation.js';
export { resumeCommerce, serieCommerce, HISTORIQUE_COMMERCE } from './commerceExterieur.js';
export { nombreDecisionsCommerce, chanceDefense, EMPLOIS_PAR_MD } from './commerceDetail.js';
export { SECTEURS as SECTEURS_COMMERCE, PARTENAIRES as PARTENAIRES_COMMERCE, DEFENSE_COMMERCIALE, MARCHES_PRIORITAIRES, SOURCES_COMMERCE } from '../data/commerce.js';
export { resumeInstitutions, configuration as configurationInstitutions, cohabitationJoueur } from './institutions.js';
export { resumeChantiers } from './chantiers.js';
export {
  ATTITUDES, ACCUEILS, DOSSIERS_LOCAUX, REGIONS, accueilAttendu, attitudesPossibles, bilanTerritoires, deplacementConseille, dossiersActifs, etatRegion, etatRegions, primeRegionales, sitesFrance, suiviEngagement, texteEngagement,
} from './territoires.js';
export { actionsCommunication, deplacementsPossibles, ACTIONS_COMMUNICATION, GROUPES_CIBLES, SUJETS_ALLOCUTION, apercuAllocution, preoccupations, nettoyerTitre, exempleTitre } from './communication.js';
export { POPULATIONS, population, montant, effectif, parHabitant, parSeconde, personnesPourPoints, chomeurs, comparaisonBudget, chiffresParlants, variationsParlantes, coutParHabitant } from './concret.js';
export { previsionG7, prochainSommet, peutNegocier, membreG7 } from './g7.js';
export { intentions as intentionsDeVote, THEMES } from './opinion.js';
export { resumeElectricite, reacteursFrance, chantiersEPR2, projeterElectricite, leviersElectricite, rythmeReference, calendrierEPR2, apercuFermeture, RYTHMES_ELECTRICITE } from './electricite.js';
export { REACTEURS_FRANCE, SITES_NUCLEAIRES, PALIERS, FILIERES, OBJECTIFS_PPE3, DEPART_ELECTRICITE, SOURCES_ENERGIE, EPR2, REPERES_ELECTRICITE } from '../data/energie.js';
export { parametresNucleaires } from './electricite.js';
export { resumeNucleaire, ANNEES_PARC } from './nucleaireVue.js';
export { nombreDecisionsNucleaire, coutCompletMWh, apercuLancement, possibiliteProlongation, facteurUranium, CFD_2020 } from './nucleaire.js';
export { PROLONGATIONS, EPR2_FICHE, DECISIONS_CYCLE, SOURCES_NUCLEAIRE, NOUVEAUX_REACTEURS, CYCLE, SITES_EPR2, COUTS_EXPLOITATION, ARRETS_CONNUS } from '../data/nucleaire.js';
export { resumeMatieres, prixCourants, indicesPetroleGaz, partsCibles, ENERGIES_IMPORTEES } from './matieres.js';
export { RESSOURCES, ORDRE_RESSOURCES, STRATEGIES as STRATEGIES_APPRO, STOCKS as STOCKS_STRATEGIQUES, SOURCES_MATIERES, APPROVISIONNEMENT } from '../data/matieres.js';
export { resumePresse, positionMedia, mediasDuPays, prochaineElection, MEDIAS, ARCHETYPES, RUBRIQUES_PRESSE, TONS as TONS_PRESSE, tonDe as tonPresse, ARCHIVES_PRESSE } from './presse.js';
export { reconductionDe, ANNEES_RECONDUCTION } from './evenements.js';
export { enjeuxEvenement, domaineEvenement, niveauIndices, CAPITALES } from './enjeux.js';
export { MAX_PROMESSES, MAX_LIGNES, NIVEAUX as NIVEAUX_PROMESSE, blocageSignature, peutDechirer, dechirerPromesses, renoncerPromesse, valeurPromesse, libelleIssue, effetsPromesse, groupesTexte, definitionPromesse, echeancePromesses } from './promesses.js';
export { bilanParole, effetParole, promessesEnCours } from './parole.js';
export { faitsReels, faceAuxPrevisions } from './realite.js';
export { alternancePossible, heritage, resterEnPoste, quitterLePouvoir, campDuJoueur, campNomme, recitOpposition, recitLu } from './alternance.js';

/**
 * Prévision des votes avec les décisions envisagées (curseurs, taux, réformes),
 * sans jouer le tour.
 */
export function previsionPolitique(etat, decisions = {}) {
  const e = structuredClone(etat);
  prevoirReactionsDuCongres(e, decisions.evenements);
  if (decisions.nominationPM && e.role === 'president') nommerPremierMinistre(e, decisions.nominationPM);
  for (const [id, v] of Object.entries(decisions.budget ?? {})) if (e.budget[id]) e.budget[id].variationVolume = v;
  appliquerCiblesPIB(e, decisions.ciblesPIB, decisions.ciblesMd);
  const impotsAVoter = impotsAuCongres(e, decisions.impots);
  appliquerTaux(e, Object.fromEntries(Object.entries(decisions.impots ?? {}).filter(([id]) => !(id in impotsAVoter))));
  // Les postes évalués par les partis sont les cibles visées, pas les montants déjà atteints
  for (const l of Object.values(e.budget)) if (l.variationVolume !== undefined && l.montantInitial) l.montant = l.montantInitial * (l.facteurBesoins ?? 1) * (e.macro.niveauPrix / 100) * (1 + (l.variationVolume ?? 0) / 100) + (l.ajustementReformes ?? 0);
  const p = prevoirVotes(e, decisions.reformes ?? [], impotsAVoter, decisions.procedureReformes);
  // Mode expert : les pointages sont incertains (± 25 voix), comme dans la réalité des négociations
  p.incertitude = MODES[normaliserMode(e.mode)].previsionsExactes ? 0 : 25;
  // Un veto peut suffire à fermer l'administration : la même prévision, en négociant la loi, le dit
  const veto = p.budget.provisoire && !p.budget.provisoire.adopte && (etat.evenements?.enAttente ?? []).find((x) => x.id.startsWith('congres_') && decisions.evenements?.[x.id] === 'veto');
  if (veto) p.budget.prixDuVeto = previsionPolitique(etat, { ...decisions, evenements: { ...decisions.evenements, [veto.id]: 'negocier' } }).budget.provisoire.adopte;
  return p;
}

export function creerPartie(options) {
  const e = creerEtatInitial(options);
  // Calendrier « mandat complet » : l'élection intermédiaire est repoussée à la fin du mandat
  e.calendrierChoisi = options.calendrier ?? 'reel';
  if (e.calendrierChoisi === 'mandat_complet') {
    e.statique.calendrier = { ...e.statique.calendrier, echeances: e.statique.calendrier.echeances.filter((x) => !['presidentielle', 'legislatives'].includes(x.type)) };
  }
  // Partie longue : jusqu'en 2050, avec les scrutins prolongés selon leur périodicité légale
  if (e.calendrierChoisi === 'horizon2050') {
    e.horizon = ANNEE_FIN;
    e.nbToursMandat = e.nbTours;
    e.statique.calendrier = calendrierJusqua2050(e.statique.calendrier, e.pays);
    e.nbTours = nbToursJusqua(e.trimestre, ANNEE_FIN);
  }
  // Rythme de jeu : un tour = un semestre (deux trimestres simulés) pour les nouvelles parties
  if (options.rythme === 'semestre') { e.rythme = 'semestre'; e.tourJeu = 1; }
  e.politiqueSociale = { indicePrestations: 1, gel: null, surplusBaremeGele: 0, rendementPatrimoine: 0, bloquerCotisation2028: false };
  e.politiqueSalariale = { indicePoint: 1, gel: null, indiceSmic: 1 };
  e.macro.chocsPrixEnAttente = [];
  e.precedent = { recettesReformes: 0 };
  e.depensesTemporaires = [];
  e.evenements = { enAttente: [], historique: [] };
  e.grandsEvenements = {};
  e.graineMonde = (e.graine * 2654435761) >>> 0;
  initialiserPolitique(e, options.donnees);
  // Intensité des effets des réformes : « réaliste » (calibrage des études) ou « accentuée » (effets plus visibles)
  e.intensiteReformes = options.intensite === 'accentuee' ? 2 : 1;
  // France : jouer le président de la République plutôt que le Premier ministre
  e.role = options.role === 'president' && e.pays === 'france' ? 'president' : 'chef_gouvernement';
  if (e.role === 'president') {
    e.statique.chefGouvernement = { titre: 'Président de la République', nomActuel: 'Emmanuel Macron (mandat jusqu\'en mai 2027)' };
    e.politique.premierMinistre = { profil: 'camp', depuis: 1 };
  }
  // France : camp politique du joueur (orientation et parti). Le camp par défaut reproduit la situation réelle.
  if (appliquerCamp(e, options.camp)) {
    calculerPositions(e);
    majSatisfactions(e);
  }
  initialiserEntreprises(e);
  e.politiqueIndustrielle = etatIndustrieInitial(e.pays);
  // Électricité, puis ressources (prix mondiaux, fournisseurs, stocks) : la facture énergétique du commerce extérieur
  // dépend des deux (pétrole et gaz importés, électricité exportée)
  e.electricite = initialiserElectricite(e);
  e.matieres = initialiserMatieres(e);
  e.commerce = initialiserCommerce(e);
  fixerDepartCommerce(e, e.commerce);
  e.capitalisation = etatCapitalisationInitial();
  e.elections = { historique: [] };
  initialiserOpinion(e);
  initialiserClassements(e, options.contexte?.classements);
  initialiserG7(e);
  e.communication = etatCommunicationInitial();
  initialiserDefense(e);
  initialiserGeopolitique(e);
  initialiserRelocalisation(e);
  initialiserInstitutions(e);
  if (e.institutions) e.institutions.entente = ententeDepart(e);
  const { notes, dynamique } = notesDepuisDonnees(options.donnees);
  initialiserNotation(e, notes, dynamique);
  // Référence de la projection présidentielle (France) : la situation de départ
  if (e.politique.presidentielle && e.pays === 'france') {
    e.politique.presidentielle.reference = { popularite: e.social.popularite, croissance: e.macro.croissanceAnnuelle, chomage: e.macro.chomage, inflation: e.macro.inflation, cohesion: e.social.cohesion };
  }
  e.objectifs = genererObjectifs(e);
  e.historique.push({ ...instantane(e), trimestre: 'Départ' });
  // Rendez-vous déjà fixés au premier trimestre (COP31, G20...) : tirage séparé, sans toucher à l'aléa de la partie
  genererEvenements(e, creerAleatoire((e.graine ^ 0x9e3779b9) >>> 0), 1, { calendrierSeulement: true });
  e.evenements.enAttente = enMonnaie(e, e.evenements.enAttente);
  // Revue de presse : édition de prise de fonctions (aléa séparé, aucun effet sur la partie)
  initialiserPresse(e);
  return e;
}

/** Indices de revalorisation des prestations et des rémunérations publiques. */
function majPolitiques(e, ratioPrix) {
  const ps = e.politiqueSociale;
  const gelPrestations = ps.gel && e.tour >= ps.gel.debut && e.tour < ps.gel.fin;
  if (!gelPrestations) ps.indicePrestations *= ratioPrix;
  const sal = e.politiqueSalariale;
  const gelPoint = sal.gel && e.tour >= sal.gel.debut && e.tour < sal.gel.fin;
  if (!gelPoint) sal.indicePoint *= 1 + 0.8 * e.macro.croissanceSalaires / 400;
  // Salaire minimum : revalorisé au 1er janvier sur l'inflation passée (France) ou selon le calendrier fixé (Allemagne)
  if (e.trimestre.t === 1) {
    const cibleSmic = e.pays === 'allemagne' && e.trimestre.annee === 2027 ? 14.60 / 13.90 : e.macro.niveauPrix / 100;
    sal.indiceSmic = Math.max(sal.indiceSmic, cibleSmic, 0.98 * e.macro.indiceSalaires);
  }
}

/** Échéances légales automatiques (sans décision du joueur). */
function echeancesLegales(e) {
  const tr = e.trimestre;
  // Baisses d'impôt déjà votées (Allemagne : impôt sur les sociétés, un point par an de 2028 à 2032)
  const legal = tr.t === 1 ? e.statique.baisseSocietes?.[tr.annee] : undefined;
  if (legal !== undefined) {
    const avant = e.impots.impotSocietes.tauxRef;
    changerTauxLegal(e, 'impotSocietes', legal);
    e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(tr), type: 'loi', texte: `L'impôt sur les sociétés passe de ${nombreTexte(avant)} à ${nombreTexte(legal)} %, comme le prévoit la loi votée en 2025 (un point de moins par an, jusqu'à 10 % en 2032).` });
  }
  if (e.pays === 'allemagne' && tr.annee === 2028 && tr.t === 1 && !e.politiqueSociale.bloquerCotisation2028) {
    const p = e.statique.retraites;
    const hausse = (p.hausseCotisationPrevue.nouveauTaux - p.tauxCotisation) * p.rendementPointCotisation;
    const cot = e.impots.cotisations;
    cot.taux = Math.min(cot.bornes[1], cot.taux + hausse / cot.R0 * 100);
    e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(tr), type: 'loi', texte: `La cotisation retraite passe de ${nombreTexte(p.tauxCotisation)} % à ${nombreTexte(p.hausseCotisationPrevue.nouveauTaux)} % (+${nombreTexte(hausse)} Md€ par an), comme prévu par la projection de la loi en vigueur.` });
  }
}

/** Stocks de capital : investissement d'aujourd'hui, effet de demain. */
function majStocks(e) {
  const prix = e.macro.niveauPrix / 100;
  for (const [nom, s] of Object.entries(e.stocks)) {
    const par = PARAMETRES.stocks[nom];
    // Flux en euros constants. Capacité d'absorption : au-delà d'un doublement de l'effort de départ, chaque
    // euro supplémentaire produit moins (chercheurs, laboratoires, chantiers ne se multiplient pas à volonté)
    const flux = e.budget[s.poste].montant / prix;
    const flux0 = s.niveau0 * par.depreciationAnnuelle;
    s.fileAttente.push(flux <= 2 * flux0 ? flux : 2 * flux0 * Math.sqrt(flux / (2 * flux0)));
    const entrant = s.fileAttente.shift();
    s.niveau = s.niveau * (1 - par.depreciationAnnuelle / 4) + entrant / 4;
  }
  // Effort total de R&D (% du PIB) : part publique financée par le poste recherche, part privée qui suit
  // l'activité, l'impôt sur les sociétés et l'effet de levier de la dépense publique (voir ciblesPIB.js)
  e.recherche = { effortPctPIB: effortRD(e) };
}

/** Émissions de gaz à effet de serre (MtCO2e par an). */
function majClimat(e) {
  const c = e.climat;
  const p = e.statique.climat;
  const annees = (e.tour) / 4;
  const vert = e.stocks.vert.niveau / e.stocks.vert.niveau0;
  const taxe = e.impots.accisesEnergie ? 1 + IMPOTS.accisesEnergie.effetEmissionsParPoint * (e.impots.accisesEnergie.taux - 100) : 1;
  c.emissions = c.emissions0
    * Math.pow(e.macro.pibReel / 100, 0.5)
    * Math.pow(1 + p.tendanceAnnuelle, annees)
    * Math.max(0.3, 1 - 0.5 * (vert - 1))
    * Math.pow(e.macro.prixEnergieConso / e.reference.prixEnergieConso, -0.08)
    * taxe;
  c.emissions = Math.max(0.05 * c.emissions0, c.emissions - (e.effetsDurables?.emissionsEvitees ?? 0));
}

/** Photographie des indicateurs pour les graphiques. */
function instantane(e) {
  const m = e.macro, f = e.finances, s = e.social;
  return {
    tour: e.tour, trimestre: libelleTrimestre(e.trimestre),
    pib: m.pibNominal, croissanceT: m.croissanceTrimestrielle, croissanceA: m.croissanceAnnuelle,
    inflation: m.inflation, chomage: m.chomage, ecart: m.ecartProduction,
    deficit: f.deficitRatio, dette: f.detteRatio, interets: f.interets, taux10: f.taux10, spread: f.spread,
    recettes: f.recettes, depenses: f.depenses, tauxBCE: tauxDirecteur(e), energie: e.monde.energie,
    popularite: s.popularite, cohesion: s.cohesion, risqueSocial: s.risqueGlobal,
    emissions: e.climat.emissions, influence: e.international.influence, soldeCommercial: e.commerce?.solde ?? null,
    groupes: Object.fromEntries(Object.entries(s.groupes).map(([id, g]) => [id, g.popularite])),
  };
}

/**
 * Simule un trimestre.
 * @param {object} etat état courant (non modifié)
 * @param {object} decisions décisions du joueur pour ce trimestre
 * @param {object} options { evenementsActifs: true }
 * @returns {object} nouvel état
 */
/**
 * Joue un tour de jeu. Rythme semestriel (nouvelles parties) : le tour couvre
 * six mois, simulés trimestre par trimestre (deux trimestres), ce qui garde
 * tous les calculs du moteur (calibrés au trimestre) exacts. Les décisions du
 * joueur s'appliquent au premier trimestre ; au second ne passent que les
 * choix qui tombent à cette date (événements du second trimestre, procédure
 * du vote du budget en décembre, sommet du G7 en juin). Rythme trimestriel
 * (parties sauvegardées avant le passage aux semestres) : un tour = un trimestre.
 */
export function jouerTour(etat, decisions = {}, options = {}) {
  if (etat.termine) return structuredClone(etat);
  const n = trimestresDuTourPartie(etat);
  const base = { ...options, trimestresTour: n, sansPresse: true };
  let e;
  if (n <= 1) {
    e = jouerTrimestre(etat, decisions, base);
  } else {
    const e1 = jouerTrimestre(etat, decisions, { ...base, finDeTour: false });
    if (e1.termine) {
      e = e1;
    } else {
      const r1 = e1.resultatsTour;
      const suite = { evenements: decisions.evenements, procedureBudget: decisions.procedureBudget, g7: decisions.g7 };
      e = jouerTrimestre(e1, suite, { ...base, suiteDeTour: true });
      e.resultatsTour = fusionnerResultats(r1, e.resultatsTour);
    }
  }
  e.tourJeu = (etat.tourJeu ?? etat.tour) + 1;
  e.resultatsTour.trimestres = n;
  // Revue de presse du tour : elle lit l'état sans le modifier et tire ses formulations
  // avec son propre aléa (aucun effet sur la partie) ; inutile dans les simulations d'aperçu
  if (!options.sansPolitique && !options.sansPresse) majPresse(e, etat, decisions);
  return e;
}

/** Résultats d'un tour de deux trimestres : listes mises bout à bout, le reste du dernier trimestre qui en a. */
function fusionnerResultats(a = {}, b = {}) {
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (Array.isArray(v) && Array.isArray(a[k])) r[k] = [...a[k], ...v];
    else if (v !== undefined && v !== null) r[k] = v;
  }
  return r;
}

/** Un trimestre de simulation (le moteur, inchangé, raisonne au trimestre). */
function jouerTrimestre(etat, decisions = {}, options = {}) {
  const e = structuredClone(etat);
  if (e.termine) return e;
  // France : institutions (sauvegardes antérieures au module), puis décisions qui relèvent du Gouvernement
  // retirées si le joueur est un président de cohabitation
  if (e.pays === 'france' && e.institutions === undefined) initialiserInstitutions(e);
  // Allemagne : une sauvegarde antérieure ne disait pas qui était entré au gouvernement après le dernier scrutin
  if (e.pays === 'allemagne' && !e.politique.coalition.allies) installerCoalition(e, e.politique.dernierScrutin?.victoire ? e.politique.dernierScrutin.coalition : ['CDUCSU', 'SPD']);
  decisions = neutraliserDecisions(e, decisions);
  e.mode = normaliserMode(e.mode); // sauvegardes antérieures (bac à sable, réaliste, difficile)
  const alea = creerAleatoire(e.graine);
  const mode = MODES[e.mode];
  const lib = libelleTrimestre(e.trimestre);
  e.resultatsTour = { reformes: [], diplomatie: [], alertes: [] };
  // Feuille de route signée pendant le tour : elle devient publique (sans promesse, rien ne change)
  annoncerPromesses(e);
  // Ressources : parties sauvegardées avant le module (initialisé avant les événements, qui peuvent toucher les marchés)
  if (e.matieres === undefined) e.matieres = initialiserMatieres(e);

  // Référence pour mesurer l'impulsion budgétaire : dépenses pondérées / PIB potentiel nominal
  const potNomAvant = e.reference.pibNominal * (e.macro.pibPotentiel / 100) * (e.macro.niveauPrix / 100);
  const depPondAvant = depensesPondereesMultiplicateur(e.budget);

  // --- 0. Événements en attente : application des choix du joueur ---------------
  const effEv = resoudreEvenements(e, decisions.evenements ?? {}, alea);

  // --- 1. Décisions du joueur ---------------------------------------------------
  for (const [id, v] of Object.entries(decisions.budget ?? {})) {
    if (e.budget[id] && MINISTERES[id].pilotage === 'curseur') e.budget[id].variationVolume = borner(Number(v) || 0, -25, 30);
  }
  // Cibles en % du PIB ou enveloppes en milliards : elles remplacent le curseur en volume du poste
  appliquerCiblesPIB(e, decisions.ciblesPIB, decisions.ciblesMd);
  // Aux États-Unis, les impôts sont votés par le Congrès, avec les réformes du tour (plus bas) ; seuls les droits de douane se décident sans lui
  const impotsAVoter = options.forcerReformes || options.sansPolitique ? {} : impotsAuCongres(e, decisions.impots);
  const varDiscretionnaires = {};
  const changerImpots = (taux) => { for (const [id, v] of Object.entries(appliquerTaux(e, taux))) varDiscretionnaires[id] = (varDiscretionnaires[id] ?? 0) + v; };
  changerImpots(effEv.impots); // loi votée par le Congrès et signée (événements)
  changerImpots(Object.fromEntries(Object.entries(decisions.impots ?? {}).filter(([id]) => !(id in impotsAVoter))));
  // Une hausse de TVA est répercutée sur les prix sur environ un an
  if (e.impots.tva && e.impots.tva.taux !== etat.impots.tva.taux) {
    const tauxTvaAvant = etat.impots.tva.taux;
    const part = e.impots.tva.partPilotable ?? IMPOTS.tva.partPilotable;
    const choc = PARAMETRES.repercussionTVA * part * (e.impots.tva.taux - tauxTvaAvant) / (100 + tauxTvaAvant) * 100;
    for (let k = 0; k < 4; k++) e.macro.chocsPrixEnAttente.push(choc / 4);
  }
  // Président : nomination d'un nouveau Premier ministre (avant les votes du trimestre)
  if (decisions.nominationPM && e.role === 'president' && !options.sansPolitique) {
    const n = nommerPremierMinistre(e, decisions.nominationPM);
    e.resultatsTour.nomination = n.erreur ? { erreur: n.erreur } : { profil: decisions.nominationPM };
  }
  // Réformes : passage devant le Parlement (sauf mesures réglementaires), puis adoption
  let defaite = null;
  const reformesProposees = decisions.reformes ?? [];
  if (reformesProposees.length || Object.keys(impotsAVoter).length) {
    const validation = options.forcerReformes
      ? { acceptees: reformesProposees, rejet: null }
      : validerReformes(e, reformesProposees, decisions.procedureReformes ?? 'vote', impotsAVoter);
    if (Object.keys(impotsAVoter).length) {
      changerImpots(validation.impots);
      e.resultatsTour.impots = noterImpotsAuCongres(e, etat, impotsAVoter);
    }
    e.resultatsTour.vote = validation.vote ? { pour: validation.vote.pour, contre: validation.vote.contre, abstention: validation.vote.abstention } : null;
    if (validation.rejet) {
      e.resultatsTour.alertes.push({ type: 'rejet', texte: validation.rejet.raison });
      e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: `Texte rejeté : ${validation.rejet.raison}` });
    }
    if (validation.censure?.adoptee) defaite = { cause: 'censure', texte: 'Le gouvernement a été renversé par une motion de censure après un 49.3.' };
    for (const r of validation.acceptees) {
      // Contrôle de constitutionnalité des lois (pas des décrets) avant promulgation
      const def = trouverReforme(r.id, e.pays);
      const controle = !options.sansPolitique && exigeVote(e, def)
        ? controleConstitutionnel(e, r.id, r.option, def.nom, alea)
        : { decision: 'conforme', facteur: 1 };
      if (controle.texte) (e.resultatsTour.constitution ??= []).push({ id: r.id, nom: def.nom, decision: controle.decision, texte: controle.texte });
      if (controle.decision === 'totale') {
        e.resultatsTour.reformes.push({ id: r.id, option: r.option, erreur: `Censurée par ${controle.juridiction ?? 'le juge constitutionnel'}` });
        continue;
      }
      // Allemagne : compromis avec les Länder, qui n'ont laissé passer qu'une partie de la mesure
      const compromis = !!validation.compromis?.includes(r.id);
      const res = adopterReforme(e, r.id, r.option, alea, controle.facteur * (compromis ? PART_CONCILIATION : 1));
      e.resultatsTour.reformes.push({ id: r.id, option: r.option, erreur: res.erreur ?? null, censurePartielle: controle.decision === 'partielle' || undefined, ...(compromis ? { compromis } : {}) });
    }
    for (const r of reformesProposees.filter((x) => !validation.acceptees.includes(x))) {
      e.resultatsTour.reformes.push({ id: r.id, option: r.option, erreur: validation.rejet?.raison ?? 'Rejetée' });
    }
    // Promesse « lois votées » : une vraie majorité, ni décret ni 49.3 (dans un aperçu, le texte est supposé voté)
    const majorite = validation.vote ? validation.vote.adopte : options.forcerReformes && decisions.procedureReformes !== '49.3';
    compterLoi(e, { adoptee: majorite && (e.resultatsTour.reformes.some((r) => !r.erreur && exigeVote(e, trouverReforme(r.id, e.pays))) || !!e.resultatsTour.impots?.some((x) => x.adopte)) });
    if (validation.navette) e.resultatsTour.navette = { issue: validation.navette.issue, texte: validation.navette.texte, pour: validation.navette.senat.pour, contre: validation.navette.senat.contre };
    // L'Élysée (ou Matignon) réagit aux réformes adoptées
    if (!options.sansPolitique) reactionAuxReformes(e, e.resultatsTour.reformes.filter((x) => !x.erreur));
  }
  // Droits de douane : hausse des prix (environ 60 % répercutés sur 15 % de la consommation importée),
  // représailles des partenaires et pertes d'exportations. Après les votes : le Congrès peut avoir repris la main
  if (e.impots.droitsDouane && e.impots.droitsDouane.taux !== etat.impots.droitsDouane.taux) {
    const delta = e.impots.droitsDouane.taux - etat.impots.droitsDouane.taux;
    const choc = 0.6 * 0.15 * delta;
    for (let k = 0; k < 4; k++) e.macro.chocsPrixEnAttente.push(choc / 4);
    if (delta > 0) {
      for (const p of ['chine', 'ue', 'canada', 'mexique']) if (e.international.relations[p] !== undefined) e.international.relations[p] -= 1.5 * delta;
      e.international.chocExport -= 0.02 * delta;
      e.social.groupes.agriculteurs.chocs -= 0.8 * delta; // représailles sur le soja et les produits agricoles
      e.social.groupes.entrepreneurs.chocs -= 0.3 * delta;
    }
  }
  // Référendum (France, article 11) : la réforme est soumise directement aux électeurs
  if (decisions.referendum && e.pays === 'france' && !options.sansPolitique) {
    const def = trouverReforme(decisions.referendum.id, e.pays);
    const dernier = e.politique.dernierReferendum;
    // Article 11 : sur proposition du Gouvernement ; le président décide
    const accord = e.role === 'president' ? propositionGouvernement(e) : accordPresident(e, 'referendum');
    if (def && !accord.accord) {
      e.resultatsTour.alertes.push({ type: 'rejet', texte: accord.raison });
      e.journal.push({ tour: e.tour, trimestre: lib, type: 'politique', texte: accord.raison });
    } else if (def && (!dernier || dernier.annee < e.trimestre.annee)) {
      const reaction = def.reaction?.(e, decisions.referendum.option) ?? {};
      const r = referendum(e, def, reaction, alea);
      e.resultatsTour.referendum = { nom: def.nom, oui: r.oui, adopte: r.adopte };
      if (r.adopte) {
        const controle = controleConstitutionnel(e, def.id, decisions.referendum.option, def.nom, alea, { referendum: true });
        if (controle.texte) (e.resultatsTour.constitution ??= []).push({ id: def.id, nom: def.nom, decision: controle.decision, texte: controle.texte });
        const res = adopterReforme(e, def.id, decisions.referendum.option, alea);
        e.resultatsTour.reformes.push({ id: def.id, option: decisions.referendum.option, erreur: res.erreur ?? null, referendum: true });
        compterLoi(e, { adoptee: !res.erreur });
      }
    } else if (def) {
      e.resultatsTour.alertes.push({ type: 'rejet', texte: 'Un seul référendum par an : celui-ci est reporté.' });
    }
  }
  // Cohabitation (joueur président) : le Gouvernement fait voter son texte, le président répond
  if (!options.sansPolitique) {
    const rc = gouvernementCohabitation(e, decisions.cohabitation);
    if (rc) e.resultatsTour.cohabitation = rc;
  }
  // Communication : l'usure se dissipe, puis l'action du trimestre
  if (!options.sansPolitique) {
    majCommunication(e);
    if (decisions.communication) e.resultatsTour.communication = communiquer(e, decisions.communication, alea);
  }
  // G7 : préparation par les sherpas, puis sommet au deuxième trimestre
  if (e.g7 && !options.sansPolitique) {
    if (decisions.g7Preparation) preparerSommet(e);
    const sommet = tenirSommet(e, decisions.g7, alea);
    if (sommet) e.resultatsTour.g7 = sommet;
  }
  for (const a of decisions.diplomatie ?? []) {
    e.resultatsTour.diplomatie.push(executerAction(e, a.id, a.option, alea));
  }
  // Défense : programmes, opérations, exportations, dissuasion
  if (decisions.defense) e.resultatsTour.defense = deciderDefense(e, decisions.defense, alea);
  // Géopolitique (France) : déplacement du groupe aéronaval, présence et tensions (aléa séparé)
  if (decisions.gan) e.resultatsTour.gan = deplacerGroupe(e, decisions.gan);
  if (decisions.gan2) e.resultatsTour.gan2 = deplacerGroupe(e, decisions.gan2, 2);
  // Fonds souverain : répartition entre les marchés (rééquilibrage au trimestre suivant)
  if (decisions.fondsAllocation) e.resultatsTour.fonds = choisirAllocation(e, decisions.fondsAllocation);
  // Déploiements (France) : forces terrestres et aériennes vers des bases françaises ou alliées
  for (const [unite, base] of Object.entries(decisions.deploiements ?? {})) {
    if (base) (e.resultatsTour.deploiements ??= []).push({ unite, ...deployerUnite(e, unite, base) });
  }
  // Sécurité intérieure (France) : Vigipirate, Sentinelle ; opérations antiterroristes lancées par le président
  if (decisions.securite) e.resultatsTour.securite = deciderSecurite(e, decisions.securite);
  if (decisions.antiterrorisme) e.resultatsTour.antiterrorisme = lancerOperationAntiterroriste(e, decisions.antiterrorisme);
  // Guerre économique (France) : mesures contre une grande puissance (une par cible et par trimestre)
  for (const m of [].concat(decisions.guerreEconomique ?? [])) (e.resultatsTour.guerreEconomique ??= []).push({ ...m, ...deciderGuerreEconomique(e, m) });
  if (!options.sansPolitique) { majGeopolitique(e); majDeploiements(e); majOpex(e); majTerrorisme(e); majGuerreEconomique(e); }
  // Produire en France : demandes aux grands groupes (aléa séparé)
  for (const r of decisions.relocalisations ?? []) (e.resultatsTour.relocalisations ??= []).push({ id: r.id, ...demanderProduction(e, r.id, r.levier) });
  // Chantiers des grands événements : attribution des lots
  for (const c of decisions.chantiers ?? []) (e.resultatsTour.chantiers ??= []).push(attribuerLot(e, c.chantier, c.lot, c.offre));
  // Entreprises et État stratège : programmes, puis actions sur les fleurons (deux au plus par trimestre, hors rencontres)
  for (const p of decisions.programmes ?? []) piloterProgramme(e, p.id, p.commande);
  let operationsCapital = 0; // > 0 : cessions (la dette baisse) ; < 0 : acquisitions (la dette monte)
  e.resultatsTour.entreprises = [];
  let actionsLourdes = 0;
  for (const a of decisions.entreprises ?? []) {
    const plafondActions = ACTIONS_PAR_TRIMESTRE * (options.trimestresTour ?? 1);
    if (a.action !== 'rencontre' && ++actionsLourdes > plafondActions) {
      e.resultatsTour.entreprises.push({ ...a, erreur: `Au plus ${plafondActions} opérations sur le capital par ${(options.trimestresTour ?? 1) > 1 ? 'semestre' : 'trimestre'}.` });
      continue;
    }
    const r = executerActionEntreprise(e, a.id, a.action, alea);
    operationsCapital += (r.cession ?? 0) - (r.acquisition ?? 0);
    e.resultatsTour.entreprises.push({ ...a, texte: r.texte, erreur: r.erreur ?? null });
  }
  if (decisions.allocationCapitalisation && ALLOCATIONS[decisions.allocationCapitalisation]) {
    e.capitalisation ??= etatCapitalisationInitial();
    e.capitalisation.allocation = decisions.allocationCapitalisation;
  }
  if (decisions.partCourtTerme !== undefined) e.finances.partCourtTerme = borner(decisions.partCourtTerme, 0.05, 0.5);
  if (decisions.trajectoire) e.finances.trajectoireAnnoncee = { ...e.finances.trajectoireAnnoncee, ...decisions.trajectoire };
  // Plans pluriannuels : rythme demandé dans le prochain projet de loi de finances
  for (const [id, rythme] of Object.entries(decisions.plans ?? {})) choisirRythme(e, id, rythme);

  // Lignes rouges franchies par les décisions elles-mêmes (impôt relevé, 49.3 sur une réforme...)
  surveillerLignes(e, etat, 'decisions', { simulation: options.sansPolitique });

  // --- 2. Monde -------------------------------------------------------------------
  // Le monde a son propre générateur aléatoire : deux parties aux décisions différentes
  // traversent exactement le même contexte international (comparaisons à contexte identique).
  const aleaMonde = creerAleatoire(e.graineMonde);
  majMonde(e, aleaMonde, {
    macroPays: e.statique.banqueCentrale === 'fed' ? e.macro : null,
    pressionSurLaFed: e.politiqueMonetaire?.pression ?? 0,
    frequenceEvenements: options.evenementsActifs === false ? 0.0001 : mode.frequenceEvenements,
    ...pressionsSurLeConflit(e),
    contributionEcartPays: e.statique.poidsZoneEuro * (e.macro.ecartProduction - (etat.historique.at(-2)?.ecart ?? e.macro.ecartProduction)) * 0.5,
  });
  e.graineMonde = aleaMonde.etat();
  // Prix de l'énergie et des matières premières : écart gaz/pétrole, métaux, chocs de marché du trimestre
  majPrixMatieres(e);
  echeancesLegales(e);

  // --- 3. Réformes et sous-modèles ----------------------------------------------
  const effR = majReformes(e, alea);
  // Politique industrielle pilotée en % du PIB : dépenses par poste et effets structurels, ajoutés à ceux des réformes
  if (e.politiqueIndustrielle === undefined) e.politiqueIndustrielle = etatIndustrieInitial(e.pays); // parties sauvegardées avant ce levier
  const effPI = majPolitiqueIndustrielle(e);
  for (const [poste, v] of Object.entries(effPI.depenses)) effR.depenses[poste] = (effR.depenses[poste] ?? 0) + v;
  for (const cle of ['potentielBonus', 'chomageStructurel', 'souverainete', 'emissionsEvitees']) effR[cle] += effPI[cle];
  // Électricité : seul l'écart entre la trajectoire réelle (décisions de l'onglet Énergie, aléas) et la
  // référence (politique en vigueur et réformes) touche le budget, les émissions et la balance énergétique
  const effElec = majElectricite(e, decisions, options);
  for (const [poste, v] of Object.entries(effElec.depenses)) effR.depenses[poste] = (effR.depenses[poste] ?? 0) + v;
  effR.emissionsEvitees -= effElec.emissions;
  effR.soldeEnergie = (effR.soldeEnergie ?? 0) + effElec.soldeEnergie;
  // Politique nucléaire (France) : chantiers hors programme et recyclage renforcent la souveraineté et l'appareil productif
  effR.souverainete += effElec.souverainete ?? 0;
  effR.potentielBonus += effElec.potentielBonus ?? 0;
  if (effElec.faits.length || effElec.evenements.length) e.resultatsTour.energie = { faits: effElec.faits, evenements: effElec.evenements };
  // Effets durables des réformes : influence, souveraineté économique, émissions évitées (Mt par an)
  e.effetsDurables = { influence: effR.influence, souverainete: effR.souverainete, emissionsEvitees: effR.emissionsEvitees };
  e.effetsCourants = { plafonnementEnergie: effR.plafonnementEnergie };
  const effT = majTempsTravail(e);
  const kReformes = e.intensiteReformes ?? 1; // effets accentués : le temps de travail est une réforme
  const effRet = majRetraites(e, effR);
  const effI = majInternational(e);
  // Approvisionnement (France) : fournisseurs, surcoûts, perturbations, stocks stratégiques ; le surcoût passe dans le facteur d'énergie
  const effM = majApprovisionnement(e, decisions.matieres);
  if (effM.faits.length) e.resultatsTour.matieres = effM.faits;
  const effEnt = effetsEntreprises(e);
  majPolitiques(e, e.macro.historiquePrix.at(-1) / e.macro.historiquePrix.at(-2));

  const ajustDepenses = { ...effR.depenses };
  for (const [poste, v] of Object.entries(effI.depenses)) ajustDepenses[poste] = (ajustDepenses[poste] ?? 0) + v;
  for (const [poste, v] of Object.entries(depensesTemporairesActives(e))) ajustDepenses[poste] = (ajustDepenses[poste] ?? 0) + v;
  for (const [poste, v] of Object.entries(effEnt.depenses)) ajustDepenses[poste] = (ajustDepenses[poste] ?? 0) + v;
  for (const [poste, v] of Object.entries(effM.depenses)) ajustDepenses[poste] = (ajustDepenses[poste] ?? 0) + v;
  // Politique commerciale (France) : diplomatie économique, défense commerciale (effets du trimestre précédent)
  const budgetCommerce = e.commerce?.detail?.effets?.budget;
  for (const [poste, v] of Object.entries(budgetCommerce?.depenses ?? {})) ajustDepenses[poste] = (ajustDepenses[poste] ?? 0) + v;
  ajustDepenses.protectionSociale = (ajustDepenses.protectionSociale ?? 0) + effRet.autresPrestations;

  // --- 4. Dépenses ------------------------------------------------------------------
  majDepenses(e, { depenses: ajustDepenses });

  // --- 5. Impulsion budgétaire ----------------------------------------------------
  const gPotQ = e.macro.croissancePotentielle / 400;
  const potNomApres = potNomAvant * (1 + gPotQ) * (1 + e.macro.inflation / 400);
  const depPondApres = depensesPondereesMultiplicateur(e.budget);
  let impulsion = (depPondApres / potNomApres - depPondAvant / potNomAvant) * 100;
  for (const [id, v] of Object.entries(varDiscretionnaires)) impulsion -= IMPOTS[id].multiplicateur * v / potNomApres * 100;
  // Les recettes « neutres » (payées par des non-résidents, ou impôt non payé qui finance un investissement déjà compté) ne créent pas d'impulsion
  const recettesReformes = Object.values(effR.recettes).reduce((s, v) => s + v, 0) - (effR.recettesNeutres ?? 0) + effT.recettes + effI.recettes + (effEnt.recettes.impotSocietes ?? 0);
  impulsion -= 0.4 * (recettesReformes - (e.precedent?.recettesReformes ?? 0)) / potNomApres * 100;
  e.precedent = { recettesReformes };

  // --- 6. Macroéconomie -------------------------------------------------------
  const cot = e.impots.cotisations;
  const cibleEffetCot = cot ? IMPOTS.cotisations.effetChomageStructurelParPoint * (cot.taux - cot.tauxRef) : 0;
  e.macro.effetCotisations = (e.macro.effetCotisations ?? 0) + 0.25 * (cibleEffetCot - (e.macro.effetCotisations ?? 0));
  const is = e.impots.impotSocietes;
  const effetIS = is ? IMPOTS.impotSocietes.effetPotentielParPoint * (is.taux - is.tauxRef) : 0;
  const chocPrix = (e.macro.chocsPrixEnAttente.shift() ?? 0) + effR.chocPrix;
  // Shutdown fédéral en cours : environ −0,15 point de PIB par trimestre (ordre de grandeur des estimations de la CBO)
  const chocShutdown = e.politique?.shutdown ? -0.15 : 0;
  majMacro(e, { budget: impulsion, chocs: (options.chocs ?? 0) + effEv.chocPIB + chocShutdown + (effR.chocDemande ?? 0) + effElec.chocPIB + effM.chocPIB }, {
    offreTravail: effR.offreTravail + kReformes * effT.offreTravail + effRet.offreTravail,
    actifsSupplementaires: (effRet.actifsSupplementaires ?? 0) + (effR.offreTravail / 100) * e.macro.populationActiveBase / 0.75,
    chomageStructurel: effR.chomageStructurel + kReformes * effT.chomageStructurel + e.macro.effetCotisations,
    potentielBonus: effR.potentielBonus + effI.potentielBonus + effetIS + effEnt.potentielBonus,
    chocPrix,
  });

  // --- 7. Recettes --------------------------------------------------------------
  const ajustRecettes = { ...effR.recettes };
  ajustRecettes.fixe = (ajustRecettes.fixe ?? 0) + effT.recettes + effI.recettes;
  for (const [cle, v] of Object.entries(effEnt.recettes)) ajustRecettes[cle] = (ajustRecettes[cle] ?? 0) + v;
  // Droits de douane (la France en garde 25 % ; le reste allège sa contribution au budget européen)
  if (budgetCommerce?.recettes) ajustRecettes.fixe += budgetCommerce.recettes;
  // Dividendes d'EDF : moins élevés quand EDF finance les décisions nucléaires du joueur
  if (effElec.recettes) ajustRecettes.fixe += effElec.recettes;
  const recettes = calculerRecettes(e, ajustRecettes);

  // --- 8. Finances publiques ----------------------------------------------------
  majFinances(e, recettes, totalDepensesPrimaires(e), { cessions: effR.cessions + operationsCapital + (effEv.cessions ?? 0) + (effElec.cessions ?? 0), economieInterets: effI.economieInterets, depensesExceptionnelles: effEv.depensesExceptionnelles + effM.depensesExceptionnelles });
  majEntreprises(e, etat);
  majDefense(e, options.sansPolitique ? null : alea);
  majChantiers(e, options.sansPolitique ? null : alea);
  majRelocalisation(e);
  majCapitalisation(e);
  const bilan = bilanAnnuel(e);
  // Bilan de l'année gardé pour l'année suivante (régulation des plans, excédents réinvestis)
  if (bilan) e.finances.dernierBilan = { annee: bilan.annee, deficit: bilan.deficit, dette: bilan.dette, pib: bilan.pib, regles: bilan.regles.map((r) => ({ ...r })) };
  // Agences de notation : revues prévues ce trimestre
  if (!options.sansPolitique) {
    if (e.notation) e.notation.degradationRecente = null;
    const notes = majNotation(e, alea);
    if (notes.length) e.resultatsTour.notation = notes;
  }
  if (bilan) {
    const regles = bilan.regles.map((r) => `${r.nom} : ${nombreTexte(r.realise)} % pour un objectif de ${nombreTexte(r.cible)} % (règle ${r.respect ? 'tenue' : 'non tenue'})`).join(' ; ');
    e.journal.push({ tour: e.tour, trimestre: lib, type: 'bilan', texte: `Bilan ${bilan.annee} : déficit de ${nombreTexte(bilan.deficit)} % du PIB, dette de ${nombreTexte(bilan.dette)} %. ${regles}` });
  }

  // --- 9. Stocks, climat, ménages, opinion -------------------------------------
  majStocks(e);
  majSouverainete(e);
  majClimat(e);
  // Commerce extérieur (France) : exportations, importations, facture énergétique ; parties anciennes : initialisé au vol
  if (e.commerce === undefined) e.commerce = initialiserCommerce(e);
  // Les décisions diplomatiques (demande des partenaires) s'ajoutent aux effets des réformes sur les exportations
  majCommerce(e, { ...effR, exportations: (effR.exportations ?? 0) + (e.international?.partExport ?? 0), importationsMd: effM.importationsMd, energieMd: effM.energieMd }, gainIndustrieTotal(e), decisions.commerce);
  majMenages(e, effR);
  const mobilisation = majSocial(e, alea);
  if (mobilisation) {
    const nom = e.statique.groupes[mobilisation.groupe] ? mobilisation.groupe : '';
    e.journal.push({ tour: e.tour, trimestre: lib, type: 'social', texte: `Mouvement social (${nom}) : grèves et manifestations. Coût estimé : ${(0.15 * mobilisation.intensite).toFixed(2).replace('.', ',')} point de PIB par trimestre.` });
    e.resultatsTour.alertes.push({ type: 'mobilisation', groupe: mobilisation.groupe });
  }

  // Baromètre : satisfaction par thème et intentions de vote
  if (!options.sansPolitique) majOpinion(e);

  // --- 10. Vie politique : vote du budget, coalition, censure, élections -------
  // France et Allemagne : budget voté au T4. États-Unis : avant le 1er octobre, et à la fin d'un financement provisoire.
  const trimestreBudget = e.pays === 'etatsUnis' ? creditsAuCongres(e) : e.trimestre.t === 4;
  // Feuille de route : le verdict des caps, puis les lignes rouges, avant les élections du trimestre
  // (ou après le vote du budget, qui peut encore en faire franchir une)
  jugerPromesses(e, 'cap');
  // Engagements pris dans les régions (data/regions.js)
  if (!options.sansPolitique) majTerritoires(e);
  const voteBudget = trimestreBudget && !options.sansPolitique;
  const jugerLignes = () => { surveillerLignes(e, etat, 'fin', { simulation: options.sansPolitique }); jugerPromesses(e, 'ligne'); };
  if (!voteBudget) jugerLignes();
  if (voteBudget) {
    const vb = voterBudget(e, decisions.procedureBudget ?? 'auto');
    e.resultatsTour.budget = { adopte: vb.adopte, pour: vb.vote.pour, contre: vb.vote.contre, abstention: vb.vote.abstention, procedure: vb.procedure, senat: vb.senat?.pour ?? null, censure: vb.censure ? { voix: vb.censure.voix, majorite: vb.censure.majorite, adoptee: vb.censure.adoptee } : null };
    if (vb.censure?.adoptee) defaite = defaite ?? { cause: 'censure', texte: 'Le gouvernement a été renversé par une motion de censure sur le budget.' };
  }
  if (!options.sansPolitique) {
    const mi = majInstitutions(e, decisions);
    e.resultatsTour.alertes.push(...mi.alertes);
    if (mi.congres || mi.confiance) e.resultatsTour.institutions = { congres: mi.congres ?? null, confiance: mi.confiance ?? null };
    if (mi.defaite) defaite = defaite ?? mi.defaite;
    const mp = majPolitique(e, alea, decisions);
    if (mp.defaite) defaite = defaite ?? mp.defaite;
  }
  if (voteBudget) jugerLignes();
  // En mode « sans politique » (aperçu, chiffrage), l'instabilité politique reste figée.

  // --- 11. Conditions de défaite économiques -------------------------------------
  if (e.finances.crise) {
    e.finances.trimestresCrise = (e.finances.trimestresCrise ?? 0) + 1;
    e.resultatsTour.alertes.push({ type: 'marches', texte: `Écart de taux à ${Math.round(e.finances.spread)} pb : les marchés doutent de la soutenabilité de la dette.` });
    if (e.finances.trimestresCrise >= 2) {
      defaite = defaite ?? { cause: 'crise_dette', texte: e.statique.zoneEuro === false
        ? 'Crise de la dette : les taux longs s\'envolent, le dollar chute et le Trésor doit imposer en urgence un plan d\'austérité.'
        : 'Crise de la dette : l\'État ne peut plus emprunter à un taux soutenable et doit demander l\'aide du Mécanisme européen de stabilité.' };
    }
  } else e.finances.trimestresCrise = 0;
  // Partie longue (France) : une censure provoque un remaniement, pas la fin de la partie
  if (['censure', 'demission'].includes(defaite?.cause) && (e.horizon || e.role === 'president')) {
    const texte = remaniement(e, { budget: !!e.resultatsTour.budget?.censure?.adoptee, cause: defaite.cause });
    e.resultatsTour.alertes.push({ type: 'remaniement', texte });
    defaite = null;
  }
  if (defaite) {
    if (mode.defaitesActives && !e.bacASable) {
      e.termine = true;
      e.issue = { type: 'defaite', ...defaite };
    } else {
      // Bac à sable : une défaite qui dure (crise de la dette...) est notée quand elle survient,
      // puis rappelée une fois par an, au lieu de revenir à chaque trimestre
      const prec = e.defaiteBacASable;
      const cause = defaite.cause ?? defaite.texte;
      const nouvelle = !prec || prec.cause !== cause || e.tour - prec.tour > 1;
      const depuis = nouvelle ? e.tour : prec.depuis;
      if (nouvelle || (e.tour - depuis) % 4 === 0) {
        e.journal.push({ tour: e.tour, trimestre: lib, type: 'alerte', texte: nouvelle ? `${defaite.texte} (Mode bac à sable : la partie continue.)` : `${defaite.texte} La situation dure depuis ${dureeTrimestres(e.tour - depuis)} (mode bac à sable).` });
        e.resultatsTour.alertes.push({ type: 'defaite_evitee', texte: defaite.texte });
      }
      e.defaiteBacASable = { cause, tour: e.tour, depuis };
    }
  }
  majObjectifs(e);
  e.resultatsTour.succes = options.sansPolitique ? [] : majSucces(e);

  // --- 12. Historique et passage au trimestre suivant ------------------------------
  majClassements(e);
  e.historique.push(instantane(e));
  e.tour += 1;
  e.trimestre = trimestreSuivant(e.trimestre);
  if (!e.termine && e.tour > e.nbTours) {
    e.termine = true;
    e.issue = { type: 'fin_mandat', texte: e.horizon ? `Vous avez gouverné jusqu'à la fin de ${e.horizon}.` : 'Vous avez mené votre mandat à son terme.' };
  }
  if (e.termine) {
    cloturerObjectifs(e);
    e.score = calculerScore(e);
  } else if (options.evenementsActifs !== false && options.finDeTour !== false) dossiersSuivants(e, alea, mode, options);
  e.journal = e.journal.map((j, i) => (i >= etat.journal.length ? enMonnaie(e, j) : j));
  e.evenements.enAttente = enMonnaie(e, e.evenements.enAttente);
  // Revue de presse : publiée une fois par tour, par jouerTour
  if (!options.sansPolitique && !options.sansPresse) majPresse(e, etat, decisions);
  e.graine = alea.etat();
  return e;
}

/** Dossiers du tour suivant : événements tirés au sort, rendez-vous du calendrier, crises. */
function dossiersSuivants(e, alea, mode, options = {}) {
  // Dossiers du tour suivant : en rythme semestriel, le tour suivant couvre deux trimestres
  // (événements possibles aux deux trimestres deux fois plus probables, événements saisonniers
  // tirés une fois, rendez-vous à date fixe des deux trimestres)
  const nSuivant = trimestresDuTourPartie(e);
  genererEvenements(e, alea, mode.frequenceEvenements, { max: mode.maxEvenements ?? 3, trimestres: nSuivant });
  if (nSuivant > 1) evenementsDuSecondTrimestre(e);
  // Crises géopolitiques et pénuries (France), tirées avec leur propre aléa
  if (!options.sansPolitique) { injecterCrises(e, mode.maxEvenements ?? 3); injecterPenuries(e, mode.maxEvenements ?? 3); injecterEvenementsInstitutions(e, mode.maxEvenements ?? 3); injecterOpex(e, mode.maxEvenements ?? 3); injecterMenaces(e, mode.maxEvenements ?? 3); injecterCrisesCommerciales(e, mode.maxEvenements ?? 3); injecterChocsMatieres(e, mode.maxEvenements ?? 3, mode.frequenceEvenements); injecterEvenementsCommerce(e, mode.maxEvenements ?? 3, mode.frequenceEvenements); }
}

/**
 * Rendez-vous à date fixe du second trimestre d'un tour semestriel (sommets,
 * élections, grands événements) : tirés avec un aléa séparé, ils restent en
 * attente jusqu'à leur trimestre, où le choix du joueur s'applique.
 */
function evenementsDuSecondTrimestre(e) {
  const trimestre = e.trimestre;
  const tour = e.tour;
  e.trimestre = trimestreSuivant(trimestre);
  e.tour = tour + 1;
  try {
    genererEvenements(e, creerAleatoire(((e.graine ?? 1) ^ 0x85ebca6b) >>> 0), 1, { calendrierSeulement: true, ajouter: true });
  } finally {
    e.trimestre = trimestre;
    e.tour = tour;
  }
}

/** Après une alternance, la nouvelle équipe trouve des dossiers sur son bureau (aléa séparé). */
function ouvrirDossiers(e) {
  if (!e.termine && !e.opposition && !e.evenements.enAttente.length) dossiersSuivants(e, creerAleatoire(((e.graine ?? 1) ^ 0x2545f491) >>> 0), MODES[normaliserMode(e.mode)]);
  return e;
}
/** Présidentielle perdue : prendre la tête de la nouvelle majorité (voir alternance.js). */
export const prendreLaReleve = (etat, campId) => { const e = releve(etat, campId); return e === etat ? etat : ouvrirDossiers(e); };
/** Présidentielle perdue : passer dans l'opposition jusqu'à la présidentielle suivante. */
export const passerDansLOpposition = (etat) => { const e = opposition(etat, jouerTour, (x, id, option) => chiffrerReforme(x, id, option, 4).final.soldeMd); return e === etat ? etat : ouvrirDossiers(e); };

/**
 * Après une défaite, poursuivre la partie en mode bac à sable : utile en
 * partie longue pour voir jusqu'en 2050 les effets des réformes engagées.
 * La défaite reste inscrite (score figé à la date de la défaite) ; les
 * défaites suivantes sont notées au journal sans arrêter la partie.
 */
export function continuerPartie(etat) {
  if (!etat.termine || etat.issue?.type !== 'defaite' || etat.tour > etat.nbTours) return etat;
  const e = structuredClone(etat);
  e.defaites = [...(e.defaites ?? []), { ...e.issue, tour: e.tour - 1, score: e.score?.total ?? null }];
  e.bacASable = true;
  e.termine = false;
  e.issue = null;
  e.score = null;
  // Les objectifs non échus redeviennent en cours
  for (const o of e.objectifs) if (!o.echeanceTour || o.echeanceTour >= e.tour) o.statut = 'en_cours';
  // Allemagne : sans majorité ni alliés, plus rien ne passerait. Le jeu suppose que vous avez réuni la coalition la plus large.
  let hypothese = '';
  if (e.pays === 'allemagne') {
    installerCoalition(e, ['CDUCSU', 'SPD', 'GRUENE']);
    Object.assign(e.politique.coalition, { rompue: false, satisfaction: 45, trimestresCrise: 0 });
    e.politique.bundesrat.soutien = voixAcquises(e);
    hypothese = ` Le jeu suppose que vous restez à la chancellerie avec ${nomAllies(e)}.`;
  }
  e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'alerte', texte: `Vous poursuivez la partie en mode bac à sable : les défaites suivantes seront notées sans arrêter la partie.${hypothese}` });
  return e;
}

/**
 * Aperçu de l'effet de décisions : compare un tour (et quatre tours) joués
 * avec et sans ces décisions, avec le même tirage aléatoire.
 */
export function apercuDecisions(etat, decisions, horizon = 4) {
  const options = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
  let avec = etat, sans = etat;
  const res = [];
  // horizon : en trimestres (4 = un an), quel que soit le rythme de la partie (un tour = un ou deux trimestres)
  for (let k = 0; k < horizon && avec.tour - etat.tour < horizon; k++) {
    avec = jouerTour(avec, k === 0 ? decisions : { budget: decisions.budget }, options);
    sans = jouerTour(sans, {}, options);
    res.push(ecarts(avec, sans));
    if (avec.termine || sans.termine) break;
  }
  return { immediat: res[0], unAn: res[res.length - 1] };
}

/** Simule la partie jusqu'à la fin du trimestre moteur `tour`, comme un aperçu : ni hasard, ni vote, textes supposés adoptés. */
function projeterJusqua(etat, tour, decisions = {}) {
  let e = etat;
  for (let k = 0; e.tour <= tour && !e.termine && k < 24; k++) e = jouerTour(e, k === 0 ? decisions : {}, { evenementsActifs: false, sansPolitique: true, forcerReformes: true });
  return e;
}
/** Promesses que l'on peut signer aujourd'hui, avec leurs cibles (voir promesses.js). */
export const feuilleDeRoute = (etat) => proposerPromesses(etat, projeterJusqua);
/** Signe la feuille de route : [{ id, niveau }]. Renvoie un nouvel état (le même si rien n'est signable). */
export const signerFeuilleDeRoute = (etat, choix) => signerPromesses(etat, choix, projeterJusqua);
/** Où en est la feuille de route, avec les décisions en préparation (null s'il n'y en a pas). */
export const suiviFeuilleDeRoute = (etat, decisions = {}) => suivrePromesses(etat, projeterJusqua, decisions);
/** Lignes rouges que ces décisions vont franchir ce tour-ci. */
export function rupturesFeuilleDeRoute(etat, decisions = {}) {
  if (!etat.promesses || etat.termine) return [];
  const apres = jouerTour(etat, decisions, { evenementsActifs: false, sansPolitique: true, forcerReformes: true });
  return rupturesPrevues(etat, decisions, apres, { voteBudget: voteBudgetPendantLeTour(etat) });
}

/** Écarts d'indicateurs clés entre deux états. */
function ecarts(a, b) {
  return {
    soldeMd: (b.finances.deficit - a.finances.deficit),
    deficitPct: a.finances.deficitRatio - b.finances.deficitRatio,
    dettePct: a.finances.detteRatio - b.finances.detteRatio,
    croissance: a.macro.croissanceAnnuelle - b.macro.croissanceAnnuelle,
    pib: (a.macro.pibReel / b.macro.pibReel - 1) * 100,
    inflation: a.macro.inflation - b.macro.inflation,
    chomage: a.macro.chomage - b.macro.chomage,
    popularite: a.social.popularite - b.social.popularite,
    groupes: Object.fromEntries(Object.keys(a.social.groupes).map((g) => [g, a.social.groupes[g].popularite - b.social.groupes[g].popularite])),
    menages: Object.fromEntries(a.menages.map((m, i) => [m.id, m.revenuReel - b.menages[i].revenuReel])),
    risqueSocial: a.social.risqueGlobal - b.social.risqueGlobal,
    emissions: a.climat.emissions - b.climat.emissions,
    taux10: a.finances.taux10 - b.finances.taux10,
  };
}

/**
 * Chiffre une réforme par simulation : écart, après `horizon` trimestres,
 * entre une trajectoire avec la réforme et une trajectoire sans.
 */
export function chiffrerReforme(etat, id, option, horizon = 12) {
  // Simulation trimestre par trimestre, quel que soit le rythme de la partie (points annuels exacts)
  const options = { evenementsActifs: false, sansPolitique: true };
  let avec = jouerTrimestre(etat, { reformes: [{ id, option }] }, { ...options, forcerReformes: true });
  let sans = jouerTrimestre(etat, {}, options);
  const parAn = [];
  for (let k = 1; k < horizon && !avec.termine && !sans.termine; k++) {
    avec = jouerTrimestre(avec, {}, options);
    sans = jouerTrimestre(sans, {}, options);
    if (k % 4 === 3) parAn.push(ecarts(avec, sans));
  }
  return { final: ecarts(avec, sans), parAn };
}
