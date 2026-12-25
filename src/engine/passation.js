/**
 * Passation de pouvoir : ce qui vaut pour toute équipe qui s'installe, quel que
 * soit le pays (voir alternance.js pour la France, alternanceUS.js pour les États-Unis).
 */
import { borner } from '../model/outils.js';
import { oublierVisites } from './territoires.js';

/** Part du ressentiment laissé par les réformes du gouvernement sortant qui pèse encore sur le suivant. */
const RANCUNE_HERITEE = 0.35;

/** Trimestre qui précède. */
export const trimestrePrecedent = ({ annee, t }) => (t === 1 ? { annee: annee - 1, t: 4 } : { annee, t: t - 1 });
/** Nombre de trimestres de a à b. */
export const trimestresEntre = (a, b) => (b.annee - a.annee) * 4 + (b.t - a.t);

/**
 * L'opinion face à une équipe neuve : un état de grâce, puis un jugement sur ce
 * qui change depuis son arrivée, et une usure qui la ramène au niveau de départ.
 * @param {(id: string, base: object) => number} penchant écart de chaque groupe social, pour ou contre ce camp
 * @param {{ installation: number, ancrage: number }} niveaux popularité à l'arrivée, puis niveau vers lequel elle retombe
 */
export function opinionNeuve(e, penchant, { installation, ancrage }) {
  const moyenne = e.historique[0].popularite;
  for (const r of e.reformes.actives) {
    r.opinion = {};
    for (const g of Object.keys(r.grief ?? {})) r.grief[g] *= RANCUNE_HERITEE;
  }
  let popularite = 0;
  for (const [id, g] of Object.entries(e.social.groupes)) {
    const base = e.statique.groupes[id];
    const c = g.composantes ?? {};
    g.heritage = (c.economie ?? 0) + (c.pouvoirAchat ?? 0) + (c.budget ?? 0) + (c.fiscalite ?? 0);
    g.ancrage0 = borner(base.popularite + ancrage - moyenne + penchant(id, base), 5, 80);
    g.ancrageUse = borner(base.popularite + penchant(id, base), 5, 80);
    g.popularite = borner(g.ancrage0 + installation - ancrage, 5, 90);
    g.chocs = 0;
    popularite += base.poids * g.popularite;
  }
  e.social.popularite = popularite;
  e.social.mobilisation = null;
  e.social.coutMobilisation = 0;
  if (e.communication) { e.communication.usure = 0; e.communication.derniersTours = {}; }
}

/** Promesses, objectif de programme et visites : ceux de l'équipe sortante s'arrêtent avec elle. */
export function solderEngagements(e) {
  if (e.promesses) {
    for (const p of e.promesses.liste) { if (p.statut === 'en_cours') p.statut = 'caduque'; p.archivee = true; }
    e.promesses.echeanceTour = null;
    e.promesses.echeanceAnnee = null;
  }
  e.objectifs = e.objectifs.filter((o) => o.id !== 'programme');
  oublierVisites(e);
}
