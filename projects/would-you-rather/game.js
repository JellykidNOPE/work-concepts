import { builtInDecks, deckQuestions } from './questions.js';
import { storageKey, loadDecks, identifyDeck, shuffle, tally, answerLimit, titleLimit, descriptionLimit } from './decks.js';

const Phase = Object.freeze({
  HOME: 'home', DECKS: 'decks', EDITOR: 'editor', HELP: 'help',
  REVEAL: 'reveal', VOTING: 'voting', TRANSITION: 'transition',
  RESULTS: 'results', COMPLETE: 'complete',
});
const screen = document.querySelector('#screen');
const shell = document.querySelector('#shell');
const sound = document.querySelector('#sound');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const saved = loadDecks();
let customDecks = saved.decks;
let libraryNotice = saved.alert;
let phase = Phase.HOME;
let selected;
let session;
let editor;
let audio;
let soundOn = false;

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const button = (action, label, style = '', attributes = '') =>
  '<button type="button" class="button ' + style + '" data-action="' + action + '" ' + attributes + '>' + label + '</button>';
const banner = title => '<h1 class="banner" tabindex="-1"><span>' + escape(title) + '</span></h1>';
const portfolio = '<a class="button quiet" href="../../#training-development">← Training &amp; Development</a>';
const findDeck = id => [...builtInDecks, ...customDecks].find(deck => deck.id === id);
const active = () => [Phase.REVEAL, Phase.VOTING, Phase.TRANSITION, Phase.RESULTS].includes(phase);
const moving = () => phase === Phase.TRANSITION || session?.reveals.includes('flipping');
const question = () => session.order[session.index];

function playSound(kind) {
  if (!soundOn || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const tones = {
      select: [440], flip: [260, 390], vote: [560], lock: [330, 440], result: [440, 554, 659],
    }[kind];
    tones.forEach((frequency, index) => {
      const at = audio.currentTime + index * .075;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.045, at);
      gain.gain.exponentialRampToValueAtTime(.001, at + .13);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(at);
      oscillator.stop(at + .14);
    });
  } catch {
    // Audio is optional on devices that block or lack playback.
  }
}

function show(next, html, focus = true) {
  phase = next;
  screen.className = next;
  screen.innerHTML = html;
  if (focus) {
    window.scrollTo(0, 0);
    screen.querySelector('h1')?.focus({ preventScroll: true });
  }
}

function home(focus = true) {
  session = null;
  show(Phase.HOME, '<div class="hero"><div class="hero-art">' +
    '<div class="sample blue" aria-hidden="true">?</div><div class="sample green" aria-hidden="true">?</div>' +
    '<h1 class="logo-title" tabindex="-1"><span>Would You</span> <strong>Rather?</strong></h1></div>' +
    '<p class="hero-copy">A fast, fun group activity to spark conversation,<br class="desktop-break"> build connection, and get your team talking.</p>' +
    button('quick', '<span aria-hidden="true">▶</span> Start Game', 'gold hero-start') +
    '<div class="actions">' + button('decks', 'Choose a Deck') + button('add', 'Add New Deck') +
    button('help', 'How to Play') + '</div>' + portfolio + '</div>', focus);
}

function deckTile(deck) {
  const isSelected = deck.id === selected;
  return '<label class="deck-tile ' + deck.theme + '"><input type="radio" name="deck" value="' +
    escape(deck.id) + '"' + (isSelected ? ' checked' : '') + '><span class="deck-face">' +
    '<strong>' + escape(deck.title) + '</strong><span class="deck-description">' + escape(deck.description) +
    '</span><span class="deck-count">' + deckQuestions(deck).length + ' questions</span></span></label>';
}

