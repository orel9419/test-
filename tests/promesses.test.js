/**
 * Feuille de route : promesses signées, suivies chaque trimestre, jugées à
 * l'échéance. Sans promesse signée, la partie doit se dérouler exactement
 * comme avant : c'est le premier test.
 */
import { describe, it, expect } from 'vitest';
import {
  creerPartie, jouerTour, calculerScore, SUCCES, MAX_PROMESSES, MAX_LIGNES,
  feuilleDeRoute, signerFeuilleDeRoute, suiviFeuilleDeRoute, rupturesFeuilleDeRoute, peutDechirer, dechirerPromesses, renoncerPromesse,
  blocageSignature, bilanParole, effetParole, effetsPromesse, libelleIssue, valeurPromesse, groupesTexte,
} from '../src/engine/index.js';
import { PROMESSES, HAUSSES_IMPOTS, RECETTES_SANS_IMPOT } from '../src/data/promesses.js';
import { REFORMES } from '../src/data/reformes.js';
import { DOMAINES } from '../src/data/cabinet.js';
import { NOMS_GROUPES, ageTexte, reformeHausseImpot } from '../src/engine/promesses.js';
import { confianceParlementaire } from '../src/engine/parole.js';
import { domaineOnglet } from '../src/ui/bureau.js';
import france from '../countries/france.json';
import allemagne from '../countries/allemagne.json';
import etatsUnis from '../countries/etats-unis.json';
import contexte from '../countries/_contexte-mondial.json';

const DONNEES = { france, allemagne, etatsUnis };
const PAYS = Object.keys(DONNEES);
const partieDe = (pays = 'france', extra = {}) => creerPartie({ pays, donnees: DONNEES[pays], contexte, mode: 'facile', calendrier: 'horizon2050', role: 'chef_gouvernement', graine: 42, rythme: 'semestre', ...extra });
/** Comme un aperçu : ni hasard ni vote. Pour isoler l'effet d'une décision. */
const CALME = { evenementsActifs: false, sansPolitique: true, forcerReformes: true, sansPresse: true };
const jouer = (e, decisions = {}, options = CALME) => jouerTour(e, decisions, options);
/** Joue jusqu'à l'échéance de la feuille de route (décisions au premier tour seulement). */
function jusquAuVerdict(e, decisions = {}, options = CALME) {
  let x = e;
  for (let k = 0; k < 8 && x.tour <= e.promesses.echeanceTour && !x.termine; k++) x = jouer(x, k === 0 ? decisions : {}, options);
  return x;
}
const promesse = (e, id) => e.promesses.liste.find((p) => p.id === id);
const signer = (e, ...ids) => signerFeuilleDeRoute(e, ids.map((id) => (Array.isArray(id) ? { id: id[0], niveau: id[1] } : { id })));

describe('sans promesse, rien ne change', () => {
  it('l\'état ne contient aucune trace de la feuille de route', () => {
    let e = partieDe();
    for (let k = 0; k < 3; k++) e = jouerTour(e, {}, { sansPresse: true });
    expect(e.promesses).toBeUndefined();
    expect(e.resultatsTour.promesses).toBeUndefined();
    expect(effetParole(e)).toBe(0);
    expect(confianceParlementaire(e, { posture: 'pivot' })).toBe(0);
    expect(suiviFeuilleDeRoute(e)).toBeNull();
    expect(rupturesFeuilleDeRoute(e, { impots: { tva: 22 } })).toEqual([]);
    expect(calculerScore(e).parole).toBeUndefined();
  });
});

