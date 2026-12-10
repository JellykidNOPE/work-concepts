/*
 * Summit Quest scenery. No lesson content belongs in this module.
 * explorerArtwork() isolates the canonical character asset from the scenery,
 * so later character poses can be introduced without rebuilding the mountain.
 */
const OBSTACLE_INFO = {
  fog: { name: 'The Foggy Trail', description: 'A little clarity opens a whole new path.', tool: 'Compass', wrong: 'Megaphone', success: 'Now that’s a clear sense of direction.', failure: 'The fog heard you. It’s still fog.' },
  ravine: { name: 'The Ravine', description: 'The next step starts with a solution that fits.', tool: 'Bridge kit', wrong: 'Short ladder', success: 'A good fit makes all the difference.', failure: 'Excellent ladder. Slightly ambitious gap.' },
  cliff: { name: 'The Steep Cliff', description: 'Find your footing. Then keep moving higher.', tool: 'Climbing anchors', wrong: 'Shovel', success: 'A solid reason to keep climbing.', failure: 'A mountain is a very stubborn garden.' },
  summit: { name: 'The Summit Ascent', description: 'One confident step can finish the climb.', tool: 'Rope & anchor', wrong: 'Celebration flag', success: 'Preparation meets a confident final step.', failure: 'Love the enthusiasm. One more step first.' },
};

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const obstacleId = checkpoint => {
  const value = checkpoint?.obstacle || checkpoint?.obstacleId || checkpoint?.environment;
  return Object.hasOwn(OBSTACLE_INFO, value) ? value : 'fog';
};

/* Canonical Jellykid character asset: all motion and reactions wrap this group. */
function explorerArtwork() {
  const explorerAsset = new URL('./assets/jellykid-explorer.png?art=20261024', import.meta.url).href;
  return `<g class="sq-explorer-position"><g class="sq-character-aspect"><g class="sq-explorer">
    <ellipse class="sq-hero-shadow" cx="66" cy="159" rx="48" ry="9" fill="#263e35" opacity=".15"/>
    <image class="sq-explorer-image" href="${esc(explorerAsset)}" x="-44" y="-120" width="220" height="280" preserveAspectRatio="xMidYMax meet"/>
    <g class="sq-thinking-cloud" transform="translate(157 -91)"><ellipse rx="24" ry="14" fill="#fff8dc" stroke="#bbba92" stroke-width="2"/><circle cx="-17" cy="20" r="4" fill="#fff8dc"/><g fill="#718068"><circle class="sq-thought-dot" cx="-8" r="2.5"/><circle class="sq-thought-dot" r="2.5" style="animation-delay:.2s"/><circle class="sq-thought-dot" cx="8" r="2.5" style="animation-delay:.4s"/></g></g>
    <g class="sq-expression-sparkles" fill="#d6a342"><path d="m21-128 4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="m133-105 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>
    <g class="sq-question-mark"><path d="M137-103q0-16 13-14 16 3 2 15l-3 8" fill="none" stroke="#a36b30" stroke-width="5" stroke-linecap="round"/><circle cx="148" cy="-85" r="3" fill="#a36b30"/></g>
  </g></g></g>`;
}
function defs() {
  return `<defs>
    <linearGradient id="sq-sky" x2="0" y2="1"><stop stop-color="#f6f1df"/><stop offset="1" stop-color="#dce8d9"/></linearGradient>
    <linearGradient id="sq-mountain" x2=".75" y2="1"><stop stop-color="#9fb4aa"/><stop offset="1" stop-color="#668b7b"/></linearGradient>
    <linearGradient id="sq-near" x2="0" y2="1"><stop stop-color="#47715e"/><stop offset="1" stop-color="#355846"/></linearGradient>
    <linearGradient id="sq-ground" x2="0" y2="1"><stop stop-color="#e7e1bc"/><stop offset="1" stop-color="#c5cdab"/></linearGradient>
    <linearGradient id="sq-jelly" x1="0" x2="1" y2="1"><stop stop-color="#ffdc81"/><stop offset=".6" stop-color="#f4bb4c"/><stop offset="1" stop-color="#dd9b35"/></linearGradient>
    <radialGradient id="sq-haze"><stop stop-color="#ffffec" stop-opacity=".8"/><stop offset="1" stop-color="#ffffec" stop-opacity="0"/></radialGradient>
    <pattern id="sq-grain" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".8" fill="#2a4d3e" opacity=".12"/><circle cx="13" cy="12" r=".6" fill="#fffbea" opacity=".25"/></pattern>
    <symbol id="sq-pine" viewBox="0 0 50 100"><path d="M25 6 7 37h9L2 64h13L0 87h50L35 64h13L34 37h9z" fill="currentColor"/><path d="M25 68v31" stroke="currentColor" stroke-width="6"/></symbol>
    <symbol id="sq-cloud" viewBox="0 0 240 70"><path d="M20 56q-18-3-12-20 5-14 25-11Q39-2 67 8q24-17 41 5 30-7 37 18 34-4 37 18 37-5 45 10z" fill="#fffdf0"/></symbol>
  </defs>`;
}

