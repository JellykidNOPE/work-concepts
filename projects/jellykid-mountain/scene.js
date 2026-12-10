import { SCENE, CHARACTER, ANCHORS, ROUTES, ENVIRONMENT_ANCHORS, routeAt, anchorAt } from './scene-geometry.js?art=20261024';
import { ravineLandscape, ravineEquipment } from './ravine.js?art=20261024';
import { equipmentArtwork, equipmentGrip } from './scene-equipment.js?art=20261024';
import { renderSceneItems } from './scene-items.js?art=20261024';

const asset = name => new URL(`./assets/${name}`, import.meta.url).href;
const POSES = { ready: asset('jellykid-ready.png?art=20261024'), confused: asset('jellykid-confused.png?art=20261024'), confident: asset('jellykid-explorer.png?art=20261024') };
// The canonical PNGs have different transparent padding below their soles.
// Keep the visible soles at local ground zero for every expression.
const SOLE_PADDING = { ready:50, confused:23, confident:25 };
const validObstacle = value => Object.hasOwn(ROUTES, value) ? value : 'fog';
const clamp = value => Math.max(0,Math.min(1,value));
const mix = (a,b,t) => a+(b-a)*clamp(t);
let sceneCount = 0;

function sky(id, winter = false) {
  return `<defs>
    <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="${winter?'#65b9ee':'#7dcaf2'}"/><stop offset="1" stop-color="#e4f6fc"/></linearGradient>
    <linearGradient id="${id}-rock" x2=".7" y2="1"><stop stop-color="#a49e8f"/><stop offset=".48" stop-color="#817e78"/><stop offset="1" stop-color="#4e6372"/></linearGradient>
    <linearGradient id="${id}-snow" x2=".7" y2="1"><stop stop-color="#fcffff"/><stop offset="1" stop-color="#b9dbe9"/></linearGradient>
    <linearGradient id="${id}-ground" x2="0" y2="1"><stop stop-color="#a9c980"/><stop offset="1" stop-color="#5f8b66"/></linearGradient>
    <symbol id="${id}-pine" viewBox="0 0 60 130"><path d="M30 123V72" stroke="#746148" stroke-width="7"/><path d="M30 0 9 40h10L2 72h14L0 105h60L44 72h14L41 40h10z" fill="currentColor"/><path d="M30 9 15 40h10L9 72h13L8 101h22z" fill="#a8cfb1" opacity=".23"/></symbol>
  </defs><rect width="1000" height="780" fill="url(#${id}-sky)"/>
  <g fill="#fff" opacity=".72"><path d="M-20 138q20-26 49-14 8-36 39-28 23-20 48 4 37-2 40 26 36-4 43 12z"/><path d="M666 115q11-29 41-18 11-35 45-27 23-17 40 11 29-3 36 18 31-1 41 16z"/></g>
  <path d="M-70 402 134 133 326 364 483 98 707 366 837 171 1060 422V780H-70z" fill="#aacbdc"/>
  <path d="m78 207 56-74 67 81-46-17-22-32-23 33zm329-10 76-99 90 107-58-25-33-47-31 51zm377 40 53-66 60 71-36-15-25-31-26 35z" fill="#edf8fb"/>
  <path d="M-40 459 149 296 336 446 570 221 778 453 942 318 1050 474V780H-40z" fill="#7da9be"/>
  <path d="m502 286 68-65 89 91-55-22-35-37-30 35z" fill="#d9edf4"/>
  <path d="M-20 550q124-87 242-39 128-73 235-9 126-64 252-1 170-66 311 27v252H-20z" fill="${winter?'#7ba8b9':'#669d8e'}"/>
  <g color="#4b8277" opacity=".65">${[[60,395,65,150],[163,439,51,120],[760,410,60,140],[877,440,49,118]].map(([x,y,w,h])=>`<use href="#${id}-pine" x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</g>`;
}

function fogScene(id) {
  return `${sky(id)}<path d="M0 590q134-60 263-24 122-50 243-13 116-65 237-36 112-41 257-6v269H0z" fill="url(#${id}-ground)"/>
    <path d="M198 808q22-110 74-168 47-54 130-69" fill="none" stroke="#66875d" stroke-width="135"/><path d="M198 808q22-110 74-168 47-54 130-69" fill="none" stroke="#ecd6a9" stroke-width="112"/>
    <path d="M399 577q-22-85-97-146M400 577q134-64 342-75" fill="none" stroke="#65875e" stroke-width="90"/><path d="M399 577q-22-85-97-146M400 577q134-64 342-75" fill="none" stroke="#e8d4ab" stroke-width="71"/>
    <path class="scene-revealed-route" d="M402 576q135-64 340-75" fill="none" stroke="#f6d477" stroke-width="8" stroke-dasharray="9 15" stroke-linecap="round"/>
    <g transform="translate(486 525)" stroke="#77583a" stroke-width="4"><path d="M0 65V-49"/><path d="M-52-43H47l15 15-15 15H-52z" fill="#c49755"/><path d="M-33-5h93V22H-33l-17-13z" fill="#d3af6a"/><path d="M-27-28h56m-6-7 7 7-7 7M4 9h32M9 2 2 9l7 7" fill="none" stroke="#64513a" stroke-width="3"/></g>
    <g color="#2a6854"><use href="#${id}-pine" x="-55" y="300" width="140" height="310"/><use href="#${id}-pine" x="64" y="420" width="82" height="180"/><use href="#${id}-pine" x="889" y="326" width="129" height="285"/></g>
    <g color="#3b7c62"><use href="#${id}-pine" x="-18" y="486" width="78" height="170"/><use href="#${id}-pine" x="811" y="444" width="80" height="180"/></g>
    <g class="scene-fog-left"><path d="M95 411q26-31 71-9 27-39 80-13 37-29 80 0 52-17 82 16 53-6 67 27 41 4 38 36H91z" fill="#eef7f6" opacity=".95"/><path d="M68 465q46-33 103-5 52-33 108-9 61-32 119-6 60-18 110 10l21 47H77z" fill="#f8fbf7" opacity=".88"/></g>
    <g class="scene-fog-right"><path d="M430 418q37-38 90-11 28-39 82-18 45-27 90-1 50-27 94 2 47-13 91 19 43-2 71 22l-11 51H422z" fill="#edf7f7" opacity=".98"/><path d="M404 476q48-30 99-6 56-36 112-9 56-28 117-4 62-29 116-2 56-18 107 13l-8 55H407z" fill="#f8fbf8" opacity=".94"/><path d="M424 522q74-24 145-7 76-17 153-1 74-21 159-7l14 27H430z" fill="#edf6f1" opacity=".78"/></g>
    <g fill="#d2d7b4"><ellipse cx="134" cy="697" rx="18" ry="7"/><ellipse cx="842" cy="646" rx="24" ry="9"/></g><g stroke="#548159" stroke-width="4" stroke-linecap="round"><path d="m117 678-2-17m2 17 8-11m639-64 2-19m-2 19 10-12"/></g>`;
}

function cliffScene(id) {
  return `${sky(id)}<path d="M0 655q116-51 239-15 107-28 228 13 212-63 533-33v160H0z" fill="url(#${id}-ground)"/>
    <path d="M-20 727q192-35 367-58l94 1" fill="none" stroke="#e8d6b1" stroke-width="72"/>
    <path d="M433 780V385l165-45 126 7 99-10 197 18v425z" fill="url(#${id}-rock)" stroke="#626b6c" stroke-width="4"/>
    <path d="M433 385 473 395 490 459 473 512 485 570 466 626 480 685 460 780h-27z" fill="#52616b"/>
    <path d="m598 340 126 7 99-10 197 18v26l-192-9-104 10-131-11-156 34-4-20z" fill="#b9c991" stroke="#708366" stroke-width="3"/>
    <path d="M611 353h109l113-6 187 14" fill="none" stroke="#e5d6b5" stroke-width="12"/>
    <g fill="none" stroke="#c0b29a" stroke-width="4" opacity=".8"><path d="m532 402 10 76-13 41 19 68-7 58 18 81m100-330-19 59 20 53-13 69 18 45-10 92m112-319-11 68 20 53-12 63 13 72-18 47m105-301 13 67-19 48 18 72-14 53"/><path d="m476 457 54 6m18 124 90 8m25-89 94-9m-99 125 98 12m17-195 104 12m-108 114 114 7m-335 74 92 8" stroke-width="3"/></g>
    <g fill="#a9a18c" stroke="#5f696a" stroke-width="3"><path d="m395 651 71-10 28 15-13 16-85 2z"/><path d="m445 585 69-9 24 15-10 15-80 2z"/><path d="m493 507 62-8 22 16-11 13-72 2z"/><path d="m545 430 65-9 25 15-14 14-74 2z"/><path d="m589 377 60-8 25 13-11 14-74 2z"/></g>
    <g class="scene-environment-anchors" fill="#d9e3e5" stroke="#455e6b" stroke-width="4"><path d="m644 333 26 7-5 18-26-7z"/><circle cx="654" cy="345" r="6" fill="#f6d17a"/><path d="m606 407 18 6-5 13-18-5zm-59 77 18 5-5 14-18-5zm-55 79 18 5-5 14-18-5z"/></g>
    <g class="scene-rock-chips" fill="#d7c39a" stroke="#756d60" stroke-width="1.5"><path d="m431 603 10-6 5 10-9 5zm16 16 8-3 4 7-8 4zm-26 15 8-3 3 8-7 2z"/></g>
    <g color="#2c6a56"><use href="#${id}-pine" x="-42" y="401" width="107" height="237"/><use href="#${id}-pine" x="69" y="496" width="64" height="143"/></g>`;
}

function summitScene(id) {
  return `${sky(id,true)}<path d="M0 724 169 650 271 666 392 602 477 530 559 449 632 390 698 347 770 337 842 342 912 355 1020 478V780H0z" fill="url(#${id}-rock)" stroke="#647a87" stroke-width="3"/>
    <path d="M0 724 169 650 271 666 392 602 477 530 559 449 632 390 698 347 770 337 842 342 912 355 1020 478 983 516 916 419 866 406 841 370 771 371 702 372 658 415 617 424 579 478 538 486 497 555 450 561 418 633 341 648 294 701 232 691 163 683 87 734z" fill="url(#${id}-snow)"/>
    <path d="m771 371-17 78 31 47-5 68 32 56-5 80 47 80H656l18-69-20-62 20-51-17-67 32-49-3-48 32-63z" fill="#7795a7" opacity=".55"/>
    <path d="m204 685 57-1 132-61 87-76 87-84 77-58 55-39 63-13" fill="none" stroke="#effaff" stroke-width="14" stroke-linecap="round"/>
    <g fill="none" stroke="#adcad8" stroke-width="4" stroke-linecap="round"><path d="m390 643 44-14m61-51 34-9m61-59 27-12m50-59 25-8m66-38 25 3m-120 266 21 30 3 42m158-207 25 35 2 38"/></g>
    <g class="scene-environment-anchors" fill="#dce9e9" stroke="#496473" stroke-width="4"><path d="m726 333 26 4-3 19-27-4z"/><circle cx="737" cy="343" r="6" fill="#f8d384"/><path d="m632 402 19 4-3 14-19-3zm-75 60 19 4-3 14-19-4zm-79 83 19 4-3 14-19-4z"/></g>
    <g class="scene-summit-goal" transform="translate(842 352)"><ellipse cy="2" rx="24" ry="6" fill="#a9c6d1"/><path d="m-19 0 6-9 17-3 14 7-2 7z" fill="#cfdee4" stroke="#8da9b7" stroke-width="2"/><path d="M0-6V-176" stroke="#607e8d" stroke-width="6" stroke-linecap="round"/><circle cy="-180" r="4" fill="#c9dce5"/></g>
    <g class="scene-summit-planted" transform="translate(842 352)"><circle cy="-180" r="5" fill="#efc464"/><path class="scene-summit-banner" d="M3-173q38-14 75 0L63-145q-28-9-60 0z" fill="#ed8d4a" stroke="#c56c38" stroke-width="2"/></g>
    <path d="m116 735 28-12 25 6m711-226 26 8 15 23m-503 172 28 7" fill="none" stroke="#d9eaf0" stroke-width="6" stroke-linecap="round"/>`;
}

function environment(obstacle,id) {
  if (obstacle === 'ravine') return (ravineLandscape(id)+ravineEquipment(id)).replaceAll('ravine-','scene-');
  return obstacle === 'cliff' ? cliffScene(id) : obstacle === 'summit' ? summitScene(id) : fogScene(id);
}

function characterArtwork(id) {
  const image = `<image class="scene-character-image" href="${POSES.ready}" x="-100" y="${-300+SOLE_PADDING.ready*300/1536}" width="200" height="300" preserveAspectRatio="xMidYMax meet"/>`;
  return `<defs><clipPath id="${id}-body"><rect x="-105" y="-305" width="210" height="211"/></clipPath><clipPath id="${id}-left-leg"><rect x="-105" y="-111" width="110" height="118"/></clipPath><clipPath id="${id}-right-leg"><rect x="0" y="-111" width="105" height="118"/></clipPath>
    <clipPath id="${id}-left-arm"><rect x="-90" y="-208" width="78" height="105"/></clipPath><clipPath id="${id}-right-arm"><rect x="43" y="-208" width="53" height="105"/></clipPath><mask id="${id}-body-mask" maskUnits="userSpaceOnUse" x="-110" y="-310" width="220" height="220"><rect x="-110" y="-310" width="220" height="220" fill="white"/><rect x="-90" y="-208" width="78" height="105" fill="black"/><rect x="43" y="-208" width="53" height="105" fill="black"/></mask></defs>
    <g class="scene-actor" data-character="Jellykid"><ellipse class="scene-character-shadow" cy="-4" rx="70" ry="10" fill="#193b43" opacity=".17"/>
    <g class="scene-rig"><g class="scene-leg-left" data-joint="left-leg"><g clip-path="url(#${id}-left-leg)">${image}</g></g><g class="scene-leg-right" data-joint="right-leg"><g clip-path="url(#${id}-right-leg)">${image}</g></g><g class="scene-arm-underlay" fill="#7c8f63"><path d="M-65-208q-12 45-13 77l37 26 28-4v-97z"/><path d="M44-208q28 4 33 40l-4 59-30 4z"/></g><g class="scene-body" clip-path="url(#${id}-body)" mask="url(#${id}-body-mask)">${image}</g><g class="scene-arm-left" data-joint="left-arm"><g clip-path="url(#${id}-left-arm)">${image}</g></g><g class="scene-arm-right" data-joint="right-arm"><g clip-path="url(#${id}-right-arm)">${image}</g></g></g>
    <g class="scene-harness"><path d="m-42-133 48 20 52-21M-34-102 4-118l39 20M-23-94 3-117l24 24" fill="none" stroke="#344d59" stroke-width="8" stroke-linejoin="round"/><path d="m-9-124 23 1-2 18-22-1z" fill="#efbe5c" stroke="#775f36" stroke-width="3"/><circle cx="4" cy="-117" r="6" fill="none" stroke="#d9e5e7" stroke-width="3"/></g>
    <g class="scene-held-tool"></g><g class="scene-grip"><ellipse rx="9" ry="7" fill="#efb679" stroke="#ae7244" stroke-width="1.5"/></g>
    <g class="scene-thought" transform="translate(100 -248)"><path d="M-20 0q-5-24 17-25 10-16 26-2 24-1 24 21 10 16-10 25-20 10-35-2-23 0-22-17" fill="#fff" stroke="#b5d1d9" stroke-width="2"/><circle cx="-23" cy="31" r="5" fill="#fff"/><text x="12" y="10" text-anchor="middle" fill="#27485e" font-size="33" font-family="system-ui,sans-serif" font-weight="800">?</text></g>
    <g class="scene-happy-rays" fill="none" stroke="#f5c960" stroke-width="5" stroke-linecap="round"><path d="m-79-277-12-12m35-1-3-17m137 30 12-13m-3 34 16-5"/></g></g>`;
}

function confetti() {
  return `<g class="scene-confetti">${Array.from({length:22},(_,i)=>`<rect x="${590+(i*47)%320}" y="${62+(i*29)%220}" width="${i%2?5:7}" height="${i%2?12:6}" rx="1" fill="${['#f6c663','#e98b4d','#edfaff','#80c8b0'][i%4]}" style="--scene-piece:${i}"/>`).join('')}</g>`;
}

/** A deterministic, facilitator-paced obstacle renderer. No instructional copy lives here. */
export function mountScene(container, initial = {}) {
  if (!container) throw new TypeError('An obstacle scene needs a container.');
  const id = `quest-scene-${++sceneCount}`;
  let settings = { obstacle:'fog', reaction:'ready', completed:false, quick:false, ...initial };
  let obstacle = validObstacle(settings.obstacle);
  let reaction = settings.completed ? 'confident' : Object.hasOwn(POSES,settings.reaction) ? settings.reaction : 'ready';
  let completed = Boolean(settings.completed);
  let active = null;
  let lastPlay = null;
  let destroyed = false;
  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const root = document.createElement('div');
  root.className = 'scene-world';
  container.replaceChildren(root);
  const failures = new Set();
  let actor, tool, grip, rope, body, leftLeg, rightLeg, leftArm, rightArm, status, svg;

  function rebuild() {
    root.innerHTML = `${renderSceneItems(obstacle)}<svg class="scene-art" viewBox="0 0 ${SCENE.width} ${SCENE.height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label=""><g class="scene-environment">${environment(obstacle,id)}</g><path class="scene-safety-rope" fill="none" stroke="#e8bd61" stroke-width="5" stroke-linecap="round"/>${characterArtwork(id)}${confetti()}</svg><span class="scene-status" role="status" aria-live="polite"></span>`;
    actor = root.querySelector('.scene-actor'); tool = root.querySelector('.scene-held-tool'); grip = root.querySelector('.scene-grip'); rope = root.querySelector('.scene-safety-rope'); body = root.querySelector('.scene-body'); leftLeg = root.querySelector('.scene-leg-left'); rightLeg = root.querySelector('.scene-leg-right'); leftArm = root.querySelector('.scene-arm-left'); rightArm = root.querySelector('.scene-arm-right'); status = root.querySelector('.scene-status'); svg = root.querySelector('.scene-art');
    root.querySelectorAll('.scene-character-image').forEach(image => image.addEventListener('error', () => {
      const failed = image.getAttribute('href');
      if (failed === POSES.confident) return;
      failures.add(failed);
      image.setAttribute('href', POSES.confident);
      image.setAttribute('y',String(-300+SOLE_PADDING.confident*300/1536));
    }));
  }

  function setPose(next) {
    const requested = POSES[next] || POSES.ready;
    const href = failures.has(requested) ? POSES.confident : requested;
    const pose = href===POSES.confident?'confident':Object.hasOwn(SOLE_PADDING,next)?next:'ready';
    root.querySelectorAll('.scene-character-image').forEach(image => {
      if (image.getAttribute('href') !== href) image.setAttribute('href',href);
      image.setAttribute('y',String(-300+SOLE_PADDING[pose]*300/1536));
    });
    root.dataset.reaction = next;
  }
  function css(selector, property, value) { const node=root.querySelector(selector); if(node) node.style.setProperty(property,String(value)); }
  function equipmentPosition(name, t = 1, rotation = 0, retrieve = false, toolName = '') {
    const from = ANCHORS.backpack;
    const to = ANCHORS[name] || ANCHORS.rightHand;
    const x = mix(from.x,to.x,retrieve?t:1)*CHARACTER.width;
    const y = mix(from.y,to.y,retrieve?t:1)*CHARACTER.height;
    tool.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rotation.toFixed(2)})`);
    const offset = equipmentGrip(toolName,rotation);
    grip.setAttribute('transform',`translate(${(x+offset.x).toFixed(2)} ${(y+offset.y).toFixed(2)})`);
  }
  function position(progress, step = 0) {
    const at = routeAt(obstacle,progress);
    actor.setAttribute('transform',`translate(${at.x.toFixed(2)} ${at.y.toFixed(2)})`);
    root.dataset.positionX = (at.x/SCENE.width).toFixed(5);
    root.dataset.positionY = (at.y/SCENE.height).toFixed(5);
    root.dataset.routeProgress = progress.toFixed(5);
    const moving = step !== 0;
    leftLeg.setAttribute('transform',moving?`translate(${-step*1.8} ${-Math.max(0,step)*7}) rotate(${step*2} 0 -100)`:'');
    rightLeg.setAttribute('transform',moving?`translate(${step*1.8} ${-Math.max(0,-step)*7}) rotate(${-step*2} 0 -100)`:'');
    body.setAttribute('transform',moving?`rotate(${step*.8} 0 -115)`:'');
    const climbing=moving&&(obstacle==='cliff'||obstacle==='summit');
    leftArm.setAttribute('transform',moving?`rotate(${step*(climbing?9:4)} -46 -208)`:'');
    rightArm.setAttribute('transform',moving?`rotate(${-step*(climbing?9:4)} 56 -208)`:'');
    if (obstacle === 'cliff' || obstacle === 'summit') {
      const point = ENVIRONMENT_ANCHORS[obstacle].rope;
      const harness = anchorAt(at,'torso');
      const hand = anchorAt(at,'rightHand');
      // One continuous tether stays connected to the secure anchor, hand, and harness.
      rope.setAttribute('d',`M${point.x*SCENE.width} ${point.y*SCENE.height}L${hand.x} ${hand.y}L${harness.x} ${harness.y}`);
    }
    return at;
  }

  function environmentProgress(amount, win) {
    root.dataset.environmentProgress = clamp(amount).toFixed(5);
    if (obstacle === 'ravine') {
      const reveal = root.querySelector('.scene-bridge-reveal');
      reveal?.setAttribute('width',String(win ? amount*520 : 0));
      if(reveal) reveal.style.setProperty('width',`${win?amount*520:0}px`);
      css('.scene-bridge','opacity',win?1:0);
      css('.scene-bridge-ropes','opacity',win?clamp((amount-.6)*3):0);
      css('.scene-ladder-position','opacity',!win?amount:0);
      const ladder = root.querySelector('.scene-ladder');
      ladder?.setAttribute('transform',`translate(${-12*(1-amount)} ${-35*(1-amount)}) rotate(${-22*(1-amount)} 312 455)`);
    } else if (obstacle === 'fog') {
      css('.scene-fog-right','opacity',win?1-amount*.96:1);
      css('.scene-revealed-route','opacity',win?amount:0);
    } else if (obstacle === 'summit') {
      css('.scene-summit-planted','opacity',win&&amount>=1?1:0);
    }
  }

  function still() {
    root.dataset.obstacle = obstacle;
    root.dataset.phase = completed ? 'complete' : reaction === 'confused' ? 'confused' : 'ready';
    root.dataset.outcome = completed ? 'success' : reaction === 'confused' ? 'failure' : 'ready';
    root.dataset.running = 'false';
    root.dataset.tool = '';
    root.dataset.equipmentAnchor = '';
    status.textContent = '';
    setPose(reaction);
    position(completed?1:0);
    tool.innerHTML = '';
    tool.style.opacity = '0'; grip.style.opacity='0';
    css('.scene-harness','opacity',completed&&(obstacle==='cliff'||obstacle==='summit')?1:0);
    css('.scene-safety-rope','opacity',completed&&(obstacle==='cliff'||obstacle==='summit')?1:0);
    css('.scene-environment-anchors','opacity',completed?1:0);
    css('.scene-rock-chips','opacity',0);
    environmentProgress(completed||reaction==='confused'?1:0,completed);
    svg.setAttribute('aria-label',`${obstacle === 'fog' ? 'A fork in the trail with two paths, a wooden sign, and dense rolling fog' : obstacle === 'ravine' ? 'Two rocky cliffs separated by a wide, deep ravine and a river far below' : obstacle === 'cliff' ? 'A tall vertical rock wall, defined climbing ledges, and a safe upper landing' : 'A steep snowy final ascent and a high summit platform'}. ${completed?'Jellykid has safely reached the destination.':reaction==='confused'?'Jellykid is scratching his head after the tool did not solve the obstacle.':'Jellykid is ready at the start of the obstacle.'}`);
  }

  function cancel() {
    if (!active) return;
    clearTimeout(active.timer);
    if(active.frame!==null) cancelAnimationFrame(active.frame);
    active = null;
  }
  function finish() {
    if(!active||active.finished||destroyed)return;
    const run=active; run.finished=true;
    clearTimeout(run.timer); if(run.frame!==null)cancelAnimationFrame(run.frame); active=null;
    completed=run.success; reaction=run.success?'confident':'confused';
    settings={...settings,completed,reaction};
    still();
    root.classList.toggle('scene-celebrating',completed&&obstacle==='summit');
    status.textContent=run.success?'Jellykid reached the destination safely.':'The tool did not solve the obstacle. Jellykid remains safely at the start.';
    if(typeof run.onDone==='function')run.onDone({success:run.success,obstacle});
  }

  function animate(fraction,run) {
    if(active!==run||destroyed)return;
    const win=run.success;
    const phase=fraction<.16?'retrieve':fraction<.29?'attach':fraction<.5?'act':fraction<.89?'environment':'react';
    root.dataset.phase=phase;
    const travel=win?clamp((fraction-(obstacle==='ravine'?.48:obstacle==='fog'?.55:.34))/(obstacle==='ravine'?.4:obstacle==='fog'?.33:.54)):0;
    const walking=travel>0&&travel<1;
    position(travel,walking?Math.sin(travel*Math.PI*(obstacle==='cliff'||obstacle==='summit'?18:24)):0);
    const attachment=run.tool==='megaphone'?'mouth':['ladder','bridge','flag','compass','shovel'].includes(run.tool)?'rightHand':'leftHand';
    const retrieve=clamp(fraction/.27);
    let rotation=0;
    if(run.tool==='shovel')rotation=fraction>.28&&fraction<.75?Math.sin(fraction*30)*15:0;
    if(run.tool==='flag')rotation=fraction>.28&&fraction<.72?Math.sin(fraction*24)*17:Math.max(0,fraction-.72)*110;
    if(run.tool==='megaphone'&&fraction>.7)rotation=(fraction-.7)*100;
    equipmentPosition(attachment,retrieve,rotation,true,run.tool);
    if(run.tool==='megaphone') {
      // The canonical right-arm crop pivots up to the real handle at mouth
      // level, then lowers before the puzzled pose replaces the ready pose.
      const lift=clamp((fraction-.13)/.16)*(1-clamp((fraction-.72)/.16));
      rightArm.setAttribute('transform',`rotate(${lift*81} 72 -193)`);
    }
    if(obstacle==='ravine'&&fraction>.27){
      const placing=clamp((fraction-.27)/.2);
      const origin=ANCHORS.rightHand;
      const x=mix(origin.x*CHARACTER.width,run.tool==='ladder'?155:78,placing);
      const y=mix(origin.y*CHARACTER.height,run.tool==='ladder'?-3:-54,placing);
      tool.setAttribute('transform',`translate(${x} ${y})`);
      grip.setAttribute('transform',`translate(${x} ${y})`);
    }
    tool.style.opacity = fraction<.07?'0':(run.tool==='ladder'&&fraction>.48?'0':win&&['bridge','rope'].includes(run.tool)&&fraction>.48?'0':fraction>.9?'0':'1');
    grip.style.opacity=tool.style.opacity;
    root.dataset.equipmentAnchor=attachment;
    css('.scene-sound-waves','opacity',!win&&obstacle==='fog'&&fraction>.29&&fraction<.73?Math.abs(Math.sin(fraction*24)):0);
    if(run.tool==='compass') {
      const needle=root.querySelector('.scene-compass-needle');
      needle?.setAttribute('transform',`rotate(${fraction<.5?mix(-160,0,(fraction-.23)/.27)+Math.sin(fraction*35)*14:0})`);
    }
    const environmentAmount=win?clamp((fraction-(obstacle==='fog'?.43:.29))/.22):clamp((fraction-(obstacle==='ravine'?.47:.25))/(obstacle==='ravine'?.18:.3));
    environmentProgress(environmentAmount,win);
    if(win&&(obstacle==='cliff'||obstacle==='summit')) {
      const visible=clamp((fraction-.22)/.13);
      css('.scene-harness','opacity',visible);css('.scene-safety-rope','opacity',visible);css('.scene-environment-anchors','opacity',visible);
    }
    if(!win&&obstacle==='cliff') {
      const chips=root.querySelector('.scene-rock-chips');
      if(chips){chips.style.opacity=fraction>.35&&fraction<.76?'1':'0';chips.setAttribute('transform',`translate(${Math.sin(fraction*30)*6} ${((fraction*8)%1)*21})`);}
    }
    if(win&&obstacle==='summit') {
      // The summit flag is planted only after the feet reach the platform.
      css('.scene-summit-planted','opacity',travel>=1?clamp((fraction-.88)/.08):0);
      root.classList.toggle('scene-celebrating',travel>=1&&fraction>.92);
    }
    if(fraction>.89)setPose(win?'confident':'confused');
  }

  function play({success=false,onDone}={}) {
    if(destroyed)return;
    cancel(); completed=false;reaction='ready';root.classList.remove('scene-celebrating');still();
    const win=Boolean(success);
    const name=win?({fog:'compass',ravine:'bridge',cliff:'rope',summit:'rope'}[obstacle]):({fog:'megaphone',ravine:'ladder',cliff:'shovel',summit:'flag'}[obstacle]);
    lastPlay={success:win};
    tool.innerHTML=equipmentArtwork(name);
    root.dataset.running='true';root.dataset.outcome=win?'success-playing':'failure-playing';root.dataset.tool=name;
    if(!win&&obstacle==='summit')setPose('confident');
    const duration=motion?.matches?35:settings.quick?(win?1150:750):win?(obstacle==='summit'?3500:3200):1700;
    root.style.setProperty('--scene-duration',`${duration}ms`);
    const run={success:win,tool:name,onDone,finished:false,frame:null,timer:null,start:performance.now(),duration};
    active=run;
    const frame=now=>{if(active!==run||destroyed)return;const progress=clamp((now-run.start)/duration);animate(progress,run);if(progress>=1)finish();else run.frame=requestAnimationFrame(frame);};
    run.timer=setTimeout(finish,duration+(motion?.matches?0:150));
    if(motion?.matches){animate(1,run);return;}
    animate(0,run);run.frame=requestAnimationFrame(frame);
  }

  function update(next={}) {
    if(destroyed)return;
    const nextObstacle=validObstacle(next.obstacle??obstacle);
    const changed=nextObstacle!==obstacle;
    if(active && !changed && !Object.hasOwn(next,'reaction') && !Object.hasOwn(next,'completed')) { settings={...settings,...next};return; }
    cancel(); settings={...settings,...next};obstacle=nextObstacle;
    if(changed){completed=Boolean(next.completed);reaction=next.completed?'confident':next.reaction||'ready';rebuild();}
    else{
      if(Object.hasOwn(next,'completed'))completed=Boolean(next.completed);
      if(Object.hasOwn(next,'reaction')&&Object.hasOwn(POSES,next.reaction))reaction=next.reaction;
      if(completed)reaction='confident';
    }
    root.classList.toggle('scene-celebrating',completed&&obstacle==='summit');still();
  }
  rebuild();still();
  return { update,play,skip:finish,replay(){if(lastPlay&&!active)play(lastPlay);},destroy(){destroyed=true;cancel();root.remove();} };
}
