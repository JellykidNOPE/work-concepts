export const storageKey = 'work-concepts.would-you-rather.decks.v1';
export const answerLimit = 240;
export const titleLimit = 80;
export const descriptionLimit = 240;

function clean(value, limit, label, optional = false) {
  const text = typeof value === 'string' ? value.trim() : '';
  if ((!text && !optional) || text.length > limit || (value != null && typeof value !== 'string')) {
    throw new Error(`${label} must contain ${optional ? 'at most' : '1 to'} ${limit} characters.`);
  }
  return text;
}

export function validateDeck(input) {
  const title = clean(input?.title, titleLimit, 'Deck name');
  const description = clean(input.description, descriptionLimit, 'Description', true);
  if (!Array.isArray(input.questions) || !input.questions.length) {
    throw new Error('Add at least one complete question.');
  }
  const pairs = new Set();
  const questions = input.questions.map((question, index) => {
    const label = `Question ${index + 1}`;
    const a = clean(question?.a, answerLimit, `${label}, Option A`);
    const b = clean(question.b, answerLimit, `${label}, Option B`);
    const context = clean(question.context, answerLimit, `${label} context`, true);
    const normalized = [a, b].map(text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' '));
    if (normalized[0] === normalized[1]) throw new Error(`${label} must have two different options.`);
    const pair = JSON.stringify(normalized.sort());
    if (pairs.has(pair)) throw new Error(`${label} repeats an earlier question pair.`);
    pairs.add(pair);
    return { a, b, context };
  });
  return { title, description, questions };
}

export function identifyDeck(input, id = `custom-${crypto.randomUUID()}`) {
  const deck = validateDeck(input);
  return {
    ...deck, id, theme: 'teal', builtIn: false,
    questions: deck.questions.map((question, index) => ({ ...question, id: `${id}-${index + 1}` })),
  };
}

export function loadDecks() {
  const decks = [];
  let alert = '';
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return { decks, alert };
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error();
    const ids = new Set();
    for (const entry of data) {
      try {
        if (typeof entry?.id !== 'string' || !entry.id.startsWith('custom-') || ids.has(entry.id)) throw new Error();
        decks.push(identifyDeck(entry, entry.id));
        ids.add(entry.id);
      } catch {
        alert = 'Some saved decks could not be read.';
      }
    }
  } catch {
    alert = 'Saved decks could not be read in this browser.';
  }
  return { decks, alert };
}

export function shuffle(items, random = Math.random) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
}

export function tally([a, b]) {
  const total = a + b;
  const first = Math.round(a * 100 / total);
  return { total, winner: a === b ? null : a > b ? 0 : 1, percentages: [first, 100 - first] };
}