function decks() {
  session = null;
  if (!findDeck(selected)) selected = undefined;
  show(Phase.DECKS, banner('Choose a Question Deck') + '<p class="subtitle">Pick a ready-made deck to get started fast.</p>' +
    '<div role="group" aria-label="Official decks" class="deck-grid">' + builtInDecks.map(deckTile).join('') +
    button('add', '<span aria-hidden="true">+</span> Add New Deck', 'add-tile') + '</div>' +
    '<div class="actions deck-actions">' + button('home', '← Back to Home') +
    button('start', 'Start Game', 'gold', selected ? '' : 'disabled') +
    button('copy', 'Duplicate Selected Deck', '', selected ? '' : 'disabled') + '</div>' +
    '<section class="my-decks" aria-labelledby="my-title"><div class="section-head"><h2 id="my-title">My Decks</h2>' +
    button('import', 'Import JSON') + '<input type="file" id="import-file" accept=".json,application/json" hidden></div>' +
    '<p class="notice" id="library-notice" role="status">' + escape(libraryNotice) + '</p>' +
    (customDecks.length ? '<div class="deck-grid">' + customDecks.map(deck => {
      const id = escape(deck.id);
      return '<div class="custom-tile">' + deckTile(deck) + '<div class="management">' +
        button('play-custom', 'Play', '', 'data-id="' + id + '"') +
        button('edit', 'Edit / Rename', '', 'data-id="' + id + '"') +
        button('export', 'Export', '', 'data-id="' + id + '"') +
        button('delete', 'Delete', '', 'data-id="' + id + '"') + '</div></div>';
    }).join('') + '</div>' : '<p>Create a deck or import one to use your own questions.</p>') + '</section>');
}

function storeDecks(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    customDecks = next;
  } catch {
    throw new Error('This browser could not save the change. Check available browser storage and try again.');
  }
}

function openEditor(deck, duplicate = false) {
  const origin = phase;
  const title = deck ? (duplicate ? deck.title.slice(0, titleLimit - 5) + ' Copy' : deck.title) : '';
  editor = {
    origin, id: duplicate ? undefined : deck?.id,
    draft: {
      title, description: deck?.description || '',
      questions: deck ? deckQuestions(deck).map(({ a, b, context }) => ({ a, b, context })) : [{ a: '', b: '' }],
    },
  };
  editor.initial = JSON.stringify(editor.draft);
  renderEditor();
}

function renderEditor() {
  const { draft, id } = editor;
  const updating = phase === Phase.EDITOR;
  show(Phase.EDITOR, banner(id ? 'Edit Deck' : 'Create a Question Deck') +
    '<form id="deck-form" novalidate><div class="editor-info"><label>Deck name<input name="title" maxlength="' +
    titleLimit + '" required value="' + escape(draft.title) + '"></label><label>Description (optional)<textarea name="description" maxlength="' +
    descriptionLimit + '" rows="2">' + escape(draft.description) + '</textarea></label></div>' +
    '<div class="editor-questions">' + draft.questions.map((entry, index) => {
      const attr = 'data-index="' + index + '"';
      return '<fieldset class="editor-question" ' + attr + '><legend>Question ' + (index + 1) +
        '</legend><div class="fields">' + ['a', 'b'].map(key =>
          '<label class="input-' + key + '">Option ' + key.toUpperCase() + '<textarea name="' + key + '" maxlength="' +
          answerLimit + '" required rows="2">' + escape(entry[key]) + '</textarea></label>').join('') +
        '</div>' + (entry.context ? '<label>Shared context<textarea name="context" maxlength="' + answerLimit + '" rows="2">' +
          escape(entry.context) + '</textarea></label>' : '') + '<div class="actions question-actions">' +
        button('up', 'Move up', '', attr + (index === 0 ? ' disabled' : '')) +
        button('down', 'Move down', '', attr + (index === draft.questions.length - 1 ? ' disabled' : '')) +
        button('remove', 'Remove', '', attr) + '</div></fieldset>';
    }).join('') + '</div><p id="editor-error" class="notice" role="alert"></p><div class="actions">' +
    button('add-question', '+ Add Question') +
    '<button type="submit" class="button gold">Save Deck</button>' + button('cancel', 'Cancel') + '</div></form>', !updating);
}

