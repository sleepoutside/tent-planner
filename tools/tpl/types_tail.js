
/* ---------- scene ---------- */
var canvas=$('c'),renderer;
try{ renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true}); }
catch(e){ $('err').textContent='這個瀏覽器無法啟用 3D 繪圖（WebGL）。'; $('err').style.display='flex'; return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,Math.min(innerWidth,innerHeight)<700?1.5:2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
var scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,0.1,300);
(function(){ var cv=document.createElement('canvas'); cv.width=4; cv.height=256; var g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#9fbccb'); gr.addColorStop(.6,'#d9ddd2'); gr.addColorStop(1,'#ece1c9'); g.fillStyle=gr; g.fillRect(0,0,4,256); scene.background=new THREE.CanvasTexture(cv); })();
scene.fog=new THREE.Fog(0xe4dccb,30,90);
scene.add(new THREE.HemisphereLight(0xffffff,0x7c8a70,0.9));
var sun=new THREE.DirectionalLight(0xfff3dc,0.85); sun.position.set(7,12,5); sun.castShadow=true; sun.shadow.mapSize.set(Math.min(innerWidth,innerHeight)<700?1024:2048,Math.min(innerWidth,innerHeight)<700?1024:2048);
var sc=sun.shadow.camera; sc.left=-9; sc.right=9; sc.top=9; sc.bottom=-9; sc.near=1; sc.far=40; sun.shadow.bias=-0.0006; scene.add(sun);
(function(){ var t=tex('grass'); t.repeat.set(60,60); var m=new THREE.Mesh(new THREE.CircleGeometry(90,48),std(0xdde6cf,{map:t})); m.rotation.x=-Math.PI/2; m.receiveShadow=true; scene.add(m); })();
var dirty=true; function redraw(){ dirty=true; }

/* state the borrowed builders expect */
var S={tent:null,rot:0,tx:0,tz:0,xray:false,margin:60,labels:false,ropes:true,wx:'sunny',mode:'single',pg:'m',ph:170,sL:40,sW:40,siteType:'grass'};
var WX={sunny:{}},siteY=0,areaNo=0;
var tarpG=new THREE.Group(),tarpMeshes=[],tarpPegs=[],tarpPlan=[],tarpOutMat=null,tarpTop=0; scene.add(tarpG);
function placeTarp(){ tarpG.position.set(0,0,0); tarpG.rotation.y=0; }
var tentG=new THREE.Group(),extraG=new THREE.Group(),personG=new THREE.Group(),tentMeshes=[],outlineMat=null,ropeMat=null,shellMat=null,zoneMat=null,ropeObjs=[];
scene.add(tentG,extraG,personG);
function isArea(){ return false; }
function placeTent(){ tentG.position.set(0,0,0); tentG.rotation.y=0; }

/* ---------- types that the simulator does not have ---------- */
function clearG(g){ while(g.children.length){ var o=g.children[0]; g.remove(o); dispose(o); } }
function ropePeg(g,a,b){
  g.add(limb(a,P(b.x,.035,b.z),.008,.008,new THREE.MeshStandardMaterial({color:0xffb300,emissive:0x7a5200,roughness:.6}),6));
  var d=P(b.x,.035,b.z).sub(a).normalize(),gp=P(b.x,.035,b.z); g.add(limb(gp.clone().addScaledVector(d,.1),gp.clone().addScaledVector(d,-.1).setY(.11),.011,.011,std(0xd8d8d2,{metalness:.6,roughness:.4}),6));
}
function fabric(col,o){ var p={color:col,roughness:.9,side:THREE.DoubleSide}; if(o) for(var k in o) p[k]=o[k]; return new THREE.MeshStandardMaterial(p); }
function buildRooftop(m){
  var g=extraG,L=m.L/100,W=m.W/100,H=m.H/100,by=1.83,cx=-.35,x0=cx-L/2,x1=cx+L/2,hw=W/2;
  var c=car('suv'); g.add(c);
  var rack=std(0x2a2d2f,{metalness:.5,roughness:.5}),shellM=std(0x2f3336,{roughness:.45,metalness:.3}),fab=fabric(m.color);
  [-.55,.55].forEach(function(dx){ var bar=new THREE.Mesh(new THREE.BoxGeometry(.06,.05,W+.2),rack); bar.position.set(cx+dx,by-.07,0); g.add(bar); });
  var base=new THREE.Mesh(new THREE.BoxGeometry(L,.1,W),shellM); base.position.set(cx,by,0); base.castShadow=true; g.add(base);
  var top=by+.05,lidLen=Math.hypot(L,H),lid=new THREE.Mesh(new THREE.BoxGeometry(lidLen,.06,W+.04),shellM); lid.position.set(cx,top+H/2,0); lid.rotation.z=-Math.atan2(H,L); lid.castShadow=true; g.add(lid);
  /* hinge at the front (x1); the tall open end is at the rear (x0); ladder on the side */
  var tri=[]; [hw,-hw].forEach(function(z){ tri.push(P(x1,top,z),P(x0,top,z),P(x0,top+H-.04,z)); });
  tri.push(P(x0,top,-hw),P(x0,top,hw),P(x0,top+H-.04,hw),P(x0,top,-hw),P(x0,top+H-.04,hw),P(x0,top+H-.04,-hw));
  var tg=new THREE.BufferGeometry().setFromPoints(tri); tg.computeVertexNormals(); var tm=new THREE.Mesh(tg,fab); tm.castShadow=true; g.add(tm);
  var win=fabric(0x262b27,{transparent:true,opacity:.8});
  g.add(quad(P(x0-.012,top+.12,-hw*.6),P(x0-.012,top+.12,hw*.6),P(x0-.012,top+H*.72,hw*.6),P(x0-.012,top+H*.72,-hw*.6),win));
  [1,-1].forEach(function(sg){ var z=sg*(hw+.012); g.add(quad(P(x0+.75,top+.1,z),P(x0+.12,top+.1,z),P(x0+.12,top+H*.5,z),P(x0+.5,top+H*.38,z),win)); });
  var lm=std(0xb9bec2,{metalness:.7,roughness:.35}),lx=x0+.42,a=P(lx,top-.03,hw+.03),b=P(lx,0,hw+.95),i;
  [1,-1].forEach(function(sg){ g.add(limb(P(a.x+sg*.2,a.y,a.z),P(b.x+sg*.2,b.y,b.z),.018,.018,lm,8)); });
  for(i=1;i<7;i++){ var k=i/7.4,q=a.clone().lerp(b,k); g.add(limb(P(q.x-.2,q.y,q.z),P(q.x+.2,q.y,q.z),.014,.014,lm,6)); }
}

/* ---------- show one type ---------- */
var cam={az:.75,el:.34,r:10,target:new THREE.Vector3(0,.9,0)},spin=true,cur=null;
/* brand models that belong to each type (data copied from the simulator) */
function small(x){ return /^(1|1–2|2) 人$/.test(x.cap); }
function brandsOf(t){
  if(t.m.tarp) return TARPS.filter(function(x){ return x.id!=='tcustom'&&x.shape===t.m.shape; });
  return TENTS.filter(function(x){ if(x.brand==='通用'||x.brand==='自訂') return false; var tipi=x.shape==='bell'&&x.wall<20,lite=(x.shape==='dome'||x.shape==='domeVest')&&small(x);
    if(t.id==='solo') return lite; if(t.id==='pyramid') return tipi||x.shape==='pyramid'; if(t.id==='bell') return x.shape==='bell'&&!tipi; return x.shape===t.id&&!lite; });
}
var allB=false,curB=null;
function renderBrands(t){
  var list=brandsOf(t),n=list.length,k=allB||n<=6?n:5,box=$('bl'); $('brands').hidden=!n; if(!n) return;
  $('bTitle').textContent=t.m.tarp?'這類天幕的實際尺寸（'+n+' 款）':'這類帳的品牌款（'+n+' 款）'; $('bSub').textContent='點一款，左邊 3D 會換成它的長寬高；再點一次換回常見尺寸。';
  if(window.matchMedia('(max-width: 900px)').matches) $('bSub').textContent='點一款，上面 3D 會換成它的長寬高；再點一次換回常見尺寸。';
  box.textContent=''; list.slice(0,k).forEach(function(x){
    var b=document.createElement('button'),nm=document.createElement('b'),sm=document.createElement('small'),cp=document.createElement('em'),sz=document.createElement('span');
    b.type='button'; b.setAttribute('aria-pressed',String(curB===x)); sm.textContent=x.brand; nm.appendChild(sm); nm.appendChild(document.createTextNode(x.name)); cp.textContent=x.cap||''; sz.textContent=x.L+' × '+x.W+(t.m.tarp?' cm':' × 高 '+x.H+' cm');
    b.appendChild(nm); b.appendChild(cp); b.appendChild(sz); b.addEventListener('click',function(){ show(t,curB===x?null:x); }); box.appendChild(b); });
  var m=$('bMore'); m.hidden=n<=6; m.textContent=allB?'收起':'看全部 '+n+' 款';
}
$('bMore').addEventListener('click',function(){ allB=!allB; renderBrands(cur); });
function show(t,b){
  if(cur!==t){ allB=false; $('ib').scrollTop=0; } curB=b||null;
  cur=t; clearG(extraG); clearG(tentG); tentMeshes=[]; S.tarp=null; clearG(tarpG);
  var m=b?{L:b.L,W:b.W,H:b.H,shape:b.shape,color:b.color,inner:b.inner,wall:b.wall,air:b.air,tarp:t.m.tarp}:t.m,L=m.L/100,W=m.W/100,H=m.H/100,px=L/2+.5,pz=-(W/2+.5),top=H;
  if(m.tarp){
    S.tarp={id:t.id,L:m.L,W:m.W,H:m.H,shape:m.shape,color:m.color}; buildTarp1(); if(tarpOutMat) tarpOutMat.visible=false;
    tarpG.traverse(function(o){ if(o.geometry&&o.geometry.type==='RingGeometry') o.visible=false; });
  }else if(m.shape){
    S.tent={id:t.id,brand:'',name:t.name,L:m.L,W:m.W,H:m.H,shape:m.shape,color:m.color,inner:m.inner,wall:m.wall,air:m.air};
    buildTent1();
    [outlineMat,ropeMat,zoneMat].forEach(function(x){ if(x) x.visible=false; });
    tentG.traverse(function(o){ if(o.geometry&&o.geometry.type==='RingGeometry') o.visible=false; });
    if(t.car){ var c=car('suv'); c.rotation.y=Math.PI/2; c.position.set(-L/2-1.0,0,0); extraG.add(c); }
  }else if(t.id==='rooftop'){ buildRooftop(m); px=1.2; pz=-1.75; top=3.0; L=4.6; W=1.9; }
  buildPerson(); personG.position.set(px,0,pz); personG.rotation.y=Math.PI/4;
  var span=Math.max(L,W,top*1.6)+(t.car?2.2:0);
  cam.base=Math.max(7.5,span*1.75+2.2); cam.r=cam.base*Math.max(1,1.15/visAspect()); cam.target.set(t.car?-.9:0,Math.min(1.3,top*.42),0);
  var tg=$('tag'),tb=document.createElement('b'); tg.textContent=''; tb.textContent=b?b.brand.replace('通用','')+' '+b.name:t.name; tg.appendChild(tb); tg.appendChild(document.createTextNode((b?b.L+' × '+b.W+' × 高 '+b.H+' cm':'常見尺寸')+' · 人物 170 cm')); renderBrands(t);
  var cta=$('cta'); if(t.id==='rooftop'){ cta.href='index.html'; cta.textContent='前往搭設模擬（車頂帳不在模擬範圍）→'; } else if(b){ cta.href='index.html#'+(m.tarp?'tarpid-':'tent-')+b.id; cta.textContent='把這款帶進搭設模擬 →'; } else if(m.tarp){ cta.href='index.html#tarp-'+m.shape; cta.textContent='用搭設模擬看這張天幕放不放得下 →'; } else { cta.href='index.html#type-'+t.id; cta.textContent='用搭設模擬看這頂放不放得下 →'; }
  $('tName').textContent=t.name; $('tLead').textContent=t.lead; $('tFit').textContent=t.fit;
  var sp=$('tSpecs'); sp.textContent=''; [['常見尺寸',t.size],['適合人數',t.cap],['搭設時間',t.time],['搭設人數',t.crew]].forEach(function(x){ var d=document.createElement('div'),a=document.createElement('dt'),b=document.createElement('dd'); a.textContent=x[0]; b.textContent=x[1]; d.appendChild(a); d.appendChild(b); sp.appendChild(d); });
  var rt=$('tRates'); rt.textContent=''; ASPECTS.forEach(function(a,i){ var row=document.createElement('div'),lab=document.createElement('span'),bar=document.createElement('span'),k; row.className='rate'; lab.textContent=a; bar.className='bar'; bar.setAttribute('role','img'); bar.setAttribute('aria-label',a+' '+t.r[i]+' 分，滿分 5 分');
    for(k=1;k<=5;k++){ var s=document.createElement('i'); if(k<=t.r[i]) s.className='on'; bar.appendChild(s); } row.appendChild(lab); row.appendChild(bar); rt.appendChild(row); });
  [['tPros',t.pros],['tCons',t.cons]].forEach(function(x){ var ul=$(x[0]); ul.textContent=''; x[1].forEach(function(s){ var li=document.createElement('li'); li.textContent=s; ul.appendChild(li); }); });
  Array.prototype.forEach.call($('types').children,function(b){ b.setAttribute('aria-pressed',String(b.dataset.id===t.id)); });
  redraw();
}
TYPES.forEach(function(t){ var b=document.createElement('button'); b.type='button'; b.textContent=t.name.replace('（印地安帳）','・印地安'); b.dataset.id=t.id; var bn=brandsOf(t).length; if(bn){ var bs=document.createElement('small'); bs.textContent=bn+' 款'; b.appendChild(bs); } b.addEventListener('click',function(){ show(t); this.scrollIntoView({block:'nearest',inline:'center'}); }); $('types').appendChild(b); });

/* ---------- camera + pointer ---------- */
function applyCam(){ var ce=Math.cos(cam.el); camera.position.set(cam.target.x+cam.r*ce*Math.sin(cam.az),cam.target.y+cam.r*Math.sin(cam.el),cam.target.z+cam.r*ce*Math.cos(cam.az)); camera.lookAt(cam.target); }
function resize(){ var w=canvas.clientWidth,h=canvas.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); camera.aspect=w/h;
  /* desktop: panels float left and right of the tent, keep it centred between them */
  if(!phone()) camera.setViewOffset(w,h,Math.round(($('info').offsetWidth-$('types').parentNode.offsetWidth)/2),0,w,h); else camera.clearViewOffset();
  if(cam.base) cam.r=cam.base*Math.max(1,1.15/visAspect());
  camera.updateProjectionMatrix(); redraw(); }
function phone(){ return window.matchMedia('(max-width: 900px)').matches; }
function visAspect(){ var w=canvas.clientWidth,h=canvas.clientHeight||1; if(!phone()) w-=$('info').offsetWidth+$('types').parentNode.offsetWidth+48; return Math.max(.3,w/h); }
if(window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement); else window.addEventListener('resize',resize);
var ptrs=new Map(),last={x:0,y:0},pinch={d:1,r:1};
function pdist(){ var a=Array.from(ptrs.values()); return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1; }
canvas.addEventListener('pointerdown',function(e){ try{canvas.setPointerCapture(e.pointerId)}catch(_){ } ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY}); last.x=e.clientX; last.y=e.clientY; if(ptrs.size===2){ pinch.d=pdist(); pinch.r=cam.r; } setSpin(false); });
canvas.addEventListener('pointermove',function(e){ if(!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===1){ cam.az-=(e.clientX-last.x)*0.008; cam.el=Math.min(1.5,Math.max(0.05,cam.el+(e.clientY-last.y)*0.006)); last.x=e.clientX; last.y=e.clientY; redraw(); }
  else if(ptrs.size===2){ cam.r=Math.min(40,Math.max(3,pinch.r*pinch.d/pdist())); redraw(); } });
