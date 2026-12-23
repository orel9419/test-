/**
 * « Mes parties » : des parties enregistrées sous un nom, pour les reprendre
 * plus tard ou les comparer.
 *
 * Chaque partie est rangée en deux morceaux :
 * - une fiche légère (nom, dates, résumé produit par resumerPartie) : la liste
 *   et les comparaisons n'ont besoin que d'elle ;
 * - l'état complet (300 à 550 Ko de JSON), relu seulement pour reprendre la
 *   partie, et validé comme n'importe quelle sauvegarde importée.
 *
 * Stockage : IndexedDB (plusieurs centaines de mégaoctets possibles), à défaut
 * le stockage local (environ 5 Mo, une dizaine de parties), à défaut la
 * mémoire de la page (perdue à la fermeture : le joueur en est averti).
 * Tout reste dans le navigateur : rien n'est envoyé à un serveur.
 */
import { INDICATEURS_COMPARAISON } from '../engine/indicateursComparaison.js';
import { MODES, normaliserMode } from '../model/parametres.js';
import { lireJSONNonFiable, validerSauvegarde, SauvegardeInvalide, PAYS_AUTORISES } from './securite.js';
import { texteSauvegarde, lireSauvegardeTexte, nomFichier, VERSION_SAUVEGARDE } from './sauvegarde.js';

export const MAX_PARTIES = 60;
export const LONGUEUR_NOM = 60;
/** Un fichier qui regroupe toutes les parties peut dépasser la limite d'une sauvegarde seule. */
export const TAILLE_MAX_BIBLIOTHEQUE = 50_000_000;
export const TYPE_FICHIER = 'chef-de-gouvernement:parties';
const NOM_BASE = 'chef-de-gouvernement';
const CLE_INDEX = 'chef-de-gouvernement:parties:index';
const CLE_ETAT = 'chef-de-gouvernement:parties:etat:';

/** Erreur de la bibliothèque, avec un message lisible par le joueur. */
export class ErreurBibliotheque extends Error {}

const idValide = (id) => typeof id === 'string' && /^[a-z0-9-]{8,64}$/i.test(id);

/** Caractères tels que le joueur les voit (un drapeau ou un émoji composé compte pour un). */
function caracteres(texte) {
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) return Array.from(new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(texte), (x) => x.segment);
  } catch { /* navigateur ancien : repli ci-dessous */ }
  return Array.from(texte);
}
const couper = (texte, n) => caracteres(texte).slice(0, Math.max(0, n)).join('');

/** Nom saisi par le joueur : sans caractères de contrôle ni chevrons, espaces réduits, 60 caractères au plus. */
export function nettoyerNom(nom) {
  if (typeof nom !== 'string') return '';
  const propre = nom.replace(/[\u0000-\u001f\u007f-\u009f<>{}]/g, ' ').replace(/\s+/g, ' ').trim();
  return couper(propre, LONGUEUR_NOM).trim(); // coupe sans casser un émoji ni un drapeau
}

/** Nom proposé par défaut : « France, Premier ministre (Facile) ». */
export function nomParDefaut(partie) {
  const pays = partie?.statique?.nom ?? 'Partie';
  const titre = partie?.statique?.chefGouvernement?.titre;
  const mode = partie?.mode ? MODES[normaliserMode(partie.mode)]?.nom : null;
  return nettoyerNom(`${[pays, titre].filter(Boolean).join(', ')}${mode ? ` (${mode})` : ''}`) || 'Partie';
}

/** Rend un nom unique parmi ceux déjà pris : « Rigueur », « Rigueur (2) », « Rigueur (3) »… */
export function nomUnique(nom, existants) {
  const cle = (x) => x.toLocaleLowerCase('fr');
  const pris = new Set(existants.map(cle));
  if (!pris.has(cle(nom))) return nom;
  const base = nom.replace(/ \(\d+\)$/, '');
  for (let k = 2; k < 1000; k++) {
    const suffixe = ` (${k})`;
    const essai = `${couper(base, LONGUEUR_NOM - suffixe.length).trimEnd()}${suffixe}`;
    if (!pris.has(cle(essai))) return essai;
  }
  return nom;
}

