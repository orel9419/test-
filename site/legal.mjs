/**
 * Pages légales, écrites d'après la configuration réelle du site.
 *
 * Principe : une page légale ne dit que ce qui est vrai pour CETTE construction.
 * Un service désactivé n'y figure pas ; une identité non fournie n'est pas inventée ;
 * la construction d'un site public s'arrête si l'éditeur n'est pas défini.
 *
 * Les tests (tests/site/legal.test.js) vérifient chaque combinaison.
 */
import { echapper as e } from './gabarit.mjs';
import { pageSimple } from './pages.mjs';

/** Dernière relecture des textes de ce fichier. À changer avec eux. */
export const MAJ_LEGALE = '2026-12-25';

const exterieur = (url, texte) => `<a href="${e(url)}" rel="noopener noreferrer" target="_blank">${texte}</a>`;
const LCEN = exterieur('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049568614', 'article 1-1 de la loi n° 2004-575 du 21 juin 2004');
const liste = (elements) => `<ul>\n${elements.filter(Boolean).map((x) => `<li>${x}</li>`).join('\n')}\n</ul>`;
const contactDe = (c) => (c.contact ? `<a href="mailto:${e(c.contact)}">${e(c.contact)}</a>` : '<mark class="a-completer">adresse de contact à compléter</mark>');

/** Le site rapporte-t-il de l'argent ? */
const remunere = (c) => Boolean(c.publicite || c.premium);

function blocEditeur(c) {
  const ed = c.editeur;
  const contact = contactDe(c);
  if (!ed) {
    return `<p class="note-neutre"><strong>Aperçu privé.</strong> Cette version n'est pas ouverte au public. L'identité de l'éditeur, ou la mention prévue pour un éditeur non professionnel, figurera ici à l'ouverture du site.</p>
${liste([`<strong>Contact</strong> : ${contact}`])}`;
  }
  if (ed.statut === 'non-professionnel') {
    return `<p>Ce site est édité <strong>à titre non professionnel</strong> par un particulier, qui en est aussi le directeur de la publication. Comme l'${LCEN} (II) le permet aux éditeurs non professionnels, il préserve son anonymat : ses éléments d'identification ont été communiqués à l'hébergeur, dont les coordonnées figurent ci-dessous. Le site est gratuit, sans publicité, et ne vend rien.</p>
${liste([`<strong>Contact</strong> : ${contact}`])}`;
  }
  const tva = /^franchise$/i.test(ed.tva) ? 'TVA non applicable, article 293 B du code général des impôts' : `TVA intracommunautaire : ${e(ed.tva)}`;
  const commun = [
    `<strong>Adresse</strong> : ${e(ed.adresse)}`,
    `<strong>Téléphone</strong> : ${e(ed.telephone)}`,
    `<strong>Courriel</strong> : ${contact}`,
    `<strong>SIREN</strong> : ${e(ed.siren)} (${e(ed.registre)})`,
    tva,
  ];
  if (ed.statut === 'entreprise-individuelle') {
    return liste([
      `<strong>Éditeur</strong> : ${e(ed.nom)}, entrepreneur individuel (EI)${ed.nomCommercial ? `, sous le nom commercial ${e(ed.nomCommercial)}` : ''}`,
      ...commun,
      `<strong>Directeur de la publication</strong> : ${e(ed.nom)}`,
    ]);
  }
  return liste([
    `<strong>Éditeur</strong> : ${e(ed.denomination)}, ${e(ed.forme)} au capital de ${e(ed.capital)}`,
    ...commun,
    `<strong>Directeur de la publication</strong> : ${e(ed.directeurPublication)}`,
  ]);
}

