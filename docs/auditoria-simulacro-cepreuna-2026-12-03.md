# Auditoria para el Simulacro CEPREUNA - 2026-12-03

Documento de trabajo para retomar manana. Resume el estado del proyecto, lo que se hizo hoy, los hallazgos de la auditoria para ~5,500 postulantes y el plan de correccion.

## 1. Estado del proyecto (verificado hoy)

- Rama `main`, al dia con `origin/main`. Ultimo commit: `e678134` (filtro "DNI sin alumno").
- Arbol de trabajo limpio (se restauro `frontend/package-lock.json`, que solo tenia metadatos `"peer": true` por diferencia de plataforma).
- Frontend: **453 pruebas / 38 archivos OK** y `npm run build` OK (aviso de chunks > 500 kB, no bloqueante).
- Backend: **107 pruebas OK**, `manage.py check` sin problemas, `makemigrations --check` sin cambios.
- Base local `backend/db.sqlite3`: se aplicaron hoy las 6 migraciones pendientes:
  - `convocatorias` 0012_dnicorrection, 0013_answerkeysource_file_size_and_more, 0014_questionexception
  - `resultados` 0008_marca_dni_corregido, 0009_areacalificacion_config_sha256_and_more, 0010_areacalificacion_question_exceptions_and_more
- Otras ramas locales: `feat/calificacion-pj`, `feat/calificador-concurso-catedra`, `gitbutler/workspace`.

> Nota: las pruebas pasan, pero usan datos pequenos. **No se ha probado el flujo con el volumen real (~5,500).**

## 2. Veredicto

**El sistema NO esta listo todavia para el Simulacro CEPREUNA (~5,500 postulantes).** Hay bloqueantes de volumen y de revision que hay que corregir y luego ensayar de punta a punta.

## 3. Bloqueantes (verificados en el codigo)

### 3.1 Limite de tamano del servidor (2.5 MB) - CRITICO

- `backend/config/settings.py` no define `DATA_UPLOAD_MAX_MEMORY_SIZE`. Django usa el valor por defecto `2621440` bytes (2.5 MB) (verificado: `2621440`, `DATA_UPLOAD_MAX_NUMBER_FIELDS = 1000`).
- **Padron:** `frontend/src/composables/useArchives.js:255-261` hace `POST /candidatos/bulk_replace/`. 5,500 filas x 25 campos ~ 4 MB -> HTTP 400 (`RequestDataTooBig`). El error solo va a `console.warn` (linea 261), **sin aviso en pantalla**. El padron parece cargado pero queda solo en memoria del navegador.
- **Historial:** `frontend/src/composables/useCalification.js:938-956` (`_saveProcesoToApi`) envia `areas: proceso.areas` completo, incluido `questionDetails` (60 por alumno) y `subjectBreakdown`, que el backend no guarda (`backend/resultados/views.py`). Medido por el subagente: **~63 MB** para 5,500 calificados. Con mas de ~215 calificados ya supera 2.5 MB. Solo muestra un toast amarillo. Tambien `frontend/src/composables/useHistory.js:35-45`.
- Ademas `App.vue:260-273` (`getProcessFingerprint`) hace `JSON.stringify` de esas areas (~212 ms por cambio).

### 3.2 Vista previa de "Hojas sin alumno" rota en Simulacro por areas - CRITICO

`frontend/src/composables/useCalification.js:730-757` (`previewProvisionalMatches`):
- No pasa `questionExceptions` en `scoreParams` -> puntaje/puesto provisional ignora preguntas anuladas o con clave multiple.
- Fija `area: summary.area` (solo el area de la pestana activa) pero sugiere alumnos de todas las areas. Si el alumno sugerido es de otra area, `calculateAreaResults` lanza "No hay postulantes registrados para el area seleccionada." (`calculateResults.js:117-119`) -> estado "No se pudo calcular", **no deja Confirmar** y oculta "Deshacer" (`OrphanSheetsTable.vue:115-148`).

## 4. Hallazgos graves (informe del subagente, pendientes de verificar uno por uno)

