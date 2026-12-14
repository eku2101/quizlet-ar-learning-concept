import * as THREE from 'three';
import { OrbitControls } from './assets/OrbitControls.js';

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const v = (x,y,z) => new THREE.Vector3(x,y,z);
let renderer, camera, controls, product, lessonScene, glasses, frameMaterial, lensHud, living, mode='product', environment='classroom', feature='study', objectType='solar', objectScale=1, moving=!reducedMotion, rotating=!reducedMotion, reduceAnimation=reducedMotion, clock, resize;
const orbiters=[];

function material(color, extra={}) { return new THREE.MeshStandardMaterial({color,roughness:.7,...extra}); }
function mesh(geometry,mat,parent,pos=[0,0,0]){const m=new THREE.Mesh(geometry,mat);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function box(w,h,d,mat,parent,pos){return mesh(new THREE.BoxGeometry(w,h,d),mat,parent,pos);}
function tube(points,r,mat,parent){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>v(...p))),48,r,10,false),mat,parent);}
function shapePath(path,s=1,dx=0){path.moveTo(dx-1.12*s,.68*s);path.bezierCurveTo(dx-.7*s,.82*s,dx+.75*s,.77*s,dx+1.12*s,.58*s);path.bezierCurveTo(dx+1.15*s,.2*s,dx+.95*s,-.66*s,dx+.61*s,-.72*s);path.bezierCurveTo(dx+.15*s,-.82*s,dx-.71*s,-.8*s,dx-.91*s,-.55*s);path.bezierCurveTo(dx-1.02*s,-.3*s,dx-1.14*s,.31*s,dx-1.12*s,.68*s);return path;}
function labelTexture(text,sub='',width=512,height=256){const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');ctx.fillStyle='#0b5248';ctx.roundRect(0,0,width,height,24);ctx.fill();ctx.strokeStyle='#9debc9';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#a8edc8';ctx.font='500 27px sans-serif';ctx.fillText('✦  QUIZLET / STUDY BUDDY',30,53);ctx.fillStyle='#edfff5';ctx.font='400 36px sans-serif';ctx.fillText(text,30,116);ctx.font='400 24px sans-serif';ctx.fillStyle='#b3d8cb';ctx.fillText(sub,30,164);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

function makeGlasses(){
  glasses=new THREE.Group();product.add(glasses);glasses.position.y=.25;
  frameMaterial=material('#172021',{roughness:.28,metalness:.23});
  const glass=new THREE.MeshPhysicalMaterial({color:'#b4e0d9',roughness:.08,metalness:.13,transparent:true,opacity:.19,clearcoat:1,side:THREE.DoubleSide,depthWrite:false});
  const silver=material('#bfc8c5',{metalness:.85,roughness:.25});
  for(const side of [-1,1]){
    const group=new THREE.Group();glasses.add(group);group.position.set(side*1.32,0,.82);group.rotation.y=side*-.035;
    const shape=shapePath(new THREE.Shape());const hole=shapePath(new THREE.Path(),.856);shape.holes.push(hole);
    mesh(new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.028,bevelThickness:.025,curveSegments:22}),frameMaterial,group);
    const lensShape=shapePath(new THREE.Shape(),.867);
    mesh(new THREE.ShapeGeometry(lensShape,36),glass,group,[0,0,.03]);
    tube([[-.84,.43,.05],[-.42,.53,.052],[.03,.55,.052],[.50,.50,.052]],.012,new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.35}),group);
    box(.16,.037,.013,silver,group,[side*.99,.59,.201]);
    const arm=new THREE.Group();glasses.add(arm);arm.position.set(side*2.46,.46,.8);
    box(.17,.18,.28,silver,arm,[0,0,-.15]);
    tube([[0,0,-.10],[side*.10,-.01,-.48],[side*.14,-.045,-1.8],[side*.10,-.07,-2.7],[side*-.1,-.28,-3.22],[side*-.18,-.48,-3.45]],.072,frameMaterial,arm);
    box(.13,.14,.65,frameMaterial,arm,[side*.065,-.007,-.51]);
    for(let i=0;i<3;i++)box(.013,.015,.04,silver,arm,[side*.149,-.003,-.40-i*.085]);
    const pad=mesh(new THREE.SphereGeometry(.12,20,12),new THREE.MeshPhysicalMaterial({color:'#a5c9bd',transparent:true,opacity:.38,roughness:.4}),glasses,[side*.32,-.10,.68]);pad.scale.set(.6,1.7,.7);
  }
  tube([[-.3,.39,.90],[-.15,.47,.91],[0,.49,.92],[.15,.47,.91],[.30,.39,.90]],.076,frameMaterial,glasses);
  const cameraLens=mesh(new THREE.CylinderGeometry(.055,.055,.026,24),material('#173f50',{metalness:.6,roughness:.12}),glasses,[2.40,.40,1.015]);cameraLens.rotation.x=Math.PI/2;
  const cameraShine=mesh(new THREE.SphereGeometry(.015,12,8),new THREE.MeshBasicMaterial({color:'#9acddb'}),glasses,[2.38,.425,1.032]);
  lensHud=mesh(new THREE.PlaneGeometry(1.48,.73),new THREE.MeshBasicMaterial({map:labelTexture('Ready when you are.','Your world. Your next question.'),transparent:true,opacity:.70,side:THREE.DoubleSide,depthWrite:false}),glasses,[1.28,-.05,.86]);lensHud.visible=false;lensHud.name='lens-hud';
  const floor=mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.11}),product,[0,-1.0,0]);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
}

