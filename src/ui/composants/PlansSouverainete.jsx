import React, { useMemo } from 'react';
import Info from './Info.jsx';
import Tuile from './Tuile.jsx';
import { tableauSouverainete, RYTHMES } from '../../engine/index.js';
import { PROGRAMME_SOUVERAINETE } from '../../data/reformesSouverainete.js';
import { nombre } from '../format.js';
import { nomPeriode } from '../../engine/calendrier.js';
import { mot } from '../../engine/accord.js';

const md = (x, d = 1) => `${nombre(x, d)} Md€`;
const PROCEDURES = {
  null: 'pas encore de procédure européenne',
  mise_en_demeure: 'mise en demeure par la Commission',
  defendue: 'procédure d\'infraction en cours : la France défend sa mesure',
  astreinte: 'condamnée par la Cour de justice : la France paie une astreinte',
  close: 'procédure close',
  sans_objet: 'compatible avec le droit européen',
};

/** Trois barres : annoncé, voté, dépensé (en Md€, à l'échelle de l'annonce). */
function Barres({ plan }) {
  const max = Math.max(plan.annonce, plan.vote, plan.execute + plan.priveRealise, 1);
  const ligne = (libelle, valeur, couleur, aide) => (
    <div className="barre-plan" title={aide}>
      <span className="tres-petit">{libelle}</span>
      <span className="barre-fond"><span style={{ width: `${Math.min(100, (100 * valeur) / max)}%`, background: couleur }} /></span>
      <span className="tres-petit chiffres">{md(valeur, valeur >= 100 ? 0 : 1)}</span>
    </div>
  );
  return (
    <div className="barres-plan">
      {ligne('Annoncé', plan.annonce, 'var(--axe)', 'Enveloppe de la loi de programmation, financements privés ou européens attendus compris : elle n\'ouvre aucun crédit.')}
      {ligne('Voté', plan.vote, 'var(--serie-2, #8a6fd1)', 'Crédits ouverts par les lois de finances successives.')}
      {ligne('Dépensé', plan.execute, 'var(--accent)', 'Crédits réellement exécutés : seuls ceux-là creusent le déficit.')}
      {plan.privee > 0 && ligne('Privé et européen', plan.priveRealise, 'var(--serie-3, #3fa36b)', `Investissements privés ou européens réalisés, sur ${md(plan.privee, 0)} attendus.`)}
    </div>
  );
}

/**
 * Programme « Souveraineté et puissance économique » : indicateurs, plans
 * pluriannuels (annoncé, voté, dépensé), rythme demandé dans la prochaine loi
 * de finances, TVA « origine France », excédents réinvestis.
 */
