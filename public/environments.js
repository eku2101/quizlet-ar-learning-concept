import {cafeSource} from './cafe-experience.js';
const $=id=>document.getElementById(id);
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sourceHTML='',sourceTitle='';

export const signExamples={
 classroom:[
  {id:'partner',label:'Teacher’s instruction',heading:'PARTNER ACTIVITY',detail:'Discuss, then write one sentence.',en:'Compare your answer with a partner.',fr:'Comparez votre réponse avec celle d’un partenaire.',es:'Compara tu respuesta con la de un compañero.',ja:'ペアの相手と答えを比べてください。'},
  {id:'library',label:'Library notice',heading:'SCHOOL LIBRARY',detail:'A notice beside the library entrance.',en:'Please return books here.',fr:'Veuillez rendre les livres ici.',es:'Por favor, devuelve los libros aquí.',ja:'本はこちらに返却してください。'}
 ],
 everyday:[
  {id:'recommend',label:'Ask for a recommendation',heading:'CAFÉ ENGLISH · YOUR REQUEST',detail:'A polite request you can use with the barista.',en:'Could you recommend something not too sweet?',fr:'Pourriez-vous me recommander quelque chose de pas trop sucré ?',es:'¿Podría recomendarme algo que no sea demasiado dulce?',ja:'甘すぎないものをおすすめしていただけますか。'},
  {id:'entrance',label:'Accessible entrance',heading:'WELCOME',detail:'Wayfinding notice on the café door.',en:'The accessible entrance is on the left.',fr:'L’entrée accessible se trouve à gauche.',es:'La entrada accesible está a la izquierda.',ja:'段差のない入口は左側にあります。'},
  {id:'cafe',label:'Café notice',heading:'NEIGHBORHOOD CAFÉ',detail:'A familiar notice beside a café counter.',en:'Please order at the counter. Drinking water is free.',fr:'Veuillez commander au comptoir. L’eau potable est gratuite.',es:'Por favor, pide en el mostrador. El agua potable es gratis.',ja:'カウンターでご注文ください。飲料水は無料です。'}
 ]
};
export function currentSign(environment,index){return signExamples[environment][index]||signExamples[environment][0];}
export const everydayProblems=[
 {store:'NEIGHBORHOOD CAFÉ',items:[['2 sandwiches','2 × ?'],['Pot of tea','$6.00']],total:14,question:'Two sandwiches and a $6 pot of tea cost $14. What does each sandwich cost?'},
 {store:'COMMUNITY SCIENCE WORKSHOP',items:[['3 tickets','3 × ?'],['Booking fee','$4.00']],total:19,question:'Three tickets and a $4 booking fee cost $19. What does one ticket cost?'},
 {store:'NEIGHBORHOOD STATIONERY',items:[['4 pens','4 × ?'],['Coupon','−$3.00']],total:13,question:'Four pens cost $13 after a $3 coupon. What is the original price of each pen?'}
];
const modelQuestions={solar:['PLANETS & PATTERNS','Which four planets are closest to the Sun?','Use the model to put them in order.'],molecule:['WHAT IS WATER MADE OF?','What does the ₂ in H₂O tell us?','Count the hydrogen and oxygen atoms.'],water:['WATER IN OUR WORLD','How could water from a puddle become rain?','Explain evaporation, condensation, and precipitation.']};
const enlarge='<button class="source-enlarge" data-read-source>Read clearly</button>';

function poster(person,environment){return `<article class="printed-poster"><div class="print-kicker">${environment==='classroom'?'CLASSROOM HISTORY DISPLAY':'CAFÉ COMMUNITY BOARD · LOCAL HISTORY CLUB'}</div><h3>Ideas that<br>changed our world.</h3><div class="archival-people"><button class="archival-person ${person==='ada'?'selected':''}" data-person="ada" aria-label="Explore Ada Lovelace"><img src="assets/environments/ada-lovelace.jpg" alt="Historical watercolor portrait of Ada Lovelace"><strong>Ada Lovelace</strong><span>1815–1852</span><p>Imagining what a computing machine could do.</p></button><button class="archival-person ${person==='katherine'?'selected':''}" data-person="katherine" aria-label="Explore Katherine Johnson"><img src="assets/environments/katherine-johnson.jpg" alt="NASA photograph of Katherine Johnson at her desk in 1966"><strong>Katherine Johnson</strong><span>1918–2020</span><p>Mathematics that helped people reach space.</p></button></div><div class="print-footer">Look closely. Whose work would you like to explore?</div><small class="photo-credit">Portraits: A. E. Chalon / Wikimedia Commons; NASA, restored by Adam Cuerden.</small>${enlarge}</article>`;}

