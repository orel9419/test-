/**
 * Publicité (Google AdSense), sur le site et dans le jeu.
 *
 * Ordre des opérations, imposé par le droit européen et par Google :
 *   1. le programme de Google se charge, demandes d'annonces suspendues ;
 *   2. sa fenêtre de consentement (norme TCF) s'affiche ;
 *   3. le choix fait, quel qu'il soit, les demandes reprennent ; Google applique le
 *      choix : annonces personnalisées, ou non personnalisées en cas de refus.
 * Rien ne se charge si la publicité n'est pas activée à la construction du site, ou si
 * le joueur a la version sans publicité. Le jeu n'attend jamais une annonce plus de
 * quatre secondes et fonctionne à l'identique avec un bloqueur.
 *
 * Interfaces de Google : https://developers.google.com/ad-placement/apis (pauses entre
 * les parties) et https://support.google.com/adsense/answer/7670312 (suspension).
 */
import { plateforme } from './configuration.js';
import { EMPLACEMENTS } from './emplacements.js';
import { premiumActif } from './premium.js';

const PROGRAMME = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const DELAI_ANNONCE = 4000;

let etat = null; // { pret, attente: [], bloque, montees: Set }
let partiesDeLaVisite = 0;

export const publiciteActive = (f = globalThis.window) => Boolean(plateforme().publicite && f?.document && !premiumActif(f));

/** Attributs de l'annonce, ou null si l'emplacement n'a pas de bloc AdSense configuré. */
export function attributs(id, config = plateforme().publicite) {
  const bloc = config?.emplacements?.[id];
  const e = EMPLACEMENTS[id];
  if (!e || !/^\d{6,12}$/.test(bloc ?? '')) return null;
  return {
    'data-ad-client': config.client, 'data-ad-slot': bloc,
    ...(e.format === 'article' ? { 'data-ad-layout': 'in-article', 'data-ad-format': 'fluid' } : { 'data-ad-format': 'auto', 'data-full-width-responsive': 'true' }),
    ...(config.essai ? { 'data-adtest': 'on' } : {}),
  };
}

/** Le joueur a-t-il répondu à la fenêtre de consentement (ou n'est-elle pas requise chez lui) ? */
export const choixFait = (tc) => Boolean(tc) && (tc.gdprApplies === false || tc.eventStatus === 'tcloaded' || tc.eventStatus === 'useractioncomplete');

function attendreChoix(f, suite, debut = Date.now()) {
  if (typeof f.__tcfapi === 'function') {
    let fait = false;
    f.__tcfapi('addEventListener', 2, (tc, ok) => { if (ok && !fait && choixFait(tc)) { fait = true; suite(); } });
  } else if (Date.now() - debut < 20_000) f.setTimeout(() => attendreChoix(f, suite, debut), 250);
  // Sans fenêtre de consentement, les demandes restent suspendues : aucune annonce ne s'affiche
}

/** Charge le programme de Google, une seule fois par page. */
export function preparerPublicite(f = globalThis.window) {
  if (etat || !publiciteActive(f)) return etat;
  const { client, essai, pauseEntreParties } = plateforme().publicite;
  etat = { pret: false, attente: [], bloque: false, montees: new Set() };
  f.adsbygoogle = f.adsbygoogle || [];
  f.adsbygoogle.pauseAdRequests = 1;
  const s = f.document.createElement('script');
  s.async = true;
  s.src = `${PROGRAMME}?client=${client}`;
  s.crossOrigin = 'anonymous';
  if (pauseEntreParties) {
    s.setAttribute('data-ad-client', client);
    s.setAttribute('data-ad-frequency-hint', '180s');
    if (essai) s.setAttribute('data-adbreak-test', 'on');
  }
  // Bloqueur de publicité, ou réseau coupé : les cadres se referment, le jeu continue
  s.onerror = () => { etat.bloque = true; for (const e of etat.montees) e.classList.add('vide'); };
  f.document.head.appendChild(s);
  attendreChoix(f, () => {
    etat.pret = true;
    f.adsbygoogle.pauseAdRequests = 0;
    if (pauseEntreParties) f.adsbygoogle.push({ preloadAdBreaks: 'on', sound: 'off' });
    for (const action of etat.attente.splice(0)) action();
  });
  return etat;
}

/** Installe une annonce dans un élément. Rend la fonction qui la retire (écran quitté). */
export function monterAnnonce(element, id, f = globalThis.window) {
  const a = publiciteActive(f) ? attributs(id) : null;
  if (!element || !a || element.dataset.monte) return () => {};
  element.dataset.monte = '1';
  const { document: d } = f;
  const libelle = d.createElement('p');
  libelle.className = 'emplacement-pub-libelle';
  libelle.textContent = 'Publicité';
  const ins = d.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';
  for (const [k, v] of Object.entries(a)) ins.setAttribute(k, v);
  element.append(libelle, ins);
  // Google écrit sur le cadre s'il a une annonce ou non : le mot « Publicité » n'apparaît qu'avec elle
  const surveillance = f.MutationObserver ? new f.MutationObserver(() => {
    const issue = ins.getAttribute('data-ad-status');
    element.classList.toggle('remplie', issue === 'filled');
    element.classList.toggle('vide', issue === 'unfilled');
  }) : null;
  surveillance?.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
  const demander = () => { try { f.adsbygoogle.push({}); } catch { element.classList.add('vide'); } };
  const p = preparerPublicite(f);
  p.montees.add(element);
  element.classList.toggle('vide', p.bloque);
  if (p.pret) demander(); else p.attente.push(demander);
  return () => {
    p.attente = p.attente.filter((x) => x !== demander);
    p.montees.delete(element);
    surveillance?.disconnect();
    element.replaceChildren();
    element.classList.remove('vide', 'remplie');
    delete element.dataset.monte;
  };
}

/** Une partie commence. La première de la visite n'est jamais précédée d'une annonce. */
export const noterPartie = () => { partiesDeLaVisite += 1; };

/**
 * Pause publicitaire entre deux parties. La promesse se résout toujours : tout de suite si
 * la publicité est absente ou si aucune partie n'a encore été jouée pendant cette visite,
 * sinon après l'annonce, ou au bout de quatre secondes si aucune annonce ne vient.
 */
export function pauseAvantPartie(nom, type = 'start', f = globalThis.window) {
  noterPartie();
  if (partiesDeLaVisite < 2) return Promise.resolve(false);
  if (!etat?.pret || etat.bloque || !publiciteActive(f) || !plateforme().publicite.pauseEntreParties) return Promise.resolve(false);
  return new Promise((suite) => {
    let affichee = false;
    let finie = false;
    const finir = () => { if (!finie) { finie = true; f.clearTimeout(minuterie); suite(affichee); } };
    const minuterie = f.setTimeout(finir, DELAI_ANNONCE);
    try {
      f.adsbygoogle.push({ type, name: nom, beforeAd: () => { affichee = true; f.clearTimeout(minuterie); }, afterAd: () => {}, adBreakDone: finir });
    } catch { finir(); }
  });
}

/** Rouvre la fenêtre de consentement de Google (lien « Gérer mes choix »). Rend faux si elle n'est pas là. */
export function rouvrirChoix(f = globalThis.window) {
  preparerPublicite(f);
  const g = f.googlefc;
  if (!g) return false;
  g.callbackQueue = g.callbackQueue || [];
  g.callbackQueue.push(() => g.showRevocationMessage?.());
  return true;
}

/** Pour les tests. */
export const oublierPublicite = () => { etat = null; partiesDeLaVisite = 0; };
