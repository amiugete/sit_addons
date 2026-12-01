// funzione per determinare se sto usando i filtri da mappa dettaglio percorsi o da index_mappa
function getMappa(elemento) {
    const mappa = $(elemento).data('mappa');

    const checkMappa = mappa ? 1 : 0;

    if (!mappa) {
        console.log('Nessuna mappa associata all\'elemento, quindi uso quella principale di index_mappa.php');
        return { mappaFiltri: map, checkMappa: checkMappa};
    }

    return {mappaFiltri: mappa, checkMappa: checkMappa};
}

// popolamento comuni 

fetch('ajax/comuni.php')
    .then(r => r.json())
    .then(data => {

        const cmb = document.getElementById('cmbComune');
        $("#cmbComune").find('option:not(:first)').remove();

        data.forEach(c => {

            const opt = document.createElement('option');

            opt.value = c.id_comune;
            opt.textContent = c.descr_comune;

            cmb.appendChild(opt);
        });

    });




fetch('ajax/ut.php')
    .then(r => r.json())
    .then(data => {

        const cmb = document.getElementById('cmbUT');
        $("#cmbUT").find('option:not(:first)').remove();

        data.forEach(c => {

            const opt = document.createElement('option');

            opt.value = c.id;
            opt.textContent = c.descrizione;

            cmb.appendChild(opt);
        });

    });




    // TOM SELECT
/*const comuneSelect = new TomSelect("#cmbComune", {
    create: false,
    maxOptions: 40,
    searchField: ['text'],
    placeholder: "Cerca comune..."
});*/



// inizializzo le select2


$('#cmbComune').select2({
    theme: 'bootstrap-5',
    placeholder: 'Cerca comune...',
    width: '100%',
    allowClear: true
});



$('#cmbUT').select2({
    theme: 'bootstrap-5',
    placeholder: 'Cerca UT...',
    width: '100%',
    allowClear: true
});


$('#cmbMunicipio').select2({
    theme: 'bootstrap-5',
    placeholder: 'Cerca municipio...',
    width: '100%',
    allowClear: true
});


$('#cmbQuartiere').select2({
    theme: 'bootstrap-5',
    placeholder: 'Cerca quartiere...',
    width: '100%',
    allowClear: true
});


$('#cmbVia').select2({
    theme: 'bootstrap-5',
    placeholder: 'Cerca via...',
    width: '100%',
    allowClear: true
});

// devo poi assegnare la classe select2-clear-no-open alle quattro <select> <select>
// in modo che all'eliminazione della selezione non si apra la select2

$('.select2-clear-no-open')
    .on('select2:unselecting', function () {
        $(this).data('unselecting', true);
    })
    .on('select2:opening', function (e) {

        if ($(this).data('unselecting')) {
            $(this).removeData('unselecting');
            e.preventDefault();
        }

    });


idMunicipio = null;
idQuartiere = null;


function resetSelect(selector, testo, disabilita = true) {

    $(selector)
        .empty()
        .append(`<option value="">${testo}</option>`)
        .prop("disabled", disabilita)
        .trigger("change.select2");

}


async function aggiornaMunicipi() {

    console.log('sono in aggiorna municipi')

    const idComune = $("#cmbComune").val();

    resetSelect("#cmbMunicipio", "Seleziona municipio");
    resetSelect("#cmbQuartiere", "Seleziona quartiere");
    resetSelect("#cmbVia", "Seleziona via");

    // Solo Genova
    if (idComune != 1) {
        return;
    }

    const data = await fetch(`ajax/municipi.php?id_comune=${idComune}`)
        .then(r => r.json());

    const cmb = $("#cmbMunicipio");
    cmb.find('option:not(:first)').remove();

    data.forEach(m => {
        cmb.append(
            $("<option>", {
                value: m.id,
                text: m.descrizione
            })
        );
    });

    cmb.prop("disabled", false)
       .trigger("change.select2");

}


async function aggiornaQuartieri() {

    const idComune = $("#cmbComune").val();
    const idMunicipio = $("#cmbMunicipio").val();

    resetSelect("#cmbQuartiere", "Seleziona quartiere");
    resetSelect("#cmbVia", "Seleziona via");

    if (idComune != 1) {
        return;
    }

    let url = `ajax/quartieri.php?id_comune=${idComune}`;

    if (idMunicipio) {
        url += `&id_municipio=${idMunicipio}`;
    }

    const data = await fetch(url).then(r => r.json());

    const cmb = $("#cmbQuartiere");
    cmb.find('option:not(:first)').remove();

    data.forEach(q => {
        cmb.append(
            $("<option>", {
                value: q.id,
                text: q.descrizione
            })
        );
    });

    cmb.prop("disabled", false)
       .trigger("change.select2");

}

