// Captures one spoken question. No background or continuous listening.
export function createVoiceCapture({getUserMedia,Recorder,onState,onAudio,onError,maxSeconds=45,maxBytes=6*1024*1024}){
  let generation=0,stream=null,recorder=null,timer=null,phase='idle',elapsed=0,sendOnStop=false;
  const state=next=>{phase=next;onState?.({phase,elapsed,maxSeconds});};
  function release(){clearInterval(timer);timer=null;stream?.getTracks().forEach(track=>track.stop());stream=null;}
  function cancel(){generation++;sendOnStop=false;release();if(recorder&&recorder.state!=='inactive'){try{recorder.stop();}catch{}}recorder=null;elapsed=0;state('idle');}
  function finish(){if(phase!=='listening')return;sendOnStop=true;state('stopping');clearInterval(timer);try{recorder.stop();}catch{cancel();onError?.('The recording could not finish. Please try again.');}stream?.getTracks().forEach(track=>track.stop());}
  async function start(){
    if(phase!=='idle')return;const attempt=++generation;elapsed=0;sendOnStop=false;state('requesting');
    try{
      const acquired=await getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
      if(attempt!==generation){acquired.getTracks().forEach(track=>track.stop());return;}
      stream=acquired;
      const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(type=>Recorder.isTypeSupported(type));
      if(!mimeType)throw new Error('unsupported-format');
      const local=new Recorder(stream,{mimeType,audioBitsPerSecond:64000});recorder=local;
      const chunks=[];let size=0;
      local.ondataavailable=e=>{if(attempt!==generation||!e.data?.size)return;size+=e.data.size;if(size>maxBytes){cancel();onError?.('That recording was too large. Try a shorter question.');return;}chunks.push(e.data);};
      local.onerror=()=>{if(attempt===generation){cancel();onError?.('The microphone was interrupted. Please try again or type your question.');}};
      local.onstop=()=>{
        if(attempt!==generation)return;
        release();recorder=null;const shouldSend=sendOnStop;sendOnStop=false;state('idle');
        if(!shouldSend)return;
        const audio=new Blob(chunks,{type:local.mimeType||mimeType});
        if(audio.size<100){onError?.('No usable sound was recorded. Try again and speak near your microphone.');return;}
        onAudio?.(audio);
      };
      local.start(1000);state('listening');
      timer=setInterval(()=>{elapsed++;onState?.({phase,elapsed,maxSeconds});if(elapsed>=maxSeconds)finish();},1000);
    }catch(error){
      if(attempt!==generation)return;cancel();
      onError?.(error.name==='NotAllowedError'?'Microphone access was not allowed. Enable it for this site in your browser, or type your question.':error.name==='NotFoundError'?'No microphone was found. Connect one or type your question.':error.message==='unsupported-format'?'This browser cannot record a supported audio format. Please type your question.':'The microphone could not start. Check that another app is not using it, or type your question.');
    }
  }
  return {start,finish,cancel,get phase(){return phase;}};
}
