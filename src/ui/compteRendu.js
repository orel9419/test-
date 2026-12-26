/**
 * Compte rendu du tour : ce que le joueur a décidé, ce qui en a découlé, et ce
 * qui l'attend. Tout est relu dans la partie (journal, résultats du tour,
 * votes) : rien n'est inventé pour l'affichage.
 *
 * Fonctions pures, testées dans tests/compteRendu.test.js.
 */
import { enjeuxEvenement, domaineEvenement } from '../engine/index.js';
import { REFORMES } from '../data/reformes.js';
import { trouverReforme } from '../engine/reformes.js';
import { dureeTrimestres } from '../engine/calendrier.js';
import { combien, mot, enumeration } from '../engine/accord.js';
import { ecartsIndicateurs } from './bilan.js';
import { scenesDuTour } from './scenes.js';
import { habiller, promessesJugees } from './feuille.js';

/** Conseiller qui porte une réforme, d'après sa catégorie. */
const DOMAINE_CATEGORIE = {
  retraites: 'social', travail: 'social', protection_sociale: 'social', sante: 'social', education: 'social', logement: 'social', outre_mer: 'social',
  fonction_publique: 'economie', fiscalite: 'economie', dette: 'economie', regles: 'economie', capitalisation: 'economie', depenses: 'economie', croissance: 'economie', competitivite: 'economie',
  energie: 'industrie', agriculture: 'industrie', infrastructures: 'industrie', recherche: 'industrie', strategiques: 'industrie', souverainete: 'industrie',
  defense: 'securite', securite: 'securite', immigration: 'securite', institutions: 'direction',
};
export const domaineReforme = (id) => DOMAINE_CATEGORIE[REFORMES.find((r) => r.id === id)?.categorie] ?? 'direction';

/** Illustration d'une réforme (voir Vignette.jsx). */
const SCENE_CATEGORIE = {
  retraites: 'rue', travail: 'usine', protection_sociale: 'hopital', sante: 'hopital', education: 'ecole', logement: 'transports', energie: 'energie', agriculture: 'champs',
  infrastructures: 'transports', recherche: 'numerique', strategiques: 'numerique', souverainete: 'usine', competitivite: 'usine', croissance: 'usine', defense: 'aviation', securite: 'securite', immigration: 'port',
  fiscalite: 'marches', dette: 'marches', regles: 'marches', capitalisation: 'marches', depenses: 'justice', fonction_publique: 'justice', institutions: 'justice',
};

/** Scène qui illustre la Une, d'après l'identifiant et la rubrique du sujet. */
export function sceneUne(une) {
  const id = une?.id ?? '';
  const reforme = REFORMES.find((r) => id === `reforme-${r.id}` || id === r.id || id.endsWith(`-${r.id}`));
  if (reforme) return /nucleaire|smr/.test(reforme.id) ? 'nucleaire' : SCENE_CATEGORIE[reforme.categorie] ?? 'justice';
  if (/^conflit|^energie/.test(id)) return 'energie';
  if (/^g7/.test(id)) return 'sommet';
  if (/^(notation|banque|eco-(taux|dette|deficit|inflation))/.test(id)) return 'marches';
  if (/^eco-chomage/.test(id)) return 'usine';
  if (/^eco-/.test(id)) return 'port';
  if (/^cohesion|^mouvement|^social/.test(id)) return 'rue';
  if (/^(budget|confiance|cohabitation|remaniement|institutions)/.test(id)) return 'justice';
  return { economie: 'marches', monde: 'sommet', societe: 'rue', politique: 'justice' }[une?.rubrique] ?? 'presse';
}

const sansPoint = (s) => String(s ?? '').trim().replace(/\.$/, '');
const phrase = (s) => (s ? `${sansPoint(s)}.` : null);

/** Un tour semestriel couvre deux trimestres simulés : vrai pour un fait daté de l'un des deux. */
const dansLeTour = (avant, apres) => (t) => t >= avant.tour && t < Math.max(avant.tour + 1, apres.tour);

