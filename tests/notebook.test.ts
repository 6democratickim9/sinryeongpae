import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appendSavedNote,decks,drawCards,saveNote,loadNotes,importNotes,publicNoteText} from '../src/notebook.ts';
import type {Note,DeckKind} from '../src/notebook.ts';
import {appendRecord,saveRecords,loadRecords} from '../src/storage.ts';
import {interpret} from '../src/engine.ts';
const memory=new Map<string,string>();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>memory.set(key,value)},configurable:true});
for(const [kind,size] of Object.entries({tarot:78,lenormand:36,sinryeong:36}))test(kind+' deck draws to exhaustion without repetition',()=>{const k=kind as DeckKind;assert.equal(decks[k].length,size);const first=drawCards(k,3,[],true);const rest=drawCards(k,size-3,first,true);assert.equal(new Set([...first,...rest].map(c=>c.id)).size,size);assert.throws(()=>drawCards(k,1,[...first,...rest]));if(k!=='tarot')assert.ok([...first,...rest].every(c=>!c.reversed))});
test('private notes survive edits and backups without publishing private fields',()=>{memory.clear();const n:Note={id:'note-1',kind:'tarot',question:'질문',cards:drawCards('tarot',3),interpretation:'해석',actual:'비밀 결과',memo:'비밀 메모',at:new Date().toISOString()};saveNote(n);saveNote({...n,interpretation:'수정된 해석'});assert.equal(loadNotes().length,1);assert.equal(loadNotes()[0].interpretation,'수정된 해석');assert.ok(!publicNoteText(n).includes('비밀'));const raw=JSON.stringify({version:1,notes:loadNotes()});importNotes(raw);assert.equal(loadNotes().length,1);assert.throws(()=>importNotes(JSON.stringify({version:1,notes:[{...n,cards:[{id:'missing'}]}]})));assert.equal(loadNotes().length,1)});
test('legacy records remain editable without losing checks or original cards',()=>{memory.clear();const setup={question:'기존 질문',domain:'일상' as const,layout:'center' as const,start:'2026-12-23',end:'2026-12-23',labels:[]};const ids=['2-03','3-08','4-09'];const record={id:'old',at:new Date().toISOString(),setup,ids,reading:interpret(setup,ids),checks:['일치' as const,'미확인' as const,'미확인' as const],actual:'사건',memo:'메모'};saveRecords([record]);const note=loadNotes()[0];saveNote({...note,interpretation:'새 해석'});const restored=loadRecords()[0];assert.equal(restored.reading.summary,'새 해석');assert.deepEqual(restored.checks,record.checks);assert.deepEqual(restored.ids,record.ids);assert.equal(loadNotes().length,1)});

test('saved draws append to the same note and preserve edits until exhaustion',()=>{
 memory.clear();const n:Note={id:'live',kind:'tarot',question:'질문',cards:drawCards('tarot',3,[],true),interpretation:'수정한 해석',actual:'실제 결과',memo:'메모',at:new Date().toISOString()};saveNote(n);
 let current=n;while(current.cards.length<78){current=appendSavedNote(n.id,current.cards,true);assert.deepEqual(current.cards.slice(0,n.cards.length),n.cards);assert.equal(current.memo,n.memo);assert.equal(current.actual,n.actual);assert.equal(current.interpretation,n.interpretation);assert.equal(current.at,n.at)}
 assert.equal(loadNotes().length,1);assert.equal(new Set(current.cards.map(c=>c.id)).size,78);assert.throws(()=>appendSavedNote(n.id,current.cards));assert.throws(()=>appendSavedNote('other',n.cards));assert.throws(()=>appendSavedNote(n.id,n.cards));
});
test('failed persistence leaves saved cards unchanged',()=>{
 memory.clear();const n:Note={id:'live',kind:'lenormand',question:'질문',cards:drawCards('lenormand',1),interpretation:'해석',actual:'',memo:'',at:new Date().toISOString()};saveNote(n);
 const original=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota')};try{assert.throws(()=>appendSavedNote(n.id,n.cards));assert.deepEqual(loadNotes()[0],n)}finally{localStorage.setItem=original}
});
test('saved event reading keeps edited summary, checks and private fields on additional draws',()=>{
 const setup={question:'사건',domain:'일상' as const,layout:'event' as const,start:'2026-12-27',end:'2026-12-27',labels:[]};const ids=['2-01'];const record={id:'event',at:new Date().toISOString(),setup,ids,reading:{...interpret(setup,ids),summary:'직접 수정'},checks:['일치' as const],actual:'실제',memo:'메모'};
 const next=appendRecord(record);assert.equal(next.id,record.id);assert.equal(next.at,record.at);assert.equal(next.reading.summary,'직접 수정');assert.equal(next.actual,'실제');assert.equal(next.memo,'메모');assert.deepEqual(next.checks,['일치','미확인']);assert.equal(next.ids[0],ids[0]);assert.equal(new Set(next.ids).size,2);assert.equal(next.reading.observations.length,2);assert.equal(record.ids.length,1);
});