function landscape() {
  const pines = [[0,463,100,150],[70,500,80,125],[134,473,65,115],[190,516,58,100],[590,475,77,130],[655,442,90,160],[715,470,105,155],[2,571,70,102],[82,588,50,83],[637,571,73,106],[722,558,83,127]];
  return `<g class="sq-landscape" aria-hidden="true">
    <rect width="800" height="900" fill="url(#sq-sky)"/>
    <circle cx="133" cy="179" r="69" fill="#ecd99e" opacity=".7"/><circle cx="133" cy="179" r="83" fill="none" stroke="#ecdaa6" stroke-width="1" opacity=".65"/>
    <ellipse cx="355" cy="120" rx="350" ry="230" fill="url(#sq-haze)"/>
    <path d="M-75 446 138 194 328 426 479 252 843 475V712H-75z" fill="#ccd5c1"/>
    <path d="m75 270 63-76 78 96-47-19-31-31-28 34-15-7z" fill="#f5f1dc"/>
    <path d="M-90 574 200 290 362 451 563 257 876 603V745H-90z" fill="#a7bcaa"/>
    <path d="m137 355 63-65 100 99-62-24-40-39-24 32z" fill="#e4e8d5"/>
    <path d="m467 362 96-105 99 106-59-25-38-47-29 46-29-1z" fill="#dce5d5"/>
    <path d="M135 616 455 126 742 596 802 677H60z" fill="url(#sq-mountain)"/>
    <path d="m455 126-48 185 47 46-26 85 67 89 24 111H742L592 339z" fill="#608577"/>
    <path d="m455 126 31 152 74 36-21 38 51 43 51 71-49-127z" fill="#789a8c"/>
    <path d="m455 126-79 121-53 81 62-26 17-45 35 27 15-49 32 40 29-1 47 40-44-76z" fill="#f8f7e7"/>
    <path d="m455 126-18 109 15-14 32 54 29-1-27-84z" fill="#d5e5de"/>
    <path d="m402 257-17 45-33 13 24-38 12-8m64-34-5 55-19 17m85-33 26 78" fill="none" stroke="#e7eddf" stroke-width="4" stroke-linecap="round"/>
    <g fill="none" stroke="#b2c7b5" stroke-width="2" opacity=".5"><path d="m356 349-30 54-25 12m74-43-11 21m-56 74-30 47m120-86-22 47m145-54 19 36 30 18m-47 28 33 28 13 38m-115-8 11 28m-68-183 12 19"/></g>
    <path d="M0 599q87-75 172-26 97-60 193-1 81-35 163 3 113-73 272 0v325H0" fill="#64836a"/>
    <path d="M0 638q180-55 286 11 132-39 241-9 136-69 273-10v270H0" fill="url(#sq-near)"/>
    ${pines.map(([x,y,w,h],i) => `<use href="#sq-pine" x="${x}" y="${y}" width="${w}" height="${h}" color="${i % 2 ? '#3d6853' : '#4c735b'}"/>`).join('')}
    <g class="sq-sky-cloud sq-cloud-one" opacity=".84"><use href="#sq-cloud" x="-65" y="289" width="276" height="86"/></g>
    <g class="sq-sky-cloud sq-cloud-two" opacity=".8"><use href="#sq-cloud" x="581" y="193" width="243" height="76"/></g>
    <g class="sq-sky-cloud sq-cloud-three" opacity=".47"><use href="#sq-cloud" x="524" y="393" width="230" height="74"/></g>
    <path d="m242 187 7-4 7 3m18 8 6-3 5 3m-26-22 5-3 6 3" fill="none" stroke="#879d86" stroke-width="2" stroke-linecap="round"/>
    <path id="sq-route" d="M220 646C95 621 230 571 328 552S566 501 518 452 306 405 340 364 490 317 464 273 413 200 451 173" fill="none" stroke="#325a47" stroke-opacity=".24" stroke-width="21" stroke-linecap="round"/>
    <path d="M220 646C95 621 230 571 328 552S566 501 518 452 306 405 340 364 490 317 464 273 413 200 451 173" fill="none" stroke="#e7d4a2" stroke-width="13" stroke-linecap="round"/>
    <path class="sq-trail-progress" d="M220 646C95 621 230 571 328 552S566 501 518 452 306 405 340 364 490 317 464 273 413 200 451 173" fill="none" stroke="#d68a4b" stroke-width="5" stroke-linecap="round"/>
    <g class="sq-summit-flag" transform="translate(456 125)"><path d="M0 15v-52" stroke="#4b6652" stroke-width="4" stroke-linecap="round"/><path class="sq-summit-banner" d="M2-37q20-9 40 1L33-22q-17-7-31 0z" fill="#c66b3e"/><circle cx="0" cy="-40" r="3" fill="#deb45b"/></g>
    <rect width="800" height="900" fill="url(#sq-grain)" opacity=".55" pointer-events="none"/>
  </g>`;
}

