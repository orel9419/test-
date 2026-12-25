/**
 * Navigateurs pris en charge : ceux sortis depuis la fin de 2020.
 * L'écriture récente du JavaScript et du CSS est traduite pour eux par Vite (CIBLE) ; les fonctions qui leur
 * manquent sont ajoutées par public/demarrage.js ; les mélanges de couleurs, par le module ci-dessous.
 */
export const CIBLE = ['chrome91', 'edge91', 'firefox78', 'safari14.1'];

const SANS_MELANGE = 'not (color: color-mix(in srgb, red, red))';

/** Sépare aux virgules de premier niveau : « in srgb, var(--a, red) 40%, blue » en trois morceaux. */
function morceaux(texte) {
  const liste = ['']; let profondeur = 0;
  for (const c of texte) {
    if (c === '(') profondeur += 1; else if (c === ')') profondeur -= 1;
    if (c === ',' && profondeur === 0) liste.push(''); else liste[liste.length - 1] += c;
  }
  return liste.map((x) => x.trim());
}

const transparence = (hexa, part) => {
  const h = hexa.length === 4 ? [...hexa.slice(1)].map((c) => c + c).join('') : hexa.slice(1);
  return `rgba(${[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')}, ${part / 100})`;
};

/** Couleur de repli d'un mélange : exacte si l'on sait la calculer, sinon celle qui domine dans le mélange. */
export function sansMelange(valeur, propriete = '') {
  const debut = valeur.lastIndexOf('color-mix('); // le plus intérieur d'abord
  if (debut < 0) return valeur;
  let fin = debut + 'color-mix('.length;
  for (let profondeur = 1; profondeur > 0; fin += 1) { if (valeur[fin] === '(') profondeur += 1; else if (valeur[fin] === ')') profondeur -= 1; if (fin > valeur.length) throw new Error(`Parenthèse manquante : ${valeur}`); }
  const [, a, b] = morceaux(valeur.slice(debut + 'color-mix('.length, fin - 1)).map((m) => ({ couleur: m.replace(/\s*[\d.]+%\s*$/, ''), part: Number(m.match(/([\d.]+)%\s*$/)?.[1] ?? NaN) }));
  const part = Number.isNaN(a.part) ? (Number.isNaN(b.part) ? 50 : 100 - b.part) : a.part;
  const repli = b.couleur === 'transparent' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(a.couleur) ? transparence(a.couleur, part)
    : part >= 50 || propriete.startsWith('outline') ? a.couleur // un contour de focus doit rester visible
      : b.couleur;
  return sansMelange(valeur.slice(0, debut) + repli + valeur.slice(fin), propriete);
}

/**
 * Module PostCSS. Avant 2023, les navigateurs ne savent pas mélanger deux couleurs (`color-mix`) : la propriété
 * entière est alors perdue, fond compris. Chaque règle concernée reçoit une règle de repli, lue par eux seuls.
 */
export function couleursDeRepli() {
  return {
    postcssPlugin: 'couleurs-de-repli',
    OnceExit(racine, { AtRule }) {
      racine.walkRules((regle) => {
        if (regle.parent.type === 'atrule' && /keyframes$/.test(regle.parent.name)) return;
        const concernees = regle.nodes.filter((d) => d.type === 'decl' && d.value.includes('color-mix('));
        if (!concernees.length) return;
        const repli = regle.clone({ nodes: [] });
        for (const d of concernees) repli.append(d.clone({ value: sansMelange(d.value, d.prop) }));
        const condition = new AtRule({ name: 'supports', params: SANS_MELANGE });
        condition.append(repli);
        regle.after(condition);
      });
    },
  };
}
