'use strict';

const { presets, money, parse, dateKey, impact, guidance, validate, toTrail, fromTrail } = AscentModel;
const get = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const memberTemplate = get('#member-template');
const dialog = get('#payment-dialog');
const dialogContent = get('#dialog-content');
const form = get('#scenario-form');
const scenarioSelector = get('#present-scenario');
const defaultAccount = () => ({ ...presets[0], due: dateKey(21) });
const state = { account: defaultAccount(), payment: 50000, preset: '0' };
const modelNote = 'Estimated interest equals the remaining statement balance × purchase APR × 30 ÷ 365. This educational model assumes an eligible purchase grace period, a fictional 30-day estimation period and timely payment. Actual interest depends on issuer policies, transaction dates, daily balances, prior balances and applicable grace periods.';

all('.model-note').forEach(element => { element.textContent = modelNote; });

const routePoints = [
  [0, 21, 320], [.15, 133, 278], [.25, 221, 266], [.35, 289, 221],
  [.47, 348, 209], [.57, 398, 174], [.64, 461, 162], [.73, 503, 169],
  [.82, 551, 146], [.91, 592, 110], [1, 632, 94]
];

function drawLandscape(canvas) {
  const context = canvas.getContext('2d');
  const sky = context.createLinearGradient(0, 0, 0, 348);
  sky.addColorStop(0, '#102941');
  sky.addColorStop(.56, '#1b3d58');
  sky.addColorStop(1, '#557990');
  context.fillStyle = sky;
  context.fillRect(0, 0, 720, 348);
  const light = context.createRadialGradient(630, 52, 4, 630, 52, 265);
  light.addColorStop(0, '#a4c3d64a');
  light.addColorStop(1, '#a4c3d600');
  context.fillStyle = light;
  context.fillRect(0, 0, 720, 348);
  const polygon = (fill, points) => {
    context.fillStyle = fill;
    context.beginPath();
    points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.closePath();
    context.fill();
  };
  polygon('#385c75', [[0,240],[94,176],[144,204],[253,126],[303,157],[355,111],[448,189],[519,137],[584,169],[720,119],[720,348],[0,348]]);
  polygon('#2b506b', [[0,270],[85,209],[152,241],[238,193],[271,210],[339,155],[433,209],[493,178],[545,216],[720,152],[720,348],[0,348]]);
  polygon('#487594', [[0,338],[149,273],[218,259],[293,211],[339,227],[449,151],[498,175],[523,169],[631,82],[720,146],[720,348],[0,348]]);
  polygon('#719bb6', [[449,151],[498,175],[523,169],[631,82],[606,138],[561,189],[566,158],[496,209],[481,187]]);
  polygon('#9dbdce', [[590,116],[631,82],[668,109],[644,107],[626,120],[631,97]]);
  polygon('#335975', [[0,348],[81,321],[178,299],[205,313],[308,257],[348,274],[442,213],[477,232],[589,179],[611,202],[658,146],[720,171],[720,348]]);
  polygon('#234861', [[0,348],[157,330],[238,340],[355,291],[413,310],[527,254],[567,272],[664,225],[720,260],[720,348]]);
  polygon('#183a53', [[0,348],[208,348],[289,330],[345,345],[481,303],[543,317],[661,274],[720,291],[720,348]]);
  return context;
}

function trailPoint(position) {
  const index = routePoints.findIndex(([stop]) => stop >= position);
  if (index <= 0) return routePoints[0].slice(1);
  const [start, x1, y1] = routePoints[index - 1];
  const [end, x2, y2] = routePoints[index];
  const ratio = (position - start) / (end - start);
  return [x1 + ratio * (x2 - x1), y1 + ratio * (y2 - y1)];
}

function positionFromPointer(event, element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  const x = (event.clientX - left) / width * 720;
  const y = (event.clientY - top) / height * 348;
  let nearest = Infinity;
  let position = 0;
  for (let index = 1; index < routePoints.length; index++) {
    const [start, x1, y1] = routePoints[index - 1];
    const [end, x2, y2] = routePoints[index];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const ratio = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
    const distance = (x - x1 - dx * ratio) ** 2 + (y - y1 - dy * ratio) ** 2;
    if (distance < nearest) {
      nearest = distance;
      position = start + (end - start) * ratio;
    }
  }
  return position;
}

