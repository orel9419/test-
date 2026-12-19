/**
 * « Mes parties » : parties enregistrées sous un nom (IndexedDB, à défaut le
 * stockage local, à défaut la mémoire), reprises, renommées, supprimées,
 * exportées et importées. Chaque état relu est validé comme une sauvegarde
 * importée.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import {
  ouvrirBibliotheque, ouvrirStockage, stockageMemoire, stockageLocal, stockageIndexedDB,
  nettoyerNom, nomParDefaut, nomUnique, nomCopie, lireResume, ErreurBibliotheque, MAX_PARTIES, TYPE_FICHIER,
} from '../src/ui/bibliotheque.js';
import { lienValide, nomFichier, texteSauvegarde } from '../src/ui/sauvegarde.js';
import { SauvegardeInvalide } from '../src/ui/securite.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (pays = 'france', graine = 7, mode = 'facile') => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine, mode, calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false };
/** Horloge réglable : chaque appel avance d'une minute. */
const horloge = (depart = '2026-12-19T10:00:00Z') => { let t = Date.parse(depart); return () => new Date((t += 60_000)); };

/** Faux stockage local, avec une capacité (en caractères) pour simuler un stockage plein. */
function fauxLocalStorage(capacite = Infinity) {
  const m = new Map();
  const taille = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      const ancien = m.get(k);
      m.set(k, String(v));
      if (taille() > capacite) {
        if (ancien === undefined) m.delete(k); else m.set(k, ancien);
        throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
      }
    },
    removeItem: (k) => m.delete(k),
  };
}

/** IndexedDB réduite à ce que le jeu utilise (ouverture, transactions, getAll, get, put, delete). */
function fauxIndexedDB() {
  const magasins = new Map();
  const db = {
    objectStoreNames: { contains: (n) => magasins.has(n) },
    createObjectStore: (n) => magasins.set(n, new Map()),
    close() {},
    transaction(noms, mode) {
      const t = { error: null, oncomplete: null, onabort: null };
      let enCours = 0;
      let fini = false;
      const terminer = () => setTimeout(() => { if (!fini && enCours === 0) { fini = true; t.oncomplete?.(); } });
      const requete = (f) => {
        const r = { result: undefined, onsuccess: null };
        enCours += 1;
        setTimeout(() => { r.result = f(); enCours -= 1; r.onsuccess?.(); terminer(); });
        return r;
      };
      t.objectStore = (n) => {
        if (!noms.includes(n)) throw new Error(`magasin ${n} hors de la transaction`);
        const m = magasins.get(n);
        const ecriture = (f) => { if (mode !== 'readwrite') throw new Error('lecture seule'); return requete(f); };
        return {
          getAll: () => requete(() => [...m.values()].map((v) => structuredClone(v))),
          get: (k) => requete(() => structuredClone(m.get(k))),
          put: (v) => ecriture(() => { m.set(v.id, structuredClone(v)); }),
          delete: (k) => ecriture(() => { m.delete(k); }),
        };
      };
      t.abort = () => { fini = true; t.onabort?.(); };
      terminer();
      return t;
    },
  };
  return {
    magasins,
    open: () => {
      const req = { result: db };
      setTimeout(() => { if (!magasins.size) req.onupgradeneeded?.(); req.onsuccess?.(); });
      return req;
    },
  };
}

const memoire = () => ouvrirBibliotheque({ stockage: stockageMemoire(), maintenant: horloge() });

