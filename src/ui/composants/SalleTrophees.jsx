import React, { useMemo } from 'react';
import Modale from './Modale.jsx';
import { SUCCES } from '../../engine/succes.js';
import { MODES } from '../../model/parametres.js';
import { lireTrophees, progressionTrophees, stockageNavigateur } from '../trophees.js';

const ROLES = { chef_gouvernement: 'chef du gouvernement', president: 'président de la République' };
const dateLisible = (d) => { try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return d; } };

/** Salle des trophées : tous les succès, obtenus ou à décrocher, toutes parties confondues. */
export default function SalleTrophees({ onFermer }) {
  const trophees = useMemo(() => lireTrophees(stockageNavigateur()), []);
  const p = progressionTrophees(trophees, SUCCES.length);
  return (
    <Modale titre="🏆 Salle des trophées" onFermer={onFermer} largeur={760}>
      <div className="pile">
        <div className="trophees-progression">
          <div className="ligne espace">
            <strong>{p.obtenus} trophée{p.obtenus > 1 ? 's' : ''} sur {p.total}</strong>
            <span className="petit muet">sur cet appareil, toutes parties confondues</span>
          </div>
          <div className="bilan-barre" aria-hidden="true"><span style={{ width: `${Math.round(p.part * 100)}%` }} /></div>
        </div>
        <div className="grille-trophees">
          {SUCCES.map((s) => {
            const t = trophees[s.id];
            return (
              <div key={s.id} className={`trophee ${t ? 'obtenu' : 'verrouille'}`}>
                <span className="trophee-icone" aria-hidden="true">{t ? s.icone : '🔒'}</span>
                <div>
                  <strong>{s.nom}</strong>
                  <p className="petit muet">{s.description}{s.pays ? ' En jouant la France.' : ''}</p>
                  {t && <p className="tres-petit trophee-date">Obtenu le {dateLisible(t.date)}{t.mode && MODES[t.mode] ? ` · mode ${MODES[t.mode].nom}` : ''}{t.role && ROLES[t.role] ? ` · ${ROLES[t.role]}` : ''}</p>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="tres-petit muet">Les trophées restent dans ce navigateur, comme vos parties. Les succès en mode Expert ont plus de valeur… à vous de les décrocher.</p>
      </div>
    </Modale>
  );
}
