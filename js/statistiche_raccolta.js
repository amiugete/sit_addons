// per caricare i filtri della dashboard
async function caricaFiltriRaccolta() {

    const url = './ajax/statistiche_cons_raccolta_filtri.php';

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Errore HTTP ${response.status}`);
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'Errore nel caricamento dei filtri');
        }

        popolaSelect('comune', result.filtri.comuni, 'Tutti');
        popolaSelect('zona', result.filtri.zone, 'Tutte');
        popolaSelect('ut', result.filtri.uts, 'Tutte');

    } catch (error) {

        console.error('Errore caricamento filtri:', error);

        alert('Impossibile caricare i filtri della dashboard.');

    }
}



// Caricamento iniziale

document.addEventListener('DOMContentLoaded', async () => {

    // Inizializzazione ECharts
    inizializzaGrafici();

    // Popolamento filtri
    await caricaFiltriRaccolta();

    // Pulsante aggiornamento
    /*document.getElementById('btn_aggiorna')
        .addEventListener('click', aggiornaDashboard('R'));*/
    document.getElementById('btn_aggiorna')
        .addEventListener('click', () => aggiornaDashboard('R'));


});





// =====================================================
// ISTANZE ECHARTS
// =====================================================

let chartDisserviziMese = null;
let chartCausaliMese = null;
let chartDow = null;
let chartHeatmap = null;

// per conservare poi i dati per l'excel export
let datiDashboard = null;
let filtriDashboard = null;



// =====================================================
// INIZIALIZZAZIONE
// =====================================================

function inizializzaGrafici() {

    chartDisserviziMese = echarts.init(
        document.getElementById('chart_disservizi_mese')
    );

    chartCausaliMese = echarts.init(
        document.getElementById('chart_causali_mese')
    );

    chartDow = echarts.init(
        document.getElementById('chart_dow')
    );

    chartHeatmap = echarts.init(
        document.getElementById('chart_heatmap')
    );

}


// =====================================================
// RESIZE
// =====================================================

window.addEventListener('resize', () => {

    chartDisserviziMese?.resize();
    chartCausaliMese?.resize();
    chartDow?.resize();
    chartHeatmap?.resize();

});


/* Aggiornamento KPI */

function aggiornaKPI(kpi) {

    const numero = valore =>
        Number(valore ?? 0).toLocaleString('it-IT');

    document.getElementById('kpi_servizi').textContent =
        numero(kpi.servizi);

    document.getElementById('kpi_disservizi').textContent =
        numero(kpi.disservizi);

    document.getElementById('kpi_perc_disservizi').textContent =
        kpi.perc_disservizi !== null
            ? `${Number(kpi.perc_disservizi).toLocaleString('it-IT', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}%`
            : '-';

    document.getElementById('kpi_causali').textContent =
        numero(kpi.causali);

}








function aggiornaGraficoDisserviziMese(dati) {

    const mesi = dati.map(r =>
        etichettaMese(r.anno, r.mese)
    );

    const numeroDisservizi = dati.map(r =>
        Number(r.non_fatti)
    );

    const percentuali = dati.map(r =>
        Number(r.perc_non_fatti)
    );

    chartDisserviziMese.setOption({

        tooltip: {
            trigger: 'axis',
            axisPointer: {
                type: 'cross'
            },
            formatter: function (params) {

                const indice = params[0].dataIndex;

                return `
                    <strong>${mesi[indice]}</strong><br>
                    Disservizi: ${numeroDisservizi[indice].toLocaleString('it-IT')}<br>
                    Incidenza: ${percentuali[indice].toFixed(2)}%
                `;
            }
        },

        legend: {
            data: ['Numero disservizi', 'Incidenza %'],
            top: 10,
            left: 'center'
        },

        grid: {
            left: 65,
            right: 65,
            bottom: 65,
            top: 65
        },

        xAxis: {
            type: 'category',
            data: mesi,
            axisLabel: {
                rotate: 30
            }
        },

        yAxis: [
            {
                type: 'value',
                name: 'Disservizi',
                min: 0
            },
            {
                type: 'value',
                name: 'Incidenza %',
                min: 0,
                axisLabel: {
                    formatter: '{value}%'
                }
            }
        ],

        series: [
            {
                name: 'Numero disservizi',
                type: 'bar',
                data: numeroDisservizi,
                yAxisIndex: 0,
                barMaxWidth: 35,
                itemStyle: {
                    color: coloriGrafici.disservizi
                }
            },
            {
                name: 'Incidenza %',
                type: 'line',
                data: percentuali,
                yAxisIndex: 1,
                smooth: true,
                symbol: 'circle',
                symbolSize: 8,
                lineStyle: {
                    color: coloriGrafici.incidenza,
                    width: 3
                },
                itemStyle: {
                    color: coloriGrafici.incidenza
                }
            }
        ]/*,
        toolbox: {
            right: 10,
            top: 5,
            feature: {
                saveAsImage: {
                    title: 'Esporta come immagine',
                    name: 'disservizi_mensili',
                    type: 'png',
                    pixelRatio: 2,
                    backgroundColor: '#ffffff'
                }
            }
        },*/

    }, true);
}



function aggiornaGraficoCausaliMese(dati) {

    const mesi = [...new Set(
        dati.map(r => `${r.anno}-${String(r.mese).padStart(2, '0')}`)
    )].sort();

    const causali = [...new Set(
        dati.map(r => r.causale || 'Senza causale')
    )].sort();

    const etichetteMesi = mesi.map(m => {
        const [anno, mese] = m.split('-');
        return etichettaMese(anno, mese);
    });

    const matrice = [];

    dati.forEach(r => {

        const mese = `${r.anno}-${String(r.mese).padStart(2, '0')}`;
        const causale = r.causale || 'Senza causale';

        const x = mesi.indexOf(mese);
        const y = causali.indexOf(causale);

        matrice.push([
            x,
            y,
            Number(r.perc_causale),
            Number(r.numero_eventi ?? 0)
        ]);
    });

    chartCausaliMese.setOption({

        tooltip: {
            position: 'top',
            formatter: function (params) {

                const mese = etichetteMesi[params.value[0]];
                const causale = causali[params.value[1]];
                const percentuale = params.value[2];
                const numero = params.value[3];

                return `
                    <strong>${causale}</strong><br>
                    ${mese}<br>
                    Disservizi: ${numero.toLocaleString('it-IT')}<br>
                    Incidenza: ${percentuale.toFixed(2)}%
                `;
            }
        },

        grid: {
            left: 180,
            right: 40,
            top: 20,
            bottom: 90
        },

        xAxis: {
            type: 'category',
            data: etichetteMesi,
            splitArea: {
                show: true
            },
            axisLabel: {
                rotate: 35
            }
        },

        yAxis: {
            type: 'category',
            data: causali,
            splitArea: {
                show: true
            }
        },

        visualMap: {
            min: 0,
            max: 100,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 10,
            text: ['100%', '0%']
        },

        series: [{
            name: 'Incidenza causali',
            type: 'heatmap',
            data: matrice,
            label: {
                show: false
            },
            emphasis: {
                itemStyle: {
                    shadowBlur: 10,
                    shadowColor: 'rgba(0, 0, 0, 0.4)'
                }
            }
        }]

    }, true);
}



function aggiornaGraficoDow(dati) {

    const righe = [...dati].sort((a, b) =>
        Number(a.dow) - Number(b.dow)
    );

    chartDow.setOption({

        tooltip: {
            trigger: 'axis',
            valueFormatter: v => `${v}%`
        },

        grid: {
            left: 55,
            right: 30,
            top: 35,
            bottom: 40
        },

        xAxis: {
            type: 'category',
            data: righe.map(r => r.giorno_settimana)
        },

        yAxis: {
            type: 'value',
            name: '%',
            axisLabel: {
                formatter: '{value}%'
            }
        },

        series: [{
            name: 'Disservizi',
            type: 'bar',
            data: righe.map(r =>
                Number(r.perc_non_fatti ?? 0)
            ),
            barMaxWidth: 55,
            label: {
                show: true,
                position: 'top',
                formatter: '{c}%'
            },
            itemStyle: {
                    color: coloriGrafici.incidenza
            }
        }]

    }, true);

}


/*Grafico 4 – Heatmap causali per giorno della settimana
Qui sfruttiamo una delle funzionalità più interessanti di ECharts.
- Asse X: giorni della settimana.
- Asse Y: causali.
- Colore: percentuale della causale sul totale dei disservizi del rispettivo giorno.
*/


function aggiornaGraficoHeatmap(dati) {

    const giorni = [...new Map(
        [...dati]
            .sort((a, b) => Number(a.dow) - Number(b.dow))
            .map(r => [
                r.giorno_settimana,
                r.giorno_settimana
            ])
    ).values()];

    const causali = [...new Set(
        dati.map(r => r.causale ?? 'Senza causale')
    )].sort((a, b) => a.localeCompare(b, 'it'));

    const valori = dati.map(r => {

        const x = giorni.indexOf(r.giorno_settimana);

        const y = causali.indexOf(
            r.causale ?? 'Senza causale'
        );

        return [
            x,
            y,
            Number(r.perc_causale ?? 0)
        ];

    });

    chartHeatmap.setOption({

        tooltip: {
            position: 'top',

            formatter: params => {

                const [x, y, valore] = params.value;

                return `
                    <strong>${causali[y]}</strong><br>
                    ${giorni[x]}<br>
                    Incidenza: ${valore}%
                `;

            }
        },

        grid: {
            left: 150,
            right: 50,
            top: 30,
            bottom: 65
        },

        xAxis: {
            type: 'category',
            data: giorni,
            splitArea: {
                show: true
            }
        },

        yAxis: {
            type: 'category',
            data: causali,
            splitArea: {
                show: true
            }
        },

        visualMap: {
            min: 0,
            max: 100,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
            formatter: value => `${value}%`,
            inRange: {
                color: coloriGrafici.heatmap
            }
        },

        series: [{
            name: 'Incidenza causali',
            type: 'heatmap',
            data: valori,

            label: {
                show: true,
                formatter: p => `${p.value[2]}%`
            },

            emphasis: {
                itemStyle: {
                    shadowBlur: 10,
                    shadowColor: 'rgba(0,0,0,0.4)'
                }
            }
        }]

    }, true);

}





