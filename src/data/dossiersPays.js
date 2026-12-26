/**
 * Dossiers communs : versions propres aux États-Unis et à l'Allemagne.
 *
 * Les dossiers « pays: 'tous' » d'evenements.js sont écrits pour un pays
 * européen, en pratique la France. Un président américain ne reçoit pas de
 * blocage devant les préfectures, n'a pas de service minimum et ne saisit pas
 * « le mécanisme européen de résolution » ; un chancelier n'a pas de régime des
 * catastrophes naturelles. Chaque version remplace, au choix, le titre, la
 * description, les options (avec leurs effets) ou la probabilité ; tout le
 * reste (condition, calendrier, reconduction) vient du dossier commun.
 *
 * Règles :
 * - les montants américains sont à l'échelle d'une économie dix fois plus
 *   grosse que celle de la France ; hypothèses de jeu, sauf précédent cité ;
 * - un précédent cité est un fait vérifié en décembre 2026 (sources ci-dessous) ;
 * - la première option s'applique si le joueur ne répond pas.
 *
 * Sources :
 * - réserve stratégique : 259,4 millions de barils le 18/12/2026, au plus bas depuis 1982
 *   https://middleeastmonitor.com/20261222-us-strategic-oil-reserves-fall-to-lowest-level-in-44-years ;
 *   plus de 216 millions de barils prêtés doivent revenir à partir de 2027
 *   https://globaloilshock.com/en/strategic-oil-reserves/refill-2027/
 * - banques, mars 2023 : 16,7 Md$ à la charge des grandes banques
 *   https://www.fdic.gov/news/press-releases/2025/fdic-board-directors-issues-interim-final-rule-amend-collection-special
 * - rail, décembre 2022 : 290 voix contre 137 à la Chambre, 80 contre 15 au Sénat
 *   https://enotrans.org/article/president-signs-bill-averting-rail-strike/
 * - catastrophes, décembre 2024 : environ 100 Md$ votés après Helene et Milton
 *   https://naco.org/news/counties-applaud-passage-critical-disaster-relief-funding
 * - agriculteurs : 12 Md$ en décembre 2025, 8 Md$ en octobre 2026
 *   https://www.usda.gov/about-usda/news/press-releases/2025/12/08/trump-administration-announces-12-billion-farmer-bridge-payments-american-farmers-impacted-unfair
 *   https://reason.com/2026/12/21/an-8-billion-bailout-for-farmers/
 * - grève interdite aux agents fédéraux (5 U.S.C. § 7311) : https://www.justice.gov/olc/media/1253441/dl
 * - État actionnaire de 41 entreprises en novembre 2026
 *   https://mlq.ai/news/the-us-government-now-holds-stakes-in-41-companies-what-a-democratic-congress-can-do-about-it/
 * - Allemagne : grève politique jugée illicite
 *   https://www.bundestag.de/resource/blob/935268/bd286cc86089da683c36de94b724374b/WD-6-003-23-pdf-data.pdf ;
 *   accord salarial dans les trains jusqu'à fin 2027
 *   https://www.deutschebahn.com/de/presse/pressestart_zentrales_uebersicht/Gute-Nachrichten-fuer-Bahnkunden-und-Beschaeftigte-DB-und-GDL-erzielen-Einigung-13760126 ;
 *   fonds « Aufbauhilfe 2021 » https://bundestag.de/dokumente/textarchiv/2021/kw36-de-aufbauhilfe-857520 ;
 *   59 % des bâtiments d'habitation assurés contre les inondations (juin 2026)
 *   https://www.cleanthinking.de/elementarschadenversicherung ;
 *   prix du CO2 entre 55 et 65 € la tonne en 2026 et en 2027, marché européen en 2028
 *   https://www.bundestag.de/dokumente/textarchiv/2026/kw39-de-brennstoffemissionshandelsgesetz-1211312
 */
import { attenuerCatastrophe } from './reformesDefis.js';
import { voterAuCongres } from '../engine/politique.js';
import { accordAllies, allies, nomAllies } from '../engine/coalition.js';

