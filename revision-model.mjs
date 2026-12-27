export function findQuote(text,quote,start){
  if(!quote)return {deleted:true}
  if(!Number.isInteger(start)||start<0||!text.startsWith(quote,start)){
    start=text.indexOf(quote)
    if(start<0||text.indexOf(quote,start+1)>=0)return {deleted:true}
  }
  return {start,end:start+quote.length}
}

// Prefer live editor mappings. Older clients and concurrent comments have only snapshots.
export function advanceQuote(before,after,range,mapped){
  if(range.deleted||mapped?.deleted===true)return {deleted:true}
  if(Number.isSafeInteger(mapped?.start)&&Number.isSafeInteger(mapped.end)&&
     mapped.start>=0&&mapped.start<mapped.end&&mapped.end<=after.length)
    return {start:mapped.start,end:mapped.end}
  const {start,end}=range
  const delta=after.length-before.length
  if(before.slice(0,end)===after.slice(0,end))return range
  if(start+delta>=0&&before.slice(start)===after.slice(start+delta))return {start:start+delta,end:end+delta}
  const exact=findQuote(after,before.slice(start,end))
  if(!exact.deleted)return exact
  let left=0,right=0
  while(left<Math.min(before.length,after.length)&&before[left]===after[left])left++
  while(right<Math.min(before.length,after.length)-left&&before.at(-1-right)===after.at(-1-right))right++
  const a=start<left?start:after.length-right,b=end>before.length-right?end+delta:left
  return a<b?{start:a,end:b}:{deleted:true}
}

// Offsets match ProseMirror's UTF-16 textblock positions. Inline objects occupy one slot.
const inlineText=node=>node.type==='text'?node.text:'\uFFFC'
const plain=node=>(node.content||[]).map(inlineText).join('')
function block(doc,path){
  let node=doc
  for(const i of path)node=node?.content?.[i]
  return ['paragraph','heading','codeBlock'].includes(node?.type)?node:null
}
const samePath=(a,b)=>a.path.join('/')===b.path.join('/')
const boundary=(text,i)=>Number.isSafeInteger(i)&&i>=0&&i<=text.length&&
  !(i>0&&i<text.length&&/[\uD800-\uDBFF]/.test(text[i-1])&&/[\uDC00-\uDFFF]/.test(text[i]))
const validPath=path=>Array.isArray(path)&&path.length>0&&path.length<=64&&path.every(i=>Number.isSafeInteger(i)&&i>=0)
export function proposal(doc,change){
  if(!change||!validPath(change.path))return null
  const {path,from,to,body}=change
  const target=block(doc,path)
  if(!target||typeof body!=='string'||body.length>10000||body.includes('\uFFFC')||!body.isWellFormed())return null
  const text=plain(target)
  if(!boundary(text,from)||!boundary(text,to)||from>to||to-from>10000)return null
  const original=text.slice(from,to)
  if(original.includes('\uFFFC')||original===body)return null
  return {path,from,to,body,original}
}
export function overlaps(a,b){
  if(!samePath(a,b))return false
  if(a.from===b.from)return true
  return a.from<b.to&&b.from<a.to
}
// Translate a published anchor into the current draft after independent decisions.
export function locate(published,draft,change,accepted){
  const source=block(published,change.path),target=block(draft,change.path)
  if(!source||source.type!==target?.type)return null
  let expected=plain(source),offset=0
  if(expected.slice(change.from,change.to)!==change.original)return null
  for(const prior of accepted.filter(a=>samePath(a,change)).sort((a,b)=>b.from-a.from)){
    if(overlaps(prior,change))return null
    if(prior.to<=change.from)offset+=prior.body.length-(prior.to-prior.from)
    expected=expected.slice(0,prior.from)+prior.body+expected.slice(prior.to)
  }
  if(plain(target)!==expected)return null
  return {path:change.path,from:change.from+offset,to:change.to+offset}
}
export function replaceText(doc,{path,from,to},body){
  const target=block(doc,path),out=[]
  let pos=0,inserted=false
  function insert(marks){
    if(body&&!inserted)out.push({type:'text',text:body,...(marks?{marks}:{})})
    inserted=true
  }
  for(const node of target.content||[]){
    const end=pos+inlineText(node).length
    if(end<=from)out.push(node)
    else {
      if(pos<from)out.push({...node,text:node.text.slice(0,from-pos)})
      if(!inserted)insert(node.type==='text'?node.marks:undefined)
      if(pos>=to)out.push(node)
      else if(end>to)out.push({...node,text:node.text.slice(to-pos)})
    }
    pos=end
  }
  if(!inserted)insert(out.at(-1)?.marks)
  // Adjacent equal-mark runs are a single text node in the editor.
  const merged=[]
  for(const node of out){
    const prev=merged.at(-1)
    if(node.type==='text'&&prev?.type==='text'&&JSON.stringify(node.marks)===JSON.stringify(prev.marks))prev.text+=node.text
    else merged.push(node)
  }
  if(merged.length)target.content=merged
  else delete target.content
}
export function revisionStore(db){
  const columns=db.prepare('PRAGMA table_info(review_notes)').all()
  if(!columns.some(c=>c.name==='anchor'))db.exec('ALTER TABLE review_notes ADD COLUMN anchor TEXT')
  const list=db.prepare(`SELECT id,anchor,body,original,state FROM review_notes
    WHERE file_id=? AND version=? AND anchor IS NOT NULL AND state IN ('accepted','pending')`)
  function changes(id,version){
    return list.all(id,version).map(row=>({...row,...JSON.parse(row.anchor)}))
  }
  const insert=db.prepare(`INSERT INTO review_notes(id,file_id,author,version,original,body,state,created,anchor)
    VALUES(?,?,?,?,?,?,'pending',?,?)`)
  return {
    insert,
    accepted:(id,version)=>changes(id,version).filter(x=>x.state==='accepted'),
    // Called inside the publication transaction, before replacing the published snapshot.
    advance(id,oldVersion,newVersion,previous,next){
      const rows=changes(id,oldVersion),accepted=rows.filter(r=>r.state==='accepted')
      const move=db.prepare("UPDATE review_notes SET version=?,anchor=? WHERE id=? AND state='pending'")
      for(const item of rows){
        if(item.state!=='pending')continue
        const anchor=locate(previous,next,item,accepted)
        if(anchor)move.run(newVersion,JSON.stringify(anchor),item.id)
      }
    },
  }
}