async function aggiornaVie() {
    console.log('aggiornaVie')
    const idComune = $("#cmbComune").val();
    const idMunicipio = $("#cmbMunicipio").val();
    const idQuartiere = $("#cmbQuartiere").val();

    console.log('il comune è: '+idComune)
    console.log('il municipio è: '+idMunicipio)
    console.log('il quartiere è: '+idQuartiere)

    resetSelect("#cmbVia", "Seleziona via");

    if (!idComune) {
        return;
    }

    let url = `ajax/vie.php?id_comune=${idComune}`;

    if (idComune == 1) {

        if (idMunicipio) {
            url += `&id_municipio=${idMunicipio}`;
        }

        if (idQuartiere) {
            url += `&id_quartiere=${idQuartiere}`;
        }

    }

    console.log('url vie: '+url)

    const data = await fetch(url).then(r => r.json());

    const cmb = $("#cmbVia");
    cmb.find('option:not(:first)').remove();

    data.forEach(v => {
        cmb.append(
            $("<option>", {
                value: v.id,
                text: v.descrizione
            })
        );
    });

    cmb.prop("disabled", false)
       .trigger("change.select2");

}


async function zoomSuEntita(urlBbox, map) {

    // Invalida la cache dei layer
    cacheLayer.aste.bounds = null;
    cacheLayer.piazzole.bounds = null;

    try {

        const response = await fetch(urlBbox);

        if (!response.ok) {
            throw new Error(`Errore HTTP ${response.status}`);
        }

        const b = await response.json();

        if (!b || b.length === 0) {
            return;
        }

        map.fitBounds([
            [parseFloat(b[0].ymin), parseFloat(b[0].xmin)],
            [parseFloat(b[0].ymax), parseFloat(b[0].xmax)]
        ]);

    }
    catch (err) {
        console.error("Errore durante lo zoom:", err);
    }

}

// zoom bbox e aggiorno cmbobox municipio, quartiere e via 
$(document).on('change', '#cmbComune', async function () {

   
    const idComune = $(this).val();

    console.log('Cambiato comune', idComune);

    // Recupero la mappa da cui sto usando i filtri
    const { mappaFiltri, checkMappa } = getMappa(this);

    console.log(mappaFiltri);

    if (checkMappa === 1){
        console.log('filtro da dettaglio percorso');
    }else{
        console.log('filtro da index_mappa');
    }
    

    

    if (!idComune){
        resetSelect("#cmbMunicipio", "Seleziona municipio");
        resetSelect("#cmbQuartiere", "Seleziona quartiere");
        resetSelect("#cmbVia", "Seleziona via");
        resetSelect("#cmbVia", "Seleziona via", false);
        cacheLayer.aste.bounds = null;
        cacheLayer.piazzole.bounds = null;

        return;
        // dovrei abilitare disabled=false CmbVie
    }
    


    // aggiorno cmbobox municipio, quartiere e via
    await aggiornaMunicipi();
    await aggiornaQuartieri();
    await aggiornaVie();

    // faccio soom alla selezione solo se uso filtro da index_mappa
    if (checkMappa === 0){
        // Zoom sul comune
        await zoomSuEntita(`ajax/comune_bbox.php?id=${idComune}`, mappaFiltri);
    }

});


// zoom bbox e aggiorno cmbobox municipio, quartiere e via 
$(document).on('change', '#cmbUT', async function () {

    const idUT = $(this).val();

    console.log('Cambiata UT', idUT);

    // Recupero la mappa da cui sto usando i filtri
    const { mappaFiltri, checkMappa } = getMappa(this);
    

    if (!idUT){
        resetSelect("#cmbComune", "Seleziona comune", false);
        resetSelect("#cmbMunicipio", "Seleziona municipio");
        resetSelect("#cmbQuartiere", "Seleziona quartiere");
        resetSelect("#cmbVia", "Seleziona via");

        cacheLayer.aste.bounds = null;
        cacheLayer.piazzole.bounds = null;

        return;
        // dovrei abilitare disabled=false CmbVie
    }
    

    // Zoom sul comune
    await zoomSuEntita(`ajax/ut_bbox.php?id=${idUT}`, mappaFiltri);


});

$(document).on('change', '#cmbMunicipio', async function () {

   // Recupero la mappa da cui sto usando i filtri
    const { mappaFiltri, checkMappa } = getMappa(this);

    const idMunicipio = $(this).val();

    if (!idMunicipio) {
        await aggiornaQuartieri();
        await aggiornaVie();
        return;
    }

    
    // aggiorno cmbobox quartiere e via
    await aggiornaQuartieri();
    await aggiornaVie();
    
    // faccio soom alla selezione solo se uso filtro da index_mappa
    if (checkMappa === 0){
        // zoom sul municipio
        await zoomSuEntita(`ajax/municipio_bbox.php?id=${idMunicipio}`, mappaFiltri);
    }

});



$(document).on('change', '#cmbQuartiere', async function () {

   // Recupero la mappa da cui sto usando i filtri
    const { mappaFiltri, checkMappa } = getMappa(this);

    const idQuartiere = $(this).val();
    console.log('quartiere', idQuartiere);

    if (!idQuartiere) {
        await aggiornaVie();
        return;
    }

    // aggiorno cmbobox via
    await aggiornaVie();

    // faccio soom alla selezione solo se uso filtro da index_mappa
    if (checkMappa === 0){
        // zoom sul quartiere
        await zoomSuEntita(`ajax/quartiere_bbox.php?id=${idQuartiere}`, mappaFiltri);
    }


});



