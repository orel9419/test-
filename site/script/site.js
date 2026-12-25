/**
 * Script des pages du site (le jeu a le sien). Tout y est facultatif : sans JavaScript,
 * les pages restent lisibles et les liens fonctionnent.
 */
import '../styles/site.css';
import { plateforme } from '../../src/plateforme/configuration.js';
import { compter, demarrerMesure, mesureRefusee, refusDuNavigateur, refuserMesure } from '../../src/plateforme/mesure.js';
import { surveillerErreurs } from '../../src/plateforme/erreurs.js';
import { monterAnnonce, publiciteActive, rouvrirChoix } from '../../src/plateforme/publicite.js';
import { activerPremium, entretenirPremium, premiumActif } from '../../src/plateforme/premium.js';

const CLE_PARTIE = 'chef-de-gouvernement:partie';
const PAYS = { france: 'France', allemagne: 'Allemagne', etatsUnis: 'États-Unis' };

/** Résumé de la partie en cours, ou null (absente, terminée, illisible). */
export function lirePartie(texte) {
  if (typeof texte !== 'string' || texte.length > 8e6) return null;
  try {
    const { partie } = JSON.parse(texte);
    if (!partie || typeof partie !== 'object' || partie.termine) return null;
    const tour = Number.isInteger(partie.tour) && partie.tour > 0 && partie.tour < 1000 ? partie.tour : null;
    return { pays: Object.hasOwn(PAYS, partie.pays) ? PAYS[partie.pays] : null, tour };
  } catch { return null; }
}

/** Un visiteur qui a une partie en cours la retrouve en un clic. */
function proposerReprise(f, d) {
  let texte = null;
  try { texte = f.localStorage.getItem(CLE_PARTIE); } catch { /* stockage refusé */ }
  const partie = lirePartie(texte);
  if (!partie) return;
  const detail = [partie.pays, partie.tour && `tour ${partie.tour}`].filter(Boolean).join(', ');
  for (const a of d.querySelectorAll('[data-cta-principal]')) {
    // La fin de l'adresse (« index.html » quand le site est ouvert sans serveur) est conservée
    a.href = `${a.getAttribute('href').split('?')[0]}?reprendre`;
    a.textContent = `▶ Reprendre ma partie${detail ? ` (${detail})` : ''}`;
  }
  for (const a of d.querySelectorAll('[data-cta-secondaire]')) a.textContent = 'Nouvelle partie : choisir mon rôle et la difficulté';
}

function gererMenu(d) {
  const menu = d.querySelector('.site-menu');
  menu?.addEventListener('click', (ev) => { if (ev.target.closest('a')) menu.removeAttribute('open'); });
  d.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') menu?.removeAttribute('open'); });
}

/** Bouton « Ne plus être compté » : dit toujours l'état réel, y compris quand le navigateur a déjà choisi. */
function gererOpposition(f, d) {
  const boutons = [...d.querySelectorAll('[data-mesure-opposition]')];
  const afficher = () => {
    for (const b of boutons) {
      const impose = refusDuNavigateur(f);
      b.disabled = impose;
      b.textContent = impose ? 'Votre navigateur demande à ne pas être suivi : vous n\'êtes pas compté' : mesureRefusee(f) ? 'Vous n\'êtes plus compté sur cet appareil (annuler)' : 'Ne plus être compté sur cet appareil';
    }
  };
  for (const b of boutons) b.addEventListener('click', () => { refuserMesure(!mesureRefusee(f), f); afficher(); });
  afficher();
}

