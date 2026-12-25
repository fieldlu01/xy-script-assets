const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(require.resolve('../小雅辅助工具.user.js'),'utf8').replaceAll('\r','');
const names = ('xyPaperRoute xyPaperSamplingIds xyHasCompletePaperScope xyVisiblePaper xyChoiceIds xyAiQueueRunTask hwSortAnswerItems hwParseAiBlocks hwBuildAnswerPayload '+
    'hashStr canonicalContent optionOrder localRaw buildPlatformAnswer idsFromUrl flattenQuestions '+
    'assertCurrent fillReviewed doPull writeOne doWrite doOneClickFill matchFromBank hwBuildMatchingPayload '+
    'xyAiNormalizeAnswer xyAiNumberedParts xyAiAnswerOne xyAiParseAnswers xyAiPlainText hwParseRichContent '+
    'hwCreateRichAnswer hwAcceptResponse hwCurrentUrlMatches hwExtractRecordId applyStudentAnswer').split(' ');
const code = names.map(name => {
    const m = src.match(new RegExp('^( *)(?:async )?function '+name+'\\(', 'm'));
    assert.ok(m,name);
    const indent = name === 'buildPlatformAnswer' ? '    ' : m[1];
    return src.slice(m.index,src.indexOf('\n'+indent+'}',m.index)+indent.length+2);
}).join('\n');
const copy = x => JSON.parse(JSON.stringify(x));
const dom = (...ids) => ({querySelectorAll:()=>ids.map(i=>({id:'question_'+i}))});
const choices = [{id:1,value:'北京'},{id:2,value:'上海'},{id:3,value:'成都'}];
const qs = [{id:11,type:1,answer_items:choices},{id:22,type:9,subQuestions:[{id:23,type:2,answer_items:choices},{id:24,type:4}]}];
function setup(){
    const noop=()=>{}, writes=[], timers=[];
    const env = {
        window:{location:{origin:'https://example.test',href:'https://example.test/course/1/resource/2/3'}},
        document:dom(), URL,URLSearchParams,S:{},bank:{},writes,timers,
        letterIndex:c=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(c),letters:i=>String.fromCharCode(65+i),
        status:noop,log:noop,bgLog:noop,xysToast:noop,saveBankSoon:noop,updateStatusLine:noop,
        typeName:String, humanErr:e=>e.message, contentKey:q=>q.id,bankKey:q=>q.id,
        syncEnabled:()=>false, sleep:async()=>{}, setTimeout:fn=>timers.push(fn),
        getToken:()=>'',origin:()=>'',loadRecordId:async()=>77,
        fetchPaper:async()=>({id:4,questions:qs,is_sampling:2}),
        loadStudentPaper:async()=>({answer_record:{id:78,sampling_questions:'11,23'}}),
        gmRequest:async req=>{writes.push(JSON.parse(req.body));return {status:200,responseText:'{"success":true}'};}
    };
    vm.runInNewContext(code,env);
    return env;
}
test('新版、旧版、资源、哈希和查询参数路由',()=>{
    for(const url of ['/course_paper/mycourse/1/3/9/4','/course_paper/mycourse/1/4/3','/#/exam/1/3?paperId=4','/?group_id=1&node_id=3&paper_id=4','/course/1/resource/2/3?paper_id=4']){
        const r=setup().xyPaperRoute(url);
        assert.deepEqual([r.groupId,r.nodeId,r.paperId],['1','3','4']);
    }
});
test('部分抽取组合题、按 DOM 排序、不修改原卷、不重复展开',()=>{
    const c=setup();
    const r=c.xyVisiblePaper([...qs,...qs[1].subQuestions],{answer_record:{sampling_questions:[11,' 23 ']}},dom(22,11));
    assert.deepEqual(copy(c.flattenQuestions(r)).map(q=>q.id),[23,11]);
    assert.equal(qs[1].subQuestions.length,2);
    assert.equal(c.xyVisiblePaper(qs,{answer_record:{sampling_questions:'22'}})[0].subQuestions.length,2);
});
test('抽题缺失可按页面回退，信息冲突不回填整卷',()=>{
    const c=setup();
    assert.equal(c.xyVisiblePaper(qs,{is_sampling:2},dom(11)).length,1);
    assert.equal(c.xyVisiblePaper(qs,{is_sampling:2}).length,0);
    assert.equal(c.xyVisiblePaper(qs,{answer_record:{sampling_questions:'99'}},dom(11)).length,0);
});
test('首屏只显示一道抽题时，批量答题等待正式题目范围',()=>{
    const c=setup();
    const provisional={is_sampling:2};
    assert.equal(c.xyHasCompletePaperScope(provisional,c.xyVisiblePaper(qs,provisional,dom(11))),false);
    const confirmed={is_sampling:2,answer_record:{sampling_questions:['11','23']}};
    assert.equal(c.xyHasCompletePaperScope(confirmed,c.xyVisiblePaper(qs.slice(0,1),confirmed,dom(11))),false);
    assert.equal(c.xyHasCompletePaperScope(confirmed,c.xyVisiblePaper(qs,confirmed,dom(11))),true);
    assert.equal(c.xyHasCompletePaperScope({},qs.slice(0,1)),true);
});

