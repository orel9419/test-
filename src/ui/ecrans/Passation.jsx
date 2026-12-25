import React, { useState } from 'react';
import Perron from '../composants/Perron.jsx';
import GraphiqueLignes from '../composants/GraphiqueLignes.jsx';
import { COULEURS_SCENE } from '../scenes.js';
import { heritage } from '../../engine/index.js';
import { CAMPS } from '../../data/camps.js';
import { campNomme } from '../../engine/alternance.js';
import { combien, enumeration, mot } from '../../engine/accord.js';
import { pct, signe, classeVariation } from '../format.js';

const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
const enLettres = (n) => NOMBRES[n] ?? String(n);
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const minuscule = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const lieuDe = (partie) => (partie.pays === 'etatsUnis' ? { pays: 'etatsUnis', palais: 'etatsUnis', nom: 'la Maison-Blanche', a: 'à la Maison-Blanche' }
  : partie.role === 'president' ? { palais: 'elysee', nom: 'l\'Élysée', a: 'à l\'Élysée' } : { palais: 'matignon', nom: 'Matignon', a: 'à Matignon' });

/** Les mots et les règles de chaque pays : durée du mandat, Parlement, passation. */
const MOTS = {
  france: {
    tour: ', second tour',
    battu: () => 'Votre camp perd la présidentielle. Demain, une autre équipe montera ces marches.',
    reconduit: () => 'Le camp au pouvoir est reconduit pour cinq ans.',
    releve: 'Prendre la tête de la nouvelle majorité',
    rejoindre: (camp) => `Rejoindre la majorité (${camp.court})`,
    parlement: (r, majorite) => `Assemblée : environ ${r.sieges} sièges sur 577 pour ce camp et ses alliés, ${r.sieges >= majorite ? 'une majorité absolue' : `sans majorité absolue (${majorite})`}.`,
    programme: (camp) => `Programme attendu : celui ${camp.issu} (onglet Réformes).`,
    popularite: 45,
    sansVous: 'Le gouvernement applique son programme sans vous.',
    rester: 'En mode Facile, la partie continue avec votre camp, en cohabitation avec le nouveau président.',
    realite: 'Dans la réalité, le gouvernement remet sa démission au président qui vient d\'être élu.',
    savoir: 'Un président qui vient d\'être élu demande aux électeurs une Assemblée qui le soutienne : en la dissolvant (1981, 1988), ou parce que les législatives suivent la présidentielle depuis 2002. Son camp est chaque fois arrivé en tête, mais sans majorité absolue en 1988 et en 2022. Le jeu applique cette règle à tous les camps.',
    sources: [
      { nom: 'Vie publique', url: 'https://www.vie-publique.fr/fiches/23951-quelle-est-la-place-des-elections-legislatives-dans-la-ve-republique' },
      { nom: 'Public Sénat', url: 'https://www.publicsenat.fr/actualites/institutions/dissolution-de-lassemblee-quels-sont-les-cinq-precedents-sous-la-ve-republique' },
    ],
    annees: (a) => `${a.depuis}-${a.annee}`,
    encore: (camp) => `Le camp ${camp.issu} gouvernera cinq ans de plus.`,
    bilan: 'Ce que le gouvernement a fait sans vous',
    bloquees: 'Promesses bloquées, car elles demandent de réviser la Constitution',
    courbePopularite: 'Popularité du gouvernement',
    comment: 'Comment ce gouvernement est-il simulé ?',
    regles: 'Les règles sont les mêmes pour tous les camps. Il défend une mesure par semestre, celles de son programme d\'abord. Il renonce à celles qui porteraient le déficit au-delà de 6 % du PIB, réduit certains crédits chaque automne tant qu\'il dépasse 5 %, et use du 49.3 une fois par an au plus.',
  },
  etatsUnis: {
    tour: '',
    battu: (camp) => `Votre camp perd la présidentielle. Le 20 janvier à midi, un président ${camp.singulier} prête serment.`,
    reconduit: (camp) => `Les ${camp.pluriel} gardent la Maison-Blanche pour quatre ans.`,
    releve: 'Prendre la tête de la nouvelle administration',
    rejoindre: (camp) => `Rejoindre les ${camp.pluriel}`,
    parlement: (r, majorite) => `Congrès : ${r.sieges} sièges sur 435 à la Chambre et ${r.senat} sur 100 au Sénat, ${r.sieges >= majorite && r.senat >= 50 ? 'la majorité dans les deux chambres' : r.sieges >= majorite || r.senat >= 50 ? 'la majorité dans une seule chambre' : 'aucune majorité : il faudra négocier'}.`,
    programme: (camp) => `Programme attendu : ${camp.priorites}.`,
    popularite: 50,
    sansVous: 'Le président applique son programme sans vous.',
    rester: 'En mode Facile, la partie continue avec votre camp, malgré le verdict des urnes.',
    realite: 'Dans la réalité, le mandat du président sortant s\'arrête le 20 janvier à midi.',
    savoir: 'Aux États-Unis, rien ne se dissout et personne ne cohabite : le président prête serment le 20 janvier, face à un Congrès élu le même jour que lui. Depuis 1952, un parti arrivé à la Maison-Blanche quatre ans plus tôt l\'a gardée 7 fois sur 10 ; après huit ans ou plus, une seule fois sur 9, en 1988. Le jeu en fait un duel un peu plus ouvert, avec les mêmes règles pour les deux partis.',
    sources: [
      { nom: '20e amendement (en anglais)', url: 'https://constitutioncenter.org/the-constitution/amendments/amendment-xx' },
      { nom: 'liste des présidentielles, The American Presidency Project (en anglais)', url: 'https://www.presidency.ucsb.edu/statistics/elections' },
    ],
    annees: (a) => `${a.depuis + 1}-${a.annee}`,
    encore: (camp) => `Les ${camp.pluriel} gardent la Maison-Blanche quatre ans de plus.`,
    bilan: 'Ce que le président a fait sans vous',
    bloquees: 'Promesses arrêtées par le Congrès',
    courbePopularite: 'Popularité du président',
    comment: 'Comment cette présidence est-elle simulée ?',
    regles: 'Les règles sont les mêmes pour les deux partis. Une fois par an, le président réunit ses impôts et jusqu\'à trois mesures dans une loi de réconciliation, votée à la majorité simple ; ses autres textes doivent trouver 60 voix au Sénat. Il renonce à ceux qui porteraient le déficit au-delà de 8 % du PIB. Sans budget voté, il reconduit les crédits de l\'année passée ou négocie avec l\'autre parti.',
  },
};
const motsDe = (partie) => MOTS[partie.pays] ?? MOTS.france;

