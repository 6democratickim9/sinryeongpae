const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
process.chdir(__dirname+'/../public')
const nodes={},document={body:{},querySelectorAll:()=>[],querySelector:s=>nodes[s]??={value:'',showModal(){}}}
const ctx={document,window:{scrollTo(){}},localStorage:{getItem(){},setItem(k,v){this[k]=v}},assert,fs,console,setTimeout:()=>0,clearTimeout(){}}
vm.runInNewContext(fs.readFileSync('cards.js','utf8')+'\n'+fs.readFileSync('app.js','utf8')+'\n'+`
assert.equal(cards.length,54)
for(const [i,c] of cards.entries()){
 assert.equal(c.number,String(i+1).padStart(2,'0'))
 assert(fs.existsSync(c.image)&&c.guide.trim())
}
for(let n=1;n<=54;n++){
 reset();$('#count').value=String(n);randomDraw(-1)
 assert.equal(reading.ids.length,n);assert.equal(new Set(reading.ids).size,n)
}
reset();$('#count').value='3';randomDraw(-1)
assist(0);assist(1);assist(0)
assert.equal(new Set(reading.ids).size,6)
assert.equal(reading.targets.join(','),'0,1,0')
reading.note='private-test'
const prompt=makePrompt(reading)
assert(prompt.includes('1번의 보조패 2')&&!prompt.includes('private-test'))
save();assert.equal(logs[0].targets.join(','),'0,1,0')
console.log('OK')
`,ctx)
