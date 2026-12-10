# Exportar siempre el area completa

## Problema

En el paso de resultados, "Exportar Excel area actual", "Exportar PDF area actual" y "PDF de ingresantes" usaban `localFilteredResults`: la lista ya recortada por la busqueda (DNI o nombre) y por los filtros de programa o estado. Si habia un filtro activo, el reporte salia incompleto sin ningun aviso.

## Cambios

- `ScoresTab.vue`: las tres exportaciones usan `calificationResults`, todos los resultados del area. La busqueda y los filtros solo cambian lo que se ve en pantalla.
- "Exportar Excel/PDF todo el simulacro" ya usaba `activeProcess.areas` completo y no cambia.

## Pruebas

- `ScoresTab.test.js`: con busqueda y filtro de programa activos, el Excel y el PDF reciben las 3 filas del area. Falla sin el cambio.

## Limites conocidos

- No hay opcion para exportar solo lo filtrado.
