/**
 * Allemagne : avec qui gouverne la CDU/CSU. Le SPD au départ (328 sièges sur 630) ; après un
 * scrutin, elle peut avoir besoin des Verts en plus du SPD, ou gouverner avec eux seuls.
 *
 * Chaque allié compte : aucun texte ne part sans son accord, et l'avenir de la coalition dépend
 * du moins content d'entre eux. Ses Länder, eux, suivent plus volontiers l'accord de Berlin.
 */
import { ACCORD_COALITION } from '../data/partis.js';
import { enumeration } from './accord.js';

const NOMS = {
  SPD: { le: 'le SPD', du: 'du SPD', au: 'au SPD' },
  GRUENE: { le: 'les Verts', du: 'des Verts', au: 'aux Verts' },
};

/** Alliés de la CDU/CSU au gouvernement fédéral : ['SPD'] au départ. */
export const allies = (e) => e.politique?.coalition?.allies ?? ['SPD'];

/** Leurs noms après « le », « du » ou « au » : nomAllies(e, 'du') → « du SPD et des Verts ». */
export const nomAllies = (e, article = 'le', liste = allies(e)) => enumeration(liste.map((p) => NOMS[p]?.[article] ?? p));

/** Le verbe qui suit ces noms : accordAllies(['GRUENE'], 'refuse', 'refusent') → « refusent ». */
export const accordAllies = (liste, singulier, pluriel) => (liste.length > 1 || liste[0] === 'GRUENE' ? pluriel : singulier);

/** « Le SPD bloque », « Les Verts bloquent » : le sujet et son verbe, en début de phrase. */
export const phraseAllies = (liste, singulier, pluriel) => {
  const nom = nomAllies(null, 'le', liste);
  return `${nom.charAt(0).toUpperCase()}${nom.slice(1)} ${accordAllies(liste, singulier, pluriel)}`;
};

/** L'allié le moins content, celui qui peut partir. */
export const allieMecontent = (e) => {
  const m = e.politique?.coalition?.mecontent;
  return allies(e).includes(m) ? m : allies(e)[0];
};

/** Engagements suivis par le jeu : ceux de la CDU/CSU et ceux de ses alliés du moment. */
export const engagementsDe = (partis) => ACCORD_COALITION.filter((x) => x.porteur === 'CDUCSU' || partis.includes(x.porteur))
  .map((x) => ({ id: x.id, nom: x.nom, porteur: x.porteur, respecte: true }));

/** Un gouvernement se forme après un scrutin. `partis` : ceux de la nouvelle coalition, CDU/CSU comprise. */
export function installerCoalition(e, partis) {
  const { coalition, groupes } = e.politique;
  const nouveaux = partis.filter((p) => p !== 'CDUCSU');
  for (const g of groupes) {
    if (g.id === 'CDUCSU') continue;
    const allie = nouveaux.includes(g.id);
    g.posture = allie ? 'gouvernement' : g.postureInitiale === 'gouvernement' ? 'opposition' : g.postureInitiale;
    if (allie) g.partenaire = true; else delete g.partenaire;
  }
  coalition.allies = nouveaux;
  coalition.mecontent = null;
  coalition.engagements = engagementsDe(nouveaux);
}
