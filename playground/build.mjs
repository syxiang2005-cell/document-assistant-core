import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const modules = [
 ['data-model.js','field,view,row,dataViewRecords,displayValue'],
 ['work-fields.js','calculate,recalc'],
 ['insight-model.js','summarize'],
 ['studio-model.js','makeItem,snapAxis,uid'],
 ['revision-model.mjs','findQuote,advanceQuote']
]
const core=modules.map(([file,names])=>{
 const src=read('../'+file).replace(/^import .*$/gm,'').replace(/^export /gm,'')
 return 'const {'+names+'}=(()=>{\n'+src+'\nreturn {'+names+'}})();'
}).join('\n')
mkdirSync(new URL('../docs/',import.meta.url),{recursive:true})
writeFileSync(new URL('../docs/index.html',import.meta.url),read('shell.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*APP*/',()=>core+'\n'+read('app.js')))