/** Réserve stratégique de pétrole : le niveau de fin 2026 n'est rappelé que la première année. */
const reserveVide = (e) => (e.trimestre.annee <= 2027 ? ' La réserve stratégique est tombée fin 2026 à 259 millions de barils, son plus bas niveau depuis 1982.' : '');

/** La trêve vient-elle des pourparlers menés par le joueur (diplomatie) dans l'année ? */
const paixNegociee = (e) => (e.international?.actionsRealisees ?? []).some((a) => a.id === 'iran' && a.reussite && e.tour - a.tour <= 4);
/** Une trêve obtenue par le président lui profite dans l'opinion. */
const avecFierte = (e, eff) => (paixNegociee(e) ? { ...eff, fierte: 2 } : eff);

const partDefense = (e) => (e.budget.defense.montant / e.macro.pibNominal * 100).toFixed(1).replace('.', ',');

const MOBILISES_US = {
  salaries: 'Les syndicats', fonctionnaires: 'Les syndicats d\'agents fédéraux, à qui la loi interdit la grève,', agriculteurs: 'Les agriculteurs',
  jeunes: 'Les étudiants', retraites: 'Les associations de retraités', entrepreneurs: 'Les organisations patronales',
};
const MOBILISES_DE = {
  salaries: 'Les grands syndicats', fonctionnaires: 'Les syndicats de la fonction publique', agriculteurs: 'Les agriculteurs',
  jeunes: 'Les étudiants et jeunes actifs', retraites: 'Les associations de retraités', entrepreneurs: 'Les organisations patronales et les indépendants',
};