/** Partage : feuille de partage du téléphone, sinon copie de l'adresse. */
function gererPartage(f, d) {
  for (const b of d.querySelectorAll('[data-partager]')) {
    b.hidden = false;
    const initial = b.textContent;
    b.addEventListener('click', async () => {
      const url = d.querySelector('link[rel="canonical"]')?.href ?? f.location.href.split(/[?#]/)[0];
      try {
        if (f.navigator.share) await f.navigator.share({ title: d.title, url });
        else { await f.navigator.clipboard.writeText(url); b.textContent = '✓ Adresse copiée'; f.setTimeout(() => { b.textContent = initial; }, 2500); }
        compter('partage', 'jeu', f);
      } catch { /* partage annulé, ou presse-papiers refusé */ }
    });
  }
}

function gererPublicite(f, d) {
  if (publiciteActive(f)) for (const e of d.querySelectorAll('[data-emplacement-pub]')) { monterAnnonce(e, e.dataset.emplacementPub, f); compter('publicite', 'emplacement', f); }
  for (const b of d.querySelectorAll('[data-gerer-consentement]')) {
    b.addEventListener('click', () => {
      if (premiumActif(f)) { b.textContent = 'Aucune publicité sur cet appareil : version sans publicité active'; return; }
      if (!rouvrirChoix(f)) b.textContent = 'La fenêtre de choix n\'a pas pu s\'ouvrir (bloqueur de publicité ?)';
    });
  }
}

function gererPremium(f, d) {
  const formulaire = d.querySelector('[data-premium-activation]');
  const remise = d.querySelector('[data-premium-remise]');
  if (formulaire || remise) compter('premium', 'page', f);
  const message = d.querySelector('[data-premium-message]');
  if (formulaire && premiumActif(f)) message.textContent = '✓ Version sans publicité active sur cet appareil. Merci !';
  formulaire?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    message.textContent = 'Vérification…';
    try {
      const valide = await activerPremium(new f.FormData(formulaire).get('code'), f);
      message.textContent = valide ? '✓ C\'est fait : plus aucune publicité sur cet appareil. Merci !' : 'Ce code n\'est pas reconnu. Vérifiez-le, ou écrivez-nous.';
      if (valide) compter('premium', 'activee', f);
    } catch (e) { message.textContent = e.message; }
  });
  if (remise) recupererCode(f, remise);
}

/** Page de remerciement : attend la confirmation de Stripe, en général quelques secondes. */
async function recupererCode(f, zone) {
  const session = new URLSearchParams(f.location.search).get('session') ?? '';
  for (let essai = 0; essai < 12; essai++) {
    try {
      const r = await (await f.fetch(`${plateforme().api}premium/commande?session=${encodeURIComponent(session)}`)).json();
      if (r.code) {
        zone.innerHTML = '<strong class="code-remis"></strong>';
        zone.firstChild.textContent = r.code;
        if (await activerPremium(r.code, f)) { compter('premium', 'activee', f); zone.append(' : version sans publicité activée sur cet appareil.'); }
        return;
      }
      if (r.etat === 'remboursee') { zone.textContent = 'Cet achat a été remboursé : le code ne fonctionne plus.'; return; }
      if (r.erreur) { zone.textContent = r.erreur; return; }
    } catch { /* réseau instable : nouvel essai */ }
    await new Promise((suite) => { f.setTimeout(suite, 2500); });
  }
  zone.textContent = 'La confirmation du paiement tarde. Rechargez cette page dans quelques minutes, ou écrivez-nous avec votre reçu.';
}

export function demarrerSite(f) {
  const d = f.document;
  const racine = d.body.dataset.racine ?? './';
  // Anciens liens partagés « …/?defi=… » : le jeu a sa propre page
  const q = new URLSearchParams(f.location.search);
  if (racine === './' && (q.has('express') || q.has('defi')) && /\/(index\.html)?$/.test(f.location.pathname)) {
    const jouer = d.querySelector('[data-lien-jouer]')?.getAttribute('href') ?? './jouer/';
    f.location.replace(`${jouer}${f.location.search}`);
    return;
  }
  surveillerErreurs(f);
  demarrerMesure(f);
  proposerReprise(f, d);
  gererMenu(d);
  gererOpposition(f, d);
  gererPartage(f, d);
  entretenirPremium(f);
  gererPublicite(f, d);
  gererPremium(f, d);
}

if (globalThis.window?.document?.body?.classList.contains('site')) demarrerSite(window);
