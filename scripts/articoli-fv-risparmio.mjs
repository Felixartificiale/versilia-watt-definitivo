import pg from "pg";
const { Pool } = pg;

const FV = {
  title: "Fotovoltaico: vantaggi concreti, nuovi materiali e guida pratica alla scelta",
  subtitle:
    "Dai rendimenti del 22-24% delle celle TOPCon alle tegole solari per i centri storici: cosa cambia davvero, e come scegliere l'impianto giusto.",
  category: "Fotovoltaico",
  author: "Redazione Versilia Watt",
  imageUrl: "/images/gazzettino/pag03.jpg",
  pageNumber: 3,
  content: `Negli ultimi anni il settore del fotovoltaico ha vissuto una vera rivoluzione tecnologica. Installare un impianto solare oggi non significa più soltanto fare una scelta ecologica, ma compiere un investimento altamente redditizio, supportato da tecnologie sempre più efficienti e integrate nell'architettura domestica. In questa guida scopriamo i benefici reali, le innovazioni nei materiali e i criteri fondamentali per scegliere l'impianto giusto.

1. I vantaggi concreti: perché conviene oggi

Passare al solare porta benefici tangibili fin dal primo giorno di attivazione:

• Taglio immediato della bolletta: Produrre energia in autonomia riduce drasticamente il prelievo dalla rete elettrica. Abbinando un sistema di accumulo (batterie), è possibile raggiungere un'indipendenza energetica fino al 70-80%.

• Guadagno dall'energia non consumata: L'energia prodotta in eccesso e immessa in rete viene valorizzata economicamente (tramite il Ritiro Dedicato del GSE) oppure può essere condivisa all'interno di una Comunità Energetica Rinnovabile (CER), generando ulteriori incentivi ventennali.

• Aumento del valore dell'immobile: Una casa dotata di impianto fotovoltaico migliora la propria classe energetica, risultando più appetibile sul mercato immobiliare e più facile da vendere o affittare.

• Detrazioni fiscali e incentivi: L'installazione rientra nelle agevolazioni previste per la riqualificazione energetica e la ristrutturazione edilizia, permettendo di recuperare una parte significativa della spesa iniziale in pochi anni.

2. I nuovi materiali e le tecnologie di ultima generazione

La ricerca scientifica ha superato i limiti del silicio tradizionale, introducendo materiali più performanti, flessibili ed esteticamente gradevoli:

• Celle TOPCon e HJT (Eterogiunzione): Sono l'evoluzione del silicio monocristallino. Offrono rendimenti superiori al 22-24%, soffrono meno il caldo estivo (mantenendo alta la produzione anche ad agosto) e catturano meglio la luce diffusa nelle giornate nuvolose.

• Pannelli Bifacciali: Grazie a un doppio strato di vetro trasparente, assorbono la luce solare sia dalla parte superiore sia da quella inferiore (sfruttando il riflesso del tetto o del pavimento), aumentando la resa complessiva fino al 10-15%.

• Perovskite e celle Tandem: Rappresentano la frontiera più avanzata. La perovskite è un materiale leggero, economico e altamente sensibile a diverse lunghezze d'onda della luce. Combinata con il silicio (celle tandem), permette di superare la soglia record del 30% di efficienza.

• Fotovoltaico architettonico (BIPV) e tegole solari: Per chi vive in centri storici o ha vincoli paesaggistici, esistono oggi tegole in terracotta o ardesia con celle integrate invisibili e pannelli colorati che si fondono perfettamente con il tetto.

• Pellicole fotovoltaiche flessibili (OPV): Pannelli ultrasottili e leggerissimi, ideali per superfici curve, pensiline, camper o tetti che non possono sopportare il peso delle strutture tradizionali.

3. Consigli pratici su cosa scegliere

Per evitare errori e massimizzare il ritorno sull'investimento, ecco gli aspetti chiave da valutare prima dell'acquisto:

• Dimensiona l'impianto sui tuoi consumi reali: Non puntare solo alla potenza massima. Analizza le tue bollette dell'ultimo anno (consumo annuo in kWh) e considera eventuali acquisti futuri, come una pompa di calore o un'auto elettrica. Per una famiglia media italiana, una potenza tra 4,5 kW e 6 kW è spesso la scelta più equilibrata.

• Valuta attentamente le batterie di accumulo: Se passi gran parte della giornata fuori casa e consumi elettricità soprattutto la sera, la batteria è indispensabile. Preferisci la tecnologia Litio-Ferro-Fosfato (LFP): è più sicura, non contiene cobalto e garantisce oltre 6.000 cicli di carica (più di 15 anni di vita utile).

• Scegli l'inverter giusto e gli ottimizzatori: L'inverter è il cuore dell'impianto. Se il tuo tetto ha comignoli, alberi o abbaini che creano ombre durante il giorno, chiedi all'installatore di inserire gli ottimizzatori di potenza: evitano che l'ombra su un singolo pannello rallenti la produzione di tutta la stringa.

• Controlla le garanzie (non solo sul prodotto): Verifica che ci siano due garanzie distinte: quella sul prodotto (almeno 12-15 anni contro difetti di fabbricazione) e quella sulla resa lineare (che assicura che dopo 25-30 anni il pannello produca ancora almeno l'85-87% della potenza originale).

• Affidati a installatori certificati: Un ottimo pannello montato male rende poco e può causare infiltrazioni. Richiedi sempre un sopralluogo tecnico (non solo un preventivo online) e verifica che l'azienda gestisca anche le pratiche burocratiche di allaccio con il distributore di rete e il GSE.`,
};

