<?php
require_once '../session.php';
#require('../validate_input.php');

require_once '../conn_ok.php';

$query_clona = "SELECT
    p.id_percorso,
    p.cod_percorso,
    p.descrizione,
    p.stagionalita
FROM elem.percorsi p
JOIN elem.servizi s ON s.id_servizio = p.id_servizio
WHERE p.id_categoria_uso IN (3,6)
AND (
       (
           (SELECT riempimento
            FROM elem.servizi
            WHERE id_servizio = $1) = 0
           AND s.riempimento = 0
       )
    OR (
           (SELECT riempimento
            FROM elem.servizi
            WHERE id_servizio = $1) <> 0
           AND s.id_servizio = $1
       )
)
ORDER BY p.descrizione;
";

$result = pg_prepare($conn_sit, "query_clona_ajax", $query_clona);
$result = pg_execute($conn_sit, "query_clona_ajax", array($_POST['id_servizio_sit']));

echo '<option value="">Seleziona il percorso da clonare</option>';

while ($r = pg_fetch_assoc($result)) {

    echo '<option value="'.$r['id_percorso'].'">';
    echo $r['cod_percorso'].' - '.$r['descrizione'].' ('.$r['stagionalita'].')';
    echo '</option>';
}