function obstacleScenery(id) {
  const common = `<path d="M-30 754q113-46 209-10 113-36 212-8 114-26 222 15 101-22 217 1V930H-30z" fill="url(#sq-ground)"/><path d="M-15 851q125-37 245 12 138-32 253 0 150-36 332-2" fill="none" stroke="#a6b88f" stroke-width="2" opacity=".5"/>`;
  const details = `<g stroke-linecap="round"><path d="m74 802-3-9m3 9 7-5m559 54 1-12m-1 12 7-5m-525-16 5-13m0 12 7-6m-24 69 2-10m563-77 7-8" stroke="#7e9671" stroke-width="3"/><path d="m52 867 14-1m536-36 14 2m-442 62 12-1m525-3 15-2" stroke="#c1b58e" stroke-width="4"/><ellipse cx="143" cy="821" rx="9" ry="4" fill="#a5ad8d"/><ellipse cx="635" cy="878" rx="12" ry="5" fill="#a5ad8d"/></g>`;
  const scenes = {
    fog: `${common}<path class="sq-vignette-path" d="M142 930q35-72 123-107 74-30 147-39 69-9 138-80" fill="none" stroke="#f3e7c5" stroke-width="45"/><path d="m515 726 8-41m-14 9 53-3-5 19-45 4" fill="#d6ba80" stroke="#8e805a" stroke-width="3" stroke-linejoin="round"/><path d="m522 700 24-2m-5-4 6 4-5 5" stroke="#725d3c" stroke-width="2" fill="none"/><g class="sq-fog"><path d="M-80 738q116-36 208-2 94-48 182-9 101-46 187-9 112-37 239 0 79-21 134 0v62H-80" fill="#e9eee0" opacity=".9"/><path d="M-80 782q140-40 261 0 108-33 232 0 104-35 233-5 110-25 224-2v56H-80" fill="#f2f4e9" opacity=".7"/></g>${details}`,
    ravine: `${common}<path d="m353 749 42-19 24 22 29-12 24 11 46-3 24 10-12 169H325z" fill="#597e72"/><path d="m353 749-9 49 13 13-19 50-5 66h-75l25-85 31-40 12-48z" fill="#a3aa88"/><path d="m542 758-15 29 13 16-18 57 5 67h98l-17-82-21-31-5-57z" fill="#a3aa88"/><path d="m389 778-19 68 13 26-14 55m91-138-12 57 10 21-14 60m51-112-15 46" stroke="#8caf9b" stroke-width="3" fill="none" opacity=".6"/><path d="M355 892q50-14 88 2t83-2v35H355" fill="#a9c6ba" opacity=".7"/><g class="sq-bridge"><path d="m320 779 260 1m-260 28h260" stroke="#77664a" stroke-width="6"/><path d="M322 786h257v17H322" fill="#d2aa6f"/><path d="M335 786v17m21-17v17m21-17v17m21-17v17m21-17v17m21-17v17m21-17v17m21-17v17m21-17v17m21-17v17m21-17v17" stroke="#92734b" stroke-width="3"/><path d="M327 780v-36m245 36v-36" stroke="#77664a" stroke-width="5"/><path d="M327 749q119 39 245 0" stroke="#bd9c65" stroke-width="4" fill="none"/></g>${details}`,
    cliff: `${common}<path d="m441 807-21-60 16-56-12-59 37-61 68-8 60 37 2 51 25 37-15 53 31 59-22 37z" fill="#8b9981"/><path d="m461 571-7 67 24 41-19 47 28 51-7 49 130 11 22-37-31-59 15-53-25-37-2-51-60-37z" fill="#738a75"/><path d="m436 691 47-8m-58-51 40 8m23 136 46 6 31-12m-108-46 35 3m67-89 30 14m-60-88 4 37-13 34 22 32-2 38" stroke="#b2bba0" stroke-width="3" fill="none"/><g class="sq-anchors"><path d="M318 801q69-58 109-145t78-65" fill="none" stroke="#dcb268" stroke-width="5" stroke-dasharray="7 5"/><g fill="#d9e1cf" stroke="#526f5b" stroke-width="3"><path d="m440 680 13-7 6 13-13 7z"/><path d="m460 628 13-7 6 13-13 7z"/><path d="m500 587 13-7 6 13-13 7z"/></g></g>${details}`,
    summit: `${common}<path d="m334 810 72-124 107-105 71 67 106 170z" fill="#91a895"/><path d="m513 581 10 95 44 30 13 47 110 65-106-170z" fill="#6c8976"/><path d="m513 581-59 58 31-10 21 15 12-28 31 26 35 6z" fill="#f6f4e3"/><path d="m443 706 26-24 19 6m62 23 26 26m-72 4-29 39" fill="none" stroke="#beccb4" stroke-width="3"/><g class="sq-rope"><path d="M304 807q61-54 90-94t108-75" stroke="#d9a947" stroke-width="5" fill="none"/><path d="m500 629 20 12m-15-17 12 20" stroke="#dce6d7" stroke-width="5" stroke-linecap="round"/></g><g class="sq-peak-flag" transform="translate(522 593)"><path d="M0 8v-62" stroke="#405f4a" stroke-width="4"/><path d="M2-54q27-12 51 0L41-35q-20-9-39 0z" fill="#c4693b"/></g>${details}`,
  };
  return `<g class="sq-obstacle-scenery" aria-hidden="true">${scenes[id]}</g>`;
}

