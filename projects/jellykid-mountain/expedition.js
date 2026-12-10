/**
 * Facilitator-paced expedition state. Lessons are validated before reaching
 * this module; lesson content is never changed by the reducer.
 */

function freshRecord() {
  return {
    choiceId: null,
    revealed: false,
    completed: false,
    modelRevealed: false,
    stage: 'introduction',
    initialViewed: false,
    hadWrongAttempt: false,
  };
}

export function createExpedition(lesson) {
  return {
    lesson,
    index: 0,
    records: Object.fromEntries(lesson.checkpoints.map(({ id }) => [id, freshRecord()])),
    started: false,
    finished: false,
  };
}

/**
 * Restore a presentation after scenario editing or previewing. The lesson has
 * already passed lesson validation; the transient snapshot is reconciled here
 * so stale choice IDs or stages cannot award progress or strand the controls.
 */
export function resumeExpedition(lesson, snapshot, { resetCheckpointId = null } = {}) {
  const state = createExpedition(lesson);
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  if (!isObject(snapshot) || snapshot.started !== true) return state;

  state.started = true;
  state.index = Number.isFinite(snapshot.index)
    ? Math.max(0, Math.min(lesson.checkpoints.length - 1, Math.trunc(snapshot.index)))
    : 0;
  const sourceRecords = isObject(snapshot.records) ? snapshot.records : {};
  const stages = new Set(['introduction', 'initial', 'decision', 'outcome', 'success']);

  for (const checkpoint of lesson.checkpoints) {
    if (checkpoint.id === resetCheckpointId || !Object.hasOwn(sourceRecords, checkpoint.id)) continue;
    const source = sourceRecords[checkpoint.id];
    if (!isObject(source)) continue;
    const scored = checkpoint.type === 'choice' || checkpoint.type === 'coaching';
    const hasInitial = Boolean(checkpoint.initialResponse?.trim());
    const choiceId = scored && checkpoint.options.some(option => option.id === source.choiceId)
      ? source.choiceId : null;
    const revealed = scored && choiceId !== null && source.revealed === true;
    const completed = source.completed === true && source.stage === 'success' && (checkpoint.type === 'discussion'
      || (revealed && choiceId === checkpoint.correctOptionId));
    let stage = stages.has(source.stage) ? source.stage : 'introduction';

    if (completed) stage = 'success';
    else if (stage === 'success') stage = revealed ? 'outcome' : 'decision';
    if (stage === 'outcome' && (!scored || !revealed)) stage = 'decision';
    if (stage === 'initial' && !hasInitial) stage = 'introduction';

    state.records[checkpoint.id] = {
      choiceId,
      revealed: (completed || stage === 'outcome') ? revealed : false,
      completed,
      modelRevealed: checkpoint.type === 'discussion' && source.modelRevealed === true,
      stage,
      initialViewed: hasInitial && (source.initialViewed === true || stage === 'initial'),
      hadWrongAttempt: scored && (source.hadWrongAttempt === true
        || (stage === 'outcome' && choiceId !== checkpoint.correctOptionId)),
    };
  }

  state.finished = snapshot.finished === true
    && state.index === lesson.checkpoints.length - 1
    && lesson.checkpoints.every(({ id }) => state.records[id].completed);
  return state;
}

export function getCurrent(state) {
  return state.lesson.checkpoints[state.index];
}

export function getRecord(state) {
  return state.records[getCurrent(state).id];
}

export function completedCount(state) {
  return state.lesson.checkpoints.reduce(
    (count, checkpoint) => count + Number(state.records[checkpoint.id].completed),
    0,
  );
}

/** Repeated obstacle templates award one tool in the backpack. */
export function inventory(state) {
  // Lesson order keeps the backpack stable during review or a checkpoint redo.
  return [...new Set(state.lesson.checkpoints
    .filter(({ id }) => state.records[id].completed)
    .map(({ obstacle }) => obstacle))];
}

