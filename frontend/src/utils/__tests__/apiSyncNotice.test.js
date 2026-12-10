import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useToast } from '@/composables/useToast'

vi.mock('@/utils/apiFetch', () => ({ apiFetch: vi.fn() }))

import { apiFetch } from '@/utils/apiFetch'
import { httpError, notifyApiLoadError, notifyApiSaveError } from '../apiSyncNotice'
import { useArchives } from '@/composables/useArchives'

const { toasts } = useToast()

function jsonResponse(data, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => data }
}

beforeEach(() => {
  toasts.value = []
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  apiFetch.mockReset()
})

describe('apiSyncNotice', () => {
  it('un guardado fallido muestra un error en pantalla con la causa', () => {
    notifyApiSaveError('el padrón', httpError({ status: 400 }))
    expect(toasts.value).toHaveLength(1)
    expect(toasts.value[0].type).toBe('error')
    expect(toasts.value[0].message).toContain('No se pudo guardar el padrón en el servidor (HTTP 400)')
    expect(toasts.value[0].message).toContain('no recargues la página')
  })

  it('traduce el error de red del navegador', () => {
    notifyApiSaveError('las respuestas', new TypeError('Failed to fetch'))
    expect(toasts.value[0].message).toContain('(sin conexión con el servidor)')
  })

  it('una carga fallida avisa que lo cargado no se guardará', () => {
    notifyApiLoadError('el padrón', new Error('HTTP 500'))
    expect(toasts.value[0].type).toBe('error')
    expect(toasts.value[0].message).toContain('No se pudo leer el padrón del servidor (HTTP 500)')
    expect(toasts.value[0].message).toContain('no se guardará')
  })

  it('permite indicar otra consecuencia', () => {
    notifyApiLoadError('las excepciones de pregunta', new Error('HTTP 500'), 'calification', 'No califiques.')
    expect(toasts.value[0].message).toMatch(/\(HTTP 500\)\. No califiques\.$/)
  })
})

describe('useArchives con la API', () => {
  it('si el servidor rechaza el padrón, lo avisa en pantalla', async () => {
    apiFetch.mockResolvedValueOnce(jsonResponse([]))
    const archives = useArchives()
    await archives.initializeArchives()
    expect(archives.apiReady.value).toBe(true)

    apiFetch.mockResolvedValueOnce(jsonResponse({ detail: 'error' }, 400))
    await archives.syncArchivesToApi()

    expect(apiFetch).toHaveBeenLastCalledWith('/candidatos/bulk_replace/', expect.any(Object))
    expect(toasts.value.map(t => t.message).join(' ')).toContain('No se pudo guardar el padrón en el servidor (HTTP 400)')
  })

  it('si la carga inicial falla, lo avisa en pantalla', async () => {
    apiFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const archives = useArchives()
    await archives.initializeArchives()

    expect(archives.apiReady.value).toBe(false)
    expect(toasts.value.map(t => t.message).join(' ')).toContain('No se pudo leer el padrón del servidor (sin conexión con el servidor)')
  })
})
