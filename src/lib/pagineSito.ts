// Contenuti e collegamenti delle pagine del sito. File puro: importabile
// sia dai componenti client (copertina) sia dalle pagine server.

export type SitoLink = { slug: string; label: string };

export const SITE_LINKS: SitoLink[] = [
  { slug: "chi-siamo", label: "Chi siamo" },
  { slug: "fotovoltaico", label: "Fotovoltaico" },
  { slug: "attivita", label: "Attività" },
  { slug: "riunioni", label: "Riunioni" },
  { slug: "burocrazia", label: "Burocrazia" },
  { slug: "partner", label: "Partner" },
  { slug: "contattaci", label: "Contattaci" },
  { slug: "iscriviti", label: "Iscriviti" },
  { slug: "area-riservata", label: "Area riservata" },
];

export type SitoSection = { h: string; p: string[] };
export type SitoFoto = { src: string; alt: string; caption: string };
export type SitoPagina = {
  slug: string;
  label: string;
  title: string;
  kicker: string;
  intro: string;
  sections: SitoSection[];
  bullets?: { title: string; text: string }[];
  closing?: string;
  /** Foto di apertura (grande, in cima all'articolo). */
  hero?: SitoFoto;
  /** Galleria fotografica sotto il testo. */
  gallery?: SitoFoto[];
  /** Illustrazione che chiude la pagina, in basso. Con align:"destra"
   *  sta nello spazio in basso a destra invece che a tutta larghezza. */
  immagineFinale?: { src: string; alt: string; align?: "destra" | "intera" };
  /** Piccola illustrazione nell'angolo in alto a destra della pagina. */
  fotoAngolo?: SitoFoto;
  /** Documenti scaricabili (PDF) presentati come schede. */
  documenti?: { titolo: string; testo: string; etichetta: string; url: string; nota?: string }[];
  /** Caselle riservate ai loghi dei partner con accordo. */
  loghi?: { nome: string; testo: string }[];
  /** Mostra i riquadri dopo le sezioni testuali. */
  bulletsAfterSections?: boolean;
  /** Elenco puntato semplice, es. i soci fondatori. */
  elenco?: { titolo: string; voci: string[] };
  /** Riquadro con le indicazioni operative (es. come aderire). */
  riquadro?: { titolo: string; testo: string; email?: string; emailLabel?: string };
  /** Citazione in evidenza. */
  citazione?: { testo: string; autore: string; ruolo: string };
  /** Documento scaricabile o collegato, con immagine cliccabile. */
  documento?: {
    titolo: string;
    testo: string;
    immagine: string;
    etichetta: string;
    url: string;
    nota?: string;
  };
  /** Nota di fonte, in coda all'articolo. */
  fonte?: { testo: string; etichetta: string; url: string };
};

