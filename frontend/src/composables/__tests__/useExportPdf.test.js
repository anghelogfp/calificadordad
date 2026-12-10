import { beforeEach, describe, expect, it, vi } from 'vitest'

const autoTableCalls = []

function makeFakeDoc() {
  const base = {
    internal: {
      pageSize: { getWidth: () => 210, getHeight: () => 297 },
      getNumberOfPages: () => 1,
    },
    lastAutoTable: { finalY: 100 },
    getTextWidth: () => 10,
    splitTextToSize: (text) => [text],
  }
  return new Proxy(base, {
    get: (target, prop) => (prop in target ? target[prop] : () => {}),
  })
}

vi.mock('@/utils/exportLoaders', () => ({
  loadExcelExportDeps: vi.fn(),
  loadPdfExportDeps: vi.fn(async () => ({
    jsPDF: function FakePdf() { return makeFakeDoc() },
    autoTable: (_doc, options) => { autoTableCalls.push(options) },
  })),
}))

const { useExport } = await import('../useExport')

const row = (position, dni, extra = {}) => ({
  position, dni, paterno: 'P', materno: 'M', nombres: 'N', area: 'General', programa: '',
  score: 100, answersRaw: 'A', ...extra,
})

const summary = { timestamp: '2026-10-22T12:00:00.000Z', plantillaName: 'Sociales', correctValue: 10, incorrectValue: 0, blankValue: 2 }

function dniCells() {
  return autoTableCalls.flatMap((call) => (call.body || []).map((cells) => cells[1]))
}

beforeEach(() => { autoTableCalls.length = 0 })

describe('PDF de resultados y la marca de DNI corregido', () => {
  it('identifica en la celda del DNI a las hojas corregidas y confirmadas', async () => {
    const exporter = useExport()

    await exporter.exportScoresToPdf(
      [row(1, '11111111'), row(2, '63737500', { dniCorregido: true, dniOriginal: '63735500' })],
      { statsByArea: new Map() },
      'Simulacro',
      { processType: 'simulacro', area: 'General', areaSummary: summary },
    )

    expect(dniCells()).toEqual(['11111111', '63737500 (corregido)'])
  })

  it('no agrega nada cuando no hay correcciones', async () => {
    const exporter = useExport()

    await exporter.exportScoresToPdf(
      [row(1, '11111111'), row(2, '22222222')],
      { statsByArea: new Map() },
      'Simulacro',
      { processType: 'simulacro', area: 'General', areaSummary: summary },
    )

    expect(dniCells()).toEqual(['11111111', '22222222'])
  })

  it('también lo marca en el PDF de todo el simulacro', async () => {
    const exporter = useExport()

    await exporter.exportSimulacroAreasToPdf(
      { General: { summary, results: [row(1, '63737500', { dniCorregido: true, dniOriginal: '63735500' })] } },
      'Simulacro',
      { statsByArea: new Map() },
    )

    expect(dniCells()).toContain('63737500 (corregido)')
  })
})

describe('PDF de resultados y las excepciones de pregunta', () => {
  const exceptions = [
    { area: '', tipo: 'P', questionNumber: 12, type: 'ANULADA_OTORGAR', validAnswers: '', reason: 'Mal formulada', documentRef: 'Acta 3', status: 'applied' },
    { area: '', tipo: 'P', questionNumber: 5, type: 'CLAVE_MULTIPLE', validAnswers: 'BD', reason: 'Dos correctas', documentRef: 'Acta 3', status: 'applied' },
    { area: '', tipo: 'P', questionNumber: 30, type: 'ANULADA_EXCLUIR', validAnswers: '', reason: 'Clave anterior', documentRef: '', status: 'outdated' },
  ]
  const exceptionTable = () => autoTableCalls.find((call) => call.head?.[0]?.[0] === 'Pregunta')

  it('lista bajo el ranking solo las excepciones aplicadas, ordenadas por pregunta', async () => {
    await useExport().exportScoresToPdf(
      [row(1, '11111111')],
      { statsByArea: new Map() },
      'Simulacro',
      { processType: 'simulacro', area: 'General', areaSummary: { ...summary, questionExceptions: exceptions } },
    )

    expect(exceptionTable().body).toEqual([
      [5, 'General P', 'Varias respuestas válidas (B, D)', 'Dos correctas', 'Acta 3'],
      [12, 'General P', 'Anulada: el punto es para todos', 'Mal formulada', 'Acta 3'],
    ])
  })

  it('no agrega la tabla si no hay excepciones aplicadas', async () => {
    await useExport().exportScoresToPdf(
      [row(1, '11111111')],
      { statsByArea: new Map() },
      'Simulacro',
      { processType: 'simulacro', area: 'General', areaSummary: { ...summary, questionExceptions: [exceptions[2]] } },
    )

    expect(exceptionTable()).toBeUndefined()
  })

  it('en el PDF de todo el simulacro las muestra en cada área', async () => {
    await useExport().exportSimulacroAreasToPdf(
      {
        Sociales: { summary: { ...summary, questionExceptions: [{ ...exceptions[0], area: 'Sociales' }] }, results: [row(1, '11111111')] },
        Ingeniería: { summary, results: [row(1, '22222222')] },
      },
      'Simulacro',
      { statsByArea: new Map() },
    )

    const tables = autoTableCalls.filter((call) => call.head?.[0]?.[0] === 'Pregunta')
    expect(tables).toHaveLength(1)
    expect(tables[0].body[0].slice(0, 2)).toEqual([12, 'SOCIALES P'])
  })
})
