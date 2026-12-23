import React from 'react';
import GraphiqueLignes from '../composants/GraphiqueLignes.jsx';
import Info from '../composants/Info.jsx';
import { nombreDecisionsCommerce } from '../../engine/index.js';
import { dureeTrimestres } from '../../engine/calendrier.js';
import { nombre, md, pct, signe, classeVariation } from '../format.js';

const soldeMd = (x, d = 1) => signe(x, d, ' Md€');
const part = (x, d = 0) => pct(x * 100, d);
const NIVEAUX = { critique: { nom: 'critique', classe: 'critique' }, eleve: { nom: 'élevée', classe: 'grave' }, moyen: { nom: 'moyenne', classe: '' } };

/** Barre divergente : excédent à droite (bleu), déficit à gauche (rouge), autour d'un axe central. */
function BarreSolde({ valeur, max }) {
  const largeur = Math.min(50, (Math.abs(valeur) / Math.max(1e-9, max)) * 50);
  return (
    <div className="barre-solde" title={soldeMd(valeur)} aria-hidden="true">
      {largeur > 0.2 && <span className={valeur >= 0 ? 'pos' : 'neg'} style={{ width: `${largeur}%` }} />}
    </div>
  );
}

function Variation({ x }) {
  if (Math.abs(x) < 0.05) return <span className="muet">=</span>;
  return <span className={classeVariation(x)}>{soldeMd(x)}</span>;
}

/** Solde : montant, barre divergente et évolution depuis le départ. */
function CelluleSolde({ valeur, depart, max }) {
  return (
    <td className="cellule-solde">
      <div className="ligne espace tres-petit">
        <span className={`chiffres ${classeVariation(valeur)}`}>{soldeMd(valeur)}</span>
        {depart !== undefined && Math.abs(valeur - depart) >= 0.05 && <span className={`chiffres ${classeVariation(valeur - depart, true, 1)}`} title="Depuis le départ">{signe(valeur - depart, 1)}</span>}
      </div>
      <BarreSolde valeur={valeur} max={max} />
    </td>
  );
}

