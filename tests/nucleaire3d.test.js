/**
 * Le nucléaire en 3D : EPR de Flamanville 3 (coupe, circuits, remplacement du couvercle) et paire
 * d'EPR2 (étapes du chantier). Construction hors navigateur (textures factices), animations pas à pas.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { installerFauxDocument } from './outils/faux-document.js';

installerFauxDocument();
const { construireEPR } = await import('../src/ui/3d/nucleaire.js');

const sansNaN = (g) => { let ok = true; g.updateMatrixWorld(true); g.traverse((o) => { if (o.matrixWorld.elements.some((v) => Number.isNaN(v))) ok = false; }); return ok; };
/** Joue l'animation de t0 à t1 (ms) par pas de 16 ms. */
const jouer = (g, api, t0, t1) => { for (let t = t0; t <= t1; t += 16) g.userData.animer(t, api); return t1; };
const ids = (g) => g.userData.commandes.map((c) => c.id);
const textes = (g) => g.userData.legendes.map((l) => l.texte);
const uniques = (g) => new Set(textes(g)).size === textes(g).length;
const proche = (v, [x, y, z]) => Math.hypot(v.x - x, v.y - y, v.z - z) < 1e-6;
const visibles = (g) => { let n = 0; g.traverseVisible((o) => { if (o.isMesh) n += 1; }); return n; };

describe('EPR de Flamanville 3', () => {
  it('trois commandes, des légendes uniques et sans valeur invalide', () => {
    const g = construireEPR(THREE, { modele: 'epr' });
    expect(ids(g)).toEqual(['coupe', 'circuits', 'couvercle']);
    expect(g.userData.commandes.find((c) => c.id === 'couvercle').requiert).toBe('coupe');
    expect(uniques(g)).toBe(true);
    expect(textes(g)).toContain('Récupérateur de corium (≈ 170 m²)');
    expect(textes(g)).toContain('Flamanville 1 et 2 (1 330 MW, 1985 et 1986)');
    expect(sansNaN(g)).toBe(true);
    // Les grands plans (plus de 1 000 m) sont réservés à la mer, que la visionneuse anime
    const grands = [];
    g.traverse((o) => { if (o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width >= 1000) grands.push(o); });
    expect(grands).toHaveLength(1);
  });

  it('par défaut, l\'arrêt pour la première visite complète : base vie, couvercle neuf en attente, message d\'accueil', () => {
    const g = construireEPR(THREE, { modele: 'epr' });
    const I = g.userData.tranches[0].interieur;
    expect(I.teteNeuve.visible).toBe(true);
    expect(I.tete.visible).toBe(true);
    expect(textes(g).some((t) => /Base vie/.test(t))).toBe(true);
    expect(g.userData.hud.texte).toMatch(/26 septembre 2026/);
    // Le message d'accueil s'efface environ 11 s après la première image
    jouer(g, {}, 5000, 5000);
    expect(g.userData.hud).not.toBeNull();
    jouer(g, {}, 16100, 16100);
    expect(g.userData.hud).toBeNull();
  });

  it('en service : couvercle neuf en place, cœur lumineux, pas de base vie', () => {
    const g = construireEPR(THREE, { modele: 'epr', donnees: { statut: 'service' } });
    const I = g.userData.tranches[0].interieur;
    expect(I.tete.visible).toBe(false);
    expect(proche(I.teteNeuve.position, [0, 16.6, 0])).toBe(true);
    expect(I.coeur.material.emissiveIntensity).toBeGreaterThan(0);
    expect(textes(g).some((t) => /Base vie/.test(t))).toBe(false);
    expect(g.userData.commandes.find((c) => c.id === 'couvercle').libelle).toMatch(/Revoir/);
    expect(g.userData.hud.texte).toMatch(/produit/);
  });

  it('la vue en coupe ouvre l\'enceinte et la salle des machines ; les légendes suivent', () => {
    const g = construireEPR(THREE, { modele: 'epr' });
    const u = g.userData.tranches[0];
    const api = { coupe: false };
    jouer(g, api, 0, 16);
    const avant = visibles(g);
    const cuve = g.userData.legendes.find((l) => /Cuve et cœur/.test(l.texte));
    const exterieur = g.userData.legendes.find((l) => /double enceinte/.test(l.texte));
    expect(cuve.montrer(api)).toBe(false);
    expect(exterieur.montrer(api)).toBe(true);
    api.coupe = true;
    jouer(g, api, 32, 48);
    expect(u.avant.every((m) => !m.visible)).toBe(true);
    expect(u.salle.toit.visible).toBe(false);
    expect(u.sbGauche.material.opacity).toBeLessThan(0.2);
    expect(visibles(g)).toBeLessThan(avant);
    expect(cuve.montrer(api)).toBe(true);
    expect(exterieur.montrer(api)).toBe(false);
    api.coupe = false;
    jouer(g, api, 64, 80);
    expect(u.avant.every((m) => m.visible)).toBe(true);
    expect(u.sbGauche.material).toBe(u.sbGauche.userData.materiau);
  });

  it('les trois circuits s\'affichent avec leurs légendes, même sans le bouton Légendes', () => {
    const g = construireEPR(THREE, { modele: 'epr' });
    const circuits = g.userData.legendes.filter((l) => /^Circuit|^Eau de mer/.test(l.texte));
    expect(circuits).toHaveLength(3);
    expect(circuits.every((l) => l.toujours)).toBe(true);
    const api = { circuits: true };
    jouer(g, api, 0, 500);
    expect(circuits.every((l) => l.montrer(api))).toBe(true);
    api.circuits = false;
    expect(circuits.some((l) => l.montrer(api))).toBe(false);
    expect(sansNaN(g)).toBe(true);
  });

  it('le pont polaire remplace le couvercle : l\'ancien sur son support, le neuf sur la cuve', () => {
    const g = construireEPR(THREE, { modele: 'epr' });
    const I = g.userData.tranches[0].interieur;
    const api = { coupe: true, couvercle: true };
    jouer(g, api, 0, 16);
    expect(api.couvercle).toBe(false); // commande consommée
    jouer(g, api, 32, 7000);
    expect(I.tete.position.y).toBeGreaterThan(16.6 + 5); // ancien couvercle soulevé
    expect(g.userData.hud.texte).toMatch(/2015/);
    jouer(g, api, 7016, 36000);
    expect(proche(I.tete.position, [16, 26.4, -6])).toBe(true);
    expect(proche(I.teteNeuve.position, [0, 16.6, 0])).toBe(true);
    expect(g.userData.hud.ton).toBe('succes');
    expect(sansNaN(g)).toBe(true);
    // Rejouable, même si l'onglet a été caché pendant l'animation (images sautées)
    api.couvercle = true;
    jouer(g, api, 40000, 40000);
    expect(proche(I.tete.position, [0, 16.6, 0])).toBe(true);
    g.userData.animer(90000, api);
    expect(proche(I.tete.position, [16, 26.4, -6])).toBe(true);
    expect(proche(I.teteNeuve.position, [0, 16.6, 0])).toBe(true);
  });
});

