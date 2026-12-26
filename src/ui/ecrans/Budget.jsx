import React, { useState } from 'react';
import { MINISTERES, GROUPES } from '../../model/ministeres.js';
import { inertiePoste } from '../../engine/depenses.js';
import { POSTES_CIBLES_PIB, CIBLE_INDUSTRIE, partPIB, montantPourCible, bornesCible, delaiPourCible, variationPourCible, pilotableEnPIB, bornesMontant, variationPourMontant, delaiPourMontant, sousPlancher } from '../../engine/ciblesPIB.js';
import { POLITIQUE_INDUSTRIELLE, REPARTITION_INDUSTRIE, gainPolitiqueIndustrielle, supplementIndustrie, delaiIndustrie } from '../../engine/industrie.js';
import { DEPART_SOUVERAINETE } from '../../data/reformesSouverainete.js';
import Badge from '../composants/Badge.jsx';
import Info from '../composants/Info.jsx';
import Apercu from './Apercu.jsx';
import { parHabitant, montant } from '../../engine/index.js';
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
    note: 'Défense et Ukraine : 94,2 → 121,3 Md€ (budget fédéral 2027, sourcé). Fonds spécial pour les infrastructures en hausse ; coupes sur l\'allocation logement et l\'aide minimale (qui a remplacé le revenu citoyen en 2026) évoquées au Bundestag. Autres postes : approximation.',
    budget: { defense: 26, transports: 6, ecologieEnergie: 5, travailEmploi: -3, logement: -4, protectionSociale: 0.5, economieFinances: -1 },
  },
};

