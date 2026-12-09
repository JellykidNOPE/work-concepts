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
  const gradient = (x1, y1, x2, y2, stops) => {
    const fill = context.createLinearGradient(x1, y1, x2, y2);
    stops.forEach(([position, color]) => fill.addColorStop(position, color));
    return fill;
  };
  const polygon = (fill, points) => {
    context.fillStyle = fill;
    context.beginPath();
    points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.closePath();
    context.fill();
  };
  context.fillStyle = gradient(0, 10, 90, 340, [[0, '#102941'], [.52, '#1b4160'], [.82, '#4e7896'], [1, '#839faf']]);
  context.fillRect(0, 0, 720, 348);

  const haze = context.createRadialGradient(613, 148, 10, 613, 148, 365);
  haze.addColorStop(0, '#c7b39b61');
  haze.addColorStop(.53, '#81aaca33');
  haze.addColorStop(1, '#81aaca00');
  context.fillStyle = haze;
  context.fillRect(0, 0, 720, 348);

  function range(ridge, stops) {
    polygon(gradient(0, ridge[0][1] - 80, 0, 348, stops), [...ridge, [720, 348], [0, 348]]);
  }
  range([[0, 245], [54, 228], [87, 232], [151, 199], [199, 209], [252, 181], [312, 207], [354, 179], [407, 207], [460, 186], [505, 212], [574, 171], [620, 192], [666, 172], [720, 197]],
    [[0, '#6389a3'], [1, '#355972']]);
  range([[0, 269], [42, 260], [72, 243], [119, 260], [169, 231], [202, 242], [235, 225], [282, 246], [332, 210], [365, 218], [392, 202], [445, 232], [504, 202], [573, 237], [622, 194], [720, 236]],
    [[0, '#487390'], [1, '#294761']]);
  range([[0, 298], [42, 289], [91, 267], [131, 270], [182, 242], [223, 258], [273, 248], [309, 267], [367, 223], [395, 207], [415, 228], [451, 239], [503, 212], [565, 253], [633, 219], [720, 245]],
    [[0, '#365f82'], [1, '#193850']]);

  const mist = gradient(0, 216, 0, 330, [[0, '#83aed100'], [.45, '#83aed151'], [1, '#83aed100']]);
  polygon(mist, [[0, 224], [161, 238], [304, 235], [457, 257], [720, 203], [720, 306], [451, 296], [228, 313], [0, 298]]);

  range([[0, 335], [100, 312], [153, 318], [235, 287], [286, 296], [338, 260], [397, 227], [448, 215], [480, 190], [505, 196], [539, 161], [563, 150], [598, 121], [630, 93], [652, 119], [671, 129], [690, 150], [720, 156]],
    [[0, '#527e9f'], [.57, '#2a5374'], [1, '#102942']]);

  const blueSnow = gradient(530, 106, 503, 262, [[0, '#d5e7f0'], [.36, '#86aec9'], [1, '#426d90']]);
  polygon(blueSnow, [[630, 93], [620, 123], [611, 131], [599, 155], [583, 161], [553, 195], [535, 190], [507, 224], [516, 199], [485, 214], [502, 195], [539, 161], [563, 150], [594, 126]]);
  polygon('#a8c6d8', [[629, 96], [607, 126], [612, 115], [583, 145], [562, 154], [576, 150], [544, 177], [558, 155], [592, 128]]);
  polygon('#4d7ca0', [[619, 118], [608, 145], [605, 139], [583, 174], [585, 156], [552, 193], [570, 164], [592, 151]]);
  polygon('#719ab6', [[591, 151], [579, 176], [559, 188], [539, 207], [548, 191], [522, 213], [540, 182], [555, 177]]);
  polygon('#2b5578', [[628, 101], [626, 143], [600, 182], [612, 175], [586, 216], [582, 197], [546, 239], [562, 208], [603, 157]]);
  const goldSnow = gradient(646, 97, 679, 181, [[0, '#fff0d7'], [.38, '#e8bd9e'], [1, '#7296b1']]);
  polygon(goldSnow, [[630, 93], [652, 119], [671, 129], [690, 150], [720, 156], [720, 191], [695, 170], [695, 178], [677, 158], [664, 153], [650, 137], [651, 155], [641, 141], [637, 124]]);
  polygon('#f3d4b6', [[632, 96], [653, 126], [661, 132], [675, 146], [664, 140], [670, 153], [650, 134], [642, 116]]);
  polygon('#7e92a4', [[642, 119], [667, 153], [685, 163], [705, 188], [688, 179], [679, 173], [659, 156], [662, 165], [649, 148]]);
  polygon('#345976', [[676, 146], [703, 165], [720, 174], [720, 196], [699, 173], [703, 183]]);

  range([[0, 348], [90, 324], [159, 326], [227, 312], [285, 312], [323, 277], [353, 265], [386, 243], [417, 258], [442, 265], [477, 283], [525, 267], [559, 281], [591, 257], [626, 256], [668, 235], [720, 256]],
    [[0, '#466f91'], [.54, '#244b6b'], [1, '#102d47']]);
  polygon(gradient(377, 241, 445, 293, [[0, '#f1d5bf'], [.42, '#a4b5c1'], [1, '#466f91']]),
    [[386, 243], [417, 258], [442, 265], [477, 283], [444, 276], [425, 272], [417, 276], [405, 263], [391, 257], [368, 269], [377, 255]]);
  polygon('#698eaa', [[386, 246], [383, 260], [352, 286], [362, 271], [330, 286], [350, 269]]);
  polygon('#315a7a', [[387, 250], [395, 265], [407, 274], [420, 287], [403, 280], [404, 286], [387, 273], [371, 288], [376, 275]]);

  // Two pine silhouettes follow the lower ridges, with repeatable spacing and height.
  function treeLine(ridge, color, seed) {
    range(ridge, [[0, color], [1, color]]);
    ridge.slice(1).forEach(([endX, endY], index) => {
      const [startX, startY] = ridge[index];
      for (let x = startX + 4; x < endX; x += 5 + (seed % 6)) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const y = startY + (endY - startY) * (x - startX) / (endX - startX);
        const height = 4 + seed % 14;
        const width = height * .24;
        polygon(color, [[x - width, y + 1], [x - width * .57, y - height * .42], [x - width * .66, y - height * .42], [x, y - height], [x + width * .66, y - height * .42], [x + width * .57, y - height * .42], [x + width, y + 1]]);
      }
    });
  }
  treeLine([[0, 339], [96, 330], [201, 343], [312, 314], [423, 331], [565, 307], [662, 278], [720, 280]], '#153650', 37);
  treeLine([[0, 345], [110, 343], [235, 345], [356, 342], [470, 329], [562, 332], [672, 304], [720, 300]], '#102b43', 82);

  context.fillStyle = gradient(0, 311, 0, 348, [[0, '#10294100'], [1, '#102941b3']]);
  context.fillRect(0, 311, 720, 37);
}

