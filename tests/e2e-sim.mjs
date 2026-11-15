
// 端到端模拟：拉题 → 题库匹配 → 写入平台 → 录入题库 → 上传云端 → 去重
import fs from 'node:fs';
import vm from 'node:vm';

let code = fs.readFileSync('D:/dshwork/xiaoya-self/build/core.js', 'utf8');
const marker = '    if (document.readyState ===';
code = code.replace(marker, '    globalThis.__xys = { S, doPull, matchFromBank, doWrite, ingestOne, bank, contentKey, cloudFetch, cloudUpload, cfg, setCfg: function(p){ Object.keys(p).forEach(function(k){ cfg[k]=p[k]; }); } };\n' + marker);

const rich = (t) => JSON.stringify({ blocks: [{ key:'k', text:t, type:'unstyled', depth:0, inlineStyleRanges:[], entityRanges:[], data:{} }], entityMap:{} });
const OPT = (n) => ['A','B','C','D'].slice(0, n).map((v,i)=>({ id:'o'+i, value: rich(v), answer_checked: 1 }));

const RUNID = 'e2e' + Date.now().toString(36);
const Q = [
  { id:'q1', type:1, score:5, title: rich('单选题一 ' + RUNID), answer_items: OPT(4) },
  { id:'q2', type:2, score:5, title: rich('多选题二 ' + RUNID), answer_items: OPT(4) },
  { id:'q3', type:4, score:5, title: rich('填空题三 ' + RUNID), answer_items: [{ id:'b1' }, { id:'b2' }] },
  { id:'q4', type:5, score:5, title: rich('判断题四 ' + RUNID), answer_items: OPT(2) },
  { id:'q5', type:6, score:10, title: rich('简答题五 ' + RUNID), answer_items: [{ id:'s1' }] }
];

const postBodies = [];
const STORE = new Map();
const CLOUD = new Map();
STORE.set('xys_access_token', 'testtoken_0123456789abcdef');
const sandbox = {
  document: { readyState:'loading', cookie:'prd-access-token=TESTTOKEN', head:null, body:null, createElement(){ return { style:{}, classList:{add(){},remove(){}}, appendChild(){}, removeChild(){}, setAttribute(){}, addEventListener(){}, querySelector(){return null;}, querySelectorAll(){return [];}, remove(){} }; }, getElementById(){ return null; }, querySelector(){ return null; }, querySelectorAll(){ return []; }, addEventListener(){}, removeEventListener(){} },
  window: { location:{ origin:'https://demo.ai-augmented.com', hostname:'demo.ai-augmented.com', href:'https://demo.ai-augmented.com/app/jx-web/course_paper/mycourse/777/888' }, addEventListener(){} },
  location: { origin:'https://demo.ai-augmented.com', hostname:'demo.ai-augmented.com', href:'https://demo.ai-augmented.com/app/jx-web/course_paper/mycourse/777/888' },
  GM_getValue: (k,d) => (k === 'xys_client_id' ? 'c_e2e' : (STORE.has(k) ? STORE.get(k) : d)),
  GM_setValue: (k,v) => { STORE.set(k, v); },
  GM_xmlhttpRequest: (opts) => {
    sandbox.fetch(opts.url, { method: opts.method || 'GET', headers: opts.headers || {}, body: opts.data })
      .then(async (r) => { const txt = await r.text(); opts.onload({ status: r.status, responseText: txt }); })
      .catch((e) => opts.onload({ status: 0, responseText: 'ERR ' + e.message }));
  },
  fetch: async (url, init) => {
    const u = String(url);
    const body = init && init.body;
    if (u.indexOf('/api/jx-iresource/resource/queryResource/v3') >= 0) {
      return { ok:true, status:200, text: async () => JSON.stringify({ success:true, data:{ resource:{ id:'paper1', title:'E2E 试卷', questions: Q } } }) };
    }
    if (u.indexOf('/api/jx-iresource/survey/course/task/flow/v2') >= 0) {
      return { ok:true, status:200, text: async () => JSON.stringify({ success:true, data:{ task_flow_record:[{ answer_record_id:'rec1' }] } }) };
    }
    if (u.indexOf('/api/jx-stat/group/task/queryTaskNotices') >= 0) {
      return { ok:true, status:200, text: async () => JSON.stringify({ success:true, data:{ student_tasks:[{ node_id:'888', finish:1, end_time:'2099-01-01T00:00:00Z', task_type:2 }] } }) };
    }
    if (u.indexOf('/api/jx-iresource/survey/course/queryStuPaper/v2') >= 0) {
      // 平台判对：单选 q1 全对；多选 q2 满分；填空 q3 有分；判断 q4 全对；简答 q5 有分
      const qs = JSON.parse(JSON.stringify(Q));
      const answers = [
        { question_id:'q1', answer:'o1', correct:2, score:5 },
        { question_id:'q2', answer:['o0','o2'], correct:2, score:5 },
        { question_id:'q3', answer: JSON.stringify({ b1:'第一空', b2:'第二空' }), correct:2, score:5 },
        { question_id:'q4', answer:'o0', correct:2, score:5 },
        { question_id:'q5', answer:'这是简答内容示例', correct:2, score:10 }
      ];
      return { ok:true, status:200, text: async () => JSON.stringify({ success:true, data:{ questions: qs, answer_record:{ answers: answers } } }) };
    }
    if (u.indexOf('/api/jx-iresource/survey/answer') >= 0) {
      postBodies.push(JSON.parse(body));
      return { ok:true, status:200, text: async () => JSON.stringify({ success:true }) };
    }
    if (u.indexOf('/rest/v1/rpc/issue_device_token') >= 0) {
      return { ok:true, status:200, text: async () => JSON.stringify('testtoken_0123456789abcdef') };
    }
    if (u.indexOf('/rest/v1/rpc/fetch_answers') >= 0) {
      const keys = (JSON.parse(body || '{}').p_keys) || [];
      const rows = keys.filter(k => CLOUD.has(k)).map(k => Object.assign({ k: k }, CLOUD.get(k)));
      return { ok:true, status:200, text: async () => JSON.stringify(rows) };
    }
    if (u.indexOf('/rest/v1/rpc/vote_answers_t') >= 0) {
      const items = (JSON.parse(body || '{}').p_items) || [];
      items.forEach(function (it) { const cur = CLOUD.get(it.k); CLOUD.set(it.k, { type: it.type, raw: it.raw, votes: cur ? cur.votes + 1 : 1 }); });
      return { ok:true, status:200, text: async () => String(items.length) };
    }
    if (u.indexOf('/rest/v1/rpc/bank_count') >= 0) {
      return { ok:true, status:200, text: async () => String(CLOUD.size) };
    }
    return { ok:false, status:404, text: async () => 'no route ' + u };
  },
  console, setTimeout, clearTimeout, JSON, URL, Map, Date, Promise, Error, String, Number, Object, Array, RegExp, encodeURIComponent, unescape, isFinite,
  btoa: (s)=>Buffer.from(s,'binary').toString('base64')
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const X = sandbox.__xys;
X.setCfg({ syncMode: 'supabase', sbUrl:'https://ddjhgllaahevvmttgozg.supabase.co', sbKey:'REDACTED' });

let pass=0, fail=0;
const chk=(n,c,x)=>{ if(c){pass++;console.log('PASS '+n+(x?('  '+x):''));} else {fail++;console.log('FAIL '+n+(x?('  '+x):''));} };
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));

