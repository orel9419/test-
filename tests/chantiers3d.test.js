/**
 * La 3D des nouveaux réacteurs dans l'écran Énergie : scène du site choisi
 * (projet), d'une commande (chantier en accéléré) et du programme voté.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { creerPartie, reacteursFrance, resumeNucleaire } from '../src/engine/index.js';
import { sceneSiteEPR2, vueDepuisEau, arretConnu } from '../src/ui/ecrans/PolitiqueNucleaire.jsx';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const nouvelle = () => creerPartie({ pays: 'france', donnees: lire('france'), contexte, graine: 7, mode: 'facile' });
const maintenant = (e) => e.trimestre.annee + (e.trimestre.t - 1) / 4 + 0.125;
const scene = (e, decisions, siteId, slot = null, commande = null) => sceneSiteEPR2({ n: resumeNucleaire(e, decisions), reacteurs: reacteursFrance(e), maintenant: maintenant(e), siteId, slot, commande });

describe('Chantiers d\'EPR2 en 3D', () => {
  it('site choisi : le prochain réacteur, montré terminé, entre les réacteurs en service du site', () => {
    const e = nouvelle();
    const s = scene(e, null, 'gravelines');
    expect(s.titre).toMatch(/Gravelines 7, le 1er EPR2 de la série \(projet\)/);
    expect(s.donnees).toMatchObject({ site: 'gravelines', nomSite: 'Gravelines', projet: true, focus: 0 });
    expect(s.donnees.voisins).toHaveLength(6);
    expect(s.donnees.texteVoisins).toBe('Gravelines : 6 × 910 MW en service');
    expect(s.donnees.unites).toEqual([expect.objectContaining({ nom: 'Gravelines 7', statut: 'service' })]);
    expect(s.donnees.commande).toBeUndefined();
  });

  it('commande : le réacteur lancé est suivi et son chantier joué en accéléré', () => {
    const e = nouvelle();
    const s = scene(e, { construire: ['gravelines'] }, 'gravelines', 'gravelines-1', 42);
    expect(s.titre).toBe('Commande : Gravelines 7, son chantier en accéléré');
    expect(s.donnees.commande).toBe(42);
    expect(s.donnees.projet).toBe(false);
    const u = s.donnees.unites[0];
    expect(u).toMatchObject({ nom: 'Gravelines 7', statut: 'projet', avancement: 0 });
    expect(u.service - u.beton).toBeGreaterThan(5);
    // Second réacteur possible sur ce site : il n'est pas ajouté tant qu'on suit la commande
    expect(s.donnees.unites).toHaveLength(1);
    // Sans le jeton de commande (lancement annulé puis vue rouverte) : simple vue du chantier
    expect(scene(e, { construire: ['gravelines'] }, 'gravelines', 'gravelines-1').donnees.commande).toBeUndefined();
  });

  it('programme voté : la paire de Penly, noms réels et réacteur suivi', () => {
    const e = nouvelle();
    e.reformes.actives.push({ id: 'nucleaire_epr2', option: 'six', appliquee: true, tourAdoption: 1, tourEffet: 1, pilotage: {} });
    const s = scene(e, null, 'penly', 'penly-2');
    expect(s.donnees.unites.map((u) => u.nom)).toEqual(['Penly 3', 'Penly 4']);
    expect(s.donnees.focus).toBe(1);
    expect(s.titre).toBe('En 3D : Penly 4 (programme voté)');
    expect(s.donnees.texteVoisins).toMatch(/^Penly : 2 × 1\s330 MW en service$/); // espace fine insécable des milliers
  });

  it('site sur un fleuve sans réacteur en service (Creys-Mépieu) : pas de silhouettes', () => {
    const s = scene(nouvelle(), null, 'creys');
    expect(s.donnees.voisins).toEqual([]);
    expect(s.donnees.texteVoisins).toBeUndefined();
    expect(s.donnees.eau).toBe('Rhône');
    // La vue « Depuis la mer » prend le nom du fleuve
    expect(s.nomsVues).toEqual({ 'Depuis la mer': 'Depuis le Rhône' });
  });

  it('vue depuis l\'eau : la mer, l\'estuaire ou le fleuve du site', () => {
    expect(vueDepuisEau('Manche')).toBe('Depuis la mer');
    expect(vueDepuisEau('mer du Nord')).toBe('Depuis la mer');
    expect(vueDepuisEau('estuaire de la Gironde')).toBe("Depuis l'estuaire");
    expect(vueDepuisEau('Rhône')).toBe('Depuis le Rhône');
    expect(vueDepuisEau('Loire')).toBe('Depuis la Loire');
    expect(vueDepuisEau('Moselle')).toBe('Depuis la Moselle');
    // Les sites en bord de mer gardent le nom par défaut
    expect(scene(nouvelle(), null, 'gravelines').nomsVues).toBeNull();
  });
});

describe('Flamanville 3 : arrêt réel au début de la partie', () => {
  it('à l\'arrêt pour sa première visite complète jusqu\'à l\'automne 2027, sans changer le moteur', () => {
    const e = nouvelle();
    const fl3 = reacteursFrance(e).find((r) => r.id === 'flamanville-3');
    expect(fl3.statut).toBe('service'); // le moteur le compte dans la disponibilité moyenne du parc
    const a = arretConnu(fl3, maintenant(e));
    expect(a?.titre).toBe('Première visite complète');
    expect(a.texte).toMatch(/26 septembre 2026/);
    expect(arretConnu(fl3, 2027.875)).toBeNull(); // fin 2027 : redémarré
    expect(arretConnu({ ...fl3, statut: 'ferme' }, maintenant(e))).toBeNull();
    expect(arretConnu(reacteursFrance(e).find((r) => r.id === 'flamanville-1'), maintenant(e))).toBeNull();
  });
});