function updateCurrent(state, changes) {
  const checkpoint = getCurrent(state);
  return {
    ...state,
    records: {
      ...state.records,
      [checkpoint.id]: { ...getRecord(state), ...changes },
    },
  };
}

export function reduceExpedition(state, action) {
  if (action.type === 'RESTART') {
    return { ...createExpedition(state.lesson), started: true };
  }
  if (action.type === 'START') {
    return state.started ? state : { ...state, started: true };
  }
  if (!state.started) return state;

  const checkpoint = getCurrent(state);
  const record = getRecord(state);

  // An explicit restart reopens only this checkpoint. Other earned progress
  // remains intact, including checkpoints reviewed later in the expedition.
  if (action.type === 'RESTART_CHECKPOINT') {
    return {
      ...updateCurrent(state, freshRecord()),
      finished: false,
    };
  }

  if (action.type === 'PREVIOUS') {
    const index = Math.max(0, state.index - 1);
    return index === state.index && !state.finished
      ? state
      : { ...state, index, finished: false };
  }

  if (action.type === 'CONTINUE') {
    if (!record.completed || state.finished) return state;
    if (state.index < state.lesson.checkpoints.length - 1) {
      return { ...state, index: state.index + 1 };
    }
    return completedCount(state) === state.lesson.checkpoints.length
      ? { ...state, finished: true }
      : state;
  }

  // Ordinary backward review cannot change a completed checkpoint or award its
  // tool twice. Reopening it requires the explicit checkpoint restart above.
  if (record.completed || state.finished) return state;

  const hasChoices = checkpoint.type === 'choice' || checkpoint.type === 'coaching';
  const isCorrect = hasChoices && record.choiceId === checkpoint.correctOptionId;

  switch (action.type) {
    case 'SHOW_INITIAL':
      if (record.stage !== 'introduction' || !checkpoint.initialResponse?.trim()) return state;
      return updateCurrent(state, { stage: 'initial', initialViewed: true });

    case 'COACH':
      if (record.stage !== 'introduction' && record.stage !== 'initial') return state;
      return updateCurrent(state, { stage: 'decision' });

    case 'BACK_STAGE':
      if (record.stage === 'initial') return updateCurrent(state, { stage: 'introduction' });
      if (record.stage === 'decision') {
        return updateCurrent(state, { stage: record.initialViewed ? 'initial' : 'introduction' });
      }
      if (record.stage === 'outcome' && record.revealed && !isCorrect) {
        return updateCurrent(state, { choiceId: null, revealed: false, stage: 'decision' });
      }
      return state;

    case 'SELECT':
      if (!hasChoices || record.stage !== 'decision' || record.revealed
        || !checkpoint.options.some(({ id }) => id === action.choiceId)
        || record.choiceId === action.choiceId) return state;
      return updateCurrent(state, { choiceId: action.choiceId });

    case 'REVEAL':
      if (!hasChoices || record.stage !== 'decision' || record.revealed
        || !checkpoint.options.some(({ id }) => id === record.choiceId)) return state;
      return updateCurrent(state, {
        revealed: true,
        stage: 'outcome',
        hadWrongAttempt: record.hadWrongAttempt || !isCorrect,
      });

    case 'RETRY':
      if (!hasChoices || record.stage !== 'outcome' || !record.revealed || isCorrect) return state;
      return updateCurrent(state, { choiceId: null, revealed: false, stage: 'decision' });

    case 'MODEL':
      if (checkpoint.type !== 'discussion' || record.stage !== 'decision' || record.modelRevealed) return state;
      return updateCurrent(state, { modelRevealed: true });

    case 'COMPLETE':
      if ((checkpoint.type === 'discussion' && record.stage === 'decision')
        || (hasChoices && record.stage === 'outcome' && record.revealed && isCorrect)) {
        return updateCurrent(state, { completed: true, stage: 'success' });
      }
      return state;

    default:
      return state;
  }
}
