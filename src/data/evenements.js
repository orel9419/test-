/**
 * Catalogue des événements. Chaque événement propose 2 à 4 choix aux
 * conséquences contrastées.
 *
 * Champs : id, titre, pays ('tous' ou liste), condition(e), probabilite(e) par
 * trimestre, unique, description(e), choix [{ id, texte, effets(e) }].
 * Les dossiers « tous » sont écrits pour la France : leurs versions américaine
 * et allemande sont dans dossiersPays.js.
 *
 * Effets possibles : depensesExceptionnelles (Md€, une fois),
 * depensesTemporaires [{ poste, valeur Md€/an, duree trimestres }], chocs,
 * opinion, grief { groupe: points }, relations { partenaire: Δ }, influence,
 * instabilite, credibilite, chocPIB (points d'écart de production),
 * chocTaux (points de taux), energie (multiplicateur du prix mondial),
 * coalition (Δ satisfaction du partenaire), chocAfD, retirerReforme (true),
 * texte (récit de la conséquence).
 * Les montants sont des hypothèses de jeu.
 */

import { fleuron } from '../engine/entreprises.js';
import { attenuerCatastrophe } from './reformesDefis.js';
import { allieMecontent, phraseAllies } from '../engine/coalition.js';

const FR = ['france'];
const DE = ['allemagne'];
const US = ['etatsUnis'];
const md = (x) => (Math.round(x * 10) / 10).toLocaleString('fr-FR');
/** Dépenses de défense en % du PIB, et cible « cœur de défense » de l'OTAN (sommet de La Haye, 2025). */
const partDefense = (e) => e.budget.defense.montant / e.macro.pibNominal * 100;
const OBJECTIF_OTAN = 3.5;

/** Allemagne : l'allié qui menace de partir, avec son verbe (« Le SPD obtient », « Les Verts obtiennent »). */
const partenaireInquiet = (e, singulier, pluriel) => phraseAllies([allieMecontent(e)], singulier, pluriel);