const NASCITA_CER: SitoPagina = {
  slug: "nasce-la-cer",
  label: "Nasce la CER",
  kicker: "Comune di Camaiore · 7 novembre 2025 · ultimo aggiornamento 13 novembre 2025",
  title: "Nasce ufficialmente la Comunità Energetica Rinnovabile di Camaiore",
  intro:
    "Sottoscritto l'atto dai soci fondatori. Rimangono aperte le adesioni (gratuite) a questo strumento che garantirà ai membri risparmi e vantaggi: già 50 le domande protocollate.",
  sections: [
    {
      h: "L'atto di fondazione",
      p: [
        "È ufficialmente nata la Comunità Energetica Rinnovabile di Camaiore. Negli scorsi giorni, in Municipio, è stato formalmente sottoscritto l'atto di fondazione ufficiale della CER Camaiore: uno strumento che rivoluzionerà la gestione e il consumo dell'energia elettrica sul territorio comunale, con vantaggi per tutti i membri.",
        "I soci fondatori della CER sono il Sindaco, la Pluriservizi Camaiore SpA, la Misericordia di Capezzano Pianore, il Consorzio Riviera Toscana Lido di Camaiore, l'Associazione Albergatori Lido di Camaiore e una rappresentanza di privati cittadini.",
        "Insieme all'atto di fondazione, è stato nominato il Consiglio Direttivo che guiderà le attività della CER Camaiore. Il Presidente sarà Nicola Raffaelli, suo vice Paolo Pardini: due cittadini esperti in materia che sapranno dare un contributo notevole all'iniziativa.",
        "Da adesso, è quindi possibile chiedere il modulo di adesione (che rimane ovviamente gratuita) all'Associazione. L'adesione permetterà fin da subito ai membri (sia cittadini che imprese) di partecipare ai bandi e ai canali di finanziamento attualmente aperti, dedicati appunto ai membri delle CER.",
      ],
    },
    {
      h: "Le dichiarazioni dell'Assessora all'Ambiente",
      p: [
        "«La comunità energetiche sono uno strumento innovativo che sta prendendo sempre più piede in tutta Europa: il Comune di Camaiore vuole investire su questo nuovo metodo che mette insieme sostenibilità, comunità e risparmio, il tutto in maniera totalmente gratuita — commenta l'Assessora all'Ambiente Sara Pescaglini —. Infatti, partecipare e aderire a questa nuova progettualità condivisa non comporta né costi né rischi, né tanto meno impegni vincolanti. Anzi, si possono ricevere solo benefici. Contiamo di ricevere numerose richieste di adesione: per adesso siamo ad oltre 50 ed è già un grande risultato. Ringrazio di cuore il Presidente e il VicePresidente per essersi messi a disposizione della comunità, in modo totalmente gratuito, in questo nuovo percorso per tutti noi».",
      ],
    },
    {
      h: "Per richiedere l'adesione alla CER Camaiore",
      p: [
        "È necessario inviare una mail a cercamaiore@gmail.com, richiedendo la modulistica necessaria.",
      ],
    },
  ],
  hero: {
    src: "/images/cer-camaiore-riunione-1.jpg",
    alt: "La riunione dei soci fondatori della CER Camaiore nella sala del Municipio",
    caption:
      "La sottoscrizione dell'atto di fondazione nella sala del Municipio di Camaiore (foto Comune di Camaiore).",
  },
  riquadro: {
    titolo: "Richiedi la modulistica",
    testo:
      "L'adesione è gratuita e non comporta costi, rischi né impegni vincolanti. Scrivi all'Associazione per ricevere il modulo:",
    email: "cercamaiore@gmail.com",
    emailLabel: "Invia la richiesta",
  },
  gallery: [
    {
      src: "/images/cer-camaiore-riunione-2.jpg",
      alt: "Il Consiglio Direttivo della CER Camaiore con i soci fondatori",
      caption:
        "Il Consiglio Direttivo della CER Camaiore: presidente Nicola Raffaelli, vice Paolo Pardini.",
    },
    {
      src: "/images/cer-camaiore-logo.jpg",
      alt: "Logo della CER Camaiore: Comunità Energetica Rinnovabile",
      caption: "Il marchio della Comunità Energetica Rinnovabile di Camaiore.",
    },
  ],
  fonte: {
    testo:
      "Contenuto ripreso integralmente dal portale del Comune di Camaiore (novità del 7 novembre 2025, ultimo aggiornamento 13 novembre 2025).",
    etichetta: "Leggi il comunicato originale sul sito del Comune",
    url: "https://comune.camaiore.lu.it/novita/nasce-ufficialmente-la-comunita-energetica-rinnovabile-di-camaiore/",
  },
};