/** Le vote du budget, en une phrase. */
export function recitBudget(b, pays = 'france') {
  if (!b) return null;
  const voix = `${b.pour} voix contre ${b.contre}`;
  if (b.censure?.adoptee) return `Faute de majorité, vous engagez la responsabilité du gouvernement. La censure est votée par ${b.censure.voix} députés, il en fallait ${b.censure.majorite} : le budget tombe avec le gouvernement.`;
  if (b.censure) return `Faute de majorité, il passe sans vote, par le 49.3. La motion de censure réunit ${b.censure.voix} voix : il en fallait ${b.censure.majorite} pour vous renverser.`;
  if (b.adopte && b.procedure === 'ordonnances' && b.pour <= b.contre) return `Rejeté par ${b.contre} voix contre ${b.pour}, il s'applique quand même par ordonnances (article 47).`;
  const senat = pays === 'etatsUnis' && b.senat !== null && b.senat !== undefined ? ` Au Sénat, il réunit ${b.senat} voix sur les 60 nécessaires.` : '';
  if (b.adopte) return `Adopté par ${voix}${b.abstention ? ` et ${combien(b.abstention, 'abstention')}` : ''}.${senat}`;
  return `Rejeté : ${voix}.${senat} En attendant, les crédits et les impôts de l'an dernier sont reconduits.`;
}

/** Décisions des agences de notation, regroupées : une seule phrase même quand les trois bougent ensemble. */
export function recitNotation(notation = []) {
  const faits = [];
  for (const [action, verbes, sens] of [['degradation', ['abaisse', 'abaissent'], -1], ['relevement', ['relève', 'relèvent'], 1]]) {
    const liste = notation.filter((d) => d.action === action);
    if (!liste.length) continue;
    // Une même agence peut bouger deux fois en six mois : seule la dernière note compte
    const parAgence = [...new Map(liste.map((d) => [d.agence, d])).values()];
    const noms = parAgence.map((d) => d.nom ?? d.agence);
    faits.push({ cle: `notation-${action}`, icone: sens > 0 ? '📈' : '📉', sens, texte: `${enumeration(noms)} ${mot(noms.length, verbes[0], verbes[1])} la note du pays : ${enumeration(parAgence.map((d) => d.note))}.` });
  }
  return faits;
}

/** Réformes du tour, avec leur sort et leur date d'entrée en vigueur. */
function lignesReformes(r, pays) {
  return (r.reformes ?? []).map((x) => {
    const def = trouverReforme(x.id, pays);
    return {
      id: x.id, nom: def?.nom ?? x.id, option: def?.options?.find((o) => o.id === x.option)?.nom ?? null, adoptee: !x.erreur, referendum: !!x.referendum,
      note: x.erreur ? phrase(x.erreur) : x.censurePartielle ? 'Le juge constitutionnel en a censuré une partie.' : x.compromis ? 'Les Länder ont accepté un compromis : la moitié de la mesure est conservée.' : def?.delai ? `En vigueur dans ${dureeTrimestres(def.delai)}.` : 'En vigueur tout de suite.',
    };
  });
}

/** États-Unis : impôts soumis au Congrès pendant le tour, avec leur sort. */
function lignesImpots(r) {
  return (r.impots ?? []).map((x) => {
    const [nom, option] = x.texte.split(' : ');
    return { id: x.id, nom, option, adoptee: x.adopte, impot: true, note: x.adopte ? 'La loi est votée, le nouveau taux s\'applique.' : 'Le Congrès n\'en veut pas : le taux ne change pas.' };
  });
}

const LETTRES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
const enLettres = (n) => LETTRES[n] ?? String(n);
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function titreReformes(lignes) {
  const oui = lignes.filter((x) => x.adoptee).length;
  const non = lignes.length - oui;
  if (lignes.every((x) => x.impot)) return !non ? 'Votre loi fiscale est votée' : !oui ? 'Votre loi fiscale est rejetée' : 'Votre loi fiscale est votée en partie';
  if (!non) return oui === 1 ? 'Votre réforme est adoptée' : `Vos ${enLettres(oui)} réformes sont adoptées`;
  if (!oui) return non === 1 ? 'Votre réforme est rejetée' : `Vos ${enLettres(non)} réformes sont rejetées`;
  return `${majuscule(enLettres(oui))} ${mot(oui, 'réforme')} ${mot(oui, 'adoptée')}, ${enLettres(non)} ${mot(non, 'rejetée')}`;
}

/** « Le budget 2028 passe au 49.3 », « Les crédits 2028 sont votés »… */
function titreBudget(nom, b) {
  const annee = nom?.match(/\d{4}/)?.[0];
  const credits = /^Crédits/.test(nom ?? '');
  const sujet = `${credits ? 'Les crédits' : 'Le budget'}${annee ? ` ${annee}` : ''}`;
  if (b.censure?.adoptee) return 'Le gouvernement est renversé';
  if (b.censure) return `${sujet} passe au 49.3`;
  if (b.adopte && b.procedure === 'ordonnances' && b.pour <= b.contre) return `${sujet} passe par ordonnances`;
  return `${sujet} ${credits ? 'sont' : 'est'} ${b.adopte ? 'voté' : 'rejeté'}${credits ? 's' : ''}`;
}

