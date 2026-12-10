# PDF con excepciones de pregunta y detalle con DNI corregido

## Problema

- Los PDF de resultados (area actual y todo el simulacro) no decian que preguntas se anularon o tuvieron varias respuestas validas. Solo el Excel tenia la hoja "Excepciones de preguntas".
- El detalle individual del alumno (pantalla y su PDF) no indicaba si el DNI fue corregido, aunque el ranking en PDF si lo marcaba.

## Cambios

- `useExport.js`: `drawAppliedExceptionsPdf` agrega, debajo del ranking de cada area, la tabla "Excepciones de pregunta aplicadas" (pregunta, clave, decision, motivo y sustento), ordenada por pregunta. Solo lista las aplicadas; las que quedaron sin efecto siguen en el Excel. Se usa en el PDF del area (simulacro y convocatoria real) y en el de todo el simulacro.
- `CandidateDetailModal.vue`: debajo del DNI muestra "Corregido · la hoja decia X". En el PDF individual el DNI sale como "12345678 (corregido)", igual que en el ranking.

## Pruebas

- `useExportPdf.test.js`: tabla con solo las aplicadas y ordenada, sin tabla cuando no hay aplicadas, y una tabla por area con excepciones en el PDF de todo el simulacro.
- `CandidateDetailModal.test.js`: marca con el DNI original, y sin marca cuando no hubo correccion.

## Limites conocidos

- El PDF individual no tiene prueba automatica (genera el archivo con jsPDF); el cambio es el texto del campo DNI.
