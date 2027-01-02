(()=>{
 const canvas=document.getElementById('ledger-intro'),desk=document.getElementById('dashboard')
 const c=canvas.getContext('2d'),photo=new Image(),logo=new Image()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 if(!c||reduce.matches)return
 const oak=new Image();oak.src='./oak.jpg'
 photo.src='./erlangen.jpg?v=2';logo.src='../assets/logo/logo-light.svg'
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 function line(points,color,width){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function oval(x,y,w,h,color,fill=false){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
  if(fill){c.fillStyle=color;c.fill()}else{c.lineWidth=.85;c.strokeStyle=color;c.stroke()}
 }
 function city(t){
  // Drift the upper sky, feathering it into the fixed roofline.
  for(let i=0;i<20;i++){
   c.globalAlpha=1-ease((i-6)/13)
   c.drawImage(photo,0,i*12,1672,12,Math.min(8,t*3),i*12,1672,12)
  }
  c.globalAlpha=1-ease((t-1.6)/.9)
  for(let i=0;i<7;i++){
   const x=654+i*29+t*97,y=254-i*11+Math.sin(i*1.6)*29-t*25,k=Math.sin(12*t+i)*5
   line([[x-8,y-k],[x-3,y-2],[x,y],[x+4,y-2],[x+9,y-k]],'#302644',1.8)
  }
  for(let i=0;i<48;i++){
   const f=(t*.86+i*.331)%1
   oval((i*457)%1672,728+i*67%210,3+f*32,1+f*4,'rgba(255,215,154,'+.48*Math.sin(f*Math.PI)+')')
  }
  // Wind carries individual leaves across the nearer facade.
  for(let i=0;i<14;i++){
   c.save()
   c.translate(1000+i*47-79*t+14*Math.sin(i+3*t),215+(i*137)%450+72*t+15*Math.cos(i+4*t))
   c.rotate(i+2*t)
   oval(0,0,3.8,1.3+.95*Math.sin(7*t+i),i%2?'#b35728':'#f9b255',true)
   c.restore()
  }
 }
 // Perspective projection of two rigid panels hinged at the stone jambs.
 function leaf(side,a){
  const sin=Math.sin(a),cos=Math.cos(a)
  function project(u,v,z=0){
   const q=148/(148+u*sin+z*cos)
   return [1244+side*(28-u*cos+z*sin)*q,653.5+(v-41.5)*q]
  }
  function surface(points,color){
   c.beginPath()
   for(const p of points)c.lineTo(...p)
   c.closePath();c.fillStyle=color;c.fill()
  }
  const corner=project(28,0),bottom=project(28,83)
  // Recessed edge and latch viewed from outside.
  const edge=(start,end,z1,z2,color)=>surface(
   [project(28,start,z1),project(28,start,z2),project(28,end,z2),project(28,end,z1)],color)
  edge(0,83,-1.7,0,'#492516')
  edge(0,83,-1.7,-1.42,'#ce8550')
  edge(39,49,-1.3,-.25,'#966035')
  edge(42,45,-1.1,-.4,'#29170e')
  c.save()
  surface([project(0,0),corner,bottom,project(0,83)],'#382015')
  c.clip()
  const ready=oak.complete&&oak.naturalWidth
  const tex=ready?oak:photo
  const half=ready?oak.naturalWidth/2:28
  const x0=(ready?0:1216)+(side>0?half:0)
  const n=a<.01?1:96
  for(let i=0;i<n;i++){
   const u=28*i/n
   const [x,y]=project(u,0),[x2]=project(u+28/n,0)
   const sx=x0+half*(side<0?i:n-1-i)/n
   c.drawImage(tex,sx,ready?0:612,half/n,ready?oak.naturalHeight:83,
     Math.min(x,x2),y,Math.abs(x2-x)+.075,2*(653.5-y))
  }
  const shade=c.createLinearGradient(1244+side*28,0,corner[0],0)
  shade.addColorStop(0,'#160d17c9')
  shade.addColorStop(.19,'#170c1733')
  shade.addColorStop(1,'rgba(22,12,26,'+(.08+.52*sin)+')')
  c.fillStyle=shade;c.fillRect(1216,612,56,83)
  c.restore()
 }
 function jamb(){
  for(const side of [-1,1]){
   const x=1244+side*28
   const g=c.createLinearGradient(x,0,x-side*3,0)
   g.addColorStop(0,'#25131a');g.addColorStop(.5,'#693b2a');g.addColorStop(1,'#29161c')
   c.fillStyle=g;c.fillRect(x,612,-side*3,83)
  }
  const top=c.createLinearGradient(0,612,0,625)
  top.addColorStop(0,'#190e19d9');top.addColorStop(1,'#29121700')
  c.fillStyle=top;c.fillRect(1216,612,56,13)
 }
 function render(t){
  const W=canvas.width,H=canvas.height,base=Math.max(W/1672,H/941)
  const near=Math.min(H/109,W/88),f=ease(t/2.54),g=ease((t-2.95)/1.44)
  const scale=base*(Math.max(1,near/base)**f)*(Math.max(1.1,W/31/near,H/45/near)**g)
  const x=Math.min(1672-W/base/2,Math.max(W/base/2,1244))
  const y=Math.min(941-H/base/2,653.5)
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H)
  c.translate(W/2,H/2);c.scale(scale,scale)
  const cx=Math.min(1672-W/scale/2,1244-(1244-x)*base/scale*(1-f))
  const cy=Math.min(941-H/scale/2,653.5-(653.5-y)*base/scale*(1-f))
  c.translate(-cx,-cy)
  c.drawImage(photo,0,0)
  if(t<2.5){c.save();c.globalAlpha=1-ease((t-1.6)/.9);city(t);c.restore()}
  const a=ease((t-2.02)/1.64)*Math.PI*.49
  c.clearRect(1216,612,56,83)
  c.globalAlpha=1-ease((t-3.13)/1.12)
  const glow=c.createRadialGradient(1244,654,2,1244,654,52)
  glow.addColorStop(0,'#fffcdf');glow.addColorStop(1,'#ffad61')
  c.fillStyle=glow;c.fillRect(1216,612,56,83)
  c.globalAlpha*=ease((t-2.63)/.54)
  if(logo.naturalWidth)c.drawImage(logo,1238,647,12,12)
  c.globalAlpha=1
  leaf(-1,a);leaf(1,a)
  jamb()
 }
 let frame,run=0
 async function start(){
  const id=++run
  cancelAnimationFrame(frame);canvas.hidden=true
  if(desk.hidden||reduce.matches)return
  if(!photo.naturalWidth){
   try{await photo.decode()}catch{return}
   if(id!==run||desk.hidden)return
  }
  if(id!==run||desk.hidden)return
  const ratio=Math.min(devicePixelRatio,2,2000/Math.max(innerWidth,innerHeight))
  canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio
  canvas.hidden=false
  const begin=performance.now()
  function play(now){
   const t=Math.max(0,(now-begin)/1000)
   if(t>=4.4||desk.hidden||reduce.matches){canvas.hidden=true;return}
   render(t);frame=requestAnimationFrame(play)
  }
  play(begin)
 }
 new MutationObserver(start).observe(desk,{attributes:true,attributeFilter:['hidden']})
})()

