import React, { useMemo, useState } from 'react';
import GraphiqueLignes from '../composants/GraphiqueLignes.jsx';
import Info from '../composants/Info.jsx';
import PolitiqueNucleaire from './PolitiqueNucleaire.jsx';
import {
  resumeElectricite, reacteursFrance, projeterElectricite, leviersElectricite, nombreDecisionsNucleaire, resumeCommerce,
  OBJECTIFS_PPE3, DEPART_ELECTRICITE, SOURCES_ENERGIE, SOURCES_NUCLEAIRE, REPERES_ELECTRICITE,
} from '../../engine/index.js';
import { nombre, pct, signe, classeVariation, devise, md } from '../format.js';

/** Six familles pour la barre du mix (couleurs validées pour le daltonisme, en clair et en sombre). */
const GROUPES = [
  { id: 'nucleaire', nom: 'Nucléaire', filieres: ['nucleaire'] },
  { id: 'hydraulique', nom: 'Hydraulique', filieres: ['hydraulique'] },
  { id: 'eolien', nom: 'Éolien', filieres: ['eolienTerrestre', 'eolienMer'] },
  { id: 'solaire', nom: 'Solaire', filieres: ['solaire'] },
  { id: 'bio', nom: 'Bioénergies et autres', filieres: ['bioenergies', 'autres'] },
  { id: 'fossiles', nom: 'Gaz et charbon', filieres: ['gaz', 'charbon'] },
];
const NOMS_FILIERES = { nucleaire: 'Nucléaire', hydraulique: 'Hydraulique', eolienTerrestre: 'Éolien terrestre', eolienMer: 'Éolien en mer', solaire: 'Solaire', bioenergies: 'Bioénergies', autres: 'Autres (déchets, fioul…)', gaz: 'Gaz', charbon: 'Charbon et lignite' };

const regrouper = (production) => GROUPES.map((g) => ({ ...g, valeur: g.filieres.reduce((s, f) => s + (production[f] ?? 0), 0) }));
const twh = (x, d = 0) => `${nombre(x, d)} TWh`;
/** Foyers alimentés par une quantité d'électricité (consommation moyenne d'un foyer). */
const foyers = (t) => {
  const n = t * 1e6 / REPERES_ELECTRICITE.mwhParFoyer;
  const affiche = nombre(n / 1e6, 1);
  return n >= 0.95e6 ? `${affiche} million${Number(affiche.replace(',', '.')) >= 2 ? 's' : ''} de foyers` : `${nombre(Math.round(n / 1e4) * 1e4, 0)} foyers`;
};
/** Habitants dont les émissions annuelles (territoriales) équivalent à une quantité de CO2. */
const habitants = (mt, partie) => {
  const parHabitant = (partie.climat?.emissions ?? 364) / (POPULATIONS[partie.pays] ?? 69.1);
  const n = Math.abs(mt) / parHabitant;
  const affiche = nombre(n, 1);
  return n >= 0.95 ? `les émissions de ${affiche} million${Number(affiche.replace(',', '.')) >= 2 ? 's' : ''} d'habitants` : `les émissions de ${nombre(Math.round(n * 1000) * 1000, 0)} habitants`;
};
const POPULATIONS = { france: 69.1, allemagne: 83.5, etatsUnis: 341.8 };

/** Nombre de décisions énergétiques en préparation (badge de l'onglet). */
export function nombreDecisionsEnergie(d) {
  if (!d) return 0;
  return Object.keys(d.rythmes ?? {}).length + (d.fermer?.length ?? 0) + (d.hausse?.length ?? 0)
    + Object.keys(d.securite ?? {}).length + (d.charbon ? 1 : 0) + (d.gaz ? 1 : 0) + (d.credits !== undefined ? 1 : 0) + (d.nucleaireNeuf ? 1 : 0)
    + nombreDecisionsNucleaire(d);
}

/**
 * Énergie et électricité : mix de production, parc nucléaire réacteur par
 * réacteur (France), leviers de la programmation énergétique, sécurité
 * d'approvisionnement, projections jusqu'en 2050.
 */
