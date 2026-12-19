/**
 * Matières premières et importations d'énergie : prix mondiaux, fournisseurs
 * de la France, stratégies d'achat, stocks stratégiques, chocs de marché.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, resumeMatieres, resumeCommerce, partsCibles } from '../src/engine/index.js';
import { appliquerEffetsMatieres, EVENEMENTS_MATIERES, ecartVise, ECART_DEPART } from '../src/engine/matieres.js';
import { STOCKS, PLAFOND_DIVERSIFICATION, APPROVISIONNEMENT, ORDRE_RESSOURCES } from '../src/data/matieres.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 7, calendrier: 'horizon2050', mode: 'facile', rythme: 'semestre', ...options });
const prix = (e) => Object.fromEntries(resumeMatieres(e).prix.map((p) => [p.id, p.valeur]));
const somme = (o) => Object.values(o).reduce((t, v) => t + v, 0);

describe('Prix mondiaux au départ (décembre 2026)', () => {
  it('part des cours réels de fin 2026', () => {
    const e = nouvelle();
    const P = prix(e);
    expect(P.petrole).toBeCloseTo(95, 0);
    expect(P.gaz).toBeCloseTo(96, 0);
    expect(P.uranium).toBe(90);
    expect(Object.keys(P)).toEqual(ORDRE_RESSOURCES);
    // Le prix du gaz est cohérent avec l'écart gaz-pétrole visé pour ce niveau de prix de l'énergie
    expect(Math.abs(ecartVise(e.monde.energie) - ECART_DEPART)).toBeLessThan(0.15);
  });

  it("n'affiche pas de variation avant le premier tour", () => {
    const r = resumeMatieres(nouvelle());
    expect(r.historique).toHaveLength(1);
    expect(r.prix.every((p) => p.variationTour === null && p.variationAn === null)).toBe(true);
  });

  it('chiffre la facture et la sécurité dès le départ', () => {
    const e = nouvelle();
    const r = resumeMatieres(e);
    expect(r.france).toBe(true);
    // Pétrole + gaz + charbon − électricité exportée : environ 71 Md€ par an au départ (45,8 en 2025)
    const facture = r.factures.petrole + r.factures.gaz + r.factures.autres;
    expect(facture).toBeGreaterThan(65);
    expect(facture).toBeLessThan(78);
    expect(resumeCommerce(e).energie).toBeCloseTo(facture, 0);
    expect(r.securite.globale).toBeGreaterThan(40);
    expect(r.securite.globale).toBeLessThan(70);
    for (const a of r.approvisionnement) expect(a.fournisseurs.reduce((t, f) => t + f.part, 0)).toBeCloseTo(1, 6);
  });
});

describe('Fournisseurs et stratégies d\'achat', () => {
  it('plafonne les fournisseurs à risque ou bascule vers les alliés', () => {
    const e = nouvelle();
    const marche = partsCibles(e, 'petrole', 'marche');
    const diversifier = partsCibles(e, 'petrole', 'diversifier');
    const allies = partsCibles(e, 'petrole', 'allies');
    for (const p of [marche, diversifier, allies]) expect(somme(p)).toBeCloseTo(1, 6);
    // Kazakhstan (oléoduc CPC via la Russie) : 12 % des achats au départ, plafonné à 8 %
    expect(marche.kazakhstan).toBeGreaterThan(PLAFOND_DIVERSIFICATION.petrole);
    expect(diversifier.kazakhstan).toBeLessThanOrEqual(PLAFOND_DIVERSIFICATION.petrole + 1e-9);
    expect(diversifier.libye).toBeLessThanOrEqual(PLAFOND_DIVERSIFICATION.petrole + 1e-9);
    const partAllies = (p) => APPROVISIONNEMENT.petrole.fournisseurs.filter((f) => f.allie).reduce((t, f) => t + (p[f.id] ?? 0), 0);
    expect(partAllies(allies)).toBeGreaterThan(partAllies(diversifier));
    expect(partAllies(diversifier)).toBeGreaterThanOrEqual(partAllies(marche) - 1e-9);
  });

  it('renégocie les contrats progressivement et fait payer la sécurité', () => {
    const e0 = nouvelle();
    const sans = jouerTour(e0, {}, { evenementsActifs: false });
    const avec = jouerTour(e0, { matieres: { strategies: { gaz: 'allies' } } }, { evenementsActifs: false });
    const gaz = (e) => resumeMatieres(e).approvisionnement.find((a) => a.id === 'gaz');
    expect(gaz(avec).strategie).toBe('allies');
    const part = (e, id) => gaz(e).fournisseurs.find((f) => f.id === id).part;
    const cible = gaz(avec).fournisseurs.find((f) => f.id === 'etats_unis').cible;
    // Un quart de l'écart par trimestre : la part bouge, sans atteindre la cible en un tour
    expect(part(avec, 'etats_unis')).toBeGreaterThan(part(sans, 'etats_unis'));
    expect(part(avec, 'etats_unis')).toBeLessThan(cible);
    expect(resumeMatieres(avec).primes.energie).toBeGreaterThan(resumeMatieres(sans).primes.energie);
  });

  it('arrête le GNL russe en 2027 et met la décision sur la table', () => {
    let e = nouvelle();
    e = jouerTour(e, {});
    // Rendez-vous à date fixe : le dossier arrive avant le premier semestre 2027
    expect(e.evenements.enAttente.some((x) => x.id === 'fin_gnl_russe')).toBe(true);
    e = jouerTour(e, {}, { evenementsActifs: false });
    const gaz = resumeMatieres(e).approvisionnement.find((a) => a.id === 'gaz');
    expect(gaz.fournisseurs.find((f) => f.id === 'russie')?.part ?? 0).toBe(0);
    expect(somme(e.matieres.parts.gaz)).toBeCloseTo(1, 6);
  });
});

describe('Stocks stratégiques', () => {
  it('ne puise que ce qui dépasse le seuil d\'urgence', () => {
    const e = nouvelle();
    const s = e.matieres.stocks.petrole;
    expect(s.niveau).toBe(STOCKS.petrole.depart);
    const choc = EVENEMENTS_MATIERES.find((x) => x.id === 'ormuz_fermeture');
    expect(choc).toBeDefined();
    appliquerEffetsMatieres(e, { marche: 'ormuz_fermeture', stocksMatieres: { petrole: -60 }, couverture: { petrole: 0.5 } });
    // 105 jours, seuil à 70 : 35 jours seulement peuvent être mobilisés, la couverture est réduite d'autant
    expect(s.niveau).toBe(STOCKS.petrole.plancher);
    const pert = e.matieres.perturbations.filter((p) => p.id === 'ormuz_fermeture' && p.ressource === 'petrole');
    expect(pert.length).toBeGreaterThan(0);
    for (const p of pert) expect(p.couverture).toBeCloseTo(0.5 * 35 / 60, 6);
  });

  it('reconstitue les stocks vers le niveau visé et facture les achats', () => {
    const e0 = nouvelle();
    const e = jouerTour(e0, { matieres: { stocks: { petrole: 'renforce' } } }, { evenementsActifs: false });
    const s = e.matieres.stocks.petrole;
    expect(s.niveau).toBeGreaterThan(STOCKS.petrole.depart);
    expect(s.niveau).toBeLessThanOrEqual(STOCKS.petrole.niveaux.renforce.valeur);
    expect(resumeMatieres(e).primes.stocksConsommateurs).toBeGreaterThan(0);
  });
});

describe('Robustesse', () => {
  it('donne les mêmes cours des métaux quelles que soient les décisions', () => {
    const e0 = nouvelle();
    const a = jouerTour(jouerTour(e0, {}, { evenementsActifs: false }), {}, { evenementsActifs: false });
    const b = jouerTour(jouerTour(e0, { matieres: { strategies: { petrole: 'allies' }, stocks: { metaux: 'maximal' } } }, { evenementsActifs: false }), {}, { evenementsActifs: false });
    for (const id of ['lithium', 'cuivre', 'nickel', 'cobalt', 'terresRares']) expect(prix(b)[id]).toBeCloseTo(prix(a)[id], 6);
  });

  it('reprend une partie sauvegardée avant le module', () => {
    const e0 = nouvelle();
    delete e0.matieres;
    const e = jouerTour(e0, {}, { evenementsActifs: false });
    expect(e.matieres).toBeDefined();
    expect(resumeMatieres(e).prix).toHaveLength(ORDRE_RESSOURCES.length);
  });

  it('suit les prix sans module d\'approvisionnement pour les autres pays', () => {
    const e = creerPartie({ pays: 'allemagne', donnees: lire('allemagne'), contexte, graine: 3, calendrier: 'horizon2050', mode: 'facile', rythme: 'semestre' });
    const e2 = jouerTour(e, {}, { evenementsActifs: false });
    const r = resumeMatieres(e2);
    expect(r.france).toBe(false);
    expect(r.approvisionnement).toBeUndefined();
    expect(r.historique.length).toBeGreaterThan(1);
  });

  it('tire des chocs de marché plausibles sur une longue partie', () => {
    let e = nouvelle({ mode: 'normal', graine: 5 });
    let max = 0;
    for (let k = 0; k < 20 && !e.termine; k++) {
      e = jouerTour(e, {});
      max = Math.max(max, prix(e).petrole);
    }
    expect(max).toBeLessThan(220);
    expect(e.matieres.historique.length).toBeGreaterThan(20);
    expect(Object.values(prix(e)).every((v) => Number.isFinite(v) && v > 0)).toBe(true);
  });
});