describe('Noms des parties', () => {
  it('nettoie le nom saisi : caractères de contrôle, chevrons, espaces, 60 caractères', () => {
    expect(nettoyerNom('  Rigueur\n\t2027  ')).toBe('Rigueur 2027');
    expect(nettoyerNom('<script>alert(1)</script>')).toBe('script alert(1) /script');
    expect(nettoyerNom('x'.repeat(80))).toHaveLength(60);
    expect(nettoyerNom(`${'é'.repeat(59)}🇫🇷x`)).toBe(`${'é'.repeat(59)}🇫🇷`); // un drapeau compte pour un caractère…
    expect(nettoyerNom(`${'é'.repeat(60)}🇫🇷`)).toBe('é'.repeat(60)); // … et n'est jamais coupé en deux
    expect(nettoyerNom(42)).toBe('');
  });

  it('propose un nom par défaut et évite les doublons', () => {
    expect(nomParDefaut(nouvelle())).toBe('France, Premier ministre (Facile)');
    expect(nomParDefaut(nouvelle('allemagne', 7, 'expert'))).toMatch(/^Allemagne, .+ \(Expert\)$/);
    expect(nomUnique('Rigueur', ['rigueur'])).toBe('Rigueur (2)');
    expect(nomUnique('Rigueur (2)', ['Rigueur', 'Rigueur (2)'])).toBe('Rigueur (3)');
    expect(nomUnique('Relance', ['Rigueur'])).toBe('Relance');
    expect(nomUnique('y'.repeat(60), ['y'.repeat(60)])).toHaveLength(60);
    expect(nomCopie('Rigueur', 'T2 2027')).toBe('Rigueur — T2 2027');
    expect(nomCopie('z'.repeat(60), 'T2 2027')).toHaveLength(60);
  });

  it('lien vers une partie enregistrée et nom de fichier lisible', () => {
    expect(lienValide({ id: '0b6f1c1e-7a1d-4c55-9d1a-2f0b7d3e9a10', nom: ' Rigueur\n2027 ' })).toEqual({ id: '0b6f1c1e-7a1d-4c55-9d1a-2f0b7d3e9a10', nom: 'Rigueur 2027' });
    expect(lienValide({ id: '../../etc', nom: 'x' })).toBeNull();
    expect(lienValide(null)).toBeNull();
    const e = nouvelle();
    expect(nomFichier(e, 'Rigueur été 2027 !')).toBe('chef-de-gouvernement-rigueur-ete-2027-tour-1.json');
    expect(nomFichier(e)).toBe('chef-de-gouvernement-france-tour-1.json');
  });
});