export function renderEnvironment({environment,feature,mathIndex,problem,objectType,person,sourceLang,signIndex,buddy}){
  const everyday=environment==='everyday';
  $('viewport').dataset.environment=environment;
  const photo=$('environment-photo'),src=`assets/environments/${everyday?'cafe-english':'classroom'}.png`;
  if(photo.getAttribute('src')!==src)photo.src=src;
  photo.alt=everyday?'Photorealistic café concept with a barista, coffee counter, plants and a table for two':'Photorealistic classroom concept with a teacher, whiteboard, desks, notebook and plant';
  const el=$('source-document');el.className=`source-${feature} ${everyday?'outside-source':'classroom-source'}`;
  if(feature==='cafe'){sourceTitle='Café English, connected';sourceHTML=cafeSource(buddy);}
  if(feature==='study'){
    sourceTitle=everyday?'A question beside the plant':'The teacher’s question';
    sourceHTML=everyday?`<article class="garden-label"><div class="print-kicker">NOTICE THE WORLD AROUND YOU</div><h3>Why do leaves need sunlight?</h3><p>Compare a leaf in the sun with one in the shade. What gives the plant energy to grow?</p><small>Try the photosynthesis conversation.</small>${enlarge}</article>`:`<article class="lesson-board"><div class="board-subject">SCIENCE · THINK, PAIR, SHARE</div><h3>Where does a plant’s<br>new mass come from?</h3><p>Use <strong>carbon dioxide</strong>, <strong>water</strong>, and <strong>light</strong> in your explanation.</p><small>Teacher asks: “Is soil the plant’s food? Explain your thinking.”</small>${enlarge}</article>`;
  }
  if(feature==='math'){
    const ex=everydayProblems[mathIndex];sourceTitle=everyday?'Read the receipt':'The problem on the board';
    sourceHTML=everyday?`<article class="paper-receipt"><div class="receipt-heading">${ex.store}</div><small>CUSTOMER COPY · PRACTICE EXAMPLE</small><div class="receipt-rule"></div>${ex.items.map(([a,b])=>`<div class="receipt-line"><span>${a}</span><strong>${b}</strong></div>`).join('')}<div class="receipt-line receipt-total"><span>TOTAL</span><strong>$${ex.total.toFixed(2)}</strong></div><p>${ex.question}</p><small>Example amounts; no additional tax in this problem.</small>${enlarge}</article>`:`<article class="lesson-board"><div class="board-subject">ALGEBRA · DO NOW</div><h3>Solve for <em>x</em>.</h3><div class="board-equation">${problem.eq}</div><p>Show one operation on each line.</p><small>Teacher asks: “Why must we do the same thing to both sides?”</small>${enlarge}</article>`;
  }
  if(feature==='objects'){
    const [label,q,detail]=modelQuestions[objectType];sourceTitle=everyday?'Explore an everyday connection':'The science activity';
    sourceHTML=`<article class="${everyday?'field-card':'lesson-board'}"><div class="${everyday?'print-kicker':'board-subject'}">${label}</div><h3>${q}</h3><p>${detail}</p><small>${everyday?({solar:'Tonight, think about Earth’s place in the solar system.',molecule:'Start with the water bottle on the table.',water:'Notice puddles after a rainy day.'}[objectType]):'Teacher asks: “Use the model to support your explanation.”'}</small>${enlarge}</article>`;
  }
  if(feature==='poster'){sourceTitle='Read the exhibit poster';sourceHTML=poster(person,environment);}
  if(feature==='translate'){
    const sign=currentSign(environment,signIndex);sourceTitle=sign.label;
    sourceHTML=`<article class="printed-notice"><div class="notice-band">${sign.heading}</div><div class="notice-body"><h3 lang="${sourceLang}">${safe(sign[sourceLang])}</h3><div class="notice-rule"></div><small>${everyday?'NEIGHBORHOOD CAFÉ · CUSTOMER NOTICE':'PLEASE READ BEFORE YOU BEGIN'}</small></div>${enlarge}</article>`;
  }
  el.innerHTML=sourceHTML;
}

export function initEnvironments(){
  document.addEventListener('click',e=>{if(e.target.closest('.expanded-source [data-person]'))$('info-dialog').close();});
  const viewport=$('viewport');new ResizeObserver(()=>{const w=viewport.clientWidth,h=viewport.clientHeight;const scale=Math.max(w/1536,h/1024);viewport.style.setProperty('--scene-width',1536*scale+'px');viewport.style.setProperty('--scene-height',1024*scale+'px');}).observe(viewport);
  document.addEventListener('click',e=>{if(!e.target.closest('[data-read-source]'))return;const dialog=$('info-dialog');$('dialog-content').innerHTML=`<div class="panel-eyebrow">WHAT YOU ARE LOOKING AT</div><h2>${sourceTitle}</h2><div class="expanded-source">${sourceHTML.replace(enlarge,'').replace(/<button class="source-enlarge" data-read-source>Read clearly<\/button>/g,'')}</div><p class="source-note">Illustrative classroom and café materials. The historical portraits are archival images; the environments are AI-generated scenes.</p>`;dialog.showModal();});
}
