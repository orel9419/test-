/**
 * Succès à débloquer pendant la partie : de petites victoires qui jalonnent le
 * mandat et récompensent les bonnes pratiques (budget adopté sans passage en
 * force, dette stabilisée, réforme menée à bien, grands événements réussis...).
 * `pays` : les succès liés à une institution ou à un territoire n'existent que là.
 */
import { bilanParole } from './parole.js';
import { bilanTerritoires } from './bilanTerritoires.js';

export const SUCCES = [
  { id: 'premier_budget', nom: 'Premier budget', description: 'Faire adopter un budget.', icone: '📜', test: (e) => e.politique.budgetsAdoptes.length > 0 },
  { id: 'sans_493', nom: 'Sans passage en force', description: 'Faire adopter un budget par un vote, sans passage en force ni administration fermée.', icone: '🗳️', test: (e) => e.resultatsTour?.budget?.adopte && e.resultatsTour.budget.procedure !== '49.3' && !e.politique.shutdown },
  { id: 'deficit_3', nom: 'Sous les 3 %', description: 'Ramener le déficit public sous 3 % du PIB.', icone: '📉', test: (e) => e.finances.deficitRatio < 3 },
  { id: 'dette_baisse', nom: 'La dette recule', description: 'Faire baisser le ratio de dette quatre trimestres de suite.', icone: '🏦', test: (e) => { const h = e.historique.slice(-5).map((x) => x.dette); return h.length === 5 && h.every((v, i) => i === 0 || v < h[i - 1]); } },
  { id: 'marches_calmes', nom: 'Confiance des marchés', description: 'Ramener l\'écart de taux sous 50 points de base.', icone: '📈', test: (e) => e.finances.spread < 50 && e.historique[0].spread >= 50 },
  { id: 'chomage', nom: 'Le chômage recule', description: 'Faire baisser le chômage d\'un demi-point depuis le départ.', icone: '👷', test: (e) => e.macro.chomage <= e.historique[0].chomage - 0.5 },
  { id: 'popularite', nom: 'Retour en grâce', description: 'Gagner dix points de popularité depuis le départ.', icone: '❤️', test: (e) => e.social.popularite >= e.historique[0].popularite + 10 },
  { id: 'reforme_retraites', nom: 'Réforme des retraites', description: 'Faire adopter une réforme des retraites.', icone: '👵', test: (e) => e.reformes.actives.some((r) => ['retraites_age', 'retraites_indexation', 'rente_alter', 'social_security', 'capi_mixte', 'retraite_mixte_68'].includes(r.id)) },
  { id: 'referendum', pays: ['france'], nom: 'Le peuple a tranché', description: 'Gagner un référendum.', icone: '✅', test: (e) => (e.elections?.historique ?? []).some((x) => x.type === 'referendum' && x.victoireCamp) },
  { id: 'election', nom: 'Victoire électorale', description: 'Remporter une élection nationale.', icone: '🏆', test: (e) => (e.elections?.historique ?? []).some((x) => ['legislatives', 'presidentielle'].includes(x.type) && x.victoireCamp) || e.politique.dernierScrutin?.victoire === true || e.politique.presidentielle?.resultat >= 50 },
  { id: 'jeux', nom: 'Des Jeux réussis', description: 'Organiser des Jeux olympiques réussis.', icone: '🥇', test: (e) => e.grandsEvenements?.la28?.reussite === true || e.grandsEvenements?.jo2030?.reussite === true },
  { id: 'souverainete', nom: 'État stratège', description: 'Gagner dix points de souveraineté économique.', icone: '🛡️', test: (e) => e.entreprises && e.entreprises.souverainete >= e.entreprises.souverainete0 + 10 },
  { id: 'climat_affaires', nom: 'Terre d\'investissement', description: 'Porter le climat des affaires à 105 (100 = moyenne).', icone: '🏭', test: (e) => (e.entreprises?.climatAffaires ?? 0) >= 105 },
  { id: 'paix_sociale', nom: 'Paix sociale', description: 'Huit trimestres sans mouvement social.', icone: '🕊️', test: (e) => e.tour >= 7 && !e.journal.some((j) => j.type === 'social' && j.tour > e.tour - 8) },
  { id: 'influence', nom: 'Puissance d\'influence', description: 'Gagner dix points d\'influence internationale.', icone: '🌍', test: (e) => e.international.influence >= e.international.influenceInitiale + 10 },
  { id: 'parole', nom: 'Parole tenue', description: 'Tenir en entier trois promesses signées dans la feuille de route.', icone: '🤝', test: (e) => bilanParole(e).tenues >= 3 },
  { id: 'tour_de_france', pays: ['france'], nom: 'Tour de France', description: 'Se déplacer dans les dix-huit régions, outre-mer compris.', icone: '🚲', test: (e) => { const b = bilanTerritoires(e); return b.regions >= b.total; } },
  { id: 'parole_locale', pays: ['france'], nom: 'Retour sur place', description: 'Tenir trois engagements pris dans les régions.', icone: '🗺️', test: (e) => bilanTerritoires(e).tenues >= 3 },
  { id: 'emissions', nom: 'Cap climatique', description: 'Réduire les émissions de 5 % depuis le départ.', icone: '🌱', test: (e) => e.climat.emissions <= 0.95 * e.climat.emissions0 },
];

/** Succès accessibles dans un pays. */
export const succesDuPays = (pays) => SUCCES.filter((s) => !s.pays || s.pays.includes(pays));

/** Vérifie les succès en fin de tour ; renvoie ceux qui viennent d'être débloqués. */
export function majSucces(e) {
  e.succes ??= [];
  const deja = new Set(e.succes.map((s) => s.id));
  const nouveaux = [];
  for (const s of succesDuPays(e.pays)) {
    if (deja.has(s.id)) continue;
    let ok = false;
    try { ok = s.test(e); } catch { ok = false; }
    if (ok) {
      const entree = { id: s.id, nom: s.nom, description: s.description, icone: s.icone, tour: e.tour };
      e.succes.push(entree);
      nouveaux.push(entree);
    }
  }
  return nouveaux;
}
