/**
 * Le site en ligne répond-il comme prévu ? Mêmes contrôles après un déploiement
 * (scripts/deployer.mjs) et à chaque passage de la surveillance (scripts/surveiller.mjs).
 */
const DELAI = 15_000;

/** Lit une adresse sans jamais lever d'exception : { statut: 0 } quand le réseau ne répond pas. */
async function lire(appel, url) {
  const debut = Date.now();
  try {
    const r = await appel(url, { redirect: 'manual', signal: AbortSignal.timeout(DELAI), headers: { 'Cache-Control': 'no-cache', 'User-Agent': 'surveillance-du-site' } });
    return { statut: r.status, enTetes: r.headers, texte: await r.text(), ms: Date.now() - debut };
  } catch { return { statut: 0, enTetes: new Headers(), texte: '', ms: Date.now() - debut }; }
}
const enJSON = (r) => { try { return JSON.parse(r.texte); } catch { return null; } };

/**
 * @param {string} url adresse du site, sans barre finale
 * @param {{ version?: string|null, serveur?: boolean, appel?: typeof fetch }} options `version` : celle qui vient d'être envoyée
 * @returns {{ problemes: string[], avertissements: string[], injoignable: boolean, ms: number }}
 */
export async function controlerEnLigne(url, { version = null, serveur = true, appel = fetch } = {}) {
  const chemins = { accueil: '/', jeu: '/jouer/', version: '/version.json', plan: '/sitemap.xml', robots: '/robots.txt', absente: '/cette-page-n-existe-pas/', ...(serveur ? { sante: '/api/sante', admin: '/admin/' } : {}) };
  const r = Object.fromEntries(await Promise.all(Object.entries(chemins).map(async ([nom, chemin]) => [nom, await lire(appel, `${url}${chemin}`)])));
  const lectures = Object.values(r);
  // Rien ne répond : panne complète, ou réseau d'ici coupé. Inutile d'en dresser la liste.
  if (lectures.every((x) => x.statut === 0)) return { problemes: ['le site ne répond pas du tout'], avertissements: [], injoignable: true, ms: 0 };

  const problemes = [];
  const exiger = (vrai, texte) => { if (!vrai) problemes.push(texte); };
  exiger(r.accueil.statut === 200 && /<h1[\s>]/.test(r.accueil.texte), `la page d'accueil répond mal (${r.accueil.statut || 'aucune réponse'})`);
  exiger(/default-src 'self'/.test(r.accueil.enTetes.get('Content-Security-Policy') ?? ''), 'la politique de sécurité n\'est plus envoyée');
  exiger(r.jeu.statut === 200 && r.jeu.texte.includes('id="racine"'), `la page du jeu répond mal (${r.jeu.statut || 'aucune réponse'})`);
  // Le programme du jeu lui-même : une page qui s'affiche sans son programme ne sert à rien
  const programme = r.jeu.texte.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
  if (programme) {
    const p = await lire(appel, new URL(programme, `${url}/jouer/`).href);
    exiger(p.statut === 200 && /javascript/.test(p.enTetes.get('Content-Type') ?? ''), `le programme du jeu est introuvable (${p.statut || 'aucune réponse'})`);
  } else if (r.jeu.statut === 200) problemes.push('la page du jeu n\'appelle aucun programme');
  exiger(r.absente.statut === 404, `une adresse inconnue répond ${r.absente.statut || 'mal'} au lieu de 404`);
  exiger(r.robots.statut === 200 && /Sitemap:/.test(r.robots.texte), 'robots.txt n\'indique pas le plan du site');
  exiger(r.plan.statut === 200 && r.plan.texte.includes('<urlset'), 'le plan du site est absent');
  const enLigne = enJSON(r.version)?.version ?? null;
  if (version) exiger(enLigne === version, `la version en ligne est ${enLigne ?? 'inconnue'}, pas celle qui vient d'être envoyée`);
  let avertissements = [];
  if (serveur) {
    const sante = enJSON(r.sante);
    exiger(r.sante.statut === 200 && sante?.ok === true, `le serveur (sauvegardes, statistiques) répond mal (${r.sante.statut || 'aucune réponse'})`);
    if (version && sante?.ok) exiger(sante.version === version, 'le serveur tourne encore avec l\'ancienne version');
    exiger(/noindex/.test(r.admin.enTetes.get('X-Robots-Tag') ?? ''), 'le tableau de bord n\'interdit plus son référencement');
    avertissements = (sante?.avertissements ?? []).filter((x) => /^[\w-]{1,60}$/.test(x));
  }
  return { problemes, avertissements, injoignable: false, ms: r.accueil.ms };
}
