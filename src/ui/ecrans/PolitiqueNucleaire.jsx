import React, { useEffect, useMemo, useRef, useState } from 'react';
import GraphiqueLignes from '../composants/GraphiqueLignes.jsx';
import Info from '../composants/Info.jsx';
import Visionneuse3D from '../3d/Visionneuse3D.jsx';
import {
  resumeNucleaire, reacteursFrance, apercuFermeture, nombreDecisionsNucleaire,
  SITES_NUCLEAIRES, PALIERS, REPERES_ELECTRICITE, ARRETS_CONNUS,
} from '../../engine/index.js';
import { nombre, pct, signe, md } from '../format.js';

/**
 * Politique nucléaire de la France : le parc réacteur par réacteur (âge,
 * état, coûts, production, prolongation ou fermeture), les nouveaux EPR2
 * lancés un par un, le combustible usé et les déchets, la projection du parc
 * jusqu'en 2070. Les décisions en préparation sont déjà prises en compte
 * dans les chiffres affichés (calculés sur une copie de la partie).
 */
const VUES = [
  { id: 'parc', nom: 'Parc existant' },
  { id: 'neuf', nom: 'Nouveaux réacteurs' },
  { id: 'cycle', nom: 'Combustible et déchets' },
  { id: 'long', nom: 'Long terme' },
];

export const STATUTS_REACTEUR = {
  service: { icone: '●', nom: 'En service', classe: 'reacteur-service' },
  vd: { icone: '◐', nom: 'Visite décennale', classe: 'reacteur-vd' },
  arret: { icone: '■', nom: 'À l\'arrêt', classe: 'reacteur-arret' },
  ferme: { icone: '✕', nom: 'Fermé', classe: 'reacteur-ferme' },
};
const CLASSES_ETAT = { 'Très bon': 'etat-tres-bon', Bon: 'etat-bon', 'À surveiller': 'etat-surveiller', Fragile: 'etat-fragile' };

const twh = (x, d = 0) => `${nombre(x, d)} TWh`;
const foyers = (t) => {
  const n = t * 1e6 / REPERES_ELECTRICITE.mwhParFoyer;
  const affiche = nombre(n / 1e6, 1);
  return n >= 0.95e6 ? `${affiche} million${Number(affiche.replace(',', '.')) >= 2 ? 's' : ''} de foyers` : `${nombre(Math.round(n / 1e4) * 1e4, 0)} foyers`;
};
const an = (x) => Math.floor(x);
const ans = (x) => `${nombre(x, Math.abs(x % 1) > 0.01 ? 1 : 0)} an${Math.abs(x) >= 2 ? 's' : ''}`;
const part = (x) => pct(x * 100, 0);
const rangTexte = (r) => (r === 1 ? '1er' : `${r}e`);
/** « début 2028 », « mi-2028 », « fin 2028 ». */
const moment = (x) => { const a = Math.floor(x); const f = x - a; return f < 0.34 ? `début ${a}` : f < 0.67 ? `mi-${a}` : `fin ${a}`; };

export default function PolitiqueNucleaire({ partie, decisions, dec, changer, allerA }) {
  const [vue, setVue] = useState('parc');
  const n = useMemo(() => resumeNucleaire(partie, decisions.energie ?? null), [partie, decisions.energie]);
  const reacteurs = useMemo(() => reacteursFrance(partie), [partie]);
  if (!n) return null;
  const nb = nombreDecisionsNucleaire(dec);
  const actifs = reacteurs.filter((r) => r.statut !== 'ferme');
  // EPR2 en service (programme voté et réacteurs lancés un par un) : comptés dans le parc
  const epr2Service = n.programme.filter((u) => u.statut === 'service').length + n.horsProgramme.filter((x) => x.statut === 'service').length;
  const gw = (actifs.reduce((s, r) => s + r.mw, 0) + epr2Service * n.fiche.mw) / 1000;
  const ageMoyen = actifs.reduce((s, r) => s + r.age, 0) / Math.max(1, actifs.length);
  const chantiers = n.programme.filter((u) => u.statut === 'chantier').length + n.horsProgramme.filter((c) => c.statut === 'chantier').length;
  const projets = n.programme.filter((u) => u.statut === 'projet').length + n.horsProgramme.filter((c) => c.statut === 'preparation').length;
  const c = n.cycle;
  const maintenant = partie.trimestre.annee + (partie.trimestre.t - 1) / 4;
  const piscinesTendues = c.marge < 0 || (c.saturation !== null && c.saturation - maintenant < 6);

  return (
    <div className="carte pile politique-nucleaire">
      <div className="ligne espace">
        <h3 style={{ margin: 0 }}>La politique nucléaire <Info texte="Le parc réacteur par réacteur (âge, état, coûts, production), la prolongation ou la fermeture de chaque réacteur, les nouveaux EPR2 lancés un par un, le combustible usé et les déchets, et la puissance attendue jusqu'en 2070. Les chiffres tiennent déjà compte des décisions en préparation." /></h3>
        {nb > 0 && <span className="etiquette">{nb} décision{nb > 1 ? 's' : ''} nucléaire{nb > 1 ? 's' : ''} en préparation</span>}
      </div>
      <div className="grille-tuiles">
        <div className="tuile">
          <span className="libelle">Parc en service</span>
          <span className="valeur chiffres">{nombre(gw, 1)} GW</span>
          <span className="variation muet">{actifs.length + epr2Service} réacteurs{epr2Service > 0 ? ` dont ${epr2Service} EPR2` : ''} · âge moyen du parc historique {nombre(ageMoyen, 0)} ans</span>
        </div>
        <div className="tuile">
          <span className="libelle">Nouveaux réacteurs <Info texte="EPR2 du programme voté (onglet Réformes) et réacteurs que vous lancez un par un ici. Un EPR2 : 1 670 MW, environ 11,7 TWh par an." /></span>
          <span className="valeur chiffres">{chantiers} en chantier</span>
          <span className="variation muet">{projets} en préparation · {n.programme.filter((u) => u.statut === 'service').length + n.horsProgramme.filter((x) => x.statut === 'service').length} en service</span>
        </div>
        <div className={`tuile ${piscinesTendues ? 'tuile-alerte' : ''}`}>
          <span className="libelle">Piscines de La Hague <Info texte="Place encore libre pour entreposer le combustible usé avant traitement ou stockage. Sans place, EDF ne peut plus décharger ses réacteurs et doit les arrêter." /></span>
          <span className={`valeur chiffres ${c.marge < 0 ? 'negatif' : ''}`}>{nombre(c.marge, 0)} t</span>
          <span className="variation muet">{c.saturation ? `saturation projetée en ${an(c.saturation)}` : 'pas de saturation projetée avant 2050'}</span>
        </div>
        <div className="tuile">
          <span className="libelle">Prêt de l'État <Info texte="Encours des prêts de la Caisse des dépôts garantis par l'État pour les réacteurs lancés un par un (60 % du coût) : ils comptent dans la dette publique et sont remboursés sur 25 ans après la mise en service. Le prêt du programme voté figure dans la réforme EPR2." /></span>
          <span className="valeur chiffres">{md(n.pret, 1)}</span>
          <span className="variation muet">réacteurs lancés un par un</span>
        </div>
      </div>
      <div className="puces" role="tablist" aria-label="Vues de la politique nucléaire">
        {VUES.map((v) => (
          <button key={v.id} type="button" role="tab" aria-selected={vue === v.id} className={`puce ${vue === v.id ? 'active' : ''}`} onClick={() => setVue(v.id)}>{v.nom}</button>
        ))}
      </div>
      {vue === 'parc' && <Parc partie={partie} reacteurs={reacteurs} dec={dec} changer={changer} n={n} allerNeuf={() => setVue('neuf')} />}
      {vue === 'neuf' && <Neuf partie={partie} n={n} dec={dec} changer={changer} allerA={allerA} reacteurs={reacteurs} />}
      {vue === 'cycle' && <Cycle partie={partie} n={n} dec={dec} changer={changer} />}
      {vue === 'long' && <LongTerme partie={partie} n={n} />}
    </div>
  );
}

