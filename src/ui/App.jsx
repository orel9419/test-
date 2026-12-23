import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { creerPartie, jouerTour, apercuDecisions, previsionPolitique, conseils as calculerConseils, continuerPartie, cohabitationJoueur, chiffresParlants, nombreDecisionsCommerce, campDe } from '../engine/index.js';
import { libellePeriodePartie, tourDeJeu, nbToursDeJeu, nomPeriode, moisDuTour, trimestresCouverts, voteBudgetPendantLeTour } from '../engine/calendrier.js';
import { trouverReforme } from '../engine/reformes.js';
import { MODES, normaliserMode } from '../model/parametres.js';
import { PAYS, contexte } from './donnees.js';
import { sauvegarderLocal, chargerLocal, effacerLocal, importerJSON, lirePreference, ecrirePreference, lienValide, telechargerTexte, exporterJSON } from './sauvegarde.js';
import { ouvrirBibliotheque, demanderConservation, TAILLE_MAX_BIBLIOTHEQUE, ErreurBibliotheque } from './bibliotheque.js';
import { pct, nombre, md, definirDevise } from './format.js';
import Nombre from './composants/Nombre.jsx';
import Jauge from './composants/Jauge.jsx';
import Notifications from './composants/Notifications.jsx';
import Confettis from './composants/Confettis.jsx';
import Conseiller from './composants/Conseiller.jsx';
import VisiteGuidee from './composants/VisiteGuidee.jsx';
import ModaleSauvegarde from './composants/ModaleSauvegarde.jsx';
import EnregistrerPartie from './composants/EnregistrerPartie.jsx';
import MesParties from './composants/MesParties.jsx';
import Modale from './composants/Modale.jsx';
import Options from './composants/Options.jsx';
import APropos from './composants/APropos.jsx';
import SalleTrophees from './composants/SalleTrophees.jsx';
import { enregistrerTrophees, stockageNavigateur } from './trophees.js';
import { lireOptions, ecrireOptions, appliquerOptions, ONGLETS_AVANCES, codeDePartie, graineDepuisCode } from './options.js';
import { partager } from './partage.js';
import Accueil from './ecrans/Accueil.jsx';
import TableauDeBord from './ecrans/TableauDeBord.jsx';
import Budget from './ecrans/Budget.jsx';
import Fiscalite from './ecrans/Fiscalite.jsx';
import Reformes from './ecrans/Reformes.jsx';
import Parlement from './ecrans/Parlement.jsx';
import Entreprises from './ecrans/Entreprises.jsx';
import Opinion from './ecrans/Opinion.jsx';
import Diplomatie from './ecrans/Diplomatie.jsx';
import GrandsRendezVous from './ecrans/GrandsRendezVous.jsx';
import Evenements from './ecrans/Evenements.jsx';
import Menages from './ecrans/Menages.jsx';
import Journal from './ecrans/Journal.jsx';
import RevuePresse from './ecrans/RevuePresse.jsx';
import Sources from './ecrans/Sources.jsx';
import FinDePartie from './ecrans/FinDePartie.jsx';
import Objectifs from './ecrans/Objectifs.jsx';
import BilanTour from './ecrans/BilanTour.jsx';
import Scenes from './composants/Scenes.jsx';
import { scenesDuTour } from './scenes.js';
import { preparerSons, jouerSon } from './sons.js';
import Classements from './ecrans/Classements.jsx';
import Communication from './ecrans/Communication.jsx';
import Armees from './ecrans/Armees.jsx';
import Dissuasion from './ecrans/Dissuasion.jsx';
import GroupeAeronaval from './ecrans/GroupeAeronaval.jsx';
import Securite from './ecrans/Securite.jsx';
import Express from './express/Express.jsx';
import Hangar from './composants/Hangar.jsx';
import Geopolitique from './ecrans/Geopolitique.jsx';
import ProduireEnFrance from './ecrans/ProduireEnFrance.jsx';
import FondsSouverain from './ecrans/FondsSouverain.jsx';
import Institutions from './ecrans/Institutions.jsx';
import CommerceExterieur from './ecrans/CommerceExterieur.jsx';
import Energie, { nombreDecisionsEnergie } from './ecrans/Energie.jsx';
import Ressources, { nombreDecisionsRessources } from './ecrans/Ressources.jsx';
import { combien } from '../engine/accord.js';

const ONGLETS = [
  { id: 'tableau', nom: 'Tableau de bord', court: 'Accueil', icone: '📊' },
  { id: 'reformes', nom: 'Réformes', court: 'Réformes', icone: '📜' },
  { id: 'budget', nom: 'Budget des ministères', court: 'Budget', icone: '🏛️' },
  { id: 'parlement', nom: 'Parlement', court: 'Parlement', icone: '🗳️' },
  { id: 'evenements', nom: 'Événements', court: 'Événements', icone: '⚡' },
  { id: 'fiscalite', nom: 'Impôts et dette', court: 'Impôts', icone: '💶' },
  { id: 'entreprises', nom: 'Entreprises et État stratège', court: 'Entreprises', icone: '🏭' },
  { id: 'opinion', nom: 'Opinion et élections', court: 'Opinion', icone: '📣' },
  { id: 'diplomatie', nom: 'Diplomatie', court: 'Monde', icone: '🌍' },
  { id: 'classements', nom: 'Classements', court: 'Rangs', icone: '🏆' },
  { id: 'rendezvous', nom: 'Grands rendez-vous', court: 'Sommets', icone: '🏅' },
  { id: 'menages', nom: 'Ménages', court: 'Ménages', icone: '👪' },
  { id: 'presse', nom: 'Revue de presse', court: 'Presse', icone: '📰' },
  { id: 'journal', nom: 'Journal', court: 'Journal', icone: '🗞️' },
  { id: 'sources', nom: 'Données et sources', court: 'Sources', icone: '🔎' },
  { id: 'communication', nom: 'Communication', court: 'Communication', icone: '🎤' },
  { id: 'armees', nom: 'Armées', court: 'Armées', icone: '🎖️' },
  { id: 'gan', nom: 'Groupe aéronaval', court: 'Groupe aéronaval', icone: '🚢' },
  { id: 'dissuasion', nom: 'Dissuasion', court: 'Dissuasion', icone: '⚓' },
  { id: 'securite', nom: 'Sécurité et justice', court: 'Sécurité', icone: '🛡️' },
  { id: 'geopolitique', nom: 'Géopolitique', court: 'Géopolitique', icone: '🗺️' },
  { id: 'relocalisation', nom: 'Produire en France', court: 'Produire', icone: '🇫🇷' },
  { id: 'fonds', nom: 'Fonds souverain', court: 'Fonds', icone: '💰' },
  { id: 'commerce', nom: 'Commerce extérieur', court: 'Commerce', icone: '🚢' },
  { id: 'energie', nom: 'Énergie et électricité', court: 'Énergie', icone: '🔌' },
  { id: 'ressources', nom: 'Ressources et matières premières', court: 'Ressources', icone: '🛢️' },
  { id: 'institutions', nom: 'Institutions', court: 'Institutions', icone: '⚖️' },
];

/** Sept rubriques, chacune avec ses sous-onglets : une navigation plus simple. */
const RUBRIQUES = [
  { id: 'accueil', nom: 'Tableau de bord', court: 'Accueil', icone: '📊', onglets: ['tableau'] },
  { id: 'gouverner', nom: 'Gouverner', court: 'Gouverner', icone: '📜', onglets: ['reformes', 'budget', 'fiscalite'] },
  { id: 'regalien', nom: 'Régalien', court: 'Régalien', icone: '🎖️', onglets: ['armees', 'gan', 'dissuasion', 'securite'] },
  { id: 'politique', nom: 'Politique et opinion', court: 'Opinion', icone: '📣', onglets: ['institutions', 'communication', 'opinion', 'parlement', 'evenements'] },
  { id: 'economie', nom: 'Économie', court: 'Économie', icone: '🏭', onglets: ['energie', 'ressources', 'commerce', 'relocalisation', 'entreprises', 'fonds', 'menages'] },
  { id: 'monde', nom: 'Monde', court: 'Monde', icone: '🌍', onglets: ['geopolitique', 'diplomatie', 'classements', 'rendezvous'] },
  { id: 'journal', nom: 'Presse et journal', court: 'Presse', icone: '📰', onglets: ['presse', 'journal', 'sources'] },
];
const rubriqueDe = (onglet) => RUBRIQUES.find((r) => r.onglets.includes(onglet)) ?? RUBRIQUES[0];

