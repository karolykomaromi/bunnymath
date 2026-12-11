import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;

const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x9ab968,65,110);
const camera=new THREE.PerspectiveCamera(37,innerWidth/innerHeight,.1,100);
camera.position.set(0,12,25);
camera.lookAt(0,1,0);
const hemisphere=new THREE.HemisphereLight(0xfff4d8,0x647d3f,2.1);
scene.add(hemisphere);
const sun=new THREE.DirectionalLight(0xfff1d2,2.4);
sun.position.set(-7,15,10);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
scene.add(sun);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0x9fbd62,roughness:1}));
ground.rotation.x=-Math.PI/2;
ground.position.y=-.12;
ground.receiveShadow=true;
scene.add(ground);

function mat(color,rough=.8){return new THREE.MeshStandardMaterial({color,roughness:rough});}
const mats={
 white:mat(0xf7eee0),pink:mat(0xe99eaa),dark:mat(0x28252b),brown:mat(0x98602e),
 tan:mat(0xc38a4c),orange:mat(0xe8752d),yellow:mat(0xffcf35),gray:mat(0x85858a),
 belly:mat(0xffe6c6),eye:mat(0x151313),grass:mat(0x83a83e),edge:mat(0x688d36)
};

const starPositions=[];
for(let i=0;i<180;i++){
 const angle=Math.random()*Math.PI*2;
 const radius=22+Math.random()*52;
 starPositions.push(Math.cos(angle)*radius,7+Math.random()*32,Math.sin(angle)*radius-18);
}
const starGeometry=new THREE.BufferGeometry();
starGeometry.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0xfff6c9,size:.09,sizeAttenuation:true,transparent:true,opacity:.9}));
scene.add(stars);

const fireflies=[];
for(let i=0;i<18;i++){
 const glow=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:0xffec79,transparent:true,opacity:.7}));
 glow.position.set((Math.random()-.5)*20,1+Math.random()*3,(Math.random()-.5)*16);
 glow.userData.phase=Math.random()*Math.PI*2;
 scene.add(glow);
 fireflies.push(glow);
}

function sphere(parent,material,x,y,z,sx,sy=sx,sz=sx){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),material);
 mesh.position.set(x,y,z);
 mesh.scale.set(sx,sy,sz);
 mesh.castShadow=true;
 mesh.receiveShadow=true;
 parent.add(mesh);
 return mesh;
}

function animal(type){
 const group=new THREE.Group();
 const body=type==='panda'||type==='bunny'?mats.white:
  type==='fox'?mats.orange:type==='chick'?mats.yellow:
  type==='cat'?mats.gray:type==='hamster'?mats.tan:mats.brown;

 if(type==='hamster'){
  // Round, compact hamster body and broad head.
  sphere(group,body,0,.52,0,.47,.43,.38);
  sphere(group,body,0,1.03,.02,.4,.36,.36);
  sphere(group,mats.belly,0,.48,.31,.29,.27,.11);
  for(const x of [-.25,.25]){
   sphere(group,body,x,1.3,0,.16,.17,.12);
   sphere(group,mats.pink,x,1.3,.105,.09,.1,.035);
  }
  // Soft pale cheek pouches and a small bear-like muzzle/nose.
  for(const x of [-.105,.105]) sphere(group,mats.belly,x,.91,.32,.13,.105,.07);
  sphere(group,mats.belly,0,.98,.365,.105,.075,.065);
  sphere(group,mats.brown,0,1.025,.421,.052,.04,.027);
  sphere(group,mats.dark,0,1.025,.445,.025,.02,.015);
  // Larger, warmer eyes sit on the surface instead of looking deeply set.
  for(const x of [-.13,.13]){
   sphere(group,mats.brown,x,1.11,.333,.073,.084,.045);
   sphere(group,mats.eye,x,1.115,.369,.047,.058,.027);
   sphere(group,mats.white,x-.014,1.137,.391,.019,.022,.012);
  }
 }else{
  sphere(group,body,0,.52,0,.42,.48,.34);
  sphere(group,body,0,1.08,0,.39,.39,.34);
  sphere(group,mats.belly,0,.48,.285,.25,.31,.09);
  if(type==='bunny'){
   for(const x of [-.19,.19]){
    sphere(group,body,x,1.67,0,.12,.42,.12);
    sphere(group,mats.pink,x,1.68,.105,.065,.30,.035);
   }
  }
  if(type==='bear') for(const x of [-.29,.29]) sphere(group,body,x,1.37,0,.17,.17,.14);
  if(type==='cat'||type==='fox'){
   for(const x of [-.25,.25]){
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.17,.38,4),body);
    ear.position.set(x,1.45,0);
    ear.rotation.z=x<0?.18:-.18;
    ear.castShadow=true;
    group.add(ear);
   }
  }
  if(type==='panda') for(const x of [-.29,.29]) sphere(group,mats.dark,x,1.35,0,.16,.17,.13);
  if(type==='chick') sphere(group,mats.orange,0,.95,.37,.11,.07,.07);
 }

 if(type!=='hamster'){
  for(const x of [-.14,.14]){
   sphere(group,type==='panda'?mats.dark:mats.eye,x,1.13,.30,.055,.07,.035);
   sphere(group,mats.white,x-.015,1.16,.33,.018,.02,.012);
  }
  sphere(group,type==='fox'?mats.belly:mats.brown,0,.98,.34,.11,.09,.08);
  sphere(group,mats.dark,0,.98,.405,.045,.04,.025);
 }
 if(type==='chick'){
  for(const x of [-.18,.18]) sphere(group,mats.orange,x,.18,.05,.09,.13,.09);
 }else{
  for(const x of [-.2,.2]) sphere(group,mats.dark,x,.15,.02,.13,.16,.15);
 }
 return group;
}

