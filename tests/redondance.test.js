/**
 * Moins de redondance : les rendez-vous annuels (sommet Choose France, sommet
 * de l'OTAN) reprennent le dernier choix sans redemander chaque année ; les
 * événements saisonniers gardent leur fréquence au rythme semestriel ; la
 * presse et le conseiller évitent de répéter la même chose d'un tour à l'autre.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, conseils, continuerPartie, reconductionDe } from '../src/engine/index.js';
import { genererEvenements, EVENEMENTS } from '../src/engine/evenements.js';
import { creerAleatoire } from '../src/engine/aleatoire.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 7, calendrier: 'horizon2050', mode: 'intermediaire', rythme: 'semestre', ...options });

/** Joue jusqu'à `annee` (trimestre `t` inclus) en suivant chaque tour ; `choix(e)` donne les choix d'événements. */
function jouerJusqua(e, annee, t = 4, choix = () => ({}), suivre = () => {}) {
  let n = 0;
  while ((e.trimestre.annee < annee || (e.trimestre.annee === annee && e.trimestre.t <= t)) && n++ < 120) {
    if (e.termine) {
      if (e.issue?.type !== 'defaite') break;
      e = continuerPartie(e);
    }
    e = jouerTour(e, { evenements: choix(e) });
    suivre(e);
  }
  return e;
}

/** Fréquence d'apparition d'un événement sur `n` tirages, depuis l'état `e` (cartes et reconductions). */
function frequence(e, id, n, options) {
  let k = 0;
  for (let i = 1; i <= n; i++) {
    const x = structuredClone(e);
    genererEvenements(x, creerAleatoire(i * 7919), 1, { max: 99, ...options });
    if ([...x.evenements.enAttente, ...(x.evenements.reconduits ?? [])].some((ev) => ev.id === id)) k += 1;
  }
  return k / n;
}

describe('Sommet Choose France : un choix reconduit, pas une question chaque année', () => {
  it('pose la question en 2027, reconduit le format ensuite, et la repose cinq ans plus tard', () => {
    const vus = [];
    const e = jouerJusqua(nouvelle(), 2032, 2, () => ({}), (x) => {
      for (const ev of x.evenements.enAttente) if (ev.id === 'choose_france') vus.push({ annee: x.trimestre.annee, carte: true });
      for (const ev of x.evenements.reconduits ?? []) if (ev.id === 'choose_france') vus.push({ annee: x.trimestre.annee, carte: false, choix: ev.choixReconduit });
    });
    const sommets = e.evenements.historique.filter((h) => h.id === 'choose_france');
    // Un sommet par an de 2027 à 2032
    expect(sommets.length).toBe(6);
    expect(sommets[0].reconduit).toBeFalsy();
    expect(sommets.slice(1, 5).every((h) => h.reconduit)).toBe(true);
    expect(sommets[5].reconduit).toBeFalsy(); // 2032 : la question est reposée
    // Une carte à trancher seulement en 2027 et en 2032
    expect(vus.filter((v) => v.carte).length).toBe(2);
    expect(vus.filter((v) => !v.carte).every((v) => v.choix === 'grand_format')).toBe(true);
    // Le journal signale la reconduction
    expect(e.journal.some((j) => /^Sommet Choose France à Versailles \(choix reconduit\) — /.test(j.texte))).toBe(true);
  });

  it('applique un nouveau choix demandé pendant une reconduction, puis le reconduit', () => {
    let change = false;
    const e = jouerJusqua(nouvelle(), 2029, 4, (x) => {
      if (!change && (x.evenements.reconduits ?? []).some((ev) => ev.id === 'choose_france')) { change = true; return { choose_france: 'fermes' }; }
      return {};
    });
    const sommets = e.evenements.historique.filter((h) => h.id === 'choose_france');
    expect(sommets.map((h) => h.choix)).toEqual(['grand_format', 'fermes', 'fermes']);
    expect(sommets[1].reconduit).toBeFalsy(); // un changement compte comme une décision
    expect(sommets[2].reconduit).toBe(true);
    const r = reconductionDe(e, 'choose_france');
    expect(r).toMatchObject({ choix: 'fermes', annee: 2028, revision: 2033 });
  });

  it('ne prend pas la place d\'un autre dossier', () => {
    let e = jouerJusqua(nouvelle(), 2027, 2);
    expect(reconductionDe(e, 'choose_france')?.choix).toBe('grand_format');
    // Un an plus tard, au deuxième trimestre : le sommet est reconduit même sans aucune place pour les dossiers
    e = structuredClone(e);
    e.trimestre = { annee: 2028, t: 2 };
    e.tour += 4;
    genererEvenements(e, creerAleatoire(3), 1, { max: 0, calendrierSeulement: true });
    expect(e.evenements.enAttente).toEqual([]);
    expect(e.evenements.reconduits.map((x) => x.id)).toContain('choose_france');
  });
});

