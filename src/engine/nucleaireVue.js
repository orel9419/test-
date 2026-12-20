/**
 * Lecture de la politique nucléaire pour l'interface et la presse : chantiers
 * (programme voté et réacteurs lancés un par un), sites possibles, cycle du
 * combustible, projection du parc jusqu'en 2070 (espérance, en tenant compte
 * des chances d'autorisation de l'ASNR à chaque réexamen).
 *
 * Fonctions pures : les décisions envisagées sont appliquées à une copie.
 */
import { REACTEURS_FRANCE, EPR2, PALIERS } from '../data/energie.js';
import { NOUVEAUX_REACTEURS as N, CYCLE, SITES_EPR2, EPR2_FICHE, PROLONGATIONS, COUTS_EXPLOITATION, DECISIONS_CYCLE, SOURCES_NUCLEAIRE } from '../data/nucleaire.js';
import { calendrierEPR2, parametresNucleaires } from './electricite.js';
import {
  appliquerDecisionsNucleaire, apercuLancement, avancerNucleaire, coutCompletMWh, probabiliteAvecProgramme,
  facteurSerie, dureeSerie, facteurUranium, nombreDecisionsNucleaire, initialiserNucleaire, CFD_2020,
} from './nucleaire.js';

const HEURES = 8.76;
const dateDe = ({ annee, t }) => annee + (t - 1) / 4 + 0.125;
const GW_EPR2 = EPR2.mw / 1000;
const PERTES_VD = 0.96; // arrêts pour visites décennales : 373 TWh en 2025 pour 63 GW
/** Années de la projection de long terme. */
export const ANNEES_PARC = Array.from({ length: 23 }, (_, i) => 2026 + 2 * i); // 2026 → 2070

/** Probabilité qu'un réacteur fonctionne encore à une date (réexamens à venir, fermeture à 80 ans). */
function survie(e, st, r, date, par) {
  const o = st.reacteurs?.[r.id] ?? {};
  if (o.ferme) return 0;
  if (date - (r.annee + 0.5) >= 80) return 0;
  const maintenant = dateDe(e.trimestre);
  let p = 1;
  for (let d = 4; d <= 7; d++) {
    const quand = r.annee + 10 * d + 0.625; // réexamen : troisième trimestre de l'année des 40, 50, 60, 70 ans
    if (quand <= maintenant - 0.01 || (o.vd ?? 0) >= d) continue;
    if (quand > date) break;
    const base = (par.prepare ? par.asnPrepare[d] : null) ?? par.asn[d] ?? 0.5;
    const tour = e.tour + Math.round((quand - maintenant) * 4);
    p *= probabiliteAvecProgramme(e, st, r, d, base, tour);
  }
  return p;
}

/**
 * Projection du parc nucléaire (GW) et de sa production (TWh), année par année.
 * @returns {{ annees, points: Array, falaise, aujourdhui }}
 */
function projectionParc(e, st, par, calendrier) {
  const hors = (st.nucleaire?.chantiers ?? []).filter((c) => c.statut !== 'abandonne');
  const retard = par.retardEPR2 ?? 0;
  const point = (date) => {
    let existant = 0, toutAutorise = 0, arret60 = 0;
    for (const r of REACTEURS_FRANCE) {
      const o = st.reacteurs?.[r.id] ?? {};
      const age = date - (r.annee + 0.5);
      if (o.ferme) continue;
      const gw = r.mw / 1000 * (o.hausse ? 1 + (PALIERS[r.palier]?.hausse ?? 0) : 1);
      if (age < 80) toutAutorise += gw;
      if (age < 60) arret60 += gw;
      existant += gw * survie(e, st, r, date, par);
    }
    const programme = calendrier.filter((u) => u.service + retard <= date).length * GW_EPR2;
    const lances = hors.filter((c) => c.service <= date).length * GW_EPR2;
    const smr = par.smrPrevu && date >= 2036 ? 0.2 : 0;
    const nouveaux = programme + lances + smr;
    return {
      existant, toutAutorise, arret60, programme, lances, smr, nouveaux, total: existant + nouveaux,
      production: existant * HEURES * par.kd * PERTES_VD + nouveaux * HEURES * par.kdEPR2,
    };
  };
  const points = ANNEES_PARC.map((annee) => ({ annee, ...point(annee + 0.5) }));
  // La « falaise » : réacteurs qui atteignent 60 ans entre 2037 et 2050
  const actifs = REACTEURS_FRANCE.filter((r) => !st.reacteurs?.[r.id]?.ferme);
  const a60 = actifs.filter((r) => r.annee + 60 >= 2037 && r.annee + 60 <= 2050);
  return {
    annees: ANNEES_PARC,
    points,
    point,
    aujourdhui: point(dateDe(e.trimestre)),
    falaise: { reacteurs: a60.length, gw: a60.reduce((s, r) => s + r.mw, 0) / 1000, debut: 2037, fin: 2050 },
  };
}

/** Place dans les piscines, projetée sans aléa avec les choix actuels (trimestre par trimestre). */
function projeterCycle(e, st, calendrier, production) {
  const copie = structuredClone(st.nucleaire);
  const faux = { nucleaire: copie, reacteurs: st.reacteurs, aleas: {} };
  let q = { ...e.trimestre };
  let tour = e.tour;
  const points = [{ annee: e.trimestre.annee, marge: copie.cycle.marge }];
  let saturation = null;
  for (let k = 0; k < 4 * 24; k++) {
    q = q.t === 4 ? { annee: q.annee + 1, t: 1 } : { annee: q.annee, t: q.t + 1 };
    tour++;
    const an = dateDe(q);
    const twh = production(an);
    avancerNucleaire({ pays: 'france', tour, trimestre: q, macro: e.macro, plans: e.plans }, faux, { an, epr2: calendrier }, { actifs: false, nucleaireTWh: twh, nucleaireRef: twh });
    if (q.t === 4) points.push({ annee: q.annee, marge: copie.cycle.marge });
    if (saturation === null && copie.cycle.marge < 0) saturation = an;
  }
  return { points, saturation };
}

