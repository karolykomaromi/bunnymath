// Load the game module with the configurable multiplication-table range.
// Keep the game implementation in app.js and replace only its fixed range.
const response = await fetch('./app.js');
if (!response.ok) throw new Error(`Could not load game code (${response.status})`);
let source = await response.text();
const fixedRange = 'for(const base of [2,3]) for(let n=1;n<=10;n++)';
if (!source.includes(fixedRange)) {
  throw new Error('The game code changed; update the multiplication settings integration.');
}
source = source.replace(
  'const stepResults=Array(10).fill(null);',
  'const stepResults=Array(10).fill(null);\nlet highestMultiplicationBase=3;\nlet taskBaseLimit=3;\nlet modalMode="settings";'
);
source = source.replace(fixedRange, 'for(let base=2;base<=highestMultiplicationBase;base++) for(let n=1;n<=10;n++)');
source = source.replace(
  "document.querySelector('#settings').onclick=()=>{\n document.querySelector('#modalTitle').textContent='Beállítások';\n document.querySelector('#modalText').textContent='A hangszóró gombbal kapcsolhatod ki és be a magyar számolást.';\n document.querySelector('#modalButton').textContent='Vissza a játékhoz';\n document.querySelector('#overlay').style.display='flex';\n};",
  "document.querySelector('#settings').onclick=()=>{\n modalMode='settings';\n document.querySelector('#modalTitle').textContent='Beállítások';\n document.querySelector('#modalText').textContent='Válaszd ki, meddig gyakoroljatok szorzótáblát. A hangszóró gombbal kapcsolhatod ki és be a magyar számolást.';\n document.querySelector('#multiplicationSetting').hidden=false;\n document.querySelector('#maxMultiplicationBase').value=highestMultiplicationBase;\n document.querySelector('#maxMultiplicationBaseValue').textContent=highestMultiplicationBase;\n document.querySelector('#modalButton').textContent='Vissza a játékhoz';\n document.querySelector('#overlay').style.display='flex';\n};\nconst baseSlider=document.querySelector('#maxMultiplicationBase');\nbaseSlider.addEventListener('input',()=>{\n highestMultiplicationBase=Number(baseSlider.value);\n document.querySelector('#maxMultiplicationBaseValue').textContent=highestMultiplicationBase;\n document.querySelector('#modalButton').textContent=highestMultiplicationBase===taskBaseLimit?'Vissza a játékhoz':'Új játék indítása';\n});"
);
source = source.replace(
  "document.querySelector('#modalButton').onclick=()=>{\n document.querySelector('#overlay').style.display='none';\n if(index>=10){\n  index=0;\n  score=0;\n  incorrectGuesses=0;\n  stepResults.fill(null);\n  document.querySelector('#score').textContent=score;\n  tasks=makeTasks();\n  loadTask();\n }\n};",
  "document.querySelector('#modalButton').onclick=()=>{\n document.querySelector('#overlay').style.display='none';\n document.querySelector('#multiplicationSetting').hidden=true;\n if(modalMode==='settings'&&highestMultiplicationBase!==taskBaseLimit){\n  index=0; score=0; incorrectGuesses=0; stepResults.fill(null);\n  document.querySelector('#score').textContent=score;\n  taskBaseLimit=highestMultiplicationBase; tasks=makeTasks(); loadTask();\n }else if(modalMode==='finish'){\n  index=0; score=0; incorrectGuesses=0; stepResults.fill(null);\n  document.querySelector('#score').textContent=score;\n  taskBaseLimit=highestMultiplicationBase; tasks=makeTasks(); loadTask();\n }\n};"
);
source = source.replace(
  "function finish(){\n document.querySelector('#modalTitle').textContent='🎉 Fantasztikus munka!';",
  "function finish(){\n modalMode='finish';\n document.querySelector('#multiplicationSetting').hidden=true;\n document.querySelector('#modalTitle').textContent='🎉 Fantasztikus munka!';"
);
source = source.replace('tasks=makeTasks();\nresize();', 'taskBaseLimit=highestMultiplicationBase;\ntasks=makeTasks();\nresize();');
const moduleUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
try {
  await import(moduleUrl);
} finally {
  URL.revokeObjectURL(moduleUrl);
}
