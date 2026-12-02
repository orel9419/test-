/**
 * Programme « Souveraineté et puissance économique » : six réformes, plans
 * pluriannuels (annoncé, voté, dépensé), TVA « origine France », indicateurs.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, reformesDisponibles, tableauSouverainete, bilanReformes } from '../src/engine/index.js';
import { EVENEMENTS } from '../src/engine/evenements.js';
import { EVENEMENTS_SOUVERAINETE } from '../src/engine/souverainete.js';
import { etatPlan, budgetAdopte } from '../src/engine/plans.js';
import { REFORMES_SOUVERAINETE, montantExcedents, gainIndustrie, DEPART_SOUVERAINETE, PROGRAMME_SOUVERAINETE } from '../src/data/reformesSouverainete.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (pays = 'france') => creerPartie({ pays, donnees: lire(pays === 'etatsUnis' ? 'etats-unis' : pays), contexte, graine: 7, mode: 'facile', calendrier: 'horizon2050' });
const SANS = { evenementsActifs: false, sansPolitique: true, forcerReformes: true };
const jouer = (e, n, premier = {}, options = SANS) => { let x = jouerTour(e, premier, options); for (let k = 1; k < n; k++) x = jouerTour(x, {}, options); return x; };
const IDS = ['rd_excedents', 'plan_ia', 'plan_quantique', 'tva_agriculture_francaise', 'autosuffisance_alimentaire', 'industrie_22'];

describe('Catalogue du programme', () => {
  it('six réformes françaises, thème souveraineté, sources et fiche d\'impact en neuf points', () => {
    const liste = reformesDisponibles(nouvelle());
    for (const id of IDS) {
      const r = liste.find((x) => x.id === id);
      expect(r, id).toBeTruthy();
      expect(r.categorie).toBe('souverainete');
      expect(r.sources.length, id).toBeGreaterThan(1);
      expect(r.fiche.map(([t]) => t), id).toHaveLength(9);
      for (const [, texte] of r.fiche) expect(texte.length).toBeGreaterThan(20);
    }
    expect(PROGRAMME_SOUVERAINETE.map((p) => p.id)).toEqual(IDS);
    // Réservées à la France
    expect(reformesDisponibles(nouvelle('allemagne')).some((r) => IDS.includes(r.id))).toBe(false);
  });

  it('aucun événement du programme sans la réforme correspondante', () => {
    const e = nouvelle();
    for (const ev of EVENEMENTS_SOUVERAINETE) expect(ev.condition(e), ev.id).toBe(false);
    expect(EVENEMENTS.some((ev) => ev.id === 'tva_mise_en_demeure')).toBe(true);
  });
});

describe('Plan IA : annonce, crédits votés, dépense', () => {
  it('300 Md€ annoncés ; tranche votée chaque année ; dépense plafonnée par la capacité', () => {
    // Cinq trimestres : du T4 2026 (vote) au T4 2027, une seule loi de finances (2027)
    const e = jouer(nouvelle(), 5, { reformes: [{ id: 'plan_ia', option: 'emprunt' }] });
    const p = etatPlan(e, 'plan_ia');
    expect(p.enveloppe).toBe(300);
    expect(p.vote).toBeCloseTo(30, 5);              // une seule loi de finances : 2027
    expect(p.execute).toBeLessThan(p.vote);         // montée en charge : on ne dépense pas tout
    expect(p.execute).toBeGreaterThan(0);
    expect(p.execute + p.disponible + p.reserve + p.annule).toBeCloseTo(p.vote, 5);
    const ligne = bilanReformes(e).find((l) => l.id === 'plan_ia');
    expect(ligne.note).toMatch(/300 Md€ annoncés · 30,0 votés/);
    expect(ligne.solde).toBeLessThan(0);
  });

  it('seule la dépense creuse le déficit, et l\'effet sur la croissance potentielle vient avec le temps', () => {
    const base = jouer(nouvelle(), 24);
    const ia = jouer(nouvelle(), 24, { reformes: [{ id: 'plan_ia', option: 'emprunt' }] });
    expect(ia.finances.dette).toBeGreaterThan(base.finances.dette + 20);
    expect(ia.macro.croissancePotentielle).toBeGreaterThan(base.macro.croissancePotentielle + 0.02);
    expect(tableauSouverainete(ia).indicateurs.cloud).toBeGreaterThan(DEPART_SOUVERAINETE.cloudEuropeen);
  });

  it('« suspendre » n\'ouvre aucun crédit nouveau ; un budget rejeté non plus (loi spéciale)', () => {
    let e = jouer(nouvelle(), 5, { reformes: [{ id: 'plan_ia', option: 'emprunt' }] });
    const vote = etatPlan(e, 'plan_ia').vote;
    e = jouer(e, 4, { plans: { plan_ia: 'suspendre' } }); // loi de finances pour 2028
    expect(etatPlan(e, 'plan_ia').vote).toBeCloseTo(vote, 5);
    expect(e.trimestre).toEqual({ annee: 2029, t: 1 });
    // Loi spéciale : le budget 2029 a été soumis au vote et rejeté
    const x = structuredClone(e);
    x.politique.votes.push({ texte: 'Budget 2029' });
    expect(budgetAdopte(x, 2029)).toBe(false);
    const y = jouer(x, 1, { plans: { plan_ia: 'programme' } });
    expect(etatPlan(y, 'plan_ia').vote).toBeCloseTo(vote, 5);
    expect(y.journal.some((j) => /loi spéciale n'ouvre aucun crédit nouveau/.test(j.texte))).toBe(true);
    // Budget adopté : la tranche est votée
    const z = jouer(structuredClone(e), 1, { plans: { plan_ia: 'programme' } });
    expect(etatPlan(z, 'plan_ia').vote).toBeCloseTo(vote + 30, 5);
  });

  it('l\'effet de levier n\'engage que 100 Md€ publics ; le privé ne vient qu\'en partie', () => {
    const e = jouer(nouvelle(), 20, { reformes: [{ id: 'plan_ia', option: 'levier' }] });
    const p = etatPlan(e, 'plan_ia');
    expect(p.publique).toBe(100);
    expect(p.priveRealise).toBeGreaterThan(0);
    expect(p.priveRealise).toBeLessThan(p.privePrevu);
  });
});

describe('Plan quantique', () => {
  it('la filière n\'absorbe que progressivement : moins de 1 Md€ la première année', () => {
    const e = jouer(nouvelle(), 5, { reformes: [{ id: 'plan_quantique', option: 'emprunt' }] });
    const p = etatPlan(e, 'plan_quantique');
    expect(p.vote).toBeCloseTo(10, 5);
    expect(p.execute).toBeLessThanOrEqual(0.8 + 1e-9);
    expect(p.disponible).toBeGreaterThan(8);
  });
});

describe('TVA réduite sur les produits de l\'agriculture française', () => {
  it('coûte environ 3,5 Md€, fait baisser les prix, davantage avec contrôle', () => {
    const base = jouer(nouvelle(), 8);
    const sans = jouer(nouvelle(), 8, { reformes: [{ id: 'tva_agriculture_francaise', option: 'origine' }] });
    const avec = jouer(nouvelle(), 8, { reformes: [{ id: 'tva_agriculture_francaise', option: 'origine_controle' }] });
    const ligne = bilanReformes(sans).find((l) => l.id === 'tva_agriculture_francaise');
    expect(ligne.recettes).toBeLessThan(-3.3);
    expect(ligne.recettes).toBeGreaterThan(-4.5);
    expect(sans.macro.niveauPrix).toBeLessThan(base.macro.niveauPrix);
    expect(avec.macro.niveauPrix).toBeLessThan(sans.macro.niveauPrix);
    const ts = sans.reformes.actives.find((a) => a.id === 'tva_agriculture_francaise').pilotage;
    const ta = avec.reformes.actives.find((a) => a.id === 'tva_agriculture_francaise').pilotage;
    expect(ta.rep).toBeGreaterThan(ts.rep);
    const couple = (e) => e.menages.find((m) => m.id === 'couple').details.find((d) => d.cause.startsWith('TVA réduite'))?.montant ?? 0;
    expect(couple(avec)).toBeGreaterThan(couple(sans));
  });

  it('procédure européenne : étendre la baisse à l\'Union, ou l\'abroger', () => {
    const e = jouer(nouvelle(), 6, { reformes: [{ id: 'tva_agriculture_francaise', option: 'origine' }] });
    const ev = EVENEMENTS.find((x) => x.id === 'tva_mise_en_demeure');
    expect(ev.condition(e)).toBe(true);
    const avecEvenement = () => { const x = structuredClone(e); x.evenements.enAttente = [{ id: ev.id, titre: ev.titre, choix: [] }]; return x; };
    // Étendre : la baisse couvre aussi les produits européens, la procédure est close
    const etendue = jouerTour(avecEvenement(), { evenements: { [ev.id]: 'etendre' } }, SANS);
    const t = etendue.reformes.actives.find((a) => a.id === 'tva_agriculture_francaise').pilotage;
    expect(t.part).toBeCloseTo(0.9, 5);
    expect(t.procedure).toBe('close');
    expect(bilanReformes(etendue).find((l) => l.id === 'tva_agriculture_francaise').recettes).toBeLessThan(-4.3);
    // Abroger : la réforme disparaît et les prix remontent
    const abrogee = jouerTour(avecEvenement(), { evenements: { [ev.id]: 'abroger' } }, SANS);
    expect(abrogee.reformes.actives.some((a) => a.id === 'tva_agriculture_francaise')).toBe(false);
    expect(abrogee.macro.niveauPrix).toBeGreaterThan(etendue.macro.niveauPrix);
  });

  it('« toute l\'alimentation » est compatible avec le droit européen : pas de procédure', () => {
    const e = jouer(nouvelle(), 8, { reformes: [{ id: 'tva_agriculture_francaise', option: 'toute' }] });
    const t = e.reformes.actives.find((a) => a.id === 'tva_agriculture_francaise').pilotage;
    expect(t.procedure).toBe('sans_objet');
    expect(EVENEMENTS.find((x) => x.id === 'tva_mise_en_demeure').condition(e)).toBe(false);
  });
});

describe('Autosuffisance alimentaire et industrie', () => {
  it('le plan alimentaire relève l\'auto-approvisionnement et le solde agroalimentaire', () => {
    const e = jouer(nouvelle(), 40, { reformes: [{ id: 'autosuffisance_alimentaire', option: 'ambitieux' }] });
    const i = tableauSouverainete(e).indicateurs;
    expect(i.alimentaire).toBeGreaterThan(DEPART_SOUVERAINETE.alimentaire + 4);
    expect(i.alimentaire).toBeLessThan(DEPART_SOUVERAINETE.alimentaire + 10);
    expect(i.balanceAgricole).toBeGreaterThan(DEPART_SOUVERAINETE.balanceAgricole + 1);
  });

  it('l\'industrie progresse, sans atteindre 22 % du PIB', () => {
    const e = jouer(nouvelle(), 40, { reformes: [{ id: 'industrie_22', option: 'complet' }] });
    const i = tableauSouverainete(e).indicateurs;
    expect(i.industrie).toBeGreaterThan(DEPART_SOUVERAINETE.industrie + 1.5);
    expect(i.industrie).toBeLessThan(15);
    expect(gainIndustrie(e, 'complet', 400)).toBeLessThan(22 - DEPART_SOUVERAINETE.industrie);
    const ligne = bilanReformes(e).find((l) => l.id === 'industrie_22');
    expect(ligne.recettes).toBeLessThan(-8); // impôts de production et électricité à prix coûtant
    expect(ligne.emissions).toBeLessThan(0); // plus d'usines, plus d'émissions sur le territoire
  });
});

describe('Excédents réinvestis dans la recherche', () => {
  it('calcul du montant selon l\'option', () => {
    const bilan = { annee: 2030, deficit: -1, pib: 3500, regles: [{ id: 'pde', cible: 3, realise: -1, respect: true }] };
    expect(montantExcedents('excedents', bilan)).toBeCloseTo(35, 5);
    expect(montantExcedents('surprises', bilan)).toBeCloseTo(140, 5);
    expect(montantExcedents('moitie', bilan)).toBeCloseTo(70, 5);
    expect(montantExcedents('excedents', { ...bilan, deficit: 2 })).toBe(0);
  });

  it('un excédent est réinvesti au début de l\'année suivante, dans la limite de ce que la recherche absorbe', () => {
    let e = jouer(nouvelle(), 3, { reformes: [{ id: 'rd_excedents', option: 'excedents' }] });
    while (e.trimestre.t !== 4) e = jouerTour(e, {}, SANS);
    e = jouerTour(e, {}, SANS); // bilan de l'année au T4
    // Excédent fictif de 2 % du PIB pour l'année écoulée
    e.finances.dernierBilan = { ...e.finances.dernierBilan, deficit: -2 };
    e.reformes.actives.find((a) => a.id === 'rd_excedents').pilotage.derniereAnnee = null;
    e = jouerTour(e, {}, SANS);
    const r = e.reformes.actives.find((a) => a.id === 'rd_excedents').pilotage;
    const derniere = r.allocations.at(-1);
    expect(derniere.montant).toBeGreaterThan(50);
    expect(derniere.alloue).toBeLessThanOrEqual(6 + 1e-9);
    expect(derniere.auDela).toBeGreaterThan(40);
    expect(etatPlan(e, 'rd_excedents').execute).toBeGreaterThan(0);
  });
});

describe('Non-régression', () => {
  it('sans ces réformes, aucun plan et aucun effet', () => {
    const e = jouer(nouvelle(), 8);
    expect(e.plans).toBeUndefined();
    expect(e.souverainete.bonusRenseignement).toBe(0);
    for (const r of REFORMES_SOUVERAINETE) expect(e.reformes.actives.some((a) => a.id === r.id)).toBe(false);
  });
});
