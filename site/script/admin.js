/** Tableau de bord privé. Les textes venus du serveur passent tous par textContent. */
import '../styles/admin.css';
import { graduations, pointsAVoir, preparer } from './tableau.js';

const API = '/api/admin/';
const zone = document.getElementById('admin');
const PERIODES = [[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '1 an']];
let jours = 30;

const NOMBRE = new Intl.NumberFormat('fr-FR');
const EUROS = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const POUR_CENT = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });
const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const DATE_LONGUE = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const MOMENT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const midi = (jour) => new Date(`${jour}T12:00:00Z`);

/** el('p.aide', { title: 'x' }, 'texte', autreElement) */
function el(quoi, attributs = {}, ...enfants) {
  const [balise, ...classes] = quoi.split('.');
  const e = document.createElement(balise);
  if (classes.length) e.className = classes.join(' ');
  for (const [k, v] of Object.entries(attributs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== null && v !== false && v !== undefined) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
const SVG = 'http://www.w3.org/2000/svg';
function svg(balise, attributs = {}, ...enfants) {
  const e = document.createElementNS(SVG, balise);
  for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v);
  e.append(...enfants);
  return e;
}

async function appeler(chemin, options = {}) {
  const r = await fetch(API + chemin, { ...options, headers: options.body ? { 'Content-Type': 'application/json' } : {}, cache: 'no-store' });
  if (r.status === 401 && chemin !== 'connexion') { afficherConnexion('Votre session a expiré.'); throw new Error('session'); }
  const corps = await r.json();
  if (!r.ok) throw new Error(corps.erreur ?? 'Le serveur ne répond pas.');
  return corps;
}

/* --- Graphiques ------------------------------------------------------------------------ */

const bulle = el('div.bulle', { role: 'status', hidden: true });
document.body.append(bulle);
function montrerBulle(x, y, titre, lignes) {
  bulle.replaceChildren(el('p.bulle-titre', {}, titre), ...lignes.map(([valeur, nom, serie]) => el('p.bulle-ligne', {}, serie && el(`span.cle.${serie}`), el('strong', {}, valeur), nom && el('span', {}, nom))));
  bulle.hidden = false;
  const { width, height } = bulle.getBoundingClientRect();
  bulle.style.left = `${Math.min(window.innerWidth - width - 8, Math.max(8, x - width / 2))}px`;
  bulle.style.top = `${y - height - 14 < 8 ? y + 18 : y - height - 14}px`;
}
const cacherBulle = () => { bulle.hidden = true; };

/**
 * Évolution jour par jour : une courbe (une série) ou des colonnes empilées (plusieurs).
 * series : [{ nom, classe, valeurs }]
 */
function evolution({ titre, aide, dates, series, format = NOMBRE }) {
  const etroit = window.innerWidth < 700; // sur téléphone, un dessin plus petit garde des textes lisibles
  const L = etroit ? 340 : 640; const H = etroit ? 200 : 220; const G = 46; const D = 14; const HAUT = 12; const BAS = 26;
  const totaux = dates.map((_, i) => series.reduce((n, s) => n + s.valeurs[i], 0));
  const crans = graduations(Math.max(...totaux));
  const max = crans.at(-1);
  const pas = (L - G - D) / Math.max(1, dates.length - (series.length > 1 ? 0 : 1));
  const x = (i) => G + pas * (series.length > 1 ? i + 0.5 : i);
  const y = (v) => HAUT + (H - HAUT - BAS) * (1 - v / max);
  const dessin = svg('svg', { viewBox: `0 0 ${L} ${H}`, class: 'graphique', role: 'img', 'aria-label': `${titre}, du ${DATE.format(midi(dates[0]))} au ${DATE.format(midi(dates.at(-1)))}. Total : ${format.format(totaux.reduce((a, b) => a + b, 0))}.`, tabindex: '0' });
  for (const c of crans) {
    dessin.append(svg('line', { x1: G, x2: L - D, y1: y(c), y2: y(c), class: c === 0 ? 'axe' : 'grille' }));
    const t = svg('text', { x: G - 8, y: y(c) + 4, class: 'cran', 'text-anchor': 'end' });
    t.textContent = c >= 10_000 ? `${NOMBRE.format(c / 1000)} k` : NOMBRE.format(c);
    dessin.append(t);
  }
  const nbDates = Math.min(etroit ? 4 : 6, dates.length);
  for (const i of new Set(Array.from({ length: nbDates }, (_, k) => Math.round(k * (dates.length - 1) / Math.max(1, nbDates - 1))))) {
    const fin = i > 0 && x(i) + 26 > L; // centrée sous la dernière colonne, la date serait rognée par le bord du dessin
    const t = svg('text', { x: fin ? L - D : x(i), y: H - 8, class: 'cran', 'text-anchor': fin ? 'end' : i === 0 && series.length === 1 ? 'start' : 'middle' });
    t.textContent = DATE.format(midi(dates[i]));
    dessin.append(t);
  }
  const repere = svg('line', { y1: HAUT, y2: H - BAS, class: 'repere', visibility: 'hidden' });
  const point = svg('circle', { r: 5, class: `point ${series[0].classe}`, visibility: 'hidden' });
  if (series.length === 1) {
    const { classe, valeurs } = series[0];
    const trace = valeurs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    if (dates.length > 1) dessin.append(svg('path', { d: `${trace}L${x(dates.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`, class: `aire ${classe}` }), svg('path', { d: trace, class: `courbe ${classe}` }));
    dessin.append(svg('circle', { cx: x(dates.length - 1), cy: y(valeurs.at(-1)), r: 4, class: `point ${classe}` }));
  } else {
    const largeur = Math.min(24, Math.max(2, pas - 2));
    dates.forEach((_, i) => {
      let base = 0;
      const visibles = series.filter((s) => s.valeurs[i] > 0);
      visibles.forEach((s, k) => {
        const h = Math.max(1, y(base) - y(base + s.valeurs[i]) - (k ? 2 : 0));
        const haut = y(base + s.valeurs[i]);
        const r = k === visibles.length - 1 ? Math.min(4, largeur / 2, h) : 0;
        const g = x(i) - largeur / 2;
        dessin.append(svg('path', { class: `colonne ${s.classe}`, d: `M${g} ${haut + h}V${haut + r}q0 ${-r} ${r} ${-r}h${largeur - 2 * r}q${r} 0 ${r} ${r}V${haut + h}Z` }));
        base += s.valeurs[i];
      });
    });
  }
  dessin.append(repere, point);
  let actif = null;
  const viser = (i) => {
    actif = Math.min(dates.length - 1, Math.max(0, i));
    const boite = dessin.getBoundingClientRect();
    const echelle = boite.width / L;
    for (const [k, v] of [['x1', x(actif)], ['x2', x(actif)], ['visibility', 'visible']]) repere.setAttribute(k, v);
    if (series.length === 1) for (const [k, v] of [['cx', x(actif)], ['cy', y(totaux[actif])], ['visibility', 'visible']]) point.setAttribute(k, v);
    montrerBulle(boite.left + x(actif) * echelle, boite.top + y(totaux[actif]) * echelle, DATE_LONGUE.format(midi(dates[actif])), series.map((s) => [format.format(s.valeurs[actif]), series.length > 1 ? s.nom : s.nom.toLowerCase(), s.classe]));
  };
  const quitter = () => { cacherBulle(); repere.setAttribute('visibility', 'hidden'); point.setAttribute('visibility', 'hidden'); actif = null; };
  dessin.addEventListener('pointermove', (ev) => { const b = dessin.getBoundingClientRect(); viser(Math.round(((ev.clientX - b.left) * L / b.width - G) / pas - (series.length > 1 ? 0.5 : 0))); });
  dessin.addEventListener('pointerleave', quitter);
  dessin.addEventListener('blur', quitter);
  dessin.addEventListener('focus', () => { if (dessin.matches(':focus-visible')) viser(dates.length - 1); });
  dessin.addEventListener('keydown', (ev) => {
    const saut = { ArrowLeft: -1, ArrowRight: 1, Home: -1e6, End: 1e6 }[ev.key];
    if (saut) { ev.preventDefault(); viser((actif ?? dates.length - 1) + saut); }
  });
  return el('section.carte.large', {},
    el('h2', {}, titre), aide && el('p.aide', {}, aide),
    series.length > 1 && el('p.legende', {}, series.map((s) => el('span', {}, el(`span.pastille.${s.classe}`), s.nom))),
    dessin,
    el('details', {}, el('summary', {}, 'Voir le tableau'), el('div.defilant', {}, el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Jour'), series.map((s) => el('th.nombre', {}, s.nom)))),
      el('tbody', {}, dates.map((j, i) => el('tr', {}, el('td', {}, DATE_LONGUE.format(midi(j))), series.map((s) => el('td.nombre', {}, format.format(s.valeurs[i]))))).reverse())))),
  );
}