/** Résultat du second tour : une barre, deux noms, deux chiffres. */
function Duel({ camps }) {
  return (
    <div className="passation-duel" role="img" aria-label={camps.map((c) => `${c.nom} : ${pct(c.part)}`).join(', ')}>
      {camps.map((c) => <p key={c.nom}><strong>{pct(c.part)}</strong> {c.nom}</p>)}
      <div>{camps.map((c) => <span key={c.nom} style={{ flexGrow: c.part, background: c.couleur }} />)}</div>
    </div>
  );
}

/** Le perron du palais, le soir d'une défaite ou le matin d'un retour. */
function Perspective({ partie, surtitre, titre, texte, camps }) {
  const etroit = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 860px)').matches;
  return (
    <header className="accueil-scene passation-scene">
      <Perron pays={lieuDe(partie).pays} palais={lieuDe(partie).palais} cadrage={etroit ? 'serre' : 'large'} />
      <div className="passation-titre">
        <p className="passation-surtitre">{surtitre}</p>
        <h1>{titre}</h1>
        <p>{texte}</p>
        <Duel camps={camps} />
      </div>
    </header>
  );
}

const LIGNES = [
  { cle: 'chomage', nom: 'Chômage' }, { cle: 'deficit', nom: 'Déficit (% du PIB)' }, { cle: 'dette', nom: 'Dette (% du PIB)' },
  { cle: 'inflation', nom: 'Inflation' }, { cle: 'popularite', nom: 'Popularité de l\'exécutif', hausse: true, decimales: 0 },
];

