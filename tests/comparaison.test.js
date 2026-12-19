/**
 * Comparer des parties : fiche légère de chaque partie (resumerPartie),
 * comparaison au même trimestre ou au dernier trimestre joué, réformes
 * communes et propres, courbes alignées sur un axe des trimestres commun.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import { resumerPartie, comparerParties, seriesComparees, rangTrimestre, INDICATEURS_COMPARAISON } from '../src/engine/comparaison.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (graine = 21) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine, mode: 'facile', calendrier: 'horizon2050' });
const auto = (e) => Object.fromEntries(e.evenements.enAttente.map((x) => [x.id, x.choix?.[0]?.id ?? x.options?.[0]?.id]));
/** Joue n trimestres ; « premier » donne les décisions du premier trimestre. */
const jouer = (e, n, premier = {}) => {
  for (let k = 0; k < n && !e.termine; k++) e = jouerTour(e, { ...(k === 0 ? premier : {}), evenements: auto(e) }, { forcerReformes: true });
  return e;
};
/** Fiche fabriquée à la main, pour les cas limites. */
const fiche = (trimestres, valeurs = {}, reformes = [], extra = {}) => ({ pays: 'france', graineDepart: 5, series: { trimestres, ...valeurs }, reformes, ...extra });

describe('Fiche d\'une partie (resumerPartie)', () => {
  it('résume une partie qui commence : départ, code de partie, score provisoire, fiche légère', () => {
    const e = nouvelle(21);
    const r = resumerPartie(e);
    expect(r).toMatchObject({ pays: 'france', nomPays: 'France', tour: 1, termine: false, graineDepart: 21 });
    expect(r.series.trimestres).toEqual(['Départ']);
    expect(r.score.provisoire).toBe(true);
    expect(r.reformes).toEqual([]);
    // Unités : en % du PIB pour les finances publiques, des niveaux plausibles pour la France
    expect(r.series.dette[0]).toBeGreaterThan(100);
    expect(r.series.dette[0]).toBeLessThan(130);
    expect(r.series.interets[0]).toBeGreaterThan(1.5);
    expect(r.series.interets[0]).toBeLessThan(4);
    expect(r.series.depenses[0]).toBeGreaterThan(50);
    expect(r.series.recettes[0]).toBeLessThan(r.series.depenses[0]);
    expect(JSON.stringify(r).length).toBeLessThan(5000);
  });

  it('suit la partie trimestre après trimestre ; le code de partie ne change plus', () => {
    const e = jouer(nouvelle(21), 5, { reformes: [{ id: 'heures_sup_100', option: 'zero_charges' }], procedureReformes: '49.3' });
    const r = resumerPartie(e);
    expect(r.tour).toBe(6);
    expect(r.series.trimestres).toHaveLength(6);
    expect(r.series.trimestres.slice(0, 2)).toEqual(['Départ', 'T4 2026']);
    expect(r.dernierTrimestre).toBe(r.series.trimestres.at(-1));
    for (const ind of INDICATEURS_COMPARAISON.filter((i) => r.series[i.id])) expect(r.series[ind.id]).toHaveLength(6);
    expect(e.graine).not.toBe(21); // la graine courante évolue à chaque trimestre…
    expect(r.graineDepart).toBe(21); // … mais le code de partie reste celui du départ
    expect(r.reformes.map((x) => x.id)).toContain('heures_sup_100');
    expect(r.reformes.find((x) => x.id === 'heures_sup_100').trimestre).toBe('T4 2026');
  });

  it('résiste aux sauvegardes anciennes ou incomplètes', () => {
    const e = nouvelle(3);
    delete e.historique; delete e.electricite; delete e.graineDepart; delete e.reformes;
    const r = resumerPartie(e);
    expect(r.series).toEqual({ trimestres: [] });
    expect(r.graineDepart).toBeNull();
    expect(r.reformes).toEqual([]);
  });
});

