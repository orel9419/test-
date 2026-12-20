import React, { useEffect, useMemo, useState } from 'react';
import { etatInstallation, suivreInstallation, installer } from '../installation.js';
import { fichierRacine } from '../emplacement.js';
import { PAYS, PAYS_A_VENIR } from '../donnees.js';
import { MODES } from '../../model/parametres.js';
import { SUCCES } from '../../engine/succes.js';
import { pct } from '../format.js';
import SalleTrophees from '../composants/SalleTrophees.jsx';
import { lireTrophees, progressionTrophees, stockageNavigateur } from '../trophees.js';
import { lirePreference, ecrirePreference } from '../sauvegarde.js';
import { avancementCourt } from '../parties.js';
import { tourDeJeu } from '../../engine/calendrier.js';
import { CAMPS, CAMP_DEFAUT } from '../../engine/index.js';
import ChoixCamp from '../composants/ChoixCamp.jsx';

/** Partie rapide : réglages conseillés pour découvrir le jeu. */
const RAPIDE = { pays: 'france', mode: 'facile', calendrier: 'horizon2050', intensite: 'accentuee', role: 'chef_gouvernement' };

/** Choix du rôle en un clic, dès l'accueil. */
const ROLES = [
  { id: 'chef_gouvernement', icone: '🏛️', nom: 'Premier ministre', lieu: 'Matignon', texte: 'Faire voter le budget et les réformes, survivre aux motions de censure.' },
  { id: 'president', icone: '🇫🇷', nom: 'Président de la République', lieu: 'Élysée', texte: 'Nommer le Premier ministre, dissoudre, convoquer un référendum, la diplomatie.' },
];
const ICONES_MODE = { facile: '🌱', intermediaire: '⚖️', expert: '🔥' };
const AIDE_MODE = {
  facile: 'Pour découvrir : conseiller, prévisions exactes, aucune défaite, tour annulable, visite guidée.',
  intermediaire: 'Calibré sur les données réelles : censure, crise de la dette et élections peuvent vous faire tomber.',
  expert: 'Marchés nerveux, plus de crises, opinion volatile, aucun conseiller : score majoré.',
};
const CLE_CHOIX = 'cdg:choix-rapide';
/** Derniers rôle, camp et difficulté choisis (mémorisés dans le navigateur). */
function choixMemorise() {
  try {
    const c = JSON.parse(lirePreference(CLE_CHOIX) || '{}') || {};
    return {
      role: ROLES.some((r) => r.id === c.role) ? c.role : RAPIDE.role,
      mode: ['facile', 'intermediaire', 'expert'].includes(c.mode) ? c.mode : RAPIDE.mode,
      camp: CAMPS[c.camp] ? c.camp : CAMP_DEFAUT,
    };
  } catch {
    return { role: RAPIDE.role, mode: RAPIDE.mode, camp: CAMP_DEFAUT };
  }
}
/** Mention courte du camp (« PS, scénario fictif »). */
const mentionCamp = (id) => `${CAMPS[id].court}${CAMPS[id].reel ? ', situation réelle' : CAMPS[id].coalition === 'centrale' ? '' : ', scénario fictif'}`;

