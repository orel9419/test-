/** Version de développement de jsx-runtime.js. */
import { jsxDEV as creer, Fragment } from 'react/jsx-dev-runtime';
import { soignerProps } from './typographie.js';

export { Fragment };
export const jsxDEV = (type, props, ...suite) => creer(type, typeof type === 'string' || type === Fragment ? soignerProps(type, props) : props, ...suite);
