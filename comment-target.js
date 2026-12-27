const kinds={rect:'矩形',ellipse:'椭圆',diamond:'菱形',text:'文字',image:'图片',stroke:'笔迹',arrow:'箭头',connector:'连接线'}
const short=value=>String(value??'').trim().slice(0,40)
export function address(row,col){
  let name=''
  for(let n=col+1;n>0;n=Math.floor((n-1)/26))name=String.fromCharCode(65+(n-1)%26)+name
  return name+(row+1)
}
export function recordLabel(fields,record,index){
  const title=fields?.find(f=>f.type==='text')
  return '记录 '+(short(record.values?.[title?.id])||'#'+(index+1))
}
export function shapeLabel(item,index){
  return (kinds[item.type]||'图形')+' '+(short(item.text)||'#'+(index+1))
}

// Only persist identifiers and labels verified against the published file.
export function publishedTarget(type,body,target){
  const {id,row,col}=target
  if(typeof id!=='string'||!id||id.length>256||type!==target.type)return null
  if(type==='sheet'){
    const sheet=body?.sheets?.[id]
    if(!sheet||!Object.hasOwn(body.sheets,id)||!Number.isSafeInteger(row)||!Number.isSafeInteger(col)||
      row<0||col<0||row>=(sheet.rowCount??1000)||col>=(sheet.columnCount??26))return null
    return {type,id,row,col,label:short(sheet.name)+'!'+address(row,col)}
  }
  if(type==='design'||type==='wireframe'){
    for(const page of body?.pages||[]){
      const layer=page.items.find(i=>i.id===id)
      if(layer)return {type,id,label:short(page.name)+' / '+short(layer.name)}
    }
    return null
  }
  const list=type==='board'?body?.items:type==='data'?body?.records:null
  if(!Array.isArray(list))return null
  const index=list.findIndex(item=>item?.id===id)
  if(index<0)return null
  return {type,id,label:type==='board'?shapeLabel(list[index],index):recordLabel(body.fields,list[index],index)}
}

export function validMoves(moves){
  const index=n=>Number.isSafeInteger(n)&&n>=0
  return Array.isArray(moves)&&moves.every(m=>{
    if(!m||typeof m.id!=='string'||!m.id||m.id.length>256)return false
    if(m.axis==='sort'){
      if(!index(m.left)||!index(m.right)||m.left>m.right||!m.order||typeof m.order!=='object')return false
      const values=Object.values(m.order)
      return new Set(values).size===values.length&&values.every(v=>index(v)&&Object.hasOwn(m.order,v))
    }
    return ['row','col'].includes(m.axis)&&index(m.at)&&index(Math.abs(m.delta))&&m.delta!==0
  })
}

// Univer supplies destination -> source. Compile the inverse once per sort.
export function cellMapping(moves){
  const steps=moves.map(m=>m.axis!=='sort'?m:{...m,forward:new Map(Object.entries(m.order).map(([to,from])=>[from,Number(to)]))})
  return (target,reverse=false)=>{
    if(!target||target.deleted)return null
    const cell={...target}
    for(let i=0;i<steps.length;i++){
      const m=steps[reverse?steps.length-1-i:i]
      if(cell.id!==m.id)continue
      if(m.axis==='sort'){
        if(cell.col>=m.left&&cell.col<=m.right)cell.row=(reverse?m.order[cell.row]:m.forward.get(cell.row))??cell.row
      }else if(cell[m.axis]>=m.at){
        const delta=reverse?-m.delta:m.delta
        if(cell[m.axis]+delta<m.at)return null
        cell[m.axis]+=delta
      }
    }
    return cell
  }
}
