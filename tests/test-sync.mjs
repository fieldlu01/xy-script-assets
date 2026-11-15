
// 云题库三种后端适配器单测（mock GM_xmlhttpRequest，不联网）
import fs from 'node:fs';
import vm from 'node:vm';

let code = fs.readFileSync('D:/dshwork/xiaoya-self/xiaoya-self.user.js', 'utf8');
const marker = '    if (document.readyState ===';
const expose = '    globalThis.__xys = { cfg, cloudFetch, cloudUpload, syncMode, syncEnabled, davBase, bankKey, buildPlatformAnswer, setCfg: function (p) { Object.keys(p).forEach(function (k) { cfg[k] = p[k]; }); } };\n';
code = code.replace(marker, expose + marker);

let calls = [];
function fakeEl() {
  return { style: {}, classList: { add(){}, remove(){} }, childNodes: [], appendChild(c){ this.childNodes.push(c); return c; },
    removeChild(c){ return c; }, setAttribute(){}, getAttribute(){ return null; }, addEventListener(){},
    querySelector(){ return fakeEl(); }, querySelectorAll(){ return []; }, getBoundingClientRect(){ return { left:0, top:0 }; },
    closest(){ return null; }, click(){}, remove(){} };
}
const documentStub = { readyState: 'loading', cookie: '', head: fakeEl(), body: fakeEl(), createElement(){ return fakeEl(); },
  getElementById(){ return null; }, querySelector(){ return null; }, querySelectorAll(){ return []; }, addEventListener(){}, removeEventListener(){} };

function hrefsOf(xml) {
  const out = [];
  const re = /<[^:>]*:?href>([^<]+)<\/[^:>]*:?href>/g;
  let m;
  while ((m = re.exec(xml))) out.push({ textContent: m[1] });
  return out;
}
class FakeDOMParser {
  parseFromString(xml) { return { getElementsByTagNameNS: () => hrefsOf(xml) }; }
}

function route(opts) {
  const url = String(opts.url);
  if (opts.method === 'PROPFIND') {
    return { status: 207, responseText: '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">' +
      '<d:response><d:href>/dav/xiaoya-bank/</d:href></d:response>' +
      '<d:response><d:href>/dav/xiaoya-bank/contrib-1.json</d:href></d:response>' +
      '<d:response><d:href>/dav/xiaoya-bank/contrib-2.json</d:href></d:response></d:multistatus>' };
  }
  if (opts.method === 'PUT') return { status: 201, responseText: '' };
  if (url.indexOf('/answers?keys=') >= 0) {
    return { status: 200, responseText: JSON.stringify({ answers: { abcd1234_1a: { type: 1, raw: 'B', votes: 3 } } }) };
  }
  if (/\/answers$/.test(url) && opts.method === 'POST') {
    return { status: 200, responseText: JSON.stringify({ ok: true, accepted: 1 }) };
  }
  if (url.indexOf('/rest/v1/answer_top') >= 0) {
    return { status: 200, responseText: JSON.stringify([{ k: 'abcd1234_1a', type: 1, raw: 'C', votes: 2 }]) };
  }
  if (url.indexOf('/rest/v1/rpc/fetch_answers') >= 0) {
    return { status: 200, responseText: JSON.stringify([{ k: 'abcd1234_1a', type: 1, raw: 'C', votes: 2 }]) };
  }
  if (url.indexOf('/rest/v1/rpc/bank_count') >= 0) return { status: 200, responseText: '42' };
  if (url.indexOf('/rest/v1/rpc/issue_device_token') >= 0) return { status: 200, responseText: '"testtoken_issued_0123456789"' };
  if (url.indexOf('/rest/v1/rpc/vote_answers_t') >= 0) return { status: 200, responseText: '1' };
  if (url.indexOf('/rest/v1/rpc/vote_answers') >= 0) return { status: 200, responseText: '1' };
  if (url.indexOf('/shards/') >= 0) {
    const m = url.match(/\/shards\/([0-9a-f]{2})\.json$/);
    if (m && m[1] === 'eb') {
      return { status: 200, responseText: JSON.stringify({ v: 1, e: [['abcd1234_1a', 1, 'B']] }) };
    }
    return { status: 404, responseText: 'not found' };
  }
  if (url.indexOf('/bank.json') >= 0) {
    return { status: 200, responseText: JSON.stringify({ version: 1, bank: { abcd1234_1a: { type: 1, raw: 'B', src: 'verified' } } }) };
  }
  if (url.indexOf('/extra.json') >= 0) {
    return { status: 200, responseText: JSON.stringify({ entries: [
      { key: 'abcd1234_1a', type: 1, raw: 'B' },
      { key: 'abcd1234_1a', type: 1, raw: 'C' },
      { key: 'abcd1234_1a', type: 1, raw: 'B' }
    ] }) };
  }
  if (url.indexOf('contrib-1.json') >= 0) {
    return { status: 200, responseText: JSON.stringify({ entries: [{ key: 'abcd1234_1a', type: 1, raw: 'B' }] }) };
  }
  if (url.indexOf('contrib-2.json') >= 0) {
    return { status: 200, responseText: JSON.stringify({ entries: [{ key: 'abcd1234_1a', type: 1, raw: 'B' }, { key: 'abcd1234_1a', type: 1, raw: 'C' }] }) };
  }
  return { status: 404, responseText: 'no route ' + url };
}

