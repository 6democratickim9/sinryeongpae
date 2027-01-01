const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog'),groups=[...new Set(cards.map(c=>c.group))],key='sinryeong54.records.v1'
const modes={'기본 배열':['사건패','기운패','결과패'],'심리 배열':['심리패','기운패','사건패'],'신령 배열':['신령패','사건패','결과패'],'자유 배열':['배경','주제','보충'],'사건패만':['사건패'],'한 장 뽑기':['전체']}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const card=n=>cards[Number(n)-1],list=(a,f)=>a.map(f).join('')
const opts=a=>list(a,x=>'<option>'+x+'</option>')
let slotDraft=[],pendingRandom=null
let page='home',reading=null,deck=[],filter='전체',timer,logs=[]
try{logs=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
function toast(s){clearTimeout(timer);$('output').textContent=s;timer=setTimeout(()=>$('output').textContent='',2600)}
function modal(s){$('article').innerHTML=s;dlg.showModal();dlg.scrollTop=0}
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
function help(){modal('<h2>신령패 읽는 법</h2><p><b>ChatGPT로 해석하기</b>　결과 화면에서 보조패까지 고른 뒤 ‘해석 프롬프트 복사’를 누르세요. ChatGPT 새 대화 입력창에 붙여넣고 전송하면 됩니다. 질문과 뽑은 패, 자리별 보조패, 해당 해설만 포함하며 자동 전송하지 않습니다. 질문이 없다면 붙여넣은 뒤 질문을 추가하세요.</p><p>질문에 기한을 담고 배열을 먼저 정하세요. 모든 패는 정방향으로 읽습니다.</p><p><b>랜덤 뽑기</b>　전체 54장 중 한 장 또는 입력한 장수만큼 중복 없이 뽑습니다. 장수도 랜덤은 1~54장 중 장수까지 무작위로 정합니다. 원하는 패 아래의 ‘+ 보조패’를 누르면 남은 전체 패에서 한 장을 무작위로 뽑습니다. 각 자리에서 남은 패가 있는 동안 계속 뽑을 수 있습니다.</p><p><b>기본</b>　어떤 일이 일어나고, 무엇이 영향을 주며, 기한 안에 어떤 상태가 될지 살핍니다.</p><p><b>심리</b>　내 마음과 영향을 주는 기운, 드러난 사건을 구분합니다.</p><p><b>신령</b>　생활 영역과 사건, 결과를 함께 봅니다.</p><p><b>자유</b>　전체 54장에서 배경 · 주제 · 보충 순으로 뽑습니다.</p><p><b>사건패만</b>　관찰할 수 있는 일에 집중합니다. 한 장 뽑기에서는 원하는 묶음을 직접 고릅니다.</p><p>기운패는 길신패와 신살패 18장입니다. 미리 보조패를 허용하면 각 자리에서 같은 묶음의 패를 여러 번 더 뽑을 수 있습니다. 자유 배열은 전체 잔여 패를 사용합니다.</p><small>그림과 조합은 스스로 돌아보기 위한 창작 해석입니다. 기록은 저장 버튼을 누른 경우 이 브라우저에만 남습니다.</small>')}
function detail(n){let c=card(n);modal('<div class="detail"><img src="'+c.image+'" alt="'+c.name+'"><div><div class="kicker">'+c.group+' · '+n+'</div><h2>'+c.name+' <small>'+c.keyword+'</small></h2>'+list(c.guide.split(/\n+/),p=>(p.startsWith('“')?'<h3>조합 예시</h3>':'')+'<p>'+esc(p).replace(/\*\*(.*?)\*\*/g,'<b>$1</b>')+'</p>')+'</div></div>')}
function tile(c){return `<button class="tile" onclick="detail('${c.number}')"><img loading="lazy" width="1024" height="1536" style="height:auto" src="${c.image}" alt="${c.name}"><strong>${c.name}</strong><small>${c.keyword}</small></button>`}
function go(next){
 page=next;document.body.className=page;document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===['home','book','log'].indexOf(page)));window.scrollTo(0,0)
 if(page==='book')book();else if(page==='log')historyView();else if(reading)render();else home()
}
function reset(){reading=null;slotDraft=[];pendingRandom=null;go('home')}
function home(){
 main.innerHTML=`<div class="intro"><div class="kicker">한국의 그림 오라클 · 54패</div><h1>오늘, 무엇이<br> 궁금하신가요?</h1><p>마음에 담아둔 질문을 떠올리고 패를 골라보세요.</p>
 <form id="start"><label class="field" for="question">질문 <small>· 선택</small></label><input id="question" maxlength="180" placeholder="이번 주에 어떤 소식이 찾아올까요?" autocomplete="off">
 <div class="quick"><div class="field">랜덤 뽑기 <small>· 전체 54장</small></div>
 <div class="row"><button type="button" onclick="planRandom(1)">랜덤 한 장</button><button type="button" onclick="planRandom(0)">장수도 랜덤</button></div>
 <div class="row"><label for="count">장수</label><input form="countForm" type="number" id="count" inputmode="numeric" min="1" max="54" step="1" required value="3" aria-label="뽑을 장수, 1~54장"><button type="submit" form="countForm">입력한 만큼 뽑기</button></div></div>
 <label class="field" for="mode">배열 선택</label><select id="mode" onchange="modeChange()">${list(Object.entries(modes),([m,s])=>'<option value="'+m+'">'+m+'　·　'+s.map(v=>v.replace('패','')).join(' · ')+'</option>')}</select><div id="single" hidden><label class="field" for="group">패 묶음</label><select id="group">${opts(['전체',...groups,'기운패'])}</select></div>
 <div id="slotSetup"></div><label class="check"><input type="checkbox" id="extra" checked>배열 뽑기에서 자리별 보조패 허용</label>
 <button class="primary"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="10" y="4" width="11" height="16" rx="2"/><path d="M8 5 3 7q-1 0-1 2l4 12 5-1M15.5 9l2 3-2 3-2-3z"/></svg><span id="cta">세 장 뽑기</span></button></form><form id="countForm" onsubmit="event.preventDefault();planRandom(-1)"></form></div>
 <div class="fan" aria-hidden="true"><img src="web/46.webp" alt=""><img src="web/47.webp" alt=""><img src="web/29.webp" alt=""></div>`
 $('#start').onsubmit=e=>{e.preventDefault();let mode=$('#mode').value;reading={id:Date.now(),q:$('#question').value.trim(),mode,slots:mode==='한 장 뽑기'?[$('#group').value]:[...modes[mode]],extra:$('#extra').checked,ids:[],note:'',slotMeanings:[...slotDraft],assistMeanings:[]};prepare();render();window.scrollTo(0,0)}
 renderSlotSetup(modes['기본 배열'])
}
function randomDraw(choice,preset){
 const n=preset?.n??(choice===-1?Number($('#count').value):choice===0?Math.floor(Math.random()*54)+1:1)
 if(!Number.isInteger(n)||n<1||n>54){toast('1~54 사이의 정수를 입력하세요.');return}
 const ids=pool('전체',[])
 for(let i=0;i<n;i++){const j=i+Math.floor(Math.random()*(54-i));[ids[i],ids[j]]=[ids[j],ids[i]]}
 deck=[]
 reading={id:Date.now(),q:preset?.q??$('#question').value.trim(),slotMeanings:preset?.meanings||[],assistMeanings:[],mode:(choice===0?'장수도 랜덤':'랜덤 뽑기')+' · '+n+'장',slots:ids.slice(0,n).map((id,i)=>(i+1)+' · '+card(id).group),ids:ids.slice(0,n),extra:true,note:'',random:true}
 render();window.scrollTo(0,0)
}
function renderSlotSetup(slots){
 $('#slotSetup').innerHTML='<details class="meaning-setup" open><summary>자리별 의미 · 선택 입력</summary><small>비워 두면 기본 자리 뜻을 사용합니다. 입력한 의미는 해석 프롬프트에도 포함됩니다.</small>'+slots.map((label,i)=>`<label>${i+1}번 · ${esc(label)}<input maxlength="180" aria-label="${i+1}번 자리 의미" value="${esc(slotDraft[i]||'')}" placeholder="예: 현재 상황, 상대의 행동, 조언" oninput="slotDraft[${i}]=this.value"></label>`).join('')+'</details>'
}
function planRandom(choice){
 const n=choice===-1?Number($('#count').value):choice===0?Math.floor(Math.random()*54)+1:1
 if(!Number.isInteger(n)||n<1||n>54){toast('1~54 사이의 정수를 입력하세요.');return}
 pendingRandom={choice,n,q:$('#question').value.trim()};slotDraft=[]
 main.innerHTML=`<div class="center"><h2>${n}장 자리 의미 정하기</h2><p>아직 카드를 뽑지 않았습니다. 각 자리에 살펴볼 내용을 적거나 비워 두세요.</p><div id="slotSetup"></div><div class="actions"><button class="outline" onclick="reset()">취소</button><button class="primary" onclick="finishRandom()">${n}장 뽑기</button></div></div>`
 renderSlotSetup(Array(n).fill('전체'));window.scrollTo(0,0)
}
function finishRandom(){if(!pendingRandom)return;const p=pendingRandom;pendingRandom=null;randomDraw(p.choice,{...p,meanings:[...slotDraft]})}
function updateMeaning(type,i,value){
 reading[type]??=[];reading[type][i]=value
 const prompt=$('#promptText');if(prompt&&reading.ids.length>=reading.slots.length)prompt.value=makePrompt(reading)
 const status=$('#copyStatus');if(status)status.textContent='의미를 변경했습니다. 프롬프트를 다시 복사하고 기록을 저장해 주세요.'
}
function meaningInput(type,i,label){return `<label class="card-meaning">${label}<input maxlength="180" aria-label="${label}" value="${esc(reading[type]?.[i]||'')}" placeholder="의미나 추가 질문 · 선택" oninput="updateMeaning('${type}',${i},this.value)"></label>`}
function modeChange(){let m=$('#mode').value;$('#single').hidden=m!=='한 장 뽑기';$('#cta').textContent=modes[m].length===1?'한 장 뽑기':'세 장 뽑기';renderSlotSetup(modes[m])}
function pool(slot,ids){return cards.filter(c=>!ids.includes(c.number)&&(slot==='기운패'?+c.number>=37:!groups.includes(slot)||c.group===slot)).map(c=>c.number)}
function prepare(){let r=reading;deck=pool(r.slots[r.target??r.ids.length],r.ids);for(let i=deck.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}}
function appendCard(id){
 const r=reading
 if(!id||r.ids.includes(id))return
 const extra=r.target!=null
 if(extra){r.assistMeanings??=[];r.assistMeanings.push(r.assistQueue?.shift()??r.assistDrafts?.[r.target]??'');r.targets.push(r.target);if(!r.assistQueue?.length){if(r.assistDrafts)r.assistDrafts[r.target]='';if(r.batchDrafts)r.batchDrafts[r.target]=[];delete r.target;delete r.assistQueue}}
 r.ids.push(id);deck=[]
 if(r.ids.length<r.slots.length||r.target!=null)prepare()
 render()
 if(extra)document.querySelector('#assist-'+(r.targets.length-1))?.scrollIntoView?.({block:'center'})
 else window.scrollTo(0,0)
}
function pick(j){if(deck[j])appendCard(deck[j])}
function assistCount(i){return reading.assistCounts?.[i]??1}
function setAssistCount(i,value){
 reading.assistCounts??=[];reading.assistCounts[i]=Number(value);render()
}
function setBatchMeaning(i,j,value){reading.batchDrafts??=[];reading.batchDrafts[i]??=[];reading.batchDrafts[i][j]=value}
function assistControls(i,left){
 const count=assistCount(i)
 let html=`<label class="card-meaning">보조패 장수 · 남은 ${left}장<input type="number" min="1" max="${left}" step="1" aria-label="${i+1}번 자리 보조패 장수" value="${esc(count)}" onchange="setAssistCount(${i},this.value)"></label>`
 const shown=Number.isInteger(count)&&count>0?Math.min(count,left):0
 for(let j=0;j<shown;j++)html+=j===0?meaningInput('assistDrafts',i,(i+1)+'번 자리 다음 보조패 1 의미'):`<label class="card-meaning">${i+1}번 자리 다음 보조패 ${j+1} 의미<input maxlength="180" aria-label="${i+1}번 자리 다음 보조패 ${j+1} 의미" value="${esc(reading.batchDrafts?.[i]?.[j]||'')}" placeholder="의미나 추가 질문 · 선택" oninput="setBatchMeaning(${i},${j},this.value)"></label>`
 return html+`<p><button class="pill" onclick="assist(${i})">+ 보조패 ${Number.isInteger(count)&&count>0?count:''}장 뽑기</button></p>`
}
function cancelAssist(){delete reading.target;delete reading.assistQueue;deck=[];render()}
function assist(i){
 const r=reading
 if(r.target!=null||r.ids.length<r.slots.length||!r.slots[i]||!(r.random||r.extra))return
 const left=pool(r.random?'전체':r.slots[i],r.ids),count=assistCount(i)
 if(!Number.isInteger(count)||count<1||count>left.length){toast('보조패 장수는 1~'+left.length+' 사이의 정수로 입력하세요.');return}
 r.assistQueue=Array.from({length:count},(_,j)=>j===0?r.assistDrafts?.[i]||'':r.batchDrafts?.[i]?.[j]||'')
 r.target=i
 if(r.random){while(r.target!=null){const remaining=pool('전체',r.ids);appendCard(remaining[Math.floor(Math.random()*remaining.length)])}return}
 prepare();render();window.scrollTo(0,0)
}
function slotView(s,i){
 const r=reading,n=r.slots.length
 let body=r.ids[i]?tile(card(r.ids[i])):'<div style="aspect-ratio:2/3;border:1px dashed #a6a293;border-radius:6%"></div>'
 let count=0
 r.targets.forEach((t,j)=>{
  if(t===i)body+='<p class="serif" id="assist-'+j+'">보조패 '+(++count)+'</p>'+tile(card(r.ids[n+j]))+meaningInput('assistMeanings',j,(i+1)+'번 자리 보조패 '+count+' 의미')
 })
 if(r.ids.length>=n&&!deck.length&&(r.extra||r.random)){
  const left=pool(r.random?'전체':s,r.ids).length
  if(left)body+=assistControls(i,left)
  else if(!r.random)body+='<p><small>남은 패 없음</small></p>'
 }
 return '<div><p class="serif">'+esc(s)+'</p>'+meaningInput('slotMeanings',i,(i+1)+'번 자리 의미')+body+'</div>'
}
function makePrompt(r){
 const desc=n=>{
  const c=card(n)
  return [n+' '+c.name+' ('+c.group+')',c.keyword,c.guide.split('“')[0].trim().replace(/\n+/g,' ')].join(' · ')
 }
 const lines=r.slots.map((slot,i)=>{
  let block=[(i+1)+'번 자리'+(r.random?'':' ('+slot+')')+(r.slotMeanings?.[i]?' / 직접 정한 의미 '+JSON.stringify(r.slotMeanings[i]):'')+' — 본패 '+desc(r.ids[i])]
  r.targets.forEach((t,j)=>{if(t===i)block.push('  ↳ '+(i+1)+'번의 보조패 '+block.length+' — '+desc(r.ids[r.slots.length+j])+(r.assistMeanings?.[j]?' / 보조패 의미 '+JSON.stringify(r.assistMeanings[j]):''))})
  return block.join('\n')
 })
 return `당신은 한국 창작 오라클 ‘신령패’ 54장 덱의 리더입니다. 아래 실제로 뽑은 패와 동봉한 해설만 근거로 한국어 존댓말로 읽어 주세요. 질문에 담긴 사용자 추측은 확인된 사실과 구분하세요.

[질문과 배열]
질문 — ${JSON.stringify(r.q||'질문 미입력')}
뽑은 날짜 — ${new Date(r.id).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})} (한국 시간)
배열 — ${r.mode} / 본패 ${r.slots.length}장 / 보조패 ${r.ids.length-r.slots.length}장
${r.random?'랜덤 배열입니다. 질문에 미리 정한 자리 뜻이 있으면 그대로 적용하고, 없으면 순서대로 관련된 단서를 연결하세요. 마지막 패를 자동으로 결론으로 정하거나 임의로 과거·현재·미래를 배정하지 마세요.':r.mode==='자유 배열'?'배경 → 주제 → 보충 순입니다. 세 번째 패는 주제를 보충합니다.':'표시된 자리와 실제 패의 묶음을 함께 읽으세요. 한 장이면 그 묶음이 말할 수 있는 범위에 한정하세요.'}

[이 덱의 원칙]
• 전부 정방향입니다. 타로, 레노먼드, 사주 원국이나 역방향 뜻을 섞거나 새 패를 뽑지 마세요.
• 사건패는 관찰 가능한 일, 심리패는 질문자의 감정, 결과패는 정한 기한 안의 상태, 신령패는 관련 생활 영역입니다. 기운패 중 길신은 도움의 경로, 신살은 변화를 일으키는 힘입니다. 길신이 성공을, 신살이 실패를 보장하지 않습니다.
• 본패만 먼저 읽고 각 자리의 보조패를 뽑은 순서대로 연결하세요. 보조패가 그 자리의 어떤 조건을 더하거나 제한하는지 설명하세요. 본패의 뜻을 뒤집거나 다른 자리로 옮기지 마세요. 보조패 수로 강도를 계산하지 마세요.
• 질문의 핵심을 정확히 구분하세요. 예를 들어 연락, 전형 통과, 최종 합격은 각각 다른 사건입니다. 근거가 엇갈리면 긴장을 그대로 설명하고, 답할 수 없는 부분은 판단을 유보하세요. 상대의 속마음, 정확한 날짜, 확률을 지어내지 마세요.
• 질문이 비어 있으면 먼저 질문을 한 번만 물어보고 기다리세요. 기한이 없으면 임의로 정하지 마세요. 특정 기한이 꼭 필요한 경우에만 확인하세요.

[실제 패와 해설]
${lines.join('\n\n')}

[답변 방식]
1. 핵심 답변 — 질문에 직접 두 문장 이내로 답하고, 카드상 해석임을 분명히 하세요.
2. 자리별 해석 — 본패의 그림과 핵심 뜻, 보조패로 구체화된 내용 순으로 설명하세요. 패가 많으면 관련된 자리끼리 묶되 번호와 연결 관계를 보존하세요.
3. 종합 — 가장 설득력 있는 흐름과 그 근거를 제시하세요. 반대 단서가 있으면 함께 짚고, 기대에 맞추려고 억지로 좋게 해석하지 마세요.
4. 확인할 점 — 나중에 실제 상황과 대조할 수 있는 질문 한 가지로 마무리하세요.`
}
function copyPanel(){
 return `<section class="promptBox"><button class="primary" onclick="copyReading()">해석 프롬프트 복사</button>
 <div id="copyStatus" role="status"></div>
 <p>복사한 뒤 <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT 새 대화</a>의 입력창에 붙여넣고 전송하세요.</p>
 <small>휴대폰은 입력창을 길게 눌러 ‘붙여넣기’, PC는 Ctrl+V, Mac은 ⌘V를 누르세요. 자리·보조패 의미는 포함하고 개인 메모는 제외합니다.</small>
 <details id="promptDetails"><summary>전송할 내용 확인 · 직접 복사</summary>
 <textarea aria-label="해석 프롬프트" id="promptText" rows="8" readonly onclick="this.select()">${esc(makePrompt(reading))}</textarea></details></section>`
}
async function copyReading(){
 const box=$('#promptText'), status=$('#copyStatus'), panel=$('#promptDetails')
 try{
  await navigator.clipboard.writeText(box.value)
  status.textContent='복사했습니다. 보조패를 더 뽑으면 다시 복사해 주세요.'
 }catch{
  panel.open=true;box.focus();box.select();box.setSelectionRange(0,box.value.length)
  status.textContent='자동 복사가 차단됐습니다. 아래 선택된 글을 복사해 주세요.'
 }
}

