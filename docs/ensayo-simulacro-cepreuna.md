# Ensayo completo: Simulacro CEPREUNA por areas

Lista para ensayar de punta a punta con el **padron real (~5,555 inscritos)** y los **`.dat` reales** antes del simulacro. Cada paso dice que hacer y que comprobar. Anotar el resultado en la tabla del final.

Referencia del padron oficial (julio 2026): 5,555 inscritos, 44 programas. Sociales 2,550, Ingenierias 1,619, Biomedicas 1,386.

## 0. Preparacion

- [ ] Codigo al dia: `git pull` en `main` (incluye los cambios del 2026-12-10).
- [ ] Copia de `backend/db.sqlite3` antes de empezar (el ensayo escribe en la base).
- [ ] Migraciones aplicadas: desde `backend/`, `..\venv\Scripts\python.exe manage.py migrate`.
- [ ] Backend y frontend iniciados (`dev.bat`). Recarga forzada del navegador (Ctrl+Shift+R).
- [ ] Entrar con el usuario que se usara el dia del simulacro.
- [ ] **Correcciones de DNI y excepciones de pregunta de simulacros anteriores:** siguen activas en el proceso nuevo (hallazgo 17 de la auditoria). Revisar Resultados > Excepciones y Revision > Hojas sin alumno; deshacer las que no correspondan a este examen.
- [ ] Tener a mano: padron `.xlsx`, todos los `.dat` (identificadores y respuestas, todas las aulas), las claves por area y tipo, y la plantilla de ponderacion de cada area.
- [ ] Anotar el SHA-256 de cada archivo (`Get-FileHash archivo.dat` en PowerShell), para compararlo despues con el que muestra la aplicacion.

## 1. Crear el proceso

- [ ] Nuevo proceso, camino **Simulacro por areas**, con el nombre definitivo.
- [ ] El camino se ve igual en claves, ponderaciones, calculo y resultados.

## 2. Paso 1: padron

- [ ] Cargar el `.xlsx`. El total coincide con el padron oficial (5,555 o el numero vigente).
- [ ] **No aparece ningun aviso rojo** "No se pudo guardar el padron en el servidor". Si aparece, no seguir: revisar el backend.
- [ ] **Recargar la pagina (F5)** y comprobar que el padron sigue cargado con el mismo total. Asi se confirma que se guardo en la base.
- [ ] Panel de verificacion: revisar DNI observados (vacios, incompletos, duplicados) y areas desconocidas.
- [ ] Ninguna fila sin area. Si hay, corregir ahora: en el simulacro por areas no se califican.
- [ ] Los DNI con cero a la izquierda se ven con 8 digitos.

## 3. Paso 2: identificadores

- [ ] Cargar **todos** los `.dat` de identificadores (todas las aulas). El SHA-256 mostrado coincide con el anotado.
- [ ] Sin aviso rojo de guardado. Recargar y comprobar que siguen.
- [ ] Revisar **Ver DNI sin alumno (N)**: anotar N y revisar las pistas de "posible alumno".
- [ ] Revisar duplicados de litho o DNI.

## 4. Paso 3: respuestas

- [ ] Cargar **todos** los `.dat` de respuestas. SHA-256 coincide.
- [ ] Sin aviso rojo de guardado ni el aviso "Las respuestas guardadas no coinciden con el archivo".
- [ ] Recargar y comprobar que siguen.
- [ ] Total de hojas = total esperado de examenes rendidos (comparar con el acta de aulas).
- [ ] Abrir la cartilla de 2 o 3 hojas al azar y compararla con la hoja fisica.

## 5. Paso 4: claves y ponderaciones

- [ ] Cargar la clave de **cada area** (Sociales, Ingenierias, Biomedicas) y tipo. Sin claves duplicadas.
- [ ] Revisar la cartilla de cada clave contra la clave oficial.
- [ ] Cada area tiene su plantilla, que suma exactamente el total de preguntas (60).
- [ ] Valores CEPREUNA: correcta, incorrecta y blanco segun el reglamento del simulacro.

## 6. Calcular

- [ ] Abrir **Calcular puntajes**. En "Validacion antes de calcular", leer **todas** las advertencias, en especial:
  - "Postulantes sin area": debe ser 0.
  - "Sin respuesta .dat": alumnos que faltaron (es normal tener algunos).
  - "Respuestas sin postulante": hojas cuyo DNI no esta en el padron.
