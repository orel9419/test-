import React, { useEffect, useMemo, useState } from 'react';
import { etatInstallation, suivreInstallation, installer } from '../installation.js';
import { fichierRacine } from '../emplacement.js';
import { PAYS_JOUABLES, PAYS_A_VENIR } from '../pays.js';
import { Jeu, useJeuPret } from '../chargement.js';
import { MODES } from '../../model/parametres.js';
import { SUCCES } from '../../engine/succes.js';
import { nombre, pct } from '../format.js';
import SalleTrophees from '../composants/SalleTrophees.jsx';
import Modale from '../composants/Modale.jsx';
import Perron from '../composants/Perron.jsx';
import Vignette from '../composants/Vignette.jsx';
import { lireTrophees, progressionTrophees, stockageNavigateur } from '../trophees.js';
import { lirePreference, ecrirePreference } from '../sauvegarde.js';
import { avancementCourt } from '../parties.js';
import { mouvementReduit } from '../options.js';
import { jouerSon } from '../sons.js';
import { tourDeJeu } from '../../engine/calendrier.js';
import { CAMPS, CAMP_DEFAUT } from '../../data/camps.js';
import { chiffresParlants, parSeconde } from '../../engine/concret.js';
import ChoixCamp from '../composants/ChoixCamp.jsx';
import Annonce from '../composants/Annonce.jsx';
import { IDENTITE } from '../../identite.js';

/** Réglages conseillés pour découvrir le jeu. */
const DEFAUT = { pays: 'france', mode: 'facile', calendrier: 'horizon2050', intensite: 'accentuee', role: 'chef_gouvernement', camp: CAMP_DEFAUT };
const ROLES = [
  { id: 'chef_gouvernement', nom: 'Premier ministre', lieu: 'Matignon', aide: 'Faire voter le budget et les réformes, survivre aux motions de censure.' },
  { id: 'president', nom: 'Président', lieu: 'Élysée', aide: 'Nommer le Premier ministre, dissoudre, convoquer un référendum, mener la diplomatie.' },
];
const AIDE_MODE = {
  facile: 'Pour découvrir : cabinet à vos côtés, prévisions exactes, aucune défaite, visite guidée.',
  intermediaire: 'Calibré sur les données réelles : censure, crise de la dette et élections peuvent vous faire tomber.',
  expert: 'Marchés nerveux, crises plus fréquentes, opinion volatile, aucun conseil : score majoré.',
};
const CALENDRIERS = {
  horizon2050: { nom: 'Jusqu\'en 2050', texte: '49 tours de six mois, toutes les élections à leur date. C\'est là que les réformes lentes (retraites, dette, climat) montrent leurs effets.' },
  reel: { nom: 'Un mandat, calendrier réel', texte: 'La partie s\'arrête à la première grande élection perdue, ou à la fin du mandat en cours.' },
  mandat_complet: { nom: 'Un mandat complet', texte: 'On suppose que votre camp conserve le pouvoir : l\'élection juge votre bilan en fin de mandat.' },
};
const INTENSITES = {
  accentuee: { nom: 'Accentués', texte: 'Effets des réformes doublés sur l\'emploi, la croissance, les émissions et l\'influence. Le coût budgétaire reste réaliste.' },
  realiste: { nom: 'Réalistes', texte: 'Calibrage prudent, proche des études économiques : effets modestes et lents.' },
};
const CLE_CHOIX = 'cdg:choix-rapide';

/** Derniers choix de l'accueil, mémorisés dans le navigateur (valeurs inconnues ignorées). */
function choixMemorise() {
  let c = {};
  try { c = JSON.parse(lirePreference(CLE_CHOIX) || '{}') || {}; } catch { c = {}; }
  const parmi = (v, valeurs, sinon) => (valeurs.includes(v) ? v : sinon);
  return {
    pays: parmi(c.pays, Object.keys(PAYS_JOUABLES), DEFAUT.pays),
    role: parmi(c.role, ROLES.map((r) => r.id), DEFAUT.role),
    mode: parmi(c.mode, Object.keys(AIDE_MODE), DEFAUT.mode),
    camp: parmi(c.camp, Object.keys(CAMPS), DEFAUT.camp),
    calendrier: parmi(c.calendrier, Object.keys(CALENDRIERS), DEFAUT.calendrier),
    intensite: parmi(c.intensite, Object.keys(INTENSITES), DEFAUT.intensite),
  };
}

