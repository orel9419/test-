/** Ce que la construction du site accepte, et surtout ce qu'elle refuse. */
import { describe, expect, it } from 'vitest';
import { lireConfiguration, sirenValide, verifierEditeur } from '../../site/configuration.mjs';
import { ENTREPRISE, PARTICULIER, PREMIUM, PUBLICITE, SOCIETE, VARIANTES } from '../aides/site.js';

const erreurs = (env) => lireConfiguration(env).erreurs.join('\n');
const base = VARIANTES['particulier avec serveur'];

describe('réglages du site', () => {
  it('chaque variante prévue est acceptée', () => {
    for (const [nom, env] of Object.entries(VARIANTES)) expect(erreurs(env), nom).toBe('');
  });

  it('un site public exige un contact et un éditeur identifiable par l\'hébergeur', () => {
    expect(erreurs({ SITE_URL: 'https://jeu.exemple' })).toMatch(/CONTACT_SITE[\s\S]*EDITEUR_JSON est absent/);
    expect(erreurs({ ...base, EDITEUR_JSON: '{"statut":"non-professionnel"}' })).toMatch(/communiquée à l'hébergeur/);
    expect(erreurs({ ...base, EDITEUR_JSON: '{"statut":"inconnu"}' })).toMatch(/statut inconnu/);
    expect(erreurs({ ...base, EDITEUR_JSON: '{oups' })).toMatch(/JSON illisible/);
    expect(erreurs({ ...base, CONTACT_SITE: 'pas une adresse' })).toMatch(/adresse e-mail invalide/);
    for (const url of ['http://jeu.exemple', 'https://jeu.exemple/chemin', 'jeu.exemple', 'https://x:y@jeu.exemple']) expect(erreurs({ ...base, SITE_URL: url }), url).toMatch(/SITE_URL/);
  });

  it('un éditeur professionnel donne toutes les mentions que la loi exige', () => {
    expect(verifierEditeur(ENTREPRISE)).toEqual([]);
    expect(verifierEditeur(SOCIETE)).toEqual([]);
    for (const champ of ['nom', 'adresse', 'telephone', 'siren', 'registre', 'tva']) expect(verifierEditeur({ ...ENTREPRISE, [champ]: undefined }).join(), champ).toContain(`« ${champ} »`);
    for (const champ of ['denomination', 'forme', 'capital', 'directeurPublication']) expect(verifierEditeur({ ...SOCIETE, [champ]: '' }).join(), champ).toContain(`« ${champ} »`);
  });

  it('un numéro SIREN faux est refusé', () => {
    expect(sirenValide('000000018')).toBe(true);
    expect(sirenValide('000 000 018')).toBe(true);
    for (const faux of ['000000019', '123456789', '12345678', '000000000', '', undefined]) expect(sirenValide(faux), String(faux)).toBe(false);
  });

  it('ni publicité ni vente pour un éditeur non professionnel, ou sans serveur', () => {
    const [pub, prem] = [JSON.stringify(PUBLICITE), JSON.stringify(PREMIUM)];
    expect(erreurs({ ...base, PUBLICITE_JSON: pub })).toMatch(/La publicité reste verrouillée/);
    expect(erreurs({ ...base, PREMIUM_JSON: prem })).toMatch(/Le Premium reste verrouillé/);
    const pro = { ...base, SERVEUR: 'non', EDITEUR_JSON: JSON.stringify(ENTREPRISE) };
    expect(erreurs({ ...pro, PUBLICITE_JSON: pub })).toMatch(/La publicité a besoin du serveur/);
    expect(erreurs({ ...pro, PREMIUM_JSON: prem })).toMatch(/Le Premium a besoin du serveur/);
    // Même sans adresse publique, un éditeur incomplet ne débloque rien
    expect(erreurs({ SERVEUR: 'oui', EDITEUR_JSON: JSON.stringify({ ...ENTREPRISE, siren: '1' }), PUBLICITE_JSON: pub })).toMatch(/verrouillée/);
  });

  it('refuse un identifiant de publicité ou un lien de paiement mal formé', () => {
    const pro = { ...base, EDITEUR_JSON: JSON.stringify(ENTREPRISE) };
    const publicite = (p) => erreurs({ ...pro, PUBLICITE_JSON: JSON.stringify({ ...PUBLICITE, ...p }) });
    expect(publicite({ client: 'pub-1' })).toMatch(/ca-pub/);
    expect(publicite({ emplacements: { 'tableau-de-bord': '1000000001' } })).toMatch(/emplacement inconnu/);
    expect(publicite({ emplacements: { 'accueil-haut': 'x' } })).toMatch(/identifiant de bloc invalide/);
    expect(publicite({ emplacements: {}, pauseEntreParties: false })).toMatch(/aucun emplacement/);
    const premium = (p) => erreurs({ ...pro, PREMIUM_JSON: JSON.stringify({ ...PREMIUM, ...p }) });
    expect(premium({ prix: '3.99' })).toMatch(/prix/);
    expect(premium({ lienPaiement: 'https://exemple.fr/payer' })).toMatch(/buy\.stripe\.com/);
    expect(premium({ mediateur: null })).toMatch(/mediateur/);
    expect(premium({ vendeur: '' })).toMatch(/vendeur/);
  });

  it('les réglages d\'exemple ne contiennent aucune personne réelle', () => {
    expect(PARTICULIER).toEqual({ statut: 'non-professionnel', identiteCommuniqueeHebergeur: true });
  });
});