const animalTypes=['bunny','cat','fox','panda','bear','chick','hamster'];
const hungarianNumbers=['egy','kettő','három','négy','öt','hat','hét','nyolc','kilenc','tíz','tizenegy','tizenkettő','tizenhárom','tizennégy','tizenöt','tizenhat','tizenhét','tizennyolc','tizenkilenc','húsz','huszonegy','huszonkettő','huszonhárom','huszonnégy','huszonöt','huszonhat','huszonhét','huszonnyolc','huszonkilenc','harminc','harmincegy'];
let islands=[];
let currentAnimals=[];
let jumpingAnimals=[];
let tipRunId=0;
let tasks=[];
let index=0;
let score=0;
let incorrectGuesses=0;
let answered=false;
let allowSound=false;
let cancelAnswerSounds=null;
let lastCountedAnimal=null;
const stepResults=Array(10).fill(null);

const labelCanvas=document.createElement('canvas');
labelCanvas.width=256;
labelCanvas.height=160;
const labelContext=labelCanvas.getContext('2d');
const labelTexture=new THREE.CanvasTexture(labelCanvas);
const labelSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTexture,transparent:true,depthTest:false}));
labelSprite.scale.set(1.05,.66,1);
labelSprite.visible=false;
labelSprite.renderOrder=10;

function showCountLabel(animal,count){
 labelContext.clearRect(0,0,labelCanvas.width,labelCanvas.height);
 labelContext.fillStyle='#fff8e9';
 labelContext.strokeStyle='#8a4cb2';
 labelContext.lineWidth=9;
 labelContext.beginPath();
 labelContext.roundRect(16,12,224,136,36);
 labelContext.fill();
 labelContext.stroke();
 labelContext.fillStyle='#51417f';
 labelContext.font='bold 92px Trebuchet MS, Arial, sans-serif';
 labelContext.textAlign='center';
 labelContext.textBaseline='middle';
 labelContext.fillText(String(count),128,81);
 labelTexture.needsUpdate=true;
 animal.add(labelSprite);
 labelSprite.position.set(0,2.25,0);
 labelSprite.visible=true;
 lastCountedAnimal=animal;
}

function shuffle(array){
 const result=[...array];
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}

function clearWorld(){
 for(const island of islands) scene.remove(island);
 islands=[];
 currentAnimals=[];
 jumpingAnimals=[];
 lastCountedAnimal=null;
 labelSprite.visible=false;
 tipRunId++;
 if('speechSynthesis' in window) speechSynthesis.cancel();
}

