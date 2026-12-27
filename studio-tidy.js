import {bounds} from './studio-model.js'

// Freeze membership and spatial order for a gesture. Never reorder the layer tree.
export function tidyPlan(graph, selected) {
  const items=graph.roots(selected)
  if(items.length<2 || items.some(i=>graph.hidden(i)||graph.locked(i)||i.rotation||
    i.parent!==items[0].parent||graph.map.get(i.parent)?.layout))return null

  const rows=[]
  for(const i of items.sort((a,b)=>a.y-b.y||a.x-b.x)){
    let row=rows.at(-1)
    if(!row || row.bottom-i.y<Math.min(i.h,row.bottom-row.top)/2){
      row={items:[],top:i.y,bottom:i.y+i.h}
      rows.push(row)
    }
    row.items.push(i)
    row.bottom=Math.max(row.bottom,i.y+i.h)
  }
  const box=bounds(items)
  const gaps={x:[],y:[]}
  const members=new Map(), offsets=new Map()
  rows.forEach((row,j)=>{
    row.items.sort((a,b)=>a.x-b.x)
    row.height=row.bottom-row.top
    row.left=row.items[0].x
    if(j)gaps.y.push(row.top-rows[j-1].bottom)
    row.items.forEach((i,k)=>{
      offsets.set(i,i.y-row.top)
      members.set(i,[i,...graph.flat(i)])
      if(k)gaps.x.push(i.x-row.items[k-1].x-row.items[k-1].w)
    })
  })
  function average(values){
    if(!values.length)return 0
    const mean=values.reduce((a,b)=>a+b,0)/values.length
    return mean<0?16:mean
  }
  return {rows,box,members,offsets,gaps,x:average(gaps.x),y:average(gaps.y)}
}

export function applyTidy(plan, axis, gap) {
  let y=plan.box.y
  for(const row of plan.rows){
    let x=axis?row.left:plan.box.x
    for(const i of row.items){
      const dx=axis==='y'?0:x-i.x
      const dy=axis==='x'?0:y+(axis?plan.offsets.get(i):0)-i.y
      for(const n of plan.members.get(i)){
        n.x+=dx
        n.y+=dy
      }
      x+=i.w+(axis==='x'?gap:plan.x)
    }
    y+=row.height+(axis==='y'?gap:plan.y)
  }
}

// Measure actual gaps for the handles. Dragging the nth separator moves
// the preceding n gaps together, so its displacement is divided by n.
export function tidyHandles(plan) {
  const handles=[]
  let previous, usedHeight=0
  plan.rows.forEach((row,j)=>{
    const b=bounds(row.items)
    if(j){
      const start=previous.y+previous.h
      const gap=b.y-start
      if(gap>=0)handles.push({axis:'y',index:j,gap,base:(b.y-plan.box.y-usedHeight)/j,x:b.x+b.w/2,y:start+gap/2})
    }
    previous=b
    usedHeight+=row.height
    let usedWidth=0
    row.items.forEach((i,k)=>{
      usedWidth+=i.w
      if(!k)return
      const a=row.items[k-1],start=a.x+a.w,gap=i.x-start
      const center=(Math.max(i.y,a.y)+Math.min(i.y+i.h,a.y+a.h))/2
      if(gap>=0)handles.push({axis:'x',index:k,gap,base:(i.x-row.left-usedWidth+i.w)/k,x:start+gap/2,y:center})
    })
  })
  return handles
}
