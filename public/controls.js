import * as scene from './scene.js';
export const controls={connected:false,buddy:false,environment:'classroom',largeText:false,highContrast:false,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
let callbacks={};
const $=id=>document.getElementById(id);
const experiences=[['cafe','Café English, connected','cafe, café, English, decaf, recommend, everyday, real life, conversation'],['study','AI Study Buddy','chat, questions, plants, quiz, study'],['math','Math practice','algebra, equations, homework, cost, budget'],['objects','Interactive models','science, solar, molecule, water, objects'],['poster','Poster explorer','people, history, community, Ada, Katherine'],['translate','Language lens','translation, language, French, Spanish, Japanese']];
function updateDevice(){
  $('connection-status').textContent=controls.connected?'Quizlet AR Glasses connected · demo':'Glasses not connected';
  $('connect-button').textContent=controls.connected?'Disconnect':'Pair demo glasses';
  $('buddy-status').textContent=controls.buddy?'On · ready when you ask':'Off · you decide when to ask';
  $('buddy-toggle').setAttribute('aria-checked',String(controls.buddy));
}
function pair(){controls.connected=!controls.connected;if(!controls.connected){controls.buddy=false;if('speechSynthesis'in window)speechSynthesis.cancel();}updateDevice();callbacks.onBuddyChange?.();callbacks.toast?.(controls.connected?'Demo glasses paired. Study Buddy stays off until you turn it on.':'Disconnected. Study Buddy is off.');}
function toggleBuddy(){if(!controls.connected){callbacks.toast?.('Pair the demo glasses first, then turn Study Buddy on when you want it.');$('connect-button').focus();return;}controls.buddy=!controls.buddy;updateDevice();if(!controls.buddy&&'speechSynthesis'in window)speechSynthesis.cancel();callbacks.onBuddyChange?.();}
export function setEnvironment(next){
  controls.environment=next;scene.setEnvironment(next);
  document.querySelectorAll('button[data-environment]').forEach(b=>{b.classList.toggle('active',b.dataset.environment===next);b.setAttribute('aria-pressed',String(b.dataset.environment===next));});
  $('environment-summary').textContent=next==='classroom'?'Follow a lesson. Explore an idea.':'Café English: prepare, explore, converse, review.';
  callbacks.onEnvironmentChange?.();
}
function accessibilityContent(){return `<div class="panel-eyebrow">ACCESSIBILITY & COMFORT</div><h2>Make the view work for you.</h2><p>Adjust the interface and learning overlays. All examples include written explanations; audio is optional.</p>${[['largeText','Larger text','Make explanations and important controls easier to read.'],['highContrast','Stronger contrast','Increase contrast in the controls and lens overlays.'],['reducedMotion','Reduce animation','Pause automatic rotation and animated learning models.']].map(([key,title,desc])=>`<div class="access-row"><div><strong>${title}</strong><small>${desc}</small></div><button class="switch" role="switch" aria-label="${title}" aria-checked="${controls[key]}" data-access="${key}"><span></span></button></div>`).join('')}<p class="access-note">Use Tab to move between controls and Enter or Space to activate them. Frame view buttons and sliders provide keyboard alternatives to dragging. You can hide learning overlays in each experience.</p>`;}
function applyAccessibility(){document.documentElement.classList.toggle('large-text',controls.largeText);document.documentElement.classList.toggle('high-contrast',controls.highContrast);document.documentElement.classList.toggle('reduced-motion',controls.reducedMotion);scene.setReducedMotion(controls.reducedMotion);callbacks.onAccessibilityChange?.();}
export function openAccessibility(){const d=$('info-dialog');$('dialog-content').innerHTML=accessibilityContent();if(!d.open)d.showModal();}
function openTeacherGuide(){setEnvironment('classroom');$('dialog-content').innerHTML='<div class="panel-eyebrow">FOR TEACHERS · PROPOSED WORKFLOW</div><h2>Support the lesson, at the right moment.</h2><ol><li><strong>Begin in quiet mode.</strong> Students keep AI Study Buddy off while listening to an explanation.</li><li><strong>Invite a guided attempt.</strong> After students try a problem themselves, they can request a short hint.</li><li><strong>Make ideas visible.</strong> Explore an animated model together and ask learners to explain what they notice.</li><li><strong>Build understanding together.</strong> Students compare explanations with a partner and check AI suggestions against class materials.</li></ol><p>This concept gives learners control of connection, assistance, text size, contrast, and animation. It does not connect to an actual Quizlet classroom or teacher account.</p>';$('info-dialog').showModal();}
export function initControls(config){callbacks=config;updateDevice();applyAccessibility();
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.id==='connect-button'||b.hasAttribute('data-connect'))pair();
    if(b.id==='buddy-toggle'||b.hasAttribute('data-buddy'))toggleBuddy();
    if(b.id==='accessibility-button'||b.id==='accessibility-open')openAccessibility();
    if(b.id==='teacher-button')openTeacherGuide();
    if(b.dataset.environment)setEnvironment(b.dataset.environment);
    if(b.dataset.contextDemo){setEnvironment(b.dataset.contextDemo);callbacks.onSelectFeature?.(b.dataset.contextDemo==='everyday'?'cafe':'objects');document.querySelector('.studio').scrollIntoView({behavior:controls.reducedMotion?'instant':'smooth',block:'start'});}
    if(b.dataset.access){const key=b.dataset.access;controls[key]=!controls[key];applyAccessibility();b.setAttribute('aria-checked',String(controls[key]));}
    if(b.id==='tools-menu-button'){const open=$('tools-menu').hidden;$('tools-menu').hidden=!open;b.setAttribute('aria-expanded',String(open));}
    if(b.dataset.feature){$('tools-menu').hidden=true;$('tools-menu-button').setAttribute('aria-expanded','false');$('search-results').hidden=true;$('experience-search').value='';}
  });
  document.addEventListener('click',e=>{if(!e.target.closest('.header-search'))$('search-results').hidden=true;if(!e.target.closest('#tools-menu')&&!e.target.closest('#tools-menu-button')){$('tools-menu').hidden=true;$('tools-menu-button').setAttribute('aria-expanded','false');}});
  $('experience-search').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase(),results=$('search-results');if(!q){results.hidden=true;return;}const hits=experiences.filter(([,name,tags])=>(name+' '+tags).toLowerCase().includes(q));results.innerHTML=hits.length?hits.map(([key,name])=>`<button data-feature="${key}">${name}</button>`).join(''):'<p>No matching experience. Try math, models, or translation.</p>';results.hidden=false;});
  $('experience-search').addEventListener('keydown',e=>{if(e.key==='Escape')$('search-results').hidden=true;if(e.key==='Enter'){const first=$('search-results').querySelector('button');if(first){e.preventDefault();first.click();}}});
}
