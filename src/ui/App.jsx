import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Jeu, jeuPret, useJeuPret, chargerJeu, garderHorsConnexion } from './chargement.js';
import { chiffresParlants } from '../engine/concret.js';
import { libellePeriodePartie, tourDeJeu, nbToursDeJeu, nomPeriode, moisDuTour, trimestresCouverts, voteBudgetPendantLeTour } from '../engine/calendrier.js';
import { combien } from '../engine/accord.js';
import { MODES, normaliserMode } from '../model/parametres.js';
import { sauvegarderLocal, chargerLocal, effacerLocal, importerJSON, lirePreference, ecrirePreference, lienValide, telechargerTexte, exporterJSON } from './sauvegarde.js';
import { ouvrirBibliotheque, demanderConservation, TAILLE_MAX_BIBLIOTHEQUE, ErreurBibliotheque } from './bibliotheque.js';
import { pct, nombre, md, definirDevise } from './format.js';
import Nombre from './composants/Nombre.jsx';
import Jauge from './composants/Jauge.jsx';
import Notifications from './composants/Notifications.jsx';
import VisiteGuidee from './composants/VisiteGuidee.jsx';
import ModaleSauvegarde from './composants/ModaleSauvegarde.jsx';
import Modale from './composants/Modale.jsx';
import Options from './composants/Options.jsx';
import APropos from './composants/APropos.jsx';
import SalleTrophees from './composants/SalleTrophees.jsx';
import Attente from './composants/Attente.jsx';
import { enregistrerTrophees, stockageNavigateur } from './trophees.js';
import { lireOptions, ecrireOptions, appliquerOptions, ONGLETS_AVANCES, codeDePartie, graineDepuisCode } from './options.js';
import { partager } from './partage.js';
import { preparerSons, jouerSon } from './sons.js';
import { useEnLigne, codeDuLien } from './enLigne.js';
import { IDENTITE } from '../identite.js';
import { compter } from '../plateforme/mesure.js';
import { PALIERS_TOURS } from '../plateforme/evenements.js';
import { pauseAvantPartie } from '../plateforme/publicite.js';
import Accueil from './ecrans/Accueil.jsx';

/** Mode Express : chargé à part, pour qu'un lien vers le défi du jour s'ouvre vite. */
const Express = lazy(() => import('./express/Express.jsx'));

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
  { id: 'territoires', nom: 'Territoires', court: 'Territoires', icone: '📍' },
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
  { id: 'politique', nom: 'Politique et opinion', court: 'Opinion', icone: '📣', onglets: ['territoires', 'communication', 'opinion', 'institutions', 'parlement', 'evenements'] },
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

/** Onglets où une décision peut rompre une promesse : le rappel s'y affiche. */
const ONGLETS_PAROLE = ['reformes', 'budget', 'fiscalite', 'parlement', 'evenements', 'entreprises', 'institutions'];

