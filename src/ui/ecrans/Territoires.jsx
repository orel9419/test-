import React, { useEffect, useMemo, useRef, useState } from 'react';
import Info from '../composants/Info.jsx';
import CarteFrance, { COUCHES, LegendeCarte, habitants } from '../composants/CarteFrance.jsx';
import { etatRegions, deplacementsPossibles, deplacementConseille, bilanTerritoires, suiviEngagement, primeRegionales, dossiersActifs, GROUPES_CIBLES, ACTIONS_COMMUNICATION } from '../../engine/index.js';
import { SOURCES_REGIONS, NATIONAL } from '../../data/regions.js';
import { libellePeriodePartie, nomPeriode, dureeTrimestres } from '../../engine/calendrier.js';
import { nombre, pct, signe, classeVariation } from '../format.js';
import { mot, combien } from '../../engine/accord.js';

/** Ce qui sépare une région de la moyenne nationale, dans l'ordre où on l'explique. */
const CAUSES = {
  social: { nom: 'Sa population', aide: 'Âge et emplois des habitants. Une région qui compte beaucoup de retraités ou d\'agriculteurs suit davantage l\'humeur de ces groupes.' },
  vote: { nom: 'Ses habitudes de vote', aide: 'Premier tour de la présidentielle de 2022 : une région qui avait voté pour des idées proches des vôtres vous est plus favorable.' },
  chantiers: { nom: 'Vos chantiers et vos usines', aide: 'Un EPR2, une usine revenue ou un canal se voient et créent des emplois. Fermer des réacteurs produit l\'inverse.' },
  dossier: { nom: 'Le dossier local', aide: 'Tant qu\'un dossier attend, la région s\'impatiente. S\'il se referme sans réponse, elle s\'en souvient deux ans.' },
  visites: { nom: 'Le souvenir de vos visites', aide: 'Une visite laisse une trace qui s\'efface en deux ou trois ans. Un engagement tenu la renforce, un engagement rompu la détruit.' },
};
const pts = (v, d = 1) => signe(v, d, Math.abs(v) >= 2 ? ' pts' : ' pt');

function Cause({ id, valeur, max }) {
  const l = Math.min(50, Math.abs(valeur) / max * 50);
  const positif = valeur >= 0;
  return (
    <li>
      <span>{CAUSES[id].nom} <Info texte={CAUSES[id].aide} /></span>
      <span className="barre-divergente" aria-hidden="true"><span className="axe" /><span className={positif ? 'pos' : 'neg'} style={{ width: `${l}%`, [positif ? 'left' : 'right']: '50%' }} /></span>
      <span className="chiffres">{signe(valeur, 1)}</span>
    </li>
  );
}

/** Une façon de se déplacer : ce qu'elle rapporte, ce qu'elle coûte, l'accueil à attendre. */
function Attitude({ a, choisie, onChoisir }) {
  const groupe = GROUPES_CIBLES[a.cible]?.toLowerCase();
  return (
    <label className={`attitude ${choisie ? 'choisie' : ''} ${a.disponible ? '' : 'indisponible'}`}>
      <input type="radio" name="attitude" checked={choisie} disabled={!a.disponible} onChange={() => onChoisir(a.id)} />
      <strong><span aria-hidden="true">{a.icone}</span> {a.nom}</strong>
      <p className="petit">{a.raison ?? a.texte}</p>
      <p className="attitude-effets">
        <span>{groupe} : <strong>{pts(a.effetCible, 0)}</strong>, dont {nombre(a.effetDurable, 1)} qui {a.effetDurable >= 2 ? 'durent' : 'dure'}</span>
        <span>dans la région : <strong>{pts(a.effetLocal, 0)}</strong></span>
        <span>accueil hostile : <strong>{pct(a.risque.hostile * 100, 0)}</strong></span>
        {a.cout > 0 && <span>coût : <strong>{Math.round(a.cout * 1000)} M€</strong></span>}
      </p>
    </label>
  );
}

const STATUTS = {
  en_cours: { nom: 'en cours', icone: '⏳' }, tenue: { nom: 'tenu', icone: '✓' }, rompue: { nom: 'non tenu', icone: '✗' }, caduque: { nom: 'sans suite', icone: '–' },
};
const ACCUEIL = { chaleureux: 'accueil chaleureux', poli: 'accueil poli', hostile: 'sifflets et casseroles' };
const VENUE = { ecouter: 'vous avez écouté', valoriser: 'vous avez défendu une réforme', aide: 'vous avez débloqué une aide', promettre: 'vous avez pris un engagement' };

