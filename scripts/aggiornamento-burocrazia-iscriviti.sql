-- Da incollare nell'SQL Editor di Neon (database del sito versiliawatt) e premere Run.
-- Si può eseguire più volte senza danni.
BEGIN;

-- Gazzettino, pagina 2: i balneari sono il Consorzio (nome come nell'atto costitutivo).
UPDATE articles
SET content = replace(content, 'l''Associazione Balneari Lido di Camaiore', 'il Consorzio Riviera Toscana Lido di Camaiore')
WHERE page_number = 2;

-- Gazzettino, pagina 13 (Colophon): iscrizione gratuita, email unica, refuso «Prudici».
UPDATE articles
SET content = replace(replace(replace(content,
  'La quota associativa annuale è stabilita dall''assemblea.', 'L''iscrizione è gratuita.'),
  'Per informazioni generali: info@versiliawatt.it. Per l''adesione: soci@versiliawatt.it. Per la stampa e il gazzettino: redazione@versiliawatt.it.',
  'Per informazioni, adesioni e gazzettino c''è un solo indirizzo: cercamaiore@gmail.com.'),
  'Prudici', 'Produci')
WHERE page_number = 13;

-- Burocrazia: via la frase sui moduli, che ora sta nella pagina Iscriviti.
UPDATE pages SET intro = '', updated_at = now() WHERE slug = 'burocrazia';

-- Partner: nuovo testo «Come diventare partner».
UPDATE pages SET sections = '[{"h": "Come diventare partner", "p": ["Avete un''attività nel settore fotovoltaico, elettrico o edilizio, o vi occupate di manutenzioni? Siamo alla costante ricerca di punti di riferimento per i nostri soci. Collaborate con noi!", "L''idea è semplice: crescere insieme, facendo del bene al territorio. Con un accordo scritto e pubblico potete offrire ai soci un vantaggio concreto — uno sconto, una tariffa dedicata, una condizione riservata — valido per tutta la comunità. Voi portate competenza e mestiere, noi vi accogliamo in una rete di persone che crede nell''energia condivisa.", "Ci farà piacere conoscervi: scriveteci a cercamaiore@gmail.com, raccontateci chi siete e quale vantaggio vi piacerebbe riservare ai soci. Leggeremo ogni proposta con attenzione in consiglio direttivo e vi risponderemo entro trenta giorni. Non chiediamo esclusive: la porta è aperta a tutti. E, per rispetto di chi ci legge, non accettiamo sponsorizzazioni che condizionino i contenuti del gazzettino."]}]', updated_at = now() WHERE slug = 'partner';

COMMIT;

-- Controllo: ogni riga deve dire «true».
SELECT 'pagina ' || page_number AS testo,
       bool_and(content NOT LIKE '%Balneari%' AND content NOT LIKE '%@versiliawatt.it%'
                AND content NOT LIKE '%Prudici%' AND content NOT LIKE '%quota associativa%') AS corretto
FROM articles WHERE page_number IN (2, 13) GROUP BY page_number;
