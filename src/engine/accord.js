/**
 * Accord en nombre. En français, le pluriel commence à deux : « 0 point »,
 * « 1,5 point », « 2 points ».
 */
export const estPluriel = (n) => Math.abs(Number(n)) >= 2;

/** Le mot accordé, sans le nombre : mot(3, 'trimestre') → « trimestres ». */
export const mot = (n, singulier, pluriel = `${singulier}s`) => (estPluriel(n) ? pluriel : singulier);

/** Le nombre et le mot accordé : combien(3, 'trimestre') → « 3 trimestres ». */
export const combien = (n, singulier, pluriel) => `${n} ${mot(n, singulier, pluriel)}`;

/** Un vote en toutes lettres : « 318 pour, 224 contre, 53 abstentions » ; sans abstention, elles ne sont pas citées. */
export const voixEnClair = (v) => `${v.pour} pour, ${v.contre} contre${v.abstention ? `, ${combien(v.abstention, 'abstention')}` : ''}`;

/** « A », « A et B », « A, B et C ». */
export const enumeration = (liste) => (liste.length < 2 ? (liste[0] ?? '') : `${liste.slice(0, -1).join(', ')} et ${liste[liste.length - 1]}`);

/** Termine une phrase par un point, sauf si elle a déjà sa ponctuation finale. */
export const finDePhrase = (texte) => (/[.!?…]$/.test(texte.trim()) ? texte.trim() : `${texte.trim()}.`);

/** Un nombre dans une phrase du moteur : virgule décimale et vrai signe moins (« −0,1 »). */
export const nombreTexte = (x, decimales = 1) => {
  const s = Math.abs(x).toFixed(decimales).replace('.', ',');
  return x < 0 && /[1-9]/.test(s) ? `−${s}` : s;
};

/** Le même nombre, milliers séparés : « 5 424 ». */
export const grandNombre = (x, decimales = 0) => nombreTexte(x, decimales).replace(/^(−?)(\d+)/, (_, signe, entier) => signe + entier.replace(/\B(?=(\d{3})+$)/g, '\u202f'));

/** Scores de plusieurs partis ramenés à un total de 100 %, dans les mêmes proportions. */
export const surCent = (scores) => {
  const total = Object.values(scores).reduce((s, v) => s + v, 0) || 1;
  return Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, v * 100 / total]));
};

/**
 * Textes du moteur, rédigés en euros : en dollars pour les États-Unis (les montants y sont déjà exprimés dans la
 * monnaie du pays). Accepte un texte, une liste ou un objet ; ne change rien ailleurs.
 */
export function enMonnaie(e, valeur) {
  if (e.statique?.devise !== '$') return valeur;
  if (typeof valeur === 'string') return valeur.replace(/(Md?|k)€/g, '$1$').replace(/ ?€/g, ' $');
  if (Array.isArray(valeur)) return valeur.map((x) => enMonnaie(e, x));
  if (valeur && typeof valeur === 'object') return Object.fromEntries(Object.entries(valeur).map(([k, v]) => [k, enMonnaie(e, v)]));
  return valeur;
}
