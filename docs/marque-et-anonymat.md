# La marque, et ce que le public peut savoir de vous

## Le nom

Recherches faites en décembre 2026 sur le web. **Deux vérifications restent à faire au moment de choisir** : la disponibilité du nom de domaine, et la [base des marques de l'INPI](https://www.inpi.fr/ressources/propriete-intellectuelle/rechercher-une-marque-base-marques), gratuite, qui n'étaient pas accessibles depuis l'environnement de développement.

| Nom | Pour | Contre | Homonymes trouvés |
| --- | --- | --- | --- |
| **Chef de gouvernement** (actuel) | dit tout de suite ce qu'est le jeu ; ce que l'on tape dans Google ; e-mail, visuels et textes déjà prêts | descriptif, donc difficile à protéger comme marque | aucun jeu de ce nom |
| **Majorité relative** | mémorable, ironique, très français ; distinctif, donc protégeable | parle surtout de la France, alors que l'on joue aussi l'Allemagne et les États-Unis | aucun jeu ; expression courante de la vie politique |
| **Gouverner 2050** | l'action et l'horizon ; court | un peu sérieux | aucun |
| **Le Grand Arbitrage** | l'idée centrale : choisir, c'est renoncer | « arbitrage » évoque aussi le sport et la finance | aucun |
| Cap 2050 | court | « cap » et « 2050 » sont partout dans les plans climat publics | expression très employée |
| République en jeu | joli double sens | rappelle le nom d'un ancien parti, ce qui nuit à la neutralité | « La République, c'est toi ! », jeu sur itch.io |

À écarter : tout ce qui contient « Élysée », « Président » ou « Simulator » (plusieurs jeux existants), « Matignon » ou les symboles officiels, qui laisseraient croire à un site de l'État.

**Conseil :** lancer sous **Chef de gouvernement**. Le nom fait partie du référencement, et rien n'interdit d'ajouter plus tard une marque plus distinctive ; dans ce cas, *Majorité relative* est la plus forte.

Changer de nom tient en trois fichiers : `src/identite.js` (nom, accroche, description, couleurs), `index.html` et `public/manifest.webmanifest`. Un test vérifie qu'ils disent la même chose. Le jeu, les pages, l'adresse gratuite et les images de score suivent ; reste à redessiner l'image de partage (`public/apercu-partage.jpg`), où le nom est écrit.

## L'identité visuelle

Déjà en place : une icône (`public/icones/`), une couleur (`#1f5aa6`), une police de titre, une image de partage, une page [Presse](../site/contenu/presse.html) avec captures et règles de citation. Le ton : « nous », jamais un prénom ; des faits sourcés ; aucune préférence politique.

## Ce que le public voit, ce qui reste privé

| Où | Visible de tous | Ce qui protège |
| --- | --- | --- |
| Site | l'e-mail du projet ; « un particulier, à titre non professionnel » | aucune autre information n'existe dans les pages ; la construction bloque les motifs interdits |
| Code source | tout, **y compris le nom du compte GitHub**, tant que le dépôt est public | rendre le dépôt privé |
| Adresse gratuite | `jeu.chef-de-gouvernement.workers.dev` | le programme choisit un mot tiré du nom du jeu, pas de votre e-mail |
| Nom de domaine | le bureau d'enregistrement et des dates | données masquées par défaut pour un particulier en `.fr`, et par le service gratuit de Cloudflare pour la plupart des autres |
| E-mails envoyés | l'adresse du projet et le **nom d'expéditeur** | dans Proton, mettez le nom du jeu comme nom affiché |
| Tableau de bord | rien : une page de connexion non référencée | clé longue, six essais par minute |
| Fichiers d'image | ce que contiennent leurs métadonnées | un test vérifie qu'elles sont vides |

## Les gestes qui trahissent

La technique protège bien ; les habitudes, moins.

- Partager le lien depuis un compte personnel, surtout le premier jour.
- Réutiliser un pseudonyme ou une photo déjà liés à vous.
- Acheter le domaine ou créer un compte avec son e-mail personnel.
- Répondre à un joueur avec sa signature habituelle.
- Montrer son écran avec ses favoris, son nom de session ou son lieu de travail.
- Dire à quelqu'un, pour lui faire plaisir, que « c'est vous ».

## Ce que l'anonymat n'est pas

- **Vous n'êtes pas anonyme pour l'hébergeur ni pour la justice**, et c'est normal : la loi le demande.
- **La mention doit être vraie.** Écrire un faux nom de directeur de la publication a déjà valu une [condamnation pénale](https://www.legalis.net/actualite/condamnation-penale-pour-fausses-mentions-liees-au-directeur-de-la-publication/). Le site n'en écrit aucun.
- **Le RGPD demande aussi qui est responsable** des données collectées. Le site répond par l'e-mail du projet et par une collecte réduite au minimum. C'est la réponse la plus honnête possible pour un éditeur anonyme, pas une garantie absolue.
- **L'argent change la règle** : voir [monetisation.md](monetisation.md).
