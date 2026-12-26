/**
 * « Pour commencer » : trois réformes suggérées au joueur selon la situation,
 * pour répondre à la question d'un nouveau venu devant 150 réformes : par où
 * commencer ? Les suggestions ne sont pas des recommandations politiques :
 * elles montrent trois pistes contrastées (une mesure populaire qui peut
 * passer, une qui améliore les comptes, une adaptée à l'urgence du moment),
 * chacune avec la raison du choix. Calcul léger (pas de simulation).
 */
import { reformesDisponibles, effetOpinionReforme, trouverReforme } from './reformes.js';
import { voieProbable, voterTexte } from './politique.js';
import { parcoursLoi } from './loiAllemande.js';
import { programmeCamp, campDe, CAMP_DEFAUT } from './camps.js';
import { PARTIS } from '../data/partis.js';

/** Seuil sous lequel une réforme contredit la ligne du parti choisi (produit des axes politiques). */
const CONTRAIRE_A_LA_LIGNE = -0.2;

/** Axes politiques d'une réforme pour une option (axes généraux complétés par ceux de l'option). */
function axes(def, option) {
  return { ...(def?.axes ?? {}), ...(def?.axesParOption?.[option] ?? {}) };
}

/** Cette réforme passerait-elle, présentée seule ? */
function passe(e, r, option) {
  if (!r.vote) return true;
  const texte = [{ id: r.id, option }];
  try {
    if (e.pays === 'etatsUnis') return voieProbable(e, texte[0]).voie !== null;
    if (e.pays === 'allemagne') return parcoursLoi(e, texte).adopte;
    const v = voterTexte(e, texte);
    return r.majoriteRenforcee ? v.pour >= 0.6 * (v.pour + v.contre) : v.adopte;
  } catch { return false; }
}

/** Que faire d'une mesure populaire qui n'a pas de majorité ? */
const SANS_MAJORITE = {
  france: 'à négocier ou à soumettre au référendum',
  etatsUnis: 'à négocier avec l\'autre parti',
  allemagne: 'à proposer avec une contrepartie, pour convaincre vos alliés ou les Länder',
};

/**
 * @param {object} e état de la partie
 * @returns {Array<{ id, option, raison, opinion, votable }>} au plus trois suggestions, d'id distincts
 */