const sandbox = {
  document: documentStub, DOMParser: FakeDOMParser, btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  window: { location: { origin: 'https://demo.ai-augmented.com', hostname: 'demo.ai-augmented.com', href: 'https://demo.ai-augmented.com/x' }, addEventListener(){} },
  location: { origin: 'https://demo.ai-augmented.com', hostname: 'demo.ai-augmented.com', href: 'https://demo.ai-augmented.com/x' },
  GM_getValue: (k, d) => (k === 'xys_access_token' ? 'testtoken_0123456789abcdef' : (d === undefined ? null : d)), GM_setValue: () => {},
  GM_xmlhttpRequest: (opts) => {
    calls.push({ method: opts.method, url: String(opts.url), headers: opts.headers || {}, body: opts.data });
    setTimeout(() => { const r = route(opts); opts.onload({ status: r.status, responseText: r.responseText }); }, 0);
  },
  console, setTimeout, clearTimeout, JSON, URL, Map, Date, Promise, Error, String, Number, Object, Array, RegExp, encodeURIComponent, unescape
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const X = sandbox.__xys;

let pass = 0, fail = 0;
function eq(name, got, want) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + '\n  got  ' + g + '\n  want ' + w); }
}

// off 模式：不发请求
calls = [];
X.setCfg({ syncMode: 'off', cloudUrl: '' });
eq('off: read 返回空且不联网', await X.cloudFetch(['abcd1234_1a']), {});
eq('off: 没有任何请求', calls.length, 0);

// worker 模式
calls = [];
X.setCfg({ syncMode: 'worker', cloudUrl: 'https://bank.example/' });
const r1 = await X.cloudFetch(['abcd1234_1a']);
eq('worker: 读到的答案', r1.abcd1234_1a.raw, 'B');
eq('worker: URL 无重复斜杠', calls[0].url, 'https://bank.example/answers?keys=abcd1234_1a');
calls = [];
await X.cloudUpload([{ key: 'abcd1234_1a', type: 1, q: 'x', raw: 'B' }]);
eq('worker: 写入路径', calls[0].url, 'https://bank.example/answers');
eq('worker: 写入体', JSON.parse(calls[0].body).entries[0].raw, 'B');

// supabase 模式
calls = [];
X.setCfg({ syncMode: 'supabase', sbUrl: 'https://abc.supabase.co/', sbKey: 'anon-key' });
const r2 = await X.cloudFetch(['abcd1234_1a']);
eq('supabase: 读到的答案', r2.abcd1234_1a.raw, 'C');
eq('supabase: 带令牌走 fetch_answers', calls[0].url.indexOf('/rest/v1/rpc/fetch_answers') >= 0, true);
eq('supabase: 带 apikey 头', calls[0].headers.apikey, 'anon-key');
calls = [];
await X.cloudUpload([{ key: 'abcd1234_1a', type: 1, q: 'x', raw: 'B' }]);
eq('supabase: 写入走 vote_answers_t', calls[0].url, 'https://abc.supabase.co/rest/v1/rpc/vote_answers_t');
eq('supabase: rpc 载荷', JSON.parse(calls[0].body).p_items[0].k, 'abcd1234_1a');

