// Load the game module with the configurable multiplication-table range.
// Keep app.js as the source of the game and add the settings UI in its scope.
const response = await fetch('./app.js');
if (!response.ok) throw new Error(`Could not load game code (${response.status})`);
let source = await response.text();

const fixedRange = 'for(const base of [2,3]) for(let n=1;n<=10;n++)';
const resultsDeclaration = 'const stepResults=Array(10).fill(null);';
if (!source.includes(fixedRange) || !source.includes(resultsDeclaration)) {
  throw new Error('The game code changed; update the multiplication settings integration.');
}

source = source.replace(resultsDeclaration, `${resultsDeclaration}
let highestMultiplicationBase=3;
let taskBaseLimit=3;`);
source = source.replace(
  fixedRange,
  'for(let base=2;base<=highestMultiplicationBase;base++) for(let n=1;n<=10;n++)'
);

// The count array is zero-indexed; the sound map starts at number 1.
source = source.replace(
  'new SpeechSynthesisUtterance(hungarianNumbers[count]??String(count))',
  'Object.assign(new SpeechSynthesisUtterance(hungarianNumbers[count-1]??String(count)),{number:count})'
);
source = source.replace(
  'new SpeechSynthesisUtterance(hungarianNumbers[answer]??String(answer))',
  'Object.assign(new SpeechSynthesisUtterance(hungarianNumbers[answer-1]??String(answer)),{number:answer})'
);
// Slow the visual count slightly when sound is disabled.
source = source.replace(
  'window.setTimeout(countNext,140);',
  'window.setTimeout(countNext,220);'
);

// Reset touch state whenever the game replaces the current animals.
source = source.replace(
  'function clearWorld(){',
  'function clearWorld(){ animalTouchInProgress=false;'
);

// Register settings handlers in app.js's module scope so they can update its
// task-generation state directly.
source += `
const multiplicationSetting=document.querySelector('#multiplicationSetting');
const maxMultiplicationBase=document.querySelector('#maxMultiplicationBase');
const maxMultiplicationBaseValue=document.querySelector('#maxMultiplicationBaseValue');
const modalButton=document.querySelector('#modalButton');
const settingsButton=document.querySelector('#settings');
settingsButton.onclick=()=>{
 document.querySelector('#modalTitle').textContent='Beállítások';
 document.querySelector('#modalText').textContent='Válaszd ki, meddig gyakoroljatok szorzótáblát. A hangszóró gombbal kapcsolhatod ki és be a magyar számolást.';
 multiplicationSetting.hidden=false;
 maxMultiplicationBase.value=highestMultiplicationBase;
 maxMultiplicationBaseValue.textContent=highestMultiplicationBase;
 modalButton.textContent='Vissza a játékhoz';
 document.querySelector('#overlay').style.display='flex';
};
maxMultiplicationBase.oninput=()=>{
 highestMultiplicationBase=Number(maxMultiplicationBase.value);
 maxMultiplicationBaseValue.textContent=highestMultiplicationBase;
 modalButton.textContent=highestMultiplicationBase===taskBaseLimit?'Vissza a játékhoz':'Új játék indítása';
};
modalButton.onclick=()=>{
 document.querySelector('#overlay').style.display='none';
 multiplicationSetting.hidden=true;
 if(highestMultiplicationBase!==taskBaseLimit||index>=10){
  index=0;
  score=0;
  incorrectGuesses=0;
  stepResults.fill(null);
  document.querySelector('#score').textContent=score;
  taskBaseLimit=highestMultiplicationBase;
  tasks=makeTasks();
  loadTask();
 }
};
`;

// Let a tap or click identify the animal and give it a jump, spoken count, and
// short shrink-away animation. Use var so clearWorld can reset it before this
// appended code has executed during initial task setup.
source += `
var animalTouchInProgress=false;
const animalTouchRaycaster=new THREE.Raycaster();
const animalTouchPointer=new THREE.Vector2();
canvas.addEventListener('pointerdown',event=>{
 if(answered||animalTouchInProgress)return;
 const bounds=canvas.getBoundingClientRect();
 animalTouchPointer.x=((event.clientX-bounds.left)/bounds.width)*2-1;
 animalTouchPointer.y=-((event.clientY-bounds.top)/bounds.height)*2+1;
 animalTouchRaycaster.setFromCamera(animalTouchPointer,camera);
 const hit=animalTouchRaycaster.intersectObjects(currentAnimals,true)[0];
 let critter=hit?.object;
 while(critter&&!currentAnimals.includes(critter))critter=critter.parent;
 if(!critter||critter.userData.touched)return;
 const count=currentAnimals.indexOf(critter)+1;
 if(count<1)return;
 animalTouchInProgress=true;
 critter.userData.touched=true;
 tipRunId++;
 if('speechSynthesis' in window)speechSynthesis.cancel();
 jumpingAnimals=[];
 labelSprite.visible=false;
 lastCountedAnimal=null;
 currentAnimals.forEach(animal=>{
  animal.position.y=animal.userData.baseY??animal.position.y;
  animal.rotation.x=animal.userData.baseRotationX??animal.rotation.x;
  animal.rotation.z=animal.userData.baseRotationZ??animal.rotation.z;
 });
 const baseY=critter.userData.baseY??critter.position.y;
 const baseRotationZ=critter.userData.baseRotationZ??critter.rotation.z;
 const jumpStarted=performance.now();
 const jump=now=>{
  if(!critter.parent){animalTouchInProgress=false;return;}
  const progress=Math.min((now-jumpStarted)/520,1);
  critter.position.y=baseY+Math.sin(progress*Math.PI)*1.05;
  critter.rotation.z=baseRotationZ+Math.sin(progress*Math.PI)*.12;
  if(progress<1){requestAnimationFrame(jump);return;}
  critter.position.y=baseY;
  critter.rotation.z=baseRotationZ;
  const disappear=()=>{
   const shrinkStarted=performance.now();
   const originalScale=critter.scale.x;
   const shrink=now=>{
    if(!critter.parent){animalTouchInProgress=false;return;}
    const progress=Math.min((now-shrinkStarted)/240,1);
    critter.scale.setScalar(originalScale*(1-progress));
    if(progress<1){requestAnimationFrame(shrink);return;}
    critter.visible=false;
    animalTouchInProgress=false;
   };
   requestAnimationFrame(shrink);
  };
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){
   disappear();
   return;
  }
  const utterance=Object.assign(
   new SpeechSynthesisUtterance(hungarianNumbers[count-1]??String(count)),
   {number:count}
  );
  utterance.lang='hu-HU';
  utterance.rate=1.12;
  utterance.pitch=1.05;
  const voice=speechSynthesis.getVoices().find(item=>item.lang.toLowerCase().startsWith('hu'));
  if(voice)utterance.voice=voice;
  utterance.onend=disappear;
  utterance.onerror=disappear;
  speechSynthesis.speak(utterance);
 };
 requestAnimationFrame(jump);
});
`;

const moduleUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
try {
  await import(moduleUrl);
} finally {
  URL.revokeObjectURL(moduleUrl);
}