function render(){
 if(!reading.targets){
  reading.targets=[]
  if(reading.target!=null&&reading.ids.length>reading.slots.length){
   reading.targets.push(reading.target);delete reading.target
  }
 }
 document.body.className='reading'
 let r=reading,done=r.ids.length>=r.slots.length,more=done&&deck.length>0,idx=r.target??r.ids.length
 main.innerHTML=`<div class="center"><div class="kicker">${r.mode}</div><h2>${esc(r.q)||'오늘의 신령패'}</h2>
 ${deck.length?`<p>${more?r.slots[idx]+' 자리의 보조패 (남은 '+(r.assistQueue?.length||1)+'장)' :(idx+1)+'번째 · '+r.slots[idx]} 한 장을 골라주세요.</p><div class="choices">${list(deck,(_,j)=>'<button class="back" aria-label="'+(j+1)+'번째 패" onclick="pick('+j+')"></button>')}</div><button class="pill" onclick="prepare();render()">다시 섞기</button> ${more?'<button class="pill" onclick="cancelAssist()">남은 보조패 취소</button><small>이미 고른 보조패는 유지됩니다.</small>':''}`:'<p>그림을 누르면 해설과 조합 예시가 열립니다.</p>'}
 ${r.random&&r.target==null?(r.ids.length===cards.length?'<p>54장을 모두 뽑아 남은 보조패가 없습니다.</p>':'<p class="muted">각 자리에서 장수와 의미를 정한 뒤 보조패를 뽑으세요.</p>'):''}
 <div class="${r.random?'randomGrid':'spread'}">${list(r.slots,slotView)}</div>
 ${done&&!more?`${copyPanel()}<div style="max-width:540px;margin:auto"><textarea rows="3" aria-label="리딩 메모" placeholder="나의 해석과 나중에 확인한 일을 적어보세요." oninput="reading.note=this.value">${esc(r.note)}</textarea><small>저장한 기록은 이 브라우저에만 남습니다.</small></div>`:''}
 <div class="actions">${more?'':'<button class="outline" onclick="reset()">새로 시작</button>'}${done&&!more?'<button class="primary" onclick="save()">기록 저장</button>':''}</div></div>`
}
function book(){
 main.innerHTML='<div class="kicker">쉰네 장의 그림</div><h1>패 해설서</h1><input type="search" id="search" placeholder="패 이름이나 키워드 검색" aria-label="해설 검색" oninput="showCards()"><div class="tabs">'+list(['전체',...groups],g=>`<button onclick="filter='${g}';showCards()">${g}</button>`)+'</div><div class="grid"></div>';showCards()
}
function showCards(){let s=$('#search').value.trim();document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.textContent===filter));$('.grid').innerHTML=list(cards.filter(c=>(filter==='전체'||filter===c.group)&&(c.name+c.keyword+c.number).includes(s)),tile)||'검색 결과가 없습니다.'}
function persist(a){try{localStorage.setItem(key,JSON.stringify(a));logs=a;return true}catch{toast('이 브라우저에서 저장할 수 없습니다.');return false}}
function save(){if(persist([reading,...logs.filter(l=>l.id!==reading.id)])){logs=JSON.parse(JSON.stringify(logs));toast('기록함에 저장했습니다.')}}
function historyView(){main.innerHTML='<div class="kicker">나의 리딩</div><h1>기록함</h1><p class="muted">이 브라우저에 저장한 기록 '+logs.length+'개</p>'+ (list(logs,(l,j)=>`<div class="record"><small>${new Date(l.id).toLocaleString('ko-KR')} · ${l.mode}</small><h3>${esc(l.q)||'오늘의 신령패'}</h3>${list(l.ids,n=>'<img src="'+card(n).image+'" alt="'+card(n).name+'">')}<p style="white-space:pre-wrap">${esc(l.note)}</p><button class="pill" onclick="reading=structuredClone(logs[${j}]);deck=[];go('home')">열기</button>　<button onclick="removeLog(${j})">삭제</button></div>` )||'<p>패를 뽑고 기록 저장을 누르면 이곳에서 다시 볼 수 있습니다.</p><button class="primary" onclick="go(\'home\')">패 뽑기</button>')}
function removeLog(j){if(confirm('이 기록을 삭제할까요?')&&persist(logs.filter((_,i)=>i!==j)))historyView()}
go('home')
