export const ALL_EXERCISE_TYPES = [
  'listen_and_circle',
  'listen_and_tick',
  'listen_and_tick_or_cross',
  'listen_and_match',
  'listen_and_number',
  'read_and_fill_in_the_blank',
  'read_and_circle',
  'read_and_match',
  'write_the_missing_word',
  'unscramble_words',
  'answer_the_question',
]

export const LISTENING_EXERCISE_TYPES = ALL_EXERCISE_TYPES.filter((t) => t.startsWith('listen_'))

export function getWorksheetSchemaPayload(exerciseTypes = null) {
  const selected = exerciseTypes?.length ? exerciseTypes : LISTENING_EXERCISE_TYPES
  const invalid = selected.filter((t) => !ALL_EXERCISE_TYPES.includes(t))
  if (invalid.length) {
    throw new Error(`Unknown exercise types: ${invalid.join(', ')}. Valid types: ${ALL_EXERCISE_TYPES.join(', ')}`)
  }
  return {
    selected_types: selected,
    all_supported_types: ALL_EXERCISE_TYPES,
    listening_types: LISTENING_EXERCISE_TYPES,
    format_guide: {
      title: 'string (Worksheet title)',
      exercises: selected.map((type) => ({
        id: 'string (unique, e.g. ex1)',
        type,
        instruction: 'string (short English instruction)',
        ...(type.startsWith('listen_') && type !== 'listen_and_match' ? { audio_text: 'string (TTS script)' } : {}),
        ...(type === 'listen_and_match' || type === 'read_and_match'
          ? { matches: [{ left: 'string', right: 'string', audio_text: type === 'listen_and_match' ? 'string' : null }] }
          : {}),
        ...(['listen_and_circle', 'listen_and_tick', 'read_and_fill_in_the_blank', 'answer_the_question'].includes(type)
          ? { question_text: 'string', options: ['choice1', 'choice2', 'choice3'], correct_answer: 'choice1' }
          : {}),
        ...(type === 'listen_and_tick_or_cross'
          ? { question_text: 'string', correct_answer: 'tick | cross' }
          : {}),
        ...(type === 'listen_and_number'
          ? { options: ['item1', 'item2'], correct_answer: ['item1', 'item2'] }
          : {}),
        ...(type === 'read_and_circle'
          ? {
              passage_text: 'string (short primary-school reading passage)',
              example: { statement: 'string', correct_answer: 'True', evidence: 'exact quote from passage_text' },
              questions: [{ id: 'q1', statement: 'string', correct_answer: 'True', evidence: 'exact quote from passage_text' }],
              correct_answer: { q1: 'True' },
            }
          : {}),
        ...(type === 'write_the_missing_word'
          ? { question_text: 'string', masked_target: 'a _ _ l e', hint: 'optional clue', correct_answer: 'apple' }
          : {}),
        ...(type === 'unscramble_words'
          ? { options: ['is', 'This', 'dog', 'a'], correct_answer: 'This is a dog' }
          : {}),
        question_image: { url: 'optional https://... URL from fluent_upload_image' },
        option_images: { choice1: { url: 'optional https://... URL from fluent_upload_image' } },
        image_only_options: false,
        points: 2,
      })),
    },
  }
}

