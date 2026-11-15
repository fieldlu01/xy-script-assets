
// 录题库逻辑单测：验证与 小雅答答答 等价的判定与往返映射
import fs from 'node:fs';
import vm from 'node:vm';

let code = fs.readFileSync('D:/dshwork/xiaoya-self/xiaoya-self.user.js', 'utf8');
const marker = '    if (document.readyState ===';
code = code.replace(marker, '    globalThis.__xys = { canonicalContent, contentKey, hasValidAnswer, applyStudentAnswer, rawFromAnswered, buildPlatformAnswer, flattenRich, letters, log };\n' + marker);

function fakeEl(){ return { style:{}, classList:{add(){},remove(){}}, childNodes:[], appendChild(c){return c;}, removeChild(c){return c;}, setAttribute(){}, getAttribute(){return null;}, addEventListener(){}, querySelector(){return fakeEl();}, querySelectorAll(){return [];}, getBoundingClientRect(){return{left:0,top:0};}, closest(){return null;}, click(){}, remove(){} }; }
const sandbox = {
  document: { readyState:'loading', cookie:'', head:fakeEl(), body:fakeEl(), createElement(){return fakeEl();}, getElementById(){return null;}, querySelector(){return null;}, querySelectorAll(){return [];}, addEventListener(){}, removeEventListener(){} },
  window: { location:{origin:'https://demo.ai-augmented.com',hostname:'demo.ai-augmented.com',href:'https://demo.ai-augmented.com/'}, addEventListener(){} },
  location: { origin:'https://demo.ai-augmented.com',hostname:'demo.ai-augmented.com',href:'https://demo.ai-augmented.com/' },
  GM_getValue:()=>null, GM_setValue:()=>{}, GM_xmlhttpRequest:()=>{},
  console, setTimeout, clearTimeout, JSON, URL, Map, Date, Promise, Error, String, Number, Object, Array, RegExp, encodeURIComponent, unescape, isFinite,
  btoa: (s)=>Buffer.from(s,'binary').toString('base64')
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const X = sandbox.__xys;

let pass=0, fail=0;
function eq(name, got, want){
  const g=JSON.stringify(got), w=JSON.stringify(want);
  if (g===w){pass++;console.log('PASS '+name);} else {fail++;console.log('FAIL '+name+'\n  got  '+g+'\n  want '+w);}
}
const rich = (blocks, entityMap) => JSON.stringify({ blocks, entityMap: entityMap||{} });
const tb = (t) => ({ key:'k'+(Math.random().toString(36).slice(2,6)), text:t, type:'unstyled', depth:0, inlineStyleRanges:[], entityRanges:[], data:{} });

// 1) canonicalContent：TEX 实体 + IMAGE 原子块
const title1 = rich([
  tb('求'),
  { key:'a1', text:' ', type:'unstyled', depth:0, inlineStyleRanges:[], entityRanges:[{offset:0,length:1,key:0}], data:{} },
  { key:'a2', text:'', type:'atomic', depth:0, inlineStyleRanges:[], entityRanges:[], data:{type:'IMAGE',src:'https://x/cloud/file_access/99'} }
], { '0': { type:'INLINETEX', data:{ teX:'x^2=4' } } });
eq('canonical: 公式与图片占位', X.canonicalContent(title1), '求 TEX:x^2=4 [IMAGE:99]');

// 2) contentKey：选项顺序无关
const mk = (opts) => ({ id:'q1', type:1, title: rich([tb('1+1=?')]), answer_items: opts.map((v,i)=>({ id:'o'+i, value: rich([tb(v)]) })) });
const kA = X.contentKey(mk(['2','1','3']));
const kB = X.contentKey(mk(['3','2','1']));
eq('contentKey: 选项乱序同键', kA === kB, true);
const kC = X.contentKey(mk(['2','1','4']));
eq('contentKey: 选项变化换键', kA !== kC, true);

// 3) hasValidAnswer
const q1ok = { id:'q', type:1, title:rich([tb('t')]), answer_items:[{id:'o1',value:rich([tb('A')]),answer_checked:2},{id:'o2',value:rich([tb('B')]),answer_checked:1}] };
eq('hasValid: 单选有对勾', X.hasValidAnswer(q1ok), true);
const q4empty = { id:'q', type:4, title:rich([tb('__')]), answer_items:[{id:'b1',answer:JSON.stringify({blocks:[{text:''}]})}] };
eq('hasValid: 填空空块无效', X.hasValidAnswer(q4empty), false);
const q12bad = { id:'q', type:12, title:rich([tb('排序')]), answer_items:[{id:'x1',answer:'1'},{id:'x2',answer:''}] };
eq('hasValid: 排序缺项无效', X.hasValidAnswer(q12bad), false);

// 4) 判分答案 -> raw -> 平台答案（往返一致）
function roundTrip(name, q, graded, expectPlatform) {
  const probe = JSON.parse(JSON.stringify(q));
  X.applyStudentAnswer(probe, graded);
  const raw = X.rawFromAnswered(probe);
  const platform = X.buildPlatformAnswer(q, raw);
  eq('往返: ' + name + ' (raw=' + JSON.stringify(raw) + ')', platform, expectPlatform);
}

roundTrip('单选', { id:'q1', type:1, title:rich([tb('1+1=?')]), answer_items:[{id:'o1',value:rich([tb('1')])},{id:'o2',value:rich([tb('2')])}] },
  'o2', ['o2']);

roundTrip('多选', { id:'q2', type:2, title:rich([tb('复数')]), answer_items:[{id:'o1',value:rich([tb('A')])},{id:'o2',value:rich([tb('B')])},{id:'o3',value:rich([tb('C')])}] },
  ['o1','o3'], ['o1','o3']);

roundTrip('填空', { id:'q4', type:4, title:rich([tb('__ + __ = 3')]), answer_items:[{id:'b1'},{id:'b2'}] },
  JSON.stringify({ b1:'1', b2:'2' }), [{ b1:'1', b2:'2' }]);

roundTrip('简答', { id:'q6', type:6, title:rich([tb('解释')]), answer_items:[{id:'s1'}] },
  '第一行\n第二行', ['{"blocks":[{"key":"block0","text":"第一行","type":"unstyled","depth":0,"inlineStyleRanges":[],"entityRanges":[],"data":{}},{"key":"block1","text":"第二行","type":"unstyled","depth":0,"inlineStyleRanges":[],"entityRanges":[],"data":{}}],"entityMap":{}}']);

roundTrip('排序', { id:'q12', type:12, title:rich([tb('排序')]), answer_items:[{id:'x1',value:rich([tb('一')])},{id:'x2',value:rich([tb('二')])},{id:'x3',value:rich([tb('三')])}] },
  ['x3','x1','x2'], ['x3','x1','x2']);

console.log('\n结果: PASS=' + pass + ' FAIL=' + fail);
if (fail) process.exitCode = 1;
