import React, { useMemo } from 'react';
import Info from '../composants/Info.jsx';
import { actionsCommunication, GROUPES_CIBLES, reformesDisponibles, effetOpinionReforme, SUJETS_ALLOCUTION, apercuAllocution, preoccupations, nettoyerTitre, exempleTitre, personnesPourPoints, effectif, REGIONS } from '../../engine/index.js';
import { GROUPES } from '../../model/ministeres.js';
import { nombre, pct, signe } from '../format.js';
import { nomPeriode, dureeTrimestres } from '../../engine/calendrier.js';

/** Composantes de la popularité : libellé, explication et onglet où agir. */
const COMPOSANTES = {
  economie: { nom: 'Chômage et inflation', aide: 'Comparés à la situation de départ. Un chômage ou une inflation en hausse pèsent sur tous les groupes.', onglet: 'fiscalite' },
  pouvoirAchat: { nom: 'Pouvoir d\'achat', aide: 'Revenu des ménages types après impôts et prestations. Les pertes pèsent deux fois plus que les gains.', onglet: 'menages' },
  budget: { nom: 'Services publics', aide: 'Moyens des ministères auxquels chaque groupe est attaché (santé, éducation, sécurité…). Les coupes se voient vite.', onglet: 'budget' },
  fiscalite: { nom: 'Impôts', aide: 'Effet symbolique des hausses ou des baisses d\'impôts, au-delà du pouvoir d\'achat.', onglet: 'fiscalite' },
  reformes: { nom: 'Réformes et communication', aide: 'Opinion durable laissée par vos réformes et vos actions de communication ; elle s\'estompe lentement.', onglet: 'reformes' },
};

/** Barre divergente : négatif à gauche, positif à droite (symbole et texte, jamais la couleur seule). */
function Barre({ valeur, max = 6 }) {
  const l = Math.min(50, Math.abs(valeur) / max * 50);
  return (
    <div className="barre-divergente" aria-hidden="true">
      <div className="axe" />
      <div className={valeur >= 0 ? 'pos' : 'neg'} style={{ width: `${l}%`, [valeur >= 0 ? 'left' : 'right']: '50%' }} />
    </div>
  );
}

/** « ≈ 1,6 million de Français de plus qui vous approuvent » : points de popularité exprimés en nombre d'adultes. */
function enPersonnes(partie, pts) {
  const p = personnesPourPoints(partie, pts);
  if (!p?.millions) return null;
  const texte = effectif(p.millions);
  return `≈ ${texte}${/million/.test(texte) ? (/^[AEIOUÉ]/.test(p.gentile) ? ' d\'' : ' de ') : ' '}${p.gentile} de plus qui vous approuvent`;
}

/**
 * Préparer l'allocution télévisée : choisir le sujet (classé selon les
 * préoccupations du moment) et le titre, voir l'effet estimé.
 */
