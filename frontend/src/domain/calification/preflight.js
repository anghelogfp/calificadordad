import { normalizeArea, normalizeAreaStrict, stripDigits } from '@/utils/helpers'
import { classifyExceptionsInScope } from './questionExceptions'
import {
  buildDniCounts,
  getCandidateDniIssue,
  REAL_TEST_TYPES,
  GENERAL_SIMULACRO_AREA,
} from '@/utils/calificationHelpers'

export function buildCalificationPreflight({
  area,
  processType,
  simulacroScope,
  archiveRows = [],
  responsesRows = [],
  answerKeyRows = [],
  responsesByDni = new Map(),
  areaList = [],
  questionExceptions = [],
  answersLength,
} = {}) {
  const isRealProcess = processType === 'real'
  const isGeneralSimulacro = !isRealProcess && simulacroScope === 'general'
  const normalizedArea = isGeneralSimulacro
    ? GENERAL_SIMULACRO_AREA
    : normalizeArea(area, areaList)
  const dniCounts = buildDniCounts(archiveRows)

  const candidates = isGeneralSimulacro
    ? archiveRows
    : archiveRows.filter(r => normalizeAreaStrict(r.area, areaList) === normalizedArea)

  const unknownAreaCandidates = isGeneralSimulacro
    ? []
    : archiveRows.filter(r => r.area?.trim() && !normalizeAreaStrict(r.area, areaList))

  const unassignedCandidates = archiveRows.filter(r => !r.area?.trim())
  const usingFallback = !isRealProcess && candidates.length === 0 && unassignedCandidates.length > 0
  const effectiveCandidates = usingFallback ? unassignedCandidates : candidates

  const withoutResponse = effectiveCandidates.filter(c => {
    const dni = stripDigits(c.dni)
    return !responsesByDni.has(dni) || responsesByDni.get(dni).length === 0
  })
  const duplicatedResponses = effectiveCandidates.filter(c => {
    const dni = stripDigits(c.dni)
    return dni && (responsesByDni.get(dni) || []).length > 1
  })
  const invalidDniCandidates = effectiveCandidates.filter(c => getCandidateDniIssue(c, dniCounts))

  const allDnisInPadron = new Set(archiveRows.map(r => stripDigits(r.dni)))
  const orphanResponses = [...responsesByDni.entries()].filter(([dni]) => !allDnisInPadron.has(dni))

  const areaAnswerKeys = answerKeyRows.filter(
    k => k.area?.trim() && normalizeArea(k.area, areaList) === normalizedArea
  )
  const generalAnswerKeys = answerKeyRows.filter(k => !k.area?.trim())
  const keyTypeCounts = new Map()
  areaAnswerKeys.forEach((key) => {
    const tipo = (key.tipo || '').trim().toUpperCase().slice(0, 1) || 'sin tipo'
    keyTypeCounts.set(tipo, (keyTypeCounts.get(tipo) || 0) + 1)
  })
  const duplicatedKeyTypes = [...keyTypeCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([tipo]) => tipo)
  const keyTypes = new Set([...keyTypeCounts.keys()].filter(tipo => tipo !== 'sin tipo'))
  const missingRealKeyTypes = REAL_TEST_TYPES.filter(tipo => !keyTypes.has(tipo))
  const hasAnswerKeys = isRealProcess
    ? missingRealKeyTypes.length === 0
    : isGeneralSimulacro
      ? generalAnswerKeys.length === 1
      : areaAnswerKeys.length > 0

  const unlinked = archiveRows.length > 0
    ? responsesRows.filter(r => !stripDigits(r.dni)).length
    : 0

  const missingTipoResponses = isRealProcess
    ? effectiveCandidates.filter((candidate) => {
      const dni = stripDigits(candidate.dni)
      const responseList = responsesByDni.get(dni) || []
      return responseList.some(r => !(r.tipo || '').trim())
    }).length
    : 0

  const invalidTipoResponses = isRealProcess
    ? effectiveCandidates.filter((candidate) => {
      const dni = stripDigits(candidate.dni)
      const responseList = responsesByDni.get(dni) || []
      return responseList.some((row) => {
        const tipo = (row.tipo || '').trim().toUpperCase().slice(0, 1)
        return tipo && !REAL_TEST_TYPES.includes(tipo)
      })
    }).length
    : 0

  const items = [
    {
      key: 'candidates',
      label: 'Postulantes en el padrón',
      value: effectiveCandidates.length,
      status: effectiveCandidates.length > 0 ? 'ok' : 'error',
      detail: effectiveCandidates.length === 0 ? 'No hay postulantes para esta área en el padrón.' : null,
    },
  ]

  if (usingFallback) {
    items.push({
      key: 'noArea',
      label: 'Sin área asignada',
      value: unassignedCandidates.length,
      status: 'warn',
      detail: `El padrón no tiene columna de área — se incluirán los ${unassignedCandidates.length} postulante(s) sin área en el cálculo.`,
    })
  }

  // Sin área en el padrón, fuera del caso de respaldo: no entran al cálculo de ninguna área
  // ni aparecen como no calificados. Se avisa con sus DNI para corregir el padrón (Paso 1).
  if (!isGeneralSimulacro && !usingFallback && unassignedCandidates.length > 0) {
    const sample = unassignedCandidates
      .slice(0, 5)
      .map(c => stripDigits(c.dni) || [c.paterno, c.nombres].filter(Boolean).join(' ') || 'sin DNI')
    const more = unassignedCandidates.length > sample.length ? ` y ${unassignedCandidates.length - sample.length} más` : ''
    items.push({
      key: 'missingArea',
      label: 'Postulantes sin área',
      value: unassignedCandidates.length,
      status: 'warn',
      detail: `${unassignedCandidates.length} postulante(s) sin área en el padrón no se calificarán en ninguna área `
        + `ni aparecerán como no calificados hasta asignarles su área en el Paso 1: ${sample.join(', ')}${more}.`,
    })
  }

  if (unknownAreaCandidates.length > 0) {
    items.push({
      key: 'unknownArea',
      label: 'Postulantes con área desconocida',
      value: unknownAreaCandidates.length,
      status: 'error',
      detail: `${unknownAreaCandidates.length} postulante(s) tienen un área que no coincide con la configuración. Corrige el padrón antes de calificar.`,
    })
  }

  if (isGeneralSimulacro && generalAnswerKeys.length !== 1) {
    items.push({
      key: 'generalAnswerKeyScope',
      label: 'Clave general única',
      value: generalAnswerKeys.length,
      status: 'error',
      detail: generalAnswerKeys.length === 0
        ? 'El simulacro general requiere una clave sin área asignada; no se usarán claves de área como reemplazo.'
        : `Se encontraron ${generalAnswerKeys.length} claves generales. Conserva solo una antes de calcular.`,
    })
  }

  if (!isGeneralSimulacro && duplicatedKeyTypes.length > 0) {
    items.push({
      key: 'duplicatedAnswerKeys',
      label: 'Claves duplicadas',
      value: duplicatedKeyTypes.length,
      status: 'error',
      detail: `Hay más de una clave para ${normalizedArea} y tipo ${duplicatedKeyTypes.join(', ')}. Conserva una única clave por alcance.`,
    })
  }

  items.push(
    {
      key: 'answerKeys',
      label: isRealProcess ? 'Claves P/Q/R/S/T' : 'Claves de respuestas',
      value: hasAnswerKeys ? 'Disponibles' : 'No encontradas',
      status: hasAnswerKeys ? 'ok' : 'error',
      detail: !hasAnswerKeys
        ? (isRealProcess
          ? `Faltan claves para ${normalizedArea}: ${missingRealKeyTypes.join(', ')}.`
          : 'No se encontraron claves para esta área. Sin claves no es posible calificar.')
        : null,
    },
    {
      key: 'invalidDni',
      label: 'DNI observado en padrón',
      value: invalidDniCandidates.length,
      status: invalidDniCandidates.length === 0 ? 'ok' : 'warn',
      detail: invalidDniCandidates.length > 0
        ? `${invalidDniCandidates.length} postulante(s) con DNI vacío, incompleto o duplicado quedarán como no calificados.`
        : null,
    },
    {
      key: 'withoutResponse',
      label: 'Sin respuesta .dat',
      value: withoutResponse.length,
      status: withoutResponse.length === 0 ? 'ok' : 'warn',
      detail: withoutResponse.length > 0
        ? `${withoutResponse.length} postulante(s) no tienen respuesta cargada y no se calificarán.`
        : null,
    },
    {
      key: 'duplicatedResponses',
      label: 'Respuestas duplicadas',
      value: duplicatedResponses.length,
      status: duplicatedResponses.length === 0 ? 'ok' : 'warn',
      detail: duplicatedResponses.length > 0
        ? `${duplicatedResponses.length} postulante(s) tienen más de una respuesta .dat y no se calificarán.`
        : null,
    },
    {
      key: 'orphan',
      label: 'Respuestas sin postulante',
      value: orphanResponses.length,
      status: orphanResponses.length === 0 ? 'ok' : 'warn',
      detail: orphanResponses.length > 0
        ? `${orphanResponses.length} respuesta(s) .dat no coinciden con ningún DNI del padrón.`
        : null,
    },
  )

  if (unlinked > 0) {
    items.push({
      key: 'unlinked',
      label: 'Respuestas sin DNI',
      value: unlinked,
      status: 'warn',
      detail: `${unlinked} respuesta(s) sin DNI vinculado (no se calificarán).`,
    })
  }

  if (missingTipoResponses > 0) {
    items.push({
      key: 'missingTipo',
      label: 'Respuestas sin tipo',
      value: missingTipoResponses,
      status: 'warn',
      detail: 'Estos postulantes quedarán como no calificados porque el modo real requiere tipo P, Q, R, S o T.',
    })
  }

  if (invalidTipoResponses > 0) {
    items.push({
      key: 'invalidTipo',
      label: 'Respuestas con tipo inválido',
      value: invalidTipoResponses,
      status: 'warn',
      detail: `Estos postulantes quedarán como no calificados: el tipo debe ser ${REAL_TEST_TYPES.join(', ')}.`,
    })
  }

  if (isRealProcess) {
    const sinPrograma = effectiveCandidates.filter(c => !c.programa?.trim()).length
    if (sinPrograma > 0) {
      items.push({
        key: 'sinPrograma',
        label: 'Sin programa de estudios',
        value: sinPrograma,
        status: 'warn',
        detail: sinPrograma === effectiveCandidates.length
          ? 'Ningún postulante tiene programa asignado. Quedarán como no calificados hasta corregir el padrón.'
          : `${sinPrograma} postulante(s) sin programa quedarán como no calificados.`,
      })
    }
  }

  const exceptions = classifyExceptionsInScope({
    exceptions: questionExceptions,
    keyRows: answerKeyRows,
    answersLength,
    areaList,
    calculationArea: normalizedArea,
    generalSimulacro: isGeneralSimulacro,
  })
  const invalidExceptions = exceptions.filter((exception) => exception.status === 'invalid')
  const staleExceptions = exceptions.filter((exception) => exception.status === 'outdated' || exception.status === 'orphan')
  const appliedExceptions = exceptions.filter((exception) => exception.status === 'applied')

  if (invalidExceptions.length > 0) {
    items.push({
      key: 'invalidQuestionExceptions',
      label: 'Excepciones de preguntas inválidas',
      value: invalidExceptions.length,
      status: 'error',
      detail: `Corrige o elimina antes de calcular: ${invalidExceptions.map((e) => `pregunta ${e.questionNumber} (${e.message})`).join('; ')}`,
    })
  }
  if (staleExceptions.length > 0) {
    items.push({
      key: 'staleQuestionExceptions',
      label: 'Excepciones de preguntas sin efecto',
      value: staleExceptions.length,
      status: 'warn',
      detail: `${staleExceptions.length} excepción(es) no se aplicarán porque la clave cambió o ya no existe. Revísalas o elimínalas.`,
    })
  }
  if (appliedExceptions.length > 0) {
    items.push({
      key: 'questionExceptions',
      label: 'Excepciones de preguntas',
      value: appliedExceptions.length,
      status: 'ok',
      detail: `Se aplicarán ${appliedExceptions.length} excepción(es) de pregunta a los puntajes.`,
    })
  }

  const hasBlockers = effectiveCandidates.length === 0 || !hasAnswerKeys || items.some(i => i.status === 'error')
  const hasWarnings = items.some(i => i.status === 'warn')

  return { items, hasBlockers, hasWarnings }
}
