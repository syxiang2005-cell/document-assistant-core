import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate,recalc,taskList} from './work-fields.js'
test('算式支持括号、字段、优先级与异常值',()=>{
  assert.equal(calculate('([数量]+2)*-3/2',()=>4),-9)
  assert.equal(calculate('1/0'),'#计算错误')
  assert.throws(()=>calculate('alert(1)'))
})
test('跨字段重算，循环引用安全退出',()=>{
  const state={fields:[{id:'a',name:'数'},{id:'b',name:'总',type:'formula',formula:'[数]*10'}],records:[{values:{a:2}}]}
  recalc(state);assert.equal(state.records[0].values.b,20)
  state.fields[1].formula='[总]';recalc(state);assert.match(state.records[0].values.b,/错误/)
})
test('任务视图共享同一组记录',()=>{
 const {fields,views}=taskList().attrs.value
 assert.equal(fields[1].type,'person')
 assert.deepEqual(views.map(v=>v.type),['table','board','gantt'])
})

