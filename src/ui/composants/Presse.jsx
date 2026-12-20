import React from 'react';
import { resumePresse, RUBRIQUES_PRESSE, TONS_PRESSE } from '../../engine/index.js';

/** Éléments communs de la revue de presse : ton d'un regard, climat médiatique, Une compacte. */

export const nomTon = (ton) => (TONS_PRESSE[ton] ?? TONS_PRESSE.info).nom;

export function Ton({ ton }) {
  return <span className={`presse-ton ton-${ton in TONS_PRESSE ? ton : 'info'}`}>{nomTon(ton)}</span>;
}

/** Répartition des regards favorables, mitigés et critiques. */
export function Climat({ c, compact = false }) {
  if (!c?.n) return <p className="tres-petit presse-climat-vide">Pas d'éditorial pour cette période : la presse s'en tient aux faits.</p>;
  const part = (x) => `${(100 * x) / c.n}%`;
  return (
    <div className={`presse-climat ${compact ? 'compact' : ''}`}>
      <div className="presse-climat-barre" role="img" aria-label={`Climat médiatique : ${c.favorables} regards favorables, ${c.mitiges} mitigés, ${c.critiques} critiques`}>
        <span className="favorable" style={{ width: part(c.favorables) }} />
        <span className="mitige" style={{ width: part(c.mitiges) }} />
        <span className="critique" style={{ width: part(c.critiques) }} />
      </div>
      <p className="tres-petit">Climat médiatique : <strong>{c.favorables}</strong> favorable{c.favorables > 1 ? 's' : ''} · <strong>{c.mitiges}</strong> mitigé{c.mitiges > 1 ? 's' : ''} · <strong>{c.critiques}</strong> critique{c.critiques > 1 ? 's' : ''}</p>
    </div>
  );
}

/** Trois regards contrastés (le plus favorable, le plus hostile, le titre de référence), les autres repliés. */
export function regardsContrastes(regards, medias) {
  if (regards.length <= 3) return { visibles: regards, autres: [] };
  const v = (x) => TONS_PRESSE[x.ton]?.valeur ?? 0;
  const tries = [...regards].sort((a, b) => v(b) - v(a));
  const choix = [tries[0], tries.at(-1)];
  const ref = tries.find((x) => !choix.includes(x) && medias[x.media]?.archetype === 'reference') ?? tries[Math.floor(tries.length / 2)];
  const visibles = [choix[0], ref, choix[1]];
  return { visibles, autres: tries.filter((x) => !visibles.includes(x)) };
}

/** Couleur de la Une selon le climat médiatique du trimestre. */
export const tonUne = (c) => (c?.moyenne > 0.15 ? 'bon' : c?.moyenne < -0.15 ? 'mauvais' : 'neutre');

/** Une compacte pour le tableau de bord. */
export function ALaUne({ partie, allerA }) {
  const r = resumePresse(partie);
  const ed = r?.derniere;
  if (!ed) return null;
  const autres = ed.sujets.slice(1, 4);
  return (
    <section className="presse-a-la-une" aria-label="À la une de la presse">
      <article className={`bilan-une presse-une ton-${tonUne(ed.climat)}`}>
        <p className="bilan-une-journal"><span>À la une</span><span>{ed.depart ? 'Prise de fonctions' : ed.trimestre}</span></p>
        <p className="bilan-une-titre">{ed.une.titre}</p>
        {autres.length > 0 && (
          <ul className="presse-manchettes">
            {autres.map((s) => <li key={s.id}><span aria-hidden="true">{RUBRIQUES_PRESSE[s.rubrique]?.icone}</span> {s.titre}</li>)}
          </ul>
        )}
        <div className="ligne espace presse-a-la-une-pied">
          <Climat c={ed.climat} compact />
          <button type="button" className="bouton petit" onClick={() => allerA?.('presse')}>📰 Lire la revue de presse</button>
        </div>
      </article>
    </section>
  );
}