/** Vrai sur un écran étroit (suit les changements de taille et d'orientation). */
function useEtroit(largeur = 860) {
  const requete = `(max-width: ${largeur}px)`;
  const lire = () => { try { return window.matchMedia(requete).matches; } catch { return false; } };
  const [etroit, setEtroit] = useState(lire);
  useEffect(() => {
    let m;
    try { m = window.matchMedia(requete); } catch { return undefined; }
    const suivre = () => setEtroit(m.matches);
    m.addEventListener?.('change', suivre);
    return () => m.removeEventListener?.('change', suivre);
  }, [requete]);
  return etroit;
}

/** Une rangée de choix exclusifs, au clavier comme au doigt. */
function Choix({ libelle, options, valeur, onChoisir, classe = '' }) {
  return (
    <div className={`accueil-choix ${classe}`} role="radiogroup" aria-label={libelle}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={valeur === o.id} className={valeur === o.id ? 'choisi' : ''} title={o.aide} onClick={() => { jouerSon('clic'); onChoisir(o.id); }}>
          {o.icone && <span className="accueil-choix-icone" aria-hidden="true">{o.icone}</span>}<span><strong>{o.nom}</strong>{o.detail && <small>{o.detail}</small>}</span>
        </button>
      ))}
    </div>
  );
}

