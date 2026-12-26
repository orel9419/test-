import React, { useState } from 'react';
import GraphiqueLignes from '../composants/GraphiqueLignes.jsx';
import Info from '../composants/Info.jsx';
import { resumeMatieres } from '../../engine/index.js';
import { nomPeriode, dureeTrimestres } from '../../engine/calendrier.js';
import { nombre, md, pct, signe, classeVariation } from '../format.js';

/** Nombre de décisions sur les ressources en préparation (badge de l'onglet). */
export function nombreDecisionsRessources(d) {
  if (!d) return 0;
  return Object.keys(d.strategies ?? {}).length + Object.keys(d.stocks ?? {}).length;
}

const variation = (x) => (x === null || x === undefined ? '—' : signe(x * 100, Math.abs(x) < 0.1 ? 1 : 0, ' %'));
const prixLisible = (p) => `${nombre(p.valeur, p.valeur < 1000 ? (p.valeur < 100 ? 1 : 0) : 0)} ${p.unite}`;
const niveauRisque = (r) => (r < 0.15 ? { icone: '●', nom: 'faible' } : r < 0.35 ? { icone: '◐', nom: 'moyen' } : { icone: '▲', nom: 'élevé' });
const niveauSecurite = (n) => (n >= 70 ? 'solide' : n >= 55 ? 'correcte' : 'fragile');
const NOMS_PAYEUR = { consommateurs: 'payé par les consommateurs', Etat: 'payé par l\'État' };
const VOLUMES = {
  petrole: (v) => `${nombre(v, 1)} Mtep`,
  gaz: (v) => `${nombre(v, 0)} TWh`,
  uranium: (v) => `${nombre(v, 0)} t`,
};

/**
 * Ressources et matières premières : prix mondiaux (pétrole, gaz, uranium,
 * métaux de la transition), facture, fournisseurs de la France, stratégies
 * d'achat, stocks stratégiques et dépendances aux métaux critiques.
 */
