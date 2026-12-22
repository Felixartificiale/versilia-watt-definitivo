-- Aggiornamento articoli del gazzettino Versilia Watt (CER Camaiore)
-- Rimuove tutti gli articoli esistenti TRANNE le pagine 12 e 13
-- Inserisce i 7 nuovi articoli con le rispettive immagini in /images/

BEGIN;

DELETE FROM articles WHERE page_number NOT IN (12, 13);

INSERT INTO articles (title, subtitle, content, category, author, image_url, page_number, is_featured, status) VALUES
(
  'Nasce ufficialmente la Comunità Energetica Rinnovabile di Camaiore',
  'Sottoscritto l''atto dai soci fondatori. Rimangono aperte le adesioni gratuite: già 50 le domande protocollate.',
  E'È ufficialmente nata la Comunità Energetica Rinnovabile di Camaiore. Negli scorsi giorni, in Municipio, è stato formalmente sottoscritto l''atto di fondazione ufficiale della CER Camaiore: uno strumento che rivoluzionerà la gestione e il consumo dell''energia elettrica sul territorio comunale, con vantaggi per tutti i membri.\n\nI soci fondatori della CER sono il Sindaco, la Pluriservizi Camaiore SpA, la Misericordia di Capezzano Pianore, l''Associazione Balneari Lido di Camaiore, l''Associazione Albergatori Lido di Camaiore e una rappresentanza di privati cittadini.\n\nInsieme all''atto di fondazione, è stato nominato il Consiglio Direttivo che guiderà le attività della CER Camaiore. Il Presidente sarà Nicola Raffaelli, suo vice Paolo Pardini: due cittadini esperti in materia che sapranno dare un contributo notevole all''iniziativa.\n\nDa adesso è quindi possibile chiedere il modulo di adesione (che rimane ovviamente gratuita) all''Associazione. L''adesione permetterà fin da subito ai membri (sia cittadini che imprese) di partecipare ai bandi e ai canali di finanziamento attualmente aperti, dedicati appunto ai membri delle CER.\n\nPer richiedere l''adesione alla CER Camaiore è necessario inviare una mail a cercamaiore@gmail.com, richiedendo la modulistica necessaria.',
  'La CER',
  'Redazione Versilia Watt',
  '',
  2,
  true,
  'published'
),
(
  'Che cos''è una comunità energetica rinnovabile',
  'Una definizione semplice, senza gergo, con un esempio concreto e i numeri di un condominio di Camaiore.',
  E'Una comunità energetica rinnovabile è un''associazione tra cittadini, imprese ed enti locali che producono, consumano e condividono energia rinnovabile prodotta sul proprio territorio.\n\nIl punto di partenza è sempre un impianto. Può essere sul tetto di una casa, di una bottega, di una scuola o di un capannone. Il punto di arrivo è un gruppo di utenze che consumano quella produzione nel momento stesso in cui viene generata.\n\nL''esempio che usiamo spesso è quello di un condominio di sei unità immobiliari a Capezzano Pianore: sul tetto c''è un impianto da 12 chilowatt, di giorno gli abitanti sono al lavoro e consumano poco, a mezzogiorno la lavanderia e la bottega al piano terra consumano molto. Quell''energia non deve percorrere chilometri: viene condivisa localmente e il GSE riconosce alla comunità un incentivo su ogni chilowattora condiviso.\n\nLa parte più interessante non è però il conto economico: è che i soci cominciano a guardare i propri consumi in modo diverso. Spostare l''uso della lavatrice a mezzogiorno cambia il risultato della comunità. È così che nasce una consapevolezza energetica collettiva.',
  'La CER',
  'Redazione Versilia Watt',
  '',
  2,
  false,
  'published'
),
(
  'La Comunità Energetica spiegata semplice',
  'Come funziona la condivisione dell''energia nel quartiere: l''esempio dei vicini Marco e Maria.',
  E'Quando si sente parlare di "Comunità Energetica Rinnovabile", viene subito da pensare a qualcosa di complicato, fatto di cavi, centraline e moduli da compilare. In realtà, l''idea alla base è semplicissima ed è molto simile a una vecchia abitudine di quartiere: condividere quello che avanza invece di sprecarlo.\n\nPrendiamo il signor Marco, che abita nella villetta accanto e ha installato i pannelli solari. Di giorno, quando c''è il sole, i suoi pannelli producono molta elettricità. Marco, però, è spesso fuori casa o non riesce a consumare tutta quell''energia da solo. Con la Comunità Energetica non deve toccare nessun interruttore, non deve cambiare contatore e non deve fare manutenzione extra: l''energia che avanza viene messa a disposizione dei suoi vicini.\n\nOra immaginiamo la signora Maria, che abita al terzo piano di un condominio lì vicino. Non ha un tetto tutto suo e non deve fare lavori in casa: continua a ricevere la sua solita bolletta dal suo solito fornitore. Semplicemente, se fa partire la lavatrice o la lavastoviglie di giorno — proprio mentre i pannelli di Marco producono — il sistema registra che sta usando l''energia pulita del quartiere.\n\nDOVE STA IL GUADAGNO?\nOgni volta che l''energia prodotta dai pannelli di Marco viene consumata nello stesso momento da Maria (o da altri vicini della comunità), si crea la cosiddetta "energia condivisa". Su tutta questa energia condivisa il GSE riconosce un incentivo economico direttamente alla Comunità Energetica, che poi lo redistribuisce tra i suoi membri.\n\n• Chi ha i pannelli guadagna un extra dall''energia che prima quasi regalava alla rete, senza alzare un dito.\n• Chi non ha i pannelli riceve un rimborso periodico spostando qualche faccenda domestica nelle ore di sole, senza spendere un euro per entrare.\n• Il quartiere respira aria più pulita, perché si consuma energia prodotta a chilometro zero.',
  'Guida',
  'Redazione Versilia Watt',
  '/images/cer-spiegata-semplice.jpg',
  3,
  false,
  'published'
),
(
  'L''accordo CNEL-ENEA',
  'A Villa Lubin siglato il protocollo d''intesa per unire competenze scientifiche e dialogo territoriale a sostegno delle CER.',
  E'Il 1° luglio 2026, durante il convegno "Energia condivisa: una nuova infrastruttura sociale" svoltosi a Villa Lubin a Roma, Renato Brunetta (presidente del CNEL) e Francesca Mariotti (presidente dell''ENEA) hanno firmato un protocollo d''intesa sulle Comunità Energetiche Rinnovabili (CER) con lo scopo di unire le conoscenze e semplificare l''accesso al servizio.\n\nSe immaginiamo il mondo dell''energia come un grande torneo di calcio, fino a ieri avevamo la Federazione (Stato), il Campo (GSE) e le Squadre (CER). Da quel giorno ai giocatori si è unito anche lo staff tecnico a bordo campo: l''intesa unisce due competenze diverse ma complementari.\n\n• L''ENEA fa da allenatore tecnico: mette a disposizione scienza, tecnologia e i dati del suo Osservatorio CER per spiegare come produrre energia pulita in modo efficiente e senza sprechi.\n• Il CNEL fa da mediatore dello spogliatoio: forte del suo ruolo di dialogo tra lavoratori, imprese e istituzioni, aiuta le persone a mettersi d''accordo e facilita la collaborazione nei territori.\n\nI QUATTRO PILASTRI DELL''ACCORDO\n1. Supporto ai territori: mettere in rete i gruppi di lavoro di CNEL ed ENEA per offrire una guida chiara a chi avvia o fa crescere una CER.\n2. Economia circolare e riciclo: collegare lo sviluppo delle rinnovabili al corretto recupero dei RAEE.\n3. Cultura della sostenibilità: iniziative di informazione per famiglie e imprese sul risparmio energetico.\n4. Qualità dei servizi: inserire le competenze ambientali ENEA nella Relazione annuale del CNEL ai servizi pubblici italiani.\n\nAnche senza introdurre nuovi bonus economici, questo patto è una buona notizia: istituzioni che smettono di lavorare a compartimenti stagni e iniziano a fare gioco di squadra per rendere la condivisione dell''energia più semplice e vicina alle persone.',
  'Attualità',
  'Redazione Versilia Watt',
  '/images/accordo-cnel-enea.webp',
  4,
  false,
  'published'
),
(
  'Energia condivisa nel mondo: come funzionano le Comunità Energetiche in Europa e in America',
  'Cooperative storiche nel Nord Europa, raggio di 2 km in Spagna e Francia, abbonamento solare negli Stati Uniti.',
  E'Quando si parla di Comunità Energetiche Rinnovabili, viene naturale chiedersi se sia solo un''iniziativa italiana o se anche altrove i cittadini si stiano organizzando per produrre e condividere elettricità. La risposta è che l''energia condivisa è una realtà ormai affermata in gran parte del mondo occidentale.\n\nIN EUROPA: DALLE COOPERATIVE AGLI SCONTI IN BOLLETTA\n• Germania e Danimarca (i pionieri): in Germania si contano migliaia di cooperative energetiche in cui i cittadini mettono insieme i risparmi per finanziare pale eoliche o grandi impianti solari, diventandone comproprietari e dividendosi i ricavi. In Danimarca chi costruisce nuovi parchi eolici deve offrire per legge una quota di proprietà ai residenti.\n• Spagna e Francia (il limite dei 2 chilometri): a differenza dell''Italia — dove conta l''area della cabina primaria — in Spagna e nelle città francesi impianto e consumatori devono trovarsi entro un raggio di 2 km (fino a 20 km nelle zone rurali francesi). L''energia condivisa viene scontata direttamente in bolletta.\n\nNEGLI STATI UNITI: IL "COMMUNITY SOLAR"\nOltreoceano si è diffuso il Community Solar (solare comunitario), attivo in oltre 40 Stati: funziona quasi come un abbonamento. L''energia prodotta dalla propria quota diventa un credito che riduce la bolletta mensile, garantendo alle famiglie un risparmio medio tra il 5% e il 20%.\n\nIl modello italiano ha il grande vantaggio di non obbligare nessuno a comprare quote di impianti o a cambiare fornitore, premiando semplicemente chi collabora sul territorio.',
  'Mondo',
  'Redazione Versilia Watt',
  '/images/energia-condivisa-mondo.jpg',
  5,
  false,
  'published'
),
(
  'Chi si può associare alla CER Camaiore? Tutto dipende dalla "Cabina Primaria"',
  'La nostra area è la cella AC001E00594: copre gran parte di Camaiore e sconfina nella fascia costiera di Pietrasanta.',
  E'Una delle prime domande di chi vuole entrare nella nostra Comunità Energetica è: "Abito in questa frazione, posso partecipare?". Per rispondere bisogna partire da una regola fissata dalla legge italiana: una CER non segue i confini dei Comuni, ma quelli della rete elettrica. Possono condividere energia solo i cittadini, le imprese e gli enti collegati alla stessa Cabina Primaria.\n\nLA NOSTRA AREA: CELLA AC001E00594\nLa CER Camaiore fa riferimento alla cabina primaria identificata dal codice AC001E00594 (area evidenziata in verde nella mappa):\n• Tutto (o quasi) il territorio di Camaiore: dalle frazioni collinari al centro storico, scendendo verso Capezzano Pianore e Lido di Camaiore.\n• Un benvenuto speciale ai vicini di Pietrasanta: la nostra cabina primaria sconfina a nord abbracciando parte del Comune di Pietrasanta (in particolare la fascia costiera verso Marina di Pietrasanta e zone limitrofe). Chi vive o ha un''attività lì può associarsi alla CER Camaiore a tutti gli effetti.\n\nAI CONFINI CON VIAREGGIO E PIETRASANTA CENTRO\nAppena fuori dal bordo verde iniziano altre celle: a sud Viareggio e Massarosa (AC001E00706), a nord Pietrasanta centro, Forte dei Marmi, Seravezza e Stazzema (AC001E00598).\n\nCOME AVERE LA CERTEZZA AL 100%?\n1. Puoi controllare direttamente sulla mappa interattiva ufficiale del GSE inserendo il tuo indirizzo esatto.\n2. Oppure contattaci inviandoci indirizzo o foto della prima pagina della bolletta (dove compare il codice POD) e faremo noi la verifica gratuita.',
  'Territorio',
  'Redazione Versilia Watt',
  '/images/cabina-primaria-camaiore.jpg',
  6,
  false,
  'published'
),
(
  'Penna e calcolatrice: facciamo i conti in tasca a Marco e Maria',
  'Simulazione di una giornata tipo con la regola 60/40: come si dividono i 180 euro annui generati dallo scambio.',
  E'Abbiamo conosciuto Marco (con i pannelli sul tetto) e Maria (al terzo piano senza impianti). Ma quanto ci guadagnano davvero? Prendiamo penna e calcolatrice e simuliamo una giornata tipo applicando la nostra regola di ripartizione: 60% dell''incentivo a chi produce e 40% a chi consuma.\n\nI NUMERI DELLA GIORNATA TIPO\n• Casa di Marco (produttore): i suoi pannelli producono 8 kWh. Ne usa subito 4 kWh in casa e gli altri 4 kWh vanno in rete.\n• Casa di Maria (consumatrice): consuma 8 kWh in totale, di cui 4 kWh di sera (fuori conteggio) e 4 kWh a metà giornata mentre il sole produce.\n\nQUANTO VALE L''ENERGIA CONDIVISA?\nL''energia condivisa della giornata è pari a 4 kWh. Su questi, il GSE riconosce alla CER circa 12,4 centesimi per kWh (tra tariffa incentivante per il Centro Italia e rimborso ARERA).\n• In 1 giorno: 4 kWh × 0,124 € = 0,50 €\n• In 1 anno (ipotizzando giornate medie così): circa 180,00 € di incentivo puro.\n\nCOME SI DIVIDONO I 180 €? (REGOLA 60 / 40)\n• A Marco (60%): circa 0,30 € al giorno → 108,00 € annui di premio CER (oltre al risparmio in bolletta e alla vendita dei 4 kWh immessi in rete).\n• A Maria (40%): circa 0,20 € al giorno → 72,00 € annui di rimborso sul conto corrente, senza aver speso un centesimo in pannelli.\n\nE se invece di Maria da sola ci sono 4 condomini che accendono la lavatrice insieme? Marco prende sempre il suo 60%, mentre il 40% viene diviso in proporzione tra le 4 famiglie (18 € a testa nell''esempio piccolo).',
  'Numeri',
  'Redazione Versilia Watt',
  '/images/conti-marco-maria.jpg',
  7,
  false,
  'published'
);

COMMIT;
