import { OBSTACLES, SAMPLE_LESSON, cloneLesson, createBlankLesson, validateLesson } from './lessons.js?art=20261024';

let builderSequence = 0;

/** Mount a self-contained plain-text lesson editor. The caller owns saving and routing. */
export function mountBuilder(container, lesson, { onSave, onCancel, onPreview, onDuplicate, onRestore, checkpointId, focused = false, originalLesson, baselineLesson } = {}) {
  const normalized = validateLesson(lesson);
  if (!normalized.valid) throw new Error(`This lesson cannot be edited: ${normalized.errors.join(' ')}`);
  const draft = cloneLesson(normalized.lesson);
  const openingLesson = cloneLesson(normalized.lesson);
  const baselineResult = baselineLesson ? validateLesson(baselineLesson) : normalized;
  let baseline = JSON.stringify(baselineResult.valid ? baselineResult.lesson : normalized.lesson);
  const prefix = `builder-${++builderSequence}`;
  const choiceCache = new Map();
  let active = Math.max(0, draft.checkpoints.findIndex(checkpoint => checkpoint.id === checkpointId));
  let fieldSequence = 0;
  let root;
  let errorPanel;
  let tabButtons = [];

  function getDraft() { return cloneLesson(validateLesson(draft).lesson || draft); }
  function isDirty() { return JSON.stringify(getDraft()) !== baseline; }
  function updateDirty() {
    const status = root?.querySelector('.editor-save-status');
    if (status) status.textContent = isDirty() ? 'Unsaved changes' : 'No unsaved changes';
  }

  function element(tag, className = '', text = '') {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    return item;
  }

  function button(text, className, action) {
    const item = element('button', className, text);
    item.type = 'button';
    item.addEventListener('click', action);
    return item;
  }

  function textField(parent, owner, key, label, { rows = 0, maxLength = 4000, hint = '', required = false, onInput } = {}) {
    const wrapper = element('div', 'field');
    const id = `${prefix}-field-${++fieldSequence}`;
    const labelElement = element('label', '', label);
    labelElement.htmlFor = id;
    const control = document.createElement(rows ? 'textarea' : 'input');
    control.id = id;
    if (rows) control.rows = rows;
    else control.type = 'text';
    control.value = owner[key] ?? '';
    control.maxLength = maxLength;
    if (required) control.setAttribute('aria-required', 'true');
    control.addEventListener('input', () => {
      owner[key] = control.value;
      if (onInput) onInput(control.value);
      updateDirty();
    });
    wrapper.append(labelElement, control);
    if (hint) {
      const help = element('small', 'muted', hint);
      help.id = `${id}-hint`;
      control.setAttribute('aria-describedby', help.id);
      wrapper.append(help);
    }
    parent.append(wrapper);
    return control;
  }

  function selectField(parent, label, value, options, onChange, hint = '') {
    const wrapper = element('div', 'field');
    const id = `${prefix}-field-${++fieldSequence}`;
    const labelElement = element('label', '', label);
    labelElement.htmlFor = id;
    const select = document.createElement('select');
    select.id = id;
    for (const [optionValue, text] of options) {
      const option = document.createElement('option');
      option.value = optionValue;
      option.textContent = text;
      select.append(option);
    }
    select.value = String(value);
    select.addEventListener('change', () => {
      onChange(select.value);
      updateDirty();
      // Count and activity changes rebuild the form. Keep the keyboard user on
      // the corresponding control in the new form instead of dropping focus.
      if (!select.isConnected) document.getElementById(id)?.focus();
    });
    wrapper.append(labelElement, select);
    if (hint) {
      const help = element('small', 'muted', hint);
      help.id = `${id}-hint`;
      select.setAttribute('aria-describedby', help.id);
      wrapper.append(help);
    }
    parent.append(wrapper);
    return select;
  }

  function showErrors(errors) {
    errorPanel.replaceChildren();
    errorPanel.hidden = !errors.length;
    if (!errors.length) return;
    errorPanel.append(element('strong', '', 'Please check these fields:'));
    const list = element('ul');
    for (const message of errors) list.append(element('li', '', message));
    errorPanel.append(list);
    errorPanel.focus();
  }

  async function submit(preview) {
    const result = validateLesson(draft);
    if (!result.valid) { showErrors(result.errors); return; }
    if (preview) {
      const ready = validateLesson({ ...result.lesson, checkpoints: [result.lesson.checkpoints[active]] }, { ready: true });
      if (!ready.valid) { showErrors(ready.errors); return; }
    }
    showErrors([]);
    try {
      const handler = preview ? onPreview : onSave;
      if (handler) {
        const accepted = await handler(cloneLesson(result.lesson), active);
        if (!preview && accepted !== false) { baseline = JSON.stringify(result.lesson); updateDirty(); }
      }
    } catch (error) {
      showErrors([error?.message || 'The lesson could not be saved. Please try again or export a backup.']);
    }
  }

  function enableCoachingSchema() {
    draft.schemaVersion = Math.max(2, draft.schemaVersion);
    for (const checkpoint of draft.checkpoints) {
      checkpoint.initialResponse ??= '';
      checkpoint.initialFeedback ??= '';
      checkpoint.initialWrongTool ??= true;
      checkpoint.takeaway ??= '';
    }
  }

  function enableScenarioSchema() {
    enableCoachingSchema();
    draft.schemaVersion = 3;
  }

  async function duplicate() {
    const result = validateLesson(draft);
    if (!result.valid) { showErrors(result.errors); return; }
    try { await onDuplicate?.(cloneLesson(result.lesson)); }
    catch (error) { showErrors([error?.message || 'The expedition could not be duplicated.']); }
  }

  function restoreCurrent() {
    const current = draft.checkpoints[active];
    const sourceLesson = originalLesson?.checkpoints?.some(checkpoint => checkpoint.id === current.id) ? originalLesson : SAMPLE_LESSON.checkpoints.some(checkpoint => checkpoint.id === current.id) ? SAMPLE_LESSON : openingLesson;
    const original = sourceLesson.checkpoints.find(checkpoint => checkpoint.id === current.id);
    if (!original) return;
    draft.schemaVersion = Math.max(draft.schemaVersion, sourceLesson.schemaVersion);
    const restored = validateLesson({ ...draft, checkpoints: [{ ...cloneLesson(original), id: current.id }] });
    if (!restored.valid) { showErrors(restored.errors); return; }
    draft.checkpoints[active] = restored.lesson.checkpoints[0];
    choiceCache.delete(`${current.id}:choice`);
    choiceCache.delete(`${current.id}:coaching`);
    render(true);
    onRestore?.(getDraft(), active);
  }

  function renderOptions(parent, checkpoint) {
    const coaching = checkpoint.type === 'coaching';
    const group = element('fieldset', 'answer-editor');
    group.append(element('legend', '', coaching ? 'Learner coaching choices' : 'Answer choices'));
    group.append(element('p', 'muted', coaching ? 'Write two plausible responses. Mark one as stronger and explain the outcome of each choice.' : 'Add 2–4 responses. Mark one correct response and write feedback for each choice.'));
    checkpoint.options.forEach((option, index) => {
      const card = element('div', 'option-editor');
      const top = element('div', 'option-editor-heading');
      top.append(element('strong', '', `Response ${String.fromCharCode(65 + index)}`));
      const correctLabel = element('label', 'correct-answer-label');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = `${prefix}-correct-${checkpoint.id}`;
      radio.value = option.id;
      radio.checked = checkpoint.correctOptionId === option.id;
      radio.addEventListener('change', () => { checkpoint.correctOptionId = option.id; updateDirty(); });
      correctLabel.append(radio, document.createTextNode(coaching ? ' Stronger response (correct)' : ' Correct response'));
      const remove = button('Remove', 'btn btn-secondary btn-small', () => {
        checkpoint.options.splice(index, 1);
        if (checkpoint.correctOptionId === option.id) checkpoint.correctOptionId = null;
        render();
        root.querySelectorAll('.option-editor')[Math.min(index, checkpoint.options.length - 1)]?.querySelector('textarea')?.focus();
      });
      remove.disabled = checkpoint.options.length <= 2;
      remove.setAttribute('aria-label', `Remove response ${String.fromCharCode(65 + index)}`);
      top.append(correctLabel);
      if (!coaching) top.append(remove);
      card.append(top);
      textField(card, option, 'text', `Response ${String.fromCharCode(65 + index)} text`, { rows: 2, maxLength: 2000, required: true });
      textField(card, option, 'feedback', `Response ${String.fromCharCode(65 + index)} feedback`, { rows: 2, maxLength: 4000, hint: 'Shown when the facilitator reveals feedback for this choice.' });
      group.append(card);
    });
    if (!coaching) {
      const add = button('+ Add a response', 'btn btn-secondary', () => {
        const blank = createBlankLesson(1).checkpoints[0].options[0];
        checkpoint.options.push(blank);
        render();
        root.querySelectorAll('.option-editor')[checkpoint.options.length - 1]?.querySelector('textarea')?.focus();
      });
      add.disabled = checkpoint.options.length >= 4;
      group.append(add);
    }
    parent.append(group);
  }

  function render(focusCheckpoint = false) {
    fieldSequence = 0;
    root = element('section', `lesson-builder${focused ? ' scenario-focused' : ''}`);
    const heading = element('div', 'builder-heading');
    const headingText = element('div');
    headingText.append(element('p', 'eyebrow', 'INSTRUCTOR EDITOR'), element('h1', '', focused ? 'Edit Current Scenario' : draft.title ? 'Edit Expedition' : 'Create an Expedition'), element('p', 'muted', focused ? `Checkpoint ${active + 1} · ${draft.title || 'Untitled expedition'}` : 'Customize the wording, learner choices, and feedback for your training.'));
    const saveStatus = element('p', 'editor-save-status');
    saveStatus.setAttribute('role', 'status');
    headingText.append(saveStatus);
    const actions = element('div', 'builder-actions');
    actions.append(button('Cancel', 'btn btn-secondary', () => onCancel?.()), button('Preview Scenario', 'btn btn-secondary', () => submit(true)), button('Save Changes', 'btn btn-primary', () => submit(false)));
    heading.append(headingText, actions);
    root.append(heading);
    errorPanel = element('div', 'form-error');
    errorPanel.setAttribute('role', 'alert');
    errorPanel.tabIndex = -1;
    errorPanel.hidden = true;
    root.append(errorPanel);

    if (!focused) {
      const metadata = element('section', 'builder-metadata');
      metadata.append(element('h2', '', 'Expedition details'));
      const topFields = element('div', 'field-grid');
      textField(topFields, draft, 'title', 'Expedition title', { maxLength: 150, required: true });
      selectField(topFields, 'Number of checkpoints', draft.checkpoints.length, Array.from({ length: 12 }, (_, index) => [String(index + 1), String(index + 1)]), value => {
        const count = Number(value);
        if (count < draft.checkpoints.length) draft.checkpoints.length = count;
        else {
          enableScenarioSchema();
          const extra = createBlankLesson(count).checkpoints;
          draft.checkpoints.push(...extra.slice(draft.checkpoints.length));
        }
        active = Math.min(active, count - 1);
        render();
      }, 'Reducing the count removes checkpoints from the end of this draft.');
      metadata.append(topFields);
      textField(metadata, draft, 'description', 'Expedition description', { rows: 2, maxLength: 4000 });
      textField(metadata, draft, 'objective', 'Expedition learning objective', { rows: 2, maxLength: 4000, required: true });
      textField(metadata, draft, 'skillDefinition', 'Official skill definition (optional)', { rows: 2, maxLength: 6000 });
      const messages = element('details', 'editor-message-settings');
      messages.append(element('summary', '', 'Welcome and completion messages'));
      textField(messages, draft, 'welcomeMessage', 'Welcome message', { rows: 2, onInput: enableScenarioSchema });
      textField(messages, draft, 'welcomeGuidance', 'Welcome guidance', { rows: 2, onInput: enableScenarioSchema });
      textField(messages, draft, 'completionTitle', 'Completion title', { maxLength: 150, onInput: enableScenarioSchema });
      textField(messages, draft, 'completionMessage', 'Completion message', { rows: 3, maxLength: 6000, onInput: enableScenarioSchema });
      metadata.append(messages);
      root.append(metadata);
    }

    const layout = element('div', 'builder-layout');
    const sidebar = element('nav', 'editor-sidebar');
    sidebar.setAttribute('aria-label', 'Checkpoint editor navigation');
    sidebar.append(element('p', 'eyebrow', 'CHECKPOINTS'));
    tabButtons = draft.checkpoints.map((checkpoint, index) => {
      const tab = button(`${index + 1}. ${checkpoint.name || 'Untitled checkpoint'}`, 'checkpoint-tab', () => { active = index; render(true); });
      tab.setAttribute('aria-current', index === active ? 'step' : 'false');
      tab.setAttribute('aria-pressed', String(index === active));
      if (index === active) tab.classList.add('active');
      sidebar.append(tab);
      return tab;
    });
    sidebar.append(element('p', 'muted', 'Any question can use any obstacle. The learning response determines which tool Jellykid receives.'));
    const main = element('section', 'editor-main');
    const editorHeading = element('h2', '', `Checkpoint ${active + 1} of ${draft.checkpoints.length}`);
    editorHeading.tabIndex = -1;
    main.append(editorHeading);
    const checkpoint = draft.checkpoints[active];
    const restoreActions = element('div', 'scenario-editor-actions');
    restoreActions.append(button('Restore Original Scenario', 'btn btn-secondary btn-small', restoreCurrent));
    if (onDuplicate) restoreActions.append(button('Duplicate Expedition', 'btn btn-secondary btn-small', duplicate));
    main.append(restoreActions);
    const scenario = element('section', 'editor-section');
    scenario.append(element('h3', '', 'Scenario & Dialogue'));
    const checkpointFields = element('div', 'field-grid');
    textField(checkpointFields, checkpoint, 'name', 'Checkpoint title', { maxLength: 150, required: true, onInput: value => { if (tabButtons[active]) tabButtons[active].textContent = `${active + 1}. ${value || 'Untitled checkpoint'}`; } });
    selectField(checkpointFields, 'Obstacle environment', checkpoint.obstacle, Object.entries(OBSTACLES).map(([id, obstacle]) => [id, obstacle.name]), value => { checkpoint.obstacle = value; toolHint.textContent = `Successful response: ${OBSTACLES[value].tool}. Try-again response: ${OBSTACLES[value].wrongTool}.`; });
    scenario.append(checkpointFields);
    const toolHint = element('p', 'muted obstacle-editor-hint', `Successful response: ${OBSTACLES[checkpoint.obstacle].tool}. Try-again response: ${OBSTACLES[checkpoint.obstacle].wrongTool}.`);
    scenario.append(toolHint);
    textField(scenario, checkpoint, 'skill', 'Skill being practiced', { maxLength: 250, required: true });
    textField(scenario, checkpoint, 'learningObjective', 'Checkpoint learning objective', { rows: 2, onInput: enableScenarioSchema });
    textField(scenario, checkpoint, 'scenario', 'Scenario description', { rows: 3, maxLength: 6000 });
    textField(scenario, checkpoint, 'secondCharacterName', 'Member or second character name', { maxLength: 150, hint: 'For example: Member, Customer, or Colleague.' });
    textField(scenario, checkpoint, 'secondCharacterDialogue', "Member's statement", { rows: 3 });
    textField(scenario, checkpoint, 'additionalMemberDialogue', 'Additional member dialogue (optional)', { rows: 3, maxLength: 6000, onInput: enableScenarioSchema });
    textField(scenario, checkpoint, 'jellykidDialogue', "Jellykid's introductory dialogue (optional)", { rows: 2, hint: 'Use Initial response below for a deliberately incomplete attempt.' });
    const initial = element('fieldset', 'dialogue-editor');
    initial.append(element('legend', '', "Jellykid's initial response (optional)"));
    textField(initial, checkpoint, 'initialResponse', 'Initial response', { rows: 2, hint: 'Leave blank to skip the initial attempt. Also supported for open discussion.', onInput: enableCoachingSchema });
    textField(initial, checkpoint, 'initialFeedback', 'Initial response explanation', { rows: 2, onInput: enableCoachingSchema });
    const animationLabel = element('label', 'correct-answer-label');
    const animation = document.createElement('input');
    animation.type = 'checkbox';
    animation.checked = checkpoint.initialWrongTool !== false;
    animation.addEventListener('change', () => { enableCoachingSchema(); checkpoint.initialWrongTool = animation.checked; updateDirty(); });
    animationLabel.append(animation, document.createTextNode(' Play the wrong-tool animation with the initial response'));
    initial.append(animationLabel);
    scenario.append(initial);
    main.append(scenario);

    const interaction = element('section', 'editor-section');
    interaction.append(element('h3', '', 'Learner Choices'));
    selectField(interaction, 'Activity type', checkpoint.type, [['coaching', 'Two-choice coaching'], ['choice', 'Multiple choice (2–4 responses)'], ['discussion', 'Open discussion']], value => {
      if (checkpoint.type !== 'discussion') choiceCache.set(`${checkpoint.id}:${checkpoint.type}`, { options: cloneLesson(checkpoint.options), correctOptionId: checkpoint.correctOptionId });
      if (value === 'coaching') enableCoachingSchema();
      const previousOptions = checkpoint.options;
      const previousCorrect = checkpoint.correctOptionId;
      checkpoint.type = value;
      if (value === 'discussion') { checkpoint.options = []; checkpoint.correctOptionId = null; }
      else {
        const cached = choiceCache.get(`${checkpoint.id}:${value}`);
        checkpoint.options = cached?.options || (previousOptions.length ? cloneLesson(previousOptions) : createBlankLesson(1).checkpoints[0].options);
        if (value === 'coaching') checkpoint.options = checkpoint.options.slice(0, 2);
        const correct = cached ? cached.correctOptionId : previousCorrect;
        checkpoint.correctOptionId = checkpoint.options.some(option => option.id === correct) ? correct : null;
      }
      render();
    }, 'Legacy multiple-choice questions keep all their responses. Select two-choice coaching to use the new format.');
    textField(interaction, checkpoint, 'question', checkpoint.type === 'discussion' ? 'Discussion prompt' : 'Coaching question', { rows: 3, required: true, hint: 'Ask learners to apply the skill. The climbing equipment is the result of their response.' });
    if (checkpoint.type !== 'discussion') renderOptions(interaction, checkpoint);
    else {
      const discussion = element('div', 'discussion-editor');
      discussion.append(element('p', 'muted', 'Learners respond verbally. The facilitator can reveal the model answer and manually complete this checkpoint.'));
      interaction.append(discussion);
    }
    textField(interaction, checkpoint, 'discussionQuestion', 'Optional discussion question', { rows: 3, onInput: enableScenarioSchema });
    textField(interaction, checkpoint, 'modelAnswer', 'Model answer (optional)', { rows: 4, maxLength: 6000, hint: 'Use for the discussion or a follow-up teaching example.', onInput: enableScenarioSchema });
    main.append(interaction);

    const feedback = element('section', 'editor-section');
    feedback.append(element('h3', '', 'Feedback & Takeaway'));
    textField(feedback, checkpoint, 'correctExplanation', 'Correct response explanation', { rows: 3, maxLength: 6000, onInput: enableScenarioSchema });
    textField(feedback, checkpoint, 'takeaway', 'Learning takeaway (optional)', { rows: 2, hint: 'One concise message shown after the obstacle is completed.', onInput: enableCoachingSchema });
    textField(feedback, checkpoint, 'successMessage', 'Success message', { rows: 2, hint: 'The heading shown after a successful response.', onInput: enableScenarioSchema });
    textField(feedback, checkpoint, 'transitionMessage', 'Checkpoint transition message (optional)', { rows: 2, hint: 'Short guidance for moving to the next checkpoint.', onInput: enableScenarioSchema });
    main.append(feedback);
    const notes = element('section', 'editor-section');
    notes.append(element('h3', '', 'Facilitator Notes'));
    textField(notes, checkpoint, 'facilitatorNotes', 'Facilitator notes', { rows: 4, maxLength: 8000, hint: 'Private discussion cues preserved in the lesson file. Hidden from audience-facing gameplay.' });
    main.append(notes);
    const navigation = element('div', 'builder-actions checkpoint-navigation');
    const previous = button('← Previous checkpoint', 'btn btn-secondary', () => { active -= 1; render(true); });
    previous.disabled = active === 0;
    const next = button('Next checkpoint →', 'btn btn-secondary', () => { active += 1; render(true); });
    next.disabled = active === draft.checkpoints.length - 1;
    navigation.append(previous, next);
    if (!focused) main.append(navigation);
    if (!focused) layout.append(sidebar);
    layout.append(main);
    root.append(layout);
    const footer = element('footer', 'builder-footer');
    footer.append(element('p', 'muted', 'Save Changes keeps the complete expedition in this browser. Preview Scenario opens this checkpoint in the real game. Export JSON from the library to keep a portable backup.'));
    const footerActions = element('div', 'builder-actions');
    footerActions.append(button('Cancel', 'btn btn-secondary', () => onCancel?.()), button('Preview Scenario', 'btn btn-secondary', () => submit(true)), button('Save Changes', 'btn btn-primary', () => submit(false)));
    footer.append(footerActions);
    root.append(footer);
    container.replaceChildren(root);
    updateDirty();
    if (focusCheckpoint) editorHeading.focus();
  }

  render();
  return {
    isDirty,
    getDraft,
    destroy() { if (root?.parentNode === container) root.remove(); },
  };
}
