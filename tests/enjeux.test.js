import { describe, it, expect } from 'vitest';
import { creerPartie } from '../src/engine/index.js';
import { EVENEMENTS } from '../src/engine/evenements.js';
import { enjeuxEvenement, domaineEvenement, niveauIndices } from '../src/engine/enjeux.js';
import { CABINETS, DOMAINES, conseiller } from '../src/data/cabinet.js';
import { sceneDossier, NOMS_SCENES } from '../src/ui/composants/Vignette.jsx';
import france from '../countries/france.json';
import allemagne from '../countries/allemagne.json';
import etatsUnis from '../countries/etats-unis.json';
import contexte from '../countries/_contexte-mondial.json';

const DONNEES = { france, allemagne, etatsUnis };
const nouvelle = (pays, mode = 'facile') => creerPartie({ pays, donnees: DONNEES[pays], contexte, mode, calendrier: 'temps_reel', role: 'chef_gouvernement', graine: 7, rythme: 'semestre' });
const resoudre = (f, e) => (typeof f === 'function' ? f(e) : f);
/** Le dossier tel que le moteur le présente au joueur (textes calculés sur une copie : certains initialisent la sécurité intérieure). */
const dossier = (original, ev, partie = structuredClone(original)) => ({ id: ev.id, titre: resoudre(ev.titre, partie), description: resoudre(ev.description, partie), choix: ev.choix.map((c) => ({ id: c.id, texte: resoudre(c.texte, partie) })), tour: partie.tour });
const propres = (partie) => EVENEMENTS.filter((ev) => !ev.pays || ev.pays.includes(partie.pays));

describe('enjeux des dossiers', () => {
  it('évalue tous les dossiers des trois pays sans jamais modifier la partie', () => {
    for (const pays of Object.keys(DONNEES)) {
      const partie = nouvelle(pays);
      const avant = JSON.stringify(partie);
      for (const ev of propres(partie)) {
        let d;
        try { d = dossier(partie, ev); } catch { continue; } // événement qui suppose une situation absente au départ
        const r = enjeuxEvenement(partie, d);
        expect(DOMAINES[r.domaine], `${ev.id} : domaine ${r.domaine}`).toBeTruthy();
        expect(r.choix.map((c) => c.id)).toEqual(d.choix.map((c) => c.id));
        const texte = JSON.stringify(r);
        expect(texte, ev.id).not.toMatch(/undefined|NaN|Infinity|%s/);
        expect(r.avis.length).toBeLessThanOrEqual(3);
        for (const a of r.avis) {
          expect(DOMAINES[a.domaine]).toBeTruthy();
          expect(a.phrase.length).toBeGreaterThan(8);
          if (a.choix) expect(d.choix.some((c) => c.id === a.choix), `${ev.id} : ${a.choix}`).toBe(true);
        }
        for (const c of r.choix) for (const x of c.enjeux) {
          expect([-1, 0, 1]).toContain(x.sens);
          expect(x.force).toBeGreaterThanOrEqual(1);
          expect(x.force).toBeLessThanOrEqual(3);
          expect(x.libelle && x.valeur !== undefined).toBeTruthy();
        }
      }
      expect(JSON.stringify(partie) === avant, pays).toBe(true);
    }
  });

  it('oppose le budget et l\'opinion quand les effets les opposent', () => {
    const partie = nouvelle('france');
    const ev = EVENEMENTS.find((x) => x.id === 'arcelor_dunkerque');
    const r = enjeuxEvenement(partie, dossier(partie, ev));
    expect(r.domaine).toBe('industrie');
    const choix = new Set(r.avis.filter((a) => a.choix).map((a) => a.choix));
    expect(choix.size).toBeGreaterThan(1);
    expect(r.unanime).toBe(false);
  });

  it('donne le même avis quand on relit le même dossier', () => {
    const partie = nouvelle('france');
    const d = dossier(partie, EVENEMENTS.find((x) => x.id === 'emeutes'));
    expect(enjeuxEvenement(partie, d)).toEqual(enjeuxEvenement(partie, d));
  });

  it('cache progressivement les indices avec la difficulté', () => {
    expect(['facile', 'intermediaire', 'expert'].map((m) => niveauIndices(nouvelle('france', m)))).toEqual(['complet', 'partiel', 'aucun']);
  });

  it('supporte un dossier inconnu (ancienne sauvegarde)', () => {
    const partie = nouvelle('france');
    const r = enjeuxEvenement(partie, { id: 'dossier_disparu', choix: [{ id: 'a', texte: 'A' }] });
    expect(r.choix).toEqual([{ id: 'a', enjeux: [], incertain: false }]);
    expect(domaineEvenement('dossier_disparu')).toBe(null);
  });
});

describe('cabinet', () => {
  it('a un conseiller complet par domaine dans les trois pays', () => {
    for (const pays of Object.keys(DONNEES)) {
      expect(Object.keys(CABINETS[pays]).sort()).toEqual(Object.keys(DOMAINES).sort());
      for (const d of Object.keys(DOMAINES)) {
        const c = conseiller(pays, d);
        expect(c.nom.split(' ').length).toBeGreaterThanOrEqual(2);
        expect(c.fonction.length).toBeGreaterThan(5);
        expect(c.portrait.cheveux).toBeTruthy();
      }
    }
    const noms = Object.values(CABINETS).flatMap((c) => Object.values(c).map((x) => x.nom));
    expect(new Set(noms).size).toBe(noms.length);
  });

  it('associe à chaque événement une vignette qui existe', () => {
    for (const ev of EVENEMENTS) expect(NOMS_SCENES, ev.id).toContain(sceneDossier(ev.id, domaineEvenement(ev.id) ?? 'direction'));
  });
});
