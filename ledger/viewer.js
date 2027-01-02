(()=>{
'use strict'
const api='https://ledger-sync-dy31.dingshuai2026.chatgpt.site/api/view', $=id=>document.getElementById(id)
const zone='Europe/Berlin',berlin=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(d)
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const dayName=d=>new Intl.DateTimeFormat('en-GB',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(d))
const money=(c,sign=false)=>(c<0?'−':sign&&c?'+':'')+'€'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const encoder=new TextEncoder(),hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const sha=s=>crypto.subtle.digest('SHA-256',encoder.encode(s))
const node=(tag,text,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el}
const fetchView=opts=>fetch(api,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16000),...opts})
let session=null,data=null,period=true,expanded=false,masked=false,range=30,deadline=0,lastSync=0,waiting=false,generation=0
const today=()=>berlin(new Date())
const offset=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const month=()=>today().slice(0,7)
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
const vault='dy-ledger-passkey-v1',random=n=>crypto.getRandomValues(new Uint8Array(n))
const pack=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
let candidate=null
const login=node('button','Unlock with passkey','primary'),settings=node('details',''),setup=node('button',''),info=node('small','')
$('unlock').before(login)
settings.append(node('summary','Passkey settings'),setup,info)
$('dashboard').append(settings)
function stored(){
 try{return JSON.parse(localStorage.getItem(vault))}catch{return null}
}
function passMenu(){
 const can=window.self===window.top&&window.isSecureContext&&!!window.PublicKeyCredential&&!!navigator.credentials
 login.hidden=!can||!stored()
 settings.hidden=!can
 setup.textContent=candidate?'Verify passkey':stored()?'Disable on this browser':'Enable passkey'
 info.textContent=candidate?' Verify once to finish setup.':stored()?' Enabled here. Keep your original access key.':' Use Face ID, Touch ID or device verification. Keep your access key for recovery.'
}
async function passKey(record){
 const c=await navigator.credentials.get({publicKey:{challenge:random(32),userVerification:'required',timeout:60000,
  allowCredentials:[{type:'public-key',id:unpack(record.id)}],
  extensions:{prf:{eval:{first:unpack(record.salt)}}}}})
 const raw=c?.getClientExtensionResults().prf?.results?.first
 if(!raw||raw.byteLength!==32||pack(c.rawId)!==record.id)throw Error('unsupported')
 return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
}
const paramsFor=r=>({name:'AES-GCM',iv:unpack(r.iv),additionalData:encoder.encode(vault+':'+r.id)})
async function recover(r,key){
 return new TextDecoder().decode(await crypto.subtle.decrypt(paramsFor(r),key,unpack(r.box)))
}
setup.onclick=async()=>{
 const ref=session
 if(!ref||!data||Date.now()>=deadline||window.self!==window.top)return
 setup.disabled=true
 try{
  if(candidate){
   const rec=candidate,key=await passKey(rec)
   if(session!==ref)return
   rec.iv=pack(random(12))
   rec.box=pack(await crypto.subtle.encrypt(paramsFor(rec),key,encoder.encode(ref.digest)))
   if(await recover(rec,key)!==ref.digest||session!==ref||Date.now()>=deadline)return
   localStorage.setItem(vault,JSON.stringify(rec));candidate=null
  }else if(stored()){
   if(!confirm('Disable passkey unlock here? Keep your access key. The passkey remains in your password manager.'))return
   localStorage.removeItem(vault)
  }else{
   const c=await navigator.credentials.create({publicKey:{
    challenge:random(32),rp:{name:'Dingshuai Yang · Ledger'},
    user:{id:random(32),name:'Ledger',displayName:'Private Ledger'},
    pubKeyCredParams:[-7,-257].map(alg=>({type:'public-key',alg})),
    authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},
    extensions:{prf:{}},timeout:60000,attestation:'none'}})
   if(session!==ref)return
   if(!c||c.getClientExtensionResults().prf?.enabled===false)throw Error('unsupported')
   candidate={id:pack(c.rawId),salt:pack(random(32))}
  }
  passMenu()
 }catch(e){
  if(ref!==session)return
  info.textContent=e.message==='unsupported'?' This provider lacks PRF support. Use your access key.':' Setup incomplete. Retry or use your access key.'
 }finally{setup.disabled=false}
}
login.onclick=async()=>{
 const rec=stored()
 if(!rec||waiting||$('submit').disabled||window.self!==window.top)return
 const v=++generation
 $('key').value='';$('submit').disabled=login.disabled=true
 $('status').textContent='Verifying passkey…'
 try{
  const digest=await recover(rec,await passKey(rec))
  if(v===generation)await openLedger(digest,v)
 }catch{if(v===generation)$('status').textContent='Passkey unlock unavailable. Retry or use your access key.'}
 finally{login.disabled=$('submit').disabled=false}
}
passMenu()

