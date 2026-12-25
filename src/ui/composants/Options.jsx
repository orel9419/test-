import React, { useState } from 'react';
import Modale from './Modale.jsx';
import { jouerSon } from '../sons.js';
import { plateforme } from '../../plateforme/configuration.js';
import { mesureRefusee, refusDuNavigateur, refuserMesure } from '../../plateforme/mesure.js';
import { publiciteActive, rouvrirChoix } from '../../plateforme/publicite.js';

/** Groupe de boutons à choix unique (plus lisible qu'une liste déroulante sur téléphone). */
function Choix({ libelle, valeur, choix, onChange, aide }) {
  return (
    <fieldset className="choix-option">
      <legend>{libelle}</legend>
      <div className="ligne">
        {choix.map(([v, nom]) => (
          <button key={v} type="button" className={`puce ${valeur === v ? 'active' : ''}`} aria-pressed={valeur === v} onClick={() => onChange(v)}>{nom}</button>
        ))}
      </div>
      {aide && <p className="tres-petit muet" style={{ margin: '0.3rem 0 0' }}>{aide}</p>}
    </fieldset>
  );
}

/** Statistiques et annonces : seulement si la page en a. */
function ViePrivee() {
  const [refus, setRefus] = useState(() => mesureRefusee());
  const { mesure, erreurs } = plateforme();
  return (
    <>
      {(mesure || erreurs) && (refusDuNavigateur() ? (
        <fieldset className="choix-option"><legend>Statistiques anonymes</legend><p className="tres-petit muet" style={{ margin: 0 }}>Votre navigateur demande de ne pas être suivi : rien n'est compté, et aucun rapport d'erreur n'est envoyé.</p></fieldset>
      ) : (
        <Choix libelle="Statistiques anonymes" valeur={refus ? 'non' : 'oui'} onChange={(v) => { refuserMesure(v === 'non'); setRefus(v === 'non'); }}
          choix={[['oui', 'Participer'], ['non', 'Refuser']]}
          aide="Des totaux par jour (parties commencées, tours joués, pannes), sans cookie ni identifiant. Refuser arrête aussi les rapports d'erreur." />
      ))}
      {publiciteActive() && <div><button type="button" className="bouton petit" onClick={() => rouvrirChoix()}>Gérer mes choix publicitaires</button></div>}
    </>
  );
}

/** Options de l'interface : enregistrées dans ce navigateur. */
export default function Options({ options, onChange, onFermer }) {
  const maj = (cle) => (v) => onChange({ ...options, [cle]: v });
  return (
    <Modale titre="Options" onFermer={onFermer}>
      <Choix libelle="Interface" valeur={options.interface} onChange={maj('interface')}
        choix={[['essentielle', 'Essentielle'], ['complete', 'Complète']]}
        aide="Essentielle : budget, impôts, réformes, régalien (armées, dissuasion, sécurité), opinion, Parlement, événements, entreprises, géopolitique, « Produire en France », diplomatie, classements et grands rendez-vous. Complète : ajoute les ménages types et les sources détaillées." />
      <Choix libelle="Thème" valeur={options.theme} onChange={maj('theme')}
        choix={[['auto', 'Comme l\'appareil'], ['clair', 'Clair'], ['sombre', 'Sombre']]} />
      <Choix libelle="Taille du texte" valeur={options.taille} onChange={maj('taille')}
        choix={[['normale', 'Normale'], ['grande', 'Grande'], ['tres_grande', 'Très grande']]} />
      <Choix libelle="Animations" valeur={options.animations} onChange={maj('animations')}
        choix={[['systeme', 'Comme l\'appareil'], ['reduites', 'Réduites']]}
        aide="Réduites : pas de chiffres animés, de confettis ni d'effets de transition." />
      <Choix libelle="Sons" valeur={options.sons === false ? 'non' : 'oui'} onChange={(v) => { onChange({ ...options, sons: v === 'oui' }); if (v === 'oui') setTimeout(() => jouerSon('succes'), 60); }}
        choix={[['oui', '🔊 Activés'], ['non', '🔇 Coupés']]} />
      <Choix libelle="Votes et élections" valeur={options.scenes === false ? 'non' : 'oui'} onChange={(v) => onChange({ ...options, scenes: v === 'oui' })}
        choix={[['oui', 'Mis en scène'], ['non', 'Résultat directement']]}
        aide="Mis en scène : l'hémicycle se remplit siège par siège, et les soirées électorales commencent à 20 heures. Un clic suffit pour passer." />
      <Choix libelle="Avant de valider le tour" valeur={options.confirmer ? 'oui' : 'non'} onChange={(v) => onChange({ ...options, confirmer: v === 'oui' })}
        choix={[['oui', 'Me prévenir'], ['non', 'Valider directement']]}
        aide="Le jeu vous prévient s'il reste un dossier à trancher ou si vos décisions rompent une promesse." />
      <ViePrivee />
      <p className="tres-petit muet" style={{ margin: 0 }}>Ces réglages sont enregistrés dans ce navigateur uniquement.</p>
      <div className="ligne"><button type="button" className="bouton principal" onClick={onFermer}>Terminé</button></div>
    </Modale>
  );
}
