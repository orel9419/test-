/**
 * Lien entre la partie en cours et sa sauvegarde en ligne.
 *
 * Le « carnet » (stockage local) retient les codes que cet appareil connaît, celui de la
 * dernière partie jouée, et si des tours restent à envoyer. Le suivi envoie la partie après
 * chaque tour sans jamais faire attendre le joueur : un envoi au plus toutes les vingt
 * secondes, un nouvel essai quand le réseau revient.
 *
 * Quand la partie a avancé des deux côtés (deux appareils, ou deux onglets), l'envoi
 * s'arrête jusqu'à ce que le joueur choisisse : rien n'est jamais écrasé en silence.
 */
import { useSyncExternalStore } from 'react';
import {
  creerSauvegarde, ErreurEnLigne, etatEnLigne, mettreAJour, normaliserCode, recuperer, sauvegardeEnLigneDisponible, supprimerEnLigne,
} from '../plateforme/sauvegardeEnLigne.js';
import { compter } from '../plateforme/mesure.js';
import { tourDeJeu } from '../engine/calendrier.js';
import { ecrirePreference, lirePreference, lireSauvegardeTexte, texteSauvegarde } from './sauvegarde.js';

export const CLE_CARNET = 'cdg:enligne';
const NOMBRE_MAX = 60;

const texteCourt = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');

/** Entrée contrôlée : le stockage local peut avoir été modifié ou abîmé. */
function entreeValide(e) {
  const code = normaliserCode(e?.code);
  if (!code || !Number.isInteger(e.version) || e.version < 1) return null;
  return {
    code, version: e.version, misAJour: Number.isNaN(Date.parse(e.misAJour)) ? null : e.misAJour, nom: texteCourt(e.nom, 60),
    tour: Number.isInteger(e.tour) ? e.tour : null, ficheId: /^[a-z0-9-]{8,64}$/i.test(e.ficheId ?? '') ? e.ficheId : null,
    enAttente: e.enAttente === true,
  };
}

export function lireCarnet(lire = lirePreference) {
  try {
    const c = JSON.parse(lire(CLE_CARNET));
    const codes = (Array.isArray(c?.codes) ? c.codes : []).map(entreeValide).filter(Boolean).slice(0, NOMBRE_MAX);
    return { courant: codes.some((e) => e.code === c.courant) ? c.courant : null, codes };
  } catch { return { courant: null, codes: [] }; }
}

/** Ajoute ou met à jour une entrée, en tête ; celle de la partie en cours n'est jamais oubliée faute de place. */
export function noterCode(carnet, entree) {
  const e = entreeValide({ ...carnet.codes.find((x) => x.code === entree.code), ...entree });
  if (!e) return carnet;
  const codes = [e, ...carnet.codes.filter((x) => x.code !== e.code)];
  const courante = codes.slice(NOMBRE_MAX).find((x) => x.code === carnet.courant);
  return { ...carnet, codes: courante ? [...codes.slice(0, NOMBRE_MAX - 1), courante] : codes.slice(0, NOMBRE_MAX) };
}