/**
 * Temps forts du tour : élections, budget, réformes, dossiers tranchés, prises
 * de parole et autres décisions, avec le conseiller qui en rend compte.
 */
export function tempsForts(avant, apres) {
  const r = apres.resultatsTour ?? {};
  const duTour = dansLeTour(avant, apres);
  const journal = (apres.journal ?? []).filter((j) => duTour(j.tour));
  const scenes = scenesDuTour(avant, apres);
  const cartes = [];

  for (const s of scenes.filter((x) => x.type === 'election')) {
    cartes.push({ cle: s.cle, genre: 'election', domaine: 'opinion', etiquette: 'Élection', titre: s.titre, choix: s.annonce, suite: s.resume, sens: s.victoire === false ? -1 : s.victoire ? 1 : 0, scene: s });
  }
  const signees = (r.promesses ?? []).filter((x) => x.statut === 'signee').map((x) => habiller(apres.promesses.liste.find((p) => p.id === x.id && p.signeTour === x.signeTour)));
  if (signees.length) {
    cartes.push({ cle: 'feuille', genre: 'parole', domaine: 'opinion', etiquette: 'Feuille de route', titre: signees.length > 1 ? 'Vos promesses sont publiques' : 'Votre promesse est publique',
      choix: signees.map((p) => `« ${p.slogan} »`).join(' '), suite: `${signees.length > 1 ? 'Elles seront jugées' : 'Elle sera jugée'} fin ${signees[0].echeanceAnnee}.`, sens: 1 });
  }
  if (r.budget) {
    const scene = scenes.find((s) => s.type === 'vote' && /^(Budget|Crédits)/.test(s.titre)) ?? null;
    cartes.push({
      cle: 'budget', genre: 'budget', domaine: 'economie', etiquette: 'Budget', titre: titreBudget(scene?.titre, r.budget), suite: recitBudget(r.budget, apres.pays),
      sens: r.budget.adopte ? 1 : -1, vote: { pour: r.budget.pour, contre: r.budget.contre, abstention: r.budget.abstention ?? 0 }, scene,
    });
  }
  const lignes = [...lignesReformes(r, apres.pays), ...lignesImpots(r)];
  if (lignes.length) {
    const scene = scenes.find((s) => s.type === 'vote' && s.titre === 'Votre projet de loi') ?? null;
    cartes.push({
      cle: 'reformes', genre: 'reformes', domaine: lignes.every((x) => x.impot) ? 'economie' : lignes.length === 1 ? domaineReforme(lignes[0].id) : 'direction', etiquette: lignes.every((x) => x.impot) ? 'Impôts' : mot(lignes.length, 'Réforme'), titre: titreReformes(lignes), reformes: lignes,
      suite: lignes.every((x) => x.adoptee) && r.navette && r.navette.issue !== 'accord' ? r.navette.texte : null,
      sens: lignes.some((x) => !x.adoptee) ? -1 : 1, vote: r.vote ? { pour: r.vote.pour, contre: r.vote.contre, abstention: r.vote.abstention ?? 0 } : null, scene,
    });
  }
  // Dossiers tranchés : le choix, ce qui a suivi, et les effets (que le mode Expert cache avant la décision)
  for (const h of (apres.evenements?.historique ?? []).filter((x) => duTour(x.tour) && !x.reconduit)) {
    const ev = avant.evenements?.enAttente?.find((x) => x.id === h.id);
    const analyse = ev ? enjeuxEvenement(avant, ev) : null;
    const effet = analyse?.choix.find((c) => c.id === h.choix);
    const entete = `${h.titre} — ${h.texteChoix}. `;
    cartes.push({
      cle: `dossier-${h.id}-${h.tour}`, genre: 'dossier', domaine: analyse?.domaine ?? domaineEvenement(h.id) ?? 'direction', etiquette: 'Dossier', titre: h.titre, choix: h.texteChoix,
      suite: journal.find((j) => j.type === 'evenement' && j.texte.startsWith(entete))?.texte.slice(entete.length).trim() || null,
      enjeux: effet?.incertain ? [] : (effet?.enjeux ?? []).slice(0, 4), sens: 0,
    });
  }
  if (r.communication?.visite) {
    const { visite: v, gaffe } = r.communication;
    const titres = { chaleureux: `Bel accueil ${v.dans}`, poli: `Votre visite ${v.dans}`, hostile: `Hué ${v.dans}` };
    cartes.push({
      cle: 'communication', genre: 'parole', domaine: 'opinion', etiquette: 'Déplacement', titre: titres[v.accueil], choix: v.dossier ? `${v.dossier.icone} ${v.dossier.titre}` : null,
      suite: [v.texte, gaffe && 'Une petite phrase malheureuse fait polémique et gâche une partie de l\'effet.'].filter(Boolean).join(' ') || 'Une journée d\'échanges avec les habitants.', sens: gaffe || v.accueil === 'hostile' ? -1 : 1,
    });
  } else if (r.communication?.texte) cartes.push({ cle: 'communication', genre: 'parole', domaine: 'opinion', etiquette: 'Prise de parole', titre: r.communication.nom ?? 'Communication', suite: r.communication.texte, sens: r.communication.gaffe ? -1 : 1 });
  (r.diplomatie ?? []).filter((x) => x.texte).forEach((x, i) => cartes.push({ cle: `diplomatie-${i}`, genre: 'autre', domaine: 'diplomatie', etiquette: 'Diplomatie', titre: x.reussite ? 'Votre démarche aboutit' : 'Votre démarche échoue', suite: x.texte, sens: x.reussite ? 1 : -1 }));
  (r.relocalisations ?? []).filter((x) => x.texte).forEach((x) => cartes.push({ cle: `relocalisation-${x.id}`, genre: 'autre', domaine: 'industrie', etiquette: 'Produire en France', titre: x.accepte ? 'L\'entreprise accepte' : 'L\'entreprise décline', suite: x.texte, sens: x.accepte ? 1 : -1 }));
  (r.entreprises ?? []).filter((x) => x.texte).forEach((x, i) => cartes.push({ cle: `entreprise-${i}`, genre: 'autre', domaine: 'economie', etiquette: 'Entreprises', titre: 'L\'État actionnaire', suite: x.texte, sens: 0 }));
  return cartes;
}

