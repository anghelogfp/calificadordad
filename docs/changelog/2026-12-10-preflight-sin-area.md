# Preflight: postulantes sin area en el simulacro por areas

## Problema

En el simulacro por areas, un postulante con el area vacia en el padron no entraba al calculo de ninguna area y tampoco aparecia en "no calificados". El aviso `missingArea` solo existia para la convocatoria real.

## Cambios

- `domain/calification/preflight.js`: el aviso `missingArea` tambien sale en el simulacro por areas, salvo en el caso de respaldo (un area sin postulantes que toma a los que no tienen area). Indica cuantos son, que no se calificaran en ninguna area y los primeros 5 DNI (o el nombre si no hay DNI), para corregirlos en el Paso 1.
- Es una advertencia, no un bloqueo, igual que en la convocatoria real: unas pocas filas sin area no detienen el simulacro. Como el aviso no depende del area, aparece en la validacion del modal sea cual sea el area elegida.

## Pruebas

- `preflight.test.js`: aviso con 7 postulantes sin area (muestra 5 DNI "y 2 mas"), aviso al validar otra area y sin aviso en el simulacro general. Las dos primeras fallan sin el cambio.

## Limites conocidos

- Despues del calculo esos postulantes siguen sin aparecer en los resultados ni en "no calificados". El aviso es para corregir el padron antes de calcular.
