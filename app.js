import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2.5));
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

scene.add(new THREE.HemisphereLight(0xfff4d8,0x647d3f,2.1));
const sun=new THREE.DirectionalLight(0xfff1d2,2.4);
sun.position.set(-7,15,10);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
scene.add(sun);

const ground=new THREE.Mesh(
 new THREE.PlaneGeometry(100,100),
 new THREE.MeshStandardMaterial({color:0x9fbd62,roughness:1})
);
ground.rotation.x=-Math.PI/2;
ground.position.y=-.12;
ground.receiveShadow=true;
scene.add(ground);

function mat(color,rough=.8){
 return new THREE.MeshStandardMaterial({color,roughness:rough});
}

const mats={
 white:mat(0xf7eee0),pink:mat(0xe99eaa),dark:mat(0x28252b),
 black:mat(0x171719),brown:mat(0x98602e),tan:mat(0xc38a4c),
 orange:mat(0xe8752d),yellow:mat(0xffcf35),gray:mat(0x85858a),
 belly:mat(0xffe6c6),eye:mat(0x151313),
 grass:mat(0x83a83e),edge:mat(0x688d36)
};

function sphere(parent,m,x,y,z,sx,sy=sx,sz=sx){
 const o=new THREE.Mesh(new THREE.SphereGeometry(1,20,16),m);
 o.position.set(x,y,z);
 o.scale.set(sx,sy,sz);
 o.castShadow=true;
 o.receiveShadow=true;
 parent.add(o);
 return o;
}

function animal(type){
 const g=new THREE.Group();
 const body=
  type==='panda'||type==='bunny'?mats.white:
  type==='fox'?mats.orange:
  type==='chick'?mats.yellow:
  type==='cat'?mats.gray:mats.brown;

 sphere(g,body,0,.52,0,.42,.48,.34);
 sphere(g,body,0,1.08,0,.39,.39,.34);
 sphere(g,mats.belly,0,.48,.285,.25,.31,.09);

 if(type==='bunny'){
  for(const x of [-.19,.19]){
   sphere(g,body,x,1.67,0,.12,.42,.12);
   sphere(g,mats.pink,x,1.68,.105,.065,.30,.035);
  }
 }
 if(type==='bear'){
  for(const x of [-.29,.29]) sphere(g,body,x,1.37,0,.17,.17,.14);
 }
 if(type==='cat'||type==='fox'){
  for(const x of [-.25,.25]){
   const ear=new THREE.Mesh(new THREE.ConeGeometry(.17,.38,4),body);
   ear.position.set(x,1.45,0);
   ear.rotation.z=x<0?.18:-.18;
   ear.castShadow=true;
   g.add(ear);
  }
 }
 if(type==='panda'){
  for(const x of [-.29,.29]) sphere(g,mats.dark,x,1.35,0,.16,.17,.13);
 }
 if(type==='chick') sphere(g,mats.orange,0,.95,.37,.11,.07,.07);

 for(const x of [-.14,.14]){
  sphere(g,type==='panda'?mats.dark:mats.eye,x,1.13,.30,.055,.07,.035);
  sphere(g,mats.white,x-.015,1.16,.33,.018,.02,.012);
 }
 sphere(g,type==='fox'?mats.belly:mats.brown,0,.98,.34,.11,.09,.08);
 sphere(g,mats.dark,0,.98,.405,.045,.04,.025);

 if(type==='chick'){
  for(const x of [-.18,.18]) sphere(g,mats.orange,x,.18,.05,.09,.13,.09);
 }else{
  for(const x of [-.2,.2]) sphere(g,mats.dark,x,.15,.02,.13,.16,.15);
 }
 return g;
}

const animalTypes=['bunny','cat','fox','panda','bear','chick'];
const hungarianNumbers=['egy','kettő','három','négy','öt','hat','hét','nyolc','kilenc','tíz','tizenegy','tizenkettő','tizenhárom','tizennégy','tizenöt','tizenhat','tizenhét','tizennyolc','tizenkilenc','húsz','huszonegy','huszonkettő','huszonhárom','huszonnégy','huszonöt','huszonhat','huszonhét','huszonnyolc','huszonkilenc','harminc'];
let islands=[];
let currentAnimals=[];
let jumpingAnimals=[];
let tipRunId=0;
let tasks=[];
let index=0;
let score=0;
let answered=false;
let allowSound=true;

function shuffle(array){
 const result=[...array];
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}