describe('EPR2', () => {
  it('une paire en service par défaut, deux commandes, des légendes uniques', () => {
    const g = construireEPR(THREE, { modele: 'epr2' });
    expect(ids(g)).toEqual(['coupe', 'etape', 'accelere']);
    expect(g.userData.tranches.map((u) => u.etape)).toEqual([5, 5]);
    expect(textes(g)).toEqual(expect.arrayContaining(['Penly 3', 'Penly 4', 'Falaise de craie']));
    expect(uniques(g)).toBe(true);
    expect(sansNaN(g)).toBe(true);
  });

  it('« Étape suivante » parcourt le chantier ; la grue géante pose le dôme', () => {
    const g = construireEPR(THREE, { modele: 'epr2' });
    const [A, B] = g.userData.tranches;
    const api = { etape: false };
    const attendu = [[0, 0], [1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [5, 5]];
    let t = 0;
    for (const [a, b] of attendu) {
      api.etape = true;
      t = jouer(g, api, t + 16, t + 16);
      expect(api.etape).toBe(false);
      expect([A.etape, B.etape]).toEqual([a, b]);
      if (a === 3) {
        expect(g.userData.hud.texte).toMatch(/Levage du dôme/);
        t = jouer(g, api, t + 16, t + 3000);
        expect(A.calotte.position.y).toBeGreaterThan(A.hPeau); // en l'air
        t = jouer(g, api, t + 16, t + 6000);
        expect(proche(A.calotte.position, [0, A.hPeau, 0])).toBe(true); // posé sur le fût
        expect(sansNaN(g)).toBe(true);
      }
    }
    expect(g.userData.hud.ton).toBe('succes');
  });

  it('suit le chantier de la partie : étapes et noms des réacteurs', () => {
    const g = construireEPR(THREE, {
      modele: 'epr2',
      donnees: { site: 'penly', nomSite: 'Penly', unites: [{ nom: 'Penly 3', statut: 'chantier', avancement: 0.3 }, { nom: 'Penly 4', statut: 'projet' }] },
    });
    expect(g.userData.tranches.map((u) => u.etape)).toEqual([2, 0]);
    expect(g.userData.hud.texte).toMatch(/Penly 3 · Murs/);
    expect(uniques(g)).toBe(true);
  });

  it('un site au bord d\'un fleuve, un seul réacteur lancé', () => {
    const g = construireEPR(THREE, {
      modele: 'epr2',
      donnees: { site: 'bugey', nomSite: 'Bugey', voisins: [{ mw: 910 }, { mw: 910 }], texteVoisins: 'Bugey 2 à 5 (910 MW)', unites: [{ nom: 'Bugey 6', statut: 'chantier', avancement: 0.05 }] },
    });
    const [A, B] = g.userData.tranches;
    expect(A.etape).toBe(1);
    expect(B.groupe.visible).toBe(false);
    expect(textes(g)).toContain('Bugey 6');
    expect(textes(g).some((t) => /Falaise|Digues/.test(t))).toBe(false);
    const grands = [];
    g.traverse((o) => { if (o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width >= 1000) grands.push(o); });
    expect(grands).toHaveLength(0); // pas de mer
    expect(uniques(g)).toBe(true);
    expect(sansNaN(g)).toBe(true);
  });

  it('commande : le chantier du réacteur commandé se joue en accéléré, avec les dates de la partie', () => {
    const g = construireEPR(THREE, {
      modele: 'epr2',
      donnees: { site: 'gravelines', nomSite: 'Gravelines', eau: 'mer du Nord', voisins: [{ mw: 910 }, { mw: 910 }], unites: [{ nom: 'Gravelines 7', statut: 'projet', beton: 2031.4, service: 2040.5 }], commande: 1 },
    });
    const [A] = g.userData.tranches;
    expect(A.etape).toBe(0); // terrain nu dès la construction de la scène
    const api = {};
    let t = jouer(g, api, 0, 16);
    expect(g.userData.hud.texte).toMatch(/Gravelines 7 · Terrassement/);
    t = jouer(g, api, t + 16, 4000);
    expect(A.etape).toBe(1);
    expect(g.userData.hud.texte).toMatch(/vers 2031/);
    t = jouer(g, api, t + 16, 12000);
    expect(A.etape).toBe(3); // levage du dôme en cours
    t = jouer(g, api, t + 16, 26000);
    expect(A.etape).toBe(5);
    expect(proche(A.calotte.position, [0, A.hPeau, 0])).toBe(true);
    expect(g.userData.hud.ton).toBe('succes');
    expect(g.userData.hud.texte).toMatch(/En service \(vers 2040\) : 1\s670 MW/);
    expect(sansNaN(g)).toBe(true);
  });

  it('réacteur suivi : « Étape suivante » ne fait avancer que lui ; projet montré terminé', () => {
    const g = construireEPR(THREE, {
      modele: 'epr2',
      donnees: { site: 'bugey', nomSite: 'Bugey', eau: 'Rhône', unites: [{ nom: 'Bugey 6', statut: 'chantier', avancement: 0.5, beton: 2030, service: 2039 }, { nom: 'Bugey 7', statut: 'service', beton: 2031, service: 2040 }], focus: 1, projet: true },
    });
    const [A, B] = g.userData.tranches;
    expect([A.etape, B.etape]).toEqual([3, 5]);
    expect(g.userData.hud.texte).toMatch(/Projet : Bugey 7/);
    const api = { etape: true };
    jouer(g, api, 0, 16);
    expect([A.etape, B.etape]).toEqual([3, 0]);
    api.etape = true;
    jouer(g, api, 32, 48);
    expect([A.etape, B.etape]).toEqual([3, 1]);
  });
});