export default function Ressources({ partie, decisions, majDecisions, allerA }) {
  const r = resumeMatieres(partie);
  const [ressource, setRessource] = useState('petrole');
  if (!r) return <div className="carte"><h2>Ressources et matières premières</h2><p>Ce module démarre au prochain tour.</p></div>;
  const dec = decisions.matieres ?? {};
  const periode = nomPeriode(partie);
  const changer = (cle, id, valeur, actuel) => majDecisions((x) => {
    const m = { strategies: { ...(x.matieres?.strategies ?? {}) }, stocks: { ...(x.matieres?.stocks ?? {}) } };
    if (valeur === actuel) delete m[cle][id]; else m[cle][id] = valeur;
    for (const k of ['strategies', 'stocks']) if (!Object.keys(m[k]).length) delete m[k];
    return { matieres: Object.keys(m).length ? m : null };
  });
  const nb = nombreDecisionsRessources(decisions.matieres);
  const P = Object.fromEntries(r.prix.map((p) => [p.id, p]));

  return (
    <div className="pile ressources">
      <h2>Ressources et matières premières</h2>
      <p className="petit muet">
        {DEPENDANCES[partie.pays] ?? DEPENDANCES.france}{' '}
        Les prix se fixent sur les marchés mondiaux : une guerre, une décision de l'OPEP+ ou un quota chinois se répercutent sur la facture du pays, les prix à la pompe, l'industrie et la croissance.
        {r.france ? ' Vous ne pouvez pas fixer ces prix, mais vous pouvez choisir à qui la France achète et quels stocks elle garde pour encaisser les chocs.' : ' Vous ne pouvez pas les fixer, mais la diplomatie, l\'énergie et la politique industrielle réduisent peu à peu ces dépendances.'}
      </p>

      <Tuiles r={r} P={P} />
      {r.france && <Perturbations r={r} />}

      <div className="grille-2">
        <div className="carte">
          <GraphiqueLignes titre="Prix de l'énergie importée" unite="indice, 100 = décembre 2026" decimales={0} etiquettes={r.historique.map((h) => h.libelle)}
            reference={{ valeur: 100, libelle: 'décembre 2026' }}
            series={['petrole', 'gaz', 'uranium'].map((id) => ({ id, nom: P[id].court, valeurs: r.historique.map((h) => h.prix[id] / P[id].depart * 100) }))} />
          <p className="tres-petit muet" style={{ margin: '0.4rem 0 0' }}>Trois unités différentes (dollars le baril, euros le mégawattheure, dollars la livre) : les prix sont ramenés à 100 en décembre 2026 pour être comparés. Le tableau donne les valeurs.</p>
        </div>
        <div className="carte">
          <GraphiqueLignes titre="Métaux de la transition" unite="indice, 100 = décembre 2026" decimales={0} etiquettes={r.historique.map((h) => h.libelle)}
            reference={{ valeur: 100, libelle: 'décembre 2026' }}
            series={['lithium', 'cuivre', 'nickel', 'cobalt', 'terresRares'].map((id) => ({ id, nom: P[id].court, valeurs: r.historique.map((h) => h.prix[id] / P[id].depart * 100) }))} />
          <p className="tres-petit muet" style={{ margin: '0.4rem 0 0' }}>Batteries, réseaux électriques, moteurs, éoliennes : la transition énergétique remplace une dépendance au pétrole par une dépendance aux métaux.</p>
        </div>
      </div>

      <TableauPrix r={r} />

      {r.france && (
        <>
          <Facture r={r} />
          <div className="carte pile">
            <div className="ligne espace">
              <h3 style={{ margin: 0 }}>Fournisseurs et stratégies d'achat {nb > 0 && <span className="etiquette">{nb} décision{nb > 1 ? 's' : ''} en préparation</span>}</h3>
              {nb > 0 && <button type="button" className="bouton petit" onClick={() => majDecisions({ matieres: null })}>Tout annuler</button>}
            </div>
            <p className="tres-petit muet" style={{ margin: 0 }}>
              L'État n'achète pas lui-même : raffineurs, fournisseurs de gaz, EDF et Orano signent les contrats. Il les oriente par la réglementation, les garanties publiques et la diplomatie.
              Une nouvelle stratégie prend effet au tour suivant ; les contrats se renégocient progressivement : un quart de l'écart par trimestre, soit {periode === 'semestre' ? 'près de la moitié par semestre' : 'les trois quarts en un an'}.
            </p>
            <div className="ligne" role="tablist" aria-label="Ressource" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
              {r.approvisionnement.map((a) => (
                <button key={a.id} type="button" role="tab" aria-selected={ressource === a.id} className={`bouton petit ${ressource === a.id ? 'principal' : ''}`} onClick={() => setRessource(a.id)}>
                  {P[a.id].icone} {a.nom}{dec.strategies?.[a.id] ? ' •' : ''}
                </button>
              ))}
            </div>
            <Approvisionnement a={r.approvisionnement.find((x) => x.id === ressource)} r={r} dec={dec} changer={changer} />
          </div>
          <Stocks r={r} dec={dec} changer={changer} periode={periode} />
          <Metaux r={r} allerA={allerA} />
        </>
      )}

      <Comprendre france={r.france} />

      <div className="carte pile">
        <h3 style={{ margin: 0 }}>Sources et hypothèses</h3>
        <p className="tres-petit muet" style={{ margin: 0 }}>
          Prix de départ : cours de fin novembre 2026 pour le pétrole et le gaz, qui ont reculé juste avant Noël (91 $ le baril, environ 69 €/MWh) ; cours de décembre 2026 pour l'uranium et les métaux. Les évolutions sont simulées : le pétrole et le gaz suivent l'indice mondial de l'énergie du jeu (60 % pétrole, 40 % gaz),
          l'uranium et les métaux reviennent vers un prix d'équilibre qui suit une tendance de long terme (hypothèses de jeu), avec des chocs liés aux événements.
          Les parts des fournisseurs sont arrondies ; celles des pays pour le pétrole et l'uranium sont des estimations du jeu à partir des statistiques publiques.
          Les surcoûts des stratégies, les primes d'achat au prix fort et les coûts des stocks sont des ordres de grandeur.
        </p>
        <ul className="tres-petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
          {r.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.titre}</a></li>)}
        </ul>
      </div>
    </div>
  );
}

