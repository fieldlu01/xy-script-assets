const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const script = read('小雅辅助工具.user.js');
const latest = JSON.parse(read('xy-script.latest.json'));

test('脚本版本、安装链接、文档及双栏公告一致',()=>{
    assert.equal(script.match(/@version\s+(\S+)/)[1],latest.version);
    assert.equal(script.match(/@downloadURL\s+(\S+)/)[1],latest.installUrl);
    assert.equal(latest.links.install.url,latest.installUrl);
    assert.ok(read('README.md').includes('当前版本 **'+latest.version+'**'));
    assert.ok(read('CHANGELOG.md').startsWith('## '+latest.version+' ('+latest.updatedAt+')'));
    for (const [file,key] of [['notice_new.json','NOTICE'],['notice_new2.json','COMMUNITY']]) {
        const board = JSON.parse(read(file));
        assert.equal(board.version,latest.version,file);
        assert.equal(board.updatedAt,latest.updatedAt,file);
        const embedded = script.split('const EMBEDDED_'+key+' = ')[1].split(/;\r?\n/)[0];
        assert.deepEqual(JSON.parse(embedded),{title:board.title,items:board.items},file);
    }
});
