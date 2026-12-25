import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TRACES, CENTRES, POINTS, LARGEUR, HAUTEUR, ENCART } from '../../data/carteFrance.js';
import { pct, nombre, signe } from '../format.js';

/**
 * Carte des 18 régions. Trois couches au choix : humeur (écart à la moyenne
 * nationale), chômage, couleur des exécutifs régionaux. La valeur est toujours
 * écrite dans la région : la couleur ne porte jamais seule l'information.
 */
const OUTREMER = ['guadeloupe', 'martinique', 'guyane', 'reunion', 'mayotte'];
const PAS_ENCART = 118;
const HAUT_ENCARTS = HAUTEUR + 14;
const ORDRE = [...Object.keys(CENTRES), ...OUTREMER];

/** Position du centre d'une région dans le dessin (métropole, ou encart d'outre-mer). */
export const centreRegion = (id) => CENTRES[id] ?? [12 + OUTREMER.indexOf(id) * PAS_ENCART + ENCART / 2, HAUT_ENCARTS + ENCART / 2];

// Paliers : bornes hautes de chaque classe, de la plus basse à la plus haute
const PALIERS_HUMEUR = [-6, -3, -1, 1, 3, 6, Infinity];
const PALIERS_CHOMAGE = [7, 8, 9, 10, 15, Infinity];
const palier = (bornes, v) => bornes.findIndex((b) => v < b);

// Étiquettes trop longues pour tenir dans la région : le nom complet reste dans l'infobulle, le panneau et le tableau
const ETIQUETTE_COURTE = { 'Droite et centre': 'Droite|et centre', 'Divers centre': 'Centre' };

export const COUCHES = {
  humeur: {
    nom: 'Humeur', titre: 'Opinions favorables, région par région',
    classe: (r) => `humeur-${palier(PALIERS_HUMEUR, r.ecart)}`, valeur: (r) => pct(r.humeur, 0),
    echelle: { prefixe: 'humeur', bornes: ['−6', '−3', '−1', '+1', '+3', '+6'], unite: 'Points d\'écart avec la moyenne du pays' },
  },
  chomage: {
    nom: 'Chômage', titre: 'Taux de chômage, région par région',
    classe: (r) => `chomage-${palier(PALIERS_CHOMAGE, r.chomage)}`, valeur: (r) => pct(r.chomage, 1),
    echelle: { prefixe: 'chomage', bornes: ['7', '8', '9', '10', '15'], unite: 'Taux de chômage, en %' },
  },
  executif: {
    nom: 'Couleur politique', titre: 'Qui dirige les régions',
    classe: (r) => `executif-${r.executif.famille}`, valeur: (r) => ETIQUETTE_COURTE[r.executif.etiquette] ?? r.executif.etiquette,
    legende: [['executif-gauche', 'Gauche'], ['executif-centre', 'Centre et droite alliés'], ['executif-droite', 'Droite'], ['executif-RN', 'RN'], ['executif-locaux', 'Autonomistes ou divers']],
  },
};

/** Écarte les pastilles les unes des autres et des valeurs écrites dans les régions : quelques passes de répulsion, chacune gardant un fil vers son lieu exact. */
function ecarter(sites, rayon, obstacles) {
  const p = sites.map((s) => ({ ...s, x: s.x0, y: s.y0 }));
  for (let passe = 0; passe < 60; passe++) {
    for (const s of p) for (const o of obstacles) {
      const dx = s.x - o.x || 0.5, dy = s.y - o.y || 0.5;
      const d = Math.hypot(dx, dy), manque = rayon + o.r - d;
      if (manque > 0) { s.x += dx / d * manque; s.y += dy / d * manque; }
    }
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const dx = p[j].x - p[i].x || 0.01 * (j - i), dy = p[j].y - p[i].y || 0.01;
      const d = Math.hypot(dx, dy), manque = 2 * rayon + 2 - d;
      if (manque <= 0) continue;
      const mx = dx / d * manque / 2, my = dy / d * manque / 2;
      p[i].x -= mx; p[i].y -= my; p[j].x += mx; p[j].y += my;
    }
  }
  return p.map((s) => ({ ...s, x: Math.min(LARGEUR - rayon, Math.max(rayon, s.x)), y: Math.min(HAUTEUR - rayon, Math.max(rayon, s.y)) }));
}

