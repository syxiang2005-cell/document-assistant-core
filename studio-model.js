export const isStudio=type=>type==='design'||type==='wireframe'

// Transport references are local array indices, never database asset IDs.
export function packStudio(file){
  const studioImages=[],indices=new Map()
  const pages=file.body.pages.map(page=>({...page,items:page.items.map(item=>{
    if(item.kind!=='image'||!item.src)return item
    if(!indices.has(item.src)){
      indices.set(item.src,studioImages.length)
      studioImages.push(item.src)
    }
    return {...item,src:indices.get(item.src)}
  })}))
  return {...file,body:{...file.body,pages},studioImages}
}

export function unpackStudio(file){
  if(!Array.isArray(file?.studioImages))return file
  const images=file.studioImages
  if(!Array.isArray(file.body?.pages)||!images.every(src=>typeof src==='string'))throw Error('设计稿图片数据无效')
  for(const page of file.body.pages){
    if(!Array.isArray(page?.items))throw Error('设计稿页面无效')
    for(const item of page.items){
      if(item?.kind!=='image'||item.src==null)continue
      if(!Number.isInteger(item.src)||item.src<0||item.src>=images.length)throw Error('设计稿图片索引无效')
      item.src=images[item.src]
    }
  }
  delete file.studioImages
  return file
}

export function cloneStudio(body){
  // Undo snapshots need independent layers, but can share immutable image strings.
  const packed=packStudio({body})
  return unpackStudio({body:structuredClone(packed.body),studioImages:packed.studioImages}).body
}
export const uid=()=>Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-')
export const newPage=name=>({id:uid(),name,background:'#eeeeee',items:[]})
export const newStudio=()=>({version:1,pages:[newPage('页面 1')]})

export const kinds={
  connector:'连接线',
  group:'编组',polygon:'多边形',star:'星形',arrow:'箭头',pen:'钢笔',pencil:'铅笔',vector:'矢量图形',
  text:'文本',rect:'矩形',line:'直线',ellipse:'圆形',image:'图片',placeholder:'占位符',
  frame:'容器',button:'按钮',table:'表格',panel:'动态面板',radio:'单选组',chart:'柱状图',
  field:'输入框',dropdown:'下拉选择',date:'日期选择',check:'复选框',toggle:'开关',slider:'滑动条',
  menu:'下拉菜单',tabs:'标签页',tree:'树形控件',breadcrumb:'面包屑',steps:'步骤条',
  header:'页头',nav:'底部导航',pager:'分页器',note:'便签'
}
const sizes={
  connector:[160,72],
  group:[100,100],polygon:[120,120],star:[120,120],arrow:[140,1],pen:[100,80],pencil:[100,80],vector:[120,100],
  frame:[375,667],text:[160,32],rect:[140,100],line:[160,1],ellipse:[100,100],image:[200,140],
  placeholder:[180,120],button:[108,40],table:[320,144],panel:[300,200],radio:[220,36],chart:[300,180],field:[220,40],
  dropdown:[200,40],date:[180,40],check:[100,28],toggle:[48,26],slider:[180,24],
  menu:[120,36],tabs:[280,42],tree:[180,110],breadcrumb:[200,32],steps:[300,44],
  header:[360,56],nav:[360,56],pager:[220,36],note:[170,128]
}
export function makeItem(kind,x,y){
  const [w,h]=sizes[kind]
  if(kind==='connector')return {...makeItem('arrow',x,y),kind,w,h,name:kinds.connector,
    fill:'#666b75',border:2,radius:10,route:'auto',head:'end',ends:[{u:0,v:0},{u:1,v:1}]}
  const plain=['text','line','check','toggle','slider','breadcrumb','steps','tree'].includes(kind)
  const fill=({polygon:'#d9d9d9',star:'#d9d9d9',arrow:'#222222',pen:'#333333',pencil:'#333333',rect:'#d9d9d9',ellipse:'#d9d9d9',note:'#fff1aa',button:'#386aff',line:'#333333'})[kind]||'#ffffff'
  const text=({panel:'状态 1,状态 2',radio:'选项一,选项二',chart:'20,50,80,40,65',table:'列 1,列 2,列 3,—,—,—,—,—,—,—,—,—',text:'文本',button:'按钮',field:'请输入内容',dropdown:'选项一,选项二,选项三',menu:'菜单一,菜单二',check:'选项',tabs:'标签一,标签二,标签三',breadcrumb:'首页 / 列表 / 详情',tree:'▾ 目录\n    ├ 页面一\n    └ 页面二',steps:'❶ ───── ② ───── ③',header:'‹　 页面标题',nav:'首页,发现,我的',pager:'‹　1　2　3　4　›',note:'添加说明'})[kind]||''
  return {id:uid(),kind,name:kinds[kind],x:Math.round(x),y:Math.round(y),w,h,fill,text,
    color:kind==='button'?'#ffffff':'#252525',stroke:'#c9cdd5',border:!plain&&!['frame','note','rect','ellipse','image','button','group','star','polygon','vector'].includes(kind)?1:0,
    radius:['field','dropdown','date','button','menu'].includes(kind)?5:0,font:kind==='text'?20:14,opacity:100}
}

