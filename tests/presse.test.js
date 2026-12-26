/**
 * Revue de presse : des médias fictifs commentent les réformes et l'actualité
 * du mandat (économie, monde, élections, sondages). Le module ne fait que lire
 * l'état du jeu : il ne doit jamais changer le cours de la partie.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  creerPartie, jouerTour, resumePresse, positionMedia, mediasDuPays, prochaineElection,
  MEDIAS, ARCHETYPES, RUBRIQUES_PRESSE, TONS_PRESSE, ARCHIVES_PRESSE,
} from '../src/engine/index.js';
import { majPresse, tonDe, nombrePresse } from '../src/engine/presse.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (pays = 'france', graine = 7, mode = 'facile') => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine, mode });
const SANS = { evenementsActifs: false, sansPolitique: true };
const POLITIQUE = { evenementsActifs: false };
const jouer = (e, n, options = POLITIQUE, decisions = () => ({})) => {
  let x = e;
  for (let k = 0; k < n; k++) x = jouerTour(x, decisions(k), options);
  return x;
};
const sansPresse = (e) => { const { presse, ...reste } = e; return reste; };

/** Tous les textes d'une édition, pour les contrôles de rédaction. */
function textes(ed) {
  const t = [ed.une?.titre, ed.une?.chapo];
  for (const s of ed.sujets) {
    t.push(s.titre, s.chapo);
    for (const r of s.regards ?? []) t.push(r.titre, r.texte);
  }
  for (const b of ed.breves ?? []) t.push(b.texte ?? b.titre ?? '');
  for (const a of ed.attentes ?? []) t.push(a.texte);
  return t.filter((x) => typeof x === 'string');
}

describe('médias fictifs', () => {
  it('sept titres par pays, chacun avec un archétype connu, une ligne et une attitude de départ', () => {
    for (const pays of ['france', 'allemagne', 'etatsUnis']) {
      const liste = mediasDuPays(pays);
      expect(liste).toHaveLength(7);
      expect(new Set(liste.map((m) => m.id)).size).toBe(7);
      for (const m of liste) {
        expect(ARCHETYPES[m.archetype], `${pays} ${m.id}`).toBeTruthy();
        expect(m.ligne).toBeTruthy();
        expect(m.depart).toBeGreaterThanOrEqual(-1);
        expect(m.depart).toBeLessThanOrEqual(1);
      }
    }
    expect(MEDIAS.allemagne.map((m) => m.nom)).toContain('Der Lotse');
    expect(MEDIAS.etatsUnis.map((m) => m.nom)).toContain('Liberty Network');
  });

  it('les lignes éditoriales se contredisent sur une même réforme', () => {
    const e = nouvelle();
    const m = (id) => MEDIAS.france.find((x) => x.id === id);
    // Taxe sur les hauts patrimoines : la presse de gauche applaudit, la presse économique s'inquiète
    expect(positionMedia(e, m('tocsin'), 'taxe_hauts_patrimoines', 'oui')).toBeGreaterThan(0.15);
    expect(positionMedia(e, m('indice'), 'taxe_hauts_patrimoines', 'oui')).toBeLessThan(-0.15);
    // Retraite à 68 ans : l'inverse
    expect(positionMedia(e, m('indice'), 'retraites_age', 'age_68')).toBeGreaterThan(0.15);
    expect(positionMedia(e, m('tocsin'), 'retraites_age', 'age_68')).toBeLessThan(-0.15);
  });

  it('échelle des tons et écriture des nombres à la française', () => {
    expect(tonDe(0.6)).toBe('eloge');
    expect(tonDe(0.2)).toBe('favorable');
    expect(tonDe(0)).toBe('mitige');
    expect(tonDe(-0.2)).toBe('critique');
    expect(tonDe(-0.6)).toBe('charge');
    expect(Object.keys(TONS_PRESSE)).toEqual(expect.arrayContaining(['eloge', 'favorable', 'mitige', 'critique', 'charge', 'info']));
    expect(nombrePresse(1.25, 1)).toBe('1,3');
    expect(nombrePresse(-0.4, 1)).toBe('−0,4');
  });
});

