import React, { useState } from 'react';
import { lirePreference, ecrirePreference } from '../sauvegarde.js';
import Tuile from '../composants/Tuile.jsx';
import GraphiqueLignes from '../composants/GraphiqueLignes.jsx';
import { nombre, pct, md, signe, classeVariation } from '../format.js';
import { GROUPES } from '../../model/ministeres.js';
import Conseiller from '../composants/Conseiller.jsx';
import ImpactReformes from '../composants/ImpactReformes.jsx';
import { ALaUne } from '../composants/Presse.jsx';
import { ApercuTerritoires } from './Territoires.jsx';
import SoliditePouvoir from '../composants/SoliditePouvoir.jsx';
import Bureau from '../composants/Bureau.jsx';
import FeuilleDeRoute from '../composants/FeuilleDeRoute.jsx';
import NoteSouveraine from '../composants/NoteSouveraine.jsx';
import { chiffresParlants, resumeElectricite, partiPresident } from '../../engine/index.js';
import { motDuCabinet } from '../bureau.js';
import { invitationSignature } from '../feuille.js';
import { nomAllies } from '../../engine/coalition.js';

/** Explications pédagogiques des indicateurs. */
export const EXPLICATIONS = {
  pib: 'Produit intérieur brut : la richesse produite en un an, en euros courants. C\'est le dénominateur de tous les ratios (dette, déficit).',
  croissance: 'Évolution du PIB en volume (hors inflation) sur un an. Elle dépend de la demande (dont la politique budgétaire), de l\'énergie, des taux d\'intérêt et de la croissance potentielle.',
  inflation: 'Hausse des prix à la consommation sur un an. Le choc énergétique de 2026 l\'a fait monter ; la BCE relève ses taux pour la contenir.',
  chomage: 'Part de la population active sans emploi. Il baisse quand la croissance dépasse son potentiel (loi d\'Okun).',
  dette: 'Dette publique au sens de Maastricht, en % du PIB. Elle augmente chaque année du déficit. Pour la stabiliser, il faut un solde hors intérêts au moins égal à (taux d\'intérêt − croissance) × dette.',
  deficit: 'Dépenses publiques moins recettes, en % du PIB. Les règles européennes visent moins de 3 %.',
  interets: 'Intérêts versés sur la dette. Ils montent progressivement : chaque année, la dette ancienne, émise à bas taux, est refinancée aux taux actuels.',
  taux: 'Taux auquel l\'État emprunte à 10 ans. Il dépend du taux de la BCE et de la prime de risque exigée par les marchés (dette, déficit, instabilité politique, crédibilité).',
  spread: 'Écart avec le taux allemand, en points de base (100 pb = 1 point). Au-delà de 300 pb pendant six mois, c\'est la crise de la dette.',
  popularite: 'Popularité du gouvernement, moyenne des groupes sociaux pondérée par leur poids électoral.',
  soutien: 'Rapport de force au Parlement : qui soutient, qui pourrait vous renverser.',
  cohesion: 'Indice de 0 à 100 : baisse avec le risque de mouvement social, le chômage et les écarts de pouvoir d\'achat entre ménages.',
  emissions: 'Émissions de gaz à effet de serre, en millions de tonnes équivalent CO2 par an.',
  innovation: 'Dépense de recherche et développement, en % du PIB. Ses effets sur la croissance potentielle prennent 2 à 5 ans.',
  influence: 'Influence internationale, de 0 à 100 : défense, diplomatie, aide au développement, crédibilité et initiatives réussies.',
  commerce: 'Exportations moins importations de biens, au rythme du dernier trimestre (ramené à un an). Déficitaire depuis le début des années 2000 : −69,2 Md€ en 2025 (Douanes). Détail année après année : rubrique Économie, onglet « Commerce extérieur ».',
};

/** Chiffres affichés selon la famille choisie : l'essentiel d'abord, tout le reste à un geste. */
const FAMILLES_TUILES = {
  essentiel: { nom: 'L\'essentiel', tuiles: ['croissance', 'chomage', 'inflation', 'deficit', 'dette', 'popularite', 'taux', 'commerce'] },
  economie: { nom: 'Économie', tuiles: ['pib', 'croissance', 'inflation', 'chomage', 'recherche', 'bourse'] },
  finances: { nom: 'Finances', tuiles: ['dette', 'deficit', 'interets', 'taux', 'commerce', 'fonds'] },
  societe: { nom: 'Société', tuiles: ['popularite', 'soutien', 'cohesion'] },
  monde: { nom: 'Monde et climat', tuiles: ['influence', 'souverainete', 'emissions', 'electricite'] },
  tout: { nom: 'Tout', tuiles: ['pib', 'croissance', 'inflation', 'chomage', 'recherche', 'bourse', 'dette', 'deficit', 'interets', 'taux', 'commerce', 'fonds', 'popularite', 'soutien', 'cohesion', 'influence', 'souverainete', 'emissions', 'electricite'] },
};

