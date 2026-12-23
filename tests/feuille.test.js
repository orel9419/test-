/**
 * Feuille de route, côté affichage : les mots et les repères que lit le joueur.
 */
import { describe, it, expect } from 'vitest';
import { creerPartie, jouerTour, signerFeuilleDeRoute, suiviFeuilleDeRoute, renoncerPromesse } from '../src/engine/index.js';
import {
  PART_REELLE, enLettres, etatPromesse, habiller, invitationSignature, placesPiste, pointsParGroupe, promessesEnJeu, promessesJugees, sansArticle, valeurCourte, verdictEnsemble,
} from '../src/ui/feuille.js';
import { EVENEMENTS } from '../src/data/evenements.js';
import { motDuCabinet } from '../src/ui/bureau.js';
import { aFeter, autresNouvelles, tempsForts } from '../src/ui/compteRendu.js';
import france from '../countries/france.json';
import contexte from '../countries/_contexte-mondial.json';

const nouvelle = (graine = 42) => creerPartie({ pays: 'france', donnees: france, contexte, mode: 'facile', calendrier: 'horizon2050', role: 'chef_gouvernement', graine, rythme: 'semestre' });
const CALME = { evenementsActifs: false, sansPolitique: true, forcerReformes: true, sansPresse: true };
const signer = (e, ...ids) => signerFeuilleDeRoute(e, ids.map((id) => ({ id, niveau: 0 })));
const cap = (x) => ({ type: 'cap', statut: 'en_cours', annoncee: true, allure: 'juste', sens: '>=', ...x });

describe('l\'état d\'une promesse tient en deux ou trois mots', () => {
  it('jugée : tenue, tenue en partie, non tenue, rompue, abandonnée, sans objet', () => {
    const texte = (type, statut) => etatPromesse({ type, statut }).texte;
    expect(texte('cap', 'tenue')).toBe('Tenue');
    expect(texte('cap', 'partielle')).toBe('Tenue en partie');
    expect(texte('cap', 'trahie')).toBe('Non tenue');
    expect(texte('ligne', 'trahie')).toBe('Rompue');
    expect(texte('ligne', 'abandonnee')).toBe('Abandonnée');
    expect(etatPromesse({ type: 'cap', statut: 'caduque' })).toMatchObject({ texte: 'Sans objet', ton: 'neutre' });
  });

  it('en cours : l\'alerte d\'une ligne rouge distingue le tour présent d\'une menace lointaine', () => {
    const ligne = (alerte) => etatPromesse({ type: 'ligne', statut: 'en_cours', alerte }).texte;
    expect(ligne(null)).toBe('Respectée');
    expect(ligne({ quand: 'maintenant' })).toBe('Va être rompue');
    expect(ligne({ quand: '1er semestre 2028' })).toBe('Menacée');
  });

  it('le jour de la signature, rien n\'est en retard', () => {
    expect(etatPromesse(cap({ annoncee: false, allure: 'loin' }))).toMatchObject({ texte: 'Tout reste à faire', ton: 'neutre' });
    expect(etatPromesse(cap({ allure: 'loin' }))).toMatchObject({ texte: 'En retard', ton: 'mauvais' });
    expect(etatPromesse(cap({ allure: 'juste' })).texte).toBe('À mi-chemin');
    expect(etatPromesse(cap({ entier: true, annoncee: false, projection: 0 })).texte).toBe('Tout reste à faire');
    expect(etatPromesse(cap({ entier: true, projection: 1 })).texte).toBe('En cours');
    expect(etatPromesse(cap({ entier: true, allure: 'loin' })).texte).toBe('Hors de portée');
    expect(etatPromesse(cap({ entier: true, allure: 'bonne' })).texte).toBe('C\'est fait');
  });

  it('une icône accompagne toujours la couleur', () => {
    for (const statut of ['tenue', 'partielle', 'trahie', 'abandonnee', 'caduque']) for (const type of ['cap', 'ligne']) expect(etatPromesse({ type, statut }).icone).toBeTruthy();
  });
});

