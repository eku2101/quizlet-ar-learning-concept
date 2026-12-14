import {freeCreditAccess, providerFailure} from './free-credits.mjs';
const MAX_BYTES=6*1024*1024;
const formats={'audio/webm':'webm','video/webm':'webm','audio/mp4':'mp4','audio/ogg':'ogg','audio/wav':'wav','audio/mpeg':'mp3'};
const limits=new Map();
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function transcribeQuestion(request,env,{fetcher=fetch}={}){
  if(request.method!=='POST')return json({error:'Use POST to send a spoken question.'},405);
  const userId=request.headers.get('oai-authenticated-user-id');
  if(!userId)return json({signInRequired:true,error:'Sign in with ChatGPT to ask Study Buddy a spoken question.'},401);
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Use the microphone on the project website.'},403);
  if(!env.OPENAI_API_KEY)return json({error:'The live AI connection is not ready yet. Please finish the project’s AI setup.'},503);
  const access=freeCreditAccess(env);if(!access.ready)return json({...access,error:access.message},503);
  const mime=request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if(!formats[mime])return json({error:'This recording format is not supported. Try a different browser or type your question.'},415);
  if(Number(request.headers.get('content-length')||0)>MAX_BYTES)return json({error:'The recording is too large. Try a shorter question.'},413);
  if(!request.body)return json({error:'No sound was received. Please try again.'},400);
  const chunks=[];let size=0;const reader=request.body.getReader();
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();return json({error:'The recording is too large. Try a shorter question.'},413);}chunks.push(value);}}catch{return json({error:'The recording was interrupted. Please try again.'},400);}finally{reader.releaseLock();}
  if(size<100)return json({error:'No usable sound was received. Please try again.'},400);
  const now=Date.now();for(const [key,value]of limits)if(value.until<=now)limits.delete(key);
  const counter=limits.get(userId)||{count:0,until:now+60000};if(counter.count>=10)return json({error:'Please wait a minute before sending another voice question.'},429);counter.count++;limits.set(userId,counter);
  const form=new FormData();form.set('file',new Blob(chunks,{type:mime}),`question.${formats[mime]}`);form.set('model',env.OPENAI_TRANSCRIBE_MODEL||'gpt-transcribe');
  const controller=new AbortController(),cancel=()=>controller.abort(),timeout=setTimeout(cancel,45000);request.signal.addEventListener('abort',cancel,{once:true});
  try{
    const response=await fetcher('https://api.openai.com/v1/audio/transcriptions',{method:'POST',headers:{Authorization:`Bearer ${env.OPENAI_API_KEY}`},body:form,signal:controller.signal});
    if(!response.ok){const {status,...failure}=await providerFailure(response);return json(failure,status);}
    const data=await response.json(),text=typeof data.text==='string'?data.text.trim():'';
    if(!text)return json({error:'I could not hear a clear question. Please try again or type it.'},422);
    if(text.length>1800)return json({error:'That question is too long. Try a shorter recording.'},422);
    return json({text});
  }catch{return json({error:'The voice connection was interrupted or timed out. Please try again.'},504);}finally{clearTimeout(timeout);request.signal.removeEventListener('abort',cancel);}
}
