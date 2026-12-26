import React, { useMemo, useState } from 'react';
import { reformesDisponibles, chiffrerReforme, voterTexte, voieProbable, parcoursLoi, effetOpinionReforme, risqueConstitutionnel, suggestionsReformes, suggestionProgramme, parHabitant, montant, effectif, promessesEnCours } from '../../engine/index.js';
import { GROUPES } from '../../model/ministeres.js';
import Apercu from './Apercu.jsx';
import Capitalisation from './Capitalisation.jsx';
import Programmes from './Programmes.jsx';
import PlansSouverainete from '../composants/PlansSouverainete.jsx';
import VoteCongres from '../composants/VoteCongres.jsx';
import VoteBundestag from '../composants/VoteBundestag.jsx';
import Info from '../composants/Info.jsx';
import { THINK_TANKS } from '../../data/reformesThinkTanks.js';
import { SOURCE_LFI } from '../../data/reformesLFI.js';
import { signe, classeVariation, devise } from '../format.js';
import { nomPeriode } from '../../engine/calendrier.js';
import { voixEnClair } from '../../engine/accord.js';
import { nomAllies } from '../../engine/coalition.js';

/** Sources des propositions : deux think tanks et un programme présidentiel. */
const SOURCES = { ...THINK_TANKS, ...SOURCE_LFI };

/** Thèmes, dans l'ordre d'affichage. */
const THEMES = {
  retraites: 'Retraites', capitalisation: 'Retraites : capitalisation', travail: 'Travail et emploi', croissance: 'Croissance et investissement', souverainete: 'Souveraineté et puissance économique', strategiques: 'Secteurs stratégiques : IA, quantique, puces, spatial, défense', recherche: 'Recherche et innovation', competitivite: 'Compétitivité et exportations', depenses: 'Baisse des dépenses',
  fiscalite: 'Fiscalité et entreprises', sante: 'Santé', protection_sociale: 'Protection sociale', fonction_publique: 'Fonction publique',
  energie: 'Énergie et climat', education: 'Éducation', securite: 'Sécurité et justice', immigration: 'Immigration', logement: 'Logement',
  agriculture: 'Agriculture', outre_mer: 'Outre-mer', institutions: 'Institutions', dette: 'Dette et patrimoine public', regles: 'Règles budgétaires', defense: 'Défense', infrastructures: 'Infrastructures et transports',
};
/** Le texte qui porte chaque réforme, avec les mots et les règles de chaque pays. */
const VEHICULES = {
  france: {
    PLF: { nom: 'Loi de finances', aide: 'Projet de loi de finances : le 49.3 y est utilisable sans limite, au risque d\'une motion de censure.' },
    PLFSS: { nom: 'Financement de la Sécu', aide: 'Projet de loi de financement de la Sécurité sociale : le 49.3 y est utilisable sans limite.' },
    loi: { nom: 'Loi ordinaire', aide: 'Loi ordinaire : il faut une majorité ; un seul 49.3 par session pour les textes non financiers.' },
    'décret': { nom: 'Décret', aide: 'Décret ou mesure réglementaire : pas de vote au Parlement, application rapide.' },
    'initiative européenne': { nom: 'Initiative européenne', aide: 'Démarche auprès des partenaires européens ou de la BCE : pas de vote au Parlement, mais le résultat ne dépend pas de la France seule.' },
    'loi constitutionnelle': { nom: 'Révision constitutionnelle', aide: 'Révision de la Constitution : trois cinquièmes des suffrages exprimés au Congrès, pas de 49.3 possible.' },
  },
  allemagne: {
    PLF: { nom: 'Loi fiscale ou budgétaire', aide: 'Loi votée par le Bundestag, avec l\'accord de chaque parti de la coalition. Un impôt partagé avec les Länder demande aussi 35 voix sur 69 au Bundesrat.' },
    loi: { nom: 'Loi fédérale', aide: 'Loi votée par le Bundestag, avec l\'accord de chaque parti de la coalition.' },
    aucun: { nom: 'Sans nouvelle loi', aide: 'Il suffit de ne pas modifier la loi en vigueur : rien n\'est soumis au vote.' },
    'décret': { nom: 'Règlement', aide: 'Décision du gouvernement fédéral, sans vote du Bundestag.' },
  },
  etatsUnis: {
    PLF: { nom: 'Loi budgétaire', aide: 'Loi du Congrès à effet budgétaire : 60 voix au Sénat, ou 50 et le vice-président par la réconciliation, une fois par exercice.' },
    loi: { nom: 'Loi ordinaire', aide: 'Loi du Congrès : une majorité à la Chambre et 60 voix au Sénat pour clore les débats.' },
    'décret': { nom: 'Décret présidentiel', aide: 'Executive order : décision du président seul, sans vote du Congrès. Son successeur peut l\'annuler.' },
  },
};
const vehiculeDe = (partie, r) => {
  const v = VEHICULES[partie.pays] ?? VEHICULES.france;
  return v[r.vehicule] ?? (r.vehicule === 'PLFSS' ? v.PLF : null);
};

