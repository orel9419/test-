/**
 * Sons du jeu, fabriqués à la volée par le navigateur (Web Audio) : papier,
 * tampon, marteau, roulement de tambour, applaudissements, jingle des
 * soirées électorales. Aucun fichier à télécharger, aucun enregistrement
 * emprunté. Tout reste silencieux si le joueur coupe le son, si le navigateur
 * ne sait pas faire, ou tant que le joueur n'a rien touché (règle des
 * navigateurs : pas de son avant un premier geste).
 */
let contexte = null;
let sortie = null;
let bruit = null;
let actifs = true;

/** Active ou coupe les sons (réglage « Sons » des options). */
export function reglerSons(oui) {
  actifs = !!oui;
  if (sortie && contexte) { try { sortie.gain.setTargetAtTime(actifs ? 0.5 : 0, contexte.currentTime, 0.02); } catch { /* contexte fermé */ } }
}
export const sonsActifs = () => actifs;

/** Prépare le contexte audio ; à appeler pendant un geste du joueur (clic, touche). */
export function preparerSons() {
  if (!actifs || typeof window === 'undefined') return null;
  try {
    const Contexte = window.AudioContext ?? window.webkitAudioContext;
    if (!Contexte) return null;
    if (!contexte) {
      contexte = new Contexte();
      const compresseur = contexte.createDynamicsCompressor();
      sortie = contexte.createGain();
      sortie.gain.value = 0.5;
      sortie.connect(compresseur);
      compresseur.connect(contexte.destination);
      // Une seconde de bruit blanc, réutilisée par tous les sons percutés ou soufflés
      bruit = contexte.createBuffer(1, contexte.sampleRate, contexte.sampleRate);
      const d = bruit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (contexte.state === 'suspended') contexte.resume?.();
    return contexte;
  } catch { return null; }
}

/** Note : oscillateur avec attaque courte et extinction douce. */
function note(c, { f, f2 = null, t = 0, d = 0.2, v = 0.2, type = 'sine', attaque = 0.006, filtre = null }) {
  const t0 = c.currentTime + t;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  if (filtre) {
    const b = c.createBiquadFilter();
    b.type = 'lowpass'; b.frequency.value = filtre;
    o.connect(b); b.connect(g);
  } else o.connect(g);
  g.connect(sortie);
  o.start(t0); o.stop(t0 + d + 0.03);
}

/** Souffle : bruit filtré (papier, frottement, foule). */
function souffle(c, { t = 0, d = 0.12, v = 0.2, type = 'bandpass', f = 2000, f2 = null, q = 0.8, attaque = 0.004 }) {
  const t0 = c.currentTime + t;
  const s = c.createBufferSource();
  const b = c.createBiquadFilter();
  const g = c.createGain();
  s.buffer = bruit; s.loop = true;
  b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f, t0);
  if (f2) b.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  s.connect(b); b.connect(g); g.connect(sortie);
  s.start(t0, Math.random() * 0.6); s.stop(t0 + d + 0.03);
}

