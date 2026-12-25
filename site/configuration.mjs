/**
 * Configuration du site, lue dans les variables d'environnement à la construction.
 *
 * Rien de personnel n'est écrit dans le dépôt : l'adresse de contact et l'identité
 * légale de l'éditeur arrivent par des variables (secrets de l'hébergeur de code),
 * et la construction refuse de publier une page légale incomplète plutôt que
 * d'inventer ce qui manque.
 *
 *   SITE_URL        https://exemple.fr          adresse publique ; absente : aperçu privé
 *   CONTACT_SITE    contact@exemple.fr          adresse publique du projet
 *   EDITEUR_JSON    {"statut":"…", …}           identité de l'éditeur (voir verifierEditeur)
 *   SERVEUR         oui | non                   sauvegarde en ligne, statistiques, erreurs
 *   PUBLICITE_JSON  {"client":"ca-pub-…", …}    publicité (exige un éditeur professionnel)
 *   PREMIUM_JSON    {"prix":"…", …}             version sans publicité (même exigence)
 *   VERIFICATION_GOOGLE, VERIFICATION_BING      codes de Search Console et Webmaster Tools
 *   INDEXNOW_CLE    32 caractères hexadécimaux  signalement des pages aux moteurs
 *   VERSION_SITE    1a2b3c4                     version affichée dans le tableau de bord
 */
import { IDENTITE } from '../src/identite.js';
import { EMPLACEMENTS } from '../src/plateforme/emplacements.js';

/** Hébergeur (article 1-1 de la loi du 21 juin 2004) : coordonnées publiques de Cloudflare. */
export const HEBERGEUR = Object.freeze({
  nom: 'Cloudflare, Inc.',
  adresse: '101 Townsend Street, San Francisco, CA 94107, États-Unis',
  telephone: '+1 (650) 319-8930',
  site: 'https://www.cloudflare.com/fr-fr/',
  confidentialite: 'https://www.cloudflare.com/fr-fr/privacypolicy/',
});

export const STATUTS_EDITEUR = Object.freeze({
  'non-professionnel': 'particulier, à titre non professionnel',
  'entreprise-individuelle': 'entreprise individuelle',
  societe: 'société',
});

const COURRIEL = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i;
const TELEPHONE = /^\+?[\d .()-]{8,24}$/;

/** Numéro SIREN plausible : neuf chiffres et clé de contrôle (algorithme de Luhn). */
export function sirenValide(siren) {
  const chiffres = String(siren ?? '').replace(/\s/g, '');
  if (!/^\d{9}$/.test(chiffres)) return false;
  let somme = 0;
  [...chiffres].reverse().forEach((c, i) => {
    let n = Number(c);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    somme += n;
  });
  return somme > 0 && somme % 10 === 0;
}

/**
 * Contrôle l'identité de l'éditeur. Rend la liste de ce qui manque ou paraît faux,
 * en clair : cette liste s'affiche quand la construction s'arrête.
 */
export function verifierEditeur(editeur) {
  if (!editeur || typeof editeur !== 'object') return ['EDITEUR_JSON est absent : qui édite le site ?'];
  const { statut } = editeur;
  if (!(statut in STATUTS_EDITEUR)) return [`statut inconnu : « ${statut} » (attendu : ${Object.keys(STATUTS_EDITEUR).join(', ')})`];
  if (statut === 'non-professionnel') {
    return editeur.identiteCommuniqueeHebergeur === true ? [] : [
      'un éditeur non professionnel ne peut rester anonyme que si son identité a été communiquée à l\'hébergeur (article 1-1, II de la loi du 21 juin 2004) : '
      + 'renseignez vos nom, adresse et téléphone dans votre compte d\'hébergement, puis ajoutez "identiteCommuniqueeHebergeur": true',
    ];
  }
  const manques = [];
  const exiger = (champ, libelle, controle = (v) => typeof v === 'string' && v.trim().length > 1) => {
    if (!controle(editeur[champ])) manques.push(`${libelle} (« ${champ} »)`);
  };
  if (statut === 'entreprise-individuelle') exiger('nom', 'nom et prénom de l\'entrepreneur');
  else {
    exiger('denomination', 'dénomination sociale');
    exiger('forme', 'forme juridique');
    exiger('capital', 'capital social');
    exiger('directeurPublication', 'directeur de la publication (le représentant légal)');
  }
  exiger('adresse', 'adresse (domiciliation possible)', (v) => typeof v === 'string' && v.trim().length > 9);
  exiger('telephone', 'numéro de téléphone', (v) => TELEPHONE.test(v ?? ''));
  exiger('siren', 'numéro SIREN valide', sirenValide);
  exiger('registre', 'registre d\'immatriculation (RCS ou RNE)');
  exiger('tva', 'numéro de TVA intracommunautaire, ou « franchise »');
  return manques;
}

const oui = (v) => /^(oui|1|true|yes)$/i.test(String(v ?? '').trim());

function lireJSON(texte, nom, erreurs) {
  if (!texte || !String(texte).trim()) return null;
  try {
    const v = JSON.parse(texte);
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
    erreurs.push(`${nom} : un objet JSON est attendu`);
  } catch { erreurs.push(`${nom} : JSON illisible`); }
  return null;
}

function lireAdresse(texte, erreurs) {
  if (!texte) return null;
  try {
    const u = new URL(texte);
    if (u.protocol !== 'https:' || u.username || u.search || u.hash || u.pathname !== '/') throw new Error();
    return u.origin;
  } catch { erreurs.push('SITE_URL : une adresse https sans chemin est attendue, par exemple https://exemple.fr'); }
  return null;
}