function toolArtwork(id, success) {
  if (success) {
    if (id === 'fog') return `<g class="sq-tool-prop sq-compass" transform="translate(323 756)"><circle r="24" fill="#d5ae62" stroke="#8c713c" stroke-width="3"/><circle r="18" fill="#fff4ce"/><path d="m0-15 7 16-7-3-7 3z" fill="#bd603d"/><path d="m0 15-7-14 7 3 7-3z" fill="#5b8171"/><circle r="3" fill="#4a5e48"/><path d="M0-24v-7" stroke="#8c713c" stroke-width="4"/></g><path class="sq-direction" d="M351 793q85-11 161-57" stroke="#bc8241" stroke-width="4" stroke-dasharray="5 8" fill="none"/>`;
    if (id === 'ravine') return `<g class="sq-tool-prop" transform="translate(284 752)"><rect x="-23" y="-16" width="46" height="34" rx="6" fill="#a27848"/><path d="M-7-16v-9h14v9m-30 15h46" stroke="#72583c" stroke-width="4" fill="none"/><path d="M-5-4h10v11H-5z" fill="#dbc17f"/></g>`;
    if (id === 'cliff') return `<g class="sq-tool-prop" transform="translate(323 750)"><path d="M-12-19q20-15 25 5v27q-9 17-24 3z" stroke="#e4dfc2" stroke-width="7" fill="none"/><path d="M11-11v23" stroke="#b89752" stroke-width="5"/></g>`;
    return `<g class="sq-tool-prop" transform="translate(323 750)"><ellipse rx="23" ry="19" stroke="#c79743" stroke-width="5" fill="none"/><ellipse rx="15" ry="12" stroke="#c79743" stroke-width="4" fill="none"/><ellipse rx="7" ry="5" stroke="#c79743" stroke-width="3" fill="none"/><path d="M21 4q14 6 12 25" stroke="#c79743" stroke-width="4" fill="none"/></g>`;
  }
  if (id === 'fog') return `<g class="sq-tool-prop sq-megaphone" transform="translate(328 742)"><path d="m-25-9 11 2 33-19v45L-14 1l-11 2z" fill="#cc7550" stroke="#8f5e45" stroke-width="3"/><path d="m-15 2 6 20 10-2-7-15" fill="#d5bc83" stroke="#8f5e45" stroke-width="3"/><g class="sq-sound-waves" stroke="#b49261" stroke-width="3" fill="none" stroke-linecap="round"><path d="m33-8 12-4m-10 10 16 1m-16 8 12 6"/></g></g>`;
  if (id === 'ravine') return `<g class="sq-tool-prop sq-short-ladder" transform="translate(324 792) rotate(-5)"><path d="M0-9h81M0 9h81M8-9V9m17-18V9m17-18V9m17-18V9m17-18V9" stroke="#a87d43" stroke-width="6" stroke-linecap="round"/></g>`;
  if (id === 'cliff') return `<g class="sq-tool-prop sq-shovel" transform="translate(337 741) rotate(-30)"><path d="M0-47v17m-10-28v11q10 13 20 0v-11z" stroke="#96734a" stroke-width="6" fill="none"/><path d="M0-26v58" stroke="#b58b4f" stroke-width="7"/><path d="M-16 25h32v20L0 58l-16-13z" fill="#9da89a" stroke="#667c6a" stroke-width="3"/></g>`;
  return `<g class="sq-tool-prop sq-early-flag" transform="translate(328 754)"><path d="M0 30v-83" stroke="#8d7348" stroke-width="5"/><path d="M2-52q24-11 50 0L41-33q-18-7-39 0z" fill="#c46b42"/></g>`;
}

