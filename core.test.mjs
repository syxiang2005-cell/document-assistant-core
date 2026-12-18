import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewExample} from './demo.mjs'
import {proposal,overlaps,locate,replaceText} from './revision-model.mjs'
import {address,cellMapping,publishedTarget,validMoves} from './comment-target.js'
import {cloneBoardSelection} from './board-model.js'
import {dataViewRecords,tableDate} from './data-model.js'

const text=value=>({content:[{type:'paragraph',content:[{type:'text',text:value}]}]})
const change=(from,to,body='新')=>({path:[0],from,to,body})

test('SQLite 发布时迁移未决建议',()=>{
  assert.deepEqual(reviewExample(),{before:'周五讨论初稿',after:'下周一讨论初稿',version:2,oldOffset:4,newOffset:5,target:'初稿'})
})
test('保护 emoji 边界与内联对象',()=>{
  assert.equal(proposal(text('📚书'),change(1,2)),null)
  assert.ok(proposal(text('📚书'),change(0,2)))
  assert.equal(proposal({content:[{type:'paragraph',content:[{type:'image'}]}]},change(0,1)),null)
})
test('拒绝交叠修订，允许相邻修订',()=>{
  assert.ok(overlaps(change(0,3),change(2,4)))
  assert.ok(!overlaps(change(0,2),change(2,4)))
})
test('草稿包含额外修改时不猜测位置',()=>{
  const doc=text('读初稿')
  assert.equal(locate(doc,text('读终稿'),proposal(doc,change(1,3)),[]),null)
})
test('替换保留加粗并合并相邻片段',()=>{
  const doc=text('读初稿'), parts=doc.content[0]
  parts.content[0].marks=[{type:'bold'}]
  replaceText(doc,change(1,2),'终')
  assert.deepEqual(parts.content,[{type:'text',text:'读终稿',marks:[{type:'bold'}]}])
})
test('排序和插入后可反向找回来源单元格',()=>{
  const moves=[{axis:'sort',left:0,right:2,id:'s',order:{0:2,1:0,2:1}},{axis:'row',id:'s',at:0,delta:2}]
  assert.ok(validMoves(moves))
  const map=cellMapping(moves),src={row:0,col:1,id:'s'}
  assert.equal(map(src).row,3)
  assert.deepEqual(map(map(src),true),src)
  assert.equal(map({...src,col:3}).row,2)
})
test('删除目标列时评论不转移给邻列',()=>{
  assert.equal(cellMapping([{axis:'col',at:1,delta:-1,id:'s'}])({id:'s',row:0,col:1}),null)
})
test('校验发布版坐标与跨 Z 列地址',()=>{
  const body={sheets:{s:{name:'读书会',rowCount:4,columnCount:27}}}
  const ref={id:'s',row:3,col:26,type:'sheet'}
  assert.equal(address(3,26),'AA4')
  assert.equal(publishedTarget('sheet',body,ref).label,'读书会!AA4')
  assert.equal(publishedTarget('sheet',body,{...ref,row:4}),null)
})
test('数据表筛选、数值排序和原记录隔离',()=>{
  const state={fields:[{id:'n',type:'number'}],records:[2,10,1].map(n=>({values:{n}}))}
  const result=dataViewRecords(state,{filter:{field:'n',op:'gt',value:1},sort:{field:'n',order:'desc'}})
  assert.deepEqual(result.map(r=>r.values.n),[10,2])
  assert.equal(state.records[0].values.n,2)
  assert.equal(tableDate('2025-02-29'),null)
})
test('画板副本的箭头指向新图形，原分组不受影响',()=>{
  const a={id:'a',type:'rect',x:0,y:0,w:10,h:10,groupIds:['g']}
  const b={...a,id:'b',x:40}
  const arrow={type:'arrow',id:'edge',start:{target:'a'},end:{target:'b'}}
  const [x,y,e]=cloneBoardSelection([a,b,arrow],new Set(['a','b','edge']))
  assert.notEqual(x.id,a.id)
  assert.notDeepEqual(x.groupIds,a.groupIds)
  assert.deepEqual(x.groupIds,y.groupIds)
  assert.equal(e.start.target,x.id)
  assert.equal(e.end.target,y.id)
})
