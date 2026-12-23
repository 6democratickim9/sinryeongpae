const kinds=new Set(['free','tarot','sinryeong','lenormand']);
const fields='id,kind,nickname,title,body,created_at,updated_at';
const encoder=new TextEncoder();
const hex=buffer=>Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('');
async function fingerprint(value,secret){const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,encoder.encode(value)))}
async function passwordHash(password,salt,secret){const peppered=await fingerprint(password,secret);const key=await crypto.subtle.importKey('raw',encoder.encode(peppered),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:encoder.encode(salt)},key,256))}
function equal(a,b){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
function fail(message,status=400){throw Object.assign(new Error(message),{status})}
function text(value,min,max,label){if(typeof value!=='string'||value.trim().length<min||value.length>max)fail(`${label} 길이를 확인해 주세요.`);return value.trim()}
function contents(data){if(!kinds.has(data.kind))fail('분류를 확인해 주세요.');return {kind:data.kind,nickname:text(data.nickname||'ㅇㅇ',1,20,'닉네임'),title:text(data.title,1,120,'제목'),body:text(data.body,1,10000,'본문')}}
async function readBody(request){if(!request.headers.get('content-type')?.includes('application/json'))fail('JSON 요청이 필요합니다.',415);const reader=request.body?.getReader();if(!reader)fail('본문이 필요합니다.');let size=0;const chunks=[];while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>50000){await reader.cancel();fail('요청이 너무 큽니다.',413)}chunks.push(value)}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}try{return JSON.parse(new TextDecoder().decode(bytes))}catch{fail('JSON 형식이 잘못되었습니다.')}}
async function limit(env,ip,bucket,max,seconds){const now=Math.floor(Date.now()/1000);const slot=Math.floor(now/seconds);const hash=await fingerprint(ip,env.APP_SECRET);const key=`${bucket}:${slot}:${hash}`;const row=await env.DB.prepare('INSERT INTO rate_limits(key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,(slot+1)*seconds).first();if(row.count>max)fail('요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',429)}
export default {
 async fetch(request,env,ctx){
  const origin=request.headers.get('Origin');const allowed=env.ALLOWED_ORIGIN;const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(origin===allowed){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='GET,POST,PUT,DELETE,OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type,Authorization'}
  const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  try{
   if(origin&&origin!==allowed)return json({error:'허용되지 않은 출처입니다.'},403);
   if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
   const url=new URL(request.url);
   if(url.pathname==='/health')return json({ok:true});
   if(!env.DB||!env.APP_SECRET||env.APP_SECRET.length<32)fail('게시판 서버 설정이 필요합니다.',503);
   if(request.method!=='GET'&&origin!==allowed)fail('허용되지 않은 출처입니다.',403);
   const ip=request.headers.get('CF-Connecting-IP')||'local';
   if(request.method==='GET'){
    if(url.pathname!=='/posts')fail('찾을 수 없습니다.',404);
    const kind=url.searchParams.get('kind')||'all';const page=Number(url.searchParams.get('page')||0);
    if(!Number.isInteger(page)||page<0||page>1000||kind!=='all'&&!kinds.has(kind))fail('목록 요청이 올바르지 않습니다.');
    const result=kind==='all'?await env.DB.prepare(`SELECT ${fields} FROM posts ORDER BY created_at DESC,id DESC LIMIT 21 OFFSET ?`).bind(page*20).all():await env.DB.prepare(`SELECT ${fields} FROM posts WHERE kind=? ORDER BY created_at DESC,id DESC LIMIT 21 OFFSET ?`).bind(kind,page*20).all();
    return json({posts:result.results.slice(0,20),more:result.results.length>20});
   }
   if(!['POST','PUT','DELETE'].includes(request.method))fail('지원하지 않는 요청입니다.',405);
   await limit(env,ip,'write',30,3600);await limit(env,ip,'burst',10,60);
   ctx.waitUntil(env.DB.prepare('DELETE FROM rate_limits WHERE expires < ?').bind(Math.floor(Date.now()/1000)-3600).run());
   const id=url.pathname.match(/^\/posts\/([a-f0-9-]{36})$/)?.[1];
   if(request.method==='POST'&&url.pathname==='/posts'){
    await limit(env,ip,'create',1,30);const data=await readBody(request);const post=contents(data);const password=text(data.password,8,128,'비밀번호');const salt=hex(crypto.getRandomValues(new Uint8Array(16)));const hash=await passwordHash(password,salt,env.APP_SECRET);const id=crypto.randomUUID(),now=new Date().toISOString();
    await env.DB.prepare('INSERT INTO posts(id,kind,nickname,title,body,password_hash,salt,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(id,post.kind,post.nickname,post.title,post.body,hash,salt,now,now).run();return json({post:{id,...post,created_at:now,updated_at:now}},201);
   }
   if(!id)fail('찾을 수 없습니다.',404);
   const post=await env.DB.prepare('SELECT * FROM posts WHERE id=?').bind(id).first();if(!post)fail('삭제되었거나 존재하지 않는 글입니다.',404);
   const data=await readBody(request);
   const admin=request.method==='DELETE'&&env.ADMIN_TOKEN&&equal(request.headers.get('Authorization')||'',`Bearer ${env.ADMIN_TOKEN}`);
   if(!admin){const password=text(data.password,8,128,'비밀번호');if(!equal(await passwordHash(password,post.salt,env.APP_SECRET),post.password_hash))fail('비밀번호가 일치하지 않습니다.',403)}
   if(request.method==='DELETE'){await env.DB.prepare('DELETE FROM posts WHERE id=?').bind(id).run();return json({ok:true})}
   if(request.method==='PUT'){const changed=contents(data);const now=new Date().toISOString();await env.DB.prepare('UPDATE posts SET kind=?,nickname=?,title=?,body=?,updated_at=? WHERE id=?').bind(changed.kind,changed.nickname,changed.title,changed.body,now,id).run();return json({post:{id,...changed,created_at:post.created_at,updated_at:now}})}
   fail('지원하지 않는 요청입니다.',405);
  }catch(error){return json({error:error.status?error.message:'서버에서 요청을 처리하지 못했습니다.'},error.status||500)}
 }
};
