/**
 * Bilan du trimestre : la Une du journal, la note du trimestre (une à cinq
 * étoiles), la série de bons trimestres et la stature du joueur. Repris de la
 * version précédente du site ; calculs purs, testables.
 */

/** Indicateurs notés : sens favorable, variation qui compte pour un « point », poids ; `visible` : plus petite variation affichée (« 0,1 » par défaut). */
export const CRITERES = [
  { cle: 'croissanceA', nom: 'la croissance', sens: 1, seuil: 0.1, poids: 1 },
  { cle: 'chomage', nom: 'le chômage', sens: -1, seuil: 0.05, poids: 1.2 },
  { cle: 'deficit', nom: 'le déficit', sens: -1, seuil: 0.1, poids: 1 },
  { cle: 'dette', nom: 'la dette', sens: -1, seuil: 0.5, poids: 0.6 },
  { cle: 'inflation', nom: 'l\'inflation', sens: -1, seuil: 0.1, poids: 0.5 },
  { cle: 'taux10', nom: 'les taux d\'emprunt', sens: -1, seuil: 0.05, poids: 0.6, visible: 0.005 },
  { cle: 'popularite', nom: 'la popularité', sens: 1, seuil: 1, poids: 1.2 },
  { cle: 'cohesion', nom: 'la cohésion sociale', sens: 1, seuil: 1, poids: 0.6 },
];

