import { OBSTACLES, SAMPLE_LESSON, createBlankLesson, cloneLesson, validateLesson, loadLessons, saveLessons, exportLesson, parseLessonFile } from './lessons.js?art=20261024';
import { mountBuilder } from './builder.js?art=20261024';
import { mountMountain } from './mountain.js?art=20261024';
import { mountPresentation } from './presentation.js?art=20261024';

const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const fileInput = document.querySelector('#import-file');
const stored = loadLessons();
let lessons = stored.lessons;
let mode = 'library';
let presentation = null;
let mountain = null;
let builder = null;
let previewContext = null;
let editorSession = null;
let toastTimer;
let warningShown = false;

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const freshLessonId = () => createBlankLesson(1).id;
const paths = {
  mountain: '<path d="m3 20 7-12 4 6 3-4 5 10Z"/><path d="m8 11 2 2 2-2M16 12l1 2 2-1"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pack: '<rect x="6" y="6" width="12" height="15" rx="4"/><path d="M9 6V4a3 3 0 0 1 6 0v2M9 13h6M4 10v7m16-7v7M8 17h8"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  flag: '<path d="M5 21V3m0 0c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  import: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  export: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v5h16v-5"/>',
  edit: '<path d="m15 4 5 5M4 20l5-1L21 7a3 3 0 0 0-4-4L5 15Z"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  restart: '<path d="M3 10a9 9 0 1 1 1 8M3 3v7h7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5Z"/>',
  play: '<path d="m8 4 13 8-13 8Z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  talk: '<path d="M21 11a8 8 0 0 1-8 8H6l-4 3 1-7a8 8 0 1 1 18-4Z"/><path d="M7 10h10M7 14h6"/>',
  leaf: '<path d="M20 3C4 1 1 10 7 17c7 6 16-1 13-14ZM5 21 16 9"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.mountain}</svg>`;
const btn = (label, action, className = 'btn-secondary', glyph = '', attrs = '') => `<button class="btn ${className}" data-action="${action}" ${attrs}>${glyph ? icon(glyph) : ''}${label}</button>`;

function notify(message) {
  const notice = document.querySelector('#notice');
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { notice.hidden = true; }, 6500);
}

function brand() {
  return `<a class="brand" href="../../#training-development" aria-label="Return to Work Concepts"><span class="brand-mark">${icon('mountain')}</span><span class="work-return">← Work Concepts</span></a>`;
}

function header() {
  return `<header class="topbar">${brand()}<span class="header-divider"></span><span class="product-name">SUMMIT QUEST</span><nav class="top-actions" aria-label="Expedition controls">${btn('How to play', 'help', 'btn-ghost', 'info')}${mode === 'library' ? btn('Create an Expedition', 'create', 'btn-primary', 'plus') : btn('Lesson Library', 'library', 'btn-outline', 'back')}</nav></header>`;
}

function cleanup() {
  presentation?.destroy();
  presentation = null;
  mountain?.destroy();
  mountain = null;
  builder?.destroy?.();
  builder = null;
}