/** Le pays avant et après : chiffres et évolution (verte si elle est favorable). */
function AvantApres({ avant, apres, titres }) {
  return (
    <table className="passation-bilan">
      <thead><tr><th scope="col"><span className="visuellement-cache">Indicateur</span></th><th scope="col" className="nombre">{titres[0]}</th><th scope="col" className="nombre">{titres[1]}</th><th scope="col" className="nombre">Évolution</th></tr></thead>
      <tbody>
        {LIGNES.map((l) => {
          const d = l.decimales ?? 1; const ecart = Number(apres[l.cle].toFixed(d)) - Number(avant[l.cle].toFixed(d)); // écart entre les chiffres affichés
          return (
            <tr key={l.cle}>
              <th scope="row">{l.nom}</th><td className="nombre">{pct(avant[l.cle], d)}</td><td className="nombre"><strong>{pct(apres[l.cle], d)}</strong></td>
              <td className={`nombre ${l.cle === 'inflation' ? '' : classeVariation(ecart, !!l.hausse, d)}`}>{signe(ecart, d)} {mot(Number(ecart.toFixed(d)), 'point')}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Une suite possible : ce qu'elle implique, puis le bouton. */
function Suite({ titre, texte, faits, bouton, onChoisir, principal = false, occupe = false, children }) {
  return (
    <article className="passation-suite">
      <h3>{titre}</h3>
      <p>{texte}</p>
      {children}
      {faits?.length > 0 && <ul>{faits.map((f) => <li key={f}>{f}</li>)}</ul>}
      {bouton && <button type="button" className={`bouton ${principal ? 'principal' : ''}`} onClick={onChoisir} disabled={occupe}>{bouton}</button>}
    </article>
  );
}

/** Présidentielle perdue : que devient le joueur ? La relève, l'opposition, le départ. */
export default function Passation({ partie, choix, onReleve, onOpposition, onRester, onQuitter }) {
  const [campId, setCampId] = useState(choix.releves[0].camp.id);
  const [enCours, setEnCours] = useState(false);
  const releve = choix.releves.find((r) => r.camp.id === campId) ?? choix.releves[0];
  const lieu = lieuDe(partie);
  const mots = motsDe(partie);
  const { camp } = choix;
  const vainqueur = choix.enOpposition || partie.pays === 'etatsUnis' ? choix.releves[0].camp : camp.famille === 'RN' ? { court: 'Front républicain', famille: 'centre' } : CAMPS.RN;
  const bilan = choix.enOpposition ? null : heritage(partie);
  const ans = choix.prochaine ? choix.prochaine - choix.annee : 0;
  /** Quatre ou cinq années se calculent en une seconde environ : le bouton l'annonce d'abord. */
  const sEloigner = () => {
    setEnCours(true);
    window.requestAnimationFrame(() => setTimeout(onOpposition, 30));
  };
  return (
    <div className="passation nuit">
      <Perspective partie={partie} surtitre={`Présidentielle ${choix.annee}${mots.tour}`}
        titre={choix.enOpposition ? 'Votre camp reste dans l\'opposition' : 'Passation de pouvoir'}
        texte={choix.enOpposition ? mots.reconduit(vainqueur) : mots.battu(vainqueur)}
        camps={[{ nom: 'Votre camp', part: choix.part, couleur: COULEURS_SCENE[camp.famille] }, { nom: vainqueur.court, part: choix.partVainqueur, couleur: COULEURS_SCENE[vainqueur.famille] }]} />
      <div className="accueil-large">
        <section>
          <h2>Et maintenant ?</h2>
          <div className="passation-suites">
            <Suite principal titre={choix.enOpposition ? mots.rejoindre(releve.camp) : mots.releve} occupe={enCours}
              texte={choix.enOpposition ? 'Vous changez de camp et gouvernez avec ceux que vous combattiez.' : 'Vous changez de camp : le pays que vous laissez devient celui que vous trouvez, avec d\'autres alliés et un autre programme.'}
              faits={[mots.parlement(releve, choix.majorite), mots.programme(releve.camp), !choix.enOpposition && `Vos promesses s'arrêtent, la popularité repart autour de ${mots.popularite} %.`].filter(Boolean)}
              bouton="Prendre mes fonctions" onChoisir={() => onReleve(releve.camp.id)}>
              {choix.releves.length > 1 && (
                <fieldset className="passation-camps">
                  <legend>Le nouveau président vient :</legend>
                  {choix.releves.map((r) => (
                    <label key={r.camp.id}><input type="radio" name="releve" checked={r.camp.id === releve.camp.id} onChange={() => setCampId(r.camp.id)} /> {r.camp.issu} <span className="muet petit">({r.sieges} sièges)</span></label>
                  ))}
                </fieldset>
              )}
            </Suite>
            {choix.prochaine ? (
              <Suite titre={choix.enOpposition ? `Attendre ${choix.prochaine}` : `Passer dans l'opposition jusqu'en ${choix.prochaine}`} occupe={enCours}
                texte={`${mots.sansVous} Vous suivez ses ${enLettres(ans)} années, puis les électeurs tranchent.`}
                faits={[`Si votre camp gagne en ${choix.prochaine}, vous retrouvez ${lieu.nom} dans le pays qu'il aura laissé.`, partie.horizon && !choix.enOpposition ? `Vos objectifs de mandat s'arrêtent ; ceux de ${partie.horizon} restent.` : null].filter(Boolean)}
                bouton={enCours ? `${majuscule(enLettres(ans))} années passent…` : 'Passer dans l\'opposition'} onChoisir={sEloigner} />
            ) : (
              <Suite titre="Passer dans l'opposition" texte="Impossible ici : la partie s'arrête avant la présidentielle suivante." />
            )}
            {choix.peutRester && (
              <Suite titre={`Rester ${lieu.a} malgré tout`} occupe={enCours} texte={mots.rester}
                faits={[mots.realite]} bouton={`Rester ${lieu.a}`} onChoisir={onRester} />
            )}
          </div>
          <p className="passation-quitter"><button type="button" className="bouton" onClick={onQuitter} disabled={enCours}>Quitter la vie politique et lire mon bilan</button>{partie.score && <span className="petit muet">Votre score à cette date : {partie.score.total}/100.</span>}</p>
        </section>
        {bilan && (
          <section>
            <h2>Ce que vous laissez</h2>
            <AvantApres avant={bilan.debut} apres={bilan.fin} titres={['À votre arrivée', 'Aujourd\'hui']} />
            <p className="petit muet">{bilan.reformes ? combien(bilan.reformes, 'réforme adoptée', 'réformes adoptées') : 'Aucune réforme adoptée'} pendant votre passage au pouvoir.</p>
          </section>
        )}
        <aside className="passation-savoir">
          <h2>À savoir</h2>
          <p>{mots.savoir}</p>
          <p className="petit muet">Sources : {mots.sources.map((x, i) => <React.Fragment key={x.url}>{i > 0 && ', '}<a href={x.url} target="_blank" rel="noopener noreferrer">{x.nom}</a></React.Fragment>)}.</p>
        </aside>
      </div>
    </div>
  );
}

/** Années d'une période d'opposition : [{ annee, semestres: [étape] }]. */
function parAnnee(etapes) {
  const m = new Map();
  for (const x of etapes) m.set(x.annee, [...(m.get(x.annee) ?? []), x]);
  return [...m].map(([annee, liste]) => ({ annee, liste, fin: liste.at(-1) }));
}
/** Une qui redit ce que la frise raconte déjà : réforme, chute du gouvernement, élections de mi-mandat, administrations fermées. */
const estRepetee = (x) => x.reformes.some((r) => x.une?.includes(r.nom)) || (x.censure && /censure|remaniement/i.test(x.une ?? '')) || (x.miMandat && /mi-mandat|congrès/i.test(x.une ?? '')) || (x.fermeture && /shutdown|ferm|budget/i.test(x.une ?? ''));

/** Gouvernements tombés dans l'année. */
function chutes(liste) {
  const n = liste.filter((x) => x.censure).length;
  if (!n) return null;
  return <li className="frise-censure">{n === 1 ? 'Le gouvernement tombe ; un autre, du même camp, lui succède.' : `${majuscule(enLettres(n))} gouvernements tombent ; d'autres, du même camp, leur succèdent.`}</li>;
}

/** Ce qui s'est passé sans vous : la chronique du gouvernement, puis le verdict des urnes. */
export function Opposition({ partie, recit: a, onContinuer }) {
  const gouvernement = campNomme(partie, a.gouvernement);
  const camp = campNomme(partie, a.de);
  const mots = motsDe(partie);
  const ans = a.annee - a.depuis;
  const etiquettes = [a.bilan.fin.trimestre, ...a.etapes.map((x) => x.trimestre)];
  const courbe = (cle) => [a.bilan.fin[cle], ...a.etapes.map((x) => x[cle])];
  const lieu = lieuDe(partie);
  const premiereFois = (x) => a.etapes.find((y) => y.une === x.une) === x; // une même une ne s'affiche qu'une fois
  const COURBES = [['chomage', 'Chômage', '% des actifs', 1], ['deficit', 'Déficit public', '% du PIB', 1], ['dette', 'Dette publique', '% du PIB', 0], ['popularite', mots.courbePopularite, '%', 0]];
  return (
    <div className={`passation ${a.retour ? '' : 'nuit'}`}>
      <Perspective partie={partie} surtitre={`${majuscule(enLettres(ans))} ans dans l'opposition : ${mots.annees(a)}`}
        titre={a.retour ? 'Votre camp revient au pouvoir' : 'Votre camp perd de nouveau'}
        texte={a.retour ? 'La voiture s\'arrête, la presse attend. Vous connaissez le chemin.' : mots.encore(gouvernement)}
        camps={[{ nom: 'Votre camp', part: a.partRetour, couleur: COULEURS_SCENE[camp.famille] }, { nom: camp.famille === 'RN' ? 'Front républicain' : gouvernement.court, part: 100 - a.partRetour, couleur: COULEURS_SCENE[gouvernement.famille] }]} />
      <div className="accueil-large">
        <section>
          <h2>{mots.bilan}</h2>
          <ol className="frise">
            {parAnnee(a.etapes).map(({ annee, liste, fin }) => (
              <li key={annee}>
                <h3>{annee}</h3>
                <div>
                  <ul>
                    {chutes(liste)}
                    {liste.some((x) => x.fermeture) && <li className="frise-censure">Des administrations fédérales ferment, faute de budget voté à temps (shutdown).</li>}
                    {liste.flatMap((x) => [
                      x.miMandat && <li key={`${x.trimestre}-m`}>Élections de mi-mandat : {minuscule(x.miMandat)}</li>,
                      ...x.reformes.map((r) => <li key={`${x.trimestre}-${r.id}`} className="frise-reforme"><strong>{r.nom}</strong>{r.option && <> : {r.option}</>}</li>),
                      x.une && !estRepetee(x) && premiereFois(x) && <li key={`${x.trimestre}-u`} className="frise-une">{`«\u00a0${x.une.replace(/([A-C])-$/, '$1\u2011')}\u00a0»`}</li>,
                    ].filter(Boolean))}
                  </ul>
                  <p className="petit muet">Chômage {pct(fin.chomage)}, déficit {pct(fin.deficit)} du PIB, popularité {pct(fin.popularite, 0)}</p>
                </div>
              </li>
            ))}
          </ol>
          {a.reportees?.length > 0 && <p className="petit">Promesses repoussées, faute d'argent : {enumeration(a.reportees.map((x) => `« ${x} »`))}.</p>}
          {a.bloquees?.length > 0 && <p className="petit">{mots.bloquees} : {enumeration(a.bloquees.map((x) => `« ${x} »`))}.</p>}
        </section>
        <section>
          <h2>Ce que le pays est devenu</h2>
          <AvantApres avant={a.bilan.fin} apres={a.etapes.at(-1)} titres={[String(a.depuis), String(a.annee)]} />
          <div className="passation-courbes">
            {COURBES.map(([cle, titre, unite, decimales]) => <div key={cle} className="carte"><GraphiqueLignes titre={titre} unite={unite} decimales={decimales} hauteur={150} etiquettes={etiquettes} series={[{ id: cle, nom: titre, valeurs: courbe(cle) }]} /></div>)}
          </div>
        </section>
        <details className="passation-savoir">
          <summary>{mots.comment}</summary>
          <p>{mots.regles} Les effets sont calculés par le même moteur que ceux de vos décisions : c'est une simulation, pas une prévision.</p>
        </details>
        <p className="passation-quitter"><button type="button" className="bouton principal" onClick={onContinuer}>{a.retour ? `Retrouver ${lieu.nom}` : 'Décider de la suite'}</button></p>
      </div>
    </div>
  );
}