async function openLedger(digest,v){
  const proof=hex(await sha('read/v1/'+digest))
  const aes=await crypto.subtle.importKey('raw',await sha('view/v1/'+digest),'AES-GCM',false,['decrypt'])
  if(v!==generation)return
  const localKey=await crypto.subtle.importKey('raw',await sha('goals/v1/'+digest),'AES-GCM',false,['encrypt','decrypt'])
  if(v!==generation)return
  goalKey=localKey;goalStore='ledger-goals:'+hex(await sha('goals-id/'+digest))
  await readGoals()
  if(v!==generation)return
  session={key:aes,proof,digest};deadline=Date.now()+900000;period=true;expanded=false
  await refresh()
}
function lock(){
 fields[0].value='100';fields[1].value='';driver=0
 candidate=null;passMenu();settings.open=false
 goals=[];closeGoal();goalKey=null;goalStore=null;resetGoals()
 generation++;session=null;data=null;deadline=0;lastSync=0
 $('dashboard').hidden=true;$('gate').hidden=false
 for(const id of ['breakdown','caption','items','summary','result','balance','quotes','quote','plot','sync','ends'])$(id).replaceChildren()
 $('find').value='';$('type').value='';$('matches').textContent='';$('scope').replaceChildren()
 $('price').value='';$('key').value='';$('status').textContent='Locked';$('submit').disabled=false
 $('purchase').open=false
}
async function refresh(){
 if(!session||waiting)return
 const ref=session;waiting=true
 $('refresh').disabled=true;$('refresh').textContent='Checking…'
 try{
  const res=await fetchView({method:'POST',body:ref.proof})
  if(!res.ok)throw Error(res.status===403?'Key did not match.':'Sync unavailable.')
  const packet=await res.json()
  const iv=Uint8Array.from(packet.iv.match(/../g),v=>parseInt(v,16))
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},ref.key,Uint8Array.from(atob(packet.cipher),c=>c.charCodeAt(0)))
  if(ref!==session)return
  const next=JSON.parse(new TextDecoder().decode(plain))
  if(data&&next.updated<data.updated)throw Error('Stale copy')
  lastSync=Date.now();data=next;loadRates()
  $('gate').hidden=true;$('dashboard').hidden=false
  $('sync').textContent='Checked '+clock.format(new Date()).slice(-8)+' · Updated '+clock.format(new Date(data.updated)).slice(0,-3)
  draw()
 }catch(e){
  if(ref!==session)return
  if(!data){session=null;$('status').textContent=e.message==='Key did not match.'?e.message:'Could not unlock. Check your connection and key.'}
  else $('sync').textContent='Sync unavailable · Showing the last loaded copy'
 }finally{$('refresh').disabled=false;$('refresh').textContent='Refresh';waiting=false;lastSync=Date.now()}
}
$('unlock').onsubmit=async e=>{
 e.preventDefault()
 if(window.self!==window.top||waiting||$('submit').disabled)return
 const key=$('key').value.trim(),v=++generation
 $('key').value='';$('submit').disabled=true;$('status').textContent='Unlocking…'
 try{
  if(!/^[A-Za-z0-9_-]{32}$/.test(key))throw Error()
  const {salt}=await (await fetchView({})).json()
  if(!salt)throw Error()
  const digest=hex(await sha(salt+'\n'+key))
  await openLedger(digest,v)
 }catch{if(v===generation)$('status').textContent='Check your access key and connection.'}
 finally{$('submit').disabled=false}
}
function privacy(){
 $('newGoal').hidden=masked
 $('dashboard').classList.toggle('masked',masked)
 $('privacy').setAttribute('aria-pressed',String(masked))
 $('privacy').setAttribute('aria-label',masked?'Show amounts':'Blur amounts')
 $('privacy').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+(masked?'<path d="M2 9Q12 22 22 9M6 13l-2 3m8-1v4m6-6 2 3"/>':'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>')+'</svg>'
 document.querySelectorAll('.sensitive,#price').forEach(el=>el.inert=masked)
}
let renderedDay
function draw(){
 renderedDay=today()
 const m=data.months.find(m=>m.m===month())||{rows:[],sums:Array(4).fill(null),balance:null},p=cycle(),use=period&&p
 $('filters').hidden=!expanded
 const query=$('find').value.trim().toLowerCase()
 const kind=$('type').value
 const rows=[...(expanded?data.months.flatMap(m=>m.rows.map(r=>({...r,month:m.m}))):use?p.rows:m.rows)].reverse()
 .filter(r=>!expanded||((!kind||r.kind===kind)&&[r.name,r.cat,r.day||r.month].join(' ').toLowerCase().includes(query)))
 .sort((a,b)=>(b.day||b.month||'').localeCompare(a.day||a.month||''))
 $('scope').hidden=!p
 $('caption').textContent='Summary'
 $('scope').replaceChildren(node('span',use?'Monthly balance ':'‹  30-day budget'),node('span',use?(m.balance===null?'Pending':money(m.balance,true)):'','sensitive'),node('span',use?'  ›':''))
 $('scope').setAttribute('aria-label',use?'View monthly transactions':'Return to budget')
 $('balance').replaceChildren(node('span',use?'Left to spend':'Monthly balance'),node('strong',use?money(p.left):m.balance===null?'Pending':money(m.balance),'sensitive'))
 if(use){
 const line=node('div',dayName(p.start)+' – '+dayName(p.end)+' · '+p.days+' days left · ')
 line.append(node('span',money(Math.floor(p.amount/30))+' / day planned','sensitive'))
 const track=node('progress','','sensitive')
 track.max=Math.max(1,p.amount);track.value=p.used
 track.setAttribute('aria-label','Budget spent')
 const facts=node('div','','facts sensitive')
 facts.append(node('span','Budget '+money(p.amount)),node('span','Spent '+money(-p.used)),node('b',p.left<0?'Over budget':money(Math.floor(p.left/p.days))+' / day left'))
 $('balance').append(line,track,facts)
 }
 const amounts=[...m.sums];if(use)amounts[3]=p.used
 $('summary').replaceChildren(...['Available funds','Fixed costs','One-off',use?'Spent · 30 days':'Daily spending'].map((s,i)=>{
 const el=node('div','');el.append(node('small',s),node('b',amounts[i]===null?'—':money(i?-amounts[i]:amounts[i],true),'sensitive'));return el
 }))
 $('matches').textContent=expanded?rows.length+' entries · Net '+money(rows.reduce((n,r)=>n+(r.kind==='Income'?r.amount:-r.amount),0),true):''
 $('heading').textContent=expanded?'History':use?'Daily spending':'Transactions'
 $('items').replaceChildren(...rows.slice(0,expanded?rows.length:6).map(r=>{
  const line=node('div','','columns entry'),label=node('span',r.name)
  if(expanded)label.append(node('small',r.day||r.month+' · Monthly item'))
  line.append(label,node('span',r.cat||'Other','badge'),node('b',money(r.kind==='Income'?r.amount:-r.amount,true),r.kind==='Income'?'credit':''));return line
 }))
 if(!rows.length)$('items').textContent='No entries'
 const groups=new Map()
 for(const r of rows)if(r.kind!=='Income'&&r.amount>0){
  const k=r.cat||'Other'
  groups.set(k,(groups.get(k)||0)+r.amount)
 }
 const total=[...groups.values()].reduce((a,b)=>a+b,0)
 const box=$('breakdown')
 box.replaceChildren()
 const ring=node('div','','ring')
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 120 120')
 ring.append(svg,node('b',money(total)))
 if(total)box.append(ring)
 else box.textContent='No spending recorded'
 let at=0
 for(const [k,n] of [...groups].sort((a,b)=>b[1]-a[1])){
  const share=100*n/total
  const arc=document.createElementNS(svg.namespaceURI,'circle')
  for(const [key,v] of Object.entries({cx:60,cy:60,r:50,pathLength:100,fill:'none',stroke:'currentColor','stroke-width':15,'stroke-dasharray':share+' '+(100-share),'stroke-dashoffset':-at}))arc.setAttribute(key,v)
  svg.append(arc);at+=share
  const item=node('div','','legend')
  item.append(node('span',k),node('b',money(-n)),node('small',share.toFixed(1)+'%'))
  box.append(item)
 }
 $('expand').hidden=false;$('expand').textContent=expanded?'Back':'View all ›';$('expand').setAttribute('aria-expanded',String(expanded))
 $('purchase').hidden=!use
 planning(use?p:null,m);check();privacy();chart();tick()
}
function check(){
 const p=cycle(),v=$('price').value.trim().replace(',','.')
 const out=$('result')
 out.replaceChildren()
 if(!p||!v)return
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(v)||+v<=0){
  out.textContent='Enter a positive price with up to two decimals.'
  return
 }
 const left=p.left-Math.round(+v*100)
 function metric(label,value){
  const cell=node('div','')
  cell.append(node('small',label),node('b',money(value)))
  out.append(cell)
 }
 if(left<0){metric('Over budget by',-left);return}
 metric('Left after purchase',left)
 if(p.days>0)metric('Per day incl. today',Math.floor(left/p.days))
}
let fx={},loaded='',driver=0,rate=0
const fields=[$('amtA'),$('amtB')],codes=[$('curA'),$('curB')]
function convert(){
 const x=fields[driver].value.trim().replace(',','.')
 fields[1-driver].value=rate&&/^\d{1,12}(\.\d{0,2})?$/.test(x)?(+x*(driver?1/rate:rate)).toFixed(2):''
}
codes.forEach((select,i)=>{
 for(const [code,flag] of Object.entries({EUR:'🇪🇺',CNY:'🇨🇳',USD:'🇺🇸',GBP:'🇬🇧'}))select.add(new Option(flag+' '+code,code))
 select.value=i?'CNY':'EUR'
 select.onchange=()=>{
  const other=codes[1-i]
  if(select.value===other.value)other.value=select.dataset.old
  chart()
 }
 fields[i].oninput=()=>{driver=i;convert()}
})
$('reverse').onclick=()=>{
 const [a,b]=codes
 ;[a.value,b.value]=[b.value,a.value]
 ;[fields[0].value,fields[1].value]=[fields[1].value,fields[0].value]
 driver=1-driver;chart()
}
async function loadRates(){
 const day=today()
 if(loaded===day)return
 loaded=day
 try{
  const res=await fetch('./rates.json',{cache:'no-store',credentials:'omit',redirect:'error'})
  if(!res.ok)throw Error()
  fx=await res.json()
  if(data)chart()
 }catch{loaded=''}
}
function chart(){
 const end=today(),start=offset(end,1-range)
 const [a,b]=codes.map(el=>el.dataset.old=el.value)
 const history=new Map(data.points.map(p=>[p.day,{EUR:p.price,CNY:10000}]))
 for(const [d,row] of Object.entries(fx))history.set(d,{...row,CNY:10000})
 const series=[...history].filter(([d,r])=>d<=end&&r[a]>0&&r[b]>0).sort(([x],[y])=>x.localeCompare(y)).map(([day,r])=>({day,price:r[a]/r[b]}))
 const list=series.filter(p=>p.day>=start),last=series.at(-1)
 rate=last?.price||0;convert()
 $('pair').textContent=a+' ↔ '+b
 $('source').textContent='Bank of China · Spot selling rates · '+(last?'1 '+a+' ≈ '+rate.toFixed(5)+' '+b+' · '+last.day:'No rate available')
 $('plot').setAttribute('aria-label',a+' to '+b+' exchange rate')
 $('plot').onpointermove=$('plot').onpointerdown=null
 for(const b of $('ranges').children)b.setAttribute('aria-pressed',String(parseInt(b.textContent)===range))
 $('plot').replaceChildren();$('ends').replaceChildren(node('span',dayName(start)),node('span',dayName(end)))
 const value=p=>p.price.toFixed(5)+' '+b
 $('quotes').replaceChildren(...[...list].reverse().map(p=>node('div',p.day+' · '+value(p)+(p.archived?' · Archived':''),'row')))
 if(!list.length){$('quote').textContent='No quotes available';return}
 const prices=list.map(p=>p.price),min=Math.min(...prices),span=Math.max(1e-10,Math.max(...prices)-min)
 const x=p=>6+588*(Date.parse(p.day)-Date.parse(start))/86400000/(range-1),y=p=>list.length===1?72:130-115*(p.price-min)/span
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
$('find').oninput=draw
$('type').onchange=draw
$('expand').onclick=()=>{expanded=!expanded;$('find').value='';$('type').value='';draw()}
$('scope').onclick=()=>{period=!period;expanded=false;draw()}
$('price').oninput=check
for(const b of $('ranges').children)b.onclick=()=>{range=parseInt(b.textContent);chart()}
let goals=[],goalKey=null,goalStore=null,editing=-1,ready=false
const notice='Encrypted on this browser only. Savings do not change your balance.'
function closeGoal(){
 $('goalForm').reset();$('goalForm').hidden=true;editing=-1
}
function resetGoals(){
 ready=false
 for(const id of ['targets','trend','outlook','goalNote'])$(id).replaceChildren()
}
function renderGoals(){
 $('newGoal').disabled=!ready
 $('goalNote').textContent=ready?notice:'Local savings unavailable. Check browser storage.'
 $('targets').replaceChildren()
 goals.forEach(([name,target,saved],i)=>{
  const card=node('div','','goal'),bar=node('progress',''),edit=node('button','Update')
  bar.max=target;bar.value=saved;bar.setAttribute('aria-label',name)
  edit.onclick=()=>openGoal(i)
  card.append(node('b',name),edit,bar,node('small',money(saved)+' of '+money(target)+' · '+(saved>=target?'Reached':money(target-saved)+' left')))
  $('targets').append(card)
 })
}
async function readGoals(){
 const key=goalKey
 try{
  const value=localStorage.getItem(goalStore)
  let list=[]
  if(value){
   const b=Uint8Array.from(atob(value),c=>c.charCodeAt(0))
   list=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))))
  }
  if(key!==goalKey)return
  goals=list;ready=true
 }catch{if(key!==goalKey)return;ready=false}
 renderGoals()
}
function openGoal(i){
 if(masked||!ready)return
 editing=i
 const [name,target,saved]=goals[i]||['',0,0]
 $('goalName').value=name;$('target').value=target?target/100:'';$('saved').value=saved/100
 $('goalForm').hidden=false;$('goalName').focus()
}
$('newGoal').onclick=()=>openGoal(-1)
$('cancelGoal').onclick=closeGoal
$('goalForm').onsubmit=async e=>{
 e.preventDefault()
 const key=goalKey,name=$('goalName').value.trim()
 if(!key||!ready||masked)return
 const cents=id=>{const s=$(id).value.trim().replace(',','.');return /^\d{1,8}(\.\d{1,2})?$/.test(s)?Math.round(+s*100):-1}
 const target=cents('target'),saved=cents('saved')
 if(!name||target<=0||saved<0){$('goalNote').textContent='Enter a name, positive target and non-negative savings in euros.';return}
 const list=goals.slice()
 list[editing<0?list.length:editing]=[name,target,saved]
 try{
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(list))))
  if(key!==goalKey)return
  localStorage.setItem(goalStore,btoa(String.fromCharCode(...iv,...bytes)))
  goals=list;closeGoal();renderGoals()
 }catch{if(key===goalKey)$('goalNote').textContent='Could not save. Check browser storage.'}
}
let cumulative=false
function planning(p,m){
 const now=today(),start=p?p.start:month()+'-01'
 const end=p?p.end:offset(new Date(Date.UTC(+now.slice(0,4),+now.slice(5,7),1)).toISOString().slice(0,10),-1)
 const spend=new Map()
 for(const r of allRows())if(r.kind==='Daily spending'&&r.day)spend.set(r.day,(spend.get(r.day)||0)+r.amount)
 const dates=[]
 for(let d=start;d<=now;d=offset(d,1))dates.push(d)
 const plan=p?p.amount/30:0
 const box=$('trend'),tabs=node('div','','modes'),readout=node('div','','readout'),plot=node('div','','market'),axis=node('div','','dates')
 const legend=node('small',p?'Spending   ·   – – Budget   ·   Amber above budget':'Daily spending')
 box.replaceChildren(tabs,readout,plot,axis,legend)
 let selected=dates.length-1
 function paint(){
  let sum=0
  const values=dates.map(d=>{const n=spend.get(d)||0;sum+=n;return cumulative?sum:n})
  const target=i=>plan*(cumulative?i+1:1)
  const peak=Math.max(1,...values,target(selected),target(dates.length-1))
  const unit=10**Math.floor(Math.log10(peak/4))
  const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*unit*4>=peak)*unit
  const pct=n=>100*n/(4*step)+'%'
  tabs.replaceChildren();plot.replaceChildren();axis.replaceChildren()
  for(const mode of [false,true]){
   const btn=node('button',mode?'Cumulative':'Daily')
   btn.setAttribute('aria-pressed',String(mode===cumulative))
   btn.onclick=()=>{cumulative=mode;paint()}
   tabs.append(btn)
  }
  for(let i=0;i<=4;i++){
   const tick=node('small','€'+Number((step*i/100).toFixed(2)),'gridline')
   tick.replaceChildren(node('span',tick.textContent));tick.style.bottom=i*25+'%';plot.append(tick)
  }
  const slots=[]
  function show(i){
   selected=i
   slots.forEach((s,j)=>s.classList.toggle('chosen',i===j))
   const delta=values[i]-target(i)
   readout.replaceChildren(node('span',dayName(dates[i])),node('b',money(-values[i])))
   if(p)readout.append(node('small',money(Math.round(target(i)))+' planned · '+money(Math.round(Math.abs(delta)))+(delta>0?' over':' under')))
  }
  const marks=new Set(Array.from({length:Math.min(4,dates.length)},(_,i)=>Math.round(i*(dates.length-1)/Math.max(1,Math.min(4,dates.length)-1))))
  dates.forEach((d,i)=>{
   const slot=node('button',''),bar=node('span','','candle')
   slot.setAttribute('aria-label',dayName(d)+' spent '+money(values[i]))
   bar.style.height=pct(values[i])
   if(p&&values[i]>target(i))bar.classList.add('excess')
   slot.append(bar);slots.push(slot);plot.append(slot)
   slot.onfocus=slot.onclick=slot.onpointerenter=()=>show(i)
   if(marks.has(i)){
    const label=node('small',dayName(d))
    label.style.left=100*(i+.5)/dates.length+'%'
    label.style.transform='translateX(-50%)'
    axis.append(label)
   }
  })
  if(p){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   const line=document.createElementNS(svg.namespaceURI,'line')
   for(const [k,v] of Object.entries({x1:'0%',x2:'100%',y1:pct(4*step-plan*(cumulative ? .5 : 1)),y2:pct(4*step-plan*(cumulative?dates.length+.5:1)),stroke:'currentColor','stroke-width':1.5,'stroke-dasharray':'5 4'}))line.setAttribute(k,v)
   svg.append(line);plot.append(svg)
  }
  show(selected)
 }
 paint()
 const out=$('outlook')
 out.replaceChildren(node('small','Through '+dayName(end)))
 const recent=Array.from({length:14},(_,i)=>offset(now,-14+i))
 const amounts=recent.map(d=>spend.get(d)||0)
 if(recent[0]<'2027-01-01'||amounts.filter(Boolean).length<7||!amounts.slice(0,7).some(Boolean)||!amounts.slice(7).some(Boolean)||(!p&&m.balance===null)){
  out.append(node('p','Waiting for more data'),node('small','Requires 14 complete days since 1 Jan 2027 and 7 spending days across both weeks.'))
  return
 }
 const avg=amounts.reduce((a,b)=>a+b,0)/14
 const future=Math.round(avg*((Date.parse(end)-Date.parse(now))/86400000)+Math.max(0,avg-(spend.get(now)||0)))
 const left=(p?p.left:m.balance)-future
 out.append(node('strong',money(left)),node('b',left<0?'Projected shortfall':'Projected balance'),node('small','Based on '+money(Math.round(avg))+'/day over the last 14 days. Unlogged days count as zero. Only daily spending is projected.'))
}

function tick(){
 if(!data)return
 if(Date.now()>=deadline){lock();return}
 if(renderedDay!==today()){draw();return}
 $('clock').textContent='Berlin · '+clock.format(new Date()).replace(',','')
 if(!document.hidden&&Date.now()-lastSync>120000&&lastSync)refresh()
}
for(const type of ['pointerdown','keydown','wheel'])window.addEventListener(type,()=>{if(session){if(Date.now()>=deadline)lock();else deadline=Date.now()+900000}},{passive:true})
window.addEventListener('pagehide',lock)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(data&&Date.now()-lastSync>5000)refresh()}})
setInterval(tick,1000)
})()
