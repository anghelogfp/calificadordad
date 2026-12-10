# Avisos en pantalla cuando los datos no llegan al servidor

## Problema

Si el servidor rechazaba o no respondia al guardar el padron, los identificadores, las respuestas, las claves, la configuracion de calificacion o las vacantes, el error solo iba a `console.warn`. La tabla parecia guardada, pero solo estaba en la memoria del navegador y se perdia al recargar.

Era peor si fallaba la carga inicial: `apiReady` quedaba en `false` y desde ese momento no se intentaba guardar nada, sin ningun aviso. Tambien fallaban en silencio las cargas de correcciones de DNI y de excepciones de pregunta, y entonces el calculo no aplicaba las preguntas anuladas.

## Cambios

- `frontend/src/utils/apiSyncNotice.js`: `notifyApiSaveError` y `notifyApiLoadError` muestran un toast de error de 12 s con la causa (`HTTP 400`, "sin conexion con el servidor"...) y que hacer. Siguen escribiendo en la consola.
- `useArchives`, `useIdentifiers`, `useResponses`, `useAnswerKeys`, `useVacantesPrograma` y `useCalification` (configuracion) los usan en la carga y en el guardado.
- `useCalification`: si no cargan las correcciones de DNI o las excepciones de pregunta, el aviso indica no calificar hasta recargar la pagina. Una respuesta no-OK ahora cuenta como fallo; antes se ignoraba.
- El aviso de historial no guardado pasa de advertencia de 5 s a error de 12 s.

## Pruebas

- `frontend/src/utils/__tests__/apiSyncNotice.test.js`: el texto de los avisos y `useArchives` con un guardado rechazado (HTTP 400) y con la carga sin conexion. Las dos pruebas de `useArchives` fallan sin el cambio.

## Limites conocidos

- Es un toast, no un indicador permanente. Despues de una carga fallida, la recuperacion sigue siendo recargar la pagina.