/** Faits marquants qui ne viennent pas (directement) d'une décision du tour. */
export function faitsMarquants(avant, apres) {
  const r = apres.resultatsTour ?? {};
  const duTour = dansLeTour(avant, apres);
  const journal = (apres.journal ?? []).filter((j) => duTour(j.tour));
  const faits = [];
  const ajouter = (cle, icone, texte, sens = 0) => { if (texte && !faits.some((f) => f.texte === texte)) faits.push({ cle, icone, texte, sens }); };
  if (apres.termine && apres.issue?.texte) ajouter('issue', apres.issue.type === 'defaite' ? '⚠️' : '🏛️', apres.issue.texte, apres.issue.type === 'defaite' ? -1 : 1);
  for (const c of r.constitution ?? []) ajouter(`constitution-${c.id}`, '⚖️', c.texte, c.decision === 'conforme' ? 1 : -1);
  if (r.institutions?.confiance && !r.institutions.confiance.erreur) {
    const c = r.institutions.confiance;
    ajouter('confiance', '⚖️', `Question de confiance (49.1) : ${c.pour} pour, ${c.contre} contre. ${c.accordee ? 'La confiance est accordée.' : 'La confiance est refusée, le gouvernement démissionne (article 50).'}`, c.accordee ? 1 : -1);
  }
  for (const x of r.territoires ?? []) ajouter(`region-${x.region}`, x.statut === 'tenue' ? '🤝' : '💔', `« ${x.titre} » : votre engagement ${x.dans} ${x.statut === 'tenue' ? 'est tenu' : 'n\'est pas tenu'}. ${x.texte}`, x.statut === 'tenue' ? 1 : -1);
  if (r.cohabitation?.texte) ajouter('cohabitation', '⚖️', r.cohabitation.texte.replace(/^Cohabitation — /, ''), r.cohabitation.type === 'adoption' ? 0 : 1);
  for (const f of recitNotation(r.notation)) faits.push(f);
  if (r.referendum && !r.referendum.adopte) ajouter('referendum', '🗳️', `Le référendum « ${r.referendum.nom} » est perdu : ${(100 - r.referendum.oui).toFixed(1).replace('.', ',')} % de non.`, -1);
  for (const [i, a] of (r.alertes ?? []).entries()) {
    if (typeof a === 'string') { ajouter(`alerte-${i}`, '⚠️', phrase(a), -1); continue; }
    if (a.type === 'rejet') continue; // déjà dit dans la carte des réformes
    if (a.type === 'mobilisation') { ajouter(`alerte-${i}`, '📢', journal.find((j) => /^Mouvement social/.test(j.texte))?.texte ?? 'Un mouvement social a éclaté.', -1); continue; }
    ajouter(`alerte-${i}`, a.type === 'marches' ? '📉' : a.type === 'entente' ? '🤝' : '⚠️', a.texte ?? null, a.type === 'entente' ? 0 : -1);
  }
  if (!(r.reformes ?? []).length) for (const [i, a] of (r.alertes ?? []).entries()) if (a?.type === 'rejet') ajouter(`rejet-${i}`, '🗳️', a.texte, -1);
  for (const [id, g] of Object.entries(apres.grandsEvenements ?? {})) {
    if (g.reussite === undefined || avant.grandsEvenements?.[id]?.reussite !== undefined) continue;
    ajouter(`grand-${id}`, g.reussite ? '🥇' : '😬', g.texte ?? (g.reussite ? 'Un grand événement réussi, salué dans le monde entier.' : 'Un grand événement terni par les couacs.'), g.reussite ? 1 : -1);
  }
  return faits;
}

