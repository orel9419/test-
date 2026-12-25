/** Aides de dessin communes aux images à partager (éléments « canvas »). */

/** Coupe un texte en lignes qui tiennent dans la largeur donnée, avec la police en cours. */
export function couperEnLignes(ctx, texte, largeur) {
  const res = [];
  let ligne = '';
  for (const m of texte.split(' ')) {
    const essai = ligne ? `${ligne} ${m}` : m;
    if (ctx.measureText(essai).width > largeur && ligne) { res.push(ligne); ligne = m; } else ligne = essai;
  }
  if (ligne) res.push(ligne);
  return res;
}