describe('Comparer deux parties', () => {
  // Même code de partie, deux politiques : A joue 3 trimestres, B en joue 5
  const base = nouvelle(21);
  const A = resumerPartie(jouer(base, 3, { reformes: [{ id: 'heures_sup_100', option: 'zero_charges' }], procedureReformes: '49.3' }));
  const B = resumerPartie(jouer(base, 5, { reformes: [{ id: 'heures_sup_100', option: 'plafond' }, { id: 'retraites_age', option: 'age_65' }], procedureReformes: '49.3' }));

  it('au même trimestre par défaut : la comparaison équitable', () => {
    const c = comparerParties([A, B]);
    expect(c.quand).toBe('commune');
    expect(c.dateCommune).toBe(A.dernierTrimestre);
    expect(c.dates).toEqual([A.dernierTrimestre, A.dernierTrimestre]);
    expect(c.memeDepart).toBe(true);
    expect(c.memePays).toBe(true);
    // Les deux parties partent du même point : mêmes valeurs de départ
    const dette = c.lignes.find((l) => l.id === 'dette');
    expect(dette.depart[0]).toBe(dette.depart[1]);
    expect(c.victoires).toHaveLength(2);
    expect(c.victoires[0] + c.victoires[1]).toBeLessThanOrEqual(c.lignes.length);
  });

  it('au dernier trimestre joué de chacune, sur demande', () => {
    const c = comparerParties([A, B], { quand: 'derniere' });
    expect(c.quand).toBe('derniere');
    expect(c.dates).toEqual([A.dernierTrimestre, B.dernierTrimestre]);
  });

  it('réformes : communes (options différentes) et propres à une partie', () => {
    const c = comparerParties([A, B]);
    const hs = c.reformes.find((l) => l.id === 'heures_sup_100');
    expect(hs.commune).toBe(true);
    expect(hs.memeOption).toBe(false);
    expect(c.reformesCommunes).toBeGreaterThanOrEqual(1);
    const retraites = c.reformes.find((l) => l.id === 'retraites_age');
    expect(retraites.parPartie[0]).toBeNull();
    expect(retraites.parPartie[1]).not.toBeNull();
    expect(c.reformesPropres[1]).toBeGreaterThanOrEqual(1);
  });

  it('courbes alignées : la partie la plus courte s\'arrête plus tôt', () => {
    const s = seriesComparees([A, B], 'dette');
    expect(s.etiquettes).toEqual(B.series.trimestres);
    expect(s.series[0]).toHaveLength(s.etiquettes.length);
    expect(s.series[0].slice(-2)).toEqual([null, null]);
    expect(s.series[1].every((v) => typeof v === 'number')).toBe(true);
  });
});

