# Historial y padron con volumen CEPREUNA

## Problema

La auditoria del 2026-12-03 marco como bloqueante que el servidor rechazaria el padron (~4 MB) y el historial (~63 MB) por el limite de 2.5 MB de Django (`DATA_UPLOAD_MAX_MEMORY_SIZE`).

## Causa

- **Limite de 2.5 MB:** no aplica. Django REST Framework lee el cuerpo JSON directamente del stream (`Request._load_stream`), y el limite solo se revisa al leer `request.body`. Las pruebas con 5,555 inscritos y 6,000 calificados pasan con el valor por defecto, asi que no se cambio `settings.py`.
- **Tamano del historial:** si era real. `_saveProcesoToApi` y `saveProcess` enviaban `proceso.areas` completo, incluidos `questionDetails` (60 por alumno) y `subjectBreakdown`, que el backend no guarda.

## Cambios

- `frontend/src/utils/processPayload.js`: `buildProcessPayload` arma el cuerpo de `POST /procesos/` solo con los campos que guarda `resultados/views.py`.
- `useCalification.js` (`_saveProcesoToApi`) y `useHistory.js` (`saveProcess`) usan ese armado. Con ~5,500 calificados en tres areas, el cuerpo baja de ~63 MB a ~2.6 MB.

## Pruebas

- `frontend/src/utils/__tests__/processPayload.test.js`: conserva los campos guardados, quita el detalle por pregunta y reduce el tamano a menos de 1/10.
- `convocatorias/tests.py`: `bulk_replace` de candidatos con 5,555 filas (> 2.5 MB).
- `resultados/tests.py`: proceso de tres areas con 6,000 resultados (> 2.5 MB).

## Limites conocidos

- Si se agrega un middleware que lea `request.body`, el limite de 2.5 MB volveria a aplicar; las pruebas de volumen lo detectarian.
- Al reabrir un proceso del historial, el detalle por pregunta se recalcula (ya era asi: el backend nunca lo guardo).
