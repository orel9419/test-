import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { serveurDEssai } from '../aides/serveur.js';
import { definirPlateforme } from '../../src/plateforme/configuration.js';
import {
  chiffrer, creerCode, creerSauvegarde, depuisBase64, enBase64, etatEnLigne, mettreAJour, normaliserCode, recuperer, sauvegardeEnLigneDisponible, supprimerEnLigne,
} from '../../src/plateforme/sauvegardeEnLigne.js';
import { CONSERVATION } from '../../serveur/sauvegardes.mjs';
import { entretenir } from '../../serveur/entretien.mjs';

const ID = 'a'.repeat(64);
const CONTENU = 'QUJD'.repeat(40);

describe('sauvegarde en ligne, de bout en bout', () => {
  let s;
  beforeEach(() => {
    s = serveurDEssai();
    definirPlateforme({ api: '/api/', sauvegarde: true });
    vi.stubGlobal('fetch', (chemin, o) => s.demander(o.method, chemin, o.body, o.headers));
  });
  afterEach(() => { vi.unstubAllGlobals(); definirPlateforme(null); });

  it('crée, relit, met à jour puis supprime une partie', async () => {
    const texte = JSON.stringify({ partie: { nom: 'Éléonore 🇫🇷', tours: Array.from({ length: 2000 }, (_, i) => i / 7) } });
    const { code, version } = await creerSauvegarde(texte);
    expect(code).toMatch(/^([2-9A-HJ-NP-Z]{4}-){3}[2-9A-HJ-NP-Z]{4}$/);
    expect(version).toBe(1);
    expect((await recuperer(code.toLowerCase().replaceAll('-', ' '))).texte).toBe(texte);
    expect(await mettreAJour(code, 1, 'suite')).toMatchObject({ version: 2 });
    expect(await recuperer(code)).toMatchObject({ texte: 'suite', version: 2 });
    expect(await etatEnLigne(code)).toMatchObject({ version: 2 });
    await supprimerEnLigne(code);
    await expect(recuperer(code)).rejects.toMatchObject({ genre: 'absente' });
  });

  it('ne livre au serveur ni le code, ni la partie', async () => {
    const { code } = await creerSauvegarde('Un secret de campagne');
    const [ligne] = s.base.lignes('SELECT * FROM sauvegardes');
    const vu = JSON.stringify(ligne) + atob(ligne.contenu);
    expect(vu).not.toContain('secret');
    expect(vu).not.toContain(code);
    expect(vu).not.toContain(code.replaceAll('-', ''));
  });

  it('refuse d\'écraser une partie plus avancée, sauf si le joueur le demande', async () => {
    const { code } = await creerSauvegarde('tour 1');
    await mettreAJour(code, 1, 'tour 2, sur le téléphone');
    await expect(mettreAJour(code, 1, 'tour 1 bis, sur l\'ordinateur')).rejects.toMatchObject({ genre: 'conflit' });
    expect((await recuperer(code)).texte).toBe('tour 2, sur le téléphone');
    expect(await mettreAJour(code, 1, 'tour 1 bis', { forcer: true })).toMatchObject({ version: 3 });
  });

  it('signale un code incomplet sans appeler le serveur, et un code inconnu', async () => {
    const appels = vi.fn();
    vi.stubGlobal('fetch', appels);
    await expect(recuperer('ABCD')).rejects.toMatchObject({ genre: 'code' });
    expect(appels).not.toHaveBeenCalled();
    vi.stubGlobal('fetch', (chemin, o) => s.demander(o.method, chemin, o.body, o.headers));
    await expect(recuperer(creerCode())).rejects.toMatchObject({ genre: 'absente' });
  });

  it('distingue un contenu abîmé d\'une panne de réseau', async () => {
    const { code } = await creerSauvegarde('partie');
    s.base.db.exec(`UPDATE sauvegardes SET contenu = '${CONTENU}'`);
    await expect(recuperer(code)).rejects.toMatchObject({ genre: 'illisible' });
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    await expect(recuperer(code)).rejects.toMatchObject({ genre: 'reseau' });
  });

  it('lit la réponse d\'un refus : le navigateur ne compte plus cet envoi comme en cours', async () => {
    const { code } = await creerSauvegarde('tour 1');
    await mettreAJour(code, 1, 'tour 2');
    let refus;
    vi.stubGlobal('fetch', async (chemin, o) => { refus = await s.demander(o.method, chemin, o.body, o.headers); return refus; });
    await expect(mettreAJour(code, 1, 'tour 1 bis')).rejects.toMatchObject({ genre: 'conflit' });
    expect(refus.status).toBe(409);
    expect(refus.bodyUsed).toBe(true);
  });

  it('quota des envois « keepalive » atteint : un envoi ordinaire prend le relais, jamais pour une création', async () => {
    const essais = [];
    vi.stubGlobal('fetch', (chemin, o) => {
      essais.push([o.method, o.keepalive]);
      return o.keepalive ? Promise.reject(new TypeError('Failed to fetch')) : s.demander(o.method, chemin, o.body, o.headers);
    });
    const { code } = await creerSauvegarde('tour 1');
    expect(await mettreAJour(code, 1, 'tour 2')).toMatchObject({ version: 2 });
    expect((await recuperer(code)).texte).toBe('tour 2');
    expect(essais).toEqual([['PUT', false], ['PUT', true], ['PUT', false], ['GET', false]]);
  });

  it('n\'existe pas hors du site', () => {
    definirPlateforme({});
    expect(sauvegardeEnLigneDisponible()).toBe(false);
  });

  it('les codes sont tous différents et se relisent malgré la mise en forme', () => {
    const codes = Array.from({ length: 300 }, () => creerCode());
    expect(new Set(codes).size).toBe(300);
    for (const c of codes) expect(normaliserCode(` ${c.toLowerCase()} `)).toBe(c);
    expect(normaliserCode('ABCD-EFGH-JKLM-NPQ0')).toBeNull();
  });

  it('le base64 rend les octets d\'origine, même en grand nombre', async () => {
    const o = Uint8Array.from({ length: 100_000 }, (_, i) => (i * 31) & 255);
    expect(depuisBase64(enBase64(o))).toEqual(o);
    const cle = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    expect((await chiffrer('x'.repeat(50_000), cle)).length).toBeLessThan(500);
  });
});