export const EVENEMENTS = [
  // --- Énergie et géopolitique ------------------------------------------------
  {
    id: 'escalade_ormuz',
    titre: 'Escalade dans le golfe Persique',
    pays: 'tous',
    condition: (e) => e.monde.conflit === 'escalade' && e.monde.trimestresDepuisChangement <= 1,
    probabilite: () => 1,
    description: () => 'De nouvelles frappes visent des terminaux pétroliers et gaziers. Le prix du gaz bondit et les industriels réclament une aide d\'urgence.',
    choix: [
      { id: 'aide_industrie', texte: 'Aider les industries grosses consommatrices d\'énergie (4 Md€ sur un an)', effets: () => ({ depensesTemporaires: [{ poste: 'economieFinances', valeur: 4, duree: 4 }], chocPIB: 0.15, opinion: { entrepreneurs: 3, salaries: 1 }, texte: 'Les usines restent ouvertes, au prix d\'une dépense supplémentaire.' }) },
      { id: 'sobriete', texte: 'Lancer un plan de sobriété énergétique national', effets: () => ({ energie: 0.97, chocPIB: -0.1, opinion: { jeunes: 2, entrepreneurs: -2 }, texte: 'La consommation baisse de quelques pour cent, la production aussi.' }) },
      { id: 'rien', texte: 'Laisser les marchés s\'ajuster', effets: () => ({ chocPIB: -0.2, opinion: { entrepreneurs: -3, salaries: -2 }, texte: 'Plusieurs sites industriels annoncent du chômage partiel.' }) },
    ],
  },
  {
    id: 'cessez_le_feu',
    titre: 'Cessez-le-feu au Moyen-Orient',
    pays: 'tous',
    condition: (e) => e.monde.conflit === 'desescalade' && e.monde.trimestresDepuisChangement === 0,
    probabilite: () => 1,
    description: () => 'Un cessez-le-feu permet la reprise progressive du trafic dans le détroit d\'Ormuz. Les prix de l\'énergie refluent. Faut-il en profiter pour relever la fiscalité carbone, gelée depuis 2018 ?',
    choix: [
      { id: 'carbone', texte: 'Relever les taxes sur l\'énergie de 10 % pendant que les prix baissent', effets: (e) => {
        const taxe = e.impots.accisesEnergie;
        if (taxe) taxe.taux = Math.min(taxe.bornes[1], taxe.taux + 10);
        return { opinion: { agriculteurs: -4, salaries: -2, jeunes: 2 }, texte: 'La baisse des prix à la pompe est en partie captée par l\'État.' };
      } },
      { id: 'laisser', texte: 'Laisser la baisse des prix profiter aux ménages', effets: () => ({ opinion: { salaries: 2, retraites: 1 }, texte: 'Le pouvoir d\'achat se redresse.' }) },
    ],
  },


  // --- Dossiers d'entreprises (fleurons nationaux) ------------------------------------
  {
    id: 'arcelor_dunkerque',
    titre: 'ArcelorMittal menace l\'avenir de la sidérurgie à Dunkerque',
    pays: FR,
    unique: true,
    condition: (e) => (fleuron(e, 'arcelor')?.partEtat ?? 100) < 100 && (e.monde.energie > 150 || fleuron(e, 'arcelor').sante < 45),
    probabilite: () => 0.3,
    description: () => 'Prix de l\'énergie, acier chinois bon marché : le groupe gèle la décarbonation de ses hauts fourneaux et évoque des suppressions de postes. L\'Assemblée a voté en juin 2026 une proposition de loi de nationalisation (LFI), rejetée une première fois par le Sénat ; le RN propose plutôt une « action de contrôle ».',
    choix: [
      { id: 'nationaliser', texte: 'Nationaliser temporairement la filiale française (environ 3 Md€, estimation)', effets: () => ({ acquisition: 3, entreprise: { id: 'arcelor', partEtat: 100, nationalisation: true, relation: -20, sante: 10 }, souverainete: 4, climatAffaires: -3, relations: { ue: -3 }, opinion: { salaries: 3, jeunes: 1, entrepreneurs: -3 }, texte: 'L\'État reprend les sites. Il devra financer seul les fours électriques (1,3 Md€ annoncés pour Dunkerque) et convaincre Bruxelles.' }) },
      { id: 'aide', texte: 'Aider la décarbonation (1 Md€) contre un engagement de maintien des sites', effets: () => ({ depensesTemporaires: [{ poste: 'economieFinances', valeur: 1, duree: 4 }], entreprise: { id: 'arcelor', relation: 10, sante: 12 }, souverainete: 1, opinion: { salaries: 1 }, texte: 'Le groupe confirme ses investissements, sous réserve des prix de l\'énergie.' }) },
      { id: 'controle', texte: 'Entrer au capital avec une action de contrôle (10 %)', effets: () => ({ acquisition: 0.3, entreprise: { id: 'arcelor', partEtat: 10, actionSpecifique: true, relation: -5 }, souverainete: 3, texte: 'L\'État pourra s\'opposer à toute fermeture ou cession d\'actifs stratégiques.' }) },
      { id: 'laisser', texte: 'Laisser le groupe décider', effets: () => ({ entreprise: { id: 'arcelor', emplois: -15, sante: -5 }, souverainete: -3, chocPIB: -0.05, opinion: { salaries: -3, jeunes: -1 }, texte: 'Un haut fourneau est mis sous cocon : plusieurs milliers d\'emplois directs et indirects menacés.' }) },
    ],
  },
  {
    id: 'edf_epr2',
    titre: 'EDF doit boucler le financement des six réacteurs EPR2',
    pays: FR,
    unique: true,
    condition: (e) => e.tour >= 2,
    probabilite: () => 0.25,
    description: () => 'Le coût du programme dépasse les premières estimations. EDF, déjà très endetté, demande à l\'État de s\'engager sur un prêt bonifié couvrant une large part des travaux.',
    choix: [
      { id: 'pret', texte: 'Accorder un prêt bonifié de l\'État (8 Md€ cette année)', effets: () => ({ acquisition: 8, entreprise: { id: 'edf', relation: 15, sante: 10 }, souverainete: 3, climatAffaires: 1, texte: 'Le prêt est une opération financière : la dette augmente, pas le déficit. Les premiers réacteurs sont attendus après 2035.' }) },
      { id: 'tarifs', texte: 'Faire payer les consommateurs par les tarifs de l\'électricité', effets: () => ({ entreprise: { id: 'edf', sante: 8 }, opinion: { salaries: -2, retraites: -2, entrepreneurs: -1 }, texte: 'Les factures augmentent ; l\'opposition dénonce une taxe déguisée.' }) },
      { id: 'reporter', texte: 'Reporter la décision', effets: () => ({ entreprise: { id: 'edf', sante: -8, relation: -10 }, souverainete: -2, texte: 'Le calendrier glisse ; la filière nucléaire s\'inquiète pour ses compétences.' }) },
    ],
  },
  {
    id: 'total_new_york',
    titre: 'TotalEnergies envisage de déplacer sa cotation principale à New York',
    pays: FR,
    unique: true,
    condition: (e) => e.entreprises && e.entreprises.climatAffaires < 97,
    probabilite: () => 0.15,
    description: () => 'Le groupe juge les investisseurs américains plus favorables aux hydrocarbures et la fiscalité française instable. Le départ serait symbolique : le siège et les impôts resteraient en France, au moins dans un premier temps.',
    choix: [
      { id: 'stabilite', texte: 'Promettre la stabilité fiscale pour les grands groupes', effets: () => ({ climatAffaires: 4, entreprise: { id: 'totalenergies', relation: 15 }, opinion: { salaries: -2, jeunes: -2, entrepreneurs: 2 }, texte: 'Le groupe reste à Paris. La gauche dénonce un chantage.' }) },
      { id: 'fermete', texte: 'Répondre fermement : les avantages publics seront conditionnés', effets: () => ({ climatAffaires: -3, entreprise: { id: 'totalenergies', relation: -15 }, souverainete: 1, opinion: { salaries: 2, jeunes: 2 }, texte: 'Le bras de fer est populaire, les investisseurs s\'inquiètent.' }) },
      { id: 'laisser', texte: 'Laisser faire', effets: () => ({ climatAffaires: -2, souverainete: -2, influence: -1, texte: 'La place de Paris perd sa première capitalisation énergétique.' }) },
    ],
  },
  {
    id: 'rachat_strategique',
    titre: 'Un groupe étranger veut racheter une pépite technologique',
    pays: 'tous',
    condition: (e) => e.tour >= 1,
    probabilite: () => 0.08,
    description: () => 'Un groupe américain propose de racheter une entreprise de pointe (composants pour la défense et le spatial). Le contrôle des investissements étrangers permet de s\'y opposer.',
    choix: [
      { id: 'bloquer', texte: 'Bloquer le rachat (contrôle des investissements étrangers)', effets: () => ({ souverainete: 3, climatAffaires: -1, relations: { etatsUnis: -3 }, texte: 'Le rachat est interdit. Il faudra trouver des investisseurs nationaux.' }) },
      { id: 'conditions', texte: 'Autoriser sous conditions (emplois, brevets, sites maintenus)', effets: () => ({ souverainete: -1, climatAffaires: 1, texte: 'L\'acquéreur s\'engage pour cinq ans. Le contrôle du respect des engagements sera délicat.' }) },
      { id: 'public', texte: 'Faire racheter par Bpifrance, la banque publique d\'investissement (1,5 Md€)', effets: () => ({ acquisition: 1.5, souverainete: 4, climatAffaires: -1, texte: 'La pépite reste nationale, l\'État est actionnaire.' }) },
    ],
  },
  {
    // UniCredit : 50,05 % des droits de vote le 11/12/2026 ; l'État fédéral garde 13,27 % (accord de novembre 2026, vente possible)
    // https://www.commerzbank.de/konzern/was-uns-bewegt/commerzbank-als-unternehmen/2026-unicredit-position-faq.html
    // https://aktiencheck.de/artikel/commerzbank-aktienanalyse-unicredit-knackt-die-50-prozent-wie-viel-kontrolle
    id: 'unicredit_commerzbank',
    titre: 'Commerzbank passe sous contrôle italien',
    pays: DE,
    unique: true,
    condition: (e) => (fleuron(e, 'commerzbank')?.partEtat ?? 0) > 0,
    probabilite: () => 0.3,
    description: (e) => `L'italien UniCredit a franchi la barre des 50 % en décembre 2026. L'État fédéral, entré au capital pour sauver la banque pendant la crise financière, garde environ 13 % des actions, soit ${md(fleuron(e, 'commerzbank').valeurMarche * fleuron(e, 'commerzbank').partEtat / 100)} Md€. Que faire de cette part ?`,
    choix: [
      { id: 'refuser', texte: 'La garder pour peser sur les emplois et le crédit aux PME', effets: () => ({ souverainete: 1, relations: { italie: -2 }, opinion: { salaries: 1 }, texte: 'L\'État reste au capital, sans pouvoir de blocage : UniCredit décide, Berlin surveille.' }) },
      { id: 'vendre', texte: 'La vendre à UniCredit, au prix du marché', effets: (e) => { const f = fleuron(e, 'commerzbank'); const prix = f.valeurMarche * f.partEtat / 100; return { cession: prix, entreprise: { id: 'commerzbank', partEtat: 0 }, souverainete: -2, relations: { italie: 5, ue: 3 }, opinion: { salaries: -2 }, texte: `L'État encaisse ${md(prix)} Md€ et la dette recule d'autant. Les syndicats redoutent des suppressions de postes.` }; } },
      { id: 'garanties', texte: 'Négocier des garanties écrites avant toute vente', effets: () => ({ relations: { italie: 2, ue: 1 }, texte: 'UniCredit s\'engage sur le siège de Francfort et sur le crédit aux PME. L\'État pourra vendre plus tard, en meilleure position.' }) },
    ],
  },
  {
    // Discussions avec Jindal suspendues (mai 2026), 11 000 postes en moins d'ici 2030 ; prix réduit de l'électricité : 5 centimes, moitié de la consommation, 2026 à 2028
    // https://www.thyssenkrupp.com/en/press-detail/thyssenkrupp-ag-and-jindal-international-steel-have-mutually-agreed-to-pause-talks-regarding-a-stake-in-thyssenkrupp-steel-89792
    // https://www.bundeswirtschaftsministerium.de/Redaktion/DE/Schlaglichter-der-Wirtschaftspolitik/2027/01/06-ausweitung-des-industriestrompreises.html
    id: 'thyssenkrupp_acier',
    titre: 'Thyssenkrupp : 11 000 emplois de l\'acier en moins',
    pays: DE,
    unique: true,
    condition: (e) => e.monde.energie > 140 || (fleuron(e, 'thyssenkrupp')?.sante ?? 60) < 45,
    probabilite: () => 0.25,
    description: () => 'Le premier sidérurgiste allemand supprime 11 000 postes d\'ici 2030, et les discussions avec le repreneur indien Jindal sont suspendues depuis mai 2026. À Duisbourg, l\'usine qui doit remplacer le charbon par l\'hydrogène, aidée d\'environ 2 Md€ d\'argent public, avance au ralenti.',
    choix: [
      { id: 'hydrogene', texte: 'Étendre le prix réduit de l\'électricité à toute leur consommation (3 Md€ par an pendant deux ans)', effets: () => ({ depensesTemporaires: [{ poste: 'economieFinances', valeur: 3, duree: 8 }], entreprise: { id: 'thyssenkrupp', sante: 15, relation: 15 }, souverainete: 2, coalition: 4, texte: 'Le tarif de 5 centimes ne couvrait que la moitié de la consommation des usines. Bruxelles surveille ces aides.' }) },
      { id: 'capital', texte: 'Entrer au capital de la branche acier (environ 2 Md€)', effets: () => ({ acquisition: 2, entreprise: { id: 'thyssenkrupp', partEtat: 25, sante: 10 }, souverainete: 4, climatAffaires: -2, coalition: 6, texte: 'L\'État fédéral devient actionnaire de référence de l\'acier allemand.' }) },
      { id: 'laisser', texte: 'Laisser la restructuration se faire', effets: () => ({ entreprise: { id: 'thyssenkrupp', emplois: -15 }, chocPIB: -0.05, coalition: -8, chocAfD: 0.5, opinion: { salaries: -3 }, texte: 'IG Metall manifeste dans la Ruhr ; le SPD est furieux.' }) },
    ],
  },
  {
    // Trois candidats fin 2026 (Equinor, Centrica, Brookfield avec le fonds de pension canadien CPPIB) ; au plus 25 % plus une action fin 2028 ; valeur évoquée : jusqu'à 14 Md€
    // https://www.wiwo.de/unternehmen/energie/uniper-verkauf-darum-hat-die-bundesregierung-rwe-und-ep-group-aussortiert/100273767.html
    // https://www.aktien.news/uniper-verkauf-brookfield-equinor-und-centrica-in-nachster-bieterrunde
    id: 'uniper_vente',
    titre: 'Uniper : à qui vendre, et quand ?',
    pays: DE,
    unique: true,
    condition: (e) => (fleuron(e, 'uniper')?.partEtat ?? 0) > 50,
    probabilite: () => 0.3,
    description: (e) => `Sauvé en 2022, quand le gaz russe s'est arrêté, Uniper appartient à 99 % à l'État. En échange, Berlin a promis à Bruxelles de redescendre à 25 % avant la fin de 2028. Trois candidats restaient en lice fin 2026 : le norvégien Equinor, le britannique Centrica et le canadien Brookfield. La participation vaut environ ${md(fleuron(e, 'uniper').valeurMarche * fleuron(e, 'uniper').partEtat / 100)} Md€.`,
    choix: [
      { id: 'vendre', texte: 'Vendre les trois quarts à un énergéticien', effets: (e) => { const f = fleuron(e, 'uniper'); const prix = f.valeurMarche * Math.max(0, f.partEtat - 25) / 100; return { cession: prix, entreprise: { id: 'uniper', partEtat: 25 }, souverainete: -2, relations: { ue: 2 }, texte: `L'État encaisse ${md(prix)} Md€ et garde une minorité de blocage de 25 %, pour la sécurité d'approvisionnement.` }; } },
      { id: 'attendre', texte: 'Préparer un retour en Bourse par étapes', effets: () => ({ relations: { ue: -1 }, texte: 'L\'État espère vendre mieux et plus tard. Bruxelles rappelle l\'échéance de 2028.' }) },
      { id: 'garder', texte: 'Garder Uniper comme opérateur public du gaz', effets: () => ({ souverainete: 3, relations: { ue: -4 }, climatAffaires: -1, texte: 'L\'Allemagne devra négocier avec la Commission, qui avait autorisé le sauvetage de 2022 à condition de vendre.' }) },
    ],
  },
  {
    // État fédéral : 9,9 % depuis août 2025 ; Ohio : production repoussée de 2025 à 2030-2031 au plus tôt
    // https://www.tomshardware.com/tech-industry/semiconductors/intels-fab-roadmap-examined
    id: 'intel_soutien',
    titre: 'Intel demande un nouveau soutien fédéral',
    pays: US,
    unique: true,
    condition: (e) => e.tour >= 1,
    probabilite: () => 0.2,
    description: () => 'La grande usine de puces de l\'Ohio devait produire dès 2025 ; elle est repoussée à 2030 au plus tôt. Intel, dont l\'État fédéral détient 9,9 % depuis août 2025, demande des commandes publiques et des capitaux.',
    choix: [
      { id: 'capital', texte: 'Monter à 20 % du capital, au prix du marché', effets: (e) => { const f = fleuron(e, 'intel'); const prix = f.valeurMarche * Math.max(0, 20 - f.partEtat) / 100; return { acquisition: prix, entreprise: { id: 'intel', partEtat: Math.max(20, f.partEtat), sante: 12, relation: 10 }, souverainete: 4, climatAffaires: -1, texte: `Le Trésor paie ${md(prix)} Md$ et devient de loin le premier actionnaire d'Intel.` }; } },
      { id: 'commandes', texte: 'Imposer des puces produites aux États-Unis dans les marchés de défense', effets: () => ({ depensesTemporaires: [{ poste: 'defense', valeur: 4, duree: 8 }], entreprise: { id: 'intel', sante: 8 }, souverainete: 2, texte: 'Les commandes de défense garantissent des débouchés.' }) },
      { id: 'laisser', texte: 'Laisser le marché trancher', effets: () => ({ entreprise: { id: 'intel', sante: -10, valeur: -8 }, souverainete: -3, texte: 'Le chantier de l\'Ohio prend encore du retard.' }) },
    ],
  },
  {
    // Loi S. 6088 (« Export Controls Modernization Act ») : unanimité au Sénat, 331 voix à 0 à la Chambre le 21/12/2026 ; signature annoncée, non confirmée le 26/12/2026
    // https://www.voanews.com/a/us-senate-passes-bill-to-tighten-ai-chip-exports-to-china-20261221/8238446.html
    // Ventes de H200 sous licence, 25 % des recettes pour le Trésor : https://xenospectrum.com/en/us-chip-export-bill-nvidia-h200/
    id: 'nvidia_chine',
    titre: 'Puces d\'IA : quelles licences pour la Chine ?',
    pays: US,
    unique: true,
    condition: (e) => e.tour >= 1,
    probabilite: () => 0.2,
    description: () => 'En décembre 2026, le Congrès a voté à l\'unanimité une loi qui ferme la Chine aux puces d\'intelligence artificielle les plus puissantes. Les modèles un cran en dessous, comme le H200 de Nvidia, restent possibles sous licence, au cas par cas. Pékin promet des représailles. Comment appliquer la loi ?',
    choix: [
      { id: 'autoriser', texte: 'Accorder des licences au cas par cas, contre 25 % des ventes', effets: () => ({ entreprise: { id: 'nvidia', valeur: 3 }, relations: { chine: 3 }, souverainete: -2, depensesTemporaires: [{ poste: 'economieFinances', valeur: -2, duree: 4 }], texte: 'Le Trésor encaisse environ 2 Md$ (estimation) ; la Chine continue de développer ses propres puces.' }) },
      { id: 'interdire', texte: 'Refuser toutes les licences', effets: () => ({ entreprise: { id: 'nvidia', valeur: -5 }, relations: { chine: -6 }, souverainete: 3, texte: 'Pékin riposte en freinant ses exportations de terres rares.' }) },
    ],
  },

  // --- Finances et marchés ------------------------------------------------------
  {
    id: 'degradation_note',
    titre: (e) => (e.notation?.degradationRecente ? `Notation : ${e.notation.degradationRecente.agence} abaisse la note à ${e.notation.degradationRecente.note}` : 'Une agence de notation dégrade la note du pays'),
    pays: 'tous',
    // Déclenché par une dégradation réelle du modèle de notation (module notation.js). Une réponse
    // (plan ou contestation) vaut pour l'année : une nouvelle dégradation dans les douze mois est
    // rapportée par la presse et le journal sans redemander de trancher.
    condition: (e) => !!e.notation?.degradationRecente && !(e.evenements?.historique ?? []).some((h) => h.id === 'degradation_note' && e.tour - h.tour < 4),
    probabilite: () => 1,
    description: (e) => `${e.notation.degradationRecente.agence} abaisse la note du pays à ${e.notation.degradationRecente.note}, avec une dette de ${e.finances.detteRatio.toFixed(0)} % du PIB et un déficit de ${e.finances.deficitRatio.toFixed(1).replace('.', ',')} %. Comment réagir ?`,
    choix: [
      { id: 'plan', texte: 'Annoncer un plan pluriannuel de redressement crédible', effets: (e) => { const a = e.trimestre.annee + 1; e.finances.trajectoireAnnoncee[a] = Math.max(2.5, e.finances.deficitRatio - 0.8); return { chocTaux: -0.03, credibilite: 0.1, texte: `Le gouvernement s'engage sur un déficit de ${e.finances.trajectoireAnnoncee[a].toFixed(1).replace('.', ',')} % l'an prochain : il faudra tenir parole, les agences jugeront aux prochaines revues.` }; } },
      { id: 'contester', texte: 'Contester publiquement la décision', effets: () => ({ chocTaux: 0.1, credibilite: -0.1, opinion: { salaries: 1 }, texte: 'Les marchés n\'apprécient pas.' }) },
    ],
  },
  {
    id: 'crise_bancaire',
    titre: 'Une banque régionale en difficulté',
    pays: 'tous',
    condition: (e) => e.finances.taux10 > 4 || e.macro.ecartProduction < -2,
    probabilite: () => 0.04,
    unique: true,
    description: () => 'Fragilisée par la hausse des taux et l\'immobilier commercial, une banque régionale voit les retraits s\'accélérer.',
    choix: [
      { id: 'renflouer', texte: 'Recapitaliser la banque avec de l\'argent public (12 Md€)', effets: () => ({ depensesExceptionnelles: 12, opinion: { salaries: -2, retraites: 1 }, texte: 'La panique est évitée ; les contribuables ont payé.' }) },
      { id: 'europeen', texte: 'Faire jouer le mécanisme européen de résolution', effets: (e) => (e.international.relations.ue > 10 ? { depensesExceptionnelles: 3, relations: { ue: 3 }, texte: 'Les actionnaires et créanciers paient en premier ; l\'Europe accompagne.' } : { chocPIB: -0.4, relations: { ue: -2 }, texte: 'Bruxelles traîne : la crise de confiance s\'étend.' }) },
      { id: 'laisser', texte: 'Laisser la banque faire faillite', effets: () => ({ chocPIB: -0.8, opinion: { retraites: -4, entrepreneurs: -3 }, texte: 'Le crédit se resserre brutalement.' }) },
    ],
  },
  {
    id: 'commission_pde',
    titre: 'La Commission européenne hausse le ton',
    pays: FR,
    condition: (e) => e.trimestre.t === 1 && e.finances.historiqueAnnuel.at(-1)?.regles.some((r) => r.id === 'pde' && !r.respect),
    probabilite: () => 1,
    description: (e) => `Le déficit ${e.finances.historiqueAnnuel.at(-1).annee} (${e.finances.historiqueAnnuel.at(-1).deficit.toFixed(1).replace('.', ',')} %) dépasse la trajectoire européenne. Bruxelles demande des mesures correctrices.`,
    choix: [
      { id: 'corriger', texte: 'Présenter des mesures correctrices', effets: (e) => { const a = e.trimestre.annee; e.finances.trajectoireAnnoncee[a] = Math.max(2.5, e.finances.deficitRatio - 0.6); return { credibilite: 0.1, relations: { ue: 5 }, texte: `Engagement : ${e.finances.trajectoireAnnoncee[a].toFixed(1).replace('.', ',')} % de déficit cette année.` }; } },
      { id: 'delai', texte: 'Négocier un délai en invoquant la défense et l\'énergie', effets: (e) => (e.international.relations.ue > 15 ? { relations: { ue: -2 }, texte: 'La Commission accorde un an de délai.' } : { relations: { ue: -6, frugaux: -5 }, chocTaux: 0.1, texte: 'Refus : la Commission recommande une procédure renforcée.' }) },
      { id: 'ignorer', texte: 'Ignorer la recommandation', effets: () => ({ relations: { ue: -10, frugaux: -8, allemagne: -4 }, chocTaux: 0.25, credibilite: -0.2, texte: 'Les marchés anticipent une sanction ; les taux montent.' }) },
    ],
  },

  // --- Social -------------------------------------------------------------------
  {
    id: 'mouvement_social',
    titre: 'Mouvement social',
    pays: 'tous',
    condition: (e) => !!e.social.mobilisation && e.social.mobilisation.debut === e.tour - 1,
    probabilite: () => 1,
    description: (e) => {
      const g = e.social.mobilisation.groupe;
      const noms = { salaries: 'Les syndicats de salariés', fonctionnaires: 'Les syndicats de la fonction publique', agriculteurs: 'Les agriculteurs', jeunes: 'Les étudiants et jeunes actifs', retraites: 'Les retraités', entrepreneurs: 'Les organisations patronales et les indépendants' };
      return `${noms[g] ?? 'Des collectifs'} appellent à la grève et à des manifestations massives. Le pays tourne au ralenti.`;
    },
    choix: [
      { id: 'tenir', texte: 'Tenir bon', effets: (e) => ({ chocs: { [e.social.mobilisation.groupe]: -4, entrepreneurs: 1, retraites: 1 }, instabilite: 0.05, texte: 'Le mouvement s\'installe dans la durée.' }) },
      { id: 'concessions', texte: 'Ouvrir des négociations et faire des concessions (2 Md€ par an)', effets: (e) => ({ depensesTemporaires: [{ poste: 'protectionSociale', valeur: 2, duree: 8 }], reduireGrief: { groupe: e.social.mobilisation.groupe, part: 0.4 }, chocs: { [e.social.mobilisation.groupe]: 3 }, texte: 'Les concessions apaisent une partie des manifestants.' }) },
      { id: 'retirer', texte: 'Retirer la réforme contestée', effets: () => ({ retirerReforme: true, credibilite: -0.15, chocs: { entrepreneurs: -3 }, texte: 'Le gouvernement recule. Les marchés y voient un aveu de faiblesse.' }) },
    ],
  },
  {
    id: 'blocages_agricoles',
    titre: 'Blocages agricoles',
    pays: 'tous',
    condition: (e) => e.social.groupes.agriculteurs.risque > 35 || e.international.actionsRealisees.some((a) => a.id === 'mercosur' && a.option === 'soutenir' && a.tour >= e.tour - 2),
    probabilite: () => 0.35,
    description: () => 'Les agriculteurs bloquent les autoroutes et déversent du fumier devant les préfectures. Ils dénoncent les normes, les prix trop bas et la concurrence étrangère.',
    choix: [
      { id: 'aides', texte: 'Débloquer une aide d\'urgence (1,5 Md€)', effets: () => ({ depensesExceptionnelles: 1.5, chocs: { agriculteurs: 8 }, reduireGrief: { groupe: 'agriculteurs', part: 0.5 }, texte: 'Les tracteurs repartent.' }) },
      { id: 'normes', texte: 'Suspendre des normes environnementales', effets: () => ({ chocs: { agriculteurs: 6, jeunes: -3 }, reduireGrief: { groupe: 'agriculteurs', part: 0.4 }, texte: 'Les écologistes dénoncent un recul.' }) },
      { id: 'fermete', texte: 'Faire lever les blocages', effets: () => ({ chocs: { agriculteurs: -8, retraites: 1 }, instabilite: 0.04, texte: 'Les heurts font la une.' }) },
    ],
  },
  {
    id: 'greve_transports',
    titre: 'Grève dans les transports',
    pays: 'tous',
    condition: (e) => e.social.groupes.salaries.risque > 35 || e.social.groupes.fonctionnaires.risque > 35,
    probabilite: () => 0.25,
    description: () => 'Les cheminots et les agents des transports publics lancent une grève reconductible.',
    choix: [
      { id: 'negocier', texte: 'Négocier des hausses de salaire (0,8 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'transports', valeur: 0.8, duree: 8 }], chocs: { fonctionnaires: 3, salaries: 2 }, texte: 'Accord trouvé après une semaine.' }) },
      { id: 'service_minimum', texte: 'Imposer un service minimum renforcé', effets: () => ({ chocPIB: -0.05, chocs: { fonctionnaires: -4, retraites: 2, entrepreneurs: 2 }, texte: 'La grève s\'essouffle, la colère demeure.' }) },
    ],
  },
  {
    id: 'emeutes',
    titre: 'Émeutes urbaines',
    pays: FR,
    condition: (e) => e.social.cohesion < 60,
    probabilite: () => 0.15,
    description: () => 'Après la mort d\'un adolescent lors d\'un contrôle de police, des émeutes éclatent dans plusieurs villes.',
    choix: [
      { id: 'plan_quartiers', texte: 'Lancer un plan pour les quartiers (2 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'logement', valeur: 2, duree: 12 }], chocs: { jeunes: 3, retraites: -2 }, texte: 'Le calme revient progressivement.' }) },
      { id: 'fermete', texte: 'Priorité à l\'ordre public (1 Md€ pour la police et la justice)', effets: () => ({ depensesTemporaires: [{ poste: 'interieurJustice', valeur: 1, duree: 8 }], chocs: { jeunes: -4, retraites: 4 }, texte: 'Les violences cessent, les tensions restent vives.' }) },
    ],
  },

  // --- Climat et santé ----------------------------------------------------------
  {
    id: 'secheresse',
    // Le premier épisode est « historique » ; les suivants rappellent que les étés extrêmes se répètent
    titre: (e) => ((e.evenements?.historique ?? []).some((h) => h.id === 'secheresse') ? 'Nouvel été de canicule et de sécheresse' : 'Canicule et sécheresse historiques'),
    pays: 'tous',
    condition: (e) => e.trimestre.t === 3,
    probabilite: () => 0.3,
    description: () => 'Une canicule prolongée fait chuter les récoltes et oblige à restreindre l\'usage de l\'eau. Les centrales nucléaires et thermiques doivent réduire leur production faute d\'eau de refroidissement.',
    choix: [
      { id: 'aide', texte: 'Indemniser les agriculteurs (1,2 Md€)', effets: (e) => attenuerCatastrophe(e, 'secheresse', { depensesExceptionnelles: 1.2, chocs: { agriculteurs: 5 }, chocPIB: -0.05, texte: 'Les exploitations les plus touchées sont aidées.' }) },
      { id: 'adaptation', texte: 'Lancer un plan d\'adaptation de l\'eau sur 5 ans (1 Md€ par an)', effets: (e) => attenuerCatastrophe(e, 'secheresse', { depensesTemporaires: [{ poste: 'ecologieEnergie', valeur: 1, duree: 20 }], chocs: { jeunes: 2, agriculteurs: 2 }, chocPIB: -0.05, texte: 'Les investissements dans l\'eau démarrent.' }) },
      { id: 'rien', texte: 'Ne rien faire de plus', effets: (e) => attenuerCatastrophe(e, 'secheresse', { chocs: { agriculteurs: -6 }, chocPIB: -0.1, texte: 'Plusieurs filières crient à l\'abandon.' }) },
    ],
  },
  {
    id: 'inondations',
    titre: 'Inondations meurtrières',
    pays: 'tous',
    condition: () => true,
    probabilite: () => 0.06,
    description: () => 'Des pluies diluviennes dévastent plusieurs vallées. Les dégâts sont estimés à plusieurs milliards.',
    choix: [
      { id: 'reconstruction', texte: 'Fonds de reconstruction (3 Md€)', effets: (e) => attenuerCatastrophe(e, 'inondations', { depensesExceptionnelles: 3, chocs: { retraites: 2, salaries: 2 }, texte: 'L\'État répond présent.' }) },
      { id: 'assurances', texte: 'Laisser jouer les assurances et le régime des catastrophes naturelles', effets: (e) => attenuerCatastrophe(e, 'inondations', { depensesExceptionnelles: 0.5, chocs: { retraites: -2, salaries: -2 }, texte: 'Les sinistrés dénoncent la lenteur des indemnisations.' }) },
    ],
  },
  {
    id: 'epidemie',
    titre: 'Épidémie hivernale sévère',
    pays: 'tous',
    condition: (e) => e.trimestre.t === 1,
    probabilite: () => 0.08,
    description: () => 'Une épidémie de grippe particulièrement virulente sature les hôpitaux.',
    choix: [
      { id: 'moyens', texte: 'Débloquer des moyens exceptionnels pour l\'hôpital (2 Md€)', effets: () => ({ depensesExceptionnelles: 2, chocs: { retraites: 3, fonctionnaires: 2 }, texte: 'Les urgences tiennent.' }) },
      { id: 'deprogrammer', texte: 'Déprogrammer les opérations non urgentes', effets: () => ({ chocs: { retraites: -4, fonctionnaires: -3 }, chocPIB: -0.05, texte: 'Les soignants sont épuisés.' }) },
    ],
  },
  {
    id: 'cyberattaque',
    titre: 'Cyberattaque massive',
    pays: 'tous',
    condition: () => true,
    probabilite: (e) => (e.international.actionsRealisees.some((a) => a.id === 'aide_ukraine') ? 0.1 : 0.04),
    description: () => 'Des hôpitaux et des collectivités sont paralysés par une attaque attribuée à un groupe lié à un État hostile.',
    choix: [
      { id: 'plan_cyber', texte: 'Plan national de cybersécurité (1,5 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'defense', valeur: 1.5, duree: 12 }], influence: 1, texte: 'Les capacités de défense numérique sont renforcées.' }) },
      { id: 'minimal', texte: 'Réponse minimale', effets: () => ({ chocPIB: -0.05, chocs: { retraites: -2 }, texte: 'Les systèmes reprennent lentement.' }) },
    ],
  },

  // --- Industrie ----------------------------------------------------------------
  {
    id: 'fermeture_usine',
    titre: 'Fermeture d\'un grand site industriel',
    pays: 'tous',
    condition: (e) => e.monde.energie > 150 || e.macro.ecartProduction < -1,
    probabilite: () => 0.15,
    description: () => 'Un sidérurgiste annonce la fermeture d\'un haut-fourneau dans le Nord : 3 000 emplois menacés.',
    choix: [
      { id: 'nationaliser', texte: 'Nationalisation temporaire (3 Md€)', effets: () => ({ depensesExceptionnelles: 3, chocs: { salaries: 4, entrepreneurs: -3 }, texte: 'Le site est sauvé, pour l\'instant.' }) },
      { id: 'aides', texte: 'Aides conditionnées au maintien de l\'emploi (1 Md€)', effets: () => ({ depensesExceptionnelles: 1, chocs: { salaries: 2 }, texte: 'Un repreneur partiel est trouvé.' }) },
      { id: 'reconversion', texte: 'Accompagner la reconversion des salariés', effets: () => ({ depensesTemporaires: [{ poste: 'travailEmploi', valeur: 0.4, duree: 8 }], chocs: { salaries: -3 }, texte: 'La région encaisse le choc.' }) },
    ],
  },

  // --- Europe et défense --------------------------------------------------------
  {
    id: 'sommet_otan',
    titre: 'Sommet de l\'OTAN',
    pays: 'tous',
    calendrier: true,
    // Position reconduite d'un sommet à l'autre ; la question est reposée tous les cinq ans
    reconduction: { annees: 5, nom: 'sommet' },
    condition: (e) => e.trimestre.t === 3 && e.trimestre.annee >= 2028,
    // Pas de sommet en 2027 (annonce du 12 novembre 2026) : l'Alliance ne se réunit plus chaque année.
    // Le prochain aura lieu à Tirana, en 2028 si les alliés s'accordent ; ensuite, six années sur dix (hypothèse)
    probabilite: (e) => (e.trimestre.annee === 2028 ? 1 : 0.6),
    description: (e) => `${e.trimestre.annee === 2028 ? 'Sommet de Tirana, le premier organisé en Albanie : faute d\'accord entre alliés, celui de 2027 n\'a pas eu lieu. ' : ''}${partDefense(e) >= OBJECTIF_OTAN ? 'Votre pays tient déjà l\'objectif de 3,5 % du PIB de dépenses de défense : un nouvel engagement ne lui demanderait pas de hausse supplémentaire.' : 'Washington exige une accélération vers 3,5 % du PIB de dépenses de défense.'} Votre pays est à ${partDefense(e).toFixed(1).replace('.', ',')} %.`,
    choix: [
      { id: 'engager', texte: 'S\'engager sur une hausse supplémentaire de 5 % du budget de défense', effets: (e) => {
        // Objectif déjà atteint : l'engagement est salué sans nouvelle hausse (un engagement reconduit ne s'empile pas sans fin)
        if (partDefense(e) >= OBJECTIF_OTAN) return { relations: { etatsUnis: 3, pologne: 2 }, influence: 1, texte: `Avec ${partDefense(e).toFixed(1).replace('.', ',')} % du PIB, l'objectif de 3,5 % est tenu : les alliés saluent l'effort, sans hausse supplémentaire.` };
        e.budget.defense.variationVolume = (e.budget.defense.variationVolume ?? 0) + 5; if (e.ciblesPIB?.defense) e.ciblesPIB = { ...e.ciblesPIB, defense: e.ciblesPIB.defense * 1.05 }; return { relations: { etatsUnis: 8, pologne: 5 }, influence: 2, texte: 'Les alliés saluent l\'effort.' };
      } },
      { id: 'temporiser', texte: 'Temporiser au nom des contraintes budgétaires', effets: () => ({ relations: { etatsUnis: -8 }, influence: -1, texte: 'Washington menace de réduire sa présence en Europe.' }) },
    ],
  },

  // --- Politique intérieure ----------------------------------------------------
  {
    id: 'scandale',
    titre: 'Scandale ministériel',
    pays: 'tous',
    condition: () => true,
    probabilite: () => 0.05,
    description: () => 'Un ministre est mis en cause dans une affaire de conflit d\'intérêts révélée par la presse.',
    choix: [
      { id: 'demission', texte: 'Exiger sa démission immédiate', effets: () => ({ instabilite: 0.03, chocs: { salaries: 1, retraites: 1 }, texte: 'La crise est contenue.' }) },
      { id: 'soutien', texte: 'Le maintenir en attendant la justice', effets: () => ({ chocs: { salaries: -3, retraites: -3, jeunes: -3, fonctionnaires: -3 }, texte: 'L\'affaire empoisonne l\'actualité pendant des semaines.' }) },
    ],
  },
  {
    id: 'crise_coalition',
    titre: 'Crise au comité de coalition',
    pays: DE,
    condition: (e) => e.politique.coalition && !e.politique.coalition.rompue && e.politique.coalition.satisfaction < 35,
    probabilite: () => 0.5,
    description: (e) => (allieMecontent(e) === 'GRUENE'
      ? 'Les Verts menacent de quitter la coalition : ils exigent des gages sur le climat, l\'énergie et la dépendance.'
      : 'Le SPD menace de quitter la coalition : il exige des contreparties sociales sur les retraites, la dépendance et le salaire minimum.'),
    choix: [
      { id: 'social', texte: 'Accorder un geste social (réforme de la dépendance, 3 Md€ par an)', effets: (e) => ({ depensesTemporaires: [{ poste: 'protectionSociale', valeur: 3, duree: 16 }], coalition: 15, opinion: { retraites: 2 }, texte: `${partenaireInquiet(e, 'obtient', 'obtiennent')} satisfaction.` }) },
      { id: 'investissement', texte: 'Accélérer les investissements du fonds spécial', effets: (e) => { e.budget.transports.variationVolume = (e.budget.transports.variationVolume ?? 0) + 5; return { coalition: 10, texte: 'Compromis sur les infrastructures.' }; } },
      { id: 'refuser', texte: 'Refuser : la ligne est fixée par le chancelier', effets: (e) => ({ coalition: -10, chocs: { entrepreneurs: 2 }, texte: `${partenaireInquiet(e, 'fait', 'font')} monter les enchères.` }) },
    ],
  },
  {
    id: 'karlsruhe',
    titre: 'Recours devant la Cour constitutionnelle',
    pays: DE,
    condition: (e) => (e.finances.depassementsSchuldenbremse ?? 0) > 0 && e.trimestre.t === 2,
    probabilite: () => 0.6,
    description: () => 'Des députés saisissent Karlsruhe : selon eux, le budget contourne le frein à l\'endettement. En 2023, la Cour avait annulé 60 Md€ de crédits.',
    choix: [
      { id: 'corriger', texte: 'Corriger le budget par anticipation (coupes de 2 %)', effets: (e) => { for (const p of ['economieFinances', 'transports', 'ecologieEnergie']) e.budget[p].variationVolume = (e.budget[p].variationVolume ?? 0) - 2; return { coalition: -8, credibilite: 0.05, texte: 'Le recours perd son objet ; le SPD proteste.' }; } },
      { id: 'defendre', texte: 'Défendre le budget devant la Cour', effets: (e, alea) => (alea.uniforme() < 0.5 ? { texte: 'La Cour valide le budget.' } : { depensesTemporaires: [{ poste: 'economieFinances', valeur: -15, duree: 4 }], instabilite: 0.1, coalition: -10, texte: 'Censure partielle : 15 Md€ de crédits sont annulés en urgence.' }) },
    ],
  },
  {
    // Gouvernement AfD en Saxe-Anhalt depuis le 08/12/2026 ; décembre 2026 : douze Länder sur seize demandent au Bundesrat un groupe de travail avec
    // l'État fédéral (conclusions attendues le 01/11/2027) ; le ministère de l'Intérieur propose plutôt six juges fédéraux
    // https://www.zdfheute.de/politik/deutschland/bund-laender-arbeitsgruppe-afd-verbotsverfahren-merz-100.html
    // https://www.zdfheute.de/politik/deutschland/afd-verbotsverfahren-arbeitsgruppe-dobrindt-dagegen-100.html
    // Précédents : https://www.bundesverfassungsgericht.de/SharedDocs/Pressemitteilungen/DE/2017/bvg17-004.html (NPD, 17/01/2017)
    id: 'afd_regionale',
    titre: 'Faut-il étudier une interdiction de l\'AfD ?',
    pays: DE,
    condition: (e) => e.trimestre.annee === 2027 && e.trimestre.t === 1,
    probabilite: () => 0.8,
    unique: true,
    description: () => 'L\'AfD gouverne la Saxe-Anhalt depuis le 8 décembre 2026, une première pour un Land. Douze Länder sur seize demandent un groupe de travail avec l\'État fédéral pour examiner une interdiction du parti. Seule la Cour de Karlsruhe peut la prononcer : elle l\'a fait deux fois, en 1952 et en 1956, et l\'a refusée pour la NPD en 2017.',
    choix: [
      { id: 'juges', texte: 'Confier l\'examen des preuves à six juges fédéraux', effets: () => ({ coalition: 1, texte: 'Les juristes travaillent à l\'écart des partis. Les Länder y voient une façon de gagner du temps.' }) },
      { id: 'groupe', texte: 'Réunir le groupe de travail demandé par les Länder', effets: () => ({ coalition: 6, chocAfD: 0.7, opinion: { jeunes: 1, agriculteurs: -1 }, texte: 'Conclusions attendues en novembre 2027. Le SPD salue un premier pas ; l\'AfD dénonce une manœuvre contre ses électeurs et mobilise.' }) },
      { id: 'refuser', texte: 'Refuser : l\'AfD se combat dans les urnes', effets: () => ({ coalition: -7, instabilite: 0.03, opinion: { jeunes: -1, agriculteurs: 1 }, texte: 'Le Bundesrat peut saisir seul la Cour constitutionnelle. Le SPD est déçu, une partie de la CDU soulagée.' }) },
    ],
  },
];
