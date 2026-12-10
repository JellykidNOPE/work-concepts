import { OBSTACLES } from './lessons.js?art=20261024';
import { createExpedition, resumeExpedition, reduceExpedition, getCurrent, getRecord, inventory } from './expedition.js?art=20261024';
import { mountScene } from './scene.js?art=20261024';
import { renderMinimap } from './minimap.js?art=20261024';

const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const symbols = {
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back:'<path d="m14 6-6 6 6 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  question:'<path d="M8 8a4 4 0 1 1 6 3c-2 1-2 2-2 3m0 3v1"/>',
  restart:'<path d="M3 10a9 9 0 1 1 1 8M3 3v7h7"/>',
  play:'<path d="m8 4 12 8-12 8Z"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  flag:'<path d="M5 21V3m0 0c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  mountain:'<path d="m2 20 8-14 5 8 3-4 5 10ZM8 10l2 2 2-2"/>',
  pack:'<rect x="6" y="6" width="12" height="15" rx="4"/><path d="M9 6V4a3 3 0 0 1 6 0v2M9 14h6"/>',
  talk:'<path d="M21 11a8 8 0 0 1-8 8H6l-4 3 1-7a8 8 0 1 1 18-4Z"/><path d="M7 10h10M7 14h6"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name] || symbols.arrow}</svg>`;
const actionButton = (label,action,{primary=false,iconName='',disabled=false,className=''}={}) => `<button class="quest-button ${primary?'quest-primary':'quest-secondary'} ${className}" data-quest-action="${action}" ${disabled?'disabled':''}>${iconName?icon(iconName):''}<span>${label}</span>${primary?icon('arrow'):''}</button>`;

/** Audience-facing presentation. The lesson library and editor own persistence. */
export function mountPresentation(container,lesson,{onExit,onEdit,onConfirm,preview=false,reviewIndex=null,snapshot=null,resetCheckpointId=null}={}) {
  let state = snapshot ? resumeExpedition(lesson,snapshot,{resetCheckpointId}) : createExpedition(lesson);
  let scene;
  let sceneCheckpoint;
  let busy = false;
  let quick = false;
  let lastAnimation = null;
  let animationToken = 0;
  let watchdog;
  let disposed = false;

  if (!snapshot && Number.isInteger(reviewIndex) && reviewIndex >= 0 && reviewIndex < lesson.checkpoints.length) {
    state.started = true;
    state.index = reviewIndex;
    // This explicit review entry is ephemeral; normal launches always start at basecamp.
    for (const checkpoint of lesson.checkpoints.slice(0,reviewIndex)) {
      state.records[checkpoint.id] = {...state.records[checkpoint.id],choiceId:checkpoint.correctOptionId||null,revealed:checkpoint.type!=='discussion',completed:true,stage:'success'};
    }
  }

  container.innerHTML = `<main id="main" class="quest-presentation"><header class="adventure-header"><div class="adventure-title"><span class="adventure-brand" aria-hidden="true">${icon('mountain')}</span><div><span class="adventure-kicker">${preview?'SCENARIO PREVIEW · ':''}JELLYKID’S SUMMIT QUEST</span><h1>${escapeText(lesson.title)}</h1><p id="checkpoint-context"></p></div></div><div id="journey-minimap"></div></header><div class="adventure-layout"><section class="active-obstacle" aria-label="Current mountain obstacle"><div id="active-scene"></div><div class="scene-playback" id="scene-playback"></div></section><section class="coaching-panel" aria-label="Learner coaching"><div id="coaching-content" class="coaching-content"></div><div id="coaching-action" class="coaching-action"></div></section></div><footer class="presentation-footer"><nav class="quiet-controls" aria-label="Presentation controls" id="facilitator-controls"></nav><details class="presentation-options"><summary>Instructor controls</summary><div><label><input id="short-animations" type="checkbox"> Quick Presentation</label>${!preview&&onEdit?'<button data-quest-action="edit-scenario">Edit Current Scenario</button>':''}<button data-quest-action="restart-expedition">Restart Expedition</button></div></details></footer></main>`;
  const root = container.querySelector('.quest-presentation');
  const content = container.querySelector('#coaching-content');
  const primary = container.querySelector('#coaching-action');
  const sceneHost = container.querySelector('#active-scene');

  function correct(record=getRecord(state),checkpoint=getCurrent(state)) { return record.choiceId === checkpoint.correctOptionId; }
  function reaction(record=getRecord(state)) {
    if (record.completed) return 'confident';
    return record.initialViewed || record.hadWrongAttempt ? 'confused' : 'ready';
  }
  function member(checkpoint,compact=false) {
    if (!checkpoint.secondCharacterDialogue) return `${checkpoint.scenario?`<p class="checkpoint-scenario">${escapeText(checkpoint.scenario)}</p>`:''}${!compact&&checkpoint.additionalMemberDialogue?`<p class="additional-dialogue">${escapeText(checkpoint.additionalMemberDialogue)}</p>`:''}`;
    return `<section class="member-statement ${compact?'member-compact':''}" aria-label="${escapeText(checkpoint.secondCharacterName||'Member')} statement"><div class="member-caption"><span class="member-avatar" aria-hidden="true">${escapeText((checkpoint.secondCharacterName||'Member').slice(0,1))}</span><span>${escapeText(checkpoint.secondCharacterName||'Member')} says</span></div><blockquote>“${escapeText(checkpoint.secondCharacterDialogue)}”</blockquote>${!compact&&checkpoint.additionalMemberDialogue?`<p class="additional-dialogue">${escapeText(checkpoint.additionalMemberDialogue)}</p>`:''}</section>`;
  }
  function chosenFeedback(checkpoint,record) {
    return checkpoint.options.find(option=>option.id===record.choiceId)?.feedback || '';
  }
  function syncScene() {
    const checkpoint = getCurrent(state);
    const record = getRecord(state);
    const settings = {obstacle:checkpoint.obstacle,reaction:reaction(record),completed:record.completed,quick};
    if (sceneCheckpoint !== checkpoint.id) {
      scene?.destroy();
      sceneCheckpoint = checkpoint.id;
      scene = mountScene(sceneHost,settings);
    } else if (!busy) {
      scene.update(settings);
    }
  }

  function render({focusChoice=null,focusHeading=false}={}) {
    if (disposed) return;
    const checkpoint = getCurrent(state);
    const record = getRecord(state);
    if(sceneCheckpoint!==checkpoint.id) {
      lastAnimation=record.completed?{success:true,initial:false}:record.revealed?{success:correct(record,checkpoint),initial:false}:record.hadWrongAttempt?{success:false,initial:false}:record.initialViewed&&checkpoint.initialWrongTool!==false?{success:false,initial:true}:null;
    }
    const priorAction = document.activeElement?.closest?.('[data-quest-action]')?.dataset.questAction;
    const priorInPresentation = root.contains(document.activeElement);
    root.dataset.stage = state.finished?'finished':!state.started?'basecamp':record.stage;
    root.dataset.obstacle = checkpoint.obstacle;
    root.classList.toggle('presentation-quick',quick);
    container.querySelector('#checkpoint-context').textContent = state.finished?'Expedition complete':`Checkpoint ${state.index+1} of ${lesson.checkpoints.length} · ${checkpoint.name}`;
    container.querySelector('#journey-minimap').innerHTML = renderMinimap({checkpoints:lesson.checkpoints,currentIndex:state.index,completedIds:Object.entries(state.records).filter(([,record])=>record.completed).map(([id])=>id)});
    let body='';
    let mainAction='';
    if (!state.started) {
      body=`<span class="stage-eyebrow">WELCOME TO BASECAMP</span><h2 class="coach-heading">${escapeText(lesson.welcomeMessage||lesson.title)}</h2><p class="presentation-description">${escapeText(lesson.description)}</p><div class="learning-goal"><span>YOUR LEARNING OBJECTIVE</span><p>${escapeText(lesson.objective)}</p></div>${lesson.welcomeGuidance?`<p class="basecamp-note">${escapeText(lesson.welcomeGuidance)}</p>`:''}${lesson.skillDefinition?`<details class="official-definition"><summary>Official skill definition</summary><p>${escapeText(lesson.skillDefinition)}</p></details>`:''}`;
      mainAction=actionButton('Start Expedition','start',{primary:true});
    } else if (state.finished) {
      body=`<span class="result-symbol success-symbol">${icon('flag')}</span><span class="stage-eyebrow">EXPEDITION COMPLETE</span><h2 class="coach-heading">${escapeText(lesson.completionTitle||lesson.title)}</h2>${lesson.completionMessage?`<p class="result-explanation">${escapeText(lesson.completionMessage)}</p>`:''}<ul class="practiced-skills">${lesson.checkpoints.map(item=>`<li>${icon('check')}${escapeText(item.skill)}</li>`).join('')}</ul><div class="expedition-tools">${inventory(state).map(id=>`<span>${icon('pack')}${escapeText(OBSTACLES[id].tool)}</span>`).join('')}</div>`;
      mainAction=actionButton('Replay Expedition','replay-expedition',{primary:true});
    } else if (record.stage==='introduction') {
      body=`<span class="stage-eyebrow">${escapeText(checkpoint.skill)}</span>${member(checkpoint)}${checkpoint.secondCharacterDialogue&&checkpoint.scenario?`<p class="checkpoint-scenario">${escapeText(checkpoint.scenario)}</p>`:''}${checkpoint.jellykidDialogue?`<blockquote class="legacy-jelly-dialogue"><span>Jellykid says</span>“${escapeText(checkpoint.jellykidDialogue)}”</blockquote>`:''}<div class="learning-challenge"><span>${icon('talk')} LEARNING OBJECTIVE</span><h2 class="coach-heading">${escapeText(checkpoint.learningObjective||checkpoint.skill)}</h2></div>`;
      mainAction=actionButton(checkpoint.initialResponse?.trim()?'See Jellykid’s Initial Response':checkpoint.type==='discussion'?'Start the Discussion':'Coach Jellykid',checkpoint.initialResponse?.trim()?'initial':'coach',{primary:true});
      if(checkpoint.initialResponse?.trim())mainAction+=actionButton('Skip the initial response','coach',{className:'optional-skip'});
    } else if (record.stage==='initial') {
      body=`<span class="stage-eyebrow">JELLYKID’S INITIAL RESPONSE</span><h2 class="coach-heading">“${escapeText(checkpoint.initialResponse)}”</h2>${checkpoint.initialFeedback?`<div class="initial-explanation" role="status"><span class="result-symbol thinking-symbol">${icon('question')}</span><p>${escapeText(checkpoint.initialFeedback)}</p></div>`:''}`;
      mainAction=actionButton('Coach Jellykid','coach',{primary:true,disabled:busy});
    } else if (record.stage==='decision' && checkpoint.type==='discussion') {
      body=`<span class="stage-eyebrow">OPEN DISCUSSION</span>${member(checkpoint,true)}<h2 class="coach-heading coaching-question">${escapeText(checkpoint.discussionQuestion||checkpoint.question)}</h2>${record.modelRevealed?`<section class="model-response" role="status"><span>MODEL ANSWER</span><p>“${escapeText(checkpoint.modelAnswer)}”</p></section>`:''}`;
      const reveal=checkpoint.modelAnswer&&!record.modelRevealed;
      mainAction=actionButton(reveal?'Reveal Model Answer':'Complete Checkpoint',reveal?'model':'complete',{primary:true,disabled:busy});
      if (reveal) mainAction+=actionButton('Complete without revealing','complete',{className:'discussion-skip',disabled:busy});
    } else if (record.stage==='decision') {
      body=`<span class="stage-eyebrow">${escapeText(checkpoint.skill)}</span>${member(checkpoint,true)}<h2 class="coach-heading coaching-question" id="coaching-question">${escapeText(checkpoint.question)}</h2><div class="coaching-choices" role="group" aria-labelledby="coaching-question">${checkpoint.options.map((option,index)=>`<button class="coaching-choice ${record.choiceId===option.id?'choice-selected':''}" data-quest-choice="${escapeText(option.id)}" id="coaching-choice-${index}" aria-pressed="${record.choiceId===option.id}"><span class="coaching-letter">${String.fromCharCode(65+index)}</span><span>${escapeText(option.text)}</span>${record.choiceId===option.id?`<span class="choice-selection" aria-label="Selected">${icon('check')}</span>`:''}</button>`).join('')}</div>`;
      mainAction=actionButton('Reveal Outcome','reveal',{primary:true,disabled:!record.choiceId||busy});
    } else if (record.stage==='outcome' && !correct(record,checkpoint)) {
      body=`<span class="result-symbol thinking-symbol">${icon('question')}</span><span class="stage-eyebrow">RESPONSE FEEDBACK</span><h2 class="coach-heading">${escapeText(checkpoint.skill)}</h2><p class="result-explanation" role="status">${escapeText(chosenFeedback(checkpoint,record))}</p>${checkpoint.discussionQuestion?`<p class="discussion-invitation">${escapeText(checkpoint.discussionQuestion)}</p>`:''}<div class="tool-outcome">${icon('pack')}<span><small>EQUIPMENT</small>${escapeText(OBSTACLES[checkpoint.obstacle].wrongTool)}</span></div>`;
      mainAction=actionButton('Try Another Approach','retry',{primary:true,disabled:busy});
    } else {
      const feedback = chosenFeedback(checkpoint,record);
      const explanation = checkpoint.correctExplanation || feedback;
      body=`<span class="result-symbol success-symbol">${icon('check')}</span><span class="stage-eyebrow">${busy?'ANIMATION IN PROGRESS':'CHECKPOINT COMPLETE'}</span><h2 class="coach-heading">${escapeText(checkpoint.successMessage||checkpoint.skill)}</h2>${explanation?`<p class="result-explanation" role="status">${escapeText(explanation)}</p>`:''}${feedback&&feedback!==explanation?`<p class="selected-feedback">${escapeText(feedback)}</p>`:''}${checkpoint.takeaway?`<blockquote class="learning-takeaway">${escapeText(checkpoint.takeaway)}</blockquote>`:''}${(checkpoint.discussionQuestion||checkpoint.modelAnswer)&&checkpoint.type!=='discussion'?`<details class="optional-discussion"><summary>Discussion</summary><p>${escapeText(checkpoint.discussionQuestion)}</p>${checkpoint.modelAnswer?`<p>${escapeText(checkpoint.modelAnswer)}</p>`:''}</details>`:''}<div class="tool-outcome tool-success">${icon('pack')}<span><small>EQUIPMENT</small>${escapeText(OBSTACLES[checkpoint.obstacle].tool)}</span></div>${!busy&&checkpoint.transitionMessage?`<p class="transition-message">${escapeText(checkpoint.transitionMessage)}</p>`:''}`;
      mainAction=actionButton(state.index===lesson.checkpoints.length-1?'Reach the Summit':'Continue Climbing','continue',{primary:true,disabled:busy||!record.completed});
    }
    content.innerHTML=body;
    primary.innerHTML=mainAction;
    content.querySelectorAll('h2').forEach(heading=>heading.tabIndex=-1);
    container.querySelector('#scene-playback').innerHTML=busy?`${actionButton('Skip animation','skip',{iconName:'arrow'})}<span>Trying the ${escapeText(lastAnimation?.success?OBSTACLES[checkpoint.obstacle].tool:OBSTACLES[checkpoint.obstacle].wrongTool).toLowerCase()}…</span>`:'';
    const backDisabled=busy||!state.started||((record.stage==='introduction'||record.completed)&&state.index===0);
    container.querySelector('#facilitator-controls').innerHTML=`${actionButton('Back','back',{iconName:'back',disabled:backDisabled})}${actionButton('Replay Animation','replay',{iconName:'play',disabled:busy||!lastAnimation})}${actionButton('Restart Checkpoint','restart-checkpoint',{iconName:'restart',disabled:busy||!state.started})}${actionButton(preview?'Back to editor':state.finished?'Lesson Library':'Exit Presentation','exit',{iconName:'close'})}`;
    container.querySelector('#short-animations').disabled=busy;
    const editControl=container.querySelector('[data-quest-action="edit-scenario"]');
    if(editControl)editControl.disabled=busy;
    if (!busy) syncScene();
    if (focusChoice) container.querySelector(`[id="${focusChoice}"]`)?.focus({preventScroll:true});
    else if (focusHeading) content.querySelector('h2')?.focus({preventScroll:true});
    else if (priorInPresentation && !document.querySelector('dialog[open]')) {
      const old=Array.from(container.querySelectorAll('[data-quest-action]')).find(button=>button.dataset.questAction===priorAction&&!button.disabled);
      (old||primary.querySelector('button:not(:disabled)')||container.querySelector('[data-quest-action="skip"]')||content.querySelector('h2'))?.focus({preventScroll:true});
    }
  }

  function dispatch(action,{focusHeading=false,focusChoice=null}={}) {
    const previous=state.index;
    state=reduceExpedition(state,action);
    if(previous!==state.index)lastAnimation=null;
    render({focusHeading,focusChoice});
  }
  function play(success,{initial=false,replay=false}={}) {
    const checkpoint=getCurrent(state);
    const token=++animationToken;
    busy=true;
    lastAnimation={success,initial};
    render();
    let finished=false;
    const done=()=>{
      if(finished||disposed||token!==animationToken)return;
      finished=true;
      clearTimeout(watchdog);
      busy=false;
      if(success&&!initial&&!replay)state=reduceExpedition(state,{type:'COMPLETE'});
      render();
    };
    // Learning remains available if a visual asset or animation fails to finish.
    watchdog=setTimeout(done,6000);
    try { scene.play({success,obstacle:checkpoint.obstacle,onDone:done}); }
    catch { done(); }
  }
  function ask(title,message,label,callback) {
    if(onConfirm)onConfirm(title,message,label,callback); else callback();
  }
  function handleClick(event) {
    const choice=event.target.closest('[data-quest-choice]');
    if(choice&&!busy) {dispatch({type:'SELECT',choiceId:choice.dataset.questChoice},{focusChoice:choice.id});return;}
    const target=event.target.closest('[data-quest-action]');
    if(!target||target.disabled)return;
    const action=target.dataset.questAction;
    if(busy&&!['skip','exit'].includes(action))return;
    switch(action) {
      case 'start':dispatch({type:'START'},{focusHeading:true});break;
      case 'initial':dispatch({type:'SHOW_INITIAL'});if(getCurrent(state).initialWrongTool!==false)play(false,{initial:true});break;
      case 'coach':dispatch({type:'COACH'},{focusHeading:true});break;
      case 'reveal':dispatch({type:'REVEAL'});play(correct());break;
      case 'retry':dispatch({type:'RETRY'},{focusHeading:true});break;
      case 'model':dispatch({type:'MODEL'},{focusHeading:true});break;
      case 'complete':play(true);break;
      case 'continue':dispatch({type:'CONTINUE'},{focusHeading:true});break;
      case 'skip':scene?.skip();break;
      case 'replay':if(lastAnimation)play(lastAnimation.success,{initial:lastAnimation.initial,replay:true});break;
      case 'back':if(getRecord(state).completed||getRecord(state).stage==='introduction')dispatch({type:'PREVIOUS'},{focusHeading:true});else dispatch({type:'BACK_STAGE'},{focusHeading:true});break;
      case 'restart-checkpoint':dispatch({type:'RESTART_CHECKPOINT'},{focusHeading:true});lastAnimation=null;render();break;
      case 'edit-scenario':onEdit?.(structuredClone(state),state.index);break;
      case 'replay-expedition':dispatch({type:'RESTART'},{focusHeading:true});lastAnimation=null;render();break;
      case 'restart-expedition':ask('Return to basecamp?','This restarts the current expedition. Your saved lesson is unchanged.','Restart expedition',()=>{dispatch({type:'RESTART'},{focusHeading:true});lastAnimation=null;render();});break;
      case 'exit':if(preview||state.finished)onExit?.();else ask('Exit this expedition?','Your current climb will reset. Your saved lesson stays in the library.','Exit Presentation',()=>onExit?.());break;
    }
  }
  function handleChange(event) {
    if(event.target.id==='short-animations'&&!busy){quick=event.target.checked;render();}
  }
  container.addEventListener('click',handleClick);
  container.addEventListener('change',handleChange);
  render();
  return {getSnapshot:()=>structuredClone(state),destroy(){disposed=true;animationToken++;clearTimeout(watchdog);scene?.destroy();container.removeEventListener('click',handleClick);container.removeEventListener('change',handleChange);root.remove();}};
}
