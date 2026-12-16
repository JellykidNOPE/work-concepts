export const $ = (s) => document.querySelector(s)
export const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const money = (n) =>
  n == null ? '—' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
export const link = (url, title = 'Official source') =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`
export const button = (path, label, primary = false) =>
  `<a class="btn ${primary ? 'primary' : ''}" href="#${path}">${label}</a>`
export const field = (name, label, value, min = 0, max = 100000000, step = 0.01) =>
  `<label>${label}<input required name="${name}" type="number" step="${step}" min="${min}" max="${max}" value="${value}"></label>`
export const select = (id, label, values, value) =>
  `<label>${label}<select id="${id}" name="${id}">${values.map((v) => `<option ${v == value ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`
export const stats = (entries, cls = 'stats') =>
  `<dl class="${cls}">${Object.entries(entries)
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v ?? 'Not yet verified.'}</dd></div>`)
    .join('')}</dl>`
export const bar = (ratio, color = '') =>
  `<div class="bar"><i style="width:${100 * Math.min(1, Math.max(0, ratio))}%;background-color:${color}"></i></div>`
export const fold = (name, body) => `<details><summary>${name}</summary>${body}</details>`
export const saved = (key, value) => {
  try {
    if (value === undefined) return localStorage.getItem('bu:' + key)
    localStorage.setItem('bu:' + key, value)
  } catch {}
}
const paths = {
  compass: 'M12 2a10 10 0 1 0 .01 0M17 7l-3 7-7 3 3-7zM10 10l4 4',
  bank: 'M2 9l10-6 10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  car: 'M3 11l3-6h12l3 6v8H3zM3 11h18M6 15h2m8 0h2M5 19v2m14-2v2',
  home: 'M2 11l10-9 10 9m-17-2v12h5v-7h4v7h5V9',
  card: 'M2 5h20v14H2zM2 10h20M6 15h4',
  chart: 'M3 20h18M5 16v-4m6 4V9m6 7V6M3 8l8-5h5',
  trail: 'M1 20L9 7l5 8 3-4 6 9zM9 7V1l6 2-6 2',
  swap: 'M3 8h18l-5-5M21 16H3l5 5',
}
export function tile(path, label, desc = '', icon = 'trail', active = false) {
  return `<a href="#${path}" class="tile ${active ? 'active' : ''}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[icon]}"/></svg><b>${label}</b>${desc ? `<span>${desc}</span>` : ''}<i aria-hidden="true">→</i></a>`
}
export const grid = (items) => '<div class="grid">' + items.join('') + '</div>'
export const title = (s) => '<h1>' + s + '</h1>'
