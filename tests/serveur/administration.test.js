import { afterEach, describe, expect, it, vi } from 'vitest';
import { serveurDEssai } from '../aides/serveur.js';
import { definirPlateforme } from '../../src/plateforme/configuration.js';
import { fichierManquant, nettoyer, oublierErreurs, preparerErreur, signalerErreur } from '../../src/plateforme/erreurs.js';
import { CONSERVATION_ERREURS, entretenir, sante } from '../../serveur/entretien.mjs';
import { ERREURS_CONSERVEES } from '../../serveur/erreurs.mjs';
import { preparerEnvoi } from '../../serveur/alertes.mjs';
import { lireRapport } from '../../serveur/revenus.mjs';
import { adresseReduite } from '../../serveur/securite.mjs';
import { decalerJour, jourParis } from '../../serveur/outils.mjs';

const CLE = 'une-cle-longue-et-aleatoire-pour-les-essais';
const JOUR = 86_400_000;
const HEURE = 3_600_000;
afterEach(() => { vi.unstubAllGlobals(); definirPlateforme(null); oublierErreurs(); });

async function connecter(s, cle = CLE) {
  const r = await s.demander('POST', '/api/admin/connexion', { cle });
  return { r, enTetes: { Cookie: (r.headers.get('Set-Cookie') ?? '').split(';')[0] } };
}