function makeIsland(x,z,count){
 const group=new THREE.Group();
 group.position.set(x,0,z);
 scene.add(group);
 islands.push(group);
 const radius=count>=7?2.45:2.1;
 const base=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.58,40),mats.edge);
 base.position.y=.18;
 base.castShadow=true;
 base.receiveShadow=true;
 group.add(base);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(radius-.03,radius-.03,.12,40),mats.grass);
 top.position.y=.51;
 top.receiveShadow=true;
 group.add(top);

 for(let k=0;k<12;k++){
  const angle=Math.random()*Math.PI*2;
  const distance=Math.random()*(radius-.3);
  sphere(group,k%3?mats.yellow:mats.white,Math.cos(angle)*distance,.59,Math.sin(angle)*distance,.045,.025,.045);
 }
 for(let j=0;j<count;j++){
  const ring=count===1?0:count<=3?.83:count<=5?1.05:1.27;
  const angle=(j/count)*Math.PI*2+Math.PI/2;
  const x=count===2?(j===0?-ring:ring):Math.cos(angle)*ring;
  const z=count===2?0:Math.sin(angle)*ring;
  const critter=animal(animalTypes[Math.floor(Math.random()*animalTypes.length)]);
  critter.position.set(x,.63,z);
  critter.userData.baseY=.63;
  critter.userData.baseRotationX=critter.rotation.x;
  critter.userData.baseRotationZ=critter.rotation.z;
  critter.rotation.y=Math.atan2(-critter.position.x,4-critter.position.z);
  critter.scale.setScalar(count>=7?.83:count>=5?.9:1);
  group.add(critter);
  currentAnimals.push(critter);
 }
 return group;
}

function renderGroups(a,b){
 clearWorld();
 const mobile=window.innerWidth<=760;
 const islandCount=a;
 const cols=mobile?Math.min(islandCount,4,Math.ceil(Math.sqrt(islandCount*1.8))):
  islandCount<=3?islandCount:Math.min(4,Math.ceil(Math.sqrt(islandCount*1.35)));
 const rows=Math.ceil(islandCount/cols);
 const spacingX=mobile?4.25:(islandCount>=8?4.7:5.25);
 const spacingZ=mobile?4.1:5;
 const startX=-(cols-1)*spacingX/2;
 const startZ=-(rows-1)*spacingZ/2;
 for(let i=0;i<islandCount;i++){
  const island=makeIsland(startX+(i%cols)*spacingX,startZ+Math.floor(i/cols)*spacingZ,b);
  if(mobile) island.scale.setScalar(.8);
 }
 const width=Math.max((cols-1)*spacingX+4.8,5);
 const depth=Math.max((rows-1)*spacingZ+4.8,5);
 const fov=mobile?35:37;
 camera.fov=fov;
 const aspect=canvas.clientWidth/canvas.clientHeight;
 const vFov=THREE.MathUtils.degToRad(fov);
 const distance=Math.max((depth/2)/Math.tan(vFov/2),(width/2)/(Math.tan(vFov/2)*aspect))*1.18;
 camera.position.set(0,distance*.75,distance);
 camera.lookAt(0,.5,0);
 camera.updateProjectionMatrix();
}

function makeTasks(){
 const first=[];
 const second=[];
 for(const base of [2,3]) for(let n=1;n<=10;n++){
  first.push({a:base,b:n});
  second.push({a:n,b:base});
 }
 return shuffle([...shuffle(first).slice(0,5),...shuffle(second).slice(0,5)]);
}

function optionsFor(answer){
 const set=new Set([answer]);
 while(set.size<3){
  const delta=(Math.floor(Math.random()*5)+1)*(Math.random()<.5?-1:1);
  set.add(Math.max(2,answer+delta));
 }
 return shuffle([...set]);
}

function updateDots(){
 document.querySelector('#progressText').textContent=`KÉRDÉS ${Math.min(index+1,10)} / 10`;
 document.querySelector('#dots').innerHTML=Array.from({length:10},(_,i)=>{
  const result=stepResults[i];
  const state=result===null?(i===index?'current':''):result?'done':'incorrect';
  return `<span class="dot ${state}"></span>`;
 }).join('');
}

