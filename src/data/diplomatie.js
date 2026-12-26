/**
 * Catalogue des actions diplomatiques et de coopération internationale.
 *
 * Les actions de ce fichier sont celles d'un pays de l'Union européenne ; celles
 * d'un président américain sont dans diplomatieUS.js. Le champ `pays` dit qui peut
 * les engager.
 *
 * Chaque action coûte des points de « capital diplomatique » (2 par
 * trimestre, 3 si l'influence dépasse 70). Sa réussite dépend des relations
 * avec les partenaires concernés et de leur propre situation (par exemple,
 * l'Allemagne accepte difficilement un emprunt commun européen quand l'AfD
 * est haute dans les sondages et que le frein à l'endettement s'applique).
 *
 * Les montants sont des hypothèses de jeu, sauf mention d'une source.
 *
 * Effets possibles (objet renvoyé par succes / echec) :
 *   relations { partenaire: Δ }, influence Δ, credibilite Δ,
 *   chocs { groupe: points } (immédiat), opinion { groupe: points } (durable),
 *   modificateurs [{ type, valeur, duree (trimestres), poste? }]
 *     type : 'facteurEnergie' (multiplie le prix mondial de l'énergie payé par le pays),
 *            'recettes' (Md€/an), 'depense' (Md€/an sur un poste), 'potentiel' (pt de croissance potentielle),
 *            'effetPAC' (variation relative des aides agricoles), 'export' (impulsion en pt de PIB, une fois),
 *            'exportDurable' (impulsion à chaque trimestre), 'partExport' (exportations de biens, en %)
 *   regles : fonction de modification des règles budgétaires.
 *   effortsPartenaires { ampleur, pays } : solde visé des pays de la zone euro relevé (points de PIB).
 *   description : texte, ou fonction de l'état (chances estimées, pays concernés).
 */

import { ACTIONS_AMERICAINES } from './diplomatieUS.js';

const nomPartenaireAllie = (e) => (e.pays === 'france' ? 'allemagne' : 'france');
/** Baisse de contribution déjà obtenue par la réforme « budget européen réduit » (Md€ par an), pour ne pas la compter deux fois. */
const coupesDejaObtenues = (e) => {
  const a = e.reformes?.actives?.find((x) => x.id === 'contribution_ue' && x.option === 'budget_reduit');
  return ['obtenu', 'compromis'].includes(a?.pilotage?.statut) ? a.pilotage.gain : 0;
};

export const PARTENAIRES = {
  ue: 'Commission européenne',
  allemagne: 'Allemagne',
  france: 'France',
  etatsUnis: 'États-Unis',
  chine: 'Chine',
  royaumeUni: 'Royaume-Uni',
  italie: 'Italie',
  espagne: 'Espagne',
  pologne: 'Pologne',
  frugaux: 'Pays « frugaux » (Pays-Bas, Autriche, pays nordiques)',
  ukraine: 'Ukraine',
  golfe: 'Pays du Golfe (Qatar, Émirats)',
  norvege: 'Norvège',
  mercosur: 'Mercosur (Brésil, Argentine...)',
  afrique: 'Afrique',
  inde: 'Inde',
  canada: 'Canada',
  mexique: 'Mexique',
  japon: 'Japon',
};

/** Nom d'un partenaire vu du pays joué : Washington traite avec l'Union européenne, Paris et Berlin avec sa Commission. */
export const nomPartenaire = (id, pays) => (id === 'ue' && pays === 'etatsUnis' ? 'Union européenne' : PARTENAIRES[id] ?? id);

// ----------------------------------------------------------------------
// Déficits des partenaires de la zone euro
// ----------------------------------------------------------------------
const virgule = (x, d = 1) => x.toFixed(d).replace('.', ',');
/** Relations du pays joué touchées quand un pays de la zone euro est visé. */
const RELATION_PAYS_EURO = { DE: 'allemagne', FR: 'france', IT: 'italie', ES: 'espagne', AT: 'frugaux', FI: 'frugaux', NL: 'frugaux' };
/**
 * Options : ampleur de l'effort obtenu (points de PIB de solde visé, hypothèse
 * de jeu), chances de départ, réactions, engagement demandé au pays joué
 * (points de déficit en moins sur sa propre trajectoire européenne).
 */
