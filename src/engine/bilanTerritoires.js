/**
 * Bilan des déplacements dans les régions. À part du reste (territoires.js)
 * parce que la salle des trophées, visible dès l'accueil, en a besoin : ce
 * fichier n'importe rien.
 */
export const NOMBRE_REGIONS = 18;

/** Visites, régions vues, engagements tenus ou non. */
export function bilanTerritoires(e) {
  const t = e?.territoires;
  if (!t) return { visites: 0, regions: 0, total: NOMBRE_REGIONS, tenues: 0, rompues: 0, enCours: 0 };
  const n = (s) => t.promesses.filter((p) => p.statut === s).length;
  return { visites: t.visites.length, regions: new Set(t.visites.map((v) => v.region)).size, total: NOMBRE_REGIONS, tenues: n('tenue'), rompues: n('rompue'), enCours: n('en_cours') };
}
