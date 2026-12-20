/**
 * Outils communs aux réformes des « grands défis » (décembre 2026) :
 * transition énergétique, industrie et technologies stratégiques, recherche,
 * agriculture, infrastructures, éducation et santé.
 *
 * Chaque option est décrite par des paramètres chiffrés (coûts, délais,
 * bénéfices) que le moteur d'effets générique transforme en effets
 * trimestriels, aux mêmes unités que le reste du catalogue :
 *  - depenses, recettes : Md€ par an (prix de départ, indexés sur les prix) ;
 *  - potentiel : points de croissance potentielle par an ; chomage : points de
 *    chômage structurel ; offre : % d'offre de travail ;
 *  - exportations, importations : % des échanges de biens ; soldeEnergie : Md€
 *    par an de facture énergétique en moins ;
 *  - emissions : MtCO2 évitées par an ; souverainete, influence : points.
 * Aucun import du moteur : ces fichiers sont lus par le moteur (électricité,
 * matières premières, commerce, événements) sans créer de cycle.
 */
export const FR = ['france'];
export const prix = (e) => (e.macro?.niveauPrix ?? 100) / 100;
export const rampe = (age, n) => Math.min(1, Math.max(0, (age + 1) / n));
export const arrondi = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
export const entree = (e, id) => e.reformes?.actives?.find((a) => a.id === id && !a.diplomatique) ?? null;
export const enVigueur = (e, id, options) => { const a = entree(e, id); return a?.appliquee && (!options || options.includes(a.option)) ? a : null; };
export const ageDe = (e, a) => e.tour - (a.tourEffet ?? e.tour);
export const enCours = (e, id, options, ageMin = 0) => { const a = enVigueur(e, id, options); return !!a && ageDe(e, a) >= ageMin; };
const pib = (e) => e.macro?.pibNominal ?? 3045;
export const exportationsMd = (e) => e.commerce?.exportations ?? 600 * prix(e);
export const importationsMd = (e) => e.commerce?.importations ?? 617 * prix(e);
/** Demande créée par des ventes en plus à l'étranger ou des achats importés remplacés par une production française (environ 30 % de contenu importé). */
export const demandeCommerce = (e, md) => 0.2 * 0.7 * md / pib(e) * 100;
/** Demande créée par un investissement privé (Md€ par an), dont 20 % importé. */
export const demandeInvestissement = (e, md) => 0.2 * 0.8 * md / pib(e) * 100;
const somme = (o) => Object.values(o ?? {}).reduce((s, v) => s + v, 0);

/** Positions des groupes de l'Assemblée (de −1 à 1), dans l'ordre : EPR, DEM, HOR, DR, UDR, RN, LIOT, SOC, ECOS, LFI, GDR. */
const ORDRE_GROUPES = ['EPR', 'DEM', 'HOR', 'DR', 'UDR', 'RN', 'LIOT', 'SOC', 'ECOS', 'LFI', 'GDR'];
export const groupes = (...v) => Object.fromEntries(ORDRE_GROUPES.map((g, i) => [g, v[i] ?? 0]));

/** Fiche d'impact en neuf lignes, toujours dans le même ordre. */
export const LIGNES_FICHE = ['Coût initial', 'Coût annuel', 'Financement', 'Déficit et dette', 'PIB et croissance', 'Emploi', 'Court, moyen, long terme', 'Réactions', 'Risques'];
export const fiche = (...textes) => LIGNES_FICHE.map((l, i) => [l, textes[i]]);
export const source = (texte, url) => ({ texte, url });