function clearWorld(){
 for(const o of islands) scene.remove(o);
 islands=[];
 currentAnimals=[];
 jumpingAnimals=[];
 tipRunId++;
 if('speechSynthesis' in window) speechSynthesis.cancel();
}

function makeIsland(x,z,count){
 const group=new THREE.Group();
 group.position.set(x,0,z);
 scene.add(group);
 islands.push(group);

 const radius=count>=7?2.45:2.1;
 const base=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.58,48),mats.edge);
 base.position.y=.18;
 base.castShadow=true;
 base.receiveShadow=true;
 group.add(base);

 const top=new THREE.Mesh(new THREE.CylinderGeometry(radius-.03,radius-.03,.12,48),mats.grass);
 top.position.y=.51;
 top.receiveShadow=true;
 group.add(top);

 for(let k=0;k<12;k++){
  const a=Math.random()*Math.PI*2;
  const r=Math.random()*(radius-.3);
  sphere(group,k%3?mats.yellow:mats.white,Math.cos(a)*r,.59,Math.sin(a)*r,.045,.025,.045);
 }

 for(let j=0;j<count;j++){
  const ring=count===1?0:count<=3?.83:count<=5?1.05:1.27;
  const angle=(j/count)*Math.PI*2+Math.PI/2;
  // Put a pair across the island's width, rather than one behind the other.
  const x=count===2?(j===0?-ring:ring):Math.cos(angle)*ring;
  const z=count===2?0:Math.sin(angle)*ring;
  const critter=animal(animalTypes[Math.floor(Math.random()*animalTypes.length)]);
  critter.position.set(x,.59,z);
  critter.userData.baseY=.59;
  critter.rotation.y=Math.atan2(-critter.position.x,4-critter.position.z);
  const scale=count>=7?.83:count>=5?.9:1;
  critter.scale.setScalar(scale);
  group.add(critter);
  currentAnimals.push(critter);
 }
 return group;
}

function renderGroups(a,b){
 clearWorld();
 const mobile=window.innerWidth<=760;
 const islandCount=a;
 const animalsPerIsland=b;
 // A wider mobile grid uses the available landscape-shaped canvas better,
 // keeping many islands from stacking into a tall, tiny-looking column.
 const cols=mobile
  ?Math.min(islandCount,4,Math.ceil(Math.sqrt(islandCount*1.8)))
  :islandCount<=3?islandCount:Math.min(4,Math.ceil(Math.sqrt(islandCount*1.35)));
 const rows=Math.ceil(islandCount/cols);
 const spacingX=mobile?4.25:(islandCount>=8?4.7:5.25);
 const spacingZ=mobile?4.1:5.0;
 const startX=-(cols-1)*spacingX/2;
 const startZ=-(rows-1)*spacingZ/2;

 for(let i=0;i<islandCount;i++){
  const c=i%cols;
  const r=Math.floor(i/cols);
  const island=makeIsland(startX+c*spacingX,startZ+r*spacingZ,animalsPerIsland);
  if(mobile) island.scale.setScalar(.8);
 }

 const width=Math.max((cols-1)*spacingX+4.8,5);
 const depth=Math.max((rows-1)*spacingZ+4.8,5);
 const fov=mobile?35:37;
 camera.fov=fov;
 const aspect=canvas.clientWidth/canvas.clientHeight;
 const vFov=THREE.MathUtils.degToRad(fov);
 const distanceHeight=(depth/2)/Math.tan(vFov/2);
 const distanceWidth=(width/2)/(Math.tan(vFov/2)*aspect);
 const distance=Math.max(distanceHeight,distanceWidth)*1.18;
 camera.position.set(0,distance*.75,distance);
 camera.lookAt(0,.5,0);
 camera.updateProjectionMatrix();
}

function makeTasks(){
 const first=[];
 const second=[];
 for(const base of [2,3]){
  for(let n=1;n<=10;n++){
   first.push({a:base,b:n});
   second.push({a:n,b:base});
  }
 }
 const chosen=[...shuffle(first).slice(0,5),...shuffle(second).slice(0,5)];
 return shuffle(chosen);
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
 document.querySelector('#dots').innerHTML=Array.from({length:10},(_,i)=>
  `<span class="dot ${i<index?'done':i===index?'current':''}"></span>`
 ).join('');
}

function resize(){
 const mobile=window.innerWidth<=760;
 if(mobile){
  canvas.style.top='20%';
  canvas.style.height='44%';
 }else{
  canvas.style.top='0';
  canvas.style.height='100%';
 }
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
 camera.aspect=canvas.clientWidth/canvas.clientHeight;
 camera.updateProjectionMatrix();
}

