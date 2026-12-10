# Changelog

Registro de cambios por fecha. Cada entrada explica el problema, la causa, los cambios, las pruebas y los limites conocidos.

| Fecha | Entrada | Resumen |
|---|---|---|
| 2026-06-28 | [Fix del boton de calcular ranking](2026-06-28-fix-boton-calcular-ranking.md) | Correccion del boton de calculo. |
| 2026-07-15 | [Padron oficial y conciliacion](2026-07-15-padron-oficial-conciliacion.md) | 23 columnas oficiales y conciliacion por registro. |
| 2026-08-31 | [Calificador del concurso de catedra](2026-08-31-calificador-concurso-catedra.md) | Herramienta independiente. |
| 2026-10-22 | [Alineacion de respuestas y espacios](2026-10-22-fix-alineacion-respuestas.md) | Parser por columna tipo, espacios sin recortar, fecha del padron, auditoria al cargar, libros con tablas filtradas. |
| 2026-10-22 | [Vista previa con DNI sugerido](2026-10-22-vista-previa-dni-sugerido.md) | Puntaje provisional de hojas sin alumno. |
| 2026-10-22 | [Redisenio de la revision de resultados](2026-10-22-rediseno-revision-resultados.md) | Panel de Revision, confirmar DNI, marca en historial, PDF y proteccion de numeros de hoja repetidos. |
| 2026-10-22 | [Auditoria del core de calificacion](2026-10-22-auditoria-core-calificacion.md) | Hojas incompletas y recalculo independiente. |
| 2026-10-22 | [Trazabilidad SHA-256](2026-10-22-trazabilidad-sha256.md) | Hash de archivos y huellas del calculo. |
| 2026-10-22 | [Excepciones de preguntas](2026-10-22-excepciones-de-preguntas.md) | Anulacion y varias respuestas validas; funcion unica de puntaje. |
| 2026-10-22 | [Filtro DNI sin alumno](2026-10-22-filtro-dni-sin-alumno.md) | Ubicar en los pasos 2 y 3 las fichas sin alumno, con pista de quien podria ser. |
| 2026-12-10 | [Historial y padron con volumen CEPREUNA](2026-12-10-historial-volumen-cepreuna.md) | El historial envia solo lo que guarda el backend (~63 MB a ~2.6 MB); pruebas con 5,555 inscritos. |
| 2026-12-10 | [Avisos de guardado en el servidor](2026-12-10-avisos-guardado-servidor.md) | Error visible cuando padron, identificadores, respuestas, claves, configuracion, correcciones o excepciones no se leen o guardan. |
| 2026-12-10 | [Vista previa por area](2026-12-10-vista-previa-por-area.md) | Hojas sin alumno: cada sugerido se califica con su area y sus excepciones; Deshacer siempre disponible. |
| 2026-12-10 | [Preflight: postulantes sin area](2026-12-10-preflight-sin-area.md) | Aviso con los DNI de los postulantes sin area en el simulacro por areas. |
| 2026-12-10 | [Exportar el area completa](2026-12-10-exportar-area-completa.md) | Excel y PDF del area ignoran la busqueda y los filtros de pantalla. |
| 2026-12-10 | [PDF con excepciones y detalle con DNI corregido](2026-12-10-pdf-excepciones-detalle-dni.md) | Tabla de excepciones aplicadas en los PDF; marca de DNI corregido en el detalle del alumno. |

Otros documentos nacidos de este trabajo: [Reglas de calificacion](../reglas-de-calificacion.md) y [Integracion de ramas](../integracion-ramas.md).