describe('Événements saisonniers au rythme semestriel', () => {
  const base = () => {
    const e = nouvelle();
    e.trimestre = { annee: 2030, t: 3 };
    e.evenements = { enAttente: [], historique: [], reconduits: [] };
    return e;
  };

  it('un événement possible aux deux trimestres a deux fois plus de chances, un événement d\'été non', () => {
    const e = base();
    const scandale1 = frequence(e, 'scandale', 600, { trimestres: 1 });
    const scandale2 = frequence(e, 'scandale', 600, { trimestres: 2 });
    expect(scandale1).toBeGreaterThan(0.025);
    expect(scandale1).toBeLessThan(0.08);
    expect(scandale2).toBeGreaterThan(0.07);
    expect(scandale2).toBeLessThan(0.14);
    // Canicule (troisième trimestre seulement, 30 %) : pas doublée par le semestre
    const secheresse = frequence(e, 'secheresse', 600, { trimestres: 2 });
    expect(secheresse).toBeGreaterThan(0.24);
    expect(secheresse).toBeLessThan(0.36);
  });

  it('le sommet de l\'OTAN garde sa fréquence prévue (six années sur dix)', () => {
    const otan = frequence(base(), 'sommet_otan', 600, { trimestres: 2 });
    expect(otan).toBeGreaterThan(0.52);
    expect(otan).toBeLessThan(0.68);
  });

  it('un engagement OTAN n\'augmente plus la défense une fois les 3,5 % du PIB atteints', () => {
    const def = EVENEMENTS.find((x) => x.id === 'sommet_otan');
    const engager = def.choix.find((c) => c.id === 'engager');
    const e = base();
    const avant = e.budget.defense.variationVolume ?? 0;
    engager.effets(e);
    expect(e.budget.defense.variationVolume).toBe(avant + 5);
    const riche = base();
    riche.budget.defense.montant = 0.036 * riche.macro.pibNominal;
    const v = riche.budget.defense.variationVolume ?? 0;
    const eff = engager.effets(riche);
    expect(riche.budget.defense.variationVolume ?? 0).toBe(v);
    expect(eff.texte).toMatch(/objectif de 3,5 % est tenu/);
  });
});

describe('Dégradation de la note : une réponse vaut pour l\'année', () => {
  const avecDegradation = (ilYa) => {
    const e = nouvelle();
    e.trimestre = { annee: 2030, t: 3 };
    e.notation.degradationRecente = { agence: 'Moody\'s', note: 'A2', tour: e.tour };
    e.evenements = { enAttente: [], historique: ilYa === null ? [] : [{ id: 'degradation_note', choix: 'plan', tour: e.tour - ilYa }], reconduits: [] };
    genererEvenements(e, creerAleatoire(5), 1, { max: 99, trimestres: 2 });
    return e.evenements.enAttente.find((x) => x.id === 'degradation_note');
  };

  it('nomme l\'agence et la note dans le titre', () => {
    expect(avecDegradation(null)?.titre).toBe('Notation : Moody\'s abaisse la note à A2');
  });

  it('ne redemande pas de trancher dans les douze mois', () => {
    expect(avecDegradation(2)).toBeUndefined();
    expect(avecDegradation(4)).toBeDefined();
  });
});

