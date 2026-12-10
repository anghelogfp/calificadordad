// Arma el cuerpo de POST /procesos/ solo con los campos que guarda el backend
// (backend/resultados/views.py → ProcesoCalificacionViewSet.create).
// Los detalles por pregunta (questionDetails, subjectBreakdown) se recalculan al
// abrir el detalle de un alumno; enviarlos multiplica el tamaño (~63 MB con 5,500).

const SUMMARY_FIELDS = [
  'timestamp', 'correctValue', 'incorrectValue', 'blankValue',
  'plantillaId', 'plantillaName', 'plantillaSnapshot',
  'totalCandidates', 'missingResponses', 'missingKeys', 'duplicateResponses',
  'invalidCandidates', 'missingPrograms', 'invalidResponseTypes',
  'unlinkedResponses', 'sheetsWithoutCandidate', 'dniCorrectionsApplied',
  'noCalificados', 'questionExceptions', 'configSha256', 'dataSha256',
  'totalWeight', 'answersLength',
]

const RESULT_FIELDS = [
  'dni', 'paterno', 'materno', 'nombres', 'area', 'programa',
  'score', 'position', 'positionInPrograma', 'isIngresante',
  'answersRaw', 'correctAnswersRaw', 'aula', 'tipo', 'litho', 'corId',
  'dniCorregido', 'dniOriginal', 'exceptionsApplied',
]

function pick(source, fields) {
  const out = {}
  if (!source || typeof source !== 'object') return out
  for (const field of fields) {
    if (source[field] !== undefined) out[field] = source[field]
  }
  return out
}

export function buildProcessPayload(process, name) {
  const areas = {}
  for (const [areaName, areaData] of Object.entries(process?.areas || {})) {
    areas[areaName] = {
      summary: pick(areaData?.summary, SUMMARY_FIELDS),
      results: (areaData?.results || []).map(row => pick(row, RESULT_FIELDS)),
    }
  }
  return {
    local_id: process.id,
    name: name || process.name,
    type: process.type || 'simulacro',
    simulacroScope: process.simulacroScope || '',
    areas,
  }
}
