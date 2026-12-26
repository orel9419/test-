/**
 * Allemagne : le parcours d'une loi, jugée sur son contenu à chaque étape.
 *
 *  1. Comité de coalition. La CDU/CSU gouverne avec le SPD, et parfois les Verts après un scrutin :
 *     sans l'accord de chaque allié, le texte ne part pas.
 *  2. Bundestag. Majorité simple, ou deux tiers des membres pour réviser la Loi fondamentale. Les
 *     groupes sont disciplinés, mais la coalition n'a que 12 sièges d'avance : un texte qui heurte
 *     un des deux partis produit des frondeurs. L'opposition vote contre, sauf texte proche de ses idées.
 *  3. Bundesrat, pour les impôts partagés avec les Länder (35 voix sur 69) et pour la Loi
 *     fondamentale (46 voix). Chaque Land vote en bloc ; divisé, il s'abstient, et cela vaut un refus.
 *     Pour un impôt, la commission de conciliation peut sauver le texte, au prix d'un compromis.
 *
 * Toutes les réformes d'un même tour forment un seul paquet : une mesure qui plaît au SPD peut en
 * faire accepter une autre qui lui déplaît. C'est ainsi que se négocient les accords de coalition.
 *
 * Réglages calés sur des votes réels (la coalition a 328 sièges) :
 *  - retraites, 5 décembre 2025 : 318 pour, 224 contre, 53 abstentions ; sept élus CDU/CSU contre
 *    https://www.lto.de/recht/nachrichten/n/abstimmung-bundestag-rentenpaket-kanzlermehrheit
 *  - aide minimale, 5 mars 2026 : 321 pour, 268 contre
 *    https://www.zdfheute.de/politik/deutschland/buergergeld-reform-grundsicherung-bundestag-100.html
 *  - budget 2027, 27 novembre 2026 : 316 pour, 260 contre ; deux élus CDU/CSU contre
 *    https://www.leinetal24.de/welt/haushaltsabstimmung-im-bundestag-namen-jetzt-oeffentlich-zwei-abweichler-in-union-zr-94620623.html
 *  - conciliation : en 2024, une loi d'allègements fiscaux est passée de 7 à 3,2 Md€ par an
 *    https://www.beck-aktuell.de/heute-im-recht/rechtspolitik-gesetzgebung/vermittlungsausschuss-wachstumschancengesetz-krankenhaustransparenzgesetz-online-klinik-atlas-kfz-versicherungspflicht-2024-02-22
 */
import { LAENDER, NOMS_PARTIS_ALLEMANDS, NOUVEAU_SENAT_BERLIN, PARTIS_REGIONAUX } from '../data/laender.js';
import { MODES, normaliserMode } from '../model/parametres.js';
import { enumeration } from './accord.js';
import { libelleTrimestre } from './calendrier.js';
import { allies, phraseAllies } from './coalition.js';
import { confianceParlementaire } from './parole.js';
import { contenuTexte } from './politique.js';
import { effetOpinionReforme, reformesDisponibles, trouverReforme } from './reformes.js';

const REGLES = {
  contenu: 1.2,          // poids du contenu du texte dans l'avis d'un parti
  refusCoalition: -0.35, // en deçà, le partenaire refuse le texte en comité de coalition
  opposition: -0.6,      // réflexe d'opposition au Bundestag
  frondeurs: 0.13,       // part des élus qui lâchent leur groupe quand le texte leur est tout à fait contraire
  landSuit: -0.9,        // partis au pouvoir à Berlin : leurs Länder suivent l'accord, sauf texte inacceptable pour eux
  landAccepte: -0.1,     // autres partis : le Land accepte si le texte ne leur déplaît pas
  landNegocie: -0.6,     // au-delà, une compensation peut encore les convaincre
  majorite: 35,
  deuxTiers: 46,
};
/** Part de la mesure conservée après un compromis avec les Länder (en 2024 : 3,2 Md€ sur 7). */
export const PART_CONCILIATION = 0.5;

/** Ce que chaque axe recouvre, pour expliquer un refus. */
const SUJETS = {
  social: 'le social', fiscal: 'les impôts', retraites: 'les retraites', travail: 'le temps de travail', ecologie: 'l\'écologie',
  europe: 'l\'Europe', marche: 'les entreprises', securite: 'la sécurité et l\'armée', rigueur: 'la rigueur budgétaire',
};

// ---------------------------------------------------------------------------
// Les Länder
// ---------------------------------------------------------------------------