/** Résultat d'un chiffrage par simulation. */
function Chiffrage({ resultat, partie }) {
  const f = resultat.final;
  return (
    <div className="carte compacte" style={{ background: 'var(--surface-2)' }}>
      <div className="petit"><strong>Effet après 3 ans</strong> (simulation avec et sans la réforme, effets économiques seuls) :</div>
      <div className="grille-2 petit" style={{ gap: '0.3rem 1rem', marginTop: '0.3rem' }}>
        <span>Solde public : <strong className={classeVariation(f.soldeMd, true, 1)}>{signe(f.soldeMd, 1)} Md{devise()}/an</strong></span>
        <span>Dette : <strong className={classeVariation(f.dettePct, false, 2)}>{signe(f.dettePct, 2)} pt de PIB</strong></span>
        <span>PIB : <strong className={classeVariation(f.pib, true, 2)}>{signe(f.pib, 2)} %</strong></span>
        <span>Chômage : <strong className={classeVariation(f.chomage, false, 2)}>{signe(f.chomage, 2)} pt</strong></span>
      </div>
      <p className="tres-petit muet" style={{ margin: '0.3rem 0 0' }}>
        Concrètement : {Math.abs(f.soldeMd) >= 0.05 ? `${f.soldeMd >= 0 ? 'une économie' : 'un coût'} d'environ ${montant(Math.abs(parHabitant(partie, f.soldeMd)), devise())} par habitant et par an pour les finances publiques` : 'un effet négligeable sur les finances publiques'}
        {Math.abs(f.chomage) >= 0.005 && partie.macro.populationActive ? `, ≈ ${effectif(partie.macro.populationActive * Math.abs(f.chomage) / 100)} chômeurs ${f.chomage < 0 ? 'de moins' : 'de plus'}` : ''}.
      </p>
      <div className="tres-petit" style={{ marginTop: '0.4rem' }}>
        Popularité : {Object.entries(f.groupes).map(([g, v]) => <span key={g} className={classeVariation(v, true, 1)} style={{ marginRight: 8 }}>{GROUPES[g].nom.split(' ')[0]} {signe(v, 1)}</span>)}
      </div>
      <div className="tres-petit" style={{ marginTop: '0.2rem' }}>
        Ménages : {partie.menages.map((m) => <span key={m.id} className={classeVariation(f.menages[m.id], true, 0)} style={{ marginRight: 8 }}>{m.nom.split(',')[0]} {signe(f.menages[m.id], 0)} {devise()}</span>)}
      </div>
    </div>
  );
}

/** Pronostic de vote d'une réforme seule, jugée sur son contenu. */
function pronostic(partie, r, option) {
  if (!r.vote) return { classe: 'bon', texte: 'Pas de vote' };
  if (partie.pays === 'etatsUnis') {
    const { voie, vote } = voieProbable(partie, { id: r.id, option });
    const voix = `(${vote.pour} voix sur 435, ${vote.senat.pour} sénateurs)`;
    return voie === 'ordinaire' ? { classe: 'bon', texte: `Accord des deux partis ${voix}` } : voie ? { classe: 'moyen', texte: `Par réconciliation ${voix}` } : { classe: 'mauvais', texte: `Rejet probable ${voix}` };
  }
  if (partie.pays === 'allemagne') {
    const { coalition, bundestag: vote, revision, bundesrat } = parcoursLoi(partie, [{ id: r.id, option }]);
    const voix = `(${vote.pour} pour, ${vote.contre} contre)`;
    if (!coalition.accord) return { classe: 'mauvais', texte: `Refus ${nomAllies(partie, 'du', [coalition.parti])}`, vote };
    if (!vote.adopte) return { classe: 'mauvais', texte: `Rejet probable ${voix}`, vote };
    if (revision) {
      const ok = vote.pour >= revision.requis && revision.bundesrat.adopte;
      return { classe: ok ? 'bon' : 'mauvais', texte: `Deux tiers ${ok ? 'atteints' : 'non atteints'} ${voix}`, vote };
    }
    if (bundesrat && !bundesrat.adopte) return { classe: bundesrat.conciliable ? 'moyen' : 'mauvais', texte: `${bundesrat.conciliable ? 'Compromis nécessaire avec les Länder' : 'Refus des Länder'} (${bundesrat.pour} voix sur ${bundesrat.requis} au Bundesrat)`, vote };
    return { classe: 'bon', texte: `Adoption probable ${voix}`, vote };
  }
  const v = voterTexte(partie, [{ id: r.id, option }]);
  if (r.majoriteRenforcee) {
    const ok = v.pour >= 0.6 * (v.pour + v.contre);
    return { classe: ok ? 'bon' : 'mauvais', texte: `${ok ? 'Trois cinquièmes atteints' : 'Trois cinquièmes non atteints'} (${v.pour} pour, ${v.contre} contre)`, vote: v };
  }
  const financier = ['PLF', 'PLFSS'].includes(r.vehicule);
  if (v.adopte) return { classe: 'bon', texte: `Majorité probable (${v.pour} pour, ${v.contre} contre)`, vote: v };
  return { classe: financier ? 'moyen' : 'mauvais', texte: `${financier ? '49.3 nécessaire' : 'Rejet probable'} (${v.pour} pour, ${v.contre} contre)`, vote: v };
}