export default function Energie({ partie, decisions, majDecisions, allerA }) {
  const r = resumeElectricite(partie);
  const dec = decisions.energie ?? {};
  const projections = useMemo(() => (partie.electricite ? projeterElectricite(partie, [2030, 2035, 2040, 2050], decisions.energie ?? null) : []), [partie, decisions.energie]);
  if (!r) return <div className="carte"><h2>Énergie et électricité</h2><p>Ce module n'est pas disponible pour ce pays.</p></div>;

  const st = partie.electricite;
  const { reel, ref } = st.dernier;
  const d = DEPART_ELECTRICITE[partie.pays];
  const france = partie.pays === 'france';
  const changer = (modif) => majDecisions((x) => {
    const suivant = { ...(x.energie ?? {}), ...modif };
    for (const [k, v] of Object.entries(suivant)) if (v === undefined || (typeof v === 'object' && v !== null && !Array.isArray(v) && Object.keys(v).length === 0) || (Array.isArray(v) && v.length === 0)) delete suivant[k];
    return { energie: Object.keys(suivant).length ? suivant : null };
  });
  const nbDecisions = nombreDecisionsEnergie(decisions.energie);

  return (
    <div className="pile energie">
      <h2>Énergie et électricité</h2>
      <p className="petit muet">
        {france
          ? 'La France produit l\'essentiel de son électricité avec 57 réacteurs nucléaires, complétés par les barrages, l\'éolien et le solaire. Vous fixez le rythme des renouvelables et de l\'électrification et la sécurité des hivers ; vous décidez, réacteur par réacteur, de prolonger ou de fermer, lancez de nouveaux EPR2 un par un et choisissez la politique des déchets. Le programme EPR2 lui-même se vote dans l\'onglet Réformes.'
          : partie.pays === 'allemagne'
            ? 'L\'Allemagne est sortie du nucléaire en avril 2023. Éolien et solaire produisent plus de la moitié de l\'électricité ; le charbon et le gaz assurent le reste et les hivers sans vent. Vous fixez le rythme des renouvelables, la sortie du charbon et les nouvelles centrales à gaz.'
            : 'Les États-Unis produisent leur électricité surtout au gaz, puis au nucléaire et au charbon ; les centres de données font repartir la consommation. Vous fixez le rythme des renouvelables, l\'avenir du charbon, les centrales à gaz, les crédits d\'impôt et un programme de nouveaux réacteurs.'}
      </p>

      <Indicateurs partie={partie} r={r} reel={reel} reference={ref} />
      <Actualite st={st} />
      {france && <Impact partie={partie} allerA={allerA} />}

      <div className="grille-2">
        <div className="carte pile">
          <h3 style={{ margin: 0 }}>Le mix électrique <Info texte="Production de chaque filière au rythme du dernier trimestre, ramenée à un an. Survolez ou parcourez au clavier les blocs pour le détail ; le tableau donne chaque filière et l'écart avec la référence." /></h3>
          <BarreMix groupes={regrouper(reel.production)} total={reel.total} />
          <p className="tres-petit muet" style={{ margin: 0 }}>
            {pct(reel.partBasCarbone, 1)} d'électricité bas carbone · {nombre(reel.intensite, 0)} g de CO2 par kWh
            {france ? ` (Allemagne : environ 300 g ; moyenne européenne : environ 200 g).` : '.'}
          </p>
          <TableauMix reel={reel} reference={ref} />
        </div>
        <Prix partie={partie} st={st} />
      </div>

      <div className="carte pile">
        <div className="ligne espace">
          <h3 style={{ margin: 0 }}>Vos leviers {nbDecisions > 0 && <span className="etiquette">{nbDecisions} en préparation</span>}</h3>
          {nbDecisions > 0 && <button type="button" className="bouton petit" onClick={() => majDecisions({ energie: null })}>Tout annuler</button>}
        </div>
        <p className="tres-petit muet" style={{ margin: 0 }}>Les décisions s'appliquent à la fin du semestre. Le tableau des projections, plus bas, montre déjà leurs effets jusqu'en 2050.</p>
        <Rythmes partie={partie} dec={dec} changer={changer} />
        {france && <SecuriteFrance partie={partie} dec={dec} changer={changer} />}
        {!france && <LeviersEtrangers partie={partie} dec={dec} changer={changer} />}
      </div>

      {france && <PolitiqueNucleaire partie={partie} decisions={decisions} dec={dec} changer={changer} allerA={allerA} />}
      {partie.pays === 'etatsUnis' && <NucleaireUS partie={partie} />}

      <Projections partie={partie} projections={projections} enPreparation={nbDecisions > 0} />
      <Comprendre pays={partie.pays} />

      <div className="carte pile">
        <h3 style={{ margin: 0 }}>Sources et hypothèses</h3>
        <p className="tres-petit muet" style={{ margin: 0 }}>
          Le jeu calcule trimestre par trimestre (deux fois par semestre) un bilan annuel moyen, sans simuler heure par heure : les pointes, les prix négatifs et les échanges sont approchés par des règles simples
          (facteurs de charge moyens, plafond d'exportation, marge lors d'un froid décennal). {france ? 'Les probabilités de décision de l\'ASNR, les' : partie.pays === 'etatsUnis' ? 'Les délais de l\'autorité de sûreté nucléaire (NRC), les' : 'Les'} coûts du soutien public et les réactions {france ? 'des Français' : 'de l\'opinion'} sont des hypothèses de jeu.
          Seul l'écart entre votre trajectoire et la référence (la politique en vigueur et les réformes adoptées, déjà chiffrées par ailleurs) touche l'économie du jeu.
        </p>
        <ul className="tres-petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
          {[...new Map([...(SOURCES_ENERGIE[partie.pays] ?? []), ...(france ? SOURCES_NUCLEAIRE : [])].map((s) => [s.url, s])).values()].map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.texte}</a></li>)}
        </ul>
      </div>
    </div>
  );
}

// ======================================================================
// CE QUE VOS DÉCISIONS CHANGENT (France)
// ======================================================================
/**
 * Bilan de vos décisions énergétiques sur le commerce extérieur, l'activité, le climat et le budget :
 * électricité vendue à l'étranger (et perdue faute de débouché), apport des réformes électriques, pétrole et
 * gaz évités, chantiers d'EPR2. Les réformes (EPR2, prolongation, interconnexions) sont comparées à un parc
 * « sans ces réformes » ; vos choix de l'onglet (rythmes, fermetures) à la trajectoire de référence.
 */
