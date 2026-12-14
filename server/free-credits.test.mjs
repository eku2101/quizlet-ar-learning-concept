import test from 'node:test';
import assert from 'node:assert/strict';
import {mentorChat, mentorStatus} from './mentor.mjs';
import {transcribeQuestion} from './transcribe.mjs';
import {freeCreditAccess} from './free-credits.mjs';

const key = 'test-placeholder-not-a-real-key';
const env = {OPENAI_API_KEY:key,STUDY_BUDDY_FREE_CREDITS_UNTIL:'2099-01-01T00:00:00Z'};
const headers={Origin:'https://project.example','oai-authenticated-user-id':'free-credit-test'};
const cases=[
  ['chat',mentorChat,()=>new Request('https://project.example/api/mentor/chat',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'Help me study.'}]})})],
  ['voice',transcribeQuestion,()=>new Request('https://project.example/api/mentor/transcribe',{method:'POST',headers:{...headers,'Content-Type':'audio/webm'},body:new Uint8Array(200)})]
];

test('the grant cutoff includes the exact expiration instant',()=>{
  const expires=Date.parse(env.STUDY_BUDDY_FREE_CREDITS_UNTIL);
  assert.equal(freeCreditAccess(env,expires-1).ready,true);
  assert.equal(freeCreditAccess(env,expires).code,'free_credits_expired');
});

for(const [name,handler,request] of cases){
  test(`${name}: missing, invalid and expired grants cannot call OpenAI`,async()=>{
    for(const until of [undefined,'invalid','2000-01-01T00:00:00Z']){
      let calls=0;
      const result=await handler(request(),{OPENAI_API_KEY:key,STUDY_BUDDY_FREE_CREDITS_UNTIL:until},{fetcher:async()=>{calls++;throw Error('Must never call OpenAI');}});
      assert.equal(calls,0);assert.equal(result.status,503);
      assert.equal((await result.json()).paused,true);
    }
  });
  test(`${name}: credit exhaustion pauses without retries or leaking upstream details`,async()=>{
    let calls=0;
    const result=await handler(request(),env,{fetcher:async()=>{calls++;return Response.json({error:{code:'credit_balance_exhausted',message:'sensitive provider detail'}},{status:429});}});
    const data=await result.json();
    assert.equal(calls,1);assert.equal(result.status,429);assert.equal(data.paused,true);
    assert.equal(data.code,'free_credits_unavailable');assert.ok(!JSON.stringify(data).includes('sensitive'));
  });
  test(`${name}: a rate limit does not masquerade as exhausted credits`,async()=>{
    const result=await handler(request(),env,{fetcher:async()=>Response.json({error:{code:'rate_limit_exceeded'}},{status:429})});
    const data=await result.json();assert.equal(data.paused,false);assert.equal(data.code,'rate_limited');
  });
}

test('status exposes the pause state and expiry but never credentials',async()=>{
  const paused=await mentorStatus({...env,STUDY_BUDDY_FREE_CREDITS_UNTIL:'2000-01-01T00:00:00Z'}).json();
  assert.equal(paused.ready,false);assert.equal(paused.paused,true);
  const active=await mentorStatus(env).text();assert.ok(!active.includes(key));assert.match(active,/2099-01-01/);
});
