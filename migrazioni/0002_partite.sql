INSERT INTO prodotti (id) VALUES ('camera-oscura');
CREATE TABLE partite (id TEXT PRIMARY KEY, utente TEXT NOT NULL REFERENCES utenti(id) ON DELETE CASCADE, prodotto TEXT NOT NULL REFERENCES prodotti(id), squadra TEXT NOT NULL, codice TEXT NOT NULL UNIQUE, gettone TEXT NOT NULL UNIQUE, creato INTEGER NOT NULL, iniziata INTEGER, finita INTEGER, esito TEXT);
CREATE INDEX partite_utente ON partite(utente, creato);