/** Écran d'accueil : la cour du palais, les choix essentiels et un seul grand bouton. */
export default function Accueil({ onDemarrer, sauvegarde, onReprendre, onImporter, onColler, onCode = null, onOptions, onAPropos, onExpress, onHangar, message, fiches = [], onMesParties, onReprendreFiche, sons = true, onSons }) {
  const etroit = useEtroit();
  const [choix, setChoix] = useState(choixMemorise);
  const [code, setCode] = useState('');
  const [nouvelle, setNouvelle] = useState(!sauvegarde);
  const [fenetre, setFenetre] = useState(null); // 'camp' | 'reglages' | 'trophees'
  const [depart, setDepart] = useState(false);
  const regler = (x) => setChoix((c) => ({ ...c, ...x }));
  const { pays, role, mode, camp, calendrier, intensite } = choix;
  const france = pays === 'france';
  // Le palais montré est celui de la partie en cours, ou celui des choix affichés
  const lieu = sauvegarde && !nouvelle ? { pays: sauvegarde.partie.pays, role: sauvegarde.partie.role } : { pays, role };
  const palais = lieu.pays === 'france' ? (lieu.role === 'president' ? 'elysee' : 'matignon') : lieu.pays;
  const trophees = useMemo(() => progressionTrophees(lireTrophees(stockageNavigateur()), SUCCES.length), [fenetre]);
  const titreRole = france ? ROLES.find((r) => r.id === role).nom : PAYS_JOUABLES[pays].role;

  /** Les portes s'ouvrent, puis la partie commence. */
  const entrer = (suite) => {
    if (depart) return;
    if (mouvementReduit()) { suite(); return; }
    jouerSon('passage');
    setDepart(true);
    setTimeout(() => { suite(); setDepart(false); }, 760);
  };
  const commencer = () => {
    ecrirePreference(CLE_CHOIX, JSON.stringify(choix));
    entrer(() => onDemarrer({ pays, mode, calendrier, intensite, role: france ? role : 'chef_gouvernement', camp: france ? camp : undefined, code }));
  };
  const autres = fiches.filter((f) => f.id !== sauvegarde?.lien?.id).slice(0, 2);

  return (
    <div className={`accueil ${depart ? 'depart' : ''}`}>
      <section className={`accueil-scene accueil-${palais}`}>
        <Perron pays={lieu.pays} palais={palais} cadrage={etroit ? 'serre' : 'large'} />
        <div className="accueil-outils">
          {onSons && <button type="button" onClick={onSons} aria-pressed={sons} aria-label="Sons" title={sons ? 'Couper les sons' : 'Activer les sons'}>{sons ? '🔊' : '🔇'}</button>}
          <button type="button" onClick={onOptions} aria-label="Options" title="Options">⚙️</button>
        </div>
        <div className="accueil-panneau">
          <header>
            <h1>{IDENTITE.nom}</h1>
            <p className="accueil-accroche">La voiture s'arrête, la presse attend. Le pays est à vous.</p>
          </header>
          {sauvegarde && !nouvelle ? (
            <div className="accueil-reprise">
              <button type="button" className="bouton-jouer" onClick={() => entrer(onReprendre)}>
                <strong>Reprendre ma partie</strong>
                <small>{sauvegarde.lien?.nom ? `« ${sauvegarde.lien.nom} », ` : ''}{PAYS_JOUABLES[sauvegarde.partie.pays]?.nom}, {sauvegarde.partie.tour > 1 ? `tour ${tourDeJeu(sauvegarde.partie)}` : 'début de partie'}, sauvegardée le {new Date(sauvegarde.date).toLocaleDateString('fr-FR')}</small>
              </button>
              {autres.map((f) => (
                <button key={f.id} type="button" className="bouton-verre" onClick={() => onReprendreFiche(f)} title={f.fige ? 'Repartir de cette copie figée' : 'Reprendre cette partie'}>
                  <span className="nom-partie">{f.fige ? '📌 ' : ''}{f.nom}</span> <small>{avancementCourt(f.resume)}</small>
                </button>
              ))}
              <button type="button" className="bouton-verre centre" onClick={() => setNouvelle(true)}>Nouvelle partie</button>
            </div>
          ) : (
            <div className="accueil-reglages">
              <Choix libelle="Pays" classe="trois" valeur={pays} onChoisir={(p) => regler({ pays: p })} options={Object.entries(PAYS_JOUABLES).map(([id, p]) => ({ id, nom: p.nom, icone: p.drapeau }))} />
              {france && <Choix libelle="Votre rôle" classe="deux" valeur={role} onChoisir={(r) => regler({ role: r })} options={ROLES.map((r) => ({ id: r.id, nom: r.nom, detail: r.lieu, aide: r.aide }))} />}
              <Choix libelle="Difficulté" classe="trois compact" valeur={mode} onChoisir={(m) => regler({ mode: m })} options={Object.keys(AIDE_MODE).map((m) => ({ id: m, nom: MODES[m].nom, aide: AIDE_MODE[m] }))} />
              <p className="accueil-aide">{AIDE_MODE[mode]}</p>
              <button type="button" className="bouton-jouer" onClick={commencer}>
                <strong>Prendre mes fonctions</strong>
                <small>{titreRole}{france ? `, ${CAMPS[camp].court}` : ''}, {calendrier === 'horizon2050' ? 'jusqu\'en 2050' : CALENDRIERS[calendrier].nom.toLowerCase()}</small>
              </button>
              <div className="accueil-liens">
                {france && <button type="button" onClick={() => setFenetre('camp')}>Changer de camp</button>}
                <button type="button" onClick={() => setFenetre('reglages')}>Plus de réglages</button>
                {sauvegarde && <button type="button" onClick={() => setNouvelle(false)}>Reprendre ma partie</button>}
                {!sauvegarde && onCode && <button type="button" onClick={onCode}>Reprendre avec un code</button>}
              </div>
            </div>
          )}
        </div>
        <div className="accueil-voile" aria-hidden="true" />
      </section>

      {message && <div className="alerte accueil-large" role="status">{message}</div>}

      <nav className="accueil-modes accueil-large" aria-label="Autres façons de jouer">
        {onExpress && <TuileMode ton="industrie" icone={<Eclair />} nom="Mode Express" texte="Trois minutes, des choix à la volée." onClick={() => onExpress(false)} />}
        {onExpress && <TuileMode ton="opinion" icone={<Page />} nom="Défi du jour" texte="La même partie pour tout le monde." onClick={() => onExpress(true)} />}
        {onHangar && <TuileMode ton="diplomatie" icone={<Avion />} nom="Hangar 3D" texte="Armées et palais, à faire tourner." onClick={onHangar} />}
        <TuileMode ton="economie" icone={<Coupe />} nom="Trophées" texte={`${trophees.obtenus} sur ${trophees.total} obtenus.`} onClick={() => setFenetre('trophees')} />
        {onMesParties && <TuileMode ton="direction" icone={<Classeur />} nom="Mes parties" texte={fiches.length ? `${fiches.length} enregistrée${fiches.length > 1 ? 's' : ''} : reprendre, comparer.` : 'Enregistrer, reprendre, comparer.'} onClick={onMesParties} />}
      </nav>

      <EtatDuPays pays={pays} role={role} camp={camp} />
      <Annonce id="jeu-accueil" />
      <TroisGestes />
      <Installation />

      <div className="ligne pied-accueil accueil-large">
        <label className="bouton">Importer une partie<input type="file" accept="application/json,.json" onChange={onImporter} hidden /></label>
        {onColler && <button type="button" className="bouton" onClick={onColler}>Coller une sauvegarde</button>}
        {onCode && <button type="button" className="bouton" onClick={onCode}>Reprendre avec un code</button>}
        <button type="button" className="bouton" onClick={onAPropos}>À propos et vie privée</button>
      </div>

      {fenetre === 'trophees' && <SalleTrophees onFermer={() => setFenetre(null)} />}
      {fenetre === 'camp' && (
        <Modale titre="Votre camp politique" onFermer={() => setFenetre(null)} largeur={600}>
          <p className="petit muet" style={{ margin: 0 }}>Une orientation, ou directement un parti. L'Assemblée reste celle élue en 2024 : votre choix change vos soutiens, vos adversaires et votre point de départ en 2027.</p>
          <ChoixCamp camp={camp} onChoisir={(c) => regler({ camp: c })} role={role} />
          <button type="button" className="bouton principal" onClick={() => setFenetre(null)}>Choisir {CAMPS[camp].court}</button>
        </Modale>
      )}
      {fenetre === 'reglages' && (
        <Modale titre="Plus de réglages" onFermer={() => setFenetre(null)} largeur={600}>
          <Reglage titre="Durée de la partie" valeurs={CALENDRIERS} valeur={calendrier} onChoisir={(c) => regler({ calendrier: c })} />
          <Reglage titre="Effets des réformes" valeurs={INTENSITES} valeur={intensite} onChoisir={(i) => regler({ intensite: i })} />
          <label className="reglage-code">
            <strong>Code de partie (facultatif)</strong>
            <span className="petit muet">Avec le même code et les mêmes décisions, vous vivrez les mêmes événements qu'un ami.</span>
            <input type="text" value={code} onChange={(ev) => setCode(ev.target.value)} placeholder="Exemple : K3J9F2" maxLength={40} autoComplete="off" />
          </label>
          <button type="button" className="bouton principal" onClick={() => setFenetre(null)}>C'est noté</button>
        </Modale>
      )}
    </div>
  );
}

