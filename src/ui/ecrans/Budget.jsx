import React from 'react';
import { MINISTERES, GROUPES } from '../../model/ministeres.js';
import { inertiePoste } from '../../engine/depenses.js';
import { POSTES_CIBLES_PIB, partPIB, montantPourCible, bornesCible, delaiPourCible, variationPourCible } from '../../engine/ciblesPIB.js';
import Badge from '../composants/Badge.jsx';
import Info from '../composants/Info.jsx';
import Apercu from './Apercu.jsx';
import { md, nombre, pct, signe, devise } from '../format.js';

/**
 * Préréglages inspirés des projets de budget officiels. La défense allemande
 * vient du budget fédéral sourcé ; les autres postes sont des ordres de
 * grandeur (approximation, non sourcée poste par poste).
 */
const PREREGLAGES = {
  france: {
    nom: 'Approximation du PLF 2027 (43 Md€ de mesures)',
    note: 'Le PLF 2027 vise un déficit de 5,0 % avec 43 Md€ de mesures nouvelles (source : PLF 2027). Répartition par poste : approximation du jeu. Défense : +10 % (mission Défense 66,5 → 73,2 Md€).',
    budget: { defense: 10, economieFinances: -4, protectionSociale: -1.5, travailEmploi: -4, logement: -4, culture: -4, transports: -3, agriculture: -2, ecologieEnergie: -3, sante: -0.5, interieurJustice: 1 },
  },
  allemagne: {
    nom: 'Approximation du projet de budget fédéral 2027',
    note: 'Défense et Ukraine : 94,2 → 121,3 Md€ (budget fédéral 2027, sourcé). Fonds spécial pour les infrastructures en hausse ; coupes sur l\'allocation logement et le revenu citoyen évoquées au Bundestag. Autres postes : approximation.',
    budget: { defense: 26, transports: 6, ecologieEnergie: 5, travailEmploi: -3, logement: -4, protectionSociale: 0.5, economieFinances: -1 },
  },
};