### Calificacion
1. **Alumnos con area vacia desaparecen en Simulacro por areas** (`preflight.js:29-39, 107-125`; `calculateResults.js:100-115`). La alerta `missingArea` solo se emite en convocatoria real; no salen ni en resultados ni en no calificados.
2. **Clave de area con tipo** (`AnswerKeysTab.vue:286-308`, `useAnswerKeys.js:206-217`, `calculateResults.js:213-229`): si el identificador de la clave trae tipo (ej. `P`), se descarta como clave general del area y las hojas con tipo vacio/distinto quedan "Sin clave".
3. **Clave general sin SHA-256** en simulacro general: `readGeneralAnswerKeyFile` (`useAnswerKeys.js:414-461`) no llama `computeFileSha256`.
4. **"Limpiar resultados" cambia el modo del proceso** (`ScoresTab.vue:84-94`, `useCalification.js:457-467, 491-493`): `startNewProcess()` con defaults puede convertir un simulacro general en "por areas".
5. **Empates:** orden alfabetico, puestos siempre distintos (`calculateResults.js:25-35, 314-315`; `validateResults.js` exige secuencia). La vista previa usa `rankAmong` (puesto compartido) en `provisionalMatches.js:48-50` -> el puesto mostrado puede no coincidir con el final.
6. **Recalcular una sola area desde el modal** (`runCalification`, `useCalification.js:776-844`) deja las otras areas con metricas viejas; si queda un area pendiente no se guarda en API.
7. **Preflight ignora correcciones de DNI** (`useCalification.js:307-333`): sigue reportando como "Sin respuesta" a los alumnos ya corregidos.
8. **Contadores globales repetidos por area** (`calculateResults.js:61-66, 317-321, 357-359`): `dniCorrectionsApplied`, `sheetsWithoutCandidate`, `unlinkedResponses` se calculan sobre todas las hojas.
9. **`configSha256` incluye correcciones inactivas** de examenes anteriores (`calculateResults.js:62 vs 339`).
10. **Panel de excepciones** usa plantilla y distribucion del area visible (`ScoresTab.vue:113-115, 518-526`; `useCalification.js:589-603`).
11. **Recalculo usa la plantilla viva** (`useCalification.js:654-657`), no el snapshot: si se editaron pesos despues de calificar, confirmar un DNI cambia los pesos.

### DNI y litho duplicados
12. Alumno B marca el DNI valido de A: A queda descalificado por "Respuesta duplicada", B en "Alumnos sin hoja", la hoja no aparece en "Hojas sin alumno" y el backend prohibe la correccion auditada (`serializers.py:301`). Solo se arregla editando la tabla en Paso 2/3.
13. `noCalificados` por respuesta duplicada no incluye litho/aula de las hojas en conflicto.
14. **`identifierLookup` sobrescribe en silencio** si dos identificadores comparten `litho|indicator|folio` (`useIdentifiers.js:114-126` vs `helpers.js:155-167`).
15. Si aparece despues la hoja real de un alumno con DNI corregido, queda `blocked-has-sheet` y se oculta "Deshacer" (`provisionalMatches.js:115-137`).
16. Hojas con DNI vacio: excluidas del filtro de Pasos 2/3 pero incluidas en "Hojas sin alumno" del Paso 5.

### Procesos e historial
17. **Correcciones/excepciones de un simulacro anterior siguen activas** en el siguiente (`App.vue:336-345` no las limpia). Como litho y DNI se repiten, `DniCorrectionSerializer.validate` (`serializers.py:306-310`) bloquea correcciones nuevas.
18. **Reabrir un proceso del historial y confirmar/deshacer/recalcular con otros datos cargados sobrescribe el proceso guardado** (`App.vue:347-361`, `useCalification.js:646-677`).
19. Al reabrir del historial se pierde la pestana "Respuestas incompletas" (campos no persistidos en `AreaCalificacion`/`ResultadoCandidato`).
20. "Hojas sin alumno" al reabrir lee los datos actuales de Pasos 1-4, no los del proceso historico.
21. El panel de excepciones al reabrir muestra las excepciones actuales, no las del proceso.
22. Se pierden nombres/hash de archivos `.dat` del proceso historico.
23. `HistoryView.vue:126` muestra `total_candidates` (inscritos) como "calificados".

### Reportes
24. PDF (area y todo el simulacro): **no muestran excepciones de pregunta**.
25. Detalle/PDF individual (`CandidateDetailModal.vue:230, 461`): **no marca DNI corregido**.
26. Excel: falta columna Programa y columna Anuladas; "Resumen general" sin huellas SHA-256 ni total de anuladas; columna Longitud siempre 60.
27. **Exportar con filtro/busqueda activa recorta el reporte** (`ScoresTab.vue:275, 308` usan `localFilteredResults`).
28. PDF de todo el simulacro: promedio a 2 decimales (`useScoreDashboard.js:44`).
29. Sin indicador de carga al exportar (PDF de 149 paginas bloquea ~2 s).
30. Histograma de estadisticas con buckets fijos 0-101 (`useScoreDashboard.js:53-71`): con la escala CEPREUNA (correcta 10, blanco 2) casi todos quedan fuera.