describe('édition de départ', () => {
  it('chaque partie commence par une revue de presse : prise de fonctions et attentes des titres', () => {
    for (const pays of ['france', 'allemagne', 'etatsUnis']) {
      const e = nouvelle(pays);
      const r = resumePresse(e);
      expect(r.editions).toHaveLength(1);
      const ed = r.derniere;
      expect(ed.depart).toBe(true);
      expect(ed.tour).toBe(0);
      expect(ed.une.titre).toMatch(/Prise de fonctions/);
      expect(ed.attentes).toHaveLength(7);
      expect(ed.sondage.popularite).toBeCloseTo(e.social.popularite, 6);
      expect(ed.sondage.variation).toBe(0);
      expect(r.medias.map((m) => m.id)).toEqual(MEDIAS[pays].map((m) => m.id));
    }
  });

  it('annonce la prochaine élection nationale ou locale', () => {
    const p = prochaineElection(nouvelle());
    expect(p).toBeTruthy();
    expect(p.dans).toBeGreaterThanOrEqual(0);
    expect(p.nom).toBeTruthy();
  });
});

describe('une édition par trimestre', () => {
  const e0 = nouvelle('france', 11);
  const e = jouer(e0, 10);

  it('une Une par trimestre, archives limitées aux huit dernières éditions', () => {
    expect(e.presse.unes).toHaveLength(11);
    expect(e.presse.editions).toHaveLength(ARCHIVES_PRESSE);
    const tours = e.presse.editions.map((x) => x.tour);
    expect(tours).toEqual([...tours].sort((a, b) => a - b));
    expect(tours.at(-1)).toBe(e.tour - 1);
  });

  it('chaque édition a une Une, des sujets classés par importance et un sondage', () => {
    for (const ed of e.presse.editions) {
      expect(ed.une?.titre).toBeTruthy();
      expect(ed.sujets.length).toBeGreaterThan(0);
      const imp = ed.sujets.map((s) => s.importance);
      expect(imp).toEqual([...imp].sort((a, b) => b - a));
      for (const s of ed.sujets) {
        expect(Object.keys(RUBRIQUES_PRESSE)).toContain(s.rubrique);
        for (const r of s.regards ?? []) {
          expect(MEDIAS.france.map((m) => m.id)).toContain(r.media);
          expect(Object.keys(TONS_PRESSE)).toContain(r.ton);
        }
      }
      expect(ed.sondage).toBeTruthy();
      expect(ed.breves.length).toBeLessThanOrEqual(6);
    }
  });

  it('la variation du sondage est celle du baromètre de popularité', () => {
    const ed = e.presse.editions.at(-1);
    const h = e.historique;
    expect(ed.sondage.variation).toBeCloseTo(h.at(-1).popularite - h.at(-2).popularite, 6);
    expect(ed.sondage.marge).toBeGreaterThan(1.5);
    expect(ed.sondage.marge).toBeLessThan(3.2);
    for (const i of ed.sondage.instituts) expect(Math.abs(i.valeur - ed.sondage.popularite)).toBeLessThan(8);
  });

  it('l\'attitude des titres envers l\'exécutif reste bornée', () => {
    for (const m of resumePresse(e).medias) {
      expect(m.attitude).toBeGreaterThanOrEqual(-1);
      expect(m.attitude).toBeLessThanOrEqual(1);
    }
  });
});

describe('neutralité vis-à-vis du jeu', () => {
  it('la presse ne change rien au déroulé de la partie', () => {
    const plan = (k) => (k === 0 ? { reformes: [{ id: 'rabot_niches', option: 'oui' }] } : {});
    const avec = jouer(nouvelle('france', 5), 6, POLITIQUE, plan);
    const sans = jouer(nouvelle('france', 5), 6, { ...POLITIQUE, sansPresse: true }, plan);
    expect(sans.presse.editions).toHaveLength(1);
    expect(avec.presse.editions.length).toBeGreaterThan(1);
    expect(sansPresse(avec)).toEqual(sansPresse(sans));
  });

  it('même graine, mêmes décisions : mêmes journaux', () => {
    const a = jouer(nouvelle('allemagne', 3), 4);
    const b = jouer(nouvelle('allemagne', 3), 4);
    expect(a.presse).toEqual(b.presse);
  });

  it('les simulations sans vie politique ne publient pas de journal', () => {
    const e = jouer(nouvelle(), 3, SANS);
    expect(e.presse.editions).toHaveLength(1);
  });
});

