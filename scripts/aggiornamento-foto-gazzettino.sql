-- Da incollare nell'SQL Editor di Neon (database del sito) e premere Run.
-- Si può eseguire più volte senza danni.
--
-- Aggiorna la foto di apertura delle pagine 3 e 4 del gazzettino con le
-- nuove illustrazioni (personaggi ringiovaniti):
--   public/images/gazzettino/pag03.jpg  (le due case che si scambiano energia)
--   public/images/gazzettino/pag04.jpg  (la firma in Municipio)
-- Il sito mostra comunque queste foto dal codice (NewspaperPage), quindi
-- questa esecuzione serve ad allinearle anche nella finestra dell'articolo
-- e nel pannello Redazione.

BEGIN;

UPDATE articles
SET image_url = '/images/gazzettino/pag03.jpg'
WHERE title = 'Fotovoltaico: vantaggi concreti, nuovi materiali e guida pratica alla scelta';

UPDATE articles
SET image_url = '/images/gazzettino/pag04.jpg'
WHERE title = 'Come funzionano i soldi in una CER: numeri, guadagni e risparmi reali';

-- Riserva: se i titoli nel database sono diversi, aggiorna il primo
-- articolo di ciascuna pagina (quello in apertura, come lo ordina il sito).
UPDATE articles a
SET image_url = '/images/gazzettino/pag03.jpg'
WHERE a.id = (
  SELECT id FROM articles
  WHERE page_number = 3
  ORDER BY published_at DESC, id DESC
  LIMIT 1
)
AND NOT EXISTS (
  SELECT 1 FROM articles
  WHERE title = 'Fotovoltaico: vantaggi concreti, nuovi materiali e guida pratica alla scelta'
    AND page_number = 3
);

UPDATE articles a
SET image_url = '/images/gazzettino/pag04.jpg'
WHERE a.id = (
  SELECT id FROM articles
  WHERE page_number = 4
  ORDER BY published_at DESC, id DESC
  LIMIT 1
)
AND NOT EXISTS (
  SELECT 1 FROM articles
  WHERE title = 'Come funzionano i soldi in una CER: numeri, guadagni e risparmi reali'
    AND page_number = 4
);

COMMIT;

-- Controllo: la prima riga di ciascuna pagina deve avere la nuova foto.
SELECT page_number, title, image_url
FROM articles
WHERE page_number IN (3, 4)
ORDER BY page_number, published_at DESC, id DESC;