function confetti() {
  return `<g class="sq-confetti" aria-hidden="true">${Array.from({length:19},(_,i) => `<rect x="${345 + (i * 47) % 340}" y="${515 + (i * 31) % 170}" width="${i % 2 ? 5 : 7}" height="${i % 2 ? 11 : 6}" rx="1" fill="${['#d6a342','#c56842','#eff0cf','#729174'][i%4]}" style="--sq-piece:${i};transform-origin:${345 + (i*47)%340}px ${515+(i*31)%170}px"/>`).join('')}</g>`;
}

export function mountMountain(container, initial = {}) {
  if (!container) throw new TypeError('A mountain scene needs a container.');
  let settings = { checkpoints: [], currentIndex: 0, completedIds: [], quick: false, ...initial };
  let active = null;
  let lastPlay = null;
  let destroyed = false;
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const root = document.createElement('div');
  root.className = 'sq-world';
  root.innerHTML = `<svg class="sq-world-svg" viewBox="0 0 800 900" preserveAspectRatio="none" aria-label="A mountain expedition with a winding checkpoint trail" role="group">${defs()}${landscape()}<g class="sq-checkpoints"></g><g class="sq-vignette"></g><g class="sq-equipment"></g><g class="sq-character" transform="translate(209 656)">${explorerArtwork()}</g>${confetti()}</svg>
    <div class="sq-world-heading"><span class="sq-world-eyebrow">THE JOURNEY</span><span class="sq-world-location"></span></div>
    <div class="sq-world-altitude" aria-hidden="true"><span>⌁</span><small>A LITTLE HIGHER.<br>A LITTLE WISER.</small></div>
    <div class="sq-scene-caption"><span class="sq-scene-kicker">ON THE TRAIL</span><strong class="sq-scene-title"></strong><p class="sq-scene-message" aria-live="polite"></p></div>`;
  container.replaceChildren(root);
  const $ = selector => root.querySelector(selector);
  const route = $('#sq-route');
  const checkpointLayer = $('.sq-checkpoints');
  const vignetteLayer = $('.sq-vignette');
  const equipmentLayer = $('.sq-equipment');
  const caption = $('.sq-scene-message');
  const title = $('.sq-scene-title');
  const kicker = $('.sq-scene-kicker');
  const location = $('.sq-world-location');
  const explorerImage = $('.sq-explorer-image');
  const explorerAsset = new URL('./assets/jellykid-explorer.png?art=20261024', import.meta.url).href;
  const originalAsset = new URL('./assets/jellykid-original.png?art=20261024', import.meta.url).href;
  const reactionAssets = {
    ready: new URL('./assets/jellykid-ready.png?art=20261024', import.meta.url).href,
    confused: new URL('./assets/jellykid-confused.png?art=20261024', import.meta.url).href,
    confident: explorerAsset,
  };
  const failedAssets = new Set();
  function setReactionAsset(reaction) {
    const requested = reactionAssets[reaction] || explorerAsset;
    const next = failedAssets.has(requested)
      ? failedAssets.has(explorerAsset) ? originalAsset : explorerAsset
      : requested;
    if (explorerImage.getAttribute('href') !== next) explorerImage.setAttribute('href', next);
  }
  explorerImage.addEventListener('error', () => {
    const failed = explorerImage.getAttribute('href');
    failedAssets.add(failed);
    if (failed === originalAsset) return;
    const fallback = failed === explorerAsset || failedAssets.has(explorerAsset)
      ? originalAsset
      : explorerAsset;
    if (explorerImage.getAttribute('href') !== fallback) explorerImage.setAttribute('href', fallback);
  });
  function fitArtwork() {
    if (settings.focusObstacle) {
      // A focused viewport uses one uniform SVG scale, so no aspect correction
      // is necessary for either the character or checkpoint markers.
      $('.sq-character-aspect').setAttribute('transform', 'scale(1)');
      root.querySelectorAll('.sq-marker-aspect').forEach(marker => marker.setAttribute('transform', 'scale(1)'));
      return;
    }
    const box = $('.sq-world-svg').getBoundingClientRect();
    if (!box.width || !box.height) return;
    const correction = (box.height * 800) / (box.width * 900);
    // The scenery fills a wide presentation panel, while the branded character
    // and numbered markers keep their original proportions.
    $('.sq-character-aspect').setAttribute('transform', `translate(66 0) scale(${correction} 1) translate(-66 0)`);
    root.querySelectorAll('.sq-marker-aspect').forEach(marker => marker.setAttribute('transform', `scale(${correction} 1)`));
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fitArtwork) : null;
  observer?.observe(root);

  function data() {
    const checkpoints = Array.isArray(settings.checkpoints) ? settings.checkpoints.slice(0,12) : [];
    const completed = new Set(settings.completedIds instanceof Set ? settings.completedIds : settings.completedIds || []);
    const index = Math.max(0, Math.min(checkpoints.length - 1, Number(settings.currentIndex) || 0));
    const allComplete = checkpoints.length > 0 && index === checkpoints.length - 1
      && checkpoints.every((point,i) => completed.has(point.id ?? i));
    return { checkpoints, completed, index, allComplete, obstacle: obstacleId(checkpoints[index]) };
  }

  function render() {
    const {checkpoints, completed, index, allComplete: journeyComplete, obstacle: checkpointObstacle} = data();
    // A foreground scene shows this obstacle even when its one-point adapter
    // is complete. Library mountains retain their original summit overview.
    const allComplete = journeyComplete && !settings.focusObstacle;
    const obstacle = allComplete ? 'summit' : checkpointObstacle;
    const currentComplete = checkpoints[index] && completed.has(checkpoints[index].id ?? index);
    const reactionSuccess = settings.reaction === 'confident';
    const reactionFailure = settings.reaction === 'confused' && !currentComplete;
    const info = OBSTACLE_INFO[obstacle];
    const accessibleScene = root.querySelector('.sq-world-svg');
    if (settings.focusObstacle) {
      accessibleScene.setAttribute('role', 'img');
      accessibleScene.setAttribute('aria-label', `${info.name}. Jellykid ${currentComplete ? 'has safely overcome the obstacle.' : settings.reaction === 'confused' ? 'is safely considering another approach.' : 'is ready for the challenge.'}`);
      checkpointLayer.setAttribute('aria-hidden', 'true');
    }
    const svg = $('.sq-world-svg');
    svg.setAttribute('viewBox', settings.focusObstacle
      ? obstacle === 'fog' ? '80 480 650 450' : '140 380 600 550'
      : '0 0 800 900');
    svg.setAttribute('preserveAspectRatio', settings.focusObstacle ? 'xMidYMid meet' : 'none');
    root.dataset.obstacle = obstacle;
    root.dataset.state = allComplete ? 'complete' : currentComplete || reactionSuccess ? 'success' : reactionFailure ? 'failure' : 'idle';
    root.classList.toggle('sq-quick', Boolean(settings.quick));
    root.classList.toggle('sq-all-complete', allComplete);
    root.style.setProperty('--sq-duration', `${settings.quick ? 850 : 1650}ms`);
    location.textContent = allComplete ? 'The summit is yours' : `Checkpoint ${checkpoints.length ? index + 1 : 1} of ${checkpoints.length || 1}`;
    title.textContent = allComplete ? 'Summit reached!' : currentComplete ? info.tool : info.name;
    kicker.textContent = allComplete ? 'WHAT A CLIMB' : currentComplete ? 'CHECKPOINT COMPLETE' : 'ON THE TRAIL';
    caption.textContent = allComplete ? 'Every challenge helped you climb a little higher.' : currentComplete ? info.success : info.description;
    vignetteLayer.innerHTML = obstacleScenery(obstacle);
    equipmentLayer.innerHTML = (currentComplete || reactionSuccess) && !allComplete
      ? toolArtwork(obstacle, true) : reactionFailure ? toolArtwork(obstacle, false) : '';
    setReactionAsset(settings.reaction);
    const routeLength = route.getTotalLength();
    checkpointLayer.innerHTML = checkpoints.map((point,i) => {
      const at = route.getPointAtLength(routeLength * (checkpoints.length === 1 ? .09 : .04 + .91 * i/(checkpoints.length-1)));
      const done = completed.has(point.id ?? i);
      const current = i === index && !allComplete;
      return `<g class="sq-checkpoint ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}" transform="translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})" ${settings.onCheckpointSelect ? `role="button" tabindex="0" data-checkpoint-index="${i}"` : 'role="img"'} aria-label="${esc(`Checkpoint ${i+1}: ${point.name || point.title || OBSTACLE_INFO[obstacleId(point)].name}. ${done ? 'Completed' : current ? 'Current checkpoint' : 'Upcoming'}`)}" ${current ? 'aria-current="step"' : ''}><g class="sq-marker-aspect"><circle class="sq-checkpoint-halo" r="32"/><circle class="sq-checkpoint-disc" r="23"/>${done ? '<path class="sq-checkpoint-check" d="m-7 0 5 5 10-11" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' : `<text y="1" dy=".32em" text-anchor="middle">${i+1}</text>`}<g class="sq-checkpoint-flag" transform="translate(18 -8)"><path d="M0 4v-31" stroke="#49644e" stroke-width="2.5"/><path d="M1-27h24l-7 8H1z" fill="#c56b3f"/></g></g></g>`;
    }).join('');
    const furthestComplete = checkpoints.reduce((furthest, point, i) => completed.has(point.id ?? i) ? Math.max(furthest, i) : furthest, 0);
    const progress = allComplete ? 1 : checkpoints.length > 1 ? Math.max(index,furthestComplete)/(checkpoints.length-1) : 0;
    $('.sq-trail-progress').style.strokeDasharray = `${routeLength * progress} ${routeLength}`;
    fitArtwork();
  }

  function cancel() {
    if (active) clearTimeout(active.timer);
    active = null;
  }

  function finish() {
    if (!active || active.finished || destroyed) return;
    const run = active;
    run.finished = true;
    clearTimeout(run.timer);
    active = null;
    root.dataset.state = run.success ? 'success' : 'failure';
    if (settings.focusObstacle || Object.hasOwn(settings, 'reaction')) {
      settings.reaction = run.success ? 'confident' : 'confused';
      setReactionAsset(settings.reaction);
    }
    if (typeof run.onDone === 'function') run.onDone({success:run.success, obstacle:run.obstacle});
  }

  function play({success = false, obstacle, onDone} = {}) {
    if (destroyed) return;
    cancel();
    const id = Object.hasOwn(OBSTACLE_INFO, obstacle) ? obstacle : data().obstacle;
    const info = OBSTACLE_INFO[id];
    lastPlay = {success:Boolean(success), obstacle:id};
    if (settings.focusObstacle || Object.hasOwn(settings, 'reaction')) {
      settings.reaction = 'ready';
      setReactionAsset('ready');
    }
    root.dataset.state = 'idle';
    root.dataset.obstacle = id;
    root.classList.remove('sq-all-complete');
    vignetteLayer.innerHTML = obstacleScenery(id);
    equipmentLayer.innerHTML = toolArtwork(id, success);
    kicker.textContent = success ? 'THE RIGHT TOOL FOR THE MOMENT' : 'ANOTHER WAY TO LEARN';
    title.textContent = success ? info.tool : info.wrong;
    caption.textContent = success ? info.success : info.failure;
    // Reading layout restarts the short CSS sequence for repeat attempts.
    void root.offsetWidth;
    root.dataset.state = success ? 'playing-success' : 'playing-failure';
    active = {success:Boolean(success), obstacle:id, onDone, finished:false, timer:null};
    const duration = reducedMotion?.matches ? 30 : settings.quick ? 850 : 1650;
    active.timer = setTimeout(finish, duration);
  }

  function handleCheckpoint(event) {
    const marker = event.target.closest('[data-checkpoint-index]');
    if (!marker || typeof settings.onCheckpointSelect !== 'function') return;
    if (event.type === 'keydown' && !['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    settings.onCheckpointSelect(Number(marker.dataset.checkpointIndex));
  }
  root.addEventListener('click', handleCheckpoint);
  root.addEventListener('keydown', handleCheckpoint);
  render();
  return {
    update(next = {}) { if (destroyed) return; cancel(); settings = {...settings, ...next}; render(); },
    play,
    skip: finish,
    replay() { if (lastPlay && !destroyed) play({...lastPlay}); },
    destroy() { cancel(); destroyed = true; observer?.disconnect(); root.removeEventListener('click',handleCheckpoint); root.removeEventListener('keydown',handleCheckpoint); root.remove(); },
  };
}