/** Barres horizontales, dans un tableau : un nom, une barre, un nombre. */
function barres({ titre, aide, lignes, large = false, vide = 'Rien à montrer sur cette période.' }) {
  const max = Math.max(...lignes.map((l) => l.valeur), 1);
  const total = lignes.reduce((n, l) => n + l.valeur, 0);
  return el(`section.carte${large ? '.large' : ''}`, {}, el('h2', {}, titre), aide && el('p.aide', {}, aide),
    total === 0 ? el('p.vide', {}, vide) : el('table.barres', {}, el('tbody', {}, lignes.map((l) => {
      const part = l.part === undefined ? l.valeur / total : l.part;
      const ligne = el('tr', { tabindex: '0' }, el('th', { scope: 'row' }, l.nom), el('td.piste', {}, el(`span.barre${l.reste ? '.reste' : ''}`)), el('td.nombre', {}, NOMBRE.format(l.valeur)));
      ligne.querySelector('.barre').style.width = `${Math.max(l.valeur ? 1 : 0, l.valeur / max * 100)}%`;
      const montrer = () => { const b = ligne.querySelector('.piste').getBoundingClientRect(); montrerBulle(b.left + b.width / 2, b.top, l.nom, [[NOMBRE.format(l.valeur), part === null ? '' : `${POUR_CENT.format(part)} ${l.part === undefined ? 'du total' : 'de la première étape'}`]]); };
      ligne.addEventListener('pointerenter', montrer); ligne.addEventListener('pointerleave', cacherBulle);
      ligne.addEventListener('focus', () => { if (ligne.matches(':focus-visible')) montrer(); }); ligne.addEventListener('blur', cacherBulle);
      return ligne;
    }))));
}

