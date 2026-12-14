import {modules,tabs,presentationSteps} from './buddy-content.js';

const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={page:'overview',tab:'progress',subject:'languages',bars:true,presentation:-1};
const sessions=Object.fromEntries(Object.entries(modules).map(([key,m])=>[key,{index:0,selected:0,terms:m.terms.map(t=>[...t]),tasks:m.tasks.map(()=>({answer:'',hints:0,attempts:0,correct:false,firstCorrect:null,example:false,feedback:''})),draft:m.draft,shared:'',peer:'',revision:'',published:'',teacherIndex:0,teacherAction:'',category:'Still Learning'}]));
const current=()=>sessions[state.subject];
const mod=()=>modules[state.subject];
const actions=(primary,secondary='')=>`<div class="sb-actions">${primary}${secondary}</div>`;
const btn=(text,action,kind='primary-button')=>`<button class="${kind}" data-sb-action="${action}">${text}</button>`;
const smallTitle=text=>`<div class="sb-kicker">${text}</div>`;

function renderOverview(){
  $('overview-page').innerHTML=`
    <section class="overview-hero">
      <div class="overview-copy">${smallTitle('A QUIZLET REDESIGN · CLASS PROJECT')}<h1>From knowing a word<br>to <span>using it in your world.</span></h1><p>Meet AI Study Buddy: a space to practice, explain, and learn together. Then take the experience beyond the screen with optional AR glasses.</p><div class="sb-actions"><button class="primary-button" data-present>Start the presentation</button><a href="#study-buddy" class="secondary-button">Try Study Buddy</a></div><span class="overview-note">Explore at your pace · No account or glasses needed</span></div>
      <div class="overview-preview"><div class="preview-top"><span class="buddy-spark">✦</span><strong>AI Study Buddy</strong><span class="sb-tag">CONCEPT DEMO</span></div><div class="preview-deck">Spanish · At the café</div><h2>“How would you ask for a recommendation?”</h2><div class="preview-message"><span>✦</span><p>Start with what you know. I can give you a clue when you need one.</p></div><div class="preview-answer" lang="es">¿Qué plato me puede recomendar?</div><div class="preview-bottom"><span>Untimed practice</span><span>Up to 2 hints</span><span>Room to revise</span></div></div>
    </section>
    <section class="overview-path" aria-label="Choose a demo"><div class="section-heading"><h2>Two ways to explore the idea.</h2><p>Start with the learning experience. Then see how it could fit into everyday life.</p></div><div class="overview-cards"><a class="overview-card buddy-card" href="#study-buddy"><div class="card-symbol">✦</div>${smallTitle('THE CORE EXPERIENCE')}<h3>AI Study Buddy</h3><p>Find a focus, try a scenario, learn with a partner, and see how teachers could respond.</p><span class="card-cta">Open the interactive demo</span><div class="card-mini-tags"><span>Progress</span><span>Practice</span><span>Collaboration</span></div></a><a class="overview-card glasses-card" href="#glasses"><div class="glasses-mini" aria-hidden="true"><i></i><b></b><i></i></div>${smallTitle('THE OPTIONAL EXTENSION')}<h3>AR Glasses</h3><p>Explore a 360° frame, a head-following mirror, and learning moments through the lenses.</p><span class="card-cta">Explore the glasses</span><div class="card-mini-tags"><span>Classroom</span><span>Everyday life</span><span>Your choice</span></div></a></div></section>
    <a class="mentor-shortcut" href="#talk"><span class="buddy-spark">✦</span><div><strong>Meet the voice behind Study Buddy.</strong><p>Talk through a real question with a direct, practical AI mentor.</p></div><span>Open the conversation</span></a><section class="learning-principles"><div>${smallTitle('WHY THIS REDESIGN?')}<h2>Support the thinking.<br>Make space for connection.</h2></div><article><h3>One manageable step</h3><p>One question at a time, optional hints, and no countdown support the paper’s Cognitive Load Theory approach.</p></article><article><h3>Understanding, together</h3><p>Explain a choice, compare ideas, and revise with a partner—the social constructivist side of the design.</p></article></section>
    <p class="sb-demo-note">The learning workspace and AR examples demonstrate proposed features with prepared scenarios, simulated partners, and sample class data. Talk to Buddy is a separate AI conversation. No Quizlet account is connected.</p>`;
}