describe('Enregistrer, reprendre, renommer, supprimer', () => {
  it('enregistre une partie sous un nom et la reprend à l\'identique', async () => {
    const b = await memoire();
    expect(b.type).toBe('memoire');
    expect(b.persistant).toBe(false);
    const e = jouerTour(nouvelle(), {}, SANS);
    const f = await b.enregistrer({ nom: 'Rigueur 2027', partie: e, decisions: { reformes: [] } });
    expect(f).toMatchObject({ nom: 'Rigueur 2027', fige: false, origine: null });
    expect(f.resume).toMatchObject({ pays: 'france', tour: 2, graineDepart: 7 });
    expect(f.taille).toBeGreaterThan(50_000);
    expect(JSON.stringify(f).length).toBeLessThan(6000); // la fiche reste légère
    const s = await b.charger(f.id);
    expect(s.partie.tour).toBe(2);
    expect(s.partie.historique).toHaveLength(2);
    expect(s.decisions).toEqual({ reformes: [] });
    expect(s.fiche.nom).toBe('Rigueur 2027');
  });

  it('met à jour la même fiche à chaque trimestre : nom et date de création conservés', async () => {
    const b = await memoire();
    let e = nouvelle();
    const f1 = await b.enregistrer({ nom: 'Ma partie', partie: e });
    e = jouerTour(e, {}, SANS);
    const f2 = await b.enregistrer({ id: f1.id, partie: e });
    expect(f2.id).toBe(f1.id);
    expect(f2.nom).toBe('Ma partie');
    expect(f2.cree).toBe(f1.cree);
    expect(f2.modifie > f1.modifie).toBe(true);
    expect(f2.resume.tour).toBe(2);
    expect(await b.lister()).toHaveLength(1);
  });

  it('liste de la plus récente à la plus ancienne ; noms rendus uniques', async () => {
    const b = await memoire();
    const e = nouvelle();
    const a = await b.enregistrer({ partie: e });
    const c = await b.enregistrer({ partie: e });
    expect(a.nom).toBe('France, Premier ministre (Facile)');
    expect(c.nom).toBe('France, Premier ministre (Facile) (2)');
    expect((await b.lister()).map((f) => f.id)).toEqual([c.id, a.id]);
  });

  it('renomme (nom nettoyé, unique) et refuse un nom vide', async () => {
    const b = await memoire();
    const e = nouvelle();
    const a = await b.enregistrer({ nom: 'Rigueur', partie: e });
    const c = await b.enregistrer({ nom: 'Relance', partie: e });
    expect((await b.renommer(c.id, '  rigueur ')).nom).toBe('rigueur (2)');
    expect((await b.renommer(a.id, 'Rigueur <b>2027</b>')).nom).toBe('Rigueur b 2027 /b');
    await expect(b.renommer(a.id, '   ')).rejects.toBeInstanceOf(ErreurBibliotheque);
    await expect(b.renommer('inconnue-0000', 'x')).rejects.toBeInstanceOf(ErreurBibliotheque);
    // Renommer ne change pas l'ordre : la date de dernière partie jouée reste la même
    expect((await b.lister())[0].id).toBe(c.id);
  });

  it('copie figée : marque, origine, et l\'original continue sans elle', async () => {
    const b = await memoire();
    const e = nouvelle();
    const a = await b.enregistrer({ nom: 'Rigueur', partie: e });
    const copie = await b.enregistrer({ nom: nomCopie('Rigueur', 'T4 2026'), partie: e, fige: true, origine: { id: a.id, nom: 'Rigueur', trimestre: 'T4 2026' } });
    expect(copie).toMatchObject({ nom: 'Rigueur — T4 2026', fige: true, origine: { id: a.id, nom: 'Rigueur', trimestre: 'T4 2026' } });
    const suite = await b.enregistrer({ id: a.id, partie: jouerTour(e, {}, SANS) });
    expect(suite.fige).toBe(false);
    expect((await b.charger(copie.id)).partie.tour).toBe(1);
  });

  it('supprime une partie ; une partie introuvable est signalée clairement', async () => {
    const b = await memoire();
    const a = await b.enregistrer({ nom: 'À jeter', partie: nouvelle() });
    await b.supprimer(a.id);
    expect(await b.lister()).toEqual([]);
    await expect(b.charger(a.id)).rejects.toThrow(/introuvable/);
  });

  it('un état modifié ou piégé dans le stockage est refusé à la reprise', async () => {
    const st = stockageMemoire();
    const b = await ouvrirBibliotheque({ stockage: st, maintenant: horloge() });
    const a = await b.enregistrer({ nom: 'Partie', partie: nouvelle() });
    await st.ecrire((await st.listerFiches())[0], '{"version":1,"partie":{"pays":"atlantide","tour":3}}');
    await expect(b.charger(a.id)).rejects.toBeInstanceOf(SauvegardeInvalide);
    await st.ecrire((await st.listerFiches())[0], 'pas du json');
    await expect(b.charger(a.id)).rejects.toThrow(/JSON invalide/);
  });

  it('écarte les fiches illisibles et borne les champs du résumé', async () => {
    const st = stockageMemoire();
    await st.ecrire({ id: 'x', nom: 'id trop court', resume: { pays: 'france' } }, '{}');
    await st.ecrire({ id: 'abcdefgh-1', nom: 'pays inconnu', resume: { pays: 'atlantide' } }, '{}');
    await st.ecrire({ id: 'abcdefgh-2', nom: 'Correcte', modifie: 'n\'importe quoi', resume: { pays: 'france', series: { trimestres: ['Départ'], dette: ['115', 116] }, score: { total: 'beaucoup' }, reformes: [{ id: 'r', nom: 3 }, null] } }, '{}');
    const b = await ouvrirBibliotheque({ stockage: st });
    const liste = await b.lister();
    expect(liste.map((f) => f.nom)).toEqual(['Correcte']);
    expect(liste[0].modifie).toBeNull();
    expect(liste[0].resume.series.dette).toEqual([null]);
    expect(liste[0].resume.score).toBeNull();
    expect(liste[0].resume.reformes).toEqual([{ id: 'r', nom: 'r', option: null, tour: null, trimestre: null, appliquee: false }]);
    expect(lireResume({ pays: 'france', series: { trimestres: 'Départ' } }).series).toEqual({ trimestres: [] });
  });

  it(`au plus ${MAX_PARTIES} parties : un message explique quoi faire`, async () => {
    const st = stockageMemoire();
    for (let k = 0; k < MAX_PARTIES; k++) await st.ecrire({ id: `partie-${String(k).padStart(4, '0')}`, nom: `P${k}`, resume: { pays: 'france' } }, '{}');
    const b = await ouvrirBibliotheque({ stockage: st });
    await expect(b.enregistrer({ nom: 'Une de trop', partie: nouvelle() })).rejects.toThrow(/supprimez-en/);
    // Mettre à jour une partie existante reste possible
    expect((await b.enregistrer({ id: 'partie-0000', partie: nouvelle() })).nom).toBe('P0');
  });

  it('deux enregistrements lancés ensemble ne se marchent pas dessus', async () => {
    const b = await memoire();
    const e = nouvelle();
    const [a, c] = await Promise.all([b.enregistrer({ nom: 'Même nom', partie: e }), b.enregistrer({ nom: 'Même nom', partie: e })]);
    expect([a.nom, c.nom].sort()).toEqual(['Même nom', 'Même nom (2)']);
  });
});