function editorDirty() {
  return phase === Phase.EDITOR && JSON.stringify(editor.draft) !== editor.initial;
}

function adjustQuestions(action, index) {
  const questions = editor.draft.questions;
  if (action === 'add-question') {
    questions.push({ a: '', b: '' });
    index = questions.length - 1;
  } else if (action === 'remove') {
    questions.splice(index, 1);
    index = Math.min(index, questions.length - 1);
  } else {
    const destination = index + (action === 'up' ? -1 : 1);
    [questions[index], questions[destination]] = [questions[destination], questions[index]];
    index = destination;
  }
  renderEditor();
  const row = screen.querySelector('fieldset[data-index="' + index + '"]');
  (row?.querySelector(action === 'up' || action === 'down' ? '[data-action="' + action + '"]:enabled, textarea' : 'textarea')
    || screen.querySelector('[data-action="add-question"]')).focus();
}

function notice(message) {
  libraryNotice = message;
  screen.querySelector('#library-notice').textContent = message;
}

function help() {
  show(Phase.HELP, banner('How to Play') + '<div class="instructions"><ol>' +
    ['Choose a question deck or start a quick game.', 'Click each card to reveal its answer.',
      'Ask the group which option they would rather choose.',
      'Record the votes using the plus and minus buttons.',
      'Lock in the votes to reveal the group’s most popular choice.',
      'Discuss the results before moving to the next question.'].map(step => '<li>' + step + '</li>').join('') +
    '</ol><p>The presenter controls the game. The group can vote out loud or by a show of hands. No additional devices are required.</p>' +
    '<p>Credit union scenarios are hypothetical discussion prompts.</p>' + button('home', '← Back to Home') + '</div>');
}

function start(deck) {
  selected = deck.id;
  session = { deck, order: shuffle(deckQuestions(deck)), index: 0, completed: new Set(), skipped: new Set() };
  round();
}

function card(index, letter, theme, text) {
  return '<article class="choice ' + theme + '" data-choice="' + index + '">' +
    '<div class="flipper"><button type="button" class="face front" data-action="reveal" data-index="' + index +
    '" aria-label="Reveal option ' + letter + '"><span class="question-mark" aria-hidden="true">?</span>' +
    '<strong>Option ' + letter + '</strong><span class="reveal-hint">Click to reveal</span></button>' +
    '<div class="face answer" aria-hidden="true" tabindex="-1" role="group" aria-label="Option ' + letter +
    '"><p>' + escape(text) + '</p><div class="result-metric" hidden></div></div></div></article>';
}

function counter(index, letter, theme) {
  return '<div class="counter ' + theme + '" aria-label="Option ' + letter + ' votes">' +
    button('minus', '−', '', 'data-index="' + index + '" aria-label="Subtract a vote from option ' + letter + '" disabled') +
    '<output id="votes-' + index + '" aria-label="Option ' + letter + ' votes">0</output>' +
    button('plus', '+', '', 'data-index="' + index + '" aria-label="Add a vote to option ' + letter + '" disabled') + '</div>';
}

function round() {
  Object.assign(session, { votes: [0, 0], reveals: ['hidden', 'hidden'], result: null });
  const { a, b, context } = question();
  show(Phase.REVEAL, '<div class="question-header">' + banner(session.deck.heading || 'Would you rather…') +
    '<p class="question-context">' + escape(context) + '</p></div>' +
    '<div class="choices">' + card(0, 'A', 'blue', a) + card(1, 'B', 'green', b) + '</div>' +
    '<div class="vote-area"><div class="counters">' + counter(0, 'A', 'blue') + counter(1, 'B', 'green') +
    '</div><output class="total" aria-live="polite">Total votes: 0</output></div>' +
    '<div class="round-actions">' + button('decks', '← Back to Decks', 'round-back') +
    '<div class="round-primary">' + button('lock', 'Lock In Votes', 'gold', 'disabled') +
    '<div class="discussion" hidden><p>What made you choose your answer?</p>' +
    button('next', 'Next Question <span aria-hidden="true">▶</span>', 'gold') + '</div></div>' +
    '<details class="presenter"><summary class="button">Presenter</summary><div class="presenter-menu">' +
    button('full', fullscreenLabel()) + button('skip', 'Skip Question') +
    button('restart', 'Restart Session') + button('home', 'Return to Home') + '</div></details></div>' +
    '<p class="progress">' + escape(session.deck.title) + ' · Question ' + (session.index + 1) +
    ' of ' + session.order.length + '</p>');
  fitAnswers();
}

