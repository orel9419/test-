import { afterEach, describe, expect, it, vi } from 'vitest';
import { serveurDEssai } from '../aides/serveur.js';
import { definirPlateforme } from '../../src/plateforme/configuration.js';
import {
  CLE_MESURE, CLE_REFUS, appareil, compter, demarrerMesure, envoyerMesures, mesureRefusee, nouvelleVisite, provenance, refuserMesure, rubrique,
} from '../../src/plateforme/mesure.js';
import { MESURES, SOURCES_CONNUES, mesureValide } from '../../src/plateforme/evenements.js';
import { DETAILS_PAR_JOUR } from '../../serveur/mesure.mjs';
import { jourParis } from '../../serveur/outils.mjs';

/** Fenêtre de navigateur réduite à ce que la mesure utilise. */
function fenetre({ stockage = {}, navigateur = {}, chemin = '/jouer/', recherche = '', referent = '', largeur = 1200 } = {}) {
  const s = new Map(Object.entries(stockage));
  const envois = [];
  return {
    envois, s, innerWidth: largeur,
    localStorage: { getItem: (k) => s.get(k) ?? null, setItem: (k, v) => s.set(k, String(v)), removeItem: (k) => s.delete(k) },
    navigator: { sendBeacon: (url, corps) => { envois.push([url, corps]); return true; }, ...navigateur },
    location: { pathname: chemin, search: recherche, hostname: 'jeu.exemple' },
    document: { referrer: referent, visibilityState: 'visible', addEventListener: () => {} },
    addEventListener: () => {}, setTimeout: () => 1, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {},
    matchMedia: () => ({ matches: true }),
  };
}
const contenuDe = async (f) => (await Promise.all(f.envois.map(([, b]) => b.text()))).flatMap((t) => JSON.parse(t).e);
afterEach(() => definirPlateforme(null));

