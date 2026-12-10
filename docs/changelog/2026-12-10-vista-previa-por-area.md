# Vista previa de hojas sin alumno en el simulacro por areas

## Problema

En el simulacro por areas, la vista previa de "Hojas sin alumno" (`previewProvisionalMatches`):

1. Calificaba a todos los alumnos sugeridos con el area de la pestana abierta. Si el alumno era de otra area, el motor lanzaba "No hay postulantes registrados para el area seleccionada.": la sugerencia quedaba en "No se pudo calcular" y no se podia confirmar.
2. No pasaba `questionExceptions`, asi que el puntaje provisional ignoraba las preguntas anuladas o con varias respuestas validas.
3. Estimaba la posicion contra el ranking del area mostrada, no contra el del area del alumno.
4. Si una correccion ya confirmada no se podia calcular (o el alumno ya tenia su hoja), se ocultaba el boton "Deshacer".

## Cambios

- `domain/calification/provisionalMatches.js`: `buildProvisionalPreview` acepta `resolveScoring(candidate)`, que devuelve los parametros de calculo y los puntajes oficiales para cada alumno sugerido, o un `error` que se muestra. Cada sugerencia lleva `area` y `confirmed`. Sin `resolveScoring` se comporta como antes.
- `useCalification.js`: `scoringForCalifiedArea` toma la plantilla y los valores del resumen de cada area calificada y agrega las excepciones vigentes. La vista previa elige el area del alumno sugerido; en el simulacro general, y para alumnos sin area, usa el area mostrada.
- `OrphanSheetsTable.vue`: muestra el area del alumno sugerido y el motivo de "No se pudo calcular". "Deshacer" aparece siempre que la correccion este confirmada.

## Pruebas

- `provisionalMatches.test.js` usa el motor real con dos areas y claves distintas: puntaje y posicion del area del alumno, excepcion aplicada (590 -> 600), area no calificada con su motivo y correccion confirmada que sigue pudiendose deshacer. Una prueba deja documentado que, con los parametros fijos del area mostrada, el alumno de otra area queda sin calcular.
- `ReviewPanel.test.js`: una correccion confirmada que no se puede calcular muestra el area y el motivo, y permite deshacer.

## Limites conocidos

- Si el area del alumno sugerido aun no esta calificada, no se puede confirmar hasta calificarla.
- La posicion estimada sigue usando puesto compartido en empates, mientras que el ranking oficial desempata por orden alfabetico (hallazgo 5 de la auditoria, pendiente de decision).
