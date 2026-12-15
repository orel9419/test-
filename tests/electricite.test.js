/**
 * Électricité : parc nucléaire réacteur par réacteur (France), mix par
 * filière, échanges, prix, émissions, sécurité d'approvisionnement, et les
 * décisions de l'onglet Énergie. Seul l'écart entre la trajectoire réelle et
 * la référence (politique en vigueur et réformes) touche l'économie.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  creerPartie, jouerTour, resumeElectricite, reacteursFrance, chantiersEPR2, projeterElectricite,
  leviersElectricite, calendrierEPR2, REACTEURS_FRANCE, SITES_NUCLEAIRES, PALIERS, EPR2, DEPART_ELECTRICITE,
} from '../src/engine/index.js';
import { bilanPhysique, contexteElectricite } from '../src/engine/electricite.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../countries/${f}.json`, import.meta.url), 'utf8'));
const contexte = lire('_contexte-mondial');
const FICHIERS = { france: 'france', allemagne: 'allemagne', etatsUnis: 'etats-unis' };
const nouvelle = (pays = 'france', graine = 7, options = {}) => creerPartie({ pays, donnees: lire(FICHIERS[pays]), contexte, graine, mode: 'facile', ...options });
const SANS = { evenementsActifs: false, sansPolitique: true };
const POLITIQUE = { evenementsActifs: false };
const jouer = (e, n, options = SANS, decisions = () => ({})) => {
  let x = e;
  for (let k = 0; k < n && !x.termine; k++) x = jouerTour(x, decisions(k, x), options);
  return x;
};
const adopter = (e, id, option, tour = 1) => {
  e.reformes.actives.push({ id, option, appliquee: true, tourAdoption: tour, tourEffet: tour, pilotage: {} });
  return e;
};

describe('données du parc', () => {
  it('57 réacteurs en service, environ 63 GW, chacun rattaché à un site et à un palier connus', () => {
    expect(REACTEURS_FRANCE).toHaveLength(57);
    const gw = REACTEURS_FRANCE.reduce((s, r) => s + r.mw, 0) / 1000;
    expect(gw).toBeGreaterThan(62.5);
    expect(gw).toBeLessThan(63.5);
    for (const r of REACTEURS_FRANCE) {
      expect(PALIERS[r.palier]).toBeDefined();
      expect(SITES_NUCLEAIRES.some((s) => s.id === r.site)).toBe(true);
      expect(r.annee).toBeGreaterThanOrEqual(1977);
    }
    expect(new Set(REACTEURS_FRANCE.map((r) => r.id)).size).toBe(57);
  });

  it('six EPR2 en première phase, huit en seconde', () => {
    expect(EPR2.phase1).toHaveLength(6);
    expect(EPR2.phase2).toHaveLength(8);
  });

  it('les rythmes de départ sont dans les bornes des curseurs', () => {
    for (const d of Object.values(DEPART_ELECTRICITE)) {
      for (const [k, v] of Object.entries(d.rythmes)) {
        expect(v).toBeGreaterThanOrEqual(d.bornes[k][0]);
        expect(v).toBeLessThanOrEqual(d.bornes[k][1]);
      }
    }
  });
});

describe('bilan de départ', () => {
  it('France : production, nucléaire, exportations et intensité proches des bilans 2025 et 2026', () => {
    const r = resumeElectricite(nouvelle());
    expect(r.production).toBeGreaterThan(535);
    expect(r.production).toBeLessThan(570);
    expect(r.partNucleaire).toBeGreaterThan(62);
    expect(r.partNucleaire).toBeLessThan(70);
    expect(r.exportations).toBeGreaterThan(80);
    expect(r.exportations).toBeLessThan(110);
    expect(r.intensite).toBeLessThan(30);
    expect(r.reacteurs).toBe(57);
    expect(r.tarif).toBeCloseTo(0.199, 3);
  });

  it('Allemagne et États-Unis : bilans 2025 retrouvés', () => {
    const de = nouvelle('allemagne').electricite.dernier.reel;
    expect(de.exportations).toBeCloseTo(-21.9, 0);
    expect(de.production.charbon + de.production.gaz).toBeGreaterThan(130);
    const us = nouvelle('etatsUnis').electricite.dernier.reel;
    expect(us.total).toBeGreaterThan(4300);
    expect(us.production.gaz / us.total).toBeGreaterThan(0.35);
  });
});

describe('neutralité', () => {
  it('sans décision ni aléa, la trajectoire réelle reste la référence : aucun effet sur l\'économie', () => {
    let e = nouvelle();
    for (let k = 0; k < 8; k++) {
      e = jouerTour(e, {}, POLITIQUE);
      const f = e.electricite.effets;
      expect(f.soldeEnergie).toBe(0);
      expect(f.emissions).toBe(0);
      expect(f.facteurPrix).toBe(1);
      expect(f.depenses).toBe(0);
      expect(f.chocPIB).toBe(0);
    }
  });

  it('les aléas ne dépendent pas des décisions (même hiver, même canicule)', () => {
    const opts = { evenementsActifs: true };
    const suite = (decider) => {
      let e = nouvelle('france', 21);
      const s = [];
      for (let k = 0; k < 8 && !e.termine; k++) {
        e = jouerTour(e, decider(k), opts);
        const a = e.electricite.aleas;
        s.push([a.hydraulicite.toFixed(4), a.vent.toFixed(4), a.canicule, a.froid].join('/'));
      }
      return s;
    };
    const a = suite(() => ({}));
    const b = suite((k) => (k === 0 ? { energie: { rythmes: { solaire: 9 }, fermer: ['bugey-2'] } } : {}));
    const n = Math.min(a.length, b.length);
    expect(n).toBeGreaterThan(2);
    expect(b.slice(0, n)).toEqual(a.slice(0, n));
  });

  it('une partie sauvegardée avant ce module reprend avec des capacités rattrapées', () => {
    let e = jouer(nouvelle(), 9);
    const solaire = e.electricite.capacites.reel.solaire;
    delete e.electricite;
    e = jouerTour(e, {}, SANS);
    expect(e.electricite.capacites.reel.solaire).toBeGreaterThan(solaire);
    expect(e.electricite.capacites.reel.solaire).toBeLessThan(solaire + 2);
    expect(e.electricite.effets.soldeEnergie).toBe(0);
  });
});

describe('décisions : France', () => {
  it('fermer un réacteur : moins de production, des exportations perdues et une indemnité versée sur un an', () => {
    let e = jouerTour(nouvelle(), { energie: { fermer: ['bugey-2'] } }, SANS);
    const r = reacteursFrance(e).find((x) => x.id === 'bugey-2');
    expect(r.statut).toBe('ferme');
    const { reel, ref } = e.electricite.dernier;
    expect(ref.production.nucleaire - reel.production.nucleaire).toBeGreaterThan(4);
    expect(e.electricite.effets.soldeEnergie).toBeLessThan(0);
    expect(e.electricite.effets.indemnites).toBeGreaterThan(0);
    e = jouer(e, 4);
    expect(e.electricite.effets.indemnites).toBe(0);
    expect(e.journal.some((j) => j.type === 'energie' && j.texte.includes('Fermeture anticipée'))).toBe(true);
  });

  it('hausse de puissance d\'un réacteur de 1 300 MW : +3 % au bout de deux ans', () => {
    const id = REACTEURS_FRANCE.find((r) => r.palier === 'P4').id;
    let e = jouerTour(nouvelle(), { energie: { hausse: [id] } }, SANS);
    expect(reacteursFrance(e).find((x) => x.id === id).hausse).toBe(true);
    const avant = reacteursFrance(e).find((x) => x.id === id).mw;
    e = jouer(e, 8);
    expect(reacteursFrance(e).find((x) => x.id === id).mw).toBeCloseTo(avant * 1.03, 0);
  });

  it('accélérer le solaire : plus de capacité que la référence, moins d\'émissions, un soutien public', () => {
    const e = jouer(nouvelle(), 4, SANS, (k) => (k === 0 ? { energie: { rythmes: { solaire: 8 } } } : {}));
    const st = e.electricite;
    expect(st.capacites.reel.solaire - st.capacites.ref.solaire).toBeGreaterThan(4);
    expect(st.effets.emissions).toBeLessThanOrEqual(0);
    expect(Number.isFinite(st.effets.soutien)).toBe(true);
    expect(st.effets.soutien).not.toBe(0);
  });

  it('électrifier les usages : plus de consommation, moins d\'émissions, des aides au budget', () => {
    const e = jouer(nouvelle(), 4, SANS, (k) => (k === 0 ? { energie: { rythmes: { electrification: 10 } } } : {}));
    const { reel, ref } = e.electricite.dernier;
    expect(reel.demande - ref.demande).toBeGreaterThan(4);
    expect(e.electricite.effets.emissions).toBeLessThan(0);
    expect(e.electricite.effets.electrification).toBeCloseTo(6 * 0.8, 1);
    expect(e.electricite.effets.depenses).toBeGreaterThan(4);
  });

  it('effacement de consommation : 2 GW de marge en plus l\'hiver, pour 0,2 Md€ par an', () => {
    const e = jouerTour(nouvelle(), { energie: { securite: { effacement: true } } }, SANS);
    const { reel, ref } = e.electricite.dernier;
    expect(reel.marge - ref.marge).toBeCloseTo(2, 1);
    expect(e.electricite.effets.mesures).toBeCloseTo(0.2, 5);
  });

  it('un défaut générique sur tous les paliers fait plonger la marge d\'hiver', () => {
    const e = nouvelle();
    const st = e.electricite;
    const ctx = contexteElectricite(e);
    const avant = bilanPhysique(e, st, 'reel', e.trimestre, ctx).marge;
    st.aleas.defaut = { paliers: Object.keys(PALIERS), jusqua: e.tour + 5, debut: e.tour };
    const apres = bilanPhysique(e, st, 'reel', e.trimestre, ctx).marge;
    expect(avant - apres).toBeGreaterThan(20);
    expect(apres).toBeLessThan(0);
  });
});

describe('EPR2', () => {
  it('sans le vote du prêt de l\'État, aucun chantier ; avec, six réacteurs, le premier vers 2038', () => {
    expect(calendrierEPR2(nouvelle())).toEqual([]);
    const e = adopter(nouvelle(), 'nucleaire_epr2', 'six');
    const u = calendrierEPR2(e);
    expect(u).toHaveLength(6);
    expect(u[0].service).toBeGreaterThanOrEqual(2038);
    expect(u[0].service).toBeLessThan(2039.5);
    expect(chantiersEPR2(e).every((x) => x.statut === 'projet')).toBe(true);
    expect(calendrierEPR2(adopter(nouvelle(), 'nucleaire_epr2', 'quatorze'))).toHaveLength(14);
    expect(calendrierEPR2(adopter(nouvelle(), 'nucleaire_epr2', 'renoncer'))).toEqual([]);
  });

  it('les EPR2 entrent dans la projection de production', () => {
    const sans = projeterElectricite(nouvelle(), [2045])[0];
    const avec = projeterElectricite(adopter(nouvelle(), 'nucleaire_epr2', 'six'), [2045])[0];
    expect(avec.ref.epr2EnService).toBe(6);
    expect(avec.ref.capacites.nucleaire - sans.ref.capacites.nucleaire).toBeCloseTo(6 * 1.67, 1);
  });
});

describe('projections', () => {
  it('référence : consommation proche de la trajectoire lente de RTE (470 TWh en 2030, 505 en 2035)', () => {
    const [p30, p35] = projeterElectricite(nouvelle(), [2030, 2035]);
    expect(p30.ref.demande).toBeGreaterThan(455);
    expect(p30.ref.demande).toBeLessThan(485);
    expect(p35.ref.demande).toBeGreaterThan(490);
    expect(p35.ref.demande).toBeLessThan(525);
    expect(p30.ecarts.soldeEnergie).toBe(0);
  });

  it('une décision envisagée se voit dans la projection sans changer la partie', () => {
    const e = nouvelle();
    const [p] = projeterElectricite(e, [2032], { rythmes: { solaire: 8, electrification: 10 } });
    expect(p.reel.capacites.solaire - p.ref.capacites.solaire).toBeGreaterThan(20);
    expect(p.ecarts.emissions).toBeLessThan(0);
    expect(p.ecarts.budget).toBeGreaterThan(0);
    expect(e.electricite.politique.rythmes.solaire).toBe(DEPART_ELECTRICITE.france.rythmes.solaire);
  });

  it('leviers : rythmes avec unité, référence et choix', () => {
    const l = leviersElectricite(nouvelle());
    expect(l.france).toBe(true);
    const elec = l.rythmes.find((x) => x.id === 'electrification');
    expect(elec.unite).toBe('TWh par an');
    expect(elec.reference).toBe(4);
    expect(l.rythmes.find((x) => x.id === 'solaire').choix).toBe(3.5);
  });
});

describe('décisions : Allemagne et États-Unis', () => {
  it('Allemagne : sortie du charbon avancée à 2030, moins d\'émissions, des indemnités', () => {
    const e = jouer(nouvelle('allemagne'), 6, SANS, (k) => (k === 0 ? { energie: { charbon: 'accelerer' } } : {}));
    const st = e.electricite;
    expect(st.capacites.reel.charbon).toBeLessThan(st.capacites.ref.charbon - 3);
    expect(st.effets.emissions).toBeLessThan(0);
    expect(st.effets.mesures).toBeCloseTo(1.5, 5);
  });

  it('États-Unis : rétablir les crédits d\'impôt accélère le solaire et coûte au budget fédéral', () => {
    const e = jouer(nouvelle('etatsUnis'), 6, SANS, (k) => (k === 0 ? { energie: { credits: true, nucleaireNeuf: true } } : {}));
    const st = e.electricite;
    expect(st.capacites.reel.solaire).toBeGreaterThan(st.capacites.ref.solaire);
    expect(st.effets.mesures).toBeCloseTo(21, 5);
    expect(st.effets.emissions).toBeLessThan(0);
  });
});

describe('aléas', () => {
  it('sur de nombreux trimestres, canicules et sécheresses arrivent, sans défaut générique systématique', () => {
    const types = {};
    for (const g of [3, 5, 8]) {
      let e = nouvelle('france', g, { calendrier: 'horizon2050' });
      for (let k = 0; k < 24 && !e.termine; k++) {
        e = jouerTour(e, {}, { evenementsActifs: true });
        for (const x of e.electricite.evenements) types[x.type] = (types[x.type] ?? 0) + 1;
      }
    }
    expect(types.canicule ?? 0).toBeGreaterThan(0);
    expect(types.defaut ?? 0).toBeLessThan(3);
  });
});

describe('Électricité : la presse et le conseiller', () => {
  it('la presse commente une fermeture anticipée et un changement de rythme', () => {
    const e = jouerTour(nouvelle(), { energie: { fermer: ['bugey-2'], rythmes: { solaire: 8 } } }, POLITIQUE);
    const sujets = e.presse.editions.at(-1).sujets;
    const fermeture = sujets.find((s) => s.id === 'energie-fermeture');
    expect(fermeture?.titre).toMatch(/Bugey 2 fermé par anticipation/);
    expect(fermeture.regards.length).toBeGreaterThanOrEqual(2);
    expect(sujets.find((s) => s.id === 'energie-rythmes')?.titre).toMatch(/accélère/);
  });

  it('les événements du réseau font l\'actualité (canicule, froid, autorité de sûreté)', () => {
    let e = nouvelle('france', 3);
    const vus = new Set();
    for (let k = 0; k < 16 && !e.termine; k++) {
      const choix = {}; for (const x of e.evenements.enAttente) choix[x.id] = x.choix?.[0]?.id;
      e = jouerTour(e, { evenements: choix }, { evenementsActifs: true });
      for (const s of e.presse.editions.at(-1).sujets) if (s.id?.startsWith('energie-')) vus.add(s.id.replace(/-[A-Z].*$/, ''));
      const evts = (e.resultatsTour.energie?.evenements ?? []).filter((x) => !x.discret);
      for (const ev of evts) expect(e.presse.editions.at(-1).sujets.some((s) => s.id?.startsWith('energie-'))).toBe(true);
    }
    expect(vus.size).toBeGreaterThan(0);
  });

  it('le conseiller signale une marge d\'hiver faible', async () => {
    const { conseils } = await import('../src/engine/index.js');
    const e = nouvelle();
    e.electricite.dernier.reel.marge = -2;
    e.trimestre = { annee: 2026, t: 4 };
    const c = conseils(e, null, {});
    expect(c.some((k) => k.onglet === 'energie' && k.niveau === 'alerte')).toBe(true);
  });
});
