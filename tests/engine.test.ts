import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cards,byId} from '../src/cards.ts';
import {deck,autoDraw,drawAdditional,remainingCards,cardLabel,slots,interpret,layouts,combination} from '../src/engine.ts';
import type {Setup,Layout} from '../src/engine.ts';
import {importRecords} from '../src/storage.ts';
const base:Setup={question:'오늘의 운세',domain:'일상',layout:'center',start:'2026-12-21',end:'2026-12-22',labels:['2026-12-21','2026-12-22']};
test('36 unique cards and image paths',()=>{assert.equal(cards.length,36);assert.equal(new Set(cards.map(c=>c.id)).size,36);assert.equal(new Set(cards.map(c=>c.image)).size,36);assert.match(byId('3-08').image,/mind-mirror.webp$/);assert.equal(byId('3-03').name,'빈방')});
for(const layout of Object.keys(layouts) as Layout[])test(layout+' draws and reads without replacement',()=>{const s={...base,layout};for(let run=0;run<50;run++){const ids:string[]=[];for(let i=0;i<slots(s).length;i++)ids.push(deck(s,ids)[0]);assert.equal(new Set(ids).size,slots(s).length);if(layout==='daily')assert.deepEqual(ids.map(id=>byId(id).category),['event','mind','result']);const r=interpret(s,ids);assert.ok(r.summary);assert.equal(r.observations.length,ids.length)}});
test('dictionary and ordered pairs',()=>{assert.match(combination(byId('2-01'),byId('4-09'),'연락').text,/늦어질/);assert.notEqual(combination(byId('2-08'),byId('4-04'),'일상').text,combination(byId('4-04'),byId('2-08'),'일상').text);assert.match(interpret(base,['2-03','3-08','4-09']).summary,/고민이 길어/);});
test('JSON roundtrip preserves original immutable reading',()=>{const ids=['2-03','3-08','4-09'];const r={id:'r1',at:new Date().toISOString(),setup:base,ids,reading:interpret(base,ids),checks:['미확인','미확인','미확인'],actual:'',memo:''};const restored=importRecords(JSON.stringify({version:1,records:[r]}),[]);assert.deepEqual(restored,[r]);assert.deepEqual(importRecords(JSON.stringify({version:1,records:[r]}),restored),restored);assert.throws(()=>importRecords('{}',[]))});

for(const layout of Object.keys(layouts) as Layout[])test(layout+' automatic draw completes every partial selection',()=>{const setup={...base,layout};for(let run=0;run<20;run++){const full=autoDraw(setup);for(let count=0;count<=full.length;count++){const selected=full.slice(0,count);const original=[...selected];const ids=autoDraw(setup,selected);assert.deepEqual(selected,original);assert.deepEqual(ids.slice(0,count),original);assert.equal(ids.length,slots(setup).length);assert.equal(new Set(ids).size,ids.length);assert.ok(ids.every(id=>cards.some(c=>c.id===id)));if(layout==='daily')assert.deepEqual(ids.map(id=>byId(id).category),['event','mind','result']);assert.ok(interpret(setup,ids).summary)}}});

for(const layout of Object.keys(layouts) as Layout[])test(layout+' additional cards preserve the original reading until deck exhaustion',()=>{
 const setup={...base,layout};const ids=autoDraw(setup);const original=interpret(setup,ids);const baseCount=ids.length;
 if(layout==='event'){assert.equal(deck(setup,[]).length,9);assert.ok(ids.every(id=>byId(id).category==='event'))}
 while(remainingCards(setup,ids).length){const id=drawAdditional(setup,ids);assert.ok(id);assert.ok(!ids.includes(id));ids.push(id);if(layout==='event')assert.equal(byId(id).category,'event');const reading=interpret(setup,ids);assert.equal(reading.summary,original.summary);assert.deepEqual(reading.parts.slice(0,original.parts.length),original.parts);assert.equal(reading.observations.length,ids.length);assert.equal(reading.parts.length,original.parts.length+ids.length-baseCount);assert.equal(cardLabel(setup,ids.length-1),'추가 카드 '+(ids.length-baseCount));}
 assert.equal(ids.length,layout==='event'?9:36);assert.equal(drawAdditional(setup,ids),null);assert.equal(drawAdditional(setup,[]),null);
 const reading=interpret(setup,ids);const record={id:'extra-'+layout,at:new Date().toISOString(),setup,ids,reading,checks:reading.observations.map(()=> '미확인'),actual:'',memo:''};assert.deepEqual(importRecords(JSON.stringify({version:1,records:[record]}),[]),[record]);
});
