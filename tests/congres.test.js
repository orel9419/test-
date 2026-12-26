/**
 * États-Unis : chaque texte est jugé sur son contenu, les impôts se votent au Congrès, et le Congrès
 * de l'autre parti envoie ses propres lois au président.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, previsionPolitique, reformesDisponibles, voieProbable, impotsVotes, alternancePossible, prendreLaReleve } from '../src/engine/index.js';
import { congresAdverse, passerOutreVeto, voterAuCongres, voterBudget } from '../src/engine/politique.js';
import { malusCamp } from '../src/engine/objectifs.js';
import { changerTauxLegal, decrireChangementImpot } from '../src/engine/fiscalite.js';
import { congresElu, prochainScrutin, voteBudgetPendantLeTour } from '../src/engine/calendrier.js';
import { pageHistoire } from '../src/engine/histoire.js';
import { conseils } from '../src/engine/conseiller.js';
import { EVENEMENTS_CONGRES } from '../src/data/evenementsCongres.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const donnees = lire('etats-unis'), contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'etatsUnis', donnees, contexte, graine: 1, mode: 'intermediaire', ...options });
const calme = { evenementsActifs: false };
const sieges = (e) => Object.fromEntries(e.politique.groupes.map((g) => [g.id, g.sieges]));
/** Partie menée jusqu'au trimestre demandé, sans décision ni dossier. */
const jusqua = (e, annee, t) => { while (e.trimestre.annee < annee || (e.trimestre.annee === annee && e.trimestre.t < t)) e = jouerTour(e, {}, calme); return e; };
/** Pose un dossier du Congrès sur le bureau du président, puis joue le tour avec la réponse. */
const repondre = (e, id, choix) => {
  const x = structuredClone(e);
  x.evenements.enAttente = [{ id, titre: EVENEMENTS_CONGRES.find((d) => d.id === id).titre, tour: x.tour }];
  return jouerTour(x, { evenements: { [id]: choix } }, calme);
};

const depart = nouvelle();
const elu = jusqua(nouvelle(), 2027, 2); // le Congrès élu le 3 novembre 2026 siège depuis janvier

describe('le contenu décide du vote', () => {
  it('chaque réforme a son propre résultat', () => {
    const votes = reformesDisponibles(depart).filter((r) => r.vote).map((r) => voterAuCongres(depart, [{ id: r.id, option: r.options[0].id }]));
    expect(new Set(votes.map((v) => `${v.pour}/${v.senat.pour}`)).size).toBeGreaterThan(8);
    for (const v of votes) {
      expect(v.pour + v.contre).toBe(depart.politique.groupes.reduce((s, g) => s + g.sieges, 0));
      expect(v.senat.pour).toBeGreaterThanOrEqual(0);
      expect(v.senat.pour).toBeLessThanOrEqual(100);
    }
  });
  it('les aides à l\'assurance santé passent la Chambre mais pas les 60 voix du Sénat, comme en janvier 2026', () => {
    const { voie, vote } = voieProbable(depart, { id: 'aca_subventions', option: 'retablir' }); // réel : 230 contre 196, puis 51 voix sur 60
    expect(vote.adopte).toBe(true);
    expect(vote.senat.pour).toBeLessThan(60);
    expect(vote.pour).toBeGreaterThan(218);
    expect(vote.pour).toBeLessThan(255);
    expect(voie).toBe('reconciliation');
  });
  it('un même impôt sur les plus riches est refusé par le Congrès sortant, accepté par le suivant', () => {
    const texte = { id: 'taxe_hauts_patrimoines', option: 'oui' };
    expect(voieProbable(depart, texte).voie).toBeNull();
    expect(voieProbable(elu, texte).voie).toBe('reconciliation');
  });
});