/** Échanges par secteur (biens), avec la facture énergétique en dernière ligne. */
export function TableauSecteurs({ r }) {
  const d = r.detail;
  const lignes = [...d.secteurs].sort((a, b) => (a.id === 'autres') - (b.id === 'autres') || b.solde - a.solde);
  const max = Math.max(r.energie, ...lignes.map((s) => Math.abs(s.solde)));
  const fp = d.energie?.petrole;
  const fg = d.energie?.gaz;
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Échanges par secteur <Info texte="Flux annuels au rythme du dernier trimestre, en Md€. Sous le solde, à droite : son évolution depuis le départ. Les secteurs marqués d'un astérisque n'ont pas de solde publié tel quel : le jeu les a répartis pour retomber sur les totaux de 2025 (Douanes)." /></h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance tableau-commerce">
          <thead>
            <tr><th>Secteur</th><th className="nombre">Export.</th><th className="nombre">Import.</th><th>Solde</th><th>Premier client · fournisseur</th><th className="nombre">Chine <Info texte="Part de la Chine dans les importations du secteur." /></th></tr>
          </thead>
          <tbody>
            {lignes.map((s) => (
              <tr key={s.id}>
                <td className="nom-secteur"><span aria-hidden="true">{s.icone}</span> {s.court}{!s.sourcé && <span className="muet" title="Estimation du jeu">*</span>}
                  {s.chocs.length > 0 && <div className="tres-petit">{s.chocs.map((c, i) => <span key={i} className={c.valeur * (c.flux === 'x' ? 1 : -1) >= 0 ? 'positif' : 'negatif'}>{i > 0 && ' · '}{c.source}</span>)}</div>}
                </td>
                <td className="nombre chiffres">{nombre(s.x, 1)}</td>
                <td className="nombre chiffres">{nombre(s.m, 1)}</td>
                <CelluleSolde valeur={s.solde} depart={s.solde0} max={max} />
                <td className="tres-petit">
                  <div><span aria-label="Premier client">→</span> {s.client.nom} <span className="muet">{part(s.client.part)}</span></div>
                  <div><span aria-label="Premier fournisseur">←</span> {s.fournisseur.nom} <span className="muet">{part(s.fournisseur.part)}</span></div>
                </td>
                <td className="nombre chiffres">{part(s.partChine)}</td>
              </tr>
            ))}
            {Math.abs(d.matieres) >= 0.05 && (
              <tr>
                <td className="nom-secteur"><span aria-hidden="true">⛏️</span> Uranium et métaux <Info texte="Écart avec le départ des achats d'uranium et de métaux critiques (cuivre, lithium, nickel, cobalt, terres rares) : hausse ou baisse des prix mondiaux, constitution ou utilisation des stocks stratégiques (onglet Ressources)." /></td>
                <td className="nombre chiffres muet">—</td>
                <td className="nombre chiffres">{signe(d.matieres, 1)}</td>
                <CelluleSolde valeur={-d.matieres} max={max} />
                <td className="tres-petit muet">onglet Ressources</td>
                <td className="nombre chiffres muet">—</td>
              </tr>
            )}
            <tr>
              <td className="nom-secteur"><span aria-hidden="true">🛢️</span> Énergie</td>
              <td className="nombre chiffres muet">—</td>
              <td className="nombre chiffres">{nombre(r.energie, 1)}</td>
              <CelluleSolde valeur={-r.energie} max={max} />
              <td className="tres-petit">
                {fp && <div><span aria-label="Premier fournisseur">←</span> pétrole : {fp.nom} <span className="muet">{part(fp.part)}</span></div>}
                {fg && <div><span aria-label="Premier fournisseur">←</span> gaz : {fg.nom} <span className="muet">{part(fg.part)}</span></div>}
              </td>
              <td className="nombre chiffres muet">—</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="tres-petit muet" style={{ margin: 0 }}>
        Barres : <span className="legende-carre pos" aria-hidden="true" /> excédent, <span className="legende-carre neg" aria-hidden="true" /> déficit (même échelle pour tous les secteurs). → premier client, ← premier fournisseur. * Estimation du jeu.
        La composition des échanges évolue lentement (l'aéronautique, la défense et la pharmacie gagnent du poids, les vins et l'automobile en perdent) : hypothèse de jeu, sans effet sur les totaux.
      </p>
      <details>
        <summary className="petit"><strong>Comprendre chaque secteur</strong></summary>
        <ul className="tres-petit" style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
          {d.secteurs.map((s) => (
            <li key={s.id}><strong>{s.nom}</strong> : {s.texte}{s.sources.length > 0 && <> ({s.sources.map((x, i) => <span key={x.url}>{i > 0 && ', '}<a href={x.url} target="_blank" rel="noopener noreferrer">source</a></span>)})</>}</li>
          ))}
          <li><strong>Énergie</strong> : facture nette de pétrole, de gaz et d'électricité ; fournisseurs et stratégies d'achat dans l'onglet Ressources.</li>
        </ul>
      </details>
    </div>
  );
}

