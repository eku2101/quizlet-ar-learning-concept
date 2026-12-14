import * as THREE from 'three';
import { createTryonFrames } from './scene.js';

// All landmark inference runs locally. No image or landmark data leaves the page.
let landmarkerPromise=null,landmarker=null,renderer=null,world=null,camera=null,pose=null,frames=null,container=null;
let token=0,raf=0,lastTime=-1,lastInference=0,lastFaceTime=0,hasPose=false,lastStatus='',source=null,lastLandmarks=null;
let fitScale=1,bridgeOffset=0;
const point=new THREE.Vector3(),targetPosition=new THREE.Vector3(),targetQuaternion=new THREE.Quaternion();
let targetScale=1;
const cameraPosition=new THREE.Vector3(0,0,1000);
function status(callback,message,kind='info'){if(lastStatus!==message){lastStatus=message;callback?.(message,kind);}}

export async function loadTracker(){
  if(landmarker)return landmarker;
  if(!landmarkerPromise){landmarkerPromise=(async()=>{
    const {FaceLandmarker,FilesetResolver}=await import('./assets/mediapipe/vision_bundle.mjs');
    const files=await FilesetResolver.forVisionTasks(new URL('./assets/mediapipe/wasm',import.meta.url).href);
    return FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./assets/mediapipe/face_landmarker.task',import.meta.url).href,delegate:'CPU'},runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5,outputFaceBlendshapes:false,outputFacialTransformationMatrixes:false});
  })().then(instance=>landmarker=instance).catch(error=>{landmarkerPromise=null;throw error;});}
  return landmarkerPromise;
}
function setup(){
  if(renderer)return;
  container=document.getElementById('tracked-frames');
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  container.appendChild(renderer.domElement);
  world=new THREE.Scene();world.add(new THREE.HemisphereLight('#ffffff','#526359',3));
  const light=new THREE.DirectionalLight('#fff8e9',4);light.position.set(-100,200,500);world.add(light);
  const fill=new THREE.DirectionalLight('#c5e6e5',2);fill.position.set(200,0,300);world.add(fill);
  camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,2000);camera.position.copy(cameraPosition);
  pose=new THREE.Group();world.add(pose);frames=createTryonFrames();frames.position.set(0,-.18,-.88);pose.add(frames);
  // Depth-only head proxy prevents the far temple from drawing across the face.
  const occluder=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true}));
  occluder.position.set(0,-.9,-2.08);occluder.scale.set(1.97,3.1,1.72);occluder.renderOrder=-1;pose.add(occluder);
  new ResizeObserver(()=>{resize();if(source&&lastLandmarks){updatePose(lastLandmarks,source);render();}}).observe(container);
  resize();
}
function resize(){if(!container)return;const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();}

