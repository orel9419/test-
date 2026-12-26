/**
 * Conseiller du chef de gouvernement : repère les urgences et les
 * opportunités du trimestre et propose une piste d'action, avec l'onglet où
 * agir. Il s'appuie sur les mêmes prévisions que l'interface (votes, censure).
 * Disponible en modes Facile et Intermédiaire.
 */
import { congresElu, dateEnLettres, libellePeriodePartie, nomPeriode, voteBudgetPendantLeTour, dureeTrimestres } from './calendrier.js';
import { malusCamp, objectifsEnRetard, projectionPresidentielle, projectionPresidentielleEtatsUnis } from './objectifs.js';
import { prochainSommet, peutNegocier } from './g7.js';
import { GROUPES } from '../model/ministeres.js';
import { resumeNotation } from './notation.js';
import { risqueConstitutionnel } from './constitution.js';
import { trouverReforme } from './reformes.js';
import { apercuAllocution, SUJETS_ALLOCUTION, actionsCommunication } from './communication.js';
import { combien, mot, finDePhrase, enumeration } from './accord.js';
import { fleuron } from './entreprises.js';
import { structurelSchuldenbremse } from './finances.js';
import { partiAdverse, partiPresident } from './camps.js';
import { allieMecontent, nomAllies, phraseAllies } from './coalition.js';

const NIVEAUX = { alerte: 3, attention: 2, idee: 1 };

/** Vrai si une échéance située `n` trimestres plus tard tombe pendant le tour en cours. */
function echeanceDansLeTour(e, n) {
  return n >= 0 && n < (nomPeriode(e) === 'semestre' && e.trimestre.t % 2 === 1 ? 2 : 1);
}

function trimestresAvant(e, ech) {
  return (ech.annee - e.trimestre.annee) * 4 + (ech.t - e.trimestre.t);
}

/** États-Unis : ce qui peut encore éviter la fermeture des administrations fédérales. */
function fermetureEvitable(e, b) {
  const accord = `un compromis avec les ${partiAdverse(e).pluriel}`;
  if (b.provisoire?.adopte) return `Un financement provisoire passerait${b.compromis?.adopte ? `, ${accord} aussi` : ''} ; ${b.compromis?.adopte ? 'sans l\'un des deux' : 'sans lui'}, les administrations fédérales ferment (shutdown).`;
  if (b.compromis?.adopte) return `Même un financement provisoire échouerait : sans ${accord}, les administrations fédérales ferment (shutdown).`;
  return `Ni un financement provisoire ni ${accord} ne passeraient : les administrations fédérales fermeraient (shutdown). ${b.prixDuVeto ? 'C\'est le prix de votre veto : en négociant la loi du Congrès, un financement provisoire passerait.' : 'Il faut rapprocher votre budget de leurs priorités.'}`;
}

/**
 * @param {object} e état de la partie
 * @param {object|null} prevision résultat de previsionPolitique (facultatif)
 * @returns {Array} conseils triés par urgence : { niveau, titre, texte, onglet }
 */