function fitAnswers() {
  for (const answer of screen.querySelectorAll('.answer')) {
    const text = answer.querySelector('p');
    text.style.fontSize = '';
    let size = parseFloat(getComputedStyle(text).fontSize);
    while (size > 15 && (answer.scrollHeight > answer.clientHeight + 1 || text.scrollWidth > text.clientWidth + 1)) {
      size = Math.max(15, size - 1);
      text.style.fontSize = size + 'px';
    }
  }
}

function updateVotes() {
  const voting = phase === Phase.VOTING;
  session.votes.forEach((votes, index) => {
    screen.querySelector('#votes-' + index).value = votes;
    screen.querySelector('[data-action="minus"][data-index="' + index + '"]').disabled = !voting || votes === 0;
    screen.querySelector('[data-action="plus"][data-index="' + index + '"]').disabled = !voting;
  });
  const total = session.votes[0] + session.votes[1];
  screen.querySelector('.total').value = 'Total votes: ' + total;
  screen.querySelector('[data-action="lock"]').disabled = !voting || total === 0;
}

async function reveal(index) {
  if (phase !== Phase.REVEAL || session.reveals[index] !== 'hidden') return;
  const choice = screen.querySelector('[data-choice="' + index + '"]');
  const front = choice.querySelector('.front');
  const hadFocus = front === document.activeElement;
  session.reveals[index] = 'flipping';
  front.disabled = true;
  playSound('flip');
  choice.classList.add('revealed');
  const animation = choice.querySelector('.flipper').getAnimations().find(item => item.transitionProperty === 'transform');
  if (animation) await animation.finished.catch(() => {});
  session.reveals[index] = 'shown';
  const answer = choice.querySelector('.answer');
  answer.removeAttribute('aria-hidden');
  if (hadFocus && document.activeElement === document.body) answer.focus({ preventScroll: true });
  if (session.reveals.every(state => state === 'shown')) {
    phase = Phase.VOTING;
    updateVotes();
  }
}

function vote(index, delta) {
  if (phase !== Phase.VOTING || (delta < 0 && session.votes[index] === 0)) return;
  session.votes[index] += delta;
  updateVotes();
  playSound('vote');
}

async function lock() {
  if (phase !== Phase.VOTING || !session.votes.some(Boolean)) return;
  phase = Phase.TRANSITION;
  playSound('lock');
  session.result = tally(session.votes);
  session.completed.add(question().id);
  updateVotes();
  screen.querySelector('.presenter').open = false;
  screen.querySelector('.presenter').inert = true;
  screen.querySelector('.round-back').disabled = true;

  const { winner, percentages } = session.result;
  const choices = screen.querySelector('.choices');
  const cards = Array.from(choices.children);
  const previous = cards.map(card => card.getBoundingClientRect());
  screen.classList.add('locked');
  choices.classList.add(winner === null ? 'tie-layout' : 'win-layout');
  if (winner !== null) {
    cards[winner].classList.add('winner');
    cards[1 - winner].classList.add('runner-up');
    // Keep reading order aligned with the results layout.
    if (winner === 1) choices.prepend(cards[1]);
  }
  const animations = cards.map((card, index) => {
    const metric = card.querySelector('.result-metric');
    metric.textContent = session.votes[index] + (session.votes[index] === 1 ? ' vote' : ' votes') + '  |  ' + percentages[index] + '%';
    metric.hidden = false;
    if (reducedMotion.matches) return null;
    const next = card.getBoundingClientRect();
    const before = previous[index];
    // Fade through the stacking crossover while the live cards move and resize.
    return card.animate([
      { transform: 'translate(' + (before.left - next.left) + 'px,' + (before.top - next.top) +
        'px) scale(' + before.width / next.width + ',' + before.height / next.height + ')', opacity: 1 },
      { opacity: winner === null ? .95 : .18, offset: .43 },
      { transform: 'none', opacity: 1 },
    ], { duration: 850, easing: 'cubic-bezier(.22,.65,.23,1)' });
  });
  fitAnswers();
  await Promise.all(animations.filter(Boolean).map(animation => animation.finished.catch(() => {})));
  if (phase !== Phase.TRANSITION) return;
  phase = Phase.RESULTS;
  screen.querySelector('.banner span').textContent = winner === null ? 'It’s a tie!' : 'The group has spoken!';
  choices.classList.add('celebrate');
  screen.querySelector('.discussion').hidden = false;
  screen.querySelector('.presenter').inert = false;
  screen.querySelector('.round-back').disabled = false;
  screen.querySelector('h1').focus({ preventScroll: true });
  playSound('result');
}