export function poseFromLandmarks(landmarks,viewWidth,viewHeight,sourceWidth,sourceHeight){
  if(!landmarks?.[454]||!sourceWidth||!sourceHeight)return null;
  // Match object-fit: contain, including portrait or landscape letterboxing.
  const fit=Math.min(viewWidth/sourceWidth,viewHeight/sourceHeight),w=sourceWidth*fit,h=sourceHeight*fit;
  const toPoint=index=>new THREE.Vector3((landmarks[index].x-.5)*w,(.5-landmarks[index].y)*h,-landmarks[index].z*w);
  const left=toPoint(33),right=toPoint(263),up=toPoint(10).sub(toPoint(152));
  const across=right.clone().sub(left),eyeSpan=across.length();
  if(eyeSpan<10)return null;
  const x=across.normalize(),y=up.addScaledVector(x,-up.dot(x)).normalize(),z=new THREE.Vector3().crossVectors(x,y).normalize();
  if(!Number.isFinite(z.z)||z.z<.12)return null;
  y.crossVectors(z,x).normalize();
  const matrix=new THREE.Matrix4().makeBasis(x,y,z);
  const center=left.add(right).multiplyScalar(.5);center.z=0;
  return {position:center,quaternion:new THREE.Quaternion().setFromRotationMatrix(matrix),scale:eyeSpan/3.55};
}
function updatePose(landmarks,input){
  const width=input.videoWidth||input.naturalWidth,height=input.videoHeight||input.naturalHeight;
  const result=poseFromLandmarks(landmarks,container.clientWidth,container.clientHeight,width,height);
  if(!result)return false;
  lastLandmarks=landmarks;
  targetPosition.copy(result.position);targetQuaternion.copy(result.quaternion);targetScale=result.scale;
  if(!hasPose){pose.position.copy(targetPosition);pose.quaternion.copy(targetQuaternion);pose.scale.setScalar(targetScale*fitScale);}
  hasPose=true;pose.visible=true;return true;
}
function render(){
  if(!renderer)return;
  if(hasPose){point.set(0,bridgeOffset*targetScale*.025,0).applyQuaternion(targetQuaternion).add(targetPosition);pose.position.lerp(point,.6);pose.quaternion.slerp(targetQuaternion,.55);const s=THREE.MathUtils.lerp(pose.scale.x,targetScale*fitScale,.6);pose.scale.setScalar(s);}
  renderer.render(world,camera);
}
export async function startLiveTracking(video,onStatus){
  const run=++token;lastStatus='';status(onStatus,'Loading face tracking on your device…');
  const tracker=await loadTracker();if(run!==token)return;
  setup();source=video;container.hidden=false;container.classList.add('mirrored');resize();hasPose=false;pose.visible=false;lastTime=-1;lastInference=0;lastFaceTime=0;
  status(onStatus,'Look toward the camera to fit your glasses.');
  const loop=now=>{
    if(run!==token)return;
    if(video.readyState>=2&&video.currentTime!==lastTime&&now-lastInference>=50){
      lastTime=video.currentTime;lastInference=now;
      try{const results=tracker.detectForVideo(video,performance.now());
        if(results.faceLandmarks.length&&updatePose(results.faceLandmarks[0],video)){lastFaceTime=now;status(onStatus,'Tracking your head · turn, tilt, or move closer.','tracking');}
        else if(now-lastFaceTime>350){pose.visible=false;hasPose=false;status(onStatus,'Face out of view · look toward the camera to reconnect.','searching');}
      }catch(error){console.error('Face tracking interrupted',error);status(onStatus,'Tracking paused. Restart the camera to try again.','error');stopTracking();return;}
    }
    render();raf=requestAnimationFrame(loop);
  };
  raf=requestAnimationFrame(loop);
}
export async function fitPhoto(image,onStatus){
  const run=++token;cancelAnimationFrame(raf);lastStatus='';status(onStatus,'Finding the face in your photo…');
  const tracker=await loadTracker();if(run!==token)return false;
  setup();source=image;container.hidden=false;container.classList.remove('mirrored');resize();hasPose=false;pose.visible=false;
  await tracker.setOptions({runningMode:'IMAGE'});
  let results;try{results=tracker.detect(image);}finally{await tracker.setOptions({runningMode:'VIDEO'});}
  if(run!==token)return false;
  if(results.faceLandmarks.length&&updatePose(results.faceLandmarks[0],image)){render();status(onStatus,'Face fitted · adjust frame fit if needed.','tracking');const loop=()=>{if(run!==token)return;render();raf=requestAnimationFrame(loop);};raf=requestAnimationFrame(loop);return true;}
  stopTracking();status(onStatus,'No clear face found. You can position the frames manually.','searching');return false;
}
export function adjustTracking(scale,offset){fitScale=scale;bridgeOffset=offset;render();}
export function stopTracking(){token++;cancelAnimationFrame(raf);source=null;lastLandmarks=null;hasPose=false;lastStatus='';if(container)container.hidden=true;if(pose)pose.visible=false;if(renderer)renderer.clear();}
