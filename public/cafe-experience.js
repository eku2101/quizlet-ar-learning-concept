// Prepared AR learning scenario. The same session-only study set follows all four steps.
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const request='Could you recommend something not too sweet?';
const steps=['Prepare with AI + peers','Explore','Converse','Review together'];
const menu=[['latte','Latte','$4.50','Espresso with steamed milk.'],['decaf','Decaf coffee','$3.00','Coffee with most of its caffeine removed.'],['mocha','Mocha','$5.00','Espresso with chocolate and milk.']];
const state={step:0,word:'decaf',cue:false,prompt:false,ordered:false,draft:request,feedback:'',peer:false,revision:'This café is our go-to spot because we can practice English together.',saved:'',repeat:false};
let refresh=()=>{},notify=()=>{},getBuddy=()=>false;
const action=(label,value,kind='secondary-button')=>`<button class="${kind}" data-cafe-action="${value}">${label}</button>`;
const card=(title,body)=>`<article class="cafe-source-card"><div class="cafe-print-kicker">CAFÉ ENGLISH · CONNECTED</div><h3>${title}</h3>${body}<button class="source-enlarge" data-read-source>Read clearly</button></article>`;

export function cafePanel(buddy,connected){
  const intro='<div class="panel-eyebrow">ONE QUIZLET STUDY SET</div><h2>Café English,<br>connected.</h2><p class="panel-description">From preparation to a real conversation. Try the four steps with a classmate.</p>';
  const nav=`<nav class="cafe-steps" aria-label="Café learning steps">${steps.map((s,i)=>`<button data-cafe-step="${i}" aria-current="${state.step===i?'step':'false'}"><span>${i+1}</span>${s}</button>`).join('')}</nav>`;
  let body='';
  if(state.step===0)body=`<p>Practice a request, compare ideas, and improve it together.</p><label class="panel-label" for="cafe-request">Your request to the barista</label><textarea id="cafe-request" rows="3" maxlength="300">${esc(state.draft)}</textarea><div class="cafe-actions">${action('Practice with AI','practice','primary-button')}${action('Compare with a peer','peer')}</div>${state.feedback?`<p class="cafe-feedback" role="status">${esc(state.feedback)}</p>`:''}${state.peer?'<p class="cafe-peer"><strong>Demo peer:</strong> “Adding ‘not too sweet’ tells the barista your preference. We could also ask whether a drink comes without syrup.”</p>':''}<p class="fine-print">Prepared feedback and a simulated peer. Practice with a real classmate during your presentation.</p>`;
  if(state.step===1)body=`<p>Notice words on the menu. Try to recall their meaning before asking for a cue.</p><label class="panel-label" for="cafe-word">Select a menu word</label><select class="control-select" id="cafe-word">${menu.map(([key,title])=>`<option value="${key}" ${key===state.word?'selected':''}>${title}</option>`).join('')}</select><div class="cafe-actions">${action(state.cue?'Hide the cue':'Ask for a short cue','cue','primary-button')}</div><p class="fine-print">The cue appears beside your selected word in the lenses. It stays hidden until requested.</p>`;
  if(state.step===2)body=`<p>Say your prepared request to the barista. Keep your attention on the conversation.</p><div class="cafe-actions">${action(state.prompt?'Hide my prompt':'Show my prepared request','prompt')}${action(state.ordered?'Try the conversation again':'I said my request','order','primary-button')}</div><p class="fine-print">Say it aloud to a classmate playing the barista, then click “I said my request” to show a sample reply. This AR role-play does not record or recognize speech.</p><a class="panel-link" href="#talk">Open live voice practice with Study Buddy</a>`;
  if(state.step===3)body=`<p>Discuss new expressions and revise your shared cards.</p><div class="cafe-terms"><strong>go-to spot · go-to snack · go-to person</strong><p>Compare uses. Explain your choices. Save a shared revision.</p></div><p class="cafe-peer"><strong>Demo peer:</strong> “A go-to spot is a place you usually choose. Your go-to person is someone you usually turn to for help.”</p><label class="panel-label" for="cafe-revision">Our revised example + why it fits</label><textarea id="cafe-revision" rows="4" maxlength="600">${esc(state.revision)}</textarea><div class="cafe-actions">${action('Save our shared revision','save','primary-button')}${action('Try again with fewer hints','repeat')}</div><p class="cafe-feedback" role="status">${state.saved?'Revision saved for this visit. Return to any step to use it.':'Shared Student Workspace · local presentation demo'}</p><p class="fine-print">Revisions stay in this browser visit. No real Quizlet account or partner is connected.</p>`;
  const buddyChoice=!buddy?`<div class="cafe-buddy-choice"><strong>Study Buddy is off.</strong><p>Turn it on only when you want AI feedback or a cue.</p>${!connected?action('Pair demo glasses','pair'):''}${action('Turn on Study Buddy','buddy')}</div>`:'';
  return intro+nav+`<div class="cafe-step-body"><div class="panel-label">Step ${state.step+1} · ${steps[state.step]}</div>${body}</div>`+buddyChoice+`<div class="cafe-next">${state.step>0?`<button class="secondary-button" data-cafe-step="${state.step-1}">Previous step</button>`:''}${state.step<3?`<button class="primary-button" data-cafe-step="${state.step+1}">Next step</button>`:''}</div><p class="fine-print">Student redesign concept · not an official Quizlet feature.</p>`;
}

