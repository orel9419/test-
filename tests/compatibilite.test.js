import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import postcss from 'postcss';
import { couleursDeRepli, sansMelange } from '../scripts/compatibilite.mjs';
import { creerPartie, jouerTour } from '../src/engine/index.js';
import donnees from '../countries/france.json';
import contexte from '../countries/_contexte-mondial.json';

const RACINE = new URL('..', import.meta.url).pathname;
const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
const fichiers = (dossier, motif) => readdirSync(join(RACINE, dossier), { recursive: true }).map(String).filter((f) => motif.test(f) && statSync(join(RACINE, dossier, f)).isFile()).map((f) => join(dossier, f));
const STYLES = [...fichiers('src/ui', /\.css$/), ...fichiers('site/styles', /\.css$/)];

/** Fait tourner public/demarrage.js dans un navigateur factice auquel il manque des fonctions. */
function demarrer({ noModule = true, contenu = null, options = '{}' } = {}) {
  const ecouteurs = {}; const attentes = []; const racine = { firstChild: contenu, innerHTML: '' }; const html = { dataset: {} };
  const document = {
    documentElement: html, getElementById: (id) => (id === 'racine' ? racine : null), createElement: () => (noModule ? { noModule: false } : {}),
    addEventListener: (nom, f) => { ecouteurs[nom] = f; },
  };
  const contexteVm = vm.createContext({ document, localStorage: { getItem: () => options }, matchMedia: () => ({ matches: true }), setTimeout: (f, ms) => attentes.push([f, ms]), addEventListener: (nom, f) => { ecouteurs[nom] = f; } });
  vm.runInContext('var window = globalThis; delete Array.prototype.at; delete String.prototype.at; delete Object.hasOwn; delete globalThis.structuredClone; globalThis.CanvasRenderingContext2D = function () {};', contexteVm);
  vm.runInContext(lire('public/demarrage.js'), contexteVm);
  return { evaluer: (code) => vm.runInContext(code, contexteVm), ecouteurs, attentes, racine, html };
}

describe('Navigateurs anciens : fonctions ajoutées (public/demarrage.js)', () => {
  it('pose le thème avant le premier affichage', () => {
    expect(demarrer({ options: '{"theme":"clair"}' }).html.dataset.theme).toBe('light');
    expect(demarrer({ options: '{}' }).html.dataset.theme).toBe('dark'); // réglage de l'appareil
    expect(() => demarrer({ options: 'illisible' })).not.toThrow();
  });

  it('ajoute at, hasOwn et roundRect, avec le comportement de la norme', () => {
    const { evaluer } = demarrer();
    expect(evaluer('[[1,2,3].at(-1), [1,2,3].at(0), [1,2,3].at(9), [1,2,3].at(1.9), "abc".at(-1)]')).toEqual([3, 1, undefined, 2, 'c']);
    expect(evaluer('[Object.hasOwn({a:1}, "a"), Object.hasOwn({a:1}, "toString")]')).toEqual([true, false]);
    expect(evaluer('var gestes = []; new CanvasRenderingContext2D().roundRect.call({ moveTo: function (x, y) { gestes.push([x, y]); }, arcTo: function () { gestes.push([].slice.call(arguments)); }, closePath: function () {} }, 0, 0, 100, 10, 28); gestes')).toEqual([[5, 0], [100, 0, 100, 10, 5], [100, 10, 0, 10, 5], [0, 10, 0, 0, 5], [0, 0, 100, 0, 5]]);
    expect(evaluer('var cles = []; for (var k in [1]) cles.push(k); cles')).toEqual(['0']); // rien d'ajouté à l'énumération
  });

  it('copie en profondeur, références partagées et boucles comprises', () => {
    const { evaluer } = demarrer();
    expect(evaluer(`(function () {
      var partage = { x: [1, , 3] }; var o = { a: partage, b: partage, d: new Date(5), m: new Map([[1, partage]]), s: new Set([2]), vide: undefined, rien: null, nan: NaN, inf: -Infinity }; o.soi = o;
      var c = structuredClone(o);
      return [c !== o, c.a !== partage, c.a === c.b, c.soi === c, 1 in c.a.x, c.a.x[2], c.d.getTime(), c.m.get(1) === c.a, c.s.has(2), 'vide' in c, c.rien, c.nan !== c.nan, c.inf];
    }())`)).toEqual([true, true, true, true, false, 3, 5, true, true, true, null, true, -Infinity]);
    expect(() => evaluer('structuredClone({ f: function () {} })')).toThrow();
  });

  it('une partie se déroule exactement de la même façon avec la copie ajoutée', () => {
    const jouer = () => { let e = creerPartie({ pays: 'france', donnees, contexte, graine: 7, mode: 'expert', rythme: 'semestre' }); for (let k = 0; k < 3; k += 1) e = jouerTour(e, {}); return JSON.stringify(e); };
    const attendu = jouer(); const native = globalThis.structuredClone;
    // Même code que celui du navigateur, évalué ici pour que les objets copiés soient de ce monde-ci
    const source = lire('public/demarrage.js').match(/definir\(window, 'structuredClone', (function[\s\S]*?\n {2}\})\);/)[1];
    let appels = 0; const ajoutee = new Function('possede', `return ${source}`)(Object.prototype.hasOwnProperty);
    globalThis.structuredClone = (v) => { appels += 1; return ajoutee(v); };
    try { expect(jouer()).toBe(attendu); } finally { globalThis.structuredClone = native; }
    expect(appels).toBeGreaterThan(3);
  });

  it('explique au joueur que le jeu ne démarre pas, et seulement dans ce cas', () => {
    const lent = demarrer(); lent.ecouteurs.load(); expect(lent.attentes[0][1]).toBe(5000);
    lent.attentes[0][0](); expect(lent.racine.innerHTML).toContain('ne démarre pas dans ce navigateur');
    const normal = demarrer({ contenu: {} }); normal.ecouteurs.load(); normal.attentes[0][0](); expect(normal.racine.innerHTML).toBe('');
    const antique = demarrer({ noModule: false }); antique.ecouteurs.DOMContentLoaded(); expect(antique.racine.innerHTML).toContain('trop ancien');
  });

  it('reste lisible par un navigateur d\'avant 2015', () => {
    const code = lire('public/demarrage.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    expect(code).not.toMatch(/=>|`|\blet\b|\bconst\b|\?\.|\?\?|\.\.\.|\bclass\b/);
  });
});

