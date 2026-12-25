/** Assemblage du site : liens, référencement, sécurité, fichiers de service. */
import { describe, expect, it } from 'vitest';
import { CONTACT, VARIANTES, assembler, controler, texteDe } from '../aides/site.js';
import { CSP_SITE } from '../../site/gabarit.mjs';
import { THEMES, themesOublies } from '../../site/catalogue.mjs';
import { CSP } from '../../vite.config.js';
import { REFORMES } from '../../src/data/reformes.js';
import { EMPLACEMENTS } from '../../src/plateforme/emplacements.js';
import { normaliserPlateforme } from '../../src/plateforme/configuration.js';

const sites = Object.fromEntries(Object.entries(VARIANTES).map(([nom, env]) => [nom, assembler(env)]));
const particulier = sites['particulier avec serveur'];
const pub = sites['entreprise avec publicité'];
const html = (site) => [...site.fichiers].filter(([f]) => f.endsWith('.html'));

describe('contrôles de construction', () => {
  it('chaque variante passe : aucun lien cassé, titres uniques, aucune adresse inattendue', () => {
    for (const [nom, site] of Object.entries(sites)) expect(controler(site), nom).toEqual([]);
  });

  it('les contrôles voient vraiment les défauts', () => {
    const page = (corps) => ({ 'essai/index.html': `<title>Essai</title><meta name="description" content="Essai" /><h1>Essai</h1>${corps}` });
    const defauts = (retouches, motifs) => controler(particulier, retouches, motifs).join('\n');
    expect(defauts(page('<a href="../absent/">x</a>'))).toMatch(/lien cassé/);
    expect(defauts(page('<a href="../guides/#absente">x</a>'))).toMatch(/ancre absente/);
    expect(defauts(page('<a href="http://exemple.fr">x</a>'))).toMatch(/non chiffré/);
    expect(defauts(page('quelquun@exemple.fr'))).toMatch(/e-mail inattendue \(q…@exemple\.fr\)/);
    expect(defauts(page('https://quelquun.github.io/'))).toMatch(/GitHub personnelle/);
    expect(defauts(page('Prénom Nom'), ['prénom nom'])).toMatch(/motif interdit/);
    expect(defauts({ 'essai/index.html': '<h1>a</h1><h1>b</h1>' })).toMatch(/title absent[\s\S]*description absent[\s\S]*un seul titre principal/);
    expect(defauts({ 'gros.bin': Buffer.alloc(26 * 1024 * 1024) })).toMatch(/25 Mio/);
  });
});

