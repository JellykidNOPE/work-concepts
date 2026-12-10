/** Versioned lesson data and browser-only persistence. Content is always plain text. */
export const STORAGE_KEY = 'work-concepts.jellykid-mountain.lessons.v1';
const MAX_BYTES = 1024 * 1024;
const MAX_LESSONS = 100;

export const OBSTACLES = Object.freeze({
  fog: Object.freeze({ name: 'Foggy Trail', tool: 'Compass', wrongTool: 'Megaphone', metaphor: 'Understanding the situation gives us direction.' }),
  ravine: Object.freeze({ name: 'Ravine', tool: 'Bridge kit', wrongTool: 'Short ladder', metaphor: 'A solution must actually fit the situation.' }),
  cliff: Object.freeze({ name: 'Steep Cliff', tool: 'Climbing gear', wrongTool: 'Shovel', metaphor: 'The right value and benefits provide a reason and means to move forward.' }),
  summit: Object.freeze({ name: 'Summit Ascent', tool: 'Rope and anchors', wrongTool: 'Summit flag', metaphor: 'Completing the preparation is not the same as taking the final step.' }),
});

let idSequence = 0;
function makeId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${(++idSequence).toString(36)}`}`;
}

export function cloneLesson(lesson) {
  return JSON.parse(JSON.stringify(lesson));
}

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function blankCheckpoint(index) {
  return {
    id: makeId('checkpoint'), name: '', obstacle: ['fog', 'ravine', 'cliff', 'summit'][index % 4],
    skill: '', scenario: '', question: '', type: 'coaching',
    options: [{ id: makeId('option'), text: '', feedback: '' }, { id: makeId('option'), text: '', feedback: '' }],
    correctOptionId: null, jellykidDialogue: '', secondCharacterName: '', secondCharacterDialogue: '', facilitatorNotes: '', modelAnswer: '',
    initialResponse: '', initialFeedback: '', initialWrongTool: true, takeaway: '',
    learningObjective: '', additionalMemberDialogue: '', discussionQuestion: '',
    correctExplanation: '', successMessage: '', transitionMessage: '',
  };
}

export function createBlankLesson(count = 4) {
  const checkpointCount = Number.isInteger(count) ? Math.min(12, Math.max(1, count)) : 4;
  return {
    schemaVersion: 3, id: makeId('lesson'), title: '', description: '', objective: '', skillDefinition: '',
    welcomeMessage: '', welcomeGuidance: '', completionTitle: '', completionMessage: '',
    checkpoints: Array.from({ length: checkpointCount }, (_, index) => blankCheckpoint(index)),
  };
}

