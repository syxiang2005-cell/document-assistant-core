
export const fieldTypes={person:'人员',formula:'公式',text:'文本',select:'单选',date:'日期',number:'数字',checkbox:'复选框',image:'图片'}
export const viewTypes={gantt:'甘特图',table:'表格视图',board:'看板视图',cards:'卡片视图',calendar:'日历视图'}
export const densities={compact:'紧凑',normal:'标准',tall:'宽松'}

export function tableDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null
  const date=new Date(value+'T00:00:00Z')
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date:null
}

export function key(){
  return Array.from(crypto.getRandomValues(new Uint32Array(2)), n=>n.toString(16).padStart(8,'0')).join('')
}
export function row(values={}){
  return {id:key(),values}
}
export function view(name=viewTypes.table,type='table'){
  return {id:key(),name,type,hidden:[],filter:null,group:null,sort:null,height:'normal'}
}
export function field(type='text',name=fieldTypes[type]){
  return {id:key(),name,type,options:type==='select'?['待处理','进行中','已完成']:[]}
}
export function newTable(){
  const first=view()
  return {type:'dataTable',version:1,fields:[field(),field('select'),field('date')],records:[row(),row(),row()],views:[first],active:first.id}
}
export function loadTable(body){
  if(body?.type==='dataTable'&&Array.isArray(body.fields)&&Array.isArray(body.records)&&body.views?.length)return body
  const found=[]
  function collect(node){
    if(node.type==='visualBlock'&&node.attrs?.kind==='data')found.push(node)
    for(const child of node.content||[])collect(child)
  }
  if(body)collect(body)
  const [first]=found
  const lines=String(first?.attrs.value||'').split(/\r?\n/)
  if(!first || !lines.some(line=>line.trim()))return {...newTable(),...(body?.content?.length?{legacy:body}:{})}
  const [head,...rest]=lines.map(line=>line.split('\t'))
  const width=Math.max(head.length,...rest.map(line=>line.length))
  const fields=Array.from({length:width},(_,i)=>field('text',head[i]?.trim()||'字段 '+(i+1)))
  const records=rest.filter(line=>line.some(value=>value!=='')).map(line=>
    row(Object.fromEntries(line.map((value,i)=>[fields[i].id,value]))))
  return {...newTable(),fields,records,...(body.content?.[0]!==first||body.content.length!==1||found.length!==1?{legacy:body}:{})}
}
export function displayValue(field,value){
  if(value===undefined||value===null||value==='')return ''
  if(field.type==='checkbox')return value===true?'是':'否'
  if(field.type==='image')return '图片'
  return String(value)
}

const collator=new Intl.Collator('zh',{numeric:true,sensitivity:'base'})
const commonConditions=[['is','等于'],['not','不等于']]
const comparisons=[['gt','大于'],['gte','大于或等于'],['lt','小于'],['lte','小于或等于']]
const emptyConditions=[['empty','为空'],['filled','不为空']]
export function fieldConditions(field){
  const type=field?.type
  if(type==='formula'||type==='number'||type==='date')return [...commonConditions,...comparisons,...emptyConditions]
  if(type==='select'||type==='checkbox')return [...commonConditions,...emptyConditions]
  if(type==='image')return emptyConditions
  return [['contains','包含'],['notContains','不包含'],...commonConditions,...emptyConditions]
}

export function filterRules(value){
  return {mode:value?.mode==='any'?'any':'all',
    rules:Array.isArray(value?.rules)?value.rules:value?.field?[value]:[]}
}
export function sortRules(value){
  return Array.isArray(value)?value:value?.field?[value]:[]
}
const blank=value=>value==null||value===''
function evaluateRule(field,value,{op,value:expected}){
  if(op==='empty')return blank(value)
  if(op==='filled')return !blank(value)
  const actual=displayValue(field,value).toLocaleLowerCase()
  const query=String(expected??'').toLocaleLowerCase()
  if(op==='is'||op==='not'){
    const equal=field.type==='number'&&!blank(value)&&query!==''?Number(value)===Number(query):actual===query
    return op==='is'?equal:!equal
  }
  if(op==='contains'||op==='notContains')return actual.includes(query)===(op==='contains')
  if(blank(value)||query==='')return false
  const compare=['number','formula'].includes(field.type)?Number(value)-Number(query):collator.compare(actual,query)
  return op==='gt'?compare>0:op==='gte'?compare>=0:op==='lt'?compare<0:op==='lte'?compare<=0:false
}
export function dataViewRecords(state,view,searchText=''){
  const fields=new Map(state.fields.map(field=>[field.id,field]))
  const {mode,rules}=filterRules(view.filter)
  const activeFilters=rules.filter(rule=>fields.has(rule.field))
  const activeSort=sortRules(view.sort).filter(rule=>fields.has(rule.field))
  const query=searchText.trim().toLocaleLowerCase()
  const filtered=state.records.filter(record=>{
    if(query&&!state.fields.some(field=>displayValue(field,record.values[field.id]).toLocaleLowerCase().includes(query)))return false
    const matches=rule=>evaluateRule(fields.get(rule.field),record.values[rule.field],rule)
    return !activeFilters.length||(mode==='any'?activeFilters.some(matches):activeFilters.every(matches))
  })
  if(activeSort.length)filtered.sort((a,b)=>{
    for(const {field:id,order} of activeSort){
      const field=fields.get(id),left=a.values[id],right=b.values[id]
      if(blank(left)||blank(right)){
        if(blank(left)!==blank(right))return blank(left)?1:-1
        continue
      }
      const result=['number','formula'].includes(field.type)?Number(left)-Number(right):
        collator.compare(displayValue(field,left),displayValue(field,right))
      if(result)return (order==='desc'?-1:1)*result
    }
    return 0
  })
  return filtered
}