describe('la piste d\'un cap', () => {
  it('va du moins bon au mieux, que la mesure doive monter ou descendre', () => {
    const chomage = placesPiste(cap({ sens: '<=', depart: 8.2, tendance: 8, valeur: 7.9, projection: 7.6, cible: 7.5 }));
    expect(chomage.depart).toBeLessThan(chomage.jour);
    expect(chomage.jour).toBeLessThan(chomage.terme);
    expect(chomage.terme).toBeLessThan(chomage.cible);
    const defense = placesPiste(cap({ sens: '>=', depart: 2.1, tendance: 2.15, valeur: 2.4, projection: 2.6, cible: 2.3 }));
    expect(defense.cible).toBeLessThan(defense.jour);
    for (const x of [...Object.values(chomage), ...Object.values(defense)]) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(1); }
  });

  it('supporte des valeurs toutes égales', () => {
    const x = placesPiste(cap({ depart: 2, tendance: 2, valeur: 2, projection: 2, cible: 2 }));
    expect(Object.values(x).every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});

describe('les textes', () => {
  it('écrit les petits nombres en lettres, les valeurs sans répéter « du PIB »', () => {
    expect([0, 1, 2, 3, 12].map(enLettres)).toEqual(['aucune', 'une', 'deux', 'trois', '12']);
    expect(valeurCourte('defense', 2.3)).toBe('2,3 %');
    expect(sansArticle('les jeunes')).toBe('jeunes');
  });

  it('classe les groupes du plus au moins concerné, sans les groupes indifférents', () => {
    expect(pointsParGroupe({ jeunes: 2, salaries: -9, retraites: 0 }).map((g) => g.id)).toEqual(['salaries', 'jeunes']);
    expect(pointsParGroupe(undefined)).toEqual([]);
  });

  it('résume un jugement en une phrase', () => {
    const v = (...statuts) => verdictEnsemble(statuts.map((statut) => ({ statut })));
    expect(v('tenue').phrase).toBe('Promesse tenue.');
    expect(v('tenue', 'tenue', 'tenue')).toMatchObject({ phrase: 'Vos trois promesses sont tenues.', reussi: true });
    expect(v('tenue', 'partielle', 'trahie')).toMatchObject({ phrase: 'Une promesse tenue sur trois, une en partie.', reussi: true });
    expect(v('tenue', 'trahie')).toMatchObject({ phrase: 'Une promesse tenue sur deux.', reussi: false });
    expect(v('partielle', 'partielle').phrase).toBe('Aucune promesse entièrement tenue ; toutes le sont en partie.');
    expect(v('partielle', 'trahie', 'abandonnee').phrase).toBe('Aucune promesse entièrement tenue ; une l\'est en partie.');
    expect(v('trahie').phrase).toBe('La promesse n\'est pas tenue.');
    expect(v('trahie', 'trahie').phrase).toBe('Aucune promesse tenue.');
    // Une promesse sans objet (cohabitation) n'est ni tenue ni trahie
    expect(v('caduque', 'caduque')).toMatchObject({ phrase: 'Vos promesses n\'ont plus d\'objet.', total: 0, reussi: true });
    expect(v('caduque', 'tenue').phrase).toBe('Promesse tenue.');
    expect(PART_REELLE).toBe(67);
  });
});

describe('avec une vraie partie', () => {
  it('invite à signer au départ, plus une fois la feuille signée', () => {
    const e = nouvelle();
    expect(invitationSignature(e)).toBe('premiere');
    expect(invitationSignature(signer(e, 'defense'))).toBe(null);
    expect(invitationSignature({ ...e, termine: true })).toBe(null);
  });

  it('le bilan du tour raconte la signature une seule fois, le jugement à part, et fête une promesse tenue', () => {
    const avant = signer(nouvelle(), 'defense', 'impots');
    const apres = jouerTour(avant, {}, CALME);
    const cartes = tempsForts(avant, apres, {}).filter((c) => c.cle === 'feuille');
    expect(cartes).toHaveLength(1);
    expect(cartes[0].titre).toBe('Vos promesses sont publiques');
    expect(cartes[0].choix).toContain('Je n\'augmenterai aucun impôt.');
    expect(cartes[0].suite).toBe('Elles seront jugées fin 2028.');
    expect(promessesJugees(apres)).toEqual([]);
    expect(JSON.stringify(autresNouvelles(avant, apres, cartes))).not.toContain('Feuille de route signée');
    let x = apres, y = apres;
    for (let k = 0; k < 8 && !promessesJugees(y).length; k++) { x = y; y = jouerTour(y, {}, CALME); }
    const jugees = promessesJugees(y);
    expect(jugees.map((p) => p.id).sort()).toEqual(['defense', 'impots']);
    expect(jugees.find((p) => p.id === 'impots')).toMatchObject({ statut: 'tenue', theme: 'Impôts', domaine: habiller({ id: 'impots' }).domaine });
    expect(jugees.every((p) => p.motif || p.type === 'ligne')).toBe(true);
    expect(aFeter(x, y)).toBe(true);
    expect(JSON.stringify(autresNouvelles(x, y, tempsForts(x, y, {})))).not.toContain('Promesse ');
  });

  it('un renoncement, décidé entre deux tours, n\'est pas un verdict du tour', () => {
    const e = renoncerPromesse(jouerTour(signer(nouvelle(), 'defense', 'impots'), {}, CALME), 'impots');
    expect(e.promesses.liste.find((p) => p.id === 'impots').statut).toBe('abandonnee');
    const apres = jouerTour(e, {}, CALME);
    expect(promessesJugees(apres)).toEqual([]);
  });

  it('un dossier signale les choix qui rompraient une promesse, et eux seuls', () => {
    const e = jouerTour(signer(nouvelle(), 'impots', 'defense'), {}, CALME);
    const { id, titre, choix } = EVENEMENTS.find((x) => x.id === 'cessez_le_feu');
    const ev = { id, titre, description: '', choix: choix.map((c) => ({ id: c.id, texte: c.texte })), tour: e.tour };
    const avec = { ...e, evenements: { ...e.evenements, enAttente: [ev] } };
    // Relever les taxes sur l'énergie rompt « aucun impôt » ; laisser baisser les prix, non
    expect(promessesEnJeu(avec, ev)).toEqual({ carbone: 'Je n\'augmenterai aucun impôt.' });
    // Si tous les choix mènent à la même rupture, le dossier n'y est pour rien
    const autre = { ...ev, choix: [ev.choix[0], { ...ev.choix[0] }] };
    expect(promessesEnJeu(avec, autre)).toEqual({});
  });

  it('le mot du cabinet propose de promettre quand rien n\'est préparé', () => {
    const e = nouvelle();
    const sansDossier = { ...e, evenements: { ...e.evenements, enAttente: [] } };
    const mot = motDuCabinet(sansDossier, { conseils: [], promettre: 'premiere' });
    expect(mot.actions?.some((a) => a.feuille)).toBe(true);
    expect(motDuCabinet(sansDossier, { conseils: [] }).actions?.some((a) => a.feuille) ?? false).toBe(false);
  });

  it('un cap entier compare ce qui reste à faire au temps qui reste', () => {
    let e = signerFeuilleDeRoute(nouvelle(), [{ id: 'textes', niveau: 1 }]);
    expect(suiviFeuilleDeRoute(e, {}).promesses[0]).toMatchObject({ entier: true, valeur: 0, cible: 4, allure: 'juste', manque: 4 });
    e = jouerTour(e, {}, CALME); e = jouerTour(e, {}, CALME);
    // Une loi par tour au plus : quatre lois en trois tours, c'est trop tard
    const s = suiviFeuilleDeRoute(e, {});
    expect(s.tours).toBe(3);
    expect(s.promesses[0].allure).toBe('loin');
  });
});