/** Les seize Länder et leur gouvernement du moment : { nom, voix, partis, premier, decalage }. */
export function laenderActuels(e) {
  const etat = e.politique?.bundesrat?.laender ?? {};
  return LAENDER.map((L) => ({ ...L, ...etat[L.nom] }));
}

/** Voix des Länder gouvernés par les seuls partis de la coalition fédérale. */
export const voixAcquises = (e) => laenderActuels(e).filter((L) => L.partis.every((p) => p === 'CDUCSU' || allies(e).includes(p))).reduce((s, L) => s + L.voix, 0);

/** Le Bundesrat du premier jour. */
export const bundesratDeDepart = () => ({ voix: 69, majorite: REGLES.majorite, deuxTiers: REGLES.deuxTiers, laender: {}, soutien: voixAcquises({}) });

/** Enregistre un nouveau gouvernement régional et recompte les voix acquises. */
export function changerGouvernementRegional(e, nom, { partis, premier }) {
  const b = e.politique.bundesrat;
  const avant = laenderActuels(e).find((L) => L.nom === nom);
  if (!avant) return false;
  b.laender = { ...b.laender, [nom]: { partis: partis ?? avant.partis, premier: premier ?? avant.premier } };
  b.soutien = voixAcquises(e);
  return !!partis && [...partis].sort().join() !== [...avant.partis].sort().join();
}

/** Début de trimestre : le nouveau Sénat de Berlin prend ses fonctions en janvier 2027. */
export function majLaender(e) {
  const n = NOUVEAU_SENAT_BERLIN;
  const tr = e.trimestre;
  if (e.pays !== 'allemagne' || tr.annee < n.annee || (tr.annee === n.annee && tr.t < n.t) || e.politique.bundesrat.laender?.[n.land]) return;
  changerGouvernementRegional(e, n.land, { partis: n.partis });
  if (tr.annee === n.annee && tr.t === n.t) e.journal.push({ tour: e.tour, trimestre: libelleTrimestre(e.trimestre), type: 'politique', texte: `Berlin a un nouveau gouvernement : ${enumeration(n.partis.map((p) => NOMS_PARTIS_ALLEMANDS[p]))}. Au Bundesrat, ses quatre voix ne vous sont plus acquises.` });
}

/** Gouvernement d'un Land en toutes lettres : « CDU, SPD » (« CSU » en Bavière). */
export const gouvernementEnClair = (L) => L.partis.map((p) => (p === 'CDUCSU' ? (L.nom === 'Bavière' ? 'CSU' : 'CDU') : NOMS_PARTIS_ALLEMANDS[p])).join(', ');

/**
 * Gouvernement formé après un scrutin régional. Règles, les mêmes pour tous :
 * il faut une majorité des sièges (partis à 5 % et plus) ; aucun parti ne s'allie avec
 * l'AfD, et la CDU ne s'allie pas avec Die Linke (positions actuelles de ces partis) ;
 * à défaut de majorité, le bloc le plus nombreux gouverne en minorité, comme en Saxe et en
 * Thuringe depuis 2024 (autour de la CDU) ou en Saxe-Anhalt depuis 2026 (l'AfD seule).
 * @param {object} parts résultats en %
 * @param {string[]} sortants partis du gouvernement sortant
 */
export function gouvernementRegional(parts, sortants) {
  const elus = Object.entries(parts).filter(([, v]) => v >= 5).sort((a, b) => b[1] - a[1]);
  const total = elus.reduce((s, [, v]) => s + v, 0);
  const poids = Object.fromEntries(elus.map(([p, v]) => [p, v / total]));
  const premier = elus[0]?.[0] ?? sortants[0];
  if (poids[premier] > 0.5) return [premier];
  const allies = elus.map(([p]) => p).filter((p) => p !== 'AFD');
  let choix = null, minorite = { partis: [premier], poids: poids[premier] ?? 0 };
  for (let m = 1; m < 1 << allies.length; m++) {
    const partis = allies.filter((_, i) => m & (1 << i));
    if (partis.includes('CDUCSU') && partis.includes('LINKE')) continue;
    const bloc = partis.reduce((s, p) => s + poids[p], 0);
    if (bloc <= 0.5) { if (bloc > minorite.poids) minorite = { partis, poids: bloc }; continue; }
    // De préférence : la coalition sortante, puis le moins de partis possible, avec celui qui est arrivé devant
    const reconduite = partis.length === sortants.length && partis.every((p) => sortants.includes(p));
    const note = (reconduite ? 10 : 0) - 3 * partis.length + (partis.includes(allies[0]) ? 4 : 0) + partis.filter((p) => sortants.includes(p)).length;
    if (!choix || note > choix.note) choix = { partis, note };
  }
  return (choix ?? minorite).partis;
}