export default function PlansSouverainete({ partie, liste, decisions, majDecisions }) {
  const t = useMemo(() => tableauSouverainete(partie), [partie]);
  const i = t.indicateurs;
  const h = t.historique;
  const serie = (cle) => (h.length >= 2 ? h.map((x) => x[cle]) : undefined);
  const disponibles = PROGRAMME_SOUVERAINETE.filter((p) => liste.find((r) => r.id === p.id)?.disponible && !liste.find((r) => r.id === p.id)?.active);
  const dejaProposees = disponibles.every((p) => decisions.reformes.some((x) => x.id === p.id));
  const proposerTout = () => majDecisions((d) => ({ reformes: [...d.reformes.filter((x) => !disponibles.some((p) => p.id === x.id)), ...disponibles] }));
  const rythme = (plan) => decisions.plans?.[plan.id] ?? plan.rythme;
  const choisir = (id, r) => majDecisions((d) => ({ plans: { ...(d.plans ?? {}), [id]: r } }));
  const emplois = Object.values(i.emplois).reduce((s, x) => s + x, 0);

  return (
    <div className="carte pile souverainete">
      <div className="ligne espace">
        <h3 style={{ margin: 0 }}><span aria-hidden="true">🛡️</span> Souveraineté et puissance économique</h3>
        {disponibles.length > 0 && (dejaProposees
          ? <span className="etiquette populaire">programme proposé ce {nomPeriode(partie)}</span>
          : <button type="button" className="bouton petit principal" onClick={proposerTout}>Proposer tout le programme ({disponibles.length} réforme{disponibles.length > 1 ? 's' : ''})</button>)}
      </div>
      <p className="petit muet" style={{ margin: 0 }}>Huit réformes : recherche, intelligence artificielle, quantique, TVA sur les produits agricoles français, autosuffisance alimentaire, industrie, formation aux métiers de demain, fonds souverain citoyen. Les plans d'investissement distinguent <strong>l'annonce</strong> (loi de programmation), <strong>les crédits votés</strong> chaque année en loi de finances et <strong>la dépense réelle</strong>, qui seule creuse le déficit. Les options proposées par le bouton se changent ensuite dans chaque fiche.</p>

      <div className="grille-tuiles">
        <Tuile libelle="Recherche (% du PIB)" nombre={i.dird ?? 0} format={(v) => `${nombre(v, 2)} %`} favorableSiHausse serie={serie('dird')} info="Dépense intérieure de recherche et développement : 2,18 % du PIB en 2024 (SIES). Objectif européen : 3 %." />
        <Tuile libelle="Cloud européen" nombre={i.cloud} format={(v) => `${nombre(v, 1)} %`} favorableSiHausse serie={serie('cloud')} info="Part du marché européen du cloud tenue par des fournisseurs européens : 15 % (Synergy Research, 2025). Le plan IA la fait monter (hypothèse de jeu)." />
        <Tuile libelle="Autonomie technologique" nombre={i.autonomie} format={(v) => `${nombre(v, 0)}/100`} favorableSiHausse serie={serie('autonomie')} info="Indice de jeu (40 au départ) : calcul et modèles d'IA, quantique, recherche, industrie." />
        <Tuile libelle="Auto-approvisionnement" nombre={i.alimentaire} format={(v) => `${nombre(v, 1)} %`} favorableSiHausse serie={serie('alimentaire')} info="Moyenne des filières en recul : fruits tempérés 83 %, légumes frais 86 % (FranceAgriMer, 2022-2024), volaille 75 % (2021-2023)." />
        <Tuile libelle="Solde agroalimentaire" nombre={i.balanceAgricole} format={(v) => md(v)} favorableSiHausse serie={serie('balanceAgricole')} info="Excédent agricole et agroalimentaire : 0,2 Md€ en 2025, plus bas historique (Douanes)." />
        <Tuile libelle="Industrie (% du PIB)" nombre={i.industrie} format={(v) => `${nombre(v, 1)} %`} favorableSiHausse serie={serie('industrie')} info="Industrie manufacturière : 10,8 % de la valeur ajoutée (Trésor, début 2025), 19,8 % en Allemagne. Objectif de la réforme : 22 %." />
        <Tuile libelle="Ingénieurs diplômés par an" nombre={i.ingenieurs} format={(v) => nombre(v, 0)} favorableSiHausse serie={serie('ingenieurs')} info="48 200 diplômes d'ingénieur en 2023 (SIES). Le plan « métiers de demain » et la réforme des formations d'ingénieurs en ajoutent au fil des promotions (ensemble, +60 % au plus : le vivier de bacheliers scientifiques est limité)." />
        <Tuile libelle="Mathématiques en 4e (TIMSS)" nombre={i.maths} format={(v) => nombre(v, 0)} favorableSiHausse serie={serie('maths')} info="Score des élèves de 4e : 479 en 2023, contre 507 en moyenne dans l'Union européenne et l'OCDE (DEPP). Le plan « métiers de demain » et la réforme des mathématiques à l'école n'agissent qu'au fil des années de scolarité (ensemble, +35 points au plus)." />
      </div>
      {emplois > 0 && <p className="tres-petit muet" style={{ margin: 0 }}>Emplois liés au programme (ordres de grandeur du jeu) : {i.emplois.ia > 0 && `IA ${nombre(i.emplois.ia, 0)} · `}{i.emplois.quantique > 0 && `quantique ${nombre(i.emplois.quantique, 0)} · `}{i.emplois.alimentation > 0 && `agriculture et agroalimentaire ${nombre(i.emplois.alimentation, 0)} · `}{i.emplois.industrie > 0 && `industrie ${nombre(i.emplois.industrie, 0)} (en partie venus d'autres secteurs)`}. L'effet net sur le chômage, plus faible, est calculé par le modèle.</p>}

      {t.plans.length > 0 && (
        <div className="grille-2">
          {t.plans.map((p) => (
            <div key={p.id} className="carte compacte pile" style={{ background: 'var(--surface-2)' }}>
              <div className="ligne espace">
                <strong className="petit">{p.nom}</strong>
                <span className="etiquette">{p.enVigueur ? 'en vigueur' : p.actif ? 'votée' : 'abandonnée'}</span>
              </div>
              <Barres plan={p} />
              <div className="tres-petit">
                {p.disponible > 0.05 && <span>Voté, pas encore dépensé : <strong>{md(p.disponible)}</strong>. </span>}
                {p.reserve > 0.05 && <span>Gelé en réserve de précaution : {md(p.reserve)}. </span>}
                {p.annule > 0.05 && <span className="negatif">Annulé par la régulation budgétaire : {md(p.annule)}. </span>}
                {p.capacite !== null && p.actif && <span>Capacité de dépense cette année : environ {md(p.capacite, 0)}. </span>}
                {p.premiereTranche && <span>Premiers crédits : loi de finances pour {p.premiereTranche}. </span>}
              </div>
              {p.actif && p.enVigueur && p.publique > 0 && p.id !== 'rd_excedents' && (
                <label className="petit">Prochaine loi de finances :
                  <select value={rythme(p)} onChange={(ev) => choisir(p.id, ev.target.value)} style={{ marginLeft: 6 }}>
                    {Object.entries(RYTHMES).map(([id, r]) => <option key={id} value={id}>{r.nom}</option>)}
                  </select>
                  <Info texte={RYTHMES[rythme(p)].description} />
                </label>
              )}
              <details>
                <summary className="tres-petit">Répartition par axe</summary>
                <ul className="tres-petit" style={{ margin: '0.3rem 0 0', paddingLeft: '1.1rem' }}>
                  {p.axes.map((a) => <li key={a.id}>{a.nom} : {nombre(100 * a.part, 0)} % de l'enveloppe · capital constitué {md(a.stock)}</li>)}
                </ul>
              </details>
            </div>
          ))}
        </div>
      )}


      {t.fonds && (
        <div className="carte compacte pile" style={{ background: 'var(--surface-2)' }}>
          <div className="ligne espace">
            <strong className="petit">Fonds souverain citoyen</strong>
            <span className="etiquette">{t.fonds.formule?.garanti ? 'livret garanti par l\'État' : t.fonds.option === 'parts' ? 'parts avec réduction d\'impôt' : 'fléchage de l\'assurance-vie'}</span>
          </div>
          <div className="grille-tuiles">
            <Tuile libelle="Encours" nombre={t.fonds.encours} format={(v) => md(v)} favorableSiHausse serie={serie('fondsCitoyen')} info="Épargne des particuliers investie par le fonds en France." />
            <Tuile libelle={t.fonds.formule?.garanti ? 'Capital des épargnants' : 'Valeur de la part'} valeur={t.fonds.formule?.garanti ? 'garanti' : nombre(t.fonds.valeur, 1)} info={t.fonds.formule?.garanti ? 'Livret : l\'État garantit le capital et un taux de 2,2 % (0,5 point au-dessus du livret A) ; il paie si les placements rapportent moins.' : 'Base 100 à la création : l\'épargnant gagne ou perd avec les placements, frais de 1 % par an déduits.'} />
            <Tuile libelle="Rendement sur un an" valeur={`${nombre(100 * t.fonds.rendementAnnuel, 1)} %`} info="Rendement des placements, frais déduits, sur les douze derniers mois." />
            <Tuile libelle="Coût pour l'État" valeur={t.fonds.formule?.garanti ? md(t.fonds.garantie) : t.fonds.formule?.reduction ? md(t.fonds.reductionImpot) : '0 Md€'} info={t.fonds.formule?.garanti ? 'Garanties payées depuis la création : seulement si les placements ne couvrent pas le capital et le taux promis.' : t.fonds.formule?.reduction ? 'Réductions d\'impôt de 25 % accordées depuis la création.' : 'Orienter l\'assurance-vie ne coûte rien au budget : ce sont les épargnants qui portent le risque.'} />
          </div>
          <p className="tres-petit" style={{ margin: 0 }}>
            {t.fonds.poches.map((x) => `${x.nom} ${md(x.montant)}`).join(' · ')}.
            {t.fonds.formule?.encoursMoyen > 0 && t.fonds.encours > 0 && ` Environ ${nombre((t.fonds.encours * 1e3) / t.fonds.formule.encoursMoyen, 1)} ${mot((t.fonds.encours * 1e3) / t.fonds.formule.encoursMoyen, 'million')} d'épargnants.`}
          </p>
        </div>
      )}

      {t.tva && (
        <div className="petit">
          <strong>TVA à 2,75 % sur {t.tva.part < 1 ? (t.tva.part > 0.7 ? 'les produits français et européens' : 'les produits de l\'agriculture française') : 'toute l\'alimentation'}</strong> : {md(t.tva.cout)} de recettes en moins par an ;
          répercussion sur les prix {t.tva.controle ? 'mesurée' : 'estimée (aucun contrôle)'} à <strong>{nombre(100 * t.tva.rep, 0)} %</strong> ; {PROCEDURES[String(t.tva.procedure)] ?? ''}.
          <Info texte="Sans contrôle, les marges absorbent une partie de la baisse (restauration en 2009 : environ 2 % de baisse des prix au lieu de 14 %). Avec contrôle, la répercussion est forte, comme en Espagne en 2023." />
        </div>
      )}
      {t.rd && (
        <div className="petit">
          <strong>Excédents réinvestis dans la recherche</strong> : {t.rd.allocations.length === 0 ? 'premier bilan à la fin de l\'année.' : t.rd.allocations.slice(-4).map((a) => `${a.annee} : ${a.deficit < 0 ? `excédent de ${nombre(-a.deficit, 1)} %` : `déficit de ${nombre(a.deficit, 1)} %`} → ${md(a.alloue ?? a.montant)}${(a.auDela ?? 0) > 0.05 ? ` (+${md(a.auDela)} pour la dette)` : ''}`).join(' ; ')}.
        </div>
      )}
    </div>
  );
}
