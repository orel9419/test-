/**
 * Allemagne : les seize gouvernements régionaux, qui composent ensemble le Bundesrat.
 * Situation au 25 décembre 2026.
 *
 * Voix : 3 à 6 par Land selon sa population, 69 en tout (Loi fondamentale, article 51).
 * Un Land vote en bloc. Quand ses partis ne sont pas d'accord entre eux, il s'abstient ;
 * comme il faut 35 voix POUR, une abstention pèse autant qu'un refus.
 *
 * Sources :
 *  - Bade-Wurtemberg : gouvernement Verts-CDU élu le 13 mai 2026
 *    https://www.baden-wuerttemberg.de/de/service/alle-meldungen/meldung/pid/cem-oezdemir-ist-neuer-ministerpraesident
 *  - Rhénanie-Palatinat : CDU-SPD, mai 2026
 *    https://www.zdfheute.de/politik/deutschland/rheinland-pfalz-koalitionsvertrag-cdu-spd-regierung-100.html
 *  - Brandebourg : SPD-CDU depuis mars 2026, après la rupture avec le BSW
 *    https://www.zdfheute.de/politik/deutschland/brandenburg-spd-cdu-koalition-besiegelt-koalitionsvertrag-100.html
 *  - Mecklembourg-Poméranie-Occidentale : SPD-Die Linke-Verts, novembre 2026
 *    https://www.stuttgarter-zeitung.de/politik/mecklenburg-vorpommern-schwesig-erneut-zur-ministerpraesidentin-gewaehlt-79708010.html
 *  - Saxe-Anhalt : gouvernement minoritaire de l'AfD, élu le 8 décembre 2026
 *    https://www.landtag.sachsen-anhalt.de/artikel/ulrich-siegmund-afd-ist-ministerpraesident
 *  - Berlin : la CDU et le SPD expédient les affaires courantes ; Die Linke, les Verts et le SPD
 *    doivent présenter leur accord le 4 janvier 2027 (dépêche du 25 décembre 2026)
 *    https://www.ariva.de/news/linke-eralp-sieht-bei-koalitionsgespraechen-noch-grosse-huerde-12251699
 *  - Total : 24 voix sûres pour la CDU/CSU et le SPD
 *    https://koalitions-rechner.de/bundesrat-mehrheit.html
 *
 * `premier` : parti arrivé en tête du dernier scrutin régional. `decalage` : écart entre le
 * résultat du Land et les intentions nationales, tiré du dernier scrutin connu et arrondi
 * (hypothèses de jeu pour les scrutins à venir).
 */