/**
 * Unités du dessin pour un pixel d'écran : textes et icônes gardent ainsi une
 * taille lisible, que la carte occupe 200 ou 700 pixels.
 */
function useEchelle(cadre, defaut) {
  const [largeur, setLargeur] = useState(defaut);
  useLayoutEffect(() => {
    const el = cadre.current;
    if (!el) return undefined;
    const lire = () => { if (el.clientWidth > 0) setLargeur(el.clientWidth); };
    lire();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const o = new ResizeObserver(lire);
    o.observe(el);
    return () => o.disconnect();
  }, [cadre]);
  return Math.min(3.5, Math.max(0.7, LARGEUR / largeur));
}

const etatSite = { chantier: 'en chantier', service: 'en service', projet: 'projet lancé' };

/**
 * @param {Array} regions état des régions (etatRegions)
 * @param {string} couche clé de COUCHES
 * @param {string|null} choisie région sélectionnée
 * @param {Function|null} onChoisir sans elle, la carte n'est qu'une image (mini-carte)
 */
export default function CarteFrance({ regions, couche = 'humeur', choisie = null, onChoisir = null, chantiers = true, etiquettes = true, titre = null }) {
  const cadre = useRef(null);
  const [bulle, setBulle] = useState(null);
  const interactive = !!onChoisir;
  const u = useEchelle(cadre, interactive ? 340 : 200);
  const def = COUCHES[couche];
  const parId = useMemo(() => Object.fromEntries(regions.map((r) => [r.id, r])), [regions]);
  const sites = useMemo(() => regions.flatMap((r) => r.sites).filter((s) => POINTS[s.point]), [regions]);
  const centrales = sites.filter((s) => s.type === 'centrale');
  // Pixels d'écran : rayon d'une pastille de chantier, taille des épingles
  const rayon = interactive ? 9 : 6.5, taillePin = interactive ? 1 : 0.7;
  const attend = (r) => r.dossier && !r.dossier.traite;
  const pastilles = useMemo(() => {
    const obstacles = regions.filter((r) => CENTRES[r.id]).flatMap((r) => {
      const [x, y] = CENTRES[r.id];
      return [...(etiquettes ? [{ x, y: y + (r.dossier ? 13 * u : 0), r: 11 * u }] : []), ...(r.dossier ? [{ x, y: y - 14 * u * taillePin, r: 11 * u * taillePin }] : [])];
    });
    return ecarter(sites.filter((s) => s.type !== 'centrale').map((s) => ({ ...s, x0: POINTS[s.point][0], y0: POINTS[s.point][1] })), rayon * u, obstacles);
  }, [sites, regions, rayon, taillePin, etiquettes, u]);
  const hautNoms = etiquettes ? 27 * u : 6;

  const montrer = (id, x, y) => {
    const b = cadre.current?.getBoundingClientRect();
    if (b) setBulle({ id, x: Math.min(b.width - 90, Math.max(90, x - b.left)), y: y - b.top });
  };
  const suivre = (id) => (ev) => ev.pointerType !== 'touch' && montrer(id, ev.clientX, ev.clientY);
  // Flèches : d'une région à l'autre, dans l'ordre de la carte
  const touche = (id) => (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onChoisir(id); return; }
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
    if (!pas) return;
    ev.preventDefault();
    const suivante = ORDRE[(ORDRE.indexOf(id) + pas + ORDRE.length) % ORDRE.length];
    onChoisir(suivante);
    cadre.current?.querySelector(`[data-region="${suivante}"]`)?.focus({ preventScroll: true });
  };
  const region = (id) => {
    const r = parId[id];
    if (!r) return null;
    const dossier = attend(r) ? `, dossier en attente : ${r.dossier.titre}` : '';
    const commun = { d: TRACES[id], className: `region ${def.classe(r)} ${id === choisie ? 'choisie' : ''}` };
    if (!interactive) return <path key={id} {...commun} />;
    return (
      <path key={id} {...commun} data-region={id} role="button" tabIndex={id === (choisie ?? 'idf') ? 0 : -1} aria-pressed={id === choisie}
        aria-label={`${r.nom} : ${pct(r.humeur, 0)} d'opinions favorables, chômage ${pct(r.chomage, 1)}, ${r.executif.etiquette}${dossier}`}
        onClick={() => onChoisir(id)} onKeyDown={touche(id)} onPointerMove={suivre(id)} onPointerLeave={() => setBulle(null)} onBlur={() => setBulle(null)} />
    );
  };
  // La région choisie est dessinée en dernier : son contour passe au-dessus de ses voisines
  const metropole = Object.keys(CENTRES).sort((a, b) => (a === choisie) - (b === choisie));
  const survolee = bulle && parId[bulle.id];

  return (
    <div className={`carte-france ${interactive ? 'interactive' : 'vignette'}`} ref={cadre}>
      <svg viewBox={`0 0 ${LARGEUR} ${HAUT_ENCARTS + ENCART + hautNoms + 4}`} role={interactive ? 'group' : 'img'} aria-label={titre ?? def.titre}>
        <g>{metropole.map(region)}</g>
        {OUTREMER.map((id, i) => (
          <g key={id} transform={`translate(${12 + i * PAS_ENCART} ${HAUT_ENCARTS})`}>
            <rect className="encart" x="-6" y="-6" width={ENCART + 12} height={ENCART + hautNoms + 6} rx="8" />
            {region(id)}
          </g>
        ))}
        {chantiers && (
          <g className="centrales" aria-hidden="true">
            {centrales.map((s) => <circle key={s.id} cx={POINTS[s.point][0]} cy={POINTS[s.point][1]} r={(interactive ? 2.6 : 1.8) * u} className={s.statut === 'ferme' ? 'fermee' : ''} />)}
          </g>
        )}
        {etiquettes && (
          <g className="valeurs" aria-hidden="true">
            {ORDRE.map((id) => {
              const r = parId[id];
              if (!r) return null;
              const [x, y] = centreRegion(id);
              const loin = !CENTRES[id];
              const lignes = def.valeur(r).split('|');
              // Corse : une étiquette longue s'écrit vers la gauche, au-dessus de la mer
              const bord = id === 'corse' && lignes[0].length > 6;
              const haut = loin ? HAUT_ENCARTS + ENCART + 11 * u : y + (r.dossier ? 13 : 4.5 - 6.5 * (lignes.length - 1)) * u;
              return (
                <g key={id}>
                  <text x={bord ? LARGEUR : x} y={haut} className="valeur" style={{ fontSize: 12.5 * u, strokeWidth: 3.2 * u, textAnchor: bord ? 'end' : undefined }}>
                    {lignes.map((l, i) => <tspan key={l} x={bord ? LARGEUR : x} dy={i ? 13 * u : 0}>{l}</tspan>)}
                  </text>
                  {loin && <text x={x} y={HAUT_ENCARTS + ENCART + 22.5 * u} className="nom" style={{ fontSize: 10 * u }}>{r.court}</text>}
                </g>
              );
            })}
          </g>
        )}
        {chantiers && (
          <g className="chantiers">
            {pastilles.map((s) => (
              <g key={s.id} className={`pastille ${s.statut}`} onClick={interactive ? () => onChoisir(s.region) : undefined}>
                <title>{`${s.nom} (${etatSite[s.statut] ?? s.statut})`}</title>
                {Math.hypot(s.x - s.x0, s.y - s.y0) > 4 * u && <><line x1={s.x0} y1={s.y0} x2={s.x} y2={s.y} strokeWidth={u} /><circle className="ancre" cx={s.x0} cy={s.y0} r={1.8 * u} /></>}
                <g transform={`translate(${s.x} ${s.y}) scale(${u * rayon / 9})`}><circle className="fond" r="9" /><text y="4">{s.icone}</text></g>
              </g>
            ))}
          </g>
        )}
        <g className="epingles">
          {regions.filter((r) => r.dossier).map((r) => {
            const [x, y] = centreRegion(r.id);
            return (
              <g key={r.id} className={`epingle ${r.dossier.traite ? 'traitee' : ''}`} transform={`translate(${x} ${y + (CENTRES[r.id] ? 0 : 4 * u)}) scale(${u * taillePin})`} onClick={interactive ? () => onChoisir(r.id) : undefined}>
                <title>{`${r.nom} : ${r.dossier.titre}${r.dossier.traite ? ' (traité)' : ''}`}</title>
                {!r.dossier.traite && <circle className="onde" cy="-15" r="12" />}
                <path d="M0 0 C -4 -6 -12 -8 -12 -16 A 12 12 0 1 1 12 -16 C 12 -8 4 -6 0 0 Z" />
                <circle className="tete" cy="-16" r="9.2" />
                <text y="-11.8">{r.dossier.traite ? '✓' : r.dossier.icone}</text>
              </g>
            );
          })}
        </g>
      </svg>
      {survolee && (
        <div className="bulle-carte" style={{ left: bulle.x, top: bulle.y }} aria-hidden="true">
          <strong>{survolee.nom}</strong>
          <span>Humeur : {pct(survolee.humeur, 0)} <span className="muet">({signe(survolee.ecart, 1)} pt{Math.abs(survolee.ecart) >= 2 ? 's' : ''} par rapport au pays)</span></span>
          <span>Chômage : {pct(survolee.chomage, 1)}</span>
          <span>Région dirigée par : {survolee.executif.etiquette}</span>
          {survolee.dossier && !survolee.dossier.traite && <span>{survolee.dossier.icone} {survolee.dossier.titre}</span>}
        </div>
      )}
    </div>
  );
}