describe('référencement', () => {
  it('le site public est ouvert aux moteurs : adresse officielle, aperçu de partage, plan complet', () => {
    const plan = particulier.fichiers.get('sitemap.xml');
    for (const [f, contenu] of html(particulier)) {
      if (['404.html', 'admin/index.html'].includes(f)) { expect(/content="noindex/.test(contenu), f).toBe(true); continue; }
      const adresse = `https://jeu.exemple/${f.replace(/index\.html$/, '')}`;
      expect(contenu.includes(`<link rel="canonical" href="${adresse}" />`), f).toBe(true);
      expect(contenu.includes('<meta property="og:image" content="https://jeu.exemple/apercu-partage.jpg" />'), f).toBe(true);
      expect(plan, f).toContain(`<loc>${adresse}</loc>`);
      const description = contenu.match(/<meta name="description" content="([^"]+)"/)[1];
      expect(description.length, `${f} : ${description}`).toBeGreaterThan(40);
    }
    expect(plan).not.toMatch(/admin|404/);
    expect(particulier.fichiers.get('robots.txt')).toMatch(/Allow: \/\nDisallow: \/api\/\nDisallow: \/admin\/\n\nSitemap: https:\/\/jeu\.exemple\/sitemap\.xml/);
  });

  it('un aperçu privé reste hors des moteurs', () => {
    expect(sites.apercu.fichiers.get('robots.txt')).toContain('Disallow: /\n');
    expect(sites.apercu.fichiers.has('sitemap.xml')).toBe(false);
    for (const [f, contenu] of html(sites.apercu)) expect(/<meta name="robots" content="noindex/.test(contenu), f).toBe(true);
  });

  it('les données structurées sont lisibles et décrivent un jeu gratuit', () => {
    const lire = (f) => [...particulier.fichiers.get(f).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const accueil = lire('index.html');
    const jeu = accueil.find((d) => [].concat(d['@type']).includes('VideoGame'));
    expect(jeu).toMatchObject({ isAccessibleForFree: true, offers: { price: 0 }, url: 'https://jeu.exemple/jouer/' });
    const faq = accueil.find((d) => d['@type'] === 'FAQPage').mainEntity;
    const visible = texteDe(particulier.fichiers.get('index.html'));
    expect(faq.length).toBeGreaterThan(3);
    for (const q of faq) expect(visible).toContain(texteDe(q.name).trim());
    const guide = lire('guides/glossaire/index.html');
    expect(guide.map((d) => d['@type'])).toEqual(['Article', 'BreadcrumbList']);
  });

  it('toutes les réformes du jeu figurent dans le catalogue', () => {
    expect(themesOublies()).toEqual([]);
    const catalogue = THEMES.map((t) => particulier.fichiers.get(`reformes/${t.adresse}/index.html`)).join('');
    for (const r of REFORMES) expect(catalogue.includes(`id="${r.id}"`), r.id).toBe(true);
  });
});

describe('sécurité des pages', () => {
  it('le jeu et le site appliquent la même politique', () => expect(CSP_SITE).toBe(CSP));

  it('sans publicité, aucune page ne charge quoi que ce soit d\'un autre site', () => {
    for (const nom of ['apercu', 'particulier', 'particulier avec serveur']) {
      for (const [f, contenu] of html(sites[nom])) {
        expect(contenu.includes('http-equiv="Content-Security-Policy"'), f).toBe(true);
        for (const [, src] of contenu.matchAll(/<(?:script|img|iframe|link rel="stylesheet")[^>]*\s(?:src|href)="([^"]+)"/g)) expect(src, f).not.toMatch(/^(https?:)?\/\//);
        for (const [balise] of contenu.matchAll(/<script[^>]*>/g)) expect(balise, f).toMatch(/ src=|application\/(ld\+)?json/);
      }
      expect(sites[nom].fichiers.get('_headers')).toContain(`Content-Security-Policy: ${CSP_SITE}; frame-ancestors 'none'`);
      expect(sites[nom].fichiers.has('ads.txt')).toBe(false);
    }
  });

  it('avec la publicité, la politique vient du serveur : chaque programme porte la marque du jeton', () => {
    expect(pub.fichiers.get('_headers')).not.toContain('Content-Security-Policy');
    expect(pub.fichiers.get('ads.txt')).toBe('google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n');
    for (const [f, contenu] of html(pub)) {
      if (f === 'admin/index.html') { expect(contenu).toContain('http-equiv="Content-Security-Policy"'); continue; }
      expect(contenu.includes('http-equiv="Content-Security-Policy"'), f).toBe(false);
      for (const [balise] of contenu.matchAll(/<script(?![^>]*application\/)[^>]*>/g)) expect(balise, f).toContain('nonce="__JETON_CSP__"');
    }
  });

  it('titres et descriptions tiennent dans un résultat de recherche, et disent chacun autre chose', () => {
    const vus = { titre: new Set(), description: new Set() };
    for (const [f, contenu] of html(particulier)) {
      if (['404.html', 'admin/index.html'].includes(f)) continue;
      const lire = (motif) => contenu.match(motif)[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"');
      const titre = lire(/<title>([^<]*)/); const description = lire(/name="description" content="([^"]*)/);
      expect(titre.length, titre).toBeLessThanOrEqual(65);
      expect(description.length, `${f} : ${description}`).toBeLessThanOrEqual(160);
      expect(description.length, `${f} : ${description}`).toBeGreaterThan(70);
      for (const [quoi, v] of Object.entries({ titre, description })) { expect(vus[quoi].has(v), `${quoi} répété : ${v}`).toBe(false); vus[quoi].add(v); }
    }
  });

  it('le tableau de bord n\'existe qu\'avec un serveur, sans lien depuis le site', () => {
    expect(sites.particulier.fichiers.has('admin/index.html')).toBe(false);
    for (const [f, contenu] of html(particulier)) if (f !== 'admin/index.html') expect(/href="[./]*admin\//.test(contenu), f).toBe(false);
    expect(particulier.fichiers.get('_headers')).toContain('/admin/*\n  X-Robots-Tag: noindex');
  });

  it('la page de sécurité donne le contact et n\'est pas périmée', () => {
    const t = particulier.fichiers.get('.well-known/security.txt');
    expect(t).toContain(`Contact: mailto:${CONTACT}`);
    expect(t).toContain('Expires: 2027-12-28T');
  });
});

describe('services annoncés aux pages', () => {
  const lire = (site, f) => { const m = site.fichiers.get(f).match(/id="plateforme">([\s\S]*?)<\/script>/); return m ? normaliserPlateforme(JSON.parse(m[1])) : null; };
  it('rien sans serveur ; ni publicité ni Premium chez un particulier', () => {
    expect(lire(sites.particulier, 'jouer/index.html')).toBe(null);
    expect(lire(particulier, 'jouer/index.html')).toMatchObject({ api: '/api/', sauvegarde: true, mesure: true, erreurs: true, publicite: null, premium: null });
  });
  it('la reprise en ligne n\'est annoncée que là où le service existe', () => {
    for (const [nom, site] of Object.entries(sites)) {
      const annoncee = html(site).filter(([f]) => ['nouveautes/index.html', 'index.html'].includes(f)).map(([, c]) => /code de 16 caractères|sauvegarder en ligne/.test(texteDe(c)));
      expect(annoncee, nom).toEqual([site.config.serveur, site.config.serveur]);
    }
  });
  it('le tableau de bord charge les fonctions que les navigateurs de 2020 n\'ont pas', () => {
    const t = particulier.fichiers.get('admin/index.html');
    expect(t.indexOf('demarrage.js')).toBeGreaterThan(0);
    expect(t.indexOf('demarrage.js')).toBeLessThan(t.indexOf('type="module"'));
  });
  it('tous les emplacements prévus sont posés, et eux seuls', () => {
    expect(lire(pub, 'jouer/index.html').publicite.emplacements).toEqual(lire(pub, 'index.html').publicite.emplacements);
    const poses = new Set(html(pub).flatMap(([, c]) => [...c.matchAll(/data-emplacement-pub="([^"]+)"/g)].map((m) => m[1])));
    expect([...poses].sort()).toEqual(Object.keys(EMPLACEMENTS).filter((id) => EMPLACEMENTS[id].ou === 'site').sort());
    for (const [f, contenu] of html(particulier)) expect(contenu.includes('emplacement-pub'), f).toBe(false);
    // Ni sur les pages légales, ni sur l'achat, ni sur la page d'erreur
    for (const f of ['mentions-legales/index.html', 'confidentialite/index.html', 'cookies/index.html', 'contact/index.html', '404.html']) expect(pub.fichiers.get(f), f).not.toContain('emplacement-pub');
  });
});