const EFFORTS_DEFICITS = {
  pacte: {
    ampleur: 0.5, base: 0.45, ue: 5, frugaux: 4, irritation: -2, credibilite: 0.05, influence: 1, engagement: 0.3,
    texteSucces: 'Le Conseil adopte un pacte de consolidation coordonnée : chaque pays en déficit excessif, le vôtre compris, accélère sa trajectoire.',
    texteEchec: 'Les partenaires refusent un effort simultané en pleine montée des dépenses de défense.',
  },
  procedures: {
    ampleur: 0.4, base: 0.4, ue: 3, frugaux: 6, irritation: -4, credibilite: 0.03, influence: 0.5, engagement: 0.2,
    texteSucces: 'La Commission et le Conseil appliquent strictement les procédures pour déficit excessif, y compris à votre pays.',
    texteEchec: 'Le Conseil préfère la souplesse : la clause dérogatoire pour la défense couvre une grande partie des dépassements.',
  },
  bilateral: {
    ampleur: 0.6, base: 0.3, ue: 0, frugaux: 2, irritation: -6, credibilite: 0, influence: -0.5, engagement: 0, nombre: 3,
    texteSucces: 'Sous la pression, les trois pays aux plus gros déficits annoncent des économies supplémentaires.',
    texteEchec: 'Les capitales visées dénoncent une ingérence et resserrent les rangs contre votre pays.',
  },
};
const OPTIONS_DEFICITS = [
  { id: 'pacte', court: 'pacte', nom: 'Proposer un pacte de consolidation coordonnée, votre pays compris (il devra réduire son propre déficit plus vite)' },
  { id: 'procedures', court: 'procédures', nom: 'Demander l\'application stricte des procédures pour déficit excessif, à tous' },
  { id: 'bilateral', court: 'bilatéral', nom: 'Faire pression sur les trois pays aux plus gros déficits' },
];

/** Partenaires de la zone euro au-delà de 3 % de déficit (constaté ou visé), hors pays joué, du plus gros déficit au plus petit. */
export function partenairesEnDeficit(e) {
  const c = e.classements;
  if (!c?.euro) return [];
  return c.euro.filter((p) => p.id !== c.joue && (p.solde < -3 || p.soldeVise < -3)).sort((a, b) => a.solde - b.solde);
}
/** Pays visés par l'option. */
export function ciblesDeficits(e, o) {
  const liste = partenairesEnDeficit(e);
  return o === 'bilateral' ? liste.slice(0, EFFORTS_DEFICITS.bilateral.nombre) : liste;
}
/** Relations touchées par une démarche visant ces pays (une seule fois par relation : l'Autriche et la Finlande comptent pour les « frugaux »). */
function relationsVisees(e, cibles) {
  return [...new Set(cibles.map((c) => RELATION_PAYS_EURO[c.id]).filter((cle) => cle && cle !== e.pays))];
}
/** Poids des pays visés dans le PIB de la zone euro (hors pays joué). */
function poidsCibles(e, cibles) {
  const autres = e.classements.euro.filter((p) => p.id !== e.classements.joue);
  const total = autres.reduce((s, p) => s + p.pib, 0);
  return total > 0 ? cibles.reduce((s, p) => s + p.pib, 0) / total : 0;
}
/**
 * Chances de succès : relations avec la Commission, le principal partenaire et
 * les « frugaux » ; exemplarité (un pays au déficit plus élevé que ceux qu'il
 * sermonne n'est pas entendu) ; contexte (pas d'austérité en pleine escalade).
 */
export function probabiliteDeficitsPartenaires(e, o) {
  const r = e.international.relations;
  const allie = nomPartenaireAllie(e);
  const deficit = e.finances.deficitRatio;
  const autres = partenairesEnDeficit(e);
  const moyenne = autres.length ? autres.reduce((s, p) => s - p.solde, 0) / autres.length : 3;
  let p = (EFFORTS_DEFICITS[o] ?? EFFORTS_DEFICITS.pacte).base + ((r.ue ?? 0) + (r[allie] ?? 0) + (r.frugaux ?? 0)) / 600;
  p -= 0.06 * Math.max(0, deficit - 3);
  if (deficit > moyenne) p -= 0.1;
  if (deficit <= 3) p += 0.1;
  if (e.monde.conflit === 'escalade') p -= 0.1;
  return p;
}

