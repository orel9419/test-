# Gagner de l'argent avec le jeu

Tout le code est prêt : emplacements, consentement, pause entre les parties, version sans publicité, relevé des revenus. Tout est **verrouillé** : la construction du site refuse d'activer la publicité ou la vente tant que les mentions légales n'identifient pas un éditeur professionnel. Ce document explique pourquoi, et comment ouvrir le verrou.

## Le choix à faire d'abord : anonymat ou recettes

Un particulier peut rester anonyme sur son site **tant qu'il n'en fait pas une activité professionnelle**. Dès qu'un site rapporte de l'argent, la loi exige d'afficher qui l'édite ([article 1-1 de la loi du 21 juin 2004](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049568614) ; sanction : un an d'emprisonnement et 75 000 € d'amende). Google interdit aussi de cacher son identité ([règle](https://support.google.com/publisherpolicies/answer/11185754?hl=en)). Aucun montage honnête n'y échappe : l'anonymat complet et la publicité ne vont pas ensemble. Voici les trois voies possibles.

| Voie | Ce que le public voit | Recettes | Pour qui |
| --- | --- | --- | --- |
| **A. Gratuit, sans publicité** | « un particulier, à titre non professionnel » et l'e-mail du projet | aucune | le lancement |
| **B. Petite entreprise** | la marque partout ; votre nom et une adresse de domiciliation **dans la seule page Mentions légales** | publicité et Premium | quand l'audience est là |
| **C. Éditeur tiers** (portail de jeux) | le nom de l'éditeur, votre pseudonyme | une part, versée par l'éditeur | si votre nom ne doit apparaître nulle part |

La voie A a une limite à connaître : un tribunal a déjà jugé professionnel un blog politique très actif, sans que le débat porte sur la publicité ([tribunal de Caen, 9 avril 2018](https://www.legalis.net/actualite/defaut-didentification-de-lediteur-pas-danonymat-pour-un-blog-politique/)). Rester neutre et ne rien vendre réduit ce risque, sans le supprimer. Ce document n'est pas une consultation : avant la voie B ou C, une heure avec un avocat ou un expert-comptable est bien employée.

## Quand cela vaut-il la peine ?

La voie B a un coût fixe : une domiciliation, [15 à 25 € HT par mois](https://www.legalstart.fr/fiches-pratiques/domiciliation-auto-entrepreneur/), réservée aux activités commerciales ou artisanales. S'y ajoutent les cotisations d'une micro-entreprise, proportionnelles aux recettes : [21,2 % ou 25,6 %](https://www.autoentrepreneur.urssaf.fr/portail/accueil/sinformer-sur-le-statut/lessentiel-du-statut.html) selon l'activité déclarée en 2026.

Combien rapporte la publicité ? Nous n'avons trouvé **aucun chiffre fiable pour un jeu de navigateur en France**. Le tableau suppose donc 0,50 à 3 € pour 1 000 pages vues, trois pages par visite, 30 € TTC de domiciliation et 25,6 % de cotisations : des hypothèses prudentes, à remplacer par vos chiffres.

| Visites par jour | Pages par mois | Recettes par mois | Ce qu'il en reste |
| --- | --- | --- | --- |
| 100 | 9 000 | 5 à 27 € | perte de 10 à 27 € |
| 500 | 45 000 | 23 à 135 € | de − 13 à + 70 € |
| 2 000 | 180 000 | 90 à 540 € | 37 à 370 € |
| 10 000 | 900 000 | 450 à 2 700 € | 300 à 1 970 € |

**À retenir :** sous quelques centaines de visites par jour, la publicité coûte plus qu'elle ne rapporte, et elle fait fuir. D'où l'ordre conseillé : voie A maintenant, mesurer, puis voie B quand le tableau de bord montre 500 visites par jour pendant un mois. Remplacez alors ces hypothèses par vos vrais chiffres.

## Voie B, étape 1 : le statut

1. Déclarez l'activité sur le [guichet unique](https://procedures.inpi.fr/), avec l'adresse de domiciliation. Demandez aussi que vos données ne soient pas diffusées dans l'[annuaire des entreprises](https://www.insee.fr/fr/information/7456564).
2. Créez le secret GitHub `EDITEUR_JSON`, avec **vos vraies informations** :

```json
{"statut":"entreprise-individuelle","nom":"Prénom Nom","adresse":"adresse de domiciliation","telephone":"+33 …","siren":"…","registre":"RNE","tva":"franchise"}
```

Pour une société : `"statut":"societe"`, avec `denomination`, `forme`, `capital` et `directeurPublication`, qui est obligatoirement le représentant légal. La construction vérifie que rien ne manque et que le SIREN est plausible.

## Voie B, étape 2 : AdSense

1. **Il faut votre propre nom de domaine.** Google accepte un domaine, pas une adresse prêtée par un hébergeur, sauf plateformes reconnues ([règle](https://support.google.com/adsense/answer/12170421?hl=en)). Voir [mise-en-ligne.md](mise-en-ligne.md), « Brancher un nom de domaine ».
2. Créez le compte sur [google.com/adsense](https://www.google.com/adsense/), avec un compte Google réservé au projet et votre vraie identité de paiement. Dans *Compte → Paramètres*, choisissez **« Confidentiel »** pour les informations du vendeur : sinon, Google publie votre nom dans son fichier `sellers.json` ([explication](https://support.google.com/adsense/answer/9889911?hl=en)).
3. Ajoutez le site. Google l'examine : ses pages de contenu (guides, réformes, candidats) sont là aussi pour cela.
4. **Consentement.** *Confidentialité et messages → Réglementations européennes → Créer un message* ([aide](https://support.google.com/adsense/answer/10960768?hl=en)). Activez le bouton **« Ne pas consentir »** : en France, refuser doit être aussi simple qu'accepter. Adresse à donner : `https://votre-domaine.fr/confidentialite/`.
5. Créez un bloc d'annonces par emplacement et notez son numéro (10 chiffres).
6. Créez le secret GitHub `PUBLICITE_JSON`, puis lancez une mise en ligne :

```json
{"client":"ca-pub-…","essai":true,"emplacements":{"accueil-haut":"…","accueil-bas":"…","article-milieu":"…","article-fin":"…","jeu-accueil":"…","jeu-fin":"…"}}
```

`"essai":true` affiche des annonces factices : regardez, puis retirez cette ligne. Un emplacement absent reste vide. Le fichier `ads.txt`, la page Cookies et la politique de confidentialité se mettent à jour tout seuls.

**Ne cliquez jamais sur vos propres annonces**, et ne demandez à personne de le faire : c'est la première cause de fermeture d'un compte.

**Versements :** Google vérifie l'adresse par un courrier dès 10 $ de gains, puis paie à partir de [70 €](https://support.google.com/adsense/answer/1709871?hl=fr).

### Où sont les annonces, et où elles ne seront jamais

Six emplacements (`src/plateforme/emplacements.js`) : deux sur l'accueil du site, deux dans les articles, un sur l'accueil du jeu, un tout en bas du bilan final. **Aucune pendant la partie** : Google l'interdit dans l'interface d'un jeu, et à moins de 150 pixels d'une commande. C'est aussi ce qui garde le jeu agréable.

### Une annonce entre deux parties

C'est un programme à part, sur candidature : [H5 Games Ads](https://developers.google.com/ad-placement/docs/signup). Une fois accepté, ajoutez `"pauseEntreParties":true` à `PUBLICITE_JSON`. L'annonce ne peut apparaître qu'au lancement d'une nouvelle partie, jamais plus d'une fois toutes les trois minutes, et le jeu démarre normalement si elle ne vient pas.

## Voie B, étape 3 : la version sans publicité

Un achat unique retire les annonces ; aucune fonction du jeu n'est réservée aux acheteurs. À n'ouvrir qu'après la publicité : sans annonces, elle n'a rien à vendre.

| Solution | Commission | Ce qu'elle prend en charge | Verdict |
| --- | --- | --- | --- |
| [Stripe Managed Payments](https://stripe.com/managed-payments/pricing) | 3,5 % en plus des frais de paiement | vend à votre place : TVA de chaque pays, factures, litiges | **Retenu**, le code est écrit pour Stripe |
| [Paddle](https://www.paddle.com/pricing) | 5 % + 0,50 $ | la même chose | Repli |
| [Stripe seul](https://stripe.com/en-fr/pricing) | 1,5 % + 0,25 € par carte européenne courante | le paiement seulement | TVA européenne à votre charge |
| Abonnement | | | Écarté : trop d'obligations pour ce que le jeu apporte |

Marche à suivre :

1. Ouvrez un compte Stripe au nom de l'entreprise, activez *Managed Payments*, créez un produit et un **lien de paiement** (quelques euros, paiement unique). Page de retour : `https://votre-domaine.fr/premium/merci/?session={CHECKOUT_SESSION_ID}`.
2. Créez un *webhook* vers `https://votre-domaine.fr/api/premium/stripe`, avec les événements `checkout.session.completed`, `checkout.session.async_payment_succeeded` et `charge.refunded`.
3. Secrets GitHub : `STRIPE_SECRET_WEBHOOK` (`whsec_…`), `CLE_PREMIUM` (24 caractères au moins, à ne **jamais** changer : les codes vendus en dépendent), et `PREMIUM_JSON` :

```json
{"prix":"3,99 €","lienPaiement":"https://buy.stripe.com/…","vendeur":"…","mediateur":{"nom":"…","url":"https://…"}}
```

4. **Médiateur de la consommation** : tout vendeur à des particuliers doit en désigner un et l'afficher, sous peine d'une amende pouvant atteindre 3 000 € ([obligation](https://www.economie.gouv.fr/mediation-conso/vous-etes-un-professionnel/vos-principales-obligations-0)). L'adhésion est souvent payante : demandez le prix avant de signer. Si Stripe est le vendeur légal, vérifiez dans ses conditions qui porte cette obligation.
5. **Encadré de garantie légale** : la loi impose de recopier un texte mot pour mot. Copiez l'[annexe à l'article D. 211-4 du code de la consommation](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000045981322/) dans `site/contenu/encadre-garantie.html`. La construction refuse d'ouvrir la vente sans ce fichier, plutôt que d'en publier une version approximative.

L'acheteur reçoit un code valable sur tous ses appareils ; un remboursement le désactive. Les conditions de vente, le droit de rétractation de quatorze jours et la page de remise du code sont déjà écrits.

## Suivre les revenus

Le tableau de bord additionne publicité et ventes, jour par jour, et les compare à la période précédente. Les ventes arrivent toutes seules. Pour la publicité, Google demande une autorisation, à donner une fois :

1. Sur [console.cloud.google.com](https://console.cloud.google.com/), avec le compte Google du projet : créez un projet, activez **AdSense Management API**.
2. *Écran de consentement OAuth* : type externe, puis passez l'application **en production**. En mode « test », l'autorisation expire [au bout de sept jours](https://developers.google.com/identity/protocols/oauth2). Un avertissement « application non validée » s'affichera au moment d'accepter : c'est votre propre application, vous pouvez continuer.
3. *Identifiants → ID client OAuth → Application Web*, avec l'adresse de redirection `https://developers.google.com/oauthplayground`.
4. Ouvrez [OAuth Playground](https://developers.google.com/oauthplayground/), roue dentée → *Use your own OAuth credentials*, puis demandez l'accès en lecture seule `https://www.googleapis.com/auth/adsense.readonly`. Échangez le code contre un *refresh token*.
5. Quatre secrets GitHub : `ADSENSE_CLIENT_ID`, `ADSENSE_CLIENT_SECRET`, `ADSENSE_REFRESH_TOKEN`, et `ADSENSE_COMPTE` (`accounts/pub-…`).

Si l'autorisation expire un jour, une alerte le dit ; refaites les points 4 et 5.

## Voie C : un éditeur tiers

Les portails de jeux publient le jeu sous leur nom et partagent les recettes. Le contrat dit qui est l'éditeur, quelle part vous revient et si le pseudonyme est admis. Deux précautions : la plupart demandent de retirer la publicité et les liens du jeu, et certains exigent l'exclusivité. Votre identité reste connue du portail, et les recettes restent à déclarer.