/** Panneau de la région choisie : chiffres, dossier local, préparation du déplacement. */
function Region({ partie, region: r, decisions, majDecisions, refPanneau }) {
  const prevue = decisions.communication?.id === 'terrain' && decisions.communication.region === r.id ? decisions.communication : null;
  const [groupe, setGroupe] = useState(prevue?.option ?? 'salaries');
  const attitudes = useMemo(() => deplacementsPossibles(partie, r.id, groupe), [partie, r.id, groupe]);
  const [envisagee, setEnvisagee] = useState('ecouter');
  const attitude = attitudes.find((a) => a.id === (prevue?.attitude ?? envisagee) && a.disponible) ?? attitudes[0];
  const d = r.dossier;
  const ouvert = d && !d.traite;
  const autre = decisions.communication && !prevue ? decisions.communication : null;
  const decider = (id, option = groupe) => majDecisions({ communication: { id: 'terrain', option: ouvert ? d.cible : option, region: r.id, attitude: id } });
  const choisir = (id) => { setEnvisagee(id); if (prevue) decider(id); };
  const rencontrer = (g) => { setGroupe(g); if (prevue) decider(attitude.id, g); };
  const evolution = r.chomage - r.chomageDepart;
  return (
    <div className="carte region-panneau" ref={refPanneau}>
      <header className="region-tete">
        <h3>{r.nom}</h3>
        <p className="petit muet">{habitants(r.population)} · conseil régional : {r.executif.etiquette.toLowerCase().replace(/^rn$/, 'RN')}</p>
      </header>
      <dl className="region-chiffres">
        <div><dt>Vous approuvent</dt><dd>{pct(r.humeur, 0)}<small>{pts(r.ecart)} par rapport au pays</small></dd></div>
        <div><dt>Chômage</dt><dd>{pct(r.chomage, 1)}<small>{Math.abs(evolution) < 0.05 ? 'comme au départ du jeu' : <><span className={classeVariation(evolution, false, 1)}>{pts(evolution)}</span> depuis le départ</>}</small></dd></div>
        <div><dt>65 ans ou plus</dt><dd>{pct(r.plus65, 0)}<small>des habitants (pays : {pct(NATIONAL.plus65, 0)})</small></dd></div>
      </dl>

      {d && (
        <section className={`dossier-local ${ouvert ? '' : 'traite'}`} aria-label="Dossier local">
          <p className="tres-petit muet">{ouvert ? `Dossier local · se referme dans ${d.resteSemestres > 1 ? `${d.resteSemestres} semestres` : 'un semestre'}` : 'Dossier local · traité'}</p>
          <h4><span aria-hidden="true">{d.icone}</span> {d.titre}</h4>
          <p className="petit">{d.texte}</p>
          <p className="repere"><strong>Dans la réalité.</strong> {d.repere}</p>
          <details className="tres-petit"><summary>Sources</summary><ul>{d.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.titre}</a></li>)}</ul></details>
        </section>
      )}
      {!d && r.oubli && <p className="alerte petit" style={{ margin: 0 }}>« {r.oubli.titre} » : ce dossier s'est refermé sans réponse de votre part, et la région ne l'a pas oublié.</p>}

      <fieldset className="attitudes">
        <legend>{ouvert ? 'Comment y aller ?' : 'Se déplacer dans la région'}</legend>
        {!ouvert && (
          <label className="petit">Rencontrer :{' '}
            <select value={prevue?.option ?? groupe} onChange={(ev) => rencontrer(ev.target.value)}>
              {Object.entries(GROUPES_CIBLES).map(([g, nom]) => <option key={g} value={g}>{nom}</option>)}
            </select>
          </label>
        )}
        {attitudes.map((a) => <Attitude key={a.id} a={a} choisie={a.id === attitude?.id} onChoisir={choisir} />)}
      </fieldset>
      {prevue ? (
        <div className="ligne espace">
          <strong className="positif">✓ Déplacement prévu ce {nomPeriode(partie)}</strong>
          <button type="button" className="bouton" onClick={() => majDecisions({ communication: null })}>Annuler</button>
        </div>
      ) : (
        <div className="pile" style={{ gap: '0.3rem' }}>
          <button type="button" className="bouton principal" onClick={() => decider(attitude.id)}>Prévoir ce déplacement</button>
          {autre && <p className="tres-petit muet" style={{ margin: 0 }}>Une seule action de communication par {nomPeriode(partie)} : il remplacera « {ACTIONS_COMMUNICATION[autre.id]?.nom}{autre.region ? ' » dans une autre région' : ' »'}.</p>}
        </div>
      )}
    </div>
  );
}