function Reglage({ titre, valeurs, valeur, onChoisir }) {
  return (
    <fieldset className="reglage">
      <legend>{titre}</legend>
      {Object.entries(valeurs).map(([id, v]) => (
        <label key={id} className={`reglage-choix ${valeur === id ? 'choisi' : ''}`}>
          <input type="radio" name={titre} checked={valeur === id} onChange={() => onChoisir(id)} />
          <span><strong>{v.nom}</strong><span className="petit muet">{v.texte}</span></span>
        </label>
      ))}
    </fieldset>
  );
}

/* --- Tuiles des autres façons de jouer ---------------------------------------- */
const Icone = ({ children }) => <svg viewBox="0 0 64 64" aria-hidden="true">{children}</svg>;
const Eclair = () => <Icone><circle cx="32" cy="34" r="22" className="t-fond" /><path d="M32 12v-6M25 5h14" className="t-trait" /><path d="M36 17 22 37h9l-4 14 15-21h-9Z" className="t-vif" /></Icone>;
const Page = () => { const j = new Date(); return <Icone><rect x="9" y="11" width="46" height="45" rx="6" className="t-fond" /><path d="M9 17a6 6 0 0 1 6-6h34a6 6 0 0 1 6 6v8H9Z" className="t-vif" /><path d="M21 6v10M43 6v10" className="t-trait" /><text x="32" y="48" textAnchor="middle" className="t-texte">{j.getDate()}</text></Icone>; };
const Avion = () => <Icone><circle cx="32" cy="32" r="25" className="t-fond" /><path d="M32 7c3 5 4 11 4 17l19 14v5l-19-5-1 10 7 5v4l-10-2-10 2v-4l7-5-1-10-19 5v-5l19-14c0-6 1-12 4-17Z" className="t-vif" /></Icone>;
const Coupe = () => <Icone><path d="M18 10h28v14c0 10-6 17-14 17s-14-7-14-17Z" className="t-vif" /><path d="M18 14H8c0 11 4 17 12 18M46 14h10c0 11-4 17-12 18" className="t-trait" /><path d="M28 40h8v9h-8Z" className="t-vif" /><path d="M20 49h24v7H20Z" className="t-fond" /></Icone>;
const Classeur = () => <Icone><path d="M6 18a5 5 0 0 1 5-5h14l6 6h22a5 5 0 0 1 5 5v5H6Z" className="t-vif" /><path d="M6 26h52v22a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5Z" className="t-fond" /><path d="M17 36h30M17 43h20" className="t-trait" /></Icone>;