describe('Exporter et importer', () => {
  it('exporte toutes les parties dans un fichier et les réimporte ailleurs', async () => {
    const b = await memoire();
    const e = nouvelle();
    const a = await b.enregistrer({ nom: 'Rigueur', partie: jouerTour(e, {}, SANS) });
    await b.enregistrer({ nom: 'Rigueur — Départ', partie: e, fige: true, origine: { id: a.id, nom: 'Rigueur', trimestre: 'Départ' } });
    const x = await b.exporter();
    expect(x.nombre).toBe(2);
    expect(x.nomFichier).toMatch(/^chef-de-gouvernement-mes-parties-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(x.texte).type).toBe(TYPE_FICHIER);

    const autre = await memoire();
    const r = await autre.importer(x.texte);
    expect(r.ignorees).toBe(0);
    expect(r.fiches.map((f) => f.nom).sort()).toEqual(['Rigueur', 'Rigueur — Départ']);
    const copie = r.fiches.find((f) => f.fige);
    expect(copie.origine).toEqual({ id: null, nom: 'Rigueur', trimestre: 'Départ' }); // l'identifiant d'un autre navigateur n'a pas de sens ici
    expect(copie.cree).toBe((await b.lister()).find((f) => f.fige).cree); // dates d'origine conservées
    const reprise = await autre.charger(r.fiches.find((f) => !f.fige).id);
    expect(reprise.partie.tour).toBe(2);
  });

  it('une partie seule : fichier compatible avec « Importer une partie », nom conservé', async () => {
    const b = await memoire();
    const a = await b.enregistrer({ nom: 'Relance 2028', partie: nouvelle() });
    const x = await b.exporterUne(a.id);
    expect(x.nomFichier).toBe('chef-de-gouvernement-relance-2028-tour-1.json');
    expect(JSON.parse(x.texte)).toMatchObject({ version: 1, nom: 'Relance 2028' });
    const autre = await memoire();
    expect((await autre.importer(x.texte)).fiches[0].nom).toBe('Relance 2028');
    // Une sauvegarde d'avant (sans nom) prend le nom par défaut
    expect((await autre.importer(texteSauvegarde(nouvelle(), null))).fiches[0].nom).toBe('France, Premier ministre (Facile)');
  });

  it('ignore les parties illisibles d\'un fichier, refuse un fichier inutilisable', async () => {
    const b = await memoire();
    const valide = JSON.parse(texteSauvegarde(nouvelle(), null));
    const fichier = JSON.stringify({ type: TYPE_FICHIER, version: 1, parties: [{ nom: 'Bonne', sauvegarde: valide }, { nom: 'Abîmée', sauvegarde: { version: 1, partie: { pays: 'france' } } }] });
    const r = await b.importer(fichier);
    expect(r.fiches.map((f) => f.nom)).toEqual(['Bonne']);
    expect(r.ignorees).toBe(1);
    await expect(b.importer('{pas du json')).rejects.toBeInstanceOf(SauvegardeInvalide);
    await expect(b.importer(JSON.stringify({ type: TYPE_FICHIER, version: 2, parties: [] }))).rejects.toThrow(/incompatible/);
    await expect(b.importer(JSON.stringify({ type: TYPE_FICHIER, version: 1, parties: [{ sauvegarde: {} }] }))).rejects.toThrow(/Aucune partie lisible/);
    await expect(b.importer(JSON.stringify({ ...valide, partie: { ...valide.partie, pays: 'atlantide' } }))).rejects.toThrow(/Pays inconnu/);
  });

  it('un fichier piégé ne pollue pas les objets du jeu', async () => {
    const b = await memoire();
    const valide = texteSauvegarde(nouvelle(), null);
    const piege = `{"type":"${TYPE_FICHIER}","version":1,"__proto__":{"pollue":1},"parties":[{"nom":"Piège","sauvegarde":${valide.replace('{', '{"__proto__":{"pollue":2},')}}]}`;
    const r = await b.importer(piege);
    expect(r.fiches).toHaveLength(1);
    expect({}.pollue).toBeUndefined();
    expect(Object.prototype.pollue).toBeUndefined();
  });
});