/** Sous la carte : ce qui explique l'humeur de la région, votre histoire commune, ce qui s'y trouve. */
function Portrait({ partie, region: r, allerA }) {
  const max = Math.max(4, ...Object.values(r.facteurs).map(Math.abs));
  const sites = [...r.sites].sort((a, b) => (a.type === 'centrale') - (b.type === 'centrale'));
  const sens = Math.abs(r.ecart) < 0.05 ? 'aussi' : r.ecart > 0 ? 'plus' : 'moins';
  return (
    <div className="carte region-causes-carte">
      <section>
        <h3>{r.nom} : pourquoi {sens} favorable que le pays ?</h3>
        <p className="tres-petit muet" style={{ margin: '0.15rem 0 0.5rem' }}>En points d'écart avec la moyenne nationale ({pts(r.ecart)} au total).</p>
        <ul className="region-causes">{Object.keys(CAUSES).map((id) => <Cause key={id} id={id} valeur={r.facteurs[id]} max={max} />)}</ul>
      </section>
      {r.promesse && (
        <p className="petit"><strong>{STATUTS[r.promesse.statut].icone} Votre engagement ({STATUTS[r.promesse.statut].nom}).</strong> « {r.promesse.titre} ». {r.promesse.statut === 'en_cours' ? suiviEngagement(partie, r.promesse).texte : ''}</p>
      )}
      {r.visites.length > 0 && (
        <details className="petit">
          <summary>{r.visites.length > 1 ? `Vos ${r.visites.length} visites` : 'Votre visite'} dans la région</summary>
          <ul className="region-visites">{[...r.visites].reverse().map((v) => <li key={v.tour}>{partie.historique.find((h) => h.tour === v.tour)?.trimestre ?? 'Avant'} : {VENUE[v.attitude]}, {ACCUEIL[v.accueil]}.</li>)}</ul>
        </details>
      )}
      {sites.length > 0 && (
        <section>
          <h3 style={{ marginBottom: '0.45rem' }}>Sur place</h3>
          <ListeSites sites={sites} allerA={allerA} />
        </section>
      )}
    </div>
  );
}

function ListeSites({ sites, allerA }) {
  return (
    <ul className="liste-sites petit">
      {sites.map((s) => (
        <li key={s.id}>
          <span aria-hidden="true">{s.icone}</span>
          <p><strong>{s.nom}</strong><br /><span className="tres-petit muet">{s.detail}{s.type === 'epr2' && s.emplois > 0 ? ` · environ ${nombre(s.emplois, 0)} emplois sur place` : ''}</span></p>
          <button type="button" className="lien tres-petit" onClick={() => allerA?.(s.onglet)}>Ouvrir</button>
        </li>
      ))}
    </ul>
  );
}

/**
 * La France des régions : une carte à trois couches, les dossiers locaux du
 * moment, vos déplacements, vos engagements et vos chantiers.
 */