/** Principaux partenaires commerciaux. */
export function TableauPartenaires({ r }) {
  const d = r.detail;
  const max = Math.max(...d.partenaires.map((p) => Math.abs(p.solde)));
  const ligne = (p) => (
    <tr key={p.id}>
      <td className="nom-secteur"><span aria-hidden="true">{p.drapeau}</span> {p.court}{!p.sourcé && <span className="muet" title="Estimation du jeu">*</span>}
        {(p.prioritaire || p.conflit) && <div>{p.prioritaire && <span className="etiquette bonne">prioritaire</span>}{p.conflit && <span className="etiquette critique">guerre commerciale</span>}</div>}
        {p.chocs.length > 0 && <div className="tres-petit">{p.chocs.map((c, i) => <span key={i} className={c.valeur * (c.flux === 'x' ? 1 : -1) >= 0 ? 'positif' : 'negatif'}>{i > 0 && ' · '}{c.source}</span>)}</div>}
      </td>
      <td className="nombre chiffres">{nombre(p.x, 1)}</td>
      <td className="nombre chiffres">{nombre(p.m, 1)}</td>
      <td className="nombre chiffres">{p.energie > 0.05 ? nombre(p.energie, 1) : <span className="muet">—</span>}</td>
      <CelluleSolde valeur={p.solde} depart={p.solde0} max={max} />
      <td className="nombre chiffres">{p.relation === null ? <span className="muet">—</span> : <span className={classeVariation(p.relation, true, 0)}>{signe(p.relation, 0)}</span>}</td>
    </tr>
  );
  const total = (nom, t) => (
    <tr className="ligne-total">
      <td><strong>{nom}</strong></td>
      <td className="nombre chiffres"><strong>{nombre(t.x, 0)}</strong></td>
      <td className="nombre chiffres"><strong>{nombre(t.m, 0)}</strong></td>
      <td className="nombre chiffres"><strong>{t.energie > 0.05 ? nombre(t.energie, 0) : '—'}</strong></td>
      <td className={`chiffres tres-petit ${classeVariation(t.solde)}`}><strong>{soldeMd(t.solde)}</strong></td>
      <td />
    </tr>
  );
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Principaux partenaires <Info texte="Flux annuels au rythme du dernier trimestre (Md€). Importations : hors énergie ; le pétrole et le gaz sont rattachés aux pays qui les vendent (onglet Ressources). Sous le solde, à droite : son évolution depuis le départ. Relation : de −100 à +100 (onglet International)." /></h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance tableau-commerce">
          <thead>
            <tr><th>Partenaire</th><th className="nombre">Export.</th><th className="nombre">Import.</th><th className="nombre">Énergie</th><th>Solde</th><th className="nombre">Relation</th></tr>
          </thead>
          <tbody>
            {d.partenaires.filter((p) => p.ue).map(ligne)}
            {total('Union européenne', d.ue)}
            {d.partenaires.filter((p) => !p.ue).map(ligne)}
            {total('Hors Union', d.horsUE)}
          </tbody>
        </table>
      </div>
      <p className="tres-petit muet" style={{ margin: 0 }}>
        * Estimation du jeu, calée sur les totaux de 2025 ; soldes publiés : Chine, Allemagne, Royaume-Uni, États-Unis (Douanes, Trésor).
        Avec la Chine, le déficit vient surtout de l'électronique, des machines, du textile et, de plus en plus, des voitures électriques.
      </p>
      <details>
        <summary className="petit"><strong>Comprendre chaque partenaire</strong></summary>
        <ul className="tres-petit" style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
          {d.partenaires.filter((p) => p.note).map((p) => <li key={p.id}><strong>{p.nom}</strong> : {p.note}</li>)}
        </ul>
      </details>
    </div>
  );
}

