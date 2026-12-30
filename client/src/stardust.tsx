import {useEffect,useRef} from 'react';
export function Stardust(){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const c=canvas.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),pointer=matchMedia('(pointer: fine)');
  type Particle={x:number;y:number;vx:number;vy:number;life:number;size:number;hue:number};
  let particles:Particle[]=[],frame=0,last=0;
  function resize(){const ratio=Math.min(devicePixelRatio||1,2);c!.width=innerWidth*ratio;c!.height=innerHeight*ratio;ctx!.setTransform(ratio,0,0,ratio,0,0);particles=[];}
  function draw(){ctx!.clearRect(0,0,innerWidth,innerHeight);particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.life-=.034;ctx!.fillStyle='hsla('+p.hue+', 92%, 76%, '+Math.max(0,p.life*.68)+')';ctx!.beginPath();ctx!.arc(p.x,p.y,p.size,0,Math.PI*2);ctx!.fill();}frame=particles.length?requestAnimationFrame(draw):0;}
  function move(e:PointerEvent){if(reduced.matches||!pointer.matches||e.pointerType==='touch'||performance.now()-last<24)return;last=performance.now();for(let i=0;i<3;i++)particles.push({x:e.clientX,y:e.clientY,vx:(Math.random()-.5)*1.4,vy:Math.random()*1.4-.3,life:.7+Math.random()*.25,size:.7+Math.random()*1.6,hue:[222,260,185][i]});if(particles.length>70)particles.splice(0,particles.length-70);if(!frame)frame=requestAnimationFrame(draw);}
  function stop(){particles=[];if(frame)cancelAnimationFrame(frame);frame=0;ctx!.clearRect(0,0,innerWidth,innerHeight);}
  resize();window.addEventListener('resize',resize);window.addEventListener('pointermove',move,{passive:true});reduced.addEventListener('change',stop);document.addEventListener('visibilitychange',stop);
  return()=>{stop();window.removeEventListener('resize',resize);window.removeEventListener('pointermove',move);reduced.removeEventListener('change',stop);document.removeEventListener('visibilitychange',stop);};
 },[]);
 return <canvas ref={canvas} className="stardust" aria-hidden="true"/>;
}
