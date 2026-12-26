import React, { useMemo, useState } from 'react';
import { resumePresse, RUBRIQUES_PRESSE, TONS_PRESSE, tonPresse } from '../../engine/index.js';
import { EXPLICATIONS } from './TableauDeBord.jsx';
import { Ton, Climat, nomTon, tonUne, regardsContrastes } from '../composants/Presse.jsx';
import { nombre, signe } from '../format.js';
import { nomPeriode } from '../../engine/calendrier.js';

/**
 * Revue de presse : sept titres fictifs commentent chaque trimestre du mandat.
 * Les faits (votes, chiffres, sondages) viennent de la partie ; seuls les
 * commentaires changent d'un titre à l'autre, selon leur ligne éditoriale.
 */

// Notions expliquées sous chaque article (« Pour comprendre »)
const NOTIONS = {
  cadrage: 'Un même fait peut être présenté comme un succès ou comme un échec selon ce que le journal met en avant : c\'est le cadrage (Goffman, 1974 ; Entman, 1993). Comparez les titres : les chiffres sont les mêmes, l\'angle change.',
  agenda: 'Les médias ne disent pas forcément quoi penser, mais ils choisissent de quoi l\'on parle : c\'est la mise à l\'agenda (McCombs et Shaw, 1972). Un sujet en une pèse davantage dans l\'opinion.',
  sondage: 'Un sondage mesure une opinion à un instant donné, avec une marge d\'erreur : environ ± 3 points pour 1 000 personnes interrogées quand le score est proche de 50 %. Une variation plus petite que la marge n\'est pas significative.',
  notation: 'Les agences de notation évaluent le risque que l\'État ne rembourse pas sa dette. Une dégradation peut renchérir les emprunts, surtout si elle fait changer de catégorie ; une « perspective négative » annonce une possible dégradation.',
  493: 'Article 49, alinéa 3, de la Constitution : le gouvernement engage sa responsabilité sur un texte, adopté sans vote sauf si une motion de censure réunit la majorité absolue des députés (289). Depuis 2008, il est réservé aux textes budgétaires et à un autre texte par session.',
  budget: 'La loi de finances fixe les recettes et les dépenses de l\'État pour l\'année. Faute de budget voté à temps : loi spéciale en France (comme en décembre 2024), gestion provisoire en Allemagne (article 111 de la Loi fondamentale), « shutdown » aux États-Unis si aucune loi de financement provisoire n\'est votée.',
  election: 'Les scrutins intermédiaires (locaux, européens, de mi-mandat) servent souvent de vote sanction contre l\'exécutif : on parle d\'« élections de second ordre » (Reif et Schmitt, 1980). La presse les lit comme un test national, même quand l\'enjeu est local.',
  energie: 'Le prix de l\'énergie pèse sur l\'inflation, le pouvoir d\'achat et la compétitivité de l\'industrie. Dans le jeu, l\'indice 100 correspond au niveau d\'avant la guerre en Iran.',
  electricite: 'Le réseau électrique doit équilibrer à chaque instant production et consommation. L\'hiver, la marge (puissance disponible moins pointe de consommation) mesure le risque de coupure ; l\'été, les centrales au bord des fleuves limitent leur production pour ne pas trop réchauffer l\'eau. En France, l\'ASNR (Autorité de sûreté nucléaire et de radioprotection) se prononce tous les dix ans sur la poursuite de chaque réacteur.',
  banque: 'La banque centrale (la BCE pour la zone euro, la Fed aux États-Unis) fixe le taux directeur : en le relevant, elle freine le crédit et l\'inflation ; en le baissant, elle soutient l\'activité. Elle est indépendante du gouvernement.',
  g7: 'Le G7 réunit sept grandes économies (États-Unis, Japon, Allemagne, Royaume-Uni, France, Italie, Canada) et l\'Union européenne. Ses engagements ne sont pas contraignants : leur portée dépend de ce que chaque pays applique ensuite.',
  greve: 'Grèves et manifestations pèsent sur l\'activité et sur la popularité. Tous les médias ne les racontent pas de la même façon : « blocage » pour les uns, « colère légitime » pour les autres.',
  constitution: 'Le juge constitutionnel (Conseil constitutionnel en France, Cour constitutionnelle fédérale en Allemagne, Cour suprême aux États-Unis) peut écarter une loi contraire à la Constitution. Il juge en droit, pas en opportunité politique.',
  parlement: 'Une réforme qui passe par la loi doit trouver une majorité. Sans majorité absolue, chaque texte se négocie : c\'est le prix d\'une assemblée fragmentée.',
  promesse: 'Les études qui comparent les programmes et les lois votées trouvent que les gouvernements tiennent la majorité de leurs promesses : les deux tiers en moyenne (Pétry et Collette, 2009). Mais une promesse rompue pèse plus lourd dans le jugement des électeurs qu\'une promesse tenue (Naurin, Soroka et Markwat, 2019).',
  referendum: 'Le référendum fait trancher directement les électeurs, et engage souvent l\'exécutif au-delà de la question posée : en 1969, la victoire du non a conduit le général de Gaulle à quitter le pouvoir.',
  cohabitation: 'Le président et le gouvernement viennent de camps opposés (en France : 1986-1988, 1993-1995, 1997-2002). Chacun peut freiner l\'autre, et la presse compte les points.',
  securite: 'Après une menace ou un attentat déjoué, la presse débat de l\'équilibre entre sécurité et libertés publiques, et juge la clarté de la réponse.',
  crise: 'En crise, la presse juge la rapidité et la clarté de la réponse autant que son contenu. Le ralliement autour du pouvoir (rally around the flag) est en général de courte durée.',
};
const explication = (notion) => NOTIONS[notion] ?? EXPLICATIONS[notion] ?? null;