function Impact({ partie, allerA }) {
  const st = partie.electricite;
  const ech = st?.echanges;
  const c = resumeCommerce(partie);
  if (!ech || !c) return null;
  const ef = st.effets ?? {};
  const nu = st.nucleaire?.effets ?? {};
  const ae = c.apportsEnergie;
  const valeurPerdue = ech.ecretement * DEPART_ELECTRICITE.france.valeurExportations * ech.prix / 1000;
  const depenseChantiers = (nu.depenseChantiers ?? 0) + (nu.depenseProgramme ?? 0);
  const evitees = -(ef.emissions ?? 0);
  const total = c.apports.energie;
  const sature = ech.ecretement > 0.5;
  return (
    <div className="carte pile impact-energie">
      <div className="ligne espace">
        <h3 style={{ margin: 0 }}>Ce que vos décisions changent <Info texte="Effets de vos décisions énergétiques (onglet Énergie et réformes : EPR2, prolongation, interconnexions, électrification) au rythme du dernier trimestre, ramené à un an. Le commerce extérieur reprend ces montants dans la facture énergétique." /></h3>
        {allerA && <button type="button" className="lien petit" onClick={() => allerA('commerce')}>Voir le commerce extérieur</button>}
      </div>
      <div className="grille-tuiles">
        <div className={`tuile ${sature ? 'tuile-alerte' : ''}`}>
          <span className="libelle">Électricité vendue à l'étranger <Info texte="Exportations nettes, limitées par la capacité des lignes vers les voisins (plafond). Au-delà, l'électricité ne trouve pas d'acheteur : les réacteurs modulent, des éoliennes s'arrêtent, et le prix de gros baisse." /></span>
          <span className="valeur chiffres">{md(ech.valeur, 1)} par an</span>
          <span className="variation muet">{twh(ech.twh)} sur un plafond de {twh(ech.plafond)}{sature ? ` · ⚠ ${twh(ech.ecretement)} perdus faute de débouché (≈ ${md(valeurPerdue, 1)})` : ''}</span>
        </div>
        <div className="tuile">
          <span className="libelle">Apport de vos réformes électriques <Info texte="Ce que les EPR2 du programme, la prolongation du parc, les SMR et les interconnexions changent aux ventes d'électricité, par rapport au même parc sans ces réformes. Une production en plus sans débouché fait baisser les prix sans rien vendre de plus : l'apport peut être négatif." /></span>
          <span className={`valeur chiffres ${classeVariation(ef.apportReformes ?? 0, true, 2)}`}>{signe(ef.apportReformes ?? 0, 2, ' Md€')}</span>
          <span className="variation muet">{signe(ef.twhReformes ?? 0, 1, ' TWh exportés')}{ech.gwInterconnexions > 0.05 ? ` · ${nombre(ech.gwInterconnexions, 1)} GW de lignes nouvelles` : ''}</span>
        </div>
        <div className="tuile">
          <span className="libelle">Pétrole et gaz importés en moins <Info texte="Émissions évitées par vos décisions (électrification, réformes, politique industrielle) converties en pétrole et en gaz que la France n'achète plus. Électrifier une voiture ou un chauffage remplace environ 2,5 MWh de fossiles par MWh d'électricité." /></span>
          <span className={`valeur chiffres ${classeVariation(ae.fossiles, true, 2)}`}>{signe(ae.fossiles, 2, ' Md€')}</span>
          <span className="variation muet">{evitees > 0.05 ? `${nombre(evitees, 1)} Mt de CO2 évitées par vos choix d'électricité` : 'électrification au rythme de référence'}</span>
        </div>
        <div className="tuile">
          <span className="libelle">Chantiers d'EPR2 <Info texte="Dépenses des chantiers (programme voté et réacteurs lancés un par un) : préparation des sites puis génie civil et montage. Environ 4 000 emplois par milliard dépensé chaque année ; au plus fort, le chantier de la paire de Penly doit mobiliser jusqu'à 10 000 personnes." /></span>
          <span className="valeur chiffres">{depenseChantiers > 0.05 ? `${md(depenseChantiers, 1)} par an` : 'aucun'}</span>
          <span className="variation muet">{depenseChantiers > 0.05 ? `≈ ${nombre(Math.round((nu.emplois ?? 0) / 100) * 100, 0)} emplois · ${signe(nu.effetPIB ?? 0, 2, ' point')} de PIB à terme` : 'votez le programme ou lancez un réacteur'}</span>
        </div>
        <div className="tuile">
          <span className="libelle">Budget de l'État <Info texte="Aides à l'électrification au-delà du rythme de référence, soutien aux renouvelables et à la sécurité d'approvisionnement, indemnités de fermeture, bonification des prêts nucléaires. Le prêt aux réacteurs lancés un par un augmente la dette, pas le déficit." /></span>
          <span className="valeur chiffres">{md(ef.depenses ?? 0, 1)} par an</span>
          <span className="variation muet">{(nu.encours ?? 0) > 0.05 ? `prêt aux réacteurs lancés un par un : ${md(nu.encours, 1)}` : 'dépenses de vos décisions énergétiques'}</span>
        </div>
      </div>
      <p className="petit" style={{ margin: 0 }}>
        Au total, l'énergie apporte <strong className={`chiffres ${classeVariation(total, true, 1)}`}>{signe(total, 1, ' Md€')}</strong> par an au solde commercial
        {' '}(électricité {signe(ae.electricite, 1, ' Md€')}, pétrole et gaz {signe(ae.fossiles, 1, ' Md€')}, autres décisions {signe(ae.autres, 1, ' Md€')}).
        {sature
          ? " La France produit plus qu'elle ne peut vendre : sans débouché, un réacteur de plus ne rapporte rien. Deux leviers : électrifier les usages (rythme d'électrification ci-dessous), ce qui remplace du pétrole et du gaz importés, ou construire des lignes vers les voisins (réforme « Interconnexions électriques »)."
          : " Électrifier remplace du pétrole et du gaz importés ; chaque TWh consommé en France plutôt qu'exporté rapporte davantage au solde commercial quand il évite des fossiles."}
      </p>
    </div>
  );
}

