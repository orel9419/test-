import { useEffect, useRef } from 'react';

const ATTEIGNABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Clavier dans une fenêtre : le focus y entre à l'ouverture, la touche Tab n'en sort pas, et à la
 * fermeture il revient au bouton qui l'avait ouverte (`rendre: false` pour s'en passer).
 */
export function useFocusFenetre(ref, { rendre = true } = {}) {
  const origine = useRef(undefined);
  if (origine.current === undefined) origine.current = document.activeElement; // lu avant qu'un champ en « autoFocus » ne le prenne
  useEffect(() => {
    const fenetre = ref.current;
    if (!fenetre) return undefined;
    if (!fenetre.contains(document.activeElement)) fenetre.focus({ preventScroll: true });
    const tourner = (ev) => {
      if (ev.key !== 'Tab') return;
      const liste = [...fenetre.querySelectorAll(ATTEIGNABLES)].filter((e) => e.getClientRects().length > 0);
      const ici = document.activeElement;
      const bord = ev.shiftKey ? liste[0] : liste.at(-1);
      if (liste.length && ici !== bord && !(ev.shiftKey && ici === fenetre)) return;
      ev.preventDefault();
      (ev.shiftKey ? liste.at(-1) : liste[0])?.focus();
    };
    fenetre.addEventListener('keydown', tourner);
    return () => {
      fenetre.removeEventListener('keydown', tourner);
      // Une autre fenêtre a pu s'ouvrir dans le même geste : on ne lui reprend pas le focus
      const libre = !document.activeElement || document.activeElement === document.body;
      if (rendre && libre && origine.current?.isConnected) origine.current.focus?.({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
