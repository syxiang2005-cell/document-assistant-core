'use strict'
const $=s=>document.querySelector(s), page=$('#page'), modal=$('dialog')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const nav=['活动方案','任务排期','经费预算','数据洞察','灵感画板','海报设计','报名原型']
const ids=['doc','tasks','sheet','insights','board','design','prototype']
const icons=['▤','▦','▥','◔','◇','◩','◫']
const statuses=['待开始','进行中','已完成'], modes=['阅读','修订','编辑']
const button=(a,t,c='')=>`<button data-a="${a}" class="${c}">${t}</button>`
const options=(arr,v)=>arr.map(t=>`<option ${t===v?'selected':''}>${esc(t)}</option>`).join('')
const keyName='paper-demo-1225-v1'
function seed(){
 const html='<h2>在湖边，读一本慢书</h2><p>周六下午 3 点，我们在湖畔书屋见面。带一本最近舍不得合上的书，读给陌生人听。</p><blockquote>这次不做整本书的分享。选一页，讲讲它为什么留在你心里。</blockquote><h2>活动流程</h2><ul><li>15:00　签到，写一张匿名书签</li><li>15:15　分组共读，每人分享 5 分钟</li><li>16:15　交换书签，自由交流</li></ul><h2>出发前</h2><p>本期开放 24 个名额，报名截止到周五。若遇下雨，活动移至书屋二楼。</p>'
 const shape=(kind,x,y,w,h,fill,text,color='#21473c',font=17)=>({...makeItem(kind,x,y),w,h,fill,text,color,font})
 return {draft:html,versions:[html],suggestions:[{old:'24 个名额',next:'30 个名额'}],comments:['雨天也能按计划进行吗？'],role:1,days:7,
 tasks:[['确认场地','小南',2,1,3],['征集共读书目','阿禾',1,2,7],['制作活动海报','青屿',1,4,9],['开放报名','小南',0,10,16],['印制书签','阿禾',0,13,17],['现场布置','青屿',0,18,19]].map(([name,owner,s,start,end])=>row({name,owner,s:statuses[s],start,end})),
 budget:[['场地','场地租用',1,480],['物料','定制书签',30,3],['餐饮','茶饮',24,12],['物料','海报',4,15]],
 board:[shape('note',62,56,198,153,'#ffedb4','如何让大家开口？\n\n用一句话介绍一本书'),shape('note',326,118,188,170,'#c6e8dc','匿名书签\n\n写下喜欢的句子\n随机交换'),shape('note',570,216,188,145,'#f6d5ca','散场以后\n\n把推荐书单留给下一期')],
 design:[shape('rect',197,22,420,405,'#174f45',''),shape('ellipse',460,57,126,126,'#f6bc75',''),shape('text',222,80,230,116,'#174f45','在湖边\n读一本慢书','#fff7e6',34),shape('rect',240,236,332,2,'#83b8a6',''),shape('text',224,268,355,90,'#174f45','周末读书会   /   01\n周六 15:00     湖畔书屋','#ffedbe',20)],
 prototype:['湖畔读书会','带上一本书，交换一张书签。','立即报名','报名成功，周六见！']}
}
let state
try{state=JSON.parse(localStorage.getItem(keyName))}catch{}
state??=seed()
let tab=0,mode=2,viewId=1,query='',selected=0,visitor=false,timer,group=0,preview=false
const published=()=>state.versions.at(-1)
function toast(t){$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,2600)}
function save(){try{localStorage.setItem(keyName,JSON.stringify(state));$('#sync').textContent='已保存在本机浏览器'}catch{$('#sync').textContent='仅本次有效';toast('本机存储不可用，请在离开前导出')}}
function show(title,html){modal.innerHTML=`<div class="between"><h2>${title}</h2>${button('close','关闭')}</div>${html}`;modal.showModal()}
function download(name,t,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function render(){
 $('nav').innerHTML=nav.map((n,i)=>button('go:'+i,'<b>'+icons[i]+'</b>'+n,i===tab?'active':'')).join('')
 $('header').innerHTML=`<span>周末读书会　 /　 <b>${nav[tab]}</b></span><div class="row"><small class="badge">本地体验版</small>${button('help','体验指南')}${tab?'':visitor?button('owner','返回管理人','primary'):button('history','版本记录')+button('share','分享预览','primary')}</div>`
 ;[doc,tasks,sheet,insights,canvas,canvas,proto][tab]()
}
function route(){tab=Math.max(0,ids.indexOf(location.hash.slice(1)));selected=0;visitor=false;mode=2;render();window.scrollTo(0,0)}
window.onhashchange=route
function clean(html){
 const tpl=document.createElement('template');tpl.innerHTML=html
 function safe(n){if(n.nodeType===3)return esc(n.textContent)
 const name=n.localName,inner=Array.from(n.childNodes,safe).join('')
 if(name==='br')return '<br>'
 return ['b','strong','i','em','u','s','h2','h3','p','div','ul','ol','li','blockquote','table','tbody','tr','td','th'].includes(name)?'<'+name+'>'+inner+'</'+name+'>':inner}
 return Array.from(tpl.content.childNodes,safe).join('')
}
function doc(){
 const editing=mode===2, limit=visitor?state.role:2
 if(visitor&&!state.days){page.innerHTML='<h2>分享链接已过期</h2><p>这位访客没有其他访问权限。</p>';return}
 page.innerHTML=`<div class="split"><div>${$('#art').innerHTML}<div class="between" style="margin-top:20px"><h1>湖畔读书会 · 活动方案</h1><div class="row">${modes.slice(0,limit+1).map((m,i)=>button('mode:'+i,m,i===mode?'active':'')).join('')}</div></div>
 <div class="between"><small id="version">${editing?'草稿 · 修改后自动保存':'已发布版本 V'+state.versions.length}　${visitor?'受邀人视角':'管理人视角'}</small><div class="row">${button('text','导出文本')}${editing&&!visitor?button('publish','发布更新','primary'):''}</div></div>
 ${editing?'<div class="tools">'+['粗体','斜体','标题','正文','引用','列表','编号','撤销','重做'].map((s,i)=>button('fmt:'+i,s)).join('')+'</div>':'<hr>'}
 <article contenteditable="${editing}" spellcheck="false">${clean(editing?state.draft:published())}</article></div>
 <div><section class="panel"><h3>${modes[mode]}模式</h3><p>${['读者看到最近一次发布的版本。切换至编辑可对照草稿。','在定稿中选中一段文字，再提出替换建议。','点击正文直接改写。切到阅读可核对已发布的版本。'][mode]}</p>${mode===1?button('suggest','＋ 提出修订','primary'):button('go:1','查看任务排期 →')}</section>
 <section class="panel"><h3>待审修订　${state.suggestions.length}</h3>${state.suggestions.map((s,i)=>`<p><del>${esc(s.old)}</del>　<ins>${esc(s.next)}</ins></p>${visitor?'':button('accept:'+i,'接受','active')+' '+button('reject:'+i,'拒绝')}<hr>`).join('')||'<small>暂无待审建议</small>'}<p>接受后先写入草稿，发布后读者才会看到。</p></section>
 <section class="panel"><h3>讨论　${state.comments.length}</h3>${state.comments.map((c,i)=>`<p>${esc(c)}</p>${visitor?'':button('done:'+i,'标为解决')}<hr>`).join('')}<textarea id="comment" placeholder="写下你的想法"></textarea>${button('comment','发送评论')}</section></div></div>`
 const a=$('article')
 a.oninput=()=>{state.draft=clean(a.innerHTML);save();$('#version').textContent='草稿 · 未发布'}
 a.onpaste=e=>{e.preventDefault();if(editing)document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}
 a.ondrop=e=>e.preventDefault()
}
function suggest(){
 const sel=getSelection(),old=$('article').contains(sel.anchorNode)?sel.toString():''
 show('提出修订',`<label>定稿原文<input id="old" value="${esc(old)}" placeholder="例如 湖畔书屋"></label><label>替换为<input id="next" placeholder="例如 林间书屋"></label><small>请选择同一段内唯一出现的文字。</small><p id="error"></p>${button('submit','提交建议','primary')}`)
}
function match(html,old){
 const box=document.createElement('div');box.innerHTML=clean(html)
 if(findQuote(box.textContent,old).deleted)return
 const walker=document.createTreeWalker(box,NodeFilter.SHOW_TEXT)
 while(walker.nextNode())if(walker.currentNode.data.includes(old))return {box,node:walker.currentNode}
}


const views=['表格','看板','卡片','日历','甘特图']
const title=(t,d,extra='')=>`<div class="between"><h1>${t}</h1><div class="row">${extra}</div></div><p>${d}</p>`
function allowDrag(){
 for(const card of page.querySelectorAll('.lane .card')){
  card.draggable=true
  card.ondragstart=e=>e.dataTransfer.setData('text/plain',card.dataset.a.split(':')[1])
 }
 for(const lane of page.querySelectorAll('.lane')){
  lane.ondragover=e=>e.preventDefault()
  lane.ondrop=e=>{
   e.preventDefault()
   const record=state.tasks.find(r=>r.id===e.dataTransfer.getData('text/plain'))
   if(record){record.values.s=lane.dataset.lane;save();records()}
  }
 }
}
function tasks(){
 page.innerHTML=title('筹备任务','点击任务编辑详情，或在看板中拖动卡片改变状态。五种视图同步更新。',button('add','＋ 新建任务','primary'))+`<div class="tools">${views.map((t,i)=>button('view:'+i,t,viewId===i?'active':'')).join('')}<input type="search" id="search" value="${esc(query)}" placeholder="搜索任务或负责人"></div><div id="records"></div>`
 $('#search').oninput=e=>{query=e.target.value;records()};records()
}
function records(){
 const fields=['name','owner','s','start','end'].map(id=>({type:'text',id})),rs=dataViewRecords({fields,records:state.tasks},{},query)
 const card=r=>button('task:'+r.id,`<b>${esc(r.values.name)}</b><small>${esc(r.values.owner)} · 6 月 ${r.values.start}–${r.values.end} 日</small><span class="badge">${r.values.s}</span>`,'card')
 const table=()=>`<div class="scroll"><table><tr><th>任务</th><th>负责人</th><th>进度</th><th>六月排期</th></tr>${rs.map(({id,values:v})=>`<tr><td>${button('task:'+id,esc(v.name))}</td><td>${esc(v.owner)}</td><td>${v.s}</td><td>${v.start} – ${v.end} 日</td></tr>`).join('')}</table></div>`
 const board=()=>'<div class="grid">'+statuses.map(s=>{const list=rs.filter(r=>r.values.s===s);return `<div class="lane" data-lane="${s}"><b>${s}　${list.length}</b>${list.map(card).join('')}</div>`}).join('')+'</div>'
 const calendar=()=>`<h3>2026 年 6 月 · 按截止日</h3><div class="scroll"><div class="calendar">${[...'一二三四五六日'].map(d=>'<b>周'+d+'</b>').join('')}${Array.from({length:30},(_,i)=>`<div class="day">${i+1}${rs.filter(r=>r.values.end===i+1).map(r=>button('task:'+r.id,esc(r.values.name))).join('')}</div>`).join('')}</div></div>`
 const gantt=()=>'<div class="stack"><small>6 月 1 日 — 6 月 30 日</small>'+rs.map(({id,values:v})=>`<button class="row" data-a="task:${id}"><span style="width:26%">${esc(v.name)}</span><span class="track"><div class="bar" style="margin-left:${(v.start-1)*100/30}%;width:${(v.end-v.start+1)*100/30}%"></div></span>${v.start}–${v.end} 日</button>`).join('')+'</div>'
 $('#records').innerHTML=rs.length?[table,board,()=>'<div class="grid">'+rs.map(card).join('')+'</div>',calendar,gantt][viewId]():'没有匹配的任务'
 allowDrag()
}
function task(id){
 const r=state.tasks.find(r=>r.id===id),v=r?.values||{start:1,end:3,s:statuses[0]}
 show(r?'编辑任务':'新建任务',`<label>任务名称<input id="name" maxlength="60" value="${esc(v.name)}"></label><label>负责人<input id="owner" maxlength="24" value="${esc(v.owner)}"></label><label>状态<select id="status">${options(statuses,v.s)}</select></label><div class="row">${['start','end'].map((k,i)=>`<label>6 月${i?'截止':'开始'}日<input id="${k}" type="number" min="1" max="30" value="${v[k]}"></label>`).join('')}</div><p id="error"></p>${button('saveTask:'+id,'保存','primary')} ${r?button('remove:'+id,'删除任务'):''}`)
}
const money=n=>'¥ '+Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2})
const total=r=>calculate('[数量]*[单价]',key=>r[key==='数量'?2:3])
function sheet(){
 page.innerHTML=title('活动预算','修改数量或单价，小计和数据洞察会一起变化。',button('csv','导出 CSV')+button('line','＋ 新增一行','primary'))+`<div class="scroll"><table><thead><tr>${['类别','项目','数量','单价（元）','小计',''].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${state.budget.map((r,i)=>`<tr>${r.map((c,j)=>`<td><input aria-label="第${i+1}行第${j+1}列" data-cell="${i},${j}" ${j>1?'type="number" min="0" max="999999" step="0.01"':''} value="${esc(c)}"></td>`).join('')}<td id="cost${i}" style="min-width:100px">${money(total(r))}</td><td>${button('del:'+i,'×')}</td></tr>`).join('')}</tbody></table></div><div class="tip between"><b id="sum"></b>${button('go:3','查看费用分布 →')}</div>`
 function sum(){$('#sum').textContent='预算合计　'+money(state.budget.reduce((n,r)=>n+total(r),0))}
 sum()
 page.oninput=e=>{if(!e.target.dataset.cell)return
 const [i,j]=e.target.dataset.cell.split(',').map(Number),r=state.budget[i]
 if(j>1&&!e.target.validity.valid)return
 r[j]=j>1?+e.target.value:e.target.value
 $('#cost'+i).textContent=money(total(r));sum();save()}
}
function insights(){
 const s=summarize(state.budget.map(r=>[r[group],total(r)]),0,1,'sum')
 page.innerHTML=title('费用分布','数据来自经费预算，改动表格后重新打开即可查看。',button('go:2','编辑预算'))+`<div class="tools">${['按类别','按项目'].map((t,i)=>button('group:'+i,t,i===group?'active':'')).join('')}</div><div class="panel"><small>预算总额 · ${s.count} 条明细</small><h1>${money(s.value)}</h1>${s.points.sort((a,b)=>b.value-a.value).map(p=>`<div class="row" style="margin:26px 0"><b style="width:22%;overflow-wrap:anywhere">${esc(p.name)}</b><div class="track"><div class="bar" style="width:${p.value/(s.value||1)*100}%"></div></div>${money(p.value)}　${(p.value/(s.value||1)*100).toFixed(1)}%</div>`).join('')}</div>`
}
const layers=()=>tab===4?state.board:state.design
function canvas(){
 const list=layers(),item=list[selected],board=tab===4
 page.innerHTML=title(board?'灵感画板':'活动海报','拖动图层可自动吸附对齐。选中图层后可改文字、颜色和大小。',button('svg','导出 SVG'))+`<div class="tools">${['便签','文本','矩形','圆形'].map((n,i)=>button('shape:'+i,'＋ '+n)).join('')}${item?button('layer','编辑图层','active')+button('up','置顶')+button('drop','删除'):''}</div><div class="scroll"><div class="stage">${list.map((o,i)=>`<div data-layer="${i}" class="shape ${i===selected?'chosen':''}" style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;border-radius:${o.kind==='ellipse'?'50%':'3px'};background:${o.fill};color:${o.color};font-size:${o.font}px">${esc(o.text)}</div>`).join('')}</div></div><div class="tools">图层　${list.map((o,i)=>button('pick:'+i,o.name+' '+(i+1),i===selected?'active':'')).join('')}</div>`
 document.querySelectorAll('.shape').forEach(el=>el.onpointerdown=e=>{
 const i=+el.dataset.layer,o=list[i],box={...o},targets=list.filter(t=>t!==o)
 el.setPointerCapture(e.pointerId);selected=i
 el.onpointermove=p=>{for(const [axis,max] of [['x',818-o.w],['y',448-o.h]]){
 const d=snapAxis(box,targets,axis,p[axis]-e[axis],1)
 o[axis]=Math.max(0,Math.min(max,Math.round(box[axis]+d.offset)))
 el.style[axis==='x'?'left':'top']=o[axis]+'px'}}
 el.onlostpointercapture=()=>{const x=$('.scroll').scrollLeft;save();canvas();$('.scroll').scrollLeft=x}
 })
}
function proto(){
 const p=state.prototype
 page.innerHTML=title('报名原型','调整文案后，点击手机内的按钮走完报名流程。这里不会收集报名信息。')+`<div class="split"><div class="screen">${$('#art').innerHTML}<h2>${esc(preview?p[3]:p[0])}</h2><p>${preview?'已完成模拟报名。':esc(p[1])}</p>${button('try',preview?'返回首页':esc(p[2]),'primary')}</div><div class="panel stack"><h3>页面文案</h3>${p.map((v,i)=>`<label>${['活动标题','活动介绍','按钮文字','成功提示'][i]}<input id="p${i}" maxlength="70" value="${esc(v)}"></label>`).join('')}${button('apply','应用文案','primary')}</div></div>`
}


