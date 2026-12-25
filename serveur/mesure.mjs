/**
 * Statistiques : des additions par jour, sans identifiant ni adresse IP.
 *
 * Les événements reçus s'additionnent d'abord en mémoire, puis sont écrits ensemble
 * quelques secondes plus tard : plus il y a de monde, plus on économise d'écritures. Au-delà d'un
 * plafond quotidien, les statistiques s'arrêtent jusqu'au lendemain : l'offre gratuite
 * de la base limite les écritures, et les sauvegardes des joueurs passent d'abord.
 */
import { DETAILS_LIBRES, mesureValide } from '../src/plateforme/evenements.js';
import { ErreurHTTP, familleNavigateur, jourParis, lireTexte } from './outils.mjs';
import { exigerMemeOrigine, limiter } from './securite.mjs';

const DELAI = 8000;
/** Lignes écrites par jour pour les statistiques (l'offre gratuite de la base en permet 100 000 en tout). */
export const ECRITURES_PAR_JOUR = 60_000;
/** Détails libres (sites d'origine, campagnes) distincts par jour ; les suivants sont regroupés. */
export const DETAILS_PAR_JOUR = 200;

const attente = new Map(); // « jour|mesure|détail » → nombre
let prevuJusque = 0;
let satureLe = null;

export function ajouter(jour, mesure, detail, n = 1) {
  const cle = `${jour}|${mesure}|${detail}`;
  attente.set(cle, (attente.get(cle) ?? 0) + n);
}

/** Écrit ce qui attend. Rend le nombre de lignes écrites. */
export async function vider(env) {
  if (!attente.size) return 0;
  const lignes = [...attente].map(([cle, n]) => [...cle.split('|'), n]);
  attente.clear();
  const ecrire = env.BASE.prepare('INSERT INTO compteurs (jour, mesure, detail, valeur) VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO UPDATE SET valeur = valeur + excluded.valeur');
  const ecrireLibre = env.BASE.prepare(`INSERT INTO compteurs (jour, mesure, detail, valeur)
    SELECT ?1, ?2, CASE WHEN EXISTS (SELECT 1 FROM compteurs WHERE jour = ?1 AND mesure = ?2 AND detail = ?3)
      OR (SELECT COUNT(*) FROM compteurs WHERE jour = ?1 AND mesure = ?2) < ?5 THEN ?3 ELSE 'autres' END, ?4 WHERE true
    ON CONFLICT DO UPDATE SET valeur = valeur + excluded.valeur`);
  const suivi = env.BASE.prepare('INSERT INTO compteurs (jour, mesure, detail, valeur) VALUES (?1, \'interne\', \'ecritures\', ?2) ON CONFLICT DO UPDATE SET valeur = valeur + excluded.valeur RETURNING valeur');
  const jour = lignes.at(-1)[0];
  const resultats = await env.BASE.batch([
    ...lignes.map(([j, m, d, n]) => (DETAILS_LIBRES.includes(m) ? ecrireLibre.bind(j, m, d, n, DETAILS_PAR_JOUR) : ecrire.bind(j, m, d, n))),
    suivi.bind(jour, lignes.length + 1),
  ]);
  if ((resultats.at(-1).results[0]?.valeur ?? 0) >= (Number(env.ECRITURES_PAR_JOUR) || ECRITURES_PAR_JOUR)) satureLe = jour;
  return lignes.length + 1;
}

/** Programme une écriture groupée, une seule à la fois. L'échéance évite de rester bloqué si l'hébergeur interrompt l'attente. */
function programmer(env, ctx) {
  const maintenant = Date.now();
  if (maintenant < prevuJusque) return;
  prevuJusque = maintenant + DELAI + 5000;
  ctx.waitUntil(new Promise((r) => { setTimeout(r, Number(env.DELAI_MESURE ?? DELAI)); }).then(() => { prevuJusque = 0; return vider(env); }));
}

export async function recevoirMesures(requete, env, ctx, url) {
  exigerMemeOrigine(requete, url);
  await limiter(requete, env, 'mesure');
  const texte = await lireTexte(requete, 8000);
  const vide = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  const navigateur = familleNavigateur(requete.headers.get('User-Agent') ?? '');
  const jour = jourParis();
  if (navigateur === 'robot' || satureLe === jour || requete.headers.get('Sec-GPC') === '1') return vide;
  let evenements;
  try { evenements = JSON.parse(texte).e; } catch { throw new ErreurHTTP(400, 'Contenu illisible.'); }
  if (!Array.isArray(evenements) || evenements.length > 40) throw new ErreurHTTP(400, 'Contenu illisible.');
  let visite = false;
  for (const ligne of evenements) {
    const [mesure, detail] = Array.isArray(ligne) ? ligne : [];
    if (!mesureValide(mesure, detail)) continue;
    ajouter(jour, mesure, detail);
    visite ||= mesure === 'visite';
  }
  if (visite) {
    const pays = requete.cf?.country ?? requete.headers.get('CF-IPCountry');
    ajouter(jour, 'pays', /^[A-Z][A-Z0-9]$/.test(pays ?? '') ? pays : 'XX');
    ajouter(jour, 'navigateur', navigateur);
  }
  if (attente.size) programmer(env, ctx);
  return vide;
}

/** Pour les tests. */
export const oublierMesures = () => { attente.clear(); prevuJusque = 0; satureLe = null; };