function mentionsLegales(c) {
  const h = c.hebergeur;
  const anonyme = c.editeur?.statut === 'non-professionnel';
  return `<p>Informations prévues par l'${LCEN} pour la confiance dans l'économie numérique.</p>
<h2 id="editeur-du-site">Éditeur du site</h2>
${blocEditeur(c)}
<h2 id="hebergeur">Hébergeur</h2>
${liste([
    `<strong>Nom</strong> : ${e(h.nom)}`, `<strong>Adresse</strong> : ${e(h.adresse)}`, `<strong>Téléphone</strong> : ${e(h.telephone)}`,
    `<strong>Site</strong> : ${exterieur(h.site, 'www.cloudflare.com')}`,
  ])}
<h2 id="droit-de-reponse">Droit de réponse</h2>
<p>Une demande de droit de réponse peut être adressée à l'éditeur, à l'adresse de contact ci-dessus${anonyme ? ', ou à l\'hébergeur, qui la lui transmet sans délai' : ''}.</p>
<h2 id="nature-du-site">Nature du site</h2>
<p>${e(c.identite.nom)} est un <strong>jeu de simulation à visée pédagogique</strong>. La situation de départ s'appuie sur des données publiques citées avec leur source ; l'évolution du pays est calculée par un modèle simplifié dont les paramètres sont des hypothèses. Les résultats ne constituent ni une prévision, ni un conseil, ni une prise de position politique. Les journaux, les conseillers et les sondages du jeu sont fictifs : un « sondage » affiché dans une partie est un résultat de calcul, pas une enquête d'opinion.</p>
<h2 id="financement">Financement</h2>
<p>${remunere(c)
    ? `L'accès au jeu est gratuit. ${[c.publicite && 'Le site affiche de la publicité, toujours signalée par le mot « Publicité »', c.premium && `une version sans publicité est proposée à la vente (voir les <a href="@/premium/conditions/">conditions de vente</a>)`].filter(Boolean).join(' ; ')}. Aucun parti, aucune institution et aucun annonceur n'intervient dans son contenu.`
    : 'Le site est gratuit, sans publicité, et ne vend rien. Aucun parti ni aucune institution ne le finance.'}</p>
<h2 id="propriete-intellectuelle">Propriété intellectuelle</h2>
<p>Les textes, l'interface et le code du jeu sont protégés par le droit d'auteur. Ce que vous pouvez en faire (vidéos, captures, usage en classe) est décrit dans les <a href="@/conditions/">conditions d'utilisation</a>. Les données publiques (Insee, Eurostat, FMI, lois de finances…) sont réutilisées avec mention de leur source. Les logiciels libres utilisés et leurs licences sont listés dans la page <a href="@/a-propos/">À propos</a>. Les personnalités politiques, partis et institutions sont cités à des fins d'information ; leurs programmes sont résumés sans citation inventée.</p>
<h2 id="signaler-un-contenu-ou-une-erreur">Signaler un contenu ou une erreur</h2>
<p>Écrivez à ${contactDe(c)} en précisant la page concernée. L'éditeur s'efforce de tenir les données à jour et de corriger rapidement les erreurs signalées.</p>
<h2 id="donnees-personnelles">Données personnelles</h2>
<p>Voir la <a href="@/confidentialite/">politique de confidentialité</a> et la page <a href="@/cookies/">cookies et traceurs</a>.</p>`;
}