function TuileMode({ ton, icone, nom, texte, onClick }) {
  return <button type="button" className={`tuile-mode domaine-${ton}`} onClick={onClick}>{icone}<span><strong>{nom}</strong><small>{texte}</small></span></button>;
}

/** Les chiffres réels du pays au jour des données, et la dette qui court pendant la lecture. */
function EtatDuPays({ pays, role, camp }) {
  const pret = useJeuPret(); // les chiffres viennent du moteur, qui arrive juste après l'accueil
  const p = useMemo(() => (pret ? Jeu.creerPartie({ pays, donnees: Jeu.PAYS[pays].donnees, contexte: Jeu.contexte, mode: 'facile', graine: 1, calendrier: 'horizon2050', role: pays === 'france' ? role : 'chef_gouvernement', camp: pays === 'france' ? camp : undefined, rythme: 'semestre' }) : null), [pret, pays, role, camp]);
  const parlant = p ? chiffresParlants(p) : {};
  const date = p && new Date(Jeu.PAYS[pays].donnees.meta.derniere_mise_a_jour).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const faits = [
    { nom: 'Dette publique', valeur: p && pct(p.finances.detteRatio, 0), detail: 'du PIB', concret: parlant.dette },
    { nom: 'Déficit', valeur: p && pct(p.finances.deficitRatio, 1), detail: 'du PIB', concret: parlant.deficit },
    { nom: 'Chômage', valeur: p && pct(p.macro.chomage, 1), detail: 'des actifs', concret: parlant.chomage },
    { nom: 'Inflation', valeur: p && pct(p.macro.inflation, 1), detail: 'sur un an', concret: parlant.inflation },
    { nom: 'Votre popularité', valeur: p && pct(p.social.popularite, 0), detail: 'd\'opinions favorables', concret: parlant.popularite },
  ];
  return (
    <section className="accueil-etat accueil-large" aria-labelledby="titre-etat" aria-busy={!p}>
      <h2 id="titre-etat">Le pays qui vous attend</h2>
      <p className="muet">{PAYS_JOUABLES[pays].nom}, situation réelle{date ? ` au ${date}` : ''}. Votre partie démarre d'ici.</p>
      <dl className={`accueil-faits ${p ? '' : 'en-attente'}`}>
        {faits.map((f) => <div key={f.nom}><dt>{f.nom}</dt><dd><strong>{f.valeur ?? '…'}</strong> <span>{f.detail}</span></dd>{f.concret && <dd className="petit muet">{f.concret}</dd>}</div>)}
      </dl>
      {p && <Compteur key={pays} rythme={parSeconde(p.finances.deficit)} devise={p.statique.devise ?? '€'} />}
      <p className="petit muet">Bientôt : {PAYS_A_VENIR.map((x) => `${x.drapeau} ${x.nom}`).join(', ')}.</p>
    </section>
  );
}

/** Ce que le déficit ajoute à la dette depuis l'ouverture de la page. */
function Compteur({ rythme, devise }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const debut = performance.now();
    const h = setInterval(() => setT((performance.now() - debut) / 1000), 1000);
    return () => clearInterval(h);
  }, []);
  return <p className="accueil-compteur">Depuis que cette page est ouverte, le déficit a ajouté <strong className="chiffres">{nombre(Math.round((t * rythme) / 10) * 10, 0)} {devise}</strong> à la dette.</p>;
}