function paintTrail(context, landscape, position) {
  context.drawImage(landscape, 0, 0);
  const strokeTrail = (end, color, width) => {
    context.beginPath();
    context.moveTo(...routePoints[0].slice(1));
    routePoints.slice(1).forEach(([stop, x, y]) => {
      if (stop < end) context.lineTo(x, y);
    });
    context.lineTo(...trailPoint(end));
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke();
  };
  strokeTrail(1, '#c7dae8', 7);
  strokeTrail(position, '#ff6481', 9);
  [.15, .64, 1, position].forEach((stop, index) => {
    const marker = index === 3;
    context.beginPath();
    context.arc(...trailPoint(stop), marker ? 15 : 8, 0, Math.PI * 2);
    context.fillStyle = marker ? '#b41842' : '#284e6b';
    context.fill();
    context.strokeStyle = '#fff';
    context.lineWidth = marker ? 4 : 3;
    context.stroke();
    if (marker) {
      context.fillStyle = '#fff';
      context.font = 'bold 16px system-ui';
      context.textAlign = 'center';
      const [x, y] = trailPoint(stop);
      context.fillText(stop === 1 ? '⚑' : stop === .64 ? '✓' : '▲', x, y + 5);
    }
  });
}

function createLandscapeContext(canvas) {
  const landscape = document.createElement('canvas');
  landscape.width = canvas.width;
  landscape.height = canvas.height;
  drawLandscape(landscape);
  return { context: canvas.getContext('2d'), landscape };
}

const preview = createLandscapeContext(get('#hero-landscape'));
paintTrail(preview.context, preview.landscape, toTrail(state.account, state.payment));

function setPayment(amount, editing) {
  state.payment = Math.max(0, Math.min(state.account.current, amount));
  render(editing);
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    .format(new Date(value + 'T12:00:00'));
}

