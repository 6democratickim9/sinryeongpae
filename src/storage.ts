import {drawAdditional,interpret} from './engine.ts';
import type {Setup,Reading} from './engine.ts';
export const statuses=['미확인','일치','부분 일치','불일치','해당 없음'] as const;
export type Status=typeof statuses[number];
export type RecordItem={id:string;at:string;setup:Setup;ids:string[];reading:Reading;checks:Status[];actual:string;memo:string};
const KEY='sinryeongpae.records.v1';
export function loadRecords():RecordItem[]{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}}
export function saveRecords(records:RecordItem[]){localStorage.setItem(KEY,JSON.stringify(records))}
export function exportRecords(records:RecordItem[]){const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,records},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='sinryeongpae-records.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function importRecords(raw:string,current:RecordItem[]){const data=JSON.parse(raw);if(data.version!==1||!Array.isArray(data.records))throw Error('지원하지 않는 파일입니다.');const ids=new Set(current.map(r=>r.id));for(const r of data.records){if(typeof r.id!=='string'||typeof r.at!=='string'||typeof r.setup?.question!=='string'||!Array.isArray(r.ids)||!r.ids.every((id:unknown)=>typeof id==='string'&&/^[1-4]-0[1-9]$/.test(id))||typeof r.reading?.summary!=='string'||!Array.isArray(r.reading?.observations)||!Array.isArray(r.reading?.parts)||!Array.isArray(r.reading?.themes)||!Array.isArray(r.checks)||r.checks.length!==r.reading.observations.length||!r.checks.every((s:Status)=>statuses.includes(s)))throw Error('잘못된 기록 형식입니다.');}return [...current,...data.records.filter((r:RecordItem)=>{if(ids.has(r.id))return false;ids.add(r.id);return true})]}

export function appendRecord(record:RecordItem):RecordItem{
 const id=drawAdditional(record.setup,record.ids);
 if(!id)throw Error('추가로 뽑을 카드가 없습니다.');
 const ids=[...record.ids,id],generated=interpret(record.setup,ids);
 return {...record,ids,reading:{...generated,summary:record.reading.summary,observations:[...record.reading.observations,...generated.observations.slice(record.reading.observations.length)]},checks:[...record.checks,'미확인']};
}
