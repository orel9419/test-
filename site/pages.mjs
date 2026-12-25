/**
 * Pages au contenu écrit : accueil, guides, nouveautés, à propos, contact…
 *
 * Chaque fichier de site/contenu/ commence par un commentaire JSON (titre, description,
 * dates) ; le reste est le contenu, avec des adresses internes « @/… » et des valeurs
 * « {{NOM}} » remplies ici.
 */
import { readFileSync } from 'node:fs';
import { appelAuJeu, baliseDate, boutonPartager, echapper as e, filAriane } from './gabarit.mjs';
import { NOMBRE_REFORMES, CANDIDATS } from './catalogue.mjs';

const DOSSIER = new URL('./contenu/', import.meta.url);
const france = JSON.parse(readFileSync(new URL('../countries/france.json', import.meta.url), 'utf8'));

/** Lit un contenu et son en-tête JSON. */
export function lireContenu(nom) {
  const texte = readFileSync(new URL(`${nom}.html`, DOSSIER), 'utf8');
  const m = texte.match(/^<!--\n([\s\S]*?)\n-->\n([\s\S]*)$/);
  if (!m) throw new Error(`site/contenu/${nom}.html : en-tête JSON manquant`);
  return { ...JSON.parse(m[1]), corps: m[2].trim() };
}

const nombre = (n) => String(n).replace('.', ',');

/** Valeurs utilisables dans les contenus. Les chiffres viennent des données du jeu, avec leur source. */
export function valeurs(config) {
  const { dette_pct_pib: dette, deficit_pct_pib: deficit } = france.finances_publiques;
  const chomage = france.macro.chomage_bit;
  const contact = config.contact;
  return {
    NOM: config.identite.nom,
    REFORMES: NOMBRE_REFORMES,
    PERSONNALITES: CANDIDATS.length,
    DETTE: nombre(dette.valeur),
    DETTE_PERIODE: dette.periode,
    DETTE_SOURCE: dette.source,
    DEFICIT: nombre(deficit.valeur),
    DEFICIT_PERIODE: deficit.periode,
    CHOMAGE: nombre(chomage.valeur),
    CHOMAGE_PERIODE: chomage.periode.replace(/^(\d{4})T(\d)$/, '$2e trimestre $1').replace(/^1e /, '1er '),
    CHOMAGE_SOURCE: chomage.source.replace(/\s*\(.*$/, ''),
    FAQ_GRATUIT: config.premium
      ? `Oui : tout le jeu est gratuit, sans inscription. Il est financé par la publicité ; une version sans annonces, facultative, est proposée pour ${e(config.premium.prix)}.`
      : `Oui, entièrement : aucun achat, aucun abonnement, aucune inscription.${config.publicite ? ' Le site est financé par la publicité.' : ''}`,
    FAQ_COMPTE: config.serveur
      ? 'Non. Votre partie est enregistrée dans votre navigateur, sur votre appareil. Pour la continuer ailleurs, le jeu peut la sauvegarder en ligne, chiffrée, avec un simple code : sans compte ni adresse e-mail.'
      : 'Non. Votre partie est enregistrée dans votre navigateur, sur votre appareil. Vous pouvez l\'exporter dans un fichier pour la reprendre ailleurs.',
    // Annoncée seulement là où elle existe : l'aperçu privé n'a pas de service en ligne
    NOUVEAUTE_REPRISE: config.serveur
      ? '<li><strong>Reprendre sa partie ailleurs</strong> : un code de 16 caractères suffit pour continuer sur un autre appareil. La partie est chiffrée dans votre navigateur avant l\'envoi, sans compte ni adresse e-mail.</li>'
      : '',
    CONTACT: contact ? `<a href="mailto:${e(contact)}">${e(contact)}</a>` : '<mark class="a-completer">adresse de contact à compléter</mark>',
  };
}

export function remplir(html, v) {
  return html.replace(/\{\{([A-Z_]+)\}\}/g, (_, cle) => {
    if (!(cle in v)) throw new Error(`valeur inconnue dans un contenu : {{${cle}}}`);
    return String(v[cle]);
  });
}

const minutes = (html) => Math.max(1, Math.round(html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length / 230));

/** Sommaire tiré des titres de niveau 2 du texte. */
function sommaire(html) {
  const titres = [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)];
  return titres.length < 2 ? '' : `<nav class="sommaire" aria-label="Sommaire"><p>Sommaire</p><ol>${titres.map(([, id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></nav>`;
}

/** Place l'emplacement publicitaire avant le titre le plus proche du milieu du texte. */
function avecPause(html, bloc) {
  if (!bloc) return html;
  const titres = [...html.matchAll(/<h2 /g)].map((m) => m.index).slice(1);
  if (!titres.length) return html;
  const milieu = titres.reduce((a, b) => (Math.abs(b - html.length / 2) < Math.abs(a - html.length / 2) ? b : a));
  return html.slice(0, milieu) + bloc + html.slice(milieu);
}

export const GUIDES = ['presidentielle-2027', 'bien-debuter', 'budget-deficit-dette', 'institutions-49-3-censure-dissolution', 'glossaire'];

const carteGuide = (g, niveau, court) => `<a class="carte-guide" href="@/guides/${g.id}/"><span class="carte-guide-temps">${g.minutes} min${court ? '' : ' de lecture'}</span><h${niveau}>${e(g.titre)}</h${niveau}>${court ? '' : `<p>${e(g.description)}</p>`}<span class="carte-guide-lire">${court ? 'Lire' : 'Lire le guide'} →</span></a>`;

