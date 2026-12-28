/**
 * Entretien automatique, déclenché chaque heure par l'hébergeur : surveille les erreurs et
 * la place disponible, puis, une fois par jour, supprime ce qui a dépassé sa durée de
 * conservation et relève les revenus. Les durées sont celles de la page Confidentialité.
 */
import { JOUR, decalerJour, jourParis } from './outils.mjs';
import { alerter, DUREE_SIGNALEMENT, noter } from './alertes.mjs';
import { CAPACITE_MO, CONSERVATION } from './sauvegardes.mjs';
import { ECRITURES_PAR_JOUR } from './mesure.mjs';
import { releverAdsense } from './revenus.mjs';

export const CONSERVATION_ERREURS = 90 * JOUR;
/** Vingt-cinq mois. */
export const CONSERVATION_STATISTIQUES = 761;

async function surveiller(env, maintenant) {
  const jour = jourParis(maintenant);
  const [nouvelles, ecritures] = await env.BASE.batch([
    env.BASE.prepare('SELECT message, contexte, version FROM erreurs WHERE resolue_le IS NULL AND premiere_le > ? ORDER BY nombre DESC LIMIT 5').bind(maintenant - 65 * 60_000),
    env.BASE.prepare('SELECT valeur FROM compteurs WHERE jour = ? AND mesure = \'interne\' AND detail = \'ecritures\'').bind(jour),
  ]);
  const options = { maintenant };
  if (nouvelles.results.length) {
    await alerter(env, 'erreurs', `${nouvelles.results.length} nouvelle${nouvelles.results.length > 1 ? 's' : ''} erreur${nouvelles.results.length > 1 ? 's' : ''} dans le jeu`,
      nouvelles.results.map((e) => `• ${e.message} (${e.contexte || 'page'}, version ${e.version || '?'})`).join('\n'), { ...options, repos: JOUR / 4 });
  }
  const occupe = (nouvelles.meta?.size_after ?? 0) / ((Number(env.CAPACITE_MO) || CAPACITE_MO) * 1_000_000);
  if (occupe > 0.75) await alerter(env, 'stockage', 'Base bientôt pleine', `La place réservée aux sauvegardes est occupée à ${Math.round(occupe * 100)} %. Voir « Quand le jeu grandit » dans docs/exploitation.md.`, options);
  if ((ecritures.results[0]?.valeur ?? 0) >= (Number(env.ECRITURES_PAR_JOUR) || ECRITURES_PAR_JOUR)) {
    await alerter(env, 'ecritures', 'Statistiques suspendues jusqu\'à demain', 'Le plafond quotidien d\'écritures est atteint : beaucoup de monde aujourd\'hui, ou un abus. Le jeu et les sauvegardes fonctionnent normalement.', options);
  }
}

async function nettoyerBase(env, maintenant) {
  const jour = jourParis(maintenant);
  const r = await env.BASE.batch([
    env.BASE.prepare('DELETE FROM sauvegardes WHERE utilise_le < ?').bind(maintenant - CONSERVATION),
    env.BASE.prepare('DELETE FROM erreurs WHERE derniere_le < ?').bind(maintenant - CONSERVATION_ERREURS),
    env.BASE.prepare('DELETE FROM compteurs WHERE jour < ?').bind(decalerJour(jour, -CONSERVATION_STATISTIQUES)),
    env.BASE.prepare('DELETE FROM compteurs WHERE mesure = \'interne\' AND jour < ?').bind(decalerJour(jour, -60)),
  ]);
  return { sauvegardes: r[0].meta?.changes ?? 0, erreurs: r[1].meta?.changes ?? 0, statistiques: (r[2].meta?.changes ?? 0) + (r[3].meta?.changes ?? 0) };
}

export async function entretenir(env, maintenant = Date.now()) {
  const problemes = [];
  const essayer = async (nom, action) => { try { return await action(); } catch (e) { console.error(nom, e); problemes.push(`${nom} : ${e.message}`); return null; } };
  await essayer('surveillance', () => surveiller(env, maintenant));
  const dernier = await essayer('mémoire', () => env.BASE.prepare('SELECT modifie_le FROM etat WHERE cle = \'entretien\'').first());
  if (!dernier || maintenant - dernier.modifie_le > 23 * 3_600_000) {
    const supprimees = await essayer('nettoyage', () => nettoyerBase(env, maintenant));
    const jours = await essayer('revenus', () => releverAdsense(env, maintenant));
    if (supprimees) await essayer('mémoire', () => noter(env, 'entretien', JSON.stringify({ supprimees, revenus: jours }), maintenant));
  }
  if (problemes.length) await essayer('alerte', () => alerter(env, 'entretien', 'L\'entretien automatique a échoué', problemes.join('\n'), { maintenant }));
  return problemes;
}

/** État public, sans détail : ce que lit la surveillance extérieure (.github/workflows/surveillance.yml). */
export async function sante(env, maintenant = Date.now()) {
  const avertissements = [];
  try {
    const r = await env.BASE.batch([
      env.BASE.prepare('SELECT modifie_le FROM etat WHERE cle = \'entretien\''),
      env.BASE.prepare('SELECT cle FROM etat WHERE cle LIKE \'alerte:%\' AND cle <> \'alerte:essai\' AND modifie_le > ?').bind(maintenant - DUREE_SIGNALEMENT),
    ]);
    const dernier = r[0].results[0]?.modifie_le;
    if (dernier && maintenant - dernier > 2 * JOUR) avertissements.push('entretien-en-retard');
    avertissements.push(...r[1].results.map((l) => l.cle.replace(':', '-')));
    return { ok: true, version: env.VERSION ?? 'locale', base: 'ok', avertissements };
  } catch (e) {
    console.error('santé', e);
    return { ok: false, version: env.VERSION ?? 'locale', base: 'indisponible', avertissements: ['base-indisponible'] };
  }
}
