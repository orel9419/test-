/**
 * Le cabinet : sept conseillers par pays, qui présentent les dossiers et
 * défendent chacun un point de vue (finances, opinion, diplomatie, sécurité,
 * social, industrie et énergie). Personnages entièrement fictifs : noms et
 * portraits inventés pour le jeu, sans rapport avec une personne réelle.
 *
 * `portrait` : paramètres du dessin (voir src/ui/composants/Portrait.jsx).
 */

/** Domaines : ce que chaque conseiller regarde en premier. */
export const DOMAINES = {
  direction: { nom: 'Direction de cabinet', icone: '🗂️' },
  economie: { nom: 'Économie et budget', icone: '💶' },
  opinion: { nom: 'Opinion et presse', icone: '📣' },
  diplomatie: { nom: 'Diplomatie', icone: '🌍' },
  securite: { nom: 'Sécurité et défense', icone: '🛡️' },
  social: { nom: 'Social, santé, école', icone: '🤝' },
  industrie: { nom: 'Énergie et industrie', icone: '🏭' },
};

const FRANCE = {
  direction: { nom: 'Solène Varambault', fonction: 'Directrice de cabinet', portrait: { peau: 1, cheveux: 'carre', teinte: 'argent', yeux: '#4a6b7c', tenue: '#1f3358', haut: 'chemisier', lunettes: 'fines', fond: ['#c9d8ee', '#8fb0dc'], age: 2 } },
  economie: { nom: 'Malik Ternois', fonction: 'Conseiller économie et budget', portrait: { peau: 3, cheveux: 'court', teinte: 'noir', yeux: '#3a2618', tenue: '#2c3440', haut: 'cravate', accent: '#2f7d5b', barbe: 'courte', lunettes: 'rondes', fond: ['#cfe6d8', '#8cc3a4'], age: 1 } },
  opinion: { nom: 'Ondine Marquisot', fonction: 'Conseillère opinion et presse', portrait: { peau: 1, cheveux: 'long', teinte: 'roux', yeux: '#3f6b4a', tenue: '#a5385a', haut: 'col', accent: '#f4e6ea', fond: ['#f6d9d3', '#e8a493'], age: 0 } },
  diplomatie: { nom: 'Hector Valdoré', fonction: 'Conseiller diplomatique', portrait: { peau: 2, cheveux: 'degarni', teinte: 'argent', yeux: '#4b5a6b', tenue: '#26304a', haut: 'cravate', accent: '#8a2f3b', barbe: 'moustache', fond: ['#d9d6ee', '#a79fd6'], age: 2 } },
  securite: { nom: 'Maëlle Kerbriac', fonction: 'Conseillère sécurité et défense', portrait: { peau: 2, cheveux: 'chignon', teinte: 'chatain', yeux: '#4a3b2a', tenue: '#33463a', haut: 'col', accent: '#d8dcc8', fond: ['#d5dfd0', '#97ad8f'], age: 1 } },
  social: { nom: 'Aïssatou Delorge', fonction: 'Conseillère sociale', portrait: { peau: 5, cheveux: 'tresses', teinte: 'noir', yeux: '#2a1a12', tenue: '#c0752a', haut: 'chemisier', boucles: '#e7b84a', fond: ['#fbe3bd', '#efb968'], age: 0 } },
  industrie: { nom: 'Basile Montferrier', fonction: 'Conseiller énergie et industrie', portrait: { peau: 1, cheveux: 'boucle', teinte: 'blond', yeux: '#3b6a8c', tenue: '#4a5568', haut: 'ouvert', accent: '#dfe7ef', barbe: 'pleine', fond: ['#cfe4ea', '#86b8c6'], age: 1 } },
};

