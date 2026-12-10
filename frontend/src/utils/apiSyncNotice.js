import { useToast } from '@/composables/useToast'

// Avisos en pantalla cuando los datos operativos no llegan a la BD.
// Antes estos fallos solo iban a console.warn: la tabla parecía cargada pero
// quedaba solo en la memoria del navegador y se perdía al recargar.

const TOAST_MS = 12000

function reasonOf(error) {
  const msg = String(error?.message || '').trim()
  if (!msg || /failed to fetch|networkerror|load failed/i.test(msg)) return 'sin conexión con el servidor'
  return msg
}

/** La carga inicial falló: lo que se cargue después no se guardará en el servidor. */
export function notifyApiLoadError(
  what,
  error,
  tag = 'api',
  consequence = 'Lo que cargues no se guardará: recarga la página cuando el servidor esté disponible.',
) {
  console.warn(`[${tag}] API no disponible, manteniendo estado local en memoria:`, error)
  useToast().showToast(
    `No se pudo leer ${what} del servidor (${reasonOf(error)}). ${consequence}`,
    'error',
    TOAST_MS,
  )
}

/** Un guardado falló: los cambios solo están en este navegador. */
export function notifyApiSaveError(what, error, tag = 'api') {
  console.warn(`[${tag}] No se pudo sincronizar con API:`, error)
  useToast().showToast(
    `No se pudo guardar ${what} en el servidor (${reasonOf(error)}). ` +
    'Los cambios solo están en este navegador: no recargues la página; se reintentará con el próximo cambio.',
    'error',
    TOAST_MS,
  )
}

/** Error con el código HTTP, para mostrar la causa en el aviso. */
export function httpError(res) {
  return new Error(`HTTP ${res.status}`)
}