// ---------------------------------------------------------------------------
// L'avis des partis
// ---------------------------------------------------------------------------

/** Avis d'un parti sur un texte : proximité avec ses positions, plus sa position propre sur ce sujet précis. */
function avis(parti, contenu) {
  let s = contenu.groupes?.[parti.id] ?? 0;
  for (const [axe, v] of Object.entries(contenu)) if (axe !== 'groupes') s += REGLES.contenu * (parti.axes[axe] ?? 0) * v;
  return s;
}

/** Le sujet qui fâche le plus un parti dans un texte. */
function sujetQuiFache(parti, contenu) {
  const [axe, v] = Object.entries(contenu).filter(([a]) => a !== 'groupes').map(([a, x]) => [a, (parti.axes[a] ?? 0) * x]).sort((a, b) => a[1] - b[1])[0] ?? [];
  return v < 0 ? SUJETS[axe] : null;
}

function comiteDeCoalition(e, contenu) {
  const { coalition, groupes } = e.politique;
  if (coalition.rompue) return { accord: true, avis: null, sujet: null };
  // Il suffit d'un allié pour bloquer : on retient le plus réservé
  const [reserve] = groupes.filter((g) => g.partenaire)
    .map((g) => ({ g, note: avis(g, contenu) + 0.012 * (coalition.satisfaction - 45) + 0.5 * confianceParlementaire(e, g) }))
    .sort((a, b) => a.note - b.note);
  if (!reserve) return { accord: true, avis: null, sujet: null };
  return { accord: reserve.note >= REGLES.refusCoalition, avis: reserve.note, sujet: sujetQuiFache(reserve.g, contenu), parti: reserve.g.id };
}

function bundestag(e, contenu) {
  const { coalition, groupes } = e.politique;
  const durete = MODES[normaliserMode(e.mode)]?.exigencePartenaires ?? 1;
  let pour = 0, contre = 0, abstention = 0;
  const detail = groupes.map((g) => {
    const a = avis(g, contenu);
    const allie = g.posture === 'gouvernement' && !(g.partenaire && coalition.rompue);
    if (allie) {
      const contraire = Math.max(0, -a / REGLES.contenu);
      const mecontents = g.partenaire ? Math.max(0, 35 - coalition.satisfaction) / 2 : 0;
      const defections = Math.min(g.sieges, Math.round(g.sieges * REGLES.frondeurs * contraire ** 2 + mecontents));
      pour += g.sieges - defections; contre += defections;
      return { id: g.id, nom: g.nom, sieges: g.sieges, vote: 'pour', defections, satisfaction: a };
    }
    const reflexe = g.posture === 'opposition' ? REGLES.opposition * durete : g.partenaire ? -0.3 : 0;
    const s = a + reflexe + 0.5 * (g.concessions ?? 0) + 0.5 * confianceParlementaire(e, g);
    const vote = s > 0.25 ? 'pour' : s < -0.25 ? 'contre' : 'abstention';
    if (vote === 'pour') pour += g.sieges; else if (vote === 'contre') contre += g.sieges; else abstention += g.sieges;
    return { id: g.id, nom: g.nom, sieges: g.sieges, vote, satisfaction: s };
  });
  return { adopte: pour > contre, pour, contre, abstention, detail };
}

function bundesrat(e, contenu, requis) {
  const { coalition, groupes } = e.politique;
  let pour = 0, contre = 0, abstention = 0, gagnables = 0;
  const detail = laenderActuels(e).map((L) => {
    // Écart entre l'avis de chaque parti et le seuil au-delà duquel il laisse passer le texte
    const positions = L.partis.map((p) => {
      const a = avis(PARTIS_REGIONAUX[p] ?? groupes.find((g) => g.id === p) ?? { id: p, axes: {} }, contenu);
      const federal = p === 'CDUCSU' || (allies(e).includes(p) && !coalition.rompue);
      return { ok: a >= (federal ? REGLES.landSuit : REGLES.landAccepte), negociable: a >= (federal ? REGLES.landSuit : REGLES.landNegocie) };
    });
    const oui = positions.filter((x) => x.ok).length;
    const vote = oui === positions.length ? 'pour' : oui === 0 ? 'contre' : 'abstention';
    if (vote === 'pour') pour += L.voix; else if (vote === 'contre') contre += L.voix; else abstention += L.voix;
    if (vote !== 'pour' && positions.every((x) => x.negociable)) gagnables += L.voix;
    return { nom: L.nom, voix: L.voix, partis: L.partis, gouvernement: gouvernementEnClair(L), vote };
  });
  return { requis, pour, contre, abstention, adopte: pour >= requis, conciliable: pour < requis && pour + gagnables >= requis, detail };
}