describe('les impôts se votent', () => {
  it('sauf les droits de douane, que le président décide', () => {
    expect(impotsVotes(depart)).toEqual(['impotRevenu', 'cotisations', 'impotSocietes', 'accisesEnergie']);
    const e = jouerTour(depart, { impots: { droitsDouane: 8 } }, calme);
    expect(e.impots.droitsDouane.taux).toBe(8);
    expect(e.resultatsTour.impots ?? []).toHaveLength(0);
  });
  it('impôt sur les sociétés à 15 % : bloqué par la voie ordinaire, voté par réconciliation, une seule fois par exercice', () => {
    const impots = { impotSocietes: 15 };
    const refus = jouerTour(depart, { impots }, calme);
    expect(refus.impots.impotSocietes.taux).toBe(21);
    expect(refus.resultatsTour.impots).toEqual([expect.objectContaining({ id: 'impotSocietes', adopte: false })]);
    const prevu = previsionPolitique(depart, { impots, procedureReformes: 'reconciliation' }).texte;
    expect(prevu.reconciliation.adopte && prevu.reconciliation.senat >= 50).toBe(true);
    const oui = jouerTour(depart, { impots, procedureReformes: 'reconciliation' }, calme);
    expect(oui.impots.impotSocietes.taux).toBe(15);
    expect(oui.resultatsTour.impots[0]).toMatchObject({ adopte: true, texte: 'Impôt sur les sociétés : taux porté de 21 à 15 %' });
    const encore = jouerTour(oui, { impots: { impotSocietes: 14 }, procedureReformes: 'reconciliation' }, calme);
    expect(encore.impots.impotSocietes.taux).toBe(15);
    expect(encore.resultatsTour.alertes.map((a) => a.texte).join(' ')).toMatch(/déjà été adoptée pour l'exercice 2027/);
  });
  it('les cotisations de Social Security restent hors de la réconciliation (règle Byrd)', () => {
    const taux = depart.impots.cotisations.taux;
    const e = jouerTour(depart, { impots: { cotisations: taux * 0.95, impotSocietes: 15 }, procedureReformes: 'reconciliation' }, calme);
    expect(e.impots.cotisations.taux).toBe(taux);
    expect(e.impots.impotSocietes.taux).toBe(15);
    expect(e.resultatsTour.alertes.map((a) => a.texte).join(' ')).toMatch(/Règle Byrd/);
  });
  it('la prévision annonce ce que le tour décide', () => {
    for (const base of [depart, elu]) for (const taux of [15, 18, 25, 28]) for (const procedureReformes of ['vote', 'reconciliation']) {
      const d = { impots: { impotSocietes: taux }, procedureReformes };
      const { texte } = previsionPolitique(base, d);
      const passe = procedureReformes === 'vote' ? texte.adopte && texte.senat.pour >= 60 : !!texte.reconciliation?.adopte && texte.reconciliation.senat >= 50 && texte.reconciliationDisponible;
      expect(jouerTour(base, d, calme).impots.impotSocietes.taux === taux, `${taux} ${procedureReformes}`).toBe(passe);
    }
  });
  it('un taux changé par une loi antérieure devient la nouvelle référence, sans effacer le choix du joueur', () => {
    const e = nouvelle();
    e.impots.impotSocietes.taux = 23; // +2 points décidés par le joueur
    changerTauxLegal(e, 'impotSocietes', 20);
    expect(e.impots.impotSocietes).toMatchObject({ tauxRef: 20, taux: 22, tauxDepart: 21 });
    expect(decrireChangementImpot('impotRevenu', 100, 95)).toBe('Impôt sur le revenu : baisse de 5 %');
  });
});

describe('le calendrier réel du Congrès', () => {
  it('le résultat du 3 novembre 2026 est connu ; il s\'installe en janvier 2027', () => {
    expect(congresElu(depart).resultat).toBeTruthy();
    expect(prochainScrutin(depart, ['mi_mandat', 'congres', 'presidentielle']).annee).toBe(2028);
    const g = sieges(depart);
    expect(g.REP + g.FREEDOM).toBeGreaterThan(g.DEM);
    const apres = jusqua(nouvelle(), 2027, 1);
    expect(sieges(apres).DEM).toBe(260);
    expect(sieges(apres).REP + sieges(apres).FREEDOM).toBe(175);
    expect([apres.politique.senat.DEM, apres.politique.senat.REP]).toEqual([56, 44]);
    expect(congresAdverse(apres)).toBe(true);
  });
  it('les crédits provisoires expirent en mars 2027 : le Congrès vote encore ce trimestre-là, puis chaque été', () => {
    let e = depart;
    const votes = [];
    while (e.trimestre.annee < 2029) { if (voteBudgetPendantLeTour(e)) votes.push(`${e.trimestre.annee}T${e.trimestre.t}`); e = jouerTour(e, {}, calme); }
    expect(votes).toContain('2027T1');
    expect(votes).toContain('2027T3');
    expect(votes).toContain('2028T3');
    expect(votes).not.toContain('2027T2');
  });
  it('à défaut de budget complet, la prévision dit si un financement provisoire passerait, et le conseil suit', () => {
    const mars = jusqua(nouvelle(), 2027, 1);
    const prevision = previsionPolitique(mars, {});
    const { budget } = prevision;
    // Congrès démocrate : pas de majorité pour les crédits du président, une très large pour reconduire ceux de l'an passé
    expect(budget.adopte && budget.senat >= 60).toBe(false);
    expect(budget.provisoire.adopte).toBe(true);
    expect(budget.provisoire.pour).toBeGreaterThan(budget.pour);
    expect(budget.provisoire.senat).toBeGreaterThanOrEqual(60);
    const avis = (decisions) => conseils(mars, prevision, decisions).filter((c) => /budget complet|budget ne passe pas/.test(c.titre));
    expect(avis({})).toHaveLength(1);
    expect(avis({})[0]).toMatchObject({ niveau: 'attention', titre: 'Pas de majorité pour votre budget complet' });
    // Exiger le budget complet, c'est risquer la fermeture : le conseil devient une alerte
    expect(avis({ procedureBudget: 'complet' })[0]).toMatchObject({ niveau: 'alerte', titre: 'Le budget ne passe pas en l\'état' });
    // Et le tour fait ce que la prévision annonçait
    const apres = jouerTour(mars, {}, calme);
    expect(apres.resultatsTour.budget).toMatchObject({ adopte: true, procedure: 'cr' });
    expect(apres.politique.shutdown).toBeFalsy();
    const bloque = jouerTour(mars, { procedureBudget: 'complet' }, calme);
    expect(bloque.resultatsTour.budget.adopte).toBe(false);
    expect(bloque.politique.shutdown).toBeTruthy();
  });
  it('un veto pèse sur les crédits votés le même semestre : la prévision, le conseil et l\'historique le disent', () => {
    const mars = jusqua(nouvelle(), 2027, 1);
    mars.evenements.enAttente = [{ id: 'congres_medicaid', titre: 'Medicaid', tour: mars.tour }];
    const jouer = (choix, procedureBudget = 'auto') => {
      const d = { evenements: { congres_medicaid: choix }, procedureBudget };
      const prevision = previsionPolitique(mars, d);
      const apres = jouerTour(mars, d, calme);
      return { d, prevision, b: prevision.budget, apres, credits: apres.politique.votes.filter((v) => v.tour === mars.tour && v.texte.startsWith('Crédits')) };
    };
    // Signer ou négocier : les crédits de l'an passé sont reconduits sans mal
    for (const choix of ['signer', 'negocier']) {
      const { b, apres, credits } = jouer(choix);
      expect(b.provisoire.adopte).toBe(true);
      expect(b.prixDuVeto).toBeUndefined();
      expect(apres.politique.shutdown).toBeFalsy();
      expect(credits).toHaveLength(1);
      expect(credits[0].senat).toBeGreaterThanOrEqual(60);
    }
    // Refuser : l'autre parti bloque tout, et le joueur en est prévenu avant de valider
    const veto = jouer('veto');
    expect(veto.b.provisoire.adopte).toBe(false);
    expect(veto.b.prixDuVeto).toBe(true);
    const alerte = conseils(mars, veto.prevision, veto.d).find((c) => /budget ne passe pas/.test(c.titre));
    expect(alerte.niveau).toBe('alerte');
    expect(alerte.texte).toMatch(/prix de votre veto/);
    expect(veto.apres.politique.shutdown).toBeTruthy();
    // La Chambre vote le texte, le Sénat l'arrête : l'historique ne le dit pas « adopté »
    expect(veto.credits.map((v) => [v.texte, v.adopte])).toEqual([["Crédits de l'exercice 2027", true], ["Crédits de l'exercice 2027 (Sénat)", false]]);
    expect(veto.credits[0].senat).toBe(veto.credits[1].pour);
    expect(veto.credits[1].pour + veto.credits[1].contre).toBe(100);
    // Un compromis coûte des crédits, mais il réunit les deux partis quand la loi est signée
    const accord = jouer('signer', 'compromis');
    expect(accord.b.compromis.adopte).toBe(accord.apres.resultatsTour.budget.adopte);
    expect(accord.b.compromis.pour).toBeGreaterThan(accord.b.pour);
  });
  it('aucun vote de crédits ne réunit plus de 92 % des élus', () => {
    for (const mode of ['facile', 'intermediaire', 'expert']) for (const base of [nouvelle({ mode }), jusqua(nouvelle({ mode }), 2027, 3)]) {
      const e = structuredClone(base);
      for (const g of e.politique.groupes) g.concessions = 3;
      const { vote, senat } = voterBudget(e, 'auto');
      expect(vote.pour).toBeLessThanOrEqual(0.92 * (vote.pour + vote.contre + vote.abstention) + 1);
      expect(senat.pour).toBeLessThanOrEqual(92);
    }
  });
});

describe('le Congrès de l\'autre parti envoie ses lois', () => {
  const dossiers = (e, fin) => { const l = []; while (e.trimestre.annee < fin && !e.termine) { for (const v of e.evenements.enAttente) if (v.id.startsWith('congres_')) l.push({ id: v.id, tour: v.tour ?? e.tour }); e = jouerTour(e, { evenements: { congres_medicaid: 'veto', congres_droits_douane: 'veto' } }); } return l; };
  it('au plus un par an, chacun une seule fois, et seulement quand il tient les deux chambres', () => {
    const l = dossiers(nouvelle({ graine: 3 }), 2029);
    expect(l.length).toBeGreaterThan(0);
    expect(new Set(l.map((x) => x.id)).size).toBe(l.length);
    expect(l.every((x) => ['congres_medicaid', 'congres_droits_douane'].includes(x.id))).toBe(true);
    for (let i = 1; i < l.length; i++) expect(l[i].tour - l[i - 1].tour).toBeGreaterThanOrEqual(4);
    expect(EVENEMENTS_CONGRES.every((d) => !d.condition(depart))).toBe(true); // Congrès sortant : du parti du président
  });
  it('signer : la loi s\'applique, et l\'autre parti s\'en souvient', () => {
    const e = repondre(elu, 'congres_medicaid', 'signer');
    expect(e.depensesTemporaires).toEqual(expect.arrayContaining([expect.objectContaining({ poste: 'sante', valeur: 90 })]));
    expect(e.politique.loisCongresAdverse).toBe((elu.politique.loisCongresAdverse ?? 0) + 1);
    const negocie = repondre(elu, 'congres_medicaid', 'negocier');
    expect(negocie.depensesTemporaires).toEqual(expect.arrayContaining([expect.objectContaining({ poste: 'sante', valeur: 35 })]));
    const dem = (x) => x.politique.groupes.find((g) => g.id === 'DEM').concessions;
    expect(dem(e)).toBeGreaterThan(dem(negocie));
    expect(dem(negocie)).toBeGreaterThan(dem(repondre(elu, 'congres_medicaid', 'veto')));
  });
  it('un veto tient tant que le Congrès ne réunit pas les deux tiers des deux chambres', () => {
    const e = repondre(elu, 'congres_medicaid', 'veto');
    expect(e.depensesTemporaires.some((d) => d.valeur === 90)).toBe(false);
    expect(e.politique.vetos).toEqual([expect.objectContaining({ tient: true })]);
    expect(e.journal.at(-1) && e.journal.some((j) => /Votre veto tient/.test(j.texte))).toBe(true);
    expect(pageHistoire(e).chronologie.some((c) => /veto/i.test(c.texte))).toBe(true);
    const v = passerOutreVeto(elu, { social: 0.5, rigueur: -0.3 });
    expect(v).toMatchObject({ seuil: 290, seuilSenat: 67, adopte: false });
  });
  it('un président lâché par son propre camp voit son veto surmonté : la loi s\'applique quand même', () => {
    const x = structuredClone(elu);
    x.social.popularite = 1;
    for (const g of x.politique.groupes) if (g.id !== 'DEM') g.axes = { social: 1, rigueur: -1 };
    expect(passerOutreVeto(x, { social: 0.5, rigueur: -0.3 }).adopte).toBe(true);
    const e = repondre(x, 'congres_medicaid', 'veto');
    expect(e.politique.vetos[0].tient).toBe(false);
    expect(e.depensesTemporaires.some((d) => d.valeur === 90)).toBe(true);
  });
  it('signer la loi sur les droits de douane rend au Congrès le vote des prochaines hausses', () => {
    const e = repondre(elu, 'congres_droits_douane', 'signer');
    expect(e.impots.droitsDouane.taux).toBe(2.5);
    expect(impotsVotes(e)).toContain('droitsDouane');
    expect(jouerTour(e, { impots: { droitsDouane: 10 } }, calme).impots.droitsDouane.taux).toBe(2.5);
  });
  it('mêmes règles pour un président démocrate face à un Congrès républicain', () => {
    let battue = null;
    for (let graine = 1; graine < 30 && !battue; graine++) {
      let x = nouvelle({ graine, mode: 'facile', calendrier: 'horizon2050', rythme: 'semestre' });
      for (let i = 0; i < 12 && !battue && !x.termine; i++) { x = jouerTour(x, {}); if (alternancePossible(x)) battue = x; }
    }
    const e = prendreLaReleve(battue);
    for (const g of e.politique.groupes) g.sieges = { REP: 205, FREEDOM: 30, DEM: 200 }[g.id];
    Object.assign(e.politique.senat, { REP: 55, DEM: 45 });
    e.politique.gouvernementDivise = true;
    expect(e.politique.partiPresident).toBe('DEM');
    expect(congresAdverse(e)).toBe(true);
    const revenu = e.impots.impotRevenu.taux, societes = e.impots.impotSocietes.taux;
    const signe = repondre(e, 'congres_baisse_impots', 'signer');
    expect(signe.impots.impotRevenu.taux).toBeCloseTo(revenu * 0.95, 0);
    expect(signe.impots.impotSocietes.taux).toBe(societes - 2);
    const veto = repondre(e, 'congres_baisse_impots', 'veto');
    expect(veto.impots.impotSocietes.taux).toBe(societes);
    expect(veto.politique.vetos).toHaveLength(1);
  });
});

describe('le soutien de son propre parti', () => {
  it('coûte jusqu\'à trois points à la présidentielle quand il se dérobe', () => {
    const avec = (s) => { const e = structuredClone(depart); e.politique.groupes.find((g) => g.id === 'REP').satisfaction = s; return malusCamp(e); };
    expect(avec(1)).toBe(0);
    expect(avec(0.8)).toBe(0);
    expect(avec(0.3)).toBeCloseTo(1, 6);
    expect(avec(-2)).toBe(3);
  });
});
