-- Base de la plateforme (Cloudflare D1, qui est une base SQLite).
-- Les colonnes courtes sont placées avant le contenu : SQLite peut ainsi les lire
-- sans parcourir les dizaines de kilo-octets de la partie.

-- Sauvegardes en ligne. « contenu » est chiffré dans le navigateur du joueur :
-- le serveur ne reçoit ni le code, ni la clé, et ne peut pas le lire.
CREATE TABLE sauvegardes (
  empreinte     TEXT    NOT NULL UNIQUE,  -- SHA-256 de l'identifiant présenté par le navigateur
  version       INTEGER NOT NULL DEFAULT 1,
  taille        INTEGER NOT NULL,         -- longueur de « contenu »
  cree_le       INTEGER NOT NULL,         -- millisecondes depuis 1970, comme partout ici
  mis_a_jour_le INTEGER NOT NULL,
  utilise_le    INTEGER NOT NULL,         -- sert à supprimer ce qui n'a pas servi depuis un an
  contenu       TEXT    NOT NULL          -- base64
);

-- Statistiques : des additions par jour, sans aucun identifiant.
CREATE TABLE compteurs (
  jour   TEXT    NOT NULL,                -- AAAA-MM-JJ, heure de Paris
  mesure TEXT    NOT NULL,
  detail TEXT    NOT NULL DEFAULT '',
  valeur INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (jour, mesure, detail)
) WITHOUT ROWID;

-- Rapports d'erreur, regroupés : une ligne par erreur différente.
CREATE TABLE erreurs (
  empreinte   TEXT    PRIMARY KEY,
  message     TEXT    NOT NULL,
  pile        TEXT    NOT NULL DEFAULT '',
  contexte    TEXT    NOT NULL DEFAULT '',
  page        TEXT    NOT NULL DEFAULT '',
  version     TEXT    NOT NULL DEFAULT '',
  navigateur  TEXT    NOT NULL DEFAULT '',
  nombre      INTEGER NOT NULL DEFAULT 1,
  premiere_le INTEGER NOT NULL,
  derniere_le INTEGER NOT NULL,
  resolue_le  INTEGER
) WITHOUT ROWID;

-- Versions sans publicité vendues. Le code n'est pas conservé, seulement son empreinte.
CREATE TABLE licences (
  empreinte  TEXT    PRIMARY KEY,         -- SHA-256 du code
  session    TEXT    NOT NULL UNIQUE,     -- référence du paiement chez Stripe
  paiement   TEXT,                        -- pour rapprocher un remboursement
  centimes   INTEGER NOT NULL,
  devise     TEXT    NOT NULL,
  etat       TEXT    NOT NULL CHECK (etat IN ('payee', 'remboursee')),
  cree_le    INTEGER NOT NULL,
  modifie_le INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX licences_par_paiement ON licences (paiement);

-- Revenus relevés automatiquement, par jour et par source.
CREATE TABLE revenus (
  jour       TEXT    NOT NULL,
  source     TEXT    NOT NULL,            -- 'publicite' ou 'premium'
  centimes   INTEGER NOT NULL,
  devise     TEXT    NOT NULL DEFAULT 'EUR',
  affichages INTEGER NOT NULL DEFAULT 0,
  clics      INTEGER NOT NULL DEFAULT 0,
  releve_le  INTEGER NOT NULL,
  PRIMARY KEY (jour, source)
) WITHOUT ROWID;

-- Mémoire de l'entretien automatique : dernier passage, dernière alerte, dernière copie de secours.
CREATE TABLE etat (
  cle        TEXT    PRIMARY KEY,
  valeur     TEXT    NOT NULL,
  modifie_le INTEGER NOT NULL
) WITHOUT ROWID;