export const SAMPLE_LESSON = deepFreeze({
  schemaVersion: 3,
  id: 'sample-resolving-objections',
  title: 'Resolving Objections',
  description: 'Coach Jellykid through a member conversation, from understanding the concern to asking for an appropriate next step.',
  objective: 'Practice responding to member objections by clarifying concerns, confirming suitability, reinforcing benefits, and confidently asking to move forward.',
  welcomeMessage: 'Every good climb starts together.',
  welcomeGuidance: 'Hear the concern. Coach Jellykid. Take the next step when your group is ready.',
  completionTitle: 'Summit Reached!',
  completionMessage: 'You helped Jellykid practice all four skills needed to resolve objections!',
  skillDefinition: "Acknowledges the member's concerns and asks clarifying questions to understand the objection. Confirms the product or service is in the member's best interest, then reinforces the value and benefit before confidently asking the member to move forward.",
  checkpoints: [
    {
      id: 'sample-fog', name: 'Foggy Trail', obstacle: 'fog', skill: 'Acknowledge and Clarify', scenario: '',
      question: 'Which response better acknowledges the concern and helps us understand the objection?', type: 'coaching',
      options: [
        { id: 'fog-features', text: "That makes sense. I can explain how another savings account could help you keep money separate.", feedback: "This acknowledges the concern, but moves to a benefit before finding out what the member needs. Ask a clarifying question first." },
        { id: 'fog-clarify', text: "That makes sense. Can you tell me how you use your current savings account and what you would want to accomplish with another one?", feedback: "This acknowledges the member's point of view and asks a clarifying question to understand the concern before recommending anything." },
      ],
      correctOptionId: 'fog-clarify', jellykidDialogue: '',
      initialResponse: 'But we have great savings options! Let me tell you about them!',
      initialFeedback: "Jellykid explained features before understanding why the member is unsure about another account.",
      initialWrongTool: true, takeaway: 'Understanding the concern gives the conversation direction.',
      learningObjective: "Acknowledge the member's concern and ask a clarifying question before recommending a solution.",
      additionalMemberDialogue: '', discussionQuestion: '',
      correctExplanation: "This acknowledges the member's point of view and asks a clarifying question to understand the concern before recommending anything.",
      successMessage: 'That’s the stronger response.', transitionMessage: '',
      secondCharacterName: 'Member', secondCharacterDialogue: "I already have a savings account. I don't see why I need another one.",
      facilitatorNotes: 'Ask learners to suggest a respectful acknowledgment and an open clarifying question. Asking questions helps Jellykid find direction.', modelAnswer: '',
    },
    {
      id: 'sample-ravine', name: 'Ravine', obstacle: 'ravine', skill: 'Confirm Best Interest', scenario: '',
      question: "Which response better confirms the recommendation is in the member's best interest?", type: 'coaching',
      options: [
        { id: 'ravine-assume', text: "A separate account could definitely help keep your emergency savings out of sight. Let's get one opened!", feedback: "This connects to the member's goal, but still assumes the solution is appropriate without verifying important details." },
        { id: 'ravine-fit', text: "A separate account might help. Before we decide, can we talk about how quickly you need the money and review whether the account's requirements fit your goals?", feedback: "This explores the member's access needs and account requirements before confirming suitability." },
      ],
      correctOptionId: 'ravine-fit', jellykidDialogue: '', secondCharacterName: 'Member',
      secondCharacterDialogue: "I'm trying to build an emergency fund, but I keep spending the money I set aside. I also need to be able to access it quickly.",
      initialResponse: "Perfect! Let's open another savings account right now!",
      initialFeedback: "Jellykid jumped to a solution before confirming it actually meets the member's needs.",
      initialWrongTool: true, takeaway: 'Before crossing the gap, make sure your recommendation truly fits.',
      learningObjective: "Confirm that the recommendation meets the member's goals, access needs, and applicable account requirements.",
      additionalMemberDialogue: '', discussionQuestion: '',
      correctExplanation: "This explores the member's access needs and account requirements before confirming suitability.",
      successMessage: 'That’s the stronger response.', transitionMessage: '',
      facilitatorNotes: "Do not assume an objection should lead to a sale. Discuss what you would need to confirm and when you should reconsider the recommendation. Do not invent account features, rates, or fees.", modelAnswer: '',
    },
    {
      id: 'sample-cliff', name: 'Steep Cliff', obstacle: 'cliff', skill: 'Reinforce Value and Benefit',
      scenario: 'Jellykid has verified that a separate savings account is appropriate for the member.',
      question: 'Which response best reinforces the value of the recommendation?', type: 'coaching',
      options: [
        { id: 'cliff-features', text: "I understand. We've confirmed this account fits your needs, and I can walk you through the steps to open it.", feedback: "This offers support and confirms suitability, but does not explain why the recommendation is valuable to this member. Connect the benefit to the goal they shared." },
        { id: 'cliff-benefit', text: "I understand. Keeping your emergency savings separate could help you pause before spending it, supporting the emergency fund you told me you want to build.", feedback: "This connects the benefit to the member's own goal of avoiding unnecessary spending, without promising an outcome." },
      ],
      correctOptionId: 'cliff-benefit', jellykidDialogue: '', secondCharacterName: 'Member',
      initialResponse: "It's a great account, so you should give it a try!",
      initialFeedback: "Jellykid described the account as good without showing how it supports the member's specific goal.",
      initialWrongTool: true, takeaway: 'Make the benefit personal by connecting it to the goal the member shared.',
      learningObjective: "Connect the recommendation's value to the benefit the member wants to achieve.",
      additionalMemberDialogue: '', discussionQuestion: '',
      correctExplanation: "This connects the benefit to the member's own goal of avoiding unnecessary spending, without promising an outcome.",
      successMessage: 'That’s the stronger response.', transitionMessage: '',
      secondCharacterDialogue: "I'm just not sure it's worth the trouble.",
      facilitatorNotes: "Invite learners to express the benefit in the member's own language. Stay within confirmed product terms and do not promise an outcome.", modelAnswer: '',
    },
    {
      id: 'sample-summit', name: 'Summit Ascent', obstacle: 'summit', skill: 'Confidently Ask to Move Forward',
      scenario: 'The member understands the benefit and the recommended account has been confirmed as suitable.',
      question: 'What should Jellykid say to confidently ask the member to move forward?', type: 'discussion', options: [], correctOptionId: null,
      jellykidDialogue: '', secondCharacterName: '', secondCharacterDialogue: '',
      initialResponse: "Great, we've talked through everything. We're all done!",
      initialFeedback: "Jellykid celebrated before asking the member whether they want to take the next step. Understanding the benefit does not mean the member has agreed to move forward.",
      initialWrongTool: true, takeaway: 'Ask clearly for the next step, and respect the member’s decision.',
      learningObjective: 'Ask confidently for an appropriate next step, while respecting the member’s decision.',
      additionalMemberDialogue: '', discussionQuestion: '',
      correctExplanation: 'You helped Jellykid turn the learning into a confident next step.',
      successMessage: 'A confident step forward.', transitionMessage: '',
      facilitatorNotes: 'Let learners formulate a closing statement verbally, then reveal the model answer when useful. Respect the member’s decision. Complete the checkpoint when the discussion is ready to move on.',
      modelAnswer: "Based on what we've discussed, keeping your emergency savings separate could help you stay on track with your goal. Would you like to get started today?",
    },
  ],
});

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function byteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}

