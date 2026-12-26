/**
 * États-Unis : quand le Congrès appartient à l'autre parti, il vote ses propres
 * lois et les envoie au président, qui signe, négocie une version réduite ou met
 * son veto. Un veto ne tombe que devant les deux tiers de chaque chambre : 290
 * représentants et 67 sénateurs (Constitution, article premier, section 7).
 *
 * Mêmes règles pour les deux partis : un dossier par an au plus, chacun une seule
 * fois par partie. Effets chiffrés d'après les sources, réactions du Congrès et
 * des électeurs : hypothèses de jeu.
 *
 * Sources :
 *  - délai de dix jours et deux tiers : https://www.law.cornell.edu/constitution-conan/article-1/section-7/clause-2/veto-power
 *  - programme des démocrates pour janvier 2027 (Medicaid, droits de douane) :
 *    https://www.kcra.com/article/democrats-new-congress-agenda-first-100-hours/74746513
 *  - Medicaid, 911 Md$ de moins en dix ans : https://www.kff.org/medicaid/the-impact-of-h-r-1-on-two-medicaid-eligibility-rules/
 *  - veto de janvier 2016 (241 voix contre 186) : https://www.jurist.org/news/2016/02/us-house-fails-to-override-veto-of-health-care-repeal-bill
 *  - droits de douane après la décision de la Cour suprême : https://www.americanbar.org/groups/public_contract_law/resources/procurement-lawyer/2026-fall/ieepa-tariffs-struck-down-replacement-tariffs-expired/
 *  - vote du Sénat du 30 octobre 2025 (51 contre 47) : https://www.congress.gov/bill/119th-congress/senate-joint-resolution/88
 *  - veto de septembre 1999 (792 Md$) : https://www.govinfo.gov/content/pkg/CDOC-106hdoc130/html/CDOC-106hdoc130.htm
 *  - loi sur la frontière de mai 2023 (219 voix contre 213) : https://legiscan.com/US/votes/HB2/2023
 */
import { congresAdverse, passerOutreVeto } from '../engine/politique.js';
import { partiAdverse, partiPresident } from '../engine/camps.js';

/** Dossiers que chaque parti envoie à un président de l'autre camp, dans l'ordre. */
const ORDRE = { DEM: ['congres_medicaid', 'congres_droits_douane'], REP: ['congres_baisse_impots', 'congres_frontiere'] };

/** Est-ce le tour de ce dossier ? Le suivant attend un an, pour laisser vivre les autres sujets. */
function prochain(e, id) {
  if (!congresAdverse(e)) return false;
  const passes = (e.evenements?.historique ?? []).filter((h) => h.id.startsWith('congres_'));
  if (passes.some((h) => e.tour - h.tour < 4)) return false;
  return ORDRE[partiAdverse(e).id].find((x) => !passes.some((h) => h.id === x)) === id;
}

const REGLE = 'Sans réponse sous dix jours, dimanches exceptés, le texte devient loi. Si vous mettez votre veto, il faut les deux tiers de chaque chambre pour passer outre.';

/** Ce que gagne ou perd chaque camp au Congrès : l'autre parti, le vôtre, et l'aile droite républicaine. */
const camps = (e, autre, votre, aile) => ({ [partiAdverse(e).id]: autre, [partiPresident(e).id]: votre, FREEDOM: aile });

/** Loi signée (en entier ou réduite). `suites` : ce qu'elle change pour la suite (voir appliquerEffetsCongres). */
const signer = (effets, groupes, suites = {}) => ({ ...effets, congres: { groupes, loi: true, ...suites } });

/** Baisse de `part` % d'un impôt piloté par un indice. */
const baisse = (e, id, part) => Math.round(e.impots[id].taux * (100 - part) / 50) / 2;

/** Veto : le Congrès tente de passer outre ; s'il réunit les deux tiers, la loi s'applique quand même. */
function veto(e, contenu, nom, loi, chocs, suites = {}) {
  const v = passerOutreVeto(e, contenu);
  if (v.adopte) return { ...loi, instabilite: 0.1, congres: { groupes: camps(e, 0.2, -0.5, -0.5), veto: { nom, tient: false }, ...suites }, texte: `Votre veto ne tient pas : ${v.pour} voix à la Chambre et ${v.senat} au Sénat, plus des deux tiers. La loi s'applique malgré vous.` };
  const scrutin = v.pour < v.seuil ? `${v.pour} voix à la Chambre pour passer outre, il en fallait ${v.seuil}` : `la Chambre réunit ${v.pour} voix, mais le Sénat ${v.senat} seulement (il en fallait ${v.seuilSenat})`;
  return { chocs, congres: { groupes: camps(e, -0.5, 0.25, 0.25), veto: { nom, tient: true } }, texte: `Votre veto tient : ${scrutin}. Le texte est mort, et l'autre parti s'en souviendra.` };
}