/** Écran d'accueil : démarrage rapide, ou partie personnalisée (pays, mode, calendrier, rôle, code). */
export default function Accueil({ onDemarrer, sauvegarde, onReprendre, onImporter, onColler, onOptions, onAPropos, onExpress, onHangar, message, fiches = [], onMesParties, onReprendreFiche }) {
  const [perso, setPerso] = useState(false);
  const [salle, setSalle] = useState(false);
  const [roleRapide, setRoleRapide] = useState(() => choixMemorise().role);
  const [modeRapide, setModeRapide] = useState(() => choixMemorise().mode);
  const [campRapide, setCampRapide] = useState(() => choixMemorise().camp);
  const roleChoisi = ROLES.find((r) => r.id === roleRapide) ?? ROLES[0];
  const commencer = () => { ecrirePreference(CLE_CHOIX, JSON.stringify({ role: roleRapide, mode: modeRapide, camp: campRapide })); onDemarrer({ ...RAPIDE, role: roleRapide, mode: modeRapide, camp: campRapide }); };
  const trophees = useMemo(() => progressionTrophees(lireTrophees(stockageNavigateur()), SUCCES.length), [salle]);
  const [code, setCode] = useState('');
  const [pays, setPays] = useState('france');
  const [mode, setMode] = useState('intermediaire');
  const [calendrier, setCalendrier] = useState('horizon2050');
  const [role, setRole] = useState('chef_gouvernement');
  const [intensite, setIntensite] = useState('accentuee');
  const [camp, setCamp] = useState(() => choixMemorise().camp);
  const d = PAYS[pays].donnees;
  const dateDonnees = new Date(PAYS.france.donnees.meta.derniere_mise_a_jour).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return (
    <div className="accueil pile">
      <section className="accueil-hero">
        <div className="pile">
          <h1>🏛️ Chef de gouvernement</h1>
          <p className="accroche">Prenez les commandes d'un pays réel. Budget, réformes, Parlement, opinion, marchés : chaque décision a un prix, et les électeurs jugent.</p>
          <ul className="atouts">
            <li><span aria-hidden="true">📊</span> La situation réelle de {dateDonnees} : dette, déficit, chômage, notes des agences, rapports de force au Parlement.</li>
            <li><span aria-hidden="true">🗳️</span> Des votes crédibles : majorités texte par texte, 49.3, censure, contrôle du Conseil constitutionnel.</li>
            <li><span aria-hidden="true">⏳</span> Jusqu'en 2050 : retraites, dette, climat, et une élection tous les cinq ans.</li>
          </ul>
        </div>
        <div className="accueil-actions pile">
          {sauvegarde && (
            <>
              <button type="button" className="bouton principal grand" onClick={onReprendre}>▶ Reprendre ma partie</button>
              <span className="tres-petit muet">{sauvegarde.lien?.nom ? `« ${sauvegarde.lien.nom} » · ` : ''}{PAYS[sauvegarde.partie.pays]?.donnees.meta.nom}, {sauvegarde.partie.tour > 1 ? `tour ${tourDeJeu(sauvegarde.partie)}` : 'début de partie'} · sauvegardée le {new Date(sauvegarde.date).toLocaleDateString('fr-FR')}</span>
            </>
          )}
          {onMesParties && fiches.length > 0 && (
            <div className="accueil-parties pile">
              <button type="button" className="bouton" onClick={onMesParties}>📂 Mes parties ({fiches.length}) : reprendre, comparer</button>
              {fiches.filter((f) => f.id !== sauvegarde?.lien?.id).slice(0, 3).map((f) => (
                <button key={f.id} type="button" className="bouton petit partie-recente" onClick={() => onReprendreFiche(f)} title={f.fige ? 'Repartir de cette copie figée' : 'Reprendre cette partie'}>
                  <span aria-hidden="true">{f.fige ? '📌' : '▶'}</span> <span className="nom-partie">{f.nom}</span> <span className="tres-petit muet">{avancementCourt(f.resume)}</span>
                </button>
              ))}
            </div>
          )}
          <div className="choix-rapide" role="group" aria-labelledby="titre-choix-rapide">
            <p id="titre-choix-rapide" className="choix-rapide-titre">{sauvegarde ? 'Ou une nouvelle partie : votre rôle' : 'Votre rôle'}</p>
            <div className="choix-roles">
              {ROLES.map((r) => (
                <button key={r.id} type="button" className={`carte-role ${roleRapide === r.id ? 'choisie' : ''}`} aria-pressed={roleRapide === r.id} onClick={() => setRoleRapide(r.id)}>
                  <span className="carte-role-icone" aria-hidden="true">{r.icone}</span>
                  <strong>{r.nom}</strong>
                  <span className="carte-role-lieu">{r.lieu}</span>
                  <span className="carte-role-texte">{r.texte}</span>
                </button>
              ))}
            </div>
            <p className="choix-rapide-titre">Votre camp : une orientation, ou directement un parti</p>
            <ChoixCamp camp={campRapide} onChoisir={setCampRapide} role={roleRapide} />
            <p className="choix-rapide-titre">Difficulté</p>
            <div className="choix-difficulte" role="radiogroup" aria-label="Difficulté">
              {['facile', 'intermediaire', 'expert'].map((m) => (
                <button key={m} type="button" role="radio" aria-checked={modeRapide === m} className={`pastille-mode ${modeRapide === m ? 'choisie' : ''}`} onClick={() => setModeRapide(m)}>
                  <span aria-hidden="true">{ICONES_MODE[m]}</span> {MODES[m].nom}
                </button>
              ))}
            </div>
            <p className="tres-petit muet choix-difficulte-aide">{AIDE_MODE[modeRapide]}</p>
            <button type="button" className={`bouton grand ${sauvegarde ? '' : 'principal'}`} onClick={commencer}>▶ {sauvegarde ? 'Nouvelle partie' : 'Jouer maintenant'} : {roleChoisi.nom} ({CAMPS[campRapide].court})</button>
            <span className="tres-petit muet">France · camp {mentionCamp(campRapide)} · jusqu'en 2050 · mode {MODES[modeRapide].nom}{modeRapide === 'facile' ? ', avec visite guidée' : ''}</span>
          </div>
          {onExpress && (
            <div className="accueil-express">
              <button type="button" className="bouton grand bouton-express" onClick={() => onExpress(false)}>⚡ Mode Express · 3 min</button>
              <button type="button" className="bouton" onClick={() => onExpress(true)}>📅 Défi du jour</button>
            </div>
          )}
          {onHangar && <button type="button" className="bouton" onClick={onHangar}>🛩️ Hangar 3D : armées et palais de la République</button>}
          <button type="button" className="bouton" onClick={() => setSalle(true)}>🏆 Salle des trophées <span className="muet">({trophees.obtenus}/{trophees.total})</span></button>
          <button type="button" className="bouton" onClick={() => setPerso((x) => !x)} aria-expanded={perso}>⚙ {perso ? 'Masquer la personnalisation' : 'Personnaliser la partie'}</button>
        </div>
      </section>
      {salle && <SalleTrophees onFermer={() => setSalle(false)} />}

      <Installation />
      {message && <div className="alerte" role="status">{message}</div>}

      {perso && (<>
      <h2>1. Choisissez un pays</h2>
      <div className="choix-pays">
        {Object.entries(PAYS).map(([id, p]) => {
          const m = p.donnees.macro, fp = p.donnees.finances_publiques;
          return (
            <button type="button" key={id} className={`carte carte-pays ${pays === id ? 'choisie' : ''}`} onClick={() => setPays(id)} aria-pressed={pays === id}>
              <div className="ligne"><span className="drapeau">{p.donnees.meta.drapeau}</span><strong style={{ fontSize: '1.15rem' }}>{p.donnees.meta.nom}</strong></div>
              <p className="petit muet">{p.regimeLibelle} · {p.role} · mandat de {p.mandat}</p>
              {id === 'etatsUnis'
                ? <p className="petit">Dette fédérale détenue par le public {pct(fp.dette_detenue_public.valeur / m.pib_nominal.valeur * 100, 0)} du PIB · déficit fédéral {pct(fp.deficit_md.valeur / m.pib_nominal.valeur * 100)} · chômage {pct(m.chomage.valeur)}</p>
                : <p className="petit">Dette {pct(fp.dette_pct_pib.valeur)} du PIB · déficit {pct(fp.deficit_pct_pib.valeur)} (2025) · chômage {pct(m.chomage_bit?.valeur ?? m.chomage_national_ba?.valeur)}{m.chomage_bit?.valeur ? '' : ' (définition nationale)'}</p>}
              <p className="petit muet">{p.donnees.politique.dossiers_chauds.slice(0, 2).join(' · ')}</p>
            </button>
          );
        })}
      </div>
      <p className="petit muet">Bientôt : {PAYS_A_VENIR.map((p) => `${p.drapeau} ${p.nom}`).join(' · ')}</p>

      <h2>2. Mode de jeu</h2>
      <div className="choix-pays">
        {Object.entries(MODES).map(([id, m]) => (
          <button type="button" key={id} className={`carte carte-pays mode-${id} ${mode === id ? 'choisie' : ''}`} onClick={() => setMode(id)} aria-pressed={mode === id}>
            <div className="ligne"><span className="drapeau" aria-hidden="true">{{ facile: '🌱', intermediaire: '⚖️', expert: '🔥' }[id]}</span><strong style={{ fontSize: '1.1rem' }}>{m.nom}</strong></div>
            <p className="petit muet">{m.description}</p>
            <ul className="tres-petit" style={{ margin: 0, paddingLeft: '1rem' }}>
              <li>Conseiller : {m.conseiller ? 'oui' : 'non'}</li>
              <li>Défaites : {m.defaitesActives ? 'actives' : 'désactivées'}</li>
              <li>Prévisions de vote : {m.previsionsExactes ? 'exactes' : 'incertaines'}</li>
              <li>Événements simultanés : {m.maxEvenements} au plus</li>
            </ul>
          </button>
        ))}
      </div>

      <h2>3. Durée et calendrier</h2>
      <div className="choix-pays">
        <button type="button" className={`carte carte-pays ${calendrier === 'horizon2050' ? 'choisie' : ''}`} onClick={() => setCalendrier('horizon2050')} aria-pressed={calendrier === 'horizon2050'}>
          <strong>Jusqu'en 2050</strong>
          <p className="petit muet">49 tours de six mois (fin 2026, puis deux semestres par an). Toutes les élections ont lieu à leur date ({pays === 'france' ? 'présidentielles 2027, 2032, 2037, 2042 et 2047' : pays === 'etatsUnis' ? 'présidentielles tous les 4 ans, mi-mandat entre deux' : 'Bundestag tous les 4 ans à partir de 2029'}) : perdre le pouvoir arrête la partie, mais vous pourrez continuer en bac à sable.{pays === 'france' ? ' Un gouvernement renversé est remplacé par un autre de votre camp.' : ''} Objectifs de long terme : dette, climat, retraites. C'est là que les réformes lentes (âge de départ, capitalisation, transition) montrent leurs effets.</p>
        </button>
        <button type="button" className={`carte carte-pays ${calendrier === 'reel' ? 'choisie' : ''}`} onClick={() => setCalendrier('reel')} aria-pressed={calendrier === 'reel'}>
          <strong>Un mandat, calendrier réel</strong>
          <p className="petit muet">{pays === 'france' ? 'La présidentielle a lieu en avril 2027 (2ᵉ tour de jeu : 1er semestre 2027). Si votre camp la perd, la partie s\'arrête.' : pays === 'etatsUnis' ? 'Mi-mandat le 3 novembre 2026, présidentielle le 7 novembre 2028 : le président sortant ne peut pas se représenter, le scrutin juge votre bilan.' : 'Les élections fédérales ont lieu au début de 2029.'}</p>
        </button>
        <button type="button" className={`carte carte-pays ${calendrier === 'mandat_complet' ? 'choisie' : ''}`} onClick={() => setCalendrier('mandat_complet')} aria-pressed={calendrier === 'mandat_complet'}>
          <strong>Un mandat complet</strong>
          <p className="petit muet">On suppose que votre camp conserve le pouvoir : l'élection est jugée en fin de mandat sur votre bilan.</p>
        </button>
      </div>

      <h2>4. Effets des réformes</h2>
      <div className="choix-pays">
        <button type="button" className={`carte carte-pays ${intensite === 'accentuee' ? 'choisie' : ''}`} onClick={() => setIntensite('accentuee')} aria-pressed={intensite === 'accentuee'}>
          <strong>Accentués</strong>
          <p className="petit muet">Effets des réformes doublés sur l'emploi, la croissance, les émissions et l'influence ; réactions de l'opinion amplifiées de 40 %. Le coût budgétaire reste réaliste. Idéal pour voir où mènent vos choix.</p>
        </button>
        <button type="button" className={`carte carte-pays ${intensite === 'realiste' ? 'choisie' : ''}`} onClick={() => setIntensite('realiste')} aria-pressed={intensite === 'realiste'}>
          <strong>Réalistes</strong>
          <p className="petit muet">Calibrage prudent, proche des études économiques : les réformes structurelles produisent des effets modestes et lents.</p>
        </button>
      </div>

      {pays === 'france' && (
        <>
          <h2>5. Votre rôle</h2>
          <div className="choix-pays">
            <button type="button" className={`carte carte-pays ${role === 'chef_gouvernement' ? 'choisie' : ''}`} onClick={() => setRole('chef_gouvernement')} aria-pressed={role === 'chef_gouvernement'}>
              <strong>Premier ministre (Matignon)</strong>
              <p className="petit muet">Vous dirigez le gouvernement et faites voter vos textes. Une motion de censure peut vous renverser{calendrier === 'horizon2050' ? ' (vous êtes alors remplacé par un autre Premier ministre de votre camp)' : ' et mettre fin à la partie'}.</p>
            </button>
            <button type="button" className={`carte carte-pays ${role === 'president' ? 'choisie' : ''}`} onClick={() => setRole('president')} aria-pressed={role === 'president'}>
              <strong>Président de la République (Élysée)</strong>
              <p className="petit muet">Vous nommez le Premier ministre (de votre camp, du bloc central, de droite, de gauche ou un technicien), ce qui change les majorités à l'Assemblée. Une censure renverse le gouvernement, pas vous. Vous pouvez dissoudre l'Assemblée, convoquer un référendum et négocier au G7 (domaine réservé). En 2027, vous ne pouvez pas vous représenter (deux mandats consécutifs au plus) : votre camp présente un candidat.</p>
            </button>
          </div>
        </>
      )}

      {pays === 'france' && (
        <>
          <h2>6. Votre camp politique</h2>
          <p className="petit muet" style={{ maxWidth: 760 }}>Choisissez une orientation (gauche, centre, droite) ou directement un parti. L'Assemblée reste celle élue en 2024 : ce choix change qui vous soutient, qui arbitre la censure, l'accueil des Français, de la presse et des marchés, votre point de départ à la présidentielle et le programme mis en avant. Renaissance reproduit la situation réelle ; les autres partis sont des scénarios fictifs.</p>
          <div style={{ maxWidth: 560 }}><ChoixCamp camp={camp} onChoisir={setCamp} role={role} /></div>
        </>
      )}

      <h2>{pays === 'france' ? '7' : '5'}. Code de partie (facultatif)</h2>
      <label className="petit pile" style={{ maxWidth: 420 }}>
        <span className="muet">Pour relever un défi : avec le même code et les mêmes décisions, vous vivrez les mêmes événements qu'un ami. Laissez vide pour une partie au hasard.</span>
        <input type="text" value={code} onChange={(ev) => setCode(ev.target.value)} placeholder="Exemple : K3J9F2" maxLength={40} autoComplete="off" />
      </label>

      <div className="ligne">
        <button type="button" className="bouton principal" style={{ padding: '0.8rem 1.6rem', fontSize: '1.05rem' }} onClick={() => onDemarrer({ pays, mode, calendrier, intensite, role: pays === 'france' ? role : 'chef_gouvernement', camp: pays === 'france' ? camp : undefined, code })}>Prendre ses fonctions</button>
      </div>
      </>)}

      <div className="carte petit">
        <strong>Comment jouer.</strong> Un tour = un semestre (six mois ; le premier tour couvre la fin de 2026). Proposez des réformes, ajustez le budget et les impôts, communiquez, tranchez les événements, puis validez. Le jeu chiffre chaque décision avant que vous la preniez : coût, chances de vote, effet sur l'opinion. Votre objectif : améliorer le pays sans perdre le pouvoir.
      </div>
      <div className="ligne pied-accueil">
        {onMesParties && <button type="button" className="bouton" onClick={onMesParties}>📂 Mes parties{fiches.length ? ` (${fiches.length})` : ''}</button>}
        <label className="bouton">⬆️ Importer une partie<input type="file" accept="application/json,.json" onChange={onImporter} hidden /></label>
        {onColler && <button type="button" className="bouton" onClick={onColler}>Coller une sauvegarde</button>}
        <button type="button" className="bouton" onClick={onOptions}>⚙️ Options</button>
        <button type="button" className="bouton" onClick={onAPropos}>ℹ️ À propos et vie privée</button>
      </div>
    </div>
  );
}

/** Proposition d'installer le jeu comme une application (écran d'accueil, plein écran, hors connexion). */
function Installation() {
  const [etat, setEtat] = useState(etatInstallation);
  const [ferme, setFerme] = useState(false);
  useEffect(() => suivreInstallation(() => setEtat(etatInstallation())), []);
  if (ferme || etat.installee || etat.integree || (!etat.possible && !etat.ios)) return null;
  return (
    <div className="carte installation ligne espace">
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
