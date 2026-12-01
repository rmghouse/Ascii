'use strict';
// Rasterize the lettering and symbols once, then rebuild them solely from ASCII glyphs.
const message=document.querySelector('#ascii-message');
function buildMessage(){
 const source=document.createElement('canvas');source.width=360;source.height=240;
 const paint=source.getContext('2d',{willReadFrequently:true});paint.textAlign='center';paint.textBaseline='middle';
 paint.fillStyle='#f3bdcc';paint.font='bold 108px monospace';paint.fillText('BKL',180,68);
 paint.font='96px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';paint.fillText('❤️ 🫶',180,178);
 message.width=360;message.height=240;const ink=message.getContext('2d');ink.font='7px monospace';ink.textBaseline='top';
 const pixels=paint.getImageData(0,0,360,240).data,characters='.:+*#@';
 for(let y=0;y<240;y+=7)for(let x=0;x<360;x+=5){
  let alpha=0,r=0,g=0,b=0;
  for(let dy=0;dy<7&&y+dy<240;dy++)for(let dx=0;dx<5&&x+dx<360;dx++){
   const i=((y+dy)*360+x+dx)*4,a=pixels[i+3]/255;alpha+=a;r+=pixels[i]*a;g+=pixels[i+1]*a;b+=pixels[i+2]*a;
  }
  if(alpha<2)continue;
  ink.fillStyle=`rgba(${Math.round(r/alpha)},${Math.round(g/alpha)},${Math.round(b/alpha)},${Math.min(1,alpha/12)})`;
  ink.fillText(characters[Math.min(5,Math.floor(alpha/35*6))],x,y);
 }
}
buildMessage();
const meta=window.PORTRAIT_DATA.meta,canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),image=new Image(),noise=Uint8Array.from(atob(window.PORTRAIT_DATA.noise),c=>c.charCodeAt(0)),timing={black:.3,reveal:2.6,zoomStart:1.4,zoomDuration:3.2,bottomCrop:.25},reduce=matchMedia('(prefers-reduced-motion: reduce)');let W=innerWidth,H=innerHeight,ready=false,start=0,lastTime=0,raf=0,lastReveal=-1,pausedAt=0;const samples=[];const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);
canvas.width=meta.width;canvas.height=meta.height;canvas.style.width=meta.width+'px';canvas.style.height=meta.height+'px';
function motionAt(t){
 const phase=reduce.matches?1:smooth(clamp((t-timing.zoomStart)/timing.zoomDuration,0,1)),b=meta.bounds,bh=b.bottom-b.top,bw=b.right-b.left;
 const initialScale=Math.min(W*.79/bw,H*.72/bh),birthX=meta.width*.54,birthY=meta.height*.31,initialX=W*.5-(birthX-b.cx)*initialScale,initialY=H*.5-(birthY-b.cy)*initialScale;
 const finalScale=H*.98/(bh*(1-timing.bottomCrop)),finalX=W*.5-(birthX-b.cx)*finalScale,finalY=H*.02+(b.cy-b.top)*finalScale;
 return {phase,x:initialX+(finalX-initialX)*phase,y:initialY+(finalY-initialY)*phase,scale:initialScale+(finalScale-initialScale)*phase}
}
function drawReveal(progress){
 if(progress===lastReveal)return;lastReveal=progress;ctx.fillStyle='#000';ctx.fillRect(0,0,meta.width,meta.height);if(progress<=0)return;if(progress>=1){ctx.drawImage(image,0,0);return}
 const {cellW,cellH,columns}=meta,cx=meta.width*.54,cy=meta.height*.31,feather=70,maxRadius=Math.max(Math.hypot(cx,cy),Math.hypot(meta.width-cx,cy),Math.hypot(cx,meta.height-cy),Math.hypot(meta.width-cx,meta.height-cy)),front=progress*(maxRadius+feather)-feather*.5,solid=Math.max(0,front-feather*.5);
 if(solid>0){ctx.save();ctx.beginPath();ctx.arc(cx,cy,solid,0,Math.PI*2);ctx.clip();ctx.drawImage(image,0,0);ctx.restore()}
 const outer=front+feather*.5;if(outer<=0)return;const paths=Array.from({length:4},()=>new Path2D()),firstRow=Math.max(0,Math.floor((cy-outer)/cellH)),lastRow=Math.min(meta.rows,Math.ceil((cy+outer)/cellH));
 for(let row=firstRow;row<lastRow;row++){const dy=(row+.5)*cellH-cy,half=Math.sqrt(Math.max(0,outer*outer-dy*dy)),first=Math.max(0,Math.floor((cx-half)/cellW)),last=Math.min(columns,Math.ceil((cx+half)/cellW));for(let col=first;col<last;col++){const i=row*columns+col;if(!noise[i])continue;const x=col*cellW,y=row*cellH,d=Math.hypot(x+cellW*.5-cx,dy);if(d<solid-8||d>outer+8)continue;const threshold=d+((noise[i]-1)/254-.5)*feather,opacity=clamp((front-threshold)/(cellH*2),0,1);if(opacity<=0)continue;paths[Math.min(3,Math.floor(opacity*4))].rect(x,y,cellW,cellH)}}
 for(let i=0;i<4;i++){ctx.save();ctx.clip(paths[i]);ctx.globalAlpha=(i+.5)/4;ctx.drawImage(image,0,0);ctx.restore()}
}
function render(t){lastTime=t;if(!ready)return;message.classList.toggle('visible',reduce.matches||t>=timing.zoomStart+timing.zoomDuration);const m=motionAt(t),b=meta.bounds;canvas.style.transform=`translate3d(${m.x-b.cx*m.scale}px,${m.y-b.cy*m.scale}px,0) scale(${m.scale})`;drawReveal(reduce.matches?1:clamp((t-timing.black)/timing.reveal,0,1));if(t>=timing.zoomStart+timing.zoomDuration)canvas.classList.remove('moving')}
function tick(now){if(document.hidden)return;const a=performance.now();render((now-start)/1000);samples.push(performance.now()-a);if(samples.length>600)samples.shift();if(lastTime<timing.zoomStart+timing.zoomDuration+.1)raf=requestAnimationFrame(tick);else raf=0}
function replay(){message.classList.remove('visible');clearHover();cancelAnimationFrame(raf);lastReveal=-1;canvas.classList.add('moving');start=performance.now();raf=requestAnimationFrame(tick)}
function resize(){clearHover();W=innerWidth;H=innerHeight;if(ready)render(lastTime)}addEventListener('resize',resize);canvas.addEventListener('dblclick',replay);addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();replay()}});document.addEventListener('visibilitychange',()=>{if(document.hidden){pausedAt=performance.now();cancelAnimationFrame(raf);raf=0}else if(ready&&lastTime<timing.zoomStart+timing.zoomDuration+.1){start+=performance.now()-pausedAt;raf=requestAnimationFrame(tick)}});reduce.addEventListener('change',replay);