/** Nom proposé pour une copie figée : « Rigueur — T2 2027 ». */
export function nomCopie(nom, trimestre) {
  const suffixe = trimestre ? ` — ${trimestre}` : ' — copie';
  return `${couper(nettoyerNom(nom) || 'Partie', LONGUEUR_NOM - suffixe.length).trimEnd()}${suffixe}`;
}

function dateValide(x) {
  if (typeof x !== 'string' || x.length > 40) return null;
  const t = Date.parse(x);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

function lireOrigine(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const origine = {
    id: idValide(o.id) ? o.id : null,
    nom: nettoyerNom(o.nom) || null,
    trimestre: typeof o.trimestre === 'string' ? o.trimestre.slice(0, 12) : null,
  };
  return origine.id || origine.nom ? origine : null;
}

/**
 * Résumé relu dans le stockage ou dans un fichier : types contrôlés, longueurs
 * bornées. L'interface et les comparaisons peuvent s'y fier.
 */
export function lireResume(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r) || !PAYS_AUTORISES.includes(r.pays)) return null;
  const texte = (x, max) => (typeof x === 'string' ? x.slice(0, max) : null);
  const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const trimestres = Array.isArray(r.series?.trimestres) ? r.series.trimestres.slice(0, 400).map((t) => String(t).slice(0, 12)) : [];
  const series = { trimestres };
  for (const ind of INDICATEURS_COMPARAISON) {
    const v = r.series?.[ind.id];
    if (Array.isArray(v)) series[ind.id] = trimestres.map((_, k) => num(v[k]));
  }
  const s = r.score && typeof r.score === 'object' ? r.score : null;
  const p = r.solidite && typeof r.solidite === 'object' ? r.solidite : null;
  return {
    version: 1,
    pays: r.pays,
    nomPays: texte(r.nomPays, 40) ?? r.pays,
    drapeau: texte(r.drapeau, 12) ?? '',
    devise: texte(r.devise, 4) ?? '€',
    role: texte(r.role, 30),
    titre: texte(r.titre, 60),
    mode: texte(r.mode, 20),
    intensite: texte(r.intensite, 20),
    horizon: num(r.horizon),
    bacASable: !!r.bacASable,
    tour: num(r.tour),
    nbTours: num(r.nbTours),
    rythme: r.rythme === 'semestre' ? 'semestre' : 'trimestre',
    trimestre: texte(r.trimestre, 12),
    dernierTrimestre: texte(r.dernierTrimestre, 12),
    termine: !!r.termine,
    issue: r.issue && typeof r.issue === 'object' ? { type: texte(r.issue.type, 30) ?? '', texte: texte(r.issue.texte, 400) ?? '' } : null,
    graineDepart: Number.isInteger(r.graineDepart) ? r.graineDepart : null,
    score: s && num(s.total) !== null ? { total: num(s.total), mention: texte(s.mention, 40), provisoire: !!s.provisoire } : null,
    solidite: p && num(p.score) !== null ? { score: num(p.score), libelle: texte(p.libelle, 40) } : null,
    reformes: Array.isArray(r.reformes)
      ? r.reformes.slice(0, 200).filter((x) => x && typeof x.id === 'string').map((x) => ({
        id: x.id.slice(0, 60), nom: texte(x.nom, 120) ?? x.id.slice(0, 60), option: texte(x.option, 120), tour: num(x.tour), trimestre: texte(x.trimestre, 12), appliquee: !!x.appliquee,
      }))
      : [],
    series,
  };
}

