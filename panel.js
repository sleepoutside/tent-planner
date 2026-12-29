/* 天幕搭法、焚火安全、帳內睡鋪共用的版面行為（樣式在 panel.css）。在頁面主程式之前載入。
   PANEL.view(camera,w,h)：電腦版把畫面中心移到面板之間，回傳看得到範圍的長寬比；PANEL.on：面板開關後要呼叫的函式。 */
(function(){
  var $=function(id){ return document.getElementById(id); },B=document.body,D=$('drawer'),I=$('info'),SEC='',KEY='soPanel_'+(B.dataset.page||'');
  function phone(){ return window.matchMedia('(max-width: 900px)').matches; }
  function each(q,f){ Array.prototype.forEach.call(document.querySelectorAll(q),f); }
  var P=window.PANEL={on:null,phone:phone,view:view,open:open};
  function changed(){ if(P.on) P.on(); }
  function view(cam,w,h){
    var l=0,r=0,st=document.documentElement.style;
    if(!phone()){ each('.rail,.drawer,.lst',function(e){ if(!e.hidden) l=Math.max(l,e.getBoundingClientRect().right); }); if(I) r=w-I.getBoundingClientRect().left; }
    if(l||r) cam.setViewOffset(w,h,Math.round((r-l)/2),0,w,h); else cam.clearViewOffset();
    st.setProperty('--cx',(l+(w-l-r)/2)+'px'); st.setProperty('--lx',l+'px'); st.setProperty('--vw',(w-l-r)+'px');
    return Math.max(.3,(w-l-r)/h);
  }
  function tall(e,v){ e.style.height=''; e.classList.toggle('tall',v); var g=e.querySelector('.grab'); if(g) g.setAttribute('aria-label',v?'縮回':'拉高'); }
  function open(k,keep){
    if(!D) return; SEC=k||''; D.hidden=!SEC; B.classList.toggle('dr',!!SEC);
    each('.rb',function(b){ b.setAttribute('aria-expanded',String(b.dataset.sec===SEC)); if(b.dataset.sec===SEC) $('secT').textContent=b.dataset.t||b.textContent.trim(); });
    each('.sec',function(s){ s.hidden=s.dataset.s!==SEC; }); $('pb').scrollTop=0; if(!SEC) tall(D,false);
    if(!keep&&!phone()) try{ localStorage.setItem(KEY,SEC||'-'); }catch(e){}
    changed();
  }
  /* phones: drag a sheet header up for more room, down to shrink; a tap toggles */
  function sheet(e,head,close){
    var y0=0,h0=0,on=false,mv=false,skip=false,g=e.querySelector('.grab');
    function tap(){ if(B.classList.contains('peek')) peek(false); else tall(e,!e.classList.contains('tall')); }
    function peek(v){ e.style.height=''; B.classList.toggle('peek',v); changed(); }
    head.addEventListener('pointerdown',function(ev){ if(!phone()||ev.target.classList.contains('px')) return; on=true; mv=false; y0=ev.clientY; h0=e.offsetHeight; try{ head.setPointerCapture(ev.pointerId); }catch(_){} });
    head.addEventListener('pointermove',function(ev){ if(!on) return; var dy=y0-ev.clientY; if(Math.abs(dy)>5) mv=true; if(mv) e.style.height=Math.max(60,Math.min(innerHeight-110,h0+dy))+'px'; });
    function end(){ if(!on) return; on=false; skip=true; setTimeout(function(){ skip=false; },350); if(!mv){ tap(); return; }
      var r=e.offsetHeight/innerHeight,up=e.offsetHeight>h0;
      if(r<(up?.15:.29)){ if(close) close(); else { tall(e,false); peek(true); } return; }
      if(B.classList.contains('peek')) peek(false); tall(e,up?r>.5:r>.68); }
    head.addEventListener('pointerup',end); head.addEventListener('pointercancel',end); if(g) g.addEventListener('click',function(){ if(!skip) tap(); });
  }
  if(D){
    each('.rb',function(b){ b.addEventListener('click',function(){ open(SEC===b.dataset.sec?'':b.dataset.sec); }); });
    $('px').addEventListener('click',function(){ open(''); }); sheet(D,D.querySelector('.ph'),function(){ open(''); });
    var k0=document.querySelector('.rb').dataset.sec,k=k0; try{ k=localStorage.getItem(KEY)||k0; }catch(e){} if(!phone()&&k!=='-') open(document.querySelector('.rb[data-sec="'+k+'"]')?k:k0,true);
  }
  if(I){ B.classList.add('has-info'); sheet(I,I.querySelector('.ih')); each('.items',function(t){ t.addEventListener('click',function(e){ var b=e.target.closest('button'); if(b){ b.scrollIntoView({block:'nearest',inline:'center'}); I.querySelector('.ib').scrollTop=0; } }); }); }
  var v=$('vwrap'); if(v){ v.addEventListener('click',function(){ v.classList.toggle('open'); }); v.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); v.classList.toggle('open'); } }); }
  var mb=$('bMenu'),mp=$('morePop'); function menu(x){ mp.hidden=!x; mb.setAttribute('aria-expanded',String(x)); }
  mb.addEventListener('click',function(){ menu(mp.hidden); });
  document.addEventListener('pointerdown',function(e){ if(!mp.hidden&&!mp.contains(e.target)&&!mb.contains(e.target)) menu(false); });
  document.addEventListener('keydown',function(e){ if(e.key!=='Escape') return; if(!mp.hidden){ menu(false); mb.focus(); } else if(SEC) open(''); });
  ['gesturestart','gesturechange'].forEach(function(n){ document.addEventListener(n,function(e){ if(phone()) e.preventDefault(); },{passive:false}); });
})();
