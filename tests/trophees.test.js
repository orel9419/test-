/**
 * Salle des trophées : succès conservés d'une partie à l'autre (clé cdg:trophees,
 * format de la version précédente du site).
 */
import { describe, it, expect } from 'vitest';
import { lireTrophees, enregistrerTrophees, progressionTrophees, CLE_TROPHEES } from '../src/ui/trophees.js';

const memoire = (initial = {}) => { const m = new Map(Object.entries(initial)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };

describe('Salle des trophées', () => {
  it('enregistre les nouveaux succès une seule fois, avec la date, le mode et le rôle', () => {
    const s = memoire();
    const date = new Date('2027-03-15T10:00:00Z');
    expect(enregistrerTrophees(s, [{ id: 'premier_budget' }, { id: 'deficit_3' }], { mode: 'expert', role: 'president' }, date)).toEqual(['premier_budget', 'deficit_3']);
    expect(enregistrerTrophees(s, [{ id: 'premier_budget' }], { mode: 'facile' }, date)).toEqual([]);
    const t = lireTrophees(s);
    expect(t.premier_budget).toEqual({ date: '2027-03-15', mode: 'expert', role: 'president' });
    expect(progressionTrophees(t, 16)).toEqual({ obtenus: 2, total: 16, part: 2 / 16 });
  });

  it('lit les trophées de la version précédente et ignore une valeur corrompue', () => {
    const ancien = memoire({ [CLE_TROPHEES]: JSON.stringify({ sans_493: { date: '2026-11-20T08:00', mode: 'facile', role: 'chef_gouvernement' }, '<script>': { date: 'x' } }) });
    expect(Object.keys(lireTrophees(ancien))).toEqual(['sans_493']);
    expect(lireTrophees(ancien).sans_493.date).toBe('2026-11-20');
    expect(lireTrophees(memoire({ [CLE_TROPHEES]: '{pas du json' }))).toEqual({});
    expect(lireTrophees(null)).toEqual({});
  });
});