describe('réformes commentées', () => {
  it('une réforme adoptée est commentée par les sept titres, avec des tons opposés', () => {
    const e = jouerTour(nouvelle('france', 9), { reformes: [{ id: 'retraites_age', option: 'age_68' }] }, { evenementsActifs: false, forcerReformes: true });
    const ed = e.presse.editions.at(-1);
    const sujet = ed.sujets.find((s) => s.reforme?.id === 'retraites_age');
    expect(sujet, ed.sujets.map((s) => s.titre).join(' | ')).toBeTruthy();
    expect(sujet.titre).toMatch(/Réforme adoptée/);
    expect(sujet.regards).toHaveLength(7);
    const ton = (id) => TONS_PRESSE[sujet.regards.find((r) => r.media === id).ton].valeur;
    expect(ton('indice')).toBeGreaterThan(0);
    expect(ton('tocsin')).toBeLessThan(0);
    expect(sujet.chapo).toMatch(/Accueil de la presse/);
  });

  it('les mots suivent les chiffres : un scrutin local ne se « gagne » pas, une petite baisse n\'est pas une chute', () => {
    const avant = nouvelle('france', 4);
    const edition = (prepare) => { const x = jouerTour(avant, {}, SANS); prepare(x); return majPresse(x, avant, {}).sujets; };
    const municipales = edition((x) => x.elections.historique.push({ tour: avant.tour, type: 'municipales', nom: 'Élections municipales', victoireCamp: true, resultats: [], resume: 'Les maires sortants résistent : votre camp 19 %.' }));
    expect(municipales.find((s) => s.id.startsWith('election-municipales')).titre).toBe('Élections municipales : votre camp résiste');
    const sondage = (delta) => edition((x) => { x.social.popularite = avant.social.popularite + delta; }).find((s) => s.id === 'sondage').titre;
    expect(sondage(-2)).toMatch(/recule à/);
    expect(sondage(-6)).toMatch(/chute à/);
    const prochain = jouer(nouvelle('allemagne', 5), 1).presse.editions.at(-1).sujets.find((s) => s.id.startsWith('agenda-') && s.rubrique === 'elections');
    expect(prochain.titre).toMatch(/^Prochain scrutin/);
  });

  it('une réforme rejetée devient un revers en une', () => {
    const avant = nouvelle('france', 4);
    const apres = jouerTour(avant, {}, SANS);
    apres.resultatsTour = { ...(apres.resultatsTour ?? {}), reformes: [{ id: 'retraites_age', option: 'age_65', erreur: 'Rejetée' }] };
    const ed = majPresse(apres, avant, { reformes: [{ id: 'retraites_age', option: 'age_65' }] });
    const sujet = ed.sujets.find((s) => s.reforme?.id === 'retraites_age');
    expect(sujet.reforme.rejet).toBe(true);
    expect(sujet.titre).toMatch(/^Revers/);
    expect(sujet.regards.length).toBeGreaterThanOrEqual(2);
  });
});

describe('rédaction', () => {
  it('aucun texte vide, « undefined », « NaN » ou gabarit non rempli, dans les trois pays', () => {
    for (const pays of ['france', 'allemagne', 'etatsUnis']) {
      for (const graine of [2, 13]) {
        const e = jouer(nouvelle(pays, graine, 'normal'), 8, { evenementsActifs: true });
        for (const ed of e.presse.editions) {
          for (const t of textes(ed)) {
            expect(t.trim(), `${pays} ${ed.trimestre}`).not.toBe('');
            expect(t, `${pays} ${ed.trimestre}`).not.toMatch(/undefined|NaN|null|\{[a-zA-Z]+\}|\s{2,}| \.$/);
          }
          for (const sj of ed.sujets) {
            // Pas de « Dernière minute : Alerte : … » (les deux-points d'un nom cité entre guillemets ne comptent pas)
            expect(sj.titre.replace(/«[^»]*»/g, '«»').split(' : ').length, sj.titre).toBeLessThanOrEqual(2);
          }
        }
      }
    }
  });

  it('une sauvegarde d\'avant la revue de presse reprend sans erreur', () => {
    const vieille = nouvelle('etatsUnis', 6);
    delete vieille.presse;
    const e = jouerTour(vieille, {}, POLITIQUE);
    expect(e.presse.editions).toHaveLength(1);
    expect(e.presse.editions[0].tour).toBe(vieille.tour);
    expect(resumePresse(e).derniere.sujets.length).toBeGreaterThan(0);
    expect(resumePresse(vieille)).toBeNull();
  });

  it('la presse pèse peu dans la sauvegarde (archives bornées)', () => {
    const e = jouer(nouvelle('france', 8), 20);
    const taille = JSON.stringify(e.presse).length;
    expect(taille).toBeLessThan(90_000);
    expect(taille / JSON.stringify(e).length).toBeLessThan(0.4);
  });
});