function jauge(nom, valeur, max, texte) {
  const part = Math.min(1, valeur / max);
  const niveau = part > 0.9 ? 'critique' : part > 0.7 ? 'attention' : 'normal';
  const j = el('div.jauge', {}, el('p', {}, el('strong', {}, nom), el('span', {}, texte)), el(`div.jauge-piste.${niveau}`, { role: 'meter', 'aria-label': nom, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(part * 100) }, el('span')));
  j.querySelector('.jauge-piste span').style.width = `${Math.max(part * 100, 1)}%`;
  return j;
}

function chiffre(c) {
  const f = c.monnaie ? EUROS : NOMBRE;
  const ecart = c.avant ? (c.valeur - c.avant) / c.avant : null;
  return el('div.chiffre', {}, el('h2', {}, c.nom), el('p.valeur', {}, f.format(c.valeur)),
    el(`p.ecart${ecart > 0 ? '.hausse' : ''}`, {}, ecart === null ? 'Pas de période précédente à comparer' : `${ecart > 0 ? '▲ +' : ecart < 0 ? '▼ −' : '= '}${POUR_CENT.format(Math.abs(ecart))} par rapport à la période précédente (${f.format(c.avant)})`),
    el('p.aide', {}, c.aide));
}

/* --- Écrans ---------------------------------------------------------------------------- */

function afficherConnexion(message = '') {
  const retour = el('p.retour', { role: 'alert' }, message);
  const formulaire = el('form.connexion', { onsubmit: async (ev) => {
    ev.preventDefault();
    const bouton = formulaire.querySelector('button');
    bouton.disabled = true;
    retour.textContent = 'Vérification…';
    try { await appeler('connexion', { method: 'POST', body: JSON.stringify({ cle: new FormData(formulaire).get('cle') }) }); await actualiser(); } catch (e) { retour.textContent = e.message; } finally { bouton.disabled = false; }
  } }, el('h1', {}, 'Tableau de bord'), el('label', { for: 'cle' }, 'Clé d\'administration'),
  el('input', { type: 'text', name: 'identifiant', value: 'administration', autocomplete: 'username', hidden: true }),
  el('input', { type: 'password', id: 'cle', name: 'cle', required: true, autocomplete: 'current-password' }), el('button.principal', {}, 'Ouvrir'), retour);
  zone.replaceChildren(formulaire);
  formulaire.querySelector('#cle').focus();
}

