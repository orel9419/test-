/** Une seule identité partout, et rien qui désigne une personne dans ce qui est versionné ou publié. */
import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { IDENTITE } from '../../src/identite.js';

const RACINE = new URL('../../', import.meta.url);
const lire = (f) => readFileSync(new URL(f, RACINE), 'utf8');

/** Blocs d'une image où un logiciel ou un appareil écrit ce qu'il veut : auteur, logiciel, position, commentaire. */
function metadonnees(octets) {
  const nom = (i, n) => octets.toString('latin1', i, i + n);
  const trouves = [];
  if (nom(1, 3) === 'PNG') {
    for (let i = 8; i < octets.length; i += 12 + octets.readUInt32BE(i)) if (/^(tEXt|iTXt|zTXt|eXIf|tIME)$/.test(nom(i + 4, 4))) trouves.push(nom(i + 4, 4));
  } else if (nom(0, 4) === 'RIFF') {
    for (let i = 12; i < octets.length;) { const taille = octets.readUInt32LE(i + 4); if (/^(EXIF|XMP )$/.test(nom(i, 4))) trouves.push(nom(i, 4)); i += 8 + taille + (taille % 2); }
  } else if (octets.readUInt16BE(0) === 0xffd8) {
    for (let i = 2; octets[i] === 0xff && octets[i + 1] !== 0xda; i += 2 + octets.readUInt16BE(i + 2)) if ([0xe1, 0xed, 0xfe].includes(octets[i + 1])) trouves.push(`JPEG ${octets[i + 1].toString(16)}`);
  } else throw new Error('format d\'image inconnu');
  return trouves;
}

describe('identité du jeu', () => {
  it('le jeu seul et le site disent la même chose', () => {
    const manifeste = JSON.parse(lire('public/manifest.webmanifest'));
    expect(manifeste).toMatchObject({ name: IDENTITE.nom, short_name: IDENTITE.nomCourt, description: IDENTITE.description, theme_color: IDENTITE.couleur });
    const page = lire('index.html');
    expect(page).toContain(IDENTITE.nom);
    expect(page).toContain(IDENTITE.couleur);
    expect(IDENTITE.nomCourt.length).toBeLessThanOrEqual(13);
  });
});

describe('anonymat', () => {
  const versionnes = globSync(['*.{md,html,js,json}', 'src/**/*.{js,jsx,css}', 'site/**/*.{mjs,js,css,html}', 'serveur/*.{mjs,json}', 'serveur/migrations/*.sql', 'scripts/**/*.mjs', 'public/**/*.{js,webmanifest,svg}',
    'docs/*.md', 'tests/**/*.js', 'countries/*.json', '.github/**/*.yml'], { cwd: RACINE, exclude: ['package-lock.json', 'serveur/package-lock.json', 'serveur/wrangler.json'] });

  it('aucune adresse e-mail réelle dans le dépôt', () => {
    expect(versionnes.length).toBeGreaterThan(200);
    for (const f of versionnes) {
      for (const [adresse] of lire(f).matchAll(/\b[\w.+-]+@(?:[\w-]+\.)+[a-z]{2,}\b/gi)) expect(adresse, f).toMatch(/@(?:[\w-]+\.)*(?:exemple|example)(?:\.\w+)?$|@(?:test|invalid)$/i);
    }
  });

  it('aucun lien vers un compte GitHub personnel', () => {
    for (const f of versionnes) if (!/^tests\/site\/|^site\/controles\.mjs$/.test(f)) expect(/\b[\w-]+\.github\.io\b/.test(lire(f)), f).toBe(false);
  });

  it('aucune information cachée dans les images : ni auteur, ni appareil, ni lieu', () => {
    const images = globSync(['public/**/*.{png,jpg,webp}', 'site/public/**/*.{png,jpg,webp}'], { cwd: RACINE });
    expect(images.length).toBeGreaterThan(8);
    for (const f of images) expect(metadonnees(readFileSync(new URL(f, RACINE))), f).toEqual([]);
  });
});