const FOTOVOLTAICO: SitoPagina = {
  slug: "fotovoltaico",
  label: "Fotovoltaico",
  kicker: "Guida pratica · a cura della redazione",
  title: "Fotovoltaico: vantaggi concreti, nuovi materiali e guida pratica alla scelta",
  intro:
    "Negli ultimi anni il settore del fotovoltaico ha vissuto una vera rivoluzione tecnologica. Installare un impianto solare oggi non significa più soltanto fare una scelta ecologica, ma compiere un investimento altamente redditizio, supportato da tecnologie sempre più efficienti e integrate nell'architettura domestica. In questa guida scopriamo i benefici reali, le innovazioni nei materiali e i criteri fondamentali per scegliere l'impianto giusto.",
  hero: {
    src: "/images/sito-fotovoltaico-casa.jpg",
    alt: "Casa in pietra con tetto fotovoltaico sulle colline di Camaiore, tra ulivi e vigneti con le Alpi Apuane sullo sfondo",
    caption:
      "Un impianto residenziale su tetto a falde: la configurazione più diffusa nelle nostre zone.",
  },
  sections: [
    {
      h: "1. I vantaggi concreti: perché conviene oggi",
      p: [
        "Passare al solare porta benefici tangibili fin dal primo giorno di attivazione:",
        "Taglio immediato della bolletta: Produrre energia in autonomia riduce drasticamente il prelievo dalla rete elettrica. Abbinando un sistema di accumulo (batterie), è possibile raggiungere un'indipendenza energetica fino al 70-80%.",
        "Guadagno dall'energia non consumata: L'energia prodotta in eccesso e immessa in rete viene valorizzata economicamente (tramite il Ritiro Dedicato del GSE) oppure può essere condivisa all'interno di una Comunità Energetica Rinnovabile (CER), generando ulteriori incentivi ventennali.",
        "Aumento del valore dell'immobile: Una casa dotata di impianto fotovoltaico migliora la propria classe energetica, risultando più appetibile sul mercato immobiliare e più facile da vendere o affittare.",
        "Detrazioni fiscali e incentivi: L'installazione rientra nelle agevolazioni previste per la riqualificazione energetica e la ristrutturazione edilizia, permettendo di recuperare una parte significativa della spesa iniziale in pochi anni.",
      ],
    },
    {
      h: "2. I nuovi materiali e le tecnologie di ultima generazione",
      p: [
        "La ricerca scientifica ha superato i limiti del silicio tradizionale, introducendo materiali più performanti, flessibili ed esteticamente gradevoli:",
        "Celle TOPCon e HJT (Eterogiunzione): Sono l'evoluzione del silicio monocristallino. Offrono rendimenti superiori al 22-24%, soffrono meno il caldo estivo (mantenendo alta la produzione anche ad agosto) e catturano meglio la luce diffusa nelle giornate nuvolose.",
        "Pannelli Bifacciali: Grazie a un doppio strato di vetro trasparente, assorbono la luce solare sia dalla parte superiore sia da quella inferiore (sfruttando il riflesso del tetto o del pavimento), aumentando la resa complessiva fino al 10-15%.",
        "Perovskite e celle Tandem: Rappresentano la frontiera più avanzata. La perovskite è un materiale leggero, economico e altamente sensibile a diverse lunghezze d'onda della luce. Combinata con il silicio (celle tandem), permette di superare la soglia record del 30% di efficienza.",
        "Fotovoltaico architettonico (BIPV) e tegole solari: Per chi vive in centri storici o ha vincoli paesaggistici, esistono oggi tegole in terracotta o ardesia con celle integrate invisibili e pannelli colorati che si fondono perfettamente con il tetto.",
        "Pellicole fotovoltaiche flessibili (OPV): Pannelli ultrasottili e leggerissimi, ideali per superfici curve, pensiline, camper o tetti che non possono sopportare il peso delle strutture tradizionali.",
      ],
    },
    {
      h: "3. Consigli pratici su cosa scegliere",
      p: [
        "Per evitare errori e massimizzare il ritorno sull'investimento, ecco gli aspetti chiave da valutare prima dell'acquisto:",
        "Dimensiona l'impianto sui tuoi consumi reali: Non puntare solo alla potenza massima. Analizza le tue bollette dell'ultimo anno (consumo annuo in kWh) e considera eventuali acquisti futuri, come una pompa di calore o un'auto elettrica. Per una famiglia media italiana, una potenza tra 4,5 kW e 6 kW è spesso la scelta più equilibrata.",
        "Valuta attentamente le batterie di accumulo: Se passi gran parte della giornata fuori casa e consumi elettricità soprattutto la sera, la batteria è indispensabile. Preferisci la tecnologia Litio-Ferro-Fosfato (LFP): è più sicura, non contiene cobalto e garantisce oltre 6.000 cicli di carica (più di 15 anni di vita utile).",
        "Scegli l'inverter giusto e gli ottimizzatori: L'inverter è il cuore dell'impianto. Se il tuo tetto ha comignoli, alberi o abbaini che creano ombre durante il giorno, chiedi all'installatore di inserire gli ottimizzatori di potenza: evitano che l'ombra su un singolo pannello rallenti la produzione di tutta la stringa.",
        "Controlla le garanzie (non solo sul prodotto): Verifica che ci siano due garanzie distinte: quella sul prodotto (almeno 12-15 anni contro difetti di fabbricazione) e quella sulla resa lineare (che assicura che dopo 25-30 anni il pannello produca ancora almeno l'85-87% della potenza originale).",
        "Affidati a installatori certificati: Un ottimo pannello montato male rende poco e può causare infiltrazioni. Richiedi sempre un sopralluogo tecnico (non solo un preventivo online) e verifica che l'azienda gestisca anche le pratiche burocratiche di allaccio con il distributore di rete e il GSE.",
      ],
    },
  ],
  gallery: [
    {
      src: "/images/sito-fotovoltaico-pensilina.jpg",
      alt: "Pensilina fotovoltaica per la ricarica di due auto elettriche davanti a una casa con le Apuane sullo sfondo",
      caption:
        "La pensilina fotovoltaica: copre l'auto, la ricarica e produce energia condivisa.",
    },
    {
      src: "/images/sito-fotovoltaico-tetti.jpg",
      alt: "Fila di case con tetti fotovoltaici in terracotta",
      caption:
        "Tetti che producono: la mappatura dal basso degli impianti del territorio.",
    },
  ],
};