describe('Navigateurs anciens : couleurs et écriture', () => {
  it('remplace un mélange par la couleur qui domine, ou par sa valeur exacte', () => {
    expect(sansMelange('color-mix(in srgb, var(--accent) 12%, var(--surface))')).toBe('var(--surface)');
    expect(sansMelange('color-mix(in srgb, var(--surface) 92%, transparent)')).toBe('var(--surface)');
    expect(sansMelange('1px solid color-mix(in srgb, var(--a, red) 40%, var(--b))')).toBe('1px solid var(--b)');
    expect(sansMelange('color-mix(in srgb, #1f5aa6 25%, transparent)')).toBe('rgba(31, 90, 166, 0.25)');
    expect(sansMelange('color-mix(in srgb, #fff 50%, transparent)')).toBe('rgba(255, 255, 255, 0.5)');
    expect(sansMelange('linear-gradient(90deg, color-mix(in srgb, var(--a) 80%, var(--b)), color-mix(in srgb, color-mix(in srgb, red 90%, blue) 60%, var(--c)))')).toBe('linear-gradient(90deg, var(--a), red)');
    expect(sansMelange('3px solid color-mix(in srgb, var(--ton) 45%, transparent)', 'outline')).toBe('3px solid var(--ton)'); // le contour du clavier reste visible
  });

  it('chaque couleur mélangée des feuilles de style a son repli, au même endroit de la cascade', async () => {
    let total = 0;
    for (const f of STYLES) {
      const { root } = await postcss([couleursDeRepli()]).process(lire(f), { from: f });
      root.walkRules((regle) => {
        const melanges = regle.nodes.filter((d) => d.type === 'decl' && d.value.includes('color-mix('));
        if (!melanges.length || /keyframes$/.test(regle.parent.name ?? '')) return; // une animation sans éclat de couleur reste lisible
        total += melanges.length;
        const suivante = regle.next();
        expect(suivante?.name, `${f} : ${regle.selector}`).toBe('supports');
        expect(suivante.first.selector).toBe(regle.selector);
        expect(suivante.first.nodes.map((d) => d.prop)).toEqual(melanges.map((d) => d.prop));
        expect(suivante.first.toString()).not.toContain('color-mix(');
      });
    }
    expect(total).toBeGreaterThan(80);
  });

  it('aucune écriture qu\'un Safari de 2021 refuserait de lire : tout le jeu s\'arrêterait', () => {
    for (const f of [...fichiers('src', /\.jsx?$/), ...fichiers('site/script', /\.js$/)]) {
      expect(lire(f), f).not.toMatch(/\(\?<[=!]/); // regard en arrière dans une expression régulière : Safari 16.4 seulement
    }
  });
});