// ① 拉题
await X.doPull();
chk('拉题：读到 5 题', X.S.questions.length === 5, 'n=' + X.S.questions.length);
chk('拉题：拿到答题记录', X.S.recordId === 'rec1', 'id=' + X.S.recordId);

// ② 预置 2 条题库答案（模拟之前录过）
const k1 = X.contentKey(X.S.questions[0]);
const k4 = X.contentKey(X.S.questions[3]);
X.bank[k1] = { type:1, raw:'B', src:'verified', ts:Date.now() };
X.bank[k4] = { type:5, raw:'A', src:'verified', ts:Date.now() };

// ③ 题库匹配（本地 + 云端）
await X.matchFromBank();
chk('匹配：本地命中 2 题', Object.keys(X.S.answers).length === 2, 'matched=' + Object.keys(X.S.answers).length);

// ④ 写入平台
postBodies.length = 0;
await X.doWrite();
chk('写入：发出 2 条请求', postBodies.length === 2, 'n=' + postBodies.length);
const b1 = postBodies.find(b => b.question_id === 'q1');
chk('写入：单选载荷正确', b1 && JSON.stringify(b1.answer) === JSON.stringify(['o1']), JSON.stringify(b1 && b1.answer));
chk('写入：带 record/group/paper', b1 && b1.record_id === 'rec1' && b1.group_id === '777' && b1.paper_id === 'paper1', JSON.stringify({r:b1&&b1.record_id,g:b1&&b1.group_id,p:b1&&b1.paper_id}));

// ⑤ 从已批改答卷录题
const r1 = await X.ingestOne('777', '888', {});
chk('录入：5 题全部收录', r1.total === 5, JSON.stringify(r1));
chk('录入：verified=5', r1.verified === 5, 'verified=' + r1.verified);

// ⑥ 去重：同作业再录一次应被冷却拦住
const r2 = await X.ingestOne('777', '888', {});
chk('去重：同作业 7 天内重复录入被跳过', r2.skipped === true && r2.total === 0, JSON.stringify(r2));

// ⑦ 云端真的收到了吗
await sleep(1200);
const keys = X.S.questions.map(q => X.contentKey(q));
const cloud = await X.cloudFetch(keys);
chk('云端：5 题都能查到', Object.keys(cloud).length === 5, 'got=' + Object.keys(cloud).length);
chk('云端：单选题答案正确', cloud[k1] && cloud[k1].raw === 'B', JSON.stringify(cloud[k1] || null));

console.log('\n结果: PASS=' + pass + ' FAIL=' + fail);
if (fail) process.exitCode = 1;