export function cafeSource(buddy){
  if(state.step===0)return card('Prepare your study set.',`<div class="cafe-flashcard"><strong>recommend</strong><p>To suggest a good choice.</p></div><blockquote>${esc(state.draft||request)}</blockquote><p>Quizlet: Practice with AI, then Study Together.</p>`);
  if(state.step===1)return `<article class="cafe-menu"><div class="cafe-print-kicker">THE NEIGHBORHOOD CAFÉ</div><h3>Menu</h3><p class="cafe-menu-intro">Made to order · ask us about your drink</p>${menu.map(([key,title,price,meaning])=>`<div class="cafe-menu-item"><button data-cafe-word="${key}" aria-pressed="${state.word===key}"><span>${title}</span><span>${price}</span></button>${state.word===key&&state.cue&&buddy?`<div class="cafe-menu-cue" role="status"><strong>AR cue</strong><p>${meaning}</p></div>`:''}</div>`).join('')}<p class="cafe-menu-note">Prefer less sweetness? Ask for no added syrup.</p><button class="source-enlarge" data-read-source>Read clearly</button></article>`;
  if(state.step===2)return card('At the counter.',state.ordered?'<p class="cafe-speaker">BARISTA · SAMPLE REPLY</p><blockquote>“You could try a latte with no added syrup. Would you like regular or decaf?”</blockquote><p>Try answering in your own words.</p>':'<p class="cafe-speaker">BARISTA · SAMPLE GREETING</p><blockquote>“Hi! What can I get for you today?”</blockquote><p>Try your prepared request from memory.</p><p class="cafe-quiet">Prompts stay hidden until requested.</p>');
  return card('Review together.',`<div class="cafe-flashcard"><strong>go-to</strong><p>Your usual or preferred choice.</p></div><p><strong>spot</strong> — a place<br><strong>snack</strong> — something to eat<br><strong>person</strong> — someone you turn to</p>${state.saved?`<blockquote>${esc(state.saved)}</blockquote>`:'<p>Write a new example together, then explain why the phrase fits.</p>'}<p class="cafe-quiet">Back in Quizlet: Shared Student Workspace</p>`);
}

export function cafeHUD(buddy){
  let title='Prepare with AI + peers',text='Try a polite request, then compare it with your partner’s idea.';
  if(state.step===1){title=state.cue&&buddy?'A cue beside the menu.':'Recall first. Ask when needed.';text=state.cue&&buddy?'Read the short cue beside your selected word. Explain its meaning to your partner, then hide it.':'Select a word on the menu. The glasses keep the definition hidden until you ask.';}
  if(state.step===2){title=state.prompt&&buddy?'Your prepared request':'Focus on the person.';text=state.prompt&&buddy?esc(state.draft||request):'Keep prompts hidden while you speak. Ask for brief help only when needed.';}
  if(state.step===3){title='Keep the learning going.';text='Use your revised cards in a new conversation—with fewer hints. Try changing “spot” to “snack” or “person.”';}
  if(state.repeat&&state.step===1&&!state.cue){title='A new attempt. Fewer hints.';text='Try a different menu word. Recall its meaning and make a new request before revealing a cue.';}
  return `<div class="hud-title">${buddy?'✦ AR learning mode':'AR learning mode · Buddy off'}</div><h3>${title}</h3><p>${text}</p><div class="hud-small">STEP ${state.step+1} OF 4 · PREPARED CLASS PROJECT DEMO</div>`;
}

export function clearCafeHelp(){state.cue=false;state.prompt=false;state.feedback='';}
export function initCafe({onChange,toast,isBuddyOn,pair,toggleBuddy}){
  refresh=onChange;notify=toast;getBuddy=isBuddyOn;
  const needBuddy=()=>{if(getBuddy())return true;notify('Turn on Study Buddy when you want help. Your conversation can continue without it.');return false;};
  document.addEventListener('input',e=>{if(e.target.id==='cafe-request'){state.draft=e.target.value;state.feedback='';}if(e.target.id==='cafe-revision')state.revision=e.target.value;});
  document.addEventListener('change',e=>{if(e.target.id==='cafe-word'){state.word=e.target.value;state.cue=false;refresh();document.getElementById('cafe-word')?.focus();}});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.cafeStep!==undefined){state.step=Number(b.dataset.cafeStep);if(state.step===0)state.repeat=false;clearCafeHelp();refresh();document.querySelector(`[data-cafe-step="${state.step}"]`)?.focus();return;}
    if(b.dataset.cafeWord){state.word=b.dataset.cafeWord;state.cue=false;refresh();document.querySelector(`[data-cafe-word="${state.word}"]`)?.focus();return;}
    const a=b.dataset.cafeAction;if(!a)return;
    if(a==='pair'){pair();return;}if(a==='buddy'){toggleBuddy();return;}
    if(['practice','cue','prompt'].includes(a)&&!needBuddy())return;
    if(a==='practice'){const text=state.draft.trim();state.feedback=!text?'Write a request first. Start by asking for a recommendation.':/recommend/i.test(text)&&/not too sweet|less sweet|no.*syrup/i.test(text)?'Your request asks for a suggestion and states your preference. Explain to your partner why “not too sweet” helps the barista choose.':'Try asking for a recommendation and adding your preference, such as “not too sweet.” Explain what you changed to your partner.';}
    if(a==='peer')state.peer=!state.peer;
    if(a==='cue')state.cue=!state.cue;
    if(a==='prompt')state.prompt=!state.prompt;
    if(a==='order'){state.ordered=!state.ordered;state.prompt=false;}
    if(a==='save'){if(!state.revision.trim()){notify('Write your revised example before saving.');return;}state.saved=state.revision.trim();}
    if(a==='repeat'){state.repeat=true;state.step=1;state.word='mocha';state.ordered=false;clearCafeHelp();}
    refresh();document.querySelector(`[data-cafe-action="${a}"]`)?.focus();
  });
}