const color=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const str=(s,max)=>typeof s==='string'&&s.length<=max
const validExports=list=>list==null||Array.isArray(list)&&list.length<=8&&list.every(v=>v&&
  [.5,1,1.5,2,3,4].includes(v.scale)&&['png','jpg','webp','svg'].includes(v.format)&&
  typeof v.compress==='boolean'&&str(v.suffix,32)&&/^[\p{L}\p{N}_.@-]*$/u.test(v.suffix))
export function validStudio(data,allowSource=()=>false){
  if(data?.version!==1||!Array.isArray(data.pages)||!data.pages.length)return false
  if(data.previewColor!=null&&!color(data.previewColor))return false
  if(data.shell!=null&&!['auto','phone','android','tablet','desktop','watch','none'].includes(data.shell))return false
  if(data.device!=null&&![data.device.w,data.device.h].every(v=>Number.isInteger(v)&&number(v,32,8192)))return false
  const ids=new Set(),pages=new Set()
  function unique(id){
    if(!str(id,64)||!/^[-\w]+$/.test(id)||ids.has(id))return false
    ids.add(id)
    return true
  }
  for(const p of data.pages){
    if(!p||!unique(p.id)||!str(p.name,200)||!color(p.background)||!Array.isArray(p.items))return false
    if(p.guides!=null&&(!Array.isArray(p.guides)||!p.guides.every(g=>g&&['x','y'].includes(g.axis)&&number(g.pos,-1e7,1e7))))return false
    if(!validExports(p.exports))return false
    pages.add(p.id)
  }
  if(data.variables!=null&&(!Array.isArray(data.variables)||!data.variables.every(v=>v&&unique(v.id)&&str(v.name,100)&&color(v.value)&&(v.dark==null||color(v.dark)))))return false
  if(data.tag!=null&&!color(data.tag))return false
  if(data.start!=null&&!pages.has(data.start))return false
  return data.pages.every(p=>validTree(p.items)&&p.items.every(i=>i&&unique(i.id)&&validPaint(i)&&typeof i.kind==='string'&&Object.hasOwn(kinds,i.kind)
    &&str(i.name,200)&&str(i.text,50000)&&[i.fill,i.color,i.stroke].every(color)
    &&[i.x,i.y].every(v=>number(v,-1e7,1e7))&&[i.w,i.h].every(v=>number(v,1,1e6))
    &&number(i.border,0,100)&&number(i.radius,0,1e6)&&number(i.opacity,0,100)&&number(i.font,1,1000)
    &&(i.target==null||pages.has(i.target))
    &&(i.src==null||i.kind==='image'&&typeof i.src==='string'&&(/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(i.src)||allowSource(i.src)))))
}

