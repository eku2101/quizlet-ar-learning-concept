import {createVoiceCapture} from './voice-capture.js';
const $=id=>document.getElementById(id);
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const starters=[
  ['School + real life','I have a Spanish quiz tomorrow, soccer practice tonight, and only 30 minutes to study. Help me make a realistic plan.','◷'],
  ['Math you can use','A hoodie costs $48 and is 25% off. I think I save $25. Check my reasoning and help me work it out.','%'],
  ['A group project','One person in our group has not contributed. I want to do everything myself so we get a good grade. Is that a good plan?','↔'],
  ['Language in the moment','I am at a café in Spain with a vegetarian friend. Help me ask for a recommendation, but let me try the sentence first.','Aa']
];
const toneSample='Real talk: rereading your notes can feel productive, but it does not tell you what you can recall. Close them, explain one idea out loud, then check the gap. Start with the part you keep avoiding. What topic is that for you?';
const chat={messages:[],ready:false,paused:false,checking:true,busy:false,speak:false,voice:'',context:'Learning & everyday choices',controller:null,request:0,status:'Checking the AI connection…',lastFailed:null};
try{const saved=localStorage.getItem('study-buddy-volume');chat.volume=saved===null ? .75 : Math.max(0,Math.min(1,Number(saved)));}catch{chat.volume=.75;}
if(!Number.isFinite(chat.volume))chat.volume=.75;
chat.audibleVolume=chat.volume||.75;
let activeSpeech=null,volumeTimer=null;
const voiceInput={phase:'idle',elapsed:0,status:'',controller:null,request:0,baseText:''};
const microphoneSupported=Boolean(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
const capture=createVoiceCapture({getUserMedia:options=>navigator.mediaDevices.getUserMedia(options),Recorder:window.MediaRecorder,onState:({phase,elapsed})=>{voiceInput.phase=phase;voiceInput.elapsed=elapsed;updateMicrophone();},onAudio:transcribeVoice,onError:message=>{voiceInput.status=message;showError(message);updateMicrophone();}});
function shell(){
  $('talk-page').innerHTML=`<div class="mentor-heading"><div><div class="sb-kicker">A CONVERSATION THAT MOVES YOU FORWARD</div><h1>Talk to Study Buddy<span>✦</span></h1><p>A clear head. An honest answer. A next step you can actually use.</p></div><a href="#study-buddy" class="secondary-button">Back to the learning workspace</a></div>
    <div class="mentor-layout"><aside class="mentor-profile"><div class="mentor-avatar" aria-hidden="true">✦</div><h2>Your thinking partner.</h2><p>Direct, practical, and on your side. Buddy helps you make sense of things—and will tell you when your reasoning needs work.</p><div class="mentor-traits"><span>Clear over complicated</span><span>Honest over automatic agreement</span><span>Advice with a reason</span></div><button id="mentor-tone" class="secondary-button">Hear Buddy’s tone</button><p class="sb-caption">A written voice sample, read by your device.</p><details class="mentor-tone-example"><summary>Read the voice example</summary><p>${toneSample}</p></details><div class="mentor-how"><h3>What a good conversation does</h3><p><strong>Gets specific.</strong> What is the problem, and what have you tried?</p><p><strong>Makes it real.</strong> Connect the idea to school, a café, a shop, or a team.</p><p><strong>Gives you agency.</strong> Compare options and choose your next move.</p></div></aside>
    <section class="mentor-chat" aria-label="Study Buddy conversation"><header class="mentor-chat-header"><div><strong>AI Study Buddy</strong><span id="mentor-connection" role="status">Checking connection…</span></div><button id="mentor-clear" class="sb-text-button">New conversation</button></header><div class="mentor-connection-note" id="mentor-connection-note" role="status"></div>
    <section class="mentor-microphone" id="mentor-microphone" aria-label="Ask a question with your voice"><div class="mic-intro"><strong>Say it. Hear it back.</strong><p>Ask your question aloud. Buddy answers out loud, too.</p></div><div class="mic-action-row"><button id="mentor-mic" type="button" aria-describedby="mentor-mic-state mentor-mic-details" disabled><span class="mic-orb"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg></span><span id="mentor-mic-label">Speak with Study Buddy</span></button><div class="mic-waves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><button id="mentor-mic-cancel" type="button" class="sb-text-button" hidden>Cancel recording</button></div><p id="mentor-mic-state" role="status">Checking the voice connection…</p><p class="mic-details" id="mentor-mic-details">Tap to allow your microphone, then tap <strong>Finish & ask</strong>. Recording stops and sends at 45 seconds. Audio is sent to OpenAI to turn it into text; it is not saved by this site. The microphone stays off between questions.</p></section>
    <div class="mentor-messages" id="mentor-messages" role="log" aria-label="Conversation messages" aria-live="polite" aria-relevant="additions text"></div>
    <div class="mentor-starters" id="mentor-starters"><p>Start with something real.</p><div>${starters.map(([title,text,icon],i)=>`<button data-mentor-starter="${i}"><span aria-hidden="true">${icon}</span><strong>${title}</strong><small>${text}</small></button>`).join('')}</div></div>
    <div class="mentor-followups" id="mentor-followups" hidden>${['Give me a real-world example.','Challenge my reasoning.','What is one useful next step?'].map(text=>`<button data-mentor-followup="${text}">${text}</button>`).join('')}</div>
    <form id="mentor-form"><label for="mentor-input">What are you working through?</label><textarea id="mentor-input" rows="3" maxlength="1800" placeholder="Ask a question, share your attempt, or talk through a decision…" required></textarea><div class="mentor-compose-bottom"><span id="mentor-character-count">0 / 1,800</span><button id="mentor-stop" class="secondary-button" type="button" hidden>Stop response</button><button id="mentor-send" class="primary-button" type="submit" disabled>Send message</button></div></form><div id="mentor-error" class="mentor-error" role="alert" hidden></div>
    <div class="mentor-voice-controls" id="mentor-voice-controls" role="group" aria-label="Study Buddy voice settings">
      <div class="mentor-volume-row"><label for="mentor-volume">Buddy’s voice volume</label><output id="mentor-volume-output" for="mentor-volume">75%</output></div>
      <input id="mentor-volume" type="range" min="0" max="100" step="5" value="75" aria-describedby="mentor-volume-hint">
      <div class="mentor-audio-actions"><button type="button" class="secondary-button" id="mentor-mute" aria-pressed="false">Mute Buddy</button><button type="button" class="secondary-button" id="mentor-test-volume">Test voice</button><button type="button" class="secondary-button" id="mentor-stop-voice">Stop audio</button></div>
      <p class="mentor-volume-hint" id="mentor-volume-hint">Adjust Buddy’s voice here. Your device volume also affects loudness.</p>
      <label class="mentor-auto-read"><input id="mentor-auto-voice" type="checkbox"> Read replies aloud</label><label class="mentor-voice-choice" for="mentor-voice">Voice<select id="mentor-voice"><option value="">Device default</option></select></label>
      <span id="mentor-voice-status" role="status"></span>
    </div>
    <p class="mentor-privacy">This is an AI, not a person or an official Quizlet service. When you send a message, this conversation is sent to OpenAI to generate a reply. Keep names and private details out. Chats are not saved by this site and clear on reload. AI can be wrong; check important facts with your teacher.</p></section></div>
    <section class="mentor-purpose"><h2>Mentor energy. Room for your own judgment.</h2><p>Buddy is designed to help you understand the “why,” spot a weak assumption, and make a thoughtful choice. It can support a conversation with a teacher, classmate, or trusted adult—not replace those people.</p><a href="#study-buddy/practice">Try structured practice with a two-hint limit</a></section>`;
  const controls=$('mentor-voice-controls');
  $('mentor-microphone').insertBefore(controls,$('mentor-mic-details'));
  updateVolume(chat.volume);renderMessages();populateVoices();checkConnection();
}
function renderMessages(){
  $('mentor-messages').innerHTML=chat.messages.length?chat.messages.map((m,i)=>`<article class="mentor-message ${m.role}"><div class="message-label">${m.role==='user'?'YOU':'STUDY BUDDY'}${m.role==='assistant'?`<button type="button" class="message-listen" data-mentor-listen="${i}" aria-label="Read Study Buddy response ${i+1} aloud">Listen</button>`:''}</div><div class="message-body">${escapeHTML(m.content)}</div>${m.failed?'<span class="message-failed">Not answered · retry or edit your message below</span>':''}</article>`).join(''):`<div class="mentor-welcome"><span>✦</span><h2>Let’s work through it.</h2><p>Bring a question, a rough answer, or a plan you want checked. I’ll help you think it through and point out what needs a second look.</p></div>`;
  if(chat.busy)$('mentor-messages').insertAdjacentHTML('beforeend','<div class="mentor-thinking" role="status">Study Buddy is working through your question…</div>');
  $('mentor-starters').hidden=chat.messages.length>0;$('mentor-followups').hidden=!chat.messages.some(m=>m.role==='assistant');
  $('mentor-send').disabled=!chat.ready||chat.busy||voiceInput.phase!=='idle';$('mentor-stop').hidden=!chat.busy;
  $('mentor-send').textContent=chat.busy?'Thinking…':'Send message';
  updateMicrophone();
}
async function checkConnection(){
  $('mentor-connection').textContent='Checking connection…';
  try{const response=await fetch('/api/mentor/status',{cache:'no-store'});if(!response.ok)throw new Error('unavailable');const data=await response.json();chat.ready=data.ready===true;chat.paused=data.paused===true;chat.signInRequired=data.signInRequired===true;chat.status=data.message||'';}
  catch{chat.ready=false;chat.status='The live AI connection is being set up. You can explore the examples and hear the mentor voice while setup is completed.';}
  chat.checking=false;renderConnection();renderMessages();
}
function renderConnection(){
  $('mentor-connection').textContent=chat.ready?'Free-credit AI · ready to talk':chat.signInRequired?'Live AI · sign in to talk':chat.paused?'Live AI · paused':'Live AI · setup needed';
  $('mentor-connection').classList.toggle('connected',chat.ready);
  $('mentor-connection-note').innerHTML=chat.signInRequired?`<p>${escapeHTML(chat.status)}</p><a class="primary-button mentor-sign-in" href="/signin-with-chatgpt?return_to=%2F%23talk" target="_top">Sign in with ChatGPT</a>`:chat.ready?escapeHTML(chat.status):`${escapeHTML(chat.status||'Live AI is not connected yet.')} ${chat.paused?'':'<button type="button" id="mentor-recheck">Check connection again</button>'}`;
  $('mentor-connection-note').classList.toggle('is-ready',chat.ready);
}
function pauseForCredits(data){
  if(data.signInRequired){chat.ready=false;chat.signInRequired=true;chat.status=data.error||data.message;renderConnection();renderMessages();return;}
  if(!data.paused)return;
  chat.ready=false;chat.paused=true;chat.status=data.error||data.message||'Live AI is paused until free credits are available.';
  renderConnection();renderMessages();
}
function fillPrompt(text){$('mentor-input').value=text;$('mentor-character-count').textContent=`${text.length} / 1,800`;$('mentor-input').focus();}
async function sendMessage(){
  const text=$('mentor-input').value.trim();if(!text||chat.busy||!chat.ready||voiceInput.phase!=='idle')return;
  if(chat.messages.length>=36){showError('This conversation has reached its demo length. Start a new conversation to keep going.');return;}
  const request=++chat.request;chat.busy=true;chat.controller=new AbortController();chat.lastFailed=null;$('mentor-error').hidden=true;
  if(chat.messages.at(-1)?.failed)chat.messages.pop();
  chat.messages.push({role:'user',content:text});$('mentor-input').value='';$('mentor-character-count').textContent='0 / 1,800';renderMessages();
  $('mentor-messages').scrollTop=$('mentor-messages').scrollHeight;
  try{
    const response=await fetch('/api/mentor/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:chat.messages.map(({role,content})=>({role,content}))}),signal:chat.controller.signal});
    const data=await response.json().catch(()=>({error:'The service returned an unreadable response. Please try again.'}));
    if(!response.ok){pauseForCredits(data);throw new Error(data.error||'The AI service could not answer just now.');}
    if(request!==chat.request)return;
    if(typeof data.reply!=='string'||!data.reply.trim())throw new Error('The AI returned an empty reply. Please try again.');
    chat.messages.push({role:'assistant',content:data.reply});if(chat.speak&&!document.hidden&&!$('talk-page').hidden)speak(data.reply);
  }catch(error){if(request!==chat.request)return;chat.messages.at(-1).failed=true;chat.lastFailed=text;fillPrompt(text);showError(error.name==='AbortError'?'Response stopped. Your message is ready to edit or send again.':error.message);}
  finally{if(request===chat.request){chat.busy=false;chat.controller=null;renderMessages();$('mentor-messages').scrollTop=$('mentor-messages').scrollHeight;}}
}
function showError(message){$('mentor-error').textContent=message;$('mentor-error').hidden=false;}
function clearChat(){cancelVoice();chat.request++;chat.controller?.abort();chat.controller=null;chat.busy=false;chat.messages=[];chat.lastFailed=null;stopSpeech();$('mentor-error').hidden=true;fillPrompt('');renderMessages();}
function updateMicrophone(){
  const button=$('mentor-mic');if(!button)return;const p=voiceInput.phase,active=p!=='idle';
  button.disabled=!microphoneSupported||!chat.ready||chat.busy||['requesting','stopping','transcribing'].includes(p);
  button.setAttribute('aria-label',p==='listening'?'Finish and ask Study Buddy':'Speak with Study Buddy');
  $('mentor-mic-label').textContent=p==='requesting'?'Allow microphone…':p==='listening'?'Finish & ask':p==='stopping'?'Finishing recording…':p==='transcribing'?'Hearing your question…':chat.busy?'Buddy is thinking…':'Speak with Study Buddy';
  $('mentor-microphone').dataset.state=p;
  $('mentor-mic-cancel').hidden=!active;$('mentor-mic-cancel').textContent=p==='transcribing'?'Cancel voice question':'Cancel recording';
  const seconds=String(voiceInput.elapsed).padStart(2,'0');
  $('mentor-mic-state').textContent=chat.signInRequired?'Sign in above to enable the microphone. Test voice and volume are available now.':!microphoneSupported?'Voice input is unavailable in this browser. You can type your question below.':!chat.ready?'Voice questions need the live AI connection. You can hear a voice sample using “Hear Buddy’s tone.”':p==='requesting'?'Choose Allow in your browser’s microphone prompt.':p==='listening'?`Listening · 0:${seconds} / 0:45. Tap Finish & ask when you are done.`:p==='transcribing'?'Microphone off. Turning your spoken question into text…':p==='stopping'?'Microphone off. Preparing your question…':chat.busy?'Microphone off. Buddy is preparing an answer.':voiceInput.status||'Microphone off. Tap to ask a question; the reply will be read aloud.';
  if($('mentor-input'))$('mentor-input').disabled=active;
  if($('mentor-send'))$('mentor-send').disabled=!chat.ready||chat.busy||active;
  document.querySelectorAll('[data-mentor-starter],[data-mentor-followup]').forEach(b=>b.disabled=active);
}
async function startVoice(){
  if(capture.phase==='listening'){capture.finish();return;}
  if(!chat.ready||chat.busy||voiceInput.phase!=='idle'||!microphoneSupported)return;
  if(chat.messages.length>=36){showError('Start a new conversation before asking another question.');return;}
  stopSpeech();voiceInput.status='';voiceInput.baseText=$('mentor-input').value.trim();$('mentor-error').hidden=true;
  chat.speak=true;$('mentor-auto-voice').checked=true;
  await capture.start();
}
function cancelVoice(message=''){voiceInput.request++;voiceInput.controller?.abort();voiceInput.controller=null;capture.cancel();voiceInput.phase='idle';voiceInput.status=message;updateMicrophone();}
async function transcribeVoice(audio){
  const request=++voiceInput.request;voiceInput.phase='transcribing';voiceInput.controller=new AbortController();updateMicrophone();
  try{
    const response=await fetch('/api/mentor/transcribe',{method:'POST',headers:{'Content-Type':audio.type},body:audio,signal:voiceInput.controller.signal});
    const data=await response.json().catch(()=>({error:'The voice response could not be read. Please try again.'}));
    if(!response.ok){pauseForCredits(data);throw new Error(data.error||'Your spoken question could not be transcribed.');}
    if(request!==voiceInput.request)return;
    const transcript=typeof data.text==='string'?data.text.trim():'';
    if(!transcript)throw new Error('I could not hear a clear question. Please try again.');
    const question=[voiceInput.baseText,transcript].filter(Boolean).join(' ');
    if(question.length>1800)throw new Error('Your typed text and spoken question are too long together. Shorten the text or ask a shorter question.');
    voiceInput.phase='idle';voiceInput.controller=null;voiceInput.status='Question heard. You can read the transcript in the conversation.';updateMicrophone();fillPrompt(question);
    if(!document.hidden&&!$('talk-page').hidden)await sendMessage();
  }catch(error){if(request!==voiceInput.request)return;voiceInput.phase='idle';voiceInput.controller=null;voiceInput.status=error.name==='AbortError'?'Voice question cancelled.':error.message;showError(voiceInput.status);updateMicrophone();}
}
function populateVoices(){if(!('speechSynthesis'in window)){for(const id of ['mentor-tone','mentor-auto-voice','mentor-voice','mentor-stop-voice','mentor-volume','mentor-mute','mentor-test-volume'])$(id).disabled=true;$('mentor-voice-status').textContent='Audio is unavailable in this browser. Every response is available as text.';return;}const voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en'));$('mentor-voice').innerHTML='<option value="">Device default</option>'+voices.map(v=>`<option value="${escapeHTML(v.voiceURI)}">${escapeHTML(v.name)}</option>`).join('');$('mentor-voice').value=chat.voice;}
function stopSpeech(){clearTimeout(volumeTimer);volumeTimer=null;activeSpeech=null;if('speechSynthesis'in window)speechSynthesis.cancel();if($('mentor-voice-status'))$('mentor-voice-status').textContent='';}
function speak(text){
  if(!('speechSynthesis'in window))return;
  stopSpeech();
  if(chat.volume===0){$('mentor-voice-status').textContent='Buddy is muted. Raise the volume, then tap Listen to hear the reply.';return;}
  activeSpeech={text,offset:0,utterance:null};readSpeech(activeSpeech);
}
function readSpeech(playback){
  if(activeSpeech!==playback)return;
  const start=playback.offset,utterance=new SpeechSynthesisUtterance(playback.text.slice(start));
  playback.utterance=utterance;utterance.lang='en-US';utterance.rate=1.02;utterance.volume=chat.volume;
  const voice=speechSynthesis.getVoices().find(v=>v.voiceURI===chat.voice);if(voice)utterance.voice=voice;
  const current=()=>activeSpeech===playback&&playback.utterance===utterance;
  utterance.onboundary=e=>{if(current()&&Number.isFinite(e.charIndex))playback.offset=start+e.charIndex;};
  utterance.onstart=()=>{if(current())$('mentor-voice-status').textContent=`Reading aloud · ${Math.round(chat.volume*100)}% volume`;};
  utterance.onend=()=>{if(current()){activeSpeech=null;$('mentor-voice-status').textContent='';}};
  utterance.onerror=e=>{if(current()){activeSpeech=null;if(e.error!=='canceled'&&e.error!=='interrupted')$('mentor-voice-status').textContent='Audio was unavailable. You can read the response above.';}};
  speechSynthesis.speak(utterance);
}
function updateVolume(value){
  const volume=Number(value);if(!Number.isFinite(volume))return;
  chat.volume=Math.max(0,Math.min(1,volume));if(chat.volume>0)chat.audibleVolume=chat.volume;
  const percent=Math.round(chat.volume*100);$('mentor-volume').value=percent;$('mentor-volume-output').textContent=percent===0?'Muted':`${percent}%`;
  $('mentor-volume').setAttribute('aria-valuetext',percent===0?'Muted':`${percent} percent`);
  $('mentor-mute').textContent=percent===0?'Unmute Buddy':'Mute Buddy';$('mentor-mute').setAttribute('aria-pressed',String(percent===0));
  try{localStorage.setItem('study-buddy-volume',String(chat.volume));}catch{}
  clearTimeout(volumeTimer);
  if(percent===0){stopSpeech();$('mentor-voice-status').textContent='Buddy is muted. Written replies stay available.';}
  else if(activeSpeech){
    const playback=activeSpeech;
    volumeTimer=setTimeout(()=>{if(activeSpeech!==playback)return;playback.utterance=null;speechSynthesis.cancel();readSpeech(playback);},180);
  }else if($('mentor-voice-status').textContent.startsWith('Buddy is muted'))$('mentor-voice-status').textContent='';
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.mentorStarter!==undefined)fillPrompt(starters[Number(b.dataset.mentorStarter)][1]);if(b.dataset.mentorFollowup)fillPrompt(b.dataset.mentorFollowup);if(b.dataset.mentorListen!==undefined)speak(chat.messages[Number(b.dataset.mentorListen)].content);if(b.id==='mentor-tone')speak(toneSample);if(b.id==='mentor-stop-voice')stopSpeech();if(b.id==='mentor-clear')clearChat();if(b.id==='mentor-stop')chat.controller?.abort();if(b.id==='mentor-recheck')checkConnection();});
document.addEventListener('change',e=>{if(e.target.id==='mentor-auto-voice'){chat.speak=e.target.checked;if(!chat.speak)stopSpeech();}if(e.target.id==='mentor-voice')chat.voice=e.target.value;});
document.addEventListener('input',e=>{if(e.target.id==='mentor-input')$('mentor-character-count').textContent=`${e.target.value.length} / 1,800`;if(e.target.id==='mentor-volume')updateVolume(Number(e.target.value)/100);});
document.addEventListener('submit',e=>{if(e.target.id==='mentor-form'){e.preventDefault();sendMessage();}});
document.addEventListener('keydown',e=>{if(e.target.id==='mentor-input'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});
document.addEventListener('click',e=>{const id=e.target.closest('button')?.id;if(id==='mentor-mic')startVoice();if(id==='mentor-mic-cancel')cancelVoice('Recording cancelled. Nothing further will be sent.');if(id==='mentor-mute')updateVolume(chat.volume===0?chat.audibleVolume:0);if(id==='mentor-test-volume')speak('This is Study Buddy. Set my voice to a comfortable volume, then tell me what you are working through.');});
document.addEventListener('project-route',e=>{if(e.detail!=='talk'){cancelVoice();stopSpeech();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelVoice();stopSpeech();}});
window.addEventListener('pagehide',()=>{cancelVoice();chat.controller?.abort();stopSpeech();});
shell();if('speechSynthesis'in window)speechSynthesis.addEventListener('voiceschanged',populateVoices);