export default function Budget({ partie, decisions, majDecisions, apercu }) {
  const prix = partie.macro.niveauPrix / 100;
  const postes = Object.entries(partie.budget).sort((a, b) => b[1].montant - a[1].montant);
  const total = postes.reduce((s, [, l]) => s + l.montant, 0);
  const f = partie.finances;
  const pre = PREREGLAGES[partie.pays];
  // Cibles en % du PIB : celles décidées ce trimestre (null = abandon) priment sur celles déjà en vigueur
  const cibleDe = (id) => (decisions.ciblesPIB && id in decisions.ciblesPIB ? decisions.ciblesPIB[id] : partie.ciblesPIB?.[id] ?? null);
  const changerCible = (id, v) => majDecisions((d) => ({ ciblesPIB: { ...(d.ciblesPIB ?? {}), [id]: v } }));
  // Bouger le curseur en volume d'un poste abandonne sa cible en % du PIB
  const changer = (id, v) => majDecisions((d) => ({ budget: { ...d.budget, [id]: v }, ...(cibleDe(id) !== null ? { ciblesPIB: { ...(d.ciblesPIB ?? {}), [id]: null } } : {}) }));
  const sansCibles = (ids) => Object.fromEntries(ids.filter((id) => POSTES_CIBLES_PIB[id]).map((id) => [id, null]));
  return (
    <div className="pile">
      <div className="ligne espace">
        <h2>Budget des ministères</h2>
        <div className="ligne">
          {pre && <button type="button" className="bouton" title={pre.note} onClick={() => majDecisions((d) => ({ budget: { ...d.budget, ...pre.budget }, ciblesPIB: { ...(d.ciblesPIB ?? {}), ...sansCibles(Object.keys(pre.budget)) } }))}>Charger : {pre.nom}</button>}
          <button type="button" className="bouton" onClick={() => majDecisions({ budget: Object.fromEntries(Object.keys(partie.budget).map((id) => [id, 0])), ciblesPIB: sansCibles(Object.keys(partie.budget)) })}>Tout remettre à 0 %</button>
        </div>
      </div>
      <p className="muet petit">
        {partie.pays === 'etatsUnis'
          ? <>Vous pilotez le budget <strong>fédéral</strong> (les États fédérés ne sont pas inclus). Social Security, Medicare et Medicaid sont des dépenses « obligatoires » ; les autres postes sont « discrétionnaires » et votés chaque année par le Congrès.</>
          : <>Vous pilotez la dépense de toutes les administrations publiques ({partie.pays === 'france' ? 'État, Sécurité sociale, collectivités' : 'Bund, Länder, communes, assurances sociales'}).</>} Chaque curseur fixe une variation <strong>en volume</strong> (hors inflation) par rapport au niveau de départ : 0 % maintient le pouvoir d'achat du poste. Le montant rejoint la cible progressivement : on réduit plus vite un investissement qu'une masse salariale. Les retraites dépendent de règles (âge, indexation) : modifiez-les dans « Réformes ».
      </p>

      <div className="grille-2">
        <div className="carte petit">
          <div className="ligne espace"><span>Dépenses hors intérêts</span><strong className="chiffres">{md(total, 0)}</strong></div>
          <div className="ligne espace"><span>Charge d'intérêts</span><strong className="chiffres">{md(f.interets, 0)}</strong></div>
          <div className="ligne espace"><span>Recettes</span><strong className="chiffres">{md(f.recettes, 0)}</strong></div>
          <div className="ligne espace"><span>Déficit</span><strong className="chiffres">{md(f.deficit, 0)} ({pct(f.deficitRatio)})</strong></div>
          <div className="ligne espace"><span>Solde hors intérêts</span><strong className="chiffres">{md(f.soldePrimaire, 0)}</strong></div>
        </div>
        <Apercu apercu={apercu} partie={partie} />
      </div>

      <CiblesPIB partie={partie} cibleDe={cibleDe} changerCible={changerCible} />

      <div className="carte" style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr><th>Poste</th><th className="nombre">Montant (Md{devise()}/an)</th><th style={{ minWidth: 220 }}>Variation en volume</th><th className="nombre">Cible</th><th>Groupes sensibles</th></tr>
          </thead>
          <tbody>
            {postes.map(([id, l]) => {
              const def = MINISTERES[id];
              const c = cibleDe(id);
              const v = c !== null ? variationPourCible(partie, id, c) : (decisions.budget[id] ?? l.variationVolume ?? 0);
              const cible = l.montantInitial * (l.facteurBesoins ?? 1) * prix * (1 + v / 100);
              const vitesse = inertiePoste(id, partie.mode) * 100;
              const groupes = Object.entries(def.groupes ?? {}).filter(([, x]) => x >= 0.4).map(([g]) => GROUPES[g].nom.split(' ')[0]).join(', ');
              return (
                <tr key={id}>
                  <td>
                    <div className="ligne" style={{ gap: '0.35rem' }}><strong className="petit">{def.nom}</strong><Info texte={def.description} /></div>
                    {id === 'sante' && partie.statique.vieillissement?.besoinsSanteParAn > 0 && (
                      <div className="tres-petit muet">À 0 %, la dépense suit les besoins liés au vieillissement (+{nombre(partie.statique.vieillissement.besoinsSanteParAn, 1)} % par an en volume{(l.facteurBesoins ?? 1) > 1.001 ? `, soit +${nombre(((l.facteurBesoins ?? 1) - 1) * 100, 1)} % depuis le départ` : ''}).</div>
                    )}
                    <Badge provenance={partie.statique.ministeres[id]?.provenance} />
                  </td>
                  <td className="nombre">{nombre(l.montant, 1)}<div className="tres-petit muet">{pct(l.montant / total * 100)} du total</div></td>
                  <td>
                    {c !== null ? (
                      <div className="tres-petit">
                        <strong>Piloté en % du PIB</strong> : {nombre(c, 1)} %{id === 'recherche' ? ' d\'effort total de R&D' : ''}, soit {signe(v, 0, ' %')} en volume.
                        <div><button type="button" className="lien" onClick={() => changerCible(id, null)}>Revenir au curseur en volume</button></div>
                      </div>
                    ) : def.pilotage === 'curseur' ? (
                      <>
                        <input type="range" min={-25} max={30} step={0.5} value={v} onChange={(ev) => changer(id, Number(ev.target.value))} aria-label={`Variation en volume : ${def.nom}`} />
                        <div className="ligne espace tres-petit"><span className="chiffres">{signe(v, 1, ' %')}</span><span className="muet">max. {nombre(vitesse, 1)} % par trimestre</span></div>
                      </>
                    ) : <span className="tres-petit muet">Selon les règles (voir Réformes)</span>}
                  </td>
                  <td className="nombre">{def.pilotage === 'curseur' || c !== null ? nombre(cible, 1) : '—'}</td>
                  <td className="tres-petit muet">{groupes}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Cibles en % du PIB pour la recherche, la défense, la sécurité et la justice.
 * Le montant visé suit le PIB ; il est atteint au rythme de l'inertie budgétaire.
 */
function CiblesPIB({ partie, cibleDe, changerCible }) {
  const postes = Object.entries(POSTES_CIBLES_PIB).filter(([id]) => partie.budget[id]);
  if (!postes.length) return null;
  const facile = partie.mode === 'facile';
  return (
    <div className="carte cibles-pib">
      <h3 style={{ marginTop: 0 }}>Cibles en % du PIB</h3>
      <p className="petit muet" style={{ marginTop: 0 }}>Fixez directement la part de la richesse nationale consacrée à ces priorités, jusqu'à 10 % du PIB. La cible suit le PIB : si l'économie grandit, le budget aussi. Le montant la rejoint progressivement{facile ? ' (rapidement en mode Facile)' : ' : on ne forme pas des chercheurs ni on ne recrute des gendarmes en un trimestre'}. Les hausses se financent par la dette, des impôts ou des économies ailleurs, et passent par le vote du budget.</p>
      <div className="cibles-pib-grille">
        {postes.map(([id, conf]) => {
          const actuel = partPIB(partie, id);
          const cible = cibleDe(id);
          const { min, max } = bornesCible(partie, id);
          const valeur = cible ?? Math.round(actuel * 10) / 10;
          const montant = partie.budget[id].montant;
          const vise = cible !== null ? montantPourCible(partie, id, cible) : null;
          const delai = cible !== null ? delaiPourCible(partie, id, cible) : 0;
          return (
            <div key={id} className={`cible-pib ${cible !== null ? 'active' : ''}`}>
              <div className="ligne espace" style={{ alignItems: 'baseline' }}>
                <div className="ligne" style={{ gap: '0.35rem' }}><strong>{conf.court}</strong><Info texte={conf.explication} /></div>
                <span className="chiffres cible-pib-valeur">{nombre(valeur, 1)} %</span>
              </div>
              <input type="range" min={min} max={max} step={0.1} value={valeur} list={`reperes-${id}`}
                onChange={(ev) => changerCible(id, Number(ev.target.value))} aria-label={`Cible en % du PIB : ${conf.nom}`} />
              <datalist id={`reperes-${id}`}>{conf.reperes.map((r) => <option key={r.valeur} value={r.valeur} />)}</datalist>
              <div className="ligne espace tres-petit muet"><span>{nombre(min, 1)} %</span><span>aujourd'hui : {nombre(actuel, 2)} %</span><span>{nombre(max, 0)} %</span></div>
              {cible === null ? (
                <p className="tres-petit muet" style={{ margin: '0.3rem 0 0' }}>Pas de cible : le poste « {conf.poste} » suit le curseur en volume ci-dessous. Déplacez ce curseur pour fixer une cible.</p>
              ) : (
                <div className="tres-petit" style={{ marginTop: '0.3rem' }}>
                  <div>Poste « {conf.poste} » : <strong>{md(vise, 1)}</strong> par an visés, contre {md(montant, 1)} aujourd'hui ({signe(vise - montant, 1, ` Md${devise()}`)}).</div>
                  <div className="muet">{delai === 0 ? 'Cible atteinte.' : `Atteinte en ${delai <= 4 ? `${delai} trimestre${delai > 1 ? 's' : ''}` : `${nombre(delai / 4, 1)} ans environ`} au rythme maximal.`}{id === 'recherche' ? ' Le reste vient de la recherche privée entraînée.' : ''}</div>
                  <button type="button" className="lien" onClick={() => changerCible(id, null)}>Supprimer la cible</button>
                </div>
              )}
              {conf.reperes.length > 0 && <div className="tres-petit muet" style={{ marginTop: '0.25rem' }}>Repères : {conf.reperes.map((r) => r.texte).join(' · ')}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