export default function Territoires({ partie, decisions, majDecisions, allerA }) {
  const regions = useMemo(() => etatRegions(partie), [partie]);
  const conseille = useMemo(() => deplacementConseille(partie), [partie]);
  const prevue = decisions.communication?.id === 'terrain' ? decisions.communication.region ?? null : null;
  const [couche, setCouche] = useState('humeur');
  const [choisie, setChoisie] = useState(prevue ?? conseille?.region ?? 'idf');
  const panneau = useRef(null);
  const parLaCarte = useRef(false);
  const region = regions.find((r) => r.id === choisie) ?? regions[0];
  // Petit écran : le panneau est sous la carte, on l'amène à l'écran après un choix
  useEffect(() => {
    if (!parLaCarte.current) return;
    parLaCarte.current = false;
    if (window.matchMedia?.('(max-width: 1050px)').matches) panneau.current?.scrollIntoView({ block: 'start', behavior: document.documentElement.dataset.animations === 'reduites' ? 'auto' : 'smooth' });
  }, [choisie]);
  const choisir = (id) => { parLaCarte.current = id !== choisie; setChoisie(id); };
  const bilan = bilanTerritoires(partie);
  const promesses = [...(partie.territoires?.promesses ?? [])].reverse();
  const enCours = promesses.filter((p) => p.statut === 'en_cours'), juges = promesses.filter((p) => p.statut !== 'en_cours');
  const nomDe = (id) => regions.find((r) => r.id === id)?.nom;
  const chantiers = regions.flatMap((r) => r.sites).filter((s) => s.type !== 'centrale');
  const actifs = dossiersActifs(partie);
  const prime = primeRegionales(partie);
  return (
    <div className="pile">
      <h2>Territoires</h2>
      <p className="petit muet">Une popularité nationale est une moyenne : derrière, dix-huit régions qui ne vivent pas la même chose. Choisissez une région pour comprendre son humeur, puis allez-y : un dossier local réglé ou un engagement tenu y change le regard sur vous.</p>

      <div className="territoires">
        <div className="carte territoires-carte">
          <div className="ligne espace">
            <h3>{COUCHES[couche].titre}</h3>
            <div className="segments" role="group" aria-label="Ce que montre la carte">
              {Object.entries(COUCHES).map(([id, c]) => <button key={id} type="button" className={`segment ${couche === id ? 'actif' : ''}`} aria-pressed={couche === id} onClick={() => setCouche(id)}>{c.nom}</button>)}
            </div>
          </div>
          <CarteFrance regions={regions} couche={couche} choisie={region.id} onChoisir={choisir} />
          <LegendeCarte couche={couche} regions={regions} />
          <div className="pile" style={{ gap: '0.35rem' }}>
            <p className="petit" style={{ margin: 0 }}><strong>On vous attend</strong> <span className="muet">· un nouveau dossier par semestre</span></p>
            <div className="ligne">
              {actifs.map((d) => (
                <button key={d.rang} type="button" className={`bouton petit ${d.region === region.id ? 'actif' : ''}`} aria-pressed={d.region === region.id} onClick={() => choisir(d.region)}>
                  <span aria-hidden="true">{d.traite ? '✓' : d.icone}</span> {d.titre}
                </button>
              ))}
            </div>
          </div>
        </div>
        <Region key={region.id} partie={partie} region={region} decisions={decisions} majDecisions={majDecisions} refPanneau={panneau} />
        <Portrait partie={partie} region={region} allerA={allerA} />
      </div>

      <div className="grille-2">
        <div className="carte pile">
          <h3>Vos engagements dans les régions <Info texte="Chaque engagement est jugé dans les deux ans. Tenu, il vaut un regain durable dans la région et auprès du groupe concerné. Non tenu, il se paie plus cher qu'il n'avait rapporté." /></h3>
          <p className="petit muet" style={{ margin: 0 }}>{bilan.visites ? <>{combien(bilan.regions, 'région visitée', 'régions visitées')} sur {bilan.total} · {combien(bilan.tenues, 'engagement tenu', 'engagements tenus')}, {combien(bilan.rompues, 'rompu', 'rompus')}.</> : 'Vous ne vous êtes pas encore déplacé dans une région.'}</p>
          {enCours.length > 0 && (
            <ul className="engagements">
              {enCours.map((p) => (
                <li key={`${p.region}-${p.tour}`}>
                  <strong>⏳ {nomDe(p.region)} : {p.titre}</strong>
                  <p className="petit">Vous avez promis {p.texte}.</p>
                  <p className="tres-petit muet">{suiviEngagement(partie, p).texte} Jugé dans {dureeTrimestres(Math.max(1, p.echeance - partie.tour))}.</p>
                </li>
              ))}
            </ul>
          )}
          {juges.length > 0 && (
            <ul className="engagements-juges petit">
              {juges.slice(0, 5).map((p) => <li key={`${p.region}-${p.tour}`}><span className={p.statut === 'tenue' ? 'positif' : p.statut === 'rompue' ? 'negatif' : 'muet'}>{STATUTS[p.statut].icone} {STATUTS[p.statut].nom}</span> · {nomDe(p.region)} : {p.titre}</li>)}
            </ul>
          )}
          {Math.abs(prime) >= 0.05 && <p className="tres-petit muet" style={{ marginBottom: 0 }}>Aux élections régionales, le souvenir de vos visites vaut aujourd'hui {pts(prime)} pour votre camp (trois points au plus).</p>}
        </div>
        <div className="carte pile">
          <h3>Vos chantiers en France</h3>
          <ListeSites sites={chantiers} allerA={allerA} />
          <p className="tres-petit muet" style={{ marginBottom: 0 }}>Un EPR2 lancé (rubrique Énergie) ou une usine obtenue (« Produire en France ») apparaît ici et sur la carte, avec ses emplois.</p>
        </div>
      </div>

      <details className="carte">
        <summary>Les dix-huit régions en tableau</summary>
        <div className="defilement-x">
          <table className="tableau-regions petit">
            <thead><tr><th scope="col">Région</th><th scope="col" className="nombre">Vous approuvent</th><th scope="col" className="nombre">Écart au pays</th><th scope="col" className="nombre">Chômage</th><th scope="col">Conseil régional</th><th scope="col">Dossier local</th></tr></thead>
            <tbody>
              {regions.map((r) => (
                <tr key={r.id}>
                  <th scope="row"><button type="button" className="lien" onClick={() => choisir(r.id)}>{r.nom}</button></th>
                  <td className="nombre">{pct(r.humeur, 0)}</td><td className="nombre">{pts(r.ecart)}</td><td className="nombre">{pct(r.chomage, 1)}</td><td>{r.executif.etiquette}</td><td>{r.dossier ? `${r.dossier.titre}${r.dossier.traite ? ' (traité)' : ''}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <details className="carte petit">
        <summary>À savoir : d'où viennent ces chiffres</summary>
        <p>Au départ, le chômage, la population, l'âge, le vote de 2022 et la couleur des conseils régionaux sont réels (sources ci-dessous), comme les faits rapportés dans chaque dossier local. L'humeur des régions, elle, est calculée par le jeu : votre popularité nationale, corrigée de cinq causes. La moyenne des régions, pondérée par leur population, redonne toujours le chiffre national.</p>
        <p>L'accueil hostile a un précédent : après la réforme des retraites, au printemps 2023, des concerts de casseroles ont accompagné les déplacements du président et des ministres. Les effets d'une visite et les montants d'aide sont des hypothèses de jeu.</p>
        <ul>{Object.values(SOURCES_REGIONS).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.titre}</a></li>)}</ul>
      </details>
    </div>
  );
}

/** Tableau de bord : la carte en réduction et ce qui attend dans les régions. */
export function ApercuTerritoires({ partie, decisions, allerA }) {
  const regions = useMemo(() => etatRegions(partie), [partie]);
  if (!regions.length) return null;
  const metropole = regions.filter((r) => !r.outremer).sort((a, b) => b.humeur - a.humeur);
  const enAttente = dossiersActifs(partie).filter((d) => !d.traite);
  const prevue = decisions?.communication?.region ? regions.find((r) => r.id === decisions.communication.region) : null;
  return (
    <section className="carte" aria-labelledby="titre-apercu-territoires">
      <div className="ligne espace"><h3 id="titre-apercu-territoires" style={{ margin: 0 }}>La France, région par région</h3><button type="button" className="lien petit" onClick={() => allerA?.('territoires')}>Ouvrir la carte</button></div>
      <div className="carte-mini">
        <CarteFrance regions={regions} etiquettes={false} titre={`Carte de l'humeur des régions, ${libellePeriodePartie(partie)}`} />
        <div className="pile" style={{ gap: '0.5rem' }}>
          <p className="petit" style={{ margin: 0 }}>Le plus favorable : <strong>{metropole[0].nom}</strong> ({pct(metropole[0].humeur, 0)}). Le plus hostile en métropole : <strong>{metropole.at(-1).nom}</strong> ({pct(metropole.at(-1).humeur, 0)}).</p>
          {prevue && <p className="petit" style={{ margin: 0 }}>✓ Déplacement prévu {prevue.dans}.</p>}
          {enAttente.length > 0 && (
            <>
              <p className="petit" style={{ margin: 0 }}><strong>{mot(enAttente.length, 'Un dossier local vous attend', 'Des dossiers locaux vous attendent')}</strong></p>
              <ul className="petit">{enAttente.map((d) => <li key={d.rang}><span aria-hidden="true">{d.icone}</span> {regions.find((r) => r.id === d.region).nom} : {d.titre.charAt(0).toLowerCase() + d.titre.slice(1)}</li>)}</ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