describe('le catalogue', () => {
  it('chaque promesse est complète : textes, groupes, leviers, précédent réel et sa source', () => {
    expect(new Set(PROMESSES.map((d) => d.id)).size).toBe(PROMESSES.length);
    for (const d of PROMESSES) {
      expect(['cap', 'ligne']).toContain(d.type);
      expect(DOMAINES).toHaveProperty(d.domaine);
      expect(d.icone).toBeTruthy();
      expect(Object.keys(d.groupes).length).toBeGreaterThan(0);
      for (const g of Object.keys(d.groupes)) expect(NOMS_GROUPES, `${d.id} : ${g}`).toHaveProperty(g);
      for (const l of d.leviers) expect(domaineOnglet(l.onglet), `${d.id} : ${l.onglet}`).toBeTruthy();
      expect(d.precedents.defaut).toBeTruthy();
      for (const [pays, p] of Object.entries(d.precedents)) {
        expect(['defaut', ...PAYS]).toContain(pays);
        expect(p.url).toMatch(/^https:\/\//);
        expect(p.source).toBeTruthy();
        expect(p.texte.length).toBeGreaterThan(40);
        expect(p.texte.length).toBeLessThan(200);
        expect([true, false, null]).toContain(p.tenue);
      }
      if (d.type === 'ligne') {
        expect(d.poids).toBeGreaterThan(0);
        expect(d.interdit).toBeTruthy();
        for (const pays of d.pays ?? PAYS) expect(d.contreparties?.[pays] ?? d.contrepartie, `${d.id} ${pays}`).toBeTruthy();
      } else {
        for (const pays of d.pays ?? PAYS) {
          const deux = (d.cibles ?? d.gainsPct ?? d.gains)[pays];
          expect(deux, `${d.id} ${pays}`).toHaveLength(2);
          expect(deux[1]).toBeGreaterThan(deux[0]);
        }
        expect(d.savoir).toBeTruthy();
      }
    }
  });

  it('dans chaque pays, une dizaine de promesses, et des cibles qui demandent toujours de faire mieux que la pente naturelle', () => {
    for (const pays of PAYS) {
      const p = partieDe(pays);
      const avant = JSON.stringify(p);
      const offre = feuilleDeRoute(p);
      expect(JSON.stringify(p)).toBe(avant);
      expect(offre.possible).toBe(true);
      expect(offre.echeance).toEqual({ tour: 9, annee: 2028 });
      expect(offre.propositions.length).toBeGreaterThanOrEqual(11);
      expect(offre.propositions.filter((o) => o.type === 'ligne').length).toBeGreaterThanOrEqual(4);
      for (const o of offre.propositions) {
        const textes = JSON.stringify(o);
        expect(textes, `${pays} ${o.id}`).not.toMatch(/undefined|NaN|Infinity/);
        if (o.type === 'ligne') { expect(o.slogan).toMatch(/\.$/); continue; }
        const [a, b] = o.niveaux;
        const mieux = (x, y) => (o.sens === '<=' ? x < y : x > y);
        expect(mieux(a.cible, o.tendance), `${pays} ${o.id} : ${a.cible} contre ${o.tendance}`).toBe(true);
        expect(mieux(b.cible, a.cible), `${pays} ${o.id}`).toBe(true);
        expect(b.poids).toBeGreaterThan(a.poids);
        expect(a.slogan).toMatch(/^Je .+\.$/);
      }
    }
  });

  it('ne propose que ce qui a un sens dans le pays', () => {
    const ids = (pays) => feuilleDeRoute(partieDe(pays)).propositions.map((o) => o.id);
    expect(ids('france')).toEqual(expect.arrayContaining(['sans493', 'commerce', 'reacteurs']));
    expect(ids('allemagne')).toContain('schuldenbremse');
    expect(ids('allemagne')).not.toContain('sans493');
    expect(ids('etatsUnis')).toContain('shutdown');
    expect(ids('etatsUnis')).not.toContain('schuldenbremse');
    // Presque aucun texte ne trouve de majorité au Congrès : promettre des lois y serait un piège
    expect(ids('etatsUnis')).not.toContain('textes');
    expect(ids('allemagne')).toContain('textes');
  });

  it('chaque réforme qui rapporte plus d\'un milliard de prélèvements est classée : hausse d\'impôt, ou non et pourquoi', () => {
    const oublis = [];
    for (const pays of PAYS) {
      const p = partieDe(pays);
      for (const r of REFORMES.filter((x) => x.pays === 'tous' || x.pays.includes(pays))) {
        for (const o of r.options) {
          let recettes = 0;
          try {
            const e = structuredClone(p);
            r.appliquer?.(e, o.id, { tirage: () => false, uniforme: () => 0.5, normale: () => 0 });
            const x = r.effets?.(e, o.id, 8)?.recettes;
            recettes = x ? Object.values(x).reduce((s, v) => s + v, 0) : 0;
          } catch { continue; } // une réforme qui dépend d'un état absent ici
          if (recettes > 1 && !reformeHausseImpot(pays, r.id, o.id) && !RECETTES_SANS_IMPOT[r.id]) oublis.push(`${pays} ${r.id}/${o.id} : +${recettes.toFixed(1)}`);
        }
      }
    }
    expect(oublis).toEqual([]);
    const connues = new Map(REFORMES.map((r) => [r.id, r]));
    for (const id of [...Object.keys(HAUSSES_IMPOTS), ...Object.keys(RECETTES_SANS_IMPOT)]) expect(connues.has(id), id).toBe(true);
    for (const [id, h] of Object.entries(HAUSSES_IMPOTS)) if (Array.isArray(h)) for (const o of h) expect(connues.get(id).options.some((x) => x.id === o), `${id}/${o}`).toBe(true);
  });
});

describe('signer, déchirer, renoncer', () => {
  it('signe trois promesses au plus, dont deux lignes rouges, sans toucher à l\'état d\'origine', () => {
    const p = partieDe();
    const avant = JSON.stringify(p);
    const e = signer(p, 'impots', 'ecole', 'retraite', 'chomage', 'chomage', 'inconnue', 'recherche', 'defense');
    expect(JSON.stringify(p)).toBe(avant);
    expect(e.promesses.liste).toHaveLength(MAX_PROMESSES);
    expect(e.promesses.liste.filter((x) => x.type === 'ligne')).toHaveLength(MAX_LIGNES);
    expect(e.promesses.liste.map((x) => x.id)).toEqual(['impots', 'ecole', 'chomage']);
    expect(signer(p)).toBe(p);
    expect(signer(p, 'inconnue')).toBe(p);
    // Une seule feuille de route à la fois
    expect(blocageSignature(e)).toMatch(/2028/);
    expect(signer(e, 'defense')).toBe(e);
  });

  it('se déchire sans frais tant que le tour n\'est pas joué, plus après', () => {
    const p = partieDe();
    const e = signer(p, 'impots', 'recherche');
    expect(peutDechirer(e)).toBe(true);
    expect(dechirerPromesses(e)).toEqual(p);
    const suite = jouer(e);
    expect(peutDechirer(suite)).toBe(false);
    expect(dechirerPromesses(suite)).toBe(suite);
  });

  it('l\'annonce plaît à ceux qui l\'attendaient, et s\'inscrit au journal', () => {
    const p = partieDe();
    const sans = jouer(p), avec = jouer(signer(p, 'impots'));
    const effets = effetsPromesse(promesse(avec, 'impots'), 'signee');
    for (const [g, v] of Object.entries(effets)) {
      expect(v).toBeGreaterThan(0);
      expect(avec.social.groupes[g].popularite).toBeGreaterThan(sans.social.groupes[g].popularite);
    }
    expect(avec.social.popularite).toBeGreaterThan(sans.social.popularite);
    expect(avec.journal.filter((j) => j.type === 'promesse').map((j) => j.texte)).toEqual([expect.stringContaining('Je n\'augmenterai aucun impôt.')]);
    expect(avec.resultatsTour.promesses).toEqual([expect.objectContaining({ id: 'impots', statut: 'signee' })]);
  });

  it('renoncer publiquement coûte deux fois moins que trahir, la première année seulement', () => {
    const e = jouer(signer(partieDe(), 'impots', 'defense'));
    const p = promesse(e, 'impots');
    const cout = (issue) => Object.values(effetsPromesse(p, issue)).reduce((s, v) => s + v, 0);
    expect(cout('abandonnee')).toBeLessThan(0);
    expect(cout('abandonnee') / cout('trahie')).toBeCloseTo(0.5, 1);
    const apres = renoncerPromesse(e, 'impots');
    expect(promesse(apres, 'impots').statut).toBe('abandonnee');
    expect(promesse(e, 'impots').statut).toBe('en_cours');
    expect(apres.social.popularite).toBeLessThan(e.social.popularite);
    // Une promesse abandonnée ne se trahit plus
    expect(promesse(jouer(apres, { impots: { tva: 21 } }), 'impots').statut).toBe('abandonnee');
    // Trop tard à moins d'un an de l'échéance
    let tard = e;
    while (tard.tour + 4 <= tard.promesses.echeanceTour) tard = jouer(tard);
    expect(renoncerPromesse(tard, 'impots')).toBe(tard);
  });

  it('une nouvelle feuille de route est possible après l\'échéance, et l\'ancienne reste en mémoire', () => {
    const fin = jusquAuVerdict(signer(partieDe(), 'recherche', 'paixSociale'));
    expect(fin.trimestre).toEqual({ annee: 2029, t: 1 });
    expect(suiviFeuilleDeRoute(fin)).toBeNull();
    const offre = feuilleDeRoute(fin);
    expect(offre).toMatchObject({ possible: true, echeance: { annee: 2030 } });
    const suivante = signer(fin, 'recherche');
    expect(suivante.promesses.liste).toHaveLength(3);
    expect(suiviFeuilleDeRoute(suivante).promesses).toHaveLength(1);
    expect(bilanParole(suivante)).toMatchObject({ tenues: 1, trahies: 1, jugees: 2, part: 50 });
  });
});

describe('les lignes rouges', () => {
  it('aucune hausse d\'impôt : trahie dès qu\'un taux monte, intacte s\'il baisse', () => {
    const e = signer(partieDe(), 'impots');
    const hausse = jouer(e, { impots: { tva: 21 } });
    expect(promesse(hausse, 'impots')).toMatchObject({ statut: 'trahie', motif: 'La TVA passe de 20 à 21 %.' });
    expect(libelleIssue(promesse(hausse, 'impots'))).toBe('Ligne rouge franchie');
    expect(promesse(jouer(e, { impots: { tva: 19, impotSocietes: 24 } }), 'impots').statut).toBe('en_cours');
    // Baisser puis revenir au point de départ n'est pas une hausse
    const aller = jouer(e, { impots: { tva: 19 } });
    expect(promesse(jouer(aller, { impots: { tva: 20 } }), 'impots').statut).toBe('en_cours');
    expect(promesse(jouer(aller, { impots: { tva: 20.5 } }), 'impots').statut).toBe('trahie');
  });

  it('aucune hausse d\'impôt : une réforme qui crée un prélèvement compte, une baisse de dépense non', () => {
    const e = signer(partieDe(), 'impots');
    const taxe = jouer(e, { reformes: [{ id: 'taxe_hauts_patrimoines', option: 'oui' }] });
    expect(promesse(taxe, 'impots').statut).toBe('trahie');
    expect(promesse(taxe, 'impots').motif).toMatch(/^Réforme adoptée/);
    expect(promesse(jouer(e, { budget: { defense: -5 } }), 'impots').statut).toBe('en_cours');
  });

  it('aucune hausse d\'impôt : les hausses déjà votées par la loi ne comptent pas (cotisations allemandes, 2028)', () => {
    const fin = jusquAuVerdict(signer(partieDe('allemagne'), 'impots'));
    expect(fin.impots.cotisations.taux).toBeGreaterThan(100);
    expect(promesse(fin, 'impots').statut).toBe('tenue');
  });

  it('école et hôpital protégés : une coupe franchit la ligne, l\'inflation seule non', () => {
    for (const pays of PAYS) {
      const e = signer(partieDe(pays), 'ecole');
      expect(promesse(jusquAuVerdict(e), 'ecole').statut, pays).toBe('tenue');
      const coupe = jouer(e, { budget: { education: -5 } });
      expect(promesse(coupe, 'ecole')).toMatchObject({ statut: 'trahie', motif: expect.stringMatching(/^L'éducation a perdu/) });
      expect(promesse(jouer(e, { budget: { defense: -5, justice: 5 } }), 'ecole').statut).toBe('en_cours');
    }
  });

  it('âge de la retraite : en France, il remonte tout seul en 2028 si rien n\'est voté avant', () => {
    const e = signer(partieDe(), 'retraite');
    const laisse = jusquAuVerdict(e);
    expect(promesse(laisse, 'retraite').statut).toBe('trahie');
    expect(promesse(laisse, 'retraite').finLe).toMatch(/2028/);
    expect(promesse(laisse, 'retraite').motif).toBe('L\'âge de la retraite atteint 62 ans et 10 mois.');
    const suspend = jusquAuVerdict(e, { reformes: [{ id: 'retraites_age', option: 'suspension' }] });
    expect(promesse(suspend, 'retraite').statut).toBe('tenue');
    // Ailleurs, la marche vers 67 ans est déjà votée : elle ne compte pas
    for (const pays of ['allemagne', 'etatsUnis']) expect(promesse(jusquAuVerdict(signer(partieDe(pays), 'retraite')), 'retraite').statut, pays).toBe('tenue');
    expect(ageTexte(62.75)).toBe('62 ans et 9 mois');
    expect(ageTexte(64)).toBe('64 ans');
  });

  it('pas de 49.3 : sans majorité, le budget est rejeté ; un compromis peut le faire voter ; le 49.3 trahit la promesse', () => {
    const VRAI = { evenementsActifs: false, sansPresse: true };
    const p = partieDe();
    // Sans la promesse, le jeu engage le 49.3
    expect(jouer(p, {}, VRAI).resultatsTour.budget).toMatchObject({ adopte: true, procedure: '49.3' });
    const e = signer(p, 'sans493');
    const rejet = jouer(e, {}, VRAI);
    expect(rejet.resultatsTour.budget).toMatchObject({ adopte: false });
    expect(promesse(rejet, 'sans493').statut).toBe('en_cours');
    const compromis = jouer(e, { procedureBudget: 'compromis' }, VRAI);
    expect(compromis.resultatsTour.budget).toMatchObject({ adopte: true, procedure: 'compromis' });
    expect(promesse(compromis, 'sans493').statut).toBe('en_cours');
    const force = jouer(e, { procedureBudget: '49.3' }, VRAI);
    expect(force.resultatsTour.budget.procedure).toBe('49.3');
    expect(promesse(force, 'sans493')).toMatchObject({ statut: 'trahie', motif: 'Le 49.3 a été engagé sur le budget 2027.' });
    // Les groupes qui hésitent écoutent davantage tant que la promesse tient
    expect(confianceParlementaire(rejet, { posture: 'pivot' })).toBeGreaterThan(0);
    expect(confianceParlementaire(force, { posture: 'pivot' })).toBe(0);
  });

  it('frein à l\'endettement : le réformer, c\'est le franchir', () => {
    const e = signer(partieDe('allemagne'), 'schuldenbremse');
    expect(promesse(jouer(e, { reformes: [{ id: 'schuldenbremse_reforme', option: 'regle_or' }] }), 'schuldenbremse')).toMatchObject({ statut: 'trahie', motif: 'Vous avez réformé la règle elle-même.' });
    expect(promesse(jouer(e), 'schuldenbremse').statut).toBe('en_cours');
  });

  it('paix sociale : trahie quand un mouvement éclate', () => {
    let e = signer(partieDe(), 'paixSociale');
    // Une grogne déjà forte, et des groupes prompts à descendre dans la rue
    for (const g of Object.values(e.social.groupes)) g.ancrage0 += 60;
    for (const g of Object.values(e.statique.groupes)) g.mobilisation *= 4;
    for (let k = 0; k < 4 && promesse(e, 'paixSociale').statut === 'en_cours'; k++) e = jouer(e, { budget: { education: -8, sante: -8 } }, { evenementsActifs: false, sansPresse: true });
    expect(promesse(e, 'paixSociale')).toMatchObject({ statut: 'trahie', motif: expect.stringMatching(/^Les .+ sont dans la rue/) });
    expect(e.journal.some((j) => j.type === 'promesse' && /Ligne rouge franchie/.test(j.texte))).toBe(true);
  });
});

describe('les caps', () => {
  it('sans rien faire, un cap n\'est pas tenu ; avec les moyens, il l\'est', () => {
    for (const pays of PAYS) {
      const e = signer(partieDe(pays), ['recherche', 1]);
      const cible = promesse(e, 'recherche').cible;
      expect(promesse(jusquAuVerdict(e), 'recherche').statut, pays).toBe('trahie');
      const tenue = promesse(jusquAuVerdict(e, { ciblesPIB: { recherche: cible + 0.03 } }), 'recherche');
      expect(tenue, pays).toMatchObject({ statut: 'tenue', finTour: 9 });
      expect(tenue.valeur).toBeGreaterThanOrEqual(cible - 0.006);
    }
  });

  it('un cap manqué de peu est « tenu en partie » et ne coûte rien', () => {
    const e = signer(partieDe(), ['recherche', 1]);
    const { cible, tendance } = promesse(e, 'recherche');
    const fin = jusquAuVerdict(e, { ciblesPIB: { recherche: tendance + 0.75 * (cible - tendance) } });
    expect(promesse(fin, 'recherche').statut).toBe('partielle');
    expect(effetsPromesse(promesse(fin, 'recherche'), 'partielle')).toEqual({});
    expect(fin.resultatsTour.promesses).toEqual([expect.objectContaining({ id: 'recherche', statut: 'partielle' })]);
  });

  it('lois votées : une majorité compte, le 49.3 et les décrets non', () => {
    const VRAI = { evenementsActifs: false, sansPresse: true };
    const e = signer(partieDe(), 'textes');
    const vote = jouer(e, { reformes: [{ id: 'medicaments_souverains', option: 'complet' }] }, VRAI);
    expect(vote.promesses.textes).toBe(1);
    const force = jouer(e, { reformes: [{ id: 'retraites_age', option: 'age_65' }], procedureReformes: '49.3' }, VRAI);
    expect(force.promesses.textes).toBe(0);
    expect(suiviFeuilleDeRoute(vote).promesses[0]).toMatchObject({ valeur: 1, cible: 3 });
  });

  it('tenir parole se voit dans l\'opinion et les urnes ; la trahir coûte davantage', () => {
    const e = signer(partieDe(), ['recherche', 1], 'impots');
    const tenue = jusquAuVerdict(e, { ciblesPIB: { recherche: 2.5 } });
    const trahie = jusquAuVerdict(e, { impots: { impotSocietes: 26 } });
    expect(bilanParole(tenue)).toMatchObject({ tenues: 2, trahies: 0, part: 100 });
    expect(bilanParole(trahie)).toMatchObject({ tenues: 0, trahies: 2, part: 0 });
    expect(effetParole(tenue)).toBeGreaterThan(0);
    expect(-effetParole(trahie)).toBeGreaterThan(effetParole(tenue));
    for (const p of tenue.promesses.liste) {
      const somme = (issue) => Math.abs(Object.values(effetsPromesse(p, issue)).reduce((s, v) => s + v, 0));
      expect(somme('trahie')).toBeGreaterThan(somme('tenue'));
    }
    expect(calculerScore(tenue).parole.points).toBeGreaterThan(0);
    expect(calculerScore(trahie).parole.points).toBeLessThan(0);
  });

  it('un cap audacieux rapporte plus, et coûte plus', () => {
    const p = partieDe();
    const [a, b] = [0, 1].map((n) => promesse(signer(p, ['chomage', n]), 'chomage'));
    expect(effetsPromesse(b, 'tenue').jeunes).toBeGreaterThan(effetsPromesse(a, 'tenue').jeunes);
    expect(effetsPromesse(b, 'trahie').jeunes).toBeLessThan(effetsPromesse(a, 'trahie').jeunes);
  });

  it('trois promesses tenues débloquent le trophée « Parole tenue »', () => {
    const t = SUCCES.find((s) => s.id === 'parole');
    const p = (statut) => ({ id: 'impots', statut });
    expect(t.test({ promesses: { liste: [p('tenue'), p('tenue'), p('partielle')] } })).toBe(false);
    expect(t.test({ promesses: { liste: [p('tenue'), p('tenue'), p('tenue')] } })).toBe(true);
    expect(t.test({})).toBe(false);
  });
});

describe('la vie politique', () => {
  it('en cohabitation, la feuille de route n\'a plus d\'objet, et l\'on ne signe plus', () => {
    const p = partieDe('france', { role: 'president' });
    const e = jouer(signer(p, 'impots', 'defense'));
    const c = structuredClone(e);
    c.institutions = { ...c.institutions, cohabitation: { premierMinistre: 'Test' } };
    const apres = jouer(c, { impots: { tva: 22 } });
    expect(apres.promesses.liste.map((x) => x.statut)).toEqual(['caduque', 'caduque']);
    expect(bilanParole(apres).jugees).toBe(0);
    const neuf = structuredClone(p);
    neuf.institutions = { ...neuf.institutions, cohabitation: { premierMinistre: 'Test' } };
    expect(feuilleDeRoute(neuf)).toMatchObject({ possible: false, raison: expect.stringMatching(/cohabitation/) });
  });

  it('la presse suit : signature, promesse rompue, promesse tenue', () => {
    const VRAI = { evenementsActifs: false };
    const e = jouerTour(signer(partieDe(), 'impots', 'defense'), { impots: { tva: 21 } }, VRAI);
    const sujets = e.presse.editions.at(-1).sujets.filter((s) => s.notion === 'promesse');
    expect(sujets.map((s) => s.id).sort()).toEqual(['promesse-trahie', 'promesses-signees']);
    expect(sujets.find((s) => s.id === 'promesses-signees').titre).toBe('Matignon signe deux promesses');
    for (const s of sujets) { expect(s.regards.length).toBeGreaterThanOrEqual(2); expect(JSON.stringify(s)).not.toMatch(/undefined|\{Executif\}/); }
    expect(e.presse.editions.at(-1).breves.some((b) => /Ligne rouge/.test(b.texte))).toBe(false);
  });

  it('la partie reste sérialisable et reproductible', () => {
    const e = signer(partieDe(), 'impots', ['deficit', 1], 'sans493');
    const suite = (x) => { let y = x; for (let k = 0; k < 3; k++) y = jouerTour(y, {}, {}); return y; };
    expect(JSON.stringify(suite(JSON.parse(JSON.stringify(e))))).toBe(JSON.stringify(suite(e)));
  });
});

describe('suivre et prévenir', () => {
  it('projette chaque cap avec les décisions en préparation', () => {
    const e = signer(partieDe(), ['recherche', 1], ['deficit', 0], 'impots');
    const trouver = (d) => Object.fromEntries(suiviFeuilleDeRoute(e, d).promesses.map((p) => [p.id, p]));
    const rien = trouver({});
    expect(rien.recherche).toMatchObject({ allure: 'loin', renoncable: false });
    expect(rien.impots).toMatchObject({ allure: 'bonne', alerte: null });
    const effort = trouver({ ciblesPIB: { recherche: 2.6 }, impots: { tva: 22 } });
    expect(effort.recherche.allure).toBe('bonne');
    expect(effort.recherche.projection).toBeGreaterThan(rien.recherche.projection);
    expect(effort.deficit.projection).toBeLessThan(rien.deficit.projection);
    expect(effort.impots.alerte).toMatchObject({ quand: 'maintenant', texte: expect.stringContaining('La TVA') });
  });

  it('annonce de loin la reprise de la hausse de l\'âge en 2028', () => {
    const p = suiviFeuilleDeRoute(signer(partieDe(), 'retraite')).promesses[0];
    expect(p).toMatchObject({ allure: 'loin', alerte: { quand: expect.stringMatching(/2028/) } });
  });

  it('prévient avant la validation : certaine pour un impôt, possible pour un 49.3', () => {
    const e = signer(partieDe(), 'impots', 'sans493');
    expect(rupturesFeuilleDeRoute(e, {})).toEqual([]);
    const r = rupturesFeuilleDeRoute(e, { impots: { csg: 10 }, procedureBudget: '49.3' });
    expect(r.map((x) => [x.id, x.certaine])).toEqual([['impots', true], ['sans493', false]]);
    for (const x of r) { expect(x.motif).toMatch(/\.$/); expect(Object.values(x.effets).every((v) => v < 0)).toBe(true); }
    expect(rupturesFeuilleDeRoute(e, { reformes: [{ id: 'retraites_age', option: 'age_65' }], procedureReformes: '49.3' }).map((x) => x.id)).toEqual(['sans493']);
    // Le compromis budgétaire relève les droits de succession : il faut le savoir avant
    expect(rupturesFeuilleDeRoute(e, { procedureBudget: 'compromis' }).map((x) => x.id)).toEqual(['impots']);
  });

  it('écrit les valeurs et les groupes à la française', () => {
    expect(valeurPromesse('chomage', 7.5)).toBe('7,5 %');
    expect(valeurPromesse('pouvoirAchat', 1.2)).toBe('+1,2 %');
    expect(valeurPromesse('commerce', -61.2)).toBe('−61 Md€');
    expect(valeurPromesse('emissions', 5424)).toBe('5\u202f424 Mt');
    expect(valeurPromesse('chomage', NaN)).toBe('–');
    expect(groupesTexte({ jeunes: -4, salaries: -4 })).toBe('les jeunes et les salariés');
  });
});
