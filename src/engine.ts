import {cards,byId,domainMeaning} from './cards.ts';
import type {Card,Domain} from './cards.ts';
export const layouts = {
event:{name:'사건패만 뽑기',slots:['사건패'],desc:'사건패 9장 중 한 장으로 살펴보기'},
one:{name:'원카드',slots:['핵심 메시지'],desc:'간단한 질문에 핵심 메시지 한 장'},
pair:{name:'2장 조합',slots:['조합 1','조합 2'],desc:'두 카드의 관계를 하나의 의미로 해석'},
center:{name:'3장 중앙',slots:['구체화 요소','핵심 주제','추가 구체화'],desc:'중앙을 중심으로 양옆 카드를 조합'},
timeline:{name:'시간순 3장',slots:['시작','전개','마무리'],desc:'사건 흐름을 시간순으로 해석'},
daily:{name:'일일 검증형',slots:['사건패','심리패','결과패'],desc:'분류별 한 장씩 추첨'},
choice:{name:'선택지 비교',slots:['A · 첫째','A · 둘째','B · 첫째','B · 둘째'],desc:'두 선택지를 독립적으로 해석'},
period:{name:'시기 비교',slots:[],desc:'각 기간에 한 장씩 독립적으로 해석'}
} as const;
export type Layout=keyof typeof layouts;
export type Setup={question:string;domain:Domain;layout:Layout;start:string;end:string;labels:string[]};
export const slots=(s:Setup):string[]=>s.layout==='period'?s.labels:[...layouts[s.layout].slots];
export function randomInt(n:number){if(!Number.isInteger(n)||n<1)throw Error('invalid range');const a=new Uint32Array(1);const limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
export function shuffle<T>(items:T[]){const a=[...items];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function deck(s:Setup,drawn:string[]){const cat=s.layout==='event'?'event':s.layout==='daily'?(['event','mind','result'] as const)[drawn.length]:null;return shuffle(cards.filter(c=>!drawn.includes(c.id)&&(!cat||c.category===cat)).map(c=>c.id))}
export function autoDraw(s:Setup,drawn:string[]=[]){const next=[...drawn];while(next.length<slots(s).length)next.push(deck(s,next)[0]);return next}
export const remainingCards=(s:Setup,ids:string[])=>cards.filter(c=>!ids.includes(c.id)&&(s.layout!=='event'||c.category==='event'));
export function drawAdditional(s:Setup,ids:string[]){if(ids.length<slots(s).length)return null;const remaining=remainingCards(s,ids);return remaining.length?remaining[randomInt(remaining.length)].id:null}
export const cardLabel=(s:Setup,index:number)=>slots(s)[index]??`추가 카드 ${index-slots(s).length+1}`;
const dictionary:Record<string,string>={
'서찰+모래시계':'기다리던 연락이나 통보가 예정된 시점보다 늦어질 수 있습니다.',
'문서+꽃길':'업무 승인이나 계약 등 공식 절차가 성사되는 상징입니다.',
'대문+상차림':'방문이나 약속이 식사 모임 또는 교류와 연결되는 흐름입니다.',
'칼+가면':'의견 충돌에 대응하여 감정을 숨기거나 방어적으로 행동할 수 있습니다.',
'고요+이불':'특별한 사건 없이 편안하게 쉬는 흐름입니다.',
'대문+거울':'만남이나 대화가 자기 점검 또는 고민의 계기가 될 수 있습니다.',
'거울+모래시계':'고민이 길어지며 판단이나 일정이 미뤄질 수 있습니다.',
'서찰+꽃길':'연락과 목표 성사의 연관을 시사하지만 통보 내용은 질문의 범위에서만 해석합니다.',
'서찰+닫힌 문':'연락 자체와 기회 종료가 연결될 가능성이 있으나 거절 통보인지 단정할 수 없습니다.',
'칼+열쇠':'충돌이나 단호한 결정이 문제 해결의 계기가 될 수 있습니다.',
'열쇠+칼':'해결 과정에 단호한 결정이나 불편한 정리가 필요할 수 있습니다.',
'엽전+대감':'금전 거래와 보상 또는 이해관계가 주요 화제가 될 수 있습니다.',
'안개+매듭':'불확실성이 지속되고 문제가 쉽게 풀리지 않는 흐름입니다.',
'불꽃+꽃길':'의욕과 목표 성사가 함께 나타나지만 의욕만으로 결과를 보장하지 않습니다.',
'문서+모래시계':'서류 처리나 공식 절차가 예상보다 길어질 수 있습니다.',
'서찰+고요':'연락에 관해 별다른 변화가 나타나지 않는 상징입니다.',
'갈림길+조왕':'식사나 살림에 관한 선택지를 고민할 수 있습니다.',
'조왕+엽전':'식사나 살림에 필요한 비용을 지출하거나 금전적 결정을 내릴 가능성을 살펴보세요.',
'대문+장군':'책임자와 만나거나 결정권이 있는 사람과 미팅할 가능성을 살펴보세요.',
'문서+매듭':'서류나 공식 절차에 해결되지 않은 문제가 남을 수 있습니다.',
'서찰+웃음':'소식과 안도감의 연관이 나타나지만 연락의 구체적인 내용은 확인할 수 없습니다.',
'신발+용왕':'이동이나 외출이 환경 변화와 연결될 수 있습니다.',
'상차림+조왕':'식사나 일상적 음식 준비에 초점을 두는 조합입니다.'
};
export function combination(a:Card,b:Card,d:Domain){const exact=dictionary[a.name+'+'+b.name]??dictionary[b.name+'+'+a.name];if(exact)return {text:exact,known:true};if(a.category==='mind'&&b.category!=='mind')return {text:`${b.core}와 관련해 ${a.core}의 감정을 느낄 가능성을 살펴볼 수 있습니다. 실제 사건 발생 여부는 불명확합니다.`,known:false};if(b.category==='mind'&&a.category!=='mind')return {text:`${a.core}와 관련된 상황에서 ${b.core}의 심리가 나타날 수 있습니다. 사건과 감정을 구분해 확인하세요.`,known:false};return {text:`‘${domainMeaning(a,d)}’ 및 ‘${b.core}’ 사이의 연관을 살펴볼 수 있습니다. 구체적 인과관계나 사건은 이 조합만으로 정하기 어렵습니다.`,known:false}}
export const related=(c:Card)=>Object.entries(dictionary).filter(([key])=>key.split('+').includes(c.name));
export type Reading={summary:string;parts:{label:string;text:string}[];observations:string[];themes:string[]};
export function interpret(s:Setup,ids:string[]):Reading{const count=slots(s).length;const baseIds=ids.slice(0,count);const cs=baseIds.map(byId);const extras=ids.slice(count).map(byId);const parts:Reading['parts']=[];let summary='';const pair=(a:number,b:number,label:string)=>{const p=combination(cs[a],cs[b],s.domain);parts.push({label,text:p.text});return p};
switch(s.layout){
case 'event':
case 'one':summary=domainMeaning(cs[0],s.domain)+'에 주목하는 상징입니다. 실제 발생이나 결과를 단정하지는 않습니다.';break;
case 'pair':summary=pair(0,1,'두 카드의 조합').text;break;
case 'center':{const left=pair(0,1,'왼쪽 + 중앙'),right=pair(1,2,'중앙 + 오른쪽');summary=baseIds.join(',')==='2-03,3-08,4-09'?'만남이나 대화를 계기로 고민이 길어질 수 있습니다. 중요한 결정에 시간이 필요할 수 있으며 예정된 일정이 있다면 지연 여부를 확인해 보세요.':`핵심은 ${cs[1].core}입니다. 양옆 카드가 나타내는 ‘${cs[0].core}’ 및 ‘${cs[2].core}’는 그 주제를 구체화합니다. ${left.known&&right.known?'두 관계를 함께 관찰하되 마지막 카드를 결과로 단정하지 않습니다.':'구체적인 사건의 전개는 조합 사전만으로 확정하기 어렵습니다.'}`;break}
case 'timeline':cs.forEach((c,i)=>parts.push({label:slots(s)[i],text:domainMeaning(c,s.domain)}));summary='시작에서 마무리까지 '+cs.map(c=>c.core).join(' → ')+'의 흐름을 관찰합니다. 실제 시간과 인과관계는 확정할 수 없습니다.';break;
case 'daily':cs.forEach((c,i)=>parts.push({label:slots(s)[i],text:domainMeaning(c,s.domain)}));summary=`사건은 ${cs[0].core}, 심리는 ${cs[1].core}, 하루의 결과는 ${cs[2].core}에 초점을 둡니다. 각각 독립적으로 검증하세요.`;break;
case 'choice':pair(0,1,s.labels[0]||'A');pair(2,3,s.labels[1]||'B');summary='두 선택지의 상징은 서로 독립적입니다. 각각의 기회와 부담을 비교하되 어느 쪽이 실제로 우월한지 단정할 수 없습니다.';break;
case 'period':cs.forEach((c,i)=>parts.push({label:s.labels[i],text:domainMeaning(c,s.domain)}));summary='각 기간에 배정된 카드를 독립적으로 해석합니다. 특정 날짜의 사건 발생을 보장하지 않습니다.';break;
}
if(s.domain==='연락'||s.domain==='합격·계약')summary+=' 연락의 유무·내용·합격이나 실제 계약·입사 여부는 별개의 확인 사항입니다.';
extras.forEach((c,i)=>parts.push({label:cardLabel(s,count+i)+' · '+c.name,text:domainMeaning(c,s.domain)+'에 주목하는 보충 카드입니다. 기존 배열의 해석은 유지됩니다.'}));
return {summary,parts,observations:[...cs.map((c,i)=>s.layout==='period'?s.labels[i]+': '+c.observe:c.observe),...extras.map((c,i)=>cardLabel(s,count+i)+': '+c.observe)],themes:[...cs,...extras].map(c=>c.core)}
}