// Shared tangents keep the curves smooth at the existing waypoints. Limit each
// component to the direction of its neighbors so turns stay inside the artwork.
const trailTangents = routePoints.map(([stop, x, y], index) => {
  const before = routePoints[index - 1] || routePoints[index];
  const after = routePoints[index + 1] || routePoints[index];
  return [x, y].map((coordinate, axis) => {
    const incoming = (coordinate - before[axis + 1]) / (stop - before[0]);
    const outgoing = (after[axis + 1] - coordinate) / (after[0] - stop);
    if (index === 0) return outgoing;
    if (index === routePoints.length - 1) return incoming;
    return incoming * outgoing > 0 ? 2 * incoming * outgoing / (incoming + outgoing) : 0;
  });
});

const trailSegments = routePoints.slice(1).map(([end, x, y], index) => {
  const [start, startX, startY] = routePoints[index];
  const scale = (end - start) / 3;
  const [dx1, dy1] = trailTangents[index];
  const [dx2, dy2] = trailTangents[index + 1];
  return {
    start, end,
    points: [[startX, startY], [startX + dx1 * scale, startY + dy1 * scale],
      [x - dx2 * scale, y - dy2 * scale], [x, y]]
  };
});

// Split a cubic at t. The first half's endpoint is also the marker position.
function trailPrefix([first, second, third, fourth], t) {
  const mix = ([x1, y1], [x2, y2]) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  const a = mix(first, second);
  const b = mix(second, third);
  const c = mix(third, fourth);
  const d = mix(a, b);
  return [a, d, mix(d, mix(b, c))];
}

function trailPoint(position) {
  const segment = trailSegments.find(({ end }) => position <= end);
  return trailPrefix(segment.points, (position - segment.start) / (segment.end - segment.start))[2];
}

function trailPath(position) {
  const path = new Path2D();
  path.moveTo(...trailSegments[0].points[0]);
  for (const { start, end, points } of trailSegments) {
    if (position <= start) break;
    const controls = position >= end ? points.slice(1) : trailPrefix(points, (position - start) / (end - start));
    path.bezierCurveTo(...controls.flat());
  }
  return path;
}

const fullTrail = trailPath(1);
const pointerSamples = trailSegments.flatMap(({ start, end }) => Array.from({ length: 12 }, (_, index) => {
  const position = start + (end - start) * index / 12;
  return { position, point: trailPoint(position) };
}));
pointerSamples.push({ position: 1, point: trailPoint(1) });

function positionFromPointer(event, element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  const scaled = ([x, y]) => [x * width / 720, y * height / 348];
  const x = event.clientX - left;
  const y = event.clientY - top;
  const distanceAt = point => {
    const [px, py] = scaled(point);
    return (x - px) ** 2 + (y - py) ** 2;
  };
  let nearest = 0;
  let distance = Infinity;
  pointerSamples.forEach(({ point }, index) => {
    const candidate = distanceAt(point);
    if (candidate >= distance) return;
    nearest = index;
    distance = candidate;
  });
  let low = pointerSamples[Math.max(0, nearest - 1)].position;
  let high = pointerSamples[Math.min(pointerSamples.length - 1, nearest + 1)].position;
  for (let iteration = 0; iteration < 16; iteration++) {
    const left = (2 * low + high) / 3;
    const right = (low + 2 * high) / 3;
    if (distanceAt(trailPoint(left)) < distanceAt(trailPoint(right))) high = right;
    else low = left;
  }
  const position = (low + high) / 2;
  // Keep both endpoints reachable when the pointer moves beyond the trail.
  return distanceAt(trailPoint(position)) < distance ? position : pointerSamples[nearest].position;
}