// ======================================================================
// INDICATEURS
// ======================================================================
function Indicateurs({ partie, r, reel, reference: ref }) {
  const france = partie.pays === 'france';
  const d = DEPART_ELECTRICITE[partie.pays];
  // Valeur des exportations (France) : celle que retient le commerce extérieur (prix de gros, heures creuses)
  const recetteExport = partie.electricite?.echanges?.valeur ?? reel.exportations * (reel.prixGrosAnnuel ?? 0) / 1000;
  const parcs = france ? reacteursFrance(partie) : [];
  const nb = (s) => parcs.filter((x) => x.statut === s).length;
  const tarif = r.tarif;
  const facture = tarif ? tarif * REPERES_ELECTRICITE.mwhParFoyer * 1000 : null;
  const prixEuros = partie.pays === 'allemagne' ? (d.prixGrosDepart ?? 110) * reel.prixGros / 100 : null;
  return (
    <div className="grille-tuiles">
      <div className="tuile">
        <span className="libelle">Production <Info texte="Toute l'électricité produite dans le pays, au rythme du dernier trimestre ramené à un an. France 2025 : 547,5 TWh (RTE), un record depuis 2019." /></span>
        <span className="valeur chiffres">{twh(r.production)}</span>
        <span className="variation muet">par an · {pct(r.partBasCarbone, 0)} bas carbone</span>
      </div>
      <div className="tuile">
        <span className="libelle">Consommation <Info texte="Consommation intérieure (pertes et pompage compris) : logements, entreprises, industrie, transports. Ramenée au nombre d'habitants, elle donne un ordre de grandeur ; un foyer consomme à lui seul environ 4,7 MWh par an." /></span>
        <span className="valeur chiffres">{twh(reel.demande)}</span>
        <span className="variation muet">≈ {nombre(reel.demande / (POPULATIONS[partie.pays] ?? 69.1), 1)} MWh par habitant</span>
      </div>
      <div className="tuile">
        <span className="libelle">{reel.exportations >= 0 ? 'Exportations nettes' : 'Importations nettes'} <Info texte={france ? 'Solde des échanges avec les pays voisins. 92,3 TWh en 2025, un record (RTE) : la France est le premier exportateur d\'électricité en Europe.' : 'Solde des échanges avec les pays voisins (positif : le pays exporte plus qu\'il n\'importe).'} /></span>
        <span className="valeur chiffres">{twh(Math.abs(reel.exportations))}</span>
        <span className="variation muet">{france && reel.exportations > 0 ? `≈ ${nombre(recetteExport, 1)} Md€ de ventes par an` : signe(reel.exportations - ref.exportations, 1, ' TWh vs référence')}</span>
      </div>
      <div className="tuile">
        <span className="libelle">Prix de gros <Info texte={france ? 'Prix moyen de l\'électricité sur le marché de gros au dernier trimestre (plus haut l\'hiver). 61 €/MWh en moyenne en 2025 ; la guerre en Iran a fait remonter le gaz, et avec lui les prix européens.' : 'Prix moyen sur le marché de gros au dernier trimestre.'} /></span>
        <span className="valeur chiffres">{france ? `${nombre(reel.prixGros, 0)} €/MWh` : prixEuros !== null ? `${nombre(prixEuros, 0)} €/MWh` : `indice ${nombre(reel.prixGros, 0)}`}</span>
        <span className="variation muet">{france ? `moyenne annuelle ≈ ${nombre(reel.prixGrosAnnuel, 0)} €/MWh` : partie.pays === 'allemagne' ? 'ordre de grandeur' : '100 = 2025'}</span>
      </div>
      {france ? (
        <div className="tuile">
          <span className="libelle">Tarif réglementé <Info texte="Tarif bleu option base, taxes comprises (hors abonnement). Révisé en février et en août par la CRE : il suit lentement les prix de gros et le coût des réseaux. La facture d'un foyer moyen (4,7 MWh) en découle." /></span>
          <span className="valeur chiffres">{nombre(tarif * 100, 2)} c€/kWh</span>
          <span className="variation muet">≈ {nombre(Math.round(facture / 10) * 10, 0)} € par an pour un foyer moyen</span>
        </div>
      ) : (
        <div className="tuile">
          <span className="libelle">Prix de détail <Info texte="Indice du prix payé par les ménages (100 au départ) : il suit les prix de gros avec retard et le coût des réseaux." /></span>
          <span className="valeur chiffres">indice {nombre(r.prixDetail, 0)}</span>
          <span className="variation muet">100 au départ</span>
        </div>
      )}
      <div className="tuile">
        <span className="libelle">CO2 de l'électricité <Info texte="Émissions des centrales (gaz, charbon, part fossile des déchets), en grammes par kWh produit et en millions de tonnes par an." /></span>
        <span className="valeur chiffres">{nombre(reel.intensite, 0)} g/kWh</span>
        <span className="variation muet">{nombre(reel.emissions, 1)} Mt par an, autant que {habitants(reel.emissions, partie)}</span>
      </div>
      <div className={`tuile ${reel.marge < 2 ? 'tuile-alerte' : ''}`}>
        <span className="libelle">Marge d'hiver <Info texte={`Moyens disponibles moins la pointe de consommation lors d'un froid décennal (environ ${nombre(d.pointe, 0)} GW au départ). Sous 1,5 GW, une vague de froid déclenche des alertes ; sous zéro, des délestages. Les visites décennales sont programmées hors hiver.`} /></span>
        <span className={`valeur chiffres ${reel.marge < 0 ? 'negatif' : ''}`}>{signe(reel.marge, 1, ' GW')}</span>
        <span className="variation muet">{reel.marge < 0 ? '⚠ délestages possibles par grand froid' : reel.marge < 2 ? '⚠ hiver tendu' : 'hiver sous contrôle'}</span>
      </div>
      {france && (
        <div className="tuile">
          <span className="libelle">Réacteurs <Info texte="Réacteurs en service sur les 57 du parc (plus l'EPR de Flamanville, compté parmi eux), et les EPR2 neufs une fois raccordés au réseau. Les visites décennales immobilisent plusieurs mois les réacteurs qui atteignent 40, 50 ou 60 ans." /></span>
          <span className="valeur chiffres">{r.reacteurs + (r.epr2 ?? 0)}</span>
          <span className="variation muet">{r.epr2 > 0 ? `dont ${r.epr2} EPR2 neuf${r.epr2 > 1 ? 's' : ''} · ` : ''}{nb('vd')} en visite décennale · {nb('arret')} à l'arrêt · {nb('ferme')} fermé{nb('ferme') > 1 ? 's' : ''}</span>
        </div>
      )}
    </div>
  );
}

const DECISIONS = ['rythme', 'fermeture', 'hausse', 'securite', 'charbon', 'gaz', 'nucleaire', 'credits'];

/** Événements et décisions du dernier trimestre. */
function Actualite({ st }) {
  const items = [...(st.evenements ?? []).filter((x) => !x.discret), ...(st.faits ?? [])];
  if (!items.length) return null;
  const grave = (t) => ['delestage', 'defaut', 'asn_refus'].includes(t);
  return (
    <div className="pile">
      {items.map((x, i) => (
        <div key={i} className={`alerte ${grave(x.type) ? 'critique' : ['fin_defaut', 'asn_accord'].includes(x.type) ? 'bonne' : DECISIONS.includes(x.type) ? 'info' : ''}`} role="status">
          <span className="petit">{x.texte}</span>
        </div>
      ))}
    </div>
  );
}

// ======================================================================
// MIX
// ======================================================================
/** Barre segmentée (une famille par bloc), avec une ligne de lecture au survol et au clavier. */
function BarreMix({ groupes, total }) {
  const [survol, setSurvol] = useState(null);
  const visibles = groupes.filter((g) => g.valeur > total * 0.002);
  const lecture = survol ? visibles.find((g) => g.id === survol) : null;
  return (
    <div className="mix">
      <div className="mix-barre" role="list" aria-label={`Mix électrique : ${visibles.map((g) => `${g.nom} ${nombre(g.valeur / total * 100, 0)} %`).join(', ')}`}>
        {visibles.map((g) => {
          const part = g.valeur / total * 100;
          return (
            <div key={g.id} role="listitem" tabIndex={0} className={`mix-segment mix-${g.id}`} style={{ flexGrow: g.valeur }}
              aria-label={`${g.nom} : ${twh(g.valeur)} par an, ${nombre(part, 0)} %`}
              onMouseEnter={() => setSurvol(g.id)} onMouseLeave={() => setSurvol(null)} onFocus={() => setSurvol(g.id)} onBlur={() => setSurvol(null)}>
              {part >= 11 && <span>{nombre(part, 0)} %</span>}
            </div>
          );
        })}
      </div>
      <div className="mix-lecture tres-petit" aria-live="polite">
        {lecture
          ? <><strong className="chiffres">{twh(lecture.valeur)}</strong> par an · {nombre(lecture.valeur / total * 100, 1)} % · {lecture.nom}</>
          : <span className="muet">Survolez un bloc pour le détail.</span>}
      </div>
      <ul className="mix-legende tres-petit">
        {visibles.map((g) => <li key={g.id}><span className={`mix-pastille mix-${g.id}`} aria-hidden="true" />{g.nom}</li>)}
      </ul>
    </div>
  );
}

function TableauMix({ reel, reference: ref }) {
  const filieres = Object.keys(NOMS_FILIERES).filter((k) => (reel.production[k] ?? 0) > 0.05 || (ref.production[k] ?? 0) > 0.05);
  return (
    <details>
      <summary className="tres-petit">Voir le tableau par filière</summary>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance">
          <thead><tr><th>Filière</th><th className="nombre">Production (TWh/an)</th><th className="nombre">Capacité (GW)</th><th className="nombre">Écart avec la référence</th></tr></thead>
          <tbody>
            {filieres.map((k) => {
              const ecart = (reel.production[k] ?? 0) - (ref.production[k] ?? 0);
              const cap = k === 'eolienTerrestre' || k === 'eolienMer' || k === 'solaire' || k === 'hydraulique' || k === 'bioenergies' || k === 'gaz' || k === 'charbon' || k === 'nucleaire' ? reel.capacites?.[k] : null;
              return (
                <tr key={k}>
                  <td>{NOMS_FILIERES[k]}</td>
                  <td className="nombre chiffres">{nombre(reel.production[k] ?? 0, 1)}</td>
                  <td className="nombre chiffres">{cap !== null && cap !== undefined ? nombre(cap, 1) : '—'}</td>
                  <td className="nombre chiffres">{Math.abs(ecart) < 0.05 ? '—' : signe(ecart, 1)}</td>
                </tr>
              );
            })}
            <tr><td><strong>Total</strong></td><td className="nombre chiffres"><strong>{nombre(reel.total, 1)}</strong></td><td /><td className="nombre chiffres">{Math.abs(reel.total - ref.total) < 0.05 ? '—' : signe(reel.total - ref.total, 1)}</td></tr>
            {reel.ecretement > 0.05 && <tr><td colSpan={4} className="tres-petit muet">Excédent sans débouché : {nombre(reel.ecretement, 1)} TWh par an (modulation du nucléaire, éolien et solaire écrêtés).</td></tr>}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Prix de gros au fil des trimestres. */
function Prix({ partie, st }) {
  const france = partie.pays === 'france';
  const points = st.trimestres ?? [];
  const d = DEPART_ELECTRICITE[partie.pays];
  const valeur = (p) => (france ? p.prixGros : partie.pays === 'allemagne' ? (d.prixGrosDepart ?? 110) * p.prixGros / 100 : p.prixGros);
  return (
    <div className="carte pile">
      {points.length >= 2 ? (
        <GraphiqueLignes titre="Prix de gros de l'électricité" unite={partie.pays === 'etatsUnis' ? 'indice, 100 = 2025' : '€/MWh'} decimales={0} periode="Trimestre"
          etiquettes={points.map((p) => p.trimestre)} series={[{ id: 'prix', nom: 'Prix de gros', valeurs: points.map(valeur), couleur: 'var(--serie-1)' }]} hauteur={170} />
      ) : (
        <>
          <h3 style={{ margin: 0 }}>Prix de gros de l'électricité</h3>
          <p className="tres-petit muet" style={{ margin: 0 }}>La courbe s'affichera à partir du deuxième trimestre.</p>
        </>
      )}
      <ul className="tres-petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
        {france ? (
          <>
            <li>En Europe, le prix suit souvent la dernière centrale appelée, au gaz : quand le gaz flambe, l'électricité aussi, même produite par le nucléaire.</li>
            <li>Les prix montent l'hiver (chauffage) et baissent au printemps (soleil, vent, barrages pleins).</li>
            <li>Depuis 2026, le versement nucléaire universel rend aux consommateurs une partie des revenus d'EDF au-delà d'environ 78 €/MWh.</li>
          </>
        ) : partie.pays === 'allemagne' ? (
          <>
            <li>Sans nucléaire, le prix allemand dépend davantage du gaz et du vent : des pics par temps calme, des prix nuls ou négatifs les jours de grand vent.</li>
            <li>Les taxes et les réseaux pèsent plus de la moitié de la facture des ménages.</li>
          </>
        ) : (
          <>
            <li>Fin 2026, le gaz de schiste américain coûte six à sept fois moins cher que le gaz importé en Europe (environ trois fois avant la guerre en Iran) : l'électricité y est bien meilleur marché.</li>
            <li>Les prix varient beaucoup d'un État à l'autre ; les centres de données tendent les réseaux de Virginie, du Texas et de l'Ohio.</li>
          </>
        )}
      </ul>
    </div>
  );
}

// ======================================================================
// LEVIERS
// ======================================================================
const AIDES_RYTHMES = {
  solaire: (t, us) => `1 GW de panneaux produit environ ${nombre(t, 1)} TWh par an (≈ ${foyers(t)}). ${us ? 'Un crédit d\'impôt fédéral porte ces chantiers ; il s\'éteint pour ceux qui seront mis en service après 2027 (voir plus bas).' : 'Tarif garanti : l\'État paie l\'écart quand le prix de marché est plus bas, et récupère l\'excédent quand il est plus haut.'}`,
  eolienTerrestre: (t, us) => `1 GW d'éoliennes produit environ ${nombre(t, 1)} TWh par an (≈ ${foyers(t)}). ${us ? 'Le principal frein est l\'attente : des années pour obtenir un raccordement au réseau, puis les recours.' : 'Cinq à sept ans de procédure et de recours avant la mise en service.'}`,
  eolienMer: (t, us) => `1 GW en mer produit environ ${nombre(t, 1)} TWh par an (≈ ${foyers(t)}). Huit à dix ans entre ${us ? 'la concession fédérale' : 'l\'appel d\'offres'} et le premier kWh.`,
  batteries: () => 'Les batteries ne produisent rien : elles déplacent l\'électricité de midi vers le soir et ajoutent environ 0,6 GW de marge d\'hiver par GW installé.',
  electrification: () => '1 TWh de plus chaque année, c\'est environ 400 000 voitures électriques ou 200 000 pompes à chaleur de plus. Environ ' + `0,8 Md${devise()}` + ' d\'aides par TWh au-dessus de la référence ; 0,55 Mt de CO2 évitées par TWh consommé à la place du pétrole et du gaz.',
};

function Rythmes({ partie, dec, changer }) {
  const l = leviersElectricite(partie);
  const d = DEPART_ELECTRICITE[partie.pays];
  const moratoire = partie.pays === 'france' && partie.reformes?.actives?.some((a) => a.id === 'eolien_mer' && a.option === 'moratoire' && a.appliquee);
  return (
    <div className="rythmes">
      {l.rythmes.map((x) => {
        const choix = dec.rythmes?.[x.id] ?? x.choix;
        const prevu = Math.max(0, x.effectif + (choix - x.choix));
        const min = Math.max(0, Math.round((x.reference + x.bornes[0] - x.depart) * 10) / 10);
        const max = Math.round((x.reference + x.bornes[1] - x.depart) * 10) / 10;
        const bloque = moratoire && (x.id === 'eolienMer' || x.id === 'eolienTerrestre');
        const pas = x.id === 'electrification' ? 0.5 : 0.1;
        const modifie = dec.rythmes?.[x.id] !== undefined;
        const fixer = (v) => {
          const nouveau = Math.min(x.bornes[1], Math.max(x.bornes[0], Math.round((x.choix + (v - x.effectif)) * 10) / 10));
          const rythmes = { ...(dec.rythmes ?? {}) };
          if (Math.abs(nouveau - x.choix) < 0.05) delete rythmes[x.id]; else rythmes[x.id] = nouveau;
          changer({ rythmes });
        };
        const tParGW = (d.facteurs?.[x.id] ?? 0) * 8.76;
        return (
          <div key={x.id} className={`rythme ${modifie ? 'actif' : ''}`}>
            <div className="ligne espace" style={{ alignItems: 'baseline' }}>
              <strong>{x.nom}</strong>
              <span className="chiffres">{nombre(prevu, 1)} <span className="tres-petit muet">{x.unite}</span></span>
            </div>
            <input type="range" min={min} max={max} step={pas} value={Math.min(max, Math.max(min, prevu))} disabled={bloque} list={`ref-${x.id}`}
              onChange={(ev) => fixer(Number(ev.target.value))} aria-label={`${x.nom}, ${x.unite}`} />
            <datalist id={`ref-${x.id}`}><option value={x.reference} /></datalist>
            <div className="ligne espace tres-petit muet">
              <span>{nombre(min, 1)}</span>
              <span>référence : {nombre(x.reference, 1)}{partie.pays === 'france' && x.id !== 'batteries' ? (x.id === 'electrification' ? ' (RTE)' : ' (PPE3)') : ''}</span>
              <span>{nombre(max, 1)}</span>
            </div>
            {bloque
              ? <p className="tres-petit" style={{ margin: 0 }}>Moratoire sur l'éolien en vigueur (onglet Réformes) : aucun nouveau parc.</p>
              : <p className="tres-petit muet" style={{ margin: 0 }}>{AIDES_RYTHMES[x.id]?.(tParGW, partie.pays === 'etatsUnis')}</p>}
            {modifie && <button type="button" className="lien" style={{ fontSize: '0.78rem', alignSelf: 'flex-start' }} onClick={() => { const rythmes = { ...(dec.rythmes ?? {}) }; delete rythmes[x.id]; changer({ rythmes }); }}>Revenir au rythme actuel</button>}
          </div>
        );
      })}
    </div>
  );
}

const MESURES_FRANCE = [
  { id: 'effacement', nom: 'Programme d\'effacement de 2 GW', texte: 'Des industriels et des bâtiments tertiaires sont payés pour réduire leur consommation lors des pointes. 0,2 Md€ par an, +2 GW de marge d\'hiver.' },
  { id: 'turbines', nom: 'Turbines de pointe (1,5 GW)', texte: 'Des turbines à combustion, au gaz puis au biométhane, construites en trois ans pour les quelques heures les plus tendues de l\'hiver. 0,4 Md€ par an pendant le chantier, puis 0,1 Md€.' },
  { id: 'reserveCharbon', nom: 'Garder Cordemais en réserve', texte: 'La dernière centrale à charbon devait fermer le 31 mars 2027. La garder disponible jusqu\'en 2030 rassure pour les hivers, coûte 0,15 Md€ par an et émet du CO2 quand elle tourne.' },
];

function SecuriteFrance({ partie, dec, changer }) {
  const pol = partie.electricite.politique;
  const an = partie.trimestre.annee + (partie.trimestre.t - 1) / 4;
  const mesures = MESURES_FRANCE.filter((m) => m.id !== 'reserveCharbon' || an < 2027.25 || pol.reserveCharbon);
  return (
    <div className="pile">
      <h4 style={{ margin: '0.6rem 0 0' }}>Sécurité d'approvisionnement des hivers</h4>
      {mesures.map((m) => {
        const actuel = !!pol[m.id];
        const voulu = dec.securite?.[m.id] ?? actuel;
        return (
          <label key={m.id} className="option-case">
            <input type="checkbox" checked={voulu} onChange={(ev) => {
              const securite = { ...(dec.securite ?? {}) };
              if (ev.target.checked === actuel) delete securite[m.id]; else securite[m.id] = ev.target.checked;
              changer({ securite });
            }} />
            <span><strong>{m.nom}</strong>{voulu !== actuel && <span className="etiquette">{voulu ? 'à lancer' : 'à arrêter'}</span>}<br /><span className="tres-petit muet">{m.texte}</span></span>
          </label>
        );
      })}
    </div>
  );
}

const CHOIX_ETRANGERS = {
  allemagne: {
    charbon: [
      { id: 'accelerer', nom: 'Sortie du charbon en 2030', texte: 'Indemnités aux exploitants et aides aux bassins miniers : 1,5 Md€ par an jusqu\'en 2030. Moins d\'émissions, mais plus de gaz et d\'importations.' },
      { id: 'loi', nom: 'Sortie en 2038, comme la loi le prévoit', texte: 'Fermetures progressives et réserve pour les hivers difficiles.' },
      { id: 'reporter', nom: 'Garder le charbon disponible jusqu\'en 2030', texte: 'Sécurise les hivers et limite les importations, au prix de davantage de CO2 (0,3 Md€ par an de réserve).' },
    ],
    gaz: [
      { id: 'aucun', nom: 'Pas de nouvelles centrales à gaz', texte: 'Priorité aux batteries et aux importations : 0,6 Md€ par an économisés à partir de 2029, une marge d\'hiver plus mince.' },
      { id: 'reference', nom: 'Appel d\'offres de 12 GW (accord avec la Commission)', texte: 'Centrales pilotables en service à partir de 2031, prêtes pour l\'hydrogène.' },
      { id: 'renforce', nom: 'Porter l\'appel d\'offres à 20 GW', texte: 'Hivers plus sûrs, 0,4 Md€ par an de soutien en plus.' },
    ],
  },
  etatsUnis: {
    charbon: [
      { id: 'accelerer', nom: 'Fermer vite les centrales à charbon', texte: 'Environ 10 GW par an : moins d\'émissions, plus de gaz.' },
      { id: 'loi', nom: 'Laisser faire les exploitants', texte: 'Environ 4 GW fermés par an, au rythme des coûts.' },
      { id: 'reporter', nom: 'Ordres d\'urgence : garder le charbon', texte: 'Plus aucune fermeture : marge d\'hiver confortable, émissions plus élevées.' },
    ],
    gaz: [
      { id: 'aucun', nom: 'Freiner les centrales à gaz', texte: 'Environ 4 GW par an : priorité aux renouvelables et au stockage.' },
      { id: 'reference', nom: 'Au rythme du marché', texte: 'Environ 10 GW par an.' },
      { id: 'renforce', nom: 'Accélérer pour les centres de données', texte: 'Environ 18 GW par an.' },
    ],
  },
};

function LeviersEtrangers({ partie, dec, changer }) {
  const pol = partie.electricite.politique;
  const choix = CHOIX_ETRANGERS[partie.pays];
  if (!choix) return null;
  const groupe = (cle, titre) => (
    <fieldset className="pile choix-energie">
      <legend><strong>{titre}</strong></legend>
      {choix[cle].map((o) => {
        const voulu = dec[cle] ?? pol[cle];
        return (
          <label key={o.id} className="option-case">
            <input type="radio" name={`energie-${cle}`} checked={voulu === o.id} onChange={() => changer({ [cle]: o.id === pol[cle] ? undefined : o.id })} />
            <span><strong>{o.nom}</strong>{pol[cle] === o.id && <span className="etiquette">en vigueur</span>}<br /><span className="tres-petit muet">{o.texte}</span></span>
          </label>
        );
      })}
    </fieldset>
  );
  const us = partie.pays === 'etatsUnis';
  const credits = dec.credits ?? pol.credits;
  return (
    <div className="grille-2">
      {groupe('charbon', 'Charbon')}
      {groupe('gaz', 'Centrales à gaz')}
      {us && (
        <div className="pile">
          <label className="option-case">
            <input type="checkbox" checked={credits} onChange={(ev) => changer({ credits: ev.target.checked === pol.credits ? undefined : ev.target.checked })} />
            <span><strong>Rétablir les crédits d'impôt à l'éolien et au solaire</strong><br /><span className="tres-petit muet">Supprimés par la loi budgétaire de juillet 2025 pour les projets mis en service après 2027. Les rétablir : +40 % d'installations, 15 Md$ par an.</span></span>
          </label>
          <label className="option-case">
            <input type="checkbox" checked={!!(dec.nucleaireNeuf || pol.nucleaireNeuf)} disabled={!!pol.nucleaireNeuf} onChange={(ev) => changer({ nucleaireNeuf: ev.target.checked || undefined })} />
            <span><strong>Programme fédéral : dix grands réacteurs</strong>{pol.nucleaireNeuf && <span className="etiquette">lancé</span>}<br /><span className="tres-petit muet">Prêts garantis et partage des coûts (6 Md$ par an) ; premières mises en service vers 2036. L'objectif présidentiel vise 400 GW de nucléaire en 2050.</span></span>
          </label>
        </div>
      )}
    </div>
  );
}

function NucleaireUS({ partie }) {
  const d = DEPART_ELECTRICITE.etatsUnis;
  const an = partie.trimestre.annee;
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Nucléaire américain</h3>
      <p className="petit" style={{ margin: 0 }}>
        94 réacteurs (environ 97 GW), le premier parc du monde. Trois centrales fermées redémarrent :
        {' '}{(d.redemarrages ?? []).map(([nom, gw, annee]) => `${nom}, ${nombre(gw * 1000, 0)} MW en ${annee}${an >= annee ? ' (fait)' : ''}`).join(' ; ')}.
        {partie.electricite.politique.nucleaireNeuf ? ' Le programme fédéral de nouveaux réacteurs est lancé.' : ''}
      </p>
    </div>
  );
}

// ======================================================================
// PROJECTIONS
// ======================================================================
function Projections({ partie, projections, enPreparation }) {
  const france = partie.pays === 'france';
  if (!projections.length) return null;
  const p2030 = projections.find((p) => p.annee === 2030);
  const p2035 = projections.find((p) => p.annee === 2035);
  const valeurObjectif = (o, traj) => {
    const p = projections.find((x) => x.annee === o.annee);
    if (!p) return null;
    return o.unite === 'TWh' ? p[traj].production[o.filiere] : p[traj].capacites[o.filiere];
  };
  const fin = partie.horizon ?? (partie.trimestre.annee + Math.ceil((partie.nbTours - partie.tour) / 4));
  const ecarts = projections.some((p) => Math.abs(p.ecarts.emissions) >= 0.05 || Math.abs(p.ecarts.budget) >= 0.05);
  const nucleaireManque = france && p2030 && p2030.reel.production.nucleaire < 379.5;
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Projections jusqu'en 2050 <Info texte="Sans aléa : capacités au rythme choisi, réacteurs qui vieillissent (visites décennales, fermeture à 80 ans), EPR2 selon les réformes. Les écarts comparent votre trajectoire (décisions en préparation comprises) à la référence. Au-delà de votre mandat, ce sont des tendances." /></h3>
      {enPreparation && <p className="tres-petit" style={{ margin: 0 }}>Les décisions en préparation sont déjà prises en compte.</p>}
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance projections-energie">
          <thead>
            <tr>
              <th>Année</th><th>Mix</th><th className="nombre">Consommation</th><th className="nombre">Nucléaire</th><th className="nombre">Éolien et solaire</th>
              <th className="nombre">{france ? 'Exportations' : 'Échanges'}</th><th className="nombre">CO2</th><th className="nombre">Marge d'hiver</th>
              {ecarts && <><th className="nombre">Écart CO2</th><th className="nombre">Écart budget</th></>}
            </tr>
          </thead>
          <tbody>
            {projections.map((p) => {
              const x = p.reel;
              const groupes = regrouper(x.production);
              const variables = (x.production.eolienTerrestre ?? 0) + (x.production.eolienMer ?? 0) + (x.production.solaire ?? 0);
              return (
                <tr key={p.annee} className={p.annee > fin ? 'ligne-au-dela' : ''}>
                  <td>{p.annee}{p.annee > fin ? '*' : ''}</td>
                  <td style={{ minWidth: '7rem' }}><BarreFine groupes={groupes} total={x.total} /></td>
                  <td className="nombre chiffres">{nombre(x.demande, 0)}</td>
                  <td className="nombre chiffres">{nombre(x.production.nucleaire ?? 0, 0)}</td>
                  <td className="nombre chiffres">{nombre(variables, 0)}</td>
                  <td className="nombre chiffres">{signe(x.exportations, 0)}</td>
                  <td className="nombre chiffres">{nombre(x.emissions, 1)}</td>
                  <td className={`nombre chiffres ${x.marge < 0 ? 'negatif' : ''}`}>{signe(x.marge, 1)}</td>
                  {ecarts && <>
                    <td className={`nombre chiffres ${classeVariation(-p.ecarts.emissions)}`}>{Math.abs(p.ecarts.emissions) < 0.05 ? '—' : signe(p.ecarts.emissions, 1)}</td>
                    <td className={`nombre chiffres ${classeVariation(-p.ecarts.budget)}`}>{Math.abs(p.ecarts.budget) < 0.05 ? '—' : signe(p.ecarts.budget, 1)}</td>
                  </>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="mix-legende tres-petit">{GROUPES.map((g) => <li key={g.id}><span className={`mix-pastille mix-${g.id}`} aria-hidden="true" />{g.nom}</li>)}</ul>
      <p className="tres-petit muet" style={{ margin: 0 }}>
        TWh par an, Mt de CO2 par an, GW. {ecarts ? `Écarts avec la référence : CO2 en Mt, budget en Md${devise()} par an (soutien public, aides, mesures).` : 'Vos décisions ne changent pas encore la trajectoire de référence.'}
        {projections.some((p) => p.annee > fin) && ' * Après la fin de votre mandat.'}
        {projections.some((p) => p.reel.ecretement > 1) && ' Quand la production dépasse ce que le pays consomme et peut exporter, le nucléaire module et l\'éolien et le solaire sont écrêtés : produire davantage sans consommer davantage n\'apporte plus rien.'}
      </p>
      {france && (p2030 || p2035) && (
        <div style={{ overflowX: 'auto' }}>
          <table className="petit tableau-croissance">
            <thead><tr><th>Objectif de la PPE3 (décret du 12 février 2026)</th><th className="nombre">Votre trajectoire</th><th className="nombre">Référence</th><th>Statut</th></tr></thead>
            <tbody>
              {OBJECTIFS_PPE3.map((o) => {
                const v = valeurObjectif(o, 'reel');
                const vr = valeurObjectif(o, 'ref');
                if (v === null || v === undefined) return null;
                const ok = v >= o.min - 0.5;
                const depasse = o.max > o.min && v > o.max + 0.5;
                return (
                  <tr key={`${o.filiere}-${o.annee}`}>
                    <td>{o.texte}</td>
                    <td className="nombre chiffres">{nombre(v, 0)} {o.unite}</td>
                    <td className="nombre chiffres">{nombre(vr, 0)} {o.unite}</td>
                    <td><span className={`statut ${ok ? 'atteint' : 'echoue'}`}>{ok ? (depasse ? '✓ dépassé' : '✓ atteint') : '✗ manqué'}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {nucleaireManque && <p className="tres-petit muet" style={{ margin: '0.3rem 0 0' }}>Le nucléaire reste sous l'objectif de 2030 : beaucoup de réacteurs passent leur visite des 40 ou 50 ans cette année-là. La réforme « Prolonger les réacteurs nucléaires existants quand la sûreté le permet », avec son programme de disponibilité (environ 400 TWh vers 2030), relève la production du parc (onglet Réformes).</p>}
        </div>
      )}
    </div>
  );
}

/** Barre fine sans texte (le tableau porte les chiffres). */
function BarreFine({ groupes, total }) {
  return (
    <div className="mix-fine" role="img" aria-label={groupes.filter((g) => g.valeur > 0).map((g) => `${g.nom} ${nombre(g.valeur / total * 100, 0)} %`).join(', ')}>
      {groupes.filter((g) => g.valeur > total * 0.004).map((g) => <span key={g.id} className={`mix-${g.id}`} style={{ flexGrow: g.valeur }} />)}
    </div>
  );
}

// ======================================================================
// COMPRENDRE
// ======================================================================
const COMPRENDRE = {
  france: [
    'Le nucléaire fournit environ deux tiers de l\'électricité française (373 TWh en 2025). Un réacteur ne s\'arrête pas sur un claquement de doigts : sa fermeture se décide des années à l\'avance, et celle de Fessenheim (2020) a été indemnisée.',
    'Tous les dix ans, chaque réacteur s\'arrête plusieurs mois pour une visite décennale. À 40 ans, l\'ASNR fixe les travaux nécessaires pour continuer ; la question des 60 ans, puis des 80 ans, reste ouverte.',
    'En 2022, un défaut de corrosion sur les tuyauteries de nombreux réacteurs a fait tomber la production à 279 TWh, son plus bas depuis 1988 : la France a importé de l\'électricité pour la première fois depuis 42 ans.',
    'La France produit plus qu\'elle ne consomme : elle exporte. Quand les lignes vers l\'étranger sont saturées, ajouter des panneaux ou des éoliennes sans consommer davantage fait baisser les prix et coûte plus cher en soutien public.',
    'Électrifier les usages (voitures, chauffage, industrie) est le principal levier pour importer moins de pétrole et de gaz : environ 60 % de l\'énergie consommée en France est encore fossile. RTE juge la trajectoire actuelle trop lente pour les objectifs climatiques.',
    'Un EPR2 décidé aujourd\'hui produira dans plus de dix ans : premier béton à Penly vers 2029, mise en service vers 2038. D\'ici là, la production dépend du parc existant et des renouvelables.',
  ],
  allemagne: [
    'L\'Allemagne a fermé ses trois derniers réacteurs le 15 avril 2023. Le charbon et le lignite, très émetteurs, restent indispensables par temps calme et sombre (la « Dunkelflaute »).',
    'Chaque GW d\'éolien ou de solaire en plus remplace de moins en moins de charbon : ils produisent souvent en même temps, quand le pays a déjà assez d\'électricité. Batteries, réseaux et centrales pilotables deviennent décisifs.',
    'La loi prévoit la sortie du charbon au plus tard en 2038 ; la stratégie des centrales prévoit de nouvelles centrales à gaz prêtes pour l\'hydrogène à partir de 2031.',
  ],
  etatsUnis: [
    'Le gaz de schiste a remplacé une grande partie du charbon depuis 2010 : c\'est la première source d\'électricité (environ 40 %).',
    'Les centres de données font croître la consommation après quinze ans de stagnation ; les exploitants redémarrent des centrales nucléaires fermées.',
    'La loi budgétaire de juillet 2025 met fin aux crédits d\'impôt à l\'éolien et au solaire pour les projets mis en service après 2027.',
  ],
};

function Comprendre({ pays }) {
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Comprendre</h3>
      <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
        {(COMPRENDRE[pays] ?? []).map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
  );
}
