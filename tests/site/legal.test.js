/** Pages légales : elles disent la vérité de chaque construction, et rien d'autre. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACTIFS, CONTACT, ENTREPRISE, SOCIETE, VARIANTES, assembler, texteDe } from '../aides/site.js';
import { pagesPremium } from '../../site/premium.mjs';
import { HEBERGEUR } from '../../site/configuration.mjs';
import { CONSERVATION_ERREURS, CONSERVATION_STATISTIQUES } from '../../serveur/entretien.mjs';
import { CONSERVATION } from '../../serveur/sauvegardes.mjs';

const JOUR = 86_400_000;
const sites = Object.fromEntries(Object.entries(VARIANTES).map(([nom, env]) => [nom, assembler(env)]));
const page = (variante, chemin) => texteDe(sites[variante].fichiers.get(`${chemin}/index.html`));

describe('mentions légales', () => {
  it('un particulier reste anonyme, comme la loi le permet, et l\'hébergeur est identifié', () => {
    for (const v of ['particulier', 'particulier avec serveur']) {
      const t = page(v, 'mentions-legales');
      expect(t).toContain('édité à titre non professionnel par un particulier');
      expect(t).toContain('ses éléments d\'identification ont été communiqués à l\'hébergeur');
      for (const valeur of [HEBERGEUR.nom, HEBERGEUR.adresse, HEBERGEUR.telephone, CONTACT]) expect(t).toContain(valeur);
      expect(t).toContain('sans publicité, et ne vend rien');
      expect(t).not.toMatch(/SIREN|entrepreneur individuel|à compléter/);
    }
  });

  it('un professionnel est entièrement identifié', () => {
    const ei = page('entreprise avec publicité', 'mentions-legales');
    expect(ei).toContain(`${ENTREPRISE.nom}, entrepreneur individuel (EI)`);
    expect(ei).toContain('TVA non applicable, article 293 B');
    const societe = page('société avec publicité et Premium', 'mentions-legales');
    for (const champ of ['denomination', 'forme', 'capital', 'directeurPublication', 'adresse', 'telephone', 'siren', 'registre', 'tva']) expect(societe, champ).toContain(SOCIETE[champ]);
    for (const t of [ei, societe]) {
      expect(t).toContain('Le site affiche de la publicité');
      expect(t).not.toMatch(/non professionnel|anonymat/);
    }
  });

  it('un aperçu le dit, au lieu d\'inventer un éditeur', () => {
    const t = page('apercu', 'mentions-legales');
    expect(t).toContain('Aperçu privé.');
    expect(t).toContain('adresse de contact à compléter');
  });

  it('aucune valeur oubliée dans aucune page', () => {
    for (const [nom, { fichiers }] of Object.entries(sites)) for (const [f, contenu] of fichiers) expect(contenu.match(/\bundefined\b|\bNaN\b|\[object |\{\{[A-Z_]+\}\}/)?.[0], `${nom} : ${f}`).toBe(undefined);
  });
});

describe('confidentialité et traceurs', () => {
  it('ne décrit que les services présents', () => {
    const sans = page('particulier', 'confidentialite');
    expect(sans).toContain('elles ne sont jamais envoyées sur un serveur');
    expect(sans).toContain('Aucune mesure d\'audience');
    expect(sans).not.toMatch(/sauvegarde en ligne|copies de secours|AdSense|Stripe/);
    const avec = page('particulier avec serveur', 'confidentialite');
    for (const m of ['chiffrée dans votre navigateur', 'Le code ne nous est jamais transmis', 'Aucun identifiant ne vous est attribué', 'copies de secours', 'Aucune publicité']) expect(avec).toContain(m);
    expect(avec).not.toMatch(/AdSense|Stripe/);
    const pub = page('entreprise avec publicité', 'confidentialite');
    expect(pub).toContain('refuser est aussi simple qu\'accepter');
    expect(pub).not.toContain('Aucune publicité');
    expect(page('société avec publicité et Premium', 'confidentialite')).toContain('Nous ne voyons ni ne conservons aucune donnée de carte bancaire');
  });

  it('les durées annoncées sont celles que le serveur applique', () => {
    const t = page('particulier avec serveur', 'confidentialite');
    expect(t).toContain('douze mois après la dernière utilisation');
    expect(Math.round(CONSERVATION / JOUR / 30.4)).toBe(12);
    expect(t).toContain('vingt-cinq mois');
    expect(Math.round(CONSERVATION_STATISTIQUES / 30.44)).toBe(25);
    expect(t).toContain('quatre-vingt-dix jours après la dernière occurrence');
    expect(CONSERVATION_ERREURS / JOUR).toBe(90);
    expect(t).toContain('effacée au bout de trois semaines');
    const copies = readFileSync(new URL('../../.github/workflows/copies-de-secours.yml', import.meta.url), 'utf8');
    expect(Number(copies.match(/retention-days: (\d+)/)[1])).toBe(21);
  });

  it('chaque information gardée sur l\'appareil figure dans la page des traceurs', async () => {
    const { globSync } = await import('node:fs');
    const RACINE = new URL('../../', import.meta.url);
    const source = globSync(['src/**/*.{js,jsx}', 'site/script/*.js', 'public/*.js'], { cwd: RACINE }).map((f) => readFileSync(new URL(f, RACINE), 'utf8')).join('\n');
    const cles = new Set([...source.matchAll(/['"`]((?:cdg|chef-de-gouvernement):[\w:-]+)/g)].map((m) => m[1].replace(/:$/, '')));
    expect(cles.size).toBeGreaterThan(8);
    const page = sites['société avec publicité et Premium'].fichiers.get('cookies/index.html');
    for (const cle of cles) expect(page, cle).toContain(cle);
  });

  it('avec la publicité, chaque page permet de changer d\'avis', () => {
    for (const [f, html] of sites['entreprise avec publicité'].fichiers) {
      if (!f.endsWith('.html') || ['jouer/index.html', 'admin/index.html'].includes(f)) continue;
      expect(html.includes('data-gerer-consentement'), f).toBe(true);
    }
    for (const [f, html] of sites['particulier avec serveur'].fichiers) if (f.endsWith('.html')) expect(html.includes('data-gerer-consentement'), f).toBe(false);
  });
});

describe('version sans publicité', () => {
  it('reste verrouillée sans l\'encadré officiel sur la garantie', () => {
    const { config } = sites['société avec publicité et Premium'];
    expect(() => pagesPremium(config)).toThrow(/Premium verrouillé/);
    expect(pagesPremium(sites.particulier.config)).toEqual([]);
  });

  it('annonce le prix, la rétractation, la garantie et le médiateur ; la page du code n\'est pas référencée', () => {
    const v = 'société avec publicité et Premium';
    const conditions = page(v, 'premium/conditions');
    for (const m of ['3,99 €', 'quatorze jours', 'Encadré de garantie d\'exemple', 'Médiateur d\'exemple', 'Vendeur d\'exemple']) expect(conditions).toContain(m);
    expect(page(v, 'premium')).toContain('aucune réforme, aucun pays, aucun mode n\'est réservé aux acheteurs');
    expect(sites[v].fichiers.get('premium/merci/index.html')).toContain('noindex');
    expect(sites[v].fichiers.get('sitemap.xml')).not.toContain('merci');
    expect(ACTIFS.encadre).toContain('exemple');
  });
});