/** Promesses que ces décisions vont rompre pendant le tour. */
function rupturesDe(partie, decisions) {
  if (!partie?.promesses || partie.termine) return [];
  try { return Jeu.rupturesFeuilleDeRoute(partie, decisions); } catch (err) { console.error(err); return []; }
}
/** Où en est la feuille de route avec ces décisions (null s'il n'y en a pas). */
function suiviDe(partie, decisions) {
  if (!partie?.promesses || partie.termine) return null;
  try { return Jeu.suiviFeuilleDeRoute(partie, decisions); } catch (err) { console.error(err); return null; }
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
  // Moteur et écrans : demandés dès que l'accueil est affiché (le mode Express s'en passe)
  const pret = useJeuPret();
  const [attente, setAttente] = useState(null); // 'charge' | 'echec' : une action attend le moteur
  useEffect(() => {
    if (express || pret) return undefined;
    const t = setTimeout(() => {
      chargerJeu().then(() => import('./express/Express.jsx')).then(garderHorsConnexion).catch(() => { /* réessayé quand on en a besoin */ });
    }, 80);
    return () => clearTimeout(t);
  }, [express, pret]);
  /** Exécute une action qui a besoin du moteur ou des écrans : tout de suite, ou dès leur arrivée. */
  const avecJeu = useCallback((action) => {
    if (jeuPret()) { action(); return; }
    setAttente('charge');
    chargerJeu().then(() => { setAttente(null); action(); }, () => setAttente('echec'));
  }, []);
  const quitterExpress = useCallback(() => {
    setExpress(null);
    try { if (window.location.search) window.history.replaceState(null, '', window.location.pathname); } catch { /* sans historique */ }
  }, []);
  const [fenetre, setFenetre] = useState(null); // 'menu' | 'options' | 'apropos' | 'trophees' | 'confirmer' | 'feuille' | 'rupture' | null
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
  const [apercu, setApercu] = useState(null);
  const [prevision, setPrevision] = useState(null);
  const [parole, setParole] = useState(null); // promesses, avec les décisions en préparation : { partie, suivi, ruptures }
  const [aRompre, setARompre] = useState([]); // promesses que la validation du tour romprait
  const [message, setMessage] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [precedent, setPrecedent] = useState(null);
  const [visite, setVisite] = useState(false);
  const [calcul, setCalcul] = useState(false); // le tour est en train de se jouer
  const enCalcul = useRef(false);
  const [sauvegarde, setSauvegarde] = useState(null); // 'export' | 'import' | null
  const [quitter, setQuitter] = useState(false);
  // Dernière partie jouée (enregistrement automatique), relue à chaque retour à l'accueil
  const [sauvegardeExistante, setSauvegardeExistante] = useState(chargerLocal);
  // « Mes parties » : parties enregistrées sous un nom ; « lien » : celle que la partie en cours met à jour
  const [biblio, setBiblio] = useState(null);
  const [fiches, setFiches] = useState([]);
  const [lien, setLien] = useState(null);
  const [mesParties, setMesParties] = useState(false);
  const [enregistrement, setEnregistrement] = useState(null); // 'courante' | 'accueil' | null
  const [garde, setGarde] = useState(null); // { type: 'reprendre', fiche, note } | { type: 'demarrer', params } | { type: 'enligne', version }
  // Copie en ligne de la partie, pour continuer sur un autre appareil (absente du jeu servi seul)
  const enLigne = useEnLigne();
  const [avecCode, setAvecCode] = useState(null); // fenêtre « J'ai un code » : code prérempli ('' : aucun), null : fermée
  const [choixVersion, setChoixVersion] = useState(false); // la partie a avancé sur deux appareils : au joueur de choisir
  useEffect(() => { setChoixVersion(enLigne.etat === 'conflit'); }, [enLigne.etat]);
  const partieAffichee = useRef(null);
  partieAffichee.current = partie;
  const dernierTourCompte = useRef(0); // statistiques : un tour annulé puis rejoué ne compte qu'une fois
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
      if (sauvegardeExistante && !partie) reprendreDerniere();
    } catch { /* pas de fenêtre */ }
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const minuterie = useRef(null);
  const compteur = useRef(0);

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

  // Monnaie de la partie (€ ou $) pour toutes les mises en forme : avant le premier affichage des écrans, pas après
  definirDevise(partie?.statique.devise);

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
        setApercu(Jeu.apercuDecisions(partie, { budget: decisions.budget, ciblesPIB: decisions.ciblesPIB, ciblesMd: decisions.ciblesMd, impots: decisions.impots, reformes: decisions.reformes, partCourtTerme: decisions.partCourtTerme }));
        setPrevision(Jeu.previsionPolitique(partie, decisions));
      } catch (err) {
        console.error(err);
      }
    }, 300);
    return () => clearTimeout(minuterie.current);
  }, [partie, decisions]);

  // Feuille de route : tout de suite sans les décisions, puis avec elles (après l'aperçu, pour ne pas le retarder)
  const suiviDuTour = useMemo(() => suiviDe(partie, {}), [partie]);
  useEffect(() => {
    if (!suiviDuTour) return undefined;
    const t = setTimeout(() => setParole({ partie, suivi: suiviDe(partie, decisions), ruptures: rupturesDe(partie, decisions) }), 420);
    return () => clearTimeout(t);
  }, [partie, decisions, suiviDuTour]);
  const aJour = parole?.partie === partie;
  const suivi = aJour ? parole.suivi : suiviDuTour;
  const ruptures = aJour ? parole.ruptures : [];

  const mode = partie ? MODES[normaliserMode(partie.mode)] : null;
  const conseils = useMemo(() => (partie && !partie.termine && mode?.conseiller ? Jeu.calculerConseils(partie, prevision, decisions) : []), [partie, prevision, mode, decisions]);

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

  const demarrer = useCallback(({ pays, mode: m, calendrier, role, intensite, camp, code }) => avecJeu(async () => {
    await pauseAvantPartie('nouvelle-partie');
    const graine = graineDepuisCode(code) ?? Math.floor(Math.random() * 2 ** 31);
    const p = Jeu.creerPartie({ pays, donnees: Jeu.PAYS[pays].donnees, contexte: Jeu.contexte, mode: m, graine, calendrier, role, intensite, camp, rythme: 'semestre' });
    try { window.scrollTo({ top: 0 }); } catch { /* environnement sans fenêtre */ }
    setPartie(p);
    setDecisions(decisionsInitiales(p));
    setOnglet('tableau');
    setPrecedent(null);
    setLien(null);
    enLigne.attacher(null);
    sauvegarderLocal(p, decisionsInitiales(p), null);
    if (p.mode === 'facile' && !lirePreference('cdg:visite')) setVisite(true);
    dernierTourCompte.current = 0;
    for (const e of [['partie', 'commencee'], ['formule', 'classique'], ['pays-joue', pays], ['difficulte', p.mode]]) compter(...e);
  }), [avecJeu, enLigne.attacher]);

  /** Installe une sauvegarde comme partie en cours, avec sa fiche de « Mes parties » (l) et son code en ligne. */
  const poser = useCallback((s, l, code) => {
    enregistrerTrophees(stockageNavigateur(), s.partie?.succes ?? [], { mode: s.partie?.mode, role: s.partie?.role });
    const d = { ...DECISIONS_VIDES, ...(s.decisions ?? decisionsInitiales(s.partie)) };
    const lienRepris = lienValide(l);
    setPartie(s.partie);
    setDecisions(d);
    setLien(lienRepris);
    enLigne.attacher(code);
    setOnglet('tableau');
    setPrecedent(null);
    dernierTourCompte.current = tourDeJeu(s.partie) - 1;
    sauvegarderLocal(s.partie, d, lienRepris);
  }, [enLigne.attacher]);

  // Le tour en préparation est gardé lui aussi, une seconde après chaque choix et quand la page se
  // cache : un téléphone ferme volontiers un onglet laissé en arrière-plan.
  const aGarder = useRef(null);
  useEffect(() => {
    if (!partie) { aGarder.current = null; return undefined; }
    const garder = () => { aGarder.current = null; sauvegarderLocal(partie, decisions, lien); };
    aGarder.current = garder;
    const t = setTimeout(garder, 1000);
    return () => clearTimeout(t);
  }, [partie, decisions, lien]);
  useEffect(() => {
    const vider = () => { if (document.visibilityState === 'hidden') aGarder.current?.(); };
    const partir = () => aGarder.current?.();
    document.addEventListener('visibilitychange', vider);
    window.addEventListener('pagehide', partir);
    return () => { document.removeEventListener('visibilitychange', vider); window.removeEventListener('pagehide', partir); };
  }, []);

  /** La partie enregistrée sous un nom suit la partie en cours. */
  const suivreLien = useCallback((p, d, l) => {
    if (!l || !biblio) return;
    biblio.enregistrer({ id: l.id, partie: p, decisions: d })
      .then((f) => { ranger(f); setLien((x) => (x && x.id === f.id && x.nom !== f.nom ? { id: f.id, nom: f.nom } : x)); })
      .catch((err) => setMessage(`La partie « ${l.nom} » n'a pas pu être mise à jour dans Mes parties : ${err.message}`));
  }, [biblio, ranger]);
  /** Après chaque tour : la partie est gardée ici, dans sa fiche de « Mes parties », et en ligne si elle a un code. */
  const conserver = useCallback((p, d, l) => {
    sauvegarderLocal(p, d, l);
    suivreLien(p, d, l);
    enLigne.suivre(p, d, l?.nom ?? null);
  }, [suivreLien, enLigne.suivre]);

  /**
   * Au retour sur une partie qui a un code. Elle a avancé sur un autre appareil et rien n'est à
   * perdre ici : on prend la suite. Des tours joués ici ne sont pas partis : on les envoie.
   */
  const synchroniser = useCallback(async (s, l, code) => {
    const comparaison = await enLigne.comparer(s.partie);
    if (comparaison === 'devant') {
      const v = await enLigne.lire(code).catch(() => null);
      const affichee = partieAffichee.current;
      if (!v || !affichee || enLigne.codeCourant() !== code) return;
      if (affichee !== s.partie) { enLigne.declarerConflit(); return; } // un tour a été joué entre-temps
      enLigne.adopter(v);
      poser(v.sauvegarde, l, code);
      suivreLien(v.sauvegarde.partie, v.sauvegarde.decisions, l);
      setMessage(`Vous aviez continué sur un autre appareil : la partie reprend au tour ${tourDeJeu(v.sauvegarde.partie)}.`);
    } else if (['a-jour', 'inconnu'].includes(comparaison) && partieAffichee.current === s.partie && enLigne.entreeDe(code)?.enAttente) {
      enLigne.suivre(s.partie, s.decisions, l?.nom ?? null);
    }
  }, [enLigne.comparer, poser, suivreLien]);

  /** Reprend une sauvegarde ; « l » : la partie de « Mes parties » qu'elle mettra à jour ; « code » : sa copie en ligne. */
  const reprendre = useCallback((s, l = null, code = null) => avecJeu(() => {
    poser(s, l, code);
    compter('partie', 'reprise');
    if (code) setTimeout(() => synchroniser(s, lienValide(l), code), 0);
  }), [avecJeu, poser, synchroniser]);
  /** Relue en même temps que la partie se ferme : l'accueil propose aussitôt de la reprendre. */
  const revenirAccueil = useCallback(() => { setSauvegardeExistante(chargerLocal()); setLien(null); setPartie(null); }, []);
  /** Dernière partie jouée : elle garde sa fiche et son code. */
  const reprendreDerniere = () => reprendre(sauvegardeExistante, sauvegardeExistante.lien, enLigne.courant);

  const exigerBiblio = useCallback(() => {
    if (!biblio) throw new ErreurBibliotheque('« Mes parties » est en cours d\'ouverture : réessayez dans un instant.');
    return biblio;
  }, [biblio]);

  /** Reprend une partie de « Mes parties » ; une copie figée reste intacte (la suite n'est pas liée). */
  const reprendreFiche = useCallback(async (fiche, note = '') => {
    try {
      const s = await exigerBiblio().charger(fiche.id);
      reprendre(s, fiche.fige ? null : { id: fiche.id, nom: fiche.nom }, fiche.fige ? null : enLigne.codeDeFiche(fiche.id));
      setMesParties(false);
      setMessage(`${note}${fiche.fige ? `Vous repartez de la copie figée « ${fiche.nom} », qui restera intacte. Pour garder la suite, enregistrez-la sous un nouveau nom (💾 en haut).` : `Partie « ${fiche.nom} » reprise : elle continue d'être enregistrée à chaque tour.`}`);
    } catch (err) {
      setMessage(err.message);
    }
  }, [exigerBiblio, reprendre, enLigne.codeDeFiche]);

  /** Une partie en cours avec des tours joués, qui n'est enregistrée sous aucun nom ? */
  const progresNonEnregistre = partie
    ? partie.tour > 1 && !lien
    : !!sauvegardeExistante && sauvegardeExistante.partie.tour > 1 && !(sauvegardeExistante.lien && fiches.some((f) => f.id === sauvegardeExistante.lien.id));
  const demanderReprise = useCallback((fiche, note = '') => {
    if (progresNonEnregistre) setGarde({ type: 'reprendre', fiche, note });
    else reprendreFiche(fiche, note);
  }, [progresNonEnregistre, reprendreFiche]);

  /** Une version trouvée avec un code devient la partie en cours ; si elle a un nom, elle rejoint « Mes parties ». */
  const prendreVersion = useCallback(async (v, note = '') => {
    const { partie: p, decisions: d } = v.sauvegarde;
    const fiche = fiches.find((f) => f.id === enLigne.entreeDe(v.code)?.ficheId);
    enLigne.adopter(v);
    let l = fiche ? { id: fiche.id, nom: fiche.nom } : null;
    if (!l && v.nom && biblio) {
      try {
        const f = await biblio.enregistrer({ nom: v.nom, partie: p, decisions: d ?? null });
        ranger(f);
        l = { id: f.id, nom: f.nom };
        enLigne.noter({ code: v.code, ficheId: f.id, nom: f.nom });
      } catch { /* bibliothèque pleine ou indisponible : la partie se joue quand même */ }
    }
    poser(v.sauvegarde, l, v.code);
    if (fiche) suivreLien(p, d, l);
    setBilan(null);
    setScenes(null);
    setMessage(`${note}${l ? `Partie « ${l.nom} »` : 'Partie'} reprise au tour ${tourDeJeu(p)}. Le même code reste valable : chaque tour joué ici est envoyé en ligne.`);
  }, [fiches, biblio, ranger, poser, suivreLien, enLigne.adopter]);
  /** Le joueur a donné un code et la partie est trouvée. */
  const demanderVersion = useCallback((v) => {
    setAvecCode(null);
    setMesParties(false);
    compter('en-ligne', 'recuperee');
    // Des tours joués ici ne sont pas en ligne : on rouvre la partie de cet appareil, et le choix entre les deux versions suit
    if (enLigne.entreeDe(v.code)?.enAttente) {
      if (enLigne.courant === v.code && partie) { synchroniser({ partie, decisions }, lien, v.code); return; }
      if (enLigne.courant === v.code && sauvegardeExistante) { reprendreDerniere(); return; }
      const fiche = fiches.find((f) => f.id === enLigne.entreeDe(v.code).ficheId);
      if (fiche) { demanderReprise(fiche); return; }
    }
    if (progresNonEnregistre && enLigne.courant !== v.code) setGarde({ type: 'enligne', version: v });
    else prendreVersion(v);
  }, [enLigne, partie, decisions, lien, sauvegardeExistante, fiches, progresNonEnregistre, demanderReprise, prendreVersion, synchroniser]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lien « #partie=CODE » reçu d'un autre appareil : la fenêtre s'ouvre avec le code, retiré de l'adresse aussitôt
  useEffect(() => {
    const lireLien = () => {
      const code = codeDuLien(window.location.hash);
      if (!code) return;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      if (enLigne.disponible) avecJeu(() => setAvecCode(code));
      else setMessage('La sauvegarde en ligne n\'est pas disponible ici.');
    };
    lireLien();
    window.addEventListener('hashchange', lireLien);
    return () => window.removeEventListener('hashchange', lireLien);
  }, [enLigne.disponible, avecJeu]);

  // Retour sur l'onglet après une absence : la partie a peut-être avancé sur un autre appareil
  useEffect(() => {
    if (!partie || !enLigne.courant) return undefined;
    let depart = null;
    const suivreVisibilite = async () => {
      if (document.visibilityState === 'hidden') { depart = Date.now(); return; }
      const absence = depart ? Date.now() - depart : 0;
      depart = null;
      if (absence > 60_000 && await enLigne.comparer() === 'devant') enLigne.declarerConflit();
    };
    document.addEventListener('visibilitychange', suivreVisibilite);
    return () => document.removeEventListener('visibilitychange', suivreVisibilite);
  }, [!partie, enLigne.courant]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Événements encore sans réponse (le premier choix s'appliquerait par défaut). */
  const evenementsSansReponse = partie && !partie.termine ? partie.evenements.enAttente.filter((ev) => !decisions.evenements?.[ev.id]).length : 0;
  const validerTourRef = useRef(null);
  /** Dernier contrôle avant de jouer : ces décisions rompent-elles une promesse ? */
  const validerSaufRupture = useCallback(() => {
    const r = options.confirmer ? rupturesDe(partie, decisions) : [];
    if (r.length) { setARompre(r); setFenetre('rupture'); return; }
    setFenetre(null);
    validerTourRef.current?.();
  }, [partie, decisions, options.confirmer]);
  const demanderValidation = useCallback(() => {
    if (!partie || partie.termine || Jeu.alternancePossible(partie)) return;
    if (options.confirmer && evenementsSansReponse > 0) { setFenetre('confirmer'); return; }
    validerSaufRupture();
  }, [partie, options.confirmer, evenementsSansReponse, validerSaufRupture]);

  /** Joue le tour avec les décisions en cours, puis ouvre le bilan. */
  const calculerTour = useCallback(() => {
    const avant = partie;
    let apres;
    try {
      apres = Jeu.jouerTour(partie, decisions);
    } catch (err) {
      // Partie endommagée (sauvegarde modifiée à la main, par exemple) : le jeu reste utilisable
      console.error(err);
      setMessage('Ce tour n\'a pas pu être calculé : la partie semble endommagée. Chargez une autre sauvegarde ou commencez une nouvelle partie.');
      return;
    }
    // Un tour joué : la visite guidée a fait son office (elle reste accessible par « ? »)
    setVisite((v) => { if (v) ecrirePreference('cdg:visite', '1'); return false; });
    setMessage(null); // il parlait du tour précédent
    const suivantes = decisionsInitiales(apres);
    if (MODES[normaliserMode(avant.mode)]?.annulerTour) setPrecedent({ partie: avant, decisions });
    setPartie(apres);
    setDecisions(suivantes);
    setBilan({ avant, apres, fete: Jeu.aFeter(avant, apres) });
    // Votes au Parlement et soirées électorales : mis en scène avant le bilan
    const aJouer = options.scenes === false ? [] : Jeu.scenesDuTour(avant, apres);
    setScenes(aJouer.length ? aJouer : null);
    conserver(apres, suivantes, lien);
    const joue = tourDeJeu(avant);
    if (joue > dernierTourCompte.current) {
      dernierTourCompte.current = joue;
      if (PALIERS_TOURS.includes(joue)) compter('avancee', joue);
    }
    if (apres.termine) compter('partie', apres.issue?.type === 'defaite' ? 'defaite' : 'terminee');
    // Salle des trophées : les succès du tour restent acquis d'une partie à l'autre
    enregistrerTrophees(stockageNavigateur(), apres.resultatsTour?.succes ?? [], { mode: apres.mode, role: apres.role });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [partie, decisions, lien, conserver, options.scenes]);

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
  }, []);
  const fermerBilan = useCallback(() => setBilan(null), []);

  /** La feuille de route change sans jouer de tour (signée, déchirée, promesse abandonnée) : les décisions en préparation restent. */
  const changerFeuille = useCallback((p) => {
    setPartie(p);
    conserver(p, decisions, lien);
  }, [decisions, lien, conserver]);
  const ouvrirFeuille = useCallback(() => setFenetre('feuille'), []);
  const signerFeuille = useCallback((choix) => { setFenetre(null); changerFeuille(Jeu.signerFeuilleDeRoute(partie, choix)); }, [partie, changerFeuille]);
  const dechirerFeuille = useCallback(() => { jouerSon('dechirer'); changerFeuille(Jeu.dechirerPromesses(partie)); }, [partie, changerFeuille]);
  const renoncer = useCallback((ids) => {
    const liste = [ids].flat();
    const slogans = partie.promesses.liste.filter((p) => p.statut === 'en_cours' && liste.includes(p.id)).map((p) => `« ${p.slogan} »`);
    jouerSon('dechirer');
    setFenetre(null);
    changerFeuille(liste.reduce((p, id) => Jeu.renoncerPromesse(p, id), partie));
    notifier([{ type: 'alerte', icone: '📜', titre: slogans.length > 1 ? 'Vous renoncez à vos promesses' : 'Vous renoncez à votre promesse', texte: `${slogans.join(' ')} L'opinion vous en veut, deux fois moins que si vous l'aviez trahie.` }]);
  }, [partie, changerFeuille, notifier]);

  /** Présidentielle perdue : relève, opposition, départ. Tout se joue entre deux tours. */
  const changerDePouvoir = useCallback((p, avis = null) => {
    const suivantes = decisionsInitiales(p);
    setPrecedent(null);
    setPartie(p);
    setDecisions(suivantes);
    conserver(p, suivantes, lien);
    setOnglet('tableau');
    window.scrollTo({ top: 0 });
    if (avis) { jouerSon('passage'); notifier([avis]); }
  }, [lien, conserver, notifier]);
  /** Clore la partie depuis le menu : l'écran de fin permet encore de revenir au pouvoir. */
  const clorePartie = () => {
    const avant = { partie, decisions, cloture: true };
    setFenetre(null);
    changerDePouvoir(Jeu.quitterLePouvoir(partie));
    setPrecedent(avant);
    compter('partie', 'terminee');
  };
  const prendreFonctions = (p) => changerDePouvoir(p, { type: 'info', icone: '🏛️', titre: `Vous gouvernez avec ${p.pays === 'etatsUnis' ? `les ${Jeu.campDuJoueur(p).pluriel}` : Jeu.campDe(p).court}`, texte: 'De nouveaux dossiers vous attendent, et une nouvelle feuille de route à signer.' });

  const annulerTour = useCallback(() => {
    if (!precedent) return;
    setPartie(precedent.partie);
    setDecisions(precedent.decisions);
    conserver(precedent.partie, precedent.decisions, lien);
    setPrecedent(null);
    setBilan(null);
    setScenes(null);
    notifier([precedent.cloture ? { type: 'info', icone: '🏛️', titre: 'De retour au pouvoir', texte: 'La partie reprend où vous l\'aviez laissée.' } : { type: 'info', icone: '↩️', titre: 'Tour annulé', texte: 'Vous pouvez revoir vos décisions.' }]);
  }, [precedent, notifier, lien, conserver]);

  // Raccourci clavier : Ctrl + Entrée (ou Cmd + Entrée) pour valider le tour
  useEffect(() => {
    const touche = (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter' && !bilan && !fenetre && !mesParties && !enregistrement && !garde && !choixVersion && avecCode === null) { ev.preventDefault(); demanderValidation(); }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [demanderValidation, bilan, fenetre, mesParties, enregistrement, garde, choixVersion, avecCode]);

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
          avecJeu(() => setMesParties(true));
          setMessage(`${r.fiches.length} parties importées dans Mes parties.${ignorees}`);
        }
      }
    } catch (err) {
      setMessage(err.message);
    }
    cible.value = '';
  }, [biblio, reprendre, ranger, demanderReprise, avecJeu]);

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
    if (enLigne.courant) enLigne.noter({ code: enLigne.courant, ficheId: f.id, nom: f.nom });
    demanderConservation();
    return f;
  }, [sourceEnregistrement, enregistrement, exigerBiblio, ranger, enLigne.courant]); // eslint-disable-line react-hooks/exhaustive-deps
  const renommerFiche = useCallback(async (id, nom) => {
    const f = await exigerBiblio().renommer(id, nom);
    ranger(f);
    const l = { id, nom: f.nom };
    const code = enLigne.codeDeFiche(id);
    if (code) enLigne.noter({ code, nom: f.nom });
    if (partie && lien?.id === id) { setLien(l); sauvegarderLocal(partie, decisions, l); }
    if (!partie && sauvegardeExistante?.lien?.id === id) { sauvegarderLocal(sauvegardeExistante.partie, sauvegardeExistante.decisions, l); setSauvegardeExistante(chargerLocal()); }
    return f;
  }, [exigerBiblio, ranger, partie, lien, decisions, sauvegardeExistante]); // eslint-disable-line react-hooks/exhaustive-deps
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
    const code = enLigne.codeDeFiche(id);
    return code ? ` Sa copie en ligne existe toujours (code ${code}) : pour l'effacer aussi, touchez « J'ai un code ».` : '';
  }, [exigerBiblio, partie, lien, decisions, sauvegardeExistante, enLigne.codeDeFiche]);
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
    else if (g.type === 'enligne') await prendreVersion(g.version, note);
    else { demarrer(g.params); if (note) setMessage(note.trim()); }
  }, [garde, partie, decisions, sauvegardeExistante, exigerBiblio, ranger, reprendreFiche, prendreVersion, demarrer]);

  const fenetresParties = (
    <>
      {mesParties && (
        <Jeu.MesParties
          fiches={fiches}
          stockage={biblio?.type ?? null}
          enCours={partie ? { partie, lien } : sauvegardeExistante ? { partie: sauvegardeExistante.partie, lien: sauvegardeExistante.lien, accueil: true } : null}
          onReprendre={(f) => demanderReprise(f)}
          onReprendreEnCours={!partie && sauvegardeExistante ? () => { setMesParties(false); reprendreDerniere(); } : null}
          onEnregistrerEnCours={() => setEnregistrement(partie ? 'courante' : 'accueil')}
          onRenommer={renommerFiche}
          onSupprimer={supprimerFiche}
          onTelecharger={telechargerFiche}
          onToutTelecharger={toutTelecharger}
          onImporterFichier={importer}
          onColler={() => { setMesParties(false); setSauvegarde('import'); }}
          onCode={enLigne.disponible ? () => setAvecCode('') : null}
          codeDeFiche={enLigne.codeDeFiche}
          onFermer={() => setMesParties(false)}
        />
      )}
      {enregistrement && sourceEnregistrement && (
        <Jeu.EnregistrerPartie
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
          enLigne={enLigne}
          decisions={sourceEnregistrement.decisions}
          onChoisirVersion={partie ? () => { setEnregistrement(null); setChoixVersion(true); } : null}
          onFermer={() => setEnregistrement(null)}
        />
      )}
      {avecCode !== null && <Jeu.RecupererEnLigne enLigne={enLigne} codeInitial={avecCode} onReprendre={demanderVersion} onFermer={() => setAvecCode(null)} />}
      {choixVersion && partie && enLigne.courant && !bilan && !scenes && !calcul && (
        <Jeu.ConflitEnLigne
          enLigne={enLigne}
          partie={partie}
          onPrendre={(v) => { setChoixVersion(false); prendreVersion(v); }}
          onGarder={async () => { await enLigne.remplacer(partie, decisions, lien?.nom ?? null); setMessage('La version de cet appareil a remplacé celle en ligne.'); }}
          onFermer={() => setChoixVersion(false)}
        />
      )}
      {garde && (
        <Modale titre={garde.type === 'demarrer' ? 'Commencer une nouvelle partie ?' : 'Reprendre une autre partie ?'} onFermer={() => setGarde(null)} largeur={480}>
          <p className="petit" style={{ margin: 0 }}>
            {partie ? 'La partie en cours' : 'Votre dernière partie'} ({(partie ?? sauvegardeExistante?.partie)?.statique?.nom}, tour {(partie ?? sauvegardeExistante?.partie)?.tour}) n'est enregistrée sous aucun nom. {garde.type === 'demarrer' ? 'La nouvelle partie la remplacera.' : `Si vous reprenez ${garde.type === 'enligne' ? 'la partie en ligne' : `« ${garde.fiche.nom} »`}, elle sera remplacée.`}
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
    return <Suspense fallback={<Attente />}><Express key={express.quotidien ? 'defi' : 'libre'} quotidien={express.quotidien} onQuitter={quitterExpress} onChanger={(q) => setExpress({ quotidien: q })} /></Suspense>;
  }

  if (!partie) {
    return (
      <>
        <Accueil
          onDemarrer={(params) => (progresNonEnregistre ? setGarde({ type: 'demarrer', params }) : demarrer(params))}
          sauvegarde={sauvegardeExistante}
          onReprendre={reprendreDerniere}
          fiches={fiches}
          onMesParties={() => avecJeu(() => setMesParties(true))}
          onReprendreFiche={(f) => demanderReprise(f)}
          onImporter={importer}
          onColler={() => setSauvegarde('import')}
          onCode={enLigne.disponible ? () => avecJeu(() => setAvecCode('')) : null}
          onOptions={() => setFenetre('options')}
          onExpress={(q) => setExpress({ quotidien: q })}
          onHangar={() => avecJeu(() => setHangar({ partie: chargerLocal()?.partie ?? null }))}
          onAPropos={() => setFenetre('apropos')}
          sons={options.sons !== false}
          onSons={basculerSons}
          message={message}
        />
        {fenetre === 'options' && <Options options={options} onChange={setOptions} onFermer={() => setFenetre(null)} />}
        {fenetre === 'apropos' && <APropos onFermer={() => setFenetre(null)} />}
        {hangar && <Jeu.Hangar onFermer={() => setHangar(false)} partie={hangar.partie} />}
        <Notifications liste={notifications} onFermer={fermerNotification} masquees={!!(fenetre || hangar || sauvegarde || mesParties || enregistrement || garde || attente || avecCode !== null)} />
        {sauvegarde && <ModaleSauvegarde mode="import" onCharger={(x) => { reprendre(x); setSauvegarde(null); setMessage(null); }} onImporterFichier={importer} onFermer={() => setSauvegarde(null)} />}
        {fenetresParties}
        {attente && <Attente echec={attente === 'echec'} onFermer={() => setAttente(null)} />}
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
  const reserveFrance = (id) => ['geopolitique', 'gan', 'securite', 'relocalisation', 'institutions', 'fonds', 'commerce', 'territoires'].includes(id) && partie.pays !== 'france';
  const visible = (id) => !reserveFrance(id) && (!essentielle || !ONGLETS_AVANCES.includes(id) || id === onglet);
  const rubriques = RUBRIQUES.map((r) => ({ ...r, onglets: r.onglets.filter(visible) })).filter((r) => r.onglets.length > 0);
  const ongletsRubrique = rubriques.find((r) => r.id === rubrique.id)?.onglets ?? [onglet];
  /** Badge d'un sous-onglet : nombre de décisions en préparation (pour les événements, ce qu'il reste à trancher), ou mention. */
  const badge = (id) => ({
    evenements: evenementsSansReponse,
    reformes: decisions.reformes.length + (decisions.referendum ? 1 : 0),
    budget: postesModifies,
    fiscalite: impotsModifies,
    rendezvous: decisions.chantiers?.length ?? 0,
    diplomatie: decisions.diplomatie.length + (decisions.g7?.priorites?.length ? 1 : 0),
    entreprises: nbActionsEntreprises,
    communication: decisions.communication && !decisions.communication.region ? 1 : 0,
    territoires: decisions.communication?.region ? 1 : 0,
    geopolitique: (decisions.gan ? 1 : 0) + (decisions.gan2 ? 1 : 0) + Object.values(decisions.deploiements ?? {}).filter(Boolean).length + (decisions.antiterrorisme ? 1 : 0) + (decisions.guerreEconomique?.length ?? 0),
    securite: decisions.securite ? 1 : 0,
    gan: (decisions.gan ? 1 : 0) + (decisions.gan2 ? 1 : 0),
    institutions: (decisions.questionConfiance && partie.pays === 'france' ? 1 : 0) + (decisions.congres ? 1 : 0) + (decisions.cohabitation && decisions.cohabitation !== 'promulguer' ? 1 : 0),
    relocalisation: decisions.relocalisations?.length ?? 0,
    fonds: decisions.fondsAllocation ? 1 : 0,
    energie: Jeu.nombreDecisionsEnergie(decisions.energie),
    ressources: Jeu.nombreDecisionsRessources(decisions.matieres),
    commerce: Jeu.nombreDecisionsCommerce(decisions.commerce),
    armees: decisions.defense ? Object.values(decisions.defense.programmes ?? {}).filter((o) => o !== 'nominal').length + Object.keys(decisions.defense.operations ?? {}).length + (decisions.defense.exports?.length ?? 0) + (decisions.defense.commandes?.length ?? 0) : 0,
    dissuasion: decisions.defense?.dissuasion ? 1 : 0,
    parlement: trimestreBudget ? 'budget' : null,
    presse: derniereEdition !== null && derniereEdition !== editionLue && onglet !== 'presse' ? 'nouveau' : null,
  }[id] ?? null);
  // Présidentielle perdue : le choix du joueur, puis le récit de ses années d'opposition (une fois le bilan du tour refermé)
  const recit = bilan ? null : Jeu.recitOpposition(partie);
  const alternance = bilan || recit ? null : Jeu.alternancePossible(partie);
  // Dossiers tranchés et décisions préparées, toutes rubriques confondues (le groupe aéronaval est déjà compté avec la géopolitique)
  const nbTranches = nbEvenements - evenementsSansReponse;
  const nbPretes = ONGLETS.filter((o) => !['evenements', 'gan'].includes(o.id) && !reserveFrance(o.id)).reduce((n, o) => n + (typeof badge(o.id) === 'number' ? badge(o.id) : 0), nbTranches);

  return (
    <div>
      <header className="entete">
        <div className="identite">
          <span className="titre">{s.drapeau} {s.nom}</span>
          <span className="muet petit identite-role">{s.chefGouvernement.titre}</span>
          <span className="identite-suite">
            {Jeu.campDe(partie) && partie.pays === 'france' && <span className="etiquette etiquette-camp" title={`Votre camp : ${Jeu.campDe(partie).nom}${Jeu.campDe(partie).reel ? ' (situation réelle)' : Jeu.campDe(partie).coalition === 'centrale' ? '' : ' (scénario fictif)'}`}>{Jeu.campDe(partie).court}</span>}
            {partie.pays === 'etatsUnis' && <span className="etiquette etiquette-camp" title={`Votre camp : ${Jeu.campDuJoueur(partie).nom}`}>{Jeu.campDuJoueur(partie).court}</span>}
            <span className={`etiquette mode-${partie.mode}`}>mode {mode.nom}</span>
            {partie.bacASable && <span className="etiquette">bac à sable</span>}
          </span>
          <span className="petit identite-date">{alternance || recit ? 'Passation de pouvoir' : partie.termine ? (partie.horizon ? 'Partie terminée' : 'Mandat terminé') : <><strong>{libellePeriodePartie(partie).replace(/ \(.*\)$/, '')}<span className="large-seulement">{libellePeriodePartie(partie).match(/ \(.*\)$/)?.[0] ?? ''}</span></strong> <span className="muet"><span className="large-seulement">tour </span><span className="etroit-seulement">· </span>{tourDeJeu(partie)}<span className="large-seulement"> sur </span><span className="etroit-seulement">/</span>{nbToursDeJeu(partie)}</span></>}</span>
        </div>
        <div className="indicateurs" aria-label="Indicateurs clés">
          <div title={parlant.popularite}>Popularité<strong><Nombre valeur={partie.social.popularite} format={(v) => pct(v, 0)} favorableSiHausse /></strong></div>
          <div title={parlant.deficit}>Déficit<strong><Nombre valeur={f.deficitRatio} format={(v) => pct(v)} favorableSiHausse={false} /></strong></div>
          <div title={parlant.dette}>Dette<strong><Nombre valeur={f.detteRatio} format={(v) => pct(v)} favorableSiHausse={false} /></strong></div>
          <div title={parlant.interets ? `Charge d'intérêts : ${parlant.interets}` : undefined}>Taux 10 ans<strong><Nombre valeur={f.taux10} format={(v) => pct(v, 2)} favorableSiHausse={false} /></strong></div>
          <div title={parlant.chomage}>Chômage<strong><Nombre valeur={partie.macro.chomage} format={(v) => pct(v)} favorableSiHausse={false} /></strong></div>
        </div>
        <div className="ligne actions-entete">
          <button type="button" className={`bouton bouton-enregistrer ${lien ? 'enregistree' : ''}`} onClick={() => setEnregistrement('courante')} title={enLigne.etat === 'conflit' ? 'Deux versions de cette partie existent : choisissez laquelle continuer' : lien ? `Enregistrée sous « ${lien.nom} » : mise à jour à chaque tour` : 'Enregistrer la partie sous un nom'} aria-label={lien ? `Partie enregistrée sous « ${lien.nom} »` : 'Enregistrer la partie sous un nom'}>
            <span aria-hidden="true">{enLigne.etat === 'conflit' ? '⚠️' : '💾'}</span><span className="nom-enregistrement" aria-hidden="true">{lien ? lien.nom : 'Enregistrer'}</span>
          </button>
          <button type="button" className="bouton bouton-son" onClick={basculerSons} aria-pressed={options.sons !== false} title={options.sons === false ? 'Activer les sons' : 'Couper les sons'} aria-label="Sons">{options.sons === false ? '🔇' : '🔊'}</button>
          <button type="button" className="bouton bouton-visite" onClick={() => setVisite(true)} title="Visite guidée" aria-label="Visite guidée">?</button>
          <button type="button" className="bouton" onClick={() => setFenetre('menu')} aria-haspopup="dialog">☰ Menu</button>
        </div>
        <div className="progression-mandat" title={`${partie.horizon ? `Partie jusqu'en ${partie.horizon}` : 'Mandat'} : tour ${tourDeJeu(partie)} sur ${nbToursDeJeu(partie)} (un tour = ${periode === 'semestre' ? 'six mois' : 'trois mois'})`}><Jauge valeur={(partie.tour - 1) / partie.nbTours} libelle={partie.horizon ? `Avancement jusqu'en ${partie.horizon}` : 'Avancement du mandat'} /></div>
      </header>

      {message && <div className="alerte bonne" style={{ margin: '0.6rem 1.2rem' }} role="status">{message} <button type="button" className="bouton petit" onClick={() => setMessage(null)}>OK</button></div>}

      {recit ? (
        <Jeu.Opposition partie={partie} recit={recit} onContinuer={() => (recit.retour ? prendreFonctions(Jeu.recitLu(partie)) : changerDePouvoir(Jeu.recitLu(partie)))} />
      ) : alternance ? (
        <Jeu.Passation key={alternance.annee} partie={partie} choix={alternance} onReleve={(camp) => { compter('partie', 'releve'); prendreFonctions(Jeu.prendreLaReleve(partie, camp)); }} onOpposition={() => { compter('partie', 'opposition'); changerDePouvoir(Jeu.passerDansLOpposition(partie)); }}
          onRester={() => changerDePouvoir(Jeu.resterEnPoste(partie))} onQuitter={() => changerDePouvoir(Jeu.quitterLePouvoir(partie))} />
      ) : partie.termine ? (
        <Jeu.FinDePartie partie={partie} codePartie={codeDePartie(partie.graineDepart ?? partie.graine)} nomEnregistrement={lien?.nom ?? null} onEnregistrer={() => setEnregistrement('courante')} onMesParties={() => setMesParties(true)} onNouvelle={() => { effacerLocal(); enLigne.attacher(null); revenirAccueil(); }} onExporter={() => setSauvegarde('export')} onContinuer={partie.horizon ? () => setPartie(Jeu.continuerPartie(partie)) : null} onRevenir={precedent?.cloture ? annulerTour : null} />
      ) : (
        <div className="mise-en-page">
          <nav className="navigation" aria-label="Rubriques">
            {rubriques.map((r) => {
              const active = rubrique.id === r.id;
              const evenementsIci = r.onglets.includes('evenements') && evenementsSansReponse > 0;
              const compteur = r.onglets.reduce((n, id) => n + (typeof badge(id) === 'number' ? badge(id) : 0), 0);
              const nouveau = !active && r.onglets.some((id) => badge(id) === 'nouveau');
              return (
                <button key={r.id} type="button" className={`onglet ${active ? 'actif' : ''}`} onClick={() => setOnglet(r.onglets.includes(dernierOnglet[r.id]) ? dernierOnglet[r.id] : r.onglets[0])} aria-current={active ? 'page' : undefined}>
                  <span className="onglet-contenu"><span className="onglet-icone" aria-hidden="true">{r.icone}</span><span className="nom-long">{r.nom}</span><span className="nom-court">{r.court}</span></span>
                  {evenementsIci && <span className="pastille pulse">{evenementsSansReponse}</span>}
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
            {onglet === 'communication' && <Jeu.Communication {...props} allerA={setOnglet} />}
            {onglet === 'territoires' && <Jeu.Territoires {...props} allerA={setOnglet} />}
            {onglet === 'armees' && <Jeu.Armees {...props} allerA={setOnglet} />}
            {onglet === 'gan' && <Jeu.GroupeAeronaval {...props} allerA={setOnglet} />}
            {onglet === 'dissuasion' && <Jeu.Dissuasion {...props} allerA={setOnglet} />}
            {onglet === 'securite' && <Jeu.Securite {...props} allerA={setOnglet} />}
            {Jeu.cohabitationJoueur(partie) && ['budget', 'fiscalite', 'reformes', 'entreprises', 'relocalisation'].includes(onglet) && (
              <div className="alerte critique petit" style={{ marginBottom: '0.8rem' }}>
                <strong>Cohabitation :</strong> le Gouvernement détermine et conduit la politique de la nation (article 20). Le budget, les impôts et les réformes lui appartiennent : vos choix dans cet onglet ne s'appliquent pas. <button type="button" className="lien" onClick={() => setOnglet('institutions')}>Répondre à ses textes (onglet Institutions)</button>
              </div>
            )}
            {ONGLETS_PAROLE.includes(onglet) && <Jeu.RappelParole ruptures={ruptures} allerA={setOnglet} />}
            {onglet === 'institutions' && <Jeu.Institutions {...props} allerA={setOnglet} />}
            {onglet === 'geopolitique' && <Jeu.Geopolitique {...props} allerA={setOnglet} />}
            {onglet === 'relocalisation' && <Jeu.ProduireEnFrance {...props} />}
            {onglet === 'fonds' && <Jeu.FondsSouverain {...props} allerA={setOnglet} />}
            {onglet === 'commerce' && <Jeu.CommerceExterieur {...props} allerA={setOnglet} />}
            {onglet === 'energie' && <Jeu.Energie {...props} allerA={setOnglet} />}
            {onglet === 'ressources' && <Jeu.Ressources {...props} allerA={setOnglet} />}
            {onglet === 'tableau' && <Jeu.TableauDeBord {...props} allerA={setOnglet} conseils={conseils} editionLue={editionLue} onValider={demanderValidation} suivi={suivi} onSigner={ouvrirFeuille} onDechirer={dechirerFeuille} onRenoncer={renoncer} />}
            {onglet === 'budget' && <Jeu.Budget {...props} />}
            {onglet === 'fiscalite' && <Jeu.Fiscalite {...props} />}
            {onglet === 'reformes' && <Jeu.Reformes {...props} />}
            {onglet === 'parlement' && <Jeu.Parlement {...props} />}
            {onglet === 'entreprises' && <Jeu.Entreprises {...props} allerA={setOnglet} />}
            {onglet === 'opinion' && <Jeu.Opinion {...props} />}
            {onglet === 'diplomatie' && <Jeu.Diplomatie {...props} />}
            {onglet === 'classements' && <Jeu.Classements partie={partie} />}
            {onglet === 'rendezvous' && <Jeu.GrandsRendezVous {...props} allerA={setOnglet} />}
            {onglet === 'evenements' && <Jeu.Evenements {...props} allerA={setOnglet} onValider={demanderValidation} />}
            {onglet === 'menages' && <Jeu.Menages {...props} />}
            {onglet === 'presse' && <Jeu.RevuePresse partie={partie} allerA={setOnglet} />}
            {onglet === 'journal' && <Jeu.Journal partie={partie} />}
            {onglet === 'sources' && <Jeu.Sources partie={partie} />}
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
                ) : <p className="petit muet" style={{ margin: '0.3rem 0' }}>Aucune {nbTranches > 0 ? 'autre ' : ''}décision pour l'instant. Vous pouvez aussi laisser le {periode} suivre son cours.</p>;
              })()}
              <p className="tres-petit muet" style={{ margin: '0.3rem 0 0.6rem' }}>Capital diplomatique : {partie.international.capitalDiplomatique} point{partie.international.capitalDiplomatique > 1 ? 's' : ''}.</p>
              {apercu && (
                <p className="petit muet">Effet estimé de vos décisions à un an : solde {apercu.unAn.soldeMd >= 0 ? '+' : '−'}{md(Math.abs(apercu.unAn.soldeMd), 1)}, croissance {apercu.unAn.croissance >= 0 ? '+' : '−'}{nombre(Math.abs(apercu.unAn.croissance), 2)} pt, popularité {apercu.unAn.popularite >= 0 ? '+' : '−'}{nombre(Math.abs(apercu.unAn.popularite), 1)} pt.</p>
              )}
              <button type="button" className="bouton principal grand bouton-valider" onClick={demanderValidation} title="Raccourci : Ctrl + Entrée" disabled={calcul} aria-busy={calcul || undefined}>{calcul ? <><span className="sablier" aria-hidden="true" /> Le {periode} se joue…</> : `Valider le ${periode}`}</button>
              {precedent && <button type="button" className="bouton" style={{ width: '100%', marginTop: '0.5rem' }} onClick={annulerTour}>↩ Annuler le dernier {periode}</button>}
            </div>
            {mode.conseiller && onglet !== 'tableau' && <Jeu.Conseiller conseils={conseils} allerA={setOnglet} pays={partie.pays} compact />}
            <Jeu.Objectifs partie={partie} />
          </aside>
        </div>
      )}
      {!partie.termine && !recit && !alternance && (
        <div className="barre-validation-mobile">
          <span className="petit">{evenementsSansReponse > 0 ? <strong>{combien(evenementsSansReponse, 'dossier')} à trancher</strong> : nbPretes ? combien(nbPretes, 'décision prête', 'décisions prêtes') : 'Aucune décision prête'}</span>
          <button type="button" className="bouton principal" onClick={demanderValidation} disabled={calcul} aria-busy={calcul || undefined}>{calcul ? <><span className="sablier" aria-hidden="true" /> Le {periode} se joue…</> : `Valider le ${periode}`}</button>
        </div>
      )}
      {scenes && <Jeu.Scenes scenes={scenes} onFin={finDesScenes} />}
      {bilan && !scenes && <Jeu.BilanTour avant={bilan.avant} apres={bilan.apres} fete={bilan.fete} onFermer={fermerBilan} onLirePresse={() => { fermerBilan(); setOnglet('presse'); }} onAnnuler={precedent ? annulerTour : null} />}
      {visite && !partie.termine && !recit && !alternance && <VisiteGuidee pays={partie.pays} onFermer={fermerVisite} allerA={setOnglet} masquee={!!(bilan || fenetre || sauvegarde || quitter || mesParties || enregistrement || garde || calcul || choixVersion || avecCode !== null)} />}
      {sauvegarde && <ModaleSauvegarde mode={sauvegarde} partie={partie} decisions={decisions} nom={lien?.nom ?? null} onCharger={(x) => { reprendre(x); setSauvegarde(null); setMessage('Partie chargée.'); }} onImporterFichier={importer} onFermer={() => setSauvegarde(null)} />}
      {fenetre === 'menu' && (
        <Modale titre="Menu" onFermer={() => setFenetre(null)} largeur={440}>
          <div className="menu-jeu">
            <button type="button" className="bouton principal" onClick={() => { setFenetre(null); setExpress({ quotidien: false }); }}>⚡ Mode Express (3 minutes)</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setExpress({ quotidien: true }); }}>📅 Défi du jour</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setEnregistrement('courante'); }}>💾 Enregistrer la partie… <span className="tres-petit muet">{lien ? `(« ${lien.nom} », mise à jour à chaque tour)` : '(lui donner un nom)'}</span></button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setMesParties(true); }}>📂 Mes parties{fiches.length ? ` (${fiches.length})` : ''} <span className="tres-petit muet">reprendre, comparer, importer</span></button>
            {enLigne.disponible && <button type="button" className="bouton" onClick={() => setFenetre('enligne')}>📱 Continuer sur un autre appareil <span className="tres-petit muet">{enLigne.courant ? '(code actif)' : '(sans compte)'}</span></button>}
            <button type="button" className="bouton" onClick={() => setFenetre('options')}>⚙️ Options <span className="tres-petit muet">(interface {essentielle ? 'essentielle' : 'complète'}, thème, texte…)</span></button>
            <button type="button" className="bouton" onClick={() => setOptions((o) => ({ ...o, interface: essentielle ? 'complete' : 'essentielle' }))}>{essentielle ? '➕ Afficher toutes les rubriques' : '➖ Revenir à l\'interface essentielle'}</button>
            <button type="button" className="bouton" onClick={() => setFenetre('trophees')}>🏆 Salle des trophées</button>
            {!partie.termine && partie.historique.length > 1 && <button type="button" className="bouton" onClick={() => setFenetre('histoire')}>📖 Votre page d'Histoire <span className="tres-petit muet">ce que l'on retiendrait de vous, et clore la partie</span></button>}
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setVisite(true); }}>❔ Visite guidée</button>
            <button type="button" className="bouton" onClick={async () => { const r = await partager({ titre: IDENTITE.nom, texte: 'Un jeu gratuit pour gouverner la France (ou l\'Allemagne, ou les États-Unis) avec des données réelles : budget, réformes, Parlement, opinion, marchés.' }); setMessage(r); setFenetre(null); }}>🔗 Partager le jeu</button>
            <button type="button" className="bouton" onClick={() => setFenetre('apropos')}>ℹ️ À propos, données et vie privée</button>
            <button type="button" className="bouton" onClick={() => { setFenetre(null); setQuitter(true); }}>🏠 Revenir à l'accueil</button>
          </div>
          <p className="tres-petit muet" style={{ margin: 0 }}>Code de cette partie : <strong>{codeDePartie(partie.graineDepart ?? partie.graine)}</strong>. Partagez-le : avec les mêmes décisions, un ami vivra les mêmes événements.</p>
        </Modale>
      )}
      {fenetre === 'options' && <Options options={options} onChange={setOptions} onFermer={() => setFenetre(null)} />}
      {fenetre === 'apropos' && <APropos onFermer={() => setFenetre(null)} codePartie={codeDePartie(partie.graineDepart ?? partie.graine)} />}
      {fenetre === 'trophees' && <SalleTrophees onFermer={() => setFenetre(null)} />}
      {fenetre === 'histoire' && !partie.termine && <Jeu.ClorePartie partie={partie} onClore={clorePartie} onFermer={() => setFenetre(null)} />}
      {fenetre === 'enligne' && (
        <Modale titre="Continuer sur un autre appareil" onFermer={() => setFenetre(null)} largeur={520}>
          <Jeu.CarteEnLigne enLigne={enLigne} partie={partie} decisions={decisions} lien={lien} titre={false} onChoisir={() => { setFenetre(null); setChoixVersion(true); }} />
          <div className="ligne"><button type="button" className="bouton petit" onClick={() => { setFenetre(null); setAvecCode(''); }}>J'ai déjà un code</button></div>
        </Modale>
      )}
      {fenetre === 'feuille' && <Jeu.SignerFeuille partie={partie} onSigner={signerFeuille} onFermer={() => setFenetre(null)} />}
      {fenetre === 'rupture' && <Jeu.RuptureParole partie={partie} ruptures={aRompre} onRevenir={() => setFenetre(null)} onRenoncer={renoncer} onRompre={() => { setFenetre(null); validerTour(); }} />}
      {fenetre === 'confirmer' && (
        <Modale titre={`Valider le ${periode} ?`} onFermer={() => setFenetre(null)} largeur={460}>
          <p className="petit" style={{ margin: 0 }}>{evenementsSansReponse} événement{evenementsSansReponse > 1 ? 's attendent' : ' attend'} encore votre décision. Sans réponse, le premier choix proposé s'appliquera.</p>
          <div className="ligne">
            <button type="button" className="bouton principal" onClick={() => { setFenetre(null); setOnglet('evenements'); }}>Voir les événements</button>
            <button type="button" className="bouton" onClick={validerSaufRupture}>Valider quand même</button>
          </div>
        </Modale>
      )}
      {quitter && (
        <Modale titre="Revenir au menu ?" onFermer={() => setQuitter(false)} largeur={460}>
          {lien ? (
            <p className="petit" style={{ margin: 0 }}>La partie est enregistrée sous <strong>« {lien.nom} »</strong> : vous la retrouverez dans « Mes parties » pour la reprendre ou la comparer.</p>
          ) : (
            <p className="petit" style={{ margin: 0 }}>Cette partie n'est enregistrée sous aucun nom. Elle reste reprenable depuis l'accueil (enregistrement automatique) tant que vous n'en commencez pas une autre. Pour la garder à coup sûr, donnez-lui un nom.</p>
          )}
          <div className="ligne">
            {!lien && <button type="button" className="bouton principal" onClick={() => { setQuitter(false); setEnregistrement('courante'); }}>💾 L'enregistrer d'abord</button>}
            <button type="button" className={`bouton ${lien ? 'principal' : ''}`} onClick={() => { setQuitter(false); revenirAccueil(); }}>Revenir au menu</button>
            <button type="button" className="bouton" onClick={() => setQuitter(false)}>Annuler</button>
          </div>
        </Modale>
      )}
      {fenetresParties}
      <Notifications liste={notifications} onFermer={fermerNotification} masquees={!!(bilan || fenetre || sauvegarde || quitter || visite || mesParties || enregistrement || garde || choixVersion || avecCode !== null)} />
    </div>
  );
}