function paintTrail(context, landscape, position) {
  context.drawImage(landscape, 0, 0);
  const strokeTrail = (path, color, width) => {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke(path);
  };
  strokeTrail(fullTrail, '#091f3555', 12);
  strokeTrail(fullTrail, '#d4e7f3', 7);
  context.save();
  context.shadowBlur = 11;
  context.shadowColor = '#ff4b7e';
  strokeTrail(trailPath(position), '#ff658c', 9);
  context.restore();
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

function setPayment(amount, { editing, animate = false } = {}) {
  state.payment = Math.max(0, Math.min(state.account.current, amount));
  render(editing, animate);
}

const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
function formatDate(value) {
  return dateFormatter.format(new Date(value + 'T12:00:00'));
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
  const milestonePositions = { minimum: .15, statement: .64, current: 1 };
  const canvas = find('canvas');
  peaks.forEach(button => {
    const [x, y] = trailPoint(milestonePositions[button.dataset.milestone]);
    button.style.setProperty('--point-x', x / canvas.width * 100 + '%');
    button.style.setProperty('--point-y', y / canvas.height * 100 + '%');
  });
  const actions = [...container.querySelectorAll('[data-payment]')];
  const metrics = [...container.querySelectorAll('[data-metric]')];
  const memberGuide = find('.member-guide');
  const milestone = find('.milestone');
  const explanation = find('.guidance');
  const estimate = find('.estimate strong');
  const scenario = find('.member-scenario');
  const due = find('.due');
  const { context, landscape } = createLandscapeContext(canvas);
  let shown = null;
  let target = null;
  let transition = null;
  let frame = null;
  let activePointer = null;

  function drawFrame(now) {
    frame = null;
    let position = target;
    if (transition) {
      const fraction = Math.max(0, Math.min(1, (now - transition.startTime) / 210));
      if (fraction < 1) {
        const eased = 1 - (1 - fraction) ** 3;
        position = transition.from + (target - transition.from) * eased;
        frame = requestAnimationFrame(drawFrame);
      } else {
        transition = null;
      }
    }
    if (position !== shown) {
      shown = position;
      paintTrail(context, landscape, position);
    }
  }

  function updateTrail(position, animate) {
    if (container.closest('[hidden]')) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = transition = shown = null;
      return;
    }
    if (animate && !reducedMotion.matches && shown !== null && shown !== position) {
      if (!transition || target !== position) transition = { from: shown, startTime: performance.now() };
    } else {
      transition = null;
    }
    target = position;
    if (frame === null && shown !== target) frame = requestAnimationFrame(drawFrame);
  }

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
    setPayment(cents, { editing: amount });
  });
  amount.addEventListener('blur', () => {
    if (!amount.hasAttribute('aria-invalid')) amount.value = (state.payment / 100).toFixed(2);
  });
  peaks.forEach(button => button.addEventListener('click', () => setPayment(state.account[button.dataset.milestone], { animate: true })));
  actions.forEach(button => button.addEventListener('click', () => openPayment(button.dataset.payment)));

  return (result, title, message, editing, animate) => {
    const { account, payment } = state;
    scenario.textContent = account.name;
    due.textContent = 'Due ' + formatDate(account.due);
    range.max = (account.current / 100).toFixed(2);
    range.value = (payment / 100).toFixed(2);
    range.style.setProperty('--range-fill', result.covered + '%');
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
    updateTrail(toTrail(account, payment), animate);
  };
}

const members = ['#demo-device', '#present-device'].map(selector => mountMember(get(selector)));
const quickButtons = all('[data-quick]');
const quickAmount = key => key === 'partial'
  ? Math.round((state.account.minimum + state.account.statement) / 2)
  : state.account[key];
quickButtons.forEach(button => button.addEventListener('click', () => setPayment(quickAmount(button.dataset.quick), { animate: true })));

function render(editing, animate = false) {
  const { account, payment } = state;
  const result = impact(account, payment);
  const [title, message] = guidance(account, payment, result.statement);
  members.forEach(update => update(result, title, message, editing, animate));
  get('#leader-payment').textContent = money(payment);
  get('#leader-interest').textContent = money(result.estimate);
  get('#leader-balance').textContent = money(result.remaining);
  get('#leader-savings').textContent = money(result.savings);
  get('#leader-milestone').textContent = title;
  get('#leader-guidance').textContent = message;
  quickButtons.forEach(button => button.setAttribute('aria-pressed', String(payment === quickAmount(button.dataset.quick))));
  scenarioSelector.value = state.preset;
}

reducedMotion.addEventListener('change', () => render());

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
  setPayment(initialPayment, { animate: true });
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
