import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
const source=readFileSync(new URL('public/cards.js',root),'utf8')+'\n'+readFileSync(new URL('public/app.js',root),'utf8');
function run(code:string){
 const nodes:Record<string,any>={},memory=new Map<string,string>();
 const document={body:{},querySelectorAll:()=>[],querySelector:(s:string)=>nodes[s]??={value:'',showModal(){},focus(){},select(){},setSelectionRange(){}}};
 const context={document,window:{scrollTo(){}},localStorage:{getItem:(k:string)=>memory.get(k),setItem:(k:string,v:string)=>memory.set(k,v)},assert,structuredClone,setTimeout:()=>0,clearTimeout(){},navigator:{clipboard:{writeText:async()=>{throw Error('denied')}}}};
 return vm.runInNewContext(source+'\n;\n'+code,context);
}
test('v6 assets exactly match 60 unchanged original ZIP site files',()=>{
 const hashes=JSON.parse(readFileSync(new URL('tests/v6-assets.json',root),'utf8'));
 assert.equal(Object.keys(hashes).length,62);
 for(const [path,hash] of Object.entries(hashes).filter(([p])=>!['public/app.js','public/style.css'].includes(p)))assert.equal(createHash('sha256').update(readFileSync(new URL(path,root))).digest('hex'),hash,path);
});
test('v6 every layout and group draws valid unique cards and supports repeated assists',()=>run(`
 for(const mode of Object.keys(modes)){
  for(const group of mode==='한 장 뽑기'?['전체',...groups,'기운패']:['전체']){
   reset();$('#mode').value=mode;$('#group').value=group;$('#extra').checked=true;
   $('#start').onsubmit({preventDefault(){}});
   while(reading.ids.length<reading.slots.length){const i=reading.ids.length;const eligible=pool(reading.slots[i],reading.ids);pick(0);assert(eligible.includes(reading.ids[i]))}
   const base=reading.ids.join();assist(0);assert(deck.length>0);
   delete reading.target;deck=[];render();assert.equal(reading.ids.join(),base);
   assist(0);pick(0);assist(0);pick(0);
   assert.equal(reading.targets.join(),'0,0');assert.equal(new Set(reading.ids).size,reading.ids.length);
  }
 }
`));
test('v6 random modes and assists exhaust the deck without repeating or overwriting saved records',()=>run(`
 randomDraw(1);assert.equal(reading.ids.length,1);
 randomDraw(0);assert(reading.ids.length>=1&&reading.ids.length<=54);
 $('#count').value='3';randomDraw(-1);reading.q='질문';reading.note='개인 메모';save();
 const id=reading.id;while(reading.ids.length<54)assist(0);
 assert.equal(new Set(reading.ids).size,54);assist(0);assert.equal(reading.ids.length,54);
 save();assert.equal(logs.length,1);assert.equal(logs[0].id,id);
 reading=structuredClone(logs[0]);deck=[];render();assert.equal(reading.note,'개인 메모');
 assert(!makePrompt(reading).includes('개인 메모'));
 for(const value of ['0','55','1.5','bad']){reset();$('#count').value=value;randomDraw(-1);assert.equal(reading,null)}
`));
test('v6 old single-assist records retain their target and manual copy works when denied',async()=>run(`
 (async()=>{
 reading={id:1,q:'<img>',mode:'자유 배열',slots:['배경','주제','보충'],ids:['01','02','03','04'],target:1,note:'',extra:true};deck=[];render();
 assert.equal(reading.targets.join(),'1');assert.equal(reading.target,undefined);
 assert(main.innerHTML.includes('&lt;img&gt;'));assert(makePrompt(reading).includes('2번의 보조패 1'));
 $('#promptText').value=makePrompt(reading);await copyReading();
 assert.equal($('#promptDetails').open,true);assert($('#copyStatus').textContent.includes('자동 복사가 차단'));
 })()
`));

test('position and repeated assist meanings stay attached through save and prompt edits',()=>run(`
 $('#count').value='3';planRandom(-1);assert.equal(reading,null);slotDraft=['현재','상대','조언'];finishRandom();
 assert.equal(reading.slotMeanings.join(),'현재,상대,조언');
 updateMeaning('assistDrafts',1,'상대 행동');assist(1);updateMeaning('assistDrafts',0,'현재 원인');assist(0);
 assert.equal(reading.targets.join(),'1,0');assert.equal(reading.assistMeanings.join(),'상대 행동,현재 원인');
 updateMeaning('assistMeanings',0,'수정한 행동');assert(makePrompt(reading).includes('수정한 행동'));
 updateMeaning('slotMeanings',0,'<img src=x>');render();assert(main.innerHTML.includes('&lt;img src=x&gt;'));
 save();reading=structuredClone(logs[0]);render();assert.equal(reading.slotMeanings[0],'<img src=x>');assert.equal(reading.assistMeanings[1],'현재 원인');
`));

test('batch random assists preserve per-card meanings, order and remaining-deck bounds',()=>run(`
 randomDraw(1);setAssistCount(0,'3');updateMeaning('assistDrafts',0,'첫 이유');setBatchMeaning(0,1,'두 번째');setBatchMeaning(0,2,'세 번째');assist(0);
 assert.equal(reading.ids.length,4);assert.equal(new Set(reading.ids).size,4);assert.equal(reading.targets.join(),'0,0,0');assert.equal(reading.assistMeanings.join(),'첫 이유,두 번째,세 번째');assert.equal(reading.target,undefined);
 save();reading=structuredClone(logs[0]);render();assert(makePrompt(reading).includes('1번의 보조패 3'));assert(makePrompt(reading).includes('세 번째'));
 for(const value of ['0','51','1.5','bad']){setAssistCount(0,value);assist(0);assert.equal(reading.ids.length,4)}
 setAssistCount(0,'50');assist(0);assert.equal(reading.ids.length,54);assert.equal(new Set(reading.ids).size,54);
`));
test('manual batch assists stay in the chosen group and cancellation keeps selected cards only',()=>run(`
 reset();$('#mode').value='사건패만';$('#extra').checked=true;$('#start').onsubmit({preventDefault(){}});pick(0);
 setAssistCount(0,'3');updateMeaning('assistDrafts',0,'첫 번째');setBatchMeaning(0,1,'두 번째');assist(0);pick(0);
 assert.equal(reading.ids.length,2);assert.equal(reading.assistQueue.length,2);assert.equal(reading.assistMeanings[0],'첫 번째');
 cancelAssist();assert.equal(reading.target,undefined);assert.equal(reading.ids.length,2);assert.equal(deck.length,0);
 setAssistCount(0,'2');assist(0);pick(0);pick(0);assert.equal(reading.target,undefined);assert.equal(reading.ids.length,4);assert(reading.ids.every(n=>card(n).group==='사건패'));assert.equal(new Set(reading.ids).size,4);
`));