/** Échelle de couleurs : une case par palier, les bornes écrites entre les cases. */
function Echelle({ prefixe, bornes, unite }) {
  return (
    <div className="echelle-carte tres-petit">
      <span>{unite}</span>
      <span className="cases" aria-hidden="true">{[...bornes, ''].map((b, i) => <span key={i} className={`${prefixe}-${i}`}>{b && <em>{b}</em>}</span>)}</span>
    </div>
  );
}

/** Légende de la couche affichée : paliers de couleur, puis symboles. */
export function LegendeCarte({ couche, regions }) {
  const def = COUCHES[couche];
  const presents = new Set(regions.map((r) => def.classe(r)));
  return (
    <div className="legende-france tres-petit">
      {def.echelle && <Echelle {...def.echelle} />}
      <ul>
        {def.legende?.filter(([c]) => presents.has(c)).map(([c, nom]) => <li key={c}><span className={`carre ${c}`} aria-hidden="true" /> {nom}</li>)}
        <li><span className="signe-dossier" aria-hidden="true" /> dossier local</li>
        <li><span className="signe-chantier" aria-hidden="true" /> chantier (trait plein : terminé)</li>
        <li><span className="signe-centrale" aria-hidden="true" /> centrale nucléaire</li>
      </ul>
    </div>
  );
}

/** « 6,0 millions d'habitants », « 338 000 habitants ». */
export const habitants = (n) => (n >= 1e6 ? `${nombre(n / 1e6, 1)} millions d'habitants` : `${nombre(Math.round(n / 1000) * 1000, 0)} habitants`);