- [ ] **Calificar todas** las areas. Ningun area queda "no calculada".
- [ ] Por area, calificados + no calificados = inscritos del area.
- [ ] Anotar el tiempo que tarda el calculo (referencia: ~1 s para tres areas).
- [ ] Sin aviso rojo "No se pudo guardar el proceso en el historial".

## 7. Revisar resultados

- [ ] En cada area, abrir Revision > **Hojas sin alumno**:
  - Cada sugerencia muestra el area del alumno y su puntaje provisional.
  - Un alumno sugerido de **otra area** tambien se puede confirmar (era un fallo, ya corregido).
  - Confirmar una correccion **verificada con la hoja fisica**: el alumno entra al ranking con la marca "DNI corregido".
  - **Deshacer** esa correccion: sale del ranking. Volver a confirmarla si corresponde.
- [ ] Revisar **Respuestas incompletas** y **Otras incidencias**.
- [ ] Si hay una pregunta a anular: registrar la excepcion con motivo y documento. El ranking se recalcula.
- [ ] Revisar a mano 3 alumnos (detalle del alumno): el puntaje del detalle = el del ranking; el DNI corregido muestra "la hoja decia X".
- [ ] **Empates:** revisar si hay puntajes iguales. Hoy se desempata por orden alfabetico, con puestos distintos. Confirmar con Admision si eso es lo correcto (pendiente, hallazgo 5).

## 8. Guardar y reabrir el historial

- [ ] Guardar. Sin aviso rojo.
- [ ] Recargar la pagina y abrir el proceso desde Historial: mismos calificados, puntajes y puestos por area.
- [ ] **No** confirmar, deshacer ni recalcular sobre un proceso reabierto si los Pasos 1-4 tienen otros datos cargados: sobrescribe el proceso guardado (hallazgo 18, pendiente).
- [ ] Al reabrir, la pestana "Respuestas incompletas" puede salir vacia (hallazgo 19, pendiente): no es un error de calificacion.

## 9. Exportar reportes

- [ ] **Excel area actual** de cada area: todas las filas del area, aunque haya filtros activos en pantalla.
- [ ] **PDF area actual**: ranking completo y, si hubo anulaciones, la tabla "Excepciones de pregunta aplicadas".
- [ ] **Excel y PDF de todo el simulacro**: las tres areas, con sus totales.
- [ ] DNI corregidos marcados "(corregido)" en los PDF.
- [ ] Hoja "Resumen" del Excel: huellas SHA-256 de configuracion y datos.
- [ ] Anotar el tiempo de generacion del PDF de todo el simulacro (puede tardar unos segundos sin indicador de carga).

## 10. Repetibilidad

- [ ] Recalcular sin cambiar nada: mismas huellas SHA-256 y mismos puestos.
- [ ] Comparar 10 puntajes al azar con un calculo manual o con el sistema anterior, si existe.

## Registro del ensayo

| Paso | Resultado (OK / falla) | Observacion |
|---|---|---|
| 0. Preparacion | | |
| 1. Proceso | | |
| 2. Padron | | Total cargado: |
| 3. Identificadores | | DNI sin alumno: |
| 4. Respuestas | | Hojas: |
| 5. Claves y plantillas | | |
| 6. Calculo | | Tiempo: |
| 7. Revision | | Correcciones: / Excepciones: |
| 8. Historial | | |
| 9. Reportes | | Tiempo PDF: |
| 10. Repetibilidad | | |

Fecha del ensayo: ____  Responsable: ____

## Pendientes conocidos al 2026-12-10

De la auditoria (`docs/auditoria-simulacro-cepreuna-2026-12-03.md`), sin corregir todavia:

- Empates: orden alfabetico con puestos distintos (decision de Admision).
- Correcciones y excepciones de simulacros anteriores siguen activas en el proceso nuevo (decidir si se limpian).
- Reabrir un proceso del historial y confirmar, deshacer o recalcular con otros datos cargados lo sobrescribe.
- "Limpiar resultados" puede cambiar el modo del proceso a "por areas".
- Histograma de estadisticas con escala fija 0-101 (no sirve para la escala CEPREUNA).
- Sin indicador de carga al exportar PDF grandes.
