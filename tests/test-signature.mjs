
// 答案签名交叉验证：模板答案 vs 学生作答
import fs from 'node:fs';
import vm from 'node:vm';
let code = fs.readFileSync('D:/dshwork/xiaoya-self/build/core.js','utf8');
const marker = '    if (document.readyState ===';
code = code.replace(marker, '    globalThis.__xys = { answerSignature, applyStudentAnswer, canonicalContent };\n' + marker);
function fakeEl(){ return { style:{}, classList:{add(){},remove(){}}, childNodes:[], appendChild(c){return c;}, removeChild(c){return c;}, setAttribute(){}, getAttribute(){return null;}, addEventListener(){}, querySelector(){return fakeEl();}, querySelectorAll(){return [];}, getBoundingClientRect(){return{left:0,top:0};}, closest(){return null;}, click(){}, remove(){} }; }
const sandbox = { document:{ readyState:'loading', cookie:'', head:fakeEl(), body:fakeEl(), createElement(){return fakeEl();}, getElementById(){return null;}, querySelector(){return null;}, querySelectorAll(){return [];}, addEventListener(){}, removeEventListener(){} }, window:{location:{origin:'x',hostname:'x',href:'x'},addEventListener(){}}, location:{origin:'x',hostname:'x',href:'x'}, GM_getValue:(k,d)=>d, GM_setValue:()=>{}, GM_xmlhttpRequest:()=>{}, console, setTimeout, clearTimeout, JSON, URL, Map, Date, Promise, Error, String, Number, Object, Array, RegExp, encodeURIComponent, unescape, isFinite, btoa:(s)=>Buffer.from(s,'binary').toString('base64') };
sandbox.globalThis = sandbox; vm.createContext(sandbox); vm.runInContext(code, sandbox);
const X = sandbox.__xys;
const rich = (o) => JSON.stringify(o);
const tb = (t) => ({ key:'k', text:t, type:'unstyled', depth:0, inlineStyleRanges:[], entityRanges:[], data:{} });
let pass=0, fail=0;
const eq=(n,g,w)=>{ if (JSON.stringify(g)===JSON.stringify(w)) {pass++;console.log('PASS '+n);} else {fail++;console.log('FAIL '+n+' got='+JSON.stringify(g)+' want='+JSON.stringify(w));} };

// 模板里是标准答案 B（answer_checked=2）
const q = { type:1, title: rich({blocks:[tb('1+1=?')],entityMap:{}}), answer_items:[
  { id:'o1', value: rich({blocks:[tb('1')],entityMap:{}}), answer_checked:1 },
  { id:'o2', value: rich({blocks:[tb('2')],entityMap:{}}), answer_checked:2 } ]};
eq('模板标准答案签名', X.answerSignature(q), 'S:2');

// 学生也选了 B -> 签名相同 => 说明模板里存的就是学生自己的作答，不是标准答案
const echo = JSON.parse(JSON.stringify(q));
X.applyStudentAnswer(echo, 'o2');
eq('学生同选 B：签名相同（应拦截 official）', X.answerSignature(echo) === X.answerSignature(q), true);

// 学生选错 A -> 签名不同 => 模板里确实是标准答案
const diff = JSON.parse(JSON.stringify(q));
X.applyStudentAnswer(diff, 'o1');
eq('学生选 A：签名不同（可收录 official）', X.answerSignature(diff) === X.answerSignature(q), false);

console.log('\n结果: PASS=' + pass + ' FAIL=' + fail);
if (fail) process.exitCode = 1;