export function pagesEcrites(config, { espace, organisation, absolue }) {
  const v = valeurs(config);
  const guides = GUIDES.map((id) => {
    const g = lireContenu(`guides/${id}`);
    const corps = remplir(g.corps, v);
    return { ...g, id, corps, minutes: minutes(corps) };
  });
  const { nom } = config.identite;
  const image = absolue('apercu-partage.jpg');

  const accueil = lireContenu('accueil');
  const faq = [...accueil.corps.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)];
  const pages = [{
    chemin: '',
    titreComplet: `${nom} : ${accueil.titre}`,
    titre: `${nom} : ${accueil.titre}`,
    description: accueil.description,
    classe: 'page-accueil',
    priorite: true,
    donnees: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: nom, inLanguage: 'fr', ...(config.url ? { url: `${config.url}/` } : {}), publisher: organisation },
      {
        '@context': 'https://schema.org',
        '@type': ['VideoGame', 'WebApplication'],
        name: nom,
        description: accueil.description,
        inLanguage: 'fr',
        genre: ['Simulation', 'Stratégie', 'Jeu éducatif'],
        gamePlatform: 'Navigateur web',
        playMode: 'SinglePlayer',
        applicationCategory: 'GameApplication',
        operatingSystem: 'Windows, macOS, Linux, Android, iOS',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
        publisher: organisation,
        ...(config.url ? { url: absolue('jouer/'), image } : {}),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faq.map(([, q, r]) => ({ '@type': 'Question', name: remplir(q, v), acceptedAnswer: { '@type': 'Answer', text: remplir(r, v).replace(/<[^>]+>/g, '') } })),
      },
    ],
    corps: remplir(accueil.corps, { ...v, GUIDES: guides.slice(0, 4).map((g) => carteGuide(g, 3)).join(''), PUB_HAUT: espace('accueil-haut'), PUB_BAS: espace('accueil-bas') }),
  }, {
    chemin: 'guides/',
    titre: 'Guides : comprendre le budget, la dette et les institutions',
    description: 'Des guides clairs et sourcés pour comprendre les finances publiques, le Parlement et les grandes réformes, puis les mettre en pratique dans le jeu.',
    etapes: [[null, 'Guides']],
    corps: `<div class="site-largeur page-contenu">${filAriane([[null, 'Guides']])}<header class="page-titre"><p class="surtitre">Comprendre</p><h1>Guides</h1><p class="chapo">Des explications courtes et sourcées sur les notions du jeu : budget, déficit, dette, institutions. Chaque guide renvoie aux sources officielles.</p></header>
<div class="grille-guides">${guides.map((g) => carteGuide(g, 2)).join('')}</div>
</div>`,
  }];

  for (const g of guides) {
    const etapes = [['guides/', 'Guides'], [null, g.titre]];
    pages.push({
      chemin: `guides/${g.id}/`,
      titre: g.titre,
      titreComplet: g.titreRecherche, // facultatif : version courte pour les résultats de recherche
      description: g.description,
      type: 'article',
      maj: g.maj,
      etapes,
      donnees: [{
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: g.titre,
        description: g.description,
        inLanguage: 'fr',
        datePublished: g.publie,
        dateModified: g.maj,
        author: organisation,
        publisher: organisation,
        ...(image ? { image } : {}),
      }],
      corps: `<article class="site-largeur page-contenu article">${filAriane(etapes)}
<header class="page-titre"><p class="surtitre">${e(g.surtitre)}</p><h1>${e(g.titre)}</h1><p class="chapo">${e(g.description)}</p><p class="article-meta">${g.minutes} min de lecture · mis à jour le ${baliseDate(g.maj)}${boutonPartager}</p></header>
${sommaire(g.corps)}
<div class="prose">${avecPause(g.corps, espace('article-milieu'))}</div>
${espace('article-fin')}${appelAuJeu('Mettez-le en pratique', 'La meilleure façon de comprendre : essayer. Choisissez votre rôle et votre difficulté, une visite guidée vous accompagne.')}
<section class="a-lire"><h2>À lire aussi</h2><div class="grille-guides">${guides.filter((x) => x !== g).slice(0, 3).map((x) => carteGuide(x, 3, true)).join('')}</div></section>
</article>`,
    });
  }

  for (const [id, chemin] of [['nouveautes', 'nouveautes/'], ['a-propos', 'a-propos/'], ['contact', 'contact/'], ['enseignants', 'enseignants/'], ['presse', 'presse/']]) {
    const p = lireContenu(id);
    const etapes = [[null, p.h1 ?? p.titre]];
    pages.push({
      chemin, titre: remplir(p.titre, v), description: remplir(p.description, v), maj: p.maj, etapes, corps: pageSimple(p, etapes, remplir(p.corps, v)),
    });
  }

  const introuvable = lireContenu('404');
  pages.push({
    chemin: '404.html', racine: config.adressesPropres ? '/' : './', titre: introuvable.titre, description: introuvable.description, robots: 'noindex, follow', horsPlan: true, corps: introuvable.corps,
  });
  return pages;
}

/** Page d'information : fil d'Ariane, titre, date, texte. */
export function pageSimple(p, etapes, corps) {
  return `<div class="site-largeur page-contenu article">${filAriane(etapes)}<header class="page-titre"><p class="surtitre">${e(p.surtitre)}</p><h1>${e(p.h1 ?? p.titre)}</h1>${p.chapo ? `<p class="chapo">${e(p.chapo)}</p>` : ''}<p class="article-meta">Mis à jour le ${baliseDate(p.maj)}</p></header>
<div class="prose">${corps}</div>
</div>`;
}