function showLibrary() {
  cleanup();
  previewContext = null;
  editorSession = null;
  mode = 'library';
  document.body.classList.remove('quick-mode');
  document.title = "Jellykid's Summit Quest · Lesson Library";
  app.innerHTML = `${header()}<main id="main" class="library-main">
    <section class="library-hero" aria-labelledby="quest-title">
      <div class="hero-copy"><div class="eyebrow"><span class="tiny-line"></span> AN ADVENTURE IN LEARNING</div><h1 id="quest-title">Jellykid’s<br><em>Summit Quest.</em></h1><p class="tagline">Every challenge is a chance to climb higher!</p><p class="hero-description">A mountain to climb. A friend to coach.<br>Turn your next training session into an expedition.</p><div class="hero-buttons">${btn('Explore the sample', 'sample', 'btn-primary btn-large', 'arrow')}${btn('Build your own', 'create', 'btn-text', 'plus')}</div><div class="hero-facts"><span>${icon('talk')} Facilitator led</span><span>${icon('compass')} Any training topic</span><span>${icon('leaf')} Room to try again</span></div></div>
      <div class="hero-mountain"><div class="hero-scene" id="library-mountain"></div><span class="adventure-stamp">A LITTLE COURAGE.<br><strong>A little higher.</strong><span>EST. AT BASECAMP</span></span></div>
    </section>
    <section class="lesson-library" aria-labelledby="library-title"><div class="section-heading"><div><span class="eyebrow">YOUR BASECAMP</span><h2 id="library-title">Choose your expedition</h2></div>${btn('Import lesson', 'import', 'btn-outline', 'import')}</div>
    <div class="lesson-grid">${lessonCard(SAMPLE_LESSON, true)}${lessons.map(lesson => lessonCard(lesson, false)).join('')}<button class="new-lesson-card" data-action="create"><span class="create-circle">${icon('plus')}</span><h3>A new path starts here</h3><p>Build a blank expedition around<br>what your learners need to practice.</p><span class="create-link">Create an Expedition ${icon('arrow')}</span></button></div>
    <p class="storage-note">${icon('info')} Lessons are saved only in this browser. Clearing browser storage can erase them. Export a JSON backup to keep your work.</p></section>
    <footer class="quest-footer"><div class="work-creator"><a href="https://jellykidgames.com/" target="_blank" rel="noopener" aria-label="Jellykidgames (opens in a new tab)"><img src="../../assets/jellykidgames-logo.png" alt="" width="32" height="32"></a><span>Created by Jellykidgames<br>Nathan Hatfield</span></div><span>JELLYKID GAMES ${icon('mountain')}</span></footer>
  </main>`;
  mountain = mountMountain(document.querySelector('#library-mountain'), { checkpoints: SAMPLE_LESSON.checkpoints, currentIndex: 0, completedIds: [], quick: true });
  if (stored.warning && !warningShown) { notify(stored.warning); warningShown = true; }
}

function lessonCard(lesson, sample) {
  const title = lesson.title || 'Untitled Expedition';
  return `<article class="lesson-card" data-lesson-id="${esc(lesson.id)}"><div class="lesson-card-top"><span class="lesson-art">${icon(sample ? 'compass' : 'flag')}</span><span class="pill ${sample ? 'pill-sample' : ''}">${sample ? 'EDITABLE SAMPLE' : 'YOUR EXPEDITION'}</span></div><h3>${esc(title)}</h3><p>${esc(lesson.description || 'Your next training adventure is taking shape.')}</p><div class="lesson-meta">${icon('flag')} ${lesson.checkpoints.length} checkpoints <span>·</span> ${lesson.checkpoints.some(c => c.type === 'discussion') ? 'Questions + discussion' : 'Training challenges'}</div><div class="card-actions">${btn('Launch expedition', `launch:${lesson.id}`, 'btn-primary', 'arrow')}${btn('Edit Expedition', `edit:${lesson.id}`, 'btn-ghost', 'edit')}
    <details class="lesson-menu"><summary aria-label="More actions for ${esc(title)}">•••</summary><div>${btn('Preview',`preview:${lesson.id}`,'btn-ghost','play')}${btn('Duplicate',`duplicate:${lesson.id}`,'btn-ghost','copy')}${btn('Rename',`rename:${lesson.id}`,'btn-ghost','edit')}${btn('Export JSON',`export:${lesson.id}`,'btn-ghost','export')}${!sample ? btn('Delete',`delete:${lesson.id}`,'btn-ghost danger','close') : ''}</div></details></div></article>`;
}

function findLesson(id) { return id === SAMPLE_LESSON.id ? SAMPLE_LESSON : lessons.find(lesson => lesson.id === id); }
function persist(next) {
  const result = saveLessons(next);
  if (!result.ok) { notify(result.error || 'Browser storage is unavailable. Export your lesson to keep it.'); return false; }
  lessons = next;
  return true;
}