export function suggestionsReformes(e) {
  // Camp choisi (France, hors situation réelle) : seules les pistes compatibles avec la ligne du parti,
  // sans les paquets estampillés par un autre parti (le budget LFI pour un gouvernement RN, par exemple)
  const camp = e.pays === 'france' ? campDe(e) : null;
  const ligne = camp && camp.id !== CAMP_DEFAUT ? PARTIS.france.find((p) => p.id === camp.id)?.axes ?? null : null;
  const affinite = (a) => Object.entries(a).reduce((s, [k, v]) => s + (ligne?.[k] ?? 0) * v, 0);
  const candidates = [];
  for (const r of reformesDisponibles(e)) {
    if (!r.disponible || r.active) continue;
    if (ligne && r.id.startsWith('lfi_') && camp.id !== 'LFI') continue;
    const def = trouverReforme(r.id, e.pays);
    const option = (e.pays === 'france' ? null : r.options.find((o) => passe(e, r, o.id))?.id) ?? r.options[0].id;
    if (ligne && affinite(axes(def, option)) < CONTRAIRE_A_LA_LIGNE) continue;
    let opinion = 0;
    try { opinion = effetOpinionReforme(e, r.id, option); } catch { opinion = 0; }
    candidates.push({ id: r.id, option, nom: r.nom, categorie: r.categorie, opinion, votable: passe(e, r, option), axes: axes(def, option) });
  }
  const pris = new Set();
  const res = [];
  const retenir = (c, raison) => { if (c && !pris.has(c.id)) { pris.add(c.id); res.push({ id: c.id, option: c.option, raison, opinion: c.opinion, votable: c.votable }); } };
  const meilleur = (liste, cle) => liste.slice().sort((a, b) => cle(b) - cle(a))[0];
  const votables = candidates.filter((c) => c.votable);

  // 1. Une mesure populaire qui peut passer
  retenir(meilleur(votables.filter((c) => c.opinion >= 1), (c) => c.opinion), ligne ? `Populaire, conforme à la ligne de votre camp (${camp.court}), et une majorité se dégage : un bon premier texte.` : 'Populaire, et une majorité se dégage : un bon premier texte.');

  // 2. Une mesure qui améliore les comptes publics, sans être trop impopulaire
  const rigueur = votables.filter((c) => !pris.has(c.id) && (c.axes.rigueur ?? 0) >= 0.3 && c.opinion > -3);
  const dette = e.finances?.detteRatio;
  const deficit = e.finances?.deficitRatio;
  retenir(meilleur(rigueur, (c) => (c.axes.rigueur ?? 0) * 2 + c.opinion / 5), `Réduit le déficit sans soulever le pays${Number.isFinite(dette) ? ` : la dette est à ${Math.round(dette)} % du PIB${Number.isFinite(deficit) ? `, le déficit à ${deficit.toFixed(1).replace('.', ',')} %` : ''}` : ''}.`);

  // 3. Selon l'urgence du moment
  const f = e.finances, soc = e.social;
  if (f.spread > 120 || f.crise) {
    const regles = votables.filter((c) => !pris.has(c.id) && (['regles', 'dette'].includes(c.categorie) || (c.axes.rigueur ?? 0) >= 0.6));
    retenir(meilleur(regles, (c) => (c.axes.rigueur ?? 0) + c.opinion / 10), `Les marchés s'inquiètent (écart de taux ${Math.round(f.spread)} pb) : une règle budgétaire crédible les rassure.`);
  } else if (Math.max(0, ...Object.values(soc?.groupes ?? {}).map((g) => g.risque ?? 0)) > 35) { // risque par groupe, sur 100
    const apaiser = votables.filter((c) => !pris.has(c.id) && (c.axes.social ?? 0) >= 0.3 && c.opinion > 0);
    retenir(meilleur(apaiser, (c) => c.opinion), `Le climat social se tend (risque de ${Math.round(Math.max(...Object.values(soc.groupes).map((g) => g.risque ?? 0)))} sur 100 dans le groupe le plus mécontent) : une mesure sociale désamorce la colère.`);
  } else if ((e.macro?.chomage ?? 0) > 7.5) {
    const emploi = votables.filter((c) => !pris.has(c.id) && ((c.axes.travail ?? 0) >= 0.5 || (c.axes.marche ?? 0) >= 0.5) && c.opinion > -4);
    retenir(meilleur(emploi, (c) => (c.axes.travail ?? 0) + (c.axes.marche ?? 0) + c.opinion / 10), `Le chômage est à ${e.macro.chomage.toFixed(1).replace('.', ',')} % : une réforme du travail ou de la concurrence crée des emplois à terme.`);
  }
  // Compléments si une piste manque : les mesures les plus populaires restantes (votables d'abord)
  for (const c of candidates.slice().sort((a, b) => (b.votable - a.votable) || (b.opinion - a.opinion))) {
    if (res.length >= 3) break;
    retenir(c, c.votable ? 'Bien accueillie par l\'opinion.' : `Bien accueillie par l'opinion, mais sans majorité acquise : ${SANS_MAJORITE[e.pays]}.`);
  }
  return res.slice(0, 3);
}

/**
 * Engagement de votre camp (France) : la mesure du programme de référence de
 * votre parti la plus facile à faire passer (une majorité d'abord, puis
 * l'accueil de l'opinion), parmi celles qui ne sont pas encore en vigueur.
 * @returns {{ id, option, raison, opinion, votable, texte, programme }|null}
 */
export function suggestionProgramme(e) {
  if (e.pays !== 'france') return null;
  const eng = e.politique?.engagements;
  const prog = programmeCamp(e);
  if (!eng?.mesures?.length || !prog) return null;
  const dispo = reformesDisponibles(e);
  const candidates = [];
  for (const m of eng.mesures) {
    const r = dispo.find((d) => d.id === m.reforme);
    if (!r || !r.disponible || r.active === m.option) continue;
    let opinion = 0;
    try { opinion = effetOpinionReforme(e, r.id, m.option); } catch { opinion = 0; }
    const votable = passe(e, r, m.option);
    const texte = prog.mesures.find((x) => x.reforme === m.reforme && x.option === m.option)?.texte ?? r.nom;
    candidates.push({ id: r.id, option: m.option, opinion, votable, texte });
  }
  const c = candidates.sort((a, b) => (b.votable - a.votable) || (b.opinion - a.opinion) || a.id.localeCompare(b.id))[0];
  if (!c) return null;
  const camp = campDe(e);
  const raison = `Engagement de votre camp (${camp?.court ?? 'votre parti'}, programme de ${prog.nom}) : ${c.texte}. ${c.votable ? 'Une majorité se dégage.' : 'Sans majorité acquise : à négocier, ou à soumettre au référendum.'}`;
  return { ...c, raison, programme: prog.id };
}
