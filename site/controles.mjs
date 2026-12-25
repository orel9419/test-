/**
 * Contrôles du site construit, avant toute mise en ligne : liens internes, titres,
 * données privées, limites de l'hébergeur.
 */
import { readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

const TEXTE = /\.(html|js|css|json|xml|txt|webmanifest|svg)$/;
/** Hébergeur : 25 Mio par fichier, 20 000 fichiers (https://developers.cloudflare.com/workers/platform/limits/). */
const TAILLE_MAX = 25 * 1024 * 1024;

const ancres = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const decoder = (s) => s.replaceAll('&amp;', '&').replaceAll('&#39;', '\'').replaceAll('&quot;', '"');

export function controlerSite(dossier, fichiers, config, motifsInterdits = []) {
  const problemes = [];
  const existe = new Set(fichiers);
  const contenus = new Map(fichiers.filter((f) => TEXTE.test(f)).map((f) => [f, readFileSync(join(dossier, f), 'utf8')]));
  const pages = [...contenus].filter(([f]) => f.endsWith('.html'));
  const ids = new Map(pages.map(([f, html]) => [f, ancres(html)]));

  // Liens et fichiers appelés par les pages
  for (const [page, html] of pages) {
    for (const [, brut] of html.matchAll(/\s(?:href|src|action)="([^"]*)"/g)) {
      const lien = decoder(brut);
      if (/^(https?:|mailto:|tel:|data:|blob:)/.test(lien)) {
        if (lien.startsWith('http:')) problemes.push(`${page} : lien non chiffré ${lien}`);
        continue;
      }
      if (lien.startsWith('@/')) { problemes.push(`${page} : adresse non résolue ${lien}`); continue; }
      const [chemin, ancre] = lien.split('#');
      const sansParametres = chemin.split('?')[0];
      let cible = sansParametres === '' ? page : posix.normalize(sansParametres.startsWith('/') ? sansParametres.slice(1) || '.' : posix.join(posix.dirname(page), sansParametres));
      if (cible === '.' || cible === './') cible = 'index.html';
      if (cible.endsWith('/')) cible += 'index.html';
      if (!existe.has(cible)) problemes.push(`${page} : lien cassé ${lien}`);
      else if (ancre && !ids.get(cible)?.has(decodeURIComponent(ancre))) problemes.push(`${page} : ancre absente ${lien}`);
    }
  }

  // Chaque page a un titre et une description propres
  const vus = { title: new Map(), description: new Map() };
  for (const [page, html] of pages) {
    if (page === 'admin/index.html') continue;
    for (const [quoi, motif] of [['title', /<title>([^<]+)<\/title>/], ['description', /<meta name="description" content="([^"]+)"/]]) {
      const v = html.match(motif)?.[1];
      if (!v) problemes.push(`${page} : ${quoi} absent`);
      else if (vus[quoi].has(v)) problemes.push(`${page} : même ${quoi} que ${vus[quoi].get(v)}`);
      else vus[quoi].set(v, page);
    }
    if ((html.match(/<h1[\s>]/g) ?? []).length !== (page === 'jouer/index.html' ? 0 : 1)) problemes.push(`${page} : il faut un seul titre principal`);
  }

  // Rien qui identifie une personne : aucune autre adresse e-mail que le contact, aucun lien vers un compte personnel
  for (const [f, texte] of contenus) {
    for (const [adresse] of texte.matchAll(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi)) if (adresse !== config.contact) problemes.push(`${f} : adresse e-mail inattendue (${adresse.replace(/^(.).*@/, '$1…@')})`);
    if (/[\w-]+\.github\.io/.test(texte)) problemes.push(`${f} : lien vers une page GitHub personnelle`);
    for (const motif of motifsInterdits) if (texte.toLowerCase().includes(motif.trim().toLowerCase())) problemes.push(`${f} : contient un motif interdit`);
  }

  for (const f of fichiers) if (statSync(join(dossier, f)).size > TAILLE_MAX) problemes.push(`${f} : plus de 25 Mio, refusé par l'hébergeur`);
  if (fichiers.length > 20_000) problemes.push('plus de 20 000 fichiers : refusé par l\'hébergeur');
  return problemes;
}