function confidentialite(c) {
  const contact = contactDe(c);
  const pro = c.professionnel;
  const enBref = [
    '<strong>Aucun compte</strong>, aucune inscription : le jeu ne vous demande ni nom, ni adresse e-mail.',
    c.serveur
      ? '<strong>Vos parties restent sur votre appareil</strong>, sauf si vous demandez une sauvegarde en ligne. Elle est alors <strong>chiffrée dans votre navigateur</strong> avant l\'envoi : nous ne pouvons pas la lire.'
      : '<strong>Vos parties restent sur votre appareil</strong> : elles ne sont jamais envoyées sur un serveur.',
    c.serveur
      ? '<strong>Des statistiques sans identifiant</strong> : nous comptons des visites et des parties, pas des personnes. Vous pouvez vous y opposer d\'un clic.'
      : '<strong>Aucune mesure d\'audience</strong>.',
    c.publicite
      ? '<strong>De la publicité, selon vos choix</strong> : aucune annonce personnalisée sans votre accord, que vous pouvez retirer à tout moment.'
      : '<strong>Aucune publicité</strong>, aucun traceur publicitaire, aucun service tiers chargé par les pages.',
  ];
  const sections = [`<p>Cette politique explique comment sont traitées vos données personnelles, conformément au règlement général sur la protection des données (RGPD) et à la loi Informatique et Libertés.</p>
<h2 id="en-bref">En bref</h2>
${liste(enBref)}
<h2 id="responsable-du-traitement">Responsable du traitement</h2>
<p>L'éditeur du site${pro ? '' : c.editeur ? ', un particulier agissant à titre non professionnel' : ''}, présenté dans les <a href="@/mentions-legales/">mentions légales</a> et joignable à ${contact}.</p>
<h2 id="les-donnees-traitees">Les données traitées</h2>
<h3 id="votre-partie-et-vos-reglages">Votre partie et vos réglages</h3>
<p>Votre partie, les parties que vous enregistrez sous un nom (« Mes parties ») et vos options sont enregistrées <strong>dans votre navigateur</strong> (stockage local et base IndexedDB). Vous pouvez les exporter, ou les effacer à tout moment depuis le jeu ou les réglages de votre navigateur.</p>`];

  if (c.serveur) {
    sections.push(`<h3 id="la-sauvegarde-en-ligne">La sauvegarde en ligne, si vous la demandez</h3>
<p>Elle sert à continuer une partie sur un autre appareil. Votre navigateur crée un code, chiffre la partie avec ce code, puis envoie le résultat. Le serveur conserve : le contenu chiffré, une empreinte qui permet de le retrouver, sa taille, sa version et les dates de création et de dernière utilisation. <strong>Le code ne nous est jamais transmis</strong> : sans lui, personne ne peut lire la partie, et nous ne pouvons pas le retrouver pour vous.</p>
${liste([
      '<strong>Base légale</strong> : la fourniture du service que vous demandez.',
      '<strong>Durée</strong> : douze mois après la dernière utilisation, puis suppression automatique. Vous pouvez supprimer la sauvegarde immédiatement, depuis « Mes parties » ; elle disparaît ensuite des <a href="#les-copies-de-secours">copies de secours</a> en trois semaines au plus.',
    ])}
<h3 id="les-statistiques">Les statistiques de fréquentation</h3>
<p>Pour savoir si le site fonctionne et ce qui est utile, le serveur additionne des compteurs par jour : pages vues, parties commencées et terminées, type d'appareil, famille de navigateur, pays, catégorie du site d'origine (moteur de recherche, réseau social…). <strong>Aucun identifiant ne vous est attribué</strong> et aucune adresse IP n'est enregistrée avec ces compteurs : ils ne permettent pas de suivre une personne, ni d'une page à l'autre, ni d'un jour à l'autre. Votre navigateur retient seulement la date de votre dernière visite, pour ne pas vous compter deux fois le même jour.</p>
${liste([
      '<strong>Base légale</strong> : l\'intérêt légitime de l\'éditeur à connaître la fréquentation de son site. Cette mesure se limite à ce que la CNIL admet sans consentement ('
      + `${exterieur('https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience', 'conditions de l\'exemption')}).`,
      '<strong>Durée</strong> : vingt-cinq mois.',
      '<strong>Opposition</strong> : <button type="button" class="site-lien-bouton" data-mesure-opposition>ne plus être compté sur cet appareil</button>. Les signaux « Global Privacy Control » et « Do Not Track » de votre navigateur sont respectés.',
    ])}
<h3 id="les-rapports-d-erreur">Les rapports d'erreur</h3>
<p>Quand le jeu rencontre une erreur, il envoie un rapport technique : le message, l'endroit du programme, la page, la version du jeu et la famille de navigateur. Il ne contient ni votre partie, ni votre adresse IP. Les rapports identiques sont regroupés, puis supprimés quatre-vingt-dix jours après la dernière occurrence. <strong>Base légale</strong> : l'intérêt légitime de l'éditeur à corriger les pannes. L'opposition aux statistiques les désactive aussi.</p>
<h3 id="les-copies-de-secours">Les copies de secours</h3>
<p>Pour qu'une panne ne fasse pas disparaître vos parties, les informations ci-dessus sont copiées régulièrement, <strong>chiffrées une seconde fois</strong>, chez un prestataire de stockage établi aux États-Unis, qui n'en a pas la clé. Chaque copie est effacée au bout de trois semaines. <strong>Base légale</strong> : l'intérêt légitime de l'éditeur à protéger ces données.</p>`);
  }

  sections.push(`<h3 id="les-journaux-techniques-de-l-hebergeur">Les journaux techniques de l'hébergeur</h3>
<p>Comme pour tout site, l'hébergeur (${e(c.hebergeur.nom)}) reçoit des données techniques à chaque visite : adresse IP, date et heure, page demandée, type de navigateur. Elles servent au fonctionnement et à la sécurité du site : protection contre les attaques${c.serveur ? ', limitation du nombre de requêtes par adresse' : ''}. <strong>Base légale</strong> : l'intérêt légitime de l'éditeur à assurer la sécurité du service. <strong>Durée</strong> : celle prévue par la ${exterieur(c.hebergeur.confidentialite, 'politique de confidentialité de Cloudflare')}. Cloudflare étant établi aux États-Unis, ces données peuvent y être transférées ; ce transfert est encadré par le cadre de protection des données UE–États-Unis (<em>Data Privacy Framework</em>), auquel Cloudflare a adhéré, et par des clauses contractuelles types.</p>
<h3 id="les-messages-que-vous-nous-envoyez">Les messages que vous nous envoyez</h3>
<p>Si vous nous écrivez, nous utilisons votre adresse et votre message pour vous répondre, puis nous les supprimons dans un délai d'un an au plus après le dernier échange.</p>`);

  if (c.publicite) {
    sections.push(`<h3 id="la-publicite">La publicité</h3>
<p>Le site est financé par des annonces de Google AdSense. <strong>Avant tout dépôt de traceur publicitaire</strong>, une fenêtre vous demande votre accord ; refuser est aussi simple qu'accepter, et le jeu fonctionne exactement de la même façon dans les deux cas. Vous pouvez changer d'avis à tout moment : <button type="button" class="site-lien-bouton" data-gerer-consentement>gérer mes choix publicitaires</button>.</p>
<p>Avec votre accord, Google et ses partenaires utilisent des traceurs pour choisir les annonces, limiter leur répétition et mesurer leur efficacité. Ils en sont responsables : voir ${exterieur('https://policies.google.com/technologies/partner-sites?hl=fr', 'comment Google utilise les données des sites partenaires')}. <strong>Base légale</strong> : votre consentement.</p>`);
  }
  if (c.premium) {
    sections.push(`<h3 id="la-version-sans-publicite">La version sans publicité</h3>
<p>Le paiement se fait chez Stripe, vendeur ou prestataire de paiement selon les <a href="@/premium/conditions/">conditions de vente</a>. <strong>Nous ne voyons ni ne conservons aucune donnée de carte bancaire.</strong> Stripe nous transmet la référence du paiement, sa date, son montant et son éventuel remboursement ; nous conservons l'empreinte de votre code Premium pour vérifier qu'il est valide. <strong>Base légale</strong> : l'exécution du contrat, puis les obligations comptables. <strong>Durée</strong> : dix ans pour les pièces comptables (article L. 123-22 du code de commerce).</p>`);
  }

  sections.push(`<h2 id="qui-recoit-ces-donnees">Qui reçoit ces données ?</h2>
<p>L'éditeur et, pour leur seule mission, ses prestataires : l'hébergeur (Cloudflare)${c.serveur ? ', le stockage des copies de secours chiffrées' : ''}${c.premium ? ', le prestataire de paiement (Stripe)' : ''} et le fournisseur de la messagerie de contact.${c.publicite ? ' Si vous l\'acceptez, Google et ses partenaires publicitaires.' : ''} Aucune donnée n'est vendue.</p>
<h2 id="vos-droits">Vos droits</h2>
<p>Vous pouvez demander l'accès à vos données, leur rectification, leur effacement, leur portabilité, la limitation de leur traitement, ou vous opposer à celui-ci. Écrivez à ${contact}. Comme le jeu ne crée pas de compte, nous ne détenons en général aucune donnée permettant de vous identifier${c.serveur ? ' ; pour une sauvegarde en ligne, la suppression depuis le jeu est immédiate et ne demande rien d\'autre que votre code' : ''}.</p>
<p>Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la ${exterieur('https://www.cnil.fr/fr/plaintes', 'CNIL')}.</p>
<h2 id="les-mineurs">Les mineurs</h2>
<p>Le jeu s'adresse à un large public, y compris aux élèves. En France, un mineur peut consentir seul au traitement de ses données dans le cadre d'un service en ligne à partir de <strong>15 ans</strong> ; en dessous, l'accord d'un titulaire de l'autorité parentale est également nécessaire (${exterieur('https://www.cnil.fr/fr/recommandation-4-rechercher-le-consentement-dun-parent-pour-les-mineurs-de-moins-de-15-ans', 'recommandation de la CNIL')}). ${c.publicite ? 'Le jeu fonctionne entièrement sans accepter aucun traceur : en cas de doute, il suffit de <strong>tout refuser</strong>.' : 'Le site ne dépose aucun traceur soumis à consentement.'}</p>
<h2 id="securite">Sécurité</h2>
<p>Le site est servi exclusivement en HTTPS. Une politique de sécurité stricte limite les programmes autorisés à s'exécuter dans les pages. Les sauvegardes que vous importez sont contrôlées avant d'être chargées. Une faille ? Écrivez à ${contact}.</p>
<h2 id="modifications">Modifications</h2>
<p>Cette politique peut évoluer, notamment si de nouveaux services sont ajoutés. La date de mise à jour figure en haut de la page.</p>`);
  return sections.join('\n');
}