function advance(skip = false) {
  if (skip) {
    if (![Phase.REVEAL, Phase.VOTING].includes(phase) || moving()) return;
    if (session.votes.some(Boolean) && !confirm('Skip this question and discard its votes?')) return;
    session.skipped.add(question().id);
  } else if (phase !== Phase.RESULTS) return;
  session.index++;
  if (session.index < session.order.length) round();
  else complete();
}

function complete() {
  const count = session.completed.size;
  show(Phase.COMPLETE, banner('That’s a wrap!') + '<div class="completion"><h2>' +
    escape(session.deck.title) + '</h2><p>' + count + (count === 1 ? ' question' : ' questions') +
    ' completed</p><div class="actions">' + button('again', 'Play Again', 'gold') +
    button('decks', 'Choose Another Deck') + button('home', 'Return to Home') + '</div></div>');
}

function fullscreenLabel() {
  return document.fullscreenElement || shell.classList.contains('expanded') ? 'Exit Fullscreen' : 'Fullscreen';
}

async function fullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else if (shell.classList.contains('expanded')) {
    shell.classList.remove('expanded');
  } else {
    try {
      if (!shell.requestFullscreen) throw new Error();
      await shell.requestFullscreen();
    } catch {
      shell.classList.add('expanded');
    }
  }
  syncFullscreen();
}

function syncFullscreen() {
  const button = screen.querySelector('[data-action="full"]');
  if (button) button.textContent = fullscreenLabel();
  fitAnswers();
}

