import assert from 'node:assert/strict';
const base=process.env.BOARD_TEST_URL||'http://localhost:8787';
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Smoke test must use local disposable data.');
const headers={Origin:'http://localhost:5173','Content-Type':'application/json'};
async function call(path,method='GET',body){const response=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});return {status:response.status,body:await response.json()}}
const input={kind:'tarot',nickname:'ㅇㅇ',title:'로컬 테스트',body:'공개 서버에는 전송되지 않는 테스트입니다.',password:'local-test-only-1234'};
const created=await call('/posts','POST',input);assert.equal(created.status,201,JSON.stringify(created.body));const id=created.body.post.id;
try{const list=await call('/posts');assert.ok(list.body.posts.some(p=>p.id===id));assert.ok(list.body.posts.every(p=>!p.password_hash&&!p.salt));assert.equal((await call('/posts/'+id,'PUT',{...input,password:'wrong-password'})).status,403);const edited=await call('/posts/'+id,'PUT',{...input,title:'로컬 수정 확인'});assert.equal(edited.body.post.title,'로컬 수정 확인');}finally{assert.equal((await call('/posts/'+id,'DELETE',{password:input.password})).status,200)}
console.log('Local Worker create/list/password/edit/delete passed.');
