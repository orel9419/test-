/**
 * Données des pays jouables, chargées depuis countries/*.json (données sourcées).
 * Pour ajouter un pays : créer countries/<pays>.json et src/model/pays/<pays>.js,
 * puis l'enregistrer ici, dans pays.js et dans src/engine/etatInitial.js (voir README).
 */
import france from '../../countries/france.json';
import allemagne from '../../countries/allemagne.json';
import etatsUnis from '../../countries/etats-unis.json';
import contexte from '../../countries/_contexte-mondial.json';

export const PAYS = {
  france: { donnees: france },
  allemagne: { donnees: allemagne },
  etatsUnis: { donnees: etatsUnis },
};
export { contexte };