function validTree(items){
  const map=new Map(items.map(i=>[i?.id,i]))
  return items.every(item=>{
    let depth=0
    for(let p=item;p?.parent;p=map.get(p.parent)){
      if(++depth>50||!['frame','group'].includes(map.get(p.parent)?.kind))return false
    }
    return true
  })
}
function validPaint(i){
  if(i.kind==='connector'){
    const sides=['left','right','top','bottom']
    if(!Array.isArray(i.ends)||i.ends.length!==2||!i.ends.every(p=>p&&number(p.u,0,1)&&number(p.v,0,1)&&
      (p.target==null||str(p.target,64)&&p.target!==i.id&&sides.includes(p.side)&&sides.includes(p.dir)))||
      !['auto','horizontal','vertical','straight'].includes(i.route)||!['start','end','both','none'].includes(i.head)||
      i.bend!=null&&!number(i.bend,0,100))return false
    if(i.waypoints!=null){
      if(i.route==='straight'||!Array.isArray(i.waypoints)||!i.waypoints.length||i.waypoints.length>256||
        !i.waypoints.every(p=>p&&number(p.u,0,1)&&number(p.v,0,1)))return false
      let previous=i.ends[0],lastAxis
      for(const p of [...i.waypoints,i.ends[1]]){
        const x=Math.abs(p.u-previous.u)<1e-10,y=Math.abs(p.v-previous.v)<1e-10
        const axis=x?'x':'y'
        if(x===y||axis===lastAxis)return false
        lastAxis=axis;previous=p
      }
    }
  }
  if(i.cropRect!=null){
    const {x,y,w,h}=i.cropRect
    if(i.kind!=='image'||!number(x,0,1)||!number(y,0,1)||!number(w,1e-8,1)||!number(h,1e-8,1)
      ||x+w>1.00000001||y+h>1.00000001)return false
  }
  if(i.flowName!=null&&!str(i.flowName,200))return false
  if(!validExports(i.exports))return false
  const percent=v=>v==null||number(v,0,100)
  if(!percent(i.fillAlpha)||!percent(i.strokeAlpha)||!percent(i.shadowAlpha))return false
  if(i.runs!=null){
    let end=0
    if(!Array.isArray(i.runs)||i.kind!=='text'||!i.runs.every(r=>{
      if(!r||!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start<end||r.end<=r.start||r.end>50000)return false
      end=r.end
      return (r.color==null||color(r.color))&&percent(r.alpha)&&(r.font==null||number(r.font,1,1000))&&
        (r.weight==null||number(r.weight,100,900))&&(r.spacing==null||number(r.spacing,-100,1000))&&
        (r.family==null||str(r.family,100)&&/^[a-zA-Z0-9 ]+$/.test(r.family))
    }))return false
  }
  if(i.guides!=null&&(!Array.isArray(i.guides)||!i.guides.every(g=>g&&['x','y'].includes(g.axis)&&number(g.pos,-1e7,1e7))))return false
  if(i.gradientLine!=null&&(!Array.isArray(i.gradientLine)||i.gradientLine.length!==4||!i.gradientLine.every(Number.isFinite)))return false
  if(i.spread!=null&&!number(i.spread,-1000,1000))return false
  if(i.gradientStops!=null&&(!Array.isArray(i.gradientStops)||!i.gradientStops.length||i.gradientStops.length>256||
    !i.gradientStops.every(s=>s&&color(s.color)&&number(s.position,0,1)&&number(s.alpha,0,100))))return false
  if(i.corners!=null&&(!Array.isArray(i.corners)||i.corners.length!==4||!i.corners.every(v=>number(v,0,1e6))))return false
  for(const key of ['fills','strokes','effects']){
    const list=i[key]
    if(list!=null&&(!Array.isArray(list)||list.length>32||!list.every(v=>v&&color(v.color)&&percent(v.alpha)
      &&(key!=='effects'||(v.spread==null||number(v.spread,-1000,1000))&&number(v.dx,-2000,2000)&&number(v.dy,-2000,2000)&&number(v.soft,0,1000)))))return false
  }
  if(i.embedded!=null&&typeof i.embedded!=='boolean')return false
  if(i.bgBlurHidden!=null&&typeof i.bgBlurHidden!=='boolean')return false
  if(i.tileScale!=null&&!number(i.tileScale,1,500)||i.bgSaturation!=null&&!number(i.bgSaturation,-100,200))return false
  if(i.hue!=null&&!number(i.hue,-180,180))return false
  for(const k of ['temperature','tint','highlights','shadows'])if(i[k]!=null&&!number(i[k],-100,100))return false
  const numeric={imageZoom:[1,5],brightness:[0,200],contrast:[0,200],saturation:[0,200],columns:[1,100],rotation:[-360,360],spacing:[-100,1000],leading:[.1,30],blur:[0,200],dx:[-2000,2000],dy:[-2000,2000],soft:[0,1000],gap:[0,10000],padding:[0,10000],sides:[3,60],angle:[-360,360],ratio:[1,99],bgBlur:[0,100],weight:[100,900],cropX:[0,100],cropY:[0,100]}
  if(i.rules!=null&&(!Array.isArray(i.rules)||!i.rules.every(r=>r&&str(r.id,64)&&['click','dblclick','mouseenter','mouseleave','change','timer','hold','swipeLeft','swipeRight','swipeUp','swipeDown','focusin','focusout'].includes(r.event)&&['page','back','show','hide','toggle','state','open','close','scroll','next','prev','set'].includes(r.action)&&['when','to','state','value','animation','compare','setValue'].every(k=>r[k]==null||str(r[k],50000))&&['duration','delay'].every(k=>r[k]==null||number(r[k],0,60000)))))return false
  if(!['state','initial','panelId'].every(k=>i[k]==null||str(i[k],50000)))return false
  return Object.entries(numeric).every(([k,range])=>i[k]==null||number(i[k],...range))
    &&['endColor','shadowColor'].every(k=>i[k]==null||color(i[k]))
    &&(i.paths==null||Array.isArray(i.paths)&&i.paths.length<=3000&&i.paths.every(path=>Array.isArray(path)&&path.length<=50000&&path.every(pt=>Array.isArray(pt)&&(pt.length===2||pt.length===6)&&pt.every((v,k)=>k<2?number(v,-10,10):number(v,-1e7,1e7)))))
    &&(i.bindings==null||typeof i.bindings==='object'&&Object.entries(i.bindings).every(([k,v])=>['fill','color','stroke','endColor','shadowColor'].includes(k)&&str(v,64)))
    &&(i.masterNode==null||str(i.masterNode,64))
    &&(i.libraryFile==null||str(i.libraryFile,64)&&/^[a-f0-9-]+$/.test(i.libraryFile))
    &&(i.libraryNode==null||str(i.libraryNode,64))
    &&(i.sourceId==null||str(i.sourceId,64))
    &&(i.href==null||str(i.href,2048)&&/^https?:\/\//i.test(i.href))
}
export function bounds(items){
  if(!items.length)return null
  let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity
  for(const i of items){
    x=Math.min(x,i.x);y=Math.min(y,i.y)
    right=Math.max(right,i.x+i.w);bottom=Math.max(bottom,i.y+i.h)
  }
  return {x,y,w:right-x,h:bottom-y}
}
export const inside=(box,i)=>i.x>=box.x&&i.y>=box.y&&i.x+i.w<=box.x+box.w&&i.y+i.h<=box.y+box.h
export function pageSelection(items,ids){
  const frames=items.filter(i=>i.kind==='frame'&&ids.has(i.id))
  return items.filter(i=>!i.locked&&!i.hidden&&(ids.has(i.id)||frames.some(f=>inside(f,i))))
}

// Compare edges and centres in canvas coordinates, using a screen-pixel tolerance.
export function snapAxis(box,targets,axis,delta,zoom){
  const size=axis==='x'?'w':'h'
  let best=5/zoom,offset=delta,guide=null
  for(const item of targets){
    for(const ratio of [0,1,.5]){
      const value=item[axis]+item[size]*ratio
      for(const anchor of [0,1,.5]){
        const aligned=value-box[axis]-box[size]*anchor
        const distance=Math.abs(aligned-delta)
        if(distance<best){
          best=distance;offset=Math.round(aligned);guide=value
        }
      }
    }
  }
  return {offset,guide}
}