function editLesson(lesson, options = {}) {
  cleanup();
  mode = 'builder';
  document.body.classList.remove('quick-mode');
  const session = options.session || { baseline: structuredClone(lesson), checkpointId: options.checkpointId, focused: !!options.focused, resume: options.resume || null };
  editorSession = session;
  document.title = `${session.focused ? 'Edit Current Scenario' : 'Expedition Editor'} · Summit Quest`;
  app.innerHTML = `${header()}<main id="main" class="builder-page"><div id="builder"></div></main>`;
  builder = mountBuilder(document.querySelector('#builder'), lesson, {
    checkpointId: session.checkpointId,
    focused: session.focused,
    baselineLesson: session.baseline,
    originalLesson: SAMPLE_LESSON.checkpoints.some(cp => lesson.checkpoints.some(item => item.id === cp.id)) ? SAMPLE_LESSON : session.baseline,
    onSave(draft) {
      const checked = validateLesson(draft, {ready:!!session.resume});
      if (!checked.valid) { notify(checked.errors.join(' ')); return false; }
      const normalized = checked.lesson;
      if (normalized.id === SAMPLE_LESSON.id) { normalized.id = freshLessonId(); }
      const index = lessons.findIndex(item => item.id === normalized.id);
      const next = [...lessons];
      if (index >= 0) next[index] = normalized; else next.push(normalized);
      if (persist(next)) {
        if (session.resume) launch(normalized, false, null, { snapshot: session.resume.snapshot, resetCheckpointId: session.checkpointId });
        else showLibrary();
        notify(session.resume ? 'Scenario saved. This checkpoint is ready to try again.' : 'Expedition saved in the lesson library.');
        return true;
      }
      offerExport(normalized);
      return false;
    },
    onCancel() { leaveEditor(); },
    onPreview(draft,index) { previewContext = { draft: structuredClone(draft), session, checkpointId: draft.checkpoints[index].id }; launch(draft, true, index); },
    onDuplicate(draft) {
      const copy = cloneLesson(draft);
      copy.id = freshLessonId();
      copy.title = `${draft.title || 'Untitled Expedition'} (copy)`.slice(0,150);
      if (persist([...lessons,copy])) { editLesson(copy, { session: {...session, baseline: structuredClone(copy)} }); notify('Independent expedition copy saved.'); }
    }
  });
}

function leaveEditor() {
  const session = editorSession;
  const leave = () => session?.resume ? launch(session.resume.lesson, false, null, {snapshot:session.resume.snapshot}) : showLibrary();
  if (builder?.isDirty()) confirmDialog('Leave the lesson editor?', 'Any edits since your last save will be lost.', 'Discard changes', leave);
  else leave();
}

function offerExport(lesson) {
  openDialog('Keep a copy of your lesson', '<p>Browser storage could not save this lesson. Download a JSON copy so your edits are not lost.</p>', `${btn('Export lesson', 'fallback-export', 'btn-primary','export')}${btn('Keep editing','close-modal','btn-secondary')}`);
  modal.querySelector('[data-action="fallback-export"]').onclick = () => { exportLesson(lesson); modal.close(); };
}

function showExport(lesson) {
  const checked = validateLesson(lesson);
  if (!checked.valid) { notify(checked.errors.join(' ')); return; }
  openDialog('Export your expedition', `<p>Download “${esc(lesson.title || 'Untitled Expedition')}” as a portable JSON lesson. Keep this backup somewhere safe.</p><details class="backup-details"><summary>Backup text, if your browser blocks downloads</summary><p>Copy the text into a file ending in .json, then use Import lesson to reopen it.</p><label class="field">Lesson JSON<textarea class="backup-json" readonly rows="8">${esc(JSON.stringify(checked.lesson,null,2))}</textarea></label></details>`, `${btn('Close','close-modal','btn-outline')}${btn('Download JSON','download-lesson','btn-primary','export')}`);
  modal.querySelector('[data-action="download-lesson"]').onclick = () => { exportLesson(checked.lesson); notify('Download requested. Your JSON backup is also available as text.'); };
}

