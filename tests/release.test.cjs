const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const script = read('小雅辅助工具.user.js');
const latest = JSON.parse(read('xy-script.latest.json'));

test('脚本版本、安装链接、文档及双栏公告一致',()=>{
    assert.ok(script.includes('href="https://afdian.com/a/blankarios"'));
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
        const fallback = JSON.parse(embedded);
        assert.deepEqual(fallback,board,file);
        for (const item of [board,fallback]) {
            assert.ok(typeof item.title==='string' && Array.isArray(item.items) && item.items.every(v=>typeof v==='string'),file);
        }
    }
});

test('兼容模式和脚本头使用相同版本',()=>{
    assert.equal(script.match(/var SCRIPT_VERSION = '([^']+)'/)[1],latest.version);
});

test('更新检查恢复缓存提示，拒绝异常响应，超时后可重试',()=>{
    const vm=require('node:vm');
    let request, saved;
    const ctx={
        SCRIPT_VERSION:latest.version,SCRIPT_IS_BETA:false,SCRIPT_UPDATE:{infoURL:'test'},
        xyUpdateCacheRead:()=>({info:{version:latest.version.replace(/\d+$/, n => String(Number(n)+1))}}),
        xyUpdateCacheWrite:info=>saved=info, GM_setValue(){},
        GM_xmlhttpRequest:r=>request=r,xyUpdateHeaderButton(){},xyUpdateRenderModal(){}
    };
    vm.runInNewContext(script.slice(script.indexOf('function compareVersion('),script.indexOf('function xyCloseUpdateModal('))+
        script.slice(script.indexOf('function xyUpdateCheck('),script.indexOf('function xyUpdateAutoCheck('))+
        'this.state=xyUpdateState;',ctx);
    assert.equal(ctx.state.hasNew,true);
    for(const [status,version] of [[500,'9.0'],[200,'bad'],[200,null]]){
        ctx.xyUpdateCheck(true);
        request.onload({status,responseText:JSON.stringify({version})});
        assert.ok(ctx.state.error);
        assert.equal(saved,undefined);
    }
    ctx.xyUpdateCheck(true);
    request.ontimeout();
    assert.equal(ctx.state.isChecking,false);
    for(const [version,newer] of [['3.7.6.9',false],[latest.version,false],[latest.version.replace(/\d+$/, n => String(Number(n)+1)),true]]){
        ctx.xyUpdateCheck(true);
        request.onload({status:200,responseText:'\uFEFF'+JSON.stringify({version})});
        assert.equal(ctx.state.error,'');
        assert.equal(ctx.state.hasNew,newer);
        assert.equal(saved.version,version);
    }
});

test('公告播放页和视频指向同一版本的演示',()=>{
    const watch = new URL(latest.links.watch.url);
    const video = new URL(latest.links.video.url);
    const demoVersion = read('README.md').match(/录制于 (\d+(?:\.\d+){3})/)[1];
    const root = 'https://gitee.com/fieldlu/xy-script-assets/';
    const resource = 'docs/hivemind-'+demoVersion+'.mp4';
    assert.equal(watch.href,root+'blob/main/'+resource);
    assert.equal(video.href,root+'raw/main/'+resource);
    assert.ok(read('README.md').includes(watch.href));
    assert.equal(fs.readFileSync(path.join(__dirname,'..',resource)).toString('ascii',4,8),'ftyp');
    assert.equal(script.split('/* === XIAOYA HIVEMIND START === */').length,2);
});

test('学习社区发布入口与升级提醒',()=>{
    assert.ok(latest.notes.join(' ').includes('学习社区'));
    assert.ok(script.includes("notes: '交流', ai: '精读'"));
    assert.ok(script.includes("if (firstMount) selectWorkspace(true)"));
    assert.ok(script.includes("!wasOpen) setTab('notes')"));
    assert.ok(script.includes('/functions/v1/hm-forum'));
    assert.ok(read('notice_new.json').includes(latest.links.watch.url));
    assert.ok(read('notice_new2.json').includes('聊天室'));
    const preview='docs/community-'+latest.version+'.png';
    assert.ok(read('README.md').includes(preview));
    assert.ok(fs.statSync(path.join(__dirname,'..',preview)).size>1000);
    const vm=require('node:vm'),ctx={};
    vm.runInNewContext(script.slice(script.indexOf('function compareVersion('),script.indexOf('\n    }',script.indexOf('function compareVersion('))+6),ctx);
    for(const old of ['3.7.7.3','3.7.7.12'])assert.equal(ctx.compareVersion(latest.version,old)>0,true);
});