function cookies(c) {
  const lignes = [
    ['<code>chef-de-gouvernement:partie</code> (stockage local)', 'Enregistre votre partie pour la reprendre', 'Jusqu\'à ce que vous l\'effaciez'],
    ['<code>chef-de-gouvernement</code> (base IndexedDB) ; à défaut, <code>chef-de-gouvernement:parties:index</code> et <code>chef-de-gouvernement:parties:etat:…</code> (stockage local)', '« Mes parties » : les parties que vous enregistrez sous un nom, pour les reprendre et les comparer', 'Jusqu\'à ce que vous les supprimiez'],
    ['<code>cdg:options</code>, <code>cdg:theme</code>, <code>cdg:chiffres</code>, <code>cdg:visite</code>, <code>cdg:express</code>, <code>cdg:choix-rapide</code>, <code>cdg:trophees</code>, <code>rendu3d</code> (stockage local)', 'Vos réglages et votre progression : thème, interface, visite guidée déjà vue, mode Express, dernier rôle et dernière difficulté choisis, trophées obtenus, qualité de la 3D', 'Jusqu\'à ce que vous les effaciez'],
    c.serveur && ['<code>cdg:enligne</code> (stockage local)', 'Le code de votre sauvegarde en ligne, si vous en avez créé une, pour la mettre à jour à chaque tour', 'Jusqu\'à ce que vous l\'arrêtiez'],
    c.premium && ['<code>cdg:premium</code> (stockage local)', 'Votre code de version sans publicité', 'Jusqu\'à ce que vous l\'effaciez'],
    ['Cache du service worker', 'Permet de jouer hors connexion', 'Jusqu\'à la version suivante du jeu'],
  ].filter(Boolean);
  const tableau = (entrees) => `<div class="tableau-defilant"><table><thead><tr><th>Nom</th><th>Rôle</th><th>Durée</th></tr></thead><tbody>${entrees.map((l) => `<tr>${l.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `<p>Un « traceur » est une information lue ou déposée sur votre appareil : cookie, stockage local du navigateur, etc. La loi distingue les traceurs <strong>indispensables</strong> au service que vous demandez, dispensés de consentement, et les autres, qui exigent votre accord préalable (${exterieur('https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ', 'CNIL : cookies et autres traceurs')}).</p>
<h2 id="traceurs-indispensables-sans-consentement">Traceurs indispensables (sans consentement)</h2>
${tableau(lignes)}
<p>Ces informations restent sur votre appareil${c.serveur ? ', à l\'exception de la partie que vous choisissez de sauvegarder en ligne, envoyée chiffrée' : ' : elles ne sont envoyées à aucun serveur'}.</p>
${c.serveur ? `<h2 id="mesure-d-audience">Mesure d'audience (sans consentement, avec droit d'opposition)</h2>
${tableau([['<code>cdg:mesure</code> (stockage local)', 'La date de votre dernière visite comptée, pour ne pas vous compter deux fois le même jour. Aucun identifiant', 'Treize mois au plus'], ['<code>cdg:mesure-refus</code> (stockage local)', 'Se souvient que vous ne voulez pas être compté', 'Jusqu\'à ce que vous l\'effaciez']])}
<p><button type="button" class="site-bouton" data-mesure-opposition>Ne plus être compté sur cet appareil</button></p>
<p>Le détail figure dans la <a href="@/confidentialite/#les-statistiques">politique de confidentialité</a>.</p>` : ''}
${c.publicite ? `<h2 id="publicite">Publicité (seulement avec votre accord)</h2>
<p>Si vous l'acceptez, Google et ses partenaires déposent des traceurs publicitaires. Leur liste, leur rôle et leur durée sont affichés dans la fenêtre de choix et dans la ${exterieur('https://policies.google.com/technologies/cookies?hl=fr', 'page de Google sur ses cookies')}. La fenêtre de choix enregistre elle-même votre réponse, pour ne pas vous la redemander à chaque page.</p>
<p><button type="button" class="site-bouton" data-gerer-consentement>Gérer mes choix publicitaires</button></p>` : `<h2 id="aucun-traceur-soumis-a-consentement">Aucun traceur soumis à consentement</h2>
<p>Le site ne charge aucun service de publicité. Si cela change, une fenêtre vous demandera votre accord avant tout dépôt, et cette page sera mise à jour.</p>`}
<h2 id="tout-effacer">Tout effacer</h2>
<p>Vous pouvez effacer les données du site dans les réglages de votre navigateur : <strong>votre partie et « Mes parties » seront effacées</strong> si vous ne les avez pas exportées${c.serveur ? ' ou sauvegardées en ligne' : ''}.</p>`;
}

