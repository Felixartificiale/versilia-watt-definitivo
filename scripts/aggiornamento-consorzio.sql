-- Da incollare nell'SQL Editor di Neon (database del sito versiliawatt) e premere Run.
-- Chi siamo e «Nasce la CER»: i balneari sono il Consorzio, come nell'atto costitutivo.
-- Si può eseguire più volte senza danni.
UPDATE pages
SET sections = replace(sections, 'l''Associazione Balneari Lido di Camaiore', 'il Consorzio Riviera Toscana Lido di Camaiore'),
    updated_at = now()
WHERE sections LIKE '%l''Associazione Balneari Lido di Camaiore%';

-- Controllo: deve dire 0.
SELECT count(*) AS pagine_da_correggere FROM pages WHERE sections LIKE '%Balneari%';
