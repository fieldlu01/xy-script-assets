const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const src=fs.readFileSync(require.resolve('../小雅辅助工具.user.js'),'utf8').replaceAll('\r','');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'xy-layout-'));
const functions=['scanDomForUserNames','acceptDiscussionAuthors','dirUnitChildren','dirIsUnit','dirFileSize','countDirFiles','dlFileType','dlFileExt','xyLooksLikeFile','dirIcon','buildDirHtml','dirFoldKey','dirFilter','xyBindFolds','renderCourseDirectory','bindDirectory','xyBuildPanelTemplate','xyExpPanelHTML','injectIntoHost','xyExpSyncUI','xyBoardApplyState','renderNotice','autoLink'].map(name=>{
 const i=src.indexOf('    function '+name+'(');
 if(i<0)throw Error(name);
 return src.slice(i,src.indexOf('\n    }',i)+6);
}).join('\n');
const chrome=process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const file=path.join(dir,'layout.html');
const printing=src.slice(src.indexOf('    var XYHinote ='),src.indexOf('})(XYHinote);')+13)+
    src.slice(src.indexOf('    function xyExpCanvasToJPEG('),src.indexOf('    function xyExpScopeOk('));
const html=`<meta charset=utf-8><style>body{margin:0}button{font:inherit}#xy-super-console{display:flex;flex-direction:column;font:13px/1.5 "Microsoft YaHei";overflow:hidden;border:1px solid;box-sizing:border-box}</style>
<body><div id="xy-super-console"></div><script>
let light=false,T=(a,b)=>light?b:a,SCRIPT_LABEL='${src.match(/@version\s+([\d.]+)/)[1]}' ,DL_SVG=new Proxy({},{get:()=>'<svg width="14" height="14"></svg>'}),guardState={},discState={},playState={},settingsState={},hostInjected=false,xyExpCfg={scope:{q:true,mine:true,std:true},fontPt:12,fmtNormal:'docx'};
${functions}
${printing}
let saved='';
const S={key:'x',questions:[{id:7,type:1}],raws:{7:'A'},answers:{7:[1]}};
const doPull=()=>{},matchFromBank=()=>{},idsFromUrl=()=>({key:'x'}),fetchTaskState=()=>({}),
setHostStatus=()=>{},log=()=>{},xysToast=()=>{},questionText=()=>'测试题 A.北京 B.上海',hostAnswerText=()=>'A',
buildPlatformAnswer=(q,v)=>v,fillReviewed=(d,m)=>{saved=m.get(7);return {ok:1,bad:0}};
const cleanName=v=>v.trim();
const xyDirClosed=new Set(),xyFoldMemory=new Map();
const hwPaperInfo={title:"练习",description:[]};
let opened='';
const dirResourceUrl=n=>'test/'+n.id,xyGoto=url=>{opened=url};
const get=id=>document.getElementById(id), root=get('xy-super-console'),errors=[],escapeHtml=x=>x;
(async()=>{try{
{
discState.selectedNames=new Set(['旧记录']);
discState.discussionId='123';
const sample=document.createElement('div');
sample.innerHTML='<div class="course-name">课程名称</div><div class="author-name">外部作者</div><div class="discussion-item"><span class="file-name">文件名称</span><span class="author-name">周同学</span><div class="comment-content"><b class="nickname">正文昵称</b></div></div><div class="reply-item" data-discussion-id="456"><span class="reply-user">其他帖子</span></div>';
document.body.appendChild(sample);
root.innerHTML='<div class="comment-item"><span class="author-name">面板作者</span></div>';
if(scanDomForUserNames().join()!=='周同学')throw Error('discussion scope');
discState.targetNames=['周同学'];
acceptDiscussionAuthors();
if(scanDomForUserNames().length||discState.targetNames.length||discState.selectedNames.size)throw Error('API priority');
sample.remove();
}

for(const theme of ['dark','light']){
 light=theme==='light'; root.className=light?'xy-theme-light':'';
 root.innerHTML=xyBuildPanelTemplate();injectIntoHost();xyExpSyncUI();
 get('xys-block').querySelector('button').click();
 const manual=get('xy-hw-ai-input');
 manual.value='独立草稿';
 await get('xys-host-get').onclick();
 const review=get('xys-host-review');
 review.click();
 const field=get('xys-preview').querySelector('textarea');
 if(field.value!=='A')throw Error('missing match');
 field.value='B';field.dispatchEvent(new Event('input',{bubbles:true}));
 review.click();review.click();
 await get('xys-host-fill').onclick();
 if(saved!=='B'||manual.value!=='独立草稿')throw Error('edit lost');
 get('xys-preview').querySelector('button').click();
 if(field.value!=='A')throw Error('reset failed');
 get('xy-theme-toggle').textContent=light?'☀️':'🌙';
 if(get('xy-home-open').textContent.trim()!=='🏠')throw Error('home icon');
 get('xy-seg-zone').textContent='课程学习区';
 get('xy-hw-status').textContent='已提交 · 120 题 · 119.5/120 分';
 get('xy-seg-update').classList.add('is-new');
 get('xy-real-time').textContent='128h 59m 59s';
 get('xy-exp-panel').style.display='block';
 get('xy-dl-progress-wrap').style.display='block';
 get('xy-dl-course-name').textContent='工程实践与创新设计课程（实验组）'.repeat(4);
 get('xy-dl-progress-file').textContent='ProjectFinalReport'.repeat(8)+'.pdf';
 get('xy-exp-preview-body').textContent='等待题目数据';
 renderNotice({title:'更新公告',items:['欢迎反馈建议']},'xy-bc');
 const dir=get('xy-view-dir');
 xyBindFolds(root);
 for(const [id,body] of [['xy-bc-toggle','xy-bc-content'],['xy-bc2-toggle','xy-bc2-content'],['xy-hdr-engine','xy-body-engine'],['xy-hdr-actions','xy-body-actions']]){
   get(id).click();
   if(getComputedStyle(get(body)).display!=='none')throw Error('close '+id);
   xyBindFolds(root);
   if(getComputedStyle(get(body)).display!=='none')throw Error('restore '+id);
   get(id).click();
   if(getComputedStyle(get(body)).display==='none')throw Error('open '+id);
 }
 dir.style.display='block';
 const tree=[{id:1,name:'第一章 基础',_children:[{id:2,name:'案例',_children:[{id:3,name:'实验资料'.repeat(15)+'.pdf',size:3600000}]},{id:4,name:'课后作业',task_type:2}]},{id:5,name:'空章节',type:'folder'}];renderCourseDirectory(tree);
 const fold=dir.querySelector('.xy-dir-fold'), search=get('xy-dir-search'), list=get('xy-dir-list');
 if(!get('xy-dir-status').textContent.includes('2 项资源'))throw Error('wrong count');
 fold.click(); if(!dir.querySelector('.xy-dir-body').hidden)throw Error('fold');
 search.value='实验';search.dispatchEvent(new Event('input'));
 if(dir.querySelector('.xy-dir-body').hidden||!get('xy-dir-results').textContent.includes('1 项')) throw Error('filter');
 search.value='.pdf';search.dispatchEvent(new Event('input'));if(!get('xy-dir-results').textContent.includes('1 项'))throw Error('extension');
 dir.querySelector('.xy-dir-item .xy-dir-name').click();if(opened!=='test/3')throw Error('link');
 search.value='不存在';search.dispatchEvent(new Event('input'));if(get('xy-dir-empty').hidden)throw Error('empty');
 search.value='';search.dispatchEvent(new Event('input'));if(!dir.querySelector('.xy-dir-body').hidden)throw Error('restore');
 const toggle=get('xy-dir-fold-all'); if(toggle.dataset.open==='1')toggle.click();toggle.click();
 if(dir.querySelector('.xy-dir-body[hidden]'))throw Error('expand');
 toggle.click();
 renderCourseDirectory(tree);
 if(toggle.textContent!=='全部展开'||[...list.querySelectorAll('.xy-dir-body')].some(el=>el.getClientRects().length)) throw Error('collapsed after reload');
 list.dataset.course='other';renderCourseDirectory(tree);
 if(!list.querySelector('.xy-dir-body').getClientRects().length)throw Error('different course');
 list.dataset.course='';renderCourseDirectory(tree);toggle.click();
 const views=[...root.querySelectorAll('[id^="xy-view-"]')];
 for(const width of [320,360,440,640]){
  root.style.width=width+'px';
  for(const view of views){
   views.forEach(v=>v.style.display=v===view?'block':'none');
   if(view===dir){
    if(get('xy-bc-toggle').getBoundingClientRect().top>=dir.getBoundingClientRect().top||get('xy-bc2-toggle').getBoundingClientRect().top>=dir.getBoundingClientRect().top)throw Error('board order');
    for(const name of dir.querySelectorAll('.xy-dir-name'))if(name.scrollWidth>name.clientWidth+1||name.scrollHeight>name.clientHeight+1)throw Error('directory title overflow');
   }
   for(const el of root.querySelectorAll('button,label,.xy-seg-item,.xy-mini-btn,[id^="xy-view-"],#xy-drag-handle,#xy-real-time,#xy-main-body,#xy-exp-panel,#xy-handle-row2,#xy-sys-ctrl,.xy-dl-listmeta,.xy-course-dashboard-tools')){
    if(!el.clientWidth) continue;
    const r=el.getBoundingClientRect();
    const lines=new Set();
    for(const n of el.childNodes) if(n.nodeType===3&&n.textContent.trim()){
      const range=document.createRange();range.selectNodeContents(n);
      for(const rect of range.getClientRects())if(rect.width>2)lines.add(Math.round(rect.top));
    }
    if(el.scrollWidth>el.clientWidth+1||r.right>width+1||r.left<0||lines.size>1){
     errors.push([theme,width,view.id,el.id||el.className||el.textContent.trim().slice(0,14),el.scrollWidth-el.clientWidth,lines.size]);
    }
   }
  }
 }
}
const sample={type:1,typeLabel:'选择题',index:1,titleSegs:[{type:'text',value:'选择正确选项'}],options:[{letter:'A',text:'选项一'}],answerLabel:'参考答案',stdText:'A'};
const pages=await xyTypedRenderPages(Array(12).fill(sample),new Map(),{dpi:90,fontPt:12});
const jpgs=pages.map(cv=>({w:cv.width,h:cv.height,data:Uint8Array.from(atob(cv.toDataURL('image/jpeg').split(',')[1]),ch=>ch.charCodeAt(0))}));
const pdf=XYExport.makePDF(jpgs,595,842);
if(pages.length<2||jpgs[0].data[0]!==255||new TextDecoder().decode(pdf.slice(0,5))!=='%PDF-')throw Error('PDF/JPG');
document.body.textContent=JSON.stringify({pages:pages.length,views:root.querySelectorAll('[id^="xy-view-"]').length,errors});
}catch(e){document.body.textContent=e.stack}})();
</script>`;
try{
 fs.writeFileSync(file,html);
 const text=execFileSync(chrome,['--headless','--disable-gpu','--no-first-run','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',require('node:url').pathToFileURL(file).href],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000});
 const data=JSON.parse(text.split('<body>')[1].split('</body>')[0]);
 console.log(data.pages+' PDF and JPG pages');
 console.log(data.views*8+' layouts, '+data.errors.length+' issues');
 if(data.errors.length)console.log(data.errors.slice(0,12));
 if(data.errors.length||data.views<7) process.exitCode=1;
}finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:4});}