/** Réglages de la publicité : identifiants contrôlés, emplacements connus seulement. */
export function lirePublicite(p, erreurs) {
  if (!p) return null;
  if (!/^ca-pub-\d{16}$/.test(p.client ?? '')) erreurs.push('PUBLICITE_JSON : « client » doit ressembler à ca-pub-1234567890123456');
  const emplacements = {};
  for (const [id, slot] of Object.entries(p.emplacements ?? {})) {
    if (!EMPLACEMENTS[id]) erreurs.push(`PUBLICITE_JSON : emplacement inconnu « ${id} »`);
    else if (!/^\d{6,12}$/.test(String(slot))) erreurs.push(`PUBLICITE_JSON : identifiant de bloc invalide pour « ${id} »`);
    else emplacements[id] = String(slot);
  }
  if (!Object.keys(emplacements).length && !p.pauseEntreParties) erreurs.push('PUBLICITE_JSON : aucun emplacement');
  return { client: p.client, emplacements, pauseEntreParties: p.pauseEntreParties === true, essai: p.essai === true };
}

/** Réglages du Premium : paiement chez Stripe, prix affiché, médiateur obligatoire. */
export function lirePremium(p, erreurs) {
  if (!p) return null;
  if (!/^\d+(,\d{2})? €$/.test(p.prix ?? '')) erreurs.push('PREMIUM_JSON : « prix » doit ressembler à "3,99 €"');
  if (!/^https:\/\/buy\.stripe\.com\/[\w/-]+$/.test(p.lienPaiement ?? '')) erreurs.push('PREMIUM_JSON : « lienPaiement » doit être un lien de paiement https://buy.stripe.com/…');
  if (!p.vendeur || typeof p.vendeur !== 'string') erreurs.push('PREMIUM_JSON : « vendeur » (qui vend et facture : vous, ou le prestataire de paiement)');
  if (!p.mediateur?.nom || !/^https:\/\//.test(p.mediateur?.url ?? '')) erreurs.push('PREMIUM_JSON : « mediateur » {"nom", "url"} (médiateur de la consommation, obligatoire pour vendre à des particuliers)');
  return { prix: p.prix, lienPaiement: p.lienPaiement, vendeur: p.vendeur, mediateur: p.mediateur };
}

/**
 * Lit et contrôle la configuration.
 * @param {Record<string, string|undefined>} env variables d'environnement
 * @returns la configuration, avec `erreurs` : la construction s'arrête si elle n'est pas vide
 */
export function lireConfiguration(env = process.env) {
  const erreurs = [];
  const url = lireAdresse(env.SITE_URL, erreurs);
  const contact = env.CONTACT_SITE?.trim() || null;
  if (contact && !COURRIEL.test(contact)) erreurs.push('CONTACT_SITE : adresse e-mail invalide');
  const editeur = lireJSON(env.EDITEUR_JSON, 'EDITEUR_JSON', erreurs);
  const professionnel = Boolean(editeur) && editeur.statut !== 'non-professionnel' && verifierEditeur(editeur).length === 0;

  if (url) {
    if (!contact) erreurs.push('CONTACT_SITE est obligatoire pour un site public');
    erreurs.push(...verifierEditeur(editeur).map((m) => `Mentions légales : ${m}`));
  }

  const publiciteBrute = lireJSON(env.PUBLICITE_JSON, 'PUBLICITE_JSON', erreurs);
  const premiumBrut = lireJSON(env.PREMIUM_JSON, 'PREMIUM_JSON', erreurs);
  for (const [demande, quoi] of [[publiciteBrute, 'La publicité'], [premiumBrut, 'Le Premium']]) {
    if (demande && !professionnel) {
      erreurs.push(`${quoi} reste verrouillé${quoi.startsWith('La') ? 'e' : ''} : un site qui rapporte de l'argent est professionnel, `
        + 'ses mentions légales doivent identifier l\'éditeur (EDITEUR_JSON, statut « entreprise-individuelle » ou « societe »)');
    }
  }
  const serveur = oui(env.SERVEUR);
  if (premiumBrut && !serveur) erreurs.push('Le Premium a besoin du serveur (SERVEUR=oui) pour délivrer et contrôler les codes');
  if (publiciteBrute && !serveur) erreurs.push('La publicité a besoin du serveur (SERVEUR=oui) : la politique de sécurité à jeton unique est calculée à chaque page');

  const cle = env.INDEXNOW_CLE?.trim() || null;
  if (cle && !/^[a-f0-9]{32}$/.test(cle)) erreurs.push('INDEXNOW_CLE : 32 caractères hexadécimaux attendus');

  return {
    identite: IDENTITE,
    url,
    contact,
    editeur,
    professionnel,
    hebergeur: HEBERGEUR,
    serveur,
    /** Adresses « /guides/ » quand un vrai serveur sert les pages ; « guides/index.html » pour un dossier ouvert tel quel. */
    adressesPropres: Boolean(url) || serveur,
    publicite: lirePublicite(publiciteBrute, erreurs),
    premium: lirePremium(premiumBrut, erreurs),
    verifications: { google: env.VERIFICATION_GOOGLE?.trim() || null, bing: env.VERIFICATION_BING?.trim() || null },
    indexNow: cle,
    version: (env.VERSION_SITE ?? '').replace(/[^\w.-]/g, '').slice(0, 40) || 'locale',
    erreurs,
  };
}