### Rendimiento (N=5,500, M=100 hojas sin alumno)
| Operacion | Tiempo |
|---|---|
| `buildOutsidePadronReview` (computed activo aunque el filtro este apagado) | ~290 ms (M=500: ~1.45 s) por edicion |
| `buildProvisionalPreview` | ~300-375 ms |
| `calculateAreaResults` + huellas | ~617 ms general / ~975 ms tres areas |
| `validateCalificationResult` | ~79 ms por area (SHA-256 de la clave 5,500 veces) |
| Watchers `deep: true` en `App.vue:283-295`, `useArchives.js:267`, `useIdentifiers.js:179`, `useResponses.js:266` | costosos en cada cambio |

## 5. Plan para manana (en orden)

1. **Limite de tamano:** subir `DATA_UPLOAD_MAX_MEMORY_SIZE` en `settings.py` (p. ej. 50 MB) y enviar al historial solo los campos que el backend guarda (quitar `questionDetails`, `subjectBreakdown`). Prueba backend con payload de 5,500.
2. **Error visible** cuando el padron (y identificadores/respuestas) no se guarde en el servidor (toast de error en `useArchives.js`, revisar los otros composables).
3. **Vista previa de hojas sin alumno:** pasar `questionExceptions` y calcular con el area del alumno sugerido. Pruebas en `provisionalMatches.test.js`.
4. **Preflight:** advertir alumnos sin area en simulacro por areas.
5. Exportar siempre todo el area (no la lista filtrada) y agregar excepciones al PDF y marca de DNI corregido al detalle.
6. Proteger procesos del historial: no permitir confirmar/deshacer/recalcular sobre un proceso reabierto con otros datos cargados.
7. Decidir con Admision: empates, y si las correcciones/excepciones deben limpiarse al iniciar un nuevo proceso.
8. **Ensayo completo** con padron real de 5,500 y sus `.dat`: cargar, calificar, revisar, guardar historial, reabrir y exportar Excel/PDF.

Verificacion despues de cada cambio: `npm run test`, `npm run build` (frontend) y `..\venv\Scripts\python.exe manage.py test` (backend). Documentar cada cambio en `docs/changelog/`.

## 6. Notas de la sesion

- La auditoria se hizo con tres subagentes en paralelo; dos fallaron por cuota (error 429) y solo termino el de calificacion/reportes. Faltan por auditar a fondo: **carga de padron CEPREUNA y archivos .dat** (normalizacion de tildes en areas, ceros a la izquierda en DNI, multiples .dat por aula) y **backend** (bulk_create en SQLite, bloqueos, aislamiento `created_by`, longitudes de campos).
- JWT: access token de 8 h y refresh de 30 dias (`settings.py:189-195`); falta confirmar si el frontend refresca solo el token.
- Padron oficial de referencia (julio 2026): 5,555 inscritos, 44 programas; Sociales 2,550, Ingenierias 1,619, Biomedicas 1,386.

## 7. Estado al 2026-12-10

Corregido y subido a `main` (detalle en `docs/changelog/2026-12-10-*.md`):

| Punto | Estado |
|---|---|
| 3.1 Limite de 2.5 MB | **Descartado.** DRF lee el JSON del stream y el limite no aplica; las pruebas con 5,555 inscritos y 6,000 resultados lo confirman. Igual se aligero el historial (~63 MB a ~2.6 MB). |
| 3.1 Padron sin aviso en pantalla | Corregido: aviso de error al leer o guardar cualquier dato operativo. |
| 3.2 Vista previa de hojas sin alumno | Corregido: area del alumno sugerido, excepciones aplicadas y ranking de su area. |
| 1. Alumnos sin area | Aviso en el preflight con sus DNI (advertencia, no bloqueo). Siguen sin aparecer en resultados si no se corrige el padron. |
| 15. "Deshacer" oculto | Corregido: visible siempre que la correccion este confirmada. |
| 24. PDF sin excepciones | Corregido: tabla de excepciones aplicadas en los PDF del area y de todo el simulacro. |
| 25. Detalle sin marca de DNI corregido | Corregido en pantalla y en el PDF individual. |
| 27. Exportar con filtro recortaba el reporte | Corregido: Excel y PDF del area siempre completos. |

Sigue pendiente: hallazgos 2 a 14, 16 a 23, 26 y 28 a 30, y la auditoria de la carga del padron, los `.dat` y el backend (seccion 6). Los que mas afectan la operacion del simulacro: 5 (empates), 17 (correcciones y excepciones de procesos anteriores), 18 (sobrescribir un proceso reabierto) y 4 ("Limpiar resultados" cambia el modo). El ensayo con datos reales esta en `docs/ensayo-simulacro-cepreuna.md`.