function pend(e){ ptrs.delete(e.pointerId); if(ptrs.size===1){ var p=Array.from(ptrs.values())[0]; last.x=p.x; last.y=p.y; } }
canvas.addEventListener('pointerup',pend); canvas.addEventListener('pointercancel',pend);
canvas.addEventListener('wheel',function(e){ e.preventDefault(); cam.r=Math.min(40,Math.max(3,cam.r*Math.exp(e.deltaY*0.0012))); redraw(); },{passive:false});
function setSpin(v){ spin=v; var b=$('spin'); b.setAttribute('aria-pressed',String(v)); b.textContent='自動旋轉：'+(v?'開':'關'); }
$('spin').addEventListener('click',function(){ setSpin(!spin); });
if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) setSpin(false);

(function(){ var mb=$('bMenu'),mp=$('morePop'); function set(v){ mp.hidden=!v; mb.setAttribute('aria-expanded',String(v)); }
  mb.addEventListener('click',function(){ set(mp.hidden); }); document.addEventListener('pointerdown',function(e){ if(!mp.hidden&&!mp.contains(e.target)&&!mb.contains(e.target)) set(false); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!mp.hidden){ set(false); mb.focus(); } }); })();
(function(){ /* phones: drag the header up for a taller sheet, down to a one-line peek; a tap toggles */
  var ph=$('ih'),d=$('info'),B=document.body,y0=0,h0=0,on=false,mv=false,skip=false;
  function set(k){ d.style.height=''; d.classList.toggle('tall',k===2); B.classList.toggle('peek',k===0); $('grab').setAttribute('aria-label',k===2?'縮回介紹':'拉高介紹'); }
  function tap(){ set(B.classList.contains('peek')?1:d.classList.contains('tall')?1:2); }
  ph.addEventListener('pointerdown',function(e){ if(!phone()) return; on=true; mv=false; y0=e.clientY; h0=d.offsetHeight; try{ ph.setPointerCapture(e.pointerId); }catch(_){} });
  ph.addEventListener('pointermove',function(e){ if(!on) return; var dy=y0-e.clientY; if(Math.abs(dy)>5) mv=true; if(mv) d.style.height=Math.max(60,Math.min(innerHeight-110,h0+dy))+'px'; });
  function end(){ if(!on) return; on=false; skip=true; setTimeout(function(){ skip=false; },350); if(!mv){ tap(); return; } var r=d.offsetHeight/innerHeight,up=d.offsetHeight>h0; set(r<.3?(up&&r>.15?1:0):up?(r>.5?2:1):(r>.68?2:1)); }
  ph.addEventListener('pointerup',end); ph.addEventListener('pointercancel',end); $('grab').addEventListener('click',function(){ if(!skip) tap(); });
})();
['gesturestart','gesturechange'].forEach(function(n){ document.addEventListener(n,function(e){ if(phone()) e.preventDefault(); },{passive:false}); });

resize(); show(TYPES[0]);
var lastT=0;
(function loop(t){ var dt=Math.min(.05,((t||0)-lastT)/1000); lastT=t||0; if(spin){ cam.az+=dt*.22; dirty=true; } if(dirty){ dirty=false; applyCam(); renderer.render(scene,camera); } requestAnimationFrame(loop); })();
})();
</script>
</body>
</html>
