import {field,view,row} from './data-model.js'
// Small numeric grammar. Field references are data, never executable expressions.
export function calculate(source,lookup){
  const text=String(source||'').trim().replace(/^=/,'')
  if(!text||text.length>300)throw Error('请输入 1 到 300 字的算式')
  let i=0
  function next(){while(/\s/.test(text[i]||''))i++;return text[i]}
  function atom(){
    const c=next()
    if(c==='-'||c==='+'){i++;return (c==='-'?-1:1)*atom()}
    if(c==='('){i++;const n=sum();if(next()!==')')throw Error('括号不匹配');i++;return n}
    const token=/^(?:\d+(?:\.\d*)?|\.\d+|\[[^\]]+\])/.exec(text.slice(i))?.[0]
    if(!token)throw Error('请用 [字段名] 和 + − * / 进行计算')
    i+=token.length
    return token[0]==='['?Number(lookup(token.slice(1,-1))):Number(token)
  }
  function product(){
    let n=atom()
    while(next()==='*'||next()==='/'){const op=text[i++],v=atom();n=op==='*'?n*v:n/v}
    return n
  }
  function sum(){
    let n=product()
    while(next()==='+'||next()==='-'){const op=text[i++],v=product();n=op==='+'?n+v:n-v}
    return n
  }
  const n=sum()
  if(next())throw Error('算式不完整')
  return Number.isFinite(n)?Number(n.toPrecision(12)):'#计算错误'
}
export function recalc(state){
  const formulas=state.fields.filter(f=>f.type==='formula')
  if(!formulas.length)return
  const names=new Map(state.fields.map(f=>[f.name,f]))
  for(const record of state.records){
    const done=new Set(),stack=new Set()
    function read(f){
      if(!f||stack.has(f)||stack.size>50)throw Error()
      if(f.type!=='formula'||done.has(f))return record.values[f.id]??0
      stack.add(f)
      try{record.values[f.id]=calculate(f.formula,name=>read(names.get(name)))}
      catch{record.values[f.id]='#引用错误'}
      stack.delete(f);done.add(f)
      return record.values[f.id]
    }
    for(const f of formulas)read(f)
  }
}
export function taskList(){
  const fields=[field('text','任务名称'),field('person','负责人'),field('date','开始日期'),field('date','截止日期'),field('select','状态')]
  const views=[view('任务列表'),view('看板','board'),view('甘特图','gantt')]
  views[1].group=fields[4].id
  const value={type:'dataTable',version:1,fields,views,active:views[0].id,records:[row({[fields[4].id]:'待处理'})]}
  return {type:'documentData',attrs:{value}}
}