describe('mesure d\'audience, côté navigateur', () => {
  it('n\'envoie rien sans service, en cas d\'opposition ou de signal du navigateur', () => {
    const cas = [
      [{}, fenetre()],
      [{ api: '/api/', mesure: true }, fenetre({ stockage: { [CLE_REFUS]: '1' } })],
      [{ api: '/api/', mesure: true }, fenetre({ navigateur: { globalPrivacyControl: true } })],
      [{ api: '/api/', mesure: true }, fenetre({ navigateur: { doNotTrack: '1' } })],
      [{ api: '/api/', mesure: true }, fenetre({ navigateur: { webdriver: true } })],
    ];
    for (const [p, f] of cas) {
      definirPlateforme(p);
      demarrerMesure(f);
      envoyerMesures(f);
      expect(f.envois).toHaveLength(0);
      expect(f.s.has(CLE_MESURE)).toBe(false);
    }
  });

  it('compte une visite sans identifiant : seule la date du jour reste sur l\'appareil', async () => {
    definirPlateforme({ api: '/api/', mesure: true });
    const f = fenetre({ referent: 'https://www.google.fr/' });
    demarrerMesure(f);
    envoyerMesures(f);
    const envoye = await contenuDe(f);
    expect(envoye).toEqual(expect.arrayContaining([['page', 'jouer'], ['visite', 'jouer'], ['source', 'google'], ['visiteur', 'jour'], ['visiteur', 'mois'], ['visiteur', 'nouveau'], ['appareil', 'ordinateur']].map((x) => (x[0] === 'appareil' ? ['appareil', 'tablette'] : x))));
    for (const [m, d] of envoye) expect(mesureValide(m, d), `${m} ${d}`).toBe(true);
    expect([...f.s.keys()]).toEqual([CLE_MESURE]);
    expect(f.s.get(CLE_MESURE)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('distingue le visiteur du jour, du mois et le nouveau', () => {
    const quand = new Date(2026, 11, 25, 12);
    const noms = (vu) => nouvelleVisite(fenetre({ stockage: vu ? { [CLE_MESURE]: vu } : {} }), quand).map(([, d]) => d);
    expect(noms(null)).toEqual(['jour', 'mois', 'nouveau']);
    expect(noms('2026-12-25')).toEqual([]);
    expect(noms('2026-12-03')).toEqual(['jour']);
    expect(noms('2026-11-30')).toEqual(['jour', 'mois']);
    expect(noms('2025-01-01')).toEqual(['jour', 'mois', 'nouveau']);
    expect(noms('n\'importe quoi')).toEqual(['jour', 'mois', 'nouveau']);
  });

  it('range les provenances par catégorie', () => {
    const p = (r, q = '') => provenance(r, q, 'jeu.exemple');
    expect(p('')).toEqual(['source', 'direct']);
    expect(p('https://jeu.exemple/guides/')).toBeNull();
    expect(p('https://www.google.co.uk/search?q=x')).toEqual(['source', 'google']);
    expect(p('https://gemini.google.com/app')).toEqual(['source', 'assistant']);
    expect(p('https://t.co/abc')).toEqual(['source', 'x']);
    expect(p('https://www.lyceehugo.fr/page?eleve=dupont')).toEqual(['site', 'lyceehugo.fr']);
    expect(p('https://exemple.fr', '?utm_source=Vidéo-Été<script>')).toEqual(['campagne', 'vido-tscript']);
    expect(p('https://notgoogle.com.pirate.exemple')).toEqual(['site', 'notgoogle.com.pirate.exemple']);
  });

  it('classe les pages et les appareils', () => {
    expect(['/', '/index.html', '/jouer/', '/guides/glossaire/', '/reformes/dette/index.html', '/confidentialite/', '/sous-dossier/jouer/'].map(rubrique))
      .toEqual(['accueil', 'accueil', 'jouer', 'guides', 'reformes', 'informations', 'jouer']);
    expect([appareil(fenetre({ largeur: 390 })), appareil(fenetre({ largeur: 1024 })), appareil(fenetre({ largeur: 1900 }))]).toEqual(['telephone', 'tablette', 'ordinateur']);
  });

  it('l\'opposition efface la date retenue et ce qui attendait', () => {
    definirPlateforme({ api: '/api/', mesure: true });
    const f = fenetre({ stockage: { [CLE_MESURE]: '2026-12-25' } });
    compter('partie', 'commencee', f);
    refuserMesure(true, f);
    envoyerMesures(f);
    expect(f.envois).toHaveLength(0);
    expect(f.s.has(CLE_MESURE)).toBe(false);
    expect(mesureRefusee(f)).toBe(true);
    refuserMesure(false, f);
    expect(mesureRefusee(f)).toBe(false);
  });

  it('chaque source connue a sa règle, et chaque détail fixe est une chaîne', () => {
    for (const d of Object.values(MESURES)) if (Array.isArray(d)) for (const x of d) expect(typeof x).toBe('string');
    expect(new Set(SOURCES_CONNUES).size).toBe(SOURCES_CONNUES.length);
  });
});

describe('mesure d\'audience, côté serveur', () => {
  const lire = (s) => Object.fromEntries(s.base.lignes('SELECT mesure || \':\' || detail AS cle, valeur FROM compteurs').map((l) => [l.cle, l.valeur]));

  it('additionne, ajoute le pays et le navigateur, et n\'enregistre aucune adresse', async () => {
    const s = serveurDEssai();
    for (let i = 0; i < 3; i++) expect((await s.demander('POST', '/api/mesure', { e: [['visite', 'accueil'], ['page', 'accueil'], ['page', 'guides']] }, { 'CF-IPCountry': 'FR' })).status).toBe(204);
    await s.finir();
    expect(lire(s)).toMatchObject({ 'visite:accueil': 3, 'page:accueil': 3, 'page:guides': 3, 'pays:FR': 3, 'navigateur:chrome': 3 });
    expect(JSON.stringify(s.base.lignes('SELECT * FROM compteurs'))).not.toContain('192.0.2');
    expect(s.base.lignes('SELECT DISTINCT jour FROM compteurs')).toEqual([{ jour: jourParis() }]);
  });

  it('groupe les écritures : trois envois rapprochés, une seule écriture par compteur', async () => {
    const s = serveurDEssai();
    const lots = vi.spyOn(s.base, 'batch');
    await Promise.all([1, 2, 3].map(() => s.demander('POST', '/api/mesure', { e: [['page', 'accueil']] })));
    await s.finir();
    expect(lots).toHaveBeenCalledTimes(1);
    expect(lire(s)['page:accueil']).toBe(3);
    expect(lire(s)['interne:ecritures']).toBe(2);
  });

  it('ignore les robots, les inconnus et ce qui n\'est pas dans la liste', async () => {
    const s = serveurDEssai();
    await s.demander('POST', '/api/mesure', { e: [['page', 'accueil']] }, { 'User-Agent': 'Googlebot/2.1' });
    await s.demander('POST', '/api/mesure', { e: [['page', 'accueil']] }, { 'Sec-GPC': '1' });
    await s.demander('POST', '/api/mesure', { e: [['page', 'admin'], ['toString', 'x'], ['__proto__', 'x'], ['page', 5], 'page', null, ['interne', 'ecritures']] });
    await s.finir();
    expect(s.base.lignes('SELECT * FROM compteurs')).toHaveLength(0);
    expect((await s.demander('POST', '/api/mesure', 'pas du json')).status).toBe(400);
    expect((await s.demander('POST', '/api/mesure', { e: Array(41).fill(['page', 'accueil']) })).status).toBe(400);
    expect((await s.demander('POST', '/api/mesure', { e: [] }, { Origin: 'https://ailleurs.exemple' })).status).toBe(403);
  });

  it('regroupe les détails libres au-delà d\'un plafond quotidien', async () => {
    const s = serveurDEssai();
    const sites = Array.from({ length: DETAILS_PAR_JOUR + 60 }, (_, i) => ['site', `site${i}.exemple`]);
    while (sites.length) await s.demander('POST', '/api/mesure', { e: sites.splice(0, 40) });
    await s.finir();
    await s.demander('POST', '/api/mesure', { e: [['site', 'site3.exemple'], ['site', 'dernier.exemple']] });
    await s.finir();
    expect(s.base.lignes('SELECT COUNT(*) AS n FROM compteurs WHERE mesure = \'site\'')[0].n).toBe(DETAILS_PAR_JOUR + 1);
    expect(lire(s)['site:site3.exemple']).toBe(2);
    expect(lire(s)['site:autres']).toBe(61);
  });

  it('s\'arrête au plafond d\'écritures pour laisser la place aux sauvegardes', async () => {
    const s = serveurDEssai({ ECRITURES_PAR_JOUR: '3' });
    for (let i = 0; i < 4; i++) { await s.demander('POST', '/api/mesure', { e: [['page', 'accueil'], ['page', 'guides']] }); await s.finir(); }
    expect(lire(s)['page:accueil']).toBe(1);
  });
});