const DECISIONS_VIDES = { budget: {}, impots: {}, reformes: [], diplomatie: [], evenements: {}, entreprises: [], programmes: [], procedureBudget: 'auto', procedureReformes: 'vote', referendum: null, dissolution: false, questionConfiance: false, nominationPM: null, g7: null, g7Preparation: false, communication: null, defense: null, chantiers: [], gan: null, gan2: null, deploiements: {}, fondsAllocation: null, relocalisations: [], congres: false, cohabitation: null, securite: null, antiterrorisme: null, guerreEconomique: [], plans: {}, ciblesPIB: {}, ciblesMd: {}, energie: null, matieres: null, commerce: null };

/** Décisions par défaut d'un tour : on conserve les curseurs et les taux en vigueur. */
function decisionsInitiales(partie) {
  if (!partie) return DECISIONS_VIDES;
  return {
    ...DECISIONS_VIDES,
    budget: Object.fromEntries(Object.entries(partie.budget).map(([id, l]) => [id, l.variationVolume ?? 0])),
    impots: Object.fromEntries(Object.entries(partie.impots).filter(([, c]) => c.taux !== null).map(([id, c]) => [id, c.taux])),
    partCourtTerme: partie.finances.partCourtTerme,
  };
}

/** Le vote du budget raconté simplement : vote, 49.3 et motion de censure, ordonnances ou rejet. */
function notificationBudget(b) {
  const vote = `${b.pour} pour, ${b.contre} contre`;
  const senat = b.senat !== null && b.senat !== undefined ? ` ; Sénat : ${b.senat} voix` : '';
  if (b.censure) {
    return b.censure.adoptee
      ? { type: 'alerte', icone: '⚠️', duree: 9000, titre: 'Motion de censure adoptée', texte: `Faute de majorité (pointage : ${vote}), vous avez engagé la responsabilité du gouvernement (article 49.3). La motion de censure a réuni ${b.censure.voix} voix, il en fallait ${b.censure.majorite} : le gouvernement est renversé et son budget tombe avec lui.` }
      : { type: 'bon', icone: '🏛️', duree: 9000, titre: 'Budget adopté par le 49.3', texte: `Faute de majorité (pointage : ${vote}), vous avez engagé la responsabilité du gouvernement (article 49.3). La motion de censure n'a réuni que ${b.censure.voix} voix sur les ${b.censure.majorite} nécessaires : le budget est considéré comme adopté, sans vote.` };
  }
  if (b.adopte && b.procedure === 'ordonnances' && b.pour <= b.contre) return { type: 'alerte', titre: 'Budget mis en œuvre par ordonnances', texte: `Rejeté au vote (${vote}), il s'applique quand même par ordonnances (article 47) : c'est légal, mais très contesté.` };
  if (b.adopte) return { type: 'bon', titre: 'Budget adopté', texte: `Voté par le Parlement : ${vote}${senat}.` };
  return { type: 'alerte', titre: 'Budget rejeté', texte: `${vote}${senat}. En attendant, les crédits et les impôts de l'an dernier sont reconduits.` };
}

/** Notifications à afficher après un tour : succès, élections, votes, entreprises, grands événements. */
function notificationsDuTour(avant, apres) {
  const n = [];
  const r = apres.resultatsTour ?? {};
  let fete = false;
  for (const s of r.succes ?? []) { n.push({ type: 'succes', icone: s.icone, titre: `Succès débloqué : ${s.nom}`, texte: s.description }); fete = true; }
  const nouvelles = (apres.elections?.historique ?? []).slice((avant.elections?.historique ?? []).length);
  for (const el of nouvelles) {
    n.push({ type: el.victoireCamp === false ? 'alerte' : 'election', titre: el.nom, texte: el.resume, duree: 9000 });
    if (el.victoireCamp) fete = true;
  }
  if (r.budget) n.push(notificationBudget(r.budget));
  for (const x of (r.reformes ?? []).filter((x) => !x.erreur && !x.censurePartielle)) n.push({ type: 'bon', titre: x.referendum ? 'Réforme adoptée par référendum' : 'Réforme adoptée', texte: trouverReforme(x.id)?.nom ?? x.id.replace(/_/g, ' ') });
  for (const c of (r.constitution ?? []).filter((x) => x.decision === 'totale' || x.decision === 'partielle')) n.push({ type: 'alerte', icone: '⚖️', titre: c.decision === 'totale' ? 'Réforme censurée' : 'Censure partielle', texte: c.texte, duree: 9000 });
  for (const d of (r.notation ?? []).filter((x) => x.action === 'degradation' || x.action === 'relevement')) n.push({ type: d.action === 'degradation' ? 'alerte' : 'succes', icone: d.action === 'degradation' ? '📉' : '📈', titre: d.action === 'degradation' ? 'Note dégradée' : 'Note relevée', texte: d.texte });
  if (r.referendum && !r.referendum.adopte) n.push({ type: 'alerte', titre: 'Référendum perdu', texte: `${r.referendum.nom} : ${nombre(100 - r.referendum.oui, 1)} % de non.` });
  for (const x of (r.entreprises ?? []).filter((x) => x.texte)) n.push({ type: 'entreprise', titre: 'Entreprises', texte: x.texte });
  for (const [id, g] of Object.entries(apres.grandsEvenements ?? {})) {
    if (g.reussite !== undefined && avant.grandsEvenements?.[id]?.reussite === undefined) {
      const coupe = id === 'cdm2038';
      n.push({ type: g.reussite ? 'succes' : 'alerte', icone: g.reussite ? (coupe ? '⚽' : '🥇') : '😬', titre: g.reussite ? (coupe ? 'Une Coupe du monde réussie !' : 'Des Jeux réussis !') : (coupe ? 'Une Coupe du monde ternie' : 'Des Jeux ternis'), texte: g.reussite ? 'Le pays rayonne : influence et fierté nationale en hausse.' : 'Incidents et polémiques : l\'image du pays en souffre.' });
      if (g.reussite) fete = true;
    }
  }
  return { liste: n, fete };
}