function conditions(c) {
  return `<p>En jouant à ${e(c.identite.nom)}, vous acceptez ces quelques règles.</p>
<h2 id="le-service">Le service</h2>
<p>Le jeu est accessible gratuitement, sans inscription. Il est fourni en l'état : nous faisons de notre mieux pour qu'il reste disponible et sans erreur, sans pouvoir le garantir. Il peut évoluer, être interrompu ou s'arrêter ; pensez à exporter les parties auxquelles vous tenez.</p>
<h2 id="une-fiction">Une fiction à partir de données réelles</h2>
<p>La situation de départ est réelle et sourcée ; tout ce qui suit est simulé. Les conseillers, les journaux, les sondages et les déclarations du jeu sont fictifs. Rien dans le jeu n'est une prévision, un conseil économique ou financier, ni une consigne de vote. Merci de ne pas présenter une capture d'écran du jeu comme une information.</p>
${c.serveur ? `<h2 id="la-sauvegarde-en-ligne">La sauvegarde en ligne</h2>
<p>Votre code est la seule clé de votre sauvegarde. Gardez-le : nous ne le connaissons pas et ne pouvons pas le rétablir. Toute personne qui le possède peut lire, remplacer ou supprimer la partie. Une sauvegarde inutilisée pendant douze mois est supprimée.</p>` : ''}
<h2 id="ce-que-vous-pouvez-faire">Ce que vous pouvez faire</h2>
${liste([
    'Jouer autant que vous le voulez, seul ou à plusieurs, chez vous ou <a href="@/enseignants/">en classe</a>.',
    'Filmer vos parties, les diffuser et en tirer des revenus (<a href="@/presse/">vidéos et directs</a>).',
    'Publier des captures d\'écran et citer les textes, avec la mention du nom du jeu.',
  ])}
<h2 id="ce-qui-n-est-pas-permis">Ce qui n'est pas permis</h2>
${liste([
    'Republier le jeu ou une copie de ses textes et de son code sur un autre site sans accord écrit.',
    'Perturber le service : attaques, requêtes automatisées en masse, contournement des limites.',
    c.publicite && 'Provoquer des clics artificiels sur les annonces.',
    'Se faire passer pour l\'éditeur du jeu.',
  ])}
<h2 id="responsabilite">Responsabilité</h2>
<p>Les liens vers des sites extérieurs sont fournis à titre d'information ; leur contenu relève de leurs éditeurs. ${c.professionnel ? 'Rien dans ces conditions ne limite les droits que la loi reconnaît aux consommateurs.' : 'Ces conditions ne limitent aucun droit que la loi vous reconnaît.'}</p>
<h2 id="evolution">Évolution et droit applicable</h2>
<p>Ces conditions peuvent changer ; la date de mise à jour figure en haut de la page. Elles sont soumises au droit français. Un désaccord ? Écrivez d'abord à ${contactDe(c)}.</p>`;
}

/** Les pages légales de cette construction. */
export function pagesLegales(config) {
  const faire = (chemin, titre, description, surtitre, corps) => {
    const p = { titre, surtitre, maj: MAJ_LEGALE };
    const etapes = [[null, titre]];
    return { chemin, titre, description, maj: MAJ_LEGALE, etapes, corps: pageSimple(p, etapes, corps) };
  };
  const nom = config.identite.nom;
  return [
    faire('mentions-legales/', 'Mentions légales', `Éditeur, directeur de la publication et hébergeur du site ${nom}.`, 'Informations légales', mentionsLegales(config)),
    faire('confidentialite/', 'Politique de confidentialité', 'Quelles données sont traitées quand vous jouez, pourquoi, combien de temps, et comment exercer vos droits.', 'Informations légales', confidentialite(config)),
    faire('cookies/', 'Cookies et traceurs', 'La liste des informations stockées sur votre appareil par ce site, leur rôle, leur durée et la manière de modifier vos choix.', 'Informations légales', cookies(config)),
    faire('conditions/', 'Conditions d\'utilisation', `Ce que vous pouvez faire avec ${nom} : jouer, filmer, utiliser en classe, et les quelques limites.`, 'Informations légales', conditions(config)),
  ];
}
