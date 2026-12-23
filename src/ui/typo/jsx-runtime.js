/**
 * Moteur JSX du jeu : celui de React, avec une typographie française soignée
 * pour tout texte affiché (voir typographie.js). Branché dans vite.config.js.
 */
import { jsx as creer, jsxs as creerListe, Fragment } from 'react/jsx-runtime';
import { soignerProps } from './typographie.js';

const affichable = (type) => typeof type === 'string' || type === Fragment;

export { Fragment };
export const jsx = (type, props, cle) => creer(type, affichable(type) ? soignerProps(type, props) : props, cle);
export const jsxs = (type, props, cle) => creerListe(type, affichable(type) ? soignerProps(type, props) : props, cle);
