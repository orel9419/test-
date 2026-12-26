/**
 * Calendrier. Le moteur avance trimestre par trimestre ; un tour de jeu
 * dure un semestre (deux trimestres simulés), sauf dans les parties
 * sauvegardées avant le passage aux semestres (un tour = un trimestre).
 *
 * Rythme semestriel : les tours suivent les semestres civils (janvier-juin,
 * juillet-décembre). Une partie qui commence au quatrième trimestre 2026
 * joue d'abord la fin de l'année 2026 (un seul trimestre : le vote du budget
 * 2027), puis chaque tour couvre six mois.
 */

/** Rythme d'une partie : 'semestre' (nouvelles parties) ou 'trimestre' (parties anciennes). */
export function rythmePartie(e) {
  return e?.rythme === 'semestre' ? 'semestre' : 'trimestre';
}

/** Nombre de trimestres simulés par le tour qui commence au trimestre q. */
export function trimestresDuTour(q, rythme = 'semestre') {
  if (rythme !== 'semestre') return 1;
  return q.t % 2 === 1 ? 2 : 1;
}

/** Nombre de trimestres du tour en cours d'une partie (borné par la fin de partie). */
export function trimestresDuTourPartie(e) {
  const n = trimestresDuTour(e.trimestre, rythmePartie(e));
  return Math.max(1, Math.min(n, (e.nbTours ?? Infinity) - e.tour + 1));
}

/** Trimestres simulés par le tour en cours d'une partie (un ou deux). */
export function trimestresCouverts(e) {
  const liste = [e.trimestre];
  for (let k = 1; k < trimestresDuTourPartie(e); k++) liste.push(trimestreSuivant(liste.at(-1)));
  return liste;
}

/**
 * États-Unis : le Congrès vote-t-il les crédits pendant ce trimestre ? L'exercice
 * commence le 1er octobre, donc oui en septembre ; et chaque fois qu'expire une
 * loi de financement provisoire (`siProvisoire` : seulement si la précédente
 * loi votée l'était).
 */
export function creditsAuCongres(e, q = e.trimestre) {
  return q.t === 3 || (e.statique.calendrier.echeances ?? []).some((x) => x.type === 'vote_budget' && memeTrimestre(x, q) && (!x.siProvisoire || !!e.politique.creditsProvisoires));
}

/** Vrai si le vote du budget tombe pendant le tour en cours (décembre ; États-Unis : voir creditsAuCongres). */
export function voteBudgetPendantLeTour(e) {
  return trimestresCouverts(e).some((q) => (e.pays === 'etatsUnis' ? creditsAuCongres(e, q) : q.t === 4));
}

/**
 * Prochain scrutin national encore ouvert, parmi ces types. Celui du 3 novembre
 * 2026 aux États-Unis, dont le résultat est connu, ne se joue plus.
 */
export function prochainScrutin(e, types) {
  return (e.statique.calendrier.echeances ?? []).find((x) => types.includes(x.type) && !x.resultat && ecartTrimestres(e.trimestre, x) >= 0) ?? null;
}

/** Congrès déjà élu mais pas encore installé : { nom, resultat: { chambre, senat, entree } }, ou null. */
export function congresElu(e) {
  return (e.statique.calendrier.echeances ?? []).find((x) => x.resultat && memeTrimestre(x, e.trimestre)) ?? null;
}

/** Nombre de tours de jeu pour couvrir `nb` trimestres à partir du trimestre q. */
export function compterTours(q, nb, rythme = 'semestre') {
  let n = 0;
  let restant = nb;
  let cur = { ...q };
  let garde = 0;
  while (restant > 0 && garde++ < 1000) {
    const k = Math.min(restant, trimestresDuTour(cur, rythme));
    restant -= k;
    for (let i = 0; i < k; i++) cur = trimestreSuivant(cur);
    n++;
  }
  return n;
}

/** Numéro du tour de jeu en cours (1 au départ). */
export function tourDeJeu(e) {
  return e.tourJeu ?? e.tour;
}

