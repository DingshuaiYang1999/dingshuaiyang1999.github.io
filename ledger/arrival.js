(()=>{
 const canvas=document.getElementById('ledger-intro'),desk=document.getElementById('dashboard')
 const c=canvas.getContext('2d'),photo=new Image(),logo=new Image()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 if(!c||reduce.matches)return
 photo.src='./erlangen.jpg';logo.src='../assets/logo/logo-light.svg'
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
  c.save();c.translate(738+t*154,725)
  const ink='#282039'
  for(const x of [-21,21])oval(x,0,14,14,ink)
  line([[-21,0],[-7,-18],[0,0],[-21,0],[-7,-18],[16,-18],[0,0],[16,-18],[21,0],[13,-25],[9,-25]],ink,2)
  line([[-8,-19],[-5,-32],[1,-42],[7,-31],[14,-25]],ink,5)
  oval(3,-47,5,6,ink,true)
  line([[-9,-19],[-5,-32],[0,-39]],'#873d37',9)
  for(const sign of [-1,1])line([[-8,-19],[sign*4*Math.cos(10*t),-12],[sign*6*Math.cos(10*t),sign*6*Math.sin(10*t)]],ink,4)
  oval(0,16,39,2,'#19132c66',true);c.restore()
 }
 // Perspective projection of two rigid panels hinged at the stone jambs.
 function leaf(side,a){
  const hinge=1244+side*28,depth=28*Math.sin(a),cos=Math.cos(a)
  const project=(u,v)=>{
   const q=186/(186+u*depth)
   return [1244+(hinge-1244-side*28*cos*u)*q,653.5+(v-41.5)*q]
  }
  const quad=(x,y,w,h,fill)=>{
   c.beginPath()
   for(const [u,v] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]])c.lineTo(...project(u/28,v))
   c.closePath();c.fillStyle=fill;c.fill()
  }
  c.save()
  const corners=[project(0,0),project(1,0),project(1,83),project(0,83)]
  c.beginPath();for(const pt of corners)c.lineTo(...pt);c.closePath();c.clip()
  c.drawImage(photo,side<0?1216:1244,612,28,83,corners[side<0?0:1][0],612,Math.abs(corners[1][0]-hinge),83)
  for(let n=0;n<56;n++){
   const k=Math.sin(n*245.31)
   quad(n*.5,0,.12,83,k>0?'#ffc48319':'#230e141c')
  }
  for(const y of [6,29,55]){
   quad(5,y,17,20,'#31192488');quad(5.5,y+.55,16,19,'#ffb06144');quad(6,y+1,15,18,'#522a2277')
  }
  quad(0,0,28,83,'rgba(29,12,32,'+.55*Math.sin(a)+')')
  quad(27.5,0,.5,83,a>.1?'#e7a45e':'#271419')
  oval(...project(.89,46),1,1.3,'#da9a53',true)
  c.restore()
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
  const a=ease((t-2.12)/1.46)*Math.PI*.56
  c.clearRect(1216,612,56,83)
  c.globalAlpha=1-ease((t-3.13)/1.12)
  const glow=c.createRadialGradient(1244,654,2,1244,654,52)
  glow.addColorStop(0,'#fffcdf');glow.addColorStop(1,'#ffad61')
  c.fillStyle=glow;c.fillRect(1216,612,56,83)
  if(logo.naturalWidth)c.drawImage(logo,1238,647,12,12)
  c.globalAlpha=1
  leaf(-1,a);leaf(1,a)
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