export const DOSSIERS_PAR_PAYS = {
  // ======================================================================
  // ÉTATS-UNIS
  // ======================================================================
  etatsUnis: {
    escalade_ormuz: {
      description: (e) => `De nouvelles attaques visent des pétroliers et des terminaux. Les États-Unis vendent plus de pétrole et de gaz qu'ils n'en achètent, mais le prix du baril est mondial : à la pompe, le gallon s'envole.${reserveVide(e)}`,
      choix: [
        { id: 'reserve', texte: 'Puiser encore dans la réserve stratégique de pétrole', effets: () => ({ energie: 0.95, souverainete: -3, opinion: { salaries: 1, entrepreneurs: 1 }, texte: 'Le baril recule un peu. Il restera moins de pétrole de secours pour la prochaine crise.' }) },
        { id: 'exportations', texte: 'Limiter les exportations de carburants pour garder l\'essence au pays', effets: () => ({ energie: 1.02, chocPIB: -0.05, climatAffaires: -2, relations: { ue: -6, japon: -5, mexique: -4, royaumeUni: -3 }, opinion: { salaries: 2, entrepreneurs: -3 }, texte: 'Les prix se détendent sur la côte du golfe du Mexique. Les alliés, eux, paient plus cher et s\'en souviendront.' }) },
        { id: 'rien', texte: 'Laisser jouer les prix : le pays est aussi producteur', effets: () => ({ chocPIB: -0.1, opinion: { salaries: -3, retraites: -2, entrepreneurs: 1 }, texte: 'Le Texas et le Dakota du Nord gagnent, les automobilistes perdent.' }) },
      ],
    },
    cessez_le_feu: {
      titre: 'Cessez-le-feu avec l\'Iran',
      description: (e) => `${paixNegociee(e) ? 'Vos pourparlers aboutissent : un' : 'Un'} cessez-le-feu permet la reprise progressive du trafic dans le détroit d'Ormuz. Les prix de l'énergie refluent. Que faire de cette accalmie ?${reserveVide(e)}`,
      choix: [
        { id: 'laisser', texte: 'Laisser la baisse des prix profiter aux ménages', effets: (e) => avecFierte(e, { opinion: { salaries: 2, retraites: 1 }, texte: 'L\'essence baisse à la pompe : le pouvoir d\'achat se redresse.' }) },
        { id: 'reserve', texte: 'Remplir la réserve stratégique pendant que le pétrole baisse', effets: (e) => avecFierte(e, { depensesExceptionnelles: 15, souverainete: 4, energie: 1.02, texte: 'Environ 200 millions de barils rachetés : le pays retrouve un matelas pour la prochaine crise.' }) },
        { id: 'carbone', texte: 'Demander au Congrès de relever de 10 % la taxe sur l\'essence (18,4 cents par gallon depuis 1993)', effets: (e) => {
          const taxe = e.impots.accisesEnergie;
          if (!taxe) return avecFierte(e, { texte: 'La taxe reste ce qu\'elle était.' });
          const vers = Math.min(taxe.bornes[1], taxe.taux + 10);
          const vote = voterAuCongres(e, [], { accisesEnergie: vers });
          if (!vote.adopte || vote.senat.pour < e.politique.senat.obstruction) return avecFierte(e, { chocs: { agriculteurs: -1 }, texte: `Le Congrès refuse : ${vote.pour} voix à la Chambre et ${vote.senat.pour} au Sénat, où il en faut ${e.politique.senat.obstruction}. La taxe fédérale ne bouge pas.` });
          taxe.taux = vers;
          return avecFierte(e, { opinion: { agriculteurs: -4, salaries: -2, jeunes: 2 }, texte: 'Première hausse depuis 1993 : le fonds des autoroutes respire, les automobilistes grognent.' });
        } },
      ],
    },
    rachat_strategique: {
      titre: 'Des capitaux chinois visent une pépite technologique',
      description: () => 'Un groupe adossé à des capitaux chinois propose de racheter une entreprise de pointe (intelligence artificielle et puces). Le comité sur les investissements étrangers (CFIUS) l\'a examinée ; la décision vous revient.',
      choix: [
        { id: 'bloquer', texte: 'Bloquer le rachat', effets: () => ({ souverainete: 3, climatAffaires: -1, relations: { chine: -4 }, texte: 'Le rachat est interdit au nom de la sécurité nationale. Reste à trouver des investisseurs américains.' }) },
        { id: 'conditions', texte: 'Autoriser sous conditions (données et brevets protégés, direction américaine)', effets: () => ({ souverainete: -1, climatAffaires: 1, relations: { chine: 2 }, texte: 'L\'acquéreur s\'engage pour cinq ans. Vérifier qu\'il tient parole sera délicat.' }) },
        { id: 'public', texte: 'Faire entrer l\'État fédéral au capital (8 Md$)', effets: () => ({ acquisition: 8, souverainete: 4, climatAffaires: -1, texte: 'L\'État fédéral devient actionnaire. Il l\'était déjà dans une quarantaine d\'entreprises fin 2026, une nouveauté aux États-Unis.' }) },
      ],
    },
    crise_bancaire: {
      description: () => 'Fragilisée par la hausse des taux et l\'immobilier commercial, une banque régionale voit les retraits s\'accélérer, comme la Silicon Valley Bank en mars 2023. L\'assurance fédérale ne couvre que 250 000 $ par client et par banque.',
      choix: [
        { id: 'garantir', texte: 'Garantir tous les dépôts, même au-delà de 250 000 $', effets: () => ({ depensesExceptionnelles: 20, depensesTemporaires: [{ poste: 'economieFinances', valeur: -8, duree: 8 }], opinion: { salaries: -1, entrepreneurs: 2 }, texte: 'La panique s\'arrête en un week-end. Les grandes banques rembourseront l\'essentiel par une contribution spéciale, comme en 2023 (16,7 Md$).' }) },
        { id: 'vente', texte: 'Organiser la vente de la banque à un grand groupe', effets: () => ({ depensesExceptionnelles: 6, opinion: { salaries: -2, entrepreneurs: 1 }, texte: 'La banque change de main en un week-end, comme First Republic en mai 2023. Les géants de Wall Street grossissent encore.' }) },
        { id: 'laisser', texte: 'S\'en tenir à la garantie de 250 000 $', effets: () => ({ chocPIB: -0.8, opinion: { retraites: -4, entrepreneurs: -3 }, texte: 'Des entreprises perdent leur trésorerie, d\'autres banques régionales vacillent et le crédit se resserre brutalement.' }) },
      ],
    },
    mouvement_social: {
      titre: 'Des manifestations dans tout le pays',
      description: (e) => `${MOBILISES_US[e.social.mobilisation.groupe] ?? 'Des collectifs'} appellent à manifester contre votre politique. Des cortèges défilent le même jour dans des centaines de villes.`,
      choix: [
        { id: 'tenir', texte: 'Tenir bon', effets: (e) => ({ chocs: { [e.social.mobilisation.groupe]: -4, entrepreneurs: 1, retraites: 1 }, instabilite: 0.05, texte: 'Le mouvement s\'installe dans la durée.' }) },
        { id: 'concessions', texte: 'Ouvrir des discussions et lâcher du lest (15 Md$ par an)', effets: (e) => ({ depensesTemporaires: [{ poste: 'protectionSociale', valeur: 15, duree: 8 }], reduireGrief: { groupe: e.social.mobilisation.groupe, part: 0.4 }, chocs: { [e.social.mobilisation.groupe]: 3 }, texte: 'Les concessions apaisent une partie des manifestants.' }) },
        { id: 'retirer', texte: 'Retirer la réforme contestée', effets: () => ({ retirerReforme: true, credibilite: -0.15, chocs: { entrepreneurs: -3 }, texte: 'La Maison-Blanche recule. Votre propre camp parle d\'un aveu de faiblesse.' }) },
      ],
    },
    blocages_agricoles: {
      titre: 'La colère des agriculteurs',
      description: () => 'Prix du maïs et du soja trop bas, engrais et gazole trop chers, débouchés chinois incertains : les faillites de fermes se multiplient, et des cortèges de tracteurs convergent vers les capitales des États du Midwest.',
      choix: [
        { id: 'aides', texte: 'Verser une nouvelle aide d\'urgence (12 Md$)', effets: () => ({ depensesExceptionnelles: 12, chocs: { agriculteurs: 8 }, reduireGrief: { groupe: 'agriculteurs', part: 0.5 }, texte: 'Les chèques partent avant les semis. L\'habitude s\'installe : 12 Md$ en décembre 2025, puis 8 Md$ pour le carburant en octobre 2026.' }) },
        { id: 'normes', texte: 'Alléger les règles sur l\'eau et les pesticides', effets: () => ({ chocs: { agriculteurs: 6, jeunes: -3 }, reduireGrief: { groupe: 'agriculteurs', part: 0.4 }, texte: 'Les défenseurs de l\'environnement portent l\'affaire devant les tribunaux.' }) },
        { id: 'fermete', texte: 'Refuser : c\'est au marché de s\'ajuster', effets: () => ({ chocs: { agriculteurs: -8, retraites: 1 }, instabilite: 0.02, texte: 'Les sénateurs des États agricoles prennent leurs distances.' }) },
      ],
    },
    greve_transports: {
      titre: 'Menace de grève dans le fret ferroviaire',
      description: () => 'Des syndicats de cheminots rejettent l\'offre des compagnies privées et fixent une date. La loi vous permet de nommer des conciliateurs, puis le Congrès peut imposer un accord, comme en décembre 2022 (290 voix contre 137 à la Chambre, 80 contre 15 au Sénat).',
      choix: [
        { id: 'negocier', texte: 'Pousser les compagnies à céder sur les arrêts maladie', effets: () => ({ chocPIB: -0.02, chocs: { salaries: 3, entrepreneurs: -2 }, texte: 'Accord conclu à quelques heures de l\'échéance. Les compagnies paient, le budget fédéral non.' }) },
        { id: 'service_minimum', texte: 'Demander au Congrès d\'imposer l\'accord', effets: () => ({ chocs: { salaries: -4, entrepreneurs: 3, retraites: 1 }, texte: 'Les trains roulent. Les syndicats rappellent que le droit de grève s\'est arrêté à la porte du Congrès.' }) },
      ],
    },
    secheresse: {
      description: () => 'Une canicule prolongée grille les récoltes des Grandes Plaines et vide les réservoirs du Colorado, dont dépendent sept États. Des centrales réduisent leur production, faute d\'eau pour les refroidir.',
      choix: [
        { id: 'aide', texte: 'Indemniser les agriculteurs (12 Md$)', effets: (e) => attenuerCatastrophe(e, 'secheresse', { depensesExceptionnelles: 12, chocs: { agriculteurs: 5 }, chocPIB: -0.05, texte: 'Les exploitations les plus touchées sont aidées.' }) },
        { id: 'adaptation', texte: 'Lancer un plan de l\'eau pour l\'Ouest sur 5 ans (6 Md$ par an)', effets: (e) => attenuerCatastrophe(e, 'secheresse', { depensesTemporaires: [{ poste: 'ecologieEnergie', valeur: 6, duree: 20 }], chocs: { jeunes: 2, agriculteurs: 2 }, chocPIB: -0.05, texte: 'Les travaux démarrent ; le partage du fleuve entre les États reste à négocier.' }) },
        { id: 'rien', texte: 'Ne rien faire de plus', effets: (e) => attenuerCatastrophe(e, 'secheresse', { chocs: { agriculteurs: -6 }, chocPIB: -0.1, texte: 'Plusieurs filières crient à l\'abandon.' }) },
      ],
    },
    inondations: {
      titre: (e) => (e.trimestre.t === 3 ? 'Un ouragan dévaste la côte sud-est' : 'Inondations meurtrières'),
      description: (e) => (e.trimestre.t === 3
        ? 'Un ouragan majeur ravage la Floride et les Carolines. Des centaines de milliers de foyers sont sans électricité, et beaucoup ne sont pas assurés contre les inondations.'
        : 'Des pluies diluviennes emportent des quartiers entiers. Les dégâts se comptent en milliards, et beaucoup de foyers ne sont pas assurés contre les inondations.'),
      choix: [
        { id: 'reconstruction', texte: 'Demander au Congrès une enveloppe d\'urgence (30 Md$)', effets: (e) => attenuerCatastrophe(e, 'inondations', { depensesExceptionnelles: 30, chocs: { retraites: 2, salaries: 2 }, texte: 'Le Congrès vote, tous partis confondus. En décembre 2024, il avait débloqué environ 100 Md$ après les ouragans Helene et Milton.' }) },
        { id: 'assurances', texte: 'S\'en tenir au fonds de secours de la FEMA', effets: (e) => attenuerCatastrophe(e, 'inondations', { depensesExceptionnelles: 5, chocs: { retraites: -2, salaries: -2 }, texte: 'Les gouverneurs et les sinistrés dénoncent la lenteur des secours.' }) },
      ],
    },
    epidemie: {
      choix: [
        { id: 'moyens', texte: 'Débloquer un fonds fédéral d\'urgence pour les hôpitaux (12 Md$)', effets: () => ({ depensesExceptionnelles: 12, chocs: { retraites: 3, fonctionnaires: 2 }, texte: 'Les urgences tiennent.' }) },
        { id: 'deprogrammer', texte: 'Laisser chaque État s\'organiser', effets: () => ({ chocs: { retraites: -4, fonctionnaires: -2 }, chocPIB: -0.05, texte: 'Opérations reportées ici, consignes contraires là : la situation varie beaucoup d\'un État à l\'autre.' }) },
      ],
    },
    cyberattaque: {
      description: () => 'Des hôpitaux, des réseaux d\'eau et des administrations locales sont paralysés par une attaque attribuée à un groupe lié à un État hostile.',
      choix: [
        { id: 'plan_cyber', texte: 'Plan fédéral de cybersécurité (6 Md$ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'defense', valeur: 6, duree: 12 }], influence: 1, texte: 'Les capacités de défense numérique sont renforcées.' }) },
        { id: 'minimal', texte: 'Laisser faire les États et les entreprises', effets: () => ({ chocPIB: -0.05, chocs: { retraites: -2 }, texte: 'Les systèmes reprennent lentement, et pas partout.' }) },
      ],
    },
    fermeture_usine: {
      description: () => 'Un constructeur automobile annonce la fermeture de deux usines du Midwest : 6 000 emplois menacés, et autant chez les fournisseurs.',
      choix: [
        { id: 'nationaliser', texte: 'Entrer au capital pour sauver les sites, comme chez General Motors en 2009 (15 Md$)', effets: () => ({ acquisition: 15, chocs: { salaries: 4, entrepreneurs: -3 }, texte: 'Les usines sont sauvées, pour l\'instant. L\'État fédéral devra trouver comment en sortir.' }) },
        { id: 'aides', texte: 'Aides conditionnées au maintien de l\'emploi (5 Md$)', effets: () => ({ depensesExceptionnelles: 5, chocs: { salaries: 2 }, texte: 'Une des deux usines se reconvertit dans les batteries.' }) },
        { id: 'reconversion', texte: 'Accompagner la reconversion des salariés (2 Md$ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'travailEmploi', valeur: 2, duree: 8 }], chocs: { salaries: -3 }, texte: 'La région encaisse le choc.' }) },
      ],
    },
    sommet_otan: {
      description: (e) => `${e.trimestre.annee === 2028 ? 'Sommet de Tirana, le premier organisé en Albanie : faute d\'accord entre alliés, celui de 2027 n\'a pas eu lieu. ' : ''}Les alliés ont promis en 2025 de consacrer 3,5 % de leur PIB à leurs armées d'ici 2035. Ils attendent en retour un engagement américain clair. Votre pays est à ${partDefense(e)} %.`,
      choix: [
        { id: 'engager', texte: 'Confirmer la garantie américaine et la présence des troupes en Europe', effets: () => ({ relations: { ue: 6, royaumeUni: 3, canada: 2, ukraine: 3 }, influence: 2, texte: 'Les alliés sont soulagés, et plusieurs annoncent de nouvelles commandes d\'armes américaines.' }) },
        { id: 'temporiser', texte: 'Lier la protection américaine à l\'effort de chaque allié', effets: () => ({ relations: { ue: -8, royaumeUni: -3, canada: -3, ukraine: -3 }, influence: -2, opinion: { retraites: 1, agriculteurs: 1 }, texte: 'Les Européens accélèrent leur réarmement, et comptent un peu moins sur Washington.' }) },
      ],
    },
    scandale: {
      titre: 'Scandale au cabinet',
      description: () => 'Un membre du cabinet est mis en cause dans une affaire de conflit d\'intérêts révélée par la presse. Une commission du Congrès veut l\'entendre sous serment.',
      choix: [
        { id: 'demission', texte: 'Exiger sa démission immédiate', effets: () => ({ instabilite: 0.03, chocs: { salaries: 1, retraites: 1 }, texte: 'La crise est contenue. Le Sénat devra confirmer un successeur.' }) },
        { id: 'soutien', texte: 'Le maintenir en attendant l\'enquête', effets: () => ({ chocs: { salaries: -3, retraites: -3, jeunes: -3, fonctionnaires: -3 }, texte: 'Les auditions passent en direct à la télévision pendant des semaines.' }) },
      ],
    },
  },

  // ======================================================================
  // ALLEMAGNE
  // ======================================================================
  allemagne: {
    cessez_le_feu: {
      description: (e) => `Un cessez-le-feu permet la reprise progressive du trafic dans le détroit d'Ormuz. Les prix de l'énergie refluent. Faut-il en profiter pour alourdir les taxes sur l'énergie, en plus du prix du CO2 ${e.trimestre.annee < 2028 ? '(entre 55 et 65 € la tonne en 2026 et en 2027)' : 'fixé depuis 2028 par le marché européen'} ?`,
    },
    secheresse: {
      description: () => 'Une canicule prolongée fait chuter les récoltes. Le Rhin est si bas que les péniches naviguent à moitié vides : l\'industrie chimique et les centrales à charbon attendent leurs livraisons, comme en 2018 et en 2022.',
    },
    fermeture_usine: {
      description: () => 'Un équipementier automobile annonce la fermeture de trois usines : 8 000 emplois menacés, surtout en Bade-Wurtemberg et en Basse-Saxe.',
      choix: [
        { id: 'nationaliser', texte: 'Faire entrer la KfW au capital, le temps de trouver un repreneur (3 Md€)', effets: () => ({ acquisition: 3, chocs: { salaries: 4, entrepreneurs: -3 }, coalition: 3, texte: 'Les usines sont sauvées, pour l\'instant.' }) },
        { id: 'aides', texte: 'Aides conditionnées au maintien de l\'emploi (1,5 Md€)', effets: () => ({ depensesExceptionnelles: 1.5, chocs: { salaries: 2 }, texte: 'Une des trois usines se reconvertit dans la défense.' }) },
        { id: 'reconversion', texte: 'Prolonger le chômage partiel et former les salariés (0,6 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'travailEmploi', valeur: 0.6, duree: 8 }], chocs: { salaries: -3 }, coalition: -2, texte: 'La région encaisse le choc.' }) },
      ],
    },
    mouvement_social: {
      description: (e) => `${MOBILISES_DE[e.social.mobilisation.groupe] ?? 'Des collectifs'} appellent à manifester dans tout le pays. La grève politique étant jugée illicite en Allemagne, la pression passe par la rue et par des grèves d'avertissement pendant les négociations salariales.`,
      choix: [
        { id: 'tenir', texte: 'Tenir bon', effets: (e) => ({ chocs: { [e.social.mobilisation.groupe]: -4, entrepreneurs: 1, retraites: 1 }, instabilite: 0.05, coalition: -4, texte: `Le mouvement s'installe dans la durée ; ${nomAllies(e)} ${accordAllies(allies(e), 's\'inquiète', 's\'inquiètent')}.` }) },
        { id: 'concessions', texte: 'Ouvrir des négociations et faire des concessions (3 Md€ par an)', effets: (e) => ({ depensesTemporaires: [{ poste: 'protectionSociale', valeur: 3, duree: 8 }], reduireGrief: { groupe: e.social.mobilisation.groupe, part: 0.4 }, chocs: { [e.social.mobilisation.groupe]: 3 }, texte: 'Les concessions apaisent une partie des manifestants.' }) },
        { id: 'retirer', texte: 'Retirer la réforme contestée', effets: () => ({ retirerReforme: true, credibilite: -0.15, chocs: { entrepreneurs: -3 }, texte: 'Le gouvernement recule. Les marchés y voient un aveu de faiblesse.' }) },
      ],
    },
    blocages_agricoles: {
      titre: 'Les tracteurs devant la porte de Brandebourg',
      description: () => 'Comme en janvier 2024, des cortèges de tracteurs bloquent des accès d\'autoroute et convergent vers Berlin. Les agriculteurs dénoncent le prix du gazole et des engrais, les normes et des prix de vente trop bas.',
      choix: [
        { id: 'aides', texte: 'Débloquer une aide d\'urgence (1,5 Md€)', effets: () => ({ depensesExceptionnelles: 1.5, chocs: { agriculteurs: 8 }, reduireGrief: { groupe: 'agriculteurs', part: 0.5 }, texte: 'Les tracteurs repartent.' }) },
        { id: 'normes', texte: 'Suspendre des normes environnementales', effets: () => ({ chocs: { agriculteurs: 6, jeunes: -3 }, reduireGrief: { groupe: 'agriculteurs', part: 0.4 }, texte: 'Le SPD et les Verts dénoncent un recul.' }) },
        { id: 'fermete', texte: 'Tenir la ligne et laisser les Länder lever les blocages', effets: () => ({ chocs: { agriculteurs: -8, retraites: 1 }, instabilite: 0.04, texte: 'La police relève des Länder : chacun agit à sa manière, et la colère demeure.' }) },
      ],
    },
    greve_transports: {
      // Accord salarial et paix sociale dans les trains jusqu'au 31 mars 2028 : avant cette date, ce sont les transports urbains
      titre: (e) => (e.trimestre.annee < 2028 || (e.trimestre.annee === 2028 && e.trimestre.t === 1) ? 'Grèves dans les bus et les métros' : 'Grève des trains'),
      description: (e) => `${e.trimestre.annee < 2028 || (e.trimestre.annee === 2028 && e.trimestre.t === 1)
        ? 'Des grèves d\'avertissement arrêtent bus, tramways et métros dans tout le pays, pendant la négociation des salaires.'
        : 'Les conducteurs de train arrêtent le travail plusieurs jours de suite, pendant la négociation des salaires.'} Aucune loi n'impose de service minimum, et la Loi fondamentale laisse les salaires aux syndicats et aux employeurs.`,
      choix: [
        { id: 'negocier', texte: 'Aider à conclure l\'accord salarial (0,8 Md€ par an)', effets: () => ({ depensesTemporaires: [{ poste: 'transports', valeur: 0.8, duree: 8 }], chocs: { fonctionnaires: 3, salaries: 2 }, coalition: 2, texte: 'Accord trouvé après deux semaines.' }) },
        { id: 'service_minimum', texte: 'Proposer une médiation, sans s\'en mêler davantage', effets: () => ({ chocPIB: -0.05, chocs: { fonctionnaires: -2, retraites: -1, entrepreneurs: -1 }, texte: 'Un médiateur rapproche les deux camps, après des semaines d\'arrêts de travail.' }) },
      ],
    },
    inondations: {
      description: () => 'Des pluies diluviennes dévastent plusieurs vallées, comme celle de l\'Ahr en juillet 2021. Environ quatre bâtiments d\'habitation sur dix ne sont pas assurés contre ces dégâts.',
      choix: [
        { id: 'reconstruction', texte: 'Créer un fonds de reconstruction avec les Länder (3 Md€)', effets: (e) => attenuerCatastrophe(e, 'inondations', { depensesExceptionnelles: 3, chocs: { retraites: 2, salaries: 2 }, texte: 'L\'État fédéral et les Länder partagent la facture, comme en 2021 (jusqu\'à 30 Md€ prévus).' }) },
        { id: 'assurances', texte: 'Laisser jouer les assurances privées', effets: (e) => attenuerCatastrophe(e, 'inondations', { depensesExceptionnelles: 0.5, chocs: { retraites: -2, salaries: -2 }, texte: 'Les sinistrés non assurés se sentent abandonnés ; le débat sur l\'assurance obligatoire repart.' }) },
      ],
    },
    rachat_strategique: {
      choix: [
        { id: 'bloquer', texte: 'Bloquer le rachat (contrôle des investissements étrangers)', effets: () => ({ souverainete: 3, climatAffaires: -1, relations: { etatsUnis: -3 }, texte: 'Le rachat est interdit. Il faudra trouver des investisseurs nationaux.' }) },
        { id: 'conditions', texte: 'Autoriser sous conditions (emplois, brevets, sites maintenus)', effets: () => ({ souverainete: -1, climatAffaires: 1, texte: 'L\'acquéreur s\'engage pour cinq ans. Le contrôle du respect des engagements sera délicat.' }) },
        { id: 'public', texte: 'Faire entrer la KfW, la banque publique, au capital (1,5 Md€)', effets: () => ({ acquisition: 1.5, souverainete: 4, climatAffaires: -1, texte: 'La pépite reste allemande, l\'État fédéral est actionnaire.' }) },
      ],
    },
    scandale: {
      titre: 'Un ministre fédéral mis en cause',
      description: () => 'Un ministre fédéral est mis en cause dans une affaire de conflit d\'intérêts révélée par la presse. L\'opposition demande une commission d\'enquête au Bundestag.',
    },
  },
};