export default function TableauDeBord({ partie, decisions, apercu, prevision, allerA, conseils, editionLue, onValider, suivi = null, onSigner, onDechirer, onRenoncer }) {
  const [famille, setFamille] = useState(() => (lirePreference('cdg:chiffres') in FAMILLES_TUILES ? lirePreference('cdg:chiffres') : 'essentiel'));
  const choisirFamille = (id) => { setFamille(id); ecrirePreference('cdg:chiffres', id); };
  const h = partie.historique;
  const fonds = partie.reformes.actives.find((x) => x.id === 'fonds_souverain')?.pilotage;
  const derniereAnneeCommerce = partie.commerce?.historique?.[partie.commerce.historique.length - 1];
  const prec = h.length >= 2 ? h[h.length - 2] : h[0];
  const der = h[h.length - 1];
  const m = partie.macro, f = partie.finances, s = partie.social, pol = partie.politique;
  const etiquettes = h.map((x) => x.trimestre);
  const serie = (cle) => h.map((x) => x[cle]);
  const fr = partie.pays === 'france';
  const us = partie.pays === 'etatsUnis';
  const parti = us ? partiPresident(partie) : null;
  const siegesParti = us ? pol.groupes.filter((g) => parti.groupesMajorite.includes(g.id)).reduce((t, g) => t + g.sieges, 0) : 0;
  const soutienValeur = fr
    ? `${pol.siegesCenseurs ?? '—'} / ${pol.majorite}`
    : us ? `${siegesParti} / 435` : `${nombre(pol.coalition.satisfaction, 0)}/100`;
  const soutienLibelle = fr ? 'Censeurs potentiels' : us ? `${parti.court} à la Chambre` : `Satisfaction ${nomAllies(partie, 'du')}`;
  const banque = partie.statique.banqueCentrale === 'fed' ? 'Fed' : 'BCE';
  // Chiffres parlants : chaque grand indicateur ramené à une échelle humaine
  const parlant = chiffresParlants(partie);
  const elec = resumeElectricite(partie);

  const alertes = [];
  if (f.spread > 200) alertes.push({ cle: 'marches', niveau: f.spread > 260 ? 'critique' : '', texte: `Les marchés s'inquiètent : écart de taux de ${Math.round(f.spread)} pb (crise au-delà de 300 pb).` });
  if (s.mobilisation) alertes.push({ niveau: 'critique', texte: `Mouvement social en cours (${GROUPES[s.mobilisation.groupe]?.nom}).` });
  if (fr && (pol.siegesCenseurs ?? 0) >= pol.majorite - 15) alertes.push({ niveau: 'critique', texte: `Censure imminente : ${pol.siegesCenseurs} députés hostiles pour ${pol.majorite} nécessaires.` });
  if (pol.coalition && pol.coalition.satisfaction < 30) alertes.push({ niveau: 'critique', texte: `La coalition vacille : satisfaction ${nomAllies(partie, 'du')} à ${nombre(pol.coalition.satisfaction, 0)}/100.` });
  for (const [id, g] of Object.entries(s.groupes)) if (g.risque > 45) alertes.push({ niveau: '', texte: `Risque de mobilisation élevé chez les ${GROUPES[id].nom.toLowerCase()} (${nombre(g.risque, 0)}/100).` });
  // Les dossiers à trancher et le sujet du dialogue sont déjà sur le bureau : le cabinet parle du reste
  const { sujet } = motDuCabinet(partie, { decisions, conseils, prevision, promettre: invitationSignature(partie) });
  const conseilsAffiches = conseils?.filter((c) => !['evenements', 'rendezvous'].includes(c.cle) && c.titre !== sujet);
  // Une alerte déjà portée par le conseiller (même sujet) n'est pas répétée
  const alertesAffichees = alertes.filter((a) => !a.cle || !conseils?.some((c) => c.cle === a.cle));

  const monde = partie.monde;
  const conflit = { actif: 'conflit en cours', escalade: 'escalade', desescalade: 'désescalade', apaise: 'apaisement' }[monde.conflit];

  // Rien à comparer tant qu'aucun tour n'a été joué
  const depuis = (texte) => (h.length >= 2 ? texte : undefined);
  const tuiles = {
    pib: <Tuile libelle="PIB" nombre={m.pibNominal} format={(v) => md(v, 0)} favorableSiHausse info={EXPLICATIONS.pib} serie={serie('pib')} concret={parlant.pib} />,
    croissance: <Tuile libelle="Croissance (1 an)" nombre={m.croissanceAnnuelle} format={(v) => pct(v)} favorableSiHausse variation={depuis(`${signe(m.croissanceTrimestrielle, 2)} % au dernier trimestre`)} classe={classeVariation(m.croissanceTrimestrielle, true, 2)} info={EXPLICATIONS.croissance} serie={serie('croissanceA')} concret={parlant.croissance} />,
    inflation: <Tuile libelle="Inflation" nombre={m.inflation} format={(v) => pct(v)} favorableSiHausse={false} variation={depuis(`${signe(der.inflation - prec.inflation)} pt`)} classe={classeVariation(der.inflation - prec.inflation, false, 1)} info={EXPLICATIONS.inflation} serie={serie('inflation')} concret={parlant.inflation} />,
    chomage: <Tuile libelle="Chômage" nombre={m.chomage} format={(v) => pct(v)} favorableSiHausse={false} variation={depuis(`${signe(der.chomage - prec.chomage)} pt`)} classe={classeVariation(der.chomage - prec.chomage, false, 1)} info={EXPLICATIONS.chomage} serie={serie('chomage')} concret={parlant.chomage} />,
    recherche: <Tuile libelle="Effort de R&D" valeur={`${nombre(partie.recherche?.effortPctPIB, 2)} %`} info={EXPLICATIONS.innovation} />,
    bourse: partie.entreprises && <Tuile libelle={`Bourse (${partie.entreprises.indice.nom})`} nombre={partie.entreprises.indice.valeur} format={(v) => nombre(v, partie.entreprises.indice.base100 ? 1 : 0)} favorableSiHausse variation={`climat des affaires ${nombre(partie.entreprises.climatAffaires, 0)}`} info="Indice boursier (base 100 au départ quand le niveau réel n'a pas été collecté) et climat des affaires (100 = moyenne de long terme). Détails dans l'onglet Entreprises." serie={partie.entreprises.historique.map((x) => x.indice)} />,
    dette: <Tuile libelle={us ? 'Dette fédérale (détenue par le public)' : 'Dette publique'} nombre={f.detteRatio} format={(v) => `${nombre(v)} %`} favorableSiHausse={false} variation={md(f.dette, 0)} info={EXPLICATIONS.dette} serie={serie('dette')} alerte={f.detteRatio > 130} concret={parlant.dette} />,
    deficit: <Tuile libelle={us ? 'Déficit fédéral' : 'Déficit public'} nombre={f.deficitRatio} format={(v) => `${nombre(v)} %`} favorableSiHausse={false} variation={`${md(f.deficit, 0)} par an`} info={EXPLICATIONS.deficit} serie={serie('deficit')} concret={parlant.deficit} />,
    interets: <Tuile libelle="Charge d'intérêts" nombre={f.interets} format={(v) => md(v, 0)} favorableSiHausse={false} variation={`${nombre(f.interetsRatio)} % du PIB`} info={EXPLICATIONS.interets} serie={serie('interets')} concret={parlant.interets} />,
    taux: <Tuile libelle="Taux à 10 ans" nombre={f.taux10} format={(v) => pct(v, 2)} favorableSiHausse={false} variation={us ? `prime de risque ${Math.round(f.spread)} pb` : `écart ${Math.round(f.spread)} pb`} info={EXPLICATIONS.taux} serie={serie('taux10')} alerte={f.spread > 250} />,
    commerce: partie.commerce && <Tuile libelle="Balance commerciale" nombre={partie.commerce.solde} format={(v) => signe(v, 1, ' Md€')} favorableSiHausse variation={derniereAnneeCommerce ? `${derniereAnneeCommerce.annee} : ${signe(derniereAnneeCommerce.solde, 1, ' Md€')}` : 'par an, au rythme actuel'} classe={derniereAnneeCommerce ? classeVariation(derniereAnneeCommerce.solde) : ''} info={EXPLICATIONS.commerce} serie={serie('soldeCommercial').filter((v) => v !== null && v !== undefined)} />,
    fonds: fonds && <Tuile libelle="Fonds souverain" valeur={md(fonds.capital, 0)} variation={`${fonds.capital - (fonds.apports ?? fonds.capital) >= 0 ? '+' : '−'}${md(Math.abs(fonds.capital - (fonds.apports ?? fonds.capital)), 1)} de plus-values · ${md(fonds.flux, 0)} investis par an`} info="Valeur du fonds souverain, placé en actions (CAC 40, S&P 500, STOXX Europe 600, marchés émergents). Évolution détaillée : rubrique Économie, onglet « Fonds souverain ». Ces actifs ne réduisent pas la dette brute, qui reste la référence européenne." />,
    popularite: <Tuile libelle="Popularité" nombre={s.popularite} format={(v) => pct(v, 0)} favorableSiHausse variation={depuis(`${signe(der.popularite - prec.popularite)} pt`)} classe={classeVariation(der.popularite - prec.popularite, true, 1)} info={EXPLICATIONS.popularite} serie={serie('popularite')} concret={parlant.popularite} />,
    soutien: <Tuile libelle={soutienLibelle} valeur={soutienValeur} info={EXPLICATIONS.soutien} />,
    cohesion: <Tuile libelle="Cohésion sociale" valeur={`${nombre(s.cohesion, 0)}/100`} variation={`risque social ${nombre(s.risqueGlobal, 0)}/100`} info={EXPLICATIONS.cohesion} serie={serie('cohesion')} />,
    influence: <Tuile libelle="Influence" nombre={partie.international.influence} format={(v) => `${nombre(v, 0)}/100`} favorableSiHausse info={EXPLICATIONS.influence} serie={serie('influence')} />,
    souverainete: partie.entreprises && <Tuile libelle="Souveraineté économique" nombre={partie.entreprises.souverainete} format={(v) => `${nombre(v, 0)}/100`} favorableSiHausse info="Contrôle public des actifs stratégiques, actions spécifiques et programmes de l'État stratège (estimation de jeu)." serie={partie.entreprises.historique.map((x) => x.souverainete)} />,
    emissions: <Tuile libelle="Émissions" valeur={`${nombre(partie.climat.emissions, 0)} Mt`} variation={partie.climat.objectif2030 ? `objectif 2030 : ${partie.climat.objectif2030} Mt` : 'pas d\'objectif fédéral'} info={EXPLICATIONS.emissions} serie={serie('emissions')} concret={parlant.emissions} />,
    electricite: elec && <Tuile libelle="Électricité bas carbone" valeur={pct(elec.partBasCarbone, 0)} variation={`${nombre(elec.production, 0)} TWh produits par an · ${elec.exportations >= 0 ? 'exportations' : 'importations'} ${nombre(Math.abs(elec.exportations), 0)} TWh`} concret={partie.pays === 'france' ? `${elec.reacteurs + (elec.epr2 ?? 0)} réacteurs en service${elec.epr2 > 0 ? ` (dont ${elec.epr2} EPR2)` : ''} · marge d'hiver ${signe(elec.marge, 1)} GW` : `marge d'hiver ${signe(elec.marge, 1)} GW`} alerte={elec.marge < 0} info="Part du nucléaire, de l'hydraulique, de l'éolien, du solaire et des bioénergies dans la production d'électricité, au rythme du trimestre (en équivalent annuel). La marge d'hiver compare la puissance disponible à la pointe de consommation : négative, elle expose aux coupures. Mix, centrales et leviers : onglet Énergie." serie={(partie.electricite?.trimestres ?? []).map((x) => x.partBasCarbone).filter((v) => v !== undefined)} />,
  };

  return (
    <div className="pile">
      <h2 className="visuellement-cache">Tableau de bord</h2>
      <Bureau partie={partie} decisions={decisions} conseils={conseils} prevision={prevision} editionLue={editionLue} allerA={allerA} onValider={onValider} onSigner={onSigner} />
      <FeuilleDeRoute partie={partie} suivi={suivi} allerA={allerA} onSigner={onSigner} onDechirer={onDechirer} onRenoncer={onRenoncer} />
      <SoliditePouvoir partie={partie} allerA={allerA} />
      {conseilsAffiches?.length > 0 && <Conseiller conseils={conseilsAffiches} allerA={allerA} pays={partie.pays} />}
      {alertesAffichees.length > 0 && (
        <div className="pile">
          {alertesAffichees.map((a, i) => (
            <div key={i} className={`alerte ${a.niveau}`} role="status">
              ⚠ {a.texte} {a.lien && <button type="button" className="bouton petit" onClick={() => allerA(a.lien)}>Voir</button>}
            </div>
          ))}
        </div>
      )}
      <ALaUne partie={partie} allerA={allerA} />
      <ApercuTerritoires partie={partie} decisions={decisions} allerA={allerA} />

      <section className="chiffres-cles" aria-label="Vos chiffres">
        <div className="ligne espace chiffres-entete">
          <h3>Vos chiffres</h3>
          <div className="segments" role="group" aria-label="Choisir les chiffres à afficher">
            {Object.entries(FAMILLES_TUILES).map(([id, f]) => <button key={id} type="button" className={`segment ${famille === id ? 'actif' : ''}`} aria-pressed={famille === id} onClick={() => choisirFamille(id)}>{f.nom}</button>)}
          </div>
        </div>
        <div className="grille-tuiles" key={famille}>
          {(FAMILLES_TUILES[famille] ?? FAMILLES_TUILES.essentiel).tuiles.map((id) => tuiles[id] && React.cloneElement(tuiles[id], { key: id }))}
        </div>
        {partie.notation && ['essentiel', 'finances', 'tout'].includes(famille) && (
          <div className="ligne espace bande-notation">
            <NoteSouveraine partie={partie} compact />
            <button type="button" className="lien tres-petit" onClick={() => allerA?.('fiscalite')}>Détail et prochaines revues</button>
          </div>
        )}
      </section>

      <ImpactReformes partie={partie} allerA={allerA} />

      <div className="carte petit">
        <strong>Contexte mondial :</strong> énergie à l'indice {nombre(monde.energie, 0)} (100 = avant la guerre en Iran, {conflit}) · {us ? <>taux directeur de la Fed {pct(monde.tauxFed, 3)}</> : <>taux de la BCE {pct(monde.tauxBCE, 2)} · inflation de la zone euro {pct(monde.inflationZE)}</>}.
        <span className="muet"> Données de départ au {new Date(partie.statique.dateDonnees).toLocaleDateString('fr-FR')}.</span>
        {apercu && <span className="muet"> Vos décisions en préparation : déficit à un an {signe(-apercu.unAn.deficitPct, 2)} pt de PIB, chômage {signe(apercu.unAn.chomage, 2)} pt.</span>}
      </div>

      {h.length < 2 && (
        <p className="petit muet carte" style={{ margin: 0 }}>Les courbes (dette, déficit, conjoncture, taux, popularité par groupe, émissions) apparaîtront ici après votre premier tour.</p>
      )}
      {h.length >= 2 && <div className="grille-2">
        <div className="carte"><GraphiqueLignes titre="Dette publique" unite="% du PIB" series={[{ id: 'dette', nom: 'Dette', valeurs: serie('dette') }]} etiquettes={etiquettes} /></div>
        <div className="carte"><GraphiqueLignes titre="Déficit public" unite="% du PIB" series={[{ id: 'deficit', nom: 'Déficit', valeurs: serie('deficit') }]} etiquettes={etiquettes} reference={partie.statique.regles.ue ? { valeur: 3, libelle: 'Seuil européen : 3 %' } : undefined} /></div>
        <div className="carte"><GraphiqueLignes titre="Conjoncture" unite="%" series={[
          { id: 'croissanceA', nom: 'Croissance', valeurs: serie('croissanceA') },
          { id: 'inflation', nom: 'Inflation', valeurs: serie('inflation') },
          { id: 'chomage', nom: 'Chômage', valeurs: serie('chomage') },
        ]} etiquettes={etiquettes} /></div>
        <div className="carte"><GraphiqueLignes titre="Taux d'intérêt" unite="%" decimales={2} series={[
          { id: 'taux10', nom: 'Taux à 10 ans', valeurs: serie('taux10') },
          { id: 'bce', nom: `Taux ${banque}`, valeurs: serie('tauxBCE') },
        ]} etiquettes={etiquettes} /></div>
        <div className="carte"><GraphiqueLignes titre="Popularité par groupe" unite="%" decimales={0} series={Object.keys(GROUPES).map((g) => ({ id: g, nom: GROUPES[g].nom, valeurs: h.map((x) => x.groupes[g]) }))} etiquettes={etiquettes} /></div>
        <div className="carte"><GraphiqueLignes titre="Émissions de gaz à effet de serre" unite="MtCO2e" decimales={0} series={[{ id: 'em', nom: 'Émissions', valeurs: serie('emissions') }]} etiquettes={etiquettes} reference={partie.climat.objectif2030 ? { valeur: partie.climat.objectif2030, libelle: `Objectif 2030 : ${partie.climat.objectif2030} Mt` } : undefined} /></div>
      </div>}
    </div>
  );
}
