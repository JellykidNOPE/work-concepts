/**
 * Tool artwork uses a local attachment origin. The caller places that origin at
 * a character anchor; the optional grip offset keeps a hand on the real handle.
 */
const GRIPS = Object.freeze({
  megaphone: Object.freeze({ x: 27, y: 19 }),
  compass: Object.freeze({ x: 0, y: 0 }),
  shovel: Object.freeze({ x: 0, y: 0 }),
  flag: Object.freeze({ x: 0, y: 0 }),
  bridge: Object.freeze({ x: 0, y: 0 }),
  ladder: Object.freeze({ x: 0, y: 0 }),
  rope: Object.freeze({ x: 0, y: 0 }),
});

/** Hand position relative to the tool origin, including a tool-use rotation. */
export function equipmentGrip(tool, rotation = 0) {
  const grip = Object.hasOwn(GRIPS, tool) ? GRIPS[tool] : GRIPS.rope;
  const angle = rotation * Math.PI / 180;
  return {
    x: grip.x * Math.cos(angle) - grip.y * Math.sin(angle),
    y: grip.x * Math.sin(angle) + grip.y * Math.cos(angle),
  };
}

export function equipmentArtwork(tool) {
  if (tool === 'megaphone') return `<g>
    <path d="M0-6h16L63-29v49L16 3H0z" fill="#e9a54d" stroke="#825b38" stroke-width="3" stroke-linejoin="round"/>
    <path d="M4-6v9m12-9v9" fill="none" stroke="#b77538" stroke-width="3"/>
    <path d="m20 5 3 24h13L31 9" fill="#a4c4ce" stroke="#4b727f" stroke-width="3" stroke-linejoin="round"/>
    <path d="m25 12 4 12" stroke="#d9e8e8" stroke-width="3" stroke-linecap="round"/>
    <path d="M63-29v49" stroke="#e7f0e9" stroke-width="6" stroke-linecap="round"/>
    <path d="M60-23v38" stroke="#6d8184" stroke-width="3"/>
    <path d="m22-4 32-15" stroke="#ffd693" stroke-width="3" stroke-linecap="round"/>
    <g class="scene-sound-waves" fill="none" stroke="#ffe4a0" stroke-width="5" stroke-linecap="round"><path d="M78-15q12 10 0 21M93-26q22 22 0 43M109-37q30 32 0 64"/></g>
  </g>`;
  if (tool === 'compass') return `<g>
    <path d="M-7-4h14v9H-7z" fill="#a77d3c" stroke="#725e35" stroke-width="2"/>
    <g transform="translate(0 -30)"><path d="M-6-28v-7q6-7 12 0v7" fill="none" stroke="#aa813b" stroke-width="4"/>
      <circle r="28" fill="#e8bd62" stroke="#805f35" stroke-width="3"/>
      <circle r="22" fill="#fffce8" stroke="#c3a15c" stroke-width="1.5"/>
      <path d="M0-20v5m0 30v5m-20-20h5m30 0h5" stroke="#53798a" stroke-width="2"/>
      <g fill="#7c9399"><path d="m-13-15 2 3m23 23 2 3m-29-1 3-2m23-23 3-2" fill="none" stroke="#7c9399" stroke-width="1.5"/></g>
      <g class="scene-compass-needle"><path d="M0-18 7 5 0 1-7 5z" fill="#dc7850" stroke="#b45e42" stroke-width="1"/><path d="m0 18-7-13 7-4 7 4z" fill="#5c8ca0"/></g>
      <circle r="3.2" fill="#31596c"/><path d="M-17-10q4-7 11-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    </g>
  </g>`;
  if (tool === 'shovel') return `<g>
    <path d="m-27-44 18-11 7 10q8 13-10 20l-8-7z" fill="#af7b43" stroke="#73593a" stroke-width="3" stroke-linejoin="round"/>
    <path d="m-21-42 10-6 4 6q2 5-5 9z" fill="#dce7e5"/>
    <path d="m-10-27 54 89" fill="none" stroke="#765c3c" stroke-width="9" stroke-linecap="round"/>
    <path d="m-10-27 54 89" fill="none" stroke="#d3a262" stroke-width="5" stroke-linecap="round"/>
    <path d="m26 64 28-17 15 25q2 10-12 19-15 5-22-7z" fill="#b7cbd1" stroke="#526f7d" stroke-width="3" stroke-linejoin="round"/>
    <path d="m40 60 17 27m-21-10 21-13" fill="none" stroke="#dae8e9" stroke-width="3" stroke-linecap="round"/>
    <path d="m31 67 19-12" stroke="#6d8992" stroke-width="3"/>
  </g>`;
  if (tool === 'flag') return `<g>
    <path d="M0 63V-108" stroke="#785f3f" stroke-width="7" stroke-linecap="round"/>
    <path d="M-1 59V-105" stroke="#c9ab72" stroke-width="2" stroke-linecap="round"/>
    <circle cy="-111" r="5" fill="#edc365"/>
    <path d="M3-105q32-12 66 0L56-76q-27-10-53 1z" fill="#ef9852" stroke="#bf6c3c" stroke-width="2"/>
    <path d="M7-101q22-7 44-3" fill="none" stroke="#ffbd7c" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  if (tool === 'bridge') return `<g>
    <path d="M-12 13V0q0-6 6-6H6q6 0 6 6v13" fill="none" stroke="#775637" stroke-width="6"/>
    <rect x="-29" y="11" width="58" height="43" rx="6" fill="#d99041" stroke="#775637" stroke-width="3"/>
    <path d="M-28 24h56m-10-12v42m-36-42v42" fill="none" stroke="#ad7136" stroke-width="3"/>
    <rect x="-6" y="19" width="12" height="12" rx="2" fill="#fff0bd" stroke="#97713d" stroke-width="2"/>
    <path d="M-23 46h46" stroke="#edb96b" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  if (tool === 'ladder') return `<g>
    <path d="M-67-11H67M-67 11H67" fill="none" stroke="#765132" stroke-width="9" stroke-linecap="round"/>
    <path d="M-67-12H67M-67 10H67" fill="none" stroke="#d0a25e" stroke-width="5" stroke-linecap="round"/>
    <path d="m-57-11v22m23-22v22m23-22v22m23-22v22m23-22v22m23-22v22" fill="none" stroke="#a6763c" stroke-width="5"/>
    <path d="M-64-15h16m67 0h21" fill="none" stroke="#efd09a" stroke-width="2" stroke-linecap="round"/>
  </g>`;
  if (tool === 'rope') return `<g>
    <g fill="none" stroke="#8e783f" stroke-width="8"><ellipse cy="24" rx="25" ry="30"/><ellipse cy="24" rx="15" ry="20"/><path d="M21 41q18 11 15 33"/></g>
    <g fill="none" stroke="#e7bf67" stroke-width="5"><ellipse cy="24" rx="25" ry="30"/><ellipse cy="24" rx="15" ry="20"/><path d="M21 41q18 11 15 33"/></g>
    <path d="M-13 10 14 3m-27 14 27-7" stroke="#977d41" stroke-width="5"/>
    <path d="m-24-6 6-19q3-5 8-2l10 6q5 3 2 8L-5 7q-3 5-8 2z" fill="#c4d9df" stroke="#587a89" stroke-width="3"/>
    <path d="m-7-20-6 21" stroke="#e9f4f2" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  return '';
}
