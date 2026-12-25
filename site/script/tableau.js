/** Mise en forme des données du tableau de bord : calculs purs, testés à part de l'affichage. */

const somme = (lignes, f = () => true) => lignes.filter(f).reduce((n, l) => n + l.valeur, 0);

/** Tous les jours de la période, même ceux où rien n'a été compté. */
export function joursDe({ debut, fin }) {
  const jours = [];
  for (let t = Date.parse(`${debut}T12:00:00Z`); t <= Date.parse(`${fin}T12:00:00Z`); t += 86_400_000) jours.push(new Date(t).toISOString().slice(0, 10));
  return jours;
}

const NOMS = {
  source: { direct: 'Accès direct (ou inconnu)', google: 'Google', bing: 'Bing', qwant: 'Qwant', ecosia: 'Ecosia', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo', brave: 'Brave', x: 'X (Twitter)', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', twitch: 'Twitch', reddit: 'Reddit', linkedin: 'LinkedIn', bluesky: 'Bluesky', mastodon: 'Mastodon', whatsapp: 'WhatsApp', telegram: 'Telegram', discord: 'Discord', assistant: 'Assistants (ChatGPT, Claude…)' },
  page: { accueil: 'Accueil', jouer: 'Jeu', guides: 'Guides', reformes: 'Réformes', 'candidats-2027': 'Candidats 2027', nouveautes: 'Nouveautés', enseignants: 'Enseignants', presse: 'Presse', premium: 'Version sans publicité', informations: 'Pages légales et contact' },
  appareil: { telephone: 'Téléphone', tablette: 'Tablette', ordinateur: 'Ordinateur' },
  navigateur: { chrome: 'Chrome', safari: 'Safari', firefox: 'Firefox', edge: 'Edge', samsung: 'Samsung Internet', opera: 'Opera', autre: 'Autre' },
  formule: { classique: 'Partie complète', express: 'Mode Express', defi: 'Défi du jour' },
  'pays-joue': { france: 'France', allemagne: 'Allemagne', etatsUnis: 'États-Unis' },
  difficulte: { facile: 'Facile', intermediaire: 'Intermédiaire', expert: 'Expert' },
  partage: { jeu: 'Le jeu ou une page', resultat: 'Un résultat', defi: 'Le défi du jour', image: 'Une image' },
};

let paysEnClair;
export function nomDe(mesure, detail) {
  if (mesure === 'pays') {
    if (detail === 'XX') return 'Inconnu';
    try { paysEnClair ??= new Intl.DisplayNames(['fr'], { type: 'region' }); return paysEnClair.of(detail) ?? detail; } catch { return detail; }
  }
  if (mesure === 'site') return detail === 'autres' ? 'Autres sites' : detail;
  if (mesure === 'campagne') return detail === 'autres' ? 'Autres campagnes' : `Campagne «\u00a0${detail}\u00a0»`;
  return NOMS[mesure]?.[detail] ?? detail;
}

/** Lignes d'un classement, de la plus grande à la plus petite ; au-delà de `max`, le reste est regroupé. */
export function classement(details, mesures, max = 8) {
  const lignes = details.filter((l) => mesures.includes(l.mesure)).map((l) => ({ nom: nomDe(l.mesure, l.detail), valeur: l.valeur })).sort((a, b) => b.valeur - a.valeur);
  if (lignes.length <= max) return lignes;
  const reste = lignes.slice(max - 1);
  return [...lignes.slice(0, max - 1), { nom: `${reste.length} autres`, valeur: somme(reste), reste: true }];
}

/** Lignes d'une progression : ordre fixe, part calculée sur la première étape. */
function progression(details, etapes) {
  const lignes = etapes.map(([mesure, detail, nom]) => ({ nom, valeur: somme(details, (l) => l.mesure === mesure && l.detail === detail) }));
  const base = lignes[0].valeur;
  return lignes.map((l) => ({ ...l, part: base ? l.valeur / base : null }));
}

