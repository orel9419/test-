/**
 * Version sans publicité : page de présentation, page de remerciement (qui remet le code)
 * et conditions de vente. Rien n'est produit tant que le Premium n'est pas configuré.
 *
 * Verrou supplémentaire : la loi impose de recopier un encadré sur la garantie légale de
 * conformité (annexe à l'article D. 211-4 du code de la consommation). Il doit être repris
 * mot pour mot depuis Légifrance dans site/contenu/encadre-garantie.html : la construction
 * s'arrête s'il manque, plutôt que d'en publier une version approximative.
 */
import { existsSync, readFileSync } from 'node:fs';
import { echapper as e } from './gabarit.mjs';
import { pageSimple } from './pages.mjs';
import { MAJ_LEGALE } from './legal.mjs';

const ENCADRE = new URL('./contenu/encadre-garantie.html', import.meta.url);
export const encadrePresent = () => existsSync(ENCADRE);

export function pagesPremium(config, { encadre = null } = {}) {
  const p = config.premium;
  if (!p) return [];
  const garantie = encadre ?? (encadrePresent() ? readFileSync(ENCADRE, 'utf8') : null);
  if (!garantie) {
    throw new Error('Premium verrouillé : recopiez l\'encadré de garantie légale (annexe à l\'article D. 211-4 du code de la consommation, '
      + 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000045981322/) dans site/contenu/encadre-garantie.html');
  }
  const contact = `<a href="mailto:${e(config.contact)}">${e(config.contact)}</a>`;
  const faire = (chemin, titre, description, corps, plus = {}) => {
    const etapes = chemin === 'premium/' ? [[null, titre]] : [['premium/', 'Version sans publicité'], [null, titre]];
    return { chemin, titre, description, etapes, maj: MAJ_LEGALE, corps: pageSimple({ titre, surtitre: 'Soutenir le jeu', maj: MAJ_LEGALE }, etapes, corps), ...plus };
  };
  return [
    faire('premium/', 'Version sans publicité', `Le même jeu, sans aucune publicité, pour ${p.prix} en une seule fois.`, `
<p>Le jeu est gratuit et le restera : <strong>aucune réforme, aucun pays, aucun mode n'est réservé aux acheteurs</strong>. Cette version retire simplement les annonces, sur le site et dans le jeu.</p>
<ul>
<li><strong>Prix</strong> : ${e(p.prix)} toutes taxes comprises, payés une seule fois. Pas d'abonnement.</li>
<li><strong>Appareils</strong> : un code, valable sur tous vos appareils personnels.</li>
<li><strong>Remise immédiate</strong> : le code s'affiche dès le paiement confirmé.</li>
<li><strong>Remboursement</strong> : pendant quatorze jours, sans avoir à vous justifier.</li>
<li><strong>Compatibilité</strong> : tout navigateur récent, sur ordinateur, tablette ou téléphone.</li>
</ul>
<p><a class="site-bouton site-bouton-principal site-bouton-grand" href="${e(p.lienPaiement)}" rel="noopener">Acheter pour ${e(p.prix)}</a></p>
<p>Le paiement se fait chez Stripe ; nous ne voyons jamais votre carte. En achetant, vous acceptez les <a href="@/premium/conditions/">conditions de vente</a>.</p>
<h2 id="activer">J'ai déjà un code</h2>
<form class="formulaire-premium" data-premium-activation>
<label for="code-premium">Votre code</label>
<div class="ligne-formulaire"><input id="code-premium" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" required /><button type="submit" class="site-bouton">Activer sur cet appareil</button></div>
<p role="status" data-premium-message></p>
</form>`),
    faire('premium/merci/', 'Merci !', 'Votre code de version sans publicité.', `
<p data-premium-remise role="status">Nous attendons la confirmation du paiement…</p>
<p>Notez ce code : il vous servira sur vos autres appareils. Vous pouvez aussi enregistrer l'adresse de cette page, qui l'affichera de nouveau.</p>
<p>Un souci ? Écrivez à ${contact} en joignant le reçu envoyé par Stripe.</p>`, { robots: 'noindex, nofollow', horsPlan: true }),
    faire('premium/conditions/', 'Conditions de vente', 'Conditions de vente de la version sans publicité.', `
<h2 id="vendeur">Vendeur</h2>
<p>${e(p.vendeur)}. L'éditeur du jeu est présenté dans les <a href="@/mentions-legales/">mentions légales</a>. Contact : ${contact}.</p>
<h2 id="objet">Ce que vous achetez</h2>
<p>Un code qui retire les annonces publicitaires du site et du jeu ${e(config.identite.nom)}, pour votre usage personnel, sur vos appareils, tant que le service existe et au moins deux ans après l'achat. Le jeu lui-même reste gratuit pour tout le monde.</p>
<h2 id="prix-et-paiement">Prix et paiement</h2>
<p>${e(p.prix)} toutes taxes comprises, payables en une fois par les moyens proposés par Stripe. Le prix applicable est celui affiché au moment de l'achat.</p>
<h2 id="livraison">Livraison</h2>
<p>Le code s'affiche immédiatement après la confirmation du paiement. S'il n'apparaît pas, écrivez-nous : nous vous l'envoyons ou nous vous remboursons.</p>
<h2 id="retractation">Droit de rétractation</h2>
<p>Vous disposez de <strong>quatorze jours</strong> à compter de l'achat pour changer d'avis, sans motif, même si vous avez utilisé le code. Il suffit d'écrire à ${contact} en joignant le reçu. Le remboursement est fait par le même moyen de paiement dans les quatorze jours, et le code cesse de fonctionner.</p>
<h2 id="garantie">Garantie légale de conformité</h2>
<div class="note-neutre">${garantie}</div>
<h2 id="mediation">Réclamation et médiation</h2>
<p>Écrivez d'abord à ${contact}. Sans solution sous un mois, vous pouvez saisir gratuitement le médiateur de la consommation : <a href="${e(p.mediateur.url)}" rel="noopener noreferrer" target="_blank">${e(p.mediateur.nom)}</a>.</p>
<h2 id="droit-applicable">Droit applicable</h2>
<p>Le contrat est soumis au droit français, sans priver un consommateur résidant dans un autre pays des protections impératives de sa loi.</p>`),
  ];
}