export default function App() {
  const [options, setOptions] = useState(lireOptions);
  // Mode Express : ouvert directement par un lien partagé (?express ou ?defi)
  const [express, setExpress] = useState(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      if (q.has('defi')) return { quotidien: true };
      if (q.has('express')) return { quotidien: false };
    } catch { /* pas de fenêtre */ }
    return null;
  });
  const [hangar, setHangar] = useState(false);
  const quitterExpress = useCallback(() => {
    setExpress(null);
    try { if (window.location.search) window.history.replaceState(null, '', window.location.pathname); } catch { /* sans historique */ }
  }, []);
  const [fenetre, setFenetre] = useState(null); // 'menu' | 'options' | 'apropos' | 'confirmer' | null
  const [partie, setPartie] = useState(null);
  const [decisions, setDecisions] = useState(DECISIONS_VIDES);
  const [onglet, setOnglet] = useState('tableau');
  // Dernier sous-onglet visité dans chaque rubrique (pour y revenir)
  const [dernierOnglet, setDernierOnglet] = useState({});
  useEffect(() => {
    setDernierOnglet((d) => ({ ...d, [rubriqueDe(onglet).id]: onglet }));
    try { window.scrollTo({ top: 0 }); } catch { /* environnement sans fenêtre */ }
  }, [onglet]);
  const [bilan, setBilan] = useState(null);
  const [scenes, setScenes] = useState(null); // votes et soirées électorales à jouer avant le bilan
  const feteEnAttente = useRef(false);
  const [apercu, setApercu] = useState(null);
  const [prevision, setPrevision] = useState(null);
  const [message, setMessage] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [fete, setFete] = useState(0);
  const [precedent, setPrecedent] = useState(null);
  const [visite, setVisite] = useState(false);
  const [calcul, setCalcul] = useState(false); // le tour est en train de se jouer
  const enCalcul = useRef(false);
  const [sauvegarde, setSauvegarde] = useState(null); // 'export' | 'import' | null
  const [quitter, setQuitter] = useState(false);
  // Dernière partie jouée (enregistrement automatique), relue à chaque retour à l'accueil
  const [sauvegardeExistante, setSauvegardeExistante] = useState(chargerLocal);
  const premierAffichage = useRef(true);
  useEffect(() => {
    if (premierAffichage.current) { premierAffichage.current = false; return; }
    if (!partie) setSauvegardeExistante(chargerLocal());
  }, [partie]);
  // « Mes parties » : parties enregistrées sous un nom ; « lien » : celle que la partie en cours met à jour
  const [biblio, setBiblio] = useState(null);
  const [fiches, setFiches] = useState([]);
  const [lien, setLien] = useState(null);
  const [mesParties, setMesParties] = useState(false);
  const [enregistrement, setEnregistrement] = useState(null); // 'courante' | 'accueil' | null
  const [garde, setGarde] = useState(null); // { type: 'reprendre', fiche, note } | { type: 'demarrer', params }
  useEffect(() => {
    let actif = true;
    ouvrirBibliotheque()
      .then(async (b) => { const l = await b.lister().catch(() => []); if (actif) { setBiblio(b); setFiches(l); } })
      .catch(() => { /* aucun stockage : la bibliothèque reste vide */ });
    return () => { actif = false; };
  }, []);
  const ranger = useCallback((f) => setFiches((l) => [f, ...l.filter((x) => x.id !== f.id)].sort((a, b) => (b.modifie ?? '').localeCompare(a.modifie ?? ''))), []);
  // Arrivée depuis le bouton « Reprendre ma partie » du site (?reprendre) : la partie reprend directement
  const repriseDemandee = useRef(false);
  useEffect(() => {
    if (repriseDemandee.current) return;
    repriseDemandee.current = true;
    try {
      const q = new URLSearchParams(window.location.search);
      if (!q.has('reprendre')) return;
      window.history.replaceState(null, '', window.location.pathname);
      if (sauvegardeExistante && !partie) reprendre(sauvegardeExistante, sauvegardeExistante.lien);
    } catch { /* pas de fenêtre */ }
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const minuterie = useRef(null);
  const compteur = useRef(0);
  const attente = useRef([]);

  // Options : appliquées au document, mémorisées, et thème « comme l'appareil » suivi en direct
  useEffect(() => {
    appliquerOptions(options);
    ecrireOptions(options);
    if (options.theme !== 'auto') return undefined;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const suivre = () => appliquerOptions(options);
    mq?.addEventListener?.('change', suivre);
    return () => mq?.removeEventListener?.('change', suivre);
  }, [options]);

  // Les navigateurs n'autorisent le son qu'après un premier geste du joueur
  useEffect(() => {
    const geste = () => preparerSons();
    window.addEventListener('pointerdown', geste, { once: true });
    window.addEventListener('keydown', geste, { once: true });
    return () => { window.removeEventListener('pointerdown', geste); window.removeEventListener('keydown', geste); };
  }, []);

  // Monnaie de la partie (€ ou $) pour toutes les mises en forme
  useEffect(() => { definirDevise(partie?.statique.devise); }, [partie]);

  // Revue de presse : la dernière édition est signalée « nouveau » tant qu'elle n'a pas été ouverte
  const [editionLue, setEditionLue] = useState(null);
  const derniereEdition = partie?.presse?.editions?.at(-1)?.tour ?? null;
  useEffect(() => { if (onglet === 'presse' && derniereEdition !== null) setEditionLue(derniereEdition); }, [onglet, derniereEdition]);

  // Aperçu en temps réel des décisions (différé pour rester fluide)
  useEffect(() => {
    if (!partie || partie.termine) return undefined;
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => {
      try {
        setApercu(apercuDecisions(partie, { budget: decisions.budget, ciblesPIB: decisions.ciblesPIB, ciblesMd: decisions.ciblesMd, impots: decisions.impots, reformes: decisions.reformes, partCourtTerme: decisions.partCourtTerme }));
        setPrevision(previsionPolitique(partie, decisions));
      } catch (err) {
        console.error(err);
      }
    }, 300);
    return () => clearTimeout(minuterie.current);
  }, [partie, decisions]);

  const mode = partie ? MODES[normaliserMode(partie.mode)] : null;
  const conseils = useMemo(() => (partie && !partie.termine && mode?.conseiller ? calculerConseils(partie, prevision, decisions) : []), [partie, prevision, mode, decisions]);

  /** Coupe ou rétablit les sons ; un froissement de papier confirme leur retour. */
  const basculerSons = useCallback(() => {
    const oui = options.sons === false;
    setOptions((o) => ({ ...o, sons: oui }));
    if (oui) setTimeout(() => jouerSon('papier'), 60);
  }, [options.sons]);

  const notifier = useCallback((liste) => {
    setNotifications((n) => [...n, ...liste.map((x) => ({ ...x, id: ++compteur.current }))].slice(-6));
  }, []);
  const fermerNotification = useCallback((id) => setNotifications((n) => n.filter((x) => x.id !== id)), []);

  const demarrer = useCallback(({ pays, mode: m, calendrier, role, intensite, camp, code }) => {
    const graine = graineDepuisCode(code) ?? Math.floor(Math.random() * 2 ** 31);
    const p = creerPartie({ pays, donnees: PAYS[pays].donnees, contexte, mode: m, graine, calendrier, role, intensite, camp, rythme: 'semestre' });
    try { window.scrollTo({ top: 0 }); } catch { /* environnement sans fenêtre */ }
    setPartie(p);
    setDecisions(decisionsInitiales(p));
    setOnglet('tableau');
    setPrecedent(null);
    setLien(null);
    sauvegarderLocal(p, decisionsInitiales(p), null);
    if (p.mode === 'facile' && !lirePreference('cdg:visite')) setVisite(true);
    notifier([{ type: 'info', duree: 9000, icone: p.statique.drapeau, titre: `Vous prenez vos fonctions : ${p.statique.chefGouvernement.titre}`, texte: `${libellePeriodePartie(p)} · mode ${MODES[p.mode].nom}. Un tour de jeu dure ${nomPeriode(p) === 'semestre' ? 'six mois' : 'trois mois'}. ${p.evenements.enAttente.length ? `${combien(p.evenements.enAttente.length, 'dossier vous attend', 'dossiers vous attendent')} déjà.` : ''}` }]);
  }, [notifier]);

  /** Reprend une sauvegarde ; « l » : la partie de « Mes parties » qu'elle mettra à jour, s'il y en a une. */
  const reprendre = useCallback((s, l = null) => {
    enregistrerTrophees(stockageNavigateur(), s.partie?.succes ?? [], { mode: s.partie?.mode, role: s.partie?.role });
    const d = { ...DECISIONS_VIDES, ...(s.decisions ?? decisionsInitiales(s.partie)) };
    const lienRepris = lienValide(l);
    setPartie(s.partie);
    setDecisions(d);
    setLien(lienRepris);
    setOnglet('tableau');
    setPrecedent(null);
    sauvegarderLocal(s.partie, d, lienRepris);
  }, []);

  /** Après chaque tour : la partie enregistrée sous un nom suit la partie en cours. */
  const suivreLien = useCallback((p, d, l) => {
    if (!l || !biblio) return;
    biblio.enregistrer({ id: l.id, partie: p, decisions: d })
      .then((f) => { ranger(f); setLien((x) => (x && x.id === f.id && x.nom !== f.nom ? { id: f.id, nom: f.nom } : x)); })
      .catch((err) => setMessage(`La partie « ${l.nom} » n'a pas pu être mise à jour dans Mes parties : ${err.message}`));
  }, [biblio, ranger]);

  const exigerBiblio = useCallback(() => {
    if (!biblio) throw new ErreurBibliotheque('« Mes parties » est en cours d\'ouverture : réessayez dans un instant.');
    return biblio;
  }, [biblio]);

  /** Reprend une partie de « Mes parties » ; une copie figée reste intacte (la suite n'est pas liée). */
  const reprendreFiche = useCallback(async (fiche, note = '') => {
    try {
      const s = await exigerBiblio().charger(fiche.id);
      reprendre(s, fiche.fige ? null : { id: fiche.id, nom: fiche.nom });
      setMesParties(false);
      setMessage(`${note}${fiche.fige ? `Vous repartez de la copie figée « ${fiche.nom} », qui restera intacte. Pour garder la suite, enregistrez-la sous un nouveau nom (💾 en haut).` : `Partie « ${fiche.nom} » reprise : elle continue d'être enregistrée à chaque tour.`}`);
    } catch (err) {
      setMessage(err.message);
    }
  }, [exigerBiblio, reprendre]);

  /** Une partie en cours avec des tours joués, qui n'est enregistrée sous aucun nom ? */
  const progresNonEnregistre = partie
    ? partie.tour > 1 && !lien
    : !!sauvegardeExistante && sauvegardeExistante.partie.tour > 1 && !(sauvegardeExistante.lien && fiches.some((f) => f.id === sauvegardeExistante.lien.id));
  const demanderReprise = useCallback((fiche, note = '') => {
    if (progresNonEnregistre) setGarde({ type: 'reprendre', fiche, note });
    else reprendreFiche(fiche, note);
  }, [progresNonEnregistre, reprendreFiche]);

  /** Événements encore sans réponse (le premier choix s'appliquerait par défaut). */
  const evenementsSansReponse = partie && !partie.termine ? partie.evenements.enAttente.filter((ev) => !decisions.evenements?.[ev.id]).length : 0;
  const demanderValidation = useCallback(() => {
    if (!partie || partie.termine) return;
    if (options.confirmer && evenementsSansReponse > 0) { setFenetre('confirmer'); return; }
    validerTourRef.current?.();
  }, [partie, options.confirmer, evenementsSansReponse]);
  const validerTourRef = useRef(null);

  /** Joue le tour avec les décisions en cours, puis ouvre le bilan. */
  const calculerTour = useCallback(() => {
    const avant = partie;
    let apres;
    try {
      apres = jouerTour(partie, decisions);
    } catch (err) {
      // Partie endommagée (sauvegarde modifiée à la main, par exemple) : le jeu reste utilisable
      console.error(err);
      setMessage('Ce tour n\'a pas pu être calculé : la partie semble endommagée. Chargez une autre sauvegarde ou commencez une nouvelle partie.');
      return;
    }
    // Un tour joué : la visite guidée a fait son office (elle reste accessible par « ? »)
    setVisite((v) => { if (v) ecrirePreference('cdg:visite', '1'); return false; });
    const suivantes = decisionsInitiales(apres);
    if (MODES[normaliserMode(avant.mode)]?.annulerTour) setPrecedent({ partie: avant, decisions });
    setPartie(apres);
    setDecisions(suivantes);
    setBilan({ avant, apres });
    // Votes au Parlement et soirées électorales : mis en scène avant le bilan
    const aJouer = options.scenes === false ? [] : scenesDuTour(avant, apres);
    setScenes(aJouer.length ? aJouer : null);
    sauvegarderLocal(apres, suivantes, lien);
    suivreLien(apres, suivantes, lien);
    // Salle des trophées : les succès du tour restent acquis d'une partie à l'autre
    enregistrerTrophees(stockageNavigateur(), apres.resultatsTour?.succes ?? [], { mode: apres.mode, role: apres.role });
    // Les notifications s'affichent à la fermeture du bilan, pour ne pas le masquer
    const { liste, fete: celebrer } = notificationsDuTour(avant, apres);
    attente.current = liste;
    const celebration = celebrer || (apres.termine && apres.issue?.type !== 'defaite');
    if (aJouer.length) feteEnAttente.current = celebration; // les confettis attendent la fin des scènes
    else if (celebration) setFete((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [partie, decisions, lien, suivreLien, options.scenes]);

  /** Valide le tour : le bouton annonce « … se joue » avant le calcul (quelques dixièmes de seconde) ; un second clic est ignoré. */
  const validerTour = useCallback(() => {
    if (!partie || partie.termine || enCalcul.current) return;
    enCalcul.current = true;
    setCalcul(true);
    const jouer = () => {
      try { calculerTour(); } finally { enCalcul.current = false; setCalcul(false); }
    };
    // Deux étapes : le navigateur affiche d'abord l'état « en cours », puis le calcul bloque la page
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(() => setTimeout(jouer, 0));
    else setTimeout(jouer, 0);
  }, [partie, calculerTour]);
  validerTourRef.current = validerTour;

  const finDesScenes = useCallback(() => {
    setScenes(null);
    jouerSon('papier');
    if (feteEnAttente.current) { feteEnAttente.current = false; setFete((k) => k + 1); }
  }, []);
  const fermerBilan = useCallback(() => { setBilan(null); notifier(attente.current); attente.current = []; }, [notifier]);

  const annulerTour = useCallback(() => {
    if (!precedent) return;
    setPartie(precedent.partie);
    setDecisions(precedent.decisions);
    sauvegarderLocal(precedent.partie, precedent.decisions, lien);
    suivreLien(precedent.partie, precedent.decisions, lien);
    setPrecedent(null);
    setBilan(null);
    setScenes(null);
    attente.current = [];
    notifier([{ type: 'info', icone: '↩️', titre: 'Tour annulé', texte: 'Vous pouvez revoir vos décisions.' }]);
  }, [precedent, notifier, lien, suivreLien]);

  // Raccourci clavier : Ctrl + Entrée (ou Cmd + Entrée) pour valider le tour
  useEffect(() => {
    const touche = (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter' && !bilan && !fenetre && !mesParties && !enregistrement && !garde) { ev.preventDefault(); demanderValidation(); }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [demanderValidation, bilan, fenetre, mesParties, enregistrement, garde]);

  /** Importe un fichier : il rejoint « Mes parties » (une partie seule est aussitôt reprise). */
  const importer = useCallback(async (ev) => {
    const cible = ev.target;
    const f = cible.files?.[0];
    if (!f) return;
    try {
      if (!biblio) {
        reprendre(await importerJSON(f));
        setSauvegarde(null);
        setMessage('Partie importée.');
      } else {
        if (f.size > TAILLE_MAX_BIBLIOTHEQUE) throw new ErreurBibliotheque('Fichier trop volumineux (50 Mo au plus).');
        const r = await biblio.importer(await f.text());
        r.fiches.forEach(ranger);
        setSauvegarde(null);
        const ignorees = r.ignorees ? ` ${r.ignorees} partie${r.ignorees > 1 ? 's' : ''} illisible${r.ignorees > 1 ? 's' : ''} ignorée${r.ignorees > 1 ? 's' : ''}.` : '';
        if (r.fiches.length === 1) {
          demanderReprise(r.fiches[0], `Partie importée dans Mes parties sous « ${r.fiches[0].nom} ».${ignorees} `);
        } else {
          setMesParties(true);
          setMessage(`${r.fiches.length} parties importées dans Mes parties.${ignorees}`);
        }
      }
    } catch (err) {
      setMessage(err.message);
    }
    cible.value = '';
  }, [biblio, reprendre, ranger, demanderReprise]);

  /* --- Mes parties : enregistrer, renommer, supprimer, télécharger ------------------------ */
  // Partie visée par la fenêtre « Enregistrer » : celle en cours, ou à l'accueil la dernière jouée
  const sourceEnregistrement = enregistrement === 'accueil'
    ? (sauvegardeExistante ? { partie: sauvegardeExistante.partie, decisions: sauvegardeExistante.decisions ?? null, lien: sauvegardeExistante.lien && fiches.some((x) => x.id === sauvegardeExistante.lien.id) ? sauvegardeExistante.lien : null } : null)
    : (partie ? { partie, decisions, lien } : null);
  const enregistrerSous = useCallback(async (nom) => {
    const src = sourceEnregistrement;
    const f = await exigerBiblio().enregistrer({ nom, partie: src.partie, decisions: src.decisions });
    ranger(f);
    const l = { id: f.id, nom: f.nom };
    if (enregistrement === 'accueil') { sauvegarderLocal(src.partie, src.decisions, l); setSauvegardeExistante(chargerLocal()); }
    else { setLien(l); sauvegarderLocal(src.partie, src.decisions, l); }
    demanderConservation();
    return f;
  }, [sourceEnregistrement, enregistrement, exigerBiblio, ranger]);
  const renommerFiche = useCallback(async (id, nom) => {
    const f = await exigerBiblio().renommer(id, nom);
    ranger(f);
    const l = { id, nom: f.nom };
    if (partie && lien?.id === id) { setLien(l); sauvegarderLocal(partie, decisions, l); }
    if (!partie && sauvegardeExistante?.lien?.id === id) { sauvegarderLocal(sauvegardeExistante.partie, sauvegardeExistante.decisions, l); setSauvegardeExistante(chargerLocal()); }
    return f;
  }, [exigerBiblio, ranger, partie, lien, decisions, sauvegardeExistante]);
  const figerCopie = useCallback(async (nom) => {
    const src = sourceEnregistrement;
    const f = await exigerBiblio().enregistrer({ nom, partie: src.partie, decisions: src.decisions, fige: true, origine: { id: src.lien?.id ?? null, nom: src.lien?.nom ?? null, trimestre: src.partie.historique?.at(-1)?.trimestre ?? 'Départ' } });
    ranger(f);
    return f;
  }, [sourceEnregistrement, exigerBiblio, ranger]);
  const supprimerFiche = useCallback(async (id) => {
    await exigerBiblio().supprimer(id);
    setFiches((l) => l.filter((f) => f.id !== id));
    if (partie && lien?.id === id) { setLien(null); sauvegarderLocal(partie, decisions, null); }
    if (!partie && sauvegardeExistante?.lien?.id === id) { sauvegarderLocal(sauvegardeExistante.partie, sauvegardeExistante.decisions, null); setSauvegardeExistante(chargerLocal()); }
  }, [exigerBiblio, partie, lien, decisions, sauvegardeExistante]);
  const telechargerFiche = useCallback(async (id) => {
    const x = await exigerBiblio().exporterUne(id);
    telechargerTexte(x.texte, x.nomFichier);
  }, [exigerBiblio]);
  const toutTelecharger = useCallback(async () => {
    const x = await exigerBiblio().exporter();
    telechargerTexte(x.texte, x.nomFichier);
    return x.nombre;
  }, [exigerBiblio]);
  /** Partie en cours non enregistrée : l'enregistrer (nom par défaut) avant de reprendre ou de commencer autre chose. */
  const executerGarde = useCallback(async (enregistrer) => {
    const g = garde;
    setGarde(null);
    if (!g) return;
    let note = g.note ?? '';
    if (enregistrer) {
      const src = partie ? { partie, decisions } : sauvegardeExistante;
      try {
        const f = await exigerBiblio().enregistrer({ partie: src.partie, decisions: src.decisions ?? null });
        ranger(f);
        note = `Votre partie précédente est enregistrée sous « ${f.nom} ». ${note}`;
      } catch (err) {
        setMessage(`Enregistrement impossible : ${err.message}`);
        return;
      }
    }
    if (g.type === 'reprendre') await reprendreFiche(g.fiche, note);
    else { demarrer(g.params); if (note) setMessage(note.trim()); }
  }, [garde, partie, decisions, sauvegardeExistante, exigerBiblio, ranger, reprendreFiche, demarrer]);

  const fenetresParties = (
    <>
      {mesParties && (
        <MesParties
          fiches={fiches}
          stockage={biblio?.type ?? null}
          enCours={partie ? { partie, lien } : sauvegardeExistante ? { partie: sauvegardeExistante.partie, lien: sauvegardeExistante.lien, accueil: true } : null}
          onReprendre={(f) => demanderReprise(f)}
          onReprendreEnCours={!partie && sauvegardeExistante ? () => { setMesParties(false); reprendre(sauvegardeExistante, sauvegardeExistante.lien); } : null}
          onEnregistrerEnCours={() => setEnregistrement(partie ? 'courante' : 'accueil')}
          onRenommer={renommerFiche}
          onSupprimer={supprimerFiche}
          onTelecharger={telechargerFiche}
          onToutTelecharger={toutTelecharger}
          onImporterFichier={importer}
          onColler={() => { setMesParties(false); setSauvegarde('import'); }}
          onFermer={() => setMesParties(false)}
        />
      )}
      {enregistrement && sourceEnregistrement && (
        <EnregistrerPartie
          partie={sourceEnregistrement.partie}
          lien={sourceEnregistrement.lien}
          fiche={sourceEnregistrement.lien ? fiches.find((f) => f.id === sourceEnregistrement.lien.id) : null}
          stockage={biblio?.type ?? null}
          onEnregistrer={enregistrerSous}
          onRenommer={(nom) => renommerFiche(sourceEnregistrement.lien.id, nom)}
          onFiger={figerCopie}
          onMesParties={() => { setEnregistrement(null); setMesParties(true); }}
          onTelecharger={() => exporterJSON(sourceEnregistrement.partie, sourceEnregistrement.decisions, sourceEnregistrement.lien?.nom ?? null)}
          onCopierTexte={partie ? () => { setEnregistrement(null); setSauvegarde('export'); } : null}
          onFermer={() => setEnregistrement(null)}
        />
      )}
      {garde && (
        <Modale titre={garde.type === 'demarrer' ? 'Commencer une nouvelle partie ?' : 'Reprendre une autre partie ?'} onFermer={() => setGarde(null)} largeur={480}>
          <p className="petit" style={{ margin: 0 }}>
            {partie ? 'La partie en cours' : 'Votre dernière partie'} ({(partie ?? sauvegardeExistante?.partie)?.statique?.nom}, tour {(partie ?? sauvegardeExistante?.partie)?.tour}) n'est enregistrée sous aucun nom. {garde.type === 'demarrer' ? 'La nouvelle partie la remplacera.' : `Si vous reprenez « ${garde.fiche.nom} », elle sera remplacée.`}
          </p>
          <div className="ligne">
            <button type="button" className="bouton principal" onClick={() => executerGarde(true)}>💾 L'enregistrer, puis {garde.type === 'demarrer' ? 'commencer' : 'reprendre'}</button>
            <button type="button" className="bouton" onClick={() => executerGarde(false)}>{garde.type === 'demarrer' ? 'Commencer sans l\'enregistrer' : 'Reprendre sans l\'enregistrer'}</button>
            <button type="button" className="bouton" onClick={() => setGarde(null)}>Annuler</button>
          </div>
        </Modale>
      )}
    </>
  );

  const majDecisions = useCallback((modif) => setDecisions((d) => ({ ...d, ...(typeof modif === 'function' ? modif(d) : modif) })), []);
  const fermerVisite = useCallback(() => { setVisite(false); ecrirePreference('cdg:visite', '1'); }, []);

  if (express) {
    return <Express key={express.quotidien ? 'defi' : 'libre'} quotidien={express.quotidien} onQuitter={quitterExpress} onChanger={(q) => setExpress({ quotidien: q })} />;
  }

  if (!partie) {
    return (
      <>
        <Accueil
          onDemarrer={(params) => (progresNonEnregistre ? setGarde({ type: 'demarrer', params }) : demarrer(params))}
          sauvegarde={sauvegardeExistante}
          onReprendre={() => reprendre(sauvegardeExistante, sauvegardeExistante.lien)}
          fiches={fiches}
          onMesParties={() => setMesParties(true)}
          onReprendreFiche={(f) => demanderReprise(f)}
          onImporter={importer}
          onColler={() => setSauvegarde('import')}
          onOptions={() => setFenetre('options')}
          onExpress={(q) => setExpress({ quotidien: q })}
          onHangar={() => setHangar({ partie: partie ?? chargerLocal()?.partie ?? null })}
          onAPropos={() => setFenetre('apropos')}
          sons={options.sons !== false}
          onSons={basculerSons}
          message={message}
        />
        {fenetre === 'options' && <Options options={options} onChange={setOptions} onFermer={() => setFenetre(null)} />}
        {fenetre === 'apropos' && <APropos onFermer={() => setFenetre(null)} />}
        {hangar && <Hangar onFermer={() => setHangar(false)} partie={hangar.partie} />}
        <Notifications liste={notifications} onFermer={fermerNotification} masquees={!!(fenetre || hangar || sauvegarde || mesParties || enregistrement || garde)} />
        {sauvegarde && <ModaleSauvegarde mode="import" onCharger={(x) => { reprendre(x); setSauvegarde(null); setMessage(null); }} onImporterFichier={importer} onFermer={() => setSauvegarde(null)} />}
        {fenetresParties}
      </>
    );
  }

  const s = partie.statique;
  const f = partie.finances;
  const parlant = chiffresParlants(partie);
  const us = partie.pays === 'etatsUnis';
  const nbEvenements = partie.evenements.enAttente.length;
  const props = { partie, decisions, majDecisions, apercu, prevision };
  // Le vote du budget tombe-t-il pendant ce tour (un tour semestriel couvre deux trimestres) ?
  const trimestreBudget = voteBudgetPendantLeTour(partie);
  const periode = nomPeriode(partie);
  const nomOnglet = (o) => (o.id === 'parlement' ? (us ? 'Congrès' : partie.pays === 'allemagne' ? 'Bundestag et coalition' : 'Parlement') : o.nom);
  const nbActionsEntreprises = (decisions.entreprises?.length ?? 0) + (decisions.programmes?.length ?? 0);
  // Postes du budget dont le curseur, la cible en % du PIB ou l'enveloppe change ce tour-ci ; impôts dont le taux change
  const postesModifies = new Set([
    ...Object.entries(decisions.budget ?? {}).filter(([id, v]) => partie.budget[id] && Math.abs(v - (partie.budget[id].variationVolume ?? 0)) > 1e-9).map(([id]) => id),
    ...Object.entries(decisions.ciblesPIB ?? {}).filter(([id, v]) => v !== (partie.ciblesPIB?.[id] ?? null)).map(([id]) => id),
    ...Object.entries(decisions.ciblesMd ?? {}).filter(([id, v]) => v !== (partie.ciblesMd?.[id] ?? null)).map(([id]) => id),
  ]).size;
  const impotsModifies = Object.entries(decisions.impots ?? {}).filter(([id, t]) => partie.impots[id] && partie.impots[id].taux !== null && Math.abs(t - partie.impots[id].taux) > 1e-9).length;
  const rubrique = rubriqueDe(onglet);
  const essentielle = options.interface === 'essentielle';
  const reserveFrance = (id) => ['geopolitique', 'gan', 'relocalisation', 'institutions', 'fonds', 'commerce'].includes(id) && partie.pays !== 'france';
  const visible = (id) => !reserveFrance(id) && (!essentielle || !ONGLETS_AVANCES.includes(id) || id === onglet);
  const rubriques = RUBRIQUES.map((r) => ({ ...r, onglets: r.onglets.filter(visible) })).filter((r) => r.onglets.length > 0);
  const ongletsRubrique = rubriques.find((r) => r.id === rubrique.id)?.onglets ?? [onglet];
  /** Badge d'un sous-onglet : nombre de décisions en préparation, ou mention. */
  const badge = (id) => ({
    evenements: nbEvenements,
    reformes: decisions.reformes.length + (decisions.referendum ? 1 : 0),
    budget: postesModifies,
    fiscalite: impotsModifies,
    rendezvous: decisions.chantiers?.length ?? 0,
    diplomatie: decisions.diplomatie.length + (decisions.g7?.priorites?.length ? 1 : 0),
    entreprises: nbActionsEntreprises,
    communication: decisions.communication ? 1 : 0,
    geopolitique: (decisions.gan ? 1 : 0) + (decisions.gan2 ? 1 : 0) + Object.values(decisions.deploiements ?? {}).filter(Boolean).length + (decisions.antiterrorisme ? 1 : 0) + (decisions.guerreEconomique?.length ?? 0),
    securite: decisions.securite ? 1 : 0,
    gan: (decisions.gan ? 1 : 0) + (decisions.gan2 ? 1 : 0),
    institutions: (decisions.questionConfiance && partie.pays === 'france' ? 1 : 0) + (decisions.congres ? 1 : 0) + (decisions.cohabitation && decisions.cohabitation !== 'promulguer' ? 1 : 0),
    relocalisation: decisions.relocalisations?.length ?? 0,
    fonds: decisions.fondsAllocation ? 1 : 0,
    energie: nombreDecisionsEnergie(decisions.energie),
    ressources: nombreDecisionsRessources(decisions.matieres),
    commerce: nombreDecisionsCommerce(decisions.commerce),
    armees: decisions.defense ? Object.values(decisions.defense.programmes ?? {}).filter((o) => o !== 'nominal').length + Object.keys(decisions.defense.operations ?? {}).length + (decisions.defense.exports?.length ?? 0) + (decisions.defense.commandes?.length ?? 0) : 0,
    dissuasion: decisions.defense?.dissuasion ? 1 : 0,
    parlement: trimestreBudget ? 'budget' : null,
    presse: derniereEdition !== null && derniereEdition !== editionLue && onglet !== 'presse' ? 'nouveau' : null,
  }[id] ?? null);

  return (
    <div>
      <header className="entete">
        <div className="identite">
          <span className="titre">{s.drapeau} {s.nom}</span>
          <span className="muet petit identite-role">{s.chefGouvernement.titre}</span>
          <span className="identite-suite">
            {campDe(partie) && partie.pays === 'france' && <span className="etiquette etiquette-camp" title={`Votre camp : ${campDe(partie).nom}${campDe(partie).reel ? ' (situation réelle)' : campDe(partie).coalition === 'centrale' ? '' : ' (scénario fictif)'}`}>{campDe(partie).court}</span>}
            <span className={`etiquette mode-${partie.mode}`}>mode {mode.nom}</span>
            {partie.bacASable && <span className="etiquette">bac à sable</span>}
          </span>
          <span className="petit identite-date">{partie.termine ? (partie.horizon ? 'Partie terminée' : 'Mandat terminé') : <><strong>{libellePeriodePartie(partie).replace(/ \(.*\)$/, '')}<span className="large-seulement">{libellePeriodePartie(partie).match(/ \(.*\)$/)?.[0] ?? ''}</span></strong> <span className="muet">tour {tourDeJeu(partie)}<span className="large-seulement"> sur </span><span className="etroit-seulement">/</span>{nbToursDeJeu(partie)}</span></>}</span>
        </div>
        <div className="indicateurs" aria-label="Indicateurs clés">
          <div title={parlant.popularite}>Popularité<strong><Nombre valeur={partie.social.popularite} format={(v) => pct(v, 0)} favorableSiHausse /></strong></div>
          <div title={parlant.deficit}>Déficit<strong><Nombre valeur={f.deficitRatio} format={(v) => pct(v)} favorableSiHausse={false} /></strong></div>
          <div title={parlant.dette}>Dette<strong><Nombre valeur={f.detteRatio} format={(v) => pct(v)} favorableSiHausse={false} /></strong></div>
          <div title={parlant.interets ? `Charge d'intérêts : ${parlant.interets}` : undefined}>Taux 10 ans<strong><Nombre valeur={f.taux10} format={(v) => pct(v, 2)} favorableSiHausse={false} /></strong></div>
          <div title={parlant.chomage}>Chômage<strong><Nombre valeur={partie.macro.chomage} format={(v) => pct(v)} favorableSiHausse={false} /></strong></div>
        </div>
        <div className="ligne actions-entete">
          <button type="button" className={`bouton bouton-enregistrer ${lien ? 'enregistree' : ''}`} onClick={() => setEnregistrement('courante')} title={lien ? `Enregistrée sous « ${lien.nom} » : mise à jour à chaque tour` : 'Enregistrer la partie sous un nom'} aria-label={lien ? `Partie enregistrée sous « ${lien.nom} »` : 'Enregistrer la partie sous un nom'}>
            <span aria-hidden="true">💾</span><span className="nom-enregistrement" aria-hidden="true">{lien ? lien.nom : 'Enregistrer'}</span>
          </button>
          <button type="button" className="bouton bouton-son" onClick={basculerSons} aria-pressed={options.sons !== false} title={options.sons === false ? 'Activer les sons' : 'Couper les sons'} aria-label="Sons">{options.sons === false ? '🔇' : '🔊'}</button>
          <button type="button" className="bouton" onClick={() => setVisite(true)} title="Visite guidée" aria-label="Visite guidée">?</button>
          <button type="button" className="bouton" onClick={() => setFenetre('menu')} aria-haspopup="dialog">☰ Menu</button>
        </div>
        <div className="progression-mandat" title={`${partie.horizon ? `Partie jusqu'en ${partie.horizon}` : 'Mandat'} : tour ${tourDeJeu(partie)} sur ${nbToursDeJeu(partie)} (un tour = ${periode === 'semestre' ? 'six mois' : 'trois mois'})`}><Jauge valeur={(partie.tour - 1) / partie.nbTours} libelle={partie.horizon ? `Avancement jusqu'en ${partie.horizon}` : 'Avancement du mandat'} /></div>
      </header>

      {message && <div className="alerte bonne" style={{ margin: '0.6rem 1.2rem' }} role="status">{message} <button type="button" className="bouton petit" onClick={() => setMessage(null)}>OK</button></div>}

      {partie.termine ? (
        <FinDePartie partie={partie} codePartie={codeDePartie(partie.graineDepart ?? partie.graine)} nomEnregistrement={lien?.nom ?? null} onEnregistrer={() => setEnregistrement('courante')} onMesParties={() => setMesParties(true)} onNouvelle={() => { effacerLocal(); setLien(null); setPartie(null); }} onExporter={() => setSauvegarde('export')} onContinuer={partie.horizon ? () => setPartie(continuerPartie(partie)) : null} />
      ) : (
        <div className="mise-en-page">
          <nav className="navigation" aria-label="Rubriques">
            {rubriques.map((r) => {
              const active = rubrique.id === r.id;
              const evenementsIci = r.onglets.includes('evenements') && nbEvenements > 0;
              const compteur = r.onglets.reduce((n, id) => n + (typeof badge(id) === 'number' ? badge(id) : 0), 0);
              const nouveau = !active && r.onglets.some((id) => badge(id) === 'nouveau');
              return (
                <button key={r.id} type="button" className={`onglet ${active ? 'actif' : ''}`} onClick={() => setOnglet(r.onglets.includes(dernierOnglet[r.id]) ? dernierOnglet[r.id] : r.onglets[0])} aria-current={active ? 'page' : undefined}>
                  <span className="onglet-contenu"><span className="onglet-icone" aria-hidden="true">{r.icone}</span><span className="nom-long">{r.nom}</span><span className="nom-court">{r.court}</span></span>
                  {evenementsIci && <span className="pastille pulse">{nbEvenements}</span>}
                  {!evenementsIci && compteur > 0 && <span className="etiquette">{compteur}</span>}
                  {!evenementsIci && compteur === 0 && nouveau && <span className="point-nouveau" title="Nouvelle édition de la revue de presse"><span className="visuellement-cache">nouvelle édition</span></span>}
                </button>
              );
            })}
          </nav>
          <main key={onglet} className="apparition">
            {ongletsRubrique.length > 1 && (
              <div className="sous-onglets" role="tablist" aria-label={rubrique.nom}>
                {ongletsRubrique.map((id) => {
                  const o = ONGLETS.find((x) => x.id === id);
                  const b = badge(id);
                  return (
                    <button key={id} type="button" role="tab" aria-selected={onglet === id} className={`sous-onglet ${onglet === id ? 'actif' : ''}`} onClick={() => setOnglet(id)}>
                      <span aria-hidden="true">{o.icone}</span> {nomOnglet(o)}
                      {b !== null && b !== undefined && b !== 0 && <span className={id === 'evenements' ? 'pastille' : 'etiquette'}>{b}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {onglet === 'communication' && <Communication {...props} allerA={setOnglet} />}
            {onglet === 'armees' && <Armees {...props} allerA={setOnglet} />}
            {onglet === 'gan' && <GroupeAeronaval {...props} allerA={setOnglet} />}
            {onglet === 'dissuasion' && <Dissuasion {...props} allerA={setOnglet} />}
            {onglet === 'securite' && <Securite {...props} allerA={setOnglet} />}
            {cohabitationJoueur(partie) && ['budget', 'fiscalite', 'reformes', 'entreprises', 'relocalisation'].includes(onglet) && (
              <div className="alerte critique petit" style={{ marginBottom: '0.8rem' }}>
                <strong>Cohabitation :</strong> le Gouvernement détermine et conduit la politique de la nation (article 20). Le budget, les impôts et les réformes lui appartiennent : vos choix dans cet onglet ne s'appliquent pas. <button type="button" className="lien" onClick={() => setOnglet('institutions')}>Répondre à ses textes (onglet Institutions)</button>
              </div>
            )}
            {onglet === 'institutions' && <Institutions {...props} allerA={setOnglet} />}
            {onglet === 'geopolitique' && <Geopolitique {...props} allerA={setOnglet} />}
            {onglet === 'relocalisation' && <ProduireEnFrance {...props} />}
            {onglet === 'fonds' && <FondsSouverain {...props} allerA={setOnglet} />}
            {onglet === 'commerce' && <CommerceExterieur {...props} allerA={setOnglet} />}
            {onglet === 'energie' && <Energie {...props} allerA={setOnglet} />}
            {onglet === 'ressources' && <Ressources {...props} allerA={setOnglet} />}
            {onglet === 'tableau' && <TableauDeBord {...props} allerA={setOnglet} conseils={conseils} editionLue={editionLue} onValider={demanderValidation} />}
            {onglet === 'budget' && <Budget {...props} />}
            {onglet === 'fiscalite' && <Fiscalite {...props} />}
            {onglet === 'reformes' && <Reformes {...props} />}
            {onglet === 'parlement' && <Parlement {...props} />}
            {onglet === 'entreprises' && <Entreprises {...props} allerA={setOnglet} />}
            {onglet === 'opinion' && <Opinion {...props} />}
            {onglet === 'diplomatie' && <Diplomatie {...props} />}
            {onglet === 'classements' && <Classements partie={partie} />}
            {onglet === 'rendezvous' && <GrandsRendezVous {...props} allerA={setOnglet} />}
            {onglet === 'evenements' && <Evenements {...props} allerA={setOnglet} onValider={demanderValidation} />}
            {onglet === 'menages' && <Menages {...props} />}
            {onglet === 'presse' && <RevuePresse partie={partie} allerA={setOnglet} />}
            {onglet === 'journal' && <Journal partie={partie} />}
            {onglet === 'sources' && <Sources partie={partie} />}
          </main>
          <aside className="colonne-droite">
            <div className="carte">
              <h3>Ce {periode} <span className="tres-petit muet" style={{ fontWeight: 'normal' }}>({moisDuTour(partie)})</span></h3>
              {evenementsSansReponse > 0 ? (
                <button type="button" className="decision-attente urgente" onClick={() => setOnglet('evenements')}>
                  <span aria-hidden="true">⚡</span> {evenementsSansReponse} événement{evenementsSansReponse > 1 ? 's' : ''} à trancher <span className="fleche" aria-hidden="true">›</span>
                </button>
              ) : nbEvenements > 0 && (
                <button type="button" className="decision-attente" onClick={() => setOnglet('evenements')}>
                  <span aria-hidden="true">✓</span> {nbEvenements > 1 ? `${nbEvenements} événements tranchés` : 'Événement tranché'} <span className="fleche" aria-hidden="true">›</span>
                </button>
              )}
              {(() => {
                // Rendez-vous reconduits : ceux dont le joueur a changé le choix ne sont plus « sans nouvelle décision »
                const rec = partie.evenements.reconduits ?? [];
                const change = (r) => (decisions.evenements?.[r.id] ?? r.choixReconduit) !== r.choixReconduit;
                const tels = rec.filter((r) => !change(r));
                const changes = rec.filter(change);
                return rec.length > 0 && (
                  <p className="tres-petit muet" style={{ margin: '0.3rem 0' }}>
                    {tels.length > 0 && <>Reconduit{tels.length > 1 ? 's' : ''} sans nouvelle décision : {tels.map((r) => r.titre).join(', ')}. </>}
                    {changes.length > 0 && <>Nouveau choix pour : {changes.map((r) => r.titre).join(', ')}. </>}
                    <button type="button" className="lien tres-petit" onClick={() => setOnglet('evenements')}>{tels.length > 0 ? 'Changer' : 'Revoir'}</button>
                  </p>
                );
              })()}
              {trimestreBudget && <p className="petit" style={{ margin: '0.3rem 0' }}><strong>{us ? 'Vote des crédits fédéraux' : `Vote du budget ${partie.trimestre.annee + 1}`}</strong> {periode === 'semestre' ? (us ? (trimestresCouverts(partie).some((q) => q.t === 3) ? 'en septembre' : 'ce semestre') : 'en décembre') : 'ce trimestre'}</p>}
              {(() => {
                const enPreparation = ONGLETS.filter((o) => o.id !== 'evenements' && !reserveFrance(o.id) && typeof badge(o.id) === 'number' && badge(o.id) > 0);
                return enPreparation.length ? (
                  <>
                    <p className="tres-petit muet" style={{ margin: '0.4rem 0 0.25rem' }}>Vos décisions en préparation :</p>
                    <div className="decisions-attente">
                      {enPreparation.map((o) => (
                        <button key={o.id} type="button" className="puce-decision" onClick={() => setOnglet(o.id)} title={`Revoir : ${nomOnglet(o)}`}>
                          <span aria-hidden="true">{o.icone}</span> {o.court} <span className="etiquette">{badge(o.id)}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : <p className="petit muet" style={{ margin: '0.3rem 0' }}>Aucune décision pour l'instant. Vous pouvez aussi laisser le {periode} suivre son cours.</p>;
              })()}
              <p className="tres-petit muet" style={{ margin: '0.3rem 0 0.6rem' }}>Capital diplomatique : {partie.international.capitalDiplomatique} point{partie.international.capitalDiplomatique > 1 ? 's' : ''}.</p>
              {apercu && (
                <p className="petit muet">Effet estimé de vos décisions à un an : solde {apercu.unAn.soldeMd >= 0 ? '+' : '−'}{md(Math.abs(apercu.unAn.soldeMd), 1)}, croissance {apercu.unAn.croissance >= 0 ? '+' : '−'}{nombre(Math.abs(apercu.unAn.croissance), 2)} pt, popularité {apercu.unAn.popularite >= 0 ? '+' : '−'}{nombre(Math.abs(apercu.unAn.popularite), 1)} pt.</p>
              )}
              <button type="button" className="bouton principal grand bouton-valider" onClick={demanderValidation} title="Raccourci : Ctrl + Entrée" disabled={calcul} aria-busy={calcul || undefined}>{calcul ? <><span className="sablier" aria-hidden="true" /> Le {periode} se joue…</> : `Valider le ${periode}`}</button>
              {precedent && <button type="button" className="bouton" style={{ width: '100%', marginTop: '0.5rem' }} onClick={annulerTour}>↩ Annuler le dernier {periode}</button>}
            </div>
            {mode.conseiller && onglet !== 'tableau' && <Conseiller conseils={conseils} allerA={setOnglet} pays={partie.pays} compact />}
            <Objectifs partie={partie} />
          </aside>
        </div>
      )}
      {!partie.termine && (
        <div className="barre-validation-mobile">
          <span className="petit">{evenementsSansReponse > 0 ? <strong>{combien(evenementsSansReponse, 'dossier')} à trancher</strong> : decisions.reformes.length ? combien(decisions.reformes.length, 'réforme prête', 'réformes prêtes') : 'Aucune décision prête'}</span>
          <button type="button" className="bouton principal" onClick={demanderValidation} disabled={calcul} aria-busy={calcul || undefined}>{calcul ? <><span className="sablier" aria-hidden="true" /> Le {periode} se joue…</> : `Valider le ${periode}`}</button>
        </div>
      )}
      {scenes && <Scenes scenes={scenes} onFin={finDesScenes} />}
      {bilan && !scenes && <BilanTour avant={bilan.avant} apres={bilan.apres} onFermer={fermerBilan} onLirePresse={() => { fermerBilan(); setOnglet('presse'); }} onAnnuler={precedent ? annulerTour : null} />}
      {visite && !partie.termine && <VisiteGuidee onFermer={fermerVisite} allerA={setOnglet} masquee={!!(bilan || fenetre || sauvegarde || quitter || mesParties || enregistrement || garde || calcul)} />}
      {sauvegarde && <ModaleSauvegarde mode={sauvegarde} partie={partie} decisions={decisions} nom={lien?.nom ?? null} onCharger={(x) => { reprendre(x); setSauvegarde(null); setMessage('Partie chargée.'); }} onImporterFichier={importer} onFermer={() => setSauvegarde(null)} />}
      {fenetre === 'menu' && (
        <Modale titre="Menu" onFermer={() => setFenetre(null)} largeur={440}>
          <div className="menu-jeu">
            <button type="button" className="bouton principal" onClick={() => { setFenetre(null); setExpress({ quotidien: false }); }}>⚡ Mode Express (3 minutes)</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setExpress({ quotidien: true }); }}>📅 Défi du jour</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setEnregistrement('courante'); }}>💾 Enregistrer la partie… <span className="tres-petit muet">{lien ? `(« ${lien.nom} », mise à jour à chaque tour)` : '(lui donner un nom)'}</span></button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setMesParties(true); }}>📂 Mes parties{fiches.length ? ` (${fiches.length})` : ''} <span className="tres-petit muet">reprendre, comparer, importer</span></button>
            <button type="button" className="bouton" onClick={() => setFenetre('options')}>⚙️ Options <span className="tres-petit muet">(interface {essentielle ? 'essentielle' : 'complète'}, thème, texte…)</span></button>
            <button type="button" className="bouton" onClick={() => setOptions((o) => ({ ...o, interface: essentielle ? 'complete' : 'essentielle' }))}>{essentielle ? '➕ Afficher toutes les rubriques' : '➖ Revenir à l\'interface essentielle'}</button>
            <button type="button" className="bouton" onClick={() => setFenetre('trophees')}>🏆 Salle des trophées</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setVisite(true); }}>❔ Visite guidée</button>
            <button type="button" className="bouton" onClick={async () => { const r = await partager({ titre: 'Chef de gouvernement', texte: 'Un jeu gratuit pour gouverner la France (ou l\'Allemagne, ou les États-Unis) avec des données réelles : budget, réformes, Parlement, opinion, marchés.' }); setMessage(r); setFenetre(null); }}>🔗 Partager le jeu</button>
            <button type="button" className="bouton" onClick={() => setFenetre('apropos')}>ℹ️ À propos, données et vie privée</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setQuitter(true); }}>🏠 Revenir à l'accueil</button>
          </div>
          <p className="tres-petit muet" style={{ margin: 0 }}>Code de cette partie : <strong>{codeDePartie(partie.graineDepart ?? partie.graine)}</strong>. Partagez-le : avec les mêmes décisions, un ami vivra les mêmes événements.</p>
        </Modale>
      )}
      {fenetre === 'options' && <Options options={options} onChange={setOptions} onFermer={() => setFenetre(null)} />}
      {fenetre === 'apropos' && <APropos onFermer={() => setFenetre(null)} codePartie={codeDePartie(partie.graineDepart ?? partie.graine)} />}
      {fenetre === 'trophees' && <SalleTrophees onFermer={() => setFenetre(null)} />}
      {fenetre === 'confirmer' && (
        <Modale titre={`Valider le ${periode} ?`} onFermer={() => setFenetre(null)} largeur={460}>
          <p className="petit" style={{ margin: 0 }}>{evenementsSansReponse} événement{evenementsSansReponse > 1 ? 's attendent' : ' attend'} encore votre décision. Sans réponse, le premier choix proposé s'appliquera.</p>
          <div className="ligne">
            <button type="button" className="bouton principal" onClick={() => { setFenetre(null); setOnglet('evenements'); }}>Voir les événements</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); validerTour(); }}>Valider quand même</button>
          </div>
        </Modale>
      )}
      {quitter && (
        <div className="voile" role="dialog" aria-modal="true" aria-labelledby="titre-quitter" onKeyDown={(ev) => ev.key === 'Escape' && setQuitter(false)}>
          <div className="modale pile entree-modale" style={{ maxWidth: 460 }}>
            <h2 id="titre-quitter">Revenir au menu ?</h2>
            {lien ? (
              <p className="petit">La partie est enregistrée sous <strong>« {lien.nom} »</strong> : vous la retrouverez dans « Mes parties » pour la reprendre ou la comparer.</p>
            ) : (
              <p className="petit">Cette partie n'est enregistrée sous aucun nom. Elle reste reprenable depuis l'accueil (enregistrement automatique) tant que vous n'en commencez pas une autre. Pour la garder à coup sûr, donnez-lui un nom.</p>
            )}
            <div className="ligne">
              {!lien && <button type="button" className="bouton principal" onClick={() => { setQuitter(false); setEnregistrement('courante'); }}>💾 L'enregistrer d'abord</button>}
              <button type="button" className={`bouton ${lien ? 'principal' : ''}`} onClick={() => { setQuitter(false); setLien(null); setPartie(null); }}>Revenir au menu</button>
              <button type="button" className="bouton" onClick={() => setQuitter(false)}>Annuler</button>
            </div>
          </div>
        </div>
      )}
      {fenetresParties}
      <Notifications liste={notifications} onFermer={fermerNotification} masquees={!!(bilan || fenetre || sauvegarde || quitter || visite || mesParties || enregistrement || garde)} />
      <Confettis declencheur={fete} />
    </div>
  );
}
