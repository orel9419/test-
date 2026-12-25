# Coûts et hébergement

**Au lancement : 0 € par mois.** La première dépense utile est un nom de domaine, environ 1 € par mois. Rien n'est souscrit sans l'accord du propriétaire. Prix relevés en décembre 2026.

## Pourquoi Cloudflare

Le jeu calcule tout dans le navigateur du joueur. Le serveur ne sert qu'à envoyer des fichiers, garder les sauvegardes demandées et additionner des statistiques. Ce qui décide, c'est donc le prix du **trafic** le jour où le jeu plaît.

| Hébergeur | Offre gratuite | Site qui rapporte de l'argent | Verdict |
| --- | --- | --- | --- |
| **Cloudflare Workers + D1** | fichiers sans limite, 100 000 appels au serveur par jour, base de 500 Mo ([Workers](https://developers.cloudflare.com/workers/platform/pricing/), [D1](https://developers.cloudflare.com/d1/platform/limits/)) | admis | **Retenu** : le trafic du jeu n'est jamais facturé, la base est dans l'Union européenne, la protection contre les attaques est comprise |
| Vercel | réservée aux projets personnels | [offre payante obligatoire](https://vercel.com/docs/limits/fair-use-guidelines), AdSense est cité en exemple | Écarté |
| Netlify | [environ 15 Go](https://netlify.com/pricing) de trafic par mois | admis | Écarté : épuisée vers 10 000 premières visites |
| GitHub Pages | [100 Go](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) de trafic par mois | [pas prévu](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features) pour une activité commerciale | Écarté : pas de serveur, et l'adresse porte le nom du compte |
| Serveur loué (OVHcloud, Hetzner…) | aucune, quelques euros par mois | admis | Écarté : mises à jour, sauvegardes et sécurité à votre charge |

Une première visite pèse environ 1,5 Mo, copie hors connexion comprise ; les suivantes presque rien.

## Ce que cela coûte selon le succès

| Visites par mois | Hébergement | Domaine | Total |
| --- | --- | --- | --- |
| jusqu'à environ 400 000 | 0 € | 1 € | **1 €** |
| jusqu'à environ 1,5 million | [5 $](https://developers.cloudflare.com/workers/platform/pricing/) | 1 € | **6 €** |
| 5 millions | 5 $ + environ 7 $ d'appels supplémentaires | 1 € | **12 €** |

Hypothèse : six appels au serveur par visite (statistiques, sauvegarde en ligne), répartis à peu près également sur le mois. Un jour de pointe peut dépasser l'offre gratuite : le jeu **continue alors de fonctionner**, seules les statistiques et les sauvegardes en ligne s'arrêtent jusqu'au lendemain.

**Exception : avec la publicité**, le serveur prépare aussi chaque page, pour des raisons de sécurité. La dépasser rendrait le site indisponible. Règle simple : passer à l'offre à 5 $ dès **5 000 visites par jour** si les annonces sont actives.

## Les autres services

| Service | Coût | Remarque |
| --- | --- | --- |
| GitHub (code, tests, mise en ligne, surveillance, copies) | 0 € | [12 $ de calcul par mois compris](https://docs.github.com/en/billing/reference/product-usage-included) pour un dépôt privé ; la surveillance horaire en utilise environ 5. Sans moyen de paiement enregistré, rien n'est facturé : au-delà, les automatismes s'arrêtent jusqu'au mois suivant |
| Adresse e-mail dédiée | 0 € | offre gratuite de Proton |
| Search Console, Bing Webmaster, alertes ntfy | 0 € | |
| AdSense | 0 € | Google garde environ un tiers des recettes |
| Paiement Premium | 0 € fixe | commission sur chaque vente ([monetisation.md](monetisation.md)) |
| Nom de domaine | 8 à 15 € par an | comparez le prix du **renouvellement**, pas celui de la première année : il peut quadrupler |
| Dépôt de marque, facultatif | [190 €, plus 40 € par classe supplémentaire](https://www.inpi.fr/realiser-demarches/propriete-intellectuelle/deposant-et-cout-dune-marque) | le nom du déposant est publié : à éviter tant qu'un particulier veut rester anonyme |

## Quand payer, et quand ne pas payer

- **Pas maintenant.** Aucun abonnement n'apporte quoi que ce soit avant quelques milliers de visites par jour.
- **Premier achat conseillé** : le nom de domaine, avant de faire connaître le site. Google l'exige aussi pour la publicité.
- **Offre à 5 $** : quand une alerte annonce une base bientôt pleine, ou des plafonds atteints plusieurs jours de suite ([exploitation.md](exploitation.md), « Quand le jeu grandit »).
