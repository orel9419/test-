# Sécurité

« Chef de gouvernement » calcule tout dans le navigateur du joueur. Un petit serveur facultatif garde les
sauvegardes que l'on choisit de mettre en ligne, additionne des statistiques et reçoit les rapports d'erreur.
Il n'y a ni compte, ni mot de passe de joueur, ni donnée de paiement.

## Signaler une vulnérabilité

Merci de **ne pas** ouvrir de ticket public pour une faille. Écrivez à l'adresse de contact du site (aussi dans
`/.well-known/security.txt`), ou utilisez le signalement privé de GitHub : onglet **Security** du dépôt, puis
**Report a vulnerability**. Décrivez le problème, la manière de le reproduire et son impact. Seule la dernière
version publiée est corrigée.

## Ce qui protège le jeu

- **Politique de sécurité du contenu (CSP)** : seuls les scripts du site s'exécutent (ni script en ligne, ni
  `eval`), aucune ressource ne vient d'un autre site, pas de plugin (`vite.config.js`, `site/gabarit.mjs`). Si la
  publicité est activée, chaque page reçoit une politique à jeton unique, calculée par le serveur
  (`serveur/pages.mjs`).
- **Sauvegardes importées traitées comme non fiables** (`src/ui/securite.js`) : taille (5 Mo) et profondeur
  bornées, clés de pollution de prototype retirées, liens limités à `http` et `https`, structure minimale
  vérifiée, nombres non finis neutralisés. Une partie qui ne peut pas être calculée affiche un message au lieu
  de bloquer le jeu. Les parties venues du serveur passent par les mêmes contrôles.
- **Parties enregistrées (« Mes parties »)** (`src/ui/bibliotheque.js`) : chaque partie relue ou importée (50 Mo
  au plus) est contrôlée de même ; les fiches sont nettoyées champ par champ et une partie illisible est écartée
  sans bloquer les autres. Les noms sont affichés comme du texte, jamais comme du HTML.
- **Liens externes** ouverts avec `rel="noreferrer"` ; politique de référent `strict-origin-when-cross-origin`.
- **Service worker** limité à la même origine, ne met en cache que des réponses valides du site.

## Ce qui protège le serveur

- **Chiffrement de bout en bout des sauvegardes** (`src/plateforme/sauvegardeEnLigne.js`) : le code de seize
  caractères ne quitte jamais l'appareil. Le navigateur en tire un identifiant et une clé AES-GCM ; le serveur ne
  garde qu'une empreinte de l'identifiant et un contenu qu'il ne sait pas lire.
- **Limitation des abus** (`serveur/securite.mjs`) : nombre de requêtes par minute et par adresse, taille des
  envois, volume de nouvelles sauvegardes par jour, plafond d'écritures. Une attaque ne peut ni remplir la base,
  ni épuiser le quota des joueurs.
- **Origine vérifiée** pour toute écriture ; requêtes préparées partout ; réponses d'erreur sans détail interne.
- **Tableau de bord** : clé de 24 caractères au moins comparée en temps constant, six essais par minute, session
  signée de courte durée dans un témoin `HttpOnly`, page exclue des moteurs de recherche.
- **Messages de Stripe** acceptés seulement avec une signature valide et récente.
- **Données effacées à l'échéance** annoncée dans la page Confidentialité (`serveur/entretien.mjs`).

## Ce qui protège la mise en ligne

- Automatisations GitHub sans aucun droit par défaut, actions épinglées sur une empreinte de commit, dépendances
  installées depuis les fichiers de verrouillage, audit avant chaque envoi, secrets absents des demandes de fusion.
- Chaque version est vérifiée en ligne ; si elle répond mal, la précédente revient.
- Copies de secours chiffrées (AES-256-GCM) et relues après chaque copie.
- La construction s'arrête si une page contient une adresse, un nom ou un motif interdit.
- Mises à jour proposées chaque mois, sept jours après leur sortie, le temps qu'une version piégée soit retirée.

## Limites connues

- Qui possède le code d'une sauvegarde peut la lire, la remplacer ou la supprimer : c'est le prix d'une
  sauvegarde sans compte. Le jeu le dit au moment de créer le code.
- La limitation par adresse est approximative : elle est comptée par centre de données de l'hébergeur.
- Le jeu seul (`npm run build`), déposé sur un serveur qui n'envoie pas d'en-têtes HTTP, porte sa politique dans
  une balise `meta`, qui ne couvre pas l'affichage dans un cadre (`frame-ancestors`).