const ALLEMAGNE = {
  direction: { nom: 'Friederike Altenbrück', fonction: 'Cheffe de la chancellerie', portrait: { peau: 1, cheveux: 'court_f', teinte: 'argent', yeux: '#4a6b7c', tenue: '#2a2f3a', haut: 'chemisier', lunettes: 'fines', fond: ['#d5dbe6', '#9aa9c2'], age: 2 } },
  economie: { nom: 'Cem Hollerbach', fonction: 'Conseiller économie et budget', portrait: { peau: 2, cheveux: 'court', teinte: 'brun', yeux: '#3a2618', tenue: '#2c3440', haut: 'cravate', accent: '#c28a1c', barbe: 'courte', fond: ['#efe2c2', '#d9bd7c'], age: 1 } },
  opinion: { nom: 'Marlene Voskamp', fonction: 'Conseillère opinion et presse', portrait: { peau: 1, cheveux: 'long', teinte: 'blond', yeux: '#3b6a8c', tenue: '#6a3f8f', haut: 'col', accent: '#efe6f5', fond: ['#e6d9f0', '#bda0d6'], age: 0 } },
  diplomatie: { nom: 'Gregor Thalheimer', fonction: 'Conseiller diplomatique', portrait: { peau: 1, cheveux: 'degarni', teinte: 'argent', yeux: '#4b5a6b', tenue: '#26304a', haut: 'cravate', accent: '#2f5f8a', lunettes: 'rondes', fond: ['#cfdcec', '#8fabcf'], age: 2 } },
  securite: { nom: 'Rike Sundermoor', fonction: 'Conseillère sécurité et défense', portrait: { peau: 1, cheveux: 'chignon', teinte: 'chatain', yeux: '#4a3b2a', tenue: '#33463a', haut: 'col', accent: '#d8dcc8', fond: ['#d5dfd0', '#97ad8f'], age: 1 } },
  social: { nom: 'Samira Lindenau', fonction: 'Conseillère sociale', portrait: { peau: 4, cheveux: 'carre', teinte: 'noir', yeux: '#2a1a12', tenue: '#b3472f', haut: 'chemisier', boucles: '#e7b84a', fond: ['#f7d8c8', '#e3a184'], age: 0 } },
  industrie: { nom: 'Till Brockhagen', fonction: 'Conseiller énergie et industrie', portrait: { peau: 1, cheveux: 'boucle', teinte: 'chatain', yeux: '#3b6a8c', tenue: '#4a5568', haut: 'ouvert', accent: '#dfe7ef', barbe: 'pleine', fond: ['#cfe4ea', '#86b8c6'], age: 1 } },
};

const ETATS_UNIS = {
  direction: { nom: 'Dana Whitcroft', fonction: 'Cheffe de cabinet', portrait: { peau: 1, cheveux: 'carre', teinte: 'blond', yeux: '#4a6b7c', tenue: '#7d2431', haut: 'chemisier', fond: ['#d3dcea', '#94a9cb'], age: 2 } },
  economie: { nom: 'Marcus Ellwood', fonction: 'Conseiller économie et budget', portrait: { peau: 5, cheveux: 'ras', teinte: 'noir', yeux: '#2a1a12', tenue: '#23304a', haut: 'cravate', accent: '#b9892f', lunettes: 'rondes', fond: ['#cfe6d8', '#8cc3a4'], age: 1 } },
  opinion: { nom: 'Priya Hallowell', fonction: 'Conseillère opinion et presse', portrait: { peau: 4, cheveux: 'long', teinte: 'noir', yeux: '#2a1a12', tenue: '#1f7a83', haut: 'col', accent: '#e2f1f2', fond: ['#cdeaea', '#84c3c6'], age: 0 } },
  diplomatie: { nom: 'Theo Lindqvist', fonction: 'Conseiller diplomatique', portrait: { peau: 1, cheveux: 'court', teinte: 'argent', yeux: '#4b5a6b', tenue: '#2b2f3a', haut: 'cravate', accent: '#2f5f8a', fond: ['#d9d6ee', '#a79fd6'], age: 2 } },
  securite: { nom: 'Renee Castellan', fonction: 'Conseillère sécurité nationale', portrait: { peau: 3, cheveux: 'chignon', teinte: 'brun', yeux: '#3a2618', tenue: '#33463a', haut: 'col', accent: '#d8dcc8', fond: ['#d5dfd0', '#97ad8f'], age: 1 } },
  social: { nom: 'Grace Oyelaran', fonction: 'Conseillère politique intérieure', portrait: { peau: 5, cheveux: 'tresses', teinte: 'noir', yeux: '#2a1a12', tenue: '#8a4fa0', haut: 'chemisier', boucles: '#e7b84a', fond: ['#fbe3bd', '#efb968'], age: 0 } },
  industrie: { nom: 'Walt Pendry', fonction: 'Conseiller énergie et industrie', portrait: { peau: 2, cheveux: 'degarni', teinte: 'chatain', yeux: '#3b6a8c', tenue: '#5a4a3a', haut: 'ouvert', accent: '#efe7da', barbe: 'pleine', fond: ['#ead9c4', '#cfa97c'], age: 2 } },
};

