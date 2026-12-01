const coloriGrafici = {
    disservizi: '#0d6efd',
    incidenza: '#dc3545',
    completati: '#198754',
    nonPrevisti: '#ffc107',
    causali: '#6f42c1',
    heatmap: [
        '#313695',
        '#4575b4',
        '#74add1',
        '#abd9e9',
        '#e0f3f8',
        '#ffffbf',
        '#fee090',
        '#fdae61',
        '#f46d43',
        '#d73027'
    ]
};



// per il datarange 
$(function () {
    $('#daterange').daterangepicker({
        opens: 'left',
        maxSpan: {
            days: 548
        },
        showISOWeekNumbers: true,
        locale: {
            format: 'DD/MM/YYYY',
            separator: ' - ',
            applyLabel: 'Applica',
            cancelLabel: 'Annulla',
            fromLabel: 'Da',
            toLabel: 'A',
            customRangeLabel: 'Personalizzato',
            weekLabel: 'S',
            daysOfWeek: [ 'Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa', 'Do'],
            monthNames: [
                'Gennaio', 'Febbraio', 'Marzo', 'Aprile',
                'Maggio', 'Giugno', 'Luglio', 'Agosto',
                'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
            ],
            firstDay: 1
        }
    });
});






function popolaSelect(id, valori, testoDefault) {

    const select = document.getElementById(id);

    if (!select) return;

    // Mantiene la prima opzione
    select.replaceChildren(
        new Option(testoDefault, '')
    );

    valori.forEach(valore => {

        select.add(
            new Option(valore, valore)
        );

    });

}










function etichettaMese(anno, mese) {
    const nomiMesi = [
        'Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu',
        'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'
    ];

    return `${nomiMesi[Number(mese) - 1]} ${anno}`;
}








// con questa funzione recuperiamo i filtri selezionati dall'utente per inserirli nel file Excel esportato
function recuperaFiltriExport(filtri) {

    if (!filtri) {
        return [];
    }

    const valori = {
        data_da: 'Data iniziale',
        data_a: 'Data finale',
        comune: 'Comune',
        zona: 'Zona',
        ut: 'UT'
    };

    const risultati = [];

    // Filtri a selezione
    Object.entries(valori).forEach(([chiave, etichetta]) => {

        const valore = filtriDashboard[chiave];

        risultati.push({
            Indicatore: etichetta,
            Valore: valore || 'Tutti'
        });

    });

    // Checkbox
    const checkbox = {
        solo_arera: 'Solo ARERA',
        escludi_non_previsti: 'Escludi non previsti',
        escludi_causali_non_previste: 'Escludi causali non previste'
    };

    Object.entries(checkbox).forEach(([chiave, etichetta]) => {

        risultati.push({
            Indicatore: etichetta,
            Valore: filtriDashboard[chiave] === 'true' ? 'Sì' : 'No'
        });

    });

    return risultati;
}





function esportaGrafico(id, nomeFile) {
    const chart = echarts.getInstanceByDom(
        document.getElementById(id)
    );

    if (!chart) {
        return;
    }

    const immagine = chart.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: '#ffffff'
    });

    const link = document.createElement('a');
    link.href = immagine;
    link.download = nomeFile + '.png';
    link.click();
}





async function aggiornaDashboard(tipo) {

    const form = document.getElementById('frm_filtri');

    const params = new URLSearchParams(new FormData(form));

    const periodo = $('#daterange').val().split(' - ');

    const [giornoDa, meseDa, annoDa] = periodo[0].split('/');
    const [giornoA, meseA, annoA] = periodo[1].split('/');

    params.set('data_da', `${annoDa}-${meseDa}-${giornoDa}`);
    params.set('data_a', `${annoA}-${meseA}-${giornoA}`);

    // Checkbox
    params.set(
        'solo_arera',
        document.getElementById('solo_arera').checked
    );

    params.set(
        'escludi_non_previsti',
        document.getElementById('escludi_non_previsti').checked
    );

    params.set(
        'escludi_causali_non_previste',
        document.getElementById('escludi_causali_non_previste').checked
    );

    if (!params.get('data_da') || !params.get('data_a')) {
        alert('Seleziona entrambe le date.');
        return;
    }

    const btn = document.getElementById('btn_aggiorna');

    btn.disabled = true;

    try {
        let response;

        if (tipo === 'R'){
            response = await fetch(
                './ajax/statistiche_cons_raccolta.php?' + params.toString()
            );
        } else if (tipo === 'S'){
            response = await fetch(
                './ajax/statistiche_cons_spazzamento.php?' + params.toString()
            );
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.error || 'Errore durante il caricamento'
            );
        }
        
        // Conserva i dati per l'esportazione Excel
        datiDashboard = result;

        // Fotografia dei filtri utilizzati per questa estrazione
        filtriDashboard = Object.fromEntries(params.entries());

        // Abilita il pulsante di esportazione Excel
        document.getElementById('btn_excel').disabled = false;

        // KPI
        aggiornaKPI(result.kpi);

        // GRAFICI
        aggiornaGraficoDisserviziMese(
            result.grafici.disservizi_mese
        );

        aggiornaGraficoCausaliMese(
            result.grafici.causali_mese
        );

        aggiornaGraficoDow(
            result.grafici.dow
        );

        aggiornaGraficoHeatmap(
            result.grafici.heatmap
        );

    } catch (error) {

        console.error(error);

        alert('Errore aggiornamento dashboard: ' + error.message);

    } finally {

        btn.disabled = false;

    }

}