/** Nombre total de tours de jeu de la partie (tours joués + tours restants). */
export function nbToursDeJeu(e) {
  if (rythmePartie(e) !== 'semestre') return e.nbTours;
  return tourDeJeu(e) - 1 + compterTours(e.trimestre, Math.max(0, e.nbTours - e.tour + 1), 'semestre');
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/**
 * Libellé de la période couverte par le tour qui commence au trimestre q :
 * « 1er semestre 2027 », « 2e semestre 2027 », « Fin 2026 (oct.-déc.) »…
 * En rythme trimestriel : « T4 2026 ».
 */
export function libellePeriode(q, rythme = 'semestre', nb = trimestresDuTour(q, rythme)) {
  if (rythme !== 'semestre') return libelleTrimestre(q);
  if (nb >= 2) return q.t === 1 ? `1er semestre ${q.annee}` : `2e semestre ${q.annee}`;
  const debut = MOIS_COURTS[(q.t - 1) * 3];
  const fin = MOIS_COURTS[(q.t - 1) * 3 + 2];
  if (q.t === 4) return `Fin ${q.annee} (${debut}-${fin})`;
  if (q.t === 2) return `Printemps ${q.annee} (${debut}-${fin})`;
  return `${libelleTrimestre(q)} (${debut}-${fin})`;
}

/** Libellé de la période du tour en cours d'une partie. */
export function libellePeriodePartie(e) {
  return libellePeriode(e.trimestre, rythmePartie(e), trimestresDuTourPartie(e));
}

/** Mois couverts par le tour en cours, par exemple « janvier à juin 2027 ». */
export function moisDuTour(e) {
  const q = e.trimestre;
  const n = trimestresDuTourPartie(e);
  const debut = (q.t - 1) * 3;
  const fin = debut + 3 * n - 1;
  return `${MOIS[debut]} à ${MOIS[fin]} ${q.annee}`;
}

/** Nom de la période d'un tour pour les phrases : « semestre » ou « trimestre ». */
export function nomPeriode(e) {
  return rythmePartie(e) === 'semestre' ? 'semestre' : 'trimestre';
}

/** Durée lisible d'un nombre de trimestres : « 6 mois », « 1 an », « 2 ans et demi »… */
export function dureeTrimestres(n) {
  if (n <= 0) return 'immédiatement';
  const mois = n * 3;
  if (mois < 12) return `${mois} mois`;
  const ans = Math.floor(mois / 12);
  const reste = mois % 12;
  const base = `${ans} an${ans > 1 ? 's' : ''}`;
  if (!reste) return base;
  if (reste === 6) return `${base} et demi`;
  return `${base} et ${reste} mois`;
}

/** Trimestre simulé correspondant au tour moteur `tour` d'une partie (dates des historiques). */
export function trimestreDuTour(e, tour) {
  const n = e.trimestre.annee * 4 + (e.trimestre.t - 1) + (tour - e.tour);
  return { annee: Math.floor(n / 4), t: (n % 4) + 1 };
}

/** Date lisible d'un tour moteur : « T2 2027 » (les historiques restent datés au trimestre). */
export function dateDuTour(e, tour) {
  return libelleTrimestre(trimestreDuTour(e, tour));
}

/** Mois d'un trimestre : « avr.-juin ». */
export function moisDuTrimestre({ t }) {
  return `${MOIS_COURTS[(t - 1) * 3]}-${MOIS_COURTS[(t - 1) * 3 + 2]}`;
}

/** Libellé lisible d'un trimestre, par exemple « T4 2026 ». */
export function libelleTrimestre({ annee, t }) {
  return `T${t} ${annee}`;
}

/** Trimestre suivant. */
export function trimestreSuivant({ annee, t }) {
  return t === 4 ? { annee: annee + 1, t: 1 } : { annee, t: t + 1 };
}

/** Nombre de trimestres entre deux dates (b − a). */
export function ecartTrimestres(a, b) {
  return (b.annee - a.annee) * 4 + (b.t - a.t);
}

/** Vrai si deux trimestres sont identiques. */
export function memeTrimestre(a, b) {
  return a.annee === b.annee && a.t === b.t;
}

/** Échéances du calendrier tombant au trimestre donné. */
export function echeancesDuTrimestre(calendrier, trimestre) {
  return (calendrier.echeances || []).filter((e) => e.annee === trimestre.annee && e.t === trimestre.t);
}

/** Mois de début d'un trimestre (1, 4, 7 ou 10). */
export function moisDebut({ t }) {
  return (t - 1) * 3 + 1;
}

/** Vrai si le trimestre contient le mois donné (1 à 12). */
export function contientMois(trimestre, mois) {
  const debut = moisDebut(trimestre);
  return mois >= debut && mois < debut + 3;
}

/** « 2026-12-02 » → « 2 décembre 2026 » (un texte déjà lisible est rendu tel quel). */
export function dateEnLettres(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) return iso ?? '';
  const jour = Number(m[3]);
  return `${jour === 1 ? '1er' : jour} ${MOIS[Number(m[2]) - 1]} ${m[1]}`;
}