const SONS = {
  clic: (c) => souffle(c, { d: 0.03, v: 0.1, f: 3200, q: 1.2 }),
  papier: (c) => { souffle(c, { d: 0.16, v: 0.13, f: 2600, f2: 5200, q: 0.7, attaque: 0.05 }); souffle(c, { t: 0.09, d: 0.12, v: 0.08, f: 4200, f2: 2400, q: 0.7, attaque: 0.03 }); },
  // Une plume sur le papier : cinq traits brefs
  plume: (c) => { for (const [t, d, f] of [[0, 0.11, 5200], [0.15, 0.07, 6100], [0.26, 0.16, 4700], [0.47, 0.08, 5900], [0.6, 0.24, 4300]]) souffle(c, { t, d, v: 0.055, f, f2: f * 0.8, q: 1.6, attaque: 0.02 }); },
  dechirer: (c) => { souffle(c, { d: 0.42, v: 0.2, f: 2100, f2: 5200, q: 0.5, attaque: 0.03 }); for (let i = 0; i < 9; i++) souffle(c, { t: i * 0.043, d: 0.03, v: 0.16, f: 1500 + i * 330, q: 1.4 }); },
  tampon: (c) => { note(c, { f: 150, f2: 55, d: 0.16, v: 0.55 }); souffle(c, { d: 0.07, v: 0.3, type: 'lowpass', f: 1400 }); souffle(c, { t: 0.13, d: 0.05, v: 0.06, f: 2400 }); },
  telephone: (c) => { for (const [f, t] of [[880, 0], [1175, 0.13], [880, 0.26], [880, 0.75], [1175, 0.88], [880, 1.01]]) note(c, { f, t, d: 0.12, v: 0.09, type: 'triangle' }); },
  marteau: (c) => { for (const t of [0, 0.32]) { souffle(c, { t, d: 0.05, v: 0.5, type: 'lowpass', f: 2200 }); note(c, { f: 240, f2: 130, t, d: 0.13, v: 0.4, type: 'triangle' }); } },
  tic: (c) => note(c, { f: 1250, d: 0.035, v: 0.07, type: 'square', filtre: 3000 }),
  horloge: (c) => { note(c, { f: 740, d: 0.07, v: 0.16, type: 'triangle' }); souffle(c, { d: 0.02, v: 0.1, f: 4200 }); },
  gong: (c) => { note(c, { f: 196, d: 1.8, v: 0.3 }); note(c, { f: 392, d: 1.3, v: 0.13 }); note(c, { f: 588, d: 0.9, v: 0.07 }); },
  passage: (c) => souffle(c, { d: 0.42, v: 0.12, f: 500, f2: 3400, q: 0.6, attaque: 0.16 }),
  succes: (c) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(c, { f, t: i * 0.09, d: 0.5, v: 0.15, type: 'triangle' })); note(c, { f: 261.63, t: 0.27, d: 0.8, v: 0.12 }); },
  echec: (c) => { [392, 349.23, 293.66].forEach((f, i) => note(c, { f, t: i * 0.17, d: 0.5, v: 0.15, type: 'triangle', filtre: 1500 })); note(c, { f: 98, t: 0.34, d: 0.9, v: 0.2 }); },
  applaudissements: (c) => { for (let i = 0; i < 95; i++) { const t = Math.random() * 1.9; souffle(c, { t, d: 0.035 + Math.random() * 0.03, v: 0.1 * (t < 0.3 ? 0.5 + t : 1) * (1 - t / 2.6), f: 1100 + Math.random() * 1700, q: 1.1 }); } },
  protestations: (c) => { for (let i = 0; i < 9; i++) note(c, { f: 130 + Math.random() * 90, f2: 95 + Math.random() * 40, t: Math.random() * 0.5, d: 0.9 + Math.random() * 0.5, v: 0.045, type: 'sawtooth', filtre: 520, attaque: 0.2 }); souffle(c, { d: 1.5, v: 0.05, type: 'lowpass', f: 600, attaque: 0.4 }); },
  // Soirée électorale : appel cuivré puis accord tenu
  jingle: (c) => {
    const cuivre = (f, t, d, v = 0.09) => { note(c, { f, t, d, v, type: 'sawtooth', filtre: 1700, attaque: 0.03 }); note(c, { f: f * 1.004, t, d, v: v * 0.7, type: 'sawtooth', filtre: 1400, attaque: 0.03 }); };
    cuivre(392, 0, 0.16); cuivre(392, 0.18, 0.16); cuivre(523.25, 0.36, 0.34); cuivre(659.25, 0.72, 0.3); cuivre(783.99, 1.02, 1.2, 0.08); cuivre(523.25, 1.02, 1.2, 0.06); cuivre(329.63, 1.02, 1.2, 0.06);
    for (const [t, v] of [[0, 0.35], [0.36, 0.4], [1.02, 0.5]]) note(c, { f: 98, f2: 60, t, d: 0.5, v });
  },
};

/** Joue un son par son nom (sans effet si le son est coupé). */
export function jouerSon(nom) {
  const c = preparerSons();
  if (!c || !SONS[nom]) return;
  try { SONS[nom](c); } catch { /* son facultatif */ }
}

/**
 * Roulement de tambour pendant `duree` secondes, de plus en plus fort.
 * @returns {function} arrêt immédiat
 */
export function roulement(duree = 3) {
  const c = preparerSons();
  if (!c) return () => {};
  try {
    const t0 = c.currentTime;
    const s = c.createBufferSource();
    const b = c.createBiquadFilter();
    const g = c.createGain();
    const tremblement = c.createOscillator();
    const profondeur = c.createGain();
    s.buffer = bruit; s.loop = true;
    b.type = 'bandpass'; b.frequency.value = 260; b.Q.value = 0.7;
    g.gain.setValueAtTime(0.02, t0);
    g.gain.linearRampToValueAtTime(0.22, t0 + duree);
    tremblement.frequency.value = 23; tremblement.type = 'square';
    profondeur.gain.value = 0.05;
    tremblement.connect(profondeur); profondeur.connect(g.gain);
    s.connect(b); b.connect(g); g.connect(sortie);
    s.start(t0); tremblement.start(t0);
    let fini = false;
    const arreter = () => {
      if (fini) return;
      fini = true;
      try {
        const t = c.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0.0001, t, 0.03);
        s.stop(t + 0.2); tremblement.stop(t + 0.2);
      } catch { /* déjà arrêté */ }
    };
    setTimeout(arreter, duree * 1000 + 80);
    return arreter;
  } catch { return () => {}; }
}

export const NOMS_SONS = Object.keys(SONS);
