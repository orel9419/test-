import React, { useState } from 'react';
import GraphiqueLignes from '../composants/GraphiqueLignes.jsx';
import Info from '../composants/Info.jsx';
import { resumeCommerce, nombreDecisionsCommerce } from '../../engine/index.js';
import { nombre, md, pct, signe, classeVariation } from '../format.js';
import { TableauSecteurs, TableauPartenaires, Dependances, PrixVolumes, EffetsCommerce, ChocsEnCours, PolitiqueCommerciale, SourcesCommerce } from './CommerceDetail.jsx';

/** Vues de l'onglet. */
const VUES = [
  { id: 'ensemble', nom: 'Vue d\'ensemble' },
  { id: 'secteurs', nom: 'Secteurs' },
  { id: 'partenaires', nom: 'Partenaires' },
  { id: 'dependances', nom: 'Dépendances' },
  { id: 'politique', nom: 'Politique commerciale' },
];

const soldeMd = (x, d = 1) => signe(x, d, ' Md€');

/** Les leviers qui jouent sur le solde, avec ce qu'ils apportent (Md€ par an). */
const LEVIERS = [
  { id: 'exportations', nom: 'Exportations gagnées par vos décisions', aide: 'Assurance-crédit et prêts à l\'export, diplomatie économique, baisse des impôts de production et des charges, partenariats industriels. Les efforts budgétaires obtenus de partenaires européens jouent en sens inverse : leur demande ralentit.' },
  { id: 'importations', nom: 'Importations évitées', aide: 'Production rapatriée en France (zones industrielles, investissements, relocalisations).' },
  { id: 'energie', nom: 'Facture énergétique allégée', aide: 'Moins de pétrole et de gaz importés : nucléaire prolongé, stockage, électrification.' },
  { id: 'industrie', nom: 'Poids de l\'industrie', aide: 'Chaque point de PIB gagné par l\'industrie relève les exportations d\'environ 2,5 % et réduit les importations de 1,5 % (hypothèse de jeu).' },
];

/**
 * Commerce extérieur (France) : solde de la balance des biens année après
 * année (données réelles des Douanes, puis simulation), exportations,
 * importations, facture énergétique et ce que les décisions y apportent.
 */
