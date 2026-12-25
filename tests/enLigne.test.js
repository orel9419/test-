/** Suivi de la sauvegarde en ligne côté jeu : envois groupés, réseau coupé, deux appareils, deux onglets. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLE_CARNET, codeDuLien, creerEnLigne, lienDuCode, lireCarnet, noterCode } from '../src/ui/enLigne.js';
import { ErreurEnLigne } from '../src/plateforme/sauvegardeEnLigne.js';
import { creerPartie } from '../src/engine/index.js';
import { PAYS, contexte } from '../src/ui/donnees.js';

const CODE = 'ABCD-EFGH-JKMN-PQRS';
const AUTRE = 'ZZZZ-YYYY-XXXX-WWWW';
const entree = (o = {}) => ({ code: CODE, version: 3, misAJour: '2026-12-25T10:00:00.000Z', nom: 'Rigueur', tour: 5, ficheId: null, enAttente: false, ...o });
const partie = (tour = 5) => ({ ...creerPartie({ pays: 'france', donnees: PAYS.france.donnees, contexte, mode: 'facile', graine: 7, rythme: 'semestre' }), tour: tour * 2 - 1, tourJeu: tour });

/** Serveur simulé : une version par code, et des pannes à la demande. */
function monter({ codes = [entree()], courant = CODE, serveur = { [CODE]: 3 } } = {}) {
  const stockage = new Map([[CLE_CARNET, JSON.stringify({ courant, codes })]]);
  const enLigne = { ...serveur };
  const contenu = {}; // ce qui a vraiment été envoyé ; à défaut, une partie avancée ailleurs
  const envois = [];
  const etat = { panne: null, reponsePerdue: false };
  const verifier = (code) => { if (etat.panne) throw new ErreurEnLigne(etat.panne); if (!(code in enLigne)) throw new ErreurEnLigne('absente'); };
  const api = {
    creerSauvegarde: async (texte) => { if (etat.panne) throw new ErreurEnLigne(etat.panne); envois.push(['creer', texte]); enLigne[AUTRE] = 1; return { code: AUTRE, version: 1, misAJour: '2026-12-25T11:00:00.000Z' }; },
    mettreAJour: async (code, version, texte, { forcer = false } = {}) => {
      envois.push([forcer ? 'forcer' : version, JSON.parse(texte).partie.tour]);
      verifier(code);
      if (!forcer && version !== enLigne[code]) throw new ErreurEnLigne('conflit');
      enLigne[code] += 1;
      contenu[code] = texte;
      if (etat.reponsePerdue) throw new ErreurEnLigne('reseau');
      return { code, version: enLigne[code], misAJour: '2026-12-25T12:00:00.000Z' };
    },
    etatEnLigne: async (code) => { verifier(code); return { version: enLigne[code] }; },
    recuperer: async (code) => { verifier(code); return { code, texte: contenu[code] ?? JSON.stringify({ version: 1, nom: 'Relance', partie: partie(9), decisions: {} }), version: enLigne[code], misAJour: '2026-12-25T12:00:00.000Z' }; },
    supprimerEnLigne: async (code) => { verifier(code); delete enLigne[code]; },
  };
  const g = creerEnLigne({ api, lire: (c) => stockage.get(c) ?? null, ecrire: (c, v) => stockage.set(c, v), disponible: true });
  return { ...g, a: g.actions, api, enLigne, contenu, envois, etat, stockage, carnet: () => lireCarnet((c) => stockage.get(c)) };
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('Carnet des codes', () => {
  it('ignore ce qui est abîmé ou inventé dans le stockage du navigateur', () => {
    expect(lireCarnet(() => '{pas du json')).toEqual({ courant: null, codes: [] });
    expect(lireCarnet(() => null)).toEqual({ courant: null, codes: [] });
    const c = lireCarnet(() => JSON.stringify({ courant: 'AAAA', codes: [null, { code: 'court' }, entree({ version: 0 }), entree({ nom: '<b>x</b>\u0007', ficheId: '../../x', tour: 'deux', misAJour: 'jamais' })] }));
    expect(c.courant).toBe(null);
    expect(c.codes).toEqual([entree({ nom: 'b x /b', ficheId: null, tour: null, misAJour: null })]);
  });

  it('garde soixante codes au plus, sans jamais oublier celui de la partie en cours', () => {
    const signes = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let c = { courant: CODE, codes: [entree()] };
    for (let i = 0; i < 80; i++) c = noterCode(c, entree({ code: `ZZZZ-ZZZZ-ZZZZ-ZZ${signes[i >> 5]}${signes[i & 31]}` }));
    expect(c.codes).toHaveLength(60);
    expect(c.codes.some((e) => e.code === CODE)).toBe(true);
  });

  it('le lien porte le code après « # », que le navigateur n\'envoie à aucun serveur', () => {
    const lien = lienDuCode('https://jeu.exemple/jouer/', CODE);
    expect(new URL(lien).hash).toBe(`#partie=${CODE}`);
    expect(codeDuLien(new URL(lien).hash)).toBe(CODE);
    expect(codeDuLien('#autre')).toBe(null);
    expect(codeDuLien('#partie=<script>')).toBe(null);
  });
});

describe('Envoi après chaque tour', () => {
  it('attend la fin de l\'affichage, puis groupe les tours joués vite', async () => {
    const m = monter();
    m.a.suivre(partie(6), {}, 'Rigueur');
    expect(m.carnet().codes[0].enAttente).toBe(true); // noté tout de suite : même si la page se ferme, on saura
    expect(m.envois).toEqual([]);
    await vi.advanceTimersByTimeAsync(1600);
    expect(m.envois).toEqual([[3, 11]]);
    expect(m.carnet().codes[0]).toMatchObject({ version: 4, tour: 6, enAttente: false });
    // Trois tours en quelques secondes : un seul envoi, avec le dernier état
    for (const t of [7, 8, 9]) { m.a.suivre(partie(t), {}); await vi.advanceTimersByTimeAsync(2000); }
    expect(m.envois).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(m.envois).toEqual([[3, 11], [4, 17]]);
    expect(m.vue()).toMatchObject({ etat: 'a-jour', entree: { version: 5, tour: 9, enAttente: false } });
  });

  it('page qui se cache ou réseau revenu : ce qui attend part sans délai', async () => {
    const m = monter();
    m.a.suivre(partie(6), {});
    await m.a.vider();
    expect(m.envois).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(m.envois).toHaveLength(1);
  });

  it('réseau coupé : la partie continue, l\'envoi réessaie et rien n\'est perdu', async () => {
    const m = monter();
    m.etat.panne = 'reseau';
    m.a.suivre(partie(6), {});
    await vi.advanceTimersByTimeAsync(1600);
    expect(m.vue().etat).toBe('attente');
    expect(m.vue().entree.enAttente).toBe(true);
    m.a.suivre(partie(7), {});
    m.etat.panne = null;
    await vi.advanceTimersByTimeAsync(61_000);
    expect(m.vue()).toMatchObject({ etat: 'a-jour', entree: { version: 4, tour: 7, enAttente: false } });
  });

  it('une partie sans code, ou un site sans service en ligne, n\'envoie rien', async () => {
    const m = monter({ courant: null });
    m.a.suivre(partie(6), {});
    await vi.advanceTimersByTimeAsync(60_000);
    expect(m.envois).toEqual([]);
  });

  it('changer de partie envoie d\'abord ce qui attendait pour la précédente', async () => {
    const m = monter();
    m.a.suivre(partie(6), {});
    m.a.attacher(null);
    await vi.advanceTimersByTimeAsync(10);
    expect(m.envois).toHaveLength(1);
    expect(m.vue()).toMatchObject({ courant: null, etat: 'a-jour' });
    expect(m.carnet().codes[0]).toMatchObject({ version: 4, enAttente: false });
  });
});

describe('Deux appareils', () => {
  it('avancée des deux côtés : l\'envoi s\'arrête jusqu\'au choix du joueur', async () => {
    const m = monter({ serveur: { [CODE]: 5 } });
    m.a.suivre(partie(6), {});
    await vi.advanceTimersByTimeAsync(1600);
    expect(m.vue().etat).toBe('conflit');
    m.a.suivre(partie(7), {});
    await vi.advanceTimersByTimeAsync(120_000);
    expect(m.envois).toHaveLength(1); // plus rien ne part, rien n'est écrasé
    expect(m.enLigne[CODE]).toBe(5);
    await m.a.remplacer(partie(7), {}, null);
    expect(m.envois.at(-1)).toEqual(['forcer', 13]);
    expect(m.vue()).toMatchObject({ etat: 'a-jour', entree: { version: 6, tour: 7, enAttente: false } });
    m.a.suivre(partie(8), {});
    await vi.advanceTimersByTimeAsync(20_000);
    expect(m.vue().entree.version).toBe(7);
  });

  it('au retour sur la partie, sait s\'il y a quelque chose à perdre', async () => {
    expect(await monter().a.comparer()).toBe('a-jour');
    expect(await monter({ serveur: { [CODE]: 5 } }).a.comparer()).toBe('devant');
    const conflit = monter({ serveur: { [CODE]: 5 }, codes: [entree({ enAttente: true })] });
    expect(await conflit.a.comparer()).toBe('conflit');
    expect(conflit.vue().etat).toBe('conflit');
    const coupe = monter();
    coupe.etat.panne = 'reseau';
    expect(await coupe.a.comparer()).toBe('inconnu');
    const effacee = monter({ serveur: {} });
    expect(await effacee.a.comparer()).toBe('absente');
    expect(effacee.vue()).toMatchObject({ courant: null, codes: [], etat: 'absente' });
  });

  it('adopter la version en ligne remet tout d\'accord', async () => {
    const m = monter({ serveur: { [CODE]: 5 }, codes: [entree({ enAttente: true })] });
    await m.a.comparer();
    const v = await m.a.lire(CODE);
    expect(v).toMatchObject({ code: CODE, version: 5, nom: 'Relance', sauvegarde: { partie: { pays: 'france' } } });
    m.a.adopter(v);
    expect(m.vue()).toMatchObject({ etat: 'a-jour', courant: CODE, entree: { version: 5, tour: 9, nom: 'Relance', enAttente: false } });
  });

  it('copie effacée depuis l\'autre appareil : la partie d\'ici n\'a plus de code, et continue', async () => {
    const m = monter({ serveur: {} });
    m.a.suivre(partie(6), {});
    await vi.advanceTimersByTimeAsync(1600);
    expect(m.vue()).toMatchObject({ etat: 'absente', courant: null, codes: [] });
  });

  it('effacer d\'ici : le code disparaît du carnet ; un envoi en route ne le ressuscite pas', async () => {
    const m = monter();
    m.a.suivre(partie(6), {});
    await m.a.supprimer(CODE);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(m.vue()).toMatchObject({ etat: 'a-jour', courant: null, codes: [] });
    expect(m.enLigne[CODE]).toBeUndefined();
  });

  it('une sauvegarde piégée est refusée avant d\'atteindre le moteur', async () => {
    const m = monter();
    const api = { ...m, recuperer: async (code) => ({ code, texte: '{"version":1,"partie":{"pays":"atlantide"}}', version: 1, misAJour: '' }) };
    const g = creerEnLigne({ api, lire: () => null, ecrire: () => {}, disponible: true });
    await expect(g.actions.lire(CODE)).rejects.toMatchObject({ genre: 'illisible' });
  });
});

describe('Envoi arrivé, réponse perdue', () => {
  it('le tour suivant part de la bonne version, sans annoncer de conflit', async () => {
    const m = monter();
    m.etat.reponsePerdue = true; // le serveur a rangé le tour 6, l'appareil n'en sait rien
    m.a.suivre(partie(6), {});
    await vi.advanceTimersByTimeAsync(1600);
    expect([m.enLigne[CODE], m.carnet().codes[0].version, m.vue().etat]).toEqual([4, 3, 'attente']);
    m.etat.reponsePerdue = false;
    m.a.suivre(partie(7), {}); // un tour de plus joué entre-temps
    await vi.advanceTimersByTimeAsync(61_000);
    expect(m.vue().etat).toBe('a-jour');
    expect(m.carnet().codes[0]).toMatchObject({ version: 5, tour: 7, enAttente: false });
  });

  it('même tour joué à l\'identique sur l\'autre appareil : ni conflit, ni envoi inutile', async () => {
    const m = monter();
    const autre = monter();
    m.a.suivre(partie(6), {});
    await vi.advanceTimersByTimeAsync(1600);
    // Le second appareil part de la même version 3, et joue le même tour
    Object.assign(autre.enLigne, m.enLigne);
    Object.assign(autre.contenu, m.contenu);
    autre.a.suivre(partie(6), {});
    await vi.advanceTimersByTimeAsync(1600);
    expect(autre.vue().etat).toBe('a-jour');
    expect(autre.enLigne[CODE]).toBe(4);
    expect(autre.carnet().codes[0]).toMatchObject({ version: 4, tour: 6, enAttente: false });
  });

  it('page fermée juste après le tour : au retour, la version en ligne est reconnue', async () => {
    const m = monter({ codes: [entree({ enAttente: true, version: 3 })], serveur: { [CODE]: 3 } });
    m.a.suivre(partie(6), { imaginaire: 1 });
    m.etat.reponsePerdue = true;
    await m.a.vider();
    m.etat.reponsePerdue = false;
    const retour = creerEnLigne({ api: m.api, lire: (c) => m.stockage.get(c) ?? null, ecrire: (c, v) => m.stockage.set(c, v), disponible: true });
    expect(await retour.actions.comparer(partie(6))).toBe('a-jour');
    expect(m.carnet().codes[0]).toMatchObject({ version: 4, tour: 6, enAttente: false });
    // Une partie différente au même tour reste un vrai conflit
    m.enLigne[CODE] = 9;
    m.a.noter({ code: CODE, enAttente: true });
    const autre = creerEnLigne({ api: m.api, lire: (c) => m.stockage.get(c) ?? null, ecrire: (c, v) => m.stockage.set(c, v), disponible: true });
    autre.actions.noter({ code: CODE, enAttente: true });
    expect(await autre.actions.comparer({ ...partie(6), graine: 8 })).toBe('conflit');
  });
});

describe('Deux onglets du même navigateur', () => {
  it('reprend les codes de l\'autre onglet, sans croire sa propre partie à jour', () => {
    const m = monter();
    m.stockage.set(CLE_CARNET, JSON.stringify({ courant: AUTRE, codes: [entree({ code: AUTRE, version: 1 }), entree({ version: 9 })] }));
    m.a.relire();
    expect(m.vue().courant).toBe(CODE);
    expect(m.vue().codes.map((e) => [e.code, e.version])).toEqual([[CODE, 3], [AUTRE, 1]]);
  });
});

describe('Création et fiches de « Mes parties »', () => {
  it('le code suit la fiche, son nom, et la partie suivante n\'en hérite pas', async () => {
    const m = monter({ codes: [], courant: null });
    const code = await m.a.creer(partie(2), {}, { nom: 'Relance', ficheId: 'fiche-0001' });
    expect(code).toBe(AUTRE);
    expect(m.vue()).toMatchObject({ courant: AUTRE, entree: { nom: 'Relance', tour: 2, version: 1 } });
    expect(m.a.codeDeFiche('fiche-0001')).toBe(AUTRE);
    m.a.noter({ code: AUTRE, nom: 'Relance verte' });
    expect(m.a.entreeDe(AUTRE).nom).toBe('Relance verte');
    m.a.attacher(null);
    expect(m.vue().courant).toBe(null);
    expect(m.a.codeDeFiche('fiche-0001')).toBe(AUTRE);
  });

  it('serveur complet : l\'erreur est dite, rien n\'est noté', async () => {
    const m = monter({ codes: [], courant: null });
    m.etat.panne = 'complet';
    await expect(m.a.creer(partie(2), {})).rejects.toMatchObject({ genre: 'complet', message: expect.stringContaining('complet') });
    expect(m.vue()).toMatchObject({ courant: null, codes: [] });
  });
});