function resize(){
 const mobile=window.innerWidth<=760;
 canvas.style.top=mobile?'20%':'0';
 canvas.style.height=mobile?'44%':'100%';
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
 camera.aspect=canvas.clientWidth/canvas.clientHeight;
 camera.updateProjectionMatrix();
}

let nightMode=true;
function applyNightMode(enabled){
 nightMode=enabled;
 document.body.classList.toggle('night',enabled);
 stars.visible=enabled;
 fireflies.forEach(firefly=>{firefly.visible=enabled});
 if(enabled){
  scene.fog=new THREE.Fog(0x0b1830,58,105);
  ground.material.color.set(0x1d3b35);
  mats.grass.color.set(0x2d5a45);
  mats.edge.color.set(0x18372f);
  hemisphere.color.set(0x8faeff);
  hemisphere.groundColor.set(0x1a2838);
  hemisphere.intensity=1.35;
  sun.color.set(0xb4c7ff);
  sun.intensity=1.35;
  renderer.toneMappingExposure=.72;
 }else{
  scene.fog=new THREE.Fog(0x9ab968,65,110);
  ground.material.color.set(0x9fbd62);
  mats.grass.color.set(0x83a83e);
  mats.edge.color.set(0x688d36);
  hemisphere.color.set(0xfff4d8);
  hemisphere.groundColor.set(0x647d3f);
  hemisphere.intensity=2.1;
  sun.color.set(0xfff1d2);
  sun.intensity=2.4;
  renderer.toneMappingExposure=1.15;
 }
 const themeButton=document.querySelector('#theme');
 themeButton.textContent=enabled?'🌙':'☀️';
 themeButton.title=enabled?'Nappali mód':'Éjszakai mód';
 themeButton.setAttribute('aria-label',themeButton.title);
}

function animate(){
 requestAnimationFrame(animate);
 const now=performance.now();
 if(nightMode){
  fireflies.forEach(firefly=>{
   const phase=firefly.userData.phase+now*.0012;
   firefly.position.y=1+((firefly.position.y-1)*.996)+Math.sin(phase)*.002;
   firefly.position.x+=Math.sin(phase*.7)*.002;
   firefly.material.opacity=.55+Math.sin(phase*2)*.35;
  });
 }
 jumpingAnimals=jumpingAnimals.filter(({animal,start,duration,kind,amplitude,tilt,cycles})=>{
  if(now<start)return true;
  const progress=Math.min((now-start)/duration,1);
  if(kind==='faint'){
   const safeProgress=Math.min(progress/.5,1);
   const eased=safeProgress*safeProgress*(3-2*safeProgress);
   const flopAngle=tilt*eased;
   animal.position.y=animal.userData.baseY+Math.abs(Math.sin(flopAngle))*.5;
   animal.rotation.z=animal.userData.baseRotationZ+flopAngle;
   if(progress>=1){
    animal.position.y=animal.userData.baseY+Math.abs(Math.sin(tilt))*.5;
    animal.rotation.z=animal.userData.baseRotationZ+tilt;
    if(animal===lastCountedAnimal) labelSprite.visible=false;
    return false;
   }
  }else if(kind==='cheer'){
   const phase=progress*cycles*Math.PI*2+animal.userData.cheerPhase;
   const bounce=Math.max(0,Math.sin(phase));
   animal.position.y=animal.userData.baseY+bounce*amplitude;
   animal.rotation.z=animal.userData.baseRotationZ+Math.sin(phase*.5)*tilt;
   if(progress>=1){
    animal.position.y=animal.userData.baseY;
    animal.rotation.x=animal.userData.baseRotationX;
    animal.rotation.z=animal.userData.baseRotationZ;
    return false;
   }
  }else{
   const wave=Math.sin(progress*Math.PI);
   animal.position.y=animal.userData.baseY+wave*amplitude;
   if(progress>=1){
    animal.position.y=animal.userData.baseY;
    if(animal===lastCountedAnimal) labelSprite.visible=false;
    return false;
   }
  }
  return true;
 });
 renderer.render(scene,camera);
}