function theoryPanel(title,copy,tryThis){return `<aside class="sb-explainer">${smallTitle('HOW THIS HELPS LEARNING')}<h3>${title}</h3><p>${copy}</p><div class="sb-try"><strong>Try it in the demo</strong><p>${tryThis}</p></div><div class="sb-design-goal"><strong>From the paper</strong><p>${state.tab==='together'?'Explain reasoning to a peer and revise after feedback. The proposed revisit target is 85%.':state.tab==='teacher'?'Use class patterns to plan feedback and the next lesson.':state.tab==='progress'?'Identify one area that needs practice and set a realistic goal.':'The proposed practice target is 80% accuracy with no more than two hints per question.'}</p><span>Design goals—not measured research outcomes.</span></div></aside>`;}
function progressView(){
  const m=mod(),s=current(),selected=s.terms[s.selected];
  const stats=s.tasks.filter(t=>t.firstCorrect!==null),accuracy=stats.length?Math.round(stats.filter(t=>t.firstCorrect).length/stats.length*100)+'%':'—';
  const filtered=s.terms.map((term,i)=>({term,i})).filter(({term})=>term[2]===s.category);
  return `<div class="sb-section-intro"><div><h2>Choose your next small win.</h2><p>Start with a card that needs attention. You decide what to work on.</p></div><label class="sb-checkbox"><input type="checkbox" id="sb-bars" ${state.bars?'checked':''}> Show mastery bars</label></div>
    <div class="sb-status-cards">${['New','Still Learning','Mastered'].map((name,i)=>{const count=s.terms.filter(t=>t[2]===name).length;return `<button class="sb-status-card ${s.category===name?'selected':''}" data-category="${name}" aria-pressed="${s.category===name}"><span>${name}</span><strong>${count}<small> ${count===1?'card':'cards'}</small></strong>${state.bars?`<div class="sb-meter" aria-hidden="true"><i style="width:${count/5*100}%;--meter-color:${['#a3afff','#4255ff','#20815a'][i]}"></i></div>`:''}</button>`;}).join('')}</div>
    <div class="sb-two-col"><div class="sb-panel"><div class="sb-panel-heading"><h3>${s.category} cards</h3><span class="sb-tag">SAMPLE STARTING DECK</span></div><div class="sb-term-list">${filtered.length?filtered.map(({term,i})=>`<button class="sb-term ${i===s.selected?'selected':''}" data-term="${i}" aria-pressed="${i===s.selected}"><span><strong>${esc(term[0])}</strong><small>${esc(term[1])}</small></span><span class="term-state">${i===s.selected?'Selected':'Select'}</span></button>`).join(''):'<p class="empty-state">No cards in this category. Choose another category above.</p>'}</div><div class="sb-session-stats"><span><strong>${accuracy}</strong>first-attempt accuracy</span><span><strong>${s.tasks.reduce((n,t)=>n+t.hints,0)}</strong>hints used this session</span></div><p class="sb-caption">Starting card labels are illustrative. Your demo attempts and self-assessments update this session.</p></div>
    <aside class="sb-goal">${smallTitle('YOUR PRACTICE FOCUS')}<h3>${esc(selected[0])}</h3><p>${esc(m.goal)}</p>${btn('Practice my weak cards','practice')}${btn('Still need practice','mark-practice','sb-text-button')}<p class="sb-caption" id="sb-progress-message" role="status">You can mark any card for another look.</p><div class="goal-theory"><strong>Why start here?</strong><p>A small, chosen goal helps you focus attention and notice what needs work.</p></div></aside></div>`;
}
function practiceView(){
  const m=mod(),s=current(),q=m.tasks[s.index],a=s.tasks[s.index];
  return `<div class="sb-two-col practice-layout"><article class="sb-panel practice-card"><div class="sb-panel-heading"><span class="sb-tag">${s.index+1} OF ${m.tasks.length} · ${q.level.toUpperCase()}</span><span class="untimed">Untimed</span></div><div class="question-progress" aria-label="Question ${s.index+1} of ${m.tasks.length}">${m.tasks.map((_,i)=>`<span class="${i<=s.index?'filled':''}"></span>`).join('')}</div><h2>${q.title}</h2><p class="sb-question">${q.question}</p><form id="sb-answer-form">${q.options?`<fieldset class="sb-answer-options"><legend class="visually-hidden">Choose your answer</legend>${q.options.map((choice,i)=>`<label class="sb-option"><input type="radio" name="sb-choice" value="${esc(choice)}" ${a.answer===choice?'checked':''} required><span>${choice}</span></label>`).join('')}</fieldset>`:`<label class="sb-answer-label" for="sb-answer">Your answer</label><textarea id="sb-answer" rows="3" maxlength="800" placeholder="${q.placeholder}" required>${esc(a.answer)}</textarea>`}<div class="sb-actions"><button class="primary-button" type="submit">${a.attempts?'Check my revision':'Check my answer'}</button><button type="button" class="secondary-button" data-sb-action="hint" ${a.hints===2?'disabled':''}>${a.hints===2?'2 of 2 hints used':`Request hint · ${a.hints}/2 used`}</button></div></form>
      ${a.hints?`<div class="hint-stack">${q.hints.slice(0,a.hints).map((h,i)=>`<div class="sb-hint"><strong>Hint ${i+1}</strong><p>${h}</p></div>`).join('')}</div>`:''}
      ${a.hints===2?`<div class="hint-limit">You have both hints. Try an answer or explain the card with a partner. ${btn('Take this to Study Together','together','sb-text-button')}</div>`:''}
      <div id="sb-answer-feedback" class="sb-answer-feedback ${a.correct?'success':''}" role="status">${a.feedback?esc(a.feedback):''}</div>
      ${a.attempts?`<button class="sb-text-button" data-sb-action="example">${a.example?'Hide example reasoning':'Compare with example reasoning'}</button>`:''}${a.example?`<div class="example-reasoning"><strong>One example explanation</strong><p>${q.example}</p><span>Compare the reasoning with your own attempt.</span></div>`:''}
      <div class="practice-bottom">${s.index>0?btn('Previous question','previous','secondary-button'):'<span></span>'}<button class="secondary-button" data-sb-action="next" ${!a.attempts?'disabled':''}>${s.index===m.tasks.length-1?'Review my progress':'Next scenario'}</button></div>
      <details class="sb-source"><summary>Flashcard context for this scenario</summary><p>${m.source}</p></details><p class="sb-caption">Prepared demo feedback uses simple checks. It cannot assess every valid explanation or replace teacher feedback.</p>
    </article>${theoryPanel('A clue, then your next move.',q.why,'Request two hints to see the limit. Attempt an answer before comparing with the example. Change subjects above to explore another module.')}</div>`;
}
function togetherView(){
  const m=mod(),s=current();
  return `<div class="sb-two-col"><article class="sb-panel collaboration-card"><div class="sb-panel-heading"><span class="sb-tag">SHARED STUDENT WORKSPACE</span><span class="untimed">Demo partner</span></div><h2>${m.togetherTitle}</h2><p>${m.togetherPrompt}</p><details class="shared-cards"><summary>Shared Still Learning cards · ${s.terms.filter(t=>t[2]==='Still Learning').length}</summary><div>${s.terms.filter(t=>t[2]==='Still Learning').map(t=>`<span class="sb-tag">${esc(t[0])}</span>`).join('')}</div></details>
    <div class="draft-heading"><label for="sb-draft">Draft Mode <span>Private · not graded</span></label><span class="sb-caption" id="sb-draft-status">Saved for this visit</span></div><textarea id="sb-draft" rows="5" maxlength="1600">${esc(s.draft)}</textarea><div class="sb-actions">${btn('Share with demo partner','share')}<span class="sb-caption">Simulated sharing within this page</span></div>
    ${s.shared?`<div class="shared-preview"><strong>Your shared draft</strong><p>${esc(s.shared)}</p></div>`:''}
    <div class="peer-panel"><div class="peer-avatar">P</div><div><strong>Partner conversation <span>SIMULATED</span></strong><p id="sb-peer-response" role="status">${esc(s.peer||'Choose a conversation prompt or share your draft to see an example peer response.')}</p></div></div>
    <div class="conversation-chips">${Object.keys(m.prompts).map((prompt,i)=>`<button data-peer-prompt="${i}">${prompt}</button>`).join('')}</div>
    <label class="sb-answer-label" for="sb-revision">Revise together and explain your reasoning</label><textarea id="sb-revision" rows="3" maxlength="1600" placeholder="${m.revision}">${esc(s.revision)}</textarea><div class="sb-actions">${btn('Save our revised example','save-revision','secondary-button')}${btn('Revisit in practice','revisit','sb-text-button')}</div><p id="sb-revision-status" class="sb-caption" role="status">${s.published?'Revised example saved for this visit. Explain what changed, then revisit the concept.':''}</p>
    <details class="voice-details"><summary>Optional pronunciation note · up to 15 seconds</summary><p>Record a short explanation or pronunciation practice. Playback stays in this browser; it is not uploaded or sent to a partner.</p><button class="secondary-button" id="sb-record">Record voice note</button><p id="sb-voice-status" role="status">Microphone starts only when you choose to record.</p><audio id="sb-voice-audio" controls hidden></audio></details>
    </article>${theoryPanel('Make your reasoning visible.','Explaining why an answer fits, comparing with a peer, and revising a shared response put social constructivism into action.','Write a draft, share it with the simulated partner, then improve your explanation. The conversation chips give collaboration a purpose.')}</div>`;
}
function teacherView(){
  const m=mod(),s=current(),selected=m.teacherTerms[s.teacherIndex];
  return `<div class="sample-data-banner"><strong>Sample class · 24 learners / 6 groups</strong><span>Illustrative data for presentation. No student records are collected.</span></div><div class="sb-two-col"><article class="sb-panel teacher-panel"><div class="sb-panel-heading"><h2>Turn a pattern into a next step.</h2><span class="sb-tag">TEACHER VIEW</span></div><p>See where learners need support, then plan a response.</p><div class="teacher-table" role="table" aria-label="Sample class learning patterns"><div class="teacher-table-row teacher-table-head" role="row"><span role="columnheader">Trouble spot</span><span role="columnheader">Learners needing review</span><span role="columnheader">Hints requested</span></div>${m.teacherTerms.map(([term,missed,hints],i)=>`<div class="teacher-table-row ${i===s.teacherIndex?'selected':''}" role="row"><span role="cell"><button class="sb-text-button" data-teacher-term="${i}" aria-pressed="${i===s.teacherIndex}">${term}</button></span><span role="cell">${missed} of 24</span><span role="cell">${hints}</span></div>`).join('')}</div><div class="participation-note"><strong>Group participation</strong><p>4 of 6 sample groups have contributed an explanation. Two could benefit from a prompt to compare ideas.</p><div class="sb-meter" aria-label="4 of 6 sample groups participated"><i style="width:66.67%"></i></div></div><div class="teacher-followup"><strong>Selected focus: ${selected[0]}</strong><p>${m.miniLesson}</p><div class="sb-actions">${btn('Create follow-up activity','follow-up')}${btn('Draft a group prompt','group-prompt','secondary-button')}</div><div id="sb-teacher-result" role="status">${s.teacherAction}</div></div></article>${theoryPanel('Feedback that informs teaching.','Class-level trouble spots, hint use, and participation help a teacher decide what to model or revisit. This view does not rank individual students by speed.','Select a trouble spot and create a sample follow-up activity. Switch modules to see how the same workflow applies across subjects.')}</div>`;
}
function renderBuddy(){
  stopRecording();
  if(state.page==='study-buddy')history.replaceState(null,'','#study-buddy/'+state.tab);
  const m=mod();
  $('study-buddy-page').innerHTML=`<div class="sb-title-row"><div>${smallTitle('THE CORE EXPERIENCE')}<h1>AI Study Buddy<span class="buddy-spark">✦</span></h1><p>Small steps. Useful feedback. Better conversations.</p></div><a class="secondary-button" href="#glasses">Explore the AR extension</a></div><div class="sb-workspace"><div class="sb-deck-bar"><div><span class="subject-icon">${m.icon}</span><div><strong>${m.deck}</strong><small>Prepared study set · interactive concept</small></div></div><label for="sb-subject">Subject<select id="sb-subject">${Object.entries(modules).map(([key,value])=>`<option value="${key}" ${key===state.subject?'selected':''}>${value.name}</option>`).join('')}</select></label></div><div class="sb-tabs" role="tablist" aria-label="Study Buddy sections">${tabs.map(([key,label])=>`<button id="sb-tab-${key}" role="tab" aria-selected="${state.tab===key}" tabindex="${state.tab===key?0:-1}" aria-controls="sb-tab-panel" data-sb-tab="${key}">${label}</button>`).join('')}</div><div id="sb-tab-panel" class="sb-tab-panel" role="tabpanel" aria-labelledby="sb-tab-${state.tab}" tabindex="0">${({progress:progressView,practice:practiceView,together:togetherView,teacher:teacherView})[state.tab]()}</div></div><div class="sb-bottom-note"><p><strong>Your pace, your choice.</strong> No timer, optional hints, and a space to revise. Glasses are not required.</p><button class="sb-text-button" data-sb-action="reset">Reset this subject’s demo</button></div><p class="sb-demo-note">Prepared AI responses, simulated partner, and sample teacher data. Practice, drafts, and voice notes stay in this browser session and reset on reload. No actual class data, Quizlet sync, or live AI service is connected.</p>`;
}

