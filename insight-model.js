import {recalc} from './work-fields.js'
import {displayValue} from './data-model.js'

export function parseRows(text){
  const lines=text.trim().split(/\r?\n/).filter(l=>l.trim())
  const delim=lines[0]?.includes('\t')?'\t':','
  const [head,...rows]=lines.map(l=>l.split(delim).map(v=>v.trim()))
  if(!head?.length||!rows.length)throw Error('首行填写列名，下一行起填写记录')
  return {head,rows}
}
export function asRows(file,sheet){
  const {body,updated}=file
  if(file.type==='data'&&body?.fields){
    recalc(body)
    return {updated,head:body.fields.map(f=>f.name),keys:body.fields.map(f=>f.id),
      rows:body.records.map(r=>body.fields.map(f=>displayValue(f,r.values[f.id])))}
  }
  const sheets=Object.entries(body?.sheets||{}).map(([id,s])=>[id,s.name])
  const grid=body?.sheets?.[sheet||sheets[0]?.[0]]?.cellData
  const lines=Object.values(grid||{}).filter(row=>Object.values(row).some(c=>c?.v!=null))
  if(!lines.length)throw Error('未找到数据，请在首行填写列名')
  const keys=Object.keys(lines[0]).filter(k=>lines[0][k]?.v!=null)
  const [head,...rows]=lines.map(r=>keys.map(k=>String(r[k]?.v??'')))
  return {head,rows,keys,sheets,updated}
}
export function summarize(rows,dimension,measure,method){
  const groups=new Map()
  let count=0,total=0
  for(const r of rows){
    const raw=String(r[measure]??'').trim().replaceAll(',','')
    const n=method==='count'?1:Number(raw)
    if(method!=='count'&&(!raw||!Number.isFinite(n)))continue
    const key=String(r[dimension]||'未分类')
    const bucket=groups.get(key)||{name:key,sum:0,n:0}
    bucket.sum+=n;bucket.n++;groups.set(key,bucket);count++;total+=n
  }
  const calc=(sum,n)=>method==='avg'&&n?sum/n:sum
  return {value:calc(total,count),count,points:Array.from(groups.values(),g=>({name:g.name,value:calc(g.sum,g.n)}))}
}
export const comparisons=(value,base)=>base==null||base===''||!Number(base)?'—':((value-Number(base))/Math.abs(Number(base))*100).toFixed(1)+'%'