function Tuiles({ r, P }) {
  const s = r.securite;
  const facture = r.factures ? r.factures.petrole + r.factures.gaz + r.factures.autres + (r.primes?.energie ?? 0) + (r.primes?.stocksConsommateurs ?? 0) - (r.primes?.sobriete ?? 0) : null;
  return (
    <div className="grille-tuiles">
      {['petrole', 'gaz'].map((id) => (
        <div key={id} className="tuile">
          <span className="libelle">{P[id].icone} {P[id].nom} <Info texte={P[id].texte} /></span>
          <span className="valeur chiffres">{prixLisible(P[id])}</span>
          <span className={`variation ${P[id].variationTour === null ? 'muet' : classeVariation(P[id].variationTour, false)}`}>
            {P[id].variationTour !== null && <>{variation(P[id].variationTour)} sur le dernier tour · </>}
            {nombre(P[id].avantGuerre, 0)} avant la guerre
          </span>
        </div>
      ))}
      {facture !== null && (
        <div className="tuile">
          <span className="libelle">Facture pétrole et gaz <Info texte="Pétrole, gaz et charbon importés, moins l'électricité exportée, au rythme du dernier trimestre (ramené à un an). 45,8 Md€ en 2025 (SDES), avant la guerre en Iran. Le détail est dans l'onglet Commerce extérieur." /></span>
          <span className="valeur chiffres">{md(facture, 0)}</span>
          <span className="variation muet">par an · {signe(facture - 45.8, 0, ' Md€')} par rapport à 2025</span>
        </div>
      )}
      {s && (
        <div className="tuile">
          <span className="libelle">Sécurité d'approvisionnement <Info texte="Indice du jeu, de 0 à 100 : part des achats auprès de fournisseurs instables (pondérée par leur risque et l'état de nos relations), concentration sur quelques pays, niveau des stocks. Pétrole 35 %, gaz 30 %, uranium 20 %, métaux critiques 15 %." /></span>
          <span className="valeur chiffres">{nombre(s.globale, 0)}<span className="tres-petit muet"> / 100</span></span>
          <span className="variation muet">{niveauSecurite(s.globale)} · pétrole {nombre(s.petrole, 0)}, gaz {nombre(s.gaz, 0)}, uranium {nombre(s.uranium, 0)}, métaux {nombre(s.metaux, 0)}</span>
        </div>
      )}
      {r.france && (
        <div className="tuile">
          <span className="libelle">Coût de vos choix <Info texte="Surcoût annuel des stratégies d'achat (volumes achetés à des fournisseurs plus chers), des achats au prix fort pendant une crise et du portage des stocks au-delà du niveau de départ. Payé par les consommateurs (prix de l'énergie) ou par l'État (stock de métaux)." /></span>
          <span className="valeur chiffres">{md((r.primes?.energie ?? 0) + (r.primes?.uranium ?? 0) + (r.primes?.stocksConsommateurs ?? 0) + (r.stocks?.find((x) => x.id === 'metaux')?.portage ?? 0), 2)}</span>
          <span className="variation muet">par an · {nombre(r.centimesLitre, 1)} centime{r.centimesLitre >= 2 ? 's' : ''} par litre de carburant</span>
        </div>
      )}
    </div>
  );
}

function Perturbations({ r }) {
  const liste = r.approvisionnement.flatMap((a) => a.perturbations.map((p) => ({ ...p, ressource: a.nom })));
  if (!liste.length && !(r.chocPIB < -0.005)) return null;
  return (
    <div className="carte pile tuile-alerte" role="status">
      <h3 style={{ margin: 0 }}>⚠️ Approvisionnement perturbé</h3>
      <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
        {liste.map((p, i) => (
          <li key={i}>
            <strong>{p.ressource} — {p.nom}</strong> : livraisons réduites de {pct(p.perte * 100, 0)} pendant encore {dureeTrimestres(p.trimestresRestants)} ({p.source}).
            {' '}Part couverte par les stocks ou la diplomatie : {pct((p.couverture ?? 0) * 100, 0)} ; le reste est acheté au prix fort sur le marché.
          </li>
        ))}
      </ul>
      {r.chocPIB < -0.005 && <p className="tres-petit muet" style={{ margin: 0 }}>Effet sur l'activité au dernier trimestre : {signe(r.chocPIB, 2, ' point de PIB')} (usines au ralenti, achats d'urgence).</p>}
    </div>
  );
}

