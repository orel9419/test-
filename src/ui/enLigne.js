/**
 * Lien entre la partie en cours et sa sauvegarde en ligne.
 *
 * Le « carnet » (stockage local) retient les codes que cet appareil connaît, et celui que
 * la partie en cours met à jour. Le suivi envoie la partie après chaque tour sans jamais
 * faire attendre le joueur : un envoi au plus toutes les vingt secondes, un nouvel essai
 * quand le réseau revient. En cas de conflit (partie avancée sur un autre appareil), il
 * s'arrête jusqu'à ce que le joueur choisisse : rien n'est jamais écrasé en silence.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  creerSauvegarde, ErreurEnLigne, etatEnLigne, mettreAJour, normaliserCode, recuperer, sauvegardeEnLigneDisponible, supprimerEnLigne,
} from '../plateforme/sauvegardeEnLigne.js';
import { compter } from '../plateforme/mesure.js';
import { tourDeJeu } from '../engine/calendrier.js';
import { ecrirePreference, lirePreference, lireSauvegardeTexte, texteSauvegarde } from './sauvegarde.js';

export const CLE_CARNET = 'cdg:enligne';
const MAX_CODES = 20;
const CARNET_VIDE = { courant: null, codes: [] };

const texteCourt = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>{}]/g, ' ').trim().slice(0, n) : '');

/** Entrée contrôlée : le stockage local peut avoir été modifié ou abîmé. */
function entreeValide(e) {
  const code = normaliserCode(e?.code);
  if (!code || !Number.isInteger(e.version) || e.version < 1) return null;
  return {
    code, version: e.version, misAJour: texteCourt(e.misAJour, 30) || null, nom: texteCourt(e.nom, 60),
    tour: Number.isInteger(e.tour) ? e.tour : null, ficheId: /^[a-z0-9-]{8,64}$/i.test(e.ficheId ?? '') ? e.ficheId : null,
  };
}

export function lireCarnet() {
  try {
    const c = JSON.parse(lirePreference(CLE_CARNET));
    const codes = (Array.isArray(c?.codes) ? c.codes : []).map(entreeValide).filter(Boolean).slice(0, MAX_CODES);
    return { courant: codes.some((e) => e.code === c.courant) ? c.courant : null, codes };
  } catch { return CARNET_VIDE; }
}
/** Ajoute ou met à jour une entrée, en tête ; la partie en cours n'est jamais oubliée faute de place. */
export function noterCode(carnet, entree) {
  const avant = carnet.codes.find((e) => e.code === entree.code);
  const e = entreeValide({ ...avant, ...entree });
  if (!e) return carnet;
  const autres = carnet.codes.filter((x) => x.code !== e.code);
  return { ...carnet, codes: [e, ...autres].slice(0, MAX_CODES) };
}
export const retirerCode = (carnet, code) => ({ courant: carnet.courant === code ? null : carnet.courant, codes: carnet.codes.filter((e) => e.code !== code) });
export const codeDeFiche = (carnet, ficheId) => carnet.codes.find((e) => e.ficheId && e.ficheId === ficheId)?.code ?? null;