function cartesErreurs(d) {
  const ligne = (e) => el('li', {},
    el('details', {}, el('summary', {}, el('span.erreur-message', {}, e.message), el('span.erreur-nombre', {}, e.resolue_le ? '✓ réglée' : `${NOMBRE.format(e.nombre)} fois`)),
      el('p.aide', {}, `Dernière fois le ${MOMENT.format(e.derniere_le)}, première fois le ${MOMENT.format(e.premiere_le)}. ${[e.contexte && `Où : ${e.contexte}`, e.page && `page : ${e.page}`, e.version && `version : ${e.version}`, e.navigateur && `navigateur : ${e.navigateur}`].filter(Boolean).join(' ; ')}.`),
      e.pile && el('pre', {}, e.pile),
      el('button', { type: 'button', onclick: async () => { await appeler(`erreurs/${e.empreinte}`, { method: 'POST', body: JSON.stringify({ resolue: !e.resolue_le }) }); await actualiser(); } }, e.resolue_le ? 'Rouvrir' : 'Marquer comme réglée')));
  return el('section.carte.large', {}, el('h2', {}, 'Erreurs rencontrées par les joueurs'), el('p.aide', {}, 'Une même erreur n\'occupe qu\'une ligne. Une erreur réglée qui revient se rouvre d\'elle-même.'),
    d.erreurs.length ? el('ul.erreurs', {}, d.erreurs.map(ligne)) : el('p.vide', {}, '✓ Aucune erreur signalée depuis 90 jours.'));
}

function carteTechnique(d) {
  const { base, ecritures, services, version } = d.technique;
  const moment = (x) => (x ? MOMENT.format(x.le) : 'pas encore');
  const etat = (oui, nom, sinon) => el('li', {}, `${oui ? '✓' : '○'} ${nom}${oui ? '' : ` : ${sinon}`}`);
  const essai = el('button', { type: 'button', onclick: async () => { const r = await appeler('essai-alerte', { method: 'POST', body: '{}' }); essai.textContent = r.envoyee ? '✓ Alerte envoyée' : 'Aucun canal d\'alerte ne répond'; } }, 'Envoyer une alerte d\'essai');
  return el('section.carte.large', {}, el('h2', {}, 'État technique'),
    jauge('Place occupée', base.octets ?? 0, base.capacite, `${NOMBRE.format(Math.round((base.octets ?? 0) / 1e5) / 10)} Mo sur ${NOMBRE.format(base.capacite / 1e6)}`),
    jauge('Statistiques écrites aujourd\'hui', ecritures.nombre, ecritures.plafond, `${NOMBRE.format(ecritures.nombre)} sur ${NOMBRE.format(ecritures.plafond)}`),
    el('dl', {},
      el('dt', {}, 'Sauvegardes en ligne'), el('dd', {}, `${NOMBRE.format(d.sauvegardes.nombre)} (${NOMBRE.format(d.sauvegardes.actives)} mises à jour et ${NOMBRE.format(d.sauvegardes.nouvelles)} créées en 24 heures)`),
      el('dt', {}, 'Dernier entretien automatique'), el('dd', {}, moment(d.etat.entretien)),
      el('dt', {}, 'Dernière copie de secours'), el('dd', {}, moment(d.etat['copie-de-secours'])),
      el('dt', {}, 'Version en ligne'), el('dd', {}, version)),
    el('ul.services', {}, etat(services.alertes, 'Alertes sur téléphone ou messagerie', 'à activer avec le secret ALERTE_URL'), etat(services.adsense, 'Relevé AdSense', 'pas encore configuré'), etat(services.premium, 'Vente de la version sans publicité', 'pas encore configurée'), etat(services.limiteur, 'Limiteur de l\'hébergeur', 'remplacé par celui du serveur')),
    el('p.actions', {}, services.alertes && essai));
}