function reactToAnswer(kind){
 const shuffled=shuffle(currentAnimals);
 const now=performance.now();
 let completionTime=now;
 shuffled.forEach((critter,position)=>{
  jumpingAnimals=jumpingAnimals.filter(item=>item.animal!==critter);
  critter.visible=true;
  critter.userData.cheerPhase=Math.random()*Math.PI*2;
  const direction=Math.random()<.5?-1:1;
  const start=now+position*25+Math.random()*180;
  const duration=kind==='joy'?3400+Math.random()*400:1900+Math.random()*300;
  completionTime=Math.max(completionTime,start+duration);
  jumpingAnimals.push({
   animal:critter,
   start,
   duration,
   kind:kind==='joy'?'cheer':'faint',
   amplitude:.35+Math.random()*.75,
   cycles:3+Math.floor(Math.random()*3),
   tilt:direction*(kind==='faint'?1.0+Math.random()*.65:.08+Math.random()*.2)
  });
 });
 return completionTime-now;
}

function jumpAnimal(animal,count){
 animal.userData.baseY??=animal.position.y;
 animal.userData.baseRotationX??=animal.rotation.x;
 animal.userData.baseRotationZ??=animal.rotation.z;
 showCountLabel(animal,count);
 jumpingAnimals.push({animal,start:performance.now(),duration:300,kind:'count',amplitude:.8,tilt:0});
}

function playCountingTip(){
 const runId=++tipRunId;
 if('speechSynthesis' in window) speechSynthesis.cancel();
 labelSprite.visible=false;
 lastCountedAnimal=null;
 document.querySelector('#feedback').textContent=allowSound?
  'Számoljunk együtt! Figyeld, ahogy az állatok ugranak!':
  'Figyeld, ahogy az állatok sorban ugranak!';
 let position=0;
 const countNext=()=>{
  if(runId!==tipRunId||position>=currentAnimals.length)return;
  const count=position+1;
  const critter=currentAnimals[position++];
  if(allowSound&&'speechSynthesis' in window){
   const utterance=new SpeechSynthesisUtterance(hungarianNumbers[count]??String(count));
   utterance.lang='hu-HU';
   utterance.rate=1.12;
   utterance.pitch=1.05;
   const voice=speechSynthesis.getVoices().find(item=>item.lang.toLowerCase().startsWith('hu'));
   if(voice) utterance.voice=voice;
   let advanced=false;
   const continueCounting=()=>{
    if(advanced)return;
    advanced=true;
    window.setTimeout(countNext,70);
   };
   jumpAnimal(critter,count);
   utterance.onend=continueCounting;
   utterance.onerror=continueCounting;
   speechSynthesis.speak(utterance);
  }else{
   jumpAnimal(critter,count);
   window.setTimeout(countNext,140);
  }
 };
 countNext();
}

function loadTask(){
 if(index>=10){finish();return;}
 answered=false;
 const task=tasks[index];
 const answer=task.a*task.b;
 document.querySelector('#equation').textContent=`${task.a} × ${task.b} = ?`;
 document.querySelector('#hint').textContent='Számold meg az állatkákat!';
 document.querySelector('#feedback').textContent='Kattints a helyes válaszra!';
 updateDots();
 renderGroups(task.a,task.b);
 const answers=document.querySelector('#answers');
 answers.innerHTML='';
 optionsFor(answer).forEach(value=>{
  const button=document.createElement('button');
  button.className='answer';
  button.textContent=value;
  button.onclick=()=>choose(value,answer);
  answers.append(button);
 });
}

