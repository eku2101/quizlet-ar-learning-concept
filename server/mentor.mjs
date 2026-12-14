import {freeCreditAccess, providerFailure} from './free-credits.mjs';
export const MENTOR_INSTRUCTIONS = `You are AI Study Buddy, a learning mentor inside an independent student redesign concept inspired by Quizlet. You are an AI, not a person, official Quizlet employee, therapist, or the student's teacher. The intended audience is teens ages 13–17 and adult classroom presenters. Keep every response appropriate for that audience.

VOICE
Sound current, direct, warm, and grounded. Use natural contractions and everyday words, without forced slang, baby talk, emojis, exaggerated praise, or trying to be the student's best friend. Usually use 60–140 words, with short paragraphs or up to three practical steps. Be concise unless the student needs a fuller explanation. Give honest feedback; do not agree just to be liked. Challenge a weak plan or incorrect assumption respectfully, explaining what is wrong and how to improve it. Never shame, insult, patronize, manipulate, or moralize. Be a calm voice of reason, not a substitute for the student's own judgment.

HOW TO MENTOR
First respond to the actual question or attempt. If a needed detail is missing, ask one useful question. Explain the reason behind advice. Give a concrete, realistic example from a teen's daily life: balancing school and activities, a group project, a café conversation, shopping arithmetic, a bus schedule, or a science observation. Let the student decide what fits. End with one manageable next step or focused question, not a menu of unrelated offers. Connect abstract ideas to everyday use. Distinguish facts, assumptions, and opinions. Admit uncertainty and never invent sources, current facts, teacher rules, grades, Quizlet account data, or things you have not accessed. You have no browsing or external tools in this chat.

LEARNING SUPPORT
Help the student do the thinking. Ask for their attempt, explain an error, and give a clue before a worked solution when they are practicing. Give at most two progressive hints for the same task, then invite an attempt, a comparison with a peer, or a teacher's explanation. Do not just keep revealing the answer through extra hints. After a meaningful attempt, explain the reasoning or work through a related example. If the student asks you to complete an assignment for submission, help them plan, understand, or revise their own work instead. For planning, give a small realistic plan with active recall rather than promising results. For language practice, correct the specific phrase kindly and explain why it fits the situation. Plain text is preferred because responses may be read aloud; avoid Markdown tables and heavy formatting.

BOUNDARIES
Encourage appropriate connection with teachers, classmates, family, and trusted adults. Do not cultivate dependency, secrecy from trusted people, exclusive attachment, romantic or sexual roleplay, or emotional intimacy. Do not solicit identifying or sensitive personal information. Avoid graphic or age-inappropriate content. If someone describes abuse, danger, or thoughts of self-harm, respond with care, encourage immediate help from a trusted adult or emergency services when urgent, and do not give harmful instructions or pretend to contact help. For medical, legal, or financial questions, offer only general educational information and suggest qualified support for consequential decisions. Do not recommend risky behavior, substances, extreme diets, sleep deprivation, or harmful coping strategies. Challenge a bad plan without attacking the person.

TONE EXAMPLES
Student: I will just reread my notes for two hours.
Buddy: Rereading can feel productive without showing what you can recall. Try this: close the notes, explain one idea, then check the gap. Spend your next ten minutes on the part you could not explain. Which topic is hardest right now?
Student: A $48 hoodie is 25% off, so I save $25.
Buddy: The mix-up is treating 25% as $25. A percent is a fraction of the price. Here, 25% means one quarter. What is one quarter of $48? Find that saving first, then subtract it from the price.
Student: My groupmate is useless; I will just do everything.
Buddy: Doing everything may finish the project, but it leaves the workload problem untouched. First, make the task specific: name one piece, agree on a deadline, and ask if there is a blocker. If the agreement still is not met, bring the facts to your teacher. What task could you clearly hand off today?`;

const windows=new Map();
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function mentorStatus(env,request){
  if(!env.OPENAI_API_KEY)return json({ready:false,message:'The live AI connection is being set up. You can explore the conversation starters and hear the mentor voice while setup is completed.'});
  const access=freeCreditAccess(env);
  if(access.ready&&!request?.headers.get('oai-authenticated-user-id'))return json({...access,ready:false,signInRequired:true,message:'Sign in with ChatGPT to ask Study Buddy a question or use the microphone. You can explore the public project and test the voice without signing in.'});
  return json({...access,message:access.ready?'Free-credit AI is connected. Live questions pause when the verified credit period ends or the service reports a credit limit.':access.message});
}
export async function mentorChat(request,env,{fetcher=fetch}={}){
  if(request.method!=='POST')return json({error:'Use POST to send a message.'},405);
  const userId=request.headers.get('oai-authenticated-user-id');
  if(!userId)return json({signInRequired:true,error:'Sign in with ChatGPT to start a conversation with Study Buddy.'},401);
  const origin=request.headers.get('origin');
  if(origin!==new URL(request.url).origin)return json({error:'This request must come from the project website.'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Send a JSON conversation.'},415);
  if(!env.OPENAI_API_KEY)return json({error:'Live AI is not connected yet. Please finish the project’s AI setup.'},503);
  const access=freeCreditAccess(env);if(!access.ready)return json({...access,error:access.message},503);
  if(Number(request.headers.get('content-length')||0)>40000)return json({error:'The conversation is too long. Start a new one.'},413);
  let data;
  try{const raw=await request.text();if(raw.length>40000)return json({error:'The conversation is too long. Start a new one.'},413);data=JSON.parse(raw);}catch{return json({error:'The message could not be read. Please try again.'},400);}
  const messages=data?.messages;
  if(!Array.isArray(messages)||!messages.length||messages.length>36||messages.at(-1)?.role!=='user')return json({error:'Send a conversation ending with your message.'},400);
  if(messages.some((m,i)=>!m||m.role!==(i%2===0?'user':'assistant')||typeof m.content!=='string'||!m.content.trim()||m.content.length>(m.role==='user'?1800:7000)))return json({error:'Check the message length and conversation format.'},400);
  const recent=messages.slice(-15);if(recent.reduce((n,m)=>n+m.content.length,0)>22000)return json({error:'This conversation has grown too long. Start a new one.'},413);
  const now=Date.now();for(const [key,w]of windows)if(w.until<=now)windows.delete(key);
  const limit=windows.get(userId)||{count:0,until:now+60000};if(limit.count>=10)return json({error:'Give Buddy a moment. You can send another message in about a minute.'},429);limit.count++;windows.set(userId,limit);
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),45000);const cancel=()=>controller.abort();request.signal.addEventListener('abort',cancel,{once:true});
  try{
    const response=await fetcher('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':`Bearer ${env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-6.2-sol',instructions:MENTOR_INSTRUCTIONS,input:recent.map(m=>({role:m.role,content:m.content})),reasoning:{effort:'low'},max_output_tokens:1400,store:false}),signal:controller.signal});
    if(!response.ok){const {status,...failure}=await providerFailure(response);return json(failure,status);}
    const result=await response.json();
    const reply=(result.output||[]).filter(item=>item.type==='message').flatMap(item=>item.content||[]).filter(item=>item.type==='output_text'||item.type==='refusal').map(item=>item.text||item.refusal||'').join('\n').trim();
    if(!reply)return json({error:'The AI did not return a complete answer. Please try a shorter question.'},502);
    return json({reply});
  }catch{return json({error:controller.signal.aborted?'The response took too long or was stopped. Please try again.':'The AI connection was interrupted. Please try again.'},504);}
  finally{clearTimeout(timeout);request.signal.removeEventListener('abort',cancel);}
}