const evt = (x) => ({ pays: ['etatsUnis'], unique: true, condition: (e) => prochain(e, x.id), probabilite: () => 0.7, ...x });

/** Crédits supplémentaires pendant dix ans : une loi de réconciliation ne peut pas creuser le déficit au-delà. */
const DIX_ANS = 40;

export const EVENEMENTS_CONGRES = [
  evt({
    id: 'congres_medicaid',
    titre: 'Medicaid : le Congrès vous envoie sa loi',
    description: () => `Par une loi de réconciliation, à la majorité simple, les démocrates rétablissent les crédits retirés en 2025 à Medicaid, l'assurance santé des ménages modestes : 911 milliards de dollars sur dix ans. En janvier 2016, Barack Obama avait rejeté une loi de réconciliation républicaine sur la santé ; la Chambre n'avait réuni que 241 voix pour passer outre. ${REGLE}`,
    choix: [
      { id: 'signer', texte: 'Signer la loi (environ 90 Md$ par an pendant dix ans)', effets: (e) => signer({ depensesTemporaires: [{ poste: 'sante', valeur: 90, duree: DIX_ANS }], chocs: { salaries: 2.5, retraites: 1.5, jeunes: 1.5, entrepreneurs: -1.5 }, texte: 'Un président républicain signe une loi démocrate : la photo fait le tour du pays, et votre camp s\'étrangle.' }, camps(e, 0.8, -0.5, -0.9)) },
      { id: 'negocier', texte: 'Négocier : protéger les malades et les familles (environ 35 Md$ par an)', effets: (e) => signer({ depensesTemporaires: [{ poste: 'sante', valeur: 35, duree: DIX_ANS }], chocs: { salaries: 1, retraites: 0.8, jeunes: 0.5 }, texte: 'L\'obligation de travailler est maintenue, mais assouplie pour les malades et les parents. Chacun crie à moitié victoire.' }, camps(e, 0.4, -0.15, -0.5)) },
      { id: 'veto', texte: 'Mettre votre veto', effets: (e) => veto(e, { social: 0.5, rigueur: -0.3 }, 'le rétablissement des crédits de Medicaid', { depensesTemporaires: [{ poste: 'sante', valeur: 90, duree: DIX_ANS }] }, { salaries: -2, retraites: -1, jeunes: -1.5, entrepreneurs: 1 }) },
    ],
  }),
  evt({
    id: 'congres_droits_douane',
    titre: 'Droits de douane : le Congrès veut reprendre la main',
    condition: (e) => prochain(e, 'congres_droits_douane') && e.impots.droitsDouane.taux > 3,
    description: () => `La Constitution confie les droits de douane au Congrès, qui en a délégué une partie au président. Les démocrates et quelques sénateurs républicains votent leur retour vers le niveau d'avant 2025, et le droit de regard des élus sur toute hausse. En février 2026, la Cour suprême avait déjà annulé une partie des droits décidés par décret ; en octobre 2025, un Sénat républicain avait voté contre eux par 51 voix contre 47. ${REGLE}`,
    choix: [
      { id: 'signer', texte: 'Signer : un taux moyen de 2,5 %, et le Congrès votera les prochaines hausses', effets: (e) => signer({ impots: { droitsDouane: 2.5 }, relations: { ue: 6, canada: 8, mexique: 6, chine: 4 }, chocs: { agriculteurs: 2.5, entrepreneurs: 1.5, salaries: 0.5 }, texte: 'Les partenaires saluent la décision. Désormais, une hausse des droits de douane passera par un vote.' }, camps(e, 0.7, -0.4, -0.7), { douanes: true }) },
      { id: 'negocier', texte: 'Négocier : garder l\'acier et l\'automobile, lever le reste (taux moyen de 3,8 %)', effets: (e) => signer({ impots: { droitsDouane: Math.min(e.impots.droitsDouane.taux, 3.8) }, relations: { ue: 3, canada: 4, mexique: 3, chine: 2 }, chocs: { agriculteurs: 1.2, entrepreneurs: 0.8 }, texte: 'L\'acier et les voitures restent protégés ; la surtaxe sur les autres produits disparaît.' }, camps(e, 0.35, -0.1, -0.3)) },
      { id: 'veto', texte: 'Mettre votre veto', effets: (e) => veto(e, { europe: 0.4, marche: 0.3 }, 'l\'abrogation des droits de douane', { impots: { droitsDouane: 2.5 } }, { agriculteurs: -2, entrepreneurs: -1, salaries: 0.5 }, { douanes: true }) },
    ],
  }),
  evt({
    id: 'congres_baisse_impots',
    titre: 'Baisses d\'impôts : le Congrès vous envoie sa loi',
    description: () => `Par une loi de réconciliation, à la majorité simple, les républicains baissent l'impôt sur le revenu et l'impôt sur les sociétés. En septembre 1999, Bill Clinton avait mis son veto à une baisse d'impôts de 792 milliards de dollars sur dix ans, votée par un Congrès républicain ; personne n'avait tenté de passer outre. ${REGLE}`,
    choix: [
      { id: 'signer', texte: 'Signer : impôt sur le revenu −5 %, impôt sur les sociétés −2 points', effets: (e) => signer({ impots: { impotRevenu: baisse(e, 'impotRevenu', 5), impotSocietes: e.impots.impotSocietes.taux - 2 }, climatAffaires: 2, chocs: { entrepreneurs: 2.5, salaries: 1.5, retraites: 1, jeunes: -1 }, texte: 'Un président démocrate signe une loi républicaine : les marchés applaudissent, votre camp s\'étrangle.' }, camps(e, 0.8, -0.5, 0.9)) },
      { id: 'negocier', texte: 'Négocier : réserver la baisse aux ménages (−2 %)', effets: (e) => signer({ impots: { impotRevenu: baisse(e, 'impotRevenu', 2) }, chocs: { salaries: 1.2, retraites: 0.6 }, texte: 'Les entreprises n\'obtiennent rien ; les ménages verront la différence sur leur fiche de paie.' }, camps(e, 0.4, -0.15, 0.3)) },
      { id: 'veto', texte: 'Mettre votre veto', effets: (e) => veto(e, { fiscal: -0.7, marche: 0.4 }, 'une baisse d\'impôts', { impots: { impotRevenu: baisse(e, 'impotRevenu', 5), impotSocietes: e.impots.impotSocietes.taux - 2 } }, { entrepreneurs: -2, salaries: -0.5, jeunes: 1 }) },
    ],
  }),
  evt({
    id: 'congres_frontiere',
    titre: 'Frontière : le Congrès vous envoie sa loi',
    description: () => `Les républicains et quelques sénateurs démocrates votent une loi sur la frontière avec le Mexique : mur, agents en plus, droit d'asile restreint. En mai 2023, un texte voisin avait passé la Chambre (219 voix contre 213) sans jamais franchir le Sénat ; en février 2024, un compromis entre les deux partis y avait échoué lui aussi, loin des 60 voix nécessaires. ${REGLE}`,
    choix: [
      { id: 'signer', texte: 'Signer la loi (environ 20 Md$ par an pendant quatre ans)', effets: (e) => signer({ depensesTemporaires: [{ poste: 'interieurJustice', valeur: 20, duree: 16 }], relations: { mexique: -8 }, chocs: { retraites: 2, salaries: 0.8, agriculteurs: -0.8, jeunes: -2 }, texte: 'Les passages reculent ; les associations saisissent la justice.' }, camps(e, 0.8, -0.5, 0.9)) },
      { id: 'negocier', texte: 'Négocier : agents et juges en plus, droit d\'asile préservé (environ 12 Md$ par an)', effets: (e) => signer({ depensesTemporaires: [{ poste: 'interieurJustice', valeur: 12, duree: 16 }], relations: { mexique: -2 }, chocs: { retraites: 1, salaries: 0.6, jeunes: -0.4 }, texte: 'Les demandes d\'asile seront jugées en mois plutôt qu\'en années.' }, camps(e, 0.4, -0.15, 0.2)) },
      { id: 'veto', texte: 'Mettre votre veto', effets: (e) => veto(e, { securite: 0.5, social: -0.2, europe: -0.2 }, 'la loi sur la frontière', { depensesTemporaires: [{ poste: 'interieurJustice', valeur: 20, duree: 16 }], relations: { mexique: -8 } }, { retraites: -1.5, salaries: -0.8, jeunes: 1.5 }) },
    ],
  }),
];