function clearGroup(group){for(const child of [...group.children]){child.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});group.remove(child);}}
function fitLiving(){if(!living)return;const narrow=$('scene').clientWidth<600;living.position.x=narrow?0:1.6;living.scale.setScalar(objectScale*(narrow?.55:.85));}
function makeLivingObject(type){if(!living)return;clearGroup(living);orbiters.length=0;objectType=type;living.visible=feature==='objects'&&type!=='water';
  const hologram=new THREE.MeshStandardMaterial({color:'#aaf8da',emissive:'#42c89b',emissiveIntensity:.6,transparent:true,opacity:.65,roughness:.25});
  if(type==='solar'){
    mesh(new THREE.SphereGeometry(.29,32,24),new THREE.MeshStandardMaterial({color:'#ffe699',emissive:'#ffb949',emissiveIntensity:1.5,roughness:.5}),living,[0,0,0]);
    const sunLight=new THREE.PointLight('#ffc777',3,6);living.add(sunLight);
    const colors=['#bca994','#dfb27a','#79bdb5','#c98770'];
    for(let i=0;i<4;i++){const radius=.55+i*.32;const points=[];for(let j=0;j<=100;j++){const a=j/100*Math.PI*2;points.push(v(Math.cos(a)*radius,0,Math.sin(a)*radius));}const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#a0f2ce',transparent:true,opacity:.45}));living.add(line);const p=mesh(new THREE.SphereGeometry([.047,.075,.11,.065][i],24,16),material(colors[i],{emissive:colors[i],emissiveIntensity:.3}),living);orbiters.push({mesh:p,radius,speed:.45/(1+i*.7),phase:i*1.9});if(i===2){const land=mesh(new THREE.SphereGeometry(.112,12,6,0,Math.PI*.65),material('#608f5e'),p);land.rotation.z=.4;}}
    living.rotation.x=.26;
  } else if(type==='molecule'){
    const o=mesh(new THREE.SphereGeometry(.36,32,24),material('#e1746a',{metalness:.2,roughness:.35}),living,[0,0,0]);const positions=[[-.72,.52,0],[.72,.52,0]];for(const p of positions){tube([[0,0,0],p],.06,material('#bceee7',{metalness:.35}),living);mesh(new THREE.SphereGeometry(.23,24,20),material('#ecf4e6',{roughness:.3}),living,p);}living.rotation.x=.12;
  }
  if(type!=='water'){const platform=mesh(new THREE.RingGeometry(1.48,1.51,80),hologram,living,[0,-.65,0]);platform.rotation.x=-Math.PI/2;const light=mesh(new THREE.CylinderGeometry(1.5,1.5,.004,64),new THREE.MeshBasicMaterial({color:'#97f8cd',transparent:true,opacity:.055,depthWrite:false}),living,[0,-.64,0]);}
}

export function initScene(){
  const container=$('scene');
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;container.appendChild(renderer.domElement);
  camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(5.8,3.1,10.5);
  product=new THREE.Scene();product.add(new THREE.HemisphereLight('#ffffff','#6d8b7e',3));
  const key=new THREE.DirectionalLight('#fffbed',5);key.position.set(-3,6,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=6;key.shadow.camera.bottom=-6;key.shadow.normalBias=.025;product.add(key);
  const fill=new THREE.DirectionalLight('#b7e0e3',3);fill.position.set(5,2,-3);product.add(fill);const rim=new THREE.DirectionalLight('#ffffff',4);rim.position.set(-5,0,-2);product.add(rim);
  makeGlasses();
  lessonScene=new THREE.Scene();lessonScene.add(new THREE.HemisphereLight('#ffffff','#768cb2',3));
  const lessonLight=new THREE.DirectionalLight('#ffffff',3);lessonLight.position.set(-3,5,6);lessonScene.add(lessonLight);
  living=new THREE.Group();living.position.set(1.9,.9,.6);lessonScene.add(living);makeLivingObject('solar');
  controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.0,-.1);controls.enableDamping=true;controls.enablePan=false;controls.autoRotate=rotating;controls.autoRotateSpeed=.6;controls.minDistance=6.5;controls.maxDistance=17;controls.minPolarAngle=.2;controls.maxPolarAngle=Math.PI-.2;controls.update();
  controls.addEventListener('start',()=>{rotating=false;controls.autoRotate=false;document.dispatchEvent(new CustomEvent('rotation-paused'));});
  resize=new ResizeObserver(()=>{const w=container.clientWidth,h=container.clientHeight;if(w&&h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);fitLiving();}});resize.observe(container);
  clock=new THREE.Clock();let elapsed=0;
  function frame(){requestAnimationFrame(frame);if(document.hidden||mode==='tryon')return;const dt=Math.min(clock.getDelta(),.06);elapsed+=dt;
    if(mode==='product'){controls.update();renderer.render(product,camera);}
    else{if(feature==='objects'&&moving){if(objectType==='solar'){for(const o of orbiters){o.phase+=dt*o.speed;o.mesh.position.set(Math.cos(o.phase)*o.radius,0,Math.sin(o.phase)*o.radius);o.mesh.rotation.y+=dt*.3;}}else if(objectType==='molecule'){living.rotation.y+=dt*.25;}living.position.y=.9+Math.sin(elapsed*.7)*.04;}renderer.render(lessonScene,camera);}
  }
  for(const o of orbiters)o.mesh.position.set(Math.cos(o.phase)*o.radius,0,Math.sin(o.phase)*o.radius);
  frame();$('loading').hidden=true;
}
export function setSceneMode(next){mode=next;if(!renderer)return;controls.enabled=mode==='product';renderer.domElement.style.visibility=mode==='tryon'?'hidden':'visible';if(mode==='product'){camera.fov=36;camera.position.set(5.8,3.1,10.5);controls.target.set(0,0,-.1);controls.autoRotate=rotating;controls.update();}else if(mode==='experience'){camera.fov=47;camera.position.set(.0,2.1,7.4);camera.lookAt(0,1.0,-.6);}camera.updateProjectionMatrix();}
export function setFeature(next){feature=next;if(living)living.visible=next==='objects'&&objectType!=='water';}
export function setEnvironment(next){environment=next==='everyday'?'everyday':'classroom';}
export function setReducedMotion(value){if(value===reduceAnimation)return;reduceAnimation=value;moving=!value;rotating=!value;if(controls)controls.autoRotate=rotating;}
export function setFinish(color){if(frameMaterial)frameMaterial.color.set(color);}
export function setHudPreview(value){if(lensHud)lensHud.visible=value;}
export function toggleRotation(){rotating=!rotating;if(controls)controls.autoRotate=rotating;return rotating;}
export function isRotating(){return rotating;}
export function setAngle(angle){if(!camera)return;rotating=false;controls.autoRotate=false;const pos={front:[0,.6,12],side:[12,1.4,-.1],back:[0,1.6,-12],default:[5.8,3.1,10.5]}[angle]||[5.8,3.1,10.5];camera.position.set(...pos);controls.target.set(0,0,-.1);controls.update();}
export function setLiving(type){makeLivingObject(type);for(const o of orbiters)o.mesh.position.set(Math.cos(o.phase)*o.radius,0,Math.sin(o.phase)*o.radius);fitLiving();}
export function setObjectScale(scale){objectScale=scale;fitLiving();}
export function setMoving(value){moving=value;}
export function getMoving(){return moving;}
export function createTryonFrames(){if(!glasses)throw new Error('3D renderer is not available');const copy=glasses.clone(true);copy.position.set(0,0,0);copy.traverse(child=>{if(child.name==='lens-hud')child.visible=false;});return copy;}