/** Fiche relue : null si elle est inutilisable (elle est alors ignorée). */
function lireFiche(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f) || !idValide(f.id)) return null;
  const resume = lireResume(f.resume);
  if (!resume) return null;
  return {
    id: f.id,
    nom: nettoyerNom(f.nom) || 'Partie sans nom',
    cree: dateValide(f.cree),
    modifie: dateValide(f.modifie) ?? dateValide(f.cree),
    fige: !!f.fige,
    origine: lireOrigine(f.origine),
    taille: typeof f.taille === 'number' && Number.isFinite(f.taille) ? Math.max(0, Math.round(f.taille)) : null,
    resume,
  };
}

function nouvelId() {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch { /* repli ci-dessous */ }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Message lisible pour une erreur du stockage (quota dépassé, accès refusé…). */
function erreurStockage(err) {
  if (err instanceof ErreurBibliotheque || err instanceof SauvegardeInvalide) return err;
  if (err?.name === 'QuotaExceededError' || err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err?.code === 22) {
    return new ErreurBibliotheque('Le stockage du navigateur est plein : supprimez ou téléchargez d\'anciennes parties, puis réessayez.');
  }
  return new ErreurBibliotheque('Le navigateur a refusé l\'enregistrement (stockage indisponible ou bloqué).');
}

/* --- Trois façons de ranger les parties -------------------------------------------- */

/** IndexedDB : deux magasins, « fiches » (léger) et « etats » (l'état complet en texte JSON). */
export function stockageIndexedDB(idb, { nomBase = NOM_BASE, delai = 4000 } = {}) {
  let base = null;
  const ouvrir = () => {
    if (base) return base;
    base = new Promise((resolve, reject) => {
      let fini = false;
      let minuteur = null;
      const finir = (f, v) => { if (!fini) { fini = true; clearTimeout(minuteur); f(v); } };
      minuteur = setTimeout(() => finir(reject, new ErreurBibliotheque('Le stockage du navigateur ne répond pas.')), delai);
      let req;
      try { req = idb.open(nomBase, 1); } catch (err) { finir(reject, err); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('fiches')) db.createObjectStore('fiches', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('etats')) db.createObjectStore('etats', { keyPath: 'id' });
      };
      req.onsuccess = () => {
        const db = req.result;
        if (fini) { db.close(); return; }
        // Une autre version de la base (autre onglet, mise à jour) : on la libère et on rouvrira au besoin
        db.onversionchange = () => { db.close(); base = null; };
        db.onclose = () => { base = null; };
        finir(resolve, db);
      };
      req.onerror = () => finir(reject, req.error ?? new Error('IndexedDB'));
    });
    base.catch(() => { base = null; });
    return base;
  };
  const transaction = async (magasins, mode, travail) => {
    const db = await ouvrir();
    return new Promise((resolve, reject) => {
      let t;
      try { t = db.transaction(magasins, mode); } catch (err) { reject(err); return; }
      let resultat;
      t.oncomplete = () => resolve(resultat);
      t.onabort = () => reject(t.error ?? new ErreurBibliotheque('Enregistrement interrompu.'));
      try {
        travail(t, (v) => { resultat = v; });
      } catch (err) {
        try { t.abort(); } catch { /* déjà terminée */ }
        reject(err);
      }
    });
  };
  return {
    type: 'indexeddb',
    persistant: true,
    listerFiches: () => transaction(['fiches'], 'readonly', (t, fin) => {
      const r = t.objectStore('fiches').getAll();
      r.onsuccess = () => fin(Array.isArray(r.result) ? r.result : []);
    }),
    lireEtat: (id) => transaction(['etats'], 'readonly', (t, fin) => {
      const r = t.objectStore('etats').get(id);
      r.onsuccess = () => fin(typeof r.result?.texte === 'string' ? r.result.texte : null);
    }),
    ecrire: (fiche, texte = null) => transaction(texte === null ? ['fiches'] : ['fiches', 'etats'], 'readwrite', (t) => {
      t.objectStore('fiches').put(fiche);
      if (texte !== null) t.objectStore('etats').put({ id: fiche.id, texte });
    }),
    supprimer: (id) => transaction(['fiches', 'etats'], 'readwrite', (t) => {
      t.objectStore('fiches').delete(id);
      t.objectStore('etats').delete(id);
    }),
  };
}