// Local hover ripple: bounded displacement, no particle simulation or idle loop.
const hover={active:false,x:0,y:0,energy:0,raf:0,previous:null,last:0};
function restoreHover(){if(hover.previous&&ready){const r=hover.previous;ctx.drawImage(image,r.x,r.y,r.w,r.h,r.x,r.y,r.w,r.h);hover.previous=null}}
function clearHover(){cancelAnimationFrame(hover.raf);hover.raf=0;hover.active=false;hover.energy=0;restoreHover()}
function hoverFrame(now){hover.raf=0;if(!ready||document.hidden||reduce.matches){clearHover();return}restoreHover();const dt=hover.last?Math.min(40,now-hover.last):16.7;hover.last=now;hover.energy*=Math.pow(0.88,dt/16.7);if(hover.energy<.015){hover.energy=0;return}
 const m=motionAt(lastTime),radius=42/m.scale,amplitude=10*hover.energy/m.scale,cw=6,ch=8;
 const x0=Math.max(0,Math.floor((hover.x-radius-8)/cw)*cw),y0=Math.max(0,Math.floor((hover.y-radius-8)/ch)*ch),x1=Math.min(meta.width,Math.ceil((hover.x+radius+8)/cw)*cw),y1=Math.min(meta.height,Math.ceil((hover.y+radius+8)/ch)*ch);
 if(x1<=x0||y1<=y0)return;hover.previous={x:x0,y:y0,w:x1-x0,h:y1-y0};ctx.save();ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();ctx.fillStyle='#000';ctx.fillRect(x0,y0,x1-x0,y1-y0);
 for(let y=y0;y<y1;y+=ch)for(let x=x0;x<x1;x+=cw){const dx=x+cw/2-hover.x,dy=y+ch/2-hover.y,d=Math.hypot(dx,dy),falloff=Math.max(0,1-d/radius),wave=Math.sin(d/radius*Math.PI*2-now*.009)*falloff*falloff*amplitude,ox=d?dx/d*wave:0,oy=d?dy/d*wave:0,w=Math.min(cw,meta.width-x),h=Math.min(ch,meta.height-y);ctx.drawImage(image,x,y,w,h,x+ox,y+oy,w,h)}ctx.restore();hover.raf=requestAnimationFrame(hoverFrame)
}
function pointerRipple(e){if(!ready||reduce.matches||lastTime<timing.zoomStart+timing.zoomDuration||e.pointerType==='touch')return;const m=motionAt(lastTime),b=meta.bounds,x=(e.clientX-m.x)/m.scale+b.cx,y=(e.clientY-m.y)/m.scale+b.cy;if(x<0||y<0||x>=meta.width||y>=meta.height){hover.active=false;return}hover.x=x;hover.y=y;hover.active=true;hover.energy=Math.min(1,hover.energy+.45);if(!hover.raf){hover.last=0;hover.raf=requestAnimationFrame(hoverFrame)}}
canvas.addEventListener('pointermove',pointerRipple);canvas.addEventListener('pointerleave',()=>{hover.active=false});document.addEventListener('visibilitychange',()=>{if(document.hidden)clearHover()});

window.asciiDiagnostics=()=>({ready,time:lastTime,columns:meta.columns,rows:meta.rows,viewport:[W,H],motion:motionAt(lastTime),bounds:meta.bounds,timing,running:!!raf,renderSamples:samples.slice(),hover:{energy:hover.energy,running:!!hover.raf,maxDisplacementCssPx:10}});window.seekAscii=t=>{clearHover();cancelAnimationFrame(raf);raf=0;render(t);return asciiDiagnostics()};image.onload=()=>{ready=true;replay()};image.onerror=()=>{console.error('Portrait artwork failed to load')};image.src='assets/portrait-ascii.png';