function TableauPrix({ r }) {
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Les cours mondiaux <Info texte="Prix sur les marchés internationaux. Variation sur le dernier tour, sur un an, et écart avec décembre 2026. Survolez le nom d'une ressource pour son contexte." /></h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance">
          <thead>
            <tr><th>Ressource</th><th className="nombre">Prix</th><th className="nombre">Dernier tour</th><th className="nombre">Sur un an</th><th className="nombre">Depuis déc. 2026</th></tr>
          </thead>
          <tbody>
            {r.prix.map((p) => (
              <tr key={p.id}>
                <td>{p.icone} {p.nom} <Info texte={p.texte} /></td>
                <td className="nombre chiffres">{prixLisible(p)}</td>
                <td className={`nombre chiffres ${p.variationTour === null ? 'muet' : classeVariation(p.variationTour, false)}`}>{variation(p.variationTour)}</td>
                <td className={`nombre chiffres ${p.variationAn === null ? 'muet' : classeVariation(p.variationAn, false)}`}>{variation(p.variationAn)}</td>
                <td className={`nombre chiffres ${classeVariation(p.indice - 100, false, 0)}`}>{signe(p.indice - 100, 0, ' %')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tres-petit muet" style={{ margin: 0 }}>Une hausse est affichée en rouge : elle renchérit {r.france ? 'les achats de la France' : 'l\'énergie et les matières premières du pays'}. Le conflit au Moyen-Orient est aujourd'hui {LIBELLES_CONFLIT[r.conflit] ?? r.conflit}.</p>
    </div>
  );
}
const LIBELLES_CONFLIT = { actif: 'actif (les prix restent élevés)', escalade: 'en escalade (les prix flambent)', desescalade: 'en désescalade (les prix refluent)', apaise: 'apaisé' };

function Facture({ r }) {
  const f = r.factures;
  if (!f) return null;
  const h = r.historique.filter((x) => x.facture !== undefined);
  const lignes = [
    { nom: 'Pétrole brut et produits raffinés', valeur: f.petrole, aide: 'Environ 37 Md€ avant la guerre ; suit le Brent à 90 %.' },
    { nom: 'Gaz naturel', valeur: f.gaz, aide: 'Environ 13 Md€ avant la guerre ; suit le TTF à 60 % (contrats de long terme, gaz réexporté).' },
    { nom: 'Charbon, moins l\'électricité exportée', valeur: f.autres, aide: 'La France exporte de l\'électricité nucléaire : environ 5 Md€ par an.' },
    { nom: 'Surcoût des stratégies et des crises', valeur: (r.primes?.energie ?? 0) + (r.primes?.stocksConsommateurs ?? 0) - (r.primes?.sobriete ?? 0), aide: 'Fournisseurs plus chers, achats au prix fort pendant une crise, portage des stocks, moins les économies de sobriété.' },
    { nom: 'Uranium naturel (hors facture énergétique)', valeur: f.uranium, aide: 'Environ 8 500 tonnes par an achetées surtout par contrats de long terme : le prix payé suit le marché avec retard.' },
    { nom: 'Métaux de la transition (cuivre, nickel, lithium, cobalt, terres rares)', valeur: f.metaux, aide: 'Ordres de grandeur des importations françaises, aux prix du moment (estimations du jeu).' },
  ];
  return (
    <div className="grille-2">
      <div className="carte pile">
        <h3 style={{ margin: 0 }}>Ce que coûtent les ressources importées <Info texte="Montants annuels au rythme du dernier trimestre. Le pétrole et le gaz forment la facture énergétique (comptée dans le solde commercial) ; l'uranium et les métaux entrent dans les importations de biens." /></h3>
        <table className="petit tableau-croissance">
          <tbody>
            {lignes.map((l) => (
              <tr key={l.nom}><td>{l.nom}<div className="tres-petit muet">{l.aide}</div></td><td className="nombre chiffres">{md(l.valeur, 1)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="carte">
        <GraphiqueLignes titre="Facture pétrole et gaz" unite="Md€ par an" decimales={1} etiquettes={h.map((x) => x.libelle)}
          reference={{ valeur: 45.8, libelle: '2025 : 45,8 Md€' }}
          series={[{ id: 'facture', nom: 'Facture', valeurs: h.map((x) => x.facture) }]} />
        <p className="tres-petit muet" style={{ margin: '0.4rem 0 0' }}>Repère : 127 Md€ en 2022, au plus fort de la crise du gaz (SDES). Moins de pétrole et de gaz consommés (électrification, sobriété) réduisent aussi la facture.</p>
      </div>
    </div>
  );
}

function Approvisionnement({ a, r, dec, changer }) {
  if (!a) return null;
  const voulu = dec.strategies?.[a.id] ?? a.strategie;
  const cle = a.id;
  return (
    <div className="pile">
      <p className="tres-petit muet" style={{ margin: 0 }}>
        <strong>{nombre(a.volume, a.volume < 100 ? 1 : 0)} {a.uniteVolume}</strong> · facture d'environ {md(a.facture, 1)} par an. {a.note}
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance">
          <thead>
            <tr><th>Fournisseur</th><th>Part des achats</th><th className="nombre">Volume</th><th className="nombre">Coût</th><th>Risque</th></tr>
          </thead>
          <tbody>
            {a.fournisseurs.filter((f) => f.part > 0.0005 || f.interdit).map((f) => {
              const risque = niveauRisque(f.risque);
              const vise = Math.abs(f.cible - f.part) > 0.005;
              return (
                <tr key={f.id}>
                  <td>{f.drapeau} {f.nom}{f.allie && <span className="etiquette">allié</span>}{f.interdit && <span className="etiquette critique">interdit</span>}
                    {f.note && <div className="tres-petit muet">{f.note}</div>}
                    {f.perturbation && <div className="tres-petit negatif">Livraisons réduites de {pct(f.perturbation.perte * 100, 0)} ({dureeTrimestres(f.perturbation.trimestresRestants)})</div>}
                  </td>
                  <td style={{ minWidth: '8rem' }}>
                    <div className="ligne espace tres-petit"><span className="chiffres">{pct(f.part * 100, 0)}</span>{vise && <span className="muet">vers {pct(f.cible * 100, 0)}</span>}</div>
                    <div className="jauge" aria-hidden="true"><div style={{ width: `${Math.min(100, f.part * 100)}%` }} /></div>
                  </td>
                  <td className="nombre chiffres">{VOLUMES[a.id](f.part * a.volume)}</td>
                  <td className="nombre chiffres">{md(f.part * a.facture, 2)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}><span aria-hidden="true">{risque.icone}</span> {risque.nom}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <fieldset className="pile choix-energie">
        <legend><strong>Stratégie d'achat : {a.nom.toLowerCase()}</strong></legend>
        {Object.entries(r.strategies).map(([id, s]) => {
          const ap = a.apercu[id];
          return (
            <label key={id} className="option-case">
              <input type="radio" name={`strategie-${cle}`} checked={voulu === id} onChange={() => changer('strategies', cle, id, a.strategie)} />
              <span>
                <strong>{s.nom}</strong>{a.strategie === id && <span className="etiquette">en vigueur</span>}
                <br /><span className="tres-petit muet">{s.description}</span>
                <br /><span className="tres-petit">Une fois les contrats renégociés : {pct(ap.deplace * 100, 0)} des achats déplacés, surcoût d'environ {md(ap.prime, 2)} par an, sécurité {nombre(ap.securite, 0)} / 100.</span>
              </span>
            </label>
          );
        })}
      </fieldset>
      {a.sources.length > 0 && <p className="tres-petit muet" style={{ margin: 0 }}>Sources : {a.sources.map((s, i) => <span key={s.url}>{i > 0 && ' · '}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.titre}</a></span>)}</p>}
    </div>
  );
}

const UNITES_STOCK = { petrole: (v) => `${nombre(v, 0)} jours`, gaz: (v) => `${nombre(v, 0)} %`, uranium: (v) => `${nombre(v, v % 1 ? 2 : 0)} an${v >= 2 ? 's' : ''}`, metaux: (v) => `${nombre(v, 0)} mois` };
const AIDES_STOCKS = {
  petrole: 'Les distributeurs doivent garder l\'équivalent de 29,5 % des ventes de l\'année précédente (un peu plus de 100 jours) ; la SAGESS les gère, financée par une contribution sur les carburants. Des stocks plus élevés amortissent mieux les crises (Ormuz, Libye, OPEP+).',
  gaz: 'Remplissage visé des stockages au 1er novembre (environ 130 TWh de capacité en France). L\'Union vise 90 %, avec une souplesse de dix points quand le marché est tendu. Des stockages pleins protègent l\'hiver, mais il faut les remplir l\'été, parfois au prix fort.',
  uranium: 'EDF et Orano détiennent environ deux ans de consommation (estimation). L\'uranium se stocke facilement et pèse peu dans le coût de l\'électricité nucléaire (environ 5 %).',
  metaux: 'La France n\'a pas de stock public de métaux critiques comparable aux stocks pétroliers (hypothèse de départ du jeu). Un stock protège l\'industrie (automobile, défense, électronique) d\'un embargo ou d\'une pénurie, mais immobilise de l\'argent public.',
};

function Stocks({ r, dec, changer, periode }) {
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Stocks stratégiques <Info texte="Les stocks se reconstituent progressivement après un prélèvement. Leur coût de portage (stockage, immobilisation) au-delà du niveau de départ est payé par les consommateurs (pétrole, gaz, uranium) ou par le budget de l'État (métaux)." /></h3>
      <p className="tres-petit muet" style={{ margin: 0 }}>Pendant une crise, les dossiers de l'onglet Événements proposent de puiser dans les stocks : la part de la crise couverte dépend de ce qui reste au-dessus du seuil d'urgence. Un nouveau niveau visé s'applique au tour suivant ; la reconstitution prend du temps (voir chaque stock).</p>
      <div className="rythmes">
        {r.stocks.map((s) => {
          const voulu = dec.stocks?.[s.id] ?? s.politique;
          const u = UNITES_STOCK[s.id];
          return (
            <fieldset key={s.id} className={`pile choix-energie rythme ${dec.stocks?.[s.id] ? 'actif' : ''}`}>
              <legend><strong>{s.nom}</strong></legend>
              <div className="ligne espace" style={{ alignItems: 'baseline' }}>
                <span className="tres-petit muet">Niveau actuel</span>
                <span className="chiffres">{u(s.niveau)}{Math.abs(s.niveau - s.cible) > 0.01 && <span className="tres-petit muet"> → {u(s.cible)}</span>}</span>
              </div>
              <div className="jauge" aria-hidden="true"><div style={{ width: `${Math.min(100, s.niveau / Math.max(...s.niveaux.map((x) => x.valeur), 1) * 100)}%` }} /></div>
              {s.niveaux.map((n) => (
                <label key={n.id} className="option-case">
                  <input type="radio" name={`stock-${s.id}`} checked={voulu === n.id} onChange={() => changer('stocks', s.id, n.id, s.politique)} />
                  <span>
                    <strong>{n.nom}</strong> <span className="tres-petit muet">({u(n.valeur)})</span>{s.politique === n.id && <span className="etiquette">en vigueur</span>}
                    {(n.portage > 0.0005 || n.constitution > 0.0005) && <><br /><span className="tres-petit">Constitution : {md(n.constitution, 2)} · portage : {md(n.portage, 2)} par an, {NOMS_PAYEUR[s.payeur]}</span></>}
                  </span>
                </label>
              ))}
              <p className="tres-petit muet" style={{ margin: 0 }}>{AIDES_STOCKS[s.id]}</p>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}

function Metaux({ r, allerA }) {
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Métaux critiques : où sont les dépendances ? <Info texte="Part du premier pays dans le raffinage ou la production mondiale (ordres de grandeur souvent cités). Le recyclage, l'ouverture de mines en Europe et les batteries sans cobalt réduisent la dépendance au fil des événements." /></h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance">
          <thead>
            <tr><th>Métal</th><th>Premier fournisseur mondial</th><th>Dépendance</th><th className="nombre">Prix</th><th className="nombre">Importations</th></tr>
          </thead>
          <tbody>
            {r.metaux.map((m) => (
              <tr key={m.id}>
                <td><strong>{m.nom}</strong><div className="tres-petit muet">{m.usage}</div></td>
                <td>{m.principal}</td>
                <td style={{ minWidth: '7rem' }}>
                  <div className="tres-petit chiffres">{pct(m.dependance * 100, 0)}{m.dependance < m.part - 0.005 && <span className="muet"> (départ {pct(m.part * 100, 0)})</span>}</div>
                  <div className="jauge" aria-hidden="true"><div style={{ width: `${m.dependance * 100}%` }} /></div>
                </td>
                <td className="nombre chiffres">{nombre(m.prix, 0)} {m.unite}</td>
                <td className="nombre chiffres">{md(m.importations, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tres-petit muet" style={{ margin: 0 }}>
        Les métaux pèsent peu dans la facture (quelques milliards d'euros par an), mais une rupture peut arrêter des usines entières : sans aimants chinois, pas de moteur électrique.
        {allerA && <> Le thème « Souveraineté et puissance économique » de l'onglet Réformes et l'onglet <button type="button" className="lien tres-petit" onClick={() => allerA('relocalisation')}>Produire en France</button> agissent aussi sur ces dépendances.</>}
      </p>
    </div>
  );
}

/** Ce que le pays joué doit acheter à l'étranger (sources : SOURCES_MATIERES, selon le pays). */
const DEPENDANCES = {
  france: 'La France importe la quasi-totalité de son pétrole, de son gaz et de son uranium, et l\'essentiel des métaux de la transition (cuivre, lithium, nickel, cobalt, terres rares).',
  allemagne: 'L\'Allemagne importe 98 % de son pétrole, environ 95 % de son gaz et l\'essentiel des métaux de la transition (cuivre, lithium, nickel, cobalt, terres rares). Elle ne produit plus d\'électricité nucléaire depuis 2023.',
  etatsUnis: 'Les États-Unis vendent plus de pétrole et de gaz qu\'ils n\'en achètent : ils sont le premier exportateur mondial de gaz naturel liquéfié. Mais le prix à la pompe suit le marché mondial, et le pays dépend de l\'étranger pour son uranium (93 % en 2025), environ deux tiers de ses terres rares et plus de la moitié de son lithium.',
};

function Comprendre({ france }) {
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Comprendre</h3>
      <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
        <li><strong>Pourquoi le gaz réagit plus fort que le pétrole ?</strong> Le pétrole se transporte facilement par bateau et son marché est mondial. Le gaz dépend de gazoducs ou de terminaux de liquéfaction : quand l'Europe perd un fournisseur, elle doit surenchérir face à l'Asie. En 2022, le TTF a dépassé 300 €/MWh.</li>
        <li><strong>Diversifier coûte, mais assure.</strong> Acheter à des fournisseurs plus lointains ou plus chers est une prime d'assurance : elle se paie chaque année et ne rapporte que le jour où une crise frappe un fournisseur instable.</li>
        <li><strong>Acheter chez les alliés n'est pas sans risque.</strong> Remplacer le gaz russe par du GNL américain réduit le risque géopolitique, mais concentre la dépendance sur un seul pays, dont la politique commerciale peut changer.</li>
        <li><strong>Les stocks ne servent qu'une fois.</strong> Puiser dans les réserves amortit un choc ; il faut ensuite les reconstituer, souvent quand les prix sont encore élevés.</li>
        <li><strong>Le nucléaire protège la facture.</strong> L'uranium pèse environ 5 % du coût de l'électricité nucléaire, et se stocke pour des années : c'est pourquoi la France a moins souffert de la crise du gaz de 2022 que l'Allemagne, malgré l'arrêt de nombreux réacteurs.</li>
        {france && <li><strong>Ce que voit l'économie.</strong> La hausse du pétrole et du gaz pèse sur la croissance (pouvoir d'achat, coûts des entreprises) et sur l'inflation ; elle creuse le déficit commercial. Les surcoûts de vos stratégies passent dans les prix de l'énergie ; le stock de métaux, dans le budget de l'État.</li>}
      </ul>
    </div>
  );
}