describe('Où sont rangées les parties', () => {
  it('IndexedDB d\'abord : deux magasins, fiches et états', async () => {
    const idb = fauxIndexedDB();
    const st = await ouvrirStockage({ indexedDB: idb, localStorage: fauxLocalStorage() });
    expect(st.type).toBe('indexeddb');
    const b = await ouvrirBibliotheque({ stockage: st, maintenant: horloge() });
    const a = await b.enregistrer({ nom: 'Dans IndexedDB', partie: nouvelle() });
    expect([...idb.magasins.keys()].sort()).toEqual(['etats', 'fiches']);
    expect(idb.magasins.get('etats').get(a.id).texte.length).toBe(a.taille);
    expect((await b.renommer(a.id, 'Renommée')).nom).toBe('Renommée');
    expect((await b.charger(a.id)).fiche.nom).toBe('Renommée');
    await b.supprimer(a.id);
    expect(idb.magasins.get('etats').size).toBe(0);
    expect(await b.lister()).toEqual([]);
  });

  it('repli sur le stockage local si IndexedDB est refusée ou ne répond pas', async () => {
    const refusee = { open: () => { throw new Error('SecurityError'); } };
    expect((await ouvrirStockage({ indexedDB: refusee, localStorage: fauxLocalStorage() })).type).toBe('local');
    const muette = { open: () => ({}) };
    expect((await ouvrirStockage({ indexedDB: muette, localStorage: fauxLocalStorage(), delai: 20 })).type).toBe('local');
  });

  it('repli sur la mémoire si tout stockage est bloqué', async () => {
    const bloque = { getItem: () => null, setItem: () => { throw new Error('SecurityError'); }, removeItem: () => {} };
    expect((await ouvrirStockage({ indexedDB: null, localStorage: bloque })).type).toBe('memoire');
    expect((await ouvrirStockage({ indexedDB: null, localStorage: null })).type).toBe('memoire');
  });

  it('stockage local plein : message clair, rien d\'écrit à moitié', async () => {
    const ls = fauxLocalStorage(250_000);
    const b = await ouvrirBibliotheque({ stockage: stockageLocal(ls), maintenant: horloge() });
    const e = nouvelle();
    const a = await b.enregistrer({ nom: 'Première', partie: e });
    expect(a.taille).toBeGreaterThan(50_000);
    const cles = [...ls.m.keys()].sort();
    let erreur = null;
    try {
      for (let k = 0; k < 5; k++) await b.enregistrer({ nom: `Encore ${k}`, partie: e });
    } catch (err) { erreur = err; }
    expect(erreur).toBeInstanceOf(ErreurBibliotheque);
    expect(erreur.message).toMatch(/plein/);
    // Chaque partie listée a bien son état : aucune fiche orpheline, aucun état sans fiche
    const liste = await b.lister();
    expect(liste.length).toBeGreaterThanOrEqual(1);
    for (const f of liste) expect((await b.charger(f.id)).partie.tour).toBe(1);
    const etats = [...ls.m.keys()].filter((k) => k.includes(':etat:'));
    expect(etats).toHaveLength(liste.length);
    expect(cles.length).toBe(2); // index + un état après la première partie
  });
});