function goTab(tab){state.tab=tab;renderBuddy();updatePresentationMatch();}
function route(focus=false){
  const raw=location.hash.slice(1),parts=raw.split('/');
  if(raw==='main-content'){$('main-content').focus();return;}
  const next=['study-buddy','glasses','talk'].includes(parts[0])?parts[0]:parts[0]==='studio'?'glasses':'overview';
  if(state.page==='glasses'&&next!=='glasses')document.dispatchEvent(new Event('ar-leave'));
  if(next!=='study-buddy')stopRecording();
  state.page=next;
  for(const page of ['overview','study-buddy','glasses','talk'])$(page+'-page').hidden=next!==page;
  document.dispatchEvent(new CustomEvent('project-route',{detail:next}));
  document.querySelectorAll('[data-page-link]').forEach(a=>{if(a.dataset.pageLink===next)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  if(next==='study-buddy'){if(tabs.some(([key])=>key===parts[1]))state.tab=parts[1];renderBuddy();}
  if(next==='glasses')requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
  updatePresentationMatch();
  if(focus){window.scrollTo({top:0,behavior:'instant'});$('main-content').focus({preventScroll:true});}
}
let presentingNavigation=false;
function updatePresentationMatch(){if(state.presentation<0||presentingNavigation)return;const index=presentationSteps.findIndex(([page,tab])=>page===state.page&&(page!=='study-buddy'||state.tab===tab));if(index>=0){state.presentation=index;renderPresentation();}}
function renderPresentation(){
  const bar=$('presentation-controls');bar.hidden=state.presentation<0;document.body.classList.toggle('is-presenting',state.presentation>=0);if(state.presentation<0)return;
  const [, ,title,cue]=presentationSteps[state.presentation];
  bar.innerHTML=`<div class="presentation-top"><label for="presentation-step">Presentation <select id="presentation-step">${presentationSteps.map(([, ,name],i)=>`<option value="${i}" ${state.presentation===i?'selected':''}>${i+1} / ${presentationSteps.length} · ${name}</option>`).join('')}</select></label><div class="presentation-buttons"><button class="secondary-button" data-presentation="back" ${state.presentation===0?'disabled':''}>Back</button><button class="primary-button" data-presentation="next">${state.presentation===presentationSteps.length-1?'Finish':'Next'}</button><button class="sb-text-button" data-presentation="exit">Exit</button></div></div><details class="presenter-cue"><summary>Presenter cue · ${title}</summary><p>${cue}</p></details>`;
}
function present(index){
  document.dispatchEvent(new Event('ar-tour-close'));
  if(index<0||index>=presentationSteps.length){state.presentation=-1;renderPresentation();return;}
  presentingNavigation=true;state.presentation=index;
  const [page,target]=presentationSteps[index];state.tab=page==='study-buddy'?target:state.tab;
  history.replaceState(null,'','#'+page+(page==='study-buddy'?'/'+target:''));route(true);
  if(page==='glasses')document.dispatchEvent(new CustomEvent('ar-navigate',{detail:{mode:target,feature:target==='experience'?'objects':null}}));
  renderPresentation();presentingNavigation=false;
}
function normalize(v){return v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[¿?!.]/g,'');}
function checkAnswer(q,answer){const value=normalize(answer);if(q.numeric)return /^\d+(\.\d+)?\s*(m|metres?|meters?|cm|centimetres?|centimeters?)?$/.test(value)&&parseFloat(value)===Number(q.answer);if(q.check==='bill')return /\bla cuenta\b/.test(value)&&/\bpor favor\b/.test(value);if(q.check==='vegetarian')return /vegetarian/.test(value)&&/\b(hay|tiene|tienen|tendrian|ofrecen|sirven)\b/.test(value);if(q.check==='osmosis')return /water/.test(value)&&/\b(out|leave|leaves|loses|exit)\b/.test(value)&&/\b(less|decreas\w*|lower\w*|drop\w*|reduce\w*)\b/.test(value);if(q.check==='cucumber')return /water/.test(value)&&/\b(out|leave|leaves|exit|release\w*)\b/.test(value)&&/\b(salt\w*|concentrat\w*|hypertonic|osmosis)\b/.test(value);return value===normalize(q.answer);}
function answerChanged(value){const a=current().tasks[current().index];a.answer=value;}
function focusFeedback(id){requestAnimationFrame(()=>{const node=$(id);if(node){node.setAttribute('tabindex','-1');node.focus({preventScroll:true});}});}
function doAction(action){
  const m=mod(),s=current(),a=s.tasks[s.index];
  if(action==='practice'){s.index=({languages:[0,3,2,4,5],math:[0,0,0,1,1],science:[0,0,1,0,0]})[state.subject][s.selected];state.tab='practice';renderBuddy();updatePresentationMatch();return;}
  if(action==='mark-practice'){s.terms[s.selected][2]='Still Learning';s.category='Still Learning';renderBuddy();$('sb-progress-message').textContent='Marked for another look. Self-assessment is part of learning.';return;}
  if(action==='hint'){a.hints=Math.min(2,a.hints+1);renderBuddy();focusFeedback('sb-answer-feedback');return;}
  if(action==='example'){a.example=!a.example;renderBuddy();return;}
  if(action==='previous'){s.index=Math.max(0,s.index-1);renderBuddy();return;}
  if(action==='next'){if(!a.attempts)return;if(s.index<m.tasks.length-1)s.index++;else state.tab='progress';renderBuddy();updatePresentationMatch();return;}
  if(action==='together'){state.tab='together';renderBuddy();updatePresentationMatch();return;}
  if(action==='share'){if(!s.draft.trim()){$('sb-draft-status').textContent='Write a draft before sharing.';return;}s.shared=s.draft;s.peer=m.partner;renderBuddy();focusFeedback('sb-peer-response');return;}
  if(action==='save-revision'){if(!s.revision.trim()){$('sb-revision-status').textContent='Write your revised explanation first.';return;}s.published=s.revision;$('sb-revision-status').textContent='Revised example saved for this visit. Explain what changed, then revisit the concept.';return;}
  if(action==='revisit'){s.index=state.subject==='languages'?2:m.tasks.length-1;state.tab='practice';renderBuddy();updatePresentationMatch();return;}
  if(action==='follow-up'||action==='group-prompt'){
    const focus=m.teacherTerms[s.teacherIndex][0];
    s.teacherAction=action==='follow-up'?`<div class="teacher-output"><strong>Sample follow-up activity created</strong><p>Focus: ${esc(focus)}. First, explain the idea in your own words. Next, compare with a partner. Finally, revisit one new scenario from ${esc(m.deck)}.</p><small>Local demo draft · not assigned to a class.</small></div>`:`<div class="teacher-output"><strong>Group prompt drafted</strong><p>“What did each of you notice about ${esc(focus)}? Compare two answers, explain the difference, and revise one example together.”</p><small>Local demo draft · no message sent.</small></div>`;
    $('sb-teacher-result').innerHTML=s.teacherAction;return;
  }
  if(action==='reset'){stopRecording();sessions[state.subject]={index:0,selected:0,terms:m.terms.map(t=>[...t]),tasks:m.tasks.map(()=>({answer:'',hints:0,attempts:0,correct:false,firstCorrect:null,example:false,feedback:''})),draft:m.draft,shared:'',peer:'',revision:'',published:'',teacherIndex:0,teacherAction:'',category:'Still Learning'};state.tab='progress';renderBuddy();updatePresentationMatch();}
}

let recorder=null,recordStream=null,recordTimer=null,voiceUrl=null,recordRequest=0;
function stopRecording(){recordRequest++;clearTimeout(recordTimer);if(recorder&&recorder.state!=='inactive')recorder.stop();recordStream?.getTracks().forEach(t=>t.stop());recordStream=null;recorder=null;if(voiceUrl){URL.revokeObjectURL(voiceUrl);voiceUrl=null;}}
async function recordVoice(){
  const button=$('sb-record'),status=$('sb-voice-status');
  if(recorder&&recorder.state==='recording'){recorder.stop();return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent='Voice recording is unavailable here. Use the written draft instead.';return;}
  button.disabled=true;status.textContent='Waiting for microphone permission…';const request=++recordRequest;
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(request!==recordRequest||!button.isConnected){stream.getTracks().forEach(t=>t.stop());return;}
    recordStream=stream;const chunks=[],localRecorder=new MediaRecorder(stream);recorder=localRecorder;
    localRecorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    localRecorder.onstop=()=>{clearTimeout(recordTimer);stream.getTracks().forEach(t=>t.stop());if(request!==recordRequest||!button.isConnected)return;const blob=new Blob(chunks,{type:localRecorder.mimeType});if(voiceUrl)URL.revokeObjectURL(voiceUrl);voiceUrl=URL.createObjectURL(blob);$('sb-voice-audio').src=voiceUrl;$('sb-voice-audio').hidden=false;status.textContent='Your note is ready to replay. It stays in this browser.';button.textContent='Record another note';button.disabled=false;recorder=null;recordStream=null;};
    localRecorder.onerror=()=>{stopRecording();if(status.isConnected){status.textContent='Recording was interrupted. Please try again or use the written draft.';button.disabled=false;button.textContent='Record voice note';}};
    localRecorder.start();button.disabled=false;button.textContent='Stop recording';status.textContent='Recording… stops automatically after 15 seconds.';recordTimer=setTimeout(()=>{if(localRecorder.state==='recording')localRecorder.stop();},15000);
  }catch{if(request===recordRequest&&button.isConnected){status.textContent='Microphone access was not available. You can continue with a written explanation.';button.disabled=false;}}
}