function esportaExcel(tipo) {

    if (!datiDashboard) {
        alert('Non ci sono dati da esportare. Aggiorna prima la dashboard.');
        return;
    }

    const wb = XLSX.utils.book_new();

    // =========================
    // Funzione per creare fogli
    // =========================
    function aggiungiFoglio(nome, dati, larghezze) {

        const ws = XLSX.utils.json_to_sheet(dati);

        if (larghezze) {
            ws['!cols'] = larghezze.map(w => ({ wch: w }));
        }

        // Filtro automatico sulle intestazioni
        if (dati.length > 0) {
            ws['!autofilter'] = {
                ref: ws['!ref']
            };
        }

        XLSX.utils.book_append_sheet(wb, ws, nome);
    }

    // =========================
    // 1. KPI e filtri
    // =========================
    const kpi = datiDashboard.kpi;

    const datiKPI = [
        { Indicatore: 'Servizi', Valore: Number(kpi.servizi) },
        { Indicatore: 'Disservizi', Valore: Number(kpi.disservizi) },
        { Indicatore: 'Percentuale disservizi', Valore: Number(kpi.perc_disservizi) },
        { Indicatore: 'Numero causali', Valore: Number(kpi.causali) },

        // Riga separatrice
        {},

        { Indicatore: 'FILTRI APPLICATI', Valore: '' },

        ...recuperaFiltriExport(filtriDashboard)
    ];

    aggiungiFoglio('KPI', datiKPI, [38, 30]);

    // =========================
    // 2. Disservizi mensili
    // =========================
    const disservizi = datiDashboard.grafici.disservizi_mese.map(r => ({
        Anno: Number(r.anno),
        Mese: Number(r.mese),
        Totale_servizi: Number(r.totale),
        Disservizi: Number(r.non_fatti),
        Percentuale_disservizi: Number(r.perc_non_fatti)
    }));

    aggiungiFoglio(
        'Disservizi mensili',
        disservizi,
        [12, 12, 20, 16, 25]
    );

    // =========================
    // 3. Causali mensili
    // =========================
    const causali = datiDashboard.grafici.causali_mese.map(r => ({
        Anno: Number(r.anno),
        Mese: Number(r.mese),
        Causale: r.causale || 'Senza causale',
        Percentuale: Number(r.perc_causale)
    }));

    aggiungiFoglio(
        'Causali mensili',
        causali,
        [12, 12, 55, 18]
    );

    // =========================
    // 4. Giorni settimana
    // =========================
    const dow = datiDashboard.grafici.dow.map(r => ({
        Giorno: r.giorno_settimana,
        Numero_giorno: Number(r.dow),
        Totale_servizi: Number(r.totale),
        Disservizi: Number(r.non_fatti),
        Percentuale_disservizi: Number(r.perc_non_fatti)
    }));

    aggiungiFoglio(
        'Giorni settimana',
        dow,
        [20, 16, 20, 16, 25]
    );

    // =========================
    // 5. Heatmap
    // =========================
    const heatmap = datiDashboard.grafici.heatmap.map(r => ({
        Giorno: r.giorno_settimana,
        Numero_giorno: Number(r.dow),
        Causale: r.causale || 'Senza causale',
        Percentuale: Number(r.perc_causale)
    }));

    aggiungiFoglio(
        'Heatmap',
        heatmap,
        [20, 16, 55, 18]
    );

    // =========================
    // Download
    // =========================
    if (tipo === 'R'){
        XLSX.writeFile(
            wb,
            'statistiche_raccolta.xlsx'
        );
    } else if (tipo === 'S'){
        XLSX.writeFile(
            wb,
            'statistiche_spazzamento.xlsx'
        );
    } 
}