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

const moduleUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
try {
  await import(moduleUrl);
} finally {
  URL.revokeObjectURL(moduleUrl);
}
