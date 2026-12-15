/**
 * Allocution du 20 h : le joueur choisit le sujet et le titre de son
 * intervention. Le rang du sujet parmi les préoccupations, le bilan sur le
 * thème et les réformes récentes du domaine modulent l'effet ; la presse
 * reprend le titre.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, apercuAllocution, preoccupations, nettoyerTitre, SUJETS_ALLOCUTION, actionsCommunication } from '../src/engine/index.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (pays = 'france', graine = 3) => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine, mode: 'facile' });
const SANS = { evenementsActifs: false };
const allocution = (sujet, titre) => ({ communication: { id: 'allocution', sujet, titre } });

describe('Allocution du 20 h : choix du sujet', () => {
  it('propose un message général et les dix thèmes du baromètre', () => {
    expect(Object.keys(SUJETS_ALLOCUTION)).toHaveLength(11);
    expect(actionsCommunication(nouvelle()).find((a) => a.id === 'allocution').sujets).toBe(true);
    const p = preoccupations(nouvelle());
    expect(p).toHaveLength(10);
    expect(p[0].id).toBe('pouvoirAchat'); // le pouvoir d'achat en tête au départ
    expect(p.map((x) => x.rang)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('sans sujet, l\'allocution reste le message général d\'avant', () => {
    const a = jouerTour(nouvelle(), { communication: { id: 'allocution' } }, SANS);
    const b = jouerTour(nouvelle(), allocution('general'), SANS);
    expect(a.social.popularite).toBeCloseTo(b.social.popularite, 10);
    expect(a.resultatsTour.communication.sujet).toBeUndefined();
  });

  it('parler de la première préoccupation porte plus qu\'un message général, un sujet décalé moins', () => {
    const e = nouvelle();
    const premier = apercuAllocution(e, 'pouvoirAchat');
    const dernier = apercuAllocution(e, preoccupations(e).at(-1).id);
    const general = apercuAllocution(e, 'general');
    expect(premier.rang).toBe(1);
    expect(premier.multiplicateur).toBeGreaterThan(1.2);
    expect(dernier.multiplicateur).toBeLessThan(0.9);
    expect(premier.effetImmediat).toBeGreaterThan(general.effetImmediat);
    expect(dernier.effetImmediat).toBeLessThan(general.effetImmediat);
    // Même tirage de « petite phrase » pour tous les sujets au départ : la comparaison est directe
    const pop = (sujet) => jouerTour(nouvelle(), allocution(sujet), SANS).social.popularite;
    expect(pop('pouvoirAchat')).toBeGreaterThan(pop('general'));
    expect(pop('general')).toBeGreaterThan(pop(preoccupations(e).at(-1).id));
  });

  it('l\'effet se concentre sur les groupes attentifs au thème', () => {
    const base = jouerTour(nouvelle(), allocution('general'), SANS).social.groupes;
    const retraites = jouerTour(nouvelle(), allocution('retraites'), SANS).social.groupes;
    const environnement = jouerTour(nouvelle(), allocution('environnement'), SANS).social.groupes;
    expect(retraites.retraites.popularite - base.retraites.popularite).toBeGreaterThan(0.5);
    expect(retraites.jeunes.popularite).toBeLessThan(base.jeunes.popularite);
    expect(environnement.jeunes.popularite - base.jeunes.popularite).toBeGreaterThan(0.5);
    expect(apercuAllocution(nouvelle(), 'retraites').groupes[0]).toBe('retraites');
  });

  it('un mauvais bilan sur le thème affaiblit le message et expose à la polémique', () => {
    let e = nouvelle();
    for (let k = 0; k < 4; k++) e = jouerTour(e, { budget: { sante: -12 } }, SANS);
    const ap = apercuAllocution(e, 'sante');
    expect(ap.bilan).toBeLessThan(-3);
    expect(ap.credibilite).toBeLessThan(-0.5);
    expect(ap.multiplicateur).toBeLessThan(0.7);
    expect(ap.risqueGaffe).toBeGreaterThan(apercuAllocution(e, 'general').risqueGaffe);
    const apres = jouerTour(e, allocution('sante'), SANS);
    expect(apres.resultatsTour.communication.texte).toMatch(/affaiblit le message/);
  });

  it('un bon bilan rend le message crédible', () => {
    let e = nouvelle();
    for (let k = 0; k < 4; k++) e = jouerTour(e, { budget: { sante: 8 } }, SANS);
    const ap = apercuAllocution(e, 'sante');
    expect(ap.bilan).toBeGreaterThan(3);
    expect(ap.multiplicateur).toBeGreaterThan(apercuAllocution(nouvelle(), 'sante').multiplicateur);
  });

  it('service après-vente : expliquer une réforme récente apaise la colère qu\'elle suscite', () => {
    const e = jouerTour(nouvelle(), { reformes: [{ id: 'retraites_age', option: 'age_65' }] }, { ...SANS, forcerReformes: true });
    const grief = (x) => x.reformes.actives.find((r) => r.id === 'retraites_age').grief.salaries;
    expect(apercuAllocution(e, 'retraites').reformes.map((r) => r.id)).toContain('retraites_age');
    const explique = jouerTour(e, allocution('retraites'), SANS);
    const general = jouerTour(e, allocution('general'), SANS);
    expect(grief(explique)).toBeLessThan(grief(general) * 0.85);
    expect(explique.resultatsTour.communication.reformesExpliquees).toContain('Âge légal de départ à la retraite');
    // Une réforme proposée ce trimestre apparaît dans l'aperçu, sous condition d'adoption
    const ap = apercuAllocution(nouvelle(), 'retraites', [{ id: 'retraites_age', option: 'age_65' }]);
    expect(ap.reformes[0]).toMatchObject({ id: 'retraites_age', proposee: true });
  });

  it('la parole infléchit un temps la satisfaction sur le thème', () => {
    const avec = jouerTour(nouvelle(), allocution('securite'), SANS);
    const sans = jouerTour(nouvelle(), {}, SANS);
    expect(avec.opinion.themes.securite).toBeGreaterThan(sans.opinion.themes.securite);
  });

  it('le titre libre est nettoyé, repris dans le journal et par la presse', () => {
    expect(nettoyerTitre('  Vos <b>fins</b> de mois\n{executif}  ')).toBe('Vos b fins /b de mois executif');
    expect(nettoyerTitre('x'.repeat(200))).toHaveLength(90);
    expect(nettoyerTitre(undefined)).toBe('');
    const e = jouerTour(nouvelle(), allocution('pouvoirAchat', 'Vos fins de mois, ma priorité'), SANS);
    const com = e.resultatsTour.communication;
    expect(com).toMatchObject({ sujet: 'pouvoirAchat', titre: 'Vos fins de mois, ma priorité', rang: 1 });
    expect(e.journal.some((j) => j.tour === 1 && j.texte.includes('« Vos fins de mois, ma priorité »') && j.texte.includes('consacrée au pouvoir d\'achat'))).toBe(true);
    const edition = e.presse.editions.at(-1);
    const article = edition.sujets.find((s) => s.id === 'communication' || s.id === 'gaffe');
    expect(article).toBeDefined();
    expect(`${article.titre} ${article.chapo}`).toContain('Vos fins de mois, ma priorité');
  });

  it('fonctionne aussi en Allemagne et aux États-Unis', () => {
    for (const pays of ['allemagne', 'etatsUnis']) {
      const e = jouerTour(nouvelle(pays), allocution('emploi', 'Du travail pour tous'), SANS);
      expect(e.resultatsTour.communication.sujet).toBe('emploi');
      expect(Number.isFinite(e.social.popularite)).toBe(true);
    }
  });
});

describe('Allocution : le conseiller suggère le sujet le plus porteur', () => {
  it('au départ, le pouvoir d\'achat', async () => {
    const { conseils } = await import('../src/engine/index.js');
    const c = conseils(nouvelle(), null, {});
    const idee = c.find((k) => k.onglet === 'communication');
    expect(idee?.titre).toMatch(/pouvoir d'achat/);
    // Plus de suggestion une fois l'action de communication choisie
    expect(conseils(nouvelle(), null, { communication: { id: 'terrain', option: 'salaries' } }).some((k) => k.onglet === 'communication')).toBe(false);
  });
});