export const SITO_PAGES: SitoPagina[] = [
  NASCITA_CER,
  FOTOVOLTAICO,
  {
    slug: "chi-siamo",
    label: "Chi siamo",
    kicker: "La comunità",
    title: "Siamo la Comunità Energetica Rinnovabile di Camaiore",
    intro:
      "Un gruppo di persone con la voglia di produrre e condividere la propria energia rinnovabile. Siamo un'associazione senza scopo di lucro e ci rivolgiamo a chi produce energia sul territorio e a chi la consuma.",
    sections: [
      {
        h: "Da dove nasce CER Camaiore",
        p: [
          "La nascita della nostra associazione si inserisce nel percorso tracciato dalla legislazione italiana ed europea sulle Comunità Energetiche Rinnovabili (CER), consolidato con l'entrata in vigore del Decreto CACER (Decreto del Ministero dell'Ambiente e della Sicurezza Energetica n. 414/2023) e delle relative regole operative del GSE.",
          "Questa cornice normativa riconosce e premia chi sceglie di fare squadra sull'energia, introducendo:",
          "• Tariffe incentivanti sull'energia condivisa: l'energia elettrica prodotta da impianti a fonti rinnovabili e consumata virtualmente dagli altri membri della comunità all'interno della stessa cabina primaria dà diritto a un incentivo economico erogato dal GSE per 20 anni.",
          "• Rimborsi e valorizzazione dell'autoconsumo: oltre all'incentivo statale, viene riconosciuto un contributo per la valorizzazione dell'energia autoconsumata, legato ai risparmi sui costi di rete.",
          "• Sostegno agli investimenti: la normativa e le misure collegate (come i fondi PNRR estesi ai comuni fino a 50.000 abitanti) agevolano la realizzazione di nuovi impianti rinnovabili sul territorio.",
        ],
      },
      {
        h: "Cosa ci muove",
        p: [
          "CER Camaiore è un'associazione senza scopo di lucro. Non inseguiamo il profitto, ma un obiettivo molto più concreto: aiutare famiglie, imprese ed enti del territorio a risparmiare e a sfruttare al meglio le risorse locali.",
          "Siamo convinti che la transizione energetica non si costruisca con gli slogan o con gli annunci, ma con il lavoro quotidiano fatto di conti trasparenti, progetti reali e assemblee aperte, dove ogni socio può partecipare e decidere.",
        ],
      },
      {
        h: "Come siamo organizzati",
        p: [
          "CER Camaiore non è un'iniziativa calata dall'alto, ma il risultato di un percorso partecipato nato proprio nel cuore della nostra città. A dare vita all'associazione, sottoscrivendo l'atto costitutivo in Municipio nel novembre 2025, è stata una rete rappresentativa del tessuto sociale ed economico camaiorese:",
          "• Il Comune di Camaiore e Pluriservizi Camaiore SpA",
          "• Realtà del terzo settore e dell'associazionismo locale, come la Misericordia di Capezzano Pianore",
          "• Il mondo produttivo e turistico, con il Consorzio Riviera Toscana Lido di Camaiore e l'Associazione Albergatori Lido di Camaiore",
          "• Tutti i cittadini del territorio comunale che riusciamo a coinvolgere",
        ],
      },
    ],
    closing: "",
  },
  {
    slug: "attivita",
    label: "Attività",
    kicker: "Cosa facciamo",
    title: "Le attività della comunità, mese per mese",
    intro:
      "Sportello, mappatura dei tetti, progetti nelle scuole, accordi con le imprese e con il Comune. Ecco cosa facciamo concretamente, senza gergo burocratico.",
    bullets: [
      {
        title: "Sportello energia",
        text: "Martedì e giovedì 15–18 in municipio, sabato 9–12 in piazza. Analisi della bolletta, verifica dei requisiti, simulazione del beneficio atteso.",
      },
      {
        title: "Mappatura dei tetti",
        text: "Censimento dal basso degli impianti del territorio con immagini satellitari e verifiche sul campo. La mappa è pubblica e aggiornata ogni mese.",
      },
      {
        title: "Scuole e famiglie",
        text: "Laboratori sui consumi in tre istituti, concorso di idee e una scheda da compilare a casa insieme ai genitori.",
      },
      {
        title: "Imprese e alberghi",
        text: "Accordi per spostare i consumi flessibili nelle ore centrali della giornata e aumentare così l'energia condivisa.",
      },
      {
        title: "Assemblee e serate informative",
        text: "Incontri nelle frazioni (Lido, Capezzano, Montemagno) con tecnici e soci. Le domande raccolte diventano articoli del gazzettino.",
      },
      {
        title: "La nascita della CER",
        text: "Atto di fondazione, soci fondatori e Consiglio Direttivo: il comunicato del Comune di Camaiore del 7 novembre 2025.",
      },
      {
        title: "Il gazzettino",
        text: "Versilia Watt, il bollettino che stai sfogliando: dati, articoli e rendiconto pubblicati ogni mese.",
      },
    ],
    sections: [
      {
        h: "I prossimi passi",
        p: [
          "Entro l'anno vogliamo completare l'adesione delle prime trenta utenze e attivare gli impianti sui due edifici comunali individuati dal bando.",
          "Ogni attività ha un referente e una scheda pubblica con tempi, costi e risultati. Se qualcosa non funziona, lo scriviamo sul gazzettino.",
        ],
      },
    ],
    closing: "Hai un'idea o una competenza da mettere a disposizione? Scrivici: cercamaiore@gmail.com.",
    immagineFinale: {
      src: "/images/sito-attivita-piazza.jpg",
      alt: "Assemblea della CER Camaiore in piazza: un relatore al leggio, i cittadini che applaudono e lo sportello informativo",
      align: "destra",
    },
  },
  {
    slug: "riunioni",
    label: "Riunioni",
    kicker: "Agenda",
    title: "Riunioni, assemblee e incontri pubblici",
    intro:
      "Per partecipare basta essere iscritti all'associazione: l'iscrizione è gratuita e non prevede alcun costo annuale.",
    hero: {
      src: "/images/sito-riunioni-tavolo.jpg",
      alt: "Incontro pubblico della CER Camaiore intorno a un tavolo in piazza, con i cittadini seduti ad ascoltare e lo sportello informativo sullo sfondo",
      caption:
        "Incontri e riunioni in piazza: le domande dei soci diventano i temi del gazzettino.",
    },
    sections: [],
  },
  {
    slug: "burocrazia",
    label: "Burocrazia",
    kicker: "Documenti",
    title: "Burocrazia",
    intro: "",
    bulletsAfterSections: true,
    documenti: [
      {
        titolo: "Regolamento CER Camaiore",
        testo: "Il regolamento della comunità energetica.",
        etichetta: "Apri il PDF · 3 pagine",
        url: "/documenti/regolamento-cer-camaiore.pdf",
      },
      {
        titolo: "Statuto",
        testo: "I 21 articoli che regolano l'organizzazione dell'associazione.",
        etichetta: "Apri il PDF · 10 pagine",
        url: "/documenti/statuto-associazione-cer-camaiore.pdf",
      },
      {
        titolo: "Atto costitutivo",
        testo: "La carta costitutiva dell'associazione.",
        etichetta: "Apri il PDF · 4 pagine",
        // Nonostante il nome, questo file contiene l'atto costitutivo: lo statuto è quello qui sopra.
        url: "/documenti/statuto-cer-camaiore.pdf",
      },
    ],
    immagineFinale: {
      src: "/images/sito-burocrazia-documenti.jpg",
      alt: "Una volontaria consegna un modulo a un giovane socio al tavolo dello sportello; sui fascicoli legati con fiocco, dalla finestra i tetti fotovoltaici",
    },
    sections: [
      {
        h: "Le parole da conoscere",
        p: [
          "POD: il codice che identifica il punto di prelievo della tua utenza. GSE: il Gestore dei Servizi Energetici, che calcola e riconosce gli incentivi. Cabina primaria: la cabina di trasformazione alla quale devono fare riferimento impianti e utenze della comunità.",
          "Non serve cambiare fornitore né installare contatori aggiuntivi: i dati di misura arrivano già dai contatori esistenti.",
        ],
      },
    ],
    bullets: [
      {
        title: "Modulo di adesione",
        text: "Compila e firma la richiesta di adesione con i tuoi dati, il codice POD e le informazioni dell'utenza.",
      },
      {
        title: "Regolamento",
        text: "Spiega come funziona la comunità, come vengono riconosciuti gli incentivi e quali sono i diritti dei soci.",
      },
      {
        title: "Requisiti dell'impianto",
        text: "Verifichiamo che impianto e utenza rientrino nella stessa cabina primaria e nelle condizioni previste dalla normativa.",
      },
      {
        title: "Tempi",
        text: "Dalla domanda all'attivazione i tempi dipendono dalle verifiche e dalle pratiche con il GSE: ti accompagniamo in ogni passaggio.",
      },
    ],
    closing: "Hai domande, dubbi o problemi con i moduli? Contattaci pure a cercamaiore@gmail.com.",
  },
  {
    slug: "iscriviti",
    label: "Iscriviti",
    kicker: "Diventa socio",
    title: "Iscriviti",
    intro:
      "Qui trovi i due documenti necessari per diventare socio. I documenti andranno scaricati, compilati, firmati e rimandati per mail all'indirizzo cercamaiore@gmail.com.",
    documenti: [
      {
        titolo: "Modulo di adesione",
        testo: "Il modulo da compilare e firmare.",
        etichetta: "Apri il PDF · 2 pagine",
        url: "/documenti/richiesta-adesione.pdf",
      },
      {
        titolo: "Informativa sul trattamento dei dati",
        testo: "Da leggere e firmare insieme alla domanda.",
        etichetta: "Apri il PDF · 2 pagine",
        url: "/documenti/trattamento-dati.pdf",
      },
    ],
    sections: [],
    immagineFinale: {
      src: "/images/sito-iscriviti-famiglie.jpg",
      alt: "Famiglie e giovani cittadini allo sportello della CER Camaiore in piazza: i volontari consegnano i moduli di adesione",
    },
  },
  {
    slug: "partner",
    label: "Partner",
    kicker: "Rete",
    title: "I partner della comunità",
    intro:
      "Nessuna comunità energetica cresce da sola. Collaboriamo con istituzioni, scuole, imprese e associazioni del territorio, con accordi scritti e pubblici.",
    fotoAngolo: {
      src: "/images/sito-partner-tecnici.jpg",
      alt: "Due tecnici partner della CER Camaiore con strumenti di lavoro e progetti, tra case con tetti fotovoltaici e il borgo sullo sfondo",
      caption: "I professionisti della comunità, sul territorio.",
    },
    bullets: [
      {
        title: "Comune di Camaiore",
        text: "Adesione formale alla comunità, messa a disposizione dei tetti pubblici e clausola sociale sugli incentivi per contrastare la povertà energetica.",
      },
      {
        title: "Scuole del territorio",
        text: "Tre istituti coinvolti nei laboratori sui consumi e nel concorso di idee. Le opere saranno esposte in municipio.",
      },
      {
        title: "Imprese e alberghi",
        text: "Accordi per la gestione dei carichi nelle ore centrali della giornata e per l'installazione su coperture commerciali.",
      },
      {
        title: "Pro Loco e associazioni",
        text: "Le frazioni collinari, a partire da Montemagno, con il progetto pilota sui tetti e sulla scuola.",
      },
      {
        title: "Professionisti",
        text: "Installatori iscritti agli albi, consulenti fiscali e tecnici volontari che affiancano lo sportello senza commissioni.",
      },
      {
        title: "Reti nazionali",
        text: "Partecipiamo ai tavoli delle comunità energetiche toscane per confrontare modelli di governance e regolamenti.",
      },
    ],
    loghi: [
      { nome: "Il tuo logo qui", testo: "Spazio riservato alle ditte che stipulano un accordo con noi." },
      { nome: "Il tuo logo qui", testo: "Spazio riservato alle ditte che stipulano un accordo con noi." },
      { nome: "Il tuo logo qui", testo: "Spazio riservato alle ditte che stipulano un accordo con noi." },
      { nome: "Il tuo logo qui", testo: "Spazio riservato alle ditte che stipulano un accordo con noi." },
      { nome: "Il tuo logo qui", testo: "Spazio riservato alle ditte che stipulano un accordo con noi." },
      { nome: "Il tuo logo qui", testo: "Spazio riservato alle ditte che stipulano un accordo con noi." },
    ],
    sections: [
      {
        h: "Come diventare partner",
        p: [
          "Avete un'attività nel settore fotovoltaico, elettrico o edilizio, o vi occupate di manutenzioni? Siamo alla costante ricerca di punti di riferimento per i nostri soci. Collaborate con noi!",
          "L'idea è semplice: crescere insieme, facendo del bene al territorio. Con un accordo scritto e pubblico potete offrire ai soci un vantaggio concreto — uno sconto, una tariffa dedicata, una condizione riservata — valido per tutta la comunità. Voi portate competenza e mestiere, noi vi accogliamo in una rete di persone che crede nell'energia condivisa.",
          "Ci farà piacere conoscervi: scriveteci a cercamaiore@gmail.com, raccontateci chi siete e quale vantaggio vi piacerebbe riservare ai soci. Leggeremo ogni proposta con attenzione in consiglio direttivo e vi risponderemo entro trenta giorni. Non chiediamo esclusive: la porta è aperta a tutti. E, per rispetto di chi ci legge, non accettiamo sponsorizzazioni che condizionino i contenuti del gazzettino.",
        ],
      },
    ],
    closing: "Proposte a cercamaiore@gmail.com.",
  },
  {
    slug: "contattaci",
    label: "Contattaci",
    kicker: "Contatti",
    title: "Scrivici: siamo qui per aiutarti",
    intro:
      "Che tu voglia entrare nella CER Camaiore, verificare la tua cabina primaria o proporre un'idea per il gazzettino Versilia Watt, il nostro unico canale ufficiale è la mail.",
    hero: {
      src: "/images/sito-contattaci-email.jpg",
      alt: "Una volontaria scrive una mail dalla terrazza fiorita e un giovane collega le risponde dalla finestra, con il paese e i tetti fotovoltaici sullo sfondo",
      caption: "Scrivici senza impegno: ti rispondiamo personalmente passo dopo passo.",
    },
    bullets: [
      {
        title: "Email ufficiale",
        text: "cercamaiore@gmail.com — la casella unica per informazioni, adesioni, verifica cabina primaria, articoli del gazzettino e proposte di partnership.",
      },
      {
        title: "Verifica cabina primaria",
        text: "Non sai se rientri nell'area della nostra CER? Inviaci il tuo indirizzo o una foto della prima pagina della bolletta (con il codice POD): verifichiamo gratuitamente per te.",
      },
      {
        title: "Richiesta di adesione",
        text: "L'adesione è gratuita e aperta a cittadini, imprese ed enti del territorio. Scrivici per ricevere la modulistica e le istruzioni semplici per compilare la domanda.",
      },
      {
        title: "Redazione e collaborazioni",
        text: "Hai una storia, una domanda tecnica o vuoi diventare partner della comunità? Mandaci due righe: leggiamo e rispondiamo a tutti.",
      },
    ],
    sections: [
      {
        h: "Ti seguiamo passo passo",
        p: [
          "Dalla prima domanda alla compilazione dei moduli, dalla lettura della bolletta alla verifica dei requisiti: puoi contare su di noi in ogni fase.",
          "Se incontri un dubbio o hai bisogno di chiarimenti, inviaci una mail a cercamaiore@gmail.com. Ti aiutiamo a capire cosa fare, senza tecnicismi e senza lasciarti solo davanti alla burocrazia.",
        ],
      },
    ],
    closing: "Unico recapito ufficiale: cercamaiore@gmail.com",
  },
];

export function getSitoPage(slug: string): SitoPagina | undefined {
  return SITO_PAGES.find((p) => p.slug === slug);
}
