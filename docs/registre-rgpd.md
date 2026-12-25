# Registre des traitements de données personnelles

Tenu au titre de l'[article 30 du RGPD](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4#Article30). Il décrit ce que fait réellement le programme ; la page « Confidentialité » du site en est la version publique. À relire à chaque nouvelle fonction qui touche à des données. Dernière mise à jour : 25 décembre 2026.

**Responsable du traitement** : l'éditeur du site, joignable à l'adresse de contact publiée. Son identité figure dans la version privée de ce registre, à conserver hors du dépôt.
**Délégué à la protection des données** : non requis (ni autorité publique, ni suivi à grande échelle, ni données sensibles).

| Traitement | But et base légale | Données | Durée | Où, et qui y accède |
| --- | --- | --- | --- | --- |
| **Sauvegarde en ligne** | continuer sa partie ailleurs ; contrat | partie chiffrée dans le navigateur, empreinte du code, taille, version, dates | 12 mois après la dernière utilisation, ou sur demande immédiate du joueur | Cloudflare D1, Union européenne. Personne ne peut lire le contenu |
| **Statistiques** | connaître la fréquentation ; intérêt légitime, exemption de consentement prévue par la CNIL | nombres par jour : pages, parties, type d'appareil, famille de navigateur, pays, origine. Aucun identifiant, aucune adresse IP | 25 mois | Cloudflare D1, Union européenne ; l'éditeur |
| **Rapports d'erreur** | corriger les pannes ; intérêt légitime | message technique, endroit du programme, page, version, famille de navigateur, nettoyés de tout code ou adresse | 90 jours après la dernière occurrence | Cloudflare D1, Union européenne ; l'éditeur |
| **Sécurité et journaux techniques** | fonctionnement, limitation des abus ; intérêt légitime | adresse IP, heure, page demandée, navigateur | quelques jours, selon l'hébergeur ; les compteurs d'abus durent une minute | Cloudflare (États-Unis possibles, *Data Privacy Framework* et clauses types) |
| **Copies de secours** | ne pas perdre la base ; intérêt légitime | les trois premières lignes de ce tableau, chiffrées une seconde fois | 21 jours | GitHub (États-Unis), sans la clé |
| **Messages reçus** | répondre ; intérêt légitime | adresse et contenu du message | un an au plus après le dernier échange | messagerie Proton (Suisse) ; l'éditeur |
| *Publicité, si elle est activée* | financer le jeu ; consentement | traceurs de Google et de ses partenaires | selon Google, affichée dans la fenêtre de choix | Google, responsable de son côté |
| *Ventes, si elles sont activées* | livrer et rembourser ; contrat, puis obligation comptable | référence du paiement, date, montant, empreinte du code. Aucune donnée de carte | 10 ans pour les pièces comptables | Stripe ; Cloudflare D1 ; l'éditeur |

## Ce qui protège ces données

- Chiffrement en transit partout ; chiffrement de bout en bout des parties sauvegardées ; copies chiffrées (AES-256).
- Collecte réduite : pas de compte, pas d'e-mail demandé, pas d'identifiant de visiteur.
- Tableau de bord fermé par une clé longue, limité en essais, exclu des moteurs de recherche.
- Suppression automatique à l'échéance (`serveur/entretien.mjs`), vérifiée par des tests.
- Politique de sécurité stricte dans les navigateurs, dépendances à jour, secrets hors du dépôt.

## Répondre à une demande

Délai légal : un mois. En pratique :

1. **Accès, rectification, effacement** : sans compte, il n'y a en général rien qui permette de retrouver une personne. Le répondre est une réponse valable.
2. **Une sauvegarde en ligne** : le joueur la supprime lui-même, tout de suite, avec son code. Elle disparaît des copies de secours sous 21 jours.
3. **Un message reçu** : le supprimer de la messagerie, corbeille comprise.

## En cas de fuite

Prévenir la CNIL [sous 72 heures](https://www.cnil.fr/fr/services-en-ligne/notifier-une-violation-de-donnees-personnelles) si des personnes courent un risque. Une fuite de la base seule exposerait des parties illisibles et des totaux par jour : notez-la ici, avec la date, les faits et ce qui a été fait.