function exportDeck(deck) {
  const blob = new Blob([JSON.stringify({ version: 1, title: deck.title, description: deck.description,
    questions: deck.questions.map(({ a, b, context }) => ({ a, b, context })) }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = (deck.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'would-you-rather-deck') + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

screen.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control || control.disabled) return;
  const { action, id } = control.dataset;
  const index = Number(control.dataset.index);
  if (phase === Phase.TRANSITION) return;
  if (!['reveal', 'plus', 'minus', 'lock'].includes(action)) playSound('select');
  if (['home', 'decks', 'restart'].includes(action) && active()) {
    if (moving() || !confirm(action === 'restart' ? 'Restart this session and clear its progress?' : 'Leave this session and clear its progress?')) return;
  }
  switch (action) {
    case 'quick': start(builtInDecks[0]); break;
    case 'start': start(findDeck(selected)); break;
    case 'play-custom': start(findDeck(id)); break;
    case 'again':
    case 'restart': start(session.deck); break;
    case 'home': home(); break;
    case 'decks': decks(); break;
    case 'help': help(); break;
    case 'add': openEditor(); break;
    case 'edit': openEditor(findDeck(id)); break;
    case 'copy': openEditor(findDeck(selected), true); break;
    case 'cancel':
      if (!editorDirty() || confirm('Discard your unsaved deck changes?')) {
        if (editor.origin === Phase.HOME) home();
        else decks();
      }
      break;
    case 'add-question':
    case 'remove':
    case 'up':
    case 'down': adjustQuestions(action, index); break;
    case 'import': screen.querySelector('#import-file').click(); break;
    case 'export': exportDeck(findDeck(id)); break;
    case 'delete':
      if (confirm('Delete “' + findDeck(id).title + '”?')) {
        try {
          storeDecks(customDecks.filter(deck => deck.id !== id));
          libraryNotice = 'Deck deleted.';
          decks();
        } catch (error) { notice(error.message); }
      }
      break;
    case 'reveal': void reveal(index); break;
    case 'plus': vote(index, 1); break;
    case 'minus': vote(index, -1); break;
    case 'lock': void lock(); break;
    case 'next': advance(); break;
    case 'skip': advance(true); break;
    case 'full': void fullscreen(); break;
  }
});

screen.addEventListener('input', event => {
  if (phase !== Phase.EDITOR) return;
  const field = event.target;
  const row = field.closest('fieldset');
  const target = row ? editor.draft.questions[Number(row.dataset.index)] : editor.draft;
  target[field.name] = field.value;
});

screen.addEventListener('change', async event => {
  if (event.target.name === 'deck') {
    selected = event.target.value;
    for (const action of ['start', 'copy']) screen.querySelector('[data-action="' + action + '"]').disabled = false;
    return;
  }
  if (event.target.id !== 'import-file') return;
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('Choose a JSON file smaller than 5 MB.');
    let data;
    try { data = JSON.parse(await file.text()); }
    catch { throw new Error('The file is not valid JSON.'); }
    if (data?.version !== 1) throw new Error('Choose a Would You Rather deck exported in version 1 format.');
    const deck = identifyDeck(data);
    if (phase !== Phase.DECKS) return;
    storeDecks([...customDecks, deck]);
    selected = deck.id;
    libraryNotice = 'Deck imported.';
    decks();
  } catch (error) {
    if (phase === Phase.DECKS) notice(error.message);
  }
});

screen.addEventListener('submit', event => {
  event.preventDefault();
  if (phase !== Phase.EDITOR) return;
  try {
    const deck = identifyDeck(editor.draft, editor.id);
    storeDecks(editor.id ? customDecks.map(existing => existing.id === deck.id ? deck : existing) : [...customDecks, deck]);
    selected = deck.id;
    libraryNotice = 'Deck saved.';
    decks();
  } catch (error) {
    screen.querySelector('#editor-error').textContent = error.message;
  }
});

sound.addEventListener('click', () => {
  soundOn = !soundOn;
  sound.setAttribute('aria-pressed', soundOn);
  sound.textContent = soundOn ? 'Sound on' : 'Sound off';
  playSound('select');
});
shell.querySelector('.masthead').addEventListener('click', event => {
  if (!event.target.closest('a')) return;
  if ((active() && (moving() || !confirm('Leave this session and clear its progress?'))) ||
      (editorDirty() && !confirm('Discard your unsaved deck changes?'))) event.preventDefault();
  else {
    session = null;
    phase = Phase.HOME;
  }
});
window.addEventListener('beforeunload', event => {
  if (!editorDirty() && !active()) return;
  event.preventDefault();
  event.returnValue = true;
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.isComposing ||
    event.target.closest('input, textarea, select, [contenteditable]')) return;
  if (event.key === 'Escape' && shell.classList.contains('expanded')) {
    shell.classList.remove('expanded');
    syncFullscreen();
  }
  if (!active() || phase === Phase.TRANSITION) return;
  if (event.key === '1' || event.key === '2') void reveal(Number(event.key) - 1);
  if (event.key.toLowerCase() === 'f') void fullscreen();
  if (event.key === 'Enter' && !event.target.closest('a, button, summary')) {
    if (phase === Phase.VOTING) void lock();
    if (phase === Phase.RESULTS) advance();
  }
});
document.addEventListener('fullscreenchange', syncFullscreen);
window.addEventListener('resize', fitAnswers);
home(false);
