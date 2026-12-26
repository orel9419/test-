# Mettre le site en ligne

Tout est automatique, sauf ce que seul le propriétaire du projet peut faire : créer un compte, donner son identité à l'hébergeur, donner son accord. Ces gestes se font une seule fois, sur le web, sans rien installer. **Rien n'est payant dans cette page.**

## Avant de commencer : rendre le dépôt privé

Tant que le dépôt GitHub est public, une phrase du jeu tapée dans un moteur de recherche peut mener au compte qui l'héberge, donc à vous. Sur GitHub : *Settings → General → Danger Zone → Change repository visibility → Private*. C'est réversible. Autre avantage : GitHub coupe la surveillance automatique d'un dépôt **public** après 60 jours sans activité ([règle](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)), pas celle d'un dépôt privé.

## Étape 1 : le compte de l'hébergeur

1. Créez un compte gratuit sur [dash.cloudflare.com](https://dash.cloudflare.com/sign-up), **avec l'adresse e-mail dédiée au projet**, pas la vôtre. Cliquez sur le lien de confirmation reçu par e-mail : sans lui, l'hébergeur refuse l'envoi du site. Activez la double authentification.
2. Donnez votre identité à l'hébergeur : *Billing → Billing Address → Edit*, avec vos vrais nom, prénoms, adresse et téléphone ([documentation](https://developers.cloudflare.com/billing/get-started/update-billing-info/)). Aucun moyen de paiement n'est nécessaire. Si la rubrique n'est pas accessible, ou s'il y manque un champ (le téléphone, par exemple), écrivez ces informations au support, depuis votre compte.

> **Pourquoi donner son identité à Cloudflare ?** Un particulier qui édite un site sans en tirer d'argent peut rester anonyme aux yeux du public. La loi y met une condition : l'hébergeur, lui, doit savoir qui il est ([article 1-1 de la loi du 21 juin 2004](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049568614)). La page « Mentions légales » affirme que c'est fait : cela doit être vrai. L'hébergeur garde le secret ; la justice peut le lever.

L'adresse gratuite du site n'est pas à choisir : le programme réserve `jeu.chef-de-gouvernement.workers.dev`, ou une variante si elle est prise. Si Cloudflare vous en propose une, prenez un mot neutre : sa suggestion est souvent tirée de votre adresse e-mail.

## Étape 2 : le jeton, qui autorise l'envoi du site

1. Une fois connecté à Cloudflare, ouvrez [ce formulaire déjà rempli](https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22d1%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_routes%22%2C%22type%22%3A%22edit%22%7D%5D&accountId=*&zoneId=all&name=Chef%20de%20gouvernement).
2. Vérifiez qu'il contient ces quatre autorisations, et aucune autre. Si les lignes paraissent vides, rechargez la page ; s'il en manque une, ajoutez-la avec *Add more*.

| Autorisation | Pour quoi faire |
| --- | --- |
| *Account → Account Settings → Read* | reconnaître votre compte |
| *Account → Workers Scripts → Edit* | envoyer le site |
| *Account → D1 → Edit* | tenir la base de données |
| *Zone → Workers Routes → Edit* | brancher un nom de domaine, plus tard |

3. *Continue to summary*, puis *Create Token*. Copiez le jeton : il ne s'affiche qu'une fois.

Si le lien ne marche pas : *My Profile → API Tokens → Create Token*, modèle **Edit Cloudflare Workers**, auquel vous ajoutez l'autorisation **D1 : Edit** ([modèles de Cloudflare](https://developers.cloudflare.com/fundamentals/api/reference/template/)).

Un jeton ne s'écrit **jamais** dans une conversation, un e-mail ou un fichier du projet. En cas de doute, supprimez-le dans Cloudflare et refaites-en un : le site reste en ligne.

## Étape 3 : les deux secrets de l'automatisation

Sur GitHub : *Settings → Secrets and variables → Actions → New repository secret*.

| Nom | Valeur |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | le jeton de l'étape 2 |
| `CLE_ADMIN` | le mot de passe du tableau de bord privé : 24 caractères au moins, inventé pour l'occasion et gardé dans un gestionnaire de mots de passe. Il chiffre aussi les copies de secours |

Si le jeton ouvre plusieurs comptes Cloudflare, ajoutez `CLOUDFLARE_ACCOUNT_ID` : la suite de 32 caractères visible dans l'adresse de la page.

## Étape 4 : ouvrir le site

Sur GitHub : *Actions → Vérifier et mettre en ligne → Run workflow*. Deux réponses sont demandées, une seule fois :

- **l'adresse e-mail du projet**, affichée sur le site ;
- la case **« J'ai renseigné mon identité dans mon compte Cloudflare »** : ne la cochez que si l'étape 1.2 est faite.

Le site est testé, construit, envoyé puis vérifié. Son adresse s'affiche dans Cloudflare, rubrique *Workers & Pages* : le journal de GitHub la masque exprès.

Ensuite, chaque modification acceptée sur la branche principale part toute seule. Si la nouvelle version répond mal, la précédente revient d'elle-même. Tant que cette étape n'a pas été faite, **aucune modification ne peut rendre le site public**.

## Ensuite

- **Tableau de bord** : `/admin/`, avec `CLE_ADMIN`. Le bouton « Essayer une alerte » vérifie le canal choisi.
- **Google** : ajoutez le site dans [Search Console](https://search.google.com/search-console) avec un compte Google réservé au projet, méthode « balise HTML ». Créez le secret GitHub `VERIFICATION_GOOGLE` avec le code reçu, relancez l'étape 4 (champs vides), puis envoyez `sitemap.xml` à Google. Bing et les moteurs compatibles sont prévenus automatiquement à chaque mise à jour (IndexNow).
- **Alertes sur le téléphone** (facultatif) : installez l'application gratuite [ntfy](https://ntfy.sh/), abonnez-vous à un sujet au nom long et imprévisible, et créez le secret `ALERTE_URL` avec `https://ntfy.sh/ce-sujet`. Une adresse de salon Discord ou Slack convient aussi. Sans cela, les alertes arrivent par e-mail, sous forme de tickets GitHub.
- **Argent** : [monetisation.md](monetisation.md). **Coûts** : [couts.md](couts.md). **En cas de souci** : [exploitation.md](exploitation.md).

## Brancher un nom de domaine

1. **Où l'acheter.** Chez [Cloudflare](https://www.cloudflare.com/products/registrar/), à prix coûtant et vos coordonnées masquées dans l'annuaire public quand le registre le permet : le plus simple pour un `.com`. Pour un `.fr`, vérifiez qu'il est proposé ; sinon, prenez un bureau d'enregistrement français. Les coordonnées d'un **particulier** titulaire d'un `.fr` sont masquées par défaut ([Afnic](https://www.afnic.fr/en/domain-names-and-support/everything-there-is-to-know-about-domain-names/find-a-domain-name-or-a-holder-using-whois/)) ; celles d'une société ne le sont pas. Donnez toujours votre vraie identité au vendeur : une fausse fait perdre le nom.
2. **Acheté ailleurs que chez Cloudflare** : ajoutez le domaine dans Cloudflare (*Add a domain*, offre gratuite), puis recopiez chez le vendeur les deux serveurs de noms indiqués.
3. **Le relier** : *Actions → Vérifier et mettre en ligne → Run workflow*, champ « Nom de domaine » : `https://votre-domaine.fr`. Certificat, plan du site et adresses de partage suivent tout seuls.
4. **Une adresse au nom du jeu** (facultatif, gratuit) : dans Cloudflare, *Email Routing* transfère une adresse `contact@…` de votre domaine vers l'adresse e-mail du projet ([documentation](https://developers.cloudflare.com/email-service/get-started/route-emails/)). Pour l'afficher sur le site, relancez *Run workflow* avec cette adresse dans le premier champ.

**Faites-le tôt, si possible avant de faire connaître le jeu.** L'ancienne adresse cesse de répondre, et un navigateur range les parties par adresse : celles des premiers joueurs resteraient à l'ancienne, sauf s'ils les ont exportées ou sauvegardées en ligne.

## Depuis un ordinateur, avec un terminal

`npm run deployer` fait la même chose, avec les réglages donnés en variables (liste dans `site/configuration.mjs`). `npm run deployer -- --essai` s'arrête avant l'envoi.