describe('Une partie longue moins répétitive', () => {
  // Partie passive jusqu'en 2050 (graine 7 : crise de la dette puis bac à sable)
  const editions = [];
  let fin = null;
  fin = jouerJusqua(nouvelle(), 2050, 4, () => ({}), (x) => { const ed = x.presse?.editions?.at(-1); if (ed) editions.push(ed); });

  it('Choose France et l\'OTAN ne demandent une décision qu\'une fois tous les cinq ans', () => {
    const decisions = (id) => fin.evenements.historique.filter((h) => h.id === id && !h.reconduit).length;
    expect(decisions('choose_france')).toBeLessThanOrEqual(6);
    expect(decisions('sommet_otan')).toBeLessThanOrEqual(6);
    expect(fin.evenements.historique.filter((h) => h.id === 'choose_france').length).toBeGreaterThanOrEqual(20);
  });

  it('la presse n\'annonce plus le sommet reconduit, ni en brève', () => {
    const agenda = editions.filter((ed) => ed.sujets.some((s) => s.id === 'alerte-choose_france')).length;
    expect(agenda).toBeLessThanOrEqual(6);
    expect(editions.some((ed) => (ed.breves ?? []).some((b) => /choix reconduit/.test(b.texte)))).toBe(false);
  });

  it('un sondage stable ne reprend pas le titre de l\'édition précédente', () => {
    const forme = (t) => t.replace(/\d+/g, '#');
    const stables = new Set(['Sondage : la popularité de l\'exécutif stable à # %', 'Baromètre : l\'exécutif toujours à # % d\'opinions favorables']);
    for (let i = 1; i < editions.length; i++) {
      const a = editions[i - 1].sujets.find((s) => s.id === 'sondage');
      const b = editions[i].sujets.find((s) => s.id === 'sondage');
      if (a && b && stables.has(forme(a.titre))) expect(forme(b.titre)).not.toBe(forme(a.titre));
    }
  });

  it('le G7 dit sur quoi porte l\'accord ou l\'échec', () => {
    const g7 = editions.flatMap((ed) => ed.sujets.filter((s) => s.id === 'g7'));
    expect(g7.length).toBeGreaterThan(5);
    for (const s of g7) expect(s.titre).toMatch(/ sur | pour rien/);
  });

  it('les titres des médias ne reprennent pas ceux des deux éditions précédentes quand la réserve le permet', () => {
    let reprises = 0, total = 0;
    for (let i = 2; i < editions.length; i++) {
      const recents = new Set(editions.slice(i - 2, i).flatMap((ed) => ed.sujets.flatMap((s) => (s.regards ?? []).map((r) => r.titre))));
      for (const s of editions[i].sujets) for (const r of s.regards ?? []) { total += 1; if (recents.has(r.titre)) reprises += 1; }
    }
    expect(total).toBeGreaterThan(200);
    expect(reprises / total).toBeLessThan(0.15);
  });

  it('une crise de la dette qui dure n\'est rappelée qu\'une fois par an au journal', () => {
    const tours = fin.journal.filter((j) => j.texte.startsWith('Crise de la dette')).map((j) => j.tour);
    expect(tours.length).toBeGreaterThan(0);
    for (let i = 1; i < tours.length; i++) expect(tours[i] - tours[i - 1]).toBeGreaterThanOrEqual(2);
  });
});

describe('Conseiller : les dossiers déjà tranchés ne sont plus rappelés', () => {
  it('compte seulement les événements sans réponse', () => {
    let e = nouvelle();
    let n = 0;
    while (!e.evenements.enAttente.some((ev) => !ev.grandRendezVous) && n++ < 20) e = jouerTour(e, {});
    const enAttente = e.evenements.enAttente;
    expect(enAttente.length).toBeGreaterThan(0);
    expect(conseils(e, null, { evenements: {} }).some((c) => c.cle === 'evenements' || c.cle === 'rendezvous')).toBe(true);
    const tous = Object.fromEntries(enAttente.map((ev) => [ev.id, ev.choix[0].id]));
    expect(conseils(e, null, { evenements: tous }).some((c) => c.cle === 'evenements' || c.cle === 'rendezvous')).toBe(false);
  });
});