export default function CommerceExterieur({ partie, decisions, majDecisions, allerA }) {
  const r = resumeCommerce(partie);
  const [vue, setVue] = useState('ensemble');
  if (!r) return <div className="carte"><h2>Commerce extérieur</h2><p>Ce module est disponible pour la France.</p></div>;
  const detail = r.detail;
  const nbDecisions = nombreDecisionsCommerce(decisions?.commerce);
  // Ce que la politique commerciale et les chocs propres au commerce ajoutent au solde (hors compétitivité-prix)
  const apportCommerce = detail?.effets ? detail.effets.gainNet - detail.effets.effetCompetitivite : 0;

  // Série annuelle : une courbe pour les données réelles, une pour la simulation (reliée à la dernière année réelle)
  const serie = r.serie;
  const derniereReelle = serie.filter((x) => x.reel).length - 1;
  const etiquettes = serie.map((x) => `${x.annee}${x.provisoire ? '*' : ''}`);
  const reel = serie.map((x) => (x.reel ? x.solde : null));
  const simule = serie.map((x, i) => (i === derniereReelle || !x.reel ? x.solde : null));
  const simulees = serie.filter((x) => !x.reel);
  const premiereSimulee = simulees[0];
  const derniere = simulees[simulees.length - 1];

  return (
    <div className="pile">
      <h2>Commerce extérieur</h2>
      <p className="petit muet">
        La balance commerciale compare ce que la France vend à l'étranger (exportations) et ce qu'elle achète (importations) en <strong>biens</strong> :
        avions, voitures, médicaments, vins, pétrole… Elle est déficitaire depuis le début des années 2000. Les services (tourisme, transport, services aux entreprises),
        excédentaires, ne sont pas comptés ici.
      </p>

      {detail && (
        <div className="puces" role="tablist" aria-label="Vues du commerce extérieur">
          {VUES.map((v) => (
            <button key={v.id} type="button" role="tab" aria-selected={vue === v.id} className={`puce ${vue === v.id ? 'active' : ''}`} onClick={() => setVue(v.id)}>
              {v.nom}{v.id === 'politique' && nbDecisions > 0 ? ` (${nbDecisions})` : ''}
            </button>
          ))}
        </div>
      )}

      {detail && vue === 'secteurs' && <><TableauSecteurs r={r} /><ChocsEnCours r={r} /><SourcesCommerce r={r} /></>}
      {detail && vue === 'partenaires' && <><TableauPartenaires r={r} /><ChocsEnCours r={r} /><SourcesCommerce r={r} /></>}
      {detail && vue === 'dependances' && <><Dependances r={r} allerA={allerA} /><SourcesCommerce r={r} /></>}
      {detail && vue === 'politique' && <><PolitiqueCommerciale r={r} decisions={decisions} majDecisions={majDecisions} /><EffetsCommerce r={r} /><ChocsEnCours r={r} /></>}

      {(!detail || vue === 'ensemble') && <>
      <div className="grille-tuiles">
        <div className="tuile">
          <span className="libelle">Solde commercial <Info texte="Exportations moins importations de biens, au rythme du dernier trimestre (ramené à un an). Fin 2026, la hausse du pétrole et du gaz liée à la guerre en Iran creuse le déficit : 7,7 Md€ en octobre (Douanes)." /></span>
          <span className={`valeur chiffres ${classeVariation(r.solde)}`}>{soldeMd(r.solde, 1)}</span>
          <span className="variation muet">par an au rythme actuel · {signe(r.soldePIB, 1, ' % du PIB')}</span>
        </div>
        <div className="tuile">
          <span className="libelle">Exportations <Info texte="Ventes de biens à l'étranger (hors produits énergétiques). 614,7 Md€ en 2025, record historique (Douanes). Elles suivent la demande mondiale et la compétitivité des entreprises françaises." /></span>
          <span className="valeur chiffres">{md(r.exportations, 0)}</span>
          <span className="variation muet">par an</span>
        </div>
        <div className="tuile">
          <span className="libelle">Importations hors énergie <Info texte="Achats de biens à l'étranger, hors pétrole, gaz et électricité. Elles montent plus vite que l'activité quand la demande accélère : l'industrie française ne couvre plus qu'une partie des besoins." /></span>
          <span className="valeur chiffres">{md(r.importations, 0)}</span>
          <span className="variation muet">par an</span>
        </div>
        <div className="tuile">
          <span className="libelle">Facture énergétique <Info texte="Achats nets de pétrole, de gaz et d'électricité. 45,8 Md€ en 2025, 127 Md€ en 2022 au plus fort de la crise du gaz (SDES). Le nucléaire, qui produit l'essentiel de l'électricité française, la limite." /></span>
          <span className="valeur chiffres">{md(r.energie, 0)}</span>
          <span className="variation muet">par an</span>
        </div>
        <div className="tuile">
          <span className="libelle">Taux de couverture <Info texte="Exportations divisées par les importations (énergie comprise). 100 % : le commerce est équilibré. Repère : environ 90 % pour la France, plus de 110 % pour l'Allemagne." /></span>
          <span className="valeur chiffres">{pct(r.couverture, 1)}</span>
          <span className="variation muet">100 % = équilibre</span>
        </div>
      </div>

      <div className="carte">
        <GraphiqueLignes titre="Solde commercial année après année" unite="Md€ par an" decimales={1} periode="Année" etiquettes={etiquettes}
          reference={{ valeur: 0, libelle: 'équilibre' }}
          series={[{ id: 'reel', nom: 'Réel (Douanes)', valeurs: reel }, { id: 'simule', nom: 'Votre mandat', valeurs: simule }]} />
        <p className="tres-petit muet" style={{ margin: '0.4rem 0 0' }}>
          * 2026 : douze mois à fin octobre (Douanes). {premiereSimulee
            ? `Simulation : ${simulees.length} année${simulees.length > 1 ? 's' : ''} complète${simulees.length > 1 ? 's' : ''} depuis ${premiereSimulee.annee}.`
            : 'La première année simulée s\'affichera à la fin du quatrième trimestre de 2027.'}
          {r.anneeEnCours && ` Année ${r.anneeEnCours.annee} en cours : ${r.anneeEnCours.trimestres} trimestre${r.anneeEnCours.trimestres > 1 ? 's' : ''}, solde cumulé ${soldeMd(r.anneeEnCours.solde, 1)}.`}
        </p>
      </div>

      {detail && <EffetsCommerce r={r} allerPolitique={() => setVue('politique')} />}
      {detail && <PrixVolumes r={r} />}
      {detail && <ChocsEnCours r={r} />}

      <div className="grille-2">
        <div className="carte pile">
          <h3 style={{ margin: 0 }}>Ce que vos décisions apportent au solde <Info texte="Écart avec ce qu'aurait été le solde sans vos réformes, au rythme actuel. La conjoncture (prix de l'énergie, demande mondiale, croissance française) joue en plus." /></h3>
          <table className="petit tableau-croissance">
            <tbody>
              {LEVIERS.map((l) => (
                <tr key={l.id}>
                  <td>{l.nom}<div className="tres-petit muet">{l.aide}</div></td>
                  <td className={`nombre chiffres ${classeVariation(r.apports[l.id])}`}>{soldeMd(r.apports[l.id], 1)}</td>
                </tr>
              ))}
              {detail && (
                <tr>
                  <td>Politique commerciale, contrats et crises commerciales<div className="tres-petit muet">Défense commerciale, marchés prioritaires, grands contrats, représailles et crises (vue « Politique commerciale »). La compétitivité-prix n'est pas comptée ici.</div></td>
                  <td className={`nombre chiffres ${classeVariation(apportCommerce)}`}>{soldeMd(apportCommerce, 1)}</td>
                </tr>
              )}
              <tr>
                <td><strong>Total</strong></td>
                <td className={`nombre chiffres ${classeVariation(r.apportTotal + apportCommerce)}`}><strong>{soldeMd(r.apportTotal + apportCommerce, 1)}</strong></td>
              </tr>
            </tbody>
          </table>
          {Math.abs(r.apportTotal + apportCommerce) < 0.5 && (
            <p className="tres-petit muet" style={{ margin: 0 }}>
              Aucune réforme n'agit encore sur le commerce extérieur. Le thème « Compétitivité et exportations » de l'onglet Réformes en rassemble plusieurs.{' '}
              {allerA && <button type="button" className="lien tres-petit" onClick={() => allerA('reformes')}>Aller aux réformes</button>}
            </p>
          )}
        </div>
        <div className="carte pile">
          <h3 style={{ margin: 0 }}>À savoir</h3>
          <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            <li>Le déficit commercial n'est pas une dette de l'État : il est financé par des capitaux étrangers (investissements, achats de titres). Mais un déficit durable traduit une perte de compétitivité et d'emplois industriels.</li>
            <li>Une croissance plus forte creuse souvent le déficit à court terme : on importe davantage quand on consomme et investit plus.</li>
            <li>La France est excédentaire dans l'aéronautique, les parfums et cosmétiques, les vins et spiritueux et le luxe ; déficitaire dans l'énergie, l'automobile, l'électronique et le textile.</li>
            <li>Les réformes de compétitivité (impôts de production, charges sociales) mettent plusieurs années à se traduire dans les exportations.</li>
          </ul>
        </div>
      </div>

      <div className="carte pile">
        <h3 style={{ margin: 0 }}>Année après année</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="petit tableau-croissance">
            <thead><tr><th>Année</th><th className="nombre">Exportations</th><th className="nombre">Importations hors énergie</th><th className="nombre">Facture énergétique</th><th className="nombre">Solde</th><th>Source</th></tr></thead>
            <tbody>
              {serie.map((x) => (
                <tr key={x.annee} className={x.reel ? '' : 'ligne-simulee'}>
                  <td>{x.annee}{x.provisoire ? '*' : ''}</td>
                  <td className="nombre chiffres">{x.exportations ? nombre(x.exportations, 1) : '—'}</td>
                  <td className="nombre chiffres">{x.importations ? nombre(x.importations, 1) : '—'}</td>
                  <td className="nombre chiffres">{x.energie ? nombre(x.energie, 1) : '—'}</td>
                  <td className={`nombre chiffres ${classeVariation(x.solde)}`}>{signe(x.solde, 1)}</td>
                  <td className="tres-petit muet">{x.reel ? x.source : 'Simulation'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {derniere && <p className="tres-petit muet" style={{ margin: 0 }}>Depuis votre arrivée (rythme de départ : {soldeMd(r.depart, 0)} par an), le solde annuel a évolué de {soldeMd(derniere.solde - r.depart, 1)}.</p>}
        <p className="tres-petit muet" style={{ margin: 0 }}>En Md€ courants. Données réelles : Douanes (bilans annuels du commerce extérieur), direction générale du Trésor, SDES (facture énergétique). Pour 2019 à 2023, seul le solde est repris.</p>
      </div>
      </>}
    </div>
  );
}