document.onmousedown=e=>{if(e.target.closest('[data-a^="fmt:"],[data-a="suggest"]'))e.preventDefault()}
document.onclick=e=>{
 const b=e.target.closest('[data-a]');if(!b)return
 const [a,k]=b.dataset.a.split(':'),i=Number(k),v=s=>$(s).value.trim()
 let msg=''
 switch(a){
 case 'go':if(modal.open)modal.close();location.hash=ids[i];return
 case 'close':return modal.close()
 case 'help':return show('从一场读书会开始',`<p>这是独立演示，使用虚构数据。更改仅保存在本机，不要填写敏感信息。</p><div class="stack">${['接受右侧修订，切换阅读后再发布','修改任务状态，对比看板与甘特图','调整茶饮人数，再看费用分布','切换按类别或按项目汇总','拖动便签整理创意','编辑海报图层，导出 SVG','改写按钮文案，试一次报名'].map((t,j)=>button('go:'+j,t)).join('')}</div>`)
 case 'reset':return show('恢复示例？','<p>将清除当前浏览器中本演示的所有修改和历史版本。</p>'+button('resetNow','确认重置','primary'))
 case 'resetNow':state=seed();query='';viewId=1;preview=false;mode=2;selected=0;visitor=false;location.hash='doc';break
 case 'mode':mode=i;break
 case 'fmt':$('article').focus();document.execCommand(['bold','italic','formatBlock','formatBlock','formatBlock','insertUnorderedList','insertOrderedList','undo','redo'][i],false,({2:'h2',3:'p',4:'blockquote'})[i]);return
 case 'text':return download('读书会方案.txt',$('article').innerText)
 case 'comment':if(!v('#comment'))return toast('请先填写评论');state.comments.push(v('#comment'));break
 case 'done':state.comments.splice(i,1);break
 case 'suggest':return suggest()
 case 'submit':{
 const old=v('#old'),next=v('#next')
 if(!match(published(),old)||old===next)return $('#error').textContent='请核对原文，避免重复、跨格式或相同的替换。'
 state.suggestions.push({old,next});msg='已提交修订';break}
 case 'accept':{
 const {old,next}=state.suggestions[i],m=match(state.draft,old)
 if(!m)return toast('草稿原文已变化或存在重复，请手动核对')
 m.node.data=m.node.data.replace(old,()=>next);state.draft=m.box.innerHTML;state.suggestions.splice(i,1);mode=2;msg='已写入草稿，发布后生效';break}
 case 'reject':state.suggestions.splice(i,1);break
 case 'publish':if(state.draft===published())return toast('草稿没有变化')
 state.versions.push(state.draft);mode=0;msg='已发布 V'+state.versions.length;break
 case 'history':return show('版本记录',`<p>恢复只会覆盖当前草稿，定稿保持不变。</p>${state.versions.map((html,j)=>`<details class="panel"><summary>V${j+1}　${j===state.versions.length-1?'当前定稿':'历史版本'} · 展开预览</summary>${clean(html)}${button('restore:'+j,'恢复到草稿')}</details>`).reverse().join('')}`)
 case 'restore':state.draft=state.versions[i];mode=2;msg='已恢复到草稿';break
 case 'share':return show('预览分享权限',`<p>模拟一位仅有链接权限的受邀人。不会发送邀请或生成真实访问链接，仅作用于活动方案。</p><label>允许的最高权限<select id="role">${options(modes,modes[state.role])}</select></label><label>有效期<select id="days">${options(['已过期','1 天','7 天','30 天'],state.days?state.days+' 天':'已过期')}</select></label>${button('visit','进入受邀人视角','primary')}`)
 case 'visit':state.role=$('#role').selectedIndex;state.days=parseInt(v('#days'))||0;mode=state.role;visitor=true;break
 case 'owner':visitor=false;mode=2;break
 case 'view':viewId=i;break
 case 'add':return task('new')
 case 'task':return task(k)
 case 'remove':state.tasks=state.tasks.filter(r=>r.id!==k);break
 case 'saveTask':{
 const values={name:v('#name'),owner:v('#owner')||'未指派',s:v('#status'),start:+v('#start'),end:+v('#end')}
 if(!values.name||![values.start,values.end].every(x=>Number.isInteger(x)&&x>0&&x<=30)||values.start>values.end)return $('#error').textContent='请填写名称及有效的 6 月起止日期。'
 if(k==='new')state.tasks.push(row(values));else state.tasks.find(r=>r.id===k).values=values
 query='';break}
 case 'line':state.budget.push(['物料','新项目',1,0]);break
 case 'del':state.budget.splice(i,1);break
 case 'csv':return download('活动预算.csv','\ufeff'+[['类别','项目','数量','单价','小计'],...state.budget.map(r=>[...r,total(r)])].map(r=>r.map(t=>'"'+String(t).replace(/^[\s]*[=+\-@]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')
 case 'group':group=i;break
 case 'shape':{const o=makeItem(['note','text','rect','ellipse'][i],50+layers().length*15%450,70);if(i===1)o.fill='#ffffff'
 selected=layers().push(o)-1;break}
 case 'pick':selected=i;break
 case 'up':layers().push(...layers().splice(selected,1));selected=layers().length-1;break
 case 'drop':layers().splice(selected,1);selected=0;break
 case 'layer':{const o=layers()[selected];return show('编辑图层',`<label>文字<textarea rows="3" id="caption">${esc(o.text)}</textarea></label><div class="row"><label>填充<input type="color" id="fill" value="${o.fill}"></label><label>文字<input type="color" id="color" value="${o.color}"></label>${['w','h','font'].map((n,j)=>`<label>${['宽度','高度','字号'][j]}<input type="number" style="width:80px" id="${n}" value="${o[n]}"></label>`).join('')}</div>${button('style','应用','primary')}`)}
 case 'style':{const o=layers()[selected];Object.assign(o,{fill:v('#fill'),text:v('#caption'),color:v('#color'),w:Math.min(818-o.x,Math.max(1,+v('#w'))),h:Math.min(448-o.y,Math.max(1,+v('#h'))),font:Math.min(90,Math.max(8,+v('#font')))});break}
 case 'svg':return download(nav[tab]+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="820" height="450">${layers().map(o=>{const lines=o.text.split('\n');return `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="${o.kind==='ellipse'?o.w/2:3}" ry="${o.kind==='ellipse'?o.h/2:3}" fill="${o.fill}"/>${lines.map((t,j)=>`<text x="${o.x+o.w/2}" y="${o.y+o.h/2+o.font*(.34+(j-(lines.length-1)/2)*1.65)}" text-anchor="middle" font-family="sans-serif" font-size="${o.font}" fill="${o.color}">${esc(t)}</text>`).join('')}`}).join('')}</svg>`,'image/svg+xml')
 case 'try':preview=!preview;break
 case 'apply':state.prototype=state.prototype.map((t,j)=>v('#p'+j)||t);preview=false;break
 default:return
 }
 if(modal.open)modal.close()
 save();render();if(msg)toast(msg)
}
route()

