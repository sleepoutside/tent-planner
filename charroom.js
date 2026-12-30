/* 換裝間（自創角色外型）：搭設模擬與營地漫遊共用。
   頁面先提供 window.SO_CHAR = { CHAR, preset(id,pg), build(group,cfg,pg,ph) }（three.js 已載入），
   再呼叫 CharRoom.open({cfg, pg, ph, onDone:function(cfg,pg,ph){…}})。
   預覽用一個獨立的小 WebGL 畫面，關閉時釋放。顏色全部可用調色盤自由選。 */
(function(){
  var css='.cr-ov{position:fixed;inset:0;z-index:200;background:rgba(32,30,22,.55);display:flex;align-items:center;justify-content:center;padding:14px;'
    +'font:14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;color:#2d2a20}'
    +'.cr-card{background:#f8f1e3;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.3);width:min(960px,100%);height:min(680px,100%);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden}'
    +'.cr-hd{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid #ddcfb3}'
    +'.cr-hd h2{margin:0;font-size:18px}.cr-hd p{margin:0;color:#736b5a;font-size:12.5px}'
    +'.cr-pv{position:relative;background:linear-gradient(#e6ddc7,#d8cba9);min-height:0}.cr-pv canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}'
    +'.cr-pv .cr-tip{position:absolute;left:0;right:0;bottom:8px;text-align:center;font-size:12px;color:#5d5546;pointer-events:none}'
    +'.cr-ctl{overflow:auto;padding:12px 16px 16px;-webkit-overflow-scrolling:touch}'
    +'.cr-sec{margin:0 0 14px}.cr-sec h3{margin:0 0 6px;font-size:13.5px;display:flex;align-items:center;gap:8px}.cr-sec h3 small{font-weight:400;color:#736b5a}'
    +'.cr-chips{display:flex;flex-wrap:wrap;gap:6px}'
    +'.cr-chip{border:1px solid #d6cca8;background:#fff;border-radius:999px;padding:5px 11px;font:inherit;font-size:13px;color:inherit;cursor:pointer;min-height:32px}'
    +'.cr-chip[aria-pressed=true]{background:#3e5b3a;border-color:#3e5b3a;color:#f8f1e3}'
    +'.cr-chip.fun{border-color:#e0b48e}.cr-chip.fun[aria-pressed=true]{background:#c4672c;border-color:#c4672c}'
    +'.cr-chip.rnd{background:#c4672c;color:#fff;border-color:#c4672c;font-weight:600}'
    +'.cr-col{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:#736b5a;margin-left:auto}'
    +'.cr-col input{width:34px;height:28px;padding:0;border:1px solid #d6cca8;border-radius:8px;background:#fff;cursor:pointer}'
    +'.cr-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cr-row label{display:inline-flex;align-items:center;gap:6px}'
    +'.cr-sw{width:28px;height:28px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #d6cca8;cursor:pointer;padding:0}.cr-sw[aria-pressed=true]{box-shadow:0 0 0 2px #3e5b3a}'
    +'.cr-ft{grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end;padding:10px 16px;border-top:1px solid #ddcfb3;background:#f3ead8}'
    +'.cr-btn{min-height:40px;padding:0 18px;border-radius:10px;border:1px solid #d6cca8;background:#fff;font:inherit;font-weight:600;color:inherit;cursor:pointer}'
    +'.cr-btn.ok{background:#3e5b3a;border-color:#3e5b3a;color:#f8f1e3}'
    +'.cr-x{border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:#736b5a;padding:4px 6px}'
    +'.cr-sub{font-size:12px;color:#736b5a;margin:6px 0 4px}'
    +'.cr-zoom{position:absolute;top:10px;right:10px;border:1px solid #d6cca8;background:rgba(255,255,255,.9);border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;font-weight:600;color:#3e5b3a;cursor:pointer;min-height:32px}'
    +'.cr-note{font-size:12px;color:#8a5a34;margin:4px 0 0}'
    +'.cr-ov button:focus-visible,.cr-ov input:focus-visible{outline:3px solid #c4672c;outline-offset:2px}'
    +'@media (max-width:760px){.cr-ov{padding:0}.cr-card{border-radius:0;width:100%;height:100%;grid-template-columns:1fr;grid-template-rows:auto 34vh minmax(0,1fr) auto}.cr-hd p{display:none}}';
  var FUN=/^(dino|leopard|bear|bee|pangolin|snowman|santa|mush|astro)$/;
  var PAL=[0xc4672c,0x3e5b3a,0x2f3b4c,0x6fa8c7,0xf2c230,0xa83a32,0x8a6a42,0xe9dcc0,0x5e5a46,0x7a5236,0x2f8f8a,0xd98aa0,0x6b5b9a,0xf2efe6,0x2d2a20,0x4a7a9a];
  function hex(n){ return '#'+('000000'+(n>>>0).toString(16)).slice(-6); }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function el(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  var injected=false;

  function open(o){
    var SC=window.SO_CHAR,T=window.THREE; if(!SC||!T) return;
    if(!injected){ var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st); injected=true; }
    var C=JSON.parse(JSON.stringify(o.cfg)),pg=o.pg==='f'?'f':'m',ph=Math.round(o.ph||170),last=document.activeElement;
    var ov=el('div','cr-ov'); ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); ov.setAttribute('aria-label','換裝間');
    var card=el('div','cr-card'); ov.appendChild(card);
    var hd=el('div','cr-hd'),ht=el('div'); ht.appendChild(el('h2',null,'換裝間')); ht.appendChild(el('p',null,'挑套裝、換髮型和衣服，顏色都能自己調。'));
    var x=el('button','cr-x','×'); x.type='button'; x.setAttribute('aria-label','關閉'); hd.appendChild(ht); hd.appendChild(x); card.appendChild(hd);
    var pv=el('div','cr-pv'),cv=el('canvas'); pv.appendChild(cv); pv.appendChild(el('div','cr-tip','拖曳可以轉圈看')); card.appendChild(pv);
    var zoom=false,zb=el('button','cr-zoom','🔍 看臉'); zb.type='button'; pv.appendChild(zb);
    zb.addEventListener('click',function(){ zoom=!zoom; zb.textContent=zoom?'↩ 看全身':'🔍 看臉'; if(zoom){ auto=false; yaw=0; } });
    var ctl=el('div','cr-ctl'); card.appendChild(ctl);
    var ft=el('div','cr-ft'),bc=el('button','cr-btn','取消'),bo=el('button','cr-btn ok','完成'); bc.type=bo.type='button'; ft.appendChild(bc); ft.appendChild(bo); card.appendChild(ft);
    document.body.appendChild(ov); ov._yaw=function(v){ yaw=v; auto=false; };  /* test hook */

    /* preview */
    var R=null,scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,50),grp=new T.Group(),yaw=.5,auto=true,raf=0,drag=null;
    try{ R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true}); R.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); }catch(e){ pv.appendChild(el('div','cr-tip','這台裝置無法顯示預覽')); }
    scene.add(new T.HemisphereLight(0xfff6e6,0x8a7a5a,.95)); var dl=new T.DirectionalLight(0xffffff,.75); dl.position.set(2,4,3); scene.add(dl);
    var flo=new T.Mesh(new T.CircleGeometry(.75,40),new T.MeshStandardMaterial({color:0x9c8d68,roughness:1})); flo.rotation.x=-Math.PI/2; scene.add(flo); scene.add(grp);
    function size(){ if(!R) return; var w=pv.clientWidth||300,h=pv.clientHeight||300; R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
    function frame(){ raf=requestAnimationFrame(frame); if(!R) return; if(auto) yaw+=.006; grp.rotation.y=yaw;
      var s=ph/170,ty=zoom?(C.bb?1.4:1.6)*s:.9*s,d=zoom?(C.bb?1.75:.85)*s/Math.min(1,cam.aspect*1.1):(4.3*s+.7)/Math.min(1,cam.aspect*1.25); cam.position.set(0,ty+(zoom?.03:.3)*s,d); cam.lookAt(0,ty,0); R.render(scene,cam); }
    cv.addEventListener('pointerdown',function(e){ drag={x:e.clientX,y:yaw}; auto=false; try{ cv.setPointerCapture(e.pointerId); }catch(_){} });
    cv.addEventListener('pointermove',function(e){ if(drag) yaw=drag.y+(e.clientX-drag.x)*.012; });
    function up(){ drag=null; }
    cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
    function rebuild(){ SC.build(grp,C,pg,ph); }

    /* controls */
    var refresh=[];
    function sec(title,note){ var s=el('div','cr-sec'),h=el('h3',null,title); if(note){ h.appendChild(el('small',null,note)); } s.appendChild(h); ctl.appendChild(s); return {s:s,h:h}; }
    function colorIn(h,key,label){ var w=el('label','cr-col'); w.appendChild(document.createTextNode(label||'顏色')); var i=el('input'); i.type='color'; i.setAttribute('aria-label',(label||'顏色'));
      i.addEventListener('input',function(){ C[key]=parseInt(i.value.slice(1),16); rebuild(); });
      refresh.push(function(){ i.value=hex(C[key]); }); w.appendChild(i); h.appendChild(w); return i; }
    function chips(parent,list,key,fun){ var box=el('div','cr-chips'); list.forEach(function(it){ var b=el('button','cr-chip'+(fun&&FUN.test(it[0])?' fun':''),it[1]); b.type='button';
        b.addEventListener('click',function(){ C[key]=it[0]; if(key==='su'&&it[0]){ /* a onesie looks best in its own colours */ } rebuild(); sync(); });
        refresh.push(function(){ b.setAttribute('aria-pressed',String(C[key]===it[0])); }); box.appendChild(b); });
      parent.appendChild(box); }
    /* presets */
    var p0=sec('套裝','點一下換整套，之後還能再改'),pb=el('div','cr-chips');
    var rnd=el('button','cr-chip rnd','🎲 隨機'); rnd.type='button'; rnd.addEventListener('click',function(){ random(); }); pb.appendChild(rnd);
    SC.CHAR.presets.forEach(function(p){ var b=el('button','cr-chip'+(FUN.test(p[0])?' fun':''),p[1]); b.type='button';
      b.addEventListener('click',function(){ var bb=C.bb,fa=C.fa; C=SC.preset(p[0],pg); C.bb=bb||0; C.fa=fa||0; rebuild(); sync(); }); pb.appendChild(b); });
    p0.s.appendChild(pb);
    /* body */
    var b0=sec('身形'),row=el('div','cr-row');
    [['m','男性'],['f','女性']].forEach(function(g){ var b=el('button','cr-chip',g[1]); b.type='button'; b.addEventListener('click',function(){ pg=g[0]; rebuild(); sync(); });
      refresh.push(function(){ b.setAttribute('aria-pressed',String(pg===g[0])); }); row.appendChild(b); });
    [[0,'一般體型'],[1,'Q 版體型']].concat(window.YHERO?[[2,'Q 版立體']]:[]).forEach(function(g){ var b=el('button','cr-chip',g[1]); b.type='button'; b.addEventListener('click',function(){ C.bb=g[0]; rebuild(); sync(); });
      refresh.push(function(){ b.setAttribute('aria-pressed',String((C.bb||0)===g[0])); }); row.appendChild(b); });
    var hl=el('label'),hi=el('input'),hv=el('span'); hl.appendChild(document.createTextNode('身高')); hi.type='range'; hi.min=90; hi.max=210; hi.step=1; hi.setAttribute('aria-label','身高'); hi.style.width='120px';
    hi.addEventListener('input',function(){ ph=+hi.value; hv.textContent=ph+' cm'; rebuild(); }); refresh.push(function(){ hi.value=ph; hv.textContent=ph+' cm'; });
    hl.appendChild(hi); hl.appendChild(hv); row.appendChild(hl); b0.s.appendChild(row);
    var fl=el('label'),fi=el('input'),fv=el('span'); fl.appendChild(document.createTextNode('胖瘦')); fi.type='range'; fi.min=-5; fi.max=5; fi.step=1; fi.setAttribute('aria-label','胖瘦'); fi.style.width='120px';
    function fatName(n){ return n<=-4?'很瘦':n<0?'偏瘦':n===0?'標準':n<3?'微胖':n<5?'胖胖的':'圓滾滾'; }
    fi.addEventListener('input',function(){ C.fa=+fi.value; fv.textContent=fatName(C.fa); rebuild(); }); refresh.push(function(){ fi.value=C.fa||0; fv.textContent=fatName(C.fa||0); }); fl.appendChild(fi); fl.appendChild(fv); row.appendChild(fl);
    var bn=el('p','cr-note','「Q 版立體」的模型以 Tripo AI 生成，由 Sleepoutside Camp 改製。'); b0.s.appendChild(bn); refresh.push(function(){ bn.hidden=C.bb!==2; });
    var sk=el('div','cr-row'); sk.style.marginTop='8px'; sk.appendChild(el('span',null,'膚色'));
    SC.CHAR.skins.forEach(function(c){ var b=el('button','cr-sw'); b.type='button'; b.style.background=hex(c); b.setAttribute('aria-label','膚色');
      b.addEventListener('click',function(){ C.sk=c; rebuild(); sync(); }); refresh.push(function(){ b.setAttribute('aria-pressed',String(C.sk===c)); }); sk.appendChild(b); });
    var sh=el('span'); sk.appendChild(sh); colorIn(sk,'sk','自訂'); b0.s.appendChild(sk);
    var sf=sec('臉部'); colorIn(sf.h,'ec','眼睛顏色');
    var fe=el('div','cr-sub','眼睛'); sf.s.appendChild(fe); chips(sf.s,SC.CHAR.ey,'ey');
    var fm=el('div','cr-sub','嘴巴'); sf.s.appendChild(fm); chips(sf.s,SC.CHAR.mo,'mo');
    var fb=el('div','cr-chips'); fb.style.marginTop='8px';
    [['bw','眉毛'],['bl','腮紅'],['fr','雀斑']].forEach(function(a){ var b=el('button','cr-chip',a[1]); b.type='button';
      b.addEventListener('click',function(){ C[a[0]]=C[a[0]]?0:1; rebuild(); sync(); }); refresh.push(function(){ b.setAttribute('aria-pressed',String(!!C[a[0]])); }); fb.appendChild(b); });
    sf.s.appendChild(fb); var fn=el('p','cr-note','有鬍子時嘴巴會被鬍子蓋住。'); sf.s.appendChild(fn); refresh.push(function(){ fn.hidden=!C.bd; });
    var s1=sec('髮型'); colorIn(s1.h,'hc','髮色'); chips(s1.s,SC.CHAR.hr,'hr');
    var s2=sec('帽子'); colorIn(s2.h,'tc'); chips(s2.s,SC.CHAR.ht,'ht',true);
    var s3=sec('上衣'); colorIn(s3.h,'c1'); chips(s3.s,SC.CHAR.tp,'tp',true);
    var s4=sec('下身'); colorIn(s4.h,'c2'); chips(s4.s,SC.CHAR.bt,'bt');
    var s5=sec('鞋子'); colorIn(s5.h,'c3');
    var s6=sec('配件'); colorIn(s6.h,'ac','圍巾／背包顏色'); var ab=el('div','cr-chips');
    [['gl','眼鏡'],['bd','鬍子'],['bp','背包'],['sc','圍巾']].forEach(function(a){ var b=el('button','cr-chip',a[1]); b.type='button';
      b.addEventListener('click',function(){ C[a[0]]=C[a[0]]?0:1; rebuild(); sync(); }); refresh.push(function(){ b.setAttribute('aria-pressed',String(!!C[a[0]])); }); ab.appendChild(b); });
    s6.s.appendChild(ab);
    var s7=sec('連身裝'); chips(s7.s,SC.CHAR.su,'su',true); var nt=el('p','cr-note','穿連身裝時，上衣顏色就是連身裝的顏色（蜜蜂的條紋用下身顏色）；帽子會被連身帽蓋住。'); s7.s.appendChild(nt);
    refresh.push(function(){ nt.hidden=!C.su; });
    function sync(){ refresh.forEach(function(f){ f(); }); }
    function random(){
      var su=Math.random()<.22?pick(SC.CHAR.su.slice(1))[0]:'';
      C={bb:C.bb||0,fa:pick([-3,-1,0,0,0,1,2,4]),sk:pick(SC.CHAR.skins),hr:pick(SC.CHAR.hr)[0],hc:pick([0x2b2320,0x3a2a22,0x6b4a2e,0xb08850,0x8a8a8a,0xe8e0d0,0x7a3b2a,0x2d3a6b]),ht:Math.random()<.4?'none':pick(SC.CHAR.ht)[0],tc:pick(PAL),
        tp:pick(SC.CHAR.tp)[0],c1:pick(PAL),bt:pick(SC.CHAR.bt)[0],c2:pick(PAL),c3:pick([0x393939,0x5a3d26,0x6b4a2e,0xf2efe6,0x2a6b8a,0xa83a32]),
        gl:Math.random()<.3?1:0,bd:pg==='m'&&Math.random()<.25?1:0,bp:Math.random()<.3?1:0,sc:Math.random()<.25?1:0,ac:pick(PAL),su:su,ey:pick(SC.CHAR.ey.slice(0,5))[0],mo:pick(SC.CHAR.mo.slice(0,5))[0],ec:pick([0x2a2018,0x3b2a1a,0x2d4a6b,0x3e5b3a]),bw:Math.random()<.5?1:0,bl:Math.random()<.35?1:0,fr:Math.random()<.2?1:0};
      if(su==='bee'){ C.c1=0xf2c230; C.c2=0x2a2520; } else if(su==='snowman') C.c1=0xf6f6f2;
      rebuild(); sync(); }

    function close(ok){
      cancelAnimationFrame(raf); removeEventListener('resize',size); document.removeEventListener('keydown',key,true);
      grp.traverse(function(m){ if(m.geometry) m.geometry.dispose(); if(m.material){ (m.material.length?m.material:[m.material]).forEach(function(t){ if(t.map) t.map.dispose(); t.dispose(); }); } });
      flo.geometry.dispose(); flo.material.dispose(); if(R){ R.dispose(); try{ R.forceContextLoss(); }catch(e){} }
      if(ov.parentNode) ov.parentNode.removeChild(ov);
      if(ok&&o.onDone) o.onDone(C,pg,ph);
      if(last&&last.focus) try{ last.focus(); }catch(e){}
    }
    function key(e){ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(false); } else e.stopPropagation(); }
    document.addEventListener('keydown',key,true);
    x.addEventListener('click',function(){ close(false); }); bc.addEventListener('click',function(){ close(false); }); bo.addEventListener('click',function(){ close(true); });
    ov.addEventListener('click',function(e){ if(e.target===ov) close(false); });
    addEventListener('resize',size);
    rebuild(); sync(); size(); frame(); bo.focus();
  }
  window.CharRoom={open:open};
})();
