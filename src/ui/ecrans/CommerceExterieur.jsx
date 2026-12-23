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
  { id: 'energie', nom: 'Facture énergétique allégée', aide: 'Électricité vendue en plus (interconnexions, parc nucléaire), pétrole et gaz évités (électrification, réformes), stockage et autres décisions énergétiques.' },
  { id: 'industrie', nom: 'Poids de l\'industrie', aide: 'Chaque point de PIB gagné par l\'industrie relève les exportations d\'environ 2,5 % et réduit les importations de 1,5 % (hypothèse de jeu).' },
];

/** Sous-lignes de l'apport énergétique (Md€ par an). */
const SOUS_LEVIERS_ENERGIE = [
  { id: 'electricite', nom: 'dont électricité vendue à l\'étranger', aide: 'Réformes (EPR2, prolongation, interconnexions) et vos choix de l\'onglet Énergie. Consommer en France plutôt qu\'exporter la réduit, mais évite du pétrole et du gaz.' },
  { id: 'fossiles', nom: 'dont pétrole et gaz évités', aide: 'Émissions évitées par vos décisions (électrification, réformes, industrie), converties en fossiles importés en moins.' },
  { id: 'autres', nom: 'dont autres décisions énergétiques', aide: 'Stockage, biogaz, sobriété et autres réformes qui allègent la facture.' },
];

