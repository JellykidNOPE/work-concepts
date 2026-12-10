/* The active obstacle is scenery only. Lesson copy and journey progress live outside it. */
const asset = name => new URL(`./assets/${name}`, import.meta.url).href;
const EXPLORER = asset('jellykid-explorer.png?art=20261024');
const POSES = { ready: asset('jellykid-ready.png?art=20261024'), confused: asset('jellykid-confused.png?art=20261024'), confident: EXPLORER };
let sceneNumber = 0;

export function ravineLandscape(id) {
  return `<defs>
    <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#79c9f3"/><stop offset=".62" stop-color="#cdeef9"/><stop offset="1" stop-color="#eaf9f8"/></linearGradient>
    <linearGradient id="${id}-depth" x2="0" y2="1"><stop stop-color="#7faec2"/><stop offset=".54" stop-color="#487a96"/><stop offset="1" stop-color="#224c6b"/></linearGradient>
    <linearGradient id="${id}-rock" x2=".85" y2="1"><stop stop-color="#b5a38b"/><stop offset=".4" stop-color="#8b806f"/><stop offset="1" stop-color="#5c6366"/></linearGradient>
    <linearGradient id="${id}-right" x2="1" y2=".6"><stop stop-color="#5b6470"/><stop offset="1" stop-color="#a59a82"/></linearGradient>
    <linearGradient id="${id}-river" x2=".45" y2="1"><stop stop-color="#a6edee"/><stop offset=".45" stop-color="#62cddd"/><stop offset="1" stop-color="#72dbe8"/></linearGradient>
    <linearGradient id="${id}-grass" x2="0" y2="1"><stop stop-color="#b4ce74"/><stop offset="1" stop-color="#789957"/></linearGradient>
    <symbol id="${id}-pine" viewBox="0 0 60 130"><path d="M30 125V70" stroke="#655a49" stroke-width="8"/><path d="M30 0 9 40h10L2 72h14L0 105h60L44 72h14L41 40h10z" fill="currentColor"/><path d="M30 9 15 40h10L9 72h13L8 101h22z" fill="#9ac0a0" opacity=".2"/></symbol>
    <clipPath id="${id}-bridge-clip"><rect class="ravine-bridge-reveal" x="302" y="365" width="520" height="115"/></clipPath>
  </defs>
  <rect width="1000" height="780" fill="url(#${id}-sky)"/>
  <g fill="#fff" opacity=".74"><path d="M-30 135q19-21 47-12 6-36 43-28 21-22 45-5 36-3 40 27 37-4 45 18z"/><path d="M610 95q8-25 38-16 8-37 46-30 25-16 42 9 29-4 35 20 35-3 43 17z"/><path d="M865 184q9-22 37-17 8-30 39-21 22-14 39 10 27-2 35 28z"/></g>
  <path d="M-60 345 130 120 280 302 457 109 693 359 842 186 1053 380V560H-60z" fill="#a0c9d9"/>
  <path d="m70 192 60-72 69 84-45-19-26-32-26 32zM397 178l60-69 89 99-54-26-36-38-23 35zM790 246l52-60 67 62-42-16-23-25-21 27z" fill="#edf8f8"/>
  <path d="M-50 408 130 255 283 380 534 191 757 410 926 272 1050 412V620H-50z" fill="#7dabbc"/>
  <path d="m454 252 80-61 80 78-46-20-34-32-36 34z" fill="#d5ebee"/>
  <path d="M0 462q117-108 239-53 100-69 215-15 145-83 253-17 138-34 293 38v365H0" fill="url(#${id}-depth)"/>
  <path d="M0 512q147-66 253-17 105-37 193 9 126-64 260-14 169-35 294 8v282H0" fill="#396b82" opacity=".75"/>
  <g color="#4d837a" opacity=".65">${[[58,333,54,120],[148,355,48,105],[303,372,46,100],[682,333,53,130],[868,338,52,120],[936,373,45,95]].map(([x,y,w,h])=>`<use href="#${id}-pine" x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</g>
  <path d="M552 476q-26 48 12 70t-13 52q-87 46-19 82t-10 100H384q90-45 48-77t37-70q72-36 20-65t49-92z" fill="#29546c"/>
  <path d="M548 482q-18 46 19 67t-15 47q-80 47-22 81t-20 103H410q80-44 40-76t31-68q76-36 23-68t34-86z" fill="url(#${id}-river)"/>
  <g fill="none" stroke="#dcfbff" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M547 539q30 17 7 34m-38 47-19 14m-34 80 9 11m40 21-12 16"/><path d="m493 673 12 9m37-177-3 10" stroke-width="2"/></g>
  <g fill="#6f929e"><path d="m484 621 13-7 12 9-11 8z"/><path d="m510 710 15-4 10 9-19 5z"/><path d="m433 753 17-8 12 11-17 7z"/></g>
  <!-- Broad foreground cliffs leave the full central chasm visible. -->
  <path d="M-20 424 76 417 155 433 220 416 292 421 347 445 341 489 359 516 334 559 348 606 320 649 334 703 305 780H-20z" fill="url(#${id}-rock)" stroke="#677073" stroke-width="3"/>
  <path d="m284 442 63 3-6 44 18 27-25 43 14 47-28 43 14 54-29 77h-55l24-86-16-49 28-58-13-42 15-54z" fill="#5b6470" opacity=".65"/>
  <g fill="none" stroke="#c2b59d" stroke-width="4" opacity=".75"><path d="m23 458 7 76-17 31 8 61m99-181-7 60 23 31-6 63 19 37-8 90m67-259 12 45-17 37 13 56-10 65m64-203-12 40 16 47-19 47"/><path d="m30 534 49 13 35-11m-93 90 42-10 42 15m43 5 59-7m-82 91 42-11 26 14m23-168 55-10m-3 90 52-5" stroke-width="3"/></g>
  <path d="M755 443 804 421 872 429 927 412 1020 425V780H790l-15-60 11-51-30-56 18-42-19-44 13-42z" fill="url(#${id}-right)" stroke="#626e72" stroke-width="3"/>
  <path d="m755 443 49-22 22 13-31 58 16 31-21 51 23 43-14 52 18 45-4 66h-23l-15-60 11-51-30-56 18-42-19-44 13-42z" fill="#455868" opacity=".75"/>
  <g fill="none" stroke="#b8ad94" stroke-width="4" opacity=".8"><path d="m860 452-12 50 18 47-14 54 20 37-8 65m87-267-16 52 13 39-17 49 20 65-14 55m-75-196 65-13m-69 94 68 4m-50 65 46-10"/><path d="m789 521 26 13m-30 38 28 2m-20 86 26 9m141-133 48 2m-56 116 49-10" stroke-width="3"/></g>
  <!-- Light top surfaces and a broken trail make each edge unmistakable. -->
  <path d="M-20 417 77 408 155 422 219 407 294 413 350 438 344 460 295 454 233 467 170 455 93 464-20 446z" fill="url(#${id}-grass)" stroke="#638451" stroke-width="3"/>
  <path d="M-30 440q78-17 141-8t130 5l87 11-4 10-91 2-125-13-138 11z" fill="#e8d3a2"/>
  <path d="m755 438 48-24 69 8 55-16 93 11v31l-99-7-48 12-68-7-48 16z" fill="url(#${id}-grass)" stroke="#638451" stroke-width="3"/>
  <path d="m776 448 32-13 62 6 56-14 94 10v11l-99-7-48 12-68-7-27 12z" fill="#e8d3a2"/>
  <g fill="#5a7d51"><path d="m32 419 4-15 4 11 9-7-2 15m241 1 5-15 3 12 9-5-4 13m-170-5 3-16 7 12 6-6-1 14m686-3 4-15 4 9 8-4-3 12m134 1 1-14 6 11 7-6-2 12"/></g>
  <g fill="#e0d7bb"><path d="m42 448 17-5 11 5-10 5zm206 2 10-4 12 5-13 5zm597-12 9-5 14 5-11 5z"/></g>
  <g color="#245e50"><use href="#${id}-pine" x="-51" y="201" width="111" height="235"/><use href="#${id}-pine" x="33" y="282" width="69" height="146"/><use href="#${id}-pine" x="925" y="220" width="100" height="212"/></g>
  <g color="#397360"><use href="#${id}-pine" x="-25" y="308" width="62" height="134"/><use href="#${id}-pine" x="879" y="297" width="61" height="132"/></g>
  <g fill="#e4bc61"><circle cx="78" cy="430" r="3"/><circle cx="84" cy="426" r="2"/><circle cx="905" cy="426" r="3"/><circle cx="913" cy="422" r="2"/></g>`;
}

export function ravineEquipment(id) {
  return `<g class="ravine-kit" transform="translate(296 432)"><rect x="-18" y="-16" width="36" height="29" rx="5" fill="#e89b37" stroke="#815a31" stroke-width="3"/><path d="M-6-16v-7H6v7m-23 11h34" fill="none" stroke="#815a31" stroke-width="3"/><path d="M-4-7h8v9h-8z" fill="#fff0ba"/></g>
  <g class="ravine-ladder-position"><g class="ravine-ladder"><path d="M307 446h161M307 464h161" fill="none" stroke="#66442c" stroke-width="10" stroke-linecap="round"/><path d="M307 445h161M307 463h161" fill="none" stroke="#dba759" stroke-width="6" stroke-linecap="round"/><path d="M320 445v18m24-18v18m24-18v18m24-18v18m24-18v18m24-18v18m23-18v18" fill="none" stroke="#a67439" stroke-width="5"/></g></g>
  <g class="ravine-bridge" clip-path="url(#${id}-bridge-clip)">
    <path d="M311 462q243 22 496-5" fill="none" stroke="#364e4a" stroke-width="15" opacity=".2"/>
    <path d="M309 450q245 20 501-2l-2 19q-254 22-496 0z" fill="#80572f" stroke="#64472e" stroke-width="3"/>
    ${Array.from({length:24},(_,i)=>{const x=312+i*20.5;const y=449+7*Math.sin(i/23*Math.PI);return `<path d="m${x.toFixed(1)} ${y.toFixed(1)} 16 1 2 17-17-1z" fill="${i%3===0?'#d3a75c':i%3===1?'#c4954c':'#deb36d'}" stroke="#936435" stroke-width="1.5"/>`;}).join('')}
    <g class="ravine-bridge-ropes" fill="none" stroke-linecap="round"><path d="M318 456v-69m480 68v-69" stroke="#765534" stroke-width="9"/><path d="M318 398q238 70 480-1M318 420q238 68 480-1" stroke="#e0c78d" stroke-width="5"/><path d="m368 412 1 40m60-24 1 27m60-21 1 22m60-22 1 23m60-27 1 24m60-37 1 34m60-51 1 47" stroke="#d3ba83" stroke-width="2.5"/><path d="m307 450 21 10m459-10 21 10" stroke="#415950" stroke-width="5"/></g>
  </g>`;
}

export function mountRavine(container, initial = {}) {
  if (!container) throw new TypeError('A ravine scene needs a container.');
  const id = `ravine-${++sceneNumber}`;
  let settings = { reaction: 'ready', completed: false, quick: false, ...initial };
  let reaction = settings.completed ? 'confident' : (POSES[settings.reaction] ? settings.reaction : 'ready');
  let completed = Boolean(settings.completed);
  let outcome = completed ? 'success' : reaction === 'confused' ? 'failure' : 'ready';
  let active = null;
  let lastPlay = null;
  let destroyed = false;
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const root = document.createElement('div');
  root.className = 'ravine-world';
  root.innerHTML = `<svg class="ravine-art" viewBox="0 0 1000 780" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Jellykid stands safely on a rocky ledge. A wide, deep ravine separates him from the trail on the opposite cliff.">${ravineLandscape(id)}${ravineEquipment(id)}
    <g class="ravine-hero-position"><g class="ravine-hero-bob"><ellipse cx="232" cy="454" rx="71" ry="10" fill="#1c3434" opacity=".18"/><image class="ravine-character" href="${POSES[reaction]}" x="128" y="143" width="211" height="313" preserveAspectRatio="xMidYMax meet"/>
    <g class="ravine-thought" transform="translate(329 207)"><path d="M-24 0q-4-25 20-27 11-18 28-2 26-1 26 22 10 17-10 27-22 11-38-2-25 0-26-18" fill="#fff" stroke="#b7d4dd" stroke-width="2"/><circle cx="-25" cy="34" r="6" fill="#fff"/><circle cx="-34" cy="47" r="3" fill="#fff"/><text x="11" y="11" text-anchor="middle" fill="#23485e" font-size="37" font-family="system-ui, sans-serif" font-weight="800">?</text></g>
    <g class="ravine-celebration" fill="none" stroke="#ffd46c" stroke-width="5" stroke-linecap="round"><path d="m163 174-9-14m30 0-3-15m133 51 13-8m-7 36 15-2"/><path d="m309 173 7-14"/></g></g></g>
    </svg><span class="ravine-status" role="status" aria-live="polite"></span>`;
  container.replaceChildren(root);
  const character = root.querySelector('.ravine-character');
  const status = root.querySelector('.ravine-status');
  const svg = root.querySelector('svg');
  function fitScene() {
    const { width, height } = root.getBoundingClientRect();
    if (!width || !height) return;
    // A narrow stage must keep both shores and the successful arrival in view.
    // Wider stages can fill their frame without distorting the artwork.
    svg.setAttribute('preserveAspectRatio', width / height < 1.1 ? 'xMidYMid meet' : 'xMidYMid slice');
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fitScene) : null;
  observer?.observe(root);
  fitScene();
  const poseFailures = new Set();
  character.addEventListener('error', () => {
    const failed = character.getAttribute('href');
    if (failed === EXPLORER || poseFailures.has(failed)) return;
    poseFailures.add(failed);
    character.setAttribute('href', EXPLORER);
  });

  function render() {
    root.dataset.outcome = outcome;
    root.dataset.reaction = reaction;
    root.classList.toggle('ravine-quick', Boolean(settings.quick));
    root.classList.toggle('ravine-reduced', Boolean(reducedMotion?.matches));
    const pose = POSES[reaction] || POSES.ready;
    const href = poseFailures.has(pose) ? EXPLORER : pose;
    if (character.getAttribute('href') !== href) character.setAttribute('href', href);
    svg.setAttribute('aria-label', completed
      ? 'A secure wooden bridge spans the deep ravine. Confident Jellykid has crossed safely to the opposite cliff.'
      : outcome === 'failure'
        ? 'The short ladder stops far short of the opposite cliff. Jellykid remains safely on the left, scratching his head.'
        : 'Jellykid stands safely on the left cliff. A wide, deep ravine separates him from the opposite trail.');
  }

  function cancel() {
    if (active) clearTimeout(active.timer);
    active = null;
    root.classList.remove('ravine-playing-success', 'ravine-playing-failure');
  }

  function finish() {
    if (!active || active.finished || destroyed) return;
    const run = active;
    run.finished = true;
    clearTimeout(run.timer);
    active = null;
    completed = run.success;
    reaction = run.success ? 'confident' : 'confused';
    outcome = run.success ? 'success' : 'failure';
    render();
    root.classList.remove('ravine-playing-success', 'ravine-playing-failure');
    status.textContent = run.success ? 'The bridge is secure. Jellykid crossed safely.' : 'The ladder is too short. Jellykid is puzzled and ready for another approach.';
    if (typeof run.onDone === 'function') run.onDone({ success: run.success, obstacle: 'ravine' });
  }

  function play({ success = false, onDone } = {}) {
    if (destroyed) return;
    cancel();
    const won = Boolean(success);
    lastPlay = { success: won };
    completed = false;
    reaction = 'ready';
    outcome = won ? 'success-playing' : 'failure-playing';
    status.textContent = won ? 'Jellykid is building a bridge.' : 'Jellykid tries the short ladder.';
    render();
    // Restart the CSS timeline even when the same tool is replayed.
    void root.offsetWidth;
    const duration = reducedMotion?.matches ? 20 : settings.quick ? 850 : won ? 1850 : 1250;
    root.style.setProperty('--ravine-duration', `${duration}ms`);
    root.classList.add(won ? 'ravine-playing-success' : 'ravine-playing-failure');
    active = { success: won, onDone, finished: false, timer: setTimeout(finish, duration + 30) };
  }

  function update(next = {}) {
    if (destroyed) return;
    settings = { ...settings, ...next };
    // Cosmetic updates must not clear a persistent failed attempt or completed bridge.
    if (Object.hasOwn(next, 'reaction') && POSES[next.reaction]) {
      reaction = next.reaction;
      if (!active) outcome = reaction === 'confused' ? 'failure' : reaction === 'ready' ? 'ready' : 'success';
    }
    if (next.completed === true) {
      completed = true;
      reaction = 'confident';
      if (!active) outcome = 'success';
    } else if (next.completed === false && next.reaction === 'ready') {
      completed = false;
      status.textContent = '';
    }
    render();
  }

  render();
  return {
    update,
    play,
    skip: finish,
    replay() { if (lastPlay && !active) play(lastPlay); },
    destroy() { destroyed = true; cancel(); observer?.disconnect(); root.remove(); },
  };
}