function showImport() {
  openDialog('Import an expedition', '<p>Choose a Summit Quest JSON lesson file.</p><button class="btn btn-primary" data-action="choose-import-file">Choose JSON file</button><details class="backup-details"><summary>Import pasted backup text</summary><label class="field">Lesson JSON backup<textarea id="import-backup-text" rows="8" spellcheck="false"></textarea></label><button class="btn btn-secondary" data-action="import-backup">Import backup text</button><p id="import-backup-error" role="alert"></p></details>', btn('Cancel','close-modal','btn-outline'));
  modal.querySelector('[data-action="choose-import-file"]').onclick = () => fileInput.click();
  modal.querySelector('[data-action="import-backup"]').onclick = async () => {
    const input = modal.querySelector('#import-backup-text');
    const errorNode = modal.querySelector('#import-backup-error');
    const submit = modal.querySelector('[data-action="import-backup"]');
    submit.disabled = true;
    try {
      const imported = await parseLessonFile(new Blob([input.value],{type:'application/json'}));
      if(!input.isConnected || !modal.open)return;
      imported.id = freshLessonId();
      if(persist([...lessons,imported])) { modal.close(); showLibrary(); notify(`Imported “${imported.title || 'Untitled Expedition'}”.`); }
    } catch(error) { if(errorNode.isConnected&&modal.open)errorNode.textContent = error.message; }
    finally { if(submit.isConnected)submit.disabled = false; }
  };
}

function launch(lesson, isPreview = false, reviewIndex = null, { snapshot = null, resetCheckpointId = null } = {}) {
  const checked = validateLesson(lesson, { ready: !isPreview });
  if (!checked.valid) { openDialog('This expedition needs a little preparation', `<p>Complete these fields before launching:</p><ul>${checked.errors.map(error => `<li>${esc(error)}</li>`).join('')}</ul>`, btn('Back', 'close-modal', 'btn-primary')); return; }
  if (isPreview) {
    const checkpoint = checked.lesson.checkpoints[reviewIndex ?? 0];
    const current = validateLesson({...checked.lesson,checkpoints:[checkpoint]}, {ready:true});
    if (!current.valid) { openDialog('This scenario needs a little preparation', `<ul>${current.errors.map(error=>`<li>${esc(error)}</li>`).join('')}</ul>`, btn('Back','close-modal','btn-primary')); return; }
  } else previewContext = null;
  cleanup();
  mode = 'game';
  document.body.classList.remove('quick-mode');
  document.title = `${checked.lesson.title} · Summit Quest`;
  presentation = mountPresentation(app, checked.lesson, {
    preview: isPreview,
    reviewIndex,
    snapshot,
    resetCheckpointId,
    onConfirm: confirmDialog,
    onEdit(snapshot,index) {
      editLesson(checked.lesson, {focused:true,checkpointId:checked.lesson.checkpoints[index].id,resume:{lesson:checked.lesson,snapshot}});
    },
    onExit() {
      if (previewContext) { const context = previewContext; previewContext = null; context.session.checkpointId = context.checkpointId; editLesson(context.draft, {session:context.session}); }
      else showLibrary();
    }
  });
}

function openDialog(title, body, actions = btn('Got it','close-modal','btn-primary')) {
  modal.innerHTML = `<div class="modal-heading"><h2 id="modal-title">${esc(title)}</h2>${btn('','close-modal','btn-ghost','close','aria-label="Close dialog"')}</div><div class="modal-body">${body}</div><div class="modal-actions">${actions}</div>`;
  if (!modal.open) modal.showModal();
}

function confirmDialog(title, message, label, callback) {
  openDialog(title,`<p>${esc(message)}</p>`,`${btn('Cancel','close-modal','btn-outline')}${btn(esc(label),'confirm-modal','btn-primary')}`);
  modal.querySelector('[data-action="confirm-modal"]').onclick = () => { modal.close(); callback(); };
}