/** Un tour de jeu en trois images. */
function TroisGestes() {
  return (
    <section className="accueil-large" aria-labelledby="titre-gestes">
      <h2 id="titre-gestes">Un semestre en trois gestes</h2>
      <div className="accueil-gestes">
        <article><Vignette scene="sommet" /><div><h3>Trancher</h3><p>Une crise, un contrat, un sommet : votre cabinet vous présente chaque dossier et ce que chaque choix coûtera.</p></div></article>
        <article><MiniChambre /><div><h3>Convaincre</h3><p>Budget et réformes passent au vote, groupe par groupe. Sans majorité, il reste le compromis ou le 49.3.</p></div></article>
        <article><MiniSoiree /><div><h3>Durer</h3><p>À 20 heures, les résultats s'affichent. Les électeurs jugent le pays que vous laissez, jusqu'en 2050.</p></div></article>
      </div>
    </section>
  );
}

const CAMPS_SIEGES = ['#c0392b', '#d9688a', '#4f9d5a', '#e8b23a', '#f0a13c', '#3b78c4', '#8098f8'];
function MiniChambre() {
  const sieges = [];
  for (let r = 0; r < 6; r++) { const n = 13 + r * 4; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / (n - 1)); sieges.push([240 + (46 + r * 13) * Math.cos(a), 126 - (46 + r * 13) * Math.sin(a), CAMPS_SIEGES[Math.min(6, Math.floor((i / n) * 7))], r * 0.05 + (i / n) * 0.9]); } }
  return (
    <svg viewBox="0 0 480 140" className="vignette" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="480" height="140" fill="#16213f" /><path d="M0 140V60Q240-60 480 60v80Z" fill="#1f2d55" />
      {sieges.map(([x, y, c, d], i) => <circle key={i} className="mini-siege" style={{ animationDelay: `${d.toFixed(2)}s` }} cx={x.toFixed(1)} cy={y.toFixed(1)} r="4.600" fill={c} />)}
      <path d="M214 140v-24h52v24Z" fill="#d9b25f" /><path d="M222 116v-9h36v9Z" fill="#b98f3e" />
    </svg>
  );
}
function MiniSoiree() {
  return (
    <svg viewBox="0 0 480 140" className="vignette" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="480" height="140" fill="#2a1740" /><circle cx="110" cy="20" r="110" fill="#4a2468" /><circle cx="390" cy="130" r="120" fill="#3c1f5c" />
      <rect x="92" y="22" width="296" height="92" rx="8" fill="#0f1730" stroke="#d9b25f" strokeWidth="3" />
      <path d="M118 96V60h64v36Z" fill="#e8b23a" className="mini-barre" /><path d="M208 96V74h64v22Z" fill="#8098f8" className="mini-barre" /><path d="M298 96V84h64v12Z" fill="#d9688a" className="mini-barre" />
      <text x="150" y="52" textAnchor="middle" className="mini-chiffre">51</text><text x="240" y="66" textAnchor="middle" className="mini-chiffre">33</text><text x="330" y="77" textAnchor="middle" className="mini-chiffre">16</text>
      <path d="M0 140v-8h480v8Z" fill="#c0322f" />
    </svg>
  );
}

/** Proposition d'installer le jeu comme une application (écran d'accueil, plein écran, hors connexion). */
function Installation() {
  const [etat, setEtat] = useState(etatInstallation);
  const [ferme, setFerme] = useState(false);
  useEffect(() => suivreInstallation(() => setEtat(etatInstallation())), []);
  if (ferme || etat.installee || etat.integree || (!etat.possible && !etat.ios)) return null;
  return (
    <div className="carte installation ligne espace accueil-large">
      <div className="ligne" style={{ flexWrap: 'nowrap' }}>
        <img src={fichierRacine('icones/icone-192.png')} alt="" width="44" height="44" style={{ borderRadius: 10 }} />
        <div>
          <strong>Installer l'application</strong>
          <div className="petit muet">{etat.ios ? 'Sur iPhone ou iPad : touchez le bouton Partager, puis « Sur l\'écran d\'accueil ».' : 'Icône sur l\'écran d\'accueil, plein écran et jeu hors connexion.'}</div>
        </div>
      </div>
      <div className="ligne">
        {etat.possible && <button type="button" className="bouton principal" onClick={() => installer()}>Installer</button>}
        <button type="button" className="bouton" onClick={() => setFerme(true)}>Plus tard</button>
      </div>
    </div>
  );
}