/** La facture énergétique poste par poste (Md€ par an ; l'électricité, vendue, vient en déduction). */
function FactureEnergie({ r }) {
  const d = r.energieDetail;
  if (!d) return null;
  const lignes = [
    { nom: 'Pétrole brut et produits raffinés', valeur: d.petrole },
    { nom: 'Gaz naturel', valeur: d.gaz },
    { nom: 'Charbon et autres produits', valeur: d.charbon },
    { nom: `Électricité vendue à l'étranger${Number.isFinite(d.electriciteTWh) ? ` (${nombre(d.electriciteTWh, 0)} TWh nets)` : ''}`, valeur: d.electricite },
  ];
  if (Math.abs(d.stocks ?? 0) >= 0.05) lignes.push({ nom: 'Stocks stratégiques (achats ou ventes)', valeur: d.stocks });
  if (Math.abs(d.autres ?? 0) >= 0.05) lignes.push({ nom: 'Décisions énergétiques (stockage, biogaz, sobriété…)', valeur: d.autres });
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>La facture énergétique, poste par poste <Info texte="Rythme du dernier trimestre, ramené à un an. Pétrole et gaz suivent les prix mondiaux (onglet Ressources) et les volumes consommés, qui baissent avec les émissions. L'électricité exportée vient en déduction : 5,5 Md€ en 2025 pour 92,3 TWh (SDES). Ses volumes sortent du bilan électrique (onglet Énergie), plafonnés par les lignes vers les voisins." /></h3>
      <table className="petit tableau-croissance">
        <tbody>
          {lignes.map((l) => (
            <tr key={l.nom}>
              <td>{l.nom}</td>
              <td className={`nombre chiffres ${l.valeur < 0 ? 'positif' : ''}`}>{l.valeur < 0 ? `−${md(-l.valeur, 1)}` : md(l.valeur, 1)}</td>
            </tr>
          ))}
          <tr><td><strong>Facture énergétique nette</strong></td><td className="nombre chiffres"><strong>{md(r.energie, 1)}</strong></td></tr>
        </tbody>
      </table>
      <p className="tres-petit muet" style={{ margin: 0 }}>
        L'électricité est le seul poste énergétique où la France vend plus qu'elle n'achète. Mais au-delà de la capacité des lignes, une production en plus ne trouve pas d'acheteur :
        pour alléger la facture, électrifier les usages (moins de pétrole et de gaz) rapporte souvent plus qu'exporter.
      </p>
    </div>
  );
}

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
          <span className="libelle">Facture énergétique <Info texte="Achats de pétrole, de gaz et de charbon, moins l'électricité vendue à l'étranger. 45,8 Md€ en 2025, 127 Md€ en 2022 au plus fort de la crise du gaz (SDES). Le nucléaire, qui produit l'essentiel de l'électricité française, la limite." /></span>
          <span className="valeur chiffres">{md(r.energie, 0)}</span>
          <span className="variation muet">{r.energieDetail ? `par an · dont ${md(-r.energieDetail.electricite, 1)} d'électricité vendue` : 'par an'}</span>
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

      <FactureEnergie r={r} />
      {detail && <EffetsCommerce r={r} allerPolitique={() => setVue('politique')} />}
      {detail && <PrixVolumes r={r} />}
      {detail && <ChocsEnCours r={r} />}

      <div className="grille-2">
        <div className="carte pile">
          <h3 style={{ margin: 0 }}>Ce que vos décisions apportent au solde <Info texte="Écart avec ce qu'aurait été le solde sans vos réformes, au rythme actuel. La conjoncture (prix de l'énergie, demande mondiale, croissance française) joue en plus." /></h3>
          <table className="petit tableau-croissance">
            <tbody>
              {LEVIERS.map((l) => (
                <React.Fragment key={l.id}>
                  <tr>
                    <td>{l.nom}<div className="tres-petit muet">{l.aide}</div></td>
                    <td className={`nombre chiffres ${classeVariation(r.apports[l.id])}`}>{soldeMd(r.apports[l.id], 1)}</td>
                  </tr>
                  {l.id === 'energie' && SOUS_LEVIERS_ENERGIE.filter((x) => Math.abs(r.apportsEnergie[x.id] ?? 0) >= 0.05).map((x) => (
                    <tr key={x.id} className="sous-ligne">
                      <td style={{ paddingLeft: '1.2rem' }}>{x.nom}<div className="tres-petit muet">{x.aide}</div></td>
                      <td className={`nombre chiffres ${classeVariation(r.apportsEnergie[x.id])}`}>{soldeMd(r.apportsEnergie[x.id], 1)}</td>
                    </tr>
                  ))}
                </React.Fragment>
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
            <li>Quatre produits font à eux seuls 49 des 69 Md€ de déficit de 2025 : voitures, ordinateurs, téléphones et vêtements. Les faire durer (réparation) ou les produire en Europe réduit les importations.</li>
            <li>Les petits colis du commerce en ligne (826 millions d'articles en 2025, 97 % venus de Chine) ne figurent pas dans les statistiques des Douanes : les compter aurait creusé le déficit de 2024 d'au moins 4,2 Md€. Depuis juillet 2026, l'Union européenne taxe chaque article à 3 €.</li>
          </ul>
        </div>
      </div>

      <div className="carte pile">
        <h3 style={{ margin: 0 }}>Année après année</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="petit tableau-croissance">
            <thead><tr><th>Année</th><th className="nombre">Exportations</th><th className="nombre">Importations hors énergie</th><th className="nombre">Facture énergétique</th><th className="nombre">dont électricité vendue</th><th className="nombre">Solde</th><th>Source</th></tr></thead>
            <tbody>
              {serie.map((x) => (
                <tr key={x.annee} className={x.reel ? '' : 'ligne-simulee'}>
                  <td>{x.annee}{x.provisoire ? '*' : ''}</td>
                  <td className="nombre chiffres">{x.exportations ? nombre(x.exportations, 1) : '—'}</td>
                  <td className="nombre chiffres">{x.importations ? nombre(x.importations, 1) : '—'}</td>
                  <td className="nombre chiffres">{x.energie ? nombre(x.energie, 1) : '—'}</td>
                  <td className="nombre chiffres">{Number.isFinite(x.electricite) ? nombre(x.electricite, 1) : '—'}</td>
                  <td className={`nombre chiffres ${classeVariation(x.solde, true, 1)}`}>{signe(x.solde, 1)}</td>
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
