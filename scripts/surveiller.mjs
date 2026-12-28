/**
 * Surveillance du site, lancée par .github/workflows/surveillance.yml : demandée toutes les
 * heures, elle passe quand GitHub a de la place, en pratique toutes les 4 à 9 heures.
 *
 * Trois essais espacés écartent les incidents d'une seconde. Un vrai problème ouvre un
 * ticket dans le dépôt, attribué à son propriétaire : GitHub lui écrit alors un e-mail. Le
 * ticket se ferme seul quand tout est rentré dans l'ordre. Un seul ticket par sujet, et
 * aucune adresse dedans : le site ne doit pas mener au compte de son auteur, ni l'inverse.
 *
 *   SITE_URL=https://… node scripts/surveiller.mjs      sans GITHUB_TOKEN : affiche, sans ticket
 */
import { fileURLToPath } from 'node:url';
import { creerClient } from './lib/cloudflare.mjs';
import { controlerEnLigne } from './lib/controles-en-ligne.mjs';
import { preparerEnvoi } from '../serveur/alertes.mjs';
import { NOM } from './deployer.mjs';

/** Ce que signale le serveur, en clair. */
const AVERTISSEMENTS = {
  'entretien-en-retard': 'l\'entretien automatique n\'est pas passé depuis deux jours',
  'alerte-erreurs': 'de nouvelles erreurs sont apparues dans le jeu',
  'alerte-stockage': 'la base est bientôt pleine',
  'alerte-ecritures': 'le plafond quotidien d\'écritures est atteint : affluence exceptionnelle, ou abus',
  'alerte-entretien': 'l\'entretien automatique a échoué',
  'base-indisponible': 'la base de données ne répond pas',
};
export const SUJETS = {
  panne: { etiquette: 'site-en-panne', titre: 'Le site répond mal', suite: 'Que faire : docs/exploitation.md, « Le site ne répond pas ».' },
  avertissement: { etiquette: 'site-a-surveiller', titre: 'Le site fonctionne, mais demande un coup d\'œil', suite: 'Détails dans le tableau de bord privé (/admin/). Marche à suivre : docs/exploitation.md, « Les alertes ».' },
};

/** Ouvre, complète ou ferme le ticket d'un sujet. `constats` vide : tout va bien. */
export async function tenirTicket(github, sujet, constats) {
  const { etiquette, titre, suite } = SUJETS[sujet];
  const [ouvert] = await github('GET', `/issues?state=open&labels=${etiquette}&per_page=1`);
  if (!constats.length) {
    if (!ouvert) return 'rien';
    await github('POST', `/issues/${ouvert.number}/comments`, { body: 'Tout est rentré dans l\'ordre.' });
    await github('PATCH', `/issues/${ouvert.number}`, { state: 'closed', state_reason: 'completed' });
    return 'fermé';
  }
  const corps = `${constats.map((c) => `- ${c}`).join('\n')}\n\n${suite}\n\n_Ticket ouvert et fermé automatiquement par la surveillance._`;
  if (!ouvert) {
    await github('POST', '/issues', { title: titre, body: corps, labels: [etiquette], assignees: [github.proprietaire] });
    return 'ouvert';
  }
  if (ouvert.body !== corps) { await github('PATCH', `/issues/${ouvert.number}`, { body: corps }); return 'mis à jour'; }
  return 'inchangé';
}

export function creerGitHub({ depot, jeton, appel = fetch }) {
  const demander = async (methode, chemin, corps) => {
    const r = await appel(`https://api.github.com/repos/${depot}${chemin}`, {
      method: methode, signal: AbortSignal.timeout(15_000), ...(corps ? { body: JSON.stringify(corps) } : {}),
      headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'surveillance-du-site' },
    });
    if (!r.ok) throw new Error(`GitHub a refusé ${methode} ${chemin.split('?')[0]} (${r.status}).`);
    return r.json();
  };
  demander.proprietaire = depot.split('/')[0];
  return demander;
}

/** Adresse surveillée : donnée, sinon celle du dernier déploiement, gardée dans la base. */
async function adresse(env) {
  if (env.SITE_URL?.trim()) return env.SITE_URL.trim();
  if (!env.CLOUDFLARE_API_TOKEN) return null;
  const client = creerClient({ jeton: env.CLOUDFLARE_API_TOKEN, compte: env.CLOUDFLARE_ACCOUNT_ID?.trim() || null });
  const base = await client.trouverBase(env.NOM_SERVICE?.trim() || NOM);
  if (!base) return null;
  const [ligne] = await client.requete(base, 'SELECT valeur FROM etat WHERE cle = \'reglages\'');
  return ligne ? JSON.parse(ligne.valeur).SITE_URL : null;
}

export async function surveiller(env = process.env, { essais = 3, pause = 20_000, appel = fetch } = {}) {
  const url = await adresse(env);
  if (!url) return { url: null };
  if (env.GITHUB_ACTIONS) for (const v of [url, new URL(url).hostname]) console.log(`::add-mask::${v}`);
  let etat;
  for (let i = 0; i < essais; i++) {
    if (i) await new Promise((r) => { setTimeout(r, pause); });
    etat = await controlerEnLigne(url, { appel });
    if (!etat.problemes.length) break;
  }
  const avertissements = etat.avertissements.map((a) => AVERTISSEMENTS[a] ?? a);
  const tickets = {};
  if (env.GITHUB_TOKEN && env.GITHUB_REPOSITORY) {
    const github = creerGitHub({ depot: env.GITHUB_REPOSITORY, jeton: env.GITHUB_TOKEN, appel });
    tickets.panne = await tenirTicket(github, 'panne', etat.problemes);
    // Site en panne : on ne sait rien des avertissements, le second ticket reste comme il est
    if (!etat.problemes.length) tickets.avertissement = await tenirTicket(github, 'avertissement', avertissements);
  }
  // Message sur le téléphone, si un canal est réglé, seulement quand la panne commence
  if (tickets.panne === 'ouvert' && env.ALERTE_URL) {
    const envoi = preparerEnvoi(env.ALERTE_URL, SUJETS.panne.titre, etat.problemes.join('\n'));
    if (envoi) await appel(envoi.url, envoi.options).catch(() => {});
  }
  return { url, ...etat, avertissements, tickets };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const r = await surveiller();
    if (!r.url) console.log('Aucun site en ligne à surveiller pour l\'instant.');
    else {
      console.log(r.problemes.length ? `Problèmes :\n${r.problemes.map((p) => `  - ${p}`).join('\n')}` : `Tout répond (accueil en ${r.ms} ms).`);
      if (r.avertissements.length) console.log(`À surveiller :\n${r.avertissements.map((p) => `  - ${p}`).join('\n')}`);
      for (const [sujet, action] of Object.entries(r.tickets)) if (action !== 'rien') console.log(`Ticket « ${SUJETS[sujet].titre} » : ${action}.`);
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