/** Décision prise lors d'un événement, mémorisée dans le pilotage de la réforme. */
export function drapeau(e, id, cle, valeur = true) {
  const a = entree(e, id);
  if (!a) return;
  a.pilotage ??= {};
  a.pilotage[cle] = valeur;
}
/** Multiplie un coefficient de pilotage (gain : bénéfices ; cout : dépenses). */
export function ajuster(e, id, cle, facteur) {
  const a = entree(e, id);
  if (!a) return;
  a.pilotage ??= {};
  a.pilotage[cle] = (a.pilotage[cle] ?? 1) * facteur;
}
/** Change l'option d'une réforme en vigueur (décision prise lors d'un événement). */
export function basculer(e, id, option) {
  const a = entree(e, id);
  if (a) a.option = option;
}
/** Décale des relations diplomatiques (partenaires suivis par le pays seulement), bornées entre −100 et 100. */
export function decalerRelations(e, decalage) {
  const r = e.international?.relations;
  if (!r) return;
  for (const [p, v] of Object.entries(decalage)) if (r[p] !== undefined) r[p] = Math.max(-100, Math.min(100, r[p] + v));
}
/** Production relocalisée : le secteur est à l'abri des pénuries (écran « Produire en France »). */
export function proteger(e, cle) {
  if (e.relocalisation?.resilience && !e.relocalisation.resilience[cle]) e.relocalisation.resilience[cle] = true;
}
/**
 * Avancement d'un effet propre à une option (dépendances, recomposition des échanges, rythmes, climat) :
 * 0 avant le délai, 1 au terme de la montée en charge, multiplié par le pilotage des gains. Le délai et la
 * montée en charge sont ceux de l'entrée `h` ou, à défaut, ceux des paramètres `p` de l'option.
 */
export function progression(e, a, p = {}, h = {}) {
  return rampe(ageDe(e, a) - (h.delai ?? p.delai ?? 0), h.montee ?? p.montee ?? 12) * (a.pilotage?.gain ?? 1);
}

/**
 * Effets d'une option. Paramètres (tous facultatifs) :
 *  depenses { poste: Md€/an }, recettes { impôt: Md€/an } (montée en charge sur monteeCout trimestres, arrêt à finCout) ;
 *  capital [total Md€, années, début] : apport en capital ou prêt (la dette augmente, pas le déficit) ;
 *  prive : investissement privé entraîné (Md€ par an, jusqu'à finPrive) ;
 *  delai, montee : arrivée des bénéfices (trimestres) ;
 *  potentiel, chomage, offre, souverainete, influence, emissions, exportations, importations, soldeEnergie ;
 *  economies { poste: Md€/an } : dépenses évitées quand les bénéfices arrivent (soins, dégâts) ;
 *  prix [choc en %, âge] : hausse ou baisse ponctuelle des prix à la consommation.
 * Le pilotage d'une réforme (décisions prises lors d'événements) peut réduire les gains ou alourdir les coûts.
 */
export function effetsOption(e, p, age, a) {
  if (!p) return {};
  const pil = a?.pilotage ?? {};
  const kGain = pil.gain ?? 1;
  const kCout = pil.cout ?? 1;
  const px = prix(e);
  const rc = rampe(age, p.monteeCout ?? 4) * (p.finCout === undefined || age < p.finCout ? 1 : 0);
  const rb = rampe(age - (p.delai ?? 0), p.montee ?? 12) * kGain;
  const r = {};
  if (p.depenses) r.depenses = Object.fromEntries(Object.entries(p.depenses).map(([k, v]) => [k, v * rc * px * kCout]));
  if (p.recettes) r.recettes = Object.fromEntries(Object.entries(p.recettes).map(([k, v]) => [k, v * rc * px * (v < 0 ? kCout : 1)]));
  if (p.economies) {
    r.depenses ??= {};
    for (const [k, v] of Object.entries(p.economies)) r.depenses[k] = (r.depenses[k] ?? 0) - v * rb * px;
  }
  if (p.capital) {
    const [total, annees, debut = 0] = p.capital;
    if (age >= debut && age < debut + 4 * annees) r.cessions = -total / (4 * annees) * px;
  }
  for (const [cle, k] of [['potentielBonus', 'potentiel'], ['chomageStructurel', 'chomage'], ['offreTravail', 'offre'], ['souverainete', 'souverainete'], ['influence', 'influence'], ['emissionsEvitees', 'emissions'], ['exportations', 'exportations'], ['importations', 'importations'], ['soldeEnergie', 'soldeEnergie']]) {
    if (p[k]) r[cle] = p[k] * rb;
  }
  const prive = (p.prive ?? 0) * rampe(age, p.monteeCout ?? 4) * (p.finPrive === undefined || age < p.finPrive ? 1 : 0) * kGain;
  const commerce = (r.exportations ?? 0) / 100 * exportationsMd(e) - (r.importations ?? 0) / 100 * importationsMd(e);
  const demande = demandeCommerce(e, commerce) + demandeInvestissement(e, prive);
  if (Math.abs(demande) > 1e-12) r.chocDemande = demande;
  if (p.prix && age === (p.prix[1] ?? 0)) r.chocPrix = p.prix[0];
  return r;
}