export function conseils(e, prevision = null, decisions = null) {
  const c = [];
  const f = e.finances, m = e.macro, pol = e.politique;
  const devise = e.statique.devise ?? '€';
  const tr = e.trimestre;

  // --- Budget à voter ce trimestre ----------------------------------------------------
  const trimestreBudget = voteBudgetPendantLeTour(e);
  const periode = nomPeriode(e);
  if (trimestreBudget && prevision?.budget) {
    const b = prevision.budget;
    const passe = e.pays === 'etatsUnis' ? b.adopte && (b.senat ?? 0) >= 60 : b.adopte;
    // États-Unis : à défaut de budget complet, le jeu fait voter un financement provisoire ; l'urgence, c'est quand il échouerait aussi
    const provisoire = e.pays === 'etatsUnis' && ['auto', 'cr'].includes(decisions?.procedureBudget ?? 'auto') && b.provisoire?.adopte;
    if (!passe && provisoire) {
      c.push({ niveau: 'attention', titre: 'Pas de majorité pour votre budget complet', texte: `Prévision : ${b.pour} pour, ${b.contre} contre, ${b.senat} sénateurs (60 nécessaires). Un financement provisoire passerait : il reconduit les crédits de l'an passé, sans vos arbitrages. ${b.compromis?.adopte ? `Un compromis avec les ${partiAdverse(e).pluriel} passerait aussi, et garderait les vôtres.` : `Un compromis avec les ${partiAdverse(e).pluriel} ne suffirait pas à imposer les vôtres.`}`, onglet: 'parlement' });
    } else if (!passe) {
      const piste = { france: 'Un compromis avec les socialistes (onglet Parlement) ou le 49.3, au risque d\'une censure.', allemagne: `Des concessions ${nomAllies(e, 'au')} (compromis) ou des économies moins douloureuses pour leurs électeurs.`, etatsUnis: fermetureEvitable(e, b) }[e.pays];
      c.push({ niveau: 'alerte', titre: 'Le budget ne passe pas en l\'état', texte: `Prévision : ${b.pour} pour, ${b.contre} contre${b.senat !== null && b.senat !== undefined ? `, ${b.senat} sénateurs (60 nécessaires)` : ''}. ${piste}`, onglet: 'parlement' });
    } else {
      c.push({ niveau: 'idee', titre: 'Le budget devrait être adopté', texte: `Vos arbitrages réunissent une majorité ce ${periode}. Attention aux réformes qui pourraient la faire basculer.`, onglet: 'parlement' });
    }
  }
  // --- Censure (France) ---------------------------------------------------------------
  if (e.pays === 'france' && prevision?.censure) {
    const { voix, majorite } = prevision.censure;
    if (voix >= majorite - 20) c.push({ niveau: voix >= majorite ? 'alerte' : 'attention', titre: 'Menace de censure', texte: `Une motion de censure réunirait environ ${voix} voix (${majorite} nécessaires). Ménagez le PS et LIOT, ou évitez le 49.3 ce ${periode}.`, onglet: 'parlement' });
  }
  // --- Coalition (Allemagne) ----------------------------------------------------------
  if (pol.coalition && !pol.coalition.rompue && pol.coalition.satisfaction < 35) {
    const qui = allieMecontent(e);
    c.push({ niveau: pol.coalition.satisfaction < 22 ? 'alerte' : 'attention', titre: `${phraseAllies([qui], 'perd', 'perdent')} patience`, texte: `Satisfaction ${nomAllies(e, 'du', [qui])} : ${Math.round(pol.coalition.satisfaction)}/100. Deux trimestres sous 20 et la coalition se rompt. Respectez l'accord de coalition (${qui === 'GRUENE' ? 'climat, crédits de l\'écologie' : 'retraites à 48 %, investissements'}).`, onglet: 'parlement' });
  }
  // --- États-Unis : shutdown, plafond de la dette ----------------------------------
  if (pol.shutdown) c.push({ niveau: 'alerte', titre: 'Shutdown en cours', texte: `Les administrations non essentielles sont fermées depuis ${combien(pol.shutdown.trimestres, 'trimestre')} : environ −0,15 point de PIB par trimestre. Une loi de financement provisoire sera retentée.`, onglet: 'parlement' });
  if (f.margePlafond !== undefined && f.margePlafond < 900) {
    const reste = f.margePlafond / Math.max(1, f.deficit / 4);
    c.push({ niveau: f.margePlafond < 0 ? 'alerte' : 'attention', titre: 'Plafond de la dette', texte: f.margePlafond < 0 ? 'Le plafond est atteint : le Trésor vit de mesures exceptionnelles. Négociez avec le Congrès ou passez par la réconciliation.' : `Il reste ${Math.round(f.margePlafond)} Md$ avant le plafond, soit environ ${Math.max(0, reste).toFixed(1).replace('.', ',')} ${mot(reste, 'trimestre')} de déficit.`, onglet: 'parlement' });
  }
  // --- Allemagne : frein à l'endettement ------------------------------------------------
  const frein = e.statique.regles.nationale;
  if (frein?.type === 'schuldenbremse') {
    const structurel = structurelSchuldenbremse(e, f.deficitRatio), plafond = frein.plafondStructurelBund + frein.plafondStructurelLaender;
    if (structurel > 0.8 * plafond) {
      const enPourcent = (x) => `${x.toFixed(2).replace('.', ',')} %`;
      c.push({ cle: 'frein', niveau: structurel > plafond ? 'alerte' : 'attention', titre: structurel > plafond ? 'Le frein à l\'endettement est dépassé' : 'Le frein à l\'endettement se rapproche', texte: `Déficit structurel estimé à ${enPourcent(structurel)} du PIB, pour un plafond de ${enPourcent(plafond)}. La défense au-delà de 1 % du PIB et le fonds d'infrastructures n'y comptent pas : tout se joue sur les autres dépenses et sur les impôts. Un dépassement en fin d'année fâche la CDU/CSU et peut finir à Karlsruhe.`, onglet: 'budget' });
    }
  }
  // --- Marchés -----------------------------------------------------------------------
  if (f.spread > 120 || f.crise) {
    c.push({ cle: 'marches', niveau: f.spread > 200 ? 'alerte' : 'attention', titre: 'Les marchés s\'inquiètent', texte: `Écart de taux : ${Math.round(f.spread)} points de base. Annoncer une trajectoire crédible de déficit (onglet Impôts et dette) et la tenir rassure les investisseurs.`, onglet: 'fiscalite' });
  }
  // --- Agences de notation ------------------------------------------------------------
  const notes = resumeNotation(e);
  for (const a of (notes?.agences ?? []).filter((x) => x.risque === 'degradation' && x.dans <= 1)) {
    c.push({ niveau: a.dans === 0 ? 'alerte' : 'attention', titre: `${a.nom} pourrait dégrader la note`, texte: `Note ${a.note}, perspective ${a.perspective === 'negative' ? 'négative' : a.perspective}, revue ${a.prochaineRevue}. Annoncer une trajectoire de déficit crédible (et la tenir), réduire le déficit ou éviter l'instabilité peut l'empêcher.`, onglet: 'fiscalite' });
  }
  // --- Réformes exposées à une censure constitutionnelle ----------------------------------
  for (const r of decisions?.reformes ?? []) {
    const rc = risqueConstitutionnel(e.pays, r.id, r.option);
    if (rc && rc.risque >= 0.3) c.push({ niveau: 'attention', titre: 'Risque de censure constitutionnelle', texte: `${trouverReforme(r.id, e.pays)?.nom ?? r.id} : environ ${Math.round(rc.risque * 100)} % de risque de censure ${rc.type === 'totale' ? 'totale' : 'partielle'} par ${rc.juridiction === 'Conseil constitutionnel' ? 'le Conseil constitutionnel' : `la ${rc.juridiction}`}. ${rc.motif}`, onglet: 'reformes' });
  }
  // --- États-Unis : le Congrès qui arrive, et l'humeur du parti du président -------------
  const elu = e.pays === 'etatsUnis' ? congresElu(e) : null;
  if (elu) {
    const { chambre, senat, entree } = elu.resultat;
    c.push({ cle: 'congres', niveau: 'attention', titre: 'Un nouveau Congrès arrive', texte: `Élu avant votre arrivée, il siège à partir du ${dateEnLettres(entree)} : ${chambre.DEM} démocrates sur 435 à la Chambre, ${senat.DEM} sur 100 au Sénat. Ce tour est le dernier où votre parti y est majoritaire : une loi que les démocrates refuseraient passe maintenant, ou plus du tout.`, onglet: 'parlement' });
  }
  if (e.pays === 'etatsUnis' && malusCamp(e) >= 0.5) {
    const camp = partiPresident(e);
    c.push({ cle: 'camp', niveau: 'attention', titre: 'Votre propre camp décroche', texte: `Les élus ${camp.id === 'DEM' ? 'démocrates' : 'républicains'} vous reprochent trop de concessions. Leurs électeurs se mobiliseront moins : environ ${malusCamp(e).toFixed(1).replace('.', ',')} ${mot(malusCamp(e), 'point')} de moins à la prochaine présidentielle. Un veto, ou un texte qui leur plaît, les ramènerait.`, onglet: 'parlement' });
  }
  // --- Élections proches --------------------------------------------------------------
  // Un nom qui donne déjà ses dates (« Berlin (20 septembre) ») se passe de « dans six mois »
  const quand = (ech, n) => (echeanceDansLeTour(e, n) ? ` ce ${periode}` : ech.nom.includes('(') ? '' : ` dans ${dureeTrimestres(n)}`);
  for (const ech of e.statique.calendrier.echeances ?? []) {
    const n = trimestresAvant(e, ech);
    if (n < 0 || n > 2 || ech.resultat) continue;
    if (ech.type === 'presidentielle') {
      const p = e.pays === 'etatsUnis' ? projectionPresidentielleEtatsUnis(e) : projectionPresidentielle(e);
      c.push({ niveau: p < 50 ? 'alerte' : 'attention', titre: `${ech.nom}${quand(ech, n)}`, texte: `Projection pour votre camp : ${p.toFixed(1).replace('.', ',')} %. La popularité, le chômage et l'inflation pèsent le plus.`, onglet: 'opinion' });
    } else if (['legislatives', 'mi_mandat', 'regionales', 'landtag', 'europeennes'].includes(ech.type)) {
      c.push({ niveau: 'attention', titre: `${ech.nom}${quand(ech, n)}`, texte: 'Le résultat découlera des intentions de vote du baromètre : évitez les mesures impopulaires juste avant le scrutin.', onglet: 'opinion' });
    }
  }
  // --- Climat social ------------------------------------------------------------------
  // Le risque se lit groupe par groupe, sur 100 : au-delà de 55, un mouvement peut éclater (voir social.js)
  const [idPire, pire] = Object.entries(e.social.groupes).sort((a, b) => b[1].risque - a[1].risque)[0];
  if (!e.social.mobilisation && pire.risque > 35) {
    c.push({ niveau: pire.risque > 55 ? 'alerte' : 'attention', titre: 'Risque de mouvement social', texte: `${GROUPES[idPire]?.nom ?? idPire} : risque de ${Math.round(pire.risque)} sur 100, popularité de ${Math.round(pire.popularite)} %. Au-delà de 55, un mouvement peut éclater. Une compensation ciblée (onglet Ménages pour mesurer) peut désamorcer la colère.`, onglet: 'menages' });
  }
  // --- Entreprises --------------------------------------------------------------------
  const x = e.entreprises;
  // Sommet du G7 : préparer, puis négocier
  if (e.g7 && peutNegocier(e)) {
    const s = prochainSommet(e);
    if (s.ceTour) c.push({ niveau: 'idee', titre: `Sommet du G7 ce ${periode}${s.presidence ? ' : vous présidez' : ` (${s.hoteNom})`}`, texte: 'Choisissez deux priorités et votre niveau d\'ambition. Face à un membre hostile, une bilatérale ou une concession peut débloquer le consensus.', onglet: 'diplomatie' });
    else if (s.trimestresAvant <= 2 && (e.g7.preparation ?? 0) < 3) c.push({ niveau: 'idee', titre: `G7 ${s.annee} dans ${dureeTrimestres(s.trimestresAvant)}`, texte: 'Mobiliser vos sherpas (1 point de capital diplomatique) facilitera vos priorités au sommet.', onglet: 'diplomatie' });
  }
  if (x && x.climatAffaires < 93) c.push({ niveau: 'attention', titre: 'Les entreprises hésitent à investir', texte: `Climat des affaires : ${x.climatAffaires.toFixed(0)} (100 = moyenne). Stabilité fiscale, rencontres avec les dirigeants et programmes industriels peuvent l'améliorer.`, onglet: 'entreprises' });
  const fragile = x?.fleurons.filter((fl) => fl.sante < 35);
  if (fragile?.length) c.push({ niveau: 'attention', titre: 'Un fleuron national en difficulté', texte: `Santé financière basse : ${enumeration(fragile.map((fl) => fleuron(e, fl.id)?.nom ?? fl.id))}. Une prise de participation ou une action spécifique peut le protéger d'un rachat.`, onglet: 'entreprises' });
  // --- Événements et grands rendez-vous -------------------------------------------
  // Seuls les dossiers encore sans réponse : une fois tranchés, le rappel disparaît
  const sansReponse = e.evenements.enAttente.filter((ev) => !decisions?.evenements?.[ev.id]);
  const rdv = sansReponse.filter((ev) => ev.grandRendezVous);
  if (rdv.length) c.push({ cle: 'rendezvous', niveau: 'idee', titre: `Grand rendez-vous ce ${periode}`, texte: `${finDePhrase(rdv.map((ev) => ev.titre).join(' ; '))} Vos choix pèsent sur l'influence et la fierté nationale.`, onglet: 'evenements' });
  const autres = sansReponse.length - rdv.length;
  if (autres > 0) c.push({ cle: 'evenements', niveau: 'attention', titre: `${autres} dossier${autres > 1 ? 's' : ''} en attente de décision`, texte: 'Sans choix de votre part, la première option s\'appliquera.', onglet: 'evenements' });
  // --- Électricité : l'hiver approche avec une marge faible ------------------------------
  const elec = e.electricite?.dernier?.reel;
  if (elec && Number.isFinite(elec.marge) && (tr.t === 4 || tr.t === 1) && elec.marge < 3) {
    c.push({ niveau: elec.marge < 0 ? 'alerte' : 'attention', titre: 'Hiver : la marge électrique est faible', texte: `Marge d'environ ${elec.marge.toFixed(1).replace('.', ',')} GW à la pointe. Une vague de froid pourrait imposer des coupures : effacements de consommation, turbines de secours ou report d'une fermeture réduisent le risque.`, onglet: 'energie' });
  }
  // --- Objectifs en retard ------------------------------------------------------------
  const retard = objectifsEnRetard(e);
  // Plusieurs objectifs en retard : un différent à chaque tour, plutôt que toujours le même
  if (retard.length) {
    const { objectif: o, ecoule } = retard[(e.tourJeu ?? e.tour) % retard.length];
    c.push({ niveau: 'attention', titre: retard.length > 1 ? `Objectifs principaux en retard (${retard.length})` : 'Objectif principal en retard', texte: `${o.nom} : ${Math.round(o.progression * 100)} % du chemin parcouru${o.echeanceTour ? `, pour ${Math.round(ecoule * 100)} % du temps écoulé` : ''}.`, onglet: 'tableau' });
  }
  // Allocution : le sujet le plus porteur du moment (préoccupations et bilan)
  const allocution = actionsCommunication(e).find((x) => x.id === 'allocution');
  if (!decisions?.communication && allocution?.disponible && (e.communication?.usure ?? 0) < 0.4 && e.opinion) {
    const meilleur = Object.keys(SUJETS_ALLOCUTION).filter((id) => id !== 'general').map((id) => apercuAllocution(e, id)).sort((a, b) => b.effetImmediat - a.effetImmediat)[0];
    if (meilleur && meilleur.multiplicateur > 1.05) c.push({ niveau: 'idee', titre: `Allocution : parlez de « ${meilleur.nom.toLowerCase()} »`, texte: `Préoccupation n° ${meilleur.rang} des ${e.pays === 'allemagne' ? 'Allemands' : e.pays === 'etatsUnis' ? 'Américains' : 'Français'}${meilleur.bilan >= 2 ? ', et votre bilan sur ce thème progresse' : ''} : une ${allocution.court.charAt(0).toLowerCase()}${allocution.court.slice(1)} sur ce sujet rapporterait environ ${meilleur.effetImmediat.toFixed(1).replace('.', ',')} points de popularité.`, onglet: 'communication' });
  }
  // --- Pistes quand tout va bien ------------------------------------------------------
  if (!c.some((k) => k.niveau === 'alerte')) {
    if (x && !x.programmes.some((p) => p.fin === null)) c.push({ niveau: 'idee', titre: 'Mettre l\'État stratège en marche', texte: 'Aucun programme d\'investissement stratégique n\'est lancé : nucléaire, semi-conducteurs, défense, IA... Les effets sont lents, mieux vaut commencer tôt.', onglet: 'entreprises' });
    if (m.inflation > 3) c.push({ niveau: 'idee', titre: 'Inflation élevée', texte: `L'inflation atteint ${m.inflation.toFixed(1).replace('.', ',')} %. Protéger les ménages modestes coûte moins cher avec un chèque ciblé qu'avec un bouclier général.`, onglet: 'reformes' });
  }
  return c.sort((a, b) => NIVEAUX[b.niveau] - NIVEAUX[a.niveau]).slice(0, 6).map((k) => ({ ...k, texte: devise === '$' ? k.texte.replace(/Md€/g, 'Md$') : k.texte, trimestre: libellePeriodePartie(e) }));
}