export default function Budget({ partie, decisions, majDecisions, apercu }) {
  const prix = partie.macro.niveauPrix / 100;
  const postes = Object.entries(partie.budget).sort((a, b) => b[1].montant - a[1].montant);
  const total = postes.reduce((s, [, l]) => s + l.montant, 0);
  const f = partie.finances;
  const pre = PREREGLAGES[partie.pays];
  // Cibles en % du PIB et enveloppes en milliards : celles décidées ce trimestre (null = abandon) priment sur celles en vigueur
  const cibleDe = (id) => (decisions.ciblesPIB && id in decisions.ciblesPIB ? decisions.ciblesPIB[id] : partie.ciblesPIB?.[id] ?? null);
  const enveloppeDe = (id) => (decisions.ciblesMd && id in decisions.ciblesMd ? decisions.ciblesMd[id] : partie.ciblesMd?.[id] ?? null);
  // Un poste a au plus une cible : en fixer une d'un type abandonne celle de l'autre
  const changerCible = (id, v) => majDecisions((d) => ({ ciblesPIB: { ...(d.ciblesPIB ?? {}), [id]: v }, ...(v !== null && enveloppeDe(id) !== null ? { ciblesMd: { ...(d.ciblesMd ?? {}), [id]: null } } : {}) }));
  const changerEnveloppe = (id, v) => majDecisions((d) => ({ ciblesMd: { ...(d.ciblesMd ?? {}), [id]: v }, ...(v !== null && cibleDe(id) !== null ? { ciblesPIB: { ...(d.ciblesPIB ?? {}), [id]: null } } : {}) }));
  // Bouger le curseur en volume d'un poste abandonne sa cible en % du PIB ou son enveloppe
  const changer = (id, v) => majDecisions((d) => ({
    budget: { ...d.budget, [id]: v },
    ...(cibleDe(id) !== null ? { ciblesPIB: { ...(d.ciblesPIB ?? {}), [id]: null } } : {}),
    ...(enveloppeDe(id) !== null ? { ciblesMd: { ...(d.ciblesMd ?? {}), [id]: null } } : {}),
  }));
  const sansCibles = (ids) => Object.fromEntries(ids.filter((id) => pilotableEnPIB(id)).map((id) => [id, null]));
  // Pilotage du tableau : variation en volume (par défaut), part du PIB ou milliards pour chaque poste
  const [modePilotage, setModePilotage] = useState(() => (Object.keys(partie.ciblesMd ?? {}).length ? 'md'
    : Object.keys(partie.ciblesPIB ?? {}).some((id) => partie.budget[id] && !POSTES_CIBLES_PIB[id]) ? 'pib' : 'volume'));
  // Enveloppes fixées : écart avec les crédits actuels (ce que le joueur ajoute ou retire, au milliard près)
  const enveloppes = postes.filter(([id]) => enveloppeDe(id) !== null);
  const ecartEnveloppes = enveloppes.reduce((s, [id, l]) => s + enveloppeDe(id) - l.base, 0);
  return (
    <div className="pile">
      <div className="ligne espace">
        <h2>Budget des ministères</h2>
        <div className="ligne">
          {pre && <button type="button" className="bouton" title={pre.note} onClick={() => majDecisions((d) => ({ budget: { ...d.budget, ...pre.budget }, ciblesPIB: { ...(d.ciblesPIB ?? {}), ...sansCibles(Object.keys(pre.budget)) }, ciblesMd: { ...(d.ciblesMd ?? {}), ...sansCibles(Object.keys(pre.budget)) } }))}>Charger : {pre.nom}</button>}
          <button type="button" className="bouton" onClick={() => majDecisions({ budget: Object.fromEntries(Object.keys(partie.budget).map((id) => [id, 0])), ciblesPIB: sansCibles(Object.keys(partie.budget)), ciblesMd: sansCibles(Object.keys(partie.budget)) })}>Tout remettre à 0 %</button>
        </div>
      </div>
      <p className="muet petit">
        {partie.pays === 'etatsUnis'
          ? <>Vous pilotez le budget <strong>fédéral</strong> (les États fédérés ne sont pas inclus). Social Security, Medicare et Medicaid sont des dépenses « obligatoires » ; les autres postes sont « discrétionnaires » et votés chaque année par le Congrès.</>
          : <>Vous pilotez la dépense de toutes les administrations publiques ({partie.pays === 'france' ? 'État, Sécurité sociale, collectivités' : 'Bund, Länder, communes, assurances sociales'}).</>} Chaque poste se pilote <strong>en volume</strong> (hors inflation, par rapport au niveau de départ : 0 % maintient le pouvoir d'achat du poste), <strong>en % du PIB</strong> (la cible suit alors la croissance) ou <strong>en milliards</strong>, au milliard près (une enveloppe en monnaie courante : l'inflation la grignote en volume, comme un gel des crédits). Le montant rejoint la cible progressivement : on réduit plus vite un investissement qu'une masse salariale. Les retraites dépendent de règles (âge, indexation) : modifiez-les dans « Réformes ».
      </p>

      <div className="grille-2">
        <div className="carte petit">
          <div className="ligne espace"><span>Dépenses hors intérêts</span><strong className="chiffres">{md(total, 0)}</strong></div>
          <div className="ligne espace"><span>Charge d'intérêts</span><strong className="chiffres">{md(f.interets, 0)}</strong></div>
          <div className="ligne espace"><span>Recettes</span><strong className="chiffres">{md(f.recettes, 0)}</strong></div>
          <div className="ligne espace"><span>Déficit</span><strong className="chiffres">{md(f.deficit, 0)} ({pct(f.deficitRatio)})</strong></div>
          <div className="ligne espace"><span>Solde hors intérêts</span><strong className="chiffres">{md(f.soldePrimaire, 0)}</strong></div>
          <p className="tres-petit muet" style={{ margin: '0.4rem 0 0' }}>Par habitant et par an : {montant(parHabitant(partie, total + f.interets), devise())} de dépenses publiques (dont {montant(parHabitant(partie, f.interets), devise())} d'intérêts), {montant(parHabitant(partie, f.recettes), devise())} de recettes{f.deficit > 0 ? `, ${montant(parHabitant(partie, f.deficit), devise())} empruntés` : ''}.</p>
        </div>
        <Apercu apercu={apercu} partie={partie} />
      </div>

      <CiblesPIB partie={partie} cibleDe={cibleDe} enveloppeDe={enveloppeDe} changerCible={changerCible} />

      <div className="carte" style={{ overflowX: 'auto' }}>
        <div className="ligne espace" style={{ marginBottom: '0.6rem' }}>
          <strong>Tous les postes</strong>
          <div className="ligne" role="group" aria-label="Mode de pilotage des postes">
            <span className="petit muet">Piloter en :</span>
            <button type="button" className={`bouton petit ${modePilotage === 'volume' ? 'principal' : ''}`} aria-pressed={modePilotage === 'volume'} onClick={() => setModePilotage('volume')}>variation en volume</button>
            <button type="button" className={`bouton petit ${modePilotage === 'pib' ? 'principal' : ''}`} aria-pressed={modePilotage === 'pib'} onClick={() => setModePilotage('pib')}>% du PIB</button>
            <button type="button" className={`bouton petit ${modePilotage === 'md' ? 'principal' : ''}`} aria-pressed={modePilotage === 'md'} onClick={() => setModePilotage('md')}>milliards (Md{devise()})</button>
          </div>
        </div>
        {modePilotage === 'md' && (
          <p className="petit muet" style={{ marginTop: 0 }}>
            Tapez les crédits de l'année ou ajustez-les par pas de 1 ou 10 milliards. L'enveloppe porte sur les crédits que vous votez : les mesures des réformes, des plans et des événements s'y ajoutent{partie.budget.travailEmploi ? ', et les allocations chômage suivent toujours la conjoncture' : ''}. Elle reste fixe en valeur jusqu'à ce que vous la changiez.
            {enveloppes.length > 0 && <> <strong className="chiffres">{enveloppes.length} enveloppe{enveloppes.length > 1 ? 's' : ''} fixée{enveloppes.length > 1 ? 's' : ''}, {signe(ecartEnveloppes, 0, ` Md${devise()}`)} par rapport aux crédits actuels.</strong></>}
          </p>
        )}
        <table>
          <thead>
            <tr><th>Poste</th><th className="nombre">Montant (Md{devise()}/an)</th><th style={{ minWidth: modePilotage === 'md' ? 170 : 200 }}>{modePilotage === 'pib' ? 'Part du PIB visée' : modePilotage === 'md' ? `Crédits (Md${devise()}/an, au milliard près)` : 'Variation en volume'}</th><th className="nombre">Cible (Md{devise()}/an)</th><th>Groupes sensibles</th></tr>
          </thead>
          <tbody>
            {postes.map(([id, l]) => {
              const def = MINISTERES[id];
              const c = cibleDe(id);
              const env = enveloppeDe(id);
              const v = env !== null ? variationPourMontant(partie, id, env) : c !== null ? variationPourCible(partie, id, c) : (decisions.budget[id] ?? l.variationVolume ?? 0);
              const cible = l.montantInitial * (l.facteurBesoins ?? 1) * prix * (1 + v / 100);
              const vitesse = inertiePoste(id, partie.mode) * 100;
              const groupes = Object.entries(def.groupes ?? {}).filter(([, x]) => x >= 0.4).map(([g]) => GROUPES[g].nom.split(' ')[0]).join(', ');
              return (
                <tr key={id}>
                  <td>
                    <div className="ligne" style={{ gap: '0.35rem' }}><strong className="petit">{def.nom}</strong><Info texte={def.description} /></div>
                    {partie.statique.programmation?.[id] ? (
                      <div className="tres-petit muet">À 0 %, la dépense suit {partie.statique.programmation[id].nom}{Math.abs((l.facteurBesoins ?? 1) - 1) > 0.001 ? ` : ${signe(((l.facteurBesoins ?? 1) - 1) * 100, 0, ' %')} en volume depuis le départ` : ''}.</div>
                    ) : id === 'sante' && partie.statique.vieillissement?.besoinsSanteParAn > 0 && (
                      <div className="tres-petit muet">À 0 %, la dépense suit les besoins liés au vieillissement (+{nombre(partie.statique.vieillissement.besoinsSanteParAn, 1)} % par an en volume{(l.facteurBesoins ?? 1) > 1.001 ? `, soit +${nombre(((l.facteurBesoins ?? 1) - 1) * 100, 1)} % depuis le départ` : ''}).</div>
                    )}
                    <Badge provenance={partie.statique.ministeres[id]?.provenance} />
                  </td>
                  <td className="nombre">{nombre(l.montant, 1)}<div className="tres-petit muet">{pct(l.montant / total * 100)} du total</div><div className="tres-petit muet" title="Montant annuel divisé par le nombre d'habitants">≈ {montant(parHabitant(partie, l.montant), devise())} par habitant</div></td>
                  <td>
                    {modePilotage === 'pib' && pilotableEnPIB(id) ? (
                      <CurseurPIB partie={partie} id={id} cible={c} changerCible={changerCible} />
                    ) : modePilotage === 'md' && pilotableEnPIB(id) ? (
                      <SaisieMilliards partie={partie} id={id} enveloppe={env} cibleActuelle={cible} cibleEnPIB={c} changerEnveloppe={changerEnveloppe} />
                    ) : env !== null ? (
                      <div className="tres-petit">
                        <strong>Piloté en milliards</strong> : {md(env, 0)} par an, soit {signe(v, 0, ' %')} en volume aujourd'hui.
                        <div><button type="button" className="lien" onClick={() => changerEnveloppe(id, null)}>Revenir au curseur en volume</button></div>
                      </div>
                    ) : c !== null ? (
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
                  <td className="nombre">{def.pilotage === 'curseur' || c !== null ? nombre(cible, 1) : '—'}{c !== null && <div className="tres-petit muet">{nombre(c, c < 1 ? 2 : 1)} % du PIB</div>}{env !== null && <div className="tres-petit muet">enveloppe fixée</div>}</td>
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
 * Saisie des crédits d'un poste au milliard près : champ numérique et pas de
 * 1 ou 10 milliards. Sans enveloppe, le champ part de ce que vise le poste
 * aujourd'hui (curseur en volume ou cible en % du PIB).
 */
function SaisieMilliards({ partie, id, enveloppe, cibleActuelle, cibleEnPIB, changerEnveloppe }) {
  const l = partie.budget[id];
  const nom = MINISTERES[id].nom;
  const { min, max } = bornesMontant(partie, id);
  const valeur = enveloppe ?? Math.min(max, Math.max(min, Math.round(cibleActuelle)));
  const regler = (x) => changerEnveloppe(id, Math.min(max, Math.max(min, Math.round(x))));
  const delai = enveloppe !== null ? delaiPourMontant(partie, id, enveloppe) : 0;
  // Ce qui s'ajoute aux crédits votés : mesures des réformes, plans, événements (et conjoncture pour l'emploi)
  const enPlus = l.montant - l.base;
  const pas = (k) => (
    <button type="button" className="bouton petit" onClick={() => regler(valeur + k)} disabled={k < 0 ? valeur <= min : valeur >= max}
      aria-label={`${k < 0 ? 'Moins' : 'Plus'} ${Math.abs(k)} milliard${Math.abs(k) > 1 ? 's' : ''} : ${nom}`}>{k < 0 ? '−' : '+'}{Math.abs(k)}</button>
  );
  return (
    <>
      <div className="saisie-md">
        {pas(-10)}{pas(-1)}
        <ChampMilliards valeur={valeur} min={min} max={max} fixee={enveloppe !== null} valider={regler} libelle={`Crédits de l'année, en milliards : ${nom}`} />
        {pas(1)}{pas(10)}
      </div>
      <div className="ligne espace tres-petit">
        <span className="chiffres">{enveloppe === null ? 'pas d\'enveloppe fixée' : <strong>{signe(variationPourMontant(partie, id, enveloppe), 1, ' %')} en volume</strong>}</span>
        <span className="muet">{enveloppe === null ? `crédits actuels ${nombre(l.base, 1)}` : delai === 0 ? 'atteinte' : `en ${delai <= 4 ? `${delai} trim.` : `${nombre(delai / 4, 1)} ans`}`}</span>
      </div>
      {enveloppe !== null && sousPlancher(partie, id, enveloppe) && <div className="tres-petit">Sous le plancher : les crédits ne descendent pas sous 30 % du niveau de départ.</div>}
      {Math.abs(enPlus) >= 0.05 && <div className="tres-petit muet">{enPlus > 0 ? 'En plus' : 'En moins'} : {md(Math.abs(enPlus), 1)} {id === 'travailEmploi' ? 'de mesures et d\'allocations liées au chômage' : 'de mesures (réformes, plans, événements)'}.</div>}
      {enveloppe === null && cibleEnPIB !== null && <div className="tres-petit muet">Cible actuelle : {nombre(cibleEnPIB, cibleEnPIB < 1 ? 2 : 1)} % du PIB ; saisir un montant la remplace.</div>}
      {enveloppe !== null && <div className="tres-petit"><button type="button" className="lien" onClick={() => changerEnveloppe(id, null)}>Supprimer l'enveloppe</button></div>}
    </>
  );
}

/**
 * Champ numérique au milliard près : la valeur compte dès qu'elle est dans
 * les bornes ; en quittant le champ (ou avec Entrée), elle y est ramenée.
 */
function ChampMilliards({ valeur, min, max, fixee, valider, libelle }) {
  const [texte, setTexte] = useState(null); // saisie en cours (null : afficher la valeur)
  const lire = (t) => { const x = Math.round(Number(String(t).replace(',', '.'))); return String(t).trim() !== '' && Number.isFinite(x) ? x : null; };
  const terminer = () => { if (texte !== null) { const x = lire(texte); if (x !== null) valider(x); setTexte(null); } };
  return (
    <input type="number" inputMode="numeric" min={min} max={max} step={1} className={`champ-md chiffres ${fixee ? 'fixee' : ''}`}
      value={texte ?? String(valeur)} aria-label={libelle}
      onChange={(ev) => { setTexte(ev.target.value); const x = lire(ev.target.value); if (x !== null && x >= min && x <= max) valider(x); }}
      onBlur={terminer}
      onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.currentTarget.blur(); } else if (ev.key === 'Escape') setTexte(null); }} />
  );
}

/** Curseur en % du PIB d'une ligne du tableau (tous les postes pilotables). */
function CurseurPIB({ partie, id, cible, changerCible }) {
  const actuel = partPIB(partie, id);
  const { min, max, pas } = bornesCible(partie, id);
  const dec = pas < 0.1 ? 2 : 1;
  const valeur = cible ?? Number(actuel.toFixed(dec));
  const delai = cible !== null ? delaiPourCible(partie, id, cible) : 0;
  return (
    <>
      <input type="range" min={min} max={max} step={pas} value={valeur} onChange={(ev) => changerCible(id, Number(ev.target.value))} aria-label={`Part du PIB : ${MINISTERES[id].nom}`} />
      <div className="ligne espace tres-petit">
        <span className="chiffres"><strong>{nombre(valeur, dec)} %</strong>{id === 'recherche' ? ' (R&D totale)' : ''}</span>
        <span className="muet">{cible === null ? `aujourd'hui ${nombre(actuel, dec)} %` : delai === 0 ? 'atteinte' : `en ${delai <= 4 ? `${delai} trim.` : `${nombre(delai / 4, 1)} ans`}`}</span>
      </div>
      {cible !== null && <div className="tres-petit"><button type="button" className="lien" onClick={() => changerCible(id, null)}>Supprimer la cible</button></div>}
    </>
  );
}

/**
 * Cibles en % du PIB pour la recherche, la défense, la sécurité et la justice.
 * Le montant visé suit le PIB ; il est atteint au rythme de l'inertie budgétaire.
 */
function CiblesPIB({ partie, cibleDe, enveloppeDe, changerCible }) {
  const postes = Object.entries(POSTES_CIBLES_PIB).filter(([id]) => partie.budget[id]);
  if (!postes.length) return null;
  const facile = partie.mode === 'facile';
  return (
    <div className="carte cibles-pib">
      <h3 style={{ marginTop: 0 }}>Priorités en % du PIB</h3>
      <p className="petit muet" style={{ marginTop: 0 }}>Fixez directement la part de la richesse nationale consacrée à ces priorités, jusqu'à 10 % du PIB. La cible suit le PIB : si l'économie grandit, le budget aussi. Le montant la rejoint progressivement{facile ? ' (rapidement en mode Facile)' : ` : il faut du temps pour former des chercheurs ou recruter des ${partie.pays === 'france' ? 'gendarmes' : 'policiers'}`}. Les hausses se financent par la dette, des impôts ou des économies ailleurs, et passent par le vote du budget.</p>
      <div className="cibles-pib-grille">
        {partie.politiqueIndustrielle && <BlocIndustrie partie={partie} cible={cibleDe(CIBLE_INDUSTRIE)} changerCible={changerCible} />}
        {postes.map(([id, conf]) => {
          const actuel = partPIB(partie, id);
          const cible = cibleDe(id);
          const { min, max } = bornesCible(partie, id);
          const valeur = cible ?? Math.round(actuel * 10) / 10;
          const montant = partie.budget[id].montant;
          const enveloppe = enveloppeDe(id);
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
              <div className="bornes-pib tres-petit muet"><span>{nombre(min, 1)} %</span><span>aujourd'hui {nombre(actuel, 2)} %</span><span>{nombre(max, 0)} %</span></div>
              {cible === null && enveloppe !== null ? (
                <p className="tres-petit" style={{ margin: '0.3rem 0 0' }}>Le poste « {conf.poste} » est piloté en milliards : <strong>{md(enveloppe, 0)}</strong> par an (tableau ci-dessous). Déplacer ce curseur remplace l'enveloppe par une cible en % du PIB.</p>
              ) : cible === null ? (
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

/** Politique industrielle : effort public en % du PIB et part de l'industrie dans l'économie (France). */
function BlocIndustrie({ partie, cible, changerCible }) {
  const P = POLITIQUE_INDUSTRIELLE;
  const x = partie.politiqueIndustrielle;
  const valeur = cible ?? Number(x.effort.toFixed(1));
  const part = DEPART_SOUVERAINETE.industrie + gainPolitiqueIndustrielle(partie);
  const supplementVise = Math.max(0, valeur - P.depart) / 100 * partie.macro.pibNominal;
  const delai = delaiIndustrie(partie, valeur);
  const NOMS = { economieFinances: 'aides aux entreprises', education: 'formation', recherche: 'innovation', ecologieEnergie: 'énergie', transports: 'foncier et accès' };
  const repartition = Object.entries(REPARTITION_INDUSTRIE).sort((a, b) => b[1] - a[1]).map(([poste, k]) => `${NOMS[poste] ?? poste} ${Math.round(k * 100)} %`).join(', ');
  return (
    <div className={`cible-pib ${cible !== null ? 'active' : ''}`}>
      <div className="ligne espace" style={{ alignItems: 'baseline' }}>
        <div className="ligne" style={{ gap: '0.35rem' }}><strong>Politique industrielle</strong><Info texte="Effort public pour l'industrie : aides à l'investissement (usines, robots), foncier et sites « clés en main », formation aux métiers de l'industrie, innovation industrielle, raccordements électriques, fonds propres des PME et ETI. Le capital aidé s'accumule et s'use ; la part de l'industrie monte lentement, avec des rendements décroissants (hypothèse de jeu)." /></div>
        <span className="chiffres cible-pib-valeur">{nombre(valeur, 1)} %</span>
      </div>
      <input type="range" min={P.depart} max={P.max} step={0.1} value={valeur} list="reperes-industrie"
        onChange={(ev) => changerCible(CIBLE_INDUSTRIE, Number(ev.target.value))} aria-label="Cible en % du PIB : politique industrielle" />
      <datalist id="reperes-industrie">{P.reperes.map((r) => <option key={r.valeur} value={r.valeur} />)}</datalist>
      <div className="ligne espace tres-petit muet"><span>{nombre(P.depart, 1)} %</span><span>déployé : {nombre(x.effort, 1)} %</span><span>{nombre(P.max, 0)} %</span></div>
      <div className="tres-petit" style={{ marginTop: '0.3rem' }}>
        <div>Industrie : <strong>{nombre(part, 1)} % du PIB</strong> aujourd'hui (départ {nombre(DEPART_SOUVERAINETE.industrie, 1)} %, objectif national 22 %).</div>
        {cible === null ? (
          <div className="muet">Pas d'effort supplémentaire : seul France 2030 continue. Déplacez le curseur pour investir davantage.</div>
        ) : (
          <>
            <div><strong>{md(supplementVise, 1)}</strong> par an de plus qu'aujourd'hui ({repartition}).</div>
            <div className="muet">{delai === 0 ? 'Effort atteint.' : `Effort atteint en ${delai <= 4 ? `${delai} trimestre${delai > 1 ? 's' : ''}` : `${nombre(delai / 4, 1)} ans environ`}`} ; l'industrie, elle, progresse sur des années. Dépense en cours : {md(supplementIndustrie(partie), 1)} par an.</div>
            <button type="button" className="lien" onClick={() => changerCible(CIBLE_INDUSTRIE, null)}>Supprimer la cible</button>
          </>
        )}
      </div>
      <div className="tres-petit muet" style={{ marginTop: '0.25rem' }}>Repère : {P.reperes.map((r) => r.texte).join(' · ')}</div>
    </div>
  );
}