export function preparer(d) {
  const jours = joursDe(d.periode);
  const parJour = (mesure, detail) => {
    const m = new Map();
    for (const l of d.series) if (l.mesure === mesure && (detail === undefined || l.detail === detail)) m.set(l.jour, (m.get(l.jour) ?? 0) + l.valeur);
    return jours.map((j) => m.get(j) ?? 0);
  };
  const total = (mesure, detail) => somme(d.details, (l) => l.mesure === mesure && (detail === undefined || l.detail === detail));
  const avant = (mesure, detail) => somme(d.avant, (l) => l.mesure === mesure && (detail === undefined || l.detail === detail));
  const revenu = (source) => d.revenus.filter((l) => !source || l.source === source).reduce((n, l) => n + l.centimes, 0);
  const visites = total('visite');
  const chiffres = [
    { id: 'visiteurs', nom: 'Visiteurs', valeur: total('visiteur', 'jour'), avant: avant('visiteur', 'jour'), aide: 'Appareils différents vus chaque jour, additionnés. Un joueur qui revient trois jours compte trois fois.' },
    { id: 'nouveaux', nom: 'Nouveaux visiteurs', valeur: total('visiteur', 'nouveau'), avant: avant('visiteur', 'nouveau'), aide: 'Appareils vus pour la première fois.' },
    { id: 'parties', nom: 'Parties commencées', valeur: total('partie', 'commencee'), avant: avant('partie', 'commencee'), aide: 'Toutes formules : complète, Express, défi du jour.' },
    { id: 'revenus', nom: 'Revenus', valeur: revenu() / 100, avant: d.revenusAvant.reduce((n, l) => n + l.centimes, 0) / 100, monnaie: true, aide: visites && revenu() ? `Soit ${(revenu() / 100 / visites * 1000).toFixed(2).replace('.', ',')} € pour 1 000 visites.` : 'Publicité et version sans publicité. Rien tant que la monétisation n\'est pas activée.' },
  ];
  const revenusParJour = (source) => { const m = new Map(d.revenus.filter((l) => l.source === source).map((l) => [l.jour, l.centimes / 100])); return jours.map((j) => m.get(j) ?? 0); };
  return {
    jours, chiffres,
    visiteurs: parJour('visiteur', 'jour'),
    parties: parJour('partie', 'commencee'),
    revenus: revenu() || d.revenusAvant.length ? { publicite: revenusParJour('publicite'), premium: revenusParJour('premium') } : null,
    provenance: classement(d.details, ['source', 'site', 'campagne'], 10),
    pages: classement(d.details, ['page'], 10),
    pays: classement(d.details, ['pays'], 8),
    appareils: classement(d.details, ['appareil']),
    navigateurs: classement(d.details, ['navigateur'], 7),
    formules: classement(d.details, ['formule']),
    difficultes: classement(d.details, ['difficulte']),
    parcours: progression(d.details, [['visite', 'jouer', 'Arrivée sur le jeu'], ['formule', 'classique', 'Partie complète commencée'], ...[1, 3, 5, 10, 20, 30, 40].map((n) => ['avancee', String(n), n === 1 ? '1er tour joué' : `${n} tours joués`]), ['partie', 'terminee', 'Partie menée à son terme']]),
    durees: progression(d.details, [['duree', '1', '1 minute'], ['duree', '5', '5 minutes'], ['duree', '15', '15 minutes'], ['duree', '30', '30 minutes'], ['duree', '60', '1 heure']]),
  };
}

/** Points à surveiller, du plus grave au plus léger. Liste vide : tout va bien. */
export function pointsAVoir(d, maintenant = Date.now()) {
  const points = [];
  const ouvertes = d.erreurs.filter((e) => !e.resolue_le);
  const occupe = d.technique.base.octets / d.technique.base.capacite;
  const entretien = d.etat.entretien?.le;
  const copie = d.etat['copie-de-secours']?.le;
  if (occupe > 0.9) points.push({ niveau: 'critique', texte: `La base est pleine à ${Math.round(occupe * 100)} % : les nouvelles sauvegardes seront bientôt refusées.` });
  else if (occupe > 0.7) points.push({ niveau: 'attention', texte: `La base est remplie à ${Math.round(occupe * 100)} %.` });
  if (ouvertes.length) points.push({ niveau: ouvertes.some((e) => e.nombre >= 20) ? 'critique' : 'attention', texte: `${ouvertes.length} erreur${ouvertes.length > 1 ? 's' : ''} à examiner, dont la plus fréquente est survenue ${Math.max(...ouvertes.map((e) => e.nombre))} fois.` });
  if (d.technique.ecritures.nombre >= d.technique.ecritures.plafond) points.push({ niveau: 'attention', texte: 'Le plafond de statistiques du jour est atteint : elles reprendront à minuit. Le jeu fonctionne normalement.' });
  if (entretien && maintenant - entretien > 2 * 86_400_000) points.push({ niveau: 'attention', texte: 'L\'entretien automatique n\'est pas passé depuis plus de deux jours.' });
  if (copie && maintenant - copie > 9 * 86_400_000) points.push({ niveau: 'attention', texte: 'La dernière copie de secours complète a plus de neuf jours.' });
  return points;
}

/** Graduations rondes pour un axe qui part de zéro : au plus cinq. */
export function graduations(max) {
  if (!(max > 0)) return [0, 1];
  const brut = max / 4;
  const p = 10 ** Math.floor(Math.log10(brut));
  const pas = Math.max([1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= brut), Number.isInteger(max) ? 1 : 0);
  const n = Math.ceil(max / pas - 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => Math.round(i * pas * 1000) / 1000);
}
