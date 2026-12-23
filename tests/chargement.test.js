/**
 * Chargement en deux temps : l'accueil doit rester léger (il n'entraîne ni le
 * moteur, ni les données, ni les écrans de jeu), et tout ce qu'il demande à
 * « Jeu » doit exister dans complet.js.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as complet from '../src/ui/complet.js';
import { PAYS } from '../src/ui/donnees.js';
import { PAYS_JOUABLES } from '../src/ui/pays.js';
import { Jeu, chargerJeu, jeuPret } from '../src/ui/chargement.js';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');

/** Fichiers atteints par les imports statiques (les import() à la demande ne comptent pas). */
function fermeture(depart) {
  const vus = new Set();
  const visiter = (fichier) => {
    if (vus.has(fichier)) return;
    vus.add(fichier);
    if (!/\.jsx?$/.test(fichier)) return;
    const texte = readFileSync(fichier, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, cible] of texte.matchAll(/^\s*(?:import|export)\b[^;]*?from\s*'([^']+)'|^\s*import\s*'([^']+)'/gm)) {
      if (!cible?.startsWith('.')) continue;
      const f = join(dirname(fichier), cible);
      if (existsSync(f)) visiter(f);
    }
  };
  visiter(join(RACINE, depart));
  return [...vus].map((f) => relative(RACINE, f));
}

describe('Premier affichage', () => {
  const fichiers = fermeture('src/main.jsx');

  it('l\'accueil n\'entraîne ni le moteur, ni les données des pays, ni les écrans de jeu', () => {
    expect(fichiers).toContain('src/ui/ecrans/Accueil.jsx'); // le parcours des imports fonctionne
    const lourds = ['src/engine/index.js', 'src/engine/comparaison.js', 'src/ui/complet.js', 'src/ui/donnees.js', 'src/ui/express/Express.jsx'];
    expect(fichiers.filter((f) => lourds.includes(f) || f.startsWith('countries/') || f.startsWith('src/ui/3d/') || f === 'src/data/reformes.js')).toEqual([]);
    expect(fichiers.filter((f) => f.startsWith('src/ui/ecrans/'))).toEqual(['src/ui/ecrans/Accueil.jsx']);
  });

  it('et reste sous 400 Ko de code source', () => {
    const ko = fichiers.filter((f) => /\.jsx?$/.test(f)).reduce((n, f) => n + statSync(join(RACINE, f)).size, 0) / 1024;
    expect(ko).toBeLessThan(400);
  });

  it('les pays de l\'accueil sont ceux du jeu, avec le même drapeau', () => {
    expect(Object.keys(PAYS_JOUABLES)).toEqual(Object.keys(PAYS));
    for (const [id, p] of Object.entries(PAYS_JOUABLES)) expect(p.drapeau).toBe(PAYS[id].donnees.meta.drapeau);
  });
});

describe('Le reste du jeu', () => {
  it('fournit tout ce que l\'interface lui demande', () => {
    const demandes = new Set(['src/ui/App.jsx', 'src/ui/ecrans/Accueil.jsx', 'src/ui/composants/ChoixCamp.jsx'].flatMap((f) => [...lire(f).matchAll(/\bJeu\.(\w+)/g)].map((m) => m[1])));
    expect(demandes.size).toBeGreaterThan(40);
    expect([...demandes].filter((nom) => complet[nom] === undefined)).toEqual([]);
  });

  it('n\'exporte rien d\'inutile', () => {
    const textes = ['src/ui/App.jsx', 'src/ui/ecrans/Accueil.jsx', 'src/ui/composants/ChoixCamp.jsx'].map(lire).join('\n');
    expect(Object.keys(complet).filter((nom) => !new RegExp(`\\bJeu\\.${nom}\\b`).test(textes))).toEqual([]);
  });

  it('se charge une seule fois et remplit « Jeu »', async () => {
    expect(jeuPret()).toBe(false);
    expect(Jeu.creerPartie).toBeUndefined();
    const a = chargerJeu();
    expect(chargerJeu()).toBe(a);
    await a;
    expect(jeuPret()).toBe(true);
    const p = Jeu.creerPartie({ pays: 'france', donnees: Jeu.PAYS.france.donnees, contexte: Jeu.contexte, mode: 'facile', graine: 1, calendrier: 'horizon2050', role: 'chef_gouvernement', rythme: 'semestre' });
    expect(p.pays).toBe('france');
  });
});