function playAnswerSounds(correct,animationDuration){
 const endAt=performance.now()+animationDuration;
 return new Promise(resolve=>{
  let activeAudio=null;
  let soundsPlayed=0;
  let lastClip=null;
  let stopped=false;
  const finishAfterAnimation=()=>{
   if(stopped)return;
   stopped=true;
   cancelAnswerSounds=null;
   window.setTimeout(resolve,Math.max(0,endAt-performance.now()));
  };
  if(!allowSound){
   finishAfterAnimation();
   return;
  }
  cancelAnswerSounds=()=>{
   activeAudio?.pause();
   activeAudio=null;
   finishAfterAnimation();
  };
  const playNext=()=>{
   if(stopped)return;
   const reaction=correct?'yay':'nay';
   let clip;
   if(correct){
    const choices=[1,2,3].filter(candidate=>candidate!==lastClip);
    clip=choices[Math.floor(Math.random()*choices.length)];
   }else{
    clip=soundsPlayed+1;
   }
   lastClip=clip;
   const audio=new Audio(new URL(`sounds/reactions/${reaction}${clip}.mp3`,document.baseURI));
   activeAudio=audio;
   soundsPlayed++;
   let completed=false;
   const playbackFailed=error=>{
    if(completed||stopped)return;
    completed=true;
    console.warn('Answer reaction sound could not be played.',error);
    finishAfterAnimation();
   };
   audio.onended=()=>{
    if(completed||stopped)return;
    completed=true;
    activeAudio=null;
    if(!correct&&soundsPlayed>=2){
     finishAfterAnimation();
    }else if(soundsPlayed<2||performance.now()<endAt){
     playNext();
    }else{
     stopped=true;
     cancelAnswerSounds=null;
     resolve();
    }
   };
   audio.onerror=()=>playbackFailed(new Error('Reaction sound failed to load.'));
   audio.play().catch(playbackFailed);
  };
  playNext();
 });
}

function choose(value,answer){
 if(answered)return;
 answered=true;
 const correct=value===answer;
 stepResults[index]=value===answer;
 updateDots();
 document.querySelectorAll('.answer').forEach(button=>{
  button.disabled=true;
  button.classList.toggle('is-incorrect',Number(button.textContent)!==answer);
 });
 if(value===answer){
  score+=10;
  document.querySelector('#score').textContent=score;
  document.querySelector('#feedback').textContent='Ügyes vagy!';
  const animationDuration=reactToAnswer('joy');
  playAnswerSounds(correct,animationDuration).then(next);
 }else{
  incorrectGuesses++;
  document.querySelector('#feedback').textContent=`Nem egészen — a helyes válasz: ${answer}.`;
  const animationDuration=reactToAnswer('faint');
  playAnswerSounds(correct,animationDuration).then(next);
 }
}

function next(){index++;loadTask();}
function finish(){
 document.querySelector('#modalTitle').textContent='🎉 Fantasztikus munka!';
 document.querySelector('#modalText').textContent=`Végére értél mind a 10 feladatnak! Pontok: ${score}. Hibás válaszok: ${incorrectGuesses}.`;
 document.querySelector('#modalButton').textContent='Új játék';
 document.querySelector('#overlay').style.display='flex';
}

const soundButton=document.querySelector('#sound');
function updateSoundButton(){
 soundButton.textContent=allowSound?'🔊':'🔇';
 soundButton.title=allowSound?'Magyar számolás be':'Magyar számolás ki';
 soundButton.setAttribute('aria-label',soundButton.title);
}
document.querySelector('#tip').onclick=playCountingTip;
soundButton.onclick=()=>{
 allowSound=!allowSound;
 updateSoundButton();
 if(!allowSound){
  cancelAnswerSounds?.();
  if('speechSynthesis' in window){
   speechSynthesis.cancel();
   tipRunId++;
  }
 }
};
updateSoundButton();

const themeButton=document.querySelector('#theme');
let savedTheme='night';
try{savedTheme=localStorage.getItem('bunnymath-theme')||'night';}catch{}
nightMode=savedTheme==='night';
applyNightMode(nightMode);
themeButton.onclick=()=>{
 applyNightMode(!nightMode);
 try{localStorage.setItem('bunnymath-theme',nightMode?'night':'day');}catch{}
};

document.querySelector('#settings').onclick=()=>{
 document.querySelector('#modalTitle').textContent='Beállítások';
 document.querySelector('#modalText').textContent='A hangszóró gombbal kapcsolhatod ki és be a magyar számolást.';
 document.querySelector('#modalButton').textContent='Vissza a játékhoz';
 document.querySelector('#overlay').style.display='flex';
};
document.querySelector('#modalButton').onclick=()=>{
 document.querySelector('#overlay').style.display='none';
 if(index>=10){
  index=0;
  score=0;
  incorrectGuesses=0;
  stepResults.fill(null);
  document.querySelector('#score').textContent=score;
  tasks=makeTasks();
  loadTask();
 }
};

tasks=makeTasks();
resize();
animate();
addEventListener('resize',()=>{
 resize();
 if(tasks[index]) renderGroups(tasks[index].a,tasks[index].b);
});
loadTask();