describe('rapports d\'erreur', () => {
  it('ne contiennent ni adresse, ni code, ni paramètres de page', () => {
    const t = nettoyer('Échec pour jean.dupont@exemple.fr, code ABCD-EFGH-JKLM-NPQR, à https://jeu.exemple/jouer/assets/index-a1.js?defi=12:3:4', 500);
    expect(t).not.toMatch(/dupont|ABCD|defi|jeu\.exemple/);
    expect(t).toContain('assets/index-a1.js');
  });

  it('écartent les bruits des extensions et du réseau, et se limitent à cinq par page', () => {
    definirPlateforme({ api: '/api/', erreurs: true, version: 'v9' });
    const f = { location: { pathname: '/jouer/' }, navigator: {}, localStorage: { getItem: () => null }, fetch: vi.fn(() => Promise.resolve()) };
    expect(preparerErreur(new Error('Script error.'), 'page', f)).toBeNull();
    expect(preparerErreur({ message: 'x', stack: 'at chrome-extension://abc/inject.js:1:1' }, 'page', f)).toBeNull();
    expect(preparerErreur('ResizeObserver loop limit exceeded', 'page', f)).toBeNull();
    // Jeu mis à jour pendant la partie, ou réseau coupé : un écran l'explique, ce n'est pas une panne à signaler
    for (const m of ['Failed to fetch dynamically imported module: https://jeu.exemple/assets/a.js', 'error loading dynamically imported module', 'Importing a module script failed.', 'Unable to preload CSS for /assets/a.css']) {
      expect(fichierManquant(new TypeError(m)), m).toBe(true);
      expect(preparerErreur(new TypeError(m), 'page', f), m).toBeNull();
    }
    for (const x of [new Error('x is undefined'), 'panne', null, undefined, {}]) expect(fichierManquant(x)).toBe(false);
    expect(preparerErreur(new Error('x is undefined'), 'tour', f)).toMatchObject({ message: 'x is undefined', contexte: 'tour', page: 'jouer', version: 'v9' });
    for (let i = 0; i < 9; i++) signalerErreur(new Error(`panne ${i}`), 'page', f);
    signalerErreur(new Error('panne 0'), 'page', f);
    expect(f.fetch).toHaveBeenCalledTimes(5);
  });

  it('se regroupent, se rouvrent après correction, et ne remplissent pas la base', async () => {
    const s = serveurDEssai();
    const rapport = (n) => ({ message: `Tour ${n} impossible`, pile: `Error\n at jouer (assets/index-${n}.js:${n}:4)`, contexte: 'tour', page: 'jouer', version: `v${n}` });
    for (const n of [1, 2, 3]) {
      expect((await s.demander('POST', '/api/erreurs', rapport(n))).status).toBe(204);
      await s.finir(); // l'écriture suit la réponse : on attend chacune, pour que « v3 » soit bien la dernière
    }
    let lignes = s.base.lignes('SELECT * FROM erreurs');
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({ nombre: 3, version: 'v3', navigateur: 'chrome' });
    s.base.db.exec('UPDATE erreurs SET resolue_le = 5');
    await s.demander('POST', '/api/erreurs', rapport(4));
    await s.finir();
    expect(s.base.lignes('SELECT resolue_le FROM erreurs')[0].resolue_le).toBeNull();
    s.base.db.exec(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${ERREURS_CONSERVEES}) INSERT INTO erreurs (empreinte, message, premiere_le, derniere_le) SELECT 'e' || i, 'x', 1, 1 FROM n`);
    await s.demander('POST', '/api/erreurs', { ...rapport(5), message: 'Une toute nouvelle erreur' });
    await s.demander('POST', '/api/erreurs', rapport(6));
    await s.finir();
    lignes = s.base.lignes('SELECT nombre FROM erreurs WHERE message LIKE \'%nouvelle%\' OR message LIKE \'Tour%\'');
    expect(lignes).toEqual([{ nombre: 5 }]);
  });

  it('une panne du serveur répond proprement et se note elle-même', async () => {
    const s = serveurDEssai();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    s.base.enPanne = true;
    const r = await s.demander('GET', `/api/sauvegardes/${'a'.repeat(64)}`);
    expect(r.status).toBe(500);
    expect((await r.json()).erreur).not.toMatch(/D1/);
    expect((await s.demander('GET', '/api/sante')).status).toBe(503);
  });
});

describe('tableau de bord privé', () => {
  it('reste fermé sans clé configurée, ou avec une clé trop courte', async () => {
    expect((await connecter(serveurDEssai(), '')).r.status).toBe(503);
    expect((await connecter(serveurDEssai({ CLE_ADMIN: 'courte' }), 'courte')).r.status).toBe(503);
  });

  it('refuse une mauvaise clé, un cookie falsifié ou expiré, et limite les essais', async () => {
    const s = serveurDEssai({ CLE_ADMIN: CLE });
    expect((await connecter(s, 'mauvaise')).r.status).toBe(401);
    const { r, enTetes } = await connecter(s);
    expect(r.headers.get('Set-Cookie')).toMatch(/^__Host-admin=.*HttpOnly.*SameSite=Strict/);
    expect((await s.demander('GET', '/api/admin/tableau', undefined, enTetes)).status).toBe(200);
    expect((await s.demander('GET', '/api/admin/tableau')).status).toBe(401);
    const falsifie = enTetes.Cookie.replace(/=\d+/, (x) => `=${Number(x.slice(1)) + 1000}`);
    expect((await s.demander('GET', '/api/admin/tableau', undefined, { Cookie: falsifie })).status).toBe(401);
    vi.useFakeTimers({ now: Date.now() + 13 * 3_600_000, toFake: ['Date'] });
    expect((await s.demander('GET', '/api/admin/tableau', undefined, enTetes)).status).toBe(401);
    vi.useRealTimers();
    let dernier;
    for (let i = 0; i < 8; i++) dernier = (await connecter(s, 'mauvaise')).r;
    expect(dernier.status).toBe(429);
  });

  it('résume la période, la compare à la précédente et exporte en tableur', async () => {
    const s = serveurDEssai({ CLE_ADMIN: CLE });
    const jour = jourParis();
    const inserer = s.base.db.prepare('INSERT INTO compteurs VALUES (?, ?, ?, ?)');
    inserer.run(jour, 'visite', 'accueil', 12);
    inserer.run(decalerJour(jour, -2), 'visite', 'jouer', 8);
    inserer.run(decalerJour(jour, -9), 'visite', 'jouer', 5);
    inserer.run(jour, 'partie', 'commencee', 4);
    inserer.run(jour, 'interne', 'ecritures', 77);
    s.base.db.prepare('INSERT INTO revenus VALUES (?, \'publicite\', 254, \'EUR\', 100, 2, 1)').run(jour);
    const { enTetes } = await connecter(s);
    const t = await (await s.demander('GET', '/api/admin/tableau?jours=7', undefined, enTetes)).json();
    expect(t.periode).toMatchObject({ jours: 7, fin: jour, debut: decalerJour(jour, -6) });
    expect(t.series.filter((l) => l.mesure === 'visite').reduce((n, l) => n + l.valeur, 0)).toBe(20);
    expect(t.avant).toEqual([{ mesure: 'visite', detail: 'jouer', valeur: 5 }]);
    expect(t.details.some((l) => l.mesure === 'interne')).toBe(false);
    expect(t.technique.ecritures.nombre).toBe(77);
    expect(t.revenus[0]).toMatchObject({ centimes: 254, source: 'publicite' });
    const csv = await (await s.demander('GET', '/api/admin/export.csv?jours=30', undefined, enTetes)).text();
    expect(csv).toContain(`${jour};visite;accueil;12`);
    expect(csv).toContain('2,54');
  });

  it('marque une erreur comme réglée', async () => {
    const s = serveurDEssai({ CLE_ADMIN: CLE });
    await s.demander('POST', '/api/erreurs', { message: 'Panne' });
    await s.finir();
    const { enTetes } = await connecter(s);
    const [{ empreinte }] = s.base.lignes('SELECT empreinte FROM erreurs');
    expect((await s.demander('POST', `/api/admin/erreurs/${empreinte}`, { resolue: true })).status).toBe(401);
    expect((await s.demander('POST', `/api/admin/erreurs/${empreinte}`, { resolue: true }, enTetes)).status).toBe(200);
    expect(s.base.lignes('SELECT resolue_le FROM erreurs')[0].resolue_le).toBeGreaterThan(0);
  });
});

describe('entretien et alertes', () => {
  it('applique les durées de conservation annoncées', async () => {
    const s = serveurDEssai();
    const maintenant = Date.now();
    s.base.db.exec(`INSERT INTO erreurs (empreinte, message, premiere_le, derniere_le) VALUES ('a', 'vieille', 1, ${maintenant - CONSERVATION_ERREURS - 1000}), ('b', 'récente', 1, ${maintenant - 1000})`);
    const inserer = s.base.db.prepare('INSERT INTO compteurs VALUES (?, \'page\', \'accueil\', 1)');
    for (const n of [-800, -700, 0]) inserer.run(decalerJour(jourParis(maintenant), n));
    expect(await entretenir(s.env, maintenant)).toEqual([]);
    expect(s.base.lignes('SELECT message FROM erreurs')).toEqual([{ message: 'récente' }]);
    expect(s.base.lignes('SELECT COUNT(*) AS n FROM compteurs')[0].n).toBe(2);
    expect(await (await s.demander('GET', '/api/sante')).json()).toMatchObject({ ok: true, version: 'essai', avertissements: [] });
  });

  it('prévient une seule fois d\'une nouvelle erreur, et la santé publique le signale sans détail', async () => {
    const appels = vi.fn(() => Promise.resolve(new Response('ok')));
    const s = serveurDEssai({ ALERTE_URL: 'https://ntfy.sh/mon-sujet-secret' });
    await s.demander('POST', '/api/erreurs', { message: 'Impossible de voter le budget', contexte: 'tour' });
    await s.finir();
    vi.stubGlobal('fetch', appels);
    await entretenir(s.env);
    await entretenir(s.env);
    expect(appels).toHaveBeenCalledTimes(1);
    expect(appels.mock.calls[0][0]).toBe('https://ntfy.sh');
    expect(JSON.parse(appels.mock.calls[0][1].body)).toMatchObject({ topic: 'mon-sujet-secret', title: '1 nouvelle erreur dans le jeu' });
    const sante = await (await s.demander('GET', '/api/sante')).text();
    expect(sante).toContain('alerte-erreurs');
    expect(sante).not.toContain('budget');
  });

  it('prévient quand la base se remplit et quand l\'entretien a du retard', async () => {
    const s = serveurDEssai();
    const maintenant = Date.now();
    s.base.tailleForcee = 350_000_000;
    await entretenir(s.env, maintenant - 3 * JOUR);
    expect(s.base.lignes('SELECT valeur FROM etat WHERE cle = \'alerte:stockage\'')[0].valeur).toContain('83 %');
    expect((await (await s.demander('GET', '/api/sante')).json()).avertissements).toEqual(['entretien-en-retard']);
  });

  it('garde une alerte signalée plus longtemps que l\'écart entre deux passages de la surveillance, sans clignoter', async () => {
    const s = serveurDEssai();
    const debut = Date.now();
    const signalee = async (h) => (await sante(s.env, debut + h * HEURE)).avertissements.includes('alerte-stockage');
    // Un souci de trois jours, vu par une surveillance qui ne passe que toutes les neuf heures : un seul ticket, jamais refermé
    s.base.tailleForcee = 350_000_000;
    for (let h = 0; h <= 72; h++) {
      await entretenir(s.env, debut + h * HEURE);
      if (h % 9 === 8) expect(await signalee(h), `heure ${h}`).toBe(true);
    }
    // Réglé : l'alerte s'éteint d'elle-même, dans la journée qui suit
    s.base.tailleForcee = 1_000_000;
    for (let h = 73; h <= 90; h++) await entretenir(s.env, debut + h * HEURE);
    expect(await signalee(90)).toBe(false);
  });

  it('parle à ntfy, Discord et Slack, et refuse une adresse douteuse', () => {
    expect(preparerEnvoi('https://ntfy.sh/sujet', 'T', 'x').url).toBe('https://ntfy.sh');
    expect(JSON.parse(preparerEnvoi('https://discord.com/api/webhooks/1/a', 'T', '@everyone').options.body)).toMatchObject({ allowed_mentions: { parse: [] } });
    expect(JSON.parse(preparerEnvoi('https://hooks.slack.com/services/a/b', 'T', 'x').options.body).text).toContain('*T*');
    for (const a of ['http://ntfy.sh/sujet', 'pas une adresse', 'https://exemple.fr/a/b/c']) expect(preparerEnvoi(a, 'T', 'x')).toBeNull();
  });

  it('lit un rapport AdSense, au format de l\'interface officielle', () => {
    const rapport = {
      headers: [{ name: 'DATE', type: 'DIMENSION' }, { name: 'ESTIMATED_EARNINGS', type: 'METRIC_CURRENCY', currencyCode: 'EUR' }, { name: 'IMPRESSIONS' }, { name: 'CLICKS' }],
      rows: [{ cells: [{ value: '2026-12-24' }, { value: '3.456' }, { value: '1200' }, { value: '9' }] }, { cells: [{ value: 'total' }, { value: '1' }, {}, {}] }],
    };
    expect(lireRapport(rapport)).toEqual([{ jour: '2026-12-24', centimes: 346, devise: 'EUR', affichages: 1200, clics: 9 }]);
    expect(lireRapport({})).toEqual([]);
  });

  it('réduit une adresse IPv6 à son réseau', () => {
    expect(adresseReduite('2001:0db8:0:12:aa::1')).toBe(adresseReduite('2001:db8:0:12:ffff:1:2:3'));
    expect(adresseReduite('2001:db8:0:13::1')).not.toBe(adresseReduite('2001:db8:0:12::1'));
  });
});
