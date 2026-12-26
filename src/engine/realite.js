/**
 * « Et dans la réalité ? » : met en regard la partie et l'actualité, puis la partie et les prévisions officielles.
 * Fonctions pures, sans effet sur la simulation.
 */
import { FAITS_REELS, PREVISIONS_REELLES } from '../data/realite.js';

const lireTrimestre = (nom) => { const m = /^T(\d) (\d{4})$/.exec(nom ?? ''); return m ? { t: Number(m[1]), annee: Number(m[2]) } : null; };
const moyenne = (l) => l.reduce((s, x) => s + x, 0) / l.length;

/** Ce que le joueur a obtenu sur le même sujet, en une phrase courte (null si rien à comparer). */
function dansLaPartie(cle, apres) {
  if (cle === 'budget') {
    const b = apres.resultatsTour?.budget;
    if (!b) return null;
    if (apres.pays === 'etatsUnis') {
      if (!b.adopte) return 'Dans votre partie, le Congrès a dit non : c\'est le shutdown.';
      return `Dans votre partie, ${/cr$/.test(b.procedure) ? 'une loi provisoire est passée elle aussi' : 'vos crédits ont été votés pour l\'année entière'} : ${b.pour} voix contre ${b.contre}${b.senat ? ` à la Chambre, ${b.senat} sénateurs` : ''}.`;
    }
    if (apres.pays === 'allemagne' && !b.adopte) return 'Dans votre partie, le Bundestag l\'a rejeté : le pays vit sur les crédits de l\'année passée.';
    if (b.censure?.adoptee) return 'Dans votre partie, la censure a emporté le gouvernement et le budget.';
    if (!b.adopte) return 'Dans votre partie, le budget a été rejeté : la loi spéciale prend le relais.';
    if (b.censure || b.procedure === '49.3') return 'Dans votre partie, il est passé par le 49.3, comme dans la réalité.';
    return `Dans votre partie, il a été voté : ${b.pour} voix pour, ${b.contre} contre.`;
  }
  const taux = { bce: apres.monde?.tauxBCE, fed: apres.monde?.tauxFed }[cle];
  if (Number.isFinite(taux)) return `Dans votre partie, ${cle === 'fed' ? 'le milieu de la fourchette' : 'le taux'} est à ${taux.toFixed(2).replace('.', ',')} %.`;
  if (cle === 'g20') {
    const choix = apres.evenements?.historique?.find((h) => /^g20_/.test(h.id))?.texteChoix;
    return choix ? `Dans votre partie, vous aviez choisi : « ${choix} ».` : null;
  }
  return null;
}

/** Faits réels de la période qui vient d'être jouée, avec le résultat du joueur. */
export function faitsReels(avant, apres) {
  const connus = FAITS_REELS[apres.pays];
  if (!connus) return [];
  const joues = apres.historique.slice(avant.historique.length).map((h) => h.trimestre);
  return joues.flatMap((q) => connus[q] ?? []).map((f) => ({ ...f, vous: dansLaPartie(f.cle, apres) }));
}

/** Croissance moyenne d'une année (volume moyen de l'année rapporté à celui de la précédente), en %. */
export function croissanceAnnuelleMoyenne(e, annee) {
  const connus = PREVISIONS_REELLES[e.pays]?.trimestresConnus;
  const niveaux = {};
  let n = 100;
  connus?.valeurs.forEach((g, i) => { n *= 1 + g / 100; niveaux[`${connus.annee}-${i + 1}`] = n; });
  for (const h of e.historique) {
    const q = lireTrimestre(h.trimestre);
    if (!q || niveaux[`${q.annee}-${q.t}`]) continue;
    n *= 1 + h.croissanceT / 100;
    niveaux[`${q.annee}-${q.t}`] = n;
  }
  const an = (a) => [1, 2, 3, 4].map((t) => niveaux[`${a}-${t}`]);
  const [cette, prec] = [an(annee), an(annee - 1)];
  return [...cette, ...prec].every(Number.isFinite) ? (moyenne(cette) / moyenne(prec) - 1) * 100 : null;
}

/** À la fin d'une année prévue par les instituts : prévision et résultat du joueur, indicateur par indicateur. */
export function faceAuxPrevisions(avant, apres) {
  const p = PREVISIONS_REELLES[apres.pays];
  const fin = apres.historique.at(-1);
  const q = lireTrimestre(fin?.trimestre);
  if (!p || !q || q.t !== 4 || !p.annees[q.annee] || apres.historique.length === avant.historique.length) return null;
  const prevu = p.annees[q.annee];
  const annee = apres.historique.filter((h) => lireTrimestre(h.trimestre)?.annee === q.annee);
  const obtenu = p.finAnnee
    ? { croissance: fin.croissanceA, chomage: fin.chomage }
    : { croissance: croissanceAnnuelleMoyenne(apres, q.annee), chomage: moyenne(annee.map((h) => h.chomage)), deficit: fin.deficit };
  const NOMS = { croissance: [p.finAnnee ? 'Croissance sur un an (T4)' : 'Croissance', true], chomage: ['Chômage', false], deficit: ['Déficit (% du PIB)', false] };
  const lignes = Object.entries(prevu).filter(([k]) => Number.isFinite(obtenu[k])).map(([k, v]) => {
    const [nom, plusEstMieux] = NOMS[k];
    const ecart = obtenu[k] - v;
    return { cle: k, nom, prevu: v, obtenu: obtenu[k], ecart, mieux: Math.abs(ecart) < 0.05 ? null : (ecart > 0) === plusEstMieux };
  });
  return lignes.length ? { annee: q.annee, institut: p.institut, date: p.date, source: p.source, lignes } : null;
}