function rename(lesson) {
  openDialog('Rename expedition',`<label class="field">Lesson title<input id="rename-input" maxlength="150" value="${esc(lesson.title)}" required></label><p class="muted">${lesson.id === SAMPLE_LESSON.id ? 'Renaming the sample creates your own editable copy.' : ''}</p>`,`${btn('Cancel','close-modal','btn-outline')}${btn('Save name','save-name','btn-primary')}`);
  modal.querySelector('[data-action="save-name"]').onclick = () => {
    const input = modal.querySelector('input');
    if (!input.value.trim()) { notify('Enter a lesson title.'); input.focus(); return; }
    let copy = structuredClone(lesson);
    if (copy.id === SAMPLE_LESSON.id) copy.id = freshLessonId();
    copy.title = input.value.trim();
    const next = lessons.filter(item => item.id !== copy.id).concat(copy);
    if (persist(next)) { modal.close(); showLibrary(); notify('Expedition renamed.'); }
  };
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const [action,id] = button.dataset.action.split(':');
  const lesson = id ? findLesson(id) : null;
  switch (action) {
    case 'create': editLesson(createBlankLesson()); break;
    case 'sample': launch(SAMPLE_LESSON); break;
    case 'ravine-preview': launch(SAMPLE_LESSON, false, 1); break;
    case 'launch': if (lesson) launch(lesson); break;
    case 'preview': if (lesson) launch(lesson); break;
    case 'edit': if (lesson) editLesson(lesson); break;
    case 'library': if (mode === 'builder') leaveEditor(); else showLibrary(); break;
    case 'duplicate': if (lesson) { const duplicate = cloneLesson(lesson); duplicate.id = freshLessonId(); duplicate.title = `${lesson.title || 'Untitled Expedition'} (copy)`.slice(0,150); if (persist([...lessons, duplicate])) { showLibrary(); notify('Expedition duplicated. Edit the copy to make it yours.'); } } break;
    case 'rename': if (lesson) rename(lesson); break;
    case 'delete': if (lesson) confirmDialog('Delete this expedition?', `“${lesson.title || 'Untitled Expedition'}” will be removed from this browser. Export it first if you want a backup.`, 'Delete expedition', () => { if (persist(lessons.filter(item => item.id !== id))) showLibrary(); }); break;
    case 'export': if (lesson) showExport(lesson); break;
    case 'import': showImport(); break;
    case 'help': openDialog('Good climbs start with a conversation',`<ol class="help-list"><li><strong>Pick your expedition.</strong> Launch the editable Resolving Objections sample, or create a blank lesson for any topic.</li><li><strong>Share this screen.</strong> Read the scenario together. Learners answer aloud and the facilitator selects a response.</li><li><strong>Reveal when you’re ready.</strong> A response gives Jellykid a tool. Discuss the outcome, retry, or continue.</li><li><strong>Make room for discussion.</strong> Open questions have an optional model answer. You decide when to complete the checkpoint.</li></ol><p>No timers, scores, lives, or participant devices. Quick Presentation keeps the essentials large and the animations short.</p><p class="storage-note">Export a backup of your lessons. Browser storage can be cleared.</p>`); break;
    case 'close-modal': modal.close(); break;
  }
});

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  const importControl = modal.querySelector('[data-action="choose-import-file"]');
  try {
    const imported = await parseLessonFile(file);
    if(importControl && (!importControl.isConnected || !modal.open))return;
    imported.id = freshLessonId();
    if (persist([...lessons,imported])) { modal.close(); showLibrary(); notify(`Imported “${imported.title || 'Untitled Expedition'}”.`); }
  } catch (error) { if(!importControl || (importControl.isConnected&&modal.open))openDialog('This lesson could not be imported',`<p>${esc(error.message)}</p><p>Choose a Summit Quest JSON lesson exported from this application.</p>`); }
  finally { fileInput.value = ''; }
});

window.addEventListener('beforeunload', event => {
  const dirty = mode === 'builder' ? builder?.isDirty() : previewContext && JSON.stringify(previewContext.draft) !== JSON.stringify(validateLesson(previewContext.session.baseline).lesson);
  if (dirty) { event.preventDefault(); event.returnValue = ''; }
});
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
showLibrary();
const params = new URLSearchParams(location.search);
if (params.get('lesson') === 'sample') {
  const checkpoint = Number(params.get('checkpoint'));
  launch(SAMPLE_LESSON, false, params.get('review') === 'ravine' ? 1 : checkpoint >= 1 && checkpoint <= SAMPLE_LESSON.checkpoints.length ? checkpoint - 1 : null);
}