/** Stockage local (localStorage) : un index des fiches et une clé par état. */
export function stockageLocal(ls) {
  const lireIndex = () => {
    try {
      const v = JSON.parse(ls.getItem(CLE_INDEX) || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  };
  return {
    type: 'local',
    persistant: true,
    listerFiches: async () => lireIndex(),
    lireEtat: async (id) => ls.getItem(CLE_ETAT + id),
    ecrire: async (fiche, texte = null) => {
      const ancien = texte === null ? null : ls.getItem(CLE_ETAT + fiche.id);
      try {
        if (texte !== null) ls.setItem(CLE_ETAT + fiche.id, texte);
        const index = lireIndex().filter((f) => f?.id !== fiche.id);
        index.push(fiche);
        ls.setItem(CLE_INDEX, JSON.stringify(index));
      } catch (err) {
        // Stockage plein : on remet l'état précédent pour ne rien laisser à moitié écrit
        try {
          if (texte !== null) {
            if (ancien === null) ls.removeItem(CLE_ETAT + fiche.id);
            else ls.setItem(CLE_ETAT + fiche.id, ancien);
          }
        } catch { /* rien de plus à faire */ }
        throw err;
      }
    },
    supprimer: async (id) => {
      ls.setItem(CLE_INDEX, JSON.stringify(lireIndex().filter((f) => f?.id !== id)));
      ls.removeItem(CLE_ETAT + id);
    },
  };
}

/** Mémoire de la page : dernier recours, perdue à la fermeture de l'onglet. */
export function stockageMemoire() {
  const fiches = new Map();
  const etats = new Map();
  return {
    type: 'memoire',
    persistant: false,
    listerFiches: async () => [...fiches.values()].map((f) => structuredClone(f)),
    lireEtat: async (id) => etats.get(id) ?? null,
    ecrire: async (fiche, texte = null) => {
      fiches.set(fiche.id, structuredClone(fiche));
      if (texte !== null) etats.set(fiche.id, texte);
    },
    supprimer: async (id) => { fiches.delete(id); etats.delete(id); },
  };
}

function globalSur(nom) {
  try { return globalThis[nom] ?? null; } catch { return null; } // accès refusé dans certains cadres intégrés
}

/** Choisit le meilleur stockage disponible : IndexedDB, puis stockage local, puis mémoire. */
export async function ouvrirStockage({ indexedDB = globalSur('indexedDB'), localStorage = globalSur('localStorage'), delai = 4000 } = {}) {
  if (indexedDB) {
    try {
      const s = stockageIndexedDB(indexedDB, { delai });
      await s.listerFiches();
      return s;
    } catch { /* repli sur le stockage local */ }
  }
  if (localStorage) {
    try {
      const essai = `${CLE_INDEX}:essai`;
      localStorage.setItem(essai, '1');
      localStorage.removeItem(essai);
      return stockageLocal(localStorage);
    } catch { /* repli sur la mémoire */ }
  }
  return stockageMemoire();
}

/* --- La bibliothèque ------------------------------------------------------------------ */

/**
 * Ouvre « Mes parties ».
 * @param {object} options { stockage (sinon le meilleur disponible), maintenant (horloge, pour les tests) }
 */
export async function ouvrirBibliotheque({ stockage = null, maintenant = () => new Date() } = {}) {
  const s = stockage ?? await ouvrirStockage();
  // Les écritures passent l'une après l'autre : deux enregistrements rapprochés ne se marchent pas dessus
  let file = Promise.resolve();
  const enFile = (travail) => {
    const p = file.then(travail);
    file = p.catch(() => {});
    return p;
  };

  const fichesBrutes = async () => {
    let liste;
    try { liste = await s.listerFiches(); } catch { throw new ErreurBibliotheque('Impossible de lire vos parties enregistrées.'); }
    return liste.map(lireFiche).filter(Boolean);
  };

  const enregistrerInterne = async ({ id = null, nom = null, partie, decisions = null, fige, origine, dates = null }) => {
    if (!partie || typeof partie !== 'object' || !PAYS_AUTORISES.includes(partie.pays)) throw new ErreurBibliotheque('Aucune partie à enregistrer.');
    const fiches = await fichesBrutes();
    const existante = id ? fiches.find((f) => f.id === id) ?? null : null;
    if (!existante && fiches.length >= MAX_PARTIES) {
      throw new ErreurBibliotheque(`Vous avez déjà ${MAX_PARTIES} parties enregistrées : supprimez-en (ou téléchargez-les d'abord) pour faire de la place.`);
    }
    const voulu = nettoyerNom(nom);
    const autres = fiches.filter((f) => f.id !== existante?.id).map((f) => f.nom);
    const nomFinal = existante && !voulu ? existante.nom : nomUnique(voulu || nomParDefaut(partie), autres);
    // Le résumé a besoin du moteur, que l'accueil ne charge pas d'avance
    let resume;
    try { resume = lireResume((await import('../engine/comparaison.js')).resumerPartie(partie)); } catch { resume = null; }
    resume ??= lireResume({ pays: partie.pays, nomPays: partie.statique?.nom, tour: partie.tourJeu ?? partie.tour, nbTours: partie.nbTours, mode: partie.mode });
    const texte = texteSauvegarde(partie, decisions);
    const instant = maintenant().toISOString();
    const fiche = {
      id: existante?.id ?? (idValide(id) ? id : nouvelId()),
      nom: nomFinal,
      cree: dateValide(dates?.cree) ?? existante?.cree ?? instant,
      modifie: dateValide(dates?.modifie) ?? instant,
      fige: fige ?? existante?.fige ?? false,
      origine: origine !== undefined ? lireOrigine(origine) : existante?.origine ?? null,
      taille: texte.length,
      resume,
    };
    try { await s.ecrire(fiche, texte); } catch (err) { throw erreurStockage(err); }
    return fiche;
  };

  const charger = async (id) => {
    const fiche = (await fichesBrutes()).find((f) => f.id === id);
    let texte = null;
    try { texte = fiche ? await s.lireEtat(id) : null; } catch { /* traité ci-dessous */ }
    if (!fiche || !texte) throw new ErreurBibliotheque('Cette partie est introuvable : elle a peut-être été supprimée dans un autre onglet.');
    return { ...lireSauvegardeTexte(texte), fiche };
  };

  return {
    /** 'indexeddb', 'local' ou 'memoire' */
    type: s.type,
    persistant: s.persistant,

    /** Fiches, de la plus récemment jouée à la plus ancienne. */
    lister: async () => (await fichesBrutes()).sort((a, b) => (b.modifie ?? '').localeCompare(a.modifie ?? '')),

    /**
     * Enregistre une partie : nouvelle fiche, ou mise à jour de la fiche « id ».
     * @param {object} p { id, nom, partie, decisions, fige (copie figée), origine ({ id, nom, trimestre } de la partie copiée) }
     */
    enregistrer: (p) => enFile(() => enregistrerInterne(p)),

    renommer: (id, nom) => enFile(async () => {
      const fiches = await fichesBrutes();
      const fiche = fiches.find((f) => f.id === id);
      if (!fiche) throw new ErreurBibliotheque('Cette partie est introuvable.');
      const voulu = nettoyerNom(nom);
      if (!voulu) throw new ErreurBibliotheque('Donnez un nom à la partie.');
      const renommee = { ...fiche, nom: nomUnique(voulu, fiches.filter((f) => f.id !== id).map((f) => f.nom)) };
      try { await s.ecrire(renommee); } catch (err) { throw erreurStockage(err); }
      return renommee;
    }),

    supprimer: (id) => enFile(async () => {
      try { await s.supprimer(id); } catch (err) { throw erreurStockage(err); }
    }),

    /** Sauvegarde validée { version, date, partie, decisions } et sa fiche. */
    charger,

    /** Une partie, au format d'une sauvegarde simple (avec son nom) : lisible par « Importer une partie ». */
    exporterUne: async (id) => {
      const { partie, decisions, fiche } = await charger(id);
      return {
        texte: JSON.stringify({ version: VERSION_SAUVEGARDE, date: fiche.modifie, nom: fiche.nom, partie, decisions }),
        nomFichier: nomFichier(partie, fiche.nom),
      };
    },

    /** Plusieurs parties (toutes par défaut) dans un seul fichier. */
    exporter: async (ids = null) => {
      const fiches = (await fichesBrutes()).filter((f) => !ids || ids.includes(f.id));
      const morceaux = [];
      for (const f of fiches) {
        let texte = null;
        try { texte = await s.lireEtat(f.id); lireSauvegardeTexte(texte); } catch { continue; } // état illisible : ignoré
        morceaux.push(`{"nom":${JSON.stringify(f.nom)},"cree":${JSON.stringify(f.cree)},"modifie":${JSON.stringify(f.modifie)},"fige":${f.fige},"origine":${JSON.stringify(f.origine)},"sauvegarde":${texte}}`);
      }
      const date = maintenant().toISOString();
      return {
        texte: `{"type":"${TYPE_FICHIER}","version":1,"date":"${date}","parties":[${morceaux.join(',')}]}`,
        nomFichier: `chef-de-gouvernement-mes-parties-${date.slice(0, 10)}.json`,
        nombre: morceaux.length,
      };
    },

    /**
     * Importe un fichier : plusieurs parties (fichier « Mes parties ») ou une
     * sauvegarde simple. Chaque partie est validée ; les illisibles sont ignorées.
     * @returns {Promise<{ fiches: object[], ignorees: number }>}
     */
    importer: (texte) => enFile(async () => {
      const obj = lireJSONNonFiable(texte, TAILLE_MAX_BIBLIOTHEQUE);
      const groupe = !!obj && obj.type === TYPE_FICHIER;
      if (groupe && (obj.version !== 1 || !Array.isArray(obj.parties))) throw new SauvegardeInvalide('Fichier « Mes parties » incompatible avec cette version du jeu.');
      const entrees = groupe
        ? obj.parties.slice(0, MAX_PARTIES).map((x) => ({ nom: x?.nom, cree: x?.cree, modifie: x?.modifie, fige: !!x?.fige, origine: x?.origine, sauvegarde: x?.sauvegarde }))
        : [{ nom: obj?.nom, sauvegarde: obj }];
      const fiches = [];
      let ignorees = 0;
      for (const [k, x] of entrees.entries()) {
        let sv;
        try {
          sv = validerSauvegarde(x.sauvegarde, VERSION_SAUVEGARDE);
        } catch (err) {
          if (!groupe) throw err; // sauvegarde simple : on explique pourquoi elle est refusée
          ignorees += 1;
          continue;
        }
        try {
          // L'identifiant d'origine venait d'un autre navigateur : on ne garde que le nom et la date
          const origine = lireOrigine(x.origine);
          fiches.push(await enregistrerInterne({ nom: x.nom, partie: sv.partie, decisions: sv.decisions ?? null, fige: !!x.fige, origine: origine ? { ...origine, id: null } : null, dates: { cree: x.cree, modifie: x.modifie } }));
        } catch (err) {
          if (!fiches.length) throw err;
          ignorees += entrees.length - k; // plus de place : le reste n'est pas importé
          break;
        }
      }
      if (!fiches.length) throw new ErreurBibliotheque('Aucune partie lisible dans ce fichier.');
      return { fiches, ignorees };
    }),
  };
}

/** Demande au navigateur de ne pas effacer ces données en cas de manque de place (sans effet ailleurs). */
export async function demanderConservation() {
  try {
    const st = globalThis.navigator?.storage;
    if (!st?.persist) return false;
    if (await st.persisted?.()) return true;
    return await st.persist();
  } catch {
    return false;
  }
}
