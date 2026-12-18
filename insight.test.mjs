import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRows,summarize,asRows,comparisons} from './insight-model.js'
test('Excel 粘贴和分组汇总，正确处理空值',()=>{
 const {rows}=parseRows('门店\t金额\n甲\t3\n甲\t5\n乙\t2\n丙\t无')
 assert.equal(summarize(rows,0,1,'sum').value,10)
 assert.equal(summarize(rows,0,1,'avg').points[0].value,4)
 assert.equal(summarize(rows,0,1,'count').value,4)
 assert.equal(comparisons(100,80),'25.0%')
 assert.equal(comparisons(1,0),'—')
})
test('工作簿关联使用正确工作表和非连续列',()=>{
 const file={body:{sheets:{a:{},b:{cellData:{0:{0:{v:'类别'},3:{v:'数量'}},1:{0:{v:'甲'},3:{v:0}}}}}}}
 assert.deepEqual(asRows(file,'b').rows,[['甲','0']])
})
test('关联数据表按字段 ID 读取并重新计算',()=>{
 const {rows}=asRows({type:'data',body:{fields:[{id:'a',name:'价'},{id:'b',type:'formula',formula:'[价]*2'}],records:[{values:{a:5}}]}})
 assert.deepEqual(rows,[['5','10']])
})