// ======================================================================
// VUES 3D (EPR de Flamanville 3, chantiers d'EPR2)
// ======================================================================

/**
 * Visionneuse 3D créée seulement quand elle approche de l'écran, libérée quand
 * elle s'en éloigne (les navigateurs limitent le nombre de contextes WebGL),
 * comme les modèles des programmes d'armement.
 */
function Vue3D({ modele, donnees, titre, hauteur = 360, refBloc = null, nomsVues = null }) {
  const [visible, setVisible] = useState(false);
  const local = useRef(null);
  const ref = refBloc ?? local;
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined; }
    const io = new IntersectionObserver(([x]) => setVisible(x.isIntersecting), { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return (
    <div ref={ref} className="pile vue-3d-nucleaire" style={{ gap: '0.3rem' }}>
      {titre && <span className="petit"><strong>{titre}</strong></span>}
      {visible ? <Visionneuse3D modele={modele} hauteur={hauteur} donnees={donnees} nomsVues={nomsVues} />
        : <div className="visionneuse-scene" style={{ height: hauteur, background: 'var(--surface-2)' }} aria-hidden="true" />}
    </div>
  );
}

/** Fraction du chantier écoulée : 0 au premier béton, 1 à la mise en service. */
const fractionChantier = (u, maintenant) => Math.max(0, Math.min(1, (maintenant - u.beton) / Math.max(0.5, u.service - u.beton)));
const numeroEmplacement = (slot) => Number(String(slot).split('-').at(-1)) || 1;

/** Statuts des nouveaux réacteurs (EPR2) dans la grille du parc. */
export const STATUTS_EPR2 = {
  projet: { icone: '○', nom: 'EPR2 en projet', classe: 'reacteur-projet' },
  preparation: { icone: '◌', nom: 'EPR2 : préparation du site', classe: 'reacteur-preparation' },
  chantier: { icone: '◔', nom: 'EPR2 en chantier', classe: 'reacteur-chantier' },
  service: { icone: '●', nom: 'EPR2 en service', classe: 'reacteur-service' },
};
const ORIGINES_EPR2 = { programme: 'programme voté', unParUn: 'lancé un par un', commande: 'commande en préparation' };

/**
 * Nouveaux réacteurs (EPR2 du programme voté et réacteurs lancés un par un), rangés par site, avec le nom
 * qu'ils porteront (numérotés à la suite des réacteurs du site, comme dans la scène 3D), leur statut
 * (projet, préparation du site, chantier, service) et l'avancement du chantier (part du temps écoulé).
 * @returns {Object<string, Array>} unités par identifiant de site
 */
export function unitesEPR2ParSite({ n, reacteurs, maintenant }) {
  const parSite = {};
  const ajouter = (u) => { (parSite[u.siteId] ??= []).push(u); };
  for (const u of n.programme) {
    // Préparation du site deux ans avant le premier béton, comme pour les réacteurs lancés un par un
    const statut = maintenant >= u.service ? 'service' : maintenant >= u.beton ? 'chantier' : maintenant >= u.beton - 2 ? 'preparation' : 'projet';
    ajouter({ cle: `programme-${u.slot}`, siteId: u.siteId, site: u.site, slot: u.slot, origine: 'programme', statut, beton: u.beton, service: u.service, rang: u.rang, cout: u.coutAujourdhui, mwh: u.mwh, retard: 0 });
  }
  for (const c of n.horsProgramme) {
    ajouter({ cle: `chantier-${c.id}`, id: c.id, siteId: c.siteId, site: c.site, slot: c.slot, origine: c.enPreparation ? 'commande' : 'unParUn', statut: c.statut, beton: c.beton, service: c.service, rang: c.rang, cout: c.coutAujourdhui, mwh: c.mwh, retard: c.retard ?? 0, depenses: c.avancement });
  }
  for (const [siteId, liste] of Object.entries(parSite)) {
    const dernier = Math.max(0, ...reacteurs.filter((r) => r.site === siteId).map((r) => Number(r.nom.match(/(\d+)\s*$/)?.[1] ?? 0)));
    const nomSite = n.sites.find((s) => s.id === siteId)?.nom ?? liste[0].site;
    liste.sort((a, b) => numeroEmplacement(a.slot) - numeroEmplacement(b.slot));
    for (const u of liste) {
      u.nom = `${nomSite} ${dernier + numeroEmplacement(u.slot)}`;
      u.avancement = u.statut === 'service' ? 1 : u.statut === 'chantier' ? fractionChantier(u, maintenant) : 0;
    }
  }
  return parSite;
}
/** Arrêt réel en cours à la date de la partie (première visite complète de Flamanville 3), ou null. */
export const arretConnu = (r, maintenant) => {
  const a = ARRETS_CONNUS[r?.id];
  return a && r.statut === 'service' && maintenant >= a.debut && maintenant < a.fin ? a : null;
};
/** Nom de la vue « depuis l'eau » selon le site : la mer, un estuaire ou un fleuve (le Rhône, la Loire…). */
export const vueDepuisEau = (eau = '') => (/Manche|mer|Atlantique/i.test(eau) ? 'Depuis la mer'
  : /^estuaire/i.test(eau) ? "Depuis l'estuaire"
    : /^(Rhône|Rhin)$/.test(eau) ? `Depuis le ${eau}` : `Depuis la ${eau}`);

/**
 * Scène 3D d'un site d'EPR2 : les réacteurs en service du site en silhouette et
 * ses deux emplacements d'EPR2 (programme voté ou réacteurs lancés un par un).
 * Le réacteur suivi est celui de l'emplacement `slot` ; sans lui, le prochain
 * réacteur qu'on peut lancer sur ce site, montré terminé (« projet »).
 * `commande` (jeton) : le chantier du réacteur suivi est joué en accéléré.
 */
export function sceneSiteEPR2({ n, reacteurs, maintenant, siteId, slot = null, commande = null }) {
  const site = n.sites.find((x) => x.id === siteId);
  if (!site) return null;
  const existants = reacteurs.filter((r) => r.site === siteId);
  const enService = existants.filter((r) => r.statut !== 'ferme');
  const dernier = Math.max(0, ...existants.map((r) => Number(r.nom.match(/(\d+)\s*$/)?.[1] ?? 0)));
  const unites = [
    ...n.programme.filter((u) => u.siteId === siteId).map((u) => ({ slot: u.slot, statut: u.statut, beton: u.beton, service: u.service, origine: 'programme voté' })),
    ...n.horsProgramme.filter((c) => c.siteId === siteId).map((c) => ({ slot: c.slot, statut: c.statut === 'preparation' ? 'projet' : c.statut, beton: c.beton, service: c.service, origine: c.enPreparation ? 'commande en préparation' : 'lancé un par un', rang: c.rang })),
  ].sort((a, b) => numeroEmplacement(a.slot) - numeroEmplacement(b.slot)).slice(0, 2);
  let i = unites.findIndex((u) => u.slot === slot);
  if (i < 0 && site.possible && unites.length < 2) {
    unites.push({ slot: `${siteId}-${unites.length + 1}`, statut: 'projet', beton: site.beton, service: site.service, origine: 'projet', projet: true, rang: site.rang });
    i = unites.length - 1;
  }
  if (!unites.length) return null;
  i = Math.max(0, i);
  const nom = (u) => `${site.nom} ${dernier + numeroEmplacement(u.slot)}`;
  const suivi = unites[i];
  const enCommande = !!commande && !suivi.projet && suivi.slot === slot;
  const titre = suivi.projet
    ? `En 3D : ${nom(suivi)}, le ${rangTexte(suivi.rang ?? 1)} EPR2 de la série (projet)`
    : enCommande ? `Commande : ${nom(suivi)}, son chantier en accéléré`
      : `En 3D : ${nom(suivi)} (${suivi.origine})`;
  const depuisEau = vueDepuisEau(site.eau);
  return {
    titre,
    nomsVues: depuisEau === 'Depuis la mer' ? null : { 'Depuis la mer': depuisEau },
    donnees: {
      site: siteId, nomSite: site.nom, eau: site.eau,
      voisins: enService.map((r) => ({ mw: r.mw })),
      texteVoisins: enService.length ? `${site.nom} : ${puissanceSite(enService)} en service` : undefined,
      unites: unites.map((u) => ({ nom: nom(u), statut: u.projet ? 'service' : u.statut, avancement: u.statut === 'chantier' ? fractionChantier(u, maintenant) : 0, beton: u.beton, service: u.service })),
      focus: i,
      projet: !!suivi.projet,
      commande: enCommande ? commande : undefined,
    },
  };
}

// ======================================================================
// PARC EXISTANT
// ======================================================================
const TRIS = [
  { id: 'site', nom: 'Par site' },
  { id: 'age', nom: 'Les plus âgés' },
  { id: 'etat', nom: 'État' },
  { id: 'cout', nom: 'Coût' },
];

function Parc({ partie, reacteurs, dec, changer, n, allerNeuf }) {
  const [choisi, setChoisi] = useState(null);
  const [confirmer, setConfirmer] = useState(false);
  const [tri, setTri] = useState('site');
  const maintenant = partie.trimestre.annee + (partie.trimestre.t - 1) / 4 + 0.125;
  // Nouveaux réacteurs rangés avec les autres, sous leur site (et Creys-Mépieu, site sans réacteur en service)
  const nouveaux = unitesEPR2ParSite({ n, reacteurs, maintenant });
  const sitesNeufs = n.sites.filter((s) => nouveaux[s.id] && !SITES_NUCLEAIRES.some((x) => x.id === s.id));
  const parSite = [...SITES_NUCLEAIRES, ...sitesNeufs].map((s) => ({ ...s, reacteurs: reacteurs.filter((r) => r.site === s.id), epr2: nouveaux[s.id] ?? [] }));
  const toutesEPR2 = Object.values(nouveaux).flat();
  const uChoisie = toutesEPR2.find((u) => `epr2:${u.cle}` === choisi) ?? null;
  const epr2EnService = toutesEPR2.filter((u) => u.statut === 'service');
  const fermer = dec.fermer ?? [];
  const hausse = dec.hausse ?? [];
  const prolonger = dec.prolonger ?? {};
  const r = reacteurs.find((x) => x.id === choisi);
  const ap = r ? apercuFermeture(partie, r.id) : null;
  const annee = partie.trimestre.annee;
  const actifs = reacteurs.filter((x) => x.statut !== 'ferme');
  const production = actifs.reduce((s, x) => s + (x.cout?.twh ?? 0), 0);
  const coutMoyen = actifs.reduce((s, x) => s + (x.cout?.annuel ?? 0), 0) / Math.max(1, production);
  const prochains = actifs.filter((x) => x.reexamen && x.reexamen.annee <= annee + 3).sort((a, b) => a.reexamen.annee - b.reexamen.annee).slice(0, 14);
  const basculer = (liste, cle, id) => changer({ [cle]: liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id] });
  const basculerProlongation = (id, type) => {
    const suivant = { ...prolonger };
    if (suivant[id] === type) delete suivant[id]; else suivant[id] = type;
    changer({ prolonger: Object.keys(suivant).length ? suivant : undefined });
  };
  const choisir = (id) => { setChoisi(choisi === id ? null : id); setConfirmer(false); };
  const prix = (partie.macro?.niveauPrix ?? 100) / 100;
  /** Effet d'un programme sur le prochain réexamen : à temps ou non, et la nouvelle chance d'autorisation. */
  const effetProgramme = (x, def) => {
    const rx = x.reexamen;
    if (!rx) return null;
    const fin = maintenant + def.duree / 4;
    const quand = rx.annee + 0.625;
    if (!def.decennies.includes(rx.decennie)) return def.decennies.includes(rx.decennie + 1) ? `Utile au réexamen suivant (${rx.annee + 10}).` : null;
    if (fin > quand) return `Trop tard pour le réexamen de ${moment(quand)} (travaux finis ${moment(fin)})${def.decennies.includes(rx.decennie + 1) ? ` ; utile à celui de ${rx.annee + 10}` : ''}.`;
    return `Chance au réexamen de ${rx.annee} : ${part(1 - (1 - rx.pSans) * def.risque)} au lieu de ${part(rx.pSans)}.`;
  };

  const tries = [...reacteurs].sort((a, b) => {
    if (tri === 'age') return b.age - a.age;
    if (tri === 'etat') return (a.etat?.score ?? 0) - (b.etat?.score ?? 0);
    if (tri === 'cout') return (b.cout?.parMWh ?? 0) - (a.cout?.parMWh ?? 0);
    return 0;
  });

  return (
    <div className="pile">
      <p className="petit" style={{ margin: 0 }}>
        Coût de production moyen du parc : <strong className="chiffres">{nombre(coutMoyen, 1)} €/MWh</strong> (la CRE l'évalue à 60,3 €/MWh pour 2026-2028 ; EDF avance 79,6 €/MWh).
        {' '}Un réacteur de 900 MW produit environ {twh(REPERES_ELECTRICITE.twhParReacteur900, 1)} par an, la consommation d'environ {foyers(REPERES_ELECTRICITE.twhParReacteur900)}.
        {' '}Cliquez sur un réacteur pour voir son état et décider de son avenir.
        {toutesEPR2.length > 0
          ? <> Vos nouveaux EPR2 figurent sous leur site, du projet à la mise en service{epr2EnService.length > 0 ? <> : <strong>{epr2EnService.length} en service</strong>, environ {twh(epr2EnService.length * n.fiche.mw * 8.76 * 0.8 / 1000, 0)} par an de plus</> : ''}.</>
          : <> Les EPR2 que vous lancez (onglet « Nouveaux réacteurs » ou réforme EPR2) apparaîtront ici, sous leur site.</>}
      </p>
      <ul className="legende-reacteurs tres-petit">
        {Object.entries(STATUTS_REACTEUR).map(([k, s]) => <li key={k}><span className={`reacteur-icone ${s.classe}`} aria-hidden="true">{s.icone}</span>{s.nom}</li>)}
        <li><span className="pastille-programme" aria-hidden="true">⟳</span>Programme de prolongation</li>
        {toutesEPR2.length > 0 && ['projet', 'preparation', 'chantier'].map((k) => <li key={k}><span className={`reacteur-icone ${STATUTS_EPR2[k].classe}`} aria-hidden="true">{STATUTS_EPR2[k].icone}</span>{STATUTS_EPR2[k].nom}</li>)}
      </ul>
      <div className="sites">
        {parSite.map((s) => (
          <div key={s.id} className={`site ${s.epr2.length ? 'site-avec-epr2' : ''}`}>
            <div className="site-titre"><strong>{s.nom}</strong> <span className="tres-petit muet">{s.reacteurs.length ? puissanceSite(s.reacteurs) : 'nouveau site'}{s.epr2.length ? ` + ${s.epr2.length} EPR2` : ''} · {s.region} · {s.eau}</span></div>
            <div className="site-reacteurs">
              {s.reacteurs.map((x) => {
                const st = STATUTS_REACTEUR[x.statut] ?? STATUTS_REACTEUR.service;
                const enFermeture = fermer.includes(x.id);
                const programme = x.programme || prolonger[x.id];
                return (
                  <button key={x.id} type="button" className={`reacteur ${st.classe} ${choisi === x.id ? 'choisi' : ''} ${enFermeture ? 'en-fermeture' : ''}`}
                    onClick={() => choisir(x.id)} aria-pressed={choisi === x.id}
                    aria-label={`${x.nom}, ${x.mw} MW, ${Math.floor(x.age)} ans, ${st.nom}${x.etat && x.statut !== 'ferme' ? `, état ${x.etat.libelle.toLowerCase()}` : ''}${enFermeture ? ', fermeture en préparation' : ''}${programme ? ', programme de prolongation' : ''}`}>
                    <span className="reacteur-icone" aria-hidden="true">{st.icone}</span>
                    <span>{x.nom.replace(s.nom, '').trim() || x.nom}{programme && <span className="pastille-programme" aria-hidden="true"> ⟳</span>}</span>
                    <span className="tres-petit muet chiffres">{Math.floor(x.age)} ans</span>
                  </button>
                );
              })}
              {s.epr2.map((u) => {
                const st = STATUTS_EPR2[u.statut] ?? STATUTS_EPR2.projet;
                const id = `epr2:${u.cle}`;
                const detail = u.origine === 'commande' ? 'commande'
                  : u.statut === 'chantier' ? part(u.avancement)
                    : u.statut === 'service' ? `depuis ${an(u.service)}` : `béton ${an(u.beton)}`;
                return (
                  <button key={u.cle} type="button" className={`reacteur reacteur-epr2 ${st.classe} ${choisi === id ? 'choisi' : ''} ${u.origine === 'commande' ? 'en-commande' : ''}`}
                    onClick={() => choisir(id)} aria-pressed={choisi === id}
                    aria-label={`${u.nom}, EPR2 de ${nombre(n.fiche.mw, 0)} MW, ${st.nom}${u.statut === 'chantier' ? `, ${part(u.avancement)} du chantier écoulé` : ''}, ${ORIGINES_EPR2[u.origine]}`}>
                    <span className="reacteur-icone" aria-hidden="true">{st.icone}</span>
                    <span>{u.nom.replace(s.nom, '').trim()} <span className="badge-epr2">EPR2</span></span>
                    <span className="tres-petit muet chiffres">{detail}</span>
                    {u.statut === 'chantier' && <span className="barre-chantier" aria-hidden="true"><span style={{ width: `${Math.round(u.avancement * 100)}%` }} /></span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {uChoisie && <DetailEPR2 u={uChoisie} n={n} reacteurs={reacteurs} maintenant={maintenant} allerNeuf={allerNeuf} />}

      {r && (
        <div className="detail-reacteur pile" role="region" aria-label={`Détail : ${r.nom}`}>
          <div className="ligne espace">
            <strong>{r.nom}</strong>
            <span className="etiquette">{STATUTS_REACTEUR[r.statut]?.nom}</span>
          </div>
          <p className="petit" style={{ margin: 0 }}>
            Palier {PALIERS[r.palier]?.nom ?? r.palier} · {nombre(r.mw, 0)} MW{r.hausseEnService ? ' (hausse de puissance faite)' : ''} · couplé au réseau en {r.annee} ({Math.floor(r.age)} ans).
            {r.statut === 'ferme' && r.fermeLe && ` Fermé en ${r.fermeLe}.`}
          </p>
          {r.statut !== 'ferme' && (
            <div className="grille-detail-reacteur">
              <div>
                <span className="tres-petit muet">État</span>
                <strong className={CLASSES_ETAT[r.etat.libelle]}>{r.etat.libelle}</strong> <span className="chiffres tres-petit">{nombre(r.etat.score, 0)}/100</span>
                <span className="tres-petit muet">{r.etat.facteurs.join(' · ')}</span>
              </div>
              <div>
                <span className="tres-petit muet">Production</span>
                <strong className="chiffres">{twh(r.production, 1)} par an</strong>
                <span className="tres-petit muet">≈ {foyers(r.production)}</span>
              </div>
              <div>
                <span className="tres-petit muet">Coût de production <Info texte="Coûts fixes (personnel, maintenance, impôts, part du grand carénage) répartis sur la production, plus le combustible et sa gestion en aval (environ 9 €/MWh). Calé pour que la moyenne du parc égale l'évaluation de la CRE (60,3 €/MWh)." /></span>
                <strong className="chiffres">{nombre(r.cout.parMWh, 0)} €/MWh</strong>
                <span className="tres-petit muet">{nombre(r.cout.annuel * prix, 0)} M€ par an, dont {nombre(r.cout.fixe * prix, 0)} M€ de coûts fixes</span>
              </div>
            </div>
          )}
          {arretConnu(r, maintenant) && (() => {
            const a = arretConnu(r, maintenant);
            return (
              <p className="petit" style={{ margin: 0 }}>
                🔧 <strong>{a.titre}</strong> : {a.texte}
                {' '}Le jeu compte cet arrêt dans la disponibilité moyenne du parc, calée sur la production réelle et les prévisions d'EDF.
                {' '}<a href={a.source} target="_blank" rel="noopener noreferrer">Source : EDF</a>
              </p>
            );
          })()}
          {r.palier === 'EPR' && (
            <Vue3D modele="epr" donnees={{ statut: arretConnu(r, maintenant) ? 'arret' : r.statut }} titre="Flamanville 3 en 3D : vue en coupe, circuits et remplacement du couvercle" />
          )}
          {r.reexamen && (
            <p className="petit" style={{ margin: 0 }}>
              Prochain réexamen de sûreté : <strong>{r.reexamen.annee}</strong> (visite des {r.reexamen.ans} ans).
              {' '}Chance que l'ASNR autorise la poursuite : <strong className="chiffres">{part(r.reexamen.p)}</strong>
              {r.reexamen.p > r.reexamen.pSans + 0.005 ? ` (${part(r.reexamen.pSans)} sans programme de prolongation)` : ''}.
              {r.reexamen.ans >= 60 && ' L\'ASNR n\'a identifié aucun obstacle de principe au-delà de 60 ans (projet d\'avis d\'octobre 2026), mais elle juge réacteur par réacteur.'}
            </p>
          )}
          {r.statut !== 'ferme' && (
            <fieldset className="pile choix-energie">
              <legend><strong>Prolonger la durée de vie</strong></legend>
              {Object.entries(n.prolongations).map(([type, def]) => {
                const v = r.prolongations[type];
                const enPrep = prolonger[r.id] === type;
                const engage = r.programme?.type === type;
                return (
                  <div key={type} className="pile" style={{ gap: '0.2rem' }}>
                    <div className="ligne espace">
                      <strong className="petit">{def.nom}</strong>
                      {engage && <span className="etiquette">{r.programme.enCours ? `travaux jusqu'en ${r.programme.finAnnee}` : 'travaux faits'}</span>}
                    </div>
                    <span className="tres-petit muet">{def.texte}</span>
                    {v.possible ? (
                      <div className="ligne" style={{ alignItems: 'center' }}>
                        <span className="tres-petit">
                          {md(v.cout * prix, 2)} pour EDF sur {ans(v.duree / 4)} · risque de refus aux réexamens des {def.decennies.map((d) => d * 10).join(' et ')} ans divisé par {nombre(1 / def.risque, 1)} · disponibilité +{nombre(def.kd * 100, 0)} %.
                          {effetProgramme(r, def) && <> <strong>{effetProgramme(r, def)}</strong></>}
                        </span>
                        <button type="button" className={`bouton petit ${enPrep ? 'actif' : ''}`} onClick={() => basculerProlongation(r.id, type)}>{enPrep ? 'Annuler' : 'Engager ce programme'}</button>
                      </div>
                    ) : !engage && <span className="tres-petit muet">{v.raison}</span>}
                  </div>
                );
              })}
            </fieldset>
          )}
          {r.statut !== 'ferme' && (
            <div className="ligne">
              {fermer.includes(r.id) ? (
                <button type="button" className="bouton" onClick={() => basculer(fermer, 'fermer', r.id)}>Annuler la fermeture</button>
              ) : confirmer ? (
                <>
                  <button type="button" className="bouton danger" onClick={() => { basculer(fermer, 'fermer', r.id); setConfirmer(false); }}>Confirmer la fermeture</button>
                  <button type="button" className="bouton" onClick={() => setConfirmer(false)}>Garder le réacteur</button>
                </>
              ) : (
                <button type="button" className="bouton danger" onClick={() => setConfirmer(true)}>Fermer ce réacteur…</button>
              )}
              {r.possibleHausse && (
                <button type="button" className={`bouton ${hausse.includes(r.id) ? 'actif' : ''}`} onClick={() => basculer(hausse, 'hausse', r.id)}>
                  {hausse.includes(r.id) ? 'Annuler la hausse de puissance' : `Hausse de puissance (+${Math.round(r.mw * (PALIERS[r.palier]?.hausse ?? 0))} MW)`}
                </button>
              )}
              {r.hausse && !r.hausseEnService && <span className="tres-petit muet">Hausse de puissance en travaux.</span>}
            </div>
          )}
          {confirmer && !fermer.includes(r.id) && (
            <p className="tres-petit alerte" style={{ margin: 0 }}>
              Une fermeture est définitive. Indemnité estimée pour EDF : {md(ap.indemnite, 1)} (versée sur un an), environ {twh(ap.twh, 1)} de production en moins chaque année :
              moins d'exportations, plus de gaz l'hiver et une marge de sécurité réduite. Précédent : Fessenheim (2020), indemnisée environ 400 M€ dans un premier temps.
            </p>
          )}
        </div>
      )}

      {prochains.length > 0 && (
        <details>
          <summary className="tres-petit">Prochains réexamens de sûreté (40 ans et plus) et chances d'autorisation</summary>
          <ul className="tres-petit" style={{ margin: '0.3rem 0 0', paddingLeft: '1.1rem' }}>
            {prochains.map((x) => <li key={x.id}>{x.reexamen.annee} : {x.nom} ({x.reexamen.ans} ans) — {part(x.reexamen.p)}{x.reexamen.p > x.reexamen.pSans + 0.005 ? ` grâce au programme (${part(x.reexamen.pSans)} sans)` : ''}</li>)}
          </ul>
        </details>
      )}

      <details>
        <summary className="tres-petit">Tableau des {reacteurs.length} réacteurs : âge, état, production, coût, prochain réexamen</summary>
        <div className="puces" role="group" aria-label="Trier le tableau" style={{ margin: '0.4rem 0' }}>
          {TRIS.map((t) => <button key={t.id} type="button" aria-pressed={tri === t.id} className={`puce ${tri === t.id ? 'active' : ''}`} onClick={() => setTri(t.id)}>{t.nom}</button>)}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="petit tableau-croissance">
            <thead>
              <tr><th>Réacteur</th><th className="nombre">Âge</th><th className="nombre">MW</th><th>État</th><th className="nombre">TWh/an</th><th className="nombre">€/MWh</th><th>Réexamen</th><th>Prolongation</th></tr>
            </thead>
            <tbody>
              {tries.map((x) => (
                <tr key={x.id}>
                  <td><button type="button" className="lien" onClick={() => choisir(x.id)}>{x.nom}</button></td>
                  <td className="nombre chiffres">{Math.floor(x.age)}</td>
                  <td className="nombre chiffres">{nombre(x.mw, 0)}</td>
                  <td>{x.statut === 'ferme' ? 'Fermé' : <span className={CLASSES_ETAT[x.etat.libelle]}>{x.etat.libelle} ({nombre(x.etat.score, 0)})</span>}</td>
                  <td className="nombre chiffres">{x.statut === 'ferme' ? '—' : nombre(x.production, 1)}</td>
                  <td className="nombre chiffres">{x.cout ? nombre(x.cout.parMWh, 0) : '—'}</td>
                  <td>{x.reexamen ? `${x.reexamen.annee} (${part(x.reexamen.p)})` : '—'}</td>
                  <td>{x.programme ? `${x.programme.court}${x.programme.enCours ? ' (travaux)' : ''}` : prolonger[x.id] ? `${n.prolongations[prolonger[x.id]].court} (en préparation)` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {(fermer.length > 0 || hausse.length > 0 || Object.keys(prolonger).length > 0) && (
        <p className="tres-petit" style={{ margin: 0 }}>
          En préparation : {[
            ...fermer.map((id) => `fermeture de ${reacteurs.find((x) => x.id === id)?.nom}`),
            ...hausse.map((id) => `hausse de puissance de ${reacteurs.find((x) => x.id === id)?.nom}`),
            ...Object.entries(prolonger).map(([id, type]) => `${reacteurs.find((x) => x.id === id)?.nom} : ${n.prolongations[type]?.nom.toLowerCase()}`),
          ].join(', ')}.
        </p>
      )}
    </div>
  );
}

/** Fiche d'un nouveau réacteur de la grille : calendrier, avancement, coût, production et vue 3D du site. */
function DetailEPR2({ u, n, reacteurs, maintenant, allerNeuf }) {
  const st = STATUTS_EPR2[u.statut] ?? STATUTS_EPR2.projet;
  const production = n.fiche.mw * 8.76 * 0.8 / 1000; // TWh par an (facteur de charge d'environ 80 %)
  const scene = sceneSiteEPR2({ n, reacteurs, maintenant, siteId: u.siteId, slot: u.slot });
  return (
    <div className="detail-reacteur pile" role="region" aria-label={`Détail : ${u.nom}`}>
      <div className="ligne espace">
        <strong>{u.nom} <span className="tres-petit muet">EPR2, {rangTexte(u.rang)} de la série · {ORIGINES_EPR2[u.origine]}</span></strong>
        <span className="etiquette">{st.nom}</span>
      </div>
      <div className="grille-detail-reacteur">
        <div>
          <span className="tres-petit muet">Premier béton → mise en service</span>
          <strong className="chiffres">{an(u.beton)} → {an(u.service)}</strong>
          <span className="tres-petit muet">{u.retard > 0.01 ? `${ans(u.retard)} de retard sur le devis` : u.statut === 'service' ? 'en service' : 'dans les temps à ce jour'}</span>
        </div>
        <div>
          <span className="tres-petit muet">Avancement</span>
          <strong className="chiffres">{u.statut === 'service' ? 'Terminé' : u.statut === 'chantier' ? `${part(u.avancement)} du chantier` : u.origine === 'commande' ? 'Commande au prochain tour' : 'Avant le premier béton'}</strong>
          {u.statut === 'chantier' && (
            <div className="jauge" role="progressbar" aria-label={`Avancement du chantier, ${u.nom}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(u.avancement * 100)}>
              <div style={{ width: `${Math.round(u.avancement * 100)}%` }} />
            </div>
          )}
          {u.depenses !== undefined && u.origine !== 'commande' && <span className="tres-petit muet">{part(u.depenses)} des dépenses engagées</span>}
        </div>
        <div>
          <span className="tres-petit muet">Coût</span>
          <strong className="chiffres">{md(u.cout, 1)}</strong>
          <span className="tres-petit muet">électricité à {nombre(u.mwh, 0)} €/MWh (coût complet, euros de 2020)</span>
        </div>
        <div>
          <span className="tres-petit muet">Production attendue</span>
          <strong className="chiffres">{twh(production, 1)} par an</strong>
          <span className="tres-petit muet">{nombre(n.fiche.mw, 0)} MW · ≈ {foyers(production)}</span>
        </div>
      </div>
      <p className="tres-petit" style={{ margin: 0 }}>
        Un EPR2 ne fait baisser la facture d'énergie que si son électricité trouve preneur : en France (voitures, chauffage, usines électrifiées) ou à l'étranger, dans la limite des lignes vers les voisins.
        {' '}Sans débouché, les réacteurs doivent moduler leur production. Le bilan de vos décisions est dans l'onglet Énergie et dans l'onglet Commerce extérieur.
      </p>
      {scene && <Vue3D modele="epr2" donnees={scene.donnees} titre={scene.titre} nomsVues={scene.nomsVues} hauteur={300} />}
      {allerNeuf && <div className="ligne"><button type="button" className="bouton petit" onClick={allerNeuf}>Gérer les nouveaux réacteurs</button></div>}
    </div>
  );
}

/** « 4 × 910 MW », ou le total quand les réacteurs du site sont de tailles différentes. */
function puissanceSite(liste) {
  if (!liste.length) return '';
  const mw = liste.map((x) => x.mw);
  if (Math.max(...mw) - Math.min(...mw) <= 40) return `${liste.length} × ${nombre(Math.max(...mw), 0)} MW`;
  return `${liste.length} réacteurs, ${nombre(mw.reduce((a, b) => a + b, 0), 0)} MW`;
}

// ======================================================================
// NOUVEAUX RÉACTEURS
// ======================================================================
const STATUTS_CHANTIER = { preparation: 'Préparation du site', chantier: 'En chantier', service: 'En service', projet: 'En projet' };

function Neuf({ partie, n, dec, changer, allerA, reacteurs }) {
  const construire = dec.construire ?? [];
  const abandonner = dec.abandonner ?? [];
  const possibles = n.sites.filter((s) => s.possible);
  const [siteId, setSiteId] = useState(possibles[0]?.id ?? n.sites[0]?.id);
  const site = n.sites.find((s) => s.id === siteId) ?? n.sites[0];
  const maxParTour = n.parametres.maxParTour;
  const plein = construire.length >= maxParTour;
  // Vue 3D du site choisi : réacteur suivi (emplacement) et, juste après une commande, son chantier en accéléré
  const [vue3d, setVue3d] = useState({ slot: null, commande: null });
  const bloc3d = useRef(null);
  const maintenant = partie.trimestre.annee + (partie.trimestre.t - 1) / 4 + 0.125;
  const scene = sceneSiteEPR2({ n, reacteurs, maintenant, siteId: site?.id, slot: vue3d.slot, commande: vue3d.commande });
  const choisirSite = (id) => { setSiteId(id); setVue3d({ slot: null, commande: null }); };
  // Amène la scène 3D au centre de l'écran : le bouton de commande est sous la fiche du
  // modèle, si bien que sans cela le chantier en accéléré se jouerait hors de la vue.
  // Le défilement attend l'affichage suivant : une commande ajoute la carte du chantier
  // au-dessus de la scène, ce qui la décale vers le bas
  const [defilement, setDefilement] = useState(0);
  useEffect(() => {
    if (!defilement) return;
    const cible = bloc3d.current?.querySelector?.('.visionneuse-scene') ?? bloc3d.current;
    const doux = !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    cible?.scrollIntoView?.({ behavior: doux ? 'smooth' : 'auto', block: 'center' });
  }, [defilement]);
  const montrer3D = () => setDefilement((k) => k + 1);
  const voir3D = (u) => {
    setSiteId(u.siteId);
    setVue3d({ slot: u.slot, commande: null });
    montrer3D();
  };
  const lancer = () => {
    const slot = `${site.id}-${n.horsProgramme.filter((c) => c.siteId === site.id).length + 1}`;
    changer({ construire: [...construire, site.id] });
    setVue3d({ slot, commande: Date.now() });
    montrer3D();
  };
  const retirer = (id) => {
    const i = construire.lastIndexOf(id);
    if (i >= 0) changer({ construire: construire.filter((_, k) => k !== i) });
  };
  const basculerAbandon = (id) => changer({ abandonner: abandonner.includes(id) ? abandonner.filter((x) => x !== id) : [...abandonner, id] });
  const f = n.fiche;
  const e = n.effets ?? {};
  const [objMin, objMax] = f.objectifCout;

  return (
    <div className="pile">
      <p className="petit" style={{ margin: 0 }}>
        Le programme EPR2 se vote dans l'onglet Réformes (six réacteurs, puis huit en option). Vous pouvez aussi lancer des réacteurs <strong>un par un</strong>, sur le site de votre choix :
        chacun a son coût, son calendrier et ses aléas. Plus la série est longue, moins chaque réacteur coûte et plus le chantier est court (effet de série).
      </p>

      <h4 style={{ margin: '0.3rem 0 0' }}>Le programme voté</h4>
      {n.programme.length === 0 ? (
        <p className="petit muet" style={{ margin: 0 }}>
          Aucun réacteur voté pour l'instant : la décision d'EDF du 10 décembre 2026 attend le vote du prêt de l'État. Faites adopter la réforme « Nouveaux réacteurs nucléaires EPR2 » pour lancer Penly (premier béton en 2029), et le plan « Puissance nucléaire » pour les huit suivants.
          {allerA && <> <button type="button" className="lien" onClick={() => allerA('reformes')}>Aller aux réformes</button></>}
        </p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="petit tableau-croissance">
            <thead><tr><th>Réacteur</th><th>Site</th><th className="nombre">Premier béton</th><th className="nombre">Mise en service</th><th>Statut</th><th className="nombre">Coût indicatif</th><th className="nombre">€/MWh</th><th><span className="visuellement-cache">Vue 3D</span></th></tr></thead>
            <tbody>
              {n.programme.map((u) => (
                <tr key={u.id}>
                  <td>EPR2 n° {u.rang}</td>
                  <td>{u.site}</td>
                  <td className="nombre chiffres">{an(u.beton)}</td>
                  <td className="nombre chiffres">{an(u.service)}</td>
                  <td>{STATUTS_CHANTIER[u.statut]}</td>
                  <td className="nombre chiffres">{md(u.coutAujourdhui, 1)}</td>
                  <td className="nombre chiffres">{nombre(u.mwh, 0)}</td>
                  <td><button type="button" className="lien" onClick={() => voir3D(u)} aria-label={`Voir en 3D : EPR2 n° ${u.rang}, ${u.site}`}>🏗️ 3D</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h4 style={{ margin: '0.3rem 0 0' }}>Vos réacteurs lancés un par un</h4>
      {n.horsProgramme.length === 0 ? (
        <p className="petit muet" style={{ margin: 0 }}>Aucun pour l'instant.</p>
      ) : (
        <ul className="liste-chantiers">
          {n.horsProgramme.map((c) => (
            <li key={c.id} className={`chantier-epr2 ${c.enPreparation ? 'en-preparation' : ''}`}>
              <div className="ligne espace">
                <strong>EPR2 de {c.site} <span className="tres-petit muet">({rangTexte(c.rang)} de la série)</span></strong>
                <span className="etiquette">{c.enPreparation ? 'Lancement en préparation' : STATUTS_CHANTIER[c.statut]}</span>
              </div>
              {!c.enPreparation && (
                <div className="jauge" role="progressbar" aria-label={`Dépenses engagées, EPR2 de ${c.site}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(c.avancement * 100)}>
                  <div style={{ width: `${Math.min(100, c.avancement * 100)}%` }} />
                </div>
              )}
              <span className="tres-petit">
                {c.enPreparation
                  ? `Coût prévu : ${md(c.coutAujourdhui, 1)}, dont 60 % prêtés par la Caisse des dépôts. `
                  : `${part(c.avancement)} des dépenses engagées : ${md(c.depenseAujourdhui, 1)} sur ${md(c.coutAujourdhui, 1)}${c.surcout > 0.005 ? ` (devis initial ${md(c.coutInitial, 1)}, ${signe(c.surcout * 100, 0, ' %')})` : ''}. `}
                Premier béton {an(c.beton)} · mise en service {an(c.service)}{c.retard > 0.01 ? ` (${ans(c.retard)} de retard)` : ''} · électricité à {nombre(c.mwh, 0)} €/MWh{c.mwh > c.mwhVise + 0.5 ? ` (${nombre(c.mwhVise, 0)} prévus)` : ''}.
              </span>
              {c.incidents?.length > 0 && (
                <details>
                  <summary className="tres-petit">{c.incidents.length} aléa{c.incidents.length > 1 ? 's' : ''} de chantier</summary>
                  <ul className="tres-petit" style={{ margin: '0.2rem 0 0', paddingLeft: '1.1rem' }}>
                    {c.incidents.map((x, i) => <li key={i}>{ans(x.retard)} de retard, {pct(x.surcout * 100, 0)} de surcoût</li>)}
                  </ul>
                </details>
              )}
              <div className="ligne">
                <button type="button" className="bouton petit" onClick={() => voir3D(c)}>🏗️ Voir le chantier en 3D</button>
                {c.enPreparation && <button type="button" className="bouton petit" onClick={() => retirer(c.siteId)}>Annuler ce lancement</button>}
                {c.peutAbandonner && (
                  <button type="button" className={`bouton petit ${abandonner.includes(c.id) ? 'actif' : 'danger'}`} onClick={() => basculerAbandon(c.id)}>
                    {abandonner.includes(c.id) ? 'Garder le projet' : 'Abandonner avant le premier béton'}
                  </button>
                )}
                {abandonner.includes(c.id) && <span className="tres-petit negatif">Abandon en préparation : {md(c.depenseAujourdhui, 2)} déjà dépensés seraient perdus.</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {n.abandonnes.length > 0 && (
        <p className="tres-petit muet" style={{ margin: 0 }}>Projets abandonnés : {n.abandonnes.map((c) => `${c.site} (${md(c.perdu, 2)} perdus)`).join(', ')}.</p>
      )}

      <fieldset className="pile choix-energie">
        <legend><strong>Lancer un nouveau réacteur</strong></legend>
        <label className="ligne" style={{ alignItems: 'center' }}>
          <span className="petit">Site :</span>
          <select value={site?.id} onChange={(ev) => choisirSite(ev.target.value)}>
            {n.sites.map((s) => <option key={s.id} value={s.id}>{s.nom} ({s.region}){s.possible ? '' : ' — indisponible'}</option>)}
          </select>
        </label>
        {scene && <Vue3D modele="epr2" donnees={scene.donnees} titre={scene.titre} nomsVues={scene.nomsVues} refBloc={bloc3d} />}
        {site && !site.possible && <p className="tres-petit muet" style={{ margin: 0 }}>{site.raison}</p>}
        {site?.possible && (
          <>
            <p className="petit" style={{ margin: 0 }}>
              Ce serait le <strong>{rangTexte(site.rang)} EPR2</strong> de la série. Premier béton vers <strong>{an(site.beton)}</strong>, {nombre(site.duree, 1)} ans de chantier, mise en service visée en <strong>{an(site.service)}</strong>.
              {' '}Coût : <strong className="chiffres">{md(site.coutAujourdhui, 1)}</strong> en euros d'aujourd'hui, dont {md(site.pret, 1)} prêtés par la Caisse des dépôts avec la garantie de l'État (comptés dans la dette publique).
              {site.note ? ` ${site.note}.` : ''}
            </p>
            <p className="tres-petit" style={{ margin: 0 }}>
              Coût complet de son électricité : <strong className="chiffres">{nombre(site.mwh, 0)} €/MWh</strong> (euros de 2020) grâce au prêt bonifié, {nombre(site.mwhSansPret, 0)} €/MWh sans lui.
              {' '}Objectif d'EDF : {objMin} à {objMax} €/MWh ; prix garanti à EDF : {f.financement.cfd} €/MWh de {f.financement.cfdEuros} pendant {f.financement.cfdDuree} ans, soit ≈ {nombre(n.cfd2020, 0)} € de 2020.
              {site.mwh > n.cfd2020 ? ' Au-dessus du prix garanti : la différence pèse sur EDF.' : ' Sous le prix garanti : EDF reverse l\'écart quand les prix de marché sont hauts.'}
            </p>
            <div className="ligne" style={{ alignItems: 'center' }}>
              <button type="button" className="bouton" disabled={plein} onClick={lancer}>Lancer ce réacteur</button>
              {plein && <span className="tres-petit muet">{maxParTour} lancements au plus par période : l'ingénierie et les autorisations ne suivent pas au-delà.</span>}
            </div>
          </>
        )}
        <p className="tres-petit muet" style={{ margin: 0 }}>
          Aléas : à chaque trimestre de chantier, environ {part(n.parametres.aleas.probabilite)} de risque d'un retard de six mois à un an et demi avec un surcoût (moins si la filière a assez de soudeurs et d'ingénieurs, plus au-delà de {n.parametres.aleas.seuilSimultanes} chantiers simultanés).
          Flamanville 3 a connu douze ans de retard ; l'EPR2 doit en tirer les leçons.
        </p>
      </fieldset>

      {((e.depenseChantiers ?? 0) + (e.depenseProgramme ?? 0)) > 0.05 && (
        <p className="petit" style={{ margin: 0 }}>
          Ce semestre, les chantiers d'EPR2 dépensent <strong className="chiffres">{md((e.depenseChantiers ?? 0) + (e.depenseProgramme ?? 0), 1)} par an</strong>
          {(e.depenseProgramme ?? 0) > 0.05 && (e.depenseChantiers ?? 0) > 0.05 ? ` (programme voté : ${md(e.depenseProgramme, 1)} ; réacteurs lancés un par un : ${md(e.depenseChantiers, 1)})` : (e.depenseProgramme ?? 0) > 0.05 ? ' (programme voté)' : ' (réacteurs lancés un par un)'}
          {' '}: environ <strong className="chiffres">{nombre(Math.round((e.emplois ?? 0) / 100) * 100, 0)} emplois</strong> et {signe(e.effetPIB ?? 0, 2, ' point')} de PIB à terme.
          {' '}Repère : jusqu'à 10 000 personnes au plus fort du chantier de la paire de Penly (préfecture de Normandie).
          {(e.effortEDF ?? 0) > 3 && ' EDF finance sa part (40 %) avec difficulté : sa santé financière se dégrade et ses dividendes baissent.'}
        </p>
      )}

      <details>
        <summary className="tres-petit">L'EPR2, une version améliorée de l'EPR</summary>
        <div className="pile" style={{ marginTop: '0.4rem' }}>
          <p className="tres-petit" style={{ margin: 0 }}>
            {nombre(f.mw, 0)} MW · {f.conception} · objectif : {f.objectifDuree} et {objMin} à {objMax} €/MWh de coût de production complet.
            {' '}Devis d'EDF : {nombre(f.devis.total, 1)} Md€ de {f.devis.euros} pour {f.devis.unites} réacteurs (hors financement ; {nombre(f.devis.precedent, 1)} Md€ dans l'estimation précédente), soit environ {f.devis.courants} Md€ courants.
            {' '}Financement : prêt de l'État (via la Caisse des dépôts) couvrant {part(f.financement.partPret)} du devis, plafonné à {f.financement.plafondPret} Md€, remboursé jusqu'en {f.financement.finPret} ; contrat pour différence de {f.financement.cfdDuree} ans à {f.financement.cfd} €/MWh de {f.financement.cfdEuros}.
            {' '}Calendrier : premier béton en {f.calendrier.premierBeton}, première mise en service en {f.calendrier.premiereMiseEnService}, {f.calendrier.rythme}.
          </p>
          <ul className="tres-petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {f.innovations.map((x) => <li key={x.nom}><strong>{x.nom}</strong> : {x.texte}</li>)}
          </ul>
          <p className="tres-petit muet" style={{ margin: 0 }}>Partenaires : {f.partenaires.join(', ')}.</p>
        </div>
      </details>
    </div>
  );
}

// ======================================================================
// COMBUSTIBLE ET DÉCHETS
// ======================================================================
const TITRES_CYCLE = {
  retraitement: 'Traitement du combustible usé à La Hague',
  piscine: 'Nouvelle piscine d\'entreposage d\'EDF',
  cigeo: 'Cigéo, le stockage géologique des déchets les plus radioactifs',
};

function Cycle({ partie, n, dec, changer }) {
  const c = n.cycle;
  const enVigueur = n.enVigueur;
  const voulu = dec.dechets ?? {};
  const maj = (cle, valeur) => {
    const suivant = { ...voulu };
    const actuel = cle === 'sec' ? !!enVigueur.sec : enVigueur[cle];
    if (valeur === actuel) delete suivant[cle]; else suivant[cle] = valeur;
    changer({ dechets: Object.keys(suivant).length ? suivant : undefined });
  };
  const secFait = enVigueur.sec && (enVigueur.ajoute?.sec ?? 0) > 0;
  const traj = c.trajectoire;

  return (
    <div className="pile">
      <p className="petit" style={{ margin: 0 }}>
        Les réacteurs déchargent chaque année environ <strong className="chiffres">{nombre(c.decharge, 0)} tonnes</strong> de combustible usé. La Hague en traite <strong className="chiffres">{nombre(c.traitement, 0)}</strong> :
        le plutonium revient en combustible MOX, les déchets ultimes sont vitrifiés. Le reste attend dans les piscines.
        {c.accumulation > 1
          ? ` Les piscines se remplissent de ${nombre(c.accumulation, 0)} tonnes par an : ${c.anneesMarge !== null ? `environ ${nombre(Math.max(0, c.anneesMarge), 1)} ans de place au rythme actuel, sans compter les agrandissements prévus (densification d'ici 2030, nouvelle piscine d'EDF)` : 'la place s\'épuise'}.`
          : ' Les piscines ne se remplissent plus.'}
      </p>
      {c.perte > 0 && (
        <p className="alerte critique petit" style={{ margin: 0 }}>
          Piscines pleines : EDF ne peut plus décharger tous ses réacteurs et doit en arrêter. {part(c.perte)} de la production nucléaire est perdue, d'où des importations d'électricité, des prix plus hauts et un manque à gagner pour EDF et l'État.
        </p>
      )}
      {c.incident && <p className="alerte petit" style={{ margin: 0 }}>Incident à l'usine de La Hague : le traitement tourne au ralenti pendant un an.</p>}

      <div className="grille-2">
        <div className="carte">
          <GraphiqueLignes titre="Place libre dans les piscines (projection)" unite="tonnes de combustible" decimales={0}
            etiquettes={traj.map((p) => String(p.annee))} reference={{ valeur: 0, libelle: 'saturation' }}
            series={[{ id: 'marge', nom: 'Place libre', valeurs: traj.map((p) => p.marge) }]} />
          <p className="tres-petit muet" style={{ margin: '0.4rem 0 0' }}>
            Projection sans aléa, avec vos choix et la production nucléaire attendue. {c.saturation ? `Saturation vers ${an(c.saturation)}.` : 'Pas de saturation avant 2050.'}
          </p>
        </div>
        <div className="pile">
          <ul className="petit" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            <li>Densification des piscines de La Hague : {c.densification > 0 ? `+${nombre(c.densification, 0)} t faites` : 'premier palier autorisé fin 2024, travaux 2027-2030'}{c.densification2 > 0 ? `, second palier +${nombre(c.densification2, 0)} t` : ''}.</li>
            <li>Nouvelle piscine d'EDF (6 500 t, 1,25 Md€) : {c.piscine.faite ? 'en service' : `prévue en ${an(c.piscine.date)}`}{c.piscine.retard > 0 ? ` (${ans(c.piscine.retard)} de retard)` : ''}.</li>
            <li>Entreposage à sec : {c.sec > 0 ? `${nombre(c.sec, 0)} t en conteneurs` : enVigueur.sec ? 'conteneurs commandés' : 'aucun'}.</li>
            <li>Uranium naturel économisé par le recyclage : <strong>{part(c.economieUranium)}</strong> ; besoin d'environ {nombre(c.besoinUranium, 0)} t par an, entièrement importées.</li>
            <li>Cigéo : coût de référence {md(c.cigeo.cout, 1)} (arrêté du 30 mars 2026 ; l'Andra donnait 26,1 à 37,5 Md€), phase industrielle pilote vers {an(c.cigeo.pilote)}{c.cigeo.retard > 0 ? ` (${ans(c.cigeo.retard)} de retard)` : ''}.</li>
          </ul>
        </div>
      </div>

      {['retraitement', 'piscine', 'cigeo'].map((cle) => (
        <fieldset key={cle} className="pile choix-energie">
          <legend><strong>{TITRES_CYCLE[cle]}</strong></legend>
          {n.decisionsCycle[cle].map((o) => {
            const verrou = cle === 'piscine' && c.piscine.faite;
            return (
              <label key={o.id} className="option-case">
                <input type="radio" name={`cycle-${cle}`} checked={(voulu[cle] ?? enVigueur[cle]) === o.id} disabled={verrou} onChange={() => maj(cle, o.id)} />
                <span>
                  <strong>{o.nom}</strong>{enVigueur[cle] === o.id && <span className="etiquette">en vigueur</span>}
                  <br /><span className="tres-petit muet">{o.texte}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      ))}
      <label className="option-case">
        <input type="checkbox" checked={voulu.sec ?? !!enVigueur.sec} disabled={secFait} onChange={(ev) => maj('sec', ev.target.checked)} />
        <span>
          <strong>Entreposer à sec</strong>{enVigueur.sec && <span className="etiquette">{secFait ? 'en service' : 'commandé'}</span>}
          <br /><span className="tres-petit muet">Des conteneurs blindés, comme aux États-Unis ou en Allemagne : 2 000 tonnes de place en plus en quatre ans, pour environ 0,5 Md€. Une solution d'attente que l'IRSN juge utile pour éviter la saturation.</span>
        </span>
      </label>
    </div>
  );
}

// ======================================================================
// LONG TERME
// ======================================================================
function LongTerme({ partie, n }) {
  const p = n.projection;
  const points = p.points;
  const series = [
    { id: 'total', nom: 'Total attendu', valeurs: points.map((x) => x.total) },
    { id: 'existant', nom: 'Parc actuel', valeurs: points.map((x) => x.existant) },
    { id: 'arret60', nom: 'Arrêt à 60 ans', valeurs: points.map((x) => x.arret60) },
    { id: 'nouveaux', nom: 'Nouveaux EPR2', valeurs: points.map((x) => x.nouveaux) },
  ];
  const cles = [2030, 2036, 2040, 2046, 2050, 2060, 2070];
  const lignes = cles.map((a) => points.find((x) => x.annee === a)).filter(Boolean);
  const aujourdhui = p.aujourdhui;
  const p2050 = points.find((x) => x.annee === 2050);

  return (
    <div className="pile">
      <GraphiqueLignes titre="Puissance nucléaire attendue" unite="GW" decimales={1} etiquettes={points.map((x) => String(x.annee))}
        reference={{ valeur: aujourdhui.total, libelle: 'aujourd\'hui' }} series={series} hauteur={240} />
      <p className="tres-petit muet" style={{ margin: 0 }}>
        « Parc actuel » : puissance attendue des réacteurs d'aujourd'hui, selon leurs chances d'autorisation ; « Arrêt à 60 ans » : s'ils fermaient tous à 60 ans ; « Nouveaux EPR2 » : programme voté et réacteurs lancés un par un (et petits réacteurs modulaires s'ils sont prévus).
      </p>
      <p className="petit" style={{ margin: 0 }}>
        <strong>{p.falaise.reacteurs} réacteurs ({nombre(p.falaise.gw, 1)} GW)</strong> atteignent 60 ans entre {p.falaise.debut} et {p.falaise.fin} : c'est la « falaise » du parc.
        {' '}Sans prolongation au-delà de 60 ans ni nouveaux réacteurs, la puissance tomberait à {nombre(p2050?.arret60 ?? 0, 0)} GW en 2050.
        {' '}En tenant compte des chances d'autorisation de l'ASNR à chaque réexamen, le parc actuel en garderait environ {nombre(p2050?.existant ?? 0, 0)} GW ; avec les nouveaux réacteurs, le total attendu atteint {nombre(p2050?.total ?? 0, 0)} GW.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table className="petit tableau-croissance">
          <thead><tr><th>Année</th><th className="nombre">Parc actuel (GW)</th><th className="nombre">Nouveaux (GW)</th><th className="nombre">Total (GW)</th><th className="nombre">Production (TWh)</th></tr></thead>
          <tbody>
            <tr><td>Aujourd'hui</td><td className="nombre chiffres">{nombre(aujourdhui.existant, 1)}</td><td className="nombre chiffres">{nombre(aujourdhui.nouveaux, 1)}</td><td className="nombre chiffres">{nombre(aujourdhui.total, 1)}</td><td className="nombre chiffres">{nombre(aujourdhui.production, 0)}</td></tr>
            {lignes.map((x) => (
              <tr key={x.annee}><td>{x.annee}</td><td className="nombre chiffres">{nombre(x.existant, 1)}</td><td className="nombre chiffres">{nombre(x.nouveaux, 1)}</td><td className="nombre chiffres">{nombre(x.total, 1)}</td><td className="nombre chiffres">{nombre(x.production, 0)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tres-petit muet" style={{ margin: 0 }}>
        « Espérance » : chaque réacteur compte pour sa probabilité d'être encore autorisé à la date indiquée (réexamens à 40, 50, 60 et 70 ans, fermeture à 80 ans au plus tard).
        Les programmes de prolongation relèvent ces chances ; un défaut générique ou un accident à l'étranger les ferait baisser. Un EPR2 met une quinzaine d'années entre la décision et la mise en service :
        les choix de ce mandat dessinent le parc de 2040 à 2100.
      </p>
    </div>
  );
}