function animate(){
 requestAnimationFrame(animate);
 const now=performance.now();
 jumpingAnimals=jumpingAnimals.filter(({animal,start,duration})=>{
  const progress=(now-start)/duration;
  if(progress>=1){
   animal.position.y=animal.userData.baseY;
   return false;
  }
  animal.position.y=animal.userData.baseY+Math.sin(progress*Math.PI)*.8;
  return true;
 });
 renderer.render(scene,camera);
}

function jumpAnimal(animal){
 animal.userData.baseY??=animal.position.y;
 jumpingAnimals.push({animal,start:performance.now(),duration:520});
}

function playCountingTip(){
 const runId=++tipRunId;
 if('speechSynthesis' in window) speechSynthesis.cancel();
 document.querySelector('#feedback').textContent=allowSound
  ?'Számoljunk együtt! Figyeld, ahogy az állatok ugranak!'
  :'Figyeld, ahogy az állatok sorban ugranak!';

 let position=0;
 const countNext=()=>{
  if(runId!==tipRunId||position>=currentAnimals.length)return;
  const animal=currentAnimals[position];
  const word=hungarianNumbers[position]??String(position+1);
  position++;
  if(allowSound&&'speechSynthesis' in window){
   const utterance=new SpeechSynthesisUtterance(word);
   utterance.lang='hu-HU';
   utterance.rate=.85;
   const voices=speechSynthesis.getVoices();
   utterance.voice=voices.find(voice=>voice.lang.toLowerCase().startsWith('hu'))??null;
   utterance.onstart=()=>jumpAnimal(animal);
   utterance.onend=countNext;
   utterance.onerror=()=>{
    jumpAnimal(animal);
    window.setTimeout(countNext,650);
   };
   speechSynthesis.speak(utterance);
  }else{
   jumpAnimal(animal);
   window.setTimeout(countNext,650);
  }
 };
 countNext();
}

function loadTask(){
 if(index>=10){finish();return;}
 answered=false;
 const t=tasks[index];
 const answer=t.a*t.b;
 document.querySelector('#equation').textContent=`${t.a} × ${t.b} = ?`;
 document.querySelector('#hint').textContent='Számold meg az állatkákat!';
 document.querySelector('#feedback').textContent='Kattints a helyes válaszra!';
 document.querySelector('#yayText').textContent='SZUPER!';
 updateDots();
 renderGroups(t.a,t.b);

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

function choose(value,answer){
 if(answered)return;
 if(value===answer){
  answered=true;
  score+=10;
  document.querySelector('#score').textContent=score;
  document.querySelector('#feedback').textContent='Ügyes vagy! ⭐';
  document.querySelector('#yayText').textContent='ÜGYES VAGY!';
  document.querySelectorAll('.answer').forEach(button=>{button.disabled=true;});
  setTimeout(next,900);
 }else{
  document.querySelector('#feedback').textContent='Majdnem! Próbáld újra, vagy lépj tovább!';
  document.querySelector('#yayText').textContent='MENNI FOG!';
 }
}

function next(){
 index++;
 loadTask();
}

function finish(){
 document.querySelector('#modalTitle').textContent='🎉 Fantasztikus munka!';
 document.querySelector('#modalText').textContent=`Végére értél mind a 10 feladatnak! Összegyűjtött pontok: ${score}`;
 document.querySelector('#modalButton').textContent='Új játék';
 document.querySelector('#overlay').style.display='flex';
}

document.querySelector('#tip').onclick=playCountingTip;

document.querySelector('#sound').onclick=()=>{
 allowSound=!allowSound;
 document.querySelector('#sound').textContent=allowSound?'🔊':'🔇';
 if(!allowSound&&'speechSynthesis' in window) speechSynthesis.cancel();
};

document.querySelector('#settings').onclick=()=>{
 document.querySelector('#modalTitle').textContent='Beállítások';
 document.querySelector('#modalText').textContent='A hangszóró gombbal kapcsolhatod ki és be a játék hangját.';
 document.querySelector('#modalButton').textContent='Vissza a játékhoz';
 document.querySelector('#overlay').style.display='flex';
};

document.querySelector('#modalButton').onclick=()=>{
 document.querySelector('#overlay').style.display='none';
 if(index>=10){
  index=0;
  score=0;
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
