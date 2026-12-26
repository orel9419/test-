import React, { useLayoutEffect, useRef, useState } from 'react';

const ETAPES = [
  { cle: 'bienvenue', titre: 'Bienvenue au gouvernement', texte: 'Chaque tour dure un semestre (six mois). Vous décidez, puis vous validez : l\'économie, l\'opinion, le Parlement et le monde réagissent. Les données de départ sont réelles et sourcées.', onglet: 'tableau' },
  { cle: 'tableau', titre: '1. Le tableau de bord', texte: 'En haut, la solidité de votre pouvoir : popularité, prochaine élection, menace au Parlement. Puis les indicateurs clés et l\'impact de vos réformes. Le menu regroupe les rubriques, chacune avec ses sous-onglets. Pour voir aussi les entreprises, les ménages types et les classements : ☰ Menu, puis « Afficher toutes les rubriques ».', onglet: 'tableau' },
  { cle: 'parole', titre: '2. Votre parole', texte: 'Signez jusqu\'à trois promesses, sous votre bureau : un résultat chiffré à atteindre, ou une ligne à ne jamais franchir. Elles sont jugées au bout de deux ans. Une promesse tenue vous grandit ; une promesse trahie pèse davantage, jusque dans les urnes.', onglet: 'tableau' },
  { cle: 'budget', titre: '3. Le budget et les impôts', texte: 'Déplacez les curseurs des ministères et ajustez les impôts. L\'encadré « effet estimé » montre aussitôt l\'impact à un an sur le déficit, la croissance et la popularité.', onglet: 'budget' },
  { cle: 'reformes', titre: '4. Les réformes', texte: 'Plus de 150 réformes, rangées par thème : dépliez un thème pour voir ses mesures. L\'encadré « Pour commencer » en suggère trois selon la situation. Chiffrez une réforme sur trois ans avant de la proposer, et ajoutez des compensations pour éviter la fronde.', onglet: 'reformes' },
  { cle: 'parlement', titre: '5. Le Parlement', texte: 'Vos textes doivent trouver une majorité. Le pointage des votes est mis à jour à chaque décision : négociez, faites des compromis, ou passez en force à vos risques.', onglet: 'parlement' },
  { cle: 'opinion', titre: '6. Garder l\'opinion', texte: 'Rubrique « Politique et opinion » : comprenez ce qui fait bouger votre popularité, choisissez une action de communication par tour (allocution au 20 h sur le sujet et avec le titre de votre choix, terrain, grand débat…) et repérez les mesures populaires.', onglet: 'communication' },
  { cle: 'regalien', titre: '7. Le régalien', texte: 'Rubrique « Régalien » : armées et grands programmes (Rafale, SNLE, porte-avions), opérations, exportations, dissuasion, sécurité et justice. Commander, accélérer ou étaler un programme pèse sur le budget, la souveraineté et l\'influence.', onglet: 'armees' },
  { cle: 'energie', titre: '8. Énergie et électricité', texte: 'Rubrique « Économie », onglet Énergie : le mix électrique, le parc nucléaire (en France, les 57 réacteurs un par un : âge, visites décennales, fermeture, hausse de puissance, chantiers EPR2), le rythme du solaire, de l\'éolien et de l\'électrification, et les projections jusqu\'en 2050.', onglet: 'energie' },
  { cle: 'monde', titre: '9. Entreprises, monde et grands rendez-vous', texte: 'Pilotez les participations de l\'État et les fleurons, suivez les classements internationaux, préparez les sommets, les Jeux et leurs chantiers (offres des grandes entreprises).', onglet: 'entreprises' },
  { cle: 'fin', titre: 'À vous de jouer', texte: 'Quand vos décisions sont prêtes, cliquez sur « Valider le semestre » (ou Ctrl + Entrée). En mode Facile, vous pouvez annuler le dernier tour.', onglet: 'tableau' },
];

