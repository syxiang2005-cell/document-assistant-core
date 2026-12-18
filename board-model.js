
export const defaultPaint = {stroke:'#156895',fill:'none',lineWidth:3}
export const resizeable = new Set(['rect','ellipse','diamond','image'])
export const nodeKinds = new Set(['rect','ellipse','diamond','text','image'])
const newId = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n=>n.toString(16).padStart(8,'0')).join('')

export function boardObject(type, properties, paint=defaultPaint) {
  return {id:newId(),type,...paint,...properties}
}

export function boxFrom(start,end) {
  return {x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.abs(end.x-start.x),h:Math.abs(end.y-start.y)}
}

export function lineShape(points, paint=defaultPaint) {
  const {x,y,w,h}=points.reduce(({x,y,w,h}, point)=>({
    x:Math.min(x,point.x),y:Math.min(y,point.y),w:Math.max(w,point.x),h:Math.max(h,point.y),
  }),{x:Infinity,y:Infinity,w:-Infinity,h:-Infinity})
  return boardObject('stroke',{
    x,y,w:w-x,h:h-y,points:points.map(point=>[point.x-x,point.y-y]),
  },paint)
}
function legacyStrokes(paths, offsetX=0, offsetY=0) {
  if(!Array.isArray(paths))return []
  return paths.flatMap(path=>{
    if(!Array.isArray(path))return []
    const points=path.map(pair=>String(pair).split(',').map(Number))
      .filter(pair=>pair.length===2&&pair.every(Number.isFinite))
      .map(([x,y])=>({x:x+offsetX,y:y+offsetY}))
    return points.length?[lineShape(points)]:[]
  })
}

export function loadBoard(body) {
  if(body?.type==='board'&&Array.isArray(body.items))return {items:body.items,legacy:body.legacy}
  if(Array.isArray(body))return {items:legacyStrokes(body,75,70)}
  if(!body?.content)return {items:[]}
  const items=[]
  let layoutY=80
  const textFor = node => (node.text || '') + (node.content || []).map(textFor).join('')
  function migrate(node) {
    if(node.type==='visualBlock'&&node.attrs?.kind==='board'){
      const value=node.attrs.value
      if(Array.isArray(value))items.push(...legacyStrokes(value,100,layoutY))
      else if(value?.type==='board'&&Array.isArray(value.items))items.push(...value.items)
      layoutY+=260
      return
    }
    if(node.type==='fileBlock'&&node.attrs?.kind==='image'){
      items.push(boardObject('image',{x:100,y:layoutY,w:260,h:180,source:node.attrs.source,name:node.attrs.name}))
      layoutY+=196
      return
    }
    if(['paragraph','heading','codeBlock'].includes(node.type)){
      const text=textFor(node)
      if(text.trim()){
        const lines=text.split('\n')
        items.push(boardObject('text',{x:100,y:layoutY,w:Math.min(740,Math.max(...lines.map(line=>line.length))*19+18),h:lines.length*28+12,text}))
        layoutY+=lines.length*28+25
      }
      return
    }
    for(const child of node.content||[])migrate(child)
  }
  body.content.forEach(migrate)
  const legacy=body.content.some(node=>node.type!=='visualBlock'||node.attrs?.kind!=='board') ? body : undefined
  return {items,legacy}
}

function center(item) {
  return {x:item.x+item.w/2,y:item.y+item.h/2}
}
function edge(item,towards){
  const middle=center(item)
  const dx=towards.x-middle.x,dy=towards.y-middle.y
  if(!dx&&!dy)return middle
  const nx=Math.abs(dx)/Math.max(1,item.w/2),ny=Math.abs(dy)/Math.max(1,item.h/2)
  const factor=item.type==='ellipse' ? Math.hypot(nx,ny) : item.type==='diamond' ? nx+ny : Math.max(nx,ny)
  return {x:middle.x+dx/factor,y:middle.y+dy/factor}
}

export function arrowPoints(item,index){
  const first=index.get(item.start.target),last=index.get(item.end.target)
  return [
    first?edge(first,last?center(last):item.end):item.start,
    last?edge(last,first?center(first):item.start):item.end,
  ]
}
export function itemBounds(item,index){
  return item.type==='arrow' ? boxFrom(...arrowPoints(item,index)) : item
}
export const boardUnit=item=>item.groupIds?.at(-1)||item.id

export function cloneBoardSelection(items,selection,dx=20,dy=20){
  const index=new Map(items.map(item=>[item.id,item]))
  const ids=new Map([...selection].map(id=>[id,newId()]))
  const groups=new Map()
  return items.filter(item=>selection.has(item.id)).map(item=>{
    const copy=moveObject(item,dx,dy,index)
    copy.id=ids.get(item.id)
    if(item.groupIds)copy.groupIds=item.groupIds.map(group=>{
      if(!groups.has(group))groups.set(group,newId())
      return groups.get(group)
    })
    if(item.type==='arrow')for(const end of ['start','end']){
      const target=ids.get(item[end].target)
      if(target)copy[end]={...copy[end],target}
    }
    return copy
  })
}

export function selectionUnits(items,selection){
  const units=new Map()
  for(const item of items)if(selection.has(item.id)){
    const id=boardUnit(item)
    if(!units.has(id))units.set(id,[])
    units.get(id).push(item)
  }
  return [...units.values()]
}

export function groupBoardItems(items,selection,remove=false){
  const groupId=remove?null:newId()
  return items.map(item=>{
    if(!selection.has(item.id))return item
    const {groupIds=[],...rest}=item
    const groups=remove?groupIds.slice(0,-1):[...groupIds,groupId]
    return groups.length?{...rest,groupIds:groups}:rest
  })
}

export function boardBounds(items,index){
  const bounds=items.reduce(({left,top,right,bottom},item)=>{
    const {x,y,w,h}=itemBounds(item,index)
    return {left:Math.min(left,x),top:Math.min(top,y),right:Math.max(right,x+w),bottom:Math.max(bottom,y+h)}
  },{left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity})
  return {x:bounds.left,y:bounds.top,w:bounds.right-bounds.left,h:bounds.bottom-bounds.top}
}

export function moveObject(item,dx,dy,index,keepTargets=false){
  if(item.type==='arrow'){
    const [start,end]=arrowPoints(item,index)
    const moveEnd=(saved,point)=>keepTargets&&saved.target?saved:{x:point.x+dx,y:point.y+dy}
    return {...item,start:moveEnd(item.start,start),end:moveEnd(item.end,end)}
  }
  return {...item,x:item.x+dx,y:item.y+dy}
}

export function alignBoardItems(items,units,axis,anchor){
  const index=new Map(items.map(item=>[item.id,item]))
  const size=axis==='x'?'w':'h'
  const total=boardBounds(units.flat(),index)
  const target=total[axis]+total[size]*anchor
  const replacements=new Map()
  for(const unit of units){
    const box=boardBounds(unit,index)
    const offset=target-box[axis]-box[size]*anchor
    if(!offset)continue
    for(const item of unit)replacements.set(item.id,moveObject(item,axis==='x'?offset:0,axis==='y'?offset:0,index,unit.length>1))
  }
  return replacements.size?items.map(item=>replacements.get(item.id)||item):items
}