export const CABINETS = { france: FRANCE, allemagne: ALLEMAGNE, etatsUnis: ETATS_UNIS };

/** Conseiller d'un pays pour un domaine : { domaine, nom, fonction, portrait, icone }. */
export function conseiller(pays, domaine) {
  const c = (CABINETS[pays] ?? FRANCE)[domaine] ?? FRANCE.direction;
  return { domaine, icone: DOMAINES[domaine]?.icone ?? '🗂️', ...c };
}

/** Domaine d'un événement quand son identifiant suffit à le reconnaître (sinon : déduit de ses effets). */
export const DOMAINES_EVENEMENTS = {
  escalade_ormuz: 'industrie', cessez_le_feu: 'industrie', arcelor_dunkerque: 'industrie', edf_epr2: 'industrie', thyssenkrupp_acier: 'industrie',
  total_new_york: 'economie', rachat_strategique: 'industrie', unicredit_commerzbank: 'economie', degradation_note: 'economie', crise_bancaire: 'economie',
  commission_pde: 'economie', mouvement_social: 'social', blocages_agricoles: 'social', greve_transports: 'social', emeutes: 'securite',
  secheresse: 'social', inondations: 'securite', epidemie: 'social', cyberattaque: 'securite', fermeture_usine: 'industrie', sommet_otan: 'diplomatie',
  scandale: 'opinion', cop31: 'diplomatie', g20_participation: 'diplomatie', g20_miami: 'diplomatie', choose_france: 'economie',
  jo2030_budget: 'economie', jo2030_securite: 'securite', jo2030: 'opinion', cdm2038_candidature: 'opinion', cdm2038_vote: 'opinion', cdm2038: 'opinion',
  penurie_medicaments: 'social', penurie_puces: 'industrie', nominations_conseil: 'direction', demande_grace: 'direction', crise_article16: 'securite',
  attentat_dejoue: 'securite', ia_talents: 'industrie', quantique_percee: 'industrie', quantique_bulle: 'industrie',
  tva_repercussion: 'economie', education_professeurs: 'social', education_chercheurs: 'social', education_ecoles: 'social',
  chercheurs_vague_americaine: 'social', universites_blocages: 'social', psychologues_boudent: 'social', medecins_greve_delegation: 'social', facultes_saturees: 'social',
  bassines_contestation: 'securite', engrais_flambee: 'industrie', travaux_bouchons: 'opinion', canal_surcout: 'economie', ligne_rouverte: 'opinion',
  ecrans_bruxelles: 'diplomatie', tabac_contrebande: 'securite', obus_allies: 'securite', cloud_washington: 'diplomatie', lanceur_echec: 'industrie',
  stockage_incendie: 'industrie', mine_lithium_contestation: 'industrie', crue_ouvrages_tiennent: 'securite', solaire_terres_agricoles: 'industrie',
  congres_medicaid: 'social', congres_droits_douane: 'diplomatie', congres_baisse_impots: 'economie', congres_frontiere: 'securite',
  nucleaire_defaut_generique: 'industrie', asnr_avis_60_ans: 'industrie', nucleaire_appel_offres: 'industrie', maths_postes_vacants: 'social', maths_premiers_resultats: 'social',
};

/** Familles d'événements reconnues au début de leur identifiant. */
export const PREFIXES_EVENEMENTS = [
  ['opex_', 'securite'], ['crise_mer', 'securite'], ['crise_ormuz', 'securite'], ['crise_baltique', 'securite'], ['crise_indo', 'securite'], ['crise_golfe', 'securite'], ['crise_ocean', 'securite'], ['crise_medi', 'securite'],
  ['menace_alerte', 'securite'], ['attentat', 'securite'], ['menace_tarifs', 'diplomatie'], ['terres_rares', 'industrie'], ['treve_', 'diplomatie'],
  ['ia_', 'industrie'], ['quantique_', 'industrie'], ['tva_', 'diplomatie'], ['fonds_', 'economie'], ['industrie_', 'industrie'], ['touristes_', 'diplomatie'],
  ['investissement_', 'economie'], ['zones_', 'economie'], ['banque_', 'economie'], ['export_', 'diplomatie'], ['partenariat_', 'diplomatie'], ['ue_', 'diplomatie'],
  ['malbouffe_', 'social'], ['mixte68_', 'social'], ['heures_sup_', 'social'], ['g7_', 'diplomatie'], ['reseaux_', 'industrie'], ['solaire_', 'industrie'], ['batteries_', 'industrie'],
];
