import {cards as spiritCards} from './cards.ts';
import {shuffle} from './engine.ts';
import {loadRecords,saveRecords} from './storage.ts';
export type DeckKind='sinryeong'|'tarot'|'lenormand';
export const deckNames:Record<DeckKind,string>={sinryeong:'신령패',tarot:'타로',lenormand:'레노먼드'};
export type NoteCard={id:string;name:string;meaning:string;reversed?:boolean;image?:string};
const majors=['바보|새로운 시작 · 자유','마법사|실행 · 가능성','여사제|직관 · 내면','여황제|풍요 · 돌봄','황제|질서 · 책임','교황|전통 · 배움','연인|관계 · 선택','전차|의지 · 전진','힘|용기 · 인내','은둔자|성찰 · 탐구','운명의 수레바퀴|변화 · 순환','정의|균형 · 판단','매달린 사람|멈춤 · 관점 전환','죽음|마무리 · 전환','절제|조율 · 중용','악마|집착 · 속박','탑|충격 · 재구성','별|희망 · 회복','달|불확실성 · 무의식','태양|활력 · 명료함','심판|성찰 · 부름','세계|완성 · 통합'];
const suits=[['완드','열정 · 행동'],['컵','감정 · 관계'],['소드','사고 · 갈등'],['펜타클','생활 · 물질']];
const ranks=['에이스','2','3','4','5','6','7','8','9','10','페이지','나이트','퀸','킹'];
const rankMeanings=['시작','균형','확장','안정','변화','조율','점검','진전','축적','완결','배움','추진','성숙','책임'];
const lenormand=['기수|소식 · 방문','클로버|작은 행운 · 기회','배|여행 · 거리','집|가정 · 기반','나무|성장 · 뿌리','구름|혼란 · 불확실성','뱀|복잡함 · 우회','관|종료 · 정리','꽃다발|기쁨 · 선물','낫|결단 · 갑작스러운 변화','채찍|반복 · 갈등','새|대화 · 긴장','아이|시작 · 작은 규모','여우|주의 · 전략','곰|힘 · 보호','별|방향 · 희망','황새|변화 · 이동','개|우정 · 신뢰','탑|기관 · 거리두기','정원|모임 · 공개','산|장애 · 지연','길|선택 · 갈림길','쥐|소모 · 손실','하트|애정 · 열정','반지|약속 · 연결','책|지식 · 비공개 정보','편지|문서 · 메시지','남성|인물 · 질문의 당사자','여성|인물 · 질문의 당사자','백합|평온 · 성숙','태양|성취 · 활력','달|감정 · 인정','열쇠|해결 · 중요성','물고기|재물 · 흐름','닻|안정 · 지속','십자가|부담 · 과제'];
export const decks:Record<DeckKind,NoteCard[]>={
 sinryeong:spiritCards.map(c=>({id:c.id,name:c.name,meaning:c.core+' · '+c.extra,image:c.image})),
 tarot:[...majors.map((row,i)=>{const [name,meaning]=row.split('|');return {id:`tarot-major-${i}`,name,meaning}}),...suits.flatMap(([suit,meaning],s)=>ranks.map((rank,r)=>({id:`tarot-${s}-${r}`,name:`${suit} ${rank}`,meaning:`${meaning} · ${rankMeanings[r]}`})))],
 lenormand:lenormand.map((row,i)=>{const [name,meaning]=row.split('|');return {id:`lenormand-${i+1}`,name,meaning}})
};
export function drawCards(kind:DeckKind,count:number,existing:NoteCard[]=[],reversals=false){if(!Number.isInteger(count)||count<1)throw Error('장수를 확인해 주세요.');const available=decks[kind].filter(c=>!existing.some(x=>x.id===c.id));if(count>available.length)throw Error('남은 카드가 부족합니다.');return shuffle(available).slice(0,count).map(c=>({...c,reversed:kind==='tarot'&&reversals?crypto.getRandomValues(new Uint8Array(1))[0]<128:false}))}
export type Note={id:string;kind:DeckKind;question:string;cards:NoteCard[];interpretation:string;actual:string;memo:string;at:string};
const KEY='oracle.notes.v1';
function ownNotes():Note[]{const raw=localStorage.getItem(KEY);if(!raw)return [];return validateNotes(JSON.parse(raw))}
export function validateNotes(value:unknown):Note[]{if(!Array.isArray(value))throw Error('노트 파일 형식이 올바르지 않습니다.');for(const n of value){if(!n||typeof n.id!=='string'||!Object.hasOwn(decks,n.kind)||!['question','interpretation','actual','memo','at'].every(k=>typeof n[k]==='string')||!Number.isFinite(Date.parse(n.at))||!Array.isArray(n.cards)||n.cards.length>78||new Set(n.cards.map((c:NoteCard)=>c?.id)).size!==n.cards.length||!n.cards.every((c:NoteCard)=>c&&decks[n.kind as DeckKind].some(x=>x.id===c.id)&&typeof c.name==='string'&&typeof c.meaning==='string'&&(c.reversed===undefined||typeof c.reversed==='boolean')))throw Error('잘못된 노트가 포함되어 있습니다.');}return value}
export function loadNotes():Note[]{return [...ownNotes(),...loadRecords().map(r=>({id:'legacy:'+r.id,kind:'sinryeong' as const,question:r.setup.question,cards:r.ids.map(id=>decks.sinryeong.find(c=>c.id===id)!).filter(Boolean),interpretation:r.reading.summary,actual:r.actual,memo:r.memo,at:r.at}))].sort((a,b)=>b.at.localeCompare(a.at))}
export function saveNote(note:Note){validateNotes([note]);if(note.id.startsWith('legacy:')){const records=loadRecords();const id=note.id.slice(7);if(!records.some(r=>r.id===id))throw Error('원본 기록을 찾지 못했습니다.');saveRecords(records.map(r=>r.id===id?{...r,reading:{...r.reading,summary:note.interpretation},actual:note.actual,memo:note.memo}:r));return}const old=ownNotes();localStorage.setItem(KEY,JSON.stringify([note,...old.filter(n=>n.id!==note.id)]))}
export function importNotes(raw:string){const data=JSON.parse(raw);if(data.version!==1)throw Error('지원하지 않는 노트 파일입니다.');const incoming=validateNotes(data.notes);const old=ownNotes();const ids=new Set(old.map(n=>n.id));for(const n of incoming){const id=n.id.startsWith('legacy:')?'import:'+n.id:n.id;if(!ids.has(id)){old.push({...n,id});ids.add(id)}}localStorage.setItem(KEY,JSON.stringify(old))}
export function publicNoteText(note:Note){return [`질문: ${note.question}`,`카드: ${note.cards.map(c=>c.name+(c.reversed?' (역방향)':'')).join(', ')}`,`해석: ${note.interpretation}`].join('\n\n')}

// Only the live reading may append; reload/new draws discard its in-memory id.
export function appendSavedNote(id:string,expected:NoteCard[],reversals=false):Note{
 const current=ownNotes().find(n=>n.id===id);
 if(!current||current.cards.map(c=>c.id).join()!==expected.map(c=>c.id).join())throw Error('리딩이 변경되었습니다. 노트를 다시 확인해 주세요.');
 const next={...current,cards:[...current.cards,...drawCards(current.kind,1,current.cards,reversals)]};
 saveNote(next);return next;
}
