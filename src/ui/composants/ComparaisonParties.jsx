import React, { useMemo, useState } from 'react';
import { comparerParties, seriesComparees, rangTrimestre } from '../../engine/comparaison.js';
import GraphiqueLignes from './GraphiqueLignes.jsx';
import { nombre, signe, classeVariation } from '../format.js';
import { LETTRES, couleurPartie, aLaDate, descriptionPartie, enumerer, NOMS_REGLAGES } from '../parties.js';

const GROUPES = ['Politique et société', 'Économie', 'Finances publiques', 'Climat et monde'];

/** Valeur avec son unité : « 41 % », « 116,2 % du PIB », « −12 Md€ », « 58/100 » (sur téléphone, « du PIB » passe dans l'intitulé de la ligne). */
function valeur(v, l) {
  if (v === null || v === undefined) return '—';
  const n = nombre(v, l.decimales).replace(/^-/, '−');
  if (l.unite === '/100') return `${n}/100`;
  if (l.unite === '% du PIB') return <>{n} %<span className="complement-unite"> du PIB</span></>;
  return `${n} ${l.unite}`;
}

/** Écart B − A, signé, et s'il est favorable à B. */
function ecart(l) {
  const [a, b] = l.valeurs;
  if (typeof a !== 'number' || typeof b !== 'number') return { texte: '—', classe: '' };
  const d = b - a;
  const texte = `${signe(d, l.decimales)}${l.unite === '/100' ? ' pt' : l.unite === '%' || l.unite === '% du PIB' ? ' pt' : ` ${l.unite}`}`;
  let classe = '';
  if (l.cible !== null) {
    const ea = Math.abs(a - l.cible), eb = Math.abs(b - l.cible);
    if (Math.abs(ea - eb) >= 0.5 * 10 ** -l.decimales) classe = eb < ea ? 'positif' : 'negatif';
  } else if (l.sens) {
    classe = Math.abs(d) >= 0.5 * 10 ** -l.decimales ? classeVariation(d, l.sens > 0) : '';
  }
  return { texte, classe };
}