/** Unknown properties are deliberately omitted; arbitrary strings are rendered as text by the UI. */
export function validateLesson(input, { ready = false } = {}) {
  const errors = [];
  if (!isObject(input)) return { valid: false, errors: ['A lesson must be a JSON object.'], lesson: null };
  try {
    if (byteLength(JSON.stringify(input)) > MAX_BYTES) return { valid: false, errors: ['The lesson is too large. Maximum size is 1 MB.'], lesson: null };
  } catch {
    return { valid: false, errors: ['The lesson must contain serializable JSON data.'], lesson: null };
  }
  if (![1, 2, 3].includes(input.schemaVersion)) errors.push('Unsupported lesson format. This app supports schemaVersion 1, 2, and 3.');
  const string = (value, label, limit, { required = false, id = false } = {}) => {
    if (value === undefined && !required && !id) return '';
    if (typeof value !== 'string') {
      errors.push(`${label} must be text.`);
      return '';
    }
    if (value.length > limit) errors.push(`${label} must be ${limit} characters or fewer.`);
    if ((required || id) && !value.trim()) errors.push(`${label} is required.`);
    if (id && !/^[A-Za-z0-9_-]{1,100}$/.test(value)) errors.push(`${label} must use only letters, numbers, underscores, and hyphens.`);
    return value;
  };
  const withDefault = (value, fallback) => value === undefined ? fallback : value;
  const lesson = {
    schemaVersion: input.schemaVersion,
    id: string(input.id, 'Lesson ID', 100, { id: true }),
    title: string(input.title, 'Lesson title', 150, { required: ready }),
    description: string(input.description, 'Description', 4000),
    objective: string(input.objective, 'Learning objective', 4000, { required: ready }),
    skillDefinition: string(input.skillDefinition, 'Skill definition', 6000),
    welcomeMessage: string(withDefault(input.welcomeMessage, 'Every good climb starts together.'), 'Welcome message', 4000),
    welcomeGuidance: string(withDefault(input.welcomeGuidance, 'Hear the concern. Coach Jellykid. Take the next step when your group is ready.'), 'Welcome guidance', 4000),
    completionTitle: string(withDefault(input.completionTitle, 'Summit Reached!'), 'Completion title', 150),
    completionMessage: string(withDefault(input.completionMessage, 'You helped Jellykid practice the skills for this expedition and reach the summit!'), 'Completion message', 6000),
    checkpoints: [],
  };
  if (!Array.isArray(input.checkpoints) || input.checkpoints.length < 1 || input.checkpoints.length > 12) {
    errors.push('A lesson needs between 1 and 12 checkpoints.');
  }
  const checkpointIds = new Set();
  for (const [index, source] of (Array.isArray(input.checkpoints) ? input.checkpoints.slice(0, 12) : []).entries()) {
    const prefix = `Checkpoint ${index + 1}`;
    if (!isObject(source)) { errors.push(`${prefix} must be an object.`); continue; }
    const id = string(source.id, `${prefix} ID`, 100, { id: true });
    if (checkpointIds.has(id)) errors.push('Checkpoint IDs must be unique.');
    checkpointIds.add(id);
    if (!Object.hasOwn(OBSTACLES, source.obstacle)) errors.push(`${prefix} has an unsupported obstacle.`);
    const supportedTypes = input.schemaVersion >= 2 ? ['choice', 'coaching', 'discussion'] : ['choice', 'discussion'];
    if (!supportedTypes.includes(source.type)) errors.push(`${prefix} must be ${input.schemaVersion >= 2 ? 'a choice, coaching, or discussion' : 'a choice or discussion'} activity.`);
    const scored = source.type === 'choice' || source.type === 'coaching';
    const options = [];
    const optionIds = new Set();
    const sourceOptions = source.options;
    if (!Array.isArray(sourceOptions) || sourceOptions.length > 4 || (source.type === 'choice' && sourceOptions.length < 2) || (source.type === 'coaching' && sourceOptions.length !== 2)) {
      errors.push(`${prefix} needs ${source.type === 'coaching' ? 'exactly 2' : source.type === 'choice' ? '2 to 4' : '0 to 4'} answer options.`);
    }
    for (const [optionIndex, option] of (Array.isArray(sourceOptions) ? sourceOptions.slice(0, 4) : []).entries()) {
      const optionPrefix = `${prefix}, answer ${optionIndex + 1}`;
      if (!isObject(option)) { errors.push(`${optionPrefix} must be an object.`); continue; }
      const optionId = string(option.id, `${optionPrefix} ID`, 100, { id: true });
      if (optionIds.has(optionId)) errors.push(`${prefix} answer IDs must be unique.`);
      optionIds.add(optionId);
      options.push({ id: optionId, text: string(option.text, `${optionPrefix} text`, 2000, { required: ready && scored }), feedback: string(option.feedback, `${optionPrefix} feedback`, 4000) });
    }
    const correct = source.correctOptionId;
    if (correct !== null && correct !== undefined && typeof correct !== 'string') errors.push(`${prefix} correct answer must be an answer ID or null.`);
    if (typeof correct === 'string' && !optionIds.has(correct)) errors.push(`${prefix} correct answer must match an answer option.`);
    if (ready && scored && !optionIds.has(correct)) errors.push(`${prefix} needs one correct answer.`);
    const checkpoint = {
      id, name: string(source.name, `${prefix} name`, 150, { required: ready }),
      obstacle: source.obstacle, skill: string(source.skill, `${prefix} skill`, 250, { required: ready }),
      scenario: string(source.scenario, `${prefix} scenario`, 6000),
      question: string(source.question, `${prefix} question`, 4000, { required: ready && !(source.type === 'discussion' && typeof source.discussionQuestion === 'string' && source.discussionQuestion.trim()) }), type: source.type,
      options: source.type === 'discussion' ? [] : options,
      correctOptionId: source.type === 'discussion' ? null : (typeof correct === 'string' ? correct : null),
      jellykidDialogue: string(source.jellykidDialogue, `${prefix} Jellykid dialogue`, 4000),
      secondCharacterName: string(source.secondCharacterName, `${prefix} second character name`, 150),
      secondCharacterDialogue: string(source.secondCharacterDialogue, `${prefix} second character dialogue`, 4000),
      facilitatorNotes: string(source.facilitatorNotes, `${prefix} facilitator notes`, 8000),
      modelAnswer: string(source.modelAnswer, `${prefix} model answer`, 6000),
      learningObjective: string(withDefault(source.learningObjective, typeof source.skill === 'string' && source.skill.trim() ? `Practice this skill: ${source.skill}.` : ''), `${prefix} learning objective`, 4000),
      additionalMemberDialogue: string(source.additionalMemberDialogue, `${prefix} additional member dialogue`, 6000),
      discussionQuestion: string(source.discussionQuestion, `${prefix} discussion question`, 4000),
      correctExplanation: string(withDefault(source.correctExplanation, source.type === 'discussion' ? 'You helped Jellykid turn the learning into a confident next step.' : options.find(option => option.id === correct)?.feedback || 'This response fully demonstrates the learning objective.'), `${prefix} correct response explanation`, 6000),
      successMessage: string(withDefault(source.successMessage, source.type === 'discussion' ? 'A confident step forward.' : 'That’s the stronger response.'), `${prefix} success message`, 4000),
      transitionMessage: string(source.transitionMessage, `${prefix} transition message`, 4000),
    };
    if (input.schemaVersion >= 2) {
      checkpoint.initialResponse = string(source.initialResponse, `${prefix} initial response`, 4000);
      checkpoint.initialFeedback = string(source.initialFeedback, `${prefix} initial response feedback`, 4000);
      if (source.initialWrongTool !== undefined && typeof source.initialWrongTool !== 'boolean') errors.push(`${prefix} initial wrong-tool animation must be true or false.`);
      checkpoint.initialWrongTool = source.initialWrongTool === undefined ? true : source.initialWrongTool;
      checkpoint.takeaway = string(source.takeaway, `${prefix} learning takeaway`, 4000);
    }
    lesson.checkpoints.push(checkpoint);
  }
  return { valid: errors.length === 0, errors, lesson };
}