function Regard({ x, media }) {
  return (
    <li className="presse-regard">
      <div className="presse-regard-tete">
        <strong>{media?.nom ?? x.media}</strong>
        {media && <span className="tres-petit muet">{media.archetypeNom}</span>}
        <Ton ton={x.ton} />
      </div>
      <p className="presse-regard-titre">« {x.titre} »</p>
      {x.texte && <p className="petit muet presse-regard-texte">{x.texte}</p>}
    </li>
  );
}

function Sujet({ s, medias, aTrancher, allerA }) {
  const { visibles, autres } = regardsContrastes(s.regards ?? [], medias);
  const note = explication(s.notion);
  const r = RUBRIQUES_PRESSE[s.rubrique] ?? RUBRIQUES_PRESSE.politique;
  return (
    <article className={`carte presse-sujet rubrique-${s.rubrique}`}>
      <p className="presse-rubrique tres-petit"><span aria-hidden="true">{r.icone}</span> {r.nom}{s.reforme && !s.reforme.rejet && <span className="badge">Réforme</span>}</p>
      <h3 className="presse-titre">{s.titre}</h3>
      {s.chapo && <p className="presse-chapo">{s.chapo}</p>}
      {visibles.length > 0 && <ul className="presse-regards">{visibles.map((x, i) => <Regard key={`${x.media}-${i}`} x={x} media={medias[x.media]} />)}</ul>}
      {autres.length > 0 && (
        <details className="presse-details">
          <summary className="petit">Les {visibles.length + autres.length} titres de la presse</summary>
          <ul className="presse-regards">{autres.map((x, i) => <Regard key={`${x.media}-${i}`} x={x} media={medias[x.media]} />)}</ul>
        </details>
      )}
      {(note || aTrancher) && (
        <div className="ligne presse-pied">
          {aTrancher && <button type="button" className="bouton petit" onClick={() => allerA?.('evenements')}>⚡ Trancher</button>}
          {note && (
            <details className="presse-details presse-notion">
              <summary className="tres-petit">Pour comprendre</summary>
              <p className="petit">{note}</p>
            </details>
          )}
        </div>
      )}
    </article>
  );
}

