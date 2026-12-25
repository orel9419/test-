/** Variantes du site assemblées en mémoire, sans construire le jeu : quelques millisecondes chacune. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { lireConfiguration } from '../../site/configuration.mjs';
import { assemblerSite } from '../../site/assemblage.mjs';
import { controlerSite } from '../../site/controles.mjs';

export const CONTACT = 'contact@jeu.exemple';
const PUBLIC = { SITE_URL: 'https://jeu.exemple', CONTACT_SITE: CONTACT };
export const PARTICULIER = { statut: 'non-professionnel', identiteCommuniqueeHebergeur: true };
export const ENTREPRISE = {
  statut: 'entreprise-individuelle', nom: 'Camille Exemple', nomCommercial: 'Studio Exemple', adresse: '1 rue de l\'Exemple, 00000 Exemple',
  telephone: '+33 1 00 00 00 00', siren: '000000018', registre: 'RNE', tva: 'franchise',
};
export const SOCIETE = {
  statut: 'societe', denomination: 'Exemple Jeux', forme: 'SASU', capital: '1 000 €', directeurPublication: 'Dominique Exemple', adresse: '2 rue de l\'Exemple, 00000 Exemple',
  telephone: '+33 1 00 00 00 00', siren: '000000018', registre: 'RCS Exemple', tva: 'FR00000000018',
};
export const PUBLICITE = {
  client: 'ca-pub-0000000000000000', pauseEntreParties: true,
  emplacements: { 'accueil-haut': '1000000001', 'accueil-bas': '1000000002', 'article-milieu': '1000000003', 'article-fin': '1000000004', 'jeu-accueil': '1000000005', 'jeu-fin': '1000000006' },
};
export const PREMIUM = { prix: '3,99 €', lienPaiement: 'https://buy.stripe.com/exemple', vendeur: 'Vendeur d\'exemple', mediateur: { nom: 'Médiateur d\'exemple', url: 'https://mediateur.exemple/' } };

/** Réglages de chaque site possible, du simple aperçu au site financé et vendu. */
export const VARIANTES = {
  apercu: {},
  particulier: { ...PUBLIC, EDITEUR_JSON: JSON.stringify(PARTICULIER) },
  'particulier avec serveur': { ...PUBLIC, SERVEUR: 'oui', EDITEUR_JSON: JSON.stringify(PARTICULIER) },
  'entreprise avec publicité': { ...PUBLIC, SERVEUR: 'oui', EDITEUR_JSON: JSON.stringify(ENTREPRISE), PUBLICITE_JSON: JSON.stringify(PUBLICITE) },
  'société avec publicité et Premium': { ...PUBLIC, SERVEUR: 'oui', EDITEUR_JSON: JSON.stringify(SOCIETE), PUBLICITE_JSON: JSON.stringify(PUBLICITE), PREMIUM_JSON: JSON.stringify(PREMIUM) },
};

export const ACTIFS = {
  style: 'assets/site.css', script: 'assets/site.js', jeu: { script: 'assets/jeu.js', style: 'assets/jeu.css' }, admin: { script: 'assets/admin.js', style: 'assets/admin.css' },
  date: '2027-01-02T10:00:00.000Z', encadre: '<p>Encadré de garantie d\'exemple.</p>',
};
/** Fichiers que la construction ajoute aux pages (images, icônes, programmes). */
export const DEPOSES = [
  'assets/site.css', 'assets/site.js', 'assets/jeu.js', 'assets/jeu.css', 'assets/admin.js', 'assets/admin.css', 'theme-initial.js', 'navigateur-ancien.js', 'apercu-partage.jpg', 'sw.js',
  'icones/icone.svg', 'icones/favicon-32.png', 'icones/apple-touch-icon.png', 'icones/icone-192.png', 'icones/icone-512.png', 'icones/icone-maskable-512.png',
  'images/jeu-tableau.webp', 'images/jeu-bilan.webp', 'images/jeu-3d.webp',
];

export function assembler(env) {
  const config = lireConfiguration({ VERSION_SITE: 'essai', ...env });
  return { config, ...(config.erreurs.length ? { fichiers: new Map(), pages: [] } : assemblerSite(config, ACTIFS)) };
}

/** Écrit un site assemblé dans un dossier temporaire et le passe aux contrôles de construction. */
export function controler({ config, fichiers }, retouches = {}, motifs = []) {
  const dossier = mkdtempSync(join(tmpdir(), 'site-'));
  try {
    const tout = new Map([...DEPOSES.map((f) => [f, '']), ...fichiers, ...Object.entries(retouches)]);
    for (const [f, contenu] of tout) { mkdirSync(dirname(join(dossier, f)), { recursive: true }); writeFileSync(join(dossier, f), contenu); }
    return controlerSite(dossier, [...tout.keys()], config, motifs);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
}

/** Texte lisible d'une page : ni balises, ni programmes. */
export const texteDe = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '\'').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
