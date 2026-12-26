/**
 * Accès à l'interface de programmation de l'hébergeur (Cloudflare), pour ce que l'outil
 * wrangler ne fait pas simplement : connaître l'adresse gratuite du compte, trouver ou
 * créer la base, lire et écrire quelques lignes avec des paramètres.
 *
 * Le jeton n'est jamais affiché ni écrit sur le disque. Documentation :
 * https://developers.cloudflare.com/api/resources/d1/
 */
const RACINE = 'https://api.cloudflare.com/client/v4';

export class ErreurHebergeur extends Error {
  constructor(message, statut, codes = []) { super(message); this.statut = statut; this.codes = codes; }
}

export function creerClient({ jeton, compte = null, appel = fetch, delai = 30_000 }) {
  if (!jeton) throw new ErreurHebergeur('CLOUDFLARE_API_TOKEN est absent : voir docs/mise-en-ligne.md, étape 2.', 0);

  async function demander(chemin, { methode = 'GET', corps } = {}) {
    let r;
    try {
      r = await appel(`${RACINE}${chemin}`, {
        method: methode, signal: AbortSignal.timeout(delai),
        headers: { Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json' },
        ...(corps ? { body: JSON.stringify(corps) } : {}),
      });
    } catch (e) { throw new ErreurHebergeur(`L'hébergeur ne répond pas (${e.cause?.code ?? e.name}).`, 0); }
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.success) {
      const details = (d?.errors ?? []).map((e) => e.message).filter(Boolean).join(' ; ');
      const aide = /email_verification_required/.test(details) ? ' Confirmez d\'abord l\'adresse e-mail du compte : lien reçu par e-mail, ou à redemander sur dash.cloudflare.com.'
        : r.status === 401 || r.status === 403 ? ' Le jeton est refusé ou il lui manque une autorisation (docs/mise-en-ligne.md, étape 2).' : '';
      throw new ErreurHebergeur(`L'hébergeur a refusé ${methode} ${chemin.replace(/[0-9a-f]{32}/g, '…')} (${r.status}${details ? ` : ${details}` : ''}).${aide}`, r.status, (d?.errors ?? []).map((e) => e.code));
    }
    return d.result;
  }

  let identifiant = compte;
  /** Identifiant du compte : donné, ou lu quand le jeton n'ouvre qu'un seul compte. */
  async function lireCompte() {
    if (identifiant) return identifiant;
    const comptes = await demander('/accounts?per_page=5');
    if (!comptes.length) throw new ErreurHebergeur('Le jeton n\'ouvre aucun compte : il lui manque l\'autorisation « Account Settings : Read » (docs/mise-en-ligne.md, étape 2).', 0);
    if (comptes.length > 1) throw new ErreurHebergeur(`Le jeton ouvre ${comptes.length} comptes : précisez CLOUDFLARE_ACCOUNT_ID.`, 0);
    identifiant = comptes[0].id;
    return identifiant;
  }
  const duCompte = async (chemin, options) => demander(`/accounts/${await lireCompte()}${chemin}`, options);

  return {
    lireCompte,
    /** Adresse gratuite du compte, sans le nom du service : « exemple.workers.dev » ; null si elle n'est pas encore choisie. */
    async sousDomaine() {
      try {
        const { subdomain } = await duCompte('/workers/subdomain');
        return subdomain ? `${subdomain}.workers.dev` : null;
      } catch (e) {
        if (e.codes?.includes(10007)) return null;
        throw e;
      }
    },
    /** Réserve la première adresse gratuite libre de la liste ; null si toutes sont prises. */
    async reserverSousDomaine(noms) {
      for (const nom of noms) {
        try {
          await duCompte('/workers/subdomain', { methode: 'PUT', corps: { subdomain: nom } });
          return `${nom}.workers.dev`;
        } catch (e) { if (!e.codes?.includes(10031)) throw e; }
      }
      return null;
    },
    async trouverBase(nom) {
      const bases = await duCompte(`/d1/database?name=${encodeURIComponent(nom)}&per_page=50`);
      return bases.find((b) => b.name === nom)?.uuid ?? null;
    },
    /** Base créée dans l'Union européenne ; ce choix ne se change plus ensuite. */
    creerBase: async (nom) => (await duCompte('/d1/database', { methode: 'POST', corps: { name: nom, jurisdiction: 'eu' } })).uuid,
    /** Une requête avec ses paramètres (100 au plus) ; rend les lignes. */
    async requete(base, sql, params = []) {
      const r = await duCompte(`/d1/database/${base}/query`, { methode: 'POST', corps: { sql, params } });
      return r[0]?.results ?? [];
    },
    /** Plusieurs requêtes d'un coup : toutes passent, ou aucune. */
    lot: (base, requetes) => duCompte(`/d1/database/${base}/query`, { methode: 'POST', corps: { batch: requetes } }),
    /** Repère de la base à une date donnée (sept derniers jours avec l'offre gratuite, trente avec l'offre payante). */
    repere: async (base, date) => (await duCompte(`/d1/database/${base}/time_travel/bookmark?timestamp=${encodeURIComponent(date)}`)).bookmark,
    /** Ramène toute la base à un repère ; rend le repère d'avant, qui permet d'annuler. */
    revenir: async (base, repere) => (await duCompte(`/d1/database/${base}/time_travel/restore?bookmark=${encodeURIComponent(repere)}`, { methode: 'POST' })).previous_bookmark,
  };
}
