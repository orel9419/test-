/**
 * Typographie française à l'affichage : espaces insécables devant « ? ! ; : % € »,
 * à l'intérieur des guillemets, dans les milliers (« 1 700 ») et entre un nombre
 * et son unité. Les données du jeu gardent des espaces ordinaires ; seul ce qui
 * s'affiche est corrigé, pour qu'aucune ligne ne commence par un signe isolé.
 */
const FINE = '\u202f';
const INSECABLE = '\u00a0';
const UNITES = '(?:Mds?[€$]?|M[€$]|Mt|TWh|GWh?|MW|kWh|pts?|pb|points?|km|milliards?|millions?|ans?|mois|sièges|voix)';
const SUSPECT = /« | »| [?!;:%€$]|\d [\dMTGkpamsv]|^ [MTGkpamsv]/;
const MILLIERS = /(^|[^\d,.])(\d{1,3}(?: \d{3})+)(?!\d)/g;
const NOMBRE_UNITE = new RegExp(`(\\d) (?=${UNITES}(?![\\wÀ-ÿ]))`, 'g');
const UNITE_EN_TETE = new RegExp(`^ (?=${UNITES}(?![\\wÀ-ÿ]))`);

export function typographie(texte) {
  if (!SUSPECT.test(texte)) return texte;
  return texte
    .replace(/« /g, `«${INSECABLE}`)
    .replace(/ »/g, `${INSECABLE}»`)
    .replace(/ (?=[?!;])/g, FINE)
    .replace(/ (?=:(?:\s|$))/g, INSECABLE)
    .replace(/ (?=[%€$])/g, INSECABLE)
    .replace(MILLIERS, (_, avant, n) => avant + n.replace(/ /g, FINE))
    .replace(NOMBRE_UNITE, `$1${INSECABLE}`)
    .replace(UNITE_EN_TETE, INSECABLE);
}

/** Éléments dont le texte ne doit pas être retouché. */
const SANS_RETOUCHE = new Set(['code', 'pre', 'style', 'script', 'textarea']);
const ATTRIBUTS = ['title', 'aria-label', 'placeholder'];

/** Propriétés d'un élément HTML ou SVG, textes corrigés (le même objet si rien ne change). */
export function soignerProps(type, props) {
  if (!props || (typeof type === 'string' && SANS_RETOUCHE.has(type))) return props;
  let sortie = props;
  const { children } = props;
  if (typeof children === 'string') {
    const t = typographie(children);
    if (t !== children) sortie = { ...props, children: t };
  } else if (Array.isArray(children)) {
    let liste = null;
    for (let i = 0; i < children.length; i++) {
      if (typeof children[i] !== 'string') continue;
      const t = typographie(children[i]);
      if (t !== children[i]) { liste ??= children.slice(); liste[i] = t; }
    }
    if (liste) sortie = { ...props, children: liste };
  }
  for (const a of ATTRIBUTS) {
    if (typeof props[a] !== 'string') continue;
    const t = typographie(props[a]);
    if (t !== props[a]) { if (sortie === props) sortie = { ...props }; sortie[a] = t; }
  }
  return sortie;
}