function mountMember(container) {
  container.append(memberTemplate.content.cloneNode(true));
  const find = selector => container.querySelector(selector);
  const trail = find('.trail-input');
  const hint = find('.trail-hint');
  hint.id = container.id + '-trail-hint';
  trail.setAttribute('aria-describedby', hint.id);
  const range = find('.payment-range');
  const amount = find('.payment-amount');
  const error = find('.amount-error');
  error.id = container.id + '-amount-error';
  amount.setAttribute('aria-describedby', error.id);
  const peaks = [...container.querySelectorAll('.peak')];
  const actions = [...container.querySelectorAll('[data-payment]')];
  const metrics = [...container.querySelectorAll('[data-metric]')];
  const memberGuide = find('.member-guide');
  const milestone = find('.milestone');
  const explanation = find('.guidance');
  const estimate = find('.estimate strong');
  const scenario = find('.member-scenario');
  const due = find('.due');
  const { context, landscape } = createLandscapeContext(find('canvas'));
  let shown = toTrail(state.account, state.payment);
  let frame = 0;
  let activePointer = null;

  const move = event => setPayment(fromTrail(state.account, positionFromPointer(event, find('.landscape'))));
  trail.addEventListener('pointerdown', event => {
    if (event.button !== 0 || activePointer !== null) return;
    activePointer = event.pointerId;
    trail.setPointerCapture(event.pointerId);
    move(event);
  });
  trail.addEventListener('pointermove', event => {
    if (activePointer === event.pointerId) move(event);
  });
  trail.addEventListener('pointerup', event => {
    if (activePointer !== event.pointerId) return;
    move(event);
    activePointer = null;
  });
  const clearPointer = event => {
    if (activePointer === event.pointerId) activePointer = null;
  };
  trail.addEventListener('pointercancel', clearPointer);
  trail.addEventListener('lostpointercapture', clearPointer);
  trail.addEventListener('keydown', event => {
    const step = Math.max(1, Math.round(state.account.current / 100));
    const values = {
      ArrowRight: state.payment + step, ArrowUp: state.payment + step,
      ArrowLeft: state.payment - step, ArrowDown: state.payment - step,
      PageUp: state.payment + step * 10, PageDown: state.payment - step * 10,
      Home: 0, End: state.account.current
    };
    if (!Object.hasOwn(values, event.key)) return;
    event.preventDefault();
    setPayment(values[event.key]);
  });
  range.addEventListener('input', () => setPayment(parse(range.value)));
  amount.addEventListener('input', () => {
    const cents = parse(amount.value);
    if (!Number.isFinite(cents) || cents > state.account.current) {
      error.textContent = 'Enter an amount from $0.00 to ' + money(state.account.current) + ' with up to two decimal places.';
      amount.setAttribute('aria-invalid', 'true');
      actions.forEach(button => { button.disabled = true; });
      return;
    }
    setPayment(cents, amount);
  });
  amount.addEventListener('blur', () => {
    if (!amount.hasAttribute('aria-invalid')) amount.value = (state.payment / 100).toFixed(2);
  });
  peaks.forEach(button => button.addEventListener('click', () => setPayment(state.account[button.dataset.milestone])));
  actions.forEach(button => button.addEventListener('click', () => openPayment(button.dataset.payment)));

  return (result, title, message, editing) => {
    const { account, payment } = state;
    scenario.textContent = account.name;
    due.textContent = 'Due ' + formatDate(account.due);
    range.max = (account.current / 100).toFixed(2);
    range.value = (payment / 100).toFixed(2);
    range.disabled = account.current === 0;
    range.setAttribute('aria-valuetext', money(payment));
    trail.setAttribute('aria-valuemin', '0');
    trail.setAttribute('aria-valuemax', range.max);
    trail.setAttribute('aria-valuenow', range.value);
    trail.setAttribute('aria-valuetext', money(payment));
    if (editing !== amount) amount.value = (payment / 100).toFixed(2);
    amount.removeAttribute('aria-invalid');
    error.textContent = '';
    amount.disabled = account.current === 0;
    actions.forEach(button => { button.disabled = payment === 0; });
    peaks.forEach(button => {
      const value = account[button.dataset.milestone];
      button.querySelector('b').textContent = money(value);
      button.setAttribute('aria-pressed', String(payment === value));
    });
    estimate.textContent = money(result.estimate);
    metrics.forEach(element => {
      const key = element.dataset.metric;
      element.textContent = key === 'covered' ? result.covered.toFixed(1) + '%' : money(result[key]);
    });
    const achieved = account.current > 0 && payment > 0 && payment >= account.statement;
    if (milestone.textContent !== title) milestone.textContent = title;
    memberGuide.classList.toggle('achieved', achieved);
    explanation.textContent = message;
    cancelAnimationFrame(frame);
    const target = toTrail(account, payment);
    if (reducedMotion.matches || container.closest('[hidden]') || activePointer !== null) {
      shown = target;
      paintTrail(context, landscape, shown);
      return;
    }
    const start = shown;
    const time = performance.now();
    function animate(now) {
      const progress = Math.min(1, (now - time) / 210);
      shown = start + (target - start) * (1 - (1 - progress) ** 3);
      paintTrail(context, landscape, shown);
      if (progress < 1) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  };
}

const members = ['#demo-device', '#present-device'].map(selector => mountMember(get(selector)));
const quickButtons = all('[data-quick]');
const quickAmount = key => key === 'partial'
  ? Math.round((state.account.minimum + state.account.statement) / 2)
  : state.account[key];
quickButtons.forEach(button => button.addEventListener('click', () => setPayment(quickAmount(button.dataset.quick))));

function render(editing) {
  const { account, payment } = state;
  const result = impact(account, payment);
  const [title, message] = guidance(account, payment, result.statement);
  members.forEach(update => update(result, title, message, editing));
  get('#leader-payment').textContent = money(payment);
  get('#leader-interest').textContent = money(result.estimate);
  get('#leader-balance').textContent = money(result.remaining);
  get('#leader-savings').textContent = money(result.savings);
  get('#leader-milestone').textContent = title;
  get('#leader-guidance').textContent = message;
  quickButtons.forEach(button => button.setAttribute('aria-pressed', String(payment === quickAmount(button.dataset.quick))));
  scenarioSelector.value = state.preset;
}

function fillForm(account) {
  ['current', 'statement', 'minimum', 'apr'].forEach(field => {
    form.elements.namedItem(field).value = (account[field] / 100).toFixed(2);
  });
  form.elements.due.value = account.due;
  get('#scenario-error').textContent = '';
}

function apply(account, preset, initialPayment) {
  state.account = account;
  state.preset = preset;
  fillForm(account);
  setPayment(initialPayment);
}

const make = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
};

presets.forEach((preset, index) => {
  scenarioSelector.add(new Option(preset.name, String(index)));
  const button = make('button', preset.name);
  button.append(make('small', money(preset.current)));
  button.addEventListener('click', () => {
    fillForm({ ...preset, due: dateKey(21) });
    form.elements.current.focus();
  });
  get('#presets').append(button);
});
scenarioSelector.add(new Option('Custom scenario', 'custom'));
scenarioSelector.lastElementChild.disabled = true;
scenarioSelector.addEventListener('change', () => {
  const preset = presets[Number(scenarioSelector.value)];
  apply({ ...preset, due: dateKey(21) }, scenarioSelector.value,
    preset === presets[0] ? 50000 : quickInitial(preset));
});

