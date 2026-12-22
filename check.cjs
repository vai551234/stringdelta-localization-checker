function parse(text, sep=',',max=8){
  if(text.length>max*1024*1024) throw Error(max+' MB limit')
  const bom=text.charCodeAt(0)===65279
  text=text.replace(/^\uFEFF/,'')
  if(/[\u0000\uFFFD]/.test(text))throw Error('Use UTF-8 / 请使用 UTF-8')
  let out=[],row=[],cell='',quote=false,after=false
  const end=()=>{row.push(cell);cell='';after=false;if(row.length>200)throw Error('200 columns max')}
  const line=()=>{end();if(row.length!==1||row[0]!=='')out.push(row);row=[];if(out.length>50001)throw Error('50,000 rows max')}
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quote){
      if(c!=='"')cell+=c
      else if(text[i+1]==='"'){cell+='"';i++}
      else{quote=false;after=true}
    }else if(c===sep)end()
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;line()}
    else if(c==='"'&&!cell&&!after)quote=true
    else if(after||c==='"')throw Error('Invalid quote / 引号格式错误 #'+(out.length+1))
    else cell+=c
  }
  if(quote)throw Error('Unclosed quote / 引号未闭合')
  if(row.length||cell||after)line()
  const [head,...rows]=out
  if(!head||head.length<3||head.some(v=>!v.trim())||new Set(head).size!==head.length)throw Error('Need 3+ unique headers / 至少需要 3 个唯一列名')
  rows.forEach((r,i)=>{if(r.length!==head.length)throw Error('Column count / 列数错误 #'+(i+2))})
  return {head,rows,sep,bom,eol:text.includes('\r\n')?'\r\n':'\n'}
}
function indexRows(t,k){
  const pos=t.head.indexOf(k),m=new Map()
  if(pos<0)throw Error('Column missing / 缺列 '+k)
  for(const r of t.rows){
    const v=r[pos]
    if(!v.trim()||m.has(v))throw Error('Blank or duplicate key / 空键或重复键 '+v.slice(0,80))
    m.set(v,r)
  }
  return m
}
const slotPattern=/\{\{[\w.]+\}\}|\$?\{[\w.]+(?::[^{}\r\n]+)?\}|%[\w]+%|%(?:[0-9]+\$)?[-+0#]*\d*(?:\.\d+)?[diufsgxX]/g
function slots(v){
  const tokens=v.replace(/%%/g,'').match(slotPattern)||[]
  const ordered=tokens.filter(x=>/^%[^%]*[diufsgxX]$/.test(x)&&!x.includes('$'))
  return JSON.stringify([ordered,tokens.sort()])
}
// Compare multisets so translators may reorder phrases. Keep signs and percentages.
const richTag=/<\/?(?:b|i|u|s|color|size|sprite|br|link|alpha|mark|font|voffset|sup|sub|nobr)(?=[\s=>/])[^<>\r\n]*>/gi
function stats(v){
  const plain=v.normalize('NFKC').replace(/−/g,'-').replace(richTag,' ').replace(/%%/g,'％').replace(slotPattern,' ').replace(/％/g,'%')
  const parts=plain.match(/[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[ \t]*%)?/g)||[]
  return parts.map(x=>x.replace(/[ \t]/g,'').replace(/\.\d+/g,d=>{let end=d.length;while(d[end-1]==='0')end--;return end>1?d.slice(0,end):''})).sort()
}
function audit(source,target){
  const flags=[]
  if(slots(source)!==slots(target))flags.push('token')
  if(stats(source).join('|')!==stats(target).join('|'))flags.push('number')
  if((source.match(richTag)||[]).join('')!==(target.match(richTag)||[]).join(''))flags.push('markup')
  return flags
}
function compare(a,b,k,s,t){
  if(new Set([k,s,t]).size!==3)throw Error('Pick three different columns / 请选择三个不同的列')
  const ai=a.head.indexOf(s),bi=b.head.indexOf(s),at=a.head.indexOf(t),bt=b.head.indexOf(t)
  if(Math.min(ai,bi,bt)<0)throw Error('Check column names / 请核对列名')
  const prev=indexRows(a,k),next=indexRows(b,k),list=[]
  for(const [key,r] of next){
    const p=prev.get(key),before=p?.[ai]??'',source=r[bi],target=r[bt],flags=[]
    if(!source.trim())flags.push('empty')
    if(!target.trim())flags.push('missing')
    if(p&&before!==source&&target.trim()&&at>=0&&p[at]===target)flags.push('stale')
    if(target.trim())flags.push(...audit(source,target))
    if(!p)flags.push('added')
    else if(before!==source&&!flags.includes('stale'))flags.push('changed')
    if(flags.length)list.push({key,before,source,target,flags})
  }
  for(const [key,r] of prev)if(!next.has(key))list.push({key,before:r[ai],source:'',target:'',flags:['removed']})
  return list
}
function serialize(rows,sep=',',eol='\r\n',bom=true){
  return (bom?'\uFEFF':'')+rows.map(row=>row.map(v=>'"'+v.replace(/"/g,'""')+'"').join(sep)).join(eol)+eol
}

function run(args) {
  if(args.length!==5){
    console.error('Usage: node check.cjs old.csv new.csv key en zh_CN')
    return 2
  }
  const fs=require('node:fs')
  function load(path){
    if(fs.statSync(path).size>8388608)throw Error('8 MiB max')
    return parse(new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(path)),/\.tsv$/i.test(path)?'\t':',')
  }
  const [old,current,key,source,target]=args
  const findings=compare(load(old),load(current),key,source,target)
  const blocking=new Set(['stale','token','missing','empty'])
  const result=findings.map(({key,flags})=>({key,flags}))
  console.log(JSON.stringify(result,null,2))
  return findings.some(x=>x.flags.some(f=>blocking.has(f)))?1:0
}
if(require.main===module){
  try{process.exitCode=run(process.argv.slice(2))}
  catch(error){console.error(error.message);process.exitCode=2}
}
module.exports={parse,compare}