export function validateWorksheet(draft) {
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
    return { valid: false, errors: ['Worksheet payload must be a JSON object.'], normalized: null }
  }
  const normalized = structuredClone(draft)
  const errors = []

  if (!String(normalized.title || '').trim()) {
    errors.push("Missing or empty 'title'.")
  }
  if (!Array.isArray(normalized.exercises) || !normalized.exercises.length) {
    errors.push("Missing or empty 'exercises' array.")
    return { valid: false, errors, normalized }
  }

  const seenIds = new Set()
  normalized.exercises.forEach((ex, i) => {
    const prefix = `exercises[${i + 1}]`
    if (!ex || typeof ex !== 'object') {
      errors.push(`${prefix}: must be an object.`)
      return
    }
    const id = String(ex.id || '').trim()
    if (!id) errors.push(`${prefix}: missing 'id'.`)
    else if (seenIds.has(id)) errors.push(`${prefix}: duplicate id '${id}'.`)
    else seenIds.add(id)

    if (!ALL_EXERCISE_TYPES.includes(ex.type)) {
      errors.push(`${prefix}: unsupported type '${ex.type}'.`)
      return
    }
    if (!String(ex.instruction || '').trim()) {
      errors.push(`${prefix}: missing 'instruction'.`)
    }
    if (ex.type.startsWith('listen_') && ex.type !== 'listen_and_match' && !String(ex.audio_text || '').trim()) {
      errors.push(`${prefix} (${ex.type}): missing 'audio_text' for TTS playback.`)
    }
    if (['listen_and_circle', 'listen_and_tick', 'read_and_fill_in_the_blank', 'answer_the_question'].includes(ex.type)) {
      if (!String(ex.question_text || '').trim()) errors.push(`${prefix} (${ex.type}): missing 'question_text'.`)
      if (!Array.isArray(ex.options) || ex.options.length < 2) {
        errors.push(`${prefix} (${ex.type}): 'options' must have at least 2 choices.`)
      } else if (!ex.options.includes(ex.correct_answer)) {
        errors.push(`${prefix} (${ex.type}): 'correct_answer' must match one of 'options'.`)
      }
    }
    if (ex.type === 'listen_and_tick_or_cross') {
      if (!String(ex.question_text || '').trim()) errors.push(`${prefix}: missing 'question_text'.`)
      if (!['tick', 'cross'].includes(ex.correct_answer)) {
        errors.push(`${prefix}: 'correct_answer' must be 'tick' or 'cross'.`)
      }
    }
    if (ex.type === 'listen_and_match' || ex.type === 'read_and_match') {
      if (!Array.isArray(ex.matches) || ex.matches.length < 2) {
        errors.push(`${prefix} (${ex.type}): 'matches' must contain at least 2 pairs.`)
      }
    }
    if (ex.type === 'listen_and_number') {
      if (!Array.isArray(ex.correct_answer) || ex.correct_answer.length < 2) {
        errors.push(`${prefix}: 'listen_and_number' requires 'correct_answer' as an ordered list of >=2 strings.`)
      }
    }
    if (ex.type === 'read_and_circle') {
      if (!String(ex.passage_text || '').trim()) {
        errors.push(`${prefix} (read_and_circle): requires 'passage_text'.`)
      }
      if (!Array.isArray(ex.questions) || !ex.questions.length) {
        errors.push(`${prefix} (read_and_circle): requires non-empty 'questions' array.`)
      }
    }
    if (ex.type === 'write_the_missing_word') {
      if (!String(ex.question_text || '').trim() || !String(ex.correct_answer || '').trim()) {
        errors.push(`${prefix} (write_the_missing_word): requires 'question_text' and 'correct_answer'.`)
      }
    }
    if (ex.type === 'unscramble_words') {
      if (!String(ex.correct_answer || '').trim()) {
        errors.push(`${prefix} (unscramble_words): requires 'correct_answer' sentence.`)
      }
    }
    if (ex.question_image !== undefined && ex.question_image !== null) {
      if (typeof ex.question_image !== 'object' || !String(ex.question_image.url || '').trim()) {
        errors.push(`${prefix}: 'question_image' must be an object with non-empty 'url' (e.g. { url: "https://..." }).`)
      }
    }
    if (ex.option_images !== undefined && ex.option_images !== null) {
      if (typeof ex.option_images !== 'object' || Array.isArray(ex.option_images)) {
        errors.push(`${prefix}: 'option_images' must be a map of { "<option>": { url: "https://..." } }.`)
      } else {
        for (const [optKey, imgObj] of Object.entries(ex.option_images)) {
          if (!imgObj || typeof imgObj !== 'object' || !String(imgObj.url || '').trim()) {
            errors.push(`${prefix}.option_images['${optKey}']: must be an object with non-empty 'url'.`)
          }
        }
      }
    }
  })

  return {
    valid: errors.length === 0,
    errors,
    exercise_count: normalized.exercises.length,
    normalized,
  }
}