/** Adresse qui rouvre la partie ailleurs. Le code est après « # » : le navigateur ne l'envoie à aucun serveur. */
export const lienDuCode = (adresse, code) => (adresse ? `${adresse}#partie=${code}` : null);
export const codeDuLien = (ancre) => normaliserCode(String(ancre ?? '').match(/^#partie=([\w-]{16,24})$/)?.[1]);

/** Erreurs qui ne se règlent pas en réessayant. */
const DEFINITIVES = ['conflit', 'absente', 'taille', 'navigateur', 'code'];

/**
 * File d'attente des envois : seul le dernier état de la partie compte.
 * @param {{ envoyer: (a) => Promise<object>, signaler: (etat: string, a, resultat?) => void, delai?: number, reprise?: number }} options
 */
export function creerSuivi({ envoyer, signaler, delai = 20_000, reprise = 60_000 }) {
  let attente = null;
  let minuterie = null;
  let occupe = null;
  let dernier = -Infinity;
  const planifier = (ms) => { clearTimeout(minuterie); minuterie = setTimeout(() => vider(), Math.max(0, ms)); };
  async function vider() {
    clearTimeout(minuterie);
    minuterie = null;
    if (occupe) { await occupe; }
    if (!attente) return;
    const a = attente;
    attente = null;
    dernier = Date.now();
    signaler('envoi', a);
    occupe = envoyer(a).then(
      (r) => signaler('a-jour', a, r),
      (e) => {
        const genre = e instanceof ErreurEnLigne ? e.genre : 'reseau';
        if (DEFINITIVES.includes(genre)) { if (attente?.code === a.code) attente = null; signaler(genre, a); return; }
        attente ??= a;
        signaler('attente', a);
        planifier(reprise);
      },
    ).finally(() => { occupe = null; });
    await occupe;
  }
  return {
    suivre(a) { attente = a; if (!minuterie) planifier(occupe ? delai : dernier + delai - Date.now()); },
    vider,
    abandonner() { attente = null; clearTimeout(minuterie); minuterie = null; },
  };
}

/** État de la sauvegarde en ligne, pour App.jsx. */
export function useEnLigne() {
  const disponible = useMemo(() => sauvegardeEnLigneDisponible(), []);
  const [carnet, setCarnet] = useState(lireCarnet);
  const [etat, setEtat] = useState('a-jour'); // a-jour | envoi | attente | conflit | absente | taille
  const actuel = useRef(carnet);
  const changer = useCallback((f) => {
    actuel.current = f(actuel.current);
    ecrirePreference(CLE_CARNET, JSON.stringify(actuel.current));
    setCarnet(actuel.current);
  }, []);

  const suivi = useRef(null);
  suivi.current ??= creerSuivi({
    // La version se lit au moment de l'envoi : l'envoi précédent a pu la changer
    envoyer: (a) => mettreAJour(a.code, actuel.current.codes.find((e) => e.code === a.code)?.version ?? 0, a.texte()),
    signaler: (nouveau, a, r) => {
      if (r) changer((c) => (c.codes.some((e) => e.code === a.code) ? noterCode(c, { ...r, tour: a.tour, ...(a.nom ? { nom: a.nom } : {}) }) : c));
      if (nouveau === 'conflit') compter('en-ligne', 'conflit');
      if (nouveau === 'absente') changer((c) => retirerCode(c, a.code));
      if (actuel.current.courant === a.code || nouveau === 'absente') setEtat(nouveau);
    },
  });
  // Quitter la page ou retrouver le réseau : ce qui attend part tout de suite
  useEffect(() => {
    if (!disponible) return undefined;
    const cache = () => { if (document.visibilityState === 'hidden') suivi.current.vider(); };
    const reseau = () => suivi.current.vider();
    document.addEventListener('visibilitychange', cache);
    window.addEventListener('online', reseau);
    return () => { document.removeEventListener('visibilitychange', cache); window.removeEventListener('online', reseau); };
  }, [disponible]);

  /** Change la partie suivie (null : la partie en cours n'a pas de code). Ce qui attendait pour l'ancienne part d'abord. */
  const attacher = useCallback((code) => {
    if (!disponible || actuel.current.courant === (code ?? null)) return;
    suivi.current.vider();
    changer((c) => ({ ...c, courant: c.codes.some((e) => e.code === code) ? code : null }));
    setEtat('a-jour');
  }, [disponible, changer]);

  const suivre = useCallback((partie, decisions, nom = null) => {
    const code = actuel.current.courant;
    if (disponible && code) suivi.current.suivre({ code, nom, tour: tourDeJeu(partie), texte: () => texteSauvegarde(partie, decisions, { nom }) });
  }, [disponible]);

  const creer = useCallback(async (partie, decisions, { nom = null, ficheId = null } = {}) => {
    const r = await creerSauvegarde(texteSauvegarde(partie, decisions, { nom }));
    changer((c) => ({ ...noterCode(c, { ...r, nom, ficheId, tour: tourDeJeu(partie) }), courant: r.code }));
    setEtat('a-jour');
    compter('en-ligne', 'creee');
    return r.code;
  }, [changer]);

  /** Télécharge et contrôle une partie. Rend { code, version, misAJour, sauvegarde }. */
  const lire = useCallback(async (code) => {
    const { texte, ...r } = await recuperer(code);
    let sauvegarde;
    try { sauvegarde = lireSauvegardeTexte(texte); } catch { throw new ErreurEnLigne('illisible'); }
    let nom = null;
    try { nom = texteCourt(JSON.parse(texte).nom, 60) || null; } catch { /* sans nom */ }
    return { ...r, nom, sauvegarde };
  }, []);

  /** Retient qu'une version lue est désormais celle de la partie en cours. */
  const adopter = useCallback((r) => {
    suivi.current.abandonner();
    changer((c) => ({ ...noterCode(c, { code: r.code, version: r.version, misAJour: r.misAJour, tour: tourDeJeu(r.sauvegarde.partie), ...(r.nom ? { nom: r.nom } : {}) }), courant: r.code }));
    setEtat('a-jour');
  }, [changer]);

  /** Le joueur garde la partie de cet appareil : elle remplace celle en ligne. */
  const remplacer = useCallback(async (partie, decisions, nom = null) => {
    const code = actuel.current.courant;
    const r = await mettreAJour(code, 0, texteSauvegarde(partie, decisions, { nom }), { forcer: true });
    suivi.current.abandonner();
    changer((c) => noterCode(c, { ...r, tour: tourDeJeu(partie) }));
    setEtat('a-jour');
  }, [changer]);

  /** Une version plus récente existe-t-elle ? (Partie avancée ailleurs depuis la dernière fois.) */
  const verifier = useCallback(async () => {
    const e = actuel.current.codes.find((x) => x.code === actuel.current.courant);
    if (!disponible || !e) return;
    try {
      const { version } = await etatEnLigne(e.code);
      if (actuel.current.courant === e.code && version > (actuel.current.codes.find((x) => x.code === e.code)?.version ?? 0)) { setEtat('conflit'); }
    } catch (err) {
      if (err.genre === 'absente') { changer((c) => retirerCode(c, e.code)); setEtat('absente'); }
    }
  }, [disponible, changer]);

  const supprimer = useCallback(async (code) => {
    if (actuel.current.courant === code) suivi.current.abandonner();
    await supprimerEnLigne(code);
    changer((c) => retirerCode(c, code));
    setEtat('a-jour');
    compter('en-ligne', 'supprimee');
  }, [changer]);

  /** Rattache le code de la partie en cours à une fiche de « Mes parties » (ou l'en détache). */
  const lierFiche = useCallback((ficheId, nom) => {
    const code = actuel.current.courant;
    if (code) changer((c) => noterCode(c, { code, ficheId, ...(nom ? { nom } : {}) }));
  }, [changer]);

  const entree = carnet.codes.find((e) => e.code === carnet.courant) ?? null;
  return useMemo(() => ({
    disponible, codes: carnet.codes, courant: carnet.courant, entree, etat, attacher, suivre, creer, lire, adopter, remplacer, verifier, supprimer, lierFiche,
    codeDeFiche: (id) => codeDeFiche(actuel.current, id), oublierEtat: () => setEtat('a-jour'),
  }), [disponible, carnet, entree, etat, attacher, suivre, creer, lire, adopter, remplacer, verifier, supprimer, lierFiche]);
}