const ACTIONS_EUROPEENNES = [
  {
    id: 'contrat_gnl',
    nom: 'Signer un contrat de gaz naturel liquéfié à long terme',
    cout: 1,
    description: (e) => (e.trimestre.annee <= 2027
      ? 'Sécuriser des livraisons de GNL alors que les flux du Golfe ont chuté d\'environ 80 % et que les stocks européens abordent l\'hiver 2026-2027 au plus bas depuis 2011.'
      : 'Sécuriser des livraisons de GNL pour plusieurs années, à un prix négocié plutôt qu\'au cours du jour.'),
    options: [
      { id: 'etatsUnis', nom: 'avec les États-Unis' },
      { id: 'norvege', nom: 'avec la Norvège' },
      { id: 'golfe', nom: 'avec le Qatar (si le détroit d\'Ormuz rouvre)' },
    ],
    probabilite: (e, o) => {
      const base = o === 'golfe' ? (e.monde.conflit === 'actif' || e.monde.conflit === 'escalade' ? 0.25 : 0.7) : 0.65;
      return base + (e.international.relations[o] ?? 0) / 250;
    },
    succes: (e, o) => ({
      relations: { [o]: 10 },
      modificateurs: [{ type: 'facteurEnergie', valeur: o === 'golfe' ? 0.93 : 0.95, duree: 12 }],
      opinion: { jeunes: o === 'etatsUnis' ? -1 : 0 },
      texte: `Contrat signé : le prix de l'énergie payé par le pays baisse d'environ ${o === 'golfe' ? 7 : 5} % pendant 3 ans. Le gaz de schiste américain reste critiqué par les écologistes.`,
    }),
    echec: (e, o) => ({ relations: { [o]: -3 }, texte: 'Les négociations échouent : les volumes disponibles sont déjà réservés par des acheteurs asiatiques.' }),
  },
  {
    id: 'achats_groupes',
    nom: 'Lancer des achats groupés de gaz au niveau européen',
    cout: 1,
    description: 'Mutualiser les achats de gaz entre États membres pour peser face aux vendeurs (sur le modèle de la plateforme européenne créée en 2022).',
    probabilite: (e) => 0.7 + (e.international.relations.ue ?? 0) / 300,
    succes: () => ({ relations: { ue: 5 }, influence: 1, modificateurs: [{ type: 'facteurEnergie', valeur: 0.97, duree: 8 }], texte: 'Les achats groupés réduisent d\'environ 3 % la facture énergétique pendant deux ans.' }),
    echec: () => ({ relations: { ue: -1 }, texte: 'Plusieurs États préfèrent leurs contrats bilatéraux : l\'initiative s\'enlise.' }),
  },
  {
    id: 'pret_safe',
    nom: 'Financer des équipements de défense par le prêt européen SAFE',
    cout: 0,
    unique: true,
    condition: (e) => (e.statique.pretSAFE ?? 0) > 0,
    description: 'La France dispose d\'une enveloppe de 15,09 Md€ de prêts européens SAFE pour des achats de défense (source : France Épargne). L\'UE emprunte à un taux proche de celui de l\'Allemagne : chaque euro emprunté ainsi coûte moins cher en intérêts qu\'une OAT.',
    probabilite: () => 1,
    succes: (e) => ({ relations: { ue: 3, pologne: 2 }, safe: e.statique.pretSAFE, texte: `${e.statique.pretSAFE.toFixed(1).replace('.', ',')} Md€ de dette de défense financés au taux européen : les intérêts économisés réduisent la charge de la dette.` }),
    echec: () => ({}),
  },
  {
    id: 'clause_derogatoire',
    nom: 'Demander l\'activation de la clause dérogatoire nationale pour la défense',
    cout: 1,
    unique: true,
    condition: (e) => e.statique.regles.ue?.pde && !e.statique.regles.ue.clauseDerogatoireDefense,
    description: 'Les règles européennes permettent d\'exclure de l\'évaluation, dans la limite de 1,5 point de PIB, les hausses de dépenses de défense. Cela desserre la trajectoire exigée, mais n\'efface pas la dette.',
    probabilite: (e) => 0.55 + (e.international.relations.ue ?? 0) / 200,
    succes: () => ({ relations: { ue: 2, frugaux: -5 }, credibilite: -0.05, regles: (r) => { r.ue.clauseDerogatoireDefense = true; }, texte: 'La Commission accepte : les hausses de dépenses de défense (jusqu\'à 1,5 point de PIB) ne comptent plus dans l\'évaluation de la trajectoire.' }),
    echec: () => ({ relations: { ue: -3 }, credibilite: -0.05, texte: 'La Commission demande d\'abord un plan crédible de réduction du déficit hors défense.' }),
  },
  {
    id: 'emprunt_commun',
    nom: 'Proposer un grand emprunt européen pour la défense et l\'énergie',
    cout: 2,
    unique: true,
    description: (e) => `Un emprunt commun (comme le plan de relance de 2020) financerait des dépenses européennes de défense et d'énergie. Les pays du Sud y sont favorables ; ${e.pays === 'allemagne' ? 'les « frugaux » y sont réticents, comme une partie de vos propres électeurs. Une proposition venue de Berlin changerait la donne' : 'l\'Allemagne et les « frugaux » y sont réticents'}.`,
    probabilite: (e) => {
      const allie = nomPartenaireAllie(e);
      let p = 0.12 + 0.003 * (e.international.relations[allie] ?? 0) + 0.002 * (e.international.relations.frugaux ?? 0);
      if (e.monde.energie > 180) p += 0.1;                // la crise rapproche les positions
      if (e.monde.conflit === 'escalade') p += 0.1;
      if (e.pays === 'allemagne') p += 0.25;              // une proposition allemande change la donne
      return p;
    },
    succes: (e) => {
      const part = e.pays === 'allemagne' ? 0.25 : 0.17;   // part du pays dans les dépenses financées (poids économique)
      const montant = 50 * part;                           // programme de 50 Md€/an (hypothèse)
      return {
        relations: { ue: 10, italie: 10, espagne: 10, pologne: 8, frugaux: -10, [nomPartenaireAllie(e)]: e.pays === 'france' ? -3 : 10 },
        influence: 8,
        modificateurs: [{ type: 'recettes', valeur: montant, duree: 16 }, { type: 'recettes', valeur: -montant * 0.3, duree: 99, delai: 16 }],
        opinion: e.pays === 'allemagne' ? { retraites: -3, salaries: -2, entrepreneurs: -1 } : { jeunes: 2 },
        texte: `Accord européen : ${montant.toFixed(1).replace('.', ',')} Md€ par an de dépenses de défense et d'énergie financés par l'UE pendant 4 ans, à rembourser ensuite en partie par des contributions accrues.`,
      };
    },
    echec: (e) => ({ relations: { frugaux: -5, [nomPartenaireAllie(e)]: -4 }, influence: -2, texte: `${e.pays === 'allemagne' ? 'La Haye et Vienne' : 'Berlin et La Haye'} bloquent la proposition : pas de nouvelle dette commune.` }),
  },
  {
    id: 'deficits_partenaires',
    nom: 'Demander aux partenaires européens de réduire leurs déficits',
    cout: 2,
    // Pays de la zone euro uniquement (les classements suivent ses 21 membres) ; pas plus d'une démarche réussie tous les deux ans
    condition: (e) => !!e.classements && e.statique.zoneEuro !== false && partenairesEnDeficit(e).length > 0
      && !e.international.actionsRealisees.some((x) => x.id === 'deficits_partenaires' && x.reussite && e.tour - x.tour < 8),
    description: (e) => {
      const liste = partenairesEnDeficit(e);
      const chances = OPTIONS_DEFICITS.map((o) => `${o.court} ${Math.round(100 * Math.min(0.98, Math.max(0.02, probabiliteDeficitsPartenaires(e, o.id))))} %`).join(', ');
      return `Depuis la réforme des règles budgétaires de 2024, chaque pays suit une trajectoire de dépenses négociée avec la Commission ; au-delà de 3 % du PIB de déficit, le Conseil peut ouvrir une procédure pour déficit excessif (dix pays fin 2026 : Roumanie, Belgique, France, Hongrie, Italie, Pologne, Slovaquie, Autriche, Finlande, Bulgarie ; la Commission propose de durcir celles de la Bulgarie et de la Hongrie). Un État ne peut rien imposer à un autre : il peut seulement pousser au Conseil des ministres des finances, proposer une démarche commune ou faire pression. `
        + `Votre déficit est de ${virgule(e.finances.deficitRatio)} % du PIB : plus il dépasse celui des autres, moins la demande est crédible. Et des efforts simultanés freinent la demande européenne, qui achète plus de la moitié de nos exportations (leçon de 2011-2013). En 2026, le réarmement fait remonter le déficit de l'Union à 3,6 % du PIB et celui de l'Allemagne au-delà de 4 % (prévisions de la Commission). `
        + `Pays de la zone euro au-delà de 3 % (constaté ou prévu) : ${liste.map((p) => `${p.nom} ${virgule(-p.solde)} %${p.soldeVise < p.solde - 0.1 ? ` (vers ${virgule(-p.soldeVise)} %)` : ''}`).join(', ')}. Chances estimées : ${chances}.`;
    },
    options: OPTIONS_DEFICITS.map(({ id, nom }) => ({ id, nom })),
    probabilite: (e, o) => probabiliteDeficitsPartenaires(e, o),
    succes: (e, o) => {
      const cibles = ciblesDeficits(e, o);
      const p = EFFORTS_DEFICITS[o] ?? EFFORTS_DEFICITS.pacte;
      const relations = { ue: p.ue, frugaux: p.frugaux };
      for (const cle of relationsVisees(e, cibles)) relations[cle] = (relations[cle] ?? 0) + p.irritation;
      const annee = e.trimestre.annee;
      // Moins de demande chez nos clients : exportations un peu plus faibles pendant trois ans
      const poids = poidsCibles(e, cibles);
      // (multiplicateur budgétaire × élasticité des importations ≈ 1,2 ; 45 % de nos exportations vont à la zone euro)
      const partExport = -p.ampleur * 1.2 * 0.45 * poids;
      // Activité : exportations ≈ un tiers du PIB, dont 70 % de valeur ajoutée nationale ; impulsion trimestrielle
      // qui, avec la persistance de l'écart de production (0,8), culmine vers partExport × 0,23 point de PIB
      const impulsion = partExport * 0.05;
      return {
        effortsPartenaires: { ampleur: p.ampleur, pays: cibles.map((c) => c.id) },
        relations, credibilite: p.credibilite, influence: p.influence,
        modificateurs: [{ type: 'partExport', valeur: partExport, duree: 12 }, { type: 'exportDurable', valeur: impulsion, duree: 12 }],
        // Pacte commun ou application stricte des règles : la trajectoire exigée de la France se resserre aussi
        regles: p.engagement ? (r) => { if (r.ue?.pde && r.ue.cibleDeficit) for (const a of Object.keys(r.ue.cibleDeficit)) if (Number(a) > annee) r.ue.cibleDeficit[a] = Math.max(0, Math.round((r.ue.cibleDeficit[a] - p.engagement) * 10) / 10); } : undefined,
        texte: `${p.texteSucces} Pays concernés : ${cibles.map((c) => c.nom).join(', ')} (solde visé relevé de ${virgule(p.ampleur)} point de PIB).${p.engagement ? ` Votre propre trajectoire européenne se resserre de ${virgule(p.engagement)} point par an.` : ''} Leur demande ralentit un peu : exportations ${virgule(partExport, 2)} % pendant trois ans (environ ${virgule(partExport * 0.23, 2)} % de PIB au plus fort).`,
      };
    },
    echec: (e, o) => {
      const p = EFFORTS_DEFICITS[o] ?? EFFORTS_DEFICITS.pacte;
      const relations = { ue: -1 };
      for (const cle of relationsVisees(e, ciblesDeficits(e, o))) relations[cle] = (relations[cle] ?? 0) - 2;
      return { relations, influence: -1, credibilite: -0.02, texte: e.finances.deficitRatio > 3 ? `« Commencez par balayer devant votre porte » : avec un déficit de ${virgule(e.finances.deficitRatio)} % du PIB, la demande n'est pas entendue. ${p.texteEchec}` : p.texteEchec };
    },
  },
  {
    id: 'cfp',
    nom: 'Fixer sa position dans la négociation du budget européen 2028-2034',
    cout: 1,
    unique: true,
    condition: (e) => e.trimestre.annee >= 2027,
    // Sources : IW (contribution nette allemande en 2025), aktiencheck.de et 20 Minuten (sommets de novembre et décembre 2026)
    description: (e) => `La Commission propose environ 2 000 Md€ sur sept ans. ${e.trimestre.annee === 2027 ? 'En novembre 2026, le sommet extraordinaire a échoué sur une base de 1 781 Md€ ; la discussion reprend en janvier. ' : ''}${e.pays === 'allemagne'
      ? 'Votre pays est le premier contributeur net (14,9 Md€ en 2025, soit 178 € par habitant). Avec les Pays-Bas, la Suède, l\'Autriche, le Danemark, la Finlande et la Belgique, il demande un budget plus petit.'
      : 'La France est contributrice nette (environ 9,5 Md€ par an selon l\'IRIS) mais première bénéficiaire de la PAC en volume. L\'Allemagne et six autres pays demandent des coupes.'}`,
    options: [
      { id: 'defendre_pac', nom: 'Défendre la politique agricole commune' },
      { id: 'accepter_coupes', nom: 'Accepter des coupes pour réduire sa contribution' },
      { id: 'ressources_propres', nom: 'Créer de nouvelles ressources propres (taxe carbone aux frontières, numérique)' },
    ],
    probabilite: () => 0.75,
    succes: (e, o) => {
      // L'Allemagne finance près d'un quart du budget, la France un peu moins d'un cinquième : les mêmes décisions y pèsent plus lourd
      const k = e.pays === 'allemagne' ? 1.4 : 1;
      if (o === 'defendre_pac') return { relations: { frugaux: -6, ue: 2 }, modificateurs: [{ type: 'recettes', valeur: -2 * k, duree: 99, delai: 5 }, { type: 'effetPAC', valeur: 0.05, duree: 99, delai: 5 }], opinion: { agriculteurs: 8 }, texte: `La PAC est préservée, mais la contribution nationale augmente d'environ ${virgule(2 * k, k === 1 ? 0 : 1)} Md€ par an à partir de 2028.` };
      if (o === 'accepter_coupes') {
        // Un budget européen déjà réduit grâce à la réforme « contribution au budget européen » n'est pas compté deux fois
        const deja = coupesDejaObtenues(e);
        const valeur = Math.max(0, 3 * k - deja);
        return { relations: { frugaux: 8, ue: -3 }, modificateurs: [{ type: 'recettes', valeur, duree: 99, delai: 5 }, { type: 'effetPAC', valeur: -0.08 * valeur / (3 * k), duree: 99, delai: 5 }], opinion: { agriculteurs: -8 * Math.max(0.25, valeur / (3 * k)) }, texte: deja ? `Les coupes rejoignent celles déjà obtenues avec les pays frugaux : environ ${virgule(valeur)} Md€ par an de contribution en moins en plus des ${virgule(deja)} Md€ acquis.` : `La contribution baisse d'environ ${virgule(3 * k, k === 1 ? 0 : 1)} Md€ par an, au prix d'une PAC réduite.` };
      }
      return { relations: { ue: 6, etatsUnis: -5, chine: -3 }, influence: 2, modificateurs: [{ type: 'recettes', valeur: 1.5 * k, duree: 99, delai: 5 }], texte: 'De nouvelles ressources propres allègent les contributions nationales. Washington dénonce la taxe numérique.' };
    },
    echec: () => ({ texte: 'Les négociations sont repoussées : le cadre actuel est prolongé.' }),
  },
  {
    id: 'mercosur',
    nom: 'Prendre position sur l\'accord commercial UE-Mercosur',
    cout: 1,
    unique: true,
    // Sources : Parlement européen (21 janvier 2026, saisine de la Cour de justice), The Rio Times (application provisoire)
    description: (e) => `Approuvé à la majorité qualifiée en janvier 2026 malgré ${e.pays === 'france' ? 'l\'opposition française' : 'l\'opposition de Paris'}, son volet commercial s'applique à titre provisoire depuis le 1er mai${e.trimestre.annee <= 2027 ? ', en attendant l\'avis de la Cour de justice demandé par le Parlement européen' : ' 2026'}. Il ouvre des débouchés à l'industrie (automobile, machines) mais inquiète les éleveurs.`,
    options: [
      { id: 'soutenir', nom: 'Soutenir l\'application de l\'accord' },
      { id: 'bloquer', nom: 'Tenter de bloquer (Cour de justice, Parlement européen)' },
      { id: 'clause', nom: 'Négocier une clause de sauvegarde agricole' },
    ],
    probabilite: (e, o) => (o === 'bloquer' ? 0.35 : o === 'clause' ? 0.55 : 0.9),
    succes: (e, o) => {
      const fr = e.pays === 'france';
      if (o === 'soutenir') return { relations: { mercosur: 15, espagne: 5, [nomPartenaireAllie(e)]: fr ? 6 : 3 }, modificateurs: [{ type: 'export', valeur: fr ? 0.08 : 0.15 }, { type: 'effetPAC', valeur: -0.04, duree: 99 }], opinion: { agriculteurs: fr ? -12 : -6, entrepreneurs: 3 }, grief: { agriculteurs: fr ? 8 : 4 }, texte: 'L\'accord s\'applique : gains pour les exportateurs, colère des éleveurs.' };
      if (o === 'bloquer') return { relations: { mercosur: -15, espagne: -5, ue: -5, [nomPartenaireAllie(e)]: -6 }, modificateurs: [{ type: 'export', valeur: -0.04 }], opinion: { agriculteurs: 8 }, texte: 'L\'application est suspendue dans l\'attente de la Cour de justice.' };
      return { relations: { mercosur: -3, ue: 2 }, modificateurs: [{ type: 'export', valeur: 0.04 }], opinion: { agriculteurs: 3 }, texte: 'Une clause de sauvegarde permet de suspendre les importations de bœuf en cas de chute des prix.' };
    },
    echec: (e, o) => ({ relations: { ue: -2 }, opinion: o === 'bloquer' ? { agriculteurs: -4 } : {}, texte: 'La manœuvre échoue : l\'accord s\'applique sans contrepartie.' }),
  },
  {
    id: 'aide_ukraine',
    nom: 'Augmenter l\'aide militaire à l\'Ukraine (+3 Md€ par an pendant 2 ans)',
    cout: 1,
    description: (e) => (e.trimestre.annee <= 2027
      ? `Les Européens et le Canada se sont engagés à 70 Md€ d'aide militaire pour 2026-2027. ${e.pays === 'allemagne' ? 'Votre pays' : 'L\'Allemagne'} prévoit 11,5 Md€ en 2026 et 11,6 Md€ en 2027.`
      : 'Les États-Unis ne donnent plus d\'armes depuis 2025 : l\'essentiel de l\'aide militaire vient d\'Europe.'),
    probabilite: () => 1,
    succes: () => ({ relations: { ukraine: 15, pologne: 8, etatsUnis: 4, royaumeUni: 5 }, influence: 4, modificateurs: [{ type: 'depense', poste: 'defense', valeur: 3, duree: 8 }], opinion: { retraites: -1, jeunes: 1 }, texte: 'L\'aide supplémentaire renforce la position du pays dans la coalition de soutien.' }),
    echec: () => ({}),
  },
  {
    id: 'tarifs_usa',
    nom: 'Négocier sur les droits de douane avec les États-Unis',
    cout: 1,
    // Sources : The Next Web (vote du Parlement européen), Wiley et KPMG (procédure « Section 301 » du 25 novembre 2026)
    description: (e) => `${e.trimestre.annee <= 2029
      ? 'L\'accord de Turnberry, appliqué depuis le 1er juillet 2026, plafonne à 15 % les droits américains sur la plupart des produits européens ; ceux en acier et en aluminium peuvent payer jusqu\'à 50 %.'
      : 'L\'accord de Turnberry, qui plafonnait à 15 % les droits américains, était prévu jusqu\'à la fin de 2029 : tout est à renégocier.'}${e.trimestre.annee <= 2027 ? ' Washington prépare de nouvelles surtaxes contre les « surcapacités ».' : ''} ${e.pays === 'allemagne' ? 'Votre excédent avec les États-Unis atteignait 51,9 Md€ en 2025.' : 'L\'Allemagne, dont l\'excédent avec les États-Unis atteignait 51,9 Md€ en 2025, est la plus exposée.'}`,
    options: [
      { id: 'concessions', nom: 'Faire des concessions (achats de GNL et d\'armement américains)' },
      { id: 'riposte', nom: 'Riposter avec des contre-mesures européennes' },
      { id: 'front_europeen', nom: 'Négocier en bloc derrière la Commission' },
    ],
    probabilite: (e, o) => (o === 'front_europeen' ? 0.5 + (e.international.relations.ue ?? 0) / 200 : o === 'concessions' ? 0.7 : 0.6),
    succes: (e, o) => {
      if (o === 'concessions') return { relations: { etatsUnis: 10, ue: -3 }, influence: -2, modificateurs: [{ type: 'export', valeur: e.pays === 'allemagne' ? 0.15 : 0.06 }, { type: 'facteurEnergie', valeur: 0.98, duree: 8 }], texte: 'Washington réduit certains droits de douane en échange d\'achats américains.' };
      if (o === 'riposte') return { relations: { etatsUnis: -15, ue: 4 }, influence: 2, modificateurs: [{ type: 'export', valeur: -0.08 }], chocs: { salaries: 1 }, texte: 'L\'escalade commerciale pénalise les exportateurs des deux côtés.' };
      return { relations: { ue: 6, etatsUnis: 3 }, influence: 2, modificateurs: [{ type: 'export', valeur: 0.06 }], texte: 'La Commission obtient un accord partiel au nom des Vingt-Sept.' };
    },
    echec: () => ({ relations: { etatsUnis: -4 }, modificateurs: [{ type: 'export', valeur: -0.03 }], texte: 'Pas d\'accord : les droits de douane restent en place.' }),
  },
  {
    id: 'partenariat_industriel',
    nom: 'Lancer un grand projet industriel franco-allemand (défense, batteries, IA)',
    cout: 2,
    description: 'Partager les coûts de recherche avec le partenaire. Ces projets sont souvent ralentis par les rivalités industrielles (avion de combat SCAF, char du futur).',
    probabilite: (e) => 0.35 + (e.international.relations[nomPartenaireAllie(e)] ?? 0) / 150,
    succes: (e) => ({ relations: { [nomPartenaireAllie(e)]: 10 }, influence: 3, modificateurs: [{ type: 'depense', poste: 'recherche', valeur: 1, duree: 20 }, { type: 'potentiel', valeur: 0.03, duree: 99, delai: 8 }], texte: 'Projet lancé : 2 Md€ par an de recherche, dont la moitié payée par le partenaire.' }),
    echec: (e) => ({ relations: { [nomPartenaireAllie(e)]: -6 }, texte: 'Désaccord sur le partage industriel : le projet est gelé.' }),
  },
  {
    id: 'sommet',
    nom: 'Organiser un sommet bilatéral',
    cout: 1,
    description: 'Améliorer la relation avec un partenaire clé.',
    options: [
      { id: 'allie', nom: 'avec le principal partenaire européen' },
      { id: 'etatsUnis', nom: 'avec les États-Unis' },
      { id: 'chine', nom: 'avec la Chine' },
      { id: 'afrique', nom: 'avec l\'Union africaine' },
    ],
    probabilite: () => 0.85,
    succes: (e, o) => {
      const cible = o === 'allie' ? nomPartenaireAllie(e) : o;
      const effets = { relations: { [cible]: 8 }, influence: 1, texte: 'Le sommet se conclut par une déclaration commune.' };
      if (o === 'chine') effets.relations.etatsUnis = -3;
      return effets;
    },
    echec: (e, o) => ({ relations: { [o === 'allie' ? nomPartenaireAllie(e) : o]: -2 }, texte: 'Le sommet tourne court sur un désaccord public.' }),
  },
  {
    id: 'aide_developpement',
    nom: 'Augmenter l\'aide au développement (+2 Md€ par an)',
    cout: 1,
    description: 'Renforcer les partenariats avec l\'Afrique et l\'influence internationale. Mesure peu populaire en période de restrictions budgétaires.',
    probabilite: () => 1,
    succes: () => ({ relations: { afrique: 12 }, influence: 3, modificateurs: [{ type: 'depense', poste: 'affairesEtrangeres', valeur: 2, duree: 99 }], opinion: { retraites: -1, salaries: -0.5 }, texte: 'L\'aide au développement augmente de 2 Md€ par an.' }),
    echec: () => ({}),
  },
  {
    id: 'investissements_chinois',
    nom: 'Accueillir une usine chinoise de batteries ou de véhicules électriques',
    cout: 1,
    description: 'Des emplois industriels et un transfert de savoir-faire, mais une dépendance accrue et des tensions avec Washington.',
    probabilite: (e) => 0.6 + (e.international.relations.chine ?? 0) / 200,
    succes: () => ({ relations: { chine: 10, etatsUnis: -8, ue: -2 }, influence: -1, modificateurs: [{ type: 'export', valeur: 0.05 }, { type: 'potentiel', valeur: 0.02, duree: 99, delai: 6 }], opinion: { salaries: 1 }, texte: 'L\'usine créera environ 3 000 emplois. Washington s\'inquiète.' }),
    echec: () => ({ relations: { chine: -3 }, texte: 'Le groupe chinois choisit finalement un autre pays européen.' }),
  },
];

/** Toutes les actions ; `pays` : qui peut les engager. */
export const ACTIONS_DIPLOMATIQUES = [
  ...ACTIONS_EUROPEENNES.map((a) => ({ pays: ['france', 'allemagne'], ...a })),
  ...ACTIONS_AMERICAINES,
];