function Sondage({ s, periode }) {
  if (!s) return null;
  const max = Math.max(1, ...s.intentions.map((i) => i.valeur));
  return (
    <section className="carte presse-sondage" aria-labelledby="titre-sondage">
      <h3 id="titre-sondage">📊 Le baromètre du {periode}</h3>
      <div className="ligne presse-sondage-pop">
        <span className="presse-sondage-chiffre">{nombre(s.popularite, 0)} %</span>
        <span className="petit">de popularité{s.variation ? <> (<span className={s.variation > 0 ? 'positif' : 'negatif'}>{signe(s.variation, 1)} pt{Math.abs(s.variation) >= 2 ? 's' : ''}</span>)</> : null}</span>
      </div>
      <p className="tres-petit muet">
        {s.instituts.map((i) => `${i.nom} : ${i.valeur} %`).join(' · ')} — {nombre(s.echantillon, 0)} personnes chacun, marge d'erreur ± {nombre(s.marge, 1)} point{s.marge >= 2 ? 's' : ''}.
      </p>
      {s.intentions.length > 0 && (
        <>
          <p className="petit presse-sondage-sous-titre">Intentions de vote</p>
          <ul className="presse-intentions">
            {s.intentions.map((i) => (
              <li key={i.id}>
                <span className="presse-intention-nom">{i.nom}</span>
                <span className="presse-intention-barre"><span style={{ width: `${(100 * i.valeur) / max}%` }} /></span>
                <span className="presse-intention-valeur">{nombre(i.valeur, 0)} %{Math.abs(i.variation) >= 0.5 && <span className={`tres-petit ${i.variation > 0 ? 'positif' : 'negatif'}`}> {signe(i.variation, 1)}</span>}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {s.secondTour && <p className="petit">{s.secondTour.libelle} : votre camp {nombre(s.secondTour.camp, 0)} %, {s.secondTour.adversaire} {nombre(100 - s.secondTour.camp, 0)} %.</p>}
      {s.themes && (
        <p className="tres-petit muet">
          Depuis le début du mandat, votre meilleur thème : <strong>{s.themes.meilleur.nom}</strong> ({signe(s.themes.meilleur.variation, 0)}) ; le plus fragile : <strong>{s.themes.pire.nom}</strong> ({signe(s.themes.pire.variation, 0)}).
        </p>
      )}
    </section>
  );
}

const CHIFFRES = [
  ['croissanceA', 'Croissance sur un an', (x) => `${nombre(x, 1)} %`],
  ['chomage', 'Chômage', (x) => `${nombre(x, 1)} %`],
  ['inflation', 'Inflation', (x) => `${nombre(x, 1)} %`],
  ['deficit', 'Déficit (% du PIB)', (x) => `${nombre(x, 1)} %`],
  ['dette', 'Dette (% du PIB)', (x) => `${nombre(x, 1)} %`],
  ['taux10', 'Taux à 10 ans', (x) => `${nombre(x, 2)} %`],
];

/**
 * Règles du pays joué. France : loi du 25 avril 2016, Conseil d'État (13 février 2024).
 * Allemagne : loi électorale fédérale (§ 32), Cour constitutionnelle (ZDF, 25 mars 2014).
 * États-Unis : Premier amendement ; Communications Act (section 315) ; fin de la « Fairness Doctrine » (1987).
 */
const REGLES_MEDIAS = {
  france: {
    sondages: 'En France, la loi du 25 avril 2016 impose d\'en publier la marge d\'erreur, et la publication de sondages électoraux est interdite la veille et le jour du scrutin (depuis 2002). Les instituts français utilisent surtout la méthode des quotas : la marge n\'y est qu\'un ordre de grandeur.',
    pluralisme: 'En France, l\'Arcom veille au pluralisme à la radio et à la télévision. Le Conseil d\'État lui a demandé, le 13 février 2024, de prendre en compte l\'ensemble des intervenants (chroniqueurs, animateurs, invités), et pas seulement le temps de parole des personnalités politiques.',
  },
  allemagne: {
    sondages: 'En Allemagne, publier un sondage reste permis jusqu\'au jour du vote ; seuls les résultats d\'enquêtes menées à la sortie des urnes sont interdits avant la fermeture des bureaux, à 18 heures.',
    pluralisme: 'En Allemagne, des conseils où siègent syndicats, Églises, associations et partis surveillent l\'audiovisuel public. En 2014, la Cour constitutionnelle a limité à un tiers la part des représentants de l\'État et des partis dans ces conseils.',
  },
  etatsUnis: {
    sondages: 'Aux États-Unis, aucune loi n\'empêche de publier un sondage, même le jour du vote : le Premier amendement protège la presse. Les grandes chaînes attendent d\'elles-mêmes la fermeture des bureaux d\'un État avant d\'y annoncer un résultat.',
    pluralisme: 'Aux États-Unis, la règle qui obligeait radios et télévisions à présenter les points de vue opposés (la « Fairness Doctrine ») a disparu en 1987. Il en reste une : une chaîne hertzienne qui offre du temps d\'antenne à un candidat doit en proposer autant à ses rivaux.',
  },
};

/** Échelle d'attitude envers l'exécutif, de −1 (très hostile) à +1 (très favorable). */
function Attitude({ valeur }) {
  const gauche = Math.min(50, 50 + 50 * valeur), largeur = Math.abs(50 * valeur);
  return (
    <div className="presse-attitude" role="img" aria-label={`Attitude envers l'exécutif : ${nomTon(tonPresse(valeur)).toLowerCase()}`}>
      <div className="barre-classement">
        <div className="axe-zero" style={{ left: '50%' }} />
        <div className={valeur >= 0 ? 'presse-attitude-pos' : 'presse-attitude-neg'} style={{ left: `${gauche}%`, width: `${largeur}%` }} />
      </div>
      <span className="tres-petit">{nomTon(tonPresse(valeur))}</span>
    </div>
  );
}

export default function RevuePresse({ partie, allerA }) {
  const r = useMemo(() => resumePresse(partie), [partie]);
  const [choix, setChoix] = useState(null);
  const [rubrique, setRubrique] = useState('toutes');
  if (!r?.derniere) {
    return (
      <div className="pile">
        <h2>Revue de presse</h2>
        <div className="carte"><p className="petit muet">La presse publiera sa première édition à la fin de ce {nomPeriode(partie)}.</p></div>
      </div>
    );
  }
  const indice = choix !== null && choix < r.editions.length ? choix : r.editions.length - 1;
  const ed = r.editions[indice];
  const derniere = indice === r.editions.length - 1;
  const medias = Object.fromEntries(r.medias.map((m) => [m.id, m]));
  const presentes = Object.keys(RUBRIQUES_PRESSE).filter((k) => ed.sujets.some((s) => s.rubrique === k));
  const filtre = presentes.includes(rubrique) ? rubrique : 'toutes';
  const sujets = ed.sujets.filter((s) => filtre === 'toutes' || s.rubrique === filtre);
  const enAttente = new Set((partie.evenements?.enAttente ?? []).map((ev) => `alerte-${ev.id}`));
  const breves = (ed.breves ?? []).filter((b) => filtre === 'toutes' || b.rubrique === filtre);

  return (
    <div className="pile revue-presse">
      <div className="ligne espace">
        <h2>Revue de presse</h2>
        <label className="petit">Édition :
          <select value={indice} onChange={(ev) => setChoix(Number(ev.target.value))} style={{ marginLeft: 6 }}>
            {r.editions.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => (
              <option key={i} value={i}>{x.depart ? 'Prise de fonctions' : x.trimestre}{i === r.editions.length - 1 ? ' (dernière)' : ''}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="tres-petit muet">Titres de presse fictifs : leurs lignes éditoriales sont des archétypes, pas des portraits de médias réels. Les faits (votes, chiffres, sondages) viennent de votre partie ; seuls les commentaires changent d'un titre à l'autre.</p>

      <article className={`bilan-une presse-une ton-${tonUne(ed.climat)}`} aria-label="La Une">
        <p className="bilan-une-journal"><span>La revue de presse</span><span>{ed.depart ? 'Prise de fonctions' : ed.trimestre}</span></p>
        <p className="bilan-une-titre">{ed.une.titre}</p>
        {ed.une.chapo && <p className="bilan-une-sous-titre">{ed.une.chapo}</p>}
        <Climat c={ed.climat} />
      </article>

      {ed.chiffres && (
        <div className="presse-chiffres" aria-label={`Les chiffres du ${nomPeriode(partie)}`}>
          {CHIFFRES.filter(([k]) => Number.isFinite(ed.chiffres[k])).map(([k, nom, f]) => (
            <div key={k} className="presse-chiffre"><span className="tres-petit muet">{nom}</span><strong>{f(ed.chiffres[k])}</strong></div>
          ))}
        </div>
      )}

      {ed.attentes?.length > 0 && (
        <section className="carte">
          <h3>Ce que la presse attend de vous</h3>
          <ul className="presse-attentes">
            {ed.attentes.map((a) => <li key={a.media}><strong>{medias[a.media]?.nom ?? a.media}</strong> <span className="tres-petit muet">({medias[a.media]?.archetypeNom})</span> : {a.texte}</li>)}
          </ul>
        </section>
      )}

      {presentes.length > 1 && (
        <div className="puces" role="group" aria-label="Rubriques">
          <button type="button" className={`puce ${filtre === 'toutes' ? 'active' : ''}`} aria-pressed={filtre === 'toutes'} onClick={() => setRubrique('toutes')}>Toutes ({ed.sujets.length})</button>
          {presentes.map((k) => (
            <button key={k} type="button" className={`puce ${filtre === k ? 'active' : ''}`} aria-pressed={filtre === k} onClick={() => setRubrique(k)}>
              {RUBRIQUES_PRESSE[k].icone} {RUBRIQUES_PRESSE[k].nom} ({ed.sujets.filter((s) => s.rubrique === k).length})
            </button>
          ))}
        </div>
      )}

      <div className="presse-colonnes">
        <div className="pile presse-articles">
          {sujets.map((s) => <Sujet key={s.id} s={s} medias={medias} aTrancher={derniere && s.aTrancher && enAttente.has(s.id)} allerA={allerA} />)}
          {breves.length > 0 && (
            <section className="carte">
              <h3>En bref</h3>
              <ul className="presse-breves">
                {breves.map((b, i) => <li key={i}><span aria-hidden="true">{RUBRIQUES_PRESSE[b.rubrique]?.icone}</span> {b.texte}</li>)}
              </ul>
            </section>
          )}
        </div>
        <aside className="pile presse-cote">
          {(filtre === 'toutes' || filtre === 'sondages') && <Sondage s={ed.sondage} periode={nomPeriode(partie)} />}
          <section className="carte">
            <h3>Les titres et leur ligne</h3>
            <ul className="presse-medias">
              {r.medias.map((m) => (
                <li key={m.id}>
                  <div><strong>{m.nom}</strong> <span className="tres-petit muet">{m.support}</span></div>
                  <p className="tres-petit muet">{m.ligne}</p>
                  <Attitude valeur={m.attitude} />
                </li>
              ))}
            </ul>
            <p className="tres-petit muet">L'attitude de chaque titre évolue avec ce qu'il pense de vos décisions, puis revient lentement vers sa ligne habituelle.</p>
          </section>
          {r.unes.length > 1 && (
            <section className="carte">
              <h3>Les Unes du mandat</h3>
              <ol className="presse-unes" reversed>
                {r.unes.slice(-12).reverse().map((u) => <li key={u.tour}><span className="tres-petit muet">{u.tour === 0 ? 'Départ' : u.trimestre}</span> {u.titre}</li>)}
              </ol>
            </section>
          )}
        </aside>
      </div>

      <details className="carte presse-comprendre">
        <summary><strong>Comprendre les médias</strong></summary>
        <ul className="petit">
          <li><strong>Faits et commentaires.</strong> « Le commentaire est libre, mais les faits sont sacrés » : la formule est de C. P. Scott, directeur du <em>Manchester Guardian</em> (1921). Ici, tous les titres partent des mêmes faits ; ils diffèrent par ce qu'ils en pensent.</li>
          <li><strong>Le cadrage.</strong> Choisir l'angle d'un fait (le déficit qui baisse : « le cap est tenu » ou « l'austérité ») oriente sa lecture sans le modifier (Goffman, 1974 ; Entman, 1993).</li>
          <li><strong>La mise à l'agenda.</strong> « La presse ne réussit peut-être pas souvent à dire aux gens quoi penser, mais elle réussit étonnamment bien à leur dire à quoi penser » (Bernard Cohen, 1963). McCombs et Shaw l'ont mesuré lors de la présidentielle américaine de 1968 (article publié en 1972).</li>
          <li><strong>Les sondages.</strong> Marge d'erreur à 95 % ≈ 1,96 × √(p(1−p)/n) : ± 3,1 points pour 1 000 personnes à 50 %, ± 2,5 points à 20 %. {REGLES_MEDIAS[partie.pays]?.sondages ?? REGLES_MEDIAS.france.sondages}</li>
          <li><strong>Le pluralisme.</strong> {REGLES_MEDIAS[partie.pays]?.pluralisme ?? REGLES_MEDIAS.france.pluralisme}</li>
        </ul>
      </details>
    </div>
  );
}