/**
 * Tout ce que l'onglet Énergie montre de la politique nucléaire.
 * @param {object|null} decisionsEnergie décisions en préparation (appliquées à une copie)
 */
export function resumeNucleaire(e, decisionsEnergie = null) {
  if (!e.electricite || e.pays !== 'france') return null;
  // Partie sauvegardée avant la politique nucléaire : état de départ (créé pour de bon au prochain tour)
  const st0 = e.electricite.nucleaire ? e.electricite : { ...e.electricite, nucleaire: initialiserNucleaire(e) };
  const calendrier = calendrierEPR2(e);
  let st = st0;
  if (decisionsEnergie && nombreDecisionsNucleaire(decisionsEnergie) > 0) {
    st = structuredClone(st0);
    appliquerDecisionsNucleaire(e, st, decisionsEnergie, { calendrier });
  }
  const nu = st.nucleaire;
  const par = parametresNucleaires(e);
  const an = dateDe(e.trimestre);
  const conv = N.euros2026 * (e.macro?.niveauPrix ?? 100) / 100;

  // Programme voté (réformes) : calendrier, coût indicatif selon le rang dans la série
  const programme = calendrier.map((u, i) => {
    const service = u.service + par.retardEPR2;
    const cout = N.coutMoyen2020 * facteurSerie(i + 1);
    return { ...u, service, rang: i + 1, statut: an >= service ? 'service' : an >= u.beton ? 'chantier' : 'projet', cout2020: cout, coutAujourdhui: cout * conv, mwh: coutCompletMWh(cout, dureeSerie(i + 1)) };
  });
  // Réacteurs lancés un par un (et ceux dont le lancement est en préparation)
  const deja = new Set(st0.nucleaire.chantiers.map((c) => c.id));
  const horsProgramme = nu.chantiers.filter((c) => c.statut !== 'abandonne').map((c) => ({
    ...c,
    enPreparation: !deja.has(c.id),
    avancement: c.cout > 0 ? c.depense / c.cout : 0,
    coutAujourdhui: c.cout * conv,
    coutInitial: c.cout0 * conv,
    depenseAujourdhui: c.depense * conv,
    surcout: c.cout0 > 0 ? c.cout / c.cout0 - 1 : 0,
    mwh: coutCompletMWh(c.cout, c.service - c.beton),
    mwhVise: coutCompletMWh(c.cout0, c.serviceVise - c.betonVise),
    mwhSansPret: coutCompletMWh(c.cout, c.service - c.beton, 0),
    peutAbandonner: c.statut === 'preparation' && deja.has(c.id),
  }));
  const abandonnes = nu.chantiers.filter((c) => c.statut === 'abandonne').map((c) => ({ ...c, perdu: c.depense * conv }));
  const sites = SITES_EPR2.map((s) => {
    const ap = apercuLancement(e, st, s.id, calendrier);
    const { chantier, ...reste } = ap;
    return { ...s, ...reste };
  });

  const projection = projectionParc(e, st, par, calendrier);
  const cycleProjete = projeterCycle(e, st, calendrier, (date) => projection.point(date).production);
  const c = nu.cycle;
  const datePiscine = ({ prevue: CYCLE.piscineEDF.prevue, accelerer: CYCLE.piscineEDF.acceleree, reporter: CYCLE.piscineEDF.reportee }[c.piscine] ?? CYCLE.piscineEDF.prevue) + (c.retardPiscine ?? 0);
  const accumulation = c.decharge - c.traitement;
  const cigeoCout = CYCLE.cigeo.cout + (c.cigeoSurcout ?? 0) + (c.retraitement === 'arreter' ? 0.2 * CYCLE.cigeo.cout : 0);
  const cycle = {
    choix: { retraitement: c.retraitement, piscine: c.piscine, sec: c.sec, cigeo: c.cigeo },
    marge: c.marge, decharge: c.decharge, traitement: c.traitement, accumulation,
    anneesMarge: accumulation > 1 ? c.marge / accumulation : null,
    densification: c.ajoute.densification, densification2: c.ajoute.densification2, sec: c.ajoute.sec,
    piscine: { date: datePiscine, faite: c.ajoute.piscine > 0, retard: c.retardPiscine ?? 0 },
    saturation: cycleProjete.saturation, trajectoire: cycleProjete.points,
    perte: c.perte, incident: !!c.incident,
    economieUranium: c.economie, besoinUranium: 8500 * facteurUranium({ electricite: st }),
    cigeo: { cout: cigeoCout, pilote: CYCLE.cigeo.piloteVers + (c.cigeoRetard ?? 0), retard: c.cigeoRetard ?? 0, surcout: cigeoCout - CYCLE.cigeo.cout },
  };

  return {
    programme, horsProgramme, abandonnes, sites, projection, cycle,
    enVigueur: st0.nucleaire.cycle, // choix du cycle en vigueur (avant les décisions en préparation)
    effets: nu.effets, pret: nu.pret, effortEDF: nu.effortEDF,
    fiche: EPR2_FICHE, cfd2020: CFD_2020, parametres: N, prolongations: PROLONGATIONS, couts: COUTS_EXPLOITATION, decisionsCycle: DECISIONS_CYCLE, sources: SOURCES_NUCLEAIRE,
  };
}
