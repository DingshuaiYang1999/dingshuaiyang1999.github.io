(()=>{
'use strict'
const api='https://ledger-sync-dy31.dingshuai2026.chatgpt.site/api/view', $=id=>document.getElementById(id)
const zone='Europe/Berlin',berlin=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(d)
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const monthName=m=>new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01'))
const dayName=d=>new Intl.DateTimeFormat('en-GB',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(d))
const money=(c,sign=false)=>(c<0?'−':sign&&c?'+':'')+'€'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const encoder=new TextEncoder(),hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const sha=s=>crypto.subtle.digest('SHA-256',encoder.encode(s))
const node=(tag,text,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el}
const fetchView=opts=>fetch(api,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16000),...opts})
let session=null,data=null,period=true,expanded=false,masked=false,range=30,deadline=0,lastSync=0,waiting=false,generation=0
const today=()=>berlin(new Date())
const offset=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const month=()=>$('month').value
const active=()=>data.plans.find(p=>p.start<=today()&&offset(p.start,29)>=today())
const allRows=()=>data.months.flatMap(m=>m.rows)
function cycle(){
 const p=active()
 if(!p)return null
 const end=offset(p.start,29)
 const rows=allRows().filter(r=>r.kind==='Daily spending'&&r.day>=p.start&&r.day<=end)
 const used=rows.reduce((n,r)=>n+r.amount,0)
 return {...p,end,rows,used,left:p.amount-used,days:1+(Date.parse(end)-Date.parse(today()))/86400000}
}
function lock(){
 generation++;session=null;data=null;deadline=0;lastSync=0
 $('dashboard').hidden=true;$('gate').hidden=false
 for(const id of ['items','summary','result','month','balance','quotes','quote','plot','sync','ends'])$(id).replaceChildren()
 $('price').value='';$('key').value='';$('status').textContent='Locked';$('submit').disabled=false
 $('purchase').open=false
}
async function refresh(){
 if(!session||waiting)return
 const ref=session;waiting=true
 try{
  const res=await fetchView({method:'POST',body:ref.proof})
  if(!res.ok)throw Error(res.status===403?'Key did not match.':'Sync unavailable.')
  const packet=await res.json()
  const iv=Uint8Array.from(packet.iv.match(/../g),v=>parseInt(v,16))
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},ref.key,Uint8Array.from(atob(packet.cipher),c=>c.charCodeAt(0)))
  if(ref!==session)return
  const next=JSON.parse(new TextDecoder().decode(plain))
  if(data&&next.updated<data.updated)return
  const selected=month()
  lastSync=Date.now();data=next
  $('month').replaceChildren(...data.months.map(m=>new Option(monthName(m.m),m.m)))
  if(data.months.some(m=>m.m===selected))$('month').value=selected
  $('gate').hidden=true;$('dashboard').hidden=false
  $('sync').textContent='Synced '+clock.format(new Date(data.updated))
  draw()
 }catch(e){
  if(ref!==session)return
  if(!data){session=null;$('status').textContent=e.message==='Key did not match.'?e.message:'Could not unlock. Check your connection and key.'}
  else $('sync').textContent='Sync unavailable · Showing the last loaded copy'
 }finally{waiting=false;lastSync=Date.now()}
}
$('unlock').onsubmit=async e=>{
 e.preventDefault()
 if(window.self!==window.top||waiting)return
 const key=$('key').value.trim(),v=++generation
 $('key').value='';$('submit').disabled=true;$('status').textContent='Unlocking…'
 try{
  if(!/^[A-Za-z0-9_-]{32}$/.test(key))throw Error()
  const {salt}=await (await fetchView({})).json()
  if(!salt)throw Error()
  const digest=hex(await sha(salt+'\n'+key))
  const proof=hex(await sha('read/v1/'+digest))
  const aes=await crypto.subtle.importKey('raw',await sha('view/v1/'+digest),'AES-GCM',false,['decrypt'])
  if(v!==generation)return
  session={key:aes,proof};deadline=Date.now()+900000;period=true;expanded=false
  await refresh()
 }catch{if(v===generation)$('status').textContent='Check your access key and connection.'}
 finally{$('submit').disabled=false}
}
function privacy(){
 $('dashboard').classList.toggle('masked',masked)
 $('privacy').setAttribute('aria-pressed',String(masked))
 $('privacy').setAttribute('aria-label',masked?'Show amounts':'Blur amounts')
 $('privacy').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+(masked?'<path d="M2 9Q12 22 22 9M6 13l-2 3m8-1v4m6-6 2 3"/>':'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>')+'</svg>'
 document.querySelectorAll('.sensitive,#price').forEach(el=>el.inert=masked)
}
function draw(){
 const m=data.months.find(m=>m.m===month()),p=cycle(),use=period&&p
 const rows=[...(use?p.rows:m.rows)].sort((a,b)=>(b.day||'').localeCompare(a.day||''))
 $('scope').hidden=!p
 $('scope').textContent=use?'Monthly view':'30-day view'
 $('balance').replaceChildren(node('span',use?'Left to spend':'Monthly balance'),node('strong',money(use?p.left:m.balance),'sensitive'))
 if(use){
 const line=node('div',dayName(p.start)+' – '+dayName(p.end)+' · 30 days · ')
 line.append(node('span',money(Math.floor(p.amount/30))+' / day','sensitive'))
 $('balance').append(line)
 }
 const amounts=[...m.sums];if(use)amounts[3]=p.used
 $('summary').replaceChildren(...['Available funds','Fixed costs','One-off',use?'Spent · 30 days':'Daily spending'].map((s,i)=>{
 const el=node('div','');el.append(node('small',s),node('b',money(i?-amounts[i]:amounts[i],true),'sensitive'));return el
 }))
 $('heading').textContent=use?'Daily spending':'Transactions'
 $('items').replaceChildren(...rows.slice(0,expanded?rows.length:6).map(r=>{
  const line=node('div','','row'),label=node('span',r.name)
  label.append(node('small',r.cat+(expanded&&r.day?' · '+r.day:'')))
  line.append(label,node('b',money(r.kind==='Income'?r.amount:-r.amount,true)));return line
 }))
 if(!rows.length)$('items').textContent='No entries'
 $('expand').hidden=rows.length===0;$('expand').textContent=expanded?'Show less':'View all'
 $('purchase').hidden=!use
 check();privacy();chart();tick()
}
function check(){
 const p=cycle(),v=$('price').value.trim().replace(',','.')
 if(!p||!/^\d{1,7}(\.\d{1,2})?$/.test(v)||+v<=0){$('result').textContent='';return}
 const left=p.left-Math.round(+v*100)
 $('result').textContent=left<0?'Over budget by '+money(-left):money(left)+' left · '+money(Math.floor(left/p.days))+' per day including today'
}
function chart(){
 const end=today(),start=offset(end,1-range),list=data.points.filter(p=>p.day>=start&&p.day<=end)
 for(const b of $('ranges').children)b.setAttribute('aria-pressed',String(parseInt(b.textContent)===range))
 $('plot').replaceChildren();$('ends').replaceChildren(node('span',dayName(start)),node('span',dayName(end)))
 const value=p=>'¥'+(p.price/10000).toFixed(4)
 $('quotes').replaceChildren(...[...list].reverse().map(p=>node('div',p.day+' · '+value(p)+(p.archived?' · Archived':''),'row')))
 if(!list.length){$('quote').textContent='No quotes available';return}
 const prices=list.map(p=>p.price),min=Math.min(...prices),span=Math.max(1,Math.max(...prices)-min)
 const x=p=>6+588*(Date.parse(p.day)-Date.parse(start))/86400000/(range-1),y=p=>130-115*(p.price-min)/span
 function shape(tag,attrs){const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);$('plot').append(el);return el}
 for(let h of [15,72,130])shape('path',{d:'M6 '+h+'H594',stroke:'var(--rule)'})
 shape('path',{d:list.map((p,i)=>(i&&offset(list[i-1].day,1)===p.day?'L':'M')+x(p)+' '+y(p)).join(' '),fill:'none',stroke:'currentColor','stroke-width':2.5,'stroke-linejoin':'round'})
 const dot=shape('circle',{r:5,fill:'currentColor'})
 const show=p=>{dot.setAttribute('cx',x(p));dot.setAttribute('cy',y(p));$('quote').textContent=value(p)+' · '+dayName(p.day)}
 show(list.at(-1))
 $('plot').onpointermove=$('plot').onpointerdown=e=>{const b=$('plot').getBoundingClientRect(),v=(e.clientX-b.left)*600/b.width;show(list.reduce((a,p)=>Math.abs(x(a)-v)<Math.abs(x(p)-v)?a:p))}
}
$('lock').onclick=lock;$('refresh').onclick=refresh
$('privacy').onclick=()=>{masked=!masked;privacy()}
$('expand').onclick=()=>{expanded=!expanded;draw()}
$('scope').onclick=()=>{period=!period;expanded=false;draw()}
$('month').onchange=()=>{period=false;expanded=false;draw()}
$('price').oninput=check
for(const b of $('ranges').children)b.onclick=()=>{range=parseInt(b.textContent);chart()}
function tick(){
 if(!data)return
 if(Date.now()>=deadline){lock();return}
 $('clock').textContent='Berlin · '+clock.format(new Date()).replace(',','')
 if(!document.hidden&&Date.now()-lastSync>120000&&lastSync)refresh()
}
for(const type of ['pointerdown','keydown','wheel'])window.addEventListener(type,()=>{if(session){if(Date.now()>=deadline)lock();else deadline=Date.now()+900000}},{passive:true})
window.addEventListener('pagehide',lock)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(data&&Date.now()-lastSync>15000)refresh()}})
setInterval(tick,1000)
})()