/** Somme de deux jeux d'effets (pour compléter l'effet générique par un calcul propre à la réforme). */
export function cumuler(a, b) {
  const r = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) {
    if (typeof v === 'number') r[k] = (r[k] ?? 0) + v;
    else if (v && typeof v === 'object') {
      r[k] = { ...(r[k] ?? {}) };
      for (const [k2, v2] of Object.entries(v)) r[k][k2] = (r[k][k2] ?? 0) + v2;
    }
  }
  return r;
}

/** Note du tableau des réformes : coût, échanges, énergie, souveraineté, plus un complément propre à la réforme. */
export function noteGenerique(r, extra) {
  const m = [];
  const cout = somme(r.depenses) - somme(r.recettes);
  if (cout >= 0.05) m.push(`coût ${arrondi(cout, 1)} Md€ par an`);
  else if (cout <= -0.05) m.push(`gain budgétaire ${arrondi(-cout, 1)} Md€ par an`);
  if ((r.cessions ?? 0) < 0) m.push(`capital apporté ${arrondi(-4 * r.cessions, 1)} Md€ par an`);
  if (Math.abs(r.exportations ?? 0) >= 0.005) m.push(`exportations ${r.exportations > 0 ? '+' : '−'}${arrondi(Math.abs(r.exportations), 2)} %`);
  if (Math.abs(r.importations ?? 0) >= 0.005) m.push(`importations ${r.importations > 0 ? '+' : '−'}${arrondi(Math.abs(r.importations), 2)} %`);
  if (Math.abs(r.soldeEnergie ?? 0) >= 0.02) m.push(`facture énergétique ${r.soldeEnergie > 0 ? 'allégée' : 'alourdie'} de ${arrondi(Math.abs(r.soldeEnergie), 2)} Md€ par an`);
  if ((r.emissionsEvitees ?? 0) >= 0.05) m.push(`${arrondi(r.emissionsEvitees, 1)} Mt de CO2 évitées par an`);
  if ((r.souverainete ?? 0) >= 0.05) m.push(`souveraineté +${arrondi(r.souverainete, 1)}`);
  if (extra) m.push(extra);
  return m.join(' · ') || 'effets attendus après la montée en charge';
}

/**
 * Construit une réforme : valeurs par défaut (France, loi, six mois de délai),
 * effets et note génériques tirés des paramètres de chaque option, réactions
 * de l'opinion par option.
 */
export function reforme(def) {
  const { parametres: P, reactions, noteExtra, ...reste } = def;
  const r = { pays: FR, vehicule: 'loi', delai: 2, ...reste };
  r.parametres = P;
  r.effets ??= (e, o, age, a) => effetsOption(e, P[o] ?? P[r.options[0].id], age, a);
  r.note ??= (e, a) => noteGenerique(r.effets(e, a.option, ageDe(e, a), a), noteExtra?.(e, a, ageDe(e, a)));
  r.reaction ??= (e, o) => reactions?.[o] ?? {};
  return r;
}