document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-present'))present(0);
  if(b.dataset.presentation==='exit')present(-1);
  if(b.dataset.presentation==='back')present(state.presentation-1);
  if(b.dataset.presentation==='next'){if(state.presentation===presentationSteps.length-1){present(-1);location.hash='overview';}else present(state.presentation+1);}
  if(b.dataset.sbTab)goTab(b.dataset.sbTab);
  if(b.dataset.sbAction)doAction(b.dataset.sbAction);
  if(b.dataset.category){current().category=b.dataset.category;renderBuddy();}
  if(b.dataset.term!==undefined){current().selected=Number(b.dataset.term);renderBuddy();}
  if(b.dataset.peerPrompt!==undefined){const prompt=Object.keys(mod().prompts)[Number(b.dataset.peerPrompt)];current().peer=mod().prompts[prompt];$('sb-peer-response').textContent=current().peer;}
  if(b.dataset.teacherTerm!==undefined){current().teacherIndex=Number(b.dataset.teacherTerm);current().teacherAction='';renderBuddy();}
  if(b.id==='sb-record')recordVoice();
  if(b.dataset.mode&&state.presentation>=0&&state.page==='glasses'){const i=presentationSteps.findIndex(([page,mode])=>page==='glasses'&&mode===b.dataset.mode);if(i>=0){state.presentation=i;renderPresentation();}}
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='sb-answer'||t.name==='sb-choice')answerChanged(t.value);if(t.id==='sb-draft'){current().draft=t.value;$('sb-draft-status').textContent='Draft saved for this visit';}if(t.id==='sb-revision')current().revision=t.value;});
document.addEventListener('change',e=>{if(e.target.id==='sb-subject'){state.subject=e.target.value;renderBuddy();}if(e.target.id==='sb-bars'){state.bars=e.target.checked;renderBuddy();}if(e.target.id==='presentation-step')present(Number(e.target.value));});
document.addEventListener('submit',e=>{
  if(e.target.id!=='sb-answer-form')return;e.preventDefault();const s=current(),a=s.tasks[s.index],q=mod().tasks[s.index];
  a.answer=q.options?new FormData(e.target).get('sb-choice')||'':$('sb-answer').value;
  if(!a.answer.trim())return;
  a.correct=checkAnswer(q,a.answer);a.attempts++;if(a.firstCorrect===null)a.firstCorrect=a.correct;
  a.feedback=a.correct?(q.check?'Your response includes the key ideas this demo checks. Compare the example and explain your reasoning to a partner.':'That fits this scenario. Explain why it works, then try the next task.'):'Let’s revisit this. Check the study-set context, use a hint if you need one, and revise your answer. Open responses may need a teacher’s feedback.';
  renderBuddy();focusFeedback('sb-answer-feedback');
});
document.addEventListener('keydown',e=>{if(!e.target.matches('[data-sb-tab]')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=tabs.findIndex(([key])=>key===state.tab),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;goTab(tabs[next][0]);$('sb-tab-'+state.tab).focus();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRecording();});
window.addEventListener('pagehide',stopRecording);
window.addEventListener('hashchange',()=>route(true));
document.addEventListener('ar-mode-changed',e=>{if(state.presentation>=0&&state.page==='glasses'&&!presentingNavigation){const i=presentationSteps.findIndex(([page,mode])=>page==='glasses'&&mode===e.detail);if(i>=0){state.presentation=i;renderPresentation();}}});
renderOverview();route();