export const LAENDER = [
  { nom: 'Bade-Wurtemberg', voix: 6, partis: ['GRUENE', 'CDUCSU'], premier: 'GRUENE', decalage: { CDUCSU: 5, SPD: -9, GRUENE: 15, AFD: -8, LINKE: -5 } },
  { nom: 'Bavière', voix: 6, partis: ['CDUCSU', 'FW'], premier: 'CDUCSU', decalage: { CDUCSU: 14, SPD: -7, GRUENE: 0, AFD: -8, LINKE: -4, FW: 12 } },
  { nom: 'Berlin', voix: 4, partis: ['CDUCSU', 'SPD'], premier: 'LINKE', decalage: { CDUCSU: -2, SPD: -3, GRUENE: 4, AFD: -13, LINKE: 15 } },
  { nom: 'Brandebourg', voix: 4, partis: ['SPD', 'CDUCSU'], premier: 'SPD', decalage: { CDUCSU: -7, SPD: 15, GRUENE: -8, AFD: 8, LINKE: -2 } },
  { nom: 'Brême', voix: 3, partis: ['SPD', 'GRUENE', 'LINKE'], premier: 'SPD', decalage: { CDUCSU: 4, SPD: 14, GRUENE: 4, AFD: -10, LINKE: 2 } },
  { nom: 'Hambourg', voix: 3, partis: ['SPD', 'GRUENE'], premier: 'SPD', decalage: { CDUCSU: -5, SPD: 17, GRUENE: 6, AFD: -16, LINKE: 2 } },
  { nom: 'Hesse', voix: 5, partis: ['CDUCSU', 'SPD'], premier: 'CDUCSU', decalage: { CDUCSU: 10, SPD: 0, GRUENE: 1, AFD: -6, LINKE: -3 } },
  { nom: 'Mecklembourg-Poméranie-Occidentale', voix: 3, partis: ['SPD', 'LINKE', 'GRUENE'], premier: 'AFD', decalage: { CDUCSU: -13, SPD: 19, GRUENE: -7, AFD: 9, LINKE: -3 } },
  { nom: 'Basse-Saxe', voix: 6, partis: ['SPD', 'GRUENE'], premier: 'SPD', decalage: { CDUCSU: 6, SPD: 12, GRUENE: 2, AFD: -8, LINKE: -5 } },
  { nom: 'Rhénanie-du-Nord-Westphalie', voix: 6, partis: ['CDUCSU', 'GRUENE'], premier: 'CDUCSU', decalage: { CDUCSU: 8, SPD: 6, GRUENE: 2, AFD: -9, LINKE: -4 } },
  { nom: 'Rhénanie-Palatinat', voix: 4, partis: ['CDUCSU', 'SPD'], premier: 'CDUCSU', decalage: { CDUCSU: 8, SPD: 10, GRUENE: -5, AFD: -8, LINKE: -4 } },
  { nom: 'Sarre', voix: 3, partis: ['SPD'], premier: 'SPD', decalage: { CDUCSU: 6, SPD: 16, GRUENE: -5, AFD: -6, LINKE: -5 } },
  { nom: 'Saxe', voix: 4, partis: ['CDUCSU', 'SPD'], premier: 'CDUCSU', decalage: { CDUCSU: 8, SPD: -7, GRUENE: -7, AFD: 7, LINKE: 1, BSW: 5 } },
  { nom: 'Saxe-Anhalt', voix: 4, partis: ['AFD'], premier: 'AFD', decalage: { CDUCSU: -2, SPD: -5, GRUENE: -4, AFD: 14, LINKE: -1 } },
  { nom: 'Schleswig-Holstein', voix: 4, partis: ['CDUCSU', 'GRUENE'], premier: 'CDUCSU', decalage: { CDUCSU: 12, SPD: 2, GRUENE: 4, AFD: -10, LINKE: -4 } },
  { nom: 'Thuringe', voix: 4, partis: ['CDUCSU', 'BSW', 'SPD'], premier: 'AFD', decalage: { CDUCSU: 2, SPD: -8, GRUENE: -9, AFD: 9, LINKE: 5, BSW: 7 } },
];

/** Berlin : l'accord annoncé pour le 4 janvier 2027 est supposé ratifié par les adhérents des trois partis (hypothèse de jeu). */
export const NOUVEAU_SENAT_BERLIN = { land: 'Berlin', annee: 2027, t: 1, partis: ['LINKE', 'GRUENE', 'SPD'] };

/** Partis qui gouvernent un Land sans siéger au Bundestag : positions générales (estimations, mêmes axes que src/data/partis.js). */
export const PARTIS_REGIONAUX = {
  FW: { id: 'FW', axes: { social: 0, fiscal: -0.5, retraites: 0.2, travail: 0.3, ecologie: -0.3, europe: 0.2, marche: 0.4, securite: 0.5, rigueur: 0.3 } },
  BSW: { id: 'BSW', axes: { social: 0.6, fiscal: 0.4, retraites: -0.8, travail: -0.3, ecologie: -0.6, europe: -0.6, marche: -0.3, securite: -0.6, rigueur: 0 } },
};

/** Noms courts des partis, tels qu'on les lit en français. */
export const NOMS_PARTIS_ALLEMANDS = { CDUCSU: 'CDU/CSU', SPD: 'SPD', GRUENE: 'Verts', LINKE: 'Die Linke', AFD: 'AfD', FW: 'Électeurs libres', BSW: 'BSW', SSW: 'SSW' };

/** Scrutins régionaux après 2027, tous les cinq ans (dates théoriques). */
export const VAGUES_REGIONALES = [
  { id: 'a', annee: 2032, t: 2, laender: ['Schleswig-Holstein', 'Sarre', 'Rhénanie-du-Nord-Westphalie', 'Brême'] },
  { id: 'b', annee: 2032, t: 3, laender: ['Basse-Saxe'] },
  { id: 'c', annee: 2028, t: 4, laender: ['Bavière', 'Hesse'] },
  { id: 'd', annee: 2029, t: 3, laender: ['Brandebourg', 'Saxe', 'Thuringe'] },
  { id: 'e', annee: 2030, t: 1, laender: ['Hambourg'] },
  { id: 'f', annee: 2031, t: 1, laender: ['Bade-Wurtemberg', 'Rhénanie-Palatinat'] },
  { id: 'g', annee: 2031, t: 3, laender: ['Berlin', 'Mecklembourg-Poméranie-Occidentale', 'Saxe-Anhalt'] },
];