describe('Règles de la comparaison', () => {
  it('meilleure valeur : le sens de chaque indicateur, la cible d\'inflation, aucune pour la dépense', () => {
    const t = ['Départ', 'T4 2026'];
    const a = fiche(t, { chomage: [7.5, 7.1], inflation: [1.5, 2.4], depenses: [57, 55], popularite: [30, 41] });
    const b = fiche(t, { chomage: [7.5, 7.6], inflation: [1.5, 1.7], depenses: [57, 59], popularite: [30, 41.2] });
    const c = comparerParties([a, b]);
    const ligne = (id) => c.lignes.find((l) => l.id === id);
    expect(ligne('chomage').meilleurs).toEqual([0]); // plus bas vaut mieux
    expect(ligne('inflation').meilleurs).toEqual([1]); // 1,7 % est plus proche de 2 % que 2,4 %
    expect(ligne('depenses').meilleurs).toEqual([]); // un choix politique, pas un score
    expect(ligne('popularite').meilleurs).toEqual([]); // 41 et 41,2 : égales à l'arrondi affiché
    expect(c.victoires).toEqual([1, 1]);
  });

  it('une seule valeur connue : personne n\'est déclaré meilleur', () => {
    const c = comparerParties([fiche(['Départ'], { dette: [115] }), fiche(['Départ'], {})]);
    expect(c.lignes.find((l) => l.id === 'dette').meilleurs).toEqual([]);
  });

  it('réformes adoptées après la date comparée : exclues', () => {
    const t = ['Départ', 'T4 2026', 'T1 2027', 'T2 2027', 'T3 2027'];
    const a = fiche(t.slice(0, 3), {}, [{ id: 'x', nom: 'Réforme X', option: 'Option 1', trimestre: 'T4 2026' }]);
    const b = fiche(t, {}, [{ id: 'x', nom: 'Réforme X', option: 'Option 2', trimestre: 'T1 2027' }, { id: 'y', nom: 'Réforme Y', option: null, trimestre: 'T3 2027' }]);
    const memeDate = comparerParties([a, b]);
    expect(memeDate.dateCommune).toBe('T1 2027');
    expect(memeDate.reformes.map((l) => l.id)).toEqual(['x']);
    expect(memeDate.reformesPropres).toEqual([0, 0]);
    const finale = comparerParties([a, b], { quand: 'derniere' });
    expect(finale.reformes.map((l) => l.id)).toEqual(['x', 'y']);
    expect(finale.reformesPropres).toEqual([0, 1]);
  });

  it('codes de partie différents, pays différents, partie sans historique', () => {
    expect(comparerParties([fiche(['Départ']), fiche(['Départ'], {}, [], { graineDepart: 6 })]).memeDepart).toBe(false);
    expect(comparerParties([fiche(['Départ']), fiche(['Départ'], {}, [], { pays: 'allemagne' })]).memePays).toBe(false);
    expect(comparerParties([fiche(['Départ']), fiche(['Départ'], {}, [], { graineDepart: null })]).memeDepart).toBe(false);
    const vide = comparerParties([fiche(['Départ', 'T4 2026'], { dette: [115, 116] }), fiche([], {})]);
    expect(vide.dateCommune).toBeNull();
    expect(vide.quand).toBe('derniere'); // aucun trimestre commun : chacune à son dernier trimestre
  });

  it('même code mais réglages différents : mode, rôle, effets des réformes, durée', () => {
    const r = (extra) => fiche(['Départ'], {}, [], { mode: 'facile', role: 'chef_gouvernement', intensite: 'realiste', horizon: 2050, ...extra });
    expect(comparerParties([r(), r()]).reglagesDifferents).toEqual([]);
    expect(comparerParties([r(), r({ mode: 'expert' })]).reglagesDifferents).toEqual(['mode']);
    expect(comparerParties([r(), r({ role: 'president', intensite: 'accentuee' })]).reglagesDifferents).toEqual(['role', 'intensite']);
    // Sans horizon, la partie dure un mandat : c'est une différence, pas une inconnue
    expect(comparerParties([r(), r({ horizon: null })]).reglagesDifferents).toEqual(['horizon']);
    // Un réglage inconnu (fiche ancienne) n'est pas compté comme une différence ; les anciens noms de modes sont normalisés
    expect(comparerParties([r(), r({ intensite: null })]).reglagesDifferents).toEqual([]);
    expect(comparerParties([r({ mode: 'intermediaire' }), r({ mode: 'realiste' })]).reglagesDifferents).toEqual([]);
    expect(comparerParties([r(), r({ mode: 'expert' })]).memeDepart).toBe(true); // même code : la note signale les réglages
  });

  it('fiche réelle : intensité des réformes et mode retenus', () => {
    const e = creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 9, mode: 'facile', calendrier: 'horizon2050', intensite: 'accentuee' });
    expect(resumerPartie(e)).toMatchObject({ mode: 'facile', intensite: 'accentuee', horizon: 2050 });
    expect(resumerPartie(nouvelle(9)).intensite).toBe('realiste');
  });

  it('axe des trimestres : ordre chronologique, libellés inconnus écartés', () => {
    expect(rangTrimestre('Départ')).toBeLessThan(rangTrimestre('T4 2026'));
    expect(rangTrimestre('T4 2026')).toBeLessThan(rangTrimestre('T1 2027'));
    expect(Number.isNaN(rangTrimestre('<script>'))).toBe(true);
    const s = seriesComparees([fiche(['T1 2027', 'Départ', '???'], { dette: [2, 1, 9] }), fiche(['Départ', 'T4 2026'], { dette: [1, 1.5] })], 'dette');
    expect(s.etiquettes).toEqual(['Départ', 'T4 2026', 'T1 2027']);
    expect(s.series).toEqual([[1, null, 2], [1, 1.5, null]]);
  });
});