export function loadLessons() {
  try {
    const stored = globalThis.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { lessons: [], warning: '' };
    if (byteLength(stored) > MAX_BYTES * MAX_LESSONS) throw new Error('Saved lesson data exceeds the supported limit.');
    const data = JSON.parse(stored);
    if (!Array.isArray(data) || data.length > MAX_LESSONS) throw new Error('Saved lesson data has an invalid format.');
    const lessons = [];
    let discarded = 0;
    const ids = new Set();
    for (const item of data) {
      const result = validateLesson(item);
      if (result.valid && !ids.has(result.lesson.id)) { lessons.push(result.lesson); ids.add(result.lesson.id); }
      else discarded += 1;
    }
    return { lessons, warning: discarded ? `${discarded} invalid or duplicate saved lesson${discarded === 1 ? ' was' : 's were'} skipped. Import a backup to restore it.` : '' };
  } catch {
    return { lessons: [], warning: 'Browser lesson storage is unavailable or contains invalid data. The bundled example is still available. Import a JSON backup to restore your lessons.' };
  }
}

export function saveLessons(lessons) {
  try {
    if (!Array.isArray(lessons) || lessons.length > MAX_LESSONS) throw new Error(`Keep no more than ${MAX_LESSONS} saved lessons. Export a backup before removing old lessons.`);
    const normalized = [];
    const ids = new Set();
    for (const lesson of lessons) {
      const result = validateLesson(lesson);
      if (!result.valid) throw new Error(result.errors.join(' '));
      if (ids.has(result.lesson.id)) throw new Error('Saved lesson IDs must be unique.');
      ids.add(result.lesson.id);
      normalized.push(result.lesson);
    }
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return { ok: true, error: '' };
  } catch (error) {
    return { ok: false, error: `Lesson could not be saved in this browser. ${error?.name === 'QuotaExceededError' ? 'Browser storage is full.' : error?.message || 'Storage is unavailable.'} Export a JSON backup to keep your changes.` };
  }
}

