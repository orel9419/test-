/**
 * Commerce extérieur approfondi : échanges par secteur et par partenaire,
 * dépendances, prix et volumes, politique commerciale, crises commerciales
 * et leurs effets sur la croissance, l'industrie, l'emploi et le budget.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, resumeCommerce, indicateursSouverainete, nombreDecisionsCommerce } from '../src/engine/index.js';
import { TABLEAU_2025, appliquerEffetsCommerce, appliquerLiensCommerce, injecterEvenementsCommerce, chanceDefense } from '../src/engine/commerceDetail.js';
import { SECTEURS, PARTENAIRES, SECTEURS_DEFENSE, MARCHES_PRIORITAIRES } from '../src/data/commerce.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 7, calendrier: 'horizon2050', mode: 'facile', rythme: 'semestre', ...options });
const jouer = (e, dec = {}) => jouerTour(e, dec, { evenementsActifs: false });
const somme = (t) => t.reduce((a, b) => a + b, 0);
const secteur = (r, id) => r.detail.secteurs.find((s) => s.id === id);
const partenaire = (r, id) => r.detail.partenaires.find((p) => p.id === id);

describe('Tableau secteurs × partenaires (2025)', () => {
  it('respecte les totaux par secteur et par partenaire (méthode RAS)', () => {
    for (const [flux, cle] of [['x', 'x'], ['m', 'm']]) {
      const T = TABLEAU_2025[flux];
      T.forEach((ligne, i) => expect(somme(ligne)).toBeCloseTo(SECTEURS[i][cle], 6));
      PARTENAIRES.forEach((p, k) => expect(somme(T.map((l) => l[k]))).toBeCloseTo(p[cle], 6));
      expect(T.flat().every((v) => v > 0)).toBe(true);
    }
    // Totaux de 2025 hors énergie (Douanes)
    expect(somme(SECTEURS.map((s) => s.x))).toBeCloseTo(594.7, 6);
    expect(somme(SECTEURS.map((s) => s.m))).toBeCloseTo(618.1, 6);
  });

  it('reprend les faits connus : vins vers les États-Unis, électronique venue de Chine', () => {
    const vins = SECTEURS.findIndex((s) => s.id === 'vins');
    const us = PARTENAIRES.findIndex((p) => p.id === 'etatsUnis');
    const elec = SECTEURS.findIndex((s) => s.id === 'electronique');
    const chine = PARTENAIRES.findIndex((p) => p.id === 'chine');
    // Plus d'un cinquième des vins et spiritueux part aux États-Unis (3 Md€ sur 14,3 en 2025, après la baisse)
    expect(TABLEAU_2025.x[vins][us] / SECTEURS[vins].x).toBeGreaterThan(0.17);
    expect(TABLEAU_2025.m[elec][chine] / SECTEURS[elec].m).toBeGreaterThan(0.2);
  });
});

describe('Départ de la partie', () => {
  it('détaille les flux dès la création, cohérents avec les totaux', () => {
    const e = nouvelle();
    const r = resumeCommerce(e);
    const d = r.detail;
    expect(d).not.toBeNull();
    expect(d.effets).toBeNull();
    expect(somme(d.secteurs.map((s) => s.x))).toBeCloseTo(r.exportations, 6);
    expect(somme(d.secteurs.map((s) => s.m))).toBeCloseTo(r.importations, 6);
    expect(somme(d.partenaires.map((p) => p.x))).toBeCloseTo(r.exportations, 6);
    expect(somme(d.partenaires.map((p) => p.m))).toBeCloseTo(r.importations, 6);
    // L'énergie est rattachée aux pays fournisseurs de pétrole et de gaz
    expect(somme(d.partenaires.map((p) => p.energie))).toBeCloseTo(r.energie, 6);
    expect(d.ue.solde + d.horsUE.solde).toBeCloseTo(r.solde, 6);
  });

  it('retrouve les grands soldes publiés', () => {
    const r = resumeCommerce(nouvelle());
    // Chine : environ −46 Md€ ; Royaume-Uni : +13,8 ; aéronautique : environ +33 ; automobile : environ −20
    expect(partenaire(r, 'chine').soldeHorsEnergie).toBeGreaterThan(-48);
    expect(partenaire(r, 'chine').soldeHorsEnergie).toBeLessThan(-43);
    expect(partenaire(r, 'royaumeUni').soldeHorsEnergie).toBeCloseTo(14, 0);
    expect(secteur(r, 'aeronautique').solde).toBeGreaterThan(30);
    expect(secteur(r, 'automobile').solde).toBeLessThan(-18);
    expect(r.detail.dependances.find((x) => x.id === 'aimants').part).toBeCloseTo(0.98, 2);
  });
});

describe('Évolution sans décision', () => {
  it('garde la comptabilité cohérente et chiffre prix et volumes', () => {
    let e = nouvelle();
    for (let k = 0; k < 4; k++) e = jouer(e);
    const r = resumeCommerce(e);
    const d = r.detail;
    expect(somme(d.secteurs.map((s) => s.x))).toBeCloseTo(r.exportations, 6);
    // Les importations comprennent aussi l'écart de facture de l'uranium et des métaux (onglet Ressources)
    expect(somme(d.secteurs.map((s) => s.m)) + d.matieres).toBeCloseTo(r.importations, 6);
    expect(d.historique.length).toBe(e.tour - 1);
    expect(d.historique[0].px).toBeCloseTo(100, 6);
    for (const h of d.historique) for (const k of ['px', 'vx', 'pm', 'vm', 'pe', 've', 'tdc']) expect(Number.isFinite(h[k])).toBe(true);
    // Sans politique commerciale, aucun effet sur le budget
    expect(d.effets.budget.recettes).toBe(0);
    expect(Object.keys(d.effets.budget.depenses)).toHaveLength(0);
  });

  it('relie la compétitivité-prix à l\'écart d\'inflation avec la zone euro', () => {
    let e = nouvelle();
    e = jouer(e);
    // Inflation sous-jacente française (1,2 %) sous celle de la zone euro (2,4 %) : les prix relatifs baissent
    expect(e.commerce.detail.competitivite).toBeLessThan(1);
    expect(e.commerce.detail.effets.effetCompetitivite).toBeGreaterThan(0);
  });
});

describe('Politique commerciale', () => {
  it('compte les décisions en préparation', () => {
    expect(nombreDecisionsCommerce(null)).toBe(0);
    expect(nombreDecisionsCommerce({ defense: 'ferme' })).toBe(1);
    expect(nombreDecisionsCommerce({ defense: 'ferme', marches: ['inde'] })).toBe(2);
  });

  it('dépend de l\'accord des partenaires européens', () => {
    const e = nouvelle();
    expect(chanceDefense(e, 'souple')).toBe(1);
    expect(chanceDefense(e, 'offensive')).toBeLessThan(chanceDefense(e, 'ferme'));
    e.international.relations.ue = 80;
    e.international.relations.allemagne = 80;
    const haut = chanceDefense(e, 'ferme');
    e.international.relations.ue = -80;
    expect(chanceDefense(e, 'ferme')).toBeLessThan(haut);
  });

  it('réduit les importations chinoises visées, en partie produites en France, contre des prix plus élevés', () => {
    // Plusieurs graines : la Commission et les États membres suivent ou non
    let adoptee = null;
    let refusee = null;
    for (let g = 1; g <= 30 && (!adoptee || !refusee); g++) {
      const e = jouer(nouvelle({ graine: g }), { commerce: { defense: 'offensive' } });
      if (e.commerce.detail.politique.defense === 'offensive') adoptee ??= { g, e };
      else refusee ??= { g, e };
    }
    expect(adoptee).not.toBeNull();
    expect(refusee).not.toBeNull();
    expect(refusee.e.commerce.detail.politique.refus.posture).toBe('offensive');
    expect(refusee.e.journal.some((j) => j.texte.includes('ne suivent pas'))).toBe(true);

    const base = nouvelle({ graine: adoptee.g });
    // Hausse des prix étalée sur un an
    expect(somme(adoptee.e.macro.chocsPrixEnAttente)).toBeGreaterThan(0);
    expect(adoptee.e.international.relations.chine).toBeLessThan(jouer(base).international.relations.chine);
    let a = adoptee.e;
    let b = jouer(nouvelle({ graine: adoptee.g }));
    for (let k = 0; k < 3; k++) { a = jouer(a); b = jouer(b); }
    const ra = resumeCommerce(a);
    const rb = resumeCommerce(b);
    const chine = (r) => somme(SECTEURS_DEFENSE.map((s) => secteur(r, s).m * secteur(r, s).partChine));
    expect(chine(ra)).toBeLessThan(0.85 * chine(rb));
    expect(ra.detail.effets.evites).toBeGreaterThan(5);
    expect(ra.detail.effets.substitution).toBeCloseTo(0.45 * ra.detail.effets.evites, 6);
    expect(ra.detail.effets.gainManuf).toBeGreaterThan(rb.detail.effets.gainManuf + 3);
    expect(ra.detail.effets.budget.recettes).toBeCloseTo(1.2, 6);
    expect(ra.detail.effets.budget.depenses.economieFinances).toBeCloseTo(0.6, 6);
    expect(ra.detail.effets.emplois).toBeGreaterThan(rb.detail.effets.emplois);
    expect(indicateursSouverainete(a).industrieCommerce).toBeCloseTo(a.commerce.detail.effets.gainIndustrie, 9);
  });

  it('fait gagner des exportations vers les marchés prioritaires (deux au plus)', () => {
    let a = jouer(nouvelle(), { commerce: { marches: ['inde', 'golfe', 'chine'] } });
    let b = jouer(nouvelle());
    expect(a.commerce.detail.politique.marches).toEqual(['inde', 'golfe']);
    expect(a.international.relations.inde).toBe(b.international.relations.inde + MARCHES_PRIORITAIRES.relation);
    for (let k = 0; k < 2; k++) { a = jouer(a); b = jouer(b); }
    const ra = resumeCommerce(a);
    const rb = resumeCommerce(b);
    // Plein effet au bout d'un an : +4 % vers chaque marché (à compétitivité égale)
    const ratio = partenaire(ra, 'inde').x / partenaire(rb, 'inde').x;
    expect(ratio).toBeGreaterThan(1.03);
    expect(ratio).toBeLessThan(1.05);
    expect(ra.detail.effets.budget.depenses.affairesEtrangeres).toBeCloseTo(2 * MARCHES_PRIORITAIRES.cout, 9);
    // Retirer les marchés : plus de coût
    a = jouer(a, { commerce: { marches: [] } });
    expect(a.commerce.detail.effets.budget.depenses.affairesEtrangeres).toBeUndefined();
  });
});

describe('Crises commerciales', () => {
  it('un choc propre au commerce pèse sur les échanges puis sur l\'activité', () => {
    let a = nouvelle();
    let b = nouvelle();
    a = jouer(a);
    b = jouer(b);
    appliquerEffetsCommerce(a, { commerce: [{ secteur: 'vins', partenaire: 'etatsUnis', flux: 'x', valeur: -0.35, duree: 6 }, { secteur: 'aeronautique', flux: 'x', valeur: -0.07, duree: 6 }] }, 'Test');
    a = jouer(a);
    b = jouer(b);
    const ra = resumeCommerce(a);
    const rb = resumeCommerce(b);
    const perte = secteur(rb, 'vins').x - secteur(ra, 'vins').x;
    expect(perte).toBeGreaterThan(0.6);
    expect(perte).toBeLessThan(1.8);
    expect(ra.detail.effets.gainNet).toBeLessThan(rb.detail.effets.gainNet - 5);
    expect(ra.detail.chocs.length).toBe(2);
    // L'impulsion négative passe au trimestre suivant
    a = jouer(a);
    b = jouer(b);
    expect(a.macro.pibReel).toBeLessThan(b.macro.pibReel);
  });

  it('les crises déjà comptées ailleurs ne déplacent que la comptabilité', () => {
    let a = jouer(nouvelle());
    let b = jouer(nouvelle());
    appliquerLiensCommerce(a, 'secheresse', 'quelconque', 'Sécheresse');
    a = jouer(a);
    b = jouer(b);
    const ra = resumeCommerce(a);
    const rb = resumeCommerce(b);
    expect(secteur(ra, 'agroalimentaire').x).toBeLessThan(secteur(rb, 'agroalimentaire').x);
    // Seule la compétitivité-prix, appliquée à des flux un peu plus faibles, bouge à peine
    expect(ra.detail.effets.gainNet).toBeCloseTo(rb.detail.effets.gainNet, 1);
    expect(ra.detail.chocs.every((c) => c.macro === false)).toBe(true);
  });

  it('une riposte chinoise peut toujours arriver, même quand les dossiers s\'accumulent', () => {
    const e = jouer(nouvelle());
    e.commerce.detail.politique.defense = 'offensive';
    const vus = new Set();
    for (let k = 0; k < 200; k++) {
      const x = structuredClone(e);
      x.tour = 10 + k;
      x.commerce.detail.dernierEvenement = -99;
      x.evenements.enAttente = Array.from({ length: 6 }, (_, i) => ({ id: `dossier_${i}`, titre: 'Dossier', choix: [], tour: x.tour }));
      injecterEvenementsCommerce(x, 3, 1);
      for (const ev of x.evenements.enAttente.slice(6)) vus.add(ev.id);
    }
    expect([...vus]).toEqual(['riposte_chinoise']);
  });

  it('les crises commerciales se règlent comme les autres dossiers', () => {
    const e = jouer(nouvelle());
    e.commerce.detail.dernierEvenement = -99;
    e.evenements.enAttente = [];
    let x = null;
    for (let k = 0; k < 100 && !x; k++) {
      const y = structuredClone(e);
      y.tour += k;
      injecterEvenementsCommerce(y, 3, 1);
      if (y.evenements.enAttente.length) x = y;
    }
    expect(x).not.toBeNull();
    const ev = x.evenements.enAttente[0];
    expect(ev.commerce).toBe(true);
    expect(ev.choix.length).toBeGreaterThan(1);
    x.tour = e.tour;
    ev.tour = e.tour;
    const suite = jouerTour(x, { evenements: { [ev.id]: ev.choix[0].id } }, { evenementsActifs: false });
    expect(suite.evenements.historique.some((h) => h.id === ev.id)).toBe(true);
  });
});

describe('Compatibilité', () => {
  it('reprend une partie sauvegardée avant le commerce détaillé', () => {
    let e = jouer(nouvelle());
    delete e.commerce.detail;
    expect(resumeCommerce(e).detail).toBeNull();
    e = jouer(e, { commerce: { defense: 'ferme' } });
    const r = resumeCommerce(e);
    expect(r.detail).not.toBeNull();
    expect(somme(r.detail.secteurs.map((s) => s.x))).toBeCloseTo(r.exportations, 6);
  });

  it('ignore les décisions commerciales hors de France', () => {
    const e = creerPartie({ pays: 'allemagne', donnees: lire('allemagne'), contexte, graine: 3, mode: 'facile', rythme: 'semestre' });
    const suite = jouer(e, { commerce: { defense: 'offensive', marches: ['inde'] } });
    expect(resumeCommerce(suite)).toBeNull();
  });

  it('est déterministe', () => {
    const a = jouer(jouer(nouvelle(), { commerce: { defense: 'ferme', marches: ['etatsUnis'] } }));
    const b = jouer(jouer(nouvelle(), { commerce: { defense: 'ferme', marches: ['etatsUnis'] } }));
    expect(JSON.stringify(resumeCommerce(a).detail)).toBe(JSON.stringify(resumeCommerce(b).detail));
  });
});