const RISPARMIO = {
  title: "Come funzionano i soldi in una CER: numeri, guadagni e risparmi reali",
  subtitle:
    "Le bollette non cambiano: il movimento economico corre su un binario parallelo, gestito dal GSE, che premia per 20 anni ogni kWh prodotto e consumato nello stesso momento. Ecco i conti, con due esempi concreti.",
  category: "Risparmio",
  author: "Redazione Versilia Watt",
  imageUrl: "/images/gazzettino/pag04.jpg",
  pageNumber: 4,
  content: `Quando si parla di Comunità Energetiche Rinnovabili (CER), la domanda più frequente è sempre la stessa: "In concreto, quanto si guadagna e quanto si risparmia?". A differenza di quanto molti pensano, una CER non modifica le bollette tradizionali: ogni membro continua a pagare il proprio fornitore come ha sempre fatto. Il movimento economico avviene su un binario parallelo, gestito dal GSE (Gestore dei Servizi Energetici), che premia per 20 anni ogni singolo kilowattora (kWh) prodotto e consumato contemporaneamente all'interno della stessa cabina primaria.

Vediamo nel dettaglio come si muove il denaro per i due protagonisti principali della comunità, con esempi pratici basati sulle tariffe medie italiane.

Parte 1: Chi mette a disposizione i pannelli (Il Produttore / Prosumer)

Chi installa un nuovo impianto fotovoltaico e lo mette a disposizione della CER ha tre fonti di guadagno distinte che si sommano tra loro:

1. Risparmio in bolletta (Autoconsumo fisico): L'energia consumata direttamente in casa mentre i pannelli producono non passa dalla rete e non viene pagata in bolletta (valore medio: circa 0,25 € - 0,30 € per kWh risparmiato).

2. Vendita dell'energia alla rete (Ritiro Dedicato): Tutta l'energia prodotta in eccesso e immessa in rete viene pagata dal GSE al prezzo di mercato zonale (valore medio indicativo: circa 0,09 € - 0,11 € per kWh).

3. Incentivo CER sull'energia condivisa: Se l'energia immessa in rete viene consumata nella stessa ora da altri membri della CER, il GSE riconosce un premio extra (tariffa incentivante + valorizzazione arera) che si aggira mediamente tra 0,10 € e 0,13 € per kWh condiviso (a seconda della potenza dell'impianto e della zona geografica). Questo premio entra nelle casse della CER e viene ripartito secondo lo statuto (solitamente il 50-70% va al produttore).

Esempio pratico: Famiglia Rossi con impianto da 6 kW

• Produzione annua dell'impianto: 7.200 kWh.

• Autoconsumo diretto (30%): 2.160 kWh → Risparmio in bolletta: ~580 €/anno (a 0,27 €/kWh).

• Energia immessa in rete (70%): 5.040 kWh → Vendita al GSE: ~504 €/anno (a 0,10 €/kWh).

• Quota condivisa con la CER (ipotizziamo l'80% dell'immesso, pari a 4.032 kWh): L'incentivo totale generato è di circa 480 € (a 0,12 €/kWh). Se lo statuto assegna il 60% al produttore, la famiglia incassa altri ~288 €/anno esentasse.

• Totale beneficio annuo per chi ha i pannelli: ~1.372 € all'anno (a cui si aggiunge la detrazione fiscale IRPEF del 50% sul costo d'acquisto dell'impianto).

Parte 2: Chi preleva energia senza pannelli (Il Consumatore / Consumer)

Chi vive in affitto, in un condominio o non può installare pannelli partecipa come semplice consumatore. Non deve sostenere alcun costo di installazione né cambiare fornitore di luce: il suo unico compito è spostare i consumi (lavatrice, lavastoviglie, forno, ricarica auto) nelle ore centrali della giornata (tra le 10:00 e le 16:00), quando gli impianti della CER stanno producendo al massimo.

Per ogni kWh che il consumatore preleva dalla rete in sincronia con la produzione degli impianti della CER, si attiva l'incentivo statale. Lo statuto della comunità destina solitamente al consumatore una quota compresa tra il 20% e il 40% del premio incassato dal GSE, sotto forma di bonifico annuale o semestrale.

Esempio pratico: Famiglia Bianchi in appartamento

• Consumo elettrico annuo: 3.000 kWh (spesa media in bolletta: circa 850 €/anno).

• Consumo sincronizzato con il sole (50% del totale): 1.500 kWh consumati di giorno mentre gli impianti della CER immettono energia in rete.

• Incentivo generato: 1.500 kWh × 0,12 €/kWh = 180 € totali riconosciuti dal GSE alla comunità.

• Quota riconosciuta al consumatore (ipotizziamo il 35%): La famiglia riceve un bonifico diretto di ~63 €/anno (esentasse).

• Cosa succede se i consumi sono più alti (es. pompa di calore o auto elettrica)? Se il consumo annuo sale a 6.000 kWh e 3.500 kWh vengono concentrati di giorno, il rimborso sale a circa 147 €/anno, riducendo sensibilmente il peso della bolletta senza aver speso un euro per l'impianto.

In sintesi: un circolo virtuoso locale

Il meccanismo economico della CER trasforma un costo (la bolletta) in una risorsa condivisa sul territorio:

• Chi produce ammortizza l'investimento dei pannelli 2 o 3 anni prima rispetto a chi non fa parte di una CER.

• Chi consuma ottiene un "cashback" annuale a costo zero semplicemente cambiando le proprie abitudini orarie.

• La comunità trattiene una piccola percentuale (spesso il 10-15%) per coprire le spese amministrative e finanziare progetti sociali o ambientali nel proprio Comune.`,
};

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
  });

  const inserisci = async (a) => {
    const { rows } = await pool.query("select id from articles where title = $1", [a.title]);
    if (rows.length > 0) {
      await pool.query(
        `update articles set subtitle=$2, content=$3, category=$4, author=$5, image_url=$6, page_number=$7, status='published' where id=$1`,
        [rows[0].id, a.subtitle, a.content, a.category, a.author, a.imageUrl, a.pageNumber]
      );
      return { id: rows[0].id, esito: "aggiornato" };
    }
    const { rows: ins } = await pool.query(
      `insert into articles (title, subtitle, content, category, author, image_url, page_number, is_featured, status, views)
       values ($1,$2,$3,$4,$5,$6,$7,false,'published',0) returning id`,
      [a.title, a.subtitle, a.content, a.category, a.author, a.imageUrl, a.pageNumber]
    );
    return { id: ins[0].id, esito: "inserito" };
  };

  const r1 = await inserisci(FV);
  const r2 = await inserisci(RISPARMIO);
  console.log("Fotovoltaico:", r1, "| parole:", FV.content.split(/\s+/).length);
  console.log("Risparmio:", r2, "| parole:", RISPARMIO.content.split(/\s+/).length);
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