// webdav 模式
calls = [];
X.setCfg({ syncMode: 'webdav', davUrl: 'https://dav.example/dav', davUser: 'u', davPass: 'p' });
eq('webdav: 目录拼接', X.davBase(), 'https://dav.example/dav/xiaoya-bank/');
const r3 = await X.cloudFetch(['abcd1234_1a']);
eq('webdav: 合并后票数（B 出现 2 次）', r3.abcd1234_1a.raw, 'B');
eq('webdav: 先 PROPFIND', calls[0].method, 'PROPFIND');
eq('webdav: 带 Basic 认证', calls[0].headers.Authorization.indexOf('Basic ') === 0, true);
calls = [];
await X.cloudUpload([{ key: 'abcd1234_1a', type: 1, q: 'x', raw: 'B' }]);
eq('webdav: 写入用 PUT', calls[0].method, 'PUT');
eq('webdav: 文件名是分片', /contrib-\d+-[a-z0-9]+\.json$/.test(calls[0].url), true);
eq('webdav: 体是 entries 数组', Array.isArray(JSON.parse(calls[0].body).entries), true);

// static 模式（Gist / jsdelivr，只读、零成本）
calls = [];
X.setCfg({ syncMode: 'static', staticUrls: 'https://cdn.example/bank.json' });
const r4 = await X.cloudFetch(['abcd1234_1a']);
eq('static: 从 bank.json 读到答案', r4.abcd1234_1a.raw, 'B');
eq('static: 只发 GET', calls.length, 1);
eq('static: 没有多余请求头', Object.keys(calls[0].headers).length, 0);

calls = [];
X.setCfg({ syncMode: 'static', staticUrls: 'https://cdn.example/bank.json, https://cdn.example/extra.json' });
const r5 = await X.cloudFetch(['abcd1234_1a']);
eq('static: 多库合并按票数取最高（B 3 票 > C 1 票）', r5.abcd1234_1a.raw, 'B');
eq('static: 两个库都读了', calls.length, 2);

calls = [];
await X.cloudUpload([{ key: 'abcd1234_1a', type: 1, raw: 'B' }]);
eq('static: 写入不发请求（只读）', calls.length, 0);

calls = [];
X.setCfg({ syncMode: 'static', staticUrls: 'ftp://bad, not-a-url' });
eq('static: 非法地址被过滤', await X.cloudFetch(['abcd1234_1a']), {});
eq('static: 非法地址不发请求', calls.length, 0);

// 分片模式（大库）
function shardOf(k) {
  const s = String(k);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return ('0' + (h & 255).toString(16)).slice(-2);
}
const shardKey = 'abcd1234_1a';
console.log('INFO shard of ' + shardKey + ' =', shardOf(shardKey));

calls = [];
X.setCfg({ syncMode: 'static', staticUrls: '', staticShardBase: 'https://cdn.example/shards/' });
const r6 = await X.cloudFetch([shardKey, 'zzzzzzzz_1']);
eq('shard: 命中分片里的答案', r6[shardKey] && r6[shardKey].raw, 'B');
eq('shard: 只请求需要的分片数（2 个 key -> <=2 个请求）', calls.length <= 2, true);

calls = [];
await X.cloudFetch([shardKey]);
eq('shard: 10 分钟缓存生效（不再请求）', calls.length, 0);

calls = [];
X.setCfg({ syncMode: 'static', staticUrls: '', staticShardBase: 'https://cdn.example/shards2/' });
const r7 = await X.cloudFetch([shardKey]);
eq('shard: 404 分片不报错、返回空', r7[shardKey], undefined);

console.log('\n结果: PASS=' + pass + ' FAIL=' + fail);
if (fail) process.exitCode = 1;
