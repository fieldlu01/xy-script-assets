const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../小雅辅助工具.user.js'),'utf8').replaceAll('\r','');
const names='xyStudyBlocks xyStudyMarkdown xyDocxLibrary hwExportDocx hwRenderSegments hwSafeText xyExpSegSrcs hwGetEntityByKey hwGetImageSrc hwGetFormula hwParseRichContent xyExpCollect doExport'.split(' ');
function setup(){
    const env={window:{location:{origin:'https://example.test'}},URL,Blob,showToast:()=>{},hwHydrateImageMap:async()=>new Map(),
        hwQuestionsData:[{id:45,type:1,options:[{id:1,letter:'A'},{id:2,letter:'B'}]}],hwRecordId:'8',hwPaperId:'7',
        hwPdfQuestions:[{index:'2.1',typeLabel:'单选题',titleSegments:[{type:'text',value:'例题'}],options:[{letter:'A',text:'甲'},{letter:'B',text:'乙'}]}],
        hwSubmissionResult:{questionResults:[{id:45,userAnswer:'A',standardAnswer:''}]},
        xyReadMatches:()=>new Map([['45',{ids:[2],text:'A'}]])};
    for(const name of names){
        const start=source.match(new RegExp('^    (?:async )?function '+name+'\\(', 'm')).index;
        const first=source.slice(start,source.indexOf('\n',start));
        const end=first.endsWith('}')?start+first.length:name==='hwRenderSegments'?source.indexOf('return paras}',start)+13:source.indexOf('\n    }',start)+6;
        vm.runInNewContext(source.slice(start,end),env);
    }
    return env;
}
const meta={title:'练习一',description:[{type:'text',value:'公共说明'}]};
const scope={q:true,mine:true,std:true};
test('富文本保留公式位置、原子块图片',()=>{
    const e=setup();
    const r=e.hwParseRichContent({blocks:[{text:'前 后',entityRanges:[{offset:1,length:1,key:0}]},{type:'atomic',data:{},text:' ',entityRanges:[{offset:0,length:1,key:1}]}],entityMap:{0:{type:'INLINETEX',data:{teX:'x^2'}},1:{type:'IMAGE',data:{src:'https://example.test/a.jpg'}}}});
    assert.equal(r.segments.map(x=>x.value||x.src).join('|'),'前|x^2|后|https://example.test/a.jpg');
});
test('Markdown 标记答案来源，正确映射选项并遵守导出范围',()=>{
    const e=setup(),items=e.xyExpCollect();
    const output=opts=>e.xyStudyMarkdown(e.xyStudyBlocks(items,opts,meta,{}));
    assert.match(output(scope),/2\.1[\s\S]*题库参考答案（未核验）：B/);
    assert.doesNotMatch(output({q:true}),/我的作答|题库参考/);
    assert.doesNotMatch(output({std:true}),/公共说明|例题|甲|我的作答/);
    e.hwSubmissionResult.questionResults[0].standardAnswer='A.甲';
    const md=e.xyStudyMarkdown(e.xyStudyBlocks(e.xyExpCollect(),scope,meta,{}));
    assert.match(md,/标准答案：A.甲/);
    assert.doesNotMatch(md,/未核验/);
});
test('JSON 只备份本次匹配，不下载空文件',async()=>{
    const e=setup();let blob;
    Object.assign(e,{bank:{old:'old'},S:{},xysToast:()=>{},setTimeout:()=>{},idsFromUrl:()=>({key:'k'}),
        document:{createElement:()=>({click(){},remove(){}}),body:{appendChild(){}}},URL:{createObjectURL:b=>{blob=b;return 'blob:test'}},
        bankKey:q=>q.id,optionOrder:()=>[],questionText:()=>''});
    e.doExport(true);assert.equal(blob,undefined);
    e.S={key:'k',questions:[{id:2,type:1}],answers:{2:[12]},raws:{2:'A'}};
    e.doExport(true);
    const saved=JSON.parse(await blob.text());
    assert.deepEqual(Object.keys(saved.bank),['2']);assert.equal(saved.bank[2].raw,'A');
});
test('生成可解析的 Word 文档',{skip:!process.env.XY_DOCX},async()=>{
    const e=setup();e.docx=require(process.env.XY_DOCX);
    const rows=e.xyStudyBlocks(e.xyExpCollect(),scope,meta,{});
    const file=await e.hwExportDocx(rows,12);
    const bytes=Buffer.from(await file.arrayBuffer());
    assert.equal(bytes.toString('ascii',0,2),'PK');
    fs.writeFileSync(process.env.TEMP+'/xy-sample.docx',bytes);
});