function quickInitial(account) {
  return Math.round((account.minimum + account.statement) / 2);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const account = Object.fromEntries(['current', 'statement', 'minimum', 'apr'].map(field => [field, parse(data.get(field))]));
  account.due = data.get('due');
  const issue = validate(account);
  get('#scenario-error').textContent = issue;
  if (issue) return;
  const index = presets.findIndex(preset => Object.keys(preset).every(key => key === 'name' || preset[key] === account[key]));
  account.name = index < 0 ? 'Custom scenario' : presets[index].name;
  apply(account, index < 0 || account.due !== dateKey(21) ? 'custom' : String(index),
    index === 0 ? 50000 : quickInitial(account));
  location.hash = event.submitter?.value || 'demo';
});
form.addEventListener('input', () => { get('#scenario-error').textContent = ''; });
all('[data-reset]').forEach(button => button.addEventListener('click', () => apply(defaultAccount(), '0', 50000)));

function openPayment(type) {
  const scheduled = type === 'schedule';
  const { account, payment } = state;
  const content = make('form');
  const heading = make('h2', scheduled ? 'Schedule a simulated payment' : 'Review simulated payment');
  heading.id = 'dialog-title';
  content.append(make('p', 'Payment simulation', 'kicker'), heading);
  const facts = make('dl');
  const items = [
    ['Payment amount', money(payment)],
    ['Funding account', 'Fictional checking •• 0428'],
    ['Projected card balance', money(account.current - payment)]
  ];
  if (!scheduled) items.push(['Payment date', formatDate(dateKey())]);
  items.forEach(([label, value]) => facts.append(make('dt', label), make('dd', value)));
  content.append(facts);
  const date = make('input');
  if (scheduled) {
    date.type = 'date';
    date.required = true;
    date.min = dateKey(1);
    date.value = account.due > dateKey() ? account.due : date.min;
    const label = make('label', 'Payment date');
    label.append(date);
    content.append(label);
    const early = () => date.value > account.due ? 'The selected date is after the fictional due date.' : '';
    const dateHint = make('p', early(), 'notice');
    dateHint.setAttribute('aria-live', 'polite');
    date.addEventListener('input', () => { dateHint.textContent = early(); });
    content.append(dateHint);
  }
  if (payment < account.minimum) content.append(make('p', 'This amount is below the fictional minimum amount due.', 'notice'));
  const actions = make('div', '', 'actions');
  const cancel = make('button', 'Cancel');
  cancel.type = 'button';
  cancel.addEventListener('click', () => dialog.close());
  const submit = make('button', scheduled ? 'Confirm schedule' : 'Confirm simulated payment', 'primary');
  actions.append(cancel, submit);
  content.append(actions);
  content.addEventListener('submit', event => {
    event.preventDefault();
    const complete = make('h2', scheduled ? 'Simulated payment scheduled' : 'Simulated payment completed');
    complete.id = 'dialog-title';
    const message = make('p', money(payment) + (scheduled ? ' is scheduled for ' + formatDate(date.value) + ' in this simulation.' : ' was marked completed in this simulation.'));
    const done = make('button', 'Done', 'primary');
    done.addEventListener('click', () => dialog.close());
    const doneActions = make('div', '', 'actions');
    doneActions.append(done);
    dialogContent.replaceChildren(make('p', 'Payment simulation', 'kicker'), complete, message,
      make('p', 'No funds were moved. The fictional account remains available for comparison.', 'notice'), doneActions);
    done.focus();
  });
  dialogContent.replaceChildren(content);
  dialog.showModal();
  cancel.focus();
}

const fullscreen = get('#fullscreen');
function setViewportPresentation(active) {
  document.body.classList.toggle('viewport-presentation', active);
  fullscreen.textContent = active ? 'Exit expanded view' : 'Fullscreen';
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dialog.open && !document.fullscreenElement) setViewportPresentation(false);
});
fullscreen.addEventListener('click', async () => {
  try {
    if (document.body.classList.contains('viewport-presentation')) setViewportPresentation(false);
    else if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    setViewportPresentation(true);
  }
});
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
});
const navigationToggle = get('#toggle-nav');
function setNavigation(visible) {
  get('#site-header').hidden = !visible;
  navigationToggle.textContent = visible ? 'Hide navigation' : 'Show navigation';
  navigationToggle.setAttribute('aria-expanded', String(visible));
}
navigationToggle.addEventListener('click', () => setNavigation(get('#site-header').hidden));

const pages = all('.page');
function route(focus) {
  const requested = location.hash.slice(1);
  if (requested === 'main') return;
  const page = pages.find(section => section.id === requested) || pages[0];
  pages.forEach(section => { section.hidden = section !== page; });
  all('.site-header nav a').forEach(link => {
    if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (page.id !== 'presentation') {
    setViewportPresentation(false);
    setNavigation(true);
  }
  if (focus) {
    get('#main').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  render();
}

fillForm(state.account);
route(false);
window.addEventListener('hashchange', () => route(true));