// ---------------------------------------------------------------------------
// Le parcours complet
// ---------------------------------------------------------------------------

/**
 * Parcours d'un paquet de réformes. Ne modifie pas la partie.
 * @param {Array<{id, option}>} reformes réformes soumises au vote
 * @param {string} procedure 'conciliation' : accepter d'avance un compromis si les Länder refusent un impôt
 * @returns {{ coalition, bundestag, bundesrat, revision, rejetees: string[], compromis: string[], adopte: boolean, raison: string|null }}
 */
export function parcoursLoi(e, reformes, procedure = 'vote') {
  const contenu = contenuTexte(reformes, e.pays);
  const def = (r) => trouverReforme(r.id, e.pays);
  const constitutionnelles = reformes.filter((r) => def(r)?.majoriteRenforcee);
  const partagees = reformes.filter((r) => def(r)?.bundesrat && !def(r).majoriteRenforcee);
  const res = {
    coalition: comiteDeCoalition(e, contenu), bundestag: bundestag(e, contenu), bundesrat: null, revision: null,
    rejetees: [], compromis: [], adopte: false, raison: null,
  };
  const ids = (l) => l.map((r) => r.id);
  if (!res.coalition.accord) {
    return { ...res, rejetees: ids(reformes), raison: `${phraseAllies([res.coalition.parti], 'bloque', 'bloquent')} le texte au comité de coalition${res.coalition.sujet ? `, à cause de ce qu'il prévoit sur ${res.coalition.sujet}` : ''}.` };
  }
  const v = res.bundestag;
  if (!v.adopte) return { ...res, rejetees: ids(reformes), raison: `Rejet au Bundestag (${v.pour} pour, ${v.contre} contre).` };

  const raisons = [];
  if (constitutionnelles.length) {
    const requis = Math.ceil(e.politique.sieges * 2 / 3);
    const chambre = bundesrat(e, contenu, REGLES.deuxTiers);
    res.revision = { requis, atteint: v.pour >= requis, bundesrat: chambre };
    if (v.pour < requis) raisons.push(`Majorité des deux tiers non atteinte au Bundestag (${v.pour} voix sur ${requis} nécessaires).`);
    else if (!chambre.adopte) raisons.push(`Majorité des deux tiers non atteinte au Bundesrat (${chambre.pour} voix sur ${chambre.requis} nécessaires).`);
    if (raisons.length) res.rejetees.push(...ids(constitutionnelles));
  }
  if (partagees.length) {
    res.bundesrat = bundesrat(e, contenu, REGLES.majorite);
    if (!res.bundesrat.adopte) {
      if (procedure === 'conciliation' && res.bundesrat.conciliable) res.compromis.push(...ids(partagees));
      else {
        res.rejetees.push(...ids(partagees));
        raisons.push(`Le Bundesrat refuse (${res.bundesrat.pour} voix sur ${res.bundesrat.requis} nécessaires) : cet impôt est partagé avec les Länder.`);
      }
    }
  }
  return { ...res, adopte: !res.rejetees.length, raison: raisons.join(' ') || null };
}

/**
 * Contreparties possibles quand le paquet ne passe pas : les réformes qui, ajoutées au texte,
 * le feraient adopter en entier. Les mieux accueillies par l'opinion d'abord.
 * @returns {Array<{ id, option, nom, opinion }>} trois au plus
 */
export function contreparties(e, reformes, procedure = 'vote') {
  if (!reformes.length || parcoursLoi(e, reformes, procedure).adopte) return [];
  const prises = new Set(reformes.map((r) => r.id));
  const res = [];
  for (const r of reformesDisponibles(e)) {
    if (!r.vote || !r.disponible || r.active || prises.has(r.id)) continue;
    for (const o of r.options) {
      if (!parcoursLoi(e, [...reformes, { id: r.id, option: o.id }], procedure).adopte) continue;
      res.push({ id: r.id, option: o.id, nom: r.nom, opinion: effetOpinionReforme(e, r.id, o.id) });
      break;
    }
  }
  return res.sort((a, b) => b.opinion - a.opinion || a.id.localeCompare(b.id)).slice(0, 3);
}
