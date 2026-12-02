/**
 * Salle des trophées : les succès obtenus restent d'une partie à l'autre, dans
 * ce navigateur. Même clé et même format que la version précédente du site,
 * pour que les joueurs gardent leurs trophées : { [id]: { date, mode, role } }.
 */
export const CLE_TROPHEES = 'cdg:trophees';

/** Trophées enregistrés (objet vide si le stockage est absent ou illisible). */
export function lireTrophees(stockage) {
  try {
    const brut = stockage?.getItem(CLE_TROPHEES);
    if (!brut || brut.length > 20000) return {};
    const donnees = JSON.parse(brut);
    if (!donnees || typeof donnees !== 'object' || Array.isArray(donnees)) return {};
    const propres = {};
    for (const [id, t] of Object.entries(donnees)) {
      if (!/^[a-z0-9_]{2,40}$/.test(id) || !t || typeof t !== 'object') continue;
      propres[id] = {
        date: typeof t.date === 'string' ? t.date.slice(0, 10) : null,
        mode: typeof t.mode === 'string' ? t.mode.slice(0, 20) : null,
        role: typeof t.role === 'string' ? t.role.slice(0, 30) : null,
      };
    }
    return propres;
  } catch {
    return {};
  }
}

/**
 * Ajoute les succès d'une partie à la salle des trophées.
 * @returns {string[]} identifiants des trophées nouvellement obtenus
 */
export function enregistrerTrophees(stockage, succes, { mode = null, role = null } = {}, date = new Date()) {
  if (!succes?.length) return [];
  const trophees = lireTrophees(stockage);
  const nouveaux = [];
  for (const s of succes) {
    if (!s?.id || trophees[s.id]) continue;
    trophees[s.id] = { date: date.toISOString().slice(0, 10), mode, role };
    nouveaux.push(s.id);
  }
  if (nouveaux.length) {
    try { stockage?.setItem(CLE_TROPHEES, JSON.stringify(trophees)); } catch { /* stockage plein ou indisponible */ }
  }
  return nouveaux;
}

/** Progression : trophées obtenus sur le total. */
export const progressionTrophees = (trophees, total) => ({ obtenus: Object.keys(trophees).length, total, part: total ? Object.keys(trophees).length / total : 0 });

/** Stockage du navigateur, s'il est accessible. */
export function stockageNavigateur() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}
