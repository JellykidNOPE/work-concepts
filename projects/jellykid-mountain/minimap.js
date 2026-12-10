const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

/** Compact, content-independent journey progress. No duplicated progress bar. */
export function renderMinimap({ checkpoints = [], currentIndex = 0, completedIds = [] } = {}) {
  const points = Array.isArray(checkpoints) ? checkpoints.slice(0, 12) : [];
  const done = new Set(completedIds instanceof Set ? completedIds : Array.isArray(completedIds) ? completedIds : []);
  const current = Math.max(0, Math.min(points.length - 1, Number(currentIndex) || 0));
  const totalDone = points.reduce((count, point, i) => count + Number(done.has(point.id ?? i)), 0);
  const label = `${totalDone} of ${points.length} checkpoints complete. ${points.length ? `Checkpoint ${current + 1} is ${done.has(points[current].id ?? current) ? 'complete' : 'current'}.` : ''}`;
  const coordinates = points.map((point, i) => {
    const ratio = points.length === 1 ? .48 : i / (points.length - 1);
    return { point, i, x: 28 + ratio * 232, y: 67 - ratio * 40 - Math.sin(ratio * Math.PI) * 5 };
  });
  return `<svg class="quest-minimap" viewBox="0 0 290 86" role="img" aria-label="${esc(label)}"><path d="M3 79 73 24l34 25 61-40 48 40 33-29 39 59z" fill="#9fbfc8"/><path d="m73 24-22 18 15-3 8-8 12 11 8-2zm95-15-31 29 19-6 13-14 18 19 13 3zM249 20l-16 17 12-4 5-6 12 12 5 1z" fill="#edf6f7"/><path d="M3 79 73 39l34 24 61-38 48 39 33-30 39 45z" fill="#668e9c"/><path d="M73 39 87 62l20 1 61-38-15 25 26 29H3zm176-5-17 37 56 8z" fill="#3d697b" opacity=".7"/>
    ${coordinates.length > 1 ? `<path d="${coordinates.map(({x,y},i)=>`${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')}" fill="none" stroke="#f4f8f5" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 5"/>` : ''}
    <g transform="translate(265 24)"><path d="M0 0v-21" stroke="#294c60" stroke-width="2"/><path d="M1-20h14l-5 5 5 5H1z" fill="#eb9557"/></g>
    ${coordinates.map(({point,i,x,y})=>{
      const complete = done.has(point.id ?? i);
      const active = i === current && !complete;
      const name = point.name || point.title || `Checkpoint ${i + 1}`;
      return `<g class="quest-minimap-marker ${complete?'is-complete':active?'is-current':'is-upcoming'}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><title>${esc(`${i+1}. ${name}: ${complete?'completed':active?'current':'upcoming'}`)}</title>${active?'<circle class="quest-minimap-halo" r="11.5"/>':''}<circle class="quest-minimap-disc" r="${points.length>8?6:8}"/>${complete?'<path class="quest-minimap-check" d="m-3.6 0 2.4 2.7 4.7-5.3"/>':active?'<circle class="quest-minimap-current-dot" r="2.2"/>':''}</g>`;
    }).join('')}
  </svg>`;
}
