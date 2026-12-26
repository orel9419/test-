/**
 * Chaque pays parle sa langue : réformes communes, dossiers, écrans et point de départ lus par un
 * joueur américain ou allemand. Rien de français hors contexte, et les mots affichés restent ceux
 * de ce qui s'applique vraiment.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as Jeu from '../src/ui/complet.js';
import { creerPartie, jouerTour, previsionPolitique, reformesDisponibles, suggestionsReformes } from '../src/engine/index.js';
import { adopterReforme, trouverReforme } from '../src/engine/reformes.js';
import { EVENEMENTS, resoudreEvenements, trouverDossier } from '../src/engine/evenements.js';
import { objectifsEnRetard } from '../src/engine/objectifs.js';
import { ecartDeTaux, tauxCourtAttendu } from '../src/engine/finances.js';
import { pression } from '../src/engine/notation.js';
import { fleuron } from '../src/engine/entreprises.js';
import { enMonnaie } from '../src/engine/accord.js';
import { succesDuPays, SUCCES } from '../src/engine/succes.js';
import { DOSSIERS_PAR_PAYS } from '../src/data/dossiersPays.js';
import { TEXTES_PAR_PAYS } from '../src/data/reformesPays.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const DONNEES = { france: lire('france'), allemagne: lire('allemagne'), etatsUnis: lire('etats-unis') };
const PAYS = Object.keys(DONNEES);
const nouvelle = (pays, options = {}) => creerPartie({ pays, donnees: DONNEES[pays], contexte, graine: 4, mode: 'facile', rythme: 'semestre', calendrier: 'horizon2050', ...options });
const PARTIES = Object.fromEntries(PAYS.map((p) => [p, nouvelle(p)]));
const alea = { tirage: () => false, uniforme: () => 0.5, normale: () => 0, entier: () => 0, reel: () => 0.5 };

describe('Réformes', () => {
  it('toute réforme proposée peut être adoptée dans chacune de ses versions, sous le nom affiché', () => {
    for (const pays of PAYS) for (const r of reformesDisponibles(PARTIES[pays])) for (const o of r.options) {
      const res = adopterReforme(structuredClone(PARTIES[pays]), r.id, o.id, alea);
      expect(res.erreur, `${pays} ${r.id}/${o.id}`).toBeUndefined();
      expect([res.nom, res.libelleOption], `${pays} ${r.id}/${o.id}`).toEqual([r.nom, o.nom]);
    }
  });
  it('« service_militaire » : la France et l\'Allemagne ont chacune la leur', () => {
    const fr = trouverReforme('service_militaire', 'france'), de = trouverReforme('service_militaire', 'allemagne');
    expect(fr.pays).toContain('france');
    expect(de.pays).toContain('allemagne');
    expect(fr.options.map((o) => o.id)).not.toEqual(de.options.map((o) => o.id));
    // Le bogue corrigé : la version française était refusée d'office
    const e = jouerTour(PARTIES.france, { reformes: [{ id: 'service_militaire', option: fr.options[0].id }] }, { evenementsActifs: false, forcerReformes: true });
    expect(e.reformes.actives.map((r) => r.id)).toContain('service_militaire');
  });
  it('les versions américaine et allemande changent les mots, pas les options', () => {
    for (const [pays, textes] of Object.entries(TEXTES_PAR_PAYS)) for (const [id, t] of Object.entries(textes)) {
      const commune = trouverReforme(id, 'france'), propre = trouverReforme(id, pays);
      expect(propre.options.map((o) => o.id), `${pays} ${id}`).toEqual(commune.options.map((o) => o.id));
      for (const o of Object.keys(t.options ?? {})) expect(commune.options.some((x) => x.id === o), `${pays} ${id}/${o}`).toBe(true);
      for (const s of propre.sources ?? []) if (s.url) expect(s.url, `${pays} ${id}`).toMatch(/^https:\/\//);
    }
  });
  it('ni étiquette de think tank ou de parti français hors de France', () => {
    for (const pays of ['allemagne', 'etatsUnis']) for (const r of reformesDisponibles(PARTIES[pays])) {
      expect(r.inspirations, `${pays} ${r.id}`).toEqual([]);
      expect(`${r.nom} ${r.resume} ${r.pedagogie ?? ''}`, `${pays} ${r.id}`).not.toMatch(/PLF|49\.3|Conseil constitutionnel|préfet|IFRAP/);
    }
  });
  it('geler le barème de l\'impôt rapporte ce que disent les chiffrages officiels, à l\'échelle de chaque pays', () => {
    const gain = (pays) => { const e = structuredClone(PARTIES[pays]), def = trouverReforme('gel_bareme', pays); def.appliquer(e); return def.effets(e).recettes.impotRevenu; };
    const entre = (x, min, max) => { expect(x).toBeGreaterThan(min); expect(x).toBeLessThan(max); };
    entre(gain('france'), 2.5, 6);      // OFCE : environ 3 Md€ pour 2 % d'inflation
    entre(gain('allemagne'), 8, 15);    // 12,4 Md€ pour 3,0 %, rapport officiel de décembre 2026
    entre(gain('etatsUnis'), 30, 70);   // ordre de grandeur du CBO, pas trois fois plus
  });
  it('les suggestions « Pour commencer » réunissent une majorité dans les trois pays', () => {
    for (const pays of PAYS) for (const s of suggestionsReformes(PARTIES[pays])) {
      const p = previsionPolitique(PARTIES[pays], { reformes: [{ id: s.id, option: s.option }], procedureReformes: 'vote' });
      expect(s.votable, `${pays} ${s.id}`).toBe(true);
      expect(JSON.stringify(p), `${pays} ${s.id}`).not.toMatch(/undefined|NaN/);
    }
  });
});

describe('Dossiers', () => {
  it('chaque version propre remplace un dossier commun qui existe', () => {
    for (const [pays, dossiers] of Object.entries(DOSSIERS_PAR_PAYS)) for (const [id, d] of Object.entries(dossiers)) {
      const commun = EVENEMENTS.find((x) => x.id === id);
      expect(commun, `${pays} ${id}`).toBeTruthy();
      const propre = trouverDossier(id, pays);
      expect(propre.id).toBe(id);
      if (d.choix) expect(propre.choix.length, `${pays} ${id}`).toBeGreaterThanOrEqual(2);
      expect(trouverDossier(id, 'france')).toBe(commun);
    }
    expect(trouverDossier('inconnu', 'france')).toBeUndefined();
  });
  it('chaque réponse à chaque dossier s\'applique, avec un texte lisible dans la monnaie du pays', () => {
    for (const pays of PAYS) for (const d of EVENEMENTS) {
      if (d.pays !== 'tous' && ![].concat(d.pays).includes(pays)) continue;
      const def = trouverDossier(d.id, pays);
      for (const c of def.choix) {
        const e = structuredClone(PARTIES[pays]);
        e.social.mobilisation = { ...e.social.mobilisation, groupe: 'salaries' };
        e.evenements.enAttente = [{ id: d.id, titre: 'Dossier', tour: e.tour }];
        // Une agence qui dégrade une note est lue dans la note du moment : dossier posé par la notation
        if (d.id === 'degradation_note' || d.id === 'karlsruhe') continue;
        const total = resoudreEvenements(e, { [d.id]: c.id }, alea);
        for (const v of Object.values(total)) if (typeof v === 'number') expect(Number.isFinite(v), `${pays} ${d.id}/${c.id}`).toBe(true);
        const ligne = enMonnaie(e, e.journal.at(-1).texte);
        expect(ligne, `${pays} ${d.id}/${c.id}`).not.toMatch(/undefined|NaN|\[object|=>/);
        if (pays === 'etatsUnis') expect(ligne, `${d.id}/${c.id}`).not.toMatch(/ Md€|préfet|49\.3|CRS|Matignon/);
      }
    }
  });
  it('Uniper : l\'État vend de 99 à 25 %, donc 74 % du capital', () => {
    const e = structuredClone(PARTIES.allemagne);
    const u = fleuron(e, 'uniper');
    const { cession } = trouverDossier('uniper_vente', 'allemagne').choix.find((c) => c.id === 'vendre').effets(e);
    expect(cession / u.valeurMarche).toBeCloseTo(0.74, 2);
  });
});

describe('Le premier jour', () => {
  it('aucune note ne bouge sans décision, aucun objectif n\'est déjà en retard', () => {
    for (const pays of PAYS) {
      const e = PARTIES[pays];
      expect(objectifsEnRetard(e), pays).toEqual([]);
      for (const a of Object.values(e.notation?.agences ?? {})) expect(Math.abs(pression(e, a)), pays).toBeLessThan(0.6);
    }
  });
  it('l\'Allemagne est la référence : son écart de taux part de zéro', () => {
    const e = PARTIES.allemagne, f = e.finances;
    expect(Math.abs(ecartDeTaux(f, tauxCourtAttendu(e.monde.tauxBCE, undefined)))).toBeLessThan(6);
    expect(Math.abs(f.spread)).toBeLessThan(6);
  });
  it('les indices boursiers partent de leur vraie clôture', () => {
    expect(PARTIES.france.entreprises.indice.valeur).toBeCloseTo(8382.2, 0);
    expect(PARTIES.allemagne.entreprises.indice.valeur).toBeCloseTo(26305.6, 0);
    expect(PARTIES.etatsUnis.entreprises.indice.valeur).toBeCloseTo(7430.9, 0);
  });
  it('les trophées d\'institutions françaises ne sont pas demandés ailleurs', () => {
    expect(succesDuPays('france').length).toBe(SUCCES.length);
    for (const pays of ['allemagne', 'etatsUnis']) {
      const ids = succesDuPays(pays).map((s) => s.id);
      expect(ids).toContain('sans_493');
      for (const id of ['referendum', 'tour_de_france', 'parole_locale']) expect(ids).not.toContain(id);
    }
  });
});

describe('Écrans', () => {
  const ECRANS = ['Communication', 'Armees', 'Dissuasion', 'Securite', 'Energie', 'Ressources', 'TableauDeBord', 'Budget', 'Fiscalite', 'Reformes', 'Parlement', 'Entreprises', 'Opinion', 'Diplomatie', 'Classements', 'GrandsRendezVous', 'Evenements', 'Menages', 'RevuePresse', 'Journal', 'Sources', 'Objectifs'];
  const FRANCAIS = /gendarme|Cnaf|URSSAF|\bCDI\b|\bCDD\b|\bHLM\b|\bAPL\b|prime d'activité|\bTGV\b|SNCF|\bEDF\b|lycée|baccalauréat|quinquennat|cohabitation|Ségur|CAC 40|\bOAT\b|Agence France Trésor|Banque de France|OFCE|HCFP|Quai d'Orsay|Rafale|Charles de Gaulle|\bM51\b|[Oo]utre-mer|\bCorse\b|remaniement|MaPrimeRénov|Dares|Unédic|France Travail|Journal officiel|Arcom|ASNR|49\.3|Assemblée nationale|Matignon|Élysée/g;
  const VIDES = { budget: {}, impots: {}, reformes: [], diplomatie: [], evenements: {}, entreprises: [], programmes: [], procedureBudget: 'auto', procedureReformes: 'vote', referendum: null };
  const texteDe = (html) => html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/(?:title|aria-label)="([^"]*)"/g, '> [$1] <').replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  // Comparaisons internationales et sources : la France y figure à sa place
  const COMPARAISONS = new Set(['Classements', 'Sources']);

  it.each(['allemagne', 'etatsUnis'])('%s : 22 écrans sur trois tours, sans erreur ni mention française hors contexte', (pays) => {
    let partie = PARTIES[pays];
    for (let tour = 0; tour < 3; tour++) {
      const props = {
        partie, decisions: VIDES, majDecisions() {}, apercu: Jeu.apercuDecisions(partie, VIDES), prevision: Jeu.previsionPolitique(partie, VIDES), allerA() {},
        conseils: Jeu.calculerConseils(partie, null, VIDES), onValider() {}, suivi: Jeu.suiviFeuilleDeRoute(partie), onSigner() {}, onDechirer() {},
      };
      for (const nom of ECRANS) {
        const texte = texteDe(renderToStaticMarkup(React.createElement(Jeu[nom], props)));
        expect(texte, `${pays} ${nom}`).not.toMatch(/undefined|NaN|\[object/);
        if (COMPARAISONS.has(nom)) continue;
        // L'Allemagne n'a pas de sous-marin nucléaire : l'écran montre celui de son voisin, et le dit
        if (nom === 'Dissuasion' && pays === 'allemagne') { expect(texte).toMatch(/Sous-marin français lanceur d'engins/); continue; }
        const trouves = [...texte.matchAll(FRANCAIS)].map((m) => texte.slice(Math.max(0, m.index - 60), m.index + 40));
        expect(trouves, `${pays} ${nom}, tour ${tour + 1}`).toEqual([]);
      }
      partie = jouerTour(partie, {});
    }
  }, 60000);
});