/** Adresse qui rouvre la partie ailleurs. Le code est après « # » : le navigateur ne l'envoie à aucun serveur. */
export const lienDuCode = (adresse, code) => (adresse ? `${adresse}#partie=${code}` : null);
export const codeDuLien = (ancre) => normaliserCode(String(ancre ?? '').match(/^#partie=([\w-]{16,24})$/)?.[1]);

/** Erreurs qui ne se règlent pas en réessayant. */
const DEFINITIVES = ['conflit', 'absente', 'taille', 'navigateur', 'code'];

/**
 * File d'attente des envois : seul le dernier état de la partie compte.
 * `signaler(etat, a, resultat, reste)` : « envoi », « a-jour », « attente », ou le genre d'une erreur définitive.
 */
export function creerSuivi({ envoyer, signaler, delai = 20_000, reprise = 60_000, apaisement = 1500 }) {
  let attente = null;
  let minuterie = null;
  let occupe = null;
  let dernier = -Infinity;
  const arreter = () => { clearTimeout(minuterie); minuterie = null; };
  const planifier = (ms) => { arreter(); minuterie = setTimeout(vider, ms); };
  async function vider() {
    arreter();
    if (occupe) await occupe;
    if (!attente) return;
    const a = attente;
    attente = null;
    dernier = Date.now();
    signaler('envoi', a);
    occupe = envoyer(a).then(
      (r) => signaler('a-jour', a, r, attente?.code === a.code),
      (e) => {
        const genre = e instanceof ErreurEnLigne ? e.genre : 'reseau';
        if (DEFINITIVES.includes(genre)) {
          if (attente?.code === a.code) attente = null;
          signaler(genre, a);
          return;
        }
        attente ??= a;
        signaler('attente', a);
        planifier(reprise);
      },
    ).finally(() => { occupe = null; });
    await occupe;
  }
  return {
    /** Après un tour : l'envoi attend que l'affichage du bilan soit terminé. */
    suivre(a) { attente = a; if (!minuterie) planifier(Math.max(apaisement, occupe ? delai : dernier + delai - Date.now())); },
    vider,
    abandonner() { attente = null; arreter(); },
  };
}

const API = { creerSauvegarde, etatEnLigne, mettreAJour, recuperer, supprimerEnLigne };

/** Empreinte d'une partie, longueur comprise : de quoi reconnaître deux copies exactes du même tour. */
function empreinteDe(partie) {
  const t = JSON.stringify(partie) ?? '';
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return `${t.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
}

/** Tout l'état de la sauvegarde en ligne, indépendant de l'affichage. */
export function creerEnLigne({ api = API, lire = lirePreference, ecrire = ecrirePreference, disponible = sauvegardeEnLigneDisponible(), ...delais } = {}) {
  let carnet = lireCarnet(lire);
  let etat = 'a-jour'; // a-jour | envoi | attente | conflit | absente | taille
  let vue;
  const abonnes = new Set();
  const entreeDe = (code) => carnet.codes.find((e) => e.code === code) ?? null;
  const publier = () => {
    vue = Object.freeze({ ...actions, disponible, codes: carnet.codes, courant: carnet.courant, entree: entreeDe(carnet.courant), etat });
    abonnes.forEach((f) => f());
  };
  const changer = (nouveau, nouvelEtat = etat) => {
    if (nouveau !== carnet) { carnet = nouveau; ecrire(CLE_CARNET, JSON.stringify(carnet)); }
    etat = nouvelEtat;
    publier();
  };
  const sans = (code) => ({ courant: carnet.courant === code ? null : carnet.courant, codes: carnet.codes.filter((e) => e.code !== code) });

  let envoyees = []; // empreintes des derniers tours envoyés d'ici, réponse reçue ou non
  /**
   * La version en ligne est-elle un tour déjà passé par cet appareil ? C'est le cas quand un envoi
   * est arrivé sans que sa réponse revienne (page fermée aussitôt, réseau coupé), ou quand l'autre
   * appareil a joué exactement la même chose. Il n'y a alors rien à perdre, donc rien à demander.
   */
  async function dejaVue(code, empreintes) {
    try {
      const v = await api.recuperer(code);
      const empreinte = empreinteDe(JSON.parse(v.texte).partie);
      return empreintes.includes(empreinte) ? { ...v, empreinte } : null;
    } catch { return null; }
  }

  const suivi = creerSuivi({
    ...delais,
    async envoyer(a) {
      const actuelle = empreinteDe(a.partie);
      envoyees = [actuelle, ...envoyees.filter((x) => x !== actuelle)].slice(0, 20);
      try {
        // La version se lit au moment de l'envoi : l'envoi précédent a pu la changer
        return await api.mettreAJour(a.code, entreeDe(a.code)?.version ?? 0, a.texte());
      } catch (err) {
        const v = err.genre === 'conflit' && await dejaVue(a.code, envoyees);
        if (!v) throw err;
        return v.empreinte === actuelle ? v : api.mettreAJour(a.code, v.version, a.texte());
      }
    },
    signaler(nouveau, a, r, reste) {
      if (!entreeDe(a.code)) return; // copie en ligne effacée entre-temps
      if (nouveau === 'conflit') compter('en-ligne', 'conflit');
      const suivant = nouveau === 'absente' ? sans(a.code) : r ? noterCode(carnet, { code: a.code, version: r.version, misAJour: r.misAJour, tour: a.tour, enAttente: reste }) : carnet;
      changer(suivant, carnet.courant === a.code ? nouveau : etat);
    },
  });

  const actions = {
    codeDeFiche: (ficheId) => carnet.codes.find((e) => e.ficheId && e.ficheId === ficheId)?.code ?? null,
    entreeDe,
    /** Code de la partie en cours, lu au moment de l'appel. */
    codeCourant: () => carnet.courant,
    /** Rattache un code à une fiche de « Mes parties », ou change son nom. */
    noter: (entree) => { if (entreeDe(entree.code)) changer(noterCode(carnet, entree)); },

    /** Change la partie suivie (null : elle n'a pas de code). Ce qui attendait pour la précédente part d'abord. */
    attacher(code) {
      const c = entreeDe(code)?.code ?? null;
      if (c === carnet.courant) return;
      suivi.vider();
      changer({ ...carnet, courant: c }, 'a-jour');
    },

    /** Après chaque tour. */
    suivre(partie, decisions, nom = null) {
      const code = carnet.courant;
      if (!disponible || !code) return;
      changer(noterCode(carnet, { code, enAttente: true, ...(nom ? { nom } : {}) }));
      if (etat === 'conflit') return; // le joueur n'a pas encore choisi : rien ne part
      suivi.suivre({ code, partie, tour: tourDeJeu(partie), texte: () => texteSauvegarde(partie, decisions, { nom }) });
    },

    async creer(partie, decisions, { nom = null, ficheId = null } = {}) {
      const r = await api.creerSauvegarde(texteSauvegarde(partie, decisions, { nom }));
      changer({ ...noterCode(carnet, { ...r, nom, ficheId, tour: tourDeJeu(partie), enAttente: false }), courant: r.code }, 'a-jour');
      compter('en-ligne', 'creee');
      return r.code;
    },

    /** Télécharge et contrôle une partie. Rend { code, version, misAJour, nom, sauvegarde }. */
    async lire(code) {
      const { texte, ...r } = await api.recuperer(code);
      try { return { ...r, nom: texteCourt(JSON.parse(texte).nom, 60) || null, sauvegarde: lireSauvegardeTexte(texte) }; } catch { throw new ErreurEnLigne('illisible'); }
    },

    /** La version lue devient la partie en cours de cet appareil. */
    adopter(v) {
      if (carnet.courant === v.code) suivi.abandonner(); else suivi.vider();
      const e = { code: v.code, version: v.version, misAJour: v.misAJour, tour: tourDeJeu(v.sauvegarde.partie), enAttente: false, ...(v.nom ? { nom: v.nom } : {}) };
      changer({ ...noterCode(carnet, e), courant: v.code }, 'a-jour');
    },

    /** Le joueur garde la partie de cet appareil : elle remplace celle en ligne. */
    async remplacer(partie, decisions, nom = null) {
      const r = await api.mettreAJour(carnet.courant, 0, texteSauvegarde(partie, decisions, { nom }), { forcer: true });
      suivi.abandonner();
      changer(noterCode(carnet, { code: r.code, version: r.version, misAJour: r.misAJour, tour: tourDeJeu(partie), enAttente: false }), 'a-jour');
    },

    /**
     * Au retour sur la partie : « a-jour », « devant » (avancée ailleurs, rien à perdre ici),
     * « conflit » (avancée des deux côtés), « absente », ou « inconnu » (pas de réseau).
     * `partie` : celle de cet appareil, pour reconnaître un envoi arrivé sans que sa réponse revienne.
     */
    async comparer(partie = null) {
      const code = carnet.courant;
      if (!disponible || !code) return 'a-jour';
      let enLigne;
      try { enLigne = await api.etatEnLigne(code); } catch (err) {
        if (err.genre !== 'absente') return 'inconnu';
        if (entreeDe(code)) changer(sans(code), carnet.courant === code ? 'absente' : etat);
        return 'absente';
      }
      const e = entreeDe(code);
      if (!e || carnet.courant !== code) return 'inconnu';
      if (enLigne.version <= e.version) return 'a-jour';
      if (!e.enAttente) return 'devant';
      const v = partie && await dejaVue(code, [empreinteDe(partie)]);
      if (!entreeDe(code) || carnet.courant !== code) return 'inconnu';
      if (v) {
        changer(noterCode(carnet, { code, version: v.version, misAJour: v.misAJour, tour: tourDeJeu(partie), enAttente: false }));
        return 'a-jour';
      }
      actions.declarerConflit();
      return 'conflit';
    },
    declarerConflit() {
      if (etat === 'conflit') return;
      suivi.abandonner();
      compter('en-ligne', 'conflit');
      changer(carnet, 'conflit');
    },

    async supprimer(code) {
      if (carnet.courant === code) suivi.abandonner();
      await api.supprimerEnLigne(code);
      changer(sans(code), carnet.courant === code ? 'a-jour' : etat);
      compter('en-ligne', 'supprimee');
    },

    /** La page se cache, ou le réseau revient : ce qui attend part tout de suite. */
    vider: () => suivi.vider(),
    /** Un autre onglet a changé le carnet : on reprend ses codes, sans perdre l'état de la partie ouverte ici. */
    relire() {
      const lu = lireCarnet(lire);
      const mienne = entreeDe(carnet.courant);
      carnet = mienne ? { courant: mienne.code, codes: [mienne, ...lu.codes.filter((e) => e.code !== mienne.code)] } : { courant: null, codes: lu.codes };
      publier();
    },
  };
  publier();
  return { actions, vue: () => vue, abonner: (f) => { abonnes.add(f); return () => abonnes.delete(f); } };
}

let commun = null;
function gestionnaire() {
  if (commun) return commun;
  commun = creerEnLigne();
  if (commun.vue().disponible) {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') commun.actions.vider(); });
    window.addEventListener('online', () => commun.actions.vider());
    window.addEventListener('storage', (ev) => { if (ev.key === CLE_CARNET) commun.actions.relire(); });
  }
  return commun;
}

/** État et actions de la sauvegarde en ligne, pour App.jsx. */
export function useEnLigne() {
  const g = gestionnaire();
  return useSyncExternalStore(g.abonner, g.vue, g.vue);
}
