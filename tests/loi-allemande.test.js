/**
 * Allemagne : comité de coalition, Bundestag, Bundesrat. Chaque texte est jugé sur son contenu.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, jouerTour, continuerPartie, previsionPolitique, parcoursLoi, contreparties, laenderActuels, voixAcquises, reformesDisponibles, projectionRegionale, soliditePouvoir } from '../src/engine/index.js';
import { changerGouvernementRegional, gouvernementRegional, PART_CONCILIATION } from '../src/engine/loiAllemande.js';
import { trouverReforme } from '../src/engine/reformes.js';
import { allies, allieMecontent, engagementsDe, installerCoalition, nomAllies, phraseAllies } from '../src/engine/coalition.js';
import { EVENEMENTS } from '../src/data/evenements.js';
import { VAGUES_REGIONALES, LAENDER } from '../src/data/laender.js';
import { tempsForts } from '../src/ui/compteRendu.js';
import { scenesDuTour } from '../src/ui/scenes.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const donnees = lire('allemagne');
const contexte = lire('_contexte-mondial');
const nouvelle = (options = {}) => creerPartie({ pays: 'allemagne', donnees, contexte, graine: 5, mode: 'intermediaire', ...options });
const calme = { evenementsActifs: false };
const seule = (id, option = trouverReforme(id, 'allemagne').options[0].id) => [{ id, option }];

const AGE_68 = seule('rente_alter', 'age_68');
const FORTUNE = seule('taxe_hauts_patrimoines');
const HEURES_SUP = seule('mehrarbeit_steuerfrei');
const TVA = seule('tva_sociale');
const SURTAXE = seule('surtaxe_grandes_entreprises');
const FREIN = seule('schuldenbremse_reforme');

describe('le comité de coalition', () => {
  const e = nouvelle();
  it('le SPD refuse la retraite à 68 ans, mais pas l\'indexation qu\'il a négociée', () => {
    const p = parcoursLoi(e, AGE_68);
    expect(p.coalition.accord).toBe(false);
    expect(p.adopte).toBe(false);
    expect(p.raison).toMatch(/SPD bloque le texte au comité de coalition, à cause de ce qu'il prévoit sur les retraites/);
    expect(parcoursLoi(e, seule('rente_alter', 'esperance_vie')).adopte).toBe(true);
  });
  it('une contrepartie dans la même loi fait accepter ce que le SPD refuse seul', () => {
    expect(parcoursLoi(e, [...AGE_68, ...SURTAXE]).adopte).toBe(true);
  });
  it('un SPD choyé accepte davantage, un SPD maltraité accepte moins', () => {
    const avis = (satisfaction) => { const x = structuredClone(e); x.politique.coalition.satisfaction = satisfaction; return parcoursLoi(x, AGE_68).coalition.avis; };
    expect(avis(90)).toBeGreaterThan(avis(45));
    expect(avis(20)).toBeLessThan(avis(45));
  });
  it('quand la coalition est rompue, il n\'y a plus de veto, mais plus de majorité garantie non plus', () => {
    const x = structuredClone(e);
    x.politique.coalition.rompue = true;
    const p = parcoursLoi(x, AGE_68);
    expect(p.coalition.accord).toBe(true);
    expect(p.bundestag.detail.find((d) => d.id === 'SPD').vote).toBe('contre');
    expect(p.adopte).toBe(false);
    expect(p.raison).toMatch(/Rejet au Bundestag/);
  });
});

describe('le vote du Bundestag', () => {
  const e = nouvelle();
  it('chaque texte a son propre résultat, proche des votes réels de 2025 et 2026', () => {
    // Pour, réellement : 318 (retraites), 321 (aide minimale), 316 (budget 2027) sur 328 sièges de la coalition
    for (const l of [seule('grundsicherung'), seule('rente_alter', 'fin_rente_63'), seule('rente_cotisation_2028')]) {
      const { pour, contre, abstention } = parcoursLoi(e, l).bundestag;
      expect(pour).toBeGreaterThanOrEqual(316);
      expect(pour).toBeLessThanOrEqual(328);
      expect(pour + contre + abstention).toBe(e.politique.sieges);
    }
    const resultats = new Set(reformesDisponibles(e).filter((r) => r.vote).map((r) => { const v = parcoursLoi(e, seule(r.id)).bundestag; return `${v.pour}-${v.contre}`; }));
    expect(resultats.size).toBeGreaterThan(8);
  });
  it('un texte contraire à la CDU/CSU crée des frondeurs chez elle, et l\'opposition de gauche peut le voter', () => {
    const { detail, pour } = parcoursLoi(e, FORTUNE).bundestag;
    const g = (id) => detail.find((d) => d.id === id);
    expect(g('CDUCSU').defections).toBeGreaterThan(10);
    expect(g('SPD').defections).toBe(0);
    expect([g('GRUENE').vote, g('LINKE').vote]).toEqual(['pour', 'pour']);
    expect(pour).toBeGreaterThan(400);
  });
});

describe('le Bundesrat', () => {
  const e = nouvelle();
  it('seize Länder, 69 voix, 24 acquises au départ', () => {
    const l = laenderActuels(e);
    expect(l).toHaveLength(16);
    expect(l.reduce((s, x) => s + x.voix, 0)).toBe(69);
    expect(voixAcquises(e)).toBe(24);
    expect(e.politique.bundesrat).toMatchObject({ soutien: 24, majorite: 35, deuxTiers: 46 });
  });
  it('n\'est saisi que pour les impôts partagés avec les Länder et pour la Loi fondamentale', () => {
    for (const r of reformesDisponibles(e).filter((x) => x.vote)) {
      const def = trouverReforme(r.id, 'allemagne');
      const p = parcoursLoi(e, seule(r.id, r.options[0].id));
      if (p.coalition.accord) expect(!!p.bundesrat || !!p.revision, r.id).toBe(!!def.bundesrat || !!def.majoriteRenforcee);
    }
  });
  it('un Land divisé s\'abstient, et une abstention vaut un refus', () => {
    const p = parcoursLoi(e, FORTUNE);
    const vote = (nom) => p.bundesrat.detail.find((l) => l.nom === nom).vote;
    expect(vote('Basse-Saxe')).toBe('pour'); // SPD et Verts
    expect(vote('Rhénanie-du-Nord-Westphalie')).toBe('abstention'); // CDU et Verts
    expect(vote('Saxe-Anhalt')).toBe('contre'); // AfD
    expect(p.bundesrat.pour + p.bundesrat.contre + p.bundesrat.abstention).toBe(69);
    expect(p.adopte).toBe(false);
    expect(p.raison).toMatch(/Bundesrat refuse \(18 voix sur 35 nécessaires\)/);
  });
  it('réviser la Loi fondamentale demande deux tiers des deux chambres', () => {
    const p = parcoursLoi(e, FREIN);
    expect(p.revision.requis).toBe(420);
    expect(p.revision.bundesrat.requis).toBe(46);
    expect(p.adopte).toBe(p.bundestag.pour >= 420 && p.revision.bundesrat.pour >= 46);
    const x = structuredClone(e);
    x.politique.groupes.find((g) => g.id === 'GRUENE').axes = { rigueur: 1, social: -1 };
    expect(parcoursLoi(x, FREIN).raison).toMatch(/deux tiers non atteinte au Bundestag/);
  });
  it('dans un même texte, seule la partie fiscale tombe quand les Länder refusent', () => {
    const p = parcoursLoi(e, [...FORTUNE, ...SURTAXE]);
    expect(p.rejetees).toEqual(['taxe_hauts_patrimoines']);
  });
});

describe('le compromis avec les Länder', () => {
  const jouer = (procedureReformes) => jouerTour(nouvelle(), { reformes: HEURES_SUP, procedureReformes }, calme);
  it('sans compromis, le texte est rejeté ; avec, il passe réduit de moitié', () => {
    const refus = jouer('vote');
    expect(refus.reformes.actives).toHaveLength(0);
    expect(refus.resultatsTour.reformes[0].erreur).toMatch(/Bundesrat refuse/);
    const oui = jouer('conciliation');
    expect(oui.reformes.actives[0]).toMatchObject({ id: 'mehrarbeit_steuerfrei', facteur: PART_CONCILIATION });
    expect(oui.resultatsTour.reformes[0]).toMatchObject({ erreur: null, compromis: true });
    const recit = JSON.stringify(tempsForts(nouvelle(), oui));
    expect(recit).toMatch(/Les Länder ont accepté un compromis/);
  });
  it('la mesure coûte deux fois moins cher qu\'adoptée en entier', () => {
    const cout = (options) => {
      let e = jouerTour(nouvelle(), { reformes: HEURES_SUP, procedureReformes: 'conciliation' }, { ...calme, ...options });
      for (let k = 0; k < 9; k++) e = jouerTour(e, {}, { ...calme, sansPolitique: true });
      return e.travail.coutBudgetaire;
    };
    const plein = cout({ sansPolitique: true, forcerReformes: true });
    expect(plein).toBeCloseTo(1.5, 1);
    expect(cout({})).toBeCloseTo(plein * PART_CONCILIATION, 2);
  });
  it('une hausse de TVA négociée n\'est que d\'un point', () => {
    const e = nouvelle();
    e.politique.coalition.satisfaction = 100;
    expect(parcoursLoi(e, TVA).coalition.accord).toBe(true);
    expect(parcoursLoi(e, TVA).bundesrat.adopte).toBe(false);
    let x = jouerTour(e, { reformes: TVA, procedureReformes: 'conciliation' }, calme);
    const avant = x.impots.tva.taux;
    for (let k = 0; k < 3; k++) x = jouerTour(x, {}, calme);
    expect(x.impots.tva.taux - avant).toBeCloseTo(1, 6);
  });
  it('n\'est pas possible quand trop de Länder sont hostiles, ni pour la Loi fondamentale', () => {
    expect(parcoursLoi(nouvelle(), FORTUNE, 'conciliation').adopte).toBe(false);
  });
});

describe('les contreparties proposées', () => {
  it('chacune fait vraiment passer le texte en entier', () => {
    for (const mode of ['facile', 'intermediaire', 'expert']) {
      const e = nouvelle({ mode });
      for (const texte of [AGE_68, TVA, FORTUNE, HEURES_SUP, seule('gel_prestations')]) {
        const l = contreparties(e, texte);
        expect(l.length, `${mode} ${texte[0].id}`).toBeGreaterThan(0);
        expect(l.length).toBeLessThanOrEqual(3);
        for (const c of l) expect(parcoursLoi(e, [...texte, { id: c.id, option: c.option }]).adopte, `${texte[0].id} + ${c.id}`).toBe(true);
      }
    }
  });
  it('rien à proposer quand le texte passe déjà', () => {
    expect(contreparties(nouvelle(), SURTAXE)).toEqual([]);
    expect(contreparties(nouvelle(), [])).toEqual([]);
  });
});

describe('prévision et résultat', () => {
  it('le tour applique exactement ce que la prévision annonçait', () => {
    for (const [reformes, procedureReformes] of [[AGE_68, 'vote'], [[...AGE_68, ...SURTAXE], 'vote'], [FORTUNE, 'conciliation'], [HEURES_SUP, 'conciliation'], [FREIN, 'vote'], [[...FORTUNE, ...SURTAXE], 'vote']]) {
      const e = nouvelle();
      const { loi } = previsionPolitique(e, { reformes, procedureReformes }).texte;
      const apres = jouerTour(e, { reformes, procedureReformes }, calme);
      const adoptees = apres.resultatsTour.reformes.filter((r) => !r.erreur).map((r) => r.id).sort();
      expect(adoptees).toEqual(reformes.map((r) => r.id).filter((id) => !loi.rejetees.includes(id)).sort());
    }
  });
  it('un texte bloqué par la coalition n\'est jamais mis aux voix', () => {
    const e = jouerTour(nouvelle(), { reformes: AGE_68 }, calme);
    expect(e.resultatsTour.vote).toBeNull();
    expect(e.politique.votes.filter((v) => v.texte === 'Réformes')).toHaveLength(0);
  });
  it('ne pas relever le barème de l\'impôt ne demande aucun vote', () => {
    const r = reformesDisponibles(nouvelle()).find((x) => x.id === 'gel_bareme');
    expect(r).toMatchObject({ vote: false, vehicule: 'aucun' });
  });
});

describe('les gouvernements régionaux', () => {
  it('la règle retrouve les gouvernements formés après de vrais scrutins', () => {
    expect(gouvernementRegional({ CDUCSU: 29.7, GRUENE: 30.2, AFD: 18.8, SPD: 5.5 }, ['GRUENE', 'CDUCSU'])).toEqual(['GRUENE', 'CDUCSU']); // Bade-Wurtemberg 2026
    expect(gouvernementRegional({ CDUCSU: 31, SPD: 25.9, AFD: 19.5, GRUENE: 7.9 }, ['SPD', 'GRUENE'])).toEqual(['CDUCSU', 'SPD']); // Rhénanie-Palatinat 2026
    expect(gouvernementRegional({ AFD: 43.8, CDUCSU: 17.2, SPD: 9.3, GRUENE: 8.9, LINKE: 8.6 }, ['CDUCSU', 'SPD'])).toEqual(['AFD']); // Saxe-Anhalt 2026, en minorité
    expect(gouvernementRegional({ AFD: 32.8, CDUCSU: 23.6, BSW: 15.8, LINKE: 13.1, SPD: 6.1, GRUENE: 3.2 }, ['LINKE', 'SPD', 'GRUENE'])).toEqual(['CDUCSU', 'BSW', 'SPD']); // Thuringe 2024, en minorité
  });
  it('un parti majoritaire gouverne seul, quel qu\'il soit ; les sortants restent s\'ils gardent la majorité', () => {
    expect(gouvernementRegional({ SPD: 47, CDUCSU: 25, AFD: 15 }, ['SPD'])).toEqual(['SPD']);
    expect(gouvernementRegional({ AFD: 47, CDUCSU: 25, SPD: 15 }, ['CDUCSU', 'SPD'])).toEqual(['AFD']);
    expect(gouvernementRegional({ CDUCSU: 34, GRUENE: 20, SPD: 21, AFD: 15 }, ['CDUCSU', 'GRUENE'])).toEqual(['CDUCSU', 'GRUENE']);
  });
  it('Berlin change de gouvernement en janvier 2027, et la coalition perd quatre voix', () => {
    let e = nouvelle();
    while (e.trimestre.annee < 2027) e = jouerTour(e, {}, calme);
    e = jouerTour(e, {}, calme);
    expect(laenderActuels(e).find((l) => l.nom === 'Berlin').partis).toEqual(['LINKE', 'GRUENE', 'SPD']);
    expect(e.politique.bundesrat.soutien).toBe(20);
    expect(e.journal.filter((j) => /Berlin a un nouveau gouvernement/.test(j.texte))).toHaveLength(1);
  });
  it('chaque scrutin régional met à jour le Bundesrat, et tous les Länder votent au moins une fois', () => {
    let e = nouvelle({ calendrier: 'horizon2050', rythme: 'semestre', mode: 'facile' });
    while (e.trimestre.annee < 2032 && !e.termine) e = jouerTour(e, {}, calme);
    const scrutins = e.elections.historique.filter((h) => h.type === 'landtag');
    expect(new Set(scrutins.flatMap((h) => h.laender.map((l) => l.nom))).size).toBe(16);
    for (const h of scrutins) for (const l of h.laender) expect(l.gouvernement.length).toBeGreaterThan(2);
    const partis = laenderActuels(e);
    const dernier = scrutins.at(-1).laender.at(-1);
    expect(dernier.premier).toBe(partis.find((l) => l.nom === dernier.nom).premier);
    expect(e.politique.bundesrat.soutien).toBe(voixAcquises(e));
  });
  it('la projection régionale suit chaque Land, pas le sondage national', () => {
    const e = nouvelle();
    const vues = Object.fromEntries(projectionRegionale(e, { laender: LAENDER.map((l) => l.nom) }).map((l) => [l.nom, l]));
    expect(Object.keys(vues)).toHaveLength(16);
    // L'AfD est en tête dans le pays, mais pas à Hambourg ni en Bavière
    expect(vues.Hambourg.premier).toBe('SPD');
    expect(vues['Bavière'].premier).toBe('CSU');
    expect(vues.Thuringe.premier).toBe('AfD');
    for (const v of Object.values(vues)) { expect(v.part).toBeGreaterThan(10); expect(v.part).toBeLessThan(60); }
  });
  it('la jauge des élections fédérales donne la part des sièges d\'une coalition possible', () => {
    const jauge = (intentions) => { const e = nouvelle(); e.politique.intentions = { ...e.politique.intentions, ...intentions }; return soliditePouvoir(e).election.coalition; };
    // À deux si cela suffit, à trois sinon ; les partis sous 5 % n'ont pas de siège
    expect(jauge({ CDUCSU: 34, SPD: 16, AFD: 25, GRUENE: 12, LINKE: 9 }).partis).toEqual(['CDUCSU', 'SPD']);
    const trois = jauge({ CDUCSU: 19, SPD: 15, AFD: 30, GRUENE: 14, LINKE: 10 });
    expect(trois.partis).toEqual(['CDUCSU', 'SPD', 'GRUENE']);
    expect(trois.part).toBeCloseTo(48 / 88 * 100, 6);
    expect(trois.devant).toBeNull();
    expect(jauge({ CDUCSU: 15, SPD: 21, AFD: 30, GRUENE: 14, LINKE: 4 })).toMatchObject({ devant: 'SPD' });
    expect(jauge({ CDUCSU: 15, SPD: 21, AFD: 30, GRUENE: 14, LINKE: 4 }).part).toBeCloseTo(50 / 80 * 100, 6);
  });
  it('le soir des fédérales, les partis sont nommés et la raison d\'une défaite est dite', () => {
    const soir = (depart) => {
      let e = nouvelle({ calendrier: 'horizon2050', rythme: 'semestre', mode: 'facile' });
      e.politique.departIntentions = { ...e.politique.departIntentions, ...depart };
      for (;;) {
        const avant = e;
        e = jouerTour(avant, {}, calme);
        if (e.politique.dernierScrutin || e.termine) return { texte: e.journal.find((j) => /^Élections fédérales/.test(j.texte)).texte, scene: scenesDuTour(avant, e).find((s) => /^federale/.test(s.cle)) };
      }
    };
    const gagne = soir({});
    expect(gagne.texte).toContain('Une coalition CDU/CSU, SPD et Verts dispose de la majorité : vous restez chancelier.');
    expect(gagne.scene.resume).toBe('Une coalition CDU/CSU, SPD et Verts dispose de la majorité.');
    const devance = soir({ CDUCSU: 14, SPD: 24, AFD: 26 });
    expect(devance.texte).toContain('le SPD la devance, et vous perdez la chancellerie');
    expect(devance.scene).toMatchObject({ victoire: false, annonce: 'Vous perdez la chancellerie' });
    expect(devance.scene.resume).toContain('n\'est plus le premier parti hors AfD');
    const battu = soir({ CDUCSU: 12, SPD: 10, AFD: 44 });
    expect(battu.texte).toContain('Aucune majorité sans l\'AfD');
    expect(battu.scene.resume).toContain('Aucune majorité');
  });
  it('chaque Land figure une fois dans le calendrier des scrutins', () => {
    const noms = VAGUES_REGIONALES.flatMap((v) => v.laender);
    expect([...noms].sort()).toEqual(LAENDER.map((l) => l.nom).sort());
  });
  it('une partie enregistrée avant cette version reste jouable', () => {
    let e = nouvelle({ calendrier: 'horizon2050' });
    e.politique.bundesrat = { voix: 69, majorite: 35, soutien: 36, note: 'Ancienne estimation.' };
    expect(voixAcquises(e)).toBe(24);
    expect(parcoursLoi(e, FORTUNE).bundesrat.pour).toBe(18);
    while (e.trimestre.annee < 2028) e = jouerTour(e, {}, calme);
    expect(e.politique.bundesrat.soutien).toBe(voixAcquises(e));
    expect(changerGouvernementRegional(e, 'Atlantide', { partis: ['SPD'] })).toBe(false);
  });
});

describe('après un scrutin, une autre coalition gouverne', () => {
  /** Une partie semestrielle jouée sans rien décider jusqu'à une année donnée. */
  const jusqua = (annee, prepare = () => {}, graine = 5) => {
    let e = nouvelle({ graine, calendrier: 'horizon2050', rythme: 'semestre' });
    prepare(e);
    while (e.trimestre.annee < annee && !e.termine) e = jouerTour(e, {}, calme);
    return e;
  };
  const groupe = (e, id) => e.politique.groupes.find((g) => g.id === id);
  const budgets = (e, depuis) => e.politique.votes.filter((v) => /^Budget/.test(v.texte) && Number(v.texte.slice(-4)) >= depuis);
  const e = jusqua(2034);

  it('les Verts entrent au gouvernement en 2029, et le budget passe chaque année', () => {
    expect(e.politique.dernierScrutin.coalition).toEqual(['CDUCSU', 'SPD', 'GRUENE']);
    expect(allies(e)).toEqual(['SPD', 'GRUENE']);
    for (const id of ['CDUCSU', 'SPD', 'GRUENE']) expect(groupe(e, id).posture, id).toBe('gouvernement');
    for (const id of ['AFD', 'LINKE']) expect(groupe(e, id).posture, id).toBe('opposition');
    expect(budgets(e, 2027).length).toBeGreaterThanOrEqual(7);
    expect(budgets(e, 2027).filter((v) => !v.adopte)).toEqual([]);
    expect(e.journal.some((j) => /^Les Verts entrent au gouvernement\./.test(j.texte))).toBe(true);
  });
  it('leurs engagements s\'ajoutent à l\'accord, et leurs Länder comptent au Bundesrat', () => {
    expect(e.politique.coalition.engagements.filter((x) => x.porteur === 'GRUENE')).toHaveLength(2);
    expect(engagementsDe(['SPD']).some((x) => x.porteur === 'GRUENE')).toBe(false);
    const x = structuredClone(e);
    installerCoalition(x, ['CDUCSU', 'SPD']);
    expect(voixAcquises(e)).toBeGreaterThan(voixAcquises(x));
    expect(e.politique.bundesrat.soutien).toBe(voixAcquises(e));
  });
  it('il suffit d\'un allié pour bloquer un texte, et le jeu dit lequel', () => {
    const x = structuredClone(e);
    Object.assign(x.politique.coalition, { satisfaction: 45 });
    const retraite = parcoursLoi(x, AGE_68);
    expect(retraite.coalition).toMatchObject({ accord: false, parti: 'SPD' });
    groupe(x, 'GRUENE').axes = { ...groupe(x, 'GRUENE').axes, retraites: -1 };
    const verts = parcoursLoi(x, AGE_68);
    expect(verts.coalition).toMatchObject({ accord: false, parti: 'GRUENE' });
    expect(verts.raison).toMatch(/^Les Verts bloquent le texte au comité de coalition/);
  });
  it('un gouvernement avec les seuls Verts renvoie le SPD dans l\'opposition, puis tout peut revenir', () => {
    const x = structuredClone(e);
    installerCoalition(x, ['CDUCSU', 'GRUENE']);
    expect(groupe(x, 'SPD')).toMatchObject({ posture: 'opposition' });
    expect(groupe(x, 'SPD').partenaire).toBeUndefined();
    expect(nomAllies(x, 'du')).toBe('des Verts');
    expect(allieMecontent(x)).toBe('GRUENE');
    installerCoalition(x, ['CDUCSU', 'SPD']);
    expect(groupe(x, 'GRUENE')).toMatchObject({ posture: 'opposition' });
    expect(groupe(x, 'SPD')).toMatchObject({ posture: 'gouvernement', partenaire: true });
    expect([nomAllies(x), nomAllies(x, 'au'), phraseAllies(['SPD'], 'perd', 'perdent')]).toEqual(['le SPD', 'au SPD', 'Le SPD perd']);
  });
  it('le moins content des alliés décide de l\'avenir de la coalition, et la crise porte son nom', () => {
    // Couper dans l'écologie quand les Verts gouvernent : ils menacent, puis ils partent
    let apres = jusqua(2030);
    expect(allieMecontent(apres)).toBe('SPD');
    for (let k = 0; k < 2; k++) apres = jouerTour(apres, { budget: { ecologieEnergie: -8 } }, calme);
    expect(allieMecontent(apres)).toBe('GRUENE');
    expect(apres.politique.coalition.violations.GRUENE).toBe(2);
    expect(apres.politique.coalition.satisfaction).toBeLessThan(35);
    const crise = EVENEMENTS.find((v) => v.id === 'crise_coalition');
    expect(crise.description(apres)).toMatch(/^Les Verts menacent/);
    expect(crise.choix[0].effets(apres).texte).toBe('Les Verts obtiennent satisfaction.');
    expect(crise.description(nouvelle())).toMatch(/^Le SPD menace/);
    let rupture = apres;
    while (rupture.trimestre.annee < 2032 && !rupture.journal.some((j) => /^Rupture de la coalition/.test(j.texte))) rupture = jouerTour(rupture, { budget: { ecologieEnergie: -8 } }, calme);
    expect(rupture.journal.find((j) => /^Rupture de la coalition/.test(j.texte)).texte).toContain('les Verts quittent le gouvernement');
  });
  it('une sauvegarde d\'avant décembre 2026, avec les Verts laissés dans l\'opposition, se remet en ordre', () => {
    const x = jusqua(2030);
    delete x.politique.coalition.allies;
    Object.assign(groupe(x, 'GRUENE'), { posture: 'opposition' });
    delete groupe(x, 'GRUENE').partenaire;
    let y = x;
    while (y.trimestre.annee < 2032) y = jouerTour(y, {}, calme);
    expect(allies(y)).toEqual(['SPD', 'GRUENE']);
    expect(budgets(y, 2031).every((v) => v.adopte)).toBe(true);
  });
  it('après une défaite, la partie poursuivie garde un gouvernement capable de voter un budget', () => {
    let x = jusqua(2030, (p) => { p.politique.departIntentions = { ...p.politique.departIntentions, CDUCSU: 14, SPD: 24, AFD: 26 }; });
    expect(x.issue).toMatchObject({ type: 'defaite' });
    x = continuerPartie(x);
    expect(x.journal.at(-1).texte).toContain('Le jeu suppose que vous restez à la chancellerie avec le SPD et les Verts.');
    while (x.trimestre.annee < 2032) x = jouerTour(x, {}, calme);
    expect(budgets(x, 2031).length).toBeGreaterThan(0);
    expect(budgets(x, 2031).every((v) => v.adopte)).toBe(true);
  });
});
