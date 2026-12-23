import React from 'react';

/** Étiquettes d'un choix : chiffrées en Facile, le seul sens des effets en Intermédiaire, rien en Expert. */
export default function Enjeux({ enjeux, niveau = 'complet', incertain = false }) {
  if (niveau === 'aucun') return null;
  const liste = niveau === 'partiel' ? enjeux.slice(0, 3) : enjeux.slice(0, 6);
  return (
    <span className="enjeux">
      {liste.length === 0 && <span className="enjeu neutre">Peu d'effet immédiat</span>}
      {liste.map((x) => (
        <span key={x.cle} className={`enjeu ${x.sens > 0 ? 'bon' : x.sens < 0 ? 'mauvais' : 'neutre'} force-${x.force}`} title={x.sens > 0 ? 'Effet favorable' : x.sens < 0 ? 'Effet défavorable' : 'À vous de juger'}>
          <span aria-hidden="true">{x.icone}</span> {x.libelle}{' '}
          <strong>{niveau === 'complet' ? x.valeur : x.sens ? (x.sens > 0 ? '+' : '−').repeat(x.force) : ''}</strong>
          <span className="visuellement-cache">{x.sens > 0 ? ' (favorable)' : x.sens < 0 ? ' (défavorable)' : ''}</span>
        </span>
      ))}
      {incertain && niveau === 'complet' && <span className="enjeu neutre" title="L'issue dépend en partie du hasard : les chiffres sont des moyennes">🎲 Issue incertaine</span>}
    </span>
  );
}