export default function Reformes({ partie, decisions, majDecisions, apercu, prevision }) {
  const liste = useMemo(() => reformesDisponibles(partie), [partie]);
  const [options, setOptions] = useState({});
  const [chiffrages, setChiffrages] = useState({});
  const [enCours, setEnCours] = useState(null);
  const [theme, setTheme] = useState('tous');
  const [recherche, setRecherche] = useState('');
  const [majoritaires, setMajoritaires] = useState(false);
  const [populaires, setPopulaires] = useState(false);
  const [orientation, setOrientation] = useState('toutes');
  const [source, setSource] = useState('toutes');
  const proposees = decisions.reformes;
  const fr = partie.pays === 'france';
  const us = partie.pays === 'etatsUnis';
  // « Pour commencer » : trois pistes selon la situation (calcul léger, une fois par trimestre)
  const suggestions = useMemo(() => {
    let l = [];
    try { l = suggestionsReformes(partie); } catch { l = []; }
    // Un engagement du programme de votre camp s'ajoute aux trois pistes
    let eng = null;
    try { eng = suggestionProgramme(partie); } catch { eng = null; }
    if (!eng) return l;
    return l.some((x) => x.id === eng.id) ? l.map((x) => (x.id === eng.id ? { ...x, camp: true } : x)) : [...l, { ...eng, camp: true }];
  }, [partie]);
  // Thèmes dépliés (vue « Tous » sans recherche : chaque thème est replié, sauf ceux où une réforme est proposée)
  const [ouverts, setOuverts] = useState(() => new Set(decisions.reformes.map((p) => liste.find((x) => x.id === p.id)?.categorie).filter(Boolean)));
  const basculer = (cat, ouvert) => setOuverts((o) => { const n = new Set(o); if (ouvert) n.add(cat); else n.delete(cat); return n; });
  /** Déplie le thème d'une réforme et fait défiler jusqu'à sa carte. */
  const montrer = (r) => {
    setOuverts((o) => new Set([...o, r.categorie]));
    setTimeout(() => { try { document.getElementById(`reforme-${r.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { /* sans défilement */ } }, 60);
  };

  const proposer = (r) => {
    const option = options[r.id] ?? r.options[0].id;
    majDecisions((d) => ({ reformes: [...d.reformes.filter((x) => x.id !== r.id), { id: r.id, option }] }));
  };
  const retirer = (id) => majDecisions((d) => ({ reformes: d.reformes.filter((x) => x.id !== id) }));
  const chiffrer = (r) => {
    const option = options[r.id] ?? r.options[0].id;
    setEnCours(r.id);
    setTimeout(() => {
      setChiffrages((c) => ({ ...c, [`${r.id}:${option}`]: chiffrerReforme(partie, r.id, option, 12) }));
      setEnCours(null);
    }, 20);
  };

  const selonOrientation = liste.filter((r) => (orientation === 'toutes' || r.orientation === orientation) && (source === 'toutes' || r.inspirations.includes(source)));
  const themesPresents = Object.keys(THEMES).filter((t) => selonOrientation.some((r) => r.categorie === t));
  const filtre = recherche.trim().toLowerCase();
  const visibles = liste.filter((r) => {
    if (theme !== 'tous' && r.categorie !== theme) return false;
    if (orientation !== 'toutes' && r.orientation !== orientation) return false;
    if (source !== 'toutes' && !r.inspirations.includes(source)) return false;
    if (filtre && !`${r.nom} ${r.resume}`.toLowerCase().includes(filtre)) return false;
    if (majoritaires) { const p = pronostic(partie, r, options[r.id] ?? r.options[0].id); if (p.classe === 'mauvais') return false; }
    if (populaires && effetOpinionReforme(partie, r.id, options[r.id] ?? r.options[0].id) < 1) return false;
    return true;
  });
  const parTheme = {};
  for (const r of visibles) (parTheme[r.categorie] ??= []).push(r);
  const pt = prevision?.texte;
  const themesAffiches = Object.keys(THEMES).filter((t) => parTheme[t]);
  // Plusieurs thèmes sans recherche : sections repliables, pour ne pas dérouler 150 cartes d'un coup
  const replier = !filtre && themesAffiches.length > 1;
  const estOuvert = (cat) => !replier || ouverts.has(cat);

  return (
    <div className="pile">
      <h2>Réformes <span className="muet petit">({liste.length} disponibles)</span></h2>
      <p className="petit muet">Chaque réforme agit sur le budget, l'économie et l'opinion. Les plus conflictuelles créent un <strong>grief</strong> que des <strong>compensations</strong> peuvent réduire. {fr && 'Le badge de vote indique si une majorité se dégage à l\'Assemblée : les députés jugent d\'abord le contenu du texte, ce qui permet des majorités différentes d\'une réforme à l\'autre.'}{us && 'Une loi demande 60 voix au Sénat, donc des élus des deux partis. Une fois par exercice, une loi budgétaire peut passer à 50 voix : c\'est la réconciliation.'}{partie.pays === 'allemagne' && `Une loi demande l'accord ${nomAllies(partie, 'du')}, puis une majorité au Bundestag. Les impôts partagés avec les Länder passent aussi devant le Bundesrat. Toutes les réformes d'un même tour forment un seul texte : une mesure qui plaît ${nomAllies(partie, 'au')} peut en faire accepter une autre.`}</p>

      {proposees.length > 0 && (
        <div className="carte pile">
          <h3>Programme du {nomPeriode(partie)}</h3>
          {proposees.map((p) => {
            const r = liste.find((x) => x.id === p.id);
            return (
              <div key={p.id} className="ligne espace petit">
                <span><strong>{r?.nom}</strong> — {r?.options.find((o) => o.id === p.option)?.nom} {r && <span className="etiquette">{vehiculeDe(partie, r)?.nom ?? r.vehicule}</span>}</span>
                <button type="button" className="bouton petit danger" onClick={() => retirer(p.id)}>Retirer</button>
              </div>
            );
          })}
          {pt && fr && (
            <div className={`alerte ${pt.adopte ? 'bonne' : ''}`}>
              <strong>Prévision du vote{prevision?.incertitude ? ' (± 25 voix)' : ''} :</strong> {voixEnClair(pt)} → {pt.adopte ? 'adoption probable' : 'rejet probable'}.
              {!pt.adopte && pt.censureApres493 && <> Avec le 49.3, la motion de censure réunirait <strong>{pt.censureApres493.voix}</strong> voix sur {pt.censureApres493.majorite} : {pt.censureApres493.adoptee ? <strong className="negatif">le gouvernement tomberait.</strong> : 'elle échouerait.'}</>}
              {pt.senatFrance && <> Sénat : {pt.senatFrance.pour} pour, {pt.senatFrance.contre} contre → {pt.senatFrance.adopte ? 'accord en commission mixte paritaire' : 'désaccord : l\'Assemblée aura le dernier mot (article 45)'}{proposees.some((x) => x.id === 'reduction_parlementaires') && !pt.senatFrance.adopte ? <strong className="negatif"> ; la loi organique relative au Sénat serait bloquée (article 46)</strong> : ''}.</>}
              {pt.revision && <> Révision constitutionnelle (article 89) : {pt.revision.adopte ? `adoptée par les deux assemblées puis par le Congrès (${pt.revision.congres.pour} voix, ${pt.revision.congres.requis} requises)` : <strong className="negatif">{pt.revision.raison}</strong>}</>}
            </div>
          )}
          {fr && (
            <label className="petit">Procédure :
              <select value={decisions.procedureReformes} onChange={(ev) => majDecisions({ procedureReformes: ev.target.value })} style={{ marginLeft: 6 }}>
                <option value="vote">Vote ordinaire</option>
                <option value="49.3">49.3 en cas de rejet{promessesEnCours(partie).some((p) => p.id === 'sans493') ? ' : promesse rompue' : ''} (illimité pour les textes financiers, une fois par session sinon)</option>
              </select>
            </label>
          )}
          {us && <VoteCongres partie={partie} decisions={decisions} majDecisions={majDecisions} prevision={prevision} />}
          {partie.pays === 'allemagne' && <VoteBundestag partie={partie} decisions={decisions} majDecisions={majDecisions} prevision={prevision} liste={liste} />}
          <Apercu apercu={apercu} partie={partie} titre="Impact estimé du programme et de vos curseurs" />
        </div>
      )}

      {partie.reformes.actives.filter((r) => !r.diplomatique).length > 0 && (
        <details className="carte">
          <summary>Réformes en vigueur ou votées ({partie.reformes.actives.filter((r) => !r.diplomatique && r.id !== 'evenement').length})</summary>
          <ul className="petit" style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem' }}>
            {partie.reformes.actives.filter((r) => !r.diplomatique).map((r) => (
              <li key={r.id}>{r.nom} — {r.libelleOption} {r.appliquee ? <span className="etiquette">en vigueur</span> : <span className="etiquette">entrée en vigueur au tour {r.tourApplication}</span>}</li>
            ))}
          </ul>
        </details>
      )}

      {replier && theme === 'tous' && suggestions.length > 0 && (
        <div className="carte pile pour-commencer">
          <div className="ligne espace">
            <h3 style={{ margin: 0 }}><span aria-hidden="true">🧭</span> Pour commencer</h3>
            <span className="tres-petit muet">{suggestions.some((x) => x.camp) ? 'Des pistes selon la situation et un engagement de votre camp : à vous de choisir.' : 'Trois pistes selon la situation, pas un programme : à vous de choisir.'}</span>
          </div>
          <div className="suggestions">
            {suggestions.map((sg) => {
              const r = liste.find((x) => x.id === sg.id);
              if (!r) return null;
              const o = r.options.find((x) => x.id === sg.option) ?? r.options[0];
              const pr = pronostic(partie, r, o.id);
              const dejaProposee = proposees.some((p) => p.id === r.id);
              return (
                <div key={sg.id} className="suggestion">
                  <strong className="petit">{r.nom}{sg.camp && <> <span className="etiquette etiquette-camp">⭐ votre camp</span></>}</strong>
                  {r.options.length > 1 && <span className="tres-petit muet">{o.nom}</span>}
                  <span className="tres-petit">{sg.raison}</span>
                  <span className="ligne" style={{ gap: '0.3rem' }}>
                    {Math.abs(sg.opinion) >= 0.5 && <span className={`etiquette ${sg.opinion > 0 ? 'populaire' : 'impopulaire'}`}>{sg.opinion > 0 ? '👍' : '👎'} {sg.opinion > 0 ? '+' : '−'}{Math.abs(sg.opinion).toFixed(1).replace('.', ',')} pt</span>}
                    {pr && <span className={`pronostic ${pr.classe}`}>{pr.texte.replace(/ \(.*\)$/, '')}</span>}
                  </span>
                  <span className="ligne">
                    <button type="button" className="bouton petit" onClick={() => montrer(r)}>Voir le détail</button>
                    {dejaProposee
                      ? <span className="etiquette">proposée ce {nomPeriode(partie)}</span>
                      : <button type="button" className="bouton petit principal" onClick={() => { setOptions((x) => ({ ...x, [r.id]: o.id })); majDecisions((d) => ({ reformes: [...d.reformes.filter((x) => x.id !== r.id), { id: r.id, option: o.id }] })); }}>Ajouter au programme</button>}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="carte pile filtres-reformes">
        <div className="ligne">
          <input type="search" placeholder="Rechercher une réforme…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} aria-label="Rechercher une réforme" className="champ-recherche" />
          <label className="petit"><input type="checkbox" checked={majoritaires} onChange={(ev) => setMajoritaires(ev.target.checked)} /> Seulement celles qui peuvent passer</label>
          <label className="petit"><input type="checkbox" checked={populaires} onChange={(ev) => setPopulaires(ev.target.checked)} /> Seulement les mesures populaires</label>
        </div>
        {fr && (
          <div className="puces" role="tablist" aria-label="Orientation">
            {[['toutes', 'Toutes orientations'], ['liberale', 'Libérales'], ['sociale', 'Sociales']].map(([id, nom]) => (
              <button key={id} type="button" role="tab" aria-selected={orientation === id} className={`puce orientation-${id} ${orientation === id ? 'active' : ''}`} onClick={() => setOrientation(id)}>
                {nom}{id !== 'toutes' && ` (${liste.filter((r) => r.orientation === id).length})`}
              </button>
            ))}
            <Info texte="Orientation indicative : libérale (marché, baisse des prélèvements et de la dépense, flexibilité) ou sociale (redistribution, protection, services publics). Beaucoup de réformes se discutent des deux côtés." />
          </div>
        )}
        {fr && (
          <div className="puces" role="tablist" aria-label="Sources des propositions">
            {[['toutes', 'Toutes les sources'], ...Object.entries(SOURCES).map(([id, t]) => [id, `${t.icone} ${t.court}`])].map(([id, nom]) => (
              <button key={id} type="button" role="tab" aria-selected={source === id} className={`puce ${source === id ? 'active' : ''}`} onClick={() => setSource(id)}>
                {nom}{id !== 'toutes' && ` (${liste.filter((r) => r.inspirations.includes(id)).length})`}
              </button>
            ))}
            <Info texte="Propositions de deux think tanks aux priorités opposées, la Fondation IFRAP (libérale, baisse de la dépense publique) et The Shift Project (décarbonation de l'économie), et programme présidentiel de La France insoumise (hausse des impôts des plus riches, dépenses d'urgence, pôle public bancaire). Le jeu les traduit en réformes chiffrées, sans les reprendre à son compte." />
          </div>
        )}
        <div className="puces" role="tablist" aria-label="Thèmes">
          <button type="button" role="tab" aria-selected={theme === 'tous'} className={`puce ${theme === 'tous' ? 'active' : ''}`} onClick={() => setTheme('tous')}>Tous ({selonOrientation.length})</button>
          {themesPresents.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={theme === t} className={`puce ${theme === t ? 'active' : ''}`} onClick={() => setTheme(t)}>{THEMES[t]} ({selonOrientation.filter((r) => r.categorie === t).length})</button>
          ))}
        </div>
      </div>

      {fr && source !== 'toutes' && SOURCES[source] && (
        <div className={`carte pile think-tank think-${source}`}>
          <h3 style={{ margin: 0 }}>{SOURCES[source].icone} Les propositions {SOURCES[source].deNom}</h3>
          <p className="petit" style={{ margin: 0 }}>{SOURCES[source].description}</p>
          {SOURCES[source].bilan && (
            <div className="bilan-source">
              {SOURCES[source].bilan.map((l) => (
                <div key={l.libelle} className={`ligne espace petit ${l.total ? 'total' : ''} ${l.horsBudget ? 'muet' : ''}`}>
                  <span>{l.libelle}</span>
                  <strong className={l.horsBudget ? '' : classeVariation(l.montant, true, 1)}>{l.horsBudget ? '' : signe(l.montant, 1)}{l.horsBudget ? `${String(l.montant).replace('.', ',')} Md€ par an` : ' Md€'}</strong>
                </div>
              ))}
              <p className="tres-petit muet" style={{ margin: 0 }}>Montants annoncés pour 2027. Le jeu les répartit en six réformes (filtre ci-dessous) et passe par les réformes existantes pour les retraites et l'assurance chômage (12 Md€). Les options « prudentes » retiennent la moitié des recettes annoncées : comparez les deux pour mesurer ce qui se joue sur le déficit.</p>
            </div>
          )}
          <p className="tres-petit muet" style={{ margin: 0 }}>{source === 'lfi'
            ? 'Un programme électoral défend un projet : ses chiffrages sont ceux du parti et sont discutés par des économistes. Le jeu les traduit en réformes ; les effets sur l\'économie et l\'opinion sont ceux du modèle du jeu. Comparez avec les propositions de l\'IFRAP : deux façons opposées de réduire le déficit, par les impôts des plus aisés ou par la baisse de la dépense.'
            : 'Un think tank défend une vision : ses chiffrages sont les siens et sont discutés par d\'autres économistes. Le jeu les traduit en réformes ; les effets sur l\'économie et l\'opinion sont ceux du modèle du jeu. Comparez avec les réformes de l\'autre think tank : l\'IFRAP raisonne d\'abord en milliards d\'euros de dépense publique, le Shift Project en tonnes de CO2, en énergie et en matières.'}</p>
          <p className="tres-petit" style={{ margin: 0 }}>Sources : {SOURCES[source].documents.map((d, i) => <span key={d.url}>{i > 0 && ' · '}<a href={d.url} target="_blank" rel="noreferrer">{d.texte}</a></span>)}</p>
        </div>
      )}

      {fr && <Programmes partie={partie} liste={liste} decisions={decisions} majDecisions={majDecisions} />}

      {fr && (theme === 'tous' || theme === 'capitalisation' || theme === 'retraites') && !filtre && <Capitalisation partie={partie} decisions={decisions} majDecisions={majDecisions} />}

      {fr && (theme === 'tous' || theme === 'souverainete' || theme === 'strategiques' || theme === 'recherche' || (theme === 'energie' && partie.plans?.puissance_nucleaire)) && !filtre && <PlansSouverainete partie={partie} liste={liste} decisions={decisions} majDecisions={majDecisions} />}

      {visibles.length === 0 && <div className="carte petit muet">Aucune réforme ne correspond à ces filtres.</div>}
      {replier && (
        <div className="ligne espace">
          <span className="petit muet">{themesAffiches.length} thèmes, {visibles.length} réformes : dépliez un thème pour voir ses mesures.</span>
          <span className="ligne" style={{ gap: '0.3rem' }}>
            <button type="button" className="bouton petit" onClick={() => setOuverts(new Set(themesAffiches))}>Tout déplier</button>
            <button type="button" className="bouton petit" onClick={() => setOuverts(new Set())}>Tout replier</button>
          </span>
        </div>
      )}
      {themesAffiches.map((cat) => {
        const nbProposees = parTheme[cat].filter((r) => proposees.some((p) => p.id === r.id)).length;
        const nbActives = parTheme[cat].filter((r) => r.active).length;
        const resume = (
          <>
            <h3>{THEMES[cat]}</h3>
            <span className="petit muet">{parTheme[cat].length} réforme{parTheme[cat].length > 1 ? 's' : ''}</span>
            {nbProposees > 0 && <span className="etiquette populaire">{nbProposees} proposée{nbProposees > 1 ? 's' : ''}</span>}
            {nbActives > 0 && <span className="etiquette">{nbActives} en vigueur</span>}
            {!estOuvert(cat) && <span className="tres-petit muet apercu-theme">{parTheme[cat].slice(0, 4).map((r) => r.nom).join(' · ')}{parTheme[cat].length > 4 ? ' · …' : ''}</span>}
          </>
        );
        const cartes = estOuvert(cat) && parTheme[cat].map((r) => {
            const option = options[r.id] ?? r.options[0].id;
            const cle = `${r.id}:${option}`;
            const proposee = proposees.find((p) => p.id === r.id);
            const pr = pronostic(partie, r, option);
            const v = vehiculeDe(partie, r);
            return (
              <div key={r.id} id={`reforme-${r.id}`} className={`carte pile ${proposee ? 'reforme-proposee' : ''}`}>
                <div className="ligne espace">
                  <strong>{r.nom}</strong>
                  <span className="ligne">
                    {r.orientation && <span className={`etiquette orientation-${r.orientation}`}>{r.orientation === 'liberale' ? 'Libérale' : 'Sociale'}</span>}
                    {r.inspirations.map((id) => SOURCES[id] && <span key={id} className={`etiquette think-${id}`} title={r.notesInspiration[id] ?? `Proposition ${SOURCES[id].deNom}`}>{SOURCES[id].icone} {SOURCES[id].court}</span>)}
                    {v && <span className="etiquette" title={v.aide}>{v.nom}</span>}
                    {pr && <span className={`pronostic ${pr.classe}`} title={`Pronostic du vote ${us ? 'au Congrès' : fr ? 'à l\'Assemblée' : 'au Bundestag'} pour cette réforme seule, avec l'option choisie`}>{pr.texte}</span>}
                    {(() => { const op = effetOpinionReforme(partie, r.id, option); return Math.abs(op) >= 0.5 ? <span className={`etiquette ${op > 0 ? 'populaire' : 'impopulaire'}`} title="Effet estimé sur votre popularité à l'adoption (chocs d'opinion et opinion durable, moins une partie des griefs)">{op > 0 ? '👍' : '👎'} {op > 0 ? '+' : '−'}{Math.abs(op).toFixed(1).replace('.', ',')} pt</span> : null; })()}
                    {(() => { const rc = risqueConstitutionnel(partie.pays, r.id, option); return rc ? <span className={`etiquette constitution ${rc.risque >= 0.35 ? 'eleve' : ''}`} title={`${rc.juridiction} : risque de censure ${rc.type === 'totale' ? 'totale' : 'partielle'} estimé à ${Math.round(rc.risque * 100)} %. ${rc.motif} ${rc.precedent}${partie.pays === 'france' ? ' Une loi adoptée par référendum échappe à ce contrôle.' : ''}`}>⚖️ Risque constitutionnel {Math.round(rc.risque * 100)} %</span> : null; })()}
                    {r.compensation && <span className="etiquette">compensation</span>}
                    {r.majoriteRenforcee && <span className="etiquette">majorité des {fr ? 'trois cinquièmes' : 'deux tiers'}</span>}
                    {r.active && <span className="etiquette">en vigueur : {r.options.find((o) => o.id === r.active)?.nom}</span>}
                  </span>
                </div>
                <p className="petit">{r.resume}</p>
                {Object.entries(r.notesInspiration).map(([id, note]) => SOURCES[id] && <p key={id} className={`petit note-inspiration note-${id}`}>{SOURCES[id].icone} <strong>Ce que propose {SOURCES[id].article} :</strong> {note}</p>)}
                {r.remplace.filter((x) => !x.si || x.si.includes(option)).map((x) => liste.find((y) => y.id === x.id && y.active && (!x.options || x.options.includes(y.active)))).filter(Boolean).map((x) => (
                  <p key={x.id} className="petit alerte">Adopter cette réforme{r.remplace.some((y) => y.si) ? ' avec cette option' : ''} remplace « {x.nom} », en vigueur.</p>
                ))}
                {(r.pedagogie || r.pour.length > 0 || r.fiche) && (
                  <details><summary>Comprendre les enjeux</summary>
                    {r.pedagogie && <p className="petit" style={{ marginTop: '0.4rem' }}>{r.pedagogie}</p>}
                    {(r.pour.length > 0 || r.contre.length > 0) && (
                      <div className="grille-2 petit">
                        <div><strong className="positif">Arguments des partisans</strong><ul>{r.pour.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
                        <div><strong className="negatif">Arguments des opposants</strong><ul>{r.contre.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
                      </div>
                    )}
                    {r.exemples.length > 0 && <p className="petit"><strong>Ailleurs :</strong> {r.exemples.join(' ; ')}.</p>}
                    {r.fiche && (
                      <table className="petit fiche-impact">
                        <caption className="tres-petit">Fiche d'impact</caption>
                        <tbody>{r.fiche.map(([titre, texte]) => <tr key={titre}><th scope="row">{titre}</th><td>{texte}</td></tr>)}</tbody>
                      </table>
                    )}
                    {(() => {
                      const rc = risqueConstitutionnel(partie.pays, r.id, option);
                      return rc ? <p className="petit"><strong>⚖️ Contrôle de constitutionnalité ({rc.juridiction}) :</strong> risque de censure {rc.type === 'totale' ? 'totale' : 'partielle'} estimé à {Math.round(rc.risque * 100)} % dans le jeu. {rc.motif} <em>Précédent :</em> {rc.precedent}{partie.pays === 'france' ? ' Une loi adoptée par référendum (article 11) échappe à ce contrôle.' : ''}</p> : null;
                    })()}
                    {pr?.vote && (
                      <p className="tres-petit">Votes prévus par groupe : {pr.vote.detail.map((d) => <span key={d.id} className={d.vote === 'pour' ? 'positif' : d.vote === 'contre' ? 'negatif' : 'muet'} style={{ marginRight: 8 }}>{d.id} {d.vote === 'pour' ? 'pour' : d.vote === 'contre' ? 'contre' : 'abst.'}</span>)}
                        <Info texte="Positions estimées à partir des programmes et des votes connus des groupes (hypothèses de jeu quand elles ne sont pas documentées)." /></p>
                    )}
                    {r.sources.length > 0 && <p className="tres-petit">Sources : {r.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noreferrer" style={{ marginRight: 8 }}>{s.texte}</a>)}</p>}
                  </details>
                )}
                <div role="radiogroup" aria-label={`Options : ${r.nom}`}>
                  {r.options.map((o) => (
                    <label key={o.id} className={`option ${option === o.id ? 'choisie' : ''}`}>
                      <input type="radio" name={`opt-${r.id}`} checked={option === o.id} onChange={() => setOptions((x) => ({ ...x, [r.id]: o.id }))} />
                      <span className="petit"><strong>{o.nom}</strong>{o.description && <span className="muet"> — {o.description}</span>}</span>
                    </label>
                  ))}
                </div>
                {r.chiffrage && <p className="tres-petit muet">Ordres de grandeur : {r.chiffrage}</p>}
                {chiffrages[cle] && <Chiffrage resultat={chiffrages[cle]} partie={partie} />}
                <div className="ligne">
                  <button type="button" className="bouton" onClick={() => chiffrer(r)} disabled={enCours === r.id}>{enCours === r.id ? 'Simulation…' : 'Chiffrer sur 3 ans'}</button>
                  {r.disponible
                    ? <button type="button" className="bouton principal" onClick={() => proposer(r)}>{proposee ? 'Mettre à jour la proposition' : `Ajouter au programme du ${nomPeriode(partie)}`}</button>
                    : <span className="petit muet">Mesure déjà réalisée.</span>}
                  {fr && r.disponible && r.vote && (
                    decisions.referendum?.id === r.id
                      ? <span className="etiquette">soumise au référendum ce {nomPeriode(partie)}</span>
                      : <button type="button" className="bouton" title={`Article 11 : ${partie.role === 'president' ? 'vous décidez, sur proposition du Gouvernement' : 'vous proposez, le président décide'} (un référendum par an).${r.majoriteRenforcee || ['immigration', 'securite'].includes(r.categorie) ? ' Le recours à l\'article 11 pour ce sujet est contesté par une partie des juristes (précédent de 1962).' : ''}`} onClick={() => majDecisions({ referendum: { id: r.id, option } })}>Soumettre au référendum</button>
                  )}
                </div>
              </div>
            );
          });
        return replier
          ? <details key={cat} className="theme-reformes" open={ouverts.has(cat)} onToggle={(ev) => basculer(cat, ev.currentTarget.open)}><summary>{resume}</summary><div className="contenu-theme">{cartes}</div></details>
          : <section key={cat} className="pile"><div className="ligne" style={{ alignItems: 'baseline' }}>{resume}</div>{cartes}</section>;
      })}
      <p className="tres-petit muet">Les chiffrages par simulation ne tiennent pas compte des votes ni des élections. Montants sans source : hypothèses de jeu.</p>
    </div>
  );
}