/** Dépendances stratégiques : produits dont un seul fournisseur domine. */
export function Dependances({ r, allerA }) {
  const d = r.detail;
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Dépendances stratégiques <Info texte="Produits indispensables dont un fournisseur concentre une grande part des achats : une crise, un embargo ou un quota chez lui se répercute directement sur l'économie française." /></h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance">
          <thead><tr><th>Produit</th><th>Usage</th><th>Fournisseur principal</th><th>Part</th><th>Vulnérabilité</th></tr></thead>
          <tbody>
            {d.dependances.map((x) => {
              const n = NIVEAUX[x.niveau] ?? NIVEAUX.moyen;
              return (
                <tr key={x.id}>
                  <td>{x.nom} <Info texte={x.source} /></td>
                  <td className="tres-petit muet">{x.usage}</td>
                  <td className="tres-petit">{x.fournisseur ?? '—'}</td>
                  <td style={{ minWidth: '7rem' }}>
                    {x.part !== null && x.part !== undefined ? (
                      <>
                        <div className="tres-petit chiffres">{x.partTexte ?? part(x.part)}{x.calcule && <span className="muet" title="Calcul du jeu">*</span>}</div>
                        <div className="jauge" aria-hidden="true"><div style={{ width: `${Math.min(100, x.part * 100)}%` }} /></div>
                      </>
                    ) : <span className="muet">—</span>}
                  </td>
                  <td><span className={`etiquette ${n.classe}`}>{n.nom}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="tres-petit muet" style={{ margin: 0 }}>
        * Calcul du jeu : part du premier fournisseur dans les achats de la France (énergie : onglet Ressources), ou part de la Chine et de l'Asie dans les importations du secteur.
        Repère européen : la Commission a recensé {d.repereUE.produits} produits pour lesquels l'Union dépend fortement de l'extérieur, soit {part(d.repereUE.partImportations)} de la valeur de ses importations ; la Chine en fournit environ {part(d.repereUE.partChine)} en valeur.
        Pour réduire ces dépendances : stocks et contrats (onglet Ressources), production rapatriée (réformes industrielles), diversification des fournisseurs.{' '}
        {allerA && <button type="button" className="lien tres-petit" onClick={() => allerA('ressources')}>Aller aux ressources</button>}
      </p>
    </div>
  );
}

/** Prix et volumes échangés (indices, base 100 au départ). */
export function PrixVolumes({ r }) {
  const h = r.detail.historique;
  const dernier = h.at(-1);
  return (
    <div className="carte pile">
      <GraphiqueLignes titre="Prix et volumes échangés" unite="indice, 100 = fin 2026" decimales={1} periode="Trimestre" etiquettes={h.map((x) => x.libelle)}
        reference={{ valeur: 100, libelle: 'départ' }}
        series={[
          { id: 'vx', nom: 'Volume des exportations', valeurs: h.map((x) => x.vx) },
          { id: 'vm', nom: 'Volume des importations', valeurs: h.map((x) => x.vm) },
          { id: 'px', nom: 'Prix des produits échangés', valeurs: h.map((x) => x.px) },
          { id: 'pe', nom: 'Prix de l\'énergie importée', valeurs: h.map((x) => x.pe) },
        ]} />
      {dernier && (
        <p className="tres-petit muet" style={{ margin: 0 }}>
          Termes de l'échange : <strong className={classeVariation(dernier.tdc - 100)}>{nombre(dernier.tdc, 1)}</strong> (au-dessus de 100, un même volume d'exportations paie davantage d'importations qu'au départ ; la baisse des prix de l'énergie les améliore).
          Les prix suivent ceux de l'économie française ; la défense commerciale renchérit les importations visées.
        </p>
      )}
    </div>
  );
}

/** Ce que le commerce extérieur change dans l'économie (croissance, industrie, emploi, finances publiques). */
export function EffetsCommerce({ r, allerPolitique }) {
  const ef = r.detail.effets;
  if (!ef) {
    return (
      <div className="carte pile">
        <h3 style={{ margin: 0 }}>Effets du commerce sur l'économie</h3>
        <p className="petit muet" style={{ margin: 0 }}>Ils s'afficheront après le premier tour : contrats, crises commerciales, politique commerciale et compétitivité-prix y pèseront sur la croissance, l'industrie, l'emploi et le budget.</p>
      </div>
    );
  }
  const budget = ef.budget.recettes - Object.values(ef.budget.depenses).reduce((s, v) => s + v, 0);
  const gainComp = (1 - ef.competitivite) * 100;
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Effets du commerce sur l'économie <Info texte="Ce que les chocs propres au commerce (contrats, ripostes, crises), votre politique commerciale et la compétitivité-prix ajoutent aux exportations nettes, et leurs conséquences. Les crises dont l'effet sur la croissance est déjà compté ailleurs (guerre au Moyen-Orient, mer Rouge, guerre commerciale) ne déplacent que la comptabilité des échanges." /></h3>
      <div className="grille-tuiles">
        <div className="tuile">
          <span className="libelle">Exportations nettes en plus <Info texte="Exportations gagnées moins importations supplémentaires, par rapport à une évolution sans ces chocs ni politique commerciale (Md€ par an)." /></span>
          <span className={`valeur chiffres ${classeVariation(ef.gainNet)}`}>{soldeMd(ef.gainNet)}</span>
          <span className="variation muet">dont compétitivité-prix {soldeMd(ef.effetCompetitivite)}</span>
        </div>
        <div className="tuile">
          <span className="libelle">Croissance <Info texte="Effet sur le niveau du PIB si ce gain se maintient : chaque milliard d'exportations nettes en plus relève l'activité d'environ 0,7 milliard (une partie des exportations est faite de composants importés). L'impulsion passe au trimestre suivant." /></span>
          <span className={`valeur chiffres ${classeVariation(ef.effetPIB, true, 2)}`}>{signe(ef.effetPIB, 2, ' pt')}</span>
          <span className="variation muet">de PIB à terme</span>
        </div>
        <div className="tuile">
          <span className="libelle">Industrie <Info texte="Valeur ajoutée industrielle : environ 30 centimes par euro d'exportations nettes de produits manufacturés en plus (hypothèse de jeu). Compté dans la part de l'industrie (onglet Souveraineté)." /></span>
          <span className={`valeur chiffres ${classeVariation(ef.gainIndustrie, true, 2)}`}>{signe(ef.gainIndustrie, 2, ' pt')}</span>
          <span className="variation muet">de PIB</span>
        </div>
        <div className="tuile">
          <span className="libelle">Emplois <Info texte="Environ un emploi pour 400 000 € d'exportations nettes en plus (ordre de grandeur). Le chômage suit l'activité dans le moteur macroéconomique." /></span>
          <span className={`valeur chiffres ${classeVariation(ef.emplois, true, 0)}`}>{signe(ef.emplois, 0)}</span>
          <span className="variation muet">environ</span>
        </div>
        <div className="tuile">
          <span className="libelle">Budget de l'État <Info texte="Droits de douane perçus (la France en garde 25 % au titre des frais de perception ; le reste va au budget européen et allège d'autant sa contribution), moins le coût de la diplomatie économique et de l'application des mesures. Les recettes fiscales suivent aussi la croissance." /></span>
          <span className={`valeur chiffres ${classeVariation(budget)}`}>{soldeMd(budget, 2)}</span>
          <span className="variation muet">par an, au tour suivant</span>
        </div>
        <div className="tuile">
          <span className="libelle">Compétitivité-prix <Info texte="Écart cumulé entre l'inflation sous-jacente française et celle de la zone euro depuis le départ. Des prix qui montent moins vite qu'ailleurs rendent les produits français plus attractifs (élasticités de −0,6 pour les exportations, +0,4 pour les importations, hypothèses de jeu)." /></span>
          <span className={`valeur chiffres ${classeVariation(gainComp, true, 1)}`}>{signe(gainComp, 1, ' %')}</span>
          <span className="variation muet">{gainComp >= 0 ? 'prix relatifs plus bas' : 'prix relatifs plus élevés'} que la zone euro</span>
        </div>
      </div>
      {Math.abs(ef.gainNet - ef.effetCompetitivite) < 0.3 && (
        <p className="tres-petit muet" style={{ margin: 0 }}>
          Aucune décision commerciale n'agit encore.{' '}
          {allerPolitique && <button type="button" className="lien tres-petit" onClick={allerPolitique}>Définir une politique commerciale</button>}
        </p>
      )}
    </div>
  );
}

/** Chocs en cours sur les échanges. */
export function ChocsEnCours({ r }) {
  const c = r.detail.chocs;
  if (!c.length) return null;
  return (
    <div className="carte pile">
      <h3 style={{ margin: 0 }}>Ce qui bouge en ce moment</h3>
      <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
        {c.map((x, i) => {
          const favorable = x.valeur * (x.flux === 'x' ? 1 : -1) >= 0;
          return (
            <li key={i}>
              <strong>{x.source}</strong> : {x.flux === 'x' ? 'exportations' : 'importations'} {x.secteurNom ? `(${x.secteurNom.toLowerCase()})` : ''} {x.partenaireNom ? `${x.flux === 'x' ? 'vers' : 'depuis'} ${x.partenaireNom}` : 'tous pays'}{' '}
              <span className={`chiffres ${favorable ? 'positif' : 'negatif'}`}>{signe(x.valeur * 100, 0, ' %')}</span>
              <span className="muet"> · encore {dureeTrimestres(x.restants)}{x.macro ? '' : ' · effet sur la croissance déjà compté par la crise'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Politique commerciale : défense commerciale européenne et diplomatie économique (décisions du tour). */
export function PolitiqueCommerciale({ r, decisions, majDecisions }) {
  const pol = r.detail.politique;
  const dec = decisions.commerce ?? {};
  const voulu = dec.defense ?? pol.defense;
  const marches = dec.marches ?? pol.marches;
  const P = pol.parametresMarches;
  const maj = (cle, valeur, actuel) => majDecisions((x) => {
    const c = { ...(x.commerce ?? {}) };
    const egal = Array.isArray(valeur) ? [...valeur].sort().join() === [...actuel].sort().join() : valeur === actuel;
    if (egal) delete c[cle]; else c[cle] = valeur;
    return { commerce: Object.keys(c).length ? c : null };
  });
  const basculer = (id) => {
    const liste = marches.includes(id) ? marches.filter((x) => x !== id) : [...marches, id];
    if (liste.length > P.nombreMax) return;
    maj('marches', liste, pol.marches);
  };
  const nb = nombreDecisionsCommerce(decisions.commerce);
  const enVigueur = pol.apercu[pol.defense];
  return (
    <div className="pile">
      <div className="carte pile">
        <h3 style={{ margin: 0 }}>Politique commerciale {nb > 0 && <span className="etiquette">{nb} décision{nb > 1 ? 's' : ''} en préparation</span>}</h3>
        <p className="petit muet" style={{ margin: 0 }}>
          Les droits de douane et la défense commerciale relèvent de l'Union européenne : la France peut pousser une ligne, mais il faut que la Commission et une majorité d'États membres suivent.
          En vigueur : <strong>{enVigueur.nom.toLowerCase()}</strong>{pol.montee > 0 && pol.montee < 1 ? ` (montée en charge : ${part(pol.montee)})` : ''}.
          {pol.refus && <span className="negatif"> Votre demande ({pol.refus.nom.toLowerCase()}, {pol.refus.quand}) a été refusée par les États membres : vous pouvez la présenter de nouveau.</span>}
        </p>
        <fieldset className="pile choix-energie">
          <legend><strong>Défense commerciale face aux surcapacités chinoises</strong></legend>
          {Object.values(pol.apercu).map((a) => (
            <label key={a.id} className="option-case">
              <input type="radio" name="defense-commerciale" checked={voulu === a.id} onChange={() => maj('defense', a.id, pol.defense)} />
              <span>
                <strong>{a.nom}</strong>{pol.defense === a.id && <span className="etiquette">en vigueur</span>}
                <br /><span className="tres-petit muet">{a.texte}</span>
                {a.id !== 'souple' && (
                  <>
                    <br /><span className="tres-petit">
                      À plein effet (en un an) : {md(a.evites, 1)} d'importations chinoises en moins par an, dont {md(a.produitEnFrance, 1)} produits en France (environ {nombre(a.emplois, 0)} emplois) ;
                      produits visés {signe(a.prix, 1, ' %')} plus chers ; budget {soldeMd(a.solde, 1)} par an ;
                      risque de représailles chinoises (vins, cognac, porc, produits laitiers) : {part(a.riposte)} par trimestre.
                    </span>
                    {pol.defense !== a.id && <><br /><span className="tres-petit">Chance que l'Union suive : <strong>{part(a.chance)}</strong> (selon vos relations avec l'Union et l'Allemagne).</span></>}
                  </>
                )}
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className="pile choix-energie">
          <legend><strong>Diplomatie économique : marchés prioritaires ({P.nombreMax} au plus)</strong></legend>
          <p className="tres-petit muet" style={{ margin: 0 }}>
            Visites officielles, Business France, garanties publiques à l'export, accords sectoriels : environ {signe(P.gain * 100, 0, ' %')} d'exportations vers chaque marché choisi, atteints en un an,
            pour {md(P.cout, 2)} par an et par marché ; la relation progresse de {P.relation} points.
          </p>
          <div className="puces" role="group" aria-label="Marchés prioritaires">
            {pol.marchesPossibles.map((m) => {
              const actif = marches.includes(m.id);
              const plein = !actif && marches.length >= P.nombreMax;
              return (
                <button key={m.id} type="button" className={`puce ${actif ? 'active' : ''}`} aria-pressed={actif} disabled={plein} onClick={() => basculer(m.id)}
                  title={plein ? `${P.nombreMax} marchés au plus : retirez-en un d'abord` : undefined}>
                  <span aria-hidden="true">{m.drapeau}</span> {m.nom}{m.montee > 0 && m.montee < 1 ? ` · ${part(m.montee)}` : ''}
                </button>
              );
            })}
          </div>
        </fieldset>
        <p className="tres-petit muet" style={{ margin: 0 }}>Les décisions s'appliquent au tour suivant. Hypothèses de jeu : parts d'importations évitées, report sur d'autres fournisseurs, effets sur les prix et risques de représailles.</p>
      </div>
    </div>
  );
}

/** Sources des données du commerce extérieur. */
export function SourcesCommerce({ r }) {
  return (
    <details className="carte">
      <summary className="petit"><strong>Sources des données</strong></summary>
      <ul className="tres-petit" style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem' }}>
        {r.detail.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.titre}</a></li>)}
      </ul>
    </details>
  );
}