test('任务探测等待完整试卷后才调用原有答题流程',async()=>{
    const c=setup();
    const task={kind:'hw',groupId:'1',nodeId:'3',name:'模拟试卷'};
    c.window.location.href='https://example.test/course_paper/mycourse/1/4/3';
    c.window.location.pathname='/course_paper/mycourse/1/4/3';
    let fetches=0;
    let answers=0;
    Object.assign(c,{
        hwCompletePaperScope:false,hwQuestionsData:[qs[0]],hwGroupId:'1',hwNodeId:'3',
        xyAiPageNotStarted:()=>false,xyHwIsLocked:()=>false,xyAiPaperLocked:()=>false,
        logMsg:()=>{},hwCurrentUrlMatches:()=>true,
        hwProactiveFetchData:async requireComplete=>{assert.equal(requireComplete,true);fetches++;},
        xyAiWaitFor:async ready=>{
            assert.equal(ready(),false);
            assert.equal(answers,0);
            c.hwQuestionsData=qs;
            c.hwCompletePaperScope=true;
            return ready();
        },
        xyAiAutoAnswer:async opts=>{assert.equal(opts.auto,true);answers++;return c.hwQuestionsData.length;}
    });
    assert.equal(await c.xyAiQueueRunTask(task),2);
    assert.equal(fetches,1);
    assert.equal(answers,1);

    c.sleep=async()=>{c.hwNodeId='99';};
    c.xyAiWaitFor=async ready=>ready();
    await assert.rejects(c.xyAiQueueRunTask(task),/试卷已切换/);
    assert.equal(answers,1);
});
test('多选紧凑字母、无效字母、单选多值、缺空、排序不完整',()=>{
    const c=setup();
    assert.deepEqual(copy(c.hwBuildAnswerPayload({type:2,options:choices},'aC,A')),[1,3]);
    assert.equal(c.buildPlatformAnswer(qs[0],'AB'),null);
    assert.equal(c.buildPlatformAnswer(qs[0],'?'),null);
    assert.equal(c.buildPlatformAnswer({type:2,answer_items:choices},'AZ'),null);
    for(const type of [4,12]) assert.equal(c.buildPlatformAnswer({type,answer_items:choices},['A','B']),null);
});
test('题号去重、保留多行及组合题编号，缺失排序项不丢选项',()=>{
    const c=setup();
    assert.deepEqual(copy(c.hwParseAiBlocks('1.2 => A\n1.2 => B\n下一行')),[{index:'1.2',answer:'B\n下一行',lines:['B','下一行']}]);
    assert.deepEqual(copy(c.hwSortAnswerItems({answer_items:choices,answer_items_sort:'3, 1'})).map(x=>x.id),[3,1,2]);
});
test('本地顺序映射与旧记录兼容',()=>{
    const c=setup(),q=qs[0], reversed={...q,answer_items:[...choices].reverse()};
    assert.equal(c.localRaw(reversed,{order:c.optionOrder(q),raw:'A'}),'C');
    assert.equal(c.localRaw(q,{raw:'B'}),'B');
});
test('旧节点迟到的响应不能改当前记录',()=>{
    const c=setup();
    c.hwAcceptResponse('/?group_id=1&node_id=9&paper_id=4',{data:{questions:qs}});
    assert.equal(c.hwNodeId,undefined);
});
test('仅写抽到的题，使用本次答卷 ID，清除上次命中',async()=>{
    const c=setup();
    c.S.answers={999:['X']};c.bank={11:{raw:'A'},23:{raw:'AC'}};
    assert.deepEqual(copy(await c.doOneClickFill()),{ok:2,bad:0});
    assert.deepEqual(c.writes.map(x=>[x.question_id,x.record_id,x.answer]),[[11,78,[1]],[23,78,[1,3]]]);
    assert.equal(c.S.answers[999],undefined);
});
test('登录页 HTML 不计成功，部分失败不刷新',async()=>{
    const c=setup();
    c.bank={11:{raw:'A'},23:{raw:'AC'}};
    c.gmRequest=async req=>({status:200,responseText:JSON.parse(req.body).question_id===11?'<html>':'{"success":true}'});
    assert.deepEqual(copy(await c.doOneClickFill()),{ok:1,bad:1});
    assert.equal(c.timers.length,0);
});
test('403 停止后续写入',async()=>{
    const c=setup(); c.bank={11:{raw:'A'}};
    c.gmRequest=async()=>({status:403,responseText:''});
    await assert.rejects(c.doOneClickFill(),/无作答权限/);
    assert.equal(c.timers.length,0);
});
test('取题过程中切换作业即失效',async()=>{
    const c=setup();
    const pending=c.doPull();
    c.window.location.href='https://example.test/course/1/resource/2/5';
    await assert.rejects(pending,/切换/);
    assert.equal(c.writes.length,0);
});
test('数字选项 ID、对象填空、编程题数组回答正常解析',()=>{
    const c=setup(), q={type:2,answer_items:copy(choices)};
    c.applyStudentAnswer(q,['1',3]);
    assert.deepEqual(q.answer_items.map(x=>x.answer_checked),[2,1,2]);
    q.type=4;c.applyStudentAnswer(q,[{'1':0}]);
    assert.equal(JSON.parse(q.answer_items[0].answer).blocks[0].text,'0');
    q.type=10;c.applyStudentAnswer(q,[{code:'print(1)'}]);
    assert.equal(q.program_setting.code_answer,'print(1)');
});
test('拒绝跨节点答卷及空业务响应',async()=>{
    const c=setup();
    c.loadStudentPaper=async()=>({node_id:5,answer_record:{sampling_questions:[11]}});
    await assert.rejects(c.doPull(),/不匹配/);
    c.gmRequest=async()=>({status:200,responseText:'{}'});
    await assert.rejects(c.writeOne(qs[0],[1]),/未确认/);
});
test('AI 答案不会截断多选、丢弃逗号或补不存在的空位',()=>{
    const c=setup();c.xyAiPlainText=x=>x;
    const options=[{letter:'A',id:1,text:'错误'},{letter:'B',id:2,text:'正确'}];
    assert.equal(c.xyAiNormalizeAnswer({type:1,options},'AB').ok,false);
    assert.equal(c.xyAiNormalizeAnswer({type:5,options},'正确').answer,'B');
    assert.equal(c.xyAiNormalizeAnswer({type:4,sItems:[1]},'甲，乙').answer,'甲，乙');
    assert.equal(c.xyAiNormalizeAnswer({type:4,sItems:[1,2]},'甲|').ok,false);
});
test('任务探测保留八个小问并拒绝保存只答第一问的结果',async()=>{
    const c=setup();
    const blocks=Array.from({length:8},(_,i)=>({type:'ordered-list-item',depth:0,text:'模拟小问 '+(i+1)}));
    const title=c.hwParseRichContent({blocks},true).text;
    assert.equal(title.split('\n')[7],'8. 模拟小问 8');
    const q={index:1,type:6,titleText:title};
    const answers=blocks.map((_,i)=>(i+1)+'. 模拟结果 '+(i+1));
    let response=answers[0], prompt='';
    Object.assign(c,{
        XYAI_SYS_PROMPT:'',
        xyAiBuildQuestionContent:async question=>({parts:[{text:question.titleText}]}),
        xyAiExtractJson:JSON.parse,
        xyAiChat:async messages=>{
            prompt=messages[1].content;
            return JSON.stringify({answers:[{index:1,answer:response}]});
        }
    });
    const options={requireCompleteShortAnswer:true};
    await assert.rejects(c.xyAiAnswerOne(q,options),error=>error.xyBadFormat && /全部 8/.test(error.note));
    assert.match(prompt,/8\. 模拟小问 8/);
    assert.match(prompt,/共有 8 个小问/);
    response=answers.map((answer,i)=>i===7?'8. ':answer).join('\n');
    await assert.rejects(c.xyAiAnswerOne(q,options),/全部 8/);
    response=answers.join('\n');
    const result=await c.xyAiAnswerOne(q,options);
    const [draft]=c.hwBuildAnswerPayload(q,c.hwParseAiBlocks('1 => '+result.answer)[0].answer);
    assert.deepEqual(JSON.parse(draft).blocks.map(block=>block.text),answers);
    response=answers[0];
    assert.equal((await c.xyAiAnswerOne(q)).answer,response);
});
test('匹配题完整映射，漏项或无效项不写入',()=>{
    const c=setup(),q={type:13,matchingLeftItems:[{letter:'A',id:11},{letter:'B',id:12}],matchingRightItems:[{letter:'a',id:21},{letter:'b',id:22}]};
    assert.deepEqual(copy(c.hwBuildAnswerPayload(q,'A:a,b | B:b')),[{11:'21,22',12:'22'}]);
    assert.equal(c.hwBuildAnswerPayload(q,'A:a'),null);
    assert.equal(c.hwBuildAnswerPayload(q,'A:a | B:z'),null);
});
test('预览修改优先，原题库答案不变，答卷变化时停止写入',async()=>{
    const c=setup();
    c.bank={11:{raw:'A'},23:{raw:'AC'}};
    await c.doPull();
    await c.matchFromBank();
    const draft=c.S;
    await c.fillReviewed(draft,new Map([[11,[2]]]));
    assert.deepEqual(c.writes.map(w=>w.answer),[[2],[1,3]]);
    assert.equal(c.bank[11].raw,'A');
    assert.equal(c.bank[11].src,undefined);
    c.loadStudentPaper=async()=>({answer_record:{id:79,sampling_questions:'11,23'}});
    await assert.rejects(c.fillReviewed(draft,new Map()),/答卷或题目/);
    assert.equal(c.writes.length,2);
});