describe('sauvegardes : ce que le serveur refuse', () => {
  it('une page d\'un autre site, un contenu qui n\'est pas une sauvegarde, une version non précisée', async () => {
    const s = serveurDEssai();
    const cree = { 'X-Version': 'nouvelle' };
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { ...cree, Origin: 'https://ailleurs.exemple' })).status).toBe(403);
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { ...cree, 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403);
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, '<script>alert(1)</script>'.repeat(4), cree)).status).toBe(400);
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU)).status).toBe(428);
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, 'A'.repeat(900_000), cree)).status).toBe(413);
    expect((await s.demander('PUT', '/api/sauvegardes/trop-court', CONTENU, cree)).status).toBe(404);
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { 'X-Version': '3' })).status).toBe(404);
    expect(s.base.lignes('SELECT * FROM sauvegardes')).toHaveLength(0);
  });

  it('une seconde création avec le même identifiant', async () => {
    const s = serveurDEssai();
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { 'X-Version': 'nouvelle' })).status).toBe(201);
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { 'X-Version': 'nouvelle' })).status).toBe(412);
  });

  it('de nouvelles parties quand la base est pleine, mais pas la suite des parties existantes', async () => {
    const s = serveurDEssai();
    await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { 'X-Version': 'nouvelle' });
    s.base.tailleForcee = 430_000_000;
    expect((await s.demander('PUT', `/api/sauvegardes/${'b'.repeat(64)}`, CONTENU, { 'X-Version': 'nouvelle' })).status).toBe(507);
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { 'X-Version': '1' })).status).toBe(200);
  });

  it('plus de quatre-vingts mégaoctets de nouvelles parties par jour', async () => {
    const s = serveurDEssai();
    await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { 'X-Version': 'nouvelle' });
    s.base.db.exec('UPDATE compteurs SET valeur = 80000000 WHERE detail = \'octets-crees\'');
    expect((await s.demander('PUT', `/api/sauvegardes/${'b'.repeat(64)}`, CONTENU, { 'X-Version': 'nouvelle' })).status).toBe(507);
  });

  it('les rafales venues d\'une même adresse, sans gêner les autres', async () => {
    const s = serveurDEssai();
    let dernier;
    for (let i = 0; i < 41; i++) dernier = await s.demander('PUT', `/api/sauvegardes/${i.toString(16).padStart(64, '0')}`, CONTENU, { 'X-Version': 'nouvelle' });
    expect(dernier.status).toBe(429);
    expect(dernier.headers.get('Retry-After')).toBe('60');
    expect((await s.demander('PUT', `/api/sauvegardes/${ID}`, CONTENU, { 'X-Version': 'nouvelle', 'CF-Connecting-IP': '198.51.100.4' })).status).toBe(201);
  });
});

describe('conservation', () => {
  it('supprime ce qui n\'a pas servi depuis un an ; une simple lecture prolonge la conservation', async () => {
    const s = serveurDEssai();
    for (const c of ['a', 'b']) await s.demander('PUT', `/api/sauvegardes/${c.repeat(64)}`, CONTENU, { 'X-Version': 'nouvelle' });
    s.base.db.exec(`UPDATE sauvegardes SET utilise_le = utilise_le - ${CONSERVATION - 86_400_000}`);
    expect((await s.demander('GET', `/api/sauvegardes/${ID}`)).status).toBe(200);
    await entretenir(s.env, Date.now() + 2 * 86_400_000);
    expect((await s.demander('GET', `/api/sauvegardes/${ID}`)).status).toBe(200);
    expect((await s.demander('GET', `/api/sauvegardes/${'b'.repeat(64)}`)).status).toBe(404);
  });
});