function afficherTableau(d) {
  const p = preparer(d);
  const points = pointsAVoir(d);
  const ICONES = { critique: '⛔', attention: '⚠️' };
  zone.replaceChildren(
    el('header', {}, el('h1', {}, 'Tableau de bord'),
      el('p.etat', {}, points.length ? `${points.length} point${points.length > 1 ? 's' : ''} à regarder` : '✓ Tout fonctionne normalement'),
      el('button', { type: 'button', onclick: async () => { await appeler('deconnexion', { method: 'POST' }); afficherConnexion(); } }, 'Se déconnecter')),
    points.length ? el('ul.points', {}, points.map((x) => el(`li.${x.niveau}`, {}, el('span', { 'aria-hidden': 'true' }, ICONES[x.niveau]), el('strong', {}, x.niveau === 'critique' ? 'Urgent' : 'À voir'), x.texte))) : '',
    el('div.filtres', { role: 'group', 'aria-label': 'Période' },
      PERIODES.map(([n, nom]) => el('button', { type: 'button', 'aria-pressed': String(n === jours), onclick: () => { jours = n; actualiser(); } }, n === jours ? `✓ ${nom}` : nom)),
      el('a', { href: `${API}export.csv?jours=${jours}`, download: true }, 'Exporter pour un tableur')),
    el('div.chiffres', {}, p.chiffres.map(chiffre)),
    el('div.grille', {},
      evolution({ titre: 'Visiteurs par jour', dates: p.jours, series: [{ nom: 'Visiteurs', classe: 's1', valeurs: p.visiteurs }] }),
      evolution({ titre: 'Parties commencées par jour', dates: p.jours, series: [{ nom: 'Parties', classe: 's1', valeurs: p.parties }] }),
      p.revenus && evolution({ titre: 'Revenus par jour', aide: 'Les montants publicitaires sont des estimations de Google, corrigées pendant quelques jours.', dates: p.jours, format: EUROS, series: [{ nom: 'Publicité', classe: 's1', valeurs: p.revenus.publicite }, { nom: 'Version sans publicité', classe: 's2', valeurs: p.revenus.premium }] }),
      barres({ titre: 'D\'où viennent les visites', aide: 'Un lien qui se termine par ?utm_source=un-nom apparaît ici sous «\u00a0Campagne\u00a0».', lignes: p.provenance, large: true }),
      // La grille reste pleine avec ou sans la carte des revenus
      !p.revenus && barres({ titre: 'Pages vues', lignes: p.pages, large: true }),
      barres({ titre: 'Jusqu\'où vont les joueurs', aide: 'Là où la barre raccourcit d\'un coup, le jeu perd du monde : c\'est l\'étape à améliorer en premier.', lignes: p.parcours, large: true }),
      barres({ titre: 'Temps passé dans le jeu', aide: 'Visites qui dépassent chaque durée, page affichée.', lignes: p.durees, large: true }),
      p.revenus && barres({ titre: 'Pages vues', lignes: p.pages }),
      barres({ titre: 'Pays des visiteurs', lignes: p.pays }),
      barres({ titre: 'Navigateurs', lignes: p.navigateurs }),
      !p.revenus && barres({ titre: 'Appareils', lignes: p.appareils }),
      barres({ titre: 'Façons de jouer', lignes: p.formules, large: !p.revenus }),
      barres({ titre: 'Difficulté choisie', lignes: p.difficultes, large: !p.revenus }),
      p.revenus && barres({ titre: 'Appareils', lignes: p.appareils }),
      cartesErreurs(d), carteTechnique(d)),
  );
}

let demande = 0;
async function actualiser() {
  const moi = ++demande;
  zone.classList.add('en-cours'); // l'affichage précédent reste en place pendant le chargement
  try {
    const d = await appeler(`tableau?jours=${jours}`);
    if (moi === demande) afficherTableau(d);
  } catch (e) {
    if (e.message !== 'session') zone.replaceChildren(el('p.retour', { role: 'alert' }, e.message), el('button', { type: 'button', onclick: actualiser }, 'Réessayer'));
  } finally { zone.classList.remove('en-cours'); }
}

window.addEventListener('scroll', cacherBulle, { passive: true });
let largeur = window.innerWidth;
window.addEventListener('resize', () => { if ((largeur < 700) !== (window.innerWidth < 700) && zone.querySelector('.chiffres')) actualiser(); largeur = window.innerWidth; });
actualiser();