/** « 1 réforme commune à toutes, 2 partagées par certaines (dont 1 avec des options différentes). Propres à une seule partie : B (1), C (2). » */
function resumeReformes(c, n) {
  const partagees = c.reformes.filter((l) => l.nb > 1 && !l.commune).length;
  const options = c.reformes.filter((l) => l.nb > 1 && !l.memeOption).length;
  const morceaux = [];
  if (c.reformesCommunes) morceaux.push(`${c.reformesCommunes} réforme${c.reformesCommunes > 1 ? 's' : ''} ${n > 2 ? 'commune' + (c.reformesCommunes > 1 ? 's' : '') + ' à toutes les parties' : 'en commun'}`);
  if (partagees) morceaux.push(c.reformesCommunes ? `${partagees} autre${partagees > 1 ? 's' : ''} partagée${partagees > 1 ? 's' : ''} par certaines` : `${partagees} réforme${partagees > 1 ? 's' : ''} partagée${partagees > 1 ? 's' : ''} par certaines parties`);
  let texte = morceaux.length ? morceaux.join(', ') : (n > 2 ? 'Aucune réforme commune à plusieurs parties' : 'Aucune réforme en commun');
  if (options) texte += ` (dont ${options} avec des options différentes)`;
  const propres = c.reformesPropres.map((k, i) => (k ? `${LETTRES[i]} (${k})` : null)).filter(Boolean);
  texte += propres.length ? `. Propres à une seule partie : ${propres.join(', ')}.` : '.';
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/**
 * Deux à quatre parties côte à côte : indicateurs au même trimestre (ou au
 * dernier trimestre de chacune), courbes, réformes en commun et propres.
 * @param {object} props { entrees: [{ cle, nom, resume, fige, origine }], onReprendre(entree) }
 */
export default function ComparaisonParties({ entrees, onReprendre }) {
  const resumes = useMemo(() => entrees.map((e) => e.resume), [entrees]);
  const [quand, setQuand] = useState('commune');
  const c = useMemo(() => comparerParties(resumes, { quand }), [resumes, quand]);
  const ids = c.lignes.map((l) => l.id);
  const [indicateur, setIndicateur] = useState(() => (ids.includes('dette') ? 'dette' : ids[0]));
  const ligneGraphique = c.lignes.find((l) => l.id === indicateur) ?? c.lignes[0];
  const courbes = useMemo(() => (ligneGraphique ? seriesComparees(resumes, ligneGraphique.id) : null), [resumes, ligneGraphique]);
  const deux = entrees.length === 2;
  const classees = c.lignes.filter((l) => l.sens || l.cible !== null).length;
  const memesDates = c.dates.every((d) => d === c.dates[0]);
  const plusLongue = c.quand === 'derniere' && !memesDates;
  const reglages = c.memePays && c.reglagesDifferents?.length ? enumerer(c.reglagesDifferents.map((k) => NOMS_REGLAGES[k])) : '';

  // Origine des copies figées : la partie d'origine fait-elle partie de la comparaison ?
  const copies = entrees.map((e, i) => {
    if (!e.fige || !e.origine) return null;
    const j = entrees.findIndex((x) => x.cle === e.origine.id);
    return { i, j, origine: e.origine };
  }).filter(Boolean);

  return (
    <div className="pile comparaison">
      <div className="comparaison-cartes">
        {entrees.map((e, i) => {
          const r = e.resume;
          return (
            <div key={e.cle} className="carte compacte pile carte-comparee" style={{ '--couleur-partie': couleurPartie(i) }}>
              <div className="ligne" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <span className="lettre-partie" aria-hidden="true">{LETTRES[i]}</span>
                <div style={{ minWidth: 0 }}>
                  <strong className="nom-partie">{e.nom}</strong>
                  <div className="tres-petit muet">{descriptionPartie(r)}</div>
                </div>
              </div>
              <div className="tres-petit">Comparée {aLaDate(c.dates[i])}{r.termine ? ' · partie terminée' : ''}{e.fige ? ' · 📌 copie figée' : ''}</div>
              <div className="petit">
                {r.score ? <>Score <strong className="chiffres">{nombre(r.score.total, 0)}/100</strong>{r.score.provisoire ? <span className="muet"> (provisoire)</span> : r.score.mention ? <span className="muet"> ({r.score.mention})</span> : null}</> : <span className="muet">Score indisponible</span>}
                {!r.termine && r.solidite && <span className="muet"> · pouvoir {r.solidite.libelle?.toLowerCase() ?? `${nombre(r.solidite.score, 0)}/100`}</span>}
              </div>
              <div className="tres-petit">★ Seule en tête sur {c.victoires[i] ? <><strong>{c.victoires[i]}</strong> des {classees} indicateurs classés</> : <>aucun des {classees} indicateurs classés</>}</div>
              {onReprendre && e.cle !== 'en-cours' && <button type="button" className="bouton petit" onClick={() => onReprendre(e)}>{e.fige ? '▶ Repartir de cette copie' : '▶ Reprendre'}</button>}
            </div>
          );
        })}
      </div>

      <div className="ligne espace">
        <div className="choix-segment" role="radiogroup" aria-label="Date de la comparaison">
          <button type="button" role="radio" aria-checked={c.quand === 'commune'} className={c.quand === 'commune' ? 'actif' : ''} disabled={!c.dateCommune} onClick={() => setQuand('commune')}>
            Au même trimestre{c.dateCommune ? ` (${c.dateCommune === 'Départ' ? 'départ' : c.dateCommune})` : ''}
          </button>
          <button type="button" role="radio" aria-checked={c.quand === 'derniere'} className={c.quand === 'derniere' ? 'actif' : ''} onClick={() => setQuand('derniere')}>
            Au dernier trimestre joué
          </button>
        </div>
        {!c.dateCommune && <span className="tres-petit muet">Aucun trimestre en commun : chaque partie est prise à son dernier trimestre.</span>}
      </div>

      {entrees.length > 2 && <p className="tres-petit muet aide-defilement" style={{ margin: 0 }}>↔ Faites glisser le tableau pour voir toutes les parties.</p>}
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-comparaison">
          <caption className="visuellement-cache">Indicateurs de chaque partie {c.quand === 'commune' ? aLaDate(c.dateCommune) : 'à son dernier trimestre joué'}</caption>
          <thead>
            <tr>
              <th scope="col">Indicateur</th>
              {entrees.map((e, i) => <th key={e.cle} scope="col" className="nombre entete-partie"><span className="pastille-partie" style={{ background: couleurPartie(i) }} aria-hidden="true" />{LETTRES[i]}<span className="tres-petit muet nom-colonne">{e.nom}</span></th>)}
              {deux && <th scope="col" className="nombre">Écart B − A</th>}
            </tr>
          </thead>
          <tbody>
            {GROUPES.map((g) => {
              const lignes = c.lignes.filter((l) => l.groupe === g);
              if (!lignes.length) return null;
              return (
                <React.Fragment key={g}>
                  <tr className="groupe-comparaison"><th scope="rowgroup" colSpan={entrees.length + (deux ? 2 : 1)}>{g}</th></tr>
                  {lignes.map((l) => {
                    const ec = deux ? ecart(l) : null;
                    return (
                      <tr key={l.id}>
                        <th scope="row" className="nom-indicateur">{l.nom}{l.unite === '% du PIB' && <span className="tres-petit muet unite-ligne"> (% du PIB)</span>}{l.cible !== null ? <span className="tres-petit muet"> (cible {nombre(l.cible, 0)} %)</span> : !l.sens ? <span className="tres-petit muet"> (non classé)</span> : null}</th>
                        {l.valeurs.map((v, i) => {
                          const meilleur = l.meilleurs.includes(i);
                          return <td key={i} className={`nombre ${meilleur ? 'meilleur' : ''}`}>{meilleur && <span title="Meilleure valeur" aria-label="meilleure valeur">★ </span>}{valeur(v, l)}</td>;
                        })}
                        {deux && <td className={`nombre ${ec.classe}`}>{ec.texte}</td>}
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="tres-petit muet" style={{ margin: 0 }}>★ meilleure valeur (à l'arrondi affiché). L'inflation est jugée sur son écart à la cible de 2 % ; la dépense et les recettes publiques ne sont pas classées : leur niveau est un choix politique, pas une performance.{deux ? ' Écart en vert quand B fait mieux que A, en rouge quand il fait moins bien.' : ''}</p>

      {ligneGraphique && courbes && (
        <div className="carte compacte pile" style={{ boxShadow: 'none' }}>
          <label className="ligne petit">
            <span>Courbe :</span>
            <select value={ligneGraphique.id} onChange={(ev) => setIndicateur(ev.target.value)}>
              {GROUPES.map((g) => (
                <optgroup key={g} label={g}>
                  {c.lignes.filter((l) => l.groupe === g).map((l) => <option key={l.id} value={l.id}>{l.nom}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <p className="tres-petit muet legende-parties" style={{ margin: 0 }}>
            {entrees.map((e, i) => <span key={e.cle}><span className="pastille-partie" style={{ background: couleurPartie(i) }} aria-hidden="true" /><strong>{LETTRES[i]}</strong> : {e.nom}</span>)}
          </p>
          <GraphiqueLignes
            titre={ligneGraphique.nom}
            unite={ligneGraphique.unite}
            decimales={ligneGraphique.decimales}
            etiquettes={courbes.etiquettes}
            series={entrees.map((e, i) => ({ id: e.cle, nom: LETTRES[i], valeurs: courbes.series[i], couleur: couleurPartie(i) }))}
            reference={ligneGraphique.id === 'inflation' ? { valeur: 2, libelle: 'cible : 2 %' } : undefined}
            hauteur={240}
          />
        </div>
      )}

      <div className="pile">
        <h3 style={{ margin: 0 }}>📜 Réformes en vigueur {c.quand === 'commune' ? aLaDate(c.dateCommune) : 'au dernier trimestre joué'}</h3>
        {c.reformes.length === 0 ? (
          <p className="petit muet" style={{ margin: 0 }}>Aucune réforme adoptée à ces dates.</p>
        ) : (
          <>
            <p className="petit" style={{ margin: 0 }}>{resumeReformes(c, entrees.length)}</p>
            <div style={{ overflowX: 'auto' }}>
              <table className="petit tableau-comparaison tableau-reformes">
                <thead>
                  <tr>
                    <th scope="col">Réforme</th>
                    {entrees.map((e, i) => <th key={e.cle} scope="col"><span className="pastille-partie" style={{ background: couleurPartie(i) }} aria-hidden="true" />{LETTRES[i]}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {c.reformes.map((l) => (
                    <tr key={l.id}>
                      <th scope="row" className="nom-indicateur">{l.nom}{l.nb > 1 && !l.memeOption ? <span className="etiquette" style={{ marginLeft: '0.35rem' }}>options différentes</span> : null}</th>
                      {l.parPartie.map((p, i) => (
                        <td key={i} className={p ? '' : 'muet'} data-lettre={LETTRES[i]}>
                          {p ? <>✓ {p.option ?? 'adoptée'}{p.trimestre && <div className="tres-petit muet">{p.trimestre}</div>}</> : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="alerte note-lecture petit pile" role="note">
        <strong>Comment lire cette comparaison</strong>
        <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
          {c.memeDepart && !reglages ? (
            <li>Même code de partie et mêmes réglages : les parties sont parties de la même situation, avec le même tirage du hasard. Les écarts viennent de vos décisions… et des événements qu'elles ont déclenchés, car le hasard diverge dès que les choix diffèrent.</li>
          ) : c.memeDepart ? (
            <li>Même code de partie, mais pas les mêmes réglages ({reglages}) : le hasard part du même tirage, mais les règles du jeu diffèrent (fréquence des crises, nervosité des marchés, défaite possible ou non…). Une partie des écarts vient de ces réglages, pas seulement de vos décisions.</li>
          ) : c.memePays ? (
            <li>Codes de partie différents{reglages ? `, et réglages différents (${reglages})` : ''} : une partie des écarts vient du hasard (crises, événements, réactions des marchés){reglages ? ' et des règles du jeu' : ''}, pas seulement de vos choix. Pour comparer deux stratégies « toutes choses égales par ailleurs », rejouez avec le même code et les mêmes réglages (accueil → Personnaliser la partie → Code de partie).</li>
          ) : (
            <li>Pays différents : les situations de départ n'ont rien à voir. Comparez les évolutions (les courbes) plutôt que les niveaux.</li>
          )}
          {c.quand === 'commune' && c.dateCommune && <li>Toutes les parties sont prises {aLaDate(c.dateCommune)} : même durée de mandat, même conjoncture mondiale. C'est la comparaison équitable.</li>}
          {plusLongue && <li>Les parties ne sont pas au même trimestre : la plus avancée a eu plus de temps pour que ses réformes produisent leurs effets (les réformes structurelles mettent des années) ou pour que les crises s'accumulent.</li>}
          {copies.map(({ i, j, origine }) => (
            <li key={i}>{LETTRES[i]} est une copie figée de {j >= 0 ? `${LETTRES[j]} (« ${origine.nom ?? entrees[j].nom} »)` : `« ${origine.nom ?? 'une autre partie'} »`} prise {aLaDate(origine.trimestre)}{j >= 0 && origine.trimestre && Number.isFinite(rangTrimestre(origine.trimestre)) ? ' : jusque-là, les deux parties sont identiques, et tout écart vient des décisions prises depuis' : ''}.</li>
          ))}
          <li>Le score est provisoire tant que la partie n'est pas finie : il juge le bilan à ce stade, sur les mêmes critères que le score final.</li>
        </ul>
      </div>
    </div>
  );
}