/** Vrai si le tour mérite des confettis : un succès, une promesse tenue, une élection gagnée, des Jeux réussis, une fin de partie sans défaite. */
export function aFeter(avant, apres) {
  if ((apres.resultatsTour?.succes ?? []).length || promessesJugees(apres).some((p) => p.statut === 'tenue')) return true;
  if (scenesDuTour(avant, apres).some((s) => s.type === 'election' && s.victoire)) return true;
  if (Object.entries(apres.grandsEvenements ?? {}).some(([id, g]) => g.reussite && avant.grandsEvenements?.[id]?.reussite === undefined)) return true;
  return !!apres.termine && apres.issue?.type !== 'defaite';
}

/** Lignes du journal qui ne figurent nulle part ailleurs dans le bilan. */
export function autresNouvelles(avant, apres, cartes = tempsForts(avant, apres), faits = faitsMarquants(avant, apres)) {
  const duTour = dansLeTour(avant, apres);
  const dits = [...cartes.map((c) => c.suite), ...faits.map((f) => f.texte)].filter(Boolean);
  const exclus = /^(Prise de fonctions|Réforme adoptée|Texte rejeté|Budget \d|Crédits de l'exercice|Notation — |Communication — |Navette — |Cohabitation — |Institutions — Article 49|Engagement (tenu|non tenu) )/;
  const dossiers = cartes.filter((c) => c.genre === 'dossier').map((c) => `${c.titre} — `);
  // Un scrutin raconté par sa carte n'est pas répété dans la liste
  const scrutins = cartes.filter((c) => c.genre === 'election').map((c) => c.titre.toLowerCase());
  // Les promesses signées ou jugées ont leur place dans le bilan ; seul un renoncement, décidé entre deux tours, reste à signaler
  const raconte = (j) => (j.type === 'promesse' && !/^Promesse abandonnée/.test(j.texte)) || (j.type === 'election' && scrutins.some((t) => { const nom = j.texte.split(' : ')[0].toLowerCase(); return t.includes(nom) || nom.includes(t); }));
  return (apres.journal ?? []).filter((j) => duTour(j.tour) && !exclus.test(j.texte) && !raconte(j) && !dossiers.some((d) => j.texte.startsWith(d)) && !dits.some((d) => j.texte === d || j.texte.endsWith(d))).map((j) => j.texte);
}

/** Indicateurs triés : ceux qui ont le plus bougé d'abord (dans les deux sens). */
export function chiffresMarquants(h0, h1, max = 4) {
  const ecarts = ecartsIndicateurs(h0, h1).map((x) => ({ cle: x.cle, points: x.points, bouge: x.bouge, poids: Math.abs(x.normalise) * x.poids }));
  return ecarts.sort((a, b) => b.bouge - a.bouge || b.poids - a.poids).slice(0, max);
}

/** Ce qui attend le joueur au tour suivant : les dossiers posés sur son bureau. */
export function ordreDuJour(apres) {
  if (apres.termine) return null;
  const dossiers = (apres.evenements?.enAttente ?? []).map((ev) => ({ id: ev.id, titre: ev.titre.replace(/\s*\([^)]*\)\s*$/, ''), domaine: domaineEvenement(ev.id) ?? 'direction' }));
  if (!dossiers.length) return null;
  return { nombre: dossiers.length, dossiers };
}