const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const fini = (x) => typeof x === 'number' && Number.isFinite(x);
const nombreFr = (x, d = 1) => (fini(x) ? x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');

/** Variation de chaque indicateur entre deux instantanés, normalisée et pondérée. */
export function ecartsIndicateurs(avant, apres) {
  return CRITERES.filter((c) => fini(avant?.[c.cle]) && fini(apres?.[c.cle])).map((c) => {
    const delta = apres[c.cle] - avant[c.cle];
    const normalise = (c.sens * delta) / c.seuil;
    return { ...c, delta, normalise, points: c.poids * borne(normalise, -2, 2), bouge: Math.abs(delta) >= (c.visible ?? 0.05) };
  });
}

/** Points des résultats du tour : budget, censure, notation, succès, mouvements sociaux. */
export function pointsResultats(r = {}) {
  let p = 0;
  // Un budget passé en force (49.3, ordonnances) vaut moins qu'un budget voté
  if (r.budget) p += !r.budget.adopte ? -2 : r.budget.pour > r.budget.contre ? 1 : 0.3;
  if (r.budget?.censure?.adoptee) p -= 3;
  for (const n of r.notation ?? []) p += n.action === 'degradation' ? -1.5 : n.action === 'relevement' ? 1.5 : 0;
  p += Math.min(2, (r.succes ?? []).length);
  p -= Math.min(2, (r.alertes ?? []).filter((a) => a.type === 'mobilisation').length);
  return p;
}

/** Nombre d'étoiles (1 à 5) pour un total de points. */
export function etoiles(points) {
  if (!fini(points)) return 3;
  return points >= 5 ? 5 : points >= 2 ? 4 : points >= -1 ? 3 : points >= -4 ? 2 : 1;
}

/** Libellé de la note : « contrasté » quand de vrais succès et de vrais revers se compensent. */
export function libelleNote(n, periode = 'trimestre', contraste = false) {
  const P = periode.charAt(0).toUpperCase() + periode.slice(1);
  return { 5: `${P} historique`, 4: `Très bon ${periode}`, 3: contraste ? `${P} contrasté` : `${P} honorable`, 2: `${P} difficile`, 1: `${P} noir` }[n];
}

/** Scrutins qui décident de qui gouverne : les perdre pèse plus que perdre une élection locale. */
const SCRUTINS_NATIONAUX = new Set(['presidentielle', 'legislatives', 'mi_mandat', 'referendum']);

/**
 * Note du tour : étoiles, libellé, point fort et point faible.
 * @param {string[]} scrutinsPerdus  genres des élections perdues pendant le tour
 */
export function noteTrimestre(avant, apres, resultats, periode = 'trimestre', scrutinsPerdus = []) {
  const ecarts = ecartsIndicateurs(avant, apres);
  const nationaux = scrutinsPerdus.filter((g) => SCRUTINS_NATIONAUX.has(g)).length;
  const points = ecarts.reduce((s, x) => s + x.points, 0) + pointsResultats(resultats) - 2 * nationaux - (scrutinsPerdus.length - nationaux);
  // Point fort et point faible : seulement des chiffres dont la variation se voit à l'écran
  const tries = ecarts.filter((x) => x.bouge).sort((a, b) => b.points - a.points);
  // Un gouvernement renversé, une note dégradée ou un scrutin national perdu : le tour ne peut pas être « très bon »
  const revers = !!resultats?.budget?.censure?.adoptee || (resultats?.notation ?? []).some((x) => x.action === 'degradation') || nationaux > 0;
  const n = Math.min(revers ? 3 : scrutinsPerdus.length ? 4 : 5, etoiles(points));
  const gains = ecarts.reduce((t, x) => t + Math.max(0, x.points), 0);
  const pertes = ecarts.reduce((t, x) => t + Math.max(0, -x.points), 0);
  return { points, etoiles: n, revers, libelle: libelleNote(n, periode, revers || (gains >= 2 && pertes >= 2)), meilleur: tries[0]?.points > 0.3 ? tries[0] : null, pire: tries.at(-1)?.points < -0.3 ? tries.at(-1) : null };
}

/** Série de trimestres réussis d'affilée (au moins trois étoiles, sur les seuls indicateurs). */
export function serieBonsTrimestres(historique, etoilesDuTour) {
  if (etoilesDuTour < 3) return 0;
  let serie = 1;
  for (let k = historique.length - 2; k >= 1 && etoiles(ecartsIndicateurs(historique[k - 1], historique[k]).reduce((s, x) => s + x.points, 0)) >= 3; k--) serie += 1;
  return serie;
}

/** Titres de stature, selon les étoiles cumulées. */
export const STATURES = [
  { seuil: 0, titre: 'Espoir politique' },
  { seuil: 10, titre: 'Gestionnaire' },
  { seuil: 25, titre: 'Stratège' },
  { seuil: 45, titre: 'Réformiste' },
  { seuil: 75, titre: 'Visionnaire' },
  { seuil: 120, titre: 'Figure historique' },
];

/** Stature : étoiles cumulées sur toute la partie, titre, prochain titre, progression. */
export function stature(historique, bonus = 0) {
  let total = 0;
  for (let k = 1; k < historique.length; k++) total += etoiles(ecartsIndicateurs(historique[k - 1], historique[k]).reduce((s, x) => s + x.points, 0));
  total += bonus;
  const rang = STATURES.filter((s) => s.seuil <= total).length - 1;
  const suivant = STATURES[rang + 1] ?? null;
  const seuil = STATURES[rang].seuil;
  return { total, rang, titre: STATURES[rang].titre, suivant: suivant?.titre ?? null, reste: suivant ? suivant.seuil - total : 0, progression: suivant ? (total - seuil) / (suivant.seuil - seuil) : 1 };
}

/** Titre de presse pour un indicateur qui a beaucoup bougé. */
export function titreIndicateur(ecart, apres) {
  const v = apres[ecart.cle];
  const hausse = ecart.delta > 0;
  switch (ecart.cle) {
    case 'chomage': return hausse ? `Le chômage grimpe à ${nombreFr(v)} %` : `Le chômage recule à ${nombreFr(v)} %`;
    case 'croissanceA': return hausse ? `La croissance accélère : ${nombreFr(v)} % sur un an` : `La croissance ralentit à ${nombreFr(v)} % sur un an`;
    case 'deficit': return hausse ? `Le déficit dérape à ${nombreFr(v)} % du PIB` : `Le déficit se réduit à ${nombreFr(v)} % du PIB`;
    case 'dette': return hausse ? `La dette atteint ${nombreFr(v, 0)} % du PIB` : `La dette reflue à ${nombreFr(v, 0)} % du PIB`;
    case 'taux10': return hausse ? `Les marchés s'inquiètent : taux à 10 ans à ${nombreFr(v, 2)} %` : `Détente sur les marchés : taux à 10 ans à ${nombreFr(v, 2)} %`;
    case 'popularite': return hausse ? `Votre popularité remonte à ${nombreFr(v, 0)} %` : `Votre popularité chute à ${nombreFr(v, 0)} %`;
    case 'inflation': return hausse ? `L'inflation repart : ${nombreFr(v)} %` : `L'inflation reflue à ${nombreFr(v)} %`;
    case 'cohesion': return hausse ? 'Le climat social s\'apaise' : 'Le pays se crispe';
    default: return null;
  }
}

/** La Une du trimestre : titre et sous-titre, du plus marquant au moins marquant. */
export function uneDuTrimestre(avant, apres, resultats = {}, partie = {}) {
  const titres = [];
  if (partie.termine && partie.issue?.texte) titres.push(partie.issue.type === 'defaite' ? 'Coup de tonnerre : la partie s\'arrête' : 'Fin de mandat : l\'heure du bilan');
  if (resultats.budget?.censure?.adoptee) titres.push('Le gouvernement renversé par une motion de censure');
  if (resultats.budget) titres.push(resultats.budget.adopte ? (resultats.budget.procedure === '49.3' ? 'Le budget adopté grâce au 49.3' : 'Le budget adopté par le Parlement') : 'Coup dur : le budget rejeté');
  const pays = { france: 'de la France', allemagne: 'de l\'Allemagne', etatsUnis: 'des États-Unis' }[partie.pays] ?? 'du pays';
  for (const n of resultats.notation ?? []) {
    if (n.action === 'degradation') titres.push(`${n.nom ?? 'Une agence'} dégrade la note ${pays}`);
    else if (n.action === 'relevement') titres.push(`${n.nom ?? 'Une agence'} relève la note ${pays}`);
  }
  for (const s of resultats.succes ?? []) titres.push(`Exploit : ${s.nom}`);
  const marquants = ecartsIndicateurs(avant, apres).filter((x) => Math.abs(x.normalise) >= 1).sort((a, b) => Math.abs(b.normalise) * b.poids - Math.abs(a.normalise) * a.poids);
  for (const x of marquants) { const t = titreIndicateur(x, apres); if (t) titres.push(t); }
  if (!titres.length) titres.push(partie.rythme === 'semestre' ? 'Six mois sans secousse' : 'Un trimestre sans secousse');
  return { titre: titres[0], sousTitre: titres[1] ?? null };
}