/** Ce qui change d'un pays à l'autre ; le reste de la visite est commun. */
const PAR_PAYS = {
  etatsUnis: {
    bienvenue: { titre: 'Bienvenue à la Maison-Blanche', texte: 'Chaque tour dure un semestre (six mois). Vous décidez, puis vous validez : l\'économie, l\'opinion, le Congrès et le monde réagissent. Les données de départ sont réelles et sourcées.' },
    reformes: { texte: 'Les réformes sont rangées par thème : dépliez un thème pour voir ses mesures. L\'encadré « Pour commencer » en suggère trois selon la situation. Chiffrez une réforme sur trois ans avant de la proposer.' },
    parlement: { titre: '5. Le Congrès', texte: 'Vos lois et vos changements d\'impôts passent par la Chambre et par le Sénat, qui les jugent sur leur contenu. Deux voies : la procédure ordinaire, qui demande 60 sénateurs, ou la réconciliation, à la majorité simple, une fois par exercice. Et si l\'autre parti vous envoie une loi, vous pouvez la signer, la négocier ou y mettre votre veto.' },
    opinion: { texte: 'Rubrique « Politique et opinion » : comprenez ce qui fait bouger votre popularité, choisissez une action de communication par tour (allocution depuis le Bureau ovale, déplacement, réunions publiques…) et repérez les mesures populaires.' },
    regalien: { texte: 'Rubrique « Régalien » : armées et grands programmes (F-35, bombardier B-21, sous-marins Columbia, Golden Dome), troupes en Europe, dissuasion, sécurité et justice. Commander, accélérer ou étaler un programme pèse sur le budget et l\'influence.' },
    energie: { texte: 'Rubrique « Économie », onglet Énergie : le mix électrique, les centrales, le rythme du solaire, de l\'éolien et de l\'électrification, et les projections jusqu\'en 2050.' },
    monde: { texte: 'Pilotez les participations de l\'État et les fleurons, suivez les classements internationaux, préparez les sommets et les Jeux de Los Angeles de 2028.' },
  },
  allemagne: {
    bienvenue: { titre: 'Bienvenue à la chancellerie', texte: 'Chaque tour dure un semestre (six mois). Vous décidez, puis vous validez : l\'économie, l\'opinion, le Bundestag et le monde réagissent. Les données de départ sont réelles et sourcées.' },
    reformes: { texte: 'Les réformes sont rangées par thème : dépliez un thème pour voir ses mesures. L\'encadré « Pour commencer » en suggère trois selon la situation. Chiffrez une réforme sur trois ans avant de la proposer.' },
    parlement: { titre: '5. Le Bundestag et la coalition', texte: 'Un texte doit d\'abord convaincre votre partenaire de coalition, puis réunir une majorité au Bundestag. Les mesures fiscales passent aussi par le Bundesrat, la chambre des Länder. Réviser la Loi fondamentale demande les deux tiers des voix.' },
    opinion: { texte: 'Rubrique « Politique et opinion » : comprenez ce qui fait bouger votre popularité, choisissez une action de communication par tour (allocution télévisée, déplacement, dialogue citoyen…) et repérez les mesures populaires.' },
    regalien: { texte: 'Rubrique « Régalien » : armées et grands programmes (F-35, bouclier Arrow 3), brigade en Lituanie, dissuasion, sécurité et justice. Commander, accélérer ou étaler un programme pèse sur le budget et l\'influence.' },
    energie: { texte: 'Rubrique « Économie », onglet Énergie : le mix électrique, les centrales, le rythme du solaire, de l\'éolien et de l\'électrification, et les projections jusqu\'en 2050.' },
    monde: { texte: 'Pilotez les participations de l\'État et les fleurons, suivez les classements internationaux, préparez les sommets et la candidature de Munich aux Jeux.' },
  },
};

/**
 * Visite guidée, proposée au premier tour en mode Facile.
 * `masquee` : elle s'efface (sans perdre l'étape en cours) pendant qu'une fenêtre est ouverte.
 */
export default function VisiteGuidee({ pays, onFermer, allerA, masquee = false }) {
  const [k, setK] = useState(0);
  const e = { ...ETAPES[k], ...PAR_PAYS[pays]?.[ETAPES[k].cle] };
  // Tant qu'elle est affichée, la page gagne en bas une marge de sa hauteur : rien ne reste caché dessous
  const boite = useRef(null);
  useLayoutEffect(() => {
    const racine = document.documentElement;
    if (masquee || !boite.current) { racine.classList.remove('visite-ouverte'); return undefined; }
    racine.style.setProperty('--hauteur-visite', `${Math.ceil(boite.current.offsetHeight)}px`);
    racine.classList.add('visite-ouverte');
    return () => racine.classList.remove('visite-ouverte');
  }, [k, masquee]);
  const aller = (n) => { setK(n); allerA(ETAPES[n].onglet); };
  return (
    <div ref={boite} className="visite" role="dialog" aria-modal="false" aria-labelledby="titre-visite" hidden={masquee}>
      <div className="ligne espace"><span className="tres-petit muet">Visite guidée · {k + 1}/{ETAPES.length}</span><button type="button" className="fermer" onClick={onFermer} aria-label="Fermer la visite">×</button></div>
      <h3 id="titre-visite">{e.titre}</h3>
      <p className="petit">{e.texte}</p>
      <div className="points" aria-hidden="true">{ETAPES.map((_, i) => <span key={i} className={i === k ? 'actif' : ''} />)}</div>
      <div className="ligne espace">
        <button type="button" className="bouton" onClick={() => aller(Math.max(0, k - 1))} disabled={k === 0}>Précédent</button>
        {k < ETAPES.length - 1
          ? <button type="button" className="bouton principal" onClick={() => aller(k + 1)}>Suivant</button>
          : <button type="button" className="bouton principal" onClick={onFermer}>C'est parti</button>}
      </div>
    </div>
  );
}