export function exportLesson(lesson) {
  const result = validateLesson(lesson);
  if (!result.valid) throw new Error(result.errors.join(' '));
  let serialized = JSON.stringify(result.lesson, null, 2);
  // Keep exports importable even when a large lesson is close to the byte limit.
  if (byteLength(serialized) > MAX_BYTES) serialized = JSON.stringify(result.lesson);
  const blob = new Blob([serialized], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(result.lesson.title || 'untitled-expedition').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'expedition'}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function parseLessonFile(file) {
  if (!file || typeof file.text !== 'function') throw new Error('Choose a JSON lesson file to import.');
  if (file.size > MAX_BYTES) throw new Error('This lesson file is too large. Maximum size is 1 MB.');
  let text;
  try { text = await file.text(); }
  catch { throw new Error('This lesson file could not be read. Choose it again.'); }
  if (typeof text !== 'string' || byteLength(text) > MAX_BYTES) throw new Error('This lesson file is too large. Maximum size is 1 MB.');
  let data;
  try { data = JSON.parse(text.replace(/^\uFEFF/, '')); }
  catch { throw new Error('This file is not valid JSON. Import a lesson exported from Summit Quest.'); }
  const result = validateLesson(data);
  if (!result.valid) throw new Error(`The lesson could not be imported: ${result.errors.slice(0, 5).join(' ')}`);
  return result.lesson;
}