function PreparationAllocution({ partie, decisions, choix, majDecisions, titreCarte }) {
  const sujet = choix.sujet ?? 'general';
  const rangs = useMemo(() => Object.fromEntries(preoccupations(partie).map((p) => [p.id, p.rang])), [partie]);
  const apercus = useMemo(() => {
    const proposees = decisions.reformes ?? [];
    return Object.keys(SUJETS_ALLOCUTION).map((id) => apercuAllocution(partie, id, proposees));
  }, [partie, decisions.reformes]);
  const ordonnes = [apercus.find((a) => a.sujet === 'general'), ...apercus.filter((a) => a.sujet !== 'general').sort((a, b) => rangs[a.sujet] - rangs[b.sujet])];
  const meilleur = apercus.reduce((m, a) => (a.effetImmediat > m.effetImmediat ? a : m), apercus[0]);
  const ap = apercus.find((a) => a.sujet === sujet) ?? apercus[0];
  const majAllocution = (modif) => majDecisions({ communication: { ...choix, id: 'allocution', ...modif } });
  const titre = choix.titre ?? '';
  const personnes = enPersonnes(partie, ap.effetImmediat);
  return (
    <div className="carte pile preparation-allocution" aria-labelledby="titre-allocution">
      <h3 id="titre-allocution"><span aria-hidden="true">📺</span> {titreCarte} <Info texte="Les sujets sont classés selon les préoccupations du moment (baromètre du jeu : niveau de départ, recul de la satisfaction sur le thème, inflation, chômage, taux d'intérêt, prix de l'électricité). Parler de ce qui inquiète le pays porte davantage ; un bilan solide sur le thème rend le message crédible ; un mauvais bilan l'affaiblit et expose à la polémique." /></h3>
      <fieldset className="sujets-allocution">
        <legend className="petit">De quoi voulez-vous parler aux {partie.pays === 'allemagne' ? 'Allemands' : partie.pays === 'etatsUnis' ? 'Américains' : 'Français'} ?</legend>
        {ordonnes.map((a) => {
          const choisi = a.sujet === sujet;
          return (
            <label key={a.sujet} className={`sujet-allocution ${choisi ? 'choisi' : ''}`}>
              <input type="radio" name="sujet-allocution" value={a.sujet} checked={choisi} onChange={() => majAllocution({ sujet: a.sujet })} />
              <span className="sujet-nom">
                <strong>{a.nom}</strong>
                {a === meilleur && <span className="etiquette populaire">★ le plus porteur</span>}
              </span>
              <span className="tres-petit muet">
                {a.sujet === 'general'
                  ? 'Tous les groupes, sans risque particulier'
                  : <>n° {a.rang} des préoccupations · bilan <span className={a.bilan >= 1 ? 'positif' : a.bilan <= -1 ? 'negatif' : ''}>{signe(a.bilan, 0, ' pt')}</span></>}
              </span>
              <span className="tres-petit chiffres">≈ {signe(a.effetImmediat, 1, ' pt')} <span className="muet">(portée ×{nombre(a.multiplicateur, 2)})</span></span>
            </label>
          );
        })}
      </fieldset>
      <label className="petit champ-titre-allocution">
        <span>Titre de votre intervention <span className="muet">(facultatif, repris par la presse)</span></span>
        <input type="text" value={titre} maxLength={90} placeholder={`Par exemple : « ${exempleTitre(partie, sujet)} »`} onChange={(ev) => majAllocution({ titre: ev.target.value })} onBlur={() => titre !== nettoyerTitre(titre) && majAllocution({ titre: nettoyerTitre(titre) })} />
        <span className="tres-petit muet" aria-live="polite">{titre.length}/90</span>
      </label>
      <div className="apercu-allocution petit" aria-live="polite">
        <p style={{ margin: 0 }}><strong>Effet estimé : {signe(ap.effetImmediat, 1)} point{Math.abs(ap.effetImmediat) >= 2 ? 's' : ''} de popularité</strong>{personnes ? ` (${personnes})` : ''}. Il s'estompe ensuite ; environ un cinquième reste durablement.</p>
        <ul className="tres-petit">
          {ap.sujet !== 'general' && <li>Surtout auprès de : {ap.groupes.map((g) => (GROUPES[g]?.nom ?? g).toLowerCase()).join(' et ')}.</li>}
          {ap.sujet !== 'general' && <li>{ap.rang <= 2 ? `Sujet n° ${ap.rang} des préoccupations : le pays attend ce discours.` : ap.rang >= 7 ? `Sujet n° ${ap.rang} des préoccupations : un choix décalé, qui porte moins.` : `Sujet n° ${ap.rang} des préoccupations.`}</li>}
          {ap.sujet !== 'general' && <li>{ap.credibilite >= 0.35 ? `Votre bilan sur ce thème (${signe(ap.bilan, 0, ' pt')} de satisfaction depuis votre arrivée) rend le message crédible.` : ap.credibilite <= -0.35 ? `Attention : la satisfaction sur ce thème a reculé de ${nombre(-ap.bilan, 0)} pts depuis votre arrivée. Le message sonnera creux et la presse parlera de décalage.` : 'Bilan encore neutre sur ce thème : le message est jugé sur pièces.'}</li>}
          {ap.reformes.length > 0 && <li>Service après-vente : la colère liée à {ap.reformes.map((r) => `« ${r.nom} »${r.proposee ? ` (si elle est adoptée ce ${nomPeriode(partie)})` : ''}`).join(', ')} sera apaisée d'environ un quart.</li>}
          <li>Risque de petite phrase malheureuse : {pct(ap.risqueGaffe * 100, 0)}{ap.risqueGaffe > 0.08 ? ' (vous parlez beaucoup, ou d\'un sujet difficile)' : ''}.</li>
        </ul>
      </div>
    </div>
  );
}

/**
 * Communication et opinion : pourquoi la popularité bouge, une action de
 * communication par trimestre, et les mesures les plus populaires.
 */
export default function Communication({ partie, decisions, majDecisions, allerA }) {
  const s = partie.social;
  const actions = useMemo(() => actionsCommunication(partie), [partie]);
  const choix = decisions.communication;
  const usure = partie.communication?.usure ?? 0;
  const composantes = Object.entries(s.composantes ?? {}).sort((a, b) => a[1] - b[1]);
  const groupes = Object.entries(s.groupes).sort((a, b) => a[1].popularite - b[1].popularite);
  const populaires = useMemo(() => {
    if (partie.pays !== 'france' && partie.pays !== 'allemagne' && partie.pays !== 'etatsUnis') return [];
    return reformesDisponibles(partie)
      .filter((r) => r.disponible && !r.active)
      .map((r) => {
        const meilleure = r.options.map((o) => ({ o, v: effetOpinionReforme(partie, r.id, o.id) })).sort((a, b) => b.v - a.v)[0];
        return { r, option: meilleure.o, effet: meilleure.v };
      })
      .filter((x) => x.effet >= 1)
      .sort((a, b) => b.effet - a.effet)
      .slice(0, 8);
  }, [partie]);
  const proposer = (r, option) => majDecisions((d) => ({ reformes: [...d.reformes.filter((x) => x.id !== r.id), { id: r.id, option: option.id }] }));

  return (
    <div className="pile">
      <h2>Communication et opinion</h2>
      <p className="petit muet">Garder le pouvoir, c'est garder l'opinion. Trois leviers : comprendre ce qui fait bouger votre popularité, agir à chaque tour par une action de communication, et proposer des mesures populaires pour compenser les réformes difficiles.</p>

      <div className="grille-2">
        <div className="carte pile">
          <h3>Pourquoi votre popularité bouge <Info texte="Chaque groupe juge l'exécutif selon l'économie, son pouvoir d'achat, les services publics, les impôts et les réformes. Les valeurs sont des écarts par rapport au départ, en points de popularité, pondérés par le poids électoral des groupes." /></h3>
          <div className="ligne espace"><span>Popularité de l'exécutif</span><strong className="chiffres" style={{ fontSize: '1.4rem' }}>{pct(s.popularite, 0)}</strong></div>
          {composantes.length === 0 && <p className="petit muet">Le détail s'affichera après votre premier tour : il compare la situation à celle de votre prise de fonctions.</p>}
          {composantes.map(([k, v]) => (
            <div key={k} className="composante">
              <span className="petit">{COMPOSANTES[k]?.nom ?? k} <Info texte={COMPOSANTES[k]?.aide ?? ''} /></span>
              <Barre valeur={v} />
              <span className={`chiffres petit ${v >= 0.05 ? 'positif' : v <= -0.05 ? 'negatif' : 'muet'}`} style={{ textAlign: 'right' }}>{v >= 0 ? '+' : '−'}{nombre(Math.abs(v), 1)}</span>
              {v <= -0.5 && COMPOSANTES[k]?.onglet && <button type="button" className="lien tres-petit" onClick={() => allerA?.(COMPOSANTES[k].onglet)}>Agir</button>}
            </div>
          ))}
          <p className="tres-petit muet" style={{ margin: 0 }}>Groupes les plus mécontents : {groupes.slice(0, 2).map(([id, g]) => `${GROUPES[id]?.nom ?? id} (${pct(g.popularite, 0)})`).join(', ')}.</p>
        </div>

        <div className="carte pile">
          <h3>Mesures populaires <Info texte="Réformes disponibles qui améliorent le plus votre popularité à leur adoption (estimation : chocs d'opinion et opinion durable, moins une partie des griefs). Vérifiez leur coût et leur chance d'adoption dans l'onglet Réformes." /></h3>
          {populaires.length === 0 && <p className="petit muet">Aucune mesure nettement populaire disponible pour l'instant.</p>}
          <ul className="petit liste-populaires">
            {populaires.map(({ r, option, effet }) => {
              const proposee = decisions.reformes.some((x) => x.id === r.id && x.option === option.id);
              return (
                <li key={r.id}>
                  <span><strong>{r.nom}</strong><span className="tres-petit muet"> — {option.nom}</span></span>
                  <span className="etiquette populaire">+{nombre(effet, 1)} pt</span>
                  <button type="button" className={`bouton ${proposee ? '' : 'principal'}`} onClick={() => proposer(r, option)} disabled={proposee}>{proposee ? 'Proposée' : 'Proposer'}</button>
                </li>
              );
            })}
          </ul>
          <p className="tres-petit muet" style={{ margin: 0 }}>Populaire ne veut pas dire finançable : vérifiez le coût et les chances d'adoption (bouton « Chiffrer » dans les réformes). Les marchés et la dette finissent toujours par se rappeler à vous.</p>
          <button type="button" className="lien petit" onClick={() => allerA?.('reformes')}>Voir tout le catalogue des réformes</button>
        </div>
      </div>

      <div className="carte pile">
        <h3>Votre action de communication du {nomPeriode(partie)} <Info texte="Une action par tour. Une partie de l'effet est immédiate et s'estompe ; une autre laisse une opinion durable. Parler trop souvent use l'opinion (efficacité réduite) et augmente le risque de petite phrase malheureuse." /></h3>
        <div className="ligne espace petit">
          <span>Efficacité actuelle : <strong>{pct((actions[0]?.efficacite ?? 1) * 100, 0)}</strong>{usure > 0.4 ? ' : vous saturez l\'opinion, espacez vos prises de parole.' : '.'}</span>
          {choix && <button type="button" className="lien" onClick={() => majDecisions({ communication: null })}>Annuler le choix</button>}
        </div>
        <div className="grille-actions">
          {actions.map((a) => {
            const choisie = choix?.id === a.id;
            return (
              <div key={a.id} className={`carte action-com ${choisie ? 'choisie' : ''} ${a.disponible ? '' : 'indisponible'}`}>
                <div className="ligne espace"><strong><span aria-hidden="true">{a.icone}</span> {a.nom}</strong></div>
                <p className="tres-petit muet" style={{ margin: 0 }}>{a.description}</p>
                {a.id === 'terrain' && partie.pays === 'france' && (
                  <p className="tres-petit" style={{ margin: 0 }}>
                    {choisie && choix.region ? <>Destination : <strong>{REGIONS.find((r) => r.id === choix.region)?.nom}</strong>. </> : 'Choisissez la région pour traiter un dossier local. '}
                    <button type="button" className="lien" onClick={() => allerA?.('territoires')}>{choisie && choix.region ? 'Modifier sur la carte' : 'Choisir sur la carte'}</button>
                  </p>
                )}
                {a.options && !(choisie && choix.region) && (
                  <label className="tres-petit">Auprès de :{' '}
                    <select value={choisie ? choix.option : Object.keys(a.options)[0]} onChange={(ev) => majDecisions({ communication: { id: a.id, option: ev.target.value } })} disabled={!a.disponible}>
                      {Object.entries(GROUPES_CIBLES).map(([g, nom]) => <option key={g} value={g}>{nom}</option>)}
                    </select>
                  </label>
                )}
                {a.sujets && choisie && <span className="tres-petit">Sujet : <strong>{SUJETS_ALLOCUTION[choix.sujet ?? 'general']?.nom}</strong>{choix.titre ? <> · « {nettoyerTitre(choix.titre)} »</> : null}</span>}
                {a.disponible
                  ? <button type="button" className={`bouton ${choisie ? '' : 'principal'}`} onClick={() => majDecisions({ communication: a.sujets ? { id: a.id, sujet: choisie ? choix.sujet : 'general', titre: choisie ? choix.titre : '' } : { ...(choisie ? choix : {}), id: a.id, option: choisie ? choix.option : a.options ? Object.keys(a.options)[0] : undefined } })} aria-pressed={choisie}>{choisie ? '✓ Choisie' : 'Choisir'}</button>
                  : <span className="tres-petit muet">Possible dans {dureeTrimestres(a.disponibleDans)}</span>}
              </div>
            );
          })}
        </div>
      </div>
      {choix?.id === 'allocution' && <PreparationAllocution partie={partie} decisions={decisions} choix={choix} majDecisions={majDecisions} titreCarte={actions.find((a) => a.id === 'allocution').preparation} />}
    </div>
  );
}
