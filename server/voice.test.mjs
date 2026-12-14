import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoiceCapture} from '../public/voice-capture.js';
import {transcribeQuestion} from './transcribe.mjs';
const env={OPENAI_API_KEY:'test-placeholder-not-a-real-key',STUDY_BUDDY_FREE_CREDITS_UNTIL:'2099-01-01T00:00:00Z'};
const audioRequest=(body=new Uint8Array(200),headers={})=>new Request('https://project.example/api/mentor/transcribe',{method:'POST',headers:{Origin:'https://project.example','oai-authenticated-user-id':'voice-test','Content-Type':'audio/webm;codecs=opus',...headers},body});
test('voice endpoint protects identity, origin and supported audio types',async()=>{
  assert.equal((await transcribeQuestion(new Request('https://project.example/api/mentor/transcribe',{method:'POST'}),env)).status,401);
  assert.equal((await transcribeQuestion(audioRequest(undefined,{Origin:'https://elsewhere.example'}),env)).status,403);
  assert.equal((await transcribeQuestion(audioRequest(undefined,{'Content-Type':'text/html'}),env)).status,415);
  assert.equal((await transcribeQuestion(audioRequest(new Uint8Array(3)),env)).status,400);
  assert.equal((await transcribeQuestion(audioRequest(),{})).status,503);
});
test('voice endpoint rejects oversized streamed bodies even without Content-Length',async()=>{
  const response=await transcribeQuestion(audioRequest(new Uint8Array(6*1024*1024+1)),env);assert.equal(response.status,413);
});
test('voice endpoint sends multipart audio server-side and returns only the transcript',async()=>{
  const response=await transcribeQuestion(audioRequest(),env,{fetcher:async(url,init)=>{assert.equal(url,'https://api.openai.com/v1/audio/transcriptions');assert.equal(init.body.get('model'),'gpt-transcribe');assert.equal(init.body.get('file').name,'question.webm');assert.equal(init.body.get('file').size,200);assert.equal(init.headers['Content-Type'],undefined);return Response.json({text:'  Why does a discount use a percentage? ',internal:'not exposed'});}});
  assert.deepEqual(await response.json(),{text:'Why does a discount use a percentage?'});
});
test('empty transcripts and provider errors do not invent a question or leak errors',async()=>{
  assert.equal((await transcribeQuestion(audioRequest(),env,{fetcher:async()=>Response.json({text:' '})})).status,422);
  const failed=await transcribeQuestion(audioRequest(),env,{fetcher:async()=>new Response('secret provider detail',{status:500})});assert.equal(failed.status,502);assert.ok(!(await failed.text()).includes('secret provider detail'));
});
class FakeRecorder {
  static isTypeSupported(type){return type.startsWith('audio/webm');}
  constructor(stream,{mimeType}){this.mimeType=mimeType;this.state='inactive';}
  start(){this.state='recording';}
  stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable?.({data:new Blob([new Uint8Array(200)],{type:this.mimeType})});this.onstop?.();});}
}
const streamFixture=()=>{const track={stopped:false,stop(){this.stopped=true;}};return {track,stream:{getTracks:()=>[track]}};};
test('finish sends one recording and stops the microphone',async()=>{
  const {track,stream}=streamFixture();let audioCount=0;
  const capture=createVoiceCapture({getUserMedia:async()=>stream,Recorder:FakeRecorder,onAudio:audio=>{audioCount++;assert.equal(audio.size,200);}});
  await capture.start();assert.equal(capture.phase,'listening');capture.finish();capture.finish();await new Promise(resolve=>setImmediate(resolve));assert.equal(audioCount,1);assert.equal(track.stopped,true);assert.equal(capture.phase,'idle');
});
test('cancel discards recording and blocks late microphone permission results',async()=>{
  const first=streamFixture();let sent=0;const capture=createVoiceCapture({getUserMedia:async()=>first.stream,Recorder:FakeRecorder,onAudio:()=>sent++});await capture.start();capture.cancel();await new Promise(resolve=>setImmediate(resolve));assert.equal(sent,0);assert.equal(first.track.stopped,true);
  const late=streamFixture();let grant;const pending=createVoiceCapture({getUserMedia:()=>new Promise(resolve=>grant=resolve),Recorder:FakeRecorder,onAudio:()=>sent++});const started=pending.start();pending.cancel();grant(late.stream);await started;assert.equal(late.track.stopped,true);assert.equal(pending.phase,'idle');assert.equal(sent,0);
});
test('microphone denial gives a usable error and returns to idle',async()=>{let message='';const capture=createVoiceCapture({getUserMedia:async()=>{throw Object.assign(new Error('denied'),{name:'NotAllowedError'});},Recorder:FakeRecorder,onError:text=>message=text});await capture.start();assert.equal(capture.phase,'idle');assert.match(message,/Microphone access was not allowed/);});
