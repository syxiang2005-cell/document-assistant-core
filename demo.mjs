import {DatabaseSync} from 'node:sqlite'
import {revisionStore, proposal, locate, replaceText} from './revision-model.mjs'
import {cellMapping,address} from './comment-target.js'
import {calculate} from './work-fields.js'
import {pathToFileURL} from 'node:url'

// Standalone fixture: all content and identifiers live only for this run.
export function reviewExample(){
  const db=new DatabaseSync(':memory:')
  try{
    db.exec(`CREATE TABLE review_notes(
      id TEXT PRIMARY KEY, file_id TEXT, author TEXT, version INTEGER,
      original TEXT, body TEXT, state TEXT, created INTEGER)`)
    const store=revisionStore(db)
    const before='周五讨论初稿'
    const doc={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:before}]}]}
    const draft=structuredClone(doc)
    const save=(id,from,to,body)=>{
      const path=[0]
      const change=proposal(doc,{path,from,to,body})
      if(!change) throw Error('Invalid example change')
      store.insert.run(id,'example','reader',1,change.original,body,0,JSON.stringify({path,from,to}))
      return change
    }
    const first=save('first',0,2,'下周一')
    const later=save('later',4,6,'终稿')
    db.exec('BEGIN')
    try{
      replaceText(draft,locate(doc,draft,first,[]),first.body)
      db.exec("UPDATE review_notes SET state='accepted' WHERE id='first'")
      store.advance('example',1,2,doc,draft)
      db.exec('COMMIT')
    }catch(error){db.exec('ROLLBACK'); throw error}
    const pending=db.prepare("SELECT version,anchor FROM review_notes WHERE id='later'").get()
    const anchor=JSON.parse(pending.anchor)
    const after=draft.content[0].content[0].text
    return {before,after,version:pending.version,oldOffset:later.from,newOffset:anchor.from,
      target:after.slice(anchor.from,anchor.to)}
  }finally{db.close()}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const r=reviewExample()
  console.log(r.before,'→',r.after)
  console.log('待审文字',r.target,'| 位置',r.oldOffset,'→',r.newOffset,'| 版本',r.version)
  const cell=cellMapping([{id:'plan',axis:'row',at:0,delta:1}])({id:'plan',row:2,col:1})
  console.log('插入一行后的评论位置 B3 →',address(cell.row,cell.col))
  console.log('材料份数',calculate('[人数]*2+1',name=>({人数:8})[name]))
}