$(document).on('change', '#cmbVia', function () {

    // Recupero la mappa da cui sto usando i filtri
    const { mappaFiltri, checkMappa } = getMappa(this);

    const idVia = $(this).val();

    console.log('Cambiata via', idVia);


   
    if (!idVia){
        return;
    }
    
    // Zoom sulla via
    fetch(`ajax/via_bbox.php?id=${idVia}`)
        .then(r => r.json())
        .then(b => {
            console.log('Faccio zoom su comune!')
            mappaFiltri.fitBounds([
                [parseFloat(b[0].ymin), parseFloat(b[0].xmin)],
                [parseFloat(b[0].ymax), parseFloat(b[0].xmax)]
            ]);

        });

    // evidenziazione aste 
    fetch(`ajax/via_aste.php?id=${idVia}`)
        .then(r => r.json())
        .then(data => {

            const ids = data.map(a => a.id_asta);
            //console.log('Aste della via selezionata:', ids);
            evidenziaAste(ids);

        });





});


/*
$(document).on('change', '#cmbMunicipio', function () {

    // Recupero la mappa da cui sto usando i filtri
    const { mappaFiltri, checkMappa } = getMappa(this);

    idMunicipio = $(this).val();

    console.log('Cambiato municipio', idMunicipio);


   
    if (!idMunicipio){
        return;
    }
    // dovrei abilitare disabled=false CmbVie

    // Abilita la combo
    

    // Zoom sulla via
    fetch(`ajax/municipio_bbox.php?id=${idMunicipio}`)
        .then(r => r.json())
        .then(b => {
             if (checkMappa === 0) {
                console.log('Faccio zoom su municipio!')
                mappaFiltri.fitBounds([
                    [parseFloat(b[0].ymin), parseFloat(b[0].xmin)],
                    [parseFloat(b[0].ymax), parseFloat(b[0].xmax)]
                ]);
            }
        });

});
*/

/*
$(document).on('change', '#cmbQuartiere', function () {

    // Recupero la mappa da cui sto usando i filtri
    const { mappaFiltri, checkMappa } = getMappa(this);

    idQuartiere = $(this).val();

    console.log('Cambiato quartiere', idQuartiere);


   
    if (!idQuartiere){
        return;
    }
    // dovrei abilitare disabled=false CmbVie

    // Abilita la combo
    

    // Zoom sulla via
    fetch(`ajax/quartiere_bbox.php?id=${idQuartiere}`)
        .then(r => r.json())
        .then(b => {
            if (checkMappa === 0) {
                console.log('Faccio zoom su quartiere!')
                mappaFiltri.fitBounds([
                    [parseFloat(b[0].ymin), parseFloat(b[0].xmin)],
                    [parseFloat(b[0].ymax), parseFloat(b[0].xmax)]
                ]);
            }

        });

});
*/

$('#cmbPiazzola').select2({

    placeholder: "Cerca piazzola...",
    allowClear: true,
    minimumInputLength: 3,

    ajax: {

        url: 'ajax/piazzole.php',
        dataType: 'json',
        delay: 300,
        cache: true,

        data: function (params) {

            const dati = {
                q: params.term
            };

            if (filtraLayer) {

                dati.id_comune = $("#cmbComune").val();
                dati.id_municipio = $("#cmbMunicipio").val();
                dati.id_quartiere = $("#cmbQuartiere").val();
                dati.id_via = $("#cmbVia").val();

            }

            return dati;

        },

        processResults: function (data) {

            return {
                results: data.map(p => ({
                    id: p.id,
                    text: p.descrizione
                }))
            };

        }

    }

});


$('#cmbPiazzola').on('select2:select', async function (e) {

    const idPiazzola = e.params.data.id;

    console.log('La piazzola selezionata è:', idPiazzola);

    piazzolaSelezionata = idPiazzola;


    let p = await fetch(`ajax/piazzola_geo.php?id=${idPiazzola}`)
        .then(r => r.json());

    console.log('Dati piazzola:', p);
    console.log('Lat:', p[0].lat, 'Lon:', p[0].lon);
    map.setView(
        [parseFloat(p[0].lat), parseFloat(p[0].lon)],
        18,              // livello di zoom
        {
            animate: true,
            duration: 0.5
        }
    );

    //evidenziaPiazzolaById(idPiazzola);
    apriPannelloRisultati();
    await caricaDettaglioPiazzola(idPiazzola) 

});

// chkFiltraLayer

filtraLayer = false;


$('#chkFiltraLayer').on('change', function(){

    filtraLayer = this.checked;

    $('#badgeFiltroLayer')
        .toggleClass('d-none', !filtraLayer);

    aggiornaAste(map);

    aggiornaPiazzole(map);

});