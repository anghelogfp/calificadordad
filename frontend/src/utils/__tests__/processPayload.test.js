import { describe, it, expect } from 'vitest'
import { buildProcessPayload } from '../processPayload'

function makeRow(i, area) {
  return {
    dni: String(70000000 + i),
    paterno: 'APELLIDOPATERNO',
    materno: 'APELLIDOMATERNO',
    nombres: 'NOMBRE COMPLETO',
    area,
    programa: 'INGENIERIA DE SISTEMAS',
    score: 512.5,
    position: i + 1,
    positionInPrograma: i + 1,
    isIngresante: false,
    answersRaw: 'A'.repeat(60),
    correctAnswersRaw: 'B'.repeat(60),
    aula: '101',
    tipo: 'P',
    litho: String(100000 + i),
    corId: String(i),
    dniCorregido: false,
    dniOriginal: '',
    exceptionsApplied: [],
    questionDetails: Array.from({ length: 60 }, (_, q) => ({
      index: q, answer: 'A', key: 'B', status: 'incorrect', weight: 3.5, score: 0, subject: 'MATEMATICA',
    })),
    subjectBreakdown: [{ subject: 'MATEMATICA', score: 10, correct: 1 }],
  }
}

function makeProcess(perArea) {
  const areas = {}
  for (const area of ['SOCIALES', 'INGENIERIAS', 'BIOMEDICAS']) {
    areas[area] = {
      summary: {
        timestamp: '2026-12-10T10:00:00Z',
        correctValue: 10,
        totalCandidates: perArea,
        noCalificados: [{ dni: '1', reason: 'Sin respuesta' }],
        questionExceptions: [{ question: 5, mode: 'annul-point' }],
        configSha256: 'a'.repeat(64),
        extraneousUiState: { big: 'x'.repeat(1000) },
      },
      results: Array.from({ length: perArea }, (_, i) => makeRow(i, area)),
    }
  }
  return { id: 'proc-1', name: 'Simulacro', type: 'simulacro', simulacroScope: 'areas', areas }
}

describe('buildProcessPayload', () => {
  it('conserva los campos que guarda el backend y quita el detalle por pregunta', () => {
    const payload = buildProcessPayload(makeProcess(2))
    const row = payload.areas.SOCIALES.results[0]
    expect(row.dni).toBe('70000000')
    expect(row.answersRaw).toHaveLength(60)
    expect(row.exceptionsApplied).toEqual([])
    expect(row).not.toHaveProperty('questionDetails')
    expect(row).not.toHaveProperty('subjectBreakdown')

    const summary = payload.areas.SOCIALES.summary
    expect(summary.noCalificados).toHaveLength(1)
    expect(summary.questionExceptions).toHaveLength(1)
    expect(summary.configSha256).toHaveLength(64)
    expect(summary).not.toHaveProperty('extraneousUiState')

    expect(payload).toMatchObject({ local_id: 'proc-1', name: 'Simulacro', type: 'simulacro', simulacroScope: 'areas' })
  })

  it('usa el nombre personalizado si se indica', () => {
    expect(buildProcessPayload(makeProcess(1), 'Otro nombre').name).toBe('Otro nombre')
  })

  it('con ~5,500 calificados en tres areas el cuerpo queda muy por debajo del limite del servidor', () => {
    const process = makeProcess(1850)
    const full = JSON.stringify(process).length
    const slim = JSON.stringify(buildProcessPayload(process)).length
    expect(slim).toBeLessThan(full / 10)
    expect(slim).toBeLessThan(10 * 1024 * 1024)
  })
})